/**
 * Les transformations d'un prim, comme `UsdGeom.Xformable` : des attributs `xformOp:…`, un par opération,
 * et `xformOpOrder`, la liste de ceux qui s'appliquent, dans l'ordre.
 *
 * Les noms suivent l'API Python : `UsdGeom.Xformable(prim).AddTranslateOp()` devient `addXformOp(prim,
 * 'translate')`, `GetLocalTransformation()` devient `getLocalTransformation(prim)`.
 *
 * Les matrices suivent `Gf.Matrix4d` : seize nombres rangés ligne par ligne, des points écrits en
 * vecteurs ligne (`point × matrice`), la translation dans la dernière ligne. La CI compare les matrices
 * locale et monde de chaque prim à celles de pxr.
 *
 * Limité à ce que la leçon enseigne : translate, rotateXYZ et scale, sans suffixe, sans op inversé,
 * sans animation.
 */
import { getAttribute, setAttribute } from './attributes';
import { ancestors } from './hierarchy';
import type { Prim, Stage } from './stage';
import type { Value } from './values';

export type Matrix4 = number[];
export type Vec3 = [number, number, number];

/** Les opérations que le mini moteur connaît, avec le type de valeur que pxr leur donne par défaut. */
export const XFORM_OPS = {
  translate: { typeName: 'double3', identity: [0, 0, 0] as Vec3, add: 'AddTranslateOp' },
  rotateXYZ: { typeName: 'float3', identity: [0, 0, 0] as Vec3, add: 'AddRotateXYZOp' },
  scale: { typeName: 'float3', identity: [1, 1, 1] as Vec3, add: 'AddScaleOp' },
} as const;
export type XformOpType = keyof typeof XFORM_OPS;

const PREFIX = 'xformOp:';
export const ORDER = 'xformOpOrder';

/** Le nom de l'attribut d'un op : `translate` → `xformOp:translate`. */
export function opName(type: XformOpType): string {
  return PREFIX + type;
}
/** Le type d'opération d'un attribut `xformOp:…` ; `undefined` pour un op que le mini moteur ne connaît pas. */
export function opType(name: string): XformOpType | undefined {
  const type = name.startsWith(PREFIX) ? name.slice(PREFIX.length) : '';
  return type in XFORM_OPS ? (type as XformOpType) : undefined;
}

export const IDENTITY: Matrix4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Le produit `a × b` : appliquer `a`, puis `b`, à un point écrit en vecteur ligne. */
export function multiply(a: Matrix4, b: Matrix4): Matrix4 {
  const out = new Array<number>(16).fill(0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) out[4 * r + c] += a[4 * r + k] * b[4 * k + c];
  return out;
}

/** Comme `matrix.Transform(point)` : le point, une fois la matrice appliquée. */
export function transformPoint(m: Matrix4, [x, y, z]: Vec3): Vec3 {
  return [x * m[0] + y * m[4] + z * m[8] + m[12], x * m[1] + y * m[5] + z * m[9] + m[13], x * m[2] + y * m[6] + z * m[10] + m[14]];
}

/** Comme `matrix.ExtractTranslation()` : où la matrice envoie l'origine. */
export function extractTranslation(m: Matrix4): Vec3 {
  return [m[12], m[13], m[14]];
}

/** La rotation d'un angle en degrés autour d'un axe (0 : X, 1 : Y, 2 : Z), sens direct. */
function rotation(axis: 0 | 1 | 2, degrees: number): Matrix4 {
  const c = Math.cos((degrees * Math.PI) / 180);
  const s = Math.sin((degrees * Math.PI) / 180);
  const [a, b] = axis === 0 ? [1, 2] : axis === 1 ? [2, 0] : [0, 1];
  const m = [...IDENTITY];
  m[4 * a + a] = c;
  m[4 * a + b] = s;
  m[4 * b + a] = -s;
  m[4 * b + b] = c;
  return m;
}

/** La matrice d'un seul op. `rotateXYZ` tourne autour de X, puis de Y, puis de Z. */
export function opMatrix(type: XformOpType, [x, y, z]: Vec3): Matrix4 {
  if (type === 'translate') return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  if (type === 'scale') return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  return multiply(multiply(rotation(0, x), rotation(1, y)), rotation(2, z));
}

export interface XformOp {
  /** Le nom de l'attribut : `xformOp:translate`. */
  name: string;
  type: XformOpType;
  /** La valeur lue ; celle qui ne change rien (translation nulle, échelle de 1) si l'attribut n'en a pas. */
  value: Vec3;
  /** Vrai si `xformOpOrder` cite l'op : lui seul s'applique alors. */
  ordered: boolean;
}

/** Les noms que liste `xformOpOrder`, dans l'ordre ; liste vide si l'attribut n'a pas de valeur. */
export function getXformOpOrder(prim: Prim): string[] {
  const value = getAttribute(prim, ORDER)?.value;
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function readOp(prim: Prim, name: string, ordered: boolean): XformOp | undefined {
  const type = opType(name);
  const view = getAttribute(prim, name);
  if (!type || !view) return undefined;
  const value = Array.isArray(view.value) && view.value.length === 3 && view.value.every((c) => typeof c === 'number') ? (view.value as Vec3) : XFORM_OPS[type].identity;
  return { name, type, value, ordered };
}

/** Comme `xformable.GetOrderedXformOps()` : les ops que cite `xformOpOrder`, dans cet ordre. */
export function getOrderedXformOps(prim: Prim): XformOp[] {
  return getXformOpOrder(prim).flatMap((name) => readOp(prim, name, true) ?? []);
}

/** Tous les ops écrits sur le prim : ceux de `xformOpOrder` d'abord, puis ceux que la liste ne cite pas. */
export function getXformOps(prim: Prim): XformOp[] {
  const ordered = getOrderedXformOps(prim);
  const others = prim.attributes
    .map((a) => a.name)
    .filter((name) => opType(name) && !ordered.some((op) => op.name === name))
    .sort();
  return [...ordered, ...others.flatMap((name) => readOp(prim, name, false) ?? [])];
}

/** Comme `xformable.SetXformOpOrder(ops)` : écrit la liste des ops à appliquer. */
export function setXformOpOrder(prim: Prim, names: string[]): void {
  setAttribute(prim, ORDER, names);
}

/**
 * Comme `xformable.AddTranslateOp()` (ou `AddRotateXYZOp`, `AddScaleOp`) : déclare l'attribut de l'op,
 * encore sans valeur, et ajoute son nom à la fin de `xformOpOrder`. Rend le nom de l'attribut.
 * Lève une erreur, comme pxr, si la liste cite déjà cet op.
 */
export function addXformOp(prim: Prim, type: XformOpType, value?: Vec3): string {
  const name = opName(type);
  const order = getXformOpOrder(prim);
  if (order.includes(name)) throw new Error(`The xformOp '${name}' already exists in xformOpOrder [${order.join(', ')}]`);
  if (!prim.attributes.some((a) => a.name === name)) prim.attributes.push({ name, typeName: XFORM_OPS[type].typeName, qualifiers: [] });
  setXformOpOrder(prim, [...order, name]);
  if (value) setAttribute(prim, name, value as Value);
  return name;
}

/**
 * Comme `xformable.GetLocalTransformation()` : la matrice du prim par rapport à son parent.
 * Le premier op de la liste est le plus extérieur : il déplace le repère dans lequel les suivants agissent.
 */
export function getLocalTransformation(prim: Prim): Matrix4 {
  return getOrderedXformOps(prim).reduce((m, op) => multiply(opMatrix(op.type, op.value), m), IDENTITY);
}

/** Les matrices après chaque op de la liste : le repère du prim, op après op. */
export function localSteps(prim: Prim): Matrix4[] {
  let m = IDENTITY;
  return getOrderedXformOps(prim).map((op) => (m = multiply(opMatrix(op.type, op.value), m)));
}

/** Comme `xformable.ComputeLocalToWorldTransform(time)` : la matrice locale, puis celles de tous les ancêtres. */
export function computeLocalToWorldTransform(stage: Stage, prim: Prim): Matrix4 {
  return [...ancestors(stage, prim)].reverse().reduce((m, ancestor) => multiply(m, getLocalTransformation(ancestor)), getLocalTransformation(prim));
}

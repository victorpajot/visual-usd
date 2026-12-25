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
 * Tous les types d'ops de `UsdGeom.XformOp` sont lus. Hors périmètre : les ops suffixés (`xformOp:translate:pivot`),
 * les ops inversés (`!invert!`) et `!resetXformStack!`.
 */
import { createAttribute, getAttribute, setAttribute, type TimeCode } from './attributes';
import { ancestors } from './hierarchy';
import type { Prim, Stage } from './stage';
import { pythonText, type Interpolation, type Value } from './values';

export type Matrix4 = number[];
export type Vec3 = [number, number, number];

/**
 * Les types d'ops de `UsdGeom.XformOp`, par famille, avec le type de valeur que `Add…Op()` leur donne.
 * Un op à un axe porte un nombre ; `rotateXYZ` et ses cinq voisins portent trois angles, que leur nom
 * range dans l'ordre où ils s'appliquent ; `orient` porte un quaternion, `transform` une matrice entière.
 */
export const OP_FAMILIES = {
  translation: { translate: 'double3', translateX: 'double', translateY: 'double', translateZ: 'double' },
  rotation: { rotateX: 'float', rotateY: 'float', rotateZ: 'float', rotateXYZ: 'float3', rotateXZY: 'float3', rotateYXZ: 'float3', rotateYZX: 'float3', rotateZXY: 'float3', rotateZYX: 'float3', orient: 'quatf' },
  scale: { scale: 'float3', scaleX: 'float', scaleY: 'float', scaleZ: 'float' },
  matrix: { transform: 'matrix4d' },
} as const;
export type OpFamily = keyof typeof OP_FAMILIES;
type Names<T> = T extends unknown ? keyof T : never;
export type XformOpType = Names<(typeof OP_FAMILIES)[OpFamily]>;
/** Le type de valeur de chaque type d'op : `translate` → `double3`. */
export const OP_VALUE_TYPES = Object.assign({}, ...Object.values(OP_FAMILIES)) as Record<XformOpType, string>;

/** Les trois ops que les leçons ajoutent et changent, avec la valeur qui ne transforme rien. */
export const XFORM_OPS = {
  translate: { identity: [0, 0, 0] as Vec3 },
  rotateXYZ: { identity: [0, 0, 0] as Vec3 },
  scale: { identity: [1, 1, 1] as Vec3 },
} as const;
export type EditableOpType = keyof typeof XFORM_OPS;

const PREFIX = 'xformOp:';
export const ORDER = 'xformOpOrder';

/** Le nom de l'attribut d'un op : `translate` → `xformOp:translate`. */
export function opName(type: XformOpType): string {
  return PREFIX + type;
}
/** Comme le nom de la méthode de `UsdGeom.Xformable` qui crée l'op : `translate` → `AddTranslateOp`. */
export function addOpName(type: XformOpType): string {
  return `Add${type[0].toUpperCase()}${type.slice(1)}Op`;
}
/** Le type d'opération d'un attribut `xformOp:…` ; `undefined` pour un nom qui n'en est pas un (op suffixé compris). */
export function opType(name: string): XformOpType | undefined {
  const type = name.startsWith(PREFIX) ? name.slice(PREFIX.length) : '';
  return type in OP_VALUE_TYPES ? (type as XformOpType) : undefined;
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

const AXES = { X: 0, Y: 1, Z: 2 } as const;
const axisOf = (letter: string) => AXES[letter as keyof typeof AXES];

/** La rotation d'un quaternion (partie réelle, puis les trois imaginaires), ramené à la longueur 1. */
function quaternionMatrix([w, x, y, z]: number[]): Matrix4 {
  const length = Math.hypot(w, x, y, z) || 1;
  [w, x, y, z] = [w / length, x / length, y / length, z / length];
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 0,
    2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 0,
    2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y), 0,
    0, 0, 0, 1,
  ];
}

/**
 * La matrice d'un seul op, à partir des nombres de sa valeur, lus à la suite : un pour un op à un axe,
 * trois pour un triplet, quatre pour un quaternion, seize pour une matrice.
 * `rotateXYZ` tourne autour de X, puis de Y, puis de Z ; `rotateZYX` dans l'ordre inverse.
 */
export function opMatrix(type: XformOpType, numbers: number[]): Matrix4 {
  if (type === 'transform') return numbers.length === 16 ? [...numbers] : IDENTITY;
  if (type === 'orient') return numbers.length === 4 ? quaternionMatrix(numbers) : IDENTITY;
  const family = type.startsWith('translate') ? 'translate' : type.startsWith('scale') ? 'scale' : 'rotate';
  const letters = type.slice(family.length);
  // Un op à un axe se ramène à un triplet : sa valeur sur son axe, et ce qui ne change rien sur les deux autres.
  const triple: number[] = family === 'scale' ? [1, 1, 1] : [0, 0, 0];
  if (letters.length === 1) triple[axisOf(letters)] = numbers[0] ?? triple[0];
  else numbers.slice(0, 3).forEach((x, k) => (triple[k] = x));
  const [x, y, z] = triple;
  if (family === 'translate') return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  if (family === 'scale') return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  return [...letters].reduce((m, letter) => multiply(m, rotation(axisOf(letter), triple[axisOf(letter)])), IDENTITY);
}

export interface XformOp {
  /** Le nom de l'attribut : `xformOp:translate`. */
  name: string;
  type: XformOpType;
  /** La valeur lue, en triplet, pour `translate`, `rotateXYZ` et `scale` ; celle qui ne change rien si l'attribut n'en a pas. */
  value: Vec3;
  /** La valeur telle que Python l'affiche : `(4, 0, 0)`, `90.0` ; `None` si l'attribut n'en a pas. */
  text: string;
  /** La matrice de l'op seul. */
  matrix: Matrix4;
  /** Vrai si `xformOpOrder` cite l'op : lui seul s'applique alors. */
  ordered: boolean;
}

/** Les noms que liste `xformOpOrder`, dans l'ordre ; liste vide si l'attribut n'a pas de valeur. */
export function getXformOpOrder(prim: Prim): string[] {
  const value = getAttribute(prim, ORDER)?.value;
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function readOp(prim: Prim, name: string, ordered: boolean, time?: TimeCode, interpolation?: Interpolation): XformOp | undefined {
  const type = opType(name);
  const view = getAttribute(prim, name, time, interpolation);
  if (!type || !view) return undefined;
  // Les nombres de la valeur, à la suite : une matrice se lit ligne par ligne.
  const numbers = view.value === null ? [] : [view.value].flat(2).filter((c): c is number => typeof c === 'number');
  const identity = type in XFORM_OPS ? XFORM_OPS[type as EditableOpType].identity : ([0, 0, 0] as Vec3);
  const value = numbers.length === 3 ? (numbers as Vec3) : identity;
  return { name, type, value, text: pythonText(view.typeName, view.value), matrix: numbers.length ? opMatrix(type, numbers) : IDENTITY, ordered };
}

/** Comme `xformable.GetOrderedXformOps()` : les ops que cite `xformOpOrder`, dans cet ordre. */
export function getOrderedXformOps(prim: Prim, time?: TimeCode, interpolation?: Interpolation): XformOp[] {
  return getXformOpOrder(prim).flatMap((name) => readOp(prim, name, true, time, interpolation) ?? []);
}

/** Tous les ops écrits sur le prim : ceux de `xformOpOrder` d'abord, puis ceux que la liste ne cite pas. */
export function getXformOps(prim: Prim, time?: TimeCode, interpolation?: Interpolation): XformOp[] {
  const ordered = getOrderedXformOps(prim, time, interpolation);
  const others = prim.attributes
    .map((a) => a.name)
    .filter((name) => opType(name) && !ordered.some((op) => op.name === name))
    .sort();
  return [...ordered, ...others.flatMap((name) => readOp(prim, name, false, time, interpolation) ?? [])];
}

/** Comme `xformable.SetXformOpOrder(ops)` : écrit la liste des ops à appliquer. */
export function setXformOpOrder(prim: Prim, names: string[]): void {
  // Sur un `over` sans type, aucun schéma ne déclare la liste : le prim spec la déclare lui-même.
  createAttribute(prim, ORDER, 'token[]', ['uniform']);
  setAttribute(prim, ORDER, names);
}

/**
 * Comme `xformable.AddTranslateOp()` et ses voisins (`AddRotateXOp`, `AddOrientOp`…) : déclare l'attribut
 * de l'op, encore sans valeur, et ajoute son nom à la fin de `xformOpOrder`. Rend le nom de l'attribut.
 * Lève une erreur, comme pxr, si la liste cite déjà cet op.
 */
export function addXformOp(prim: Prim, type: XformOpType, value?: Value): string {
  const name = opName(type);
  const order = getXformOpOrder(prim);
  if (order.includes(name)) throw new Error(`The xformOp '${name}' already exists in xformOpOrder [${order.join(', ')}]`);
  if (!prim.attributes.some((a) => a.name === name)) prim.attributes.push({ name, typeName: OP_VALUE_TYPES[type], qualifiers: [] });
  setXformOpOrder(prim, [...order, name]);
  if (value !== undefined) setAttribute(prim, name, value);
  return name;
}

/**
 * Comme `xformable.GetLocalTransformation(time)` : la matrice du prim par rapport à son parent, au time
 * code donné ou hors animation. Le premier op de la liste est le plus extérieur : il déplace le repère
 * dans lequel les suivants agissent.
 */
export function getLocalTransformation(prim: Prim, time?: TimeCode, interpolation?: Interpolation): Matrix4 {
  return getOrderedXformOps(prim, time, interpolation).reduce((m, op) => multiply(op.matrix, m), IDENTITY);
}

/** Comme `xformable.TransformMightBeTimeVarying()` : un op de la liste porte plus d'un time sample. */
export function transformMightBeTimeVarying(prim: Prim): boolean {
  return getXformOpOrder(prim).some((name) => (getAttribute(prim, name)?.timeSamples.length ?? 0) > 1);
}

/** Les matrices après chaque op de la liste : le repère du prim, op après op. */
export function localSteps(prim: Prim): Matrix4[] {
  let m = IDENTITY;
  return getOrderedXformOps(prim).map((op) => (m = multiply(op.matrix, m)));
}

/** Comme `xformable.ComputeLocalToWorldTransform(time)` : la matrice locale, puis celles de tous les ancêtres. */
export function computeLocalToWorldTransform(stage: Stage, prim: Prim, time?: TimeCode, interpolation?: Interpolation): Matrix4 {
  const local = (p: Prim) => getLocalTransformation(p, time, interpolation);
  return [...ancestors(stage, prim)].reverse().reduce((m, ancestor) => multiply(m, local(ancestor)), local(prim));
}

/**
 * Les materials, comme `UsdShade` : un prim `Material`, ses prims `Shader`, les connexions entre leurs
 * attributs, et le binding qui relie une géométrie à son material.
 *
 * - Un shader porte ses réglages dans des attributs `inputs:` et ses résultats dans des attributs `outputs:`.
 * - Une connexion s'écrit sur l'attribut qui reçoit : `token outputs:surface.connect = </…/Surface.outputs:surface>`.
 * - Un binding est une relationship, `material:binding`, écrite sur la géométrie ou sur un de ses ancêtres.
 *
 * Hors périmètre : les bindings par collection (`material:binding:collection:…`), les bindings par purpose
 * (`material:binding:preview`, `material:binding:full`) et `bindMaterialAs` (un binding d'ancêtre plus fort
 * que celui de ses descendants).
 */
import { getAttribute } from './attributes';
import { getParentPath, getPrimPath, pathName } from './path';
import { getRelationships } from './relationships';
import { applyAPI, isA } from './schemas';
import type { Prim, Stage } from './stage';
import type { Value } from './values';

export const MATERIAL_BINDING_API = 'MaterialBindingAPI';
export const BINDING = 'material:binding';
export const INPUTS = 'inputs:';
export const OUTPUTS = 'outputs:';
/** L'identifiant du shader de prévisualisation que décrit la spécification USD. */
export const PREVIEW_SURFACE = 'UsdPreviewSurface';

/** Comme `attr.GetConnections()` : les paths des attributs auxquels celui-ci est branché. */
export function getConnections(prim: Prim, name: string): string[] {
  return [...(prim.attributes.find((a) => a.name === name)?.connections ?? [])];
}

/**
 * Comme `output.ConnectToSource(shader.ConnectableAPI(), "surface")` sur un prim spec : branche l'attribut
 * `name` du prim sur l'attribut `source` (un path d'attribut). L'attribut est déclaré s'il ne l'était pas.
 */
export function connect(prim: Prim, name: string, typeName: string, source: string): void {
  const known = prim.attributes.find((a) => a.name === name);
  if (known) known.connections = [source];
  else prim.attributes.push({ name, typeName, qualifiers: [], connections: [source] });
}

/** Comme `shader.GetInputs()` : les attributs `inputs:` du prim, par ordre alphabétique, sans leur préfixe. */
export function getInputs(prim: Prim): { name: string; typeName: string; value: Value | null }[] {
  return prim.attributes
    .filter((a) => a.name.startsWith(INPUTS))
    .map((a) => ({ name: a.name.slice(INPUTS.length), typeName: a.typeName, value: getAttribute(prim, a.name)?.value ?? null }))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
}

/** Comme `shader.GetIdAttr().Get()` : l'identifiant du shader, `UsdPreviewSurface` par exemple. */
export function getShaderId(prim: Prim): string | undefined {
  return (getAttribute(prim, 'info:id')?.value as string | null) ?? undefined;
}

/**
 * Comme `material.ComputeSurfaceSource()` : le shader branché sur `outputs:surface` du material, et le nom
 * de la sortie du shader. La connexion est suivie tant qu'elle mène à la sortie d'un autre réseau.
 */
export function computeSurfaceSource(stage: Stage, material: Prim): { shader: Prim; output: string } | undefined {
  let prim: Prim | undefined = material;
  let name = `${OUTPUTS}surface`;
  for (let hops = 0; prim && hops < 16; hops++) {
    const source: string | undefined = getConnections(prim, name)[0];
    if (!source) return undefined;
    prim = stage.getPrimAtPath(getPrimPath(source));
    name = pathName(source);
    if (prim?.typeName === 'Shader') return { shader: prim, output: name.startsWith(OUTPUTS) ? name.slice(OUTPUTS.length) : name };
  }
  return undefined;
}

/** Comme `UsdShade.MaterialBindingAPI(prim).GetDirectBinding().GetMaterialPath()` : la cible écrite sur ce prim. */
export function getDirectBinding(prim: Prim): string | undefined {
  return getRelationships(prim).find((rel) => rel.name === BINDING)?.targets[0];
}

/**
 * Comme `UsdShade.MaterialBindingAPI.Apply(prim).Bind(material)` sur un prim spec : inscrit l'API schema et
 * écrit `rel material:binding = </path du material>`.
 */
export function bind(prim: Prim, material: string): void {
  applyAPI(prim, MATERIAL_BINDING_API);
  const known = prim.attributes.find((a) => a.name === BINDING);
  if (known) Object.assign(known, { typeName: 'rel', qualifiers: [], value: `<${material}>` });
  else prim.attributes.push({ typeName: 'rel', name: BINDING, qualifiers: [], value: `<${material}>` });
}

/**
 * Comme `UsdShade.MaterialBindingAPI(prim).UnbindDirectBinding()` sur un prim spec : la relationship reste,
 * bloquée (`rel material:binding = None`), et le prim retombe sur le binding de ses ancêtres.
 */
export function unbind(prim: Prim): void {
  const known = prim.attributes.find((a) => a.name === BINDING);
  if (known) Object.assign(known, { typeName: 'rel', qualifiers: [], value: 'None' });
  else prim.attributes.push({ typeName: 'rel', name: BINDING, qualifiers: [], value: 'None' });
}

/**
 * Comme `UsdShade.MaterialBindingAPI(prim).ComputeBoundMaterial()` : le binding le plus proche décide, celui
 * du prim, sinon celui de son plus proche ancêtre qui en écrit un. Rend le path de la relationship retenue
 * et celui du material ; le material est `undefined` si la cible n'est pas un prim Material.
 */
export function computeBoundMaterial(stage: Stage, prim: Prim): { material?: string; binding: string } | undefined {
  for (let path = prim.path; path && path !== '/'; path = getParentPath(path)) {
    const holder = stage.getPrimAtPath(path);
    const target = holder && getDirectBinding(holder);
    if (!target) continue;
    const material = stage.getPrimAtPath(target);
    return { material: material && isA(material, 'Material') ? target : undefined, binding: `${path}.${BINDING}` };
  }
  return undefined;
}

/**
 * La couleur que le material d'un prim donne à sa surface : l'input `diffuseColor` du shader branché sur
 * `outputs:surface`, quand ce shader est un `UsdPreviewSurface`. `undefined` sans material ou sans cet input.
 */
export function boundDiffuseColor(stage: Stage, prim: Prim): [number, number, number] | undefined {
  const bound = computeBoundMaterial(stage, prim)?.material;
  const material = bound ? stage.getPrimAtPath(bound) : undefined;
  const shader = material && computeSurfaceSource(stage, material)?.shader;
  if (!shader || getShaderId(shader) !== PREVIEW_SURFACE) return undefined;
  const color = getAttribute(shader, `${INPUTS}diffuseColor`)?.value;
  return Array.isArray(color) && color.length === 3 && color.every((c) => typeof c === 'number') ? (color as [number, number, number]) : undefined;
}

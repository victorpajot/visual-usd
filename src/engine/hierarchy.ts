/**
 * Se déplacer dans l'arbre des prims, et ce qu'un prim reçoit de ses ancêtres.
 *
 * Les noms suivent l'API Python : `prim.GetParent()` devient `getParent(stage, prim)`,
 * `Usd.PrimRange(prim)` devient `primRange(prim)`, `UsdGeom.Imageable(prim).ComputeVisibility()` devient
 * `computeVisibility(stage, prim)`.
 */
import { getAttribute, type AttributeView } from './attributes';
import { getParentPath, getPrefixes, getPrimPath, isPropertyPath, pathName, ROOT_PATH } from './path';
import type { Prim, Stage } from './stage';

/**
 * Comme `prim.GetParent()`. Pour un prim placé sous le root, pxr rend le pseudo-root, de path `/` : aucun
 * fichier ne le définit, et le mini moteur rend `undefined`.
 */
export function getParent(stage: Stage, prim: Prim): Prim | undefined {
  const parent = getParentPath(prim.path);
  return parent === ROOT_PATH ? undefined : stage.getPrimAtPath(parent);
}

/** Comme `prim.GetChildren()` : les enfants définis, dans l'ordre du fichier. */
export function getChildren(prim: Prim): Prim[] {
  return prim.children.filter((p) => p.specifier === 'def');
}

/** Comme `prim.GetChild(name)` ; `undefined` si aucun enfant ne porte ce nom. */
export function getChild(prim: Prim, name: string): Prim | undefined {
  return getChildren(prim).find((p) => p.name === name);
}

/** Comme `Usd.PrimRange(prim)` : le prim puis tous ses descendants, le parent avant ses enfants. */
export function primRange(prim: Prim): Prim[] {
  return [prim, ...getChildren(prim).flatMap(primRange)];
}

/** Les ancêtres d'un prim, du plus haut à son parent. */
export function ancestors(stage: Stage, prim: Prim): Prim[] {
  return getPrefixes(prim.path)
    .slice(0, -1)
    .map((path) => stage.getPrimAtPath(path)!);
}

/** Comme `stage.GetAttributeAtPath(path)` ; `undefined` si le path ne désigne pas un attribut d'un prim du stage. */
export function getAttributeAtPath(stage: Stage, path: string): AttributeView | undefined {
  if (!isPropertyPath(path)) return undefined;
  const prim = stage.getPrimAtPath(getPrimPath(path));
  return prim ? getAttribute(prim, pathName(path)) : undefined;
}

/** Le plus haut prim `invisible` parmi le prim et ses ancêtres : celui qui le cache ; `undefined` s'il est visible. */
export function hiddenBy(stage: Stage, prim: Prim): Prim | undefined {
  return [...ancestors(stage, prim), prim].find((p) => getAttribute(p, 'visibility')?.value === 'invisible');
}

/**
 * Comme `UsdGeom.Imageable(prim).ComputeVisibility()` : `invisible` si le prim ou l'un de ses ancêtres
 * l'est, sinon `inherited`.
 */
export function computeVisibility(stage: Stage, prim: Prim): 'inherited' | 'invisible' {
  return hiddenBy(stage, prim) ? 'invisible' : 'inherited';
}

export type Purpose = 'default' | 'render' | 'proxy' | 'guide';

/**
 * Comme `UsdGeom.Imageable(prim).ComputePurpose()` : le purpose écrit sur le prim, sinon celui du plus proche
 * ancêtre qui en écrit un, sinon `default`.
 */
export function computePurpose(stage: Stage, prim: Prim): Purpose {
  const authored = [prim, ...ancestors(stage, prim).reverse()].map((p) => getAttribute(p, 'purpose')).find((view) => view?.authored);
  return (authored?.value as Purpose | undefined) ?? 'default';
}

/**
 * Comme `prim.IsDefined()` : le prim et tous ses ancêtres portent un genre qui définit (`def` ou `class`).
 * Un prim fait seulement d'`over` existe (`IsValid()`), mais il n'est pas défini.
 */
export function isDefined(stage: Stage, prim: Prim): boolean {
  return [...ancestors(stage, prim), prim].every((p) => p.specifier !== 'over');
}

/** Comme `prim.IsAbstract()` : le prim ou l'un de ses ancêtres est une `class`. */
export function isAbstract(stage: Stage, prim: Prim): boolean {
  return [...ancestors(stage, prim), prim].some((p) => p.specifier === 'class');
}

/** Comme `prim.GetSpecifier()`, tel que Python l'affiche : `Sdf.SpecifierDef`, `Sdf.SpecifierOver` ou `Sdf.SpecifierClass`. */
export function specifierName(specifier: Prim['specifier']): string {
  return `Sdf.Specifier${specifier[0].toUpperCase()}${specifier.slice(1)}`;
}

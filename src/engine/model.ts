/**
 * Les kinds et la model hierarchy, comme `Usd.ModelAPI` et `Kind.Registry` dans pxr.
 *
 * Un kind est une métadonnée de prim : `component` (un asset complet), `group` et `assembly` (un prim qui
 * rassemble des assets), `subcomponent` (une partie nommée d'un component). Un prim est un model si son kind
 * est un kind de model et si son parent est le root ou un group : la model hierarchy part du root sans trou.
 */
import type { Prim, Stage } from './stage';

/** Les kinds que pxr connaît d'origine, comme `Kind.Tokens`. */
export const KINDS = ['component', 'group', 'assembly', 'subcomponent'] as const;
export type Kind = (typeof KINDS)[number];

/** Écrit le kind sur un prim spec, comme `Usd.ModelAPI(prim).SetKind(kind)`. */
export function setKind(prim: Prim, kind: string): void {
  prim.kind = kind;
}

/** Le kind du prim, comme `Usd.ModelAPI(prim).GetKind()` : une chaîne vide s'il n'en a pas. */
export function getKind(prim: Prim): string {
  return prim.kind ?? '';
}

/** `assembly` est un `group` ; `group` et `component` sont des `model` ; `subcomponent` n'en est pas un. Comme `Kind.Registry.IsA`. */
export function kindIsA(kind: string, base: 'model' | 'group' | 'component' | 'subcomponent'): boolean {
  if (base === 'model') return kind === 'component' || kind === 'group' || kind === 'assembly';
  if (base === 'group') return kind === 'group' || kind === 'assembly';
  return kind === base;
}

function parentOf(stage: Stage, prim: Prim): Prim | undefined {
  const cut = prim.path.lastIndexOf('/');
  return cut > 0 ? stage.getPrimAtPath(prim.path.slice(0, cut)) : undefined;
}

/** Comme `prim.IsModel()` : un kind de model, sous le root ou sous un group. */
export function isModel(stage: Stage, prim: Prim): boolean {
  if (!kindIsA(getKind(prim), 'model')) return false;
  const parent = parentOf(stage, prim);
  return prim.path.lastIndexOf('/') === 0 || (parent !== undefined && isGroup(stage, parent));
}

/** Comme `prim.IsGroup()` : un model dont le kind est `group` ou `assembly`. */
export function isGroup(stage: Stage, prim: Prim): boolean {
  return kindIsA(getKind(prim), 'group') && isModel(stage, prim);
}

/** Comme `prim.IsComponent()` : un model dont le kind est `component`. */
export function isComponent(stage: Stage, prim: Prim): boolean {
  return kindIsA(getKind(prim), 'component') && isModel(stage, prim);
}

/** Comme `prim.IsSubComponent()` : le kind est `subcomponent`. */
export function isSubComponent(prim: Prim): boolean {
  return kindIsA(getKind(prim), 'subcomponent');
}

/** Comme `stage.Traverse(Usd.PrimIsModel)` : les models du stage, sans descendre sous un prim qui n'en est pas un. */
export function traverseModels(stage: Stage): Prim[] {
  return stage.traverse().filter((prim) => isModel(stage, prim));
}

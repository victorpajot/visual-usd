/**
 * Le PointInstancer, comme `UsdGeom.PointInstancer` dans pxr.
 *
 * Un PointInstancer est un seul prim qui place beaucoup de copies : `prototypes` (une relationship) désigne
 * les prims à copier, `protoIndices` dit lequel chaque copie montre, `positions`, `orientations` et `scales`
 * la placent. Une copie se désigne par son rang, ou par son id (`ids`) ; `invisibleIds` en cache.
 */
import { getAttribute, type TimeCode } from './attributes';
import { getTargets } from './relationships';
import type { Prim } from './stage';
import { IDENTITY, multiply, opMatrix, type Matrix4 } from './xform';

const numbers = (prim: Prim, name: string, time?: TimeCode): number[] => {
  const value = getAttribute(prim, name, time)?.value;
  return Array.isArray(value) ? (value as number[]) : [];
};
const tuples = (prim: Prim, name: string, time?: TimeCode): number[][] => {
  const value = getAttribute(prim, name, time)?.value;
  return Array.isArray(value) ? (value as number[][]) : [];
};

/** Comme `instancer.GetInstanceCount()` : le nombre de copies, celui des valeurs de `protoIndices`. */
export function getInstanceCount(prim: Prim, time?: TimeCode): number {
  return numbers(prim, 'protoIndices', time).length;
}

/** Comme `instancer.GetPrototypesRel().GetTargets()`. */
export function getPrototypePaths(prim: Prim): string[] {
  return getTargets(prim, 'prototypes');
}

/** Les ids des copies : ceux de `ids`, sinon le rang de chaque copie. */
export function getIds(prim: Prim, time?: TimeCode): number[] {
  const ids = numbers(prim, 'ids', time);
  return ids.length ? ids : Array.from({ length: getInstanceCount(prim, time) }, (_, k) => k);
}

/**
 * Comme `instancer.ComputeMaskAtTime(time)` : vrai pour chaque copie visible, celles dont l'id n'est pas dans
 * `invisibleIds`. Une liste vide quand aucune copie n'est cachée, comme pxr.
 */
export function computeMask(prim: Prim, time?: TimeCode): boolean[] {
  const hidden = new Set(numbers(prim, 'invisibleIds', time));
  const mask = getIds(prim, time).map((id) => !hidden.has(id));
  return mask.every(Boolean) ? [] : mask;
}

/** Vrai pour chaque copie visible, une valeur par copie même quand aucune n'est cachée. */
export function visibleCopies(prim: Prim, time?: TimeCode): boolean[] {
  const mask = computeMask(prim, time);
  return mask.length ? mask : Array.from({ length: getInstanceCount(prim, time) }, () => true);
}

/**
 * Comme `instancer.ComputeInstanceTransformsAtTime(time, time)` : la matrice de chaque copie dans le repère
 * du PointInstancer. Son échelle, puis son orientation, puis sa position. Une liste vide si `positions` n'a pas
 * une valeur par copie.
 */
export function computeInstanceTransforms(prim: Prim, time?: TimeCode): Matrix4[] {
  const positions = tuples(prim, 'positions', time);
  const scales = tuples(prim, 'scales', time);
  const orientations = tuples(prim, 'orientations', time);
  const count = getInstanceCount(prim, time);
  // pxr ne rend aucune matrice quand `positions` n'a pas une valeur par copie, et ignore un tableau `scales`
  // ou `orientations` qui n'a pas la bonne taille.
  if (positions.length !== count) return [];
  const scaled = scales.length === count;
  const oriented = orientations.length === count;
  return Array.from({ length: count }, (_, k) => {
    let matrix = IDENTITY;
    if (scaled) matrix = multiply(matrix, opMatrix('scale', scales[k]));
    if (oriented) matrix = multiply(matrix, opMatrix('orient', orientations[k]));
    matrix = multiply(matrix, opMatrix('translate', positions[k]));
    return matrix;
  });
}

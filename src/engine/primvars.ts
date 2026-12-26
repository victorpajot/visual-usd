/**
 * Les primvars : des attributs du namespace `primvars:` que le moteur de rendu transmet aux shaders. Chaque
 * primvar a une interpolation, qui dit combien de valeurs il porte et où elles se posent sur la géométrie.
 *
 * Comme `UsdGeom.PrimvarsAPI` et `UsdGeom.Primvar` de pxr, limité à ce que les leçons enseignent.
 */
import { getAttribute, type AttributeView } from './attributes';
import { ancestors } from './hierarchy';
import type { Prim, Stage } from './stage';
import type { Value } from './values';

export type PrimvarInterpolation = 'constant' | 'uniform' | 'varying' | 'vertex' | 'faceVarying';
/** Comme les valeurs que `UsdGeom.Primvar.IsValidInterpolation` accepte. */
export const INTERPOLATIONS: PrimvarInterpolation[] = ['constant', 'uniform', 'varying', 'vertex', 'faceVarying'];
const PREFIX = 'primvars:';

/** Le nom complet de l'attribut d'un primvar : `displayColor` devient `primvars:displayColor`. */
export function primvarAttributeName(name: string): string {
  return name.startsWith(PREFIX) ? name : PREFIX + name;
}

/** Comme `primvar.GetInterpolation()` : l'interpolation écrite, sinon `constant`. */
export function getInterpolation(prim: Prim, name: string): PrimvarInterpolation {
  const written = prim.attributes.find((a) => a.name === primvarAttributeName(name))?.interpolation;
  return (written as PrimvarInterpolation | undefined) ?? 'constant';
}

/** Comme `primvar.HasAuthoredInterpolation()`. */
export function hasAuthoredInterpolation(prim: Prim, name: string): boolean {
  return Boolean(prim.attributes.find((a) => a.name === primvarAttributeName(name))?.interpolation);
}

/** Comme `primvar.SetInterpolation(interpolation)` : écrit la métadonnée sur l'attribut du prim spec. */
export function setInterpolation(prim: Prim, name: string, interpolation: PrimvarInterpolation): void {
  const attribute = prim.attributes.find((a) => a.name === primvarAttributeName(name));
  if (!attribute) throw new Error(`Le prim ${prim.path} n'écrit pas le primvar « ${name} »`);
  attribute.interpolation = interpolation;
}

/** Comme `UsdGeom.PrimvarsAPI(prim).HasPrimvar(name)` : le prim lui-même écrit ce primvar. */
export function hasPrimvar(prim: Prim, name: string): boolean {
  return prim.attributes.some((a) => a.name === primvarAttributeName(name));
}

/**
 * Comme `UsdGeom.PrimvarsAPI(prim).FindPrimvarWithInheritance(name)` : le primvar du prim s'il a une valeur,
 * sinon celui du plus proche ancêtre qui en écrit un `constant`. Seuls les primvars `constant` se transmettent.
 */
export function findPrimvarWithInheritance(stage: Stage, prim: Prim, name: string): { prim: Prim; view: AttributeView } | undefined {
  const attribute = primvarAttributeName(name);
  const own = getAttribute(prim, attribute);
  if (own?.authored) return { prim, view: own };
  for (const ancestor of ancestors(stage, prim).reverse()) {
    const view = getAttribute(ancestor, attribute);
    if (view?.authored && getInterpolation(ancestor, name) === 'constant') return { prim: ancestor, view };
  }
  return undefined;
}

export type Vec3 = [number, number, number];
/** La topologie d'un Mesh : ses points, et pour chaque face les numéros de ses points. */
export interface MeshTopology {
  points: Vec3[];
  faces: number[][];
}

/** Les points et les faces d'un Mesh, lus dans `points`, `faceVertexCounts` et `faceVertexIndices` ; `undefined` s'il en manque. */
export function meshTopology(prim: Prim): MeshTopology | undefined {
  const read = (name: string) => getAttribute(prim, name)?.value;
  const [points, counts, indices] = [read('points'), read('faceVertexCounts'), read('faceVertexIndices')];
  if (!Array.isArray(points) || !Array.isArray(counts) || !Array.isArray(indices)) return undefined;
  const faces: number[][] = [];
  let at = 0;
  for (const count of counts as number[]) {
    faces.push((indices as number[]).slice(at, at + count));
    at += count;
  }
  return { points: points as Vec3[], faces };
}

/** Comme `mesh.GetFaceCount()`. */
export function faceCount(topology: MeshTopology): number {
  return topology.faces.length;
}

/** Le nombre de valeurs qu'un primvar doit porter sur ce mesh, selon son interpolation. */
export function expectedCount(topology: MeshTopology, interpolation: PrimvarInterpolation): number {
  if (interpolation === 'constant') return 1;
  if (interpolation === 'uniform') return topology.faces.length;
  if (interpolation === 'faceVarying') return topology.faces.reduce((sum, face) => sum + face.length, 0);
  return topology.points.length;
}

/**
 * Les valeurs d'un primvar, ramenées aux coins des faces : pour chaque face, une valeur par coin. C'est ce
 * qu'un moteur de rendu fait avant d'interpoler à l'intérieur de la face. Si le nombre de valeurs ne
 * correspond pas à l'interpolation, la première valeur sert partout.
 */
export function cornerValues(topology: MeshTopology, values: Value[], interpolation: PrimvarInterpolation): Value[][] {
  const valid = values.length === expectedCount(topology, interpolation);
  let corner = 0;
  return topology.faces.map((face, f) =>
    face.map((point) => {
      const k = corner++;
      if (!valid || interpolation === 'constant') return values[0];
      if (interpolation === 'uniform') return values[f];
      if (interpolation === 'faceVarying') return values[k];
      return values[point];
    }),
  );
}

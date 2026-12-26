/**
 * Ce qu'il faut pour dessiner un stage : pour chaque prim géométrique visible, sa forme, ses dimensions
 * et sa couleur, lues dans ses attributs (valeur écrite ou fallback du schéma).
 * Ce n'est pas Hydra : seulement de quoi situer les prims dans la vue 3D des leçons.
 */
import { getAttribute, type TimeCode } from './attributes';
import type { Interpolation } from './values';
import { computePurpose, type Purpose } from './hierarchy';
import { cornerValues, getInterpolation, meshTopology, type Vec3 } from './primvars';
import type { Prim, Stage } from './stage';
import { computeLocalToWorldTransform, type Matrix4 } from './xform';

export interface Drawable {
  path: string;
  shape: 'Sphere' | 'Cube' | 'Cone' | 'Cylinder' | 'Mesh';
  radius: number;
  /** Le côté d'un Cube. */
  size: number;
  height: number;
  axis: 'X' | 'Y' | 'Z';
  /** La matrice du prim dans le monde (seize nombres, comme `Gf.Matrix4d`) : ses xformOps et ceux de ses ancêtres. */
  matrix: Matrix4;
  /** `primvars:displayColor` (son premier élément) ; absent si l'attribut n'a pas de valeur. */
  color?: [number, number, number];
  /** Pour un Mesh : ses points, ses faces, et la couleur de chaque coin de chaque face selon l'interpolation de `displayColor`. */
  mesh?: { points: Vec3[]; faces: number[][]; colors?: Vec3[][] };
}

const SHAPES = new Set(['Sphere', 'Cube', 'Cone', 'Cylinder', 'Mesh']);

/** Les attributs que le dessin suit : en changer un change la vue 3D. */
export const DRAWN_ATTRIBUTES = ['radius', 'size', 'height', 'axis', 'visibility', 'primvars:displayColor'];

/** Les purposes que les vues des leçons dessinent quand rien n'est précisé : ceux d'un moteur de rendu. */
export const RENDER_PURPOSES: Purpose[] = ['default', 'render'];

/**
 * Les prims à dessiner, au time code donné ou hors animation. Un prim `invisible` ne se dessine pas, ni
 * aucun de ses descendants. Seuls les prims dont le purpose est dans `purposes` sont dessinés, comme un
 * viewport ou un moteur de rendu choisit ceux qu'il montre.
 */
export function drawables(stage: Stage, time?: TimeCode, interpolation?: Interpolation, purposes: Purpose[] = RENDER_PURPOSES): Drawable[] {
  const out: Drawable[] = [];
  const read = (prim: Prim, name: string) => getAttribute(prim, name, time, interpolation)?.value;
  const num = (prim: Prim, name: string) => Number(read(prim, name) ?? 0);
  const visit = (prims: Prim[]) => {
    for (const prim of prims) {
      if (prim.specifier !== 'def') continue;
      if (read(prim, 'visibility') === 'invisible') continue;
      if (SHAPES.has(prim.typeName) && purposes.includes(computePurpose(stage, prim))) {
        const colors = read(prim, 'primvars:displayColor');
        const first = Array.isArray(colors) && Array.isArray(colors[0]) ? (colors[0] as [number, number, number]) : undefined;
        // Un Mesh sans points ni faces n'a rien à dessiner.
        const topology = prim.typeName === 'Mesh' ? meshTopology(prim) : undefined;
        if (prim.typeName === 'Mesh' && !topology?.faces.length) {
          visit(prim.children);
          continue;
        }
        out.push({
          path: prim.path,
          shape: prim.typeName as Drawable['shape'],
          radius: num(prim, 'radius'),
          size: num(prim, 'size'),
          height: num(prim, 'height'),
          axis: (read(prim, 'axis') as Drawable['axis']) ?? 'Z',
          matrix: computeLocalToWorldTransform(stage, prim, time, interpolation),
          color: first,
          ...(topology ? { mesh: { ...topology, colors: first ? (cornerValues(topology, colors as Vec3[], getInterpolation(prim, 'displayColor')) as Vec3[][]) : undefined } } : {}),
        });
      }
      visit(prim.children);
    }
  };
  visit(stage.rootPrims);
  return out;
}

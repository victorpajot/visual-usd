/**
 * Ce qu'il faut pour dessiner un stage : pour chaque prim géométrique visible, sa forme, ses dimensions
 * et sa couleur, lues dans ses attributs (valeur écrite ou fallback du schéma).
 * Ce n'est pas Hydra : seulement de quoi situer les prims dans la vue 3D des leçons.
 */
import { getAttribute } from './attributes';
import type { Prim, Stage } from './stage';
import { computeLocalToWorldTransform, type Matrix4 } from './xform';

export interface Drawable {
  path: string;
  shape: 'Sphere' | 'Cube' | 'Cone' | 'Cylinder';
  radius: number;
  /** Le côté d'un Cube. */
  size: number;
  height: number;
  axis: 'X' | 'Y' | 'Z';
  /** La matrice du prim dans le monde (seize nombres, comme `Gf.Matrix4d`) : ses xformOps et ceux de ses ancêtres. */
  matrix: Matrix4;
  /** `primvars:displayColor` (son premier élément) ; absent si l'attribut n'a pas de valeur. */
  color?: [number, number, number];
}

const SHAPES = new Set(['Sphere', 'Cube', 'Cone', 'Cylinder']);

/** Les attributs que le dessin suit : en changer un change la vue 3D. */
export const DRAWN_ATTRIBUTES = ['radius', 'size', 'height', 'axis', 'visibility', 'primvars:displayColor'];

/** Les prims à dessiner. Un prim `invisible` ne se dessine pas, ni aucun de ses descendants. */
export function drawables(stage: Stage): Drawable[] {
  const out: Drawable[] = [];
  const num = (prim: Prim, name: string) => Number(getAttribute(prim, name)?.value ?? 0);
  const visit = (prims: Prim[]) => {
    for (const prim of prims) {
      if (prim.specifier !== 'def') continue;
      if (getAttribute(prim, 'visibility')?.value === 'invisible') continue;
      if (SHAPES.has(prim.typeName)) {
        const colors = getAttribute(prim, 'primvars:displayColor')?.value;
        const first = Array.isArray(colors) && Array.isArray(colors[0]) ? (colors[0] as [number, number, number]) : undefined;
        out.push({
          path: prim.path,
          shape: prim.typeName as Drawable['shape'],
          radius: num(prim, 'radius'),
          size: num(prim, 'size'),
          height: num(prim, 'height'),
          axis: (getAttribute(prim, 'axis')?.value as Drawable['axis']) ?? 'Z',
          matrix: computeLocalToWorldTransform(stage, prim),
          color: first,
        });
      }
      visit(prim.children);
    }
  };
  visit(stage.rootPrims);
  return out;
}

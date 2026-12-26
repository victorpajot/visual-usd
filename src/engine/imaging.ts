/**
 * Ce qu'il faut pour dessiner un stage : pour chaque prim géométrique visible, sa forme, ses dimensions
 * et sa couleur, lues dans ses attributs (valeur écrite ou fallback du schéma).
 * Ce n'est pas Hydra : seulement de quoi situer les prims dans la vue 3D des leçons.
 */
import { boundDiffuseColor } from './shade';
import { lightRig, receivedLight, shade, type Rgb } from './lights';
import { getAttribute, type TimeCode } from './attributes';
import type { Interpolation } from './values';
import { computePurpose, type Purpose } from './hierarchy';
import { cornerValues, getInterpolation, meshTopology, type Vec3 } from './primvars';
import type { Prim, Stage } from './stage';
import { computeInstanceTransforms, getPrototypePaths, visibleCopies } from './pointInstancer';
import { computeLocalToWorldTransform, getLocalTransformation, multiply, type Matrix4 } from './xform';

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
  /**
   * La couleur du prim : le `diffuseColor` de son material s'il en a un, sinon `primvars:displayColor` (son
   * premier élément) ; absente sans l'un ni l'autre. Quand le stage a des lampes, elle est multipliée par la
   * lumière que le prim reçoit de celles qui l'éclairent.
   */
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
 * viewport ou un moteur de rendu choisit ceux qu'il montre. `renderContext` nomme la sortie du material que
 * le dessin lit, comme un render delegate nomme la sienne (`glslfx` pour Storm) ; sans nom, l'universelle.
 */
export function drawables(stage: Stage, time?: TimeCode, interpolation?: Interpolation, purposes: Purpose[] = RENDER_PURPOSES, renderContext = ''): Drawable[] {
  const out: Drawable[] = [];
  const read = (prim: Prim, name: string) => getAttribute(prim, name, time, interpolation)?.value;
  const num = (prim: Prim, name: string) => Number(read(prim, name) ?? 0);
  /** Où poser un prim : sa matrice dans le monde, et le path sous lequel le dessin le range. */
  type Place = { matrix: (prim: Prim) => Matrix4; path: (prim: Prim) => string };
  const world: Place = { matrix: (prim) => computeLocalToWorldTransform(stage, prim, time, interpolation), path: (prim) => prim.path };
  // Les lampes du stage : chaque prim dessiné reçoit la somme de celles qui l'éclairent (light linking).
  const rig = lightRig(stage);
  const visit = (prims: Prim[], place: Place = world) => {
    for (const prim of prims) {
      if (prim.specifier !== 'def') continue;
      if (read(prim, 'visibility') === 'invisible') continue;
      if (prim.typeName === 'PointInstancer') {
        // Un PointInstancer dessine ses copies ; ce qu'il contient ne se dessine pas à sa propre place.
        if (place === world) instances(prim);
        continue;
      }
      if (SHAPES.has(prim.typeName) && purposes.includes(computePurpose(stage, prim))) {
        const colors = read(prim, 'primvars:displayColor');
        // Un material relié au prim décide de sa couleur ; sans material, c'est `displayColor`.
        const shaded = boundDiffuseColor(stage, prim, renderContext);
        const light = receivedLight(rig, prim.path);
        const lit = (color: Vec3): Vec3 => shade(color as Rgb, light);
        const surface = shaded ?? (Array.isArray(colors) && Array.isArray(colors[0]) ? (colors[0] as [number, number, number]) : undefined);
        const first = surface && lit(surface);
        // Un Mesh sans points ni faces n'a rien à dessiner.
        const topology = prim.typeName === 'Mesh' ? meshTopology(prim) : undefined;
        if (prim.typeName === 'Mesh' && !topology?.faces.length) {
          visit(prim.children, place);
          continue;
        }
        out.push({
          path: place.path(prim),
          shape: prim.typeName as Drawable['shape'],
          radius: num(prim, 'radius'),
          size: num(prim, 'size'),
          height: num(prim, 'height'),
          axis: (read(prim, 'axis') as Drawable['axis']) ?? 'Z',
          matrix: place.matrix(prim),
          color: first,
          ...(topology ? { mesh: { ...topology, colors: shaded ? topology.faces.map((face) => face.map(() => lit(shaded))) : first ? (cornerValues(topology, colors as Vec3[], getInterpolation(prim, 'displayColor')) as Vec3[][]).map((face) => face.map(lit)) : undefined } } : {}),
        });
      }
      visit(prim.children, place);
    }
  };
  /**
   * Les copies d'un PointInstancer : pour chacune, son prototype, posé par la matrice de la copie puis par
   * celle du PointInstancer. Le path d'une copie n'existe pas dans USD : le dessin la range sous
   * `path du PointInstancer#rang`.
   */
  const instances = (instancer: Prim) => {
    const prototypes = getPrototypePaths(instancer).map((path) => stage.getPrimAtPath(path));
    const indices = (read(instancer, 'protoIndices') as number[] | undefined) ?? [];
    const transforms = computeInstanceTransforms(instancer, time);
    const mask = visibleCopies(instancer, time);
    const toWorld = computeLocalToWorldTransform(stage, instancer, time, interpolation);
    indices.forEach((index, k) => {
      const root = prototypes[index];
      if (!root || !mask[k] || !transforms[k]) return;
      // La matrice d'un prim du prototype par rapport au parent du prototype : ses xformOps et ceux de ses ancêtres, jusqu'à la racine du prototype.
      const relative = (prim: Prim): Matrix4 => {
        const local = getLocalTransformation(prim, time, interpolation);
        const parent = prim === root ? undefined : stage.getPrimAtPath(prim.path.slice(0, prim.path.lastIndexOf('/')));
        return parent ? multiply(local, relative(parent)) : local;
      };
      visit([root], { matrix: (prim) => multiply(multiply(relative(prim), transforms[k]), toWorld), path: (prim) => `${instancer.path}#${k}${prim.path.slice(root.path.length)}` });
    });
  };
  visit(stage.rootPrims);
  return out;
}

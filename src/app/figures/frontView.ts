/**
 * La vue de face d'un prim : son contour une fois placé par sa matrice, projeté sur le plan XY (Z vient
 * vers le lecteur). Sert aux dessins des leçons, là où la vue 3D serait trop lourde.
 */
import type { Drawable } from '../../engine/imaging';
import { transformPoint, type Matrix4, type Vec3 } from '../../engine/xform';

/** Un repère à dessiner : celui que donne une matrice, avec son nom. */
export interface SketchFrame {
  matrix: Matrix4;
  label?: string;
  /** Un repère de passage, dessiné estompé. */
  faint?: boolean;
}
/** Un déplacement à dessiner, d'un point à un autre. */
export interface SketchArrow {
  from: Vec3;
  to: Vec3;
  label?: string;
}

const TURN = 24;
const circle = (radius: number, at: number, axis: 'X' | 'Y' | 'Z'): Vec3[] =>
  Array.from({ length: TURN }, (_, k): Vec3 => {
    const a = (2 * Math.PI * k) / TURN;
    const [u, v] = [radius * Math.cos(a), radius * Math.sin(a)];
    return axis === 'X' ? [at, u, v] : axis === 'Y' ? [v, at, u] : [u, v, at];
  });

/** Des points de la surface du prim, dans son propre repère : assez pour que leur enveloppe donne son contour. */
function surfacePoints(d: Drawable): Vec3[] {
  if (d.shape === 'Mesh') return d.mesh?.points ?? [];
  if (d.shape === 'Cube') {
    const h = d.size / 2;
    return [-h, h].flatMap((x) => [-h, h].flatMap((y) => [-h, h].map((z): Vec3 => [x, y, z])));
  }
  if (d.shape === 'Sphere') return Array.from({ length: 9 }, (_, k) => (Math.PI * (k - 4)) / 9).flatMap((lat) => circle(d.radius * Math.cos(lat), d.radius * Math.sin(lat), 'Y'));
  const base = circle(d.radius, -d.height / 2, d.axis);
  if (d.shape === 'Cylinder') return [...base, ...circle(d.radius, d.height / 2, d.axis)];
  // Un cône : sa base, et sa pointe du côté positif de l'axe.
  return [...base, ...circle(0, d.height / 2, d.axis).slice(0, 1)];
}

/** L'enveloppe convexe de points du plan, dans l'ordre de son tour. */
function hull(points: [number, number][]): [number, number][] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 1e-12) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** Le contour du prim vu de face : des points (x, y) du monde, Y vers le haut. */
export function outline(d: Drawable): [number, number][] {
  return hull(surfacePoints(d).map((p) => transformPoint(d.matrix, p)).map(([x, y]) => [x, y]));
}

/** Un nombre tel qu'un dessin l'écrit : le bruit du calcul est arrondi, deux décimales au plus. */
export function num(x: number): string {
  const rounded = Math.round(x * 100) / 100;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}
/** Un triplet tel que Python l'affiche : `(4, 0, 0)`. */
export function vecText(v: readonly number[]): string {
  return `(${v.map(num).join(', ')})`;
}

<script lang="ts">
  /**
   * Un Mesh vu de dessus : X va vers la droite, Z vers le bas. Chaque face est remplie par les valeurs de ses
   * coins, avec le dégradé qu'un moteur de rendu fait entre elles. Des pastilles montrent où un primvar pose
   * ses valeurs selon son interpolation ; des numéros nomment les points, les coins ou les faces.
   */
  import type { MeshTopology, PrimvarInterpolation, Vec3 } from '../../engine/primvars';
  import { colorToHex } from '../../engine/values';
  import Prose from '../Prose.svelte';

  let {
    topology,
    colors,
    where,
    numbers,
    title,
  }: {
    topology: MeshTopology;
    /** La couleur de chaque coin de chaque face. Sans elle, les faces sont grises. */
    colors?: Vec3[][];
    /** Où le primvar pose ses valeurs : une pastille par valeur. */
    where?: PrimvarInterpolation;
    numbers?: 'points' | 'corners' | 'faces';
    title?: string;
  } = $props();

  const CELLS = 8;
  const PAD = 1.4;
  const xy = (p: Vec3): [number, number] => [p[0], p[2]];
  const mix = (a: number[], b: number[], t: number) => a.map((v, k) => v + (b[k] - v) * t);
  const center = (list: [number, number][]): [number, number] => [list.reduce((s, p) => s + p[0], 0) / list.length, list.reduce((s, p) => s + p[1], 0) / list.length];
  const toward = (p: [number, number], c: [number, number], t: number): [number, number] => [p[0] + (c[0] - p[0]) * t, p[1] + (c[1] - p[1]) * t];

  const corners = $derived(topology.faces.map((face) => face.map((point) => xy(topology.points[point]))));
  const box = $derived.by(() => {
    const all = topology.points.map(xy);
    const xs = all.map((p) => p[0]);
    const ys = all.map((p) => p[1]);
    return { x: Math.min(...xs) - PAD, y: Math.min(...ys) - PAD, w: Math.max(...xs) - Math.min(...xs) + 2 * PAD, h: Math.max(...ys) - Math.min(...ys) + 2 * PAD };
  });
  /** Une face à quatre coins, découpée en cases : dans chacune, la couleur interpolée entre les quatre coins. */
  const cells = $derived(
    corners.flatMap((face, f) => {
      const tint = colors?.[f];
      if (!tint || face.length !== 4) return [];
      const at = (list: number[][], u: number, v: number) => mix(mix(list[0], list[3], u), mix(list[1], list[2], u), v);
      const out: { points: string; fill: string }[] = [];
      for (let i = 0; i < CELLS; i++) {
        for (let j = 0; j < CELLS; j++) {
          const quad = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ].map(([a, b]) => at(face, a / CELLS, b / CELLS));
          out.push({ points: quad.map((p) => p.join(',')).join(' '), fill: colorToHex(at(tint, (i + 0.5) / CELLS, (j + 0.5) / CELLS) as number[]) });
        }
      }
      return out;
    }),
  );
  const outlines = $derived(corners.map((face, f) => ({ points: face.map((p) => p.join(',')).join(' '), flat: colors?.[f] && face.length !== 4 ? colorToHex(colors[f][0] as number[]) : undefined })));
  /** Les pastilles : une par valeur du primvar, posée là où elle s'applique. */
  const spots = $derived.by(() => {
    if (!where) return [];
    const tint = (f: number, k: number) => (colors?.[f]?.[k] ? colorToHex(colors[f][k] as number[]) : 'var(--sourd)');
    if (where === 'constant') return [{ at: center(topology.points.map(xy)), fill: tint(0, 0) }];
    if (where === 'uniform') return corners.map((face, f) => ({ at: center(face), fill: tint(f, 0) }));
    if (where === 'faceVarying') return corners.flatMap((face, f) => face.map((p, k) => ({ at: toward(p, center(face), 0.22), fill: tint(f, k) })));
    return topology.points.map((p, point) => {
      const f = topology.faces.findIndex((face) => face.includes(point));
      return { at: xy(p), fill: f < 0 ? 'var(--sourd)' : tint(f, topology.faces[f].indexOf(point)) };
    });
  });
  const labels = $derived.by(() => {
    const middle = center(topology.points.map(xy));
    // Le numéro d'un point se pose hors du mesh, du côté opposé à son centre.
    if (numbers === 'points') return topology.points.map((p, k) => ({ at: [p[0] + 0.6 * Math.sign(p[0] - middle[0]), p[2] + 0.85 * Math.sign(p[2] - middle[1])] as [number, number], text: String(k), tone: 'point' }));
    if (numbers === 'faces') return corners.map((face, f) => ({ at: center(face), text: String(f), tone: 'face' }));
    if (numbers === 'corners') {
      let k = 0;
      return corners.flatMap((face) => face.map((p) => ({ at: toward(p, center(face), 0.3), text: String(k++), tone: 'corner' })));
    }
    return [];
  });
</script>

<figure class="mesh">
  {#if title}<figcaption><Prose text={title} inline /></figcaption>{/if}
  <svg viewBox="{box.x} {box.y} {box.w} {box.h}" role="img" aria-label={title ?? 'Mesh'}>
    {#each cells as c, k (k)}<polygon points={c.points} fill={c.fill} stroke={c.fill} stroke-width="0.03" />{/each}
    {#each outlines as o, k (k)}<polygon class="face" points={o.points} fill={o.flat ?? (colors ? 'none' : 'var(--surface-2)')} />{/each}
    {#each spots as s, k (k)}<circle class="spot" cx={s.at[0]} cy={s.at[1]} r="0.42" fill={s.fill} />{/each}
    {#each labels as l, k (k)}<text class={l.tone} x={l.at[0]} y={l.at[1]}>{l.text}</text>{/each}
  </svg>
</figure>

<style>
  .mesh { margin: 0; display: grid; gap: 6px; }
  figcaption { color: var(--text-dim); font-size: 0.85rem; }
  svg { width: 100%; height: auto; display: block; border: 1px solid var(--border); border-radius: 10px; background: var(--bg); }
  .face { stroke: var(--text); stroke-width: 0.08; stroke-linejoin: round; }
  .spot { stroke: var(--text); stroke-width: 0.1; }
  text { font: 700 0.9px var(--font-mono); text-anchor: middle; dominant-baseline: central; fill: var(--text); }
  text.point { fill: var(--vert); }
  text.corner { fill: var(--rose); font-size: 0.8px; }
</style>

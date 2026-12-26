<script lang="ts">
  /**
   * Vue de face du stage, prims placés : chaque prim est dessiné par son contour, à l'échelle, sur un
   * quadrillage d'une unité. X va vers la droite, Y vers le haut, Z vient vers le lecteur.
   *
   * Un dessin montre un changement : l'état d'avant en pointillé (`ghost`), les déplacements en flèches,
   * et les repères que donnent les matrices (X en rouge, Y en vert, comme dans la vue 3D).
   */
  import type { Purpose } from '../../engine/hierarchy';
  import { drawables } from '../../engine/imaging';
  import type { Stage } from '../../engine/stage';
  import { colorToHex, type Interpolation } from '../../engine/values';
  import { transformPoint } from '../../engine/xform';
  import type { Locale } from '../../lessons/types';
  import { uiText } from '../i18n.svelte';
  import { outline, type SketchArrow, type SketchFrame } from './frontView';

  let {
    stage,
    locale,
    ghost,
    mark,
    frames = [],
    arrows = [],
    bounds = [-4, -2, 7, 5],
    time,
    interpolation,
    purposes,
    renderContext,
  }: {
    stage: Stage;
    locale: Locale;
    /** Le stage d'avant : les prims qui ont bougé depuis y sont dessinés en pointillé. */
    ghost?: Stage;
    /** Les paths des prims dont parle la ligne ; les autres sont estompés. */
    mark?: string[];
    frames?: SketchFrame[];
    arrows?: SketchArrow[];
    /** Le cadre, en unités du monde : x et y du coin bas gauche, puis du coin haut droit. */
    bounds?: [number, number, number, number];
    /** Le time code du dessin ; sans lui, les valeurs hors animation. Le stage d'avant (`ghost`) reste hors animation. */
    time?: number;
    interpolation?: Interpolation;
    /** Les purposes dessinés ; sans eux, ceux d'un moteur de rendu (default et render). */
    purposes?: Purpose[];
    /** Le render context que le dessin lit sur chaque material ; sans lui, la sortie universelle. */
    renderContext?: string;
  } = $props();

  const css = (c?: [number, number, number]) => (c ? colorToHex(c) : 'var(--sourd)');
  const points = (list: [number, number][]) => list.map(([x, y]) => `${x},${-y}`).join(' ');
  const shapes = $derived(drawables(stage, time, interpolation, purposes, renderContext).map((d) => ({ path: d.path, color: css(d.color), points: points(outline(d)), on: !mark || mark.some((m) => d.path === m || d.path.startsWith(`${m}#`)) })));
  const before = $derived(
    ghost
      ? drawables(ghost, undefined, undefined, purposes, renderContext)
          .map((d) => ({ path: d.path, points: points(outline(d)) }))
          .filter((g) => shapes.find((s) => s.path === g.path)?.points !== g.points)
      : [],
  );
  const [x0, y0, x1, y1] = $derived(bounds);
  const xs = $derived(Array.from({ length: Math.floor(x1) - Math.ceil(x0) + 1 }, (_, k) => Math.ceil(x0) + k));
  const ys = $derived(Array.from({ length: Math.floor(y1) - Math.ceil(y0) + 1 }, (_, k) => Math.ceil(y0) + k));

  const gizmos = $derived(
    frames.map((f) => {
      const [o, x, y] = [transformPoint(f.matrix, [0, 0, 0]), transformPoint(f.matrix, [1, 0, 0]), transformPoint(f.matrix, [0, 1, 0])];
      return { ...f, o, x, y };
    }),
  );
  /** Une flèche : son trait, raccourci pour laisser la place à sa pointe, et les trois sommets de la pointe. */
  const HEAD = 0.32;
  const drawn = $derived(
    arrows
      .map((a) => {
        const [dx, dy] = [a.to[0] - a.from[0], a.to[1] - a.from[1]];
        const length = Math.hypot(dx, dy);
        const [ux, uy] = length ? [dx / length, dy / length] : [0, 0];
        const [bx, by] = [a.to[0] - ux * HEAD, a.to[1] - uy * HEAD];
        const head: [number, number][] = [[a.to[0], a.to[1]], [bx - uy * HEAD * 0.45, by + ux * HEAD * 0.45], [bx + uy * HEAD * 0.45, by - ux * HEAD * 0.45]];
        // L'étiquette se place à côté du milieu du trait, du côté gauche de la flèche : sous un trait qui va vers
        // la gauche, à gauche d'un trait qui monte.
        const side = Math.abs(uy) > Math.abs(ux);
        const anchor = !side ? 'middle' : uy > 0 ? 'end' : 'start';
        return { ...a, length, bx, by, head: points(head), anchor, lx: (a.from[0] + a.to[0]) / 2 - uy * (side ? 0.3 : 0.42), ly: (a.from[1] + a.to[1]) / 2 + ux * 0.42 };
      })
      .filter((a) => a.length > HEAD),
  );
</script>

<svg viewBox={`${x0} ${-y1} ${x1 - x0} ${y1 - y0}`} style:max-width={`${(x1 - x0) * 36}px`} role="img" aria-label={uiText(locale, 'frontView')}>
  {#each xs as k (k)}<line class={['grid', { axis: k === 0 }]} x1={k} y1={-y0} x2={k} y2={-y1} />{/each}
  {#each ys as k (k)}<line class={['grid', { axis: k === 0 }]} x1={x0} y1={-k} x2={x1} y2={-k} />{/each}
  {#each before as g (g.path)}<polygon class="ghost" points={g.points} />{/each}
  {#each shapes as s (s.path)}<polygon class={['shape', { off: !s.on }]} points={s.points} style:stroke={s.color} style:fill={s.color} />{/each}
  {#each drawn as a, k (k)}
    <line class="arrow" x1={a.from[0]} y1={-a.from[1]} x2={a.bx} y2={-a.by} />
    <polygon class="head" points={a.head} />
    {#if a.label}<text class="val" x={a.lx} y={-a.ly} text-anchor={a.anchor} dominant-baseline="middle">{a.label}</text>{/if}
  {/each}
  {#each gizmos as g, k (k)}
    <g class={{ faint: g.faint }}>
      <line class="gx" x1={g.o[0]} y1={-g.o[1]} x2={g.x[0]} y2={-g.x[1]} />
      <line class="gy" x1={g.o[0]} y1={-g.o[1]} x2={g.y[0]} y2={-g.y[1]} />
      <circle class="go" cx={g.o[0]} cy={-g.o[1]} r="0.09" />
      {#if g.label}<text class="name" x={g.o[0] - 0.18} y={-g.o[1] + 0.5} text-anchor="end">{g.label}</text>{/if}
    </g>
  {/each}
</svg>

<style>
  svg { display: block; width: 100%; margin: 0 auto; background: var(--encre-2); border: 1px solid var(--border); border-radius: var(--radius); }
  .grid { stroke: var(--trait); stroke-width: 0.02; }
  .grid.axis { stroke-width: 0.05; }
  .shape { fill-opacity: 0.3; stroke-width: 0.06; stroke-linejoin: round; }
  .shape.off { fill-opacity: 0.08; stroke-opacity: 0.35; }
  .ghost { fill: none; stroke: var(--sourd); stroke-width: 0.045; stroke-dasharray: 0.16 0.12; opacity: 0.8; }
  .arrow { stroke: var(--rose); stroke-width: 0.07; stroke-linecap: round; }
  .head { fill: var(--rose); }
  .gx { stroke: var(--rouge); stroke-width: 0.08; stroke-linecap: round; }
  .gy { stroke: var(--vert); stroke-width: 0.08; stroke-linecap: round; }
  .go { fill: var(--texte); }
  .faint { opacity: 0.45; }
  text { font: 700 0.36px var(--font-mono); paint-order: stroke; stroke: var(--encre-2); stroke-width: 0.12px; }
  .val { fill: var(--rose); }
  .name { fill: var(--or); }
</style>

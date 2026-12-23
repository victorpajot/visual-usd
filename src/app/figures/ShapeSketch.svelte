<script lang="ts">
  /**
   * Vue de face du stage, en deux dimensions : chaque Sphere est un cercle de son rayon, chaque Cube un
   * carré de son côté, à l'origine et à l'échelle sur un quadrillage d'une unité. Sert de dessin aux lignes
   * des cas pratiques, là où la vue 3D serait trop lourde.
   */
  import { drawables } from '../../engine/imaging';
  import type { Stage } from '../../engine/stage';
  import type { Locale } from '../../lessons/types';
  import { uiText } from '../i18n.svelte';

  let {
    stage,
    locale,
    radiusOf,
    ghostRadius,
  }: {
    stage: Stage;
    locale: Locale;
    /** Le path de la Sphere dont le rayon est coté. */
    radiusOf?: string;
    /** Un rayon dessiné en pointillé : celui que la sphère n'a pas encore. */
    ghostRadius?: number;
  } = $props();

  const shapes = $derived(drawables(stage));
  const HALF = 3.8;
  const ticks = [-3, -2, -1, 0, 1, 2, 3];
  const css = (c?: [number, number, number]) => (c ? `rgb(${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255)).join(' ')})` : 'var(--sourd)');
  const measured = $derived(shapes.find((s) => s.path === radiusOf && s.shape === 'Sphere'));
  // La valeur telle que Python l'affiche : un double garde sa virgule.
  const num = (x: number) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
</script>

<svg viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`} role="img" aria-label={uiText(locale, 'frontView')}>
  {#each ticks as k (k)}
    <line class={['grid', { axis: k === 0 }]} x1={k} y1={-HALF} x2={k} y2={HALF} />
    <line class={['grid', { axis: k === 0 }]} x1={-HALF} y1={k} x2={HALF} y2={k} />
  {/each}
  {#each shapes as s (s.path)}
    {#if s.shape === 'Cube'}
      <rect class="shape" x={-s.size / 2} y={-s.size / 2} width={s.size} height={s.size} style:stroke={css(s.color)} style:fill={css(s.color)} />
    {:else if s.shape === 'Sphere'}
      <circle class="shape" r={s.radius} style:stroke={css(s.color)} style:fill={css(s.color)} />
    {/if}
  {/each}
  {#if ghostRadius}<circle class="ghost" r={ghostRadius} />{/if}
  {#if measured}
    <line class="measure" x1="0" y1="0" x2={measured.radius} y2="0" />
    <circle class="pin" r="0.07" />
    <circle class="pin" cx={measured.radius} r="0.07" />
    <text x="0" y={-measured.radius - 0.18} text-anchor="middle"><tspan class="aname">radius</tspan> <tspan class="val">{num(measured.radius)}</tspan></text>
  {/if}
</svg>

<style>
  svg { display: block; width: 100%; max-width: 240px; margin: 0 auto; background: var(--encre-2); border: 1px solid var(--border); border-radius: var(--radius); }
  .grid { stroke: var(--trait); stroke-width: 0.02; }
  .grid.axis { stroke-width: 0.045; }
  .shape { fill-opacity: 0.3; stroke-width: 0.06; }
  .ghost { fill: none; stroke: var(--rose); stroke-width: 0.05; stroke-dasharray: 0.16 0.12; }
  .measure { stroke: var(--rose); stroke-width: 0.06; }
  .pin { fill: var(--rose); }
  text { font: 700 0.36px var(--font-mono); paint-order: stroke; stroke: var(--encre-2); stroke-width: 0.12px; }
  .aname { fill: var(--orange); }
  .val { fill: var(--rose); }
</style>

<script lang="ts">
  /**
   * La valeur d'un attribut selon le time code : ses time samples (les points), et ce que `Get(time)` rend
   * entre eux et autour d'eux (le trait), interpolé ou tenu. Un carreau par time code et par unité.
   */
  import { valueAtTime, type Interpolation } from '../../engine/values';
  import type { Locale } from '../../lessons/types';
  import { uiText } from '../i18n.svelte';
  import { num } from './frontView';

  let {
    samples,
    locale,
    interpolation = 'linear',
    line = true,
    cursor,
    names = false,
    defaultValue,
    label,
  }: {
    /** Les time samples : [time code, valeur], par time code croissant. */
    samples: [number, number][];
    locale: Locale;
    interpolation?: Interpolation;
    /** Le trait de ce que `Get(time)` rend ; sans lui, les time samples seuls. */
    line?: boolean;
    /** Le time code d'une lecture : un trait vertical, et la valeur lue. */
    cursor?: number;
    /** Nomme les termes de la formule sur les deux time samples voisins du curseur. */
    names?: boolean;
    /** La valeur par défaut : un trait horizontal en pointillé. */
    defaultValue?: number;
    /** Le nom de la valeur portée en hauteur. */
    label?: string;
  } = $props();

  const times = $derived(samples.map(([time]) => time));
  const [t0, t1] = $derived([Math.floor(Math.min(...times)) - 1, Math.ceil(Math.max(...times)) + 1]);
  const all = $derived([...samples.map(([, v]) => v), ...(defaultValue !== undefined ? [defaultValue] : [])]);
  const [v0, v1] = $derived([Math.floor(Math.min(...all)) - 1, Math.ceil(Math.max(...all)) + 1]);
  const ts = $derived(Array.from({ length: t1 - t0 + 1 }, (_, k) => t0 + k));
  const vs = $derived(Array.from({ length: v1 - v0 + 1 }, (_, k) => v0 + k));
  const at = (time: number) => valueAtTime('double', samples, time, interpolation) as number;
  /** Le trait : de la gauche du cadre à sa droite, en passant par chaque time sample (et par ses marches, s'il est tenu). */
  const path = $derived.by(() => {
    const points: [number, number][] = [[t0, samples[0][1]]];
    samples.forEach(([time, value], k) => {
      if (interpolation === 'held' && k > 0) points.push([time, samples[k - 1][1]]);
      points.push([time, value]);
    });
    points.push([t1, samples[samples.length - 1][1]]);
    return points.map(([x, y]) => `${x},${-y}`).join(' ');
  });
  const read = $derived(cursor === undefined ? undefined : at(cursor));
  /** Les deux time samples qui encadrent le curseur, pour la formule. */
  const around = $derived.by(() => {
    if (!names || cursor === undefined) return undefined;
    const k = samples.findIndex(([time], n) => time <= cursor && n + 1 < samples.length && cursor < samples[n + 1][0]);
    return k < 0 ? undefined : [samples[k], samples[k + 1]];
  });
  const PAD = { left: 1.1, right: 0.5, top: 0.95, bottom: 0.9 };
</script>

<svg viewBox={`${t0 - PAD.left} ${-v1 - PAD.top} ${t1 - t0 + PAD.left + PAD.right} ${v1 - v0 + PAD.top + PAD.bottom}`} style:max-width={`${(t1 - t0 + PAD.left + PAD.right) * 38}px`} role="img" aria-label={uiText(locale, 'timeCurve')}>
  {#each ts as k (k)}<line class="grid" x1={k} y1={-v0} x2={k} y2={-v1} /><text class="tick" x={k} y={-v0 + 0.5} text-anchor="middle">{k}</text>{/each}
  {#each vs as k (k)}<line class="grid" x1={t0} y1={-k} x2={t1} y2={-k} /><text class="tick" x={t0 - 0.2} y={-k} text-anchor="end" dominant-baseline="middle">{k}</text>{/each}
  <text class="axis" x={t1} y={-v0 + 0.85} text-anchor="end">time code</text>
  {#if label}<text class="axis" x={t0 - PAD.left + 0.15} y={-v1 - 0.5}>{label}</text>{/if}
  {#if defaultValue !== undefined}<line class="default" x1={t0} y1={-defaultValue} x2={t1} y2={-defaultValue} />{/if}
  {#if line}<polyline class="curve" points={path} />{/if}
  {#if cursor !== undefined && read !== undefined}
    <line class="cursor" x1={cursor} y1={-v0} x2={cursor} y2={-v1} />
    <circle class="read" cx={cursor} cy={-read} r="0.2" />
    <text class="val" x={cursor + 0.3} y={-read - 0.35}>{num(read)}</text>
  {/if}
  {#each samples as [time, value] (time)}<circle class="sample" cx={time} cy={-value} r="0.14" />{/each}
  {#if around}
    {#each around as [time, value], k (time)}
      <text class="name" x={time} y={-value - 0.35} text-anchor={k ? 'start' : 'end'}>{`t${k}, v${k}`}</text>
    {/each}
    <text class="name" x={cursor} y={-v0 - 0.2} text-anchor="middle">t</text>
  {/if}
</svg>

<style>
  svg { display: block; width: 100%; margin: 0 auto; background: var(--encre-2); border: 1px solid var(--border); border-radius: var(--radius); }
  .grid { stroke: var(--trait); stroke-width: 0.02; }
  .curve { fill: none; stroke: var(--rose); stroke-width: 0.07; stroke-linejoin: round; stroke-linecap: round; opacity: 0.75; }
  .default { stroke: var(--ciel); stroke-width: 0.05; stroke-dasharray: 0.18 0.14; }
  .sample { fill: var(--ciel); stroke: var(--encre-2); stroke-width: 0.04; }
  .cursor { stroke: var(--texte); stroke-width: 0.04; stroke-dasharray: 0.12 0.1; opacity: 0.7; }
  .read { fill: var(--rose); stroke: var(--encre-2); stroke-width: 0.05; }
  text { font: 600 0.34px var(--font-mono); paint-order: stroke; stroke: var(--encre-2); stroke-width: 0.1px; }
  .tick { fill: var(--sourd); font-weight: 500; }
  .axis { fill: var(--sourd); font-weight: 500; font-size: 0.3px; }
  .val { fill: var(--rose); font-size: 0.4px; font-weight: 700; }
  .name { fill: var(--texte); }
</style>

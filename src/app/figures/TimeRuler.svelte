<script lang="ts">
  /**
   * La plage du plan sur une réglette : un cran par time code, le plan entre `startTimeCode` et
   * `endTimeCode`, et la durée que couvre la réglette d'après `timeCodesPerSecond`.
   */
  import type { Stage } from '../../engine/stage';
  import type { Locale } from '../../lessons/types';

  let { stage, locale }: { stage: Stage; locale: Locale } = $props();
  const [start, end] = $derived([stage.getStartTimeCode(), stage.getEndTimeCode()]);
  const tcps = $derived(stage.getTimeCodesPerSecond());
  const ticks = $derived(Array.from({ length: end - start + 3 }, (_, k) => start - 1 + k));
  const LABEL = { fr: 'La plage du plan', en: 'The range of the shot' };
</script>

<svg viewBox={`${start - 1.7} -1.5 ${end - start + 3.6} 3.1`} style:max-width={`${(end - start + 3.6) * 38}px`} role="img" aria-label={LABEL[locale]}>
  <rect class="shot" x={start} y="-0.5" width={end - start} height="1" />
  {#each ticks as k (k)}
    <line class="tick" x1={k} y1="-0.5" x2={k} y2="0.5" />
    <text class="num" x={k} y="-0.75" text-anchor="middle">{k}</text>
  {/each}
  <text class="name" x={start - 1.5} y="-1.15">startTimeCode</text>
  <text class="name" x={end + 1.75} y="-1.15" text-anchor="end">endTimeCode</text>
  <text class="sec" x={start - 1.5} y="1.05">0 s</text>
  <text class="sec" x={end + 1.75} y="1.05" text-anchor="end">{end - start + 2} ÷ {tcps} s</text>
  <text class="sec" x={(start + end) / 2} y="1.4" text-anchor="middle">timeCodesPerSecond = {tcps}</text>
</svg>

<style>
  svg { display: block; width: 100%; margin: 0 auto; background: var(--encre-2); border: 1px solid var(--border); border-radius: var(--radius); }
  .shot { fill: color-mix(in srgb, var(--ciel) 18%, transparent); stroke: var(--ciel); stroke-width: 0.05; }
  .tick { stroke: var(--sourd); stroke-width: 0.03; }
  text { font: 600 0.32px var(--font-mono); }
  .num { fill: var(--texte); }
  .name { fill: var(--ciel); font-size: 0.3px; }
  .sec { fill: var(--sourd); font-weight: 500; font-size: 0.3px; }
</style>

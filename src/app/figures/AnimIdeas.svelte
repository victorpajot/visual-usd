<script lang="ts">
  /**
   * Les schémas de l'idée de la leçon « animation » : les time samples de Ball, ce que la lecture rend entre
   * eux, la valeur par défaut à côté d'eux, et la plage du plan. Le deuxième sert aussi à l'onglet Formule,
   * avec les noms de ses termes.
   */
  import { getAttribute } from '../../engine/attributes';
  import { exportPrimToString } from '../../engine/usda';
  import { pythonText } from '../../engine/values';
  import type { Locale } from '../../lessons/types';
  import { BALL, END, START, TRANSLATE, buildStage } from '../../lessons/06-animation';
  import TimeCurve from './TimeCurve.svelte';
  import TimeRuler from './TimeRuler.svelte';
  import UsdaSnippet from './UsdaSnippet.svelte';

  let { which, locale }: { which: 'samples' | 'interpolation' | 'default' | 'range' | 'formula'; locale: Locale } = $props();
  const stage = buildStage();
  const ball = stage.getPrimAtPath(BALL)!;
  const view = getAttribute(ball, TRANSLATE)!;
  /** La hauteur de Ball : le `y` de sa translation, à chaque time sample. */
  const heights = view.timeSamples.map(([time, value]): [number, number] => [time, (value as number[])[1]]);
  const text = (time?: number) => pythonText(view.typeName, getAttribute(ball, TRANSLATE, time)!.value);
  const L = {
    fr: { height: 'y de xformOp:translate', linear: 'linear : en ligne droite', held: 'held : tenue', noTime: 'sans time code', atTime: 'à un time code', default: 'valeur par défaut', samples: 'time samples' },
    en: { height: 'y of xformOp:translate', linear: 'linear: a straight line', held: 'held', noTime: 'no time code', atTime: 'at a time code', default: 'default value', samples: 'time samples' },
  };
  const l = $derived(L[locale]);
</script>

<div class="stack">
  {#if which === 'samples'}
    <TimeCurve samples={heights} {locale} line={false} label={l.height} />
    <UsdaSnippet text={exportPrimToString(ball)} markBlock="timeSamples" wrap />
  {:else if which === 'interpolation'}
    <div class="pair"><span class="cap">{l.linear}</span><TimeCurve samples={heights} {locale} label={l.height} /></div>
    <div class="pair"><span class="cap">{l.held}</span><TimeCurve samples={heights} {locale} interpolation="held" label={l.height} /></div>
  {:else if which === 'formula'}
    <TimeCurve samples={heights} {locale} cursor={2} names label={l.height} />
  {:else if which === 'default'}
    <ul class="reads">
      <li><code>Get()</code><span class="arrow">→</span><b>{text()}</b><span class="src">{l.default}</span></li>
      <li><code>Get(4)</code><span class="arrow">→</span><b>{text(4)}</b><span class="src">{l.samples}</span></li>
    </ul>
    <TimeCurve samples={heights} {locale} defaultValue={(view.defaultValue as number[])[1]} label={l.height} />
  {:else}
    <TimeRuler {stage} {locale} />
    <UsdaSnippet text={['#usda 1.0', '(', `    endTimeCode = ${END}`, `    startTimeCode = ${START}`, ')'].join('\n')} mark="TimeCode" />
  {/if}
</div>

<style>
  .stack { display: flex; flex-direction: column; gap: 8px; }
  .pair { display: flex; flex-direction: column; gap: 6px; }
  .cap { color: var(--text-dim); font: 600 0.85rem var(--font-mono); }
  .reads { list-style: none; margin: 0; padding: 8px 12px; display: flex; flex-direction: column; gap: 6px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); font: 600 0.9rem var(--font-mono); }
  .reads li { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .reads code { background: none; padding: 0; }
  .reads b { color: var(--rose); }
  .arrow { color: var(--text-dim); }
  .src { margin-left: auto; padding: 1px 7px; border: 1px solid currentColor; border-radius: 999px; color: var(--ciel); font: 600 0.72rem var(--font); white-space: nowrap; }
</style>

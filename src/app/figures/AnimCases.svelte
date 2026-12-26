<script lang="ts">
  /**
   * Les quatre cas pratiques de la leçon « animation », rejoués par le mini moteur pour les valeurs que le
   * lecteur change sur place : écrire trois time samples, lire à un time code, lire la valeur par défaut,
   * écrire la plage du plan.
   */
  import { getAttribute } from '../../engine/attributes';
  import { exportPrimToString, exportToString } from '../../engine/usda';
  import { pythonText } from '../../engine/values';
  import { computeLocalToWorldTransform, extractTranslation } from '../../engine/xform';
  import type { Locale } from '../../lessons/types';
  import { BALL, CRATE, END, START, TIMES, TRANSLATE, buildStage } from '../../lessons/06-animation';
  import { vecText } from './frontView';
  import Stepper from './Stepper.svelte';
  import TimeCurve from './TimeCurve.svelte';
  import TimeRuler from './TimeRuler.svelte';
  import UsdaSnippet from './UsdaSnippet.svelte';
  import WorkedLine from './WorkedLine.svelte';
  import XformSketch from './XformSketch.svelte';
  import { animUi } from './animUi.svelte';

  let { which, locale }: { which: 'writeSamples' | 'readAtTime' | 'defaultValueCases' | 'timeRangeCases'; locale: Locale } = $props();

  const before = buildStage(0);
  const sampled = $derived(buildStage(1, animUi));
  const ranged = $derived(buildStage(2, animUi));
  const ball = $derived(sampled.getPrimAtPath(BALL)!);
  const view = $derived(getAttribute(ball, TRANSLATE)!);
  const heights = $derived(view.timeSamples.map(([time, value]): [number, number] => [time, (value as number[])[1]]));
  const read = (time?: number, held = false) => pythonText(view.typeName, getAttribute(ball, TRANSLATE, time, held ? 'held' : 'linear')!.value);
  const world = $derived(extractTranslation(computeLocalToWorldTransform(ranged, ranged.getPrimAtPath(BALL)!, animUi.time)));
  const crate = $derived(sampled.getPrimAtPath(CRATE)!);
  /** Les premières lignes du fichier : ses métadonnées, jusqu'à la parenthèse qui les referme. */
  const header = $derived(exportToString(ranged).split('\n').slice(0, 5).join('\n'));

  const L = {
    fr: {
      three: 'Trois time samples sur la translation de Ball',
      peak: 'Hauteur au time code 4',
      rises: 'Ball décolle de Crate, monte, puis se repose.',
      inFile: 'Ce que le {{ciel:fichier}} écrit',
      block: 'Un bloc `timeSamples` sous la {{rose:valeur}} par défaut, une ligne par time code.',
      readAt: 'Lire à un time code',
      time: 'Time code',
      between: 'Entre deux time samples, la valeur est interpolée. Avant le premier et après le dernier, elle est tenue.',
      held: 'La même lecture, valeurs tenues',
      heldNote: "La valeur d'un time sample dure jusqu'au suivant. Ce réglage appartient au stage ouvert : le fichier ne l'écrit pas.",
      inWorld: 'La place de Ball dans le monde, à ce time code',
      follows: 'Le déplacement de Props reste le même à tous les time codes.',
      noTime: 'Lire sans time code',
      defaultStays: "La {{rose:valeur}} par défaut, écrite à la leçon précédente. C'est aussi ce que rend `Get(Usd.TimeCode.Default())`.",
      noSample: 'Un attribut sans time sample',
      everywhere: 'Sa valeur par défaut vaut à tous les time codes.',
      range: 'Le premier et le dernier time code du plan',
      meta: 'Deux métadonnées, entre les parenthèses qui ouvrent le fichier.',
      rate: 'La cadence',
      seconds: (n: number, tcps: number) => `Le fichier n'en écrit pas : 24 par défaut. La réglette va du time code ${START - 1} au time code ${n + 1} : ${n + 2 - START} ÷ ${tcps} de seconde.`,
      height: 'y de xformOp:translate',
    },
    en: {
      three: 'Three time samples on the translation of Ball',
      peak: 'Height at time code 4',
      rises: 'Ball takes off from Crate, rises, then lands again.',
      inFile: 'What the {{ciel:file}} writes',
      block: 'A `timeSamples` block under the default {{rose:value}}, one line per time code.',
      readAt: 'Read at a time code',
      time: 'Time code',
      between: 'Between two time samples, the value is interpolated. Before the first and after the last, it is held.',
      held: 'The same read, with held values',
      heldNote: 'The value of a time sample lasts until the next one. This setting belongs to the open stage: the file does not write it.',
      inWorld: 'The place of Ball in the world, at that time code',
      follows: 'The move of Props stays the same at every time code.',
      noTime: 'Read with no time code',
      defaultStays: 'The default {{rose:value}}, written in the previous lesson. It is also what `Get(Usd.TimeCode.Default())` returns.',
      noSample: 'An attribute with no time sample',
      everywhere: 'Its default value holds at every time code.',
      range: 'The first and the last time code of the shot',
      meta: 'Two metadata, between the parentheses that open the file.',
      rate: 'The rate',
      seconds: (n: number, tcps: number) => `The file writes none: 24 by default. The ruler goes from time code ${START - 1} to time code ${n + 1}: ${n + 2 - START} ÷ ${tcps} of a second.`,
      height: 'y of xformOp:translate',
    },
  };
  const l = $derived(L[locale]);
</script>

{#snippet timeStepper()}
  <div class="ctl"><span>{l.time}</span><Stepper value={animUi.time} min={START - 1} max={END + 1} label={l.time} onchange={(t) => (animUi.time = t)} /></div>
{/snippet}

<div class="worked">
  {#if which === 'writeSamples'}
    <WorkedLine name={l.three} value={`ball = stage.GetPrimAtPath({{vert:"${BALL}"}})\n\ntranslation = ball\u200b.GetAttribute(\u200b"${TRANSLATE}")\n\ntranslation.Set({{rose:(0, 2, 0)}}, ${TIMES[0]})\n\ntranslation.Set({{rose:${vecText([0, animUi.peak, 0])}}}, ${TIMES[1]})\n\ntranslation.Set({{rose:(0, 2, 0)}}, ${TIMES[2]})`} note={l.rises}>
      <div class="ctl"><span>{l.peak}</span><Stepper value={animUi.peak} min={3} max={6} label={l.peak} onchange={(y) => (animUi.peak = y)} /></div>
      <TimeCurve samples={heights} {locale} line={false} label={l.height} />
    </WorkedLine>
    <WorkedLine name={l.inFile} value={l.block}>
      <UsdaSnippet text={exportPrimToString(ball)} markBlock="timeSamples" wrap />
    </WorkedLine>
  {:else if which === 'readAtTime'}
    <WorkedLine name={l.readAt} value={`translation.Get(${animUi.time}) → {{rose:${read(animUi.time)}}}`} note={l.between}>
      {@render timeStepper()}
      <TimeCurve samples={heights} {locale} cursor={animUi.time} label={l.height} />
    </WorkedLine>
    <WorkedLine name={l.held} value={`held = Usd.InterpolationTypeHeld\n\nstage.SetInterpolationType(held)\n\ntranslation.Get(${animUi.time}) → {{rose:${read(animUi.time, true)}}}`} note={l.heldNote}>
      <TimeCurve samples={heights} {locale} interpolation="held" cursor={animUi.time} label={l.height} />
    </WorkedLine>
    <WorkedLine name={l.inWorld} value={`xform = UsdGeom.Xformable(ball)\n\nworld = xform\u200b.ComputeLocalToWorldTransform(\u200b${animUi.time})\n\nworld.ExtractTranslation() → {{rose:${vecText(world)}}}`} note={l.follows}>
      {@render timeStepper()}
      <XformSketch stage={ranged} ghost={before} {locale} mark={[BALL, CRATE]} time={animUi.time} arrows={[{ from: [0, 0, 0], to: world }]} bounds={[-4.5, -1.5, 2.5, 7.5]} />
    </WorkedLine>
  {:else if which === 'defaultValueCases'}
    <WorkedLine name={l.noTime} value={`translation.Get() → {{rose:${read()}}}`} note={l.defaultStays}>
      <UsdaSnippet text={exportPrimToString(ball)} mark={`${TRANSLATE} =`} wrap />
    </WorkedLine>
    <WorkedLine name={l.noSample} value={`crate = stage.GetPrimAtPath({{vert:"${CRATE}"}})\n\ncrate.GetAttribute("size").Get(${animUi.time}) → {{rose:${pythonText('double', getAttribute(crate, 'size', animUi.time)!.value)}}}`} note={l.everywhere}>
      <UsdaSnippet text={exportPrimToString(crate)} mark="size" wrap />
    </WorkedLine>
  {:else}
    <WorkedLine name={l.range} value={`stage.SetStartTimeCode(${START})\n\nstage.SetEndTimeCode(${END})`} note={l.meta}>
      <UsdaSnippet text={header} mark="TimeCode" />
    </WorkedLine>
    <WorkedLine name={l.rate} value={`stage.GetTimeCodesPerSecond() → {{rose:${pythonText('double', ranged.getTimeCodesPerSecond())}}}`} note={l.seconds(END, ranged.getTimeCodesPerSecond())}>
      <TimeRuler stage={ranged} {locale} />
    </WorkedLine>
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; }
  /* Un réglage posé sur le dessin qu'il change. */
  .ctl { display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 8px; color: var(--text-dim); font-size: 0.88rem; }
</style>

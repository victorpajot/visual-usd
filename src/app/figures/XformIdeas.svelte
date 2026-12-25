<script lang="ts">
  /**
   * Les schémas de l'idée de la leçon « transforms » : un op déplace un prim, la liste des ops d'un prim,
   * deux ordres pour les mêmes ops, puis le groupe qui emmène ses enfants. Le dernier sert aussi à l'onglet
   * Formule, avec les noms de ses termes.
   */
  import { computeLocalToWorldTransform, extractTranslation, IDENTITY, localSteps, opName } from '../../engine/xform';
  import type { Locale } from '../../lessons/types';
  import { BALL, CRATE, DEFAULTS, POLE, PROPS, buildStage } from '../../lessons/05-transforms';
  import AttributeTable from './AttributeTable.svelte';
  import OpOrderFigure from './OpOrderFigure.svelte';
  import OpTypesFigure from './OpTypesFigure.svelte';
  import XformSketch from './XformSketch.svelte';

  let { which, locale }: { which: 'ops' | 'order' | 'matters' | 'localWorld' | 'formula'; locale: Locale } = $props();
  const origin = buildStage(0);
  const moved = buildStage(1);
  const listed = buildStage(3);
  const swapped = buildStage(3, { ...DEFAULTS, swapped: true });
  const before = buildStage(3);
  const placed = buildStage(4);
  const at = (stage: typeof placed, path: string) => extractTranslation(computeLocalToWorldTransform(stage, stage.getPrimAtPath(path)!));
  /** Le repère de Pole après chacun de ses ops, le dernier seul en trait plein. */
  const steps = (stage: typeof placed) => {
    const all = [IDENTITY, ...localSteps(stage.getPrimAtPath(POLE)!)];
    return all.map((matrix, k) => ({ matrix, faint: k < all.length - 1 }));
  };
  const NAMES = { fr: { parent: 'M_parent', local: 'M_locale' }, en: { parent: 'M_parent', local: 'M_local' } };
</script>

<div class="stack">
  {#if which === 'ops'}
    <XformSketch stage={moved} ghost={origin} {locale} mark={[BALL, CRATE]} arrows={[{ from: [0, 0, 0], to: at(moved, BALL) }]} bounds={[-3, -2.5, 3, 3.5]} />
    <AttributeTable prim={moved.getPrimAtPath(BALL)!} {locale} names={[opName('translate')]} highlight={opName('translate')} />
    <OpTypesFigure {locale} fold />
  {:else if which === 'order'}
    <OpOrderFigure prim={placed.getPrimAtPath(POLE)!} {locale} />
  {:else if which === 'matters'}
    <div class="pair">
      <span class="chips"><b>1</b> translate <b>2</b> rotateXYZ</span>
      <XformSketch stage={listed} {locale} mark={[POLE]} frames={steps(listed)} arrows={[{ from: [0, 0, 0], to: at(listed, POLE) }]} bounds={[-2.5, -1.5, 6.5, 4.5]} />
    </div>
    <div class="pair">
      <span class="chips"><b>1</b> rotateXYZ <b>2</b> translate</span>
      <XformSketch stage={swapped} {locale} mark={[POLE]} frames={steps(swapped)} arrows={[{ from: [0, 0, 0], to: at(swapped, POLE) }]} bounds={[-2.5, -1.5, 6.5, 4.5]} />
    </div>
  {:else}
    <XformSketch
      stage={placed}
      ghost={before}
      {locale}
      mark={[BALL, CRATE]}
      frames={[{ matrix: computeLocalToWorldTransform(placed, placed.getPrimAtPath(PROPS)!), label: 'Props' }]}
      arrows={[
        { from: [0, 0, 0], to: at(placed, PROPS), label: which === 'formula' ? NAMES[locale].parent : undefined },
        { from: at(placed, PROPS), to: at(placed, BALL), label: which === 'formula' ? NAMES[locale].local : undefined },
      ]}
      bounds={[-4.5, -2.5, 6.5, 3.5]}
    />
  {/if}
</div>

<style>
  .stack { display: flex; flex-direction: column; gap: 8px; }
  .pair { display: flex; flex-direction: column; gap: 6px; }
  .chips { display: flex; align-items: center; gap: 6px; color: var(--orange); font: 600 0.88rem var(--font-mono); }
  .chips b { display: inline-grid; place-items: center; width: 1.6em; height: 1.6em; border-radius: 50%; border: 1px solid var(--orange); font-size: 0.8rem; }
  .chips b:not(:first-child) { margin-left: 8px; }
</style>

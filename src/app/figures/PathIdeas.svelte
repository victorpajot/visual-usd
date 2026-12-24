<script lang="ts">
  /**
   * Les quatre schémas de l'idée de la leçon « paths » : l'adresse d'un prim, celle d'un attribut,
   * le parent et ses enfants, puis ce que le groupe invisible cache.
   */
  import { getChildren } from '../../engine/hierarchy';
  import { appendProperty } from '../../engine/path';
  import type { Locale } from '../../lessons/types';
  import { BALL, PROPS, buildStage } from '../../lessons/03-paths';
  import AttributeTable from './AttributeTable.svelte';
  import PathFigure from './PathFigure.svelte';
  import TreeFigure, { type TreeBadge } from './TreeFigure.svelte';
  import { visibilityMarks } from './visibility';

  let { which, locale }: { which: 'address' | 'attribute' | 'family' | 'inherited'; locale: Locale } = $props();
  const stage = buildStage(PROPS);
  const ROLES = { fr: { parent: 'parent', child: 'enfant' }, en: { parent: 'parent', child: 'child' } };
  const family = $derived<Record<string, TreeBadge>>({
    [PROPS]: { text: ROLES[locale].parent, tone: 'role' },
    ...Object.fromEntries(getChildren(stage.getPrimAtPath(PROPS)!).map((p) => [p.path, { text: ROLES[locale].child, tone: 'role' }])),
  });
  const marks = $derived(visibilityMarks(stage, locale));
</script>

<div class="stack">
  {#if which === 'address'}
    <TreeFigure prims={stage.rootPrims} {locale} highlight={BALL} />
    <PathFigure path={BALL} {locale} />
  {:else if which === 'attribute'}
    <PathFigure path={appendProperty(BALL, 'radius')} {locale} labels />
    <AttributeTable prim={stage.getPrimAtPath(BALL)!} {locale} names={['radius']} highlight="radius" />
  {:else if which === 'family'}
    <TreeFigure prims={stage.rootPrims} {locale} highlight={PROPS} badges={family} />
  {:else}
    <TreeFigure prims={stage.rootPrims} {locale} badges={marks.badges} dim={marks.dim} />
  {/if}
</div>

<style>
  .stack { display: flex; flex-direction: column; gap: 8px; }
</style>

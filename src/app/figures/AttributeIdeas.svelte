<script lang="ts">
  /**
   * Les trois schémas de l'idée de la leçon « attributs » : les mêmes attributs de Ball, vus de plus en plus
   * près. D'abord nom et valeur, puis le type de valeur, puis d'où vient chaque valeur.
   */
  import type { Locale, ParamValues } from '../../lessons/types';
  import { BALL, WRITES, stageAfter } from '../../lessons/02-attributes';
  import AttributeTable from './AttributeTable.svelte';

  let { which, locale, values }: { which: 'carries' | 'types' | 'sources'; locale: Locale; values: ParamValues } = $props();
  const ball = $derived(stageAfter(values, WRITES).getPrimAtPath(BALL)!);
  const NAMES = ['radius', 'primvars:displayColor', 'visibility'];
</script>

{#if which === 'carries'}
  <AttributeTable prim={ball} {locale} names={NAMES} showType={false} legend />
{:else if which === 'types'}
  <AttributeTable prim={ball} {locale} names={NAMES} legend />
{:else}
  <AttributeTable prim={ball} {locale} names={NAMES} sources />
{/if}

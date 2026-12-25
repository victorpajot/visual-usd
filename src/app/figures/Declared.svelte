<script lang="ts">
  /**
   * Un schéma (`figures`) ou les lignes d'un cas pratique (`worked`) qu'une leçon déclare dans son module :
   * recalculés à chaque changement des réglages que le lecteur fait sur place.
   */
  import { envOf } from '../../lessons/blocks';
  import type { LessonModule, Locale } from '../../lessons/types';
  import { controlsOf } from '../controls.svelte';
  import Blocks from './Blocks.svelte';
  import WorkedLine from './WorkedLine.svelte';

  let { lesson, id, locale }: { lesson: LessonModule; id: string; locale: Locale } = $props();
  const ui = $derived(controlsOf(lesson));
  const env = $derived(envOf(locale, ui));
  const blocks = $derived(lesson.figures?.[id]?.(env));
  const lines = $derived(blocks ? undefined : lesson.worked?.[id]?.(env));
</script>

{#if blocks}
  <Blocks {blocks} {locale} {ui} />
{:else if lines}
  <div class="worked">
    {#each lines as line, n (n)}
      <WorkedLine name={line.name} value={line.value} note={line.note}><Blocks blocks={line.blocks} {locale} {ui} /></WorkedLine>
    {/each}
  </div>
{/if}

<style>
  .worked { display: flex; flex-direction: column; }
</style>

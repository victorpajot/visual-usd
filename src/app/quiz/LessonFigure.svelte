<script lang="ts">
  /** Un schéma de l'Idée d'une leçon, repris ailleurs (la fiche d'une question du mur) : stage et réglages par défaut. */
  import { defaultValues, type Locale } from '../../lessons/types';
  import { findLesson } from '../../lessons/registry';
  import { figureOf } from '../figures';

  let { lessonId, figure, locale }: { lessonId: string; figure: string; locale: Locale } = $props();
  const lesson = $derived(findLesson(lessonId));
  const fig = $derived(lesson ? figureOf(lesson, figure) : undefined);
  const values = $derived(lesson ? defaultValues(lesson) : {});
  const stage = $derived(lesson?.stage(values));
</script>

{#if lesson && fig && stage}
  <div class="fig"><fig.is {locale} {values} {...fig.tree ? { prims: stage.rootPrims, defaultPrim: stage.getDefaultPrim()?.path } : {}} {...fig.props} /></div>
{/if}

<style>
  .fig { max-width: 480px; }
</style>

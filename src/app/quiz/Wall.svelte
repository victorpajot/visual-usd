<script lang="ts">
  /**
   * Le mur de révision : les questions ratées, chacune avec sa fiche (ce qu'il faut retenir, l'explication)
   * et le schéma de la leçon. Une question revient dès le lendemain, et la réussir l'efface.
   */
  import type { Locale } from '../../lessons/types';
  import { findLesson } from '../../lessons/registry';
  import { planEntries } from '../../lessons/plan';
  import { uiText } from '../i18n.svelte';
  import { navigate, routeUrl } from '../router.svelte';
  import { lessonUi } from '../ui.svelte';
  import { TAB_KEYS } from '../tabs';
  import Prose from '../Prose.svelte';
  import { findQuestion } from './content';
  import { today as currentDay } from './clock';
  import { dayPhrase } from './dates';
  import LessonFigure from './LessonFigure.svelte';
  import { progress } from './progress.svelte';
  import PyCode from './PyCode.svelte';
  import { quizTexts } from './texts';

  let { locale, lessonId }: { locale: Locale; /** Seulement les questions de cette leçon. */ lessonId?: string } = $props();
  const tx = $derived(quizTexts(locale));
  const today = currentDay();
  const entries = $derived(
    Object.entries(progress.save.wall)
      .map(([id, entry]) => ({ id, entry, question: findQuestion(id) }))
      .filter((e) => !!e.question && (!lessonId || e.entry.lesson === lessonId))
      .sort((a, b) => a.entry.dueDay - b.entry.dueDay || a.entry.addedDay - b.entry.addedDay || a.id.localeCompare(b.id)),
  );
  const tabOf = (source: string) => (source in TAB_KEYS ? source : 'concept') as keyof typeof TAB_KEYS;
  function openSource(ev: MouseEvent, lesson: string, source: string) {
    ev.preventDefault();
    navigate({ lessonId: lesson });
    lessonUi.tab = tabOf(source);
  }
</script>

{#if entries.length}
  <ul class="wall">
    {#each entries as e (e.id)}
      <li>
        <details>
          <summary>
            <span class="fact"><Prose text={e.question!.texts[locale].card} inline /></span>
            <span class="meta">
              {findLesson(e.entry.lesson)?.texts[locale].title} · {e.entry.dueDay <= today ? tx.wallBackNow : tx.wallBack(dayPhrase(e.entry.dueDay, today, locale))}{#if e.entry.misses > 1}&nbsp;· {tx.wallMisses(e.entry.misses)}{/if}
            </span>
          </summary>
          <div class="sheet">
            <div class="explanation"><Prose text={e.question!.texts[locale].explanation} /></div>
            {#if e.question!.explanationCode}<PyCode source={e.question!.explanationCode} />{/if}
            <LessonFigure lessonId={e.entry.lesson} figure={e.question!.figure} {locale} />
            <p class="source">
              <a href={`${routeUrl(locale, e.entry.lesson)}#tab-${tabOf(e.question!.source)}`} onclick={(ev) => openSource(ev, e.entry.lesson, e.question!.source)}>
                {tx.sourceLesson(planEntries.find((p) => p.lesson?.id === e.entry.lesson)?.n ?? 0, findLesson(e.entry.lesson)?.texts[locale].title ?? '', uiText(locale, TAB_KEYS[tabOf(e.question!.source)]))}
              </a>
            </p>
          </div>
        </details>
      </li>
    {/each}
  </ul>
{:else}
  <p class="empty">{tx.wallEmpty}</p>
{/if}

<style>
  .wall { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  details { border: 1px solid var(--border); border-left: 4px solid var(--rouge); border-radius: var(--radius); background: var(--surface); }
  summary { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  .fact { font-weight: 600; line-height: 1.45; }
  .meta { color: var(--text-dim); font-size: 0.82rem; }
  .sheet { display: flex; flex-direction: column; gap: 12px; padding: 4px 14px 14px; }
  .explanation { color: var(--sourd); max-width: 68ch; }
  .explanation :global(p:last-child) { margin: 0; }
  .source { margin: 0; font-size: 0.9rem; }
  .empty { margin: 0; color: var(--text-dim); }
</style>

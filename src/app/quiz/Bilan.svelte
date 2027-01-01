<script lang="ts">
  /**
   * Le bilan d'une séance. Le verdict d'abord, puis le prochain rappel avec la courbe de l'oubli. Chaque
   * question a déjà été corrigée après sa réponse : la liste de la fin permet de rouvrir une correction.
   */
  import { INTERVALS, nextReminder, type Outcome, type Report } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { findLesson } from '../../lessons/registry';
  import { findQuestion } from './content';
  import { today as currentDay } from './clock';
  import AgendaLinks from './AgendaLinks.svelte';
  import { dayPhrase } from './dates';
  import ForgettingCurve from './ForgettingCurve.svelte';
  import QuestionReview from './QuestionReview.svelte';
  import type { Given } from './QuizRunner.svelte';
  import { typo } from '../typo';
  import { quizTexts } from './texts';

  let { report, given, locale, onclose, onagain }: { report: Report; given: (Given | undefined)[]; locale: Locale; onclose: () => void; onagain: () => void } = $props();
  const tx = $derived(quizTexts(locale));
  const today = currentDay();
  const rows = $derived(report.items.map((row, n) => ({ ...row, n, question: findQuestion(row.item.questionId)! })));
  const wallItems = $derived(rows.filter((r) => r.item.purpose === 'wall'));
  const onWall = $derived(rows.filter((r) => r.wall === 'added' || r.wall === 'kept').length);

  const title = (lessonId: string) => findLesson(lessonId)?.texts[locale].title ?? lessonId;
  const VERDICTS = { acquired: 'verdictAcquired', missed: 'verdictMissed', kept: 'verdictKept', lost: 'verdictLost', trained: 'verdictTrained' } as const;
  /** Le quiz complet refait sans effet sur la compétence : raté, ou passé avant la date du rappel. */
  const isFull = (o: Outcome) => o.purpose === 'full' && o.verdict === 'trained';
  const good = (o: Outcome) => o.verdict === 'acquired' || o.verdict === 'kept';
  const bad = (o: Outcome) => o.verdict === 'missed' || o.verdict === 'lost';
  function recallText(o: Outcome): string {
    if (o.verdict === 'lost') return tx.recallLost;
    if (o.verdict === 'missed' || !o.skill) return tx.recallMissed(o.mark);
    const when = dayPhrase(o.skill.dueDay, today, locale);
    if (o.verdict === 'acquired') return tx.recallAcquired(when);
    if (o.verdict === 'kept') return tx.recallKept(o.skill.stage + 1, INTERVALS.length, when);
    if (isFull(o)) return o.skill.dueDay <= today ? tx.recallFullDue(o.mark) : tx.recallFull(when);
    return tx.recallTrained(when);
  }
  /** Le rappel le plus proche, à inscrire dans un agenda. */
  const reminder = $derived(nextReminder(report, today));
  const wallNote = (wall: string) => (wall === 'added' || wall === 'kept' ? tx.onWall(dayPhrase(today + 1, today, locale)) : undefined);
</script>

<div class="bilan">
  <h2>{tx.verdictTitle}</h2>

  <!-- 1. Le verdict : une ligne par compétence jugée, puis le mur. Il reste en tête pendant toute la suite. -->
  <ul class="verdicts">
    {#each report.outcomes as o (o.lesson + o.purpose)}
      <li class={{ good: good(o), bad: bad(o) }}>
        <span class="what">{title(o.lesson)}</span>
        <strong>{isFull(o) ? tx.verdictFull : tx[VERDICTS[o.verdict]]}</strong>
        <span class="score">{tx.score(o.successes, o.total)}{#if o.verdict !== 'trained'}&nbsp;· {tx.needed(o.mark)}{/if}</span>
      </li>
    {/each}
    {#if wallItems.length}
      <li>
        <span class="what">{tx.verdictWall}</span>
        <strong>{tx.score(wallItems.filter((r) => r.success).length, wallItems.length)}</strong>
        <span class="score">{tx.wallScore(wallItems.filter((r) => r.wall === 'erased').length, wallItems.filter((r) => r.wall === 'kept').length)}</span>
      </li>
    {/if}
    {#if !report.outcomes.length && !wallItems.length}
      <li><strong>{tx.verdictStopped}</strong><span class="score">{tx.score(rows.filter((r) => r.success).length, rows.length)}</span></li>
    {/if}
  </ul>

  <!-- 2. Le prochain rappel, compétence par compétence, puis toute la séance à rouvrir. -->
  <section class="recalls">
    <h3>{tx.recallTitle}</h3>
    {#each report.outcomes as o (o.lesson + o.purpose)}
      <div class="recall">
        <p><strong>{title(o.lesson)}.</strong> {recallText(o)}</p>
        {#if o.skill}<ForgettingCurve skill={o.skill} {today} {locale} />{/if}
      </div>
    {/each}
    {#if onWall}<p class="quiet">{tx.recallWall(onWall, dayPhrase(today + 1, today, locale))}</p>{/if}
    {#if reminder}<AgendaLinks {reminder} {today} {locale} />{/if}
  </section>

  {#if rows.length}
    <section class="all">
      <h3>{tx.reviewAll}</h3>
      {#each rows as r (r.n)}
        <details>
          <summary><span class={r.success ? 'ok' : 'ko'}>{r.success ? '✓' : '✗'}</span><span class="sum-text">{typo(r.question.texts[locale].card.replace(/\{\{[a-z]+:([^}]*)\}\}/g, '$1').replace(/\*\*|`/g, ''))}</span></summary>
          <QuestionReview question={r.question} presentation={r.item.presentation} given={given[r.n]} result={r.result} lessonId={r.item.lesson} {locale} wallNote={wallNote(r.wall)} />
        </details>
      {/each}
    </section>
  {/if}

  <div class="end">
    <button class="qz-btn primary" onclick={onclose}>{tx.done}</button>
    <button class="qz-btn" onclick={onagain}>{tx.again}</button>
  </div>
</div>

<style>
  .bilan { display: flex; flex-direction: column; gap: 18px; max-width: 72ch; scroll-margin-top: 16px; }
  h2 { margin: 0; font-size: 1.4rem; }
  h3 { margin: 0; color: var(--text-dim); font: 700 0.8rem var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; }
  .verdicts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .verdicts li { display: flex; flex-direction: column; gap: 2px; padding: 12px 16px; border: 1px solid var(--border); border-left-width: 4px; border-radius: var(--radius); background: var(--surface); }
  .verdicts li.good { border-left-color: var(--vert); }
  .verdicts li.bad { border-left-color: var(--rouge); }
  .what { color: var(--text-dim); font-size: 0.85rem; }
  .verdicts strong { font: 700 1.25rem/1.25 var(--font-display); }
  .score { color: var(--sourd); }
  .quiet { margin: 0; color: var(--text-dim); }
  .recalls, .all { display: flex; flex-direction: column; gap: 12px; }
  .recall { display: flex; flex-direction: column; gap: 10px; }
  .recall p { margin: 0; }
  details { border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
  summary { display: flex; gap: 10px; padding: 10px 12px; cursor: pointer; list-style: none; line-height: 1.4; }
  summary::-webkit-details-marker { display: none; }
  .ok { color: var(--vert); font-weight: 700; }
  .ko { color: var(--rouge); font-weight: 700; }
  .sum-text { color: var(--text); }
  details[open] { padding-bottom: 12px; }
  details[open] > :global(.review) { padding: 4px 12px 0; }
  .end { display: flex; flex-wrap: wrap; gap: 10px; }
  @media (max-width: 800px) {
    .end :global(.qz-btn) { flex: 1 1 auto; }
  }
</style>

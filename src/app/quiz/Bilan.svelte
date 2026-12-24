<script lang="ts">
  /**
   * Le bilan d'une séance. Le verdict d'abord, puis les informations une par une : pour chaque erreur la
   * correction, l'explication et la source ; enfin le prochain rappel, avec la courbe de l'oubli.
   */
  import { INTERVALS, type Outcome, type Report } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { findLesson } from '../../lessons/registry';
  import { findQuestion } from './content';
  import { today as currentDay } from './clock';
  import { dayPhrase } from './dates';
  import ForgettingCurve from './ForgettingCurve.svelte';
  import QuestionReview from './QuestionReview.svelte';
  import type { Given } from './QuizRunner.svelte';
  import { quizTexts } from './texts';

  let { report, given, locale, onclose, onagain }: { report: Report; given: (Given | undefined)[]; locale: Locale; onclose: () => void; onagain: () => void } = $props();
  const tx = $derived(quizTexts(locale));
  const today = currentDay();
  const rows = $derived(report.items.map((row, n) => ({ ...row, n, question: findQuestion(row.item.questionId)! })));
  const wrong = $derived(rows.filter((r) => !r.success));
  const wallItems = $derived(rows.filter((r) => r.item.purpose === 'wall'));
  const onWall = $derived(rows.filter((r) => r.wall === 'added' || r.wall === 'kept').length);

  /** Où en est le dévoilement : le verdict, la correction d'une erreur (et jusqu'où), puis le prochain rappel. */
  let phase = $state<'verdict' | 'correction' | 'recall'>('verdict');
  let current = $state(0);
  let reveal = $state(1);
  let top: HTMLElement;

  function advance() {
    if (phase === 'verdict') {
      phase = wrong.length ? 'correction' : 'recall';
    } else if (phase === 'correction') {
      if (reveal < 3) {
        reveal++;
        return;
      }
      if (current + 1 < wrong.length) {
        current++;
        reveal = 1;
      } else phase = 'recall';
    }
    top?.scrollIntoView({ block: 'start' });
  }

  const title = (lessonId: string) => findLesson(lessonId)?.texts[locale].title ?? lessonId;
  const VERDICTS = { acquired: 'verdictAcquired', missed: 'verdictMissed', kept: 'verdictKept', lost: 'verdictLost', trained: 'verdictTrained' } as const;
  const good = (o: Outcome) => o.verdict === 'acquired' || o.verdict === 'kept';
  const bad = (o: Outcome) => o.verdict === 'missed' || o.verdict === 'lost';
  function recallText(o: Outcome): string {
    if (o.verdict === 'lost') return tx.recallLost;
    if (o.verdict === 'missed' || !o.skill) return tx.recallMissed(o.mark);
    const when = dayPhrase(o.skill.dueDay, today, locale);
    if (o.verdict === 'acquired') return tx.recallAcquired(when);
    if (o.verdict === 'kept') return tx.recallKept(o.skill.stage + 1, INTERVALS.length, when);
    return tx.recallTrained(when);
  }
  const wallNote = (wall: string) => (wall === 'added' || wall === 'kept' ? tx.onWall(dayPhrase(today + 1, today, locale)) : undefined);
</script>

<div class="bilan" bind:this={top}>
  <h2>{tx.verdictTitle}</h2>

  <!-- 1. Le verdict : une ligne par compétence jugée, puis le mur. Il reste en tête pendant toute la suite. -->
  <ul class="verdicts">
    {#each report.outcomes as o (o.lesson + o.purpose)}
      <li class={{ good: good(o), bad: bad(o) }}>
        <span class="what">{title(o.lesson)}</span>
        <strong>{tx[VERDICTS[o.verdict]]}</strong>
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

  {#if phase === 'verdict'}
    {#if !wrong.length && rows.length}<p class="quiet">{tx.allRight}</p>{/if}
    <button class="qz-btn primary" onclick={advance}>{wrong.length ? tx.seeCorrection(wrong.length) : tx.next}&nbsp;→</button>
  {:else if phase === 'correction'}
    <!-- 2. Une erreur à la fois : correction, puis explication, puis source. -->
    {#key current}
      <section class="card">
        <p class="kicker">{tx.correctionOf(current + 1, wrong.length)} · {title(wrong[current].item.lesson)}</p>
        <QuestionReview question={wrong[current].question} presentation={wrong[current].item.presentation} given={given[wrong[current].n]} result={wrong[current].result} lessonId={wrong[current].item.lesson} {locale} {reveal} wallNote={wallNote(wrong[current].wall)} />
      </section>
    {/key}
    <button class="qz-btn primary" onclick={advance}>{reveal === 1 ? tx.explanation : reveal === 2 ? tx.source : current + 1 < wrong.length ? tx.next : tx.recallTitle}&nbsp;→</button>
  {:else}
    <!-- 3. Le prochain rappel, compétence par compétence, puis toute la séance à rouvrir. -->
    <section class="recalls">
      <h3>{tx.recallTitle}</h3>
      {#each report.outcomes as o (o.lesson + o.purpose)}
        <div class="recall">
          <p><strong>{title(o.lesson)}.</strong> {recallText(o)}</p>
          {#if o.skill}<ForgettingCurve skill={o.skill} {today} {locale} />{/if}
        </div>
      {/each}
      {#if onWall}<p class="quiet">{tx.recallWall(onWall, dayPhrase(today + 1, today, locale))}</p>{/if}
    </section>

    {#if rows.length}
      <section class="all">
        <h3>{tx.reviewAll}</h3>
        {#each rows as r (r.n)}
          <details>
            <summary><span class={r.success ? 'ok' : 'ko'}>{r.success ? '✓' : '✗'}</span><span class="sum-text">{r.question.texts[locale].card.replace(/\{\{[a-z]+:([^}]*)\}\}/g, '$1').replace(/\*\*|`/g, '')}</span></summary>
            <QuestionReview question={r.question} presentation={r.item.presentation} given={given[r.n]} result={r.result} lessonId={r.item.lesson} {locale} wallNote={wallNote(r.wall)} />
          </details>
        {/each}
      </section>
    {/if}

    <div class="end">
      <button class="qz-btn primary" onclick={onclose}>{tx.done}</button>
      <button class="qz-btn" onclick={onagain}>{tx.again}</button>
    </div>
  {/if}
</div>

<style>
  .bilan { display: flex; flex-direction: column; gap: 18px; max-width: 72ch; scroll-margin-top: 16px; }
  h2 { margin: 0; font-size: 1.4rem; }
  h3 { margin: 0; color: var(--text-dim); font: 700 0.8rem var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; }
  .verdicts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .verdicts li { display: flex; flex-direction: column; gap: 2px; padding: 12px 16px; border: 1px solid var(--border); border-left-width: 4px; border-radius: var(--radius); background: var(--surface); }
  .verdicts li.good { border-left-color: var(--or); }
  .verdicts li.bad { border-left-color: var(--rouge); }
  .what { color: var(--text-dim); font-size: 0.85rem; }
  .verdicts strong { font: 700 1.25rem/1.25 var(--font-display); }
  .score { color: var(--sourd); }
  .quiet { margin: 0; color: var(--text-dim); }
  .card { display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: color-mix(in srgb, var(--surface) 55%, transparent); }
  .kicker { margin: 0; color: var(--rouge); font: 700 0.75rem/1.2 var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; }
  .recalls, .all { display: flex; flex-direction: column; gap: 12px; }
  .recall { display: flex; flex-direction: column; gap: 10px; }
  .recall p { margin: 0; }
  details { border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
  summary { display: flex; gap: 10px; padding: 10px 12px; cursor: pointer; list-style: none; line-height: 1.4; }
  summary::-webkit-details-marker { display: none; }
  .ok { color: var(--or); font-weight: 700; }
  .ko { color: var(--rouge); font-weight: 700; }
  .sum-text { color: var(--text); }
  details[open] { padding-bottom: 12px; }
  details[open] > :global(.review) { padding: 4px 12px 0; }
  .end { display: flex; flex-wrap: wrap; gap: 10px; }
  .bilan > :global(.qz-btn) { align-self: flex-start; }
  @media (max-width: 800px) {
    .card { padding: 12px; }
    .bilan > :global(.qz-btn) { align-self: stretch; }
    .end :global(.qz-btn) { flex: 1 1 auto; }
  }
</style>

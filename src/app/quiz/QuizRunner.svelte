<script lang="ts" module>
  /** Ce que le lecteur a répondu à une question : le choix touché ou le texte tapé, puis sa raison. */
  export type Given = { main: number | string; why?: number };
</script>

<script lang="ts">
  /** Une séance : les questions l'une après l'autre, sans correction entre deux. La sauvegarde est écrite à la fin. */
  import { applySession, isRight, type ItemResult, type Report, type Session } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { findLesson } from '../../lessons/registry';
  import { findQuestion } from './content';
  import { commit, progress } from './progress.svelte';
  import QuestionView from './QuestionView.svelte';
  import { quizTexts } from './texts';

  let { session, locale, onfinish }: { session: Session; locale: Locale; onfinish: (report: Report, given: (Given | undefined)[]) => void } = $props();
  const tx = $derived(quizTexts(locale));
  let n = $state(0);
  let why = $state(false);
  const results: (ItemResult | undefined)[] = [];
  const given: (Given | undefined)[] = [];
  const item = $derived(session.items[n]);
  const question = $derived(findQuestion(item.questionId)!);
  const lesson = $derived(findLesson(item.lesson));
  let top: HTMLElement;

  function finish() {
    const report = applySession(progress.save, session, results);
    commit(report.save);
    onfinish(report, given);
  }
  function next() {
    why = false;
    if (n + 1 < session.items.length) {
      n++;
      top?.scrollIntoView({ block: 'start' });
    } else finish();
  }
  function answer(value: number | string) {
    if (why) {
      results[n] = { right: true, whyRight: !!item.presentation.why?.[value as number]?.correct };
      given[n] = { ...given[n]!, why: value as number };
      next();
      return;
    }
    const right = isRight(question, item.presentation, value);
    given[n] = { main: value };
    // Le « pourquoi ? » ne suit qu'une bonne réponse : donnée pour une mauvaise raison, elle ne compte pas.
    if (right && item.presentation.why) {
      why = true;
      top?.scrollIntoView({ block: 'start' });
    } else {
      results[n] = { right };
      next();
    }
  }
</script>

<div class="runner" bind:this={top}>
  <div class="head">
    <span class="count">{tx.question} {n + 1} {tx.of} {session.items.length}</span>
    {#if lesson && session.origin === 'home'}<span class="from">{lesson.texts[locale].title}</span>{/if}
    <button class="stop" onclick={finish}>{tx.stop}</button>
  </div>
  <div class="bar" role="progressbar" aria-valuemin={0} aria-valuemax={session.items.length} aria-valuenow={n}><span style:width={`${(n / session.items.length) * 100}%`}></span></div>
  {#key `${n}:${why}`}
    <QuestionView {question} presentation={item.presentation} {locale} {why} onanswer={answer} />
  {/key}
</div>

<style>
  .runner { display: flex; flex-direction: column; gap: 14px; max-width: 72ch; scroll-margin-top: 16px; }
  .head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
  .count { color: var(--text-dim); font: 700 0.8rem var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; }
  .from { color: var(--text-dim); font-size: 0.85rem; }
  .stop { margin-left: auto; background: none; border: 0; padding: 2px 0; cursor: pointer; color: var(--text-dim); font-size: 0.85rem; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--trait); }
  .stop:hover { color: var(--text); }
  .bar { height: 4px; background: var(--surface-2); border-radius: 2px; overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--or); transition: width 0.2s; }
</style>

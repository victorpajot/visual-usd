<script lang="ts">
  /**
   * L'onglet Quiz d'une leçon : l'état de la compétence, puis la séance (obtenir la compétence, passer
   * son rappel ou s'entraîner) et son bilan.
   */
  import { INTERVALS, RECALL_COUNT, fullSize, lastChanceDay, markQuizOpened, passMark, planLesson, purposeOf, seriesSize, skillStatus, type Report, type Session } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { navigate, routeUrl, QUIZ } from '../router.svelte';
  import Prose from '../Prose.svelte';
  import AgendaLinks from './AgendaLinks.svelte';
  import Bilan from './Bilan.svelte';
  import { dayOffset, today as currentDay } from './clock';
  import { quizOf, quizzes } from './content';
  import { dayPhrase } from './dates';
  import ForgettingCurve from './ForgettingCurve.svelte';
  import { commit, progress } from './progress.svelte';
  import QuizRunner, { type Given } from './QuizRunner.svelte';
  import SkillLine from './SkillLine.svelte';
  import { quizTexts } from './texts';
  import Wall from './Wall.svelte';

  let { lessonId, locale }: { lessonId: string; locale: Locale } = $props();
  const tx = $derived(quizTexts(locale));
  const today = currentDay();
  const quiz = $derived(quizOf(lessonId)!);
  const skill = $derived(progress.save.skills[lessonId]);
  const status = $derived(skillStatus(skill, today));
  const purpose = $derived(purposeOf(status));
  const size = $derived(seriesSize(purpose, quiz.questions.length));
  const wallCount = $derived(Object.values(progress.save.wall).filter((e) => e.lesson === lessonId).length);

  let view = $state<'intro' | 'run' | 'bilan'>('intro');
  let session = $state.raw<Session>();
  let report = $state.raw<Report>();
  let given = $state.raw<(Given | undefined)[]>([]);

  const intro = $derived.by(() => {
    if (status === 'none') return tx.introNone(size, passMark(size));
    if (status === 'lost') return skill?.lost?.reason === 'failed' ? tx.introLostFailed(size) : tx.introLostLate(size);
    if (status === 'held') return tx.introHeld(size, dayPhrase(skill!.dueDay, today, locale));
    return tx.introDue(size, passMark(size), dayPhrase(skill!.dueDay, today, locale));
  });
  const action = $derived(status === 'none' ? tx.start : status === 'lost' ? tx.retake : status === 'held' ? tx.train : tx.recall);

  /** Compétence détenue : le quiz complet peut se refaire, sans effet sur elle ni sur le rappel (Victor, 2027-01-01). */
  const fullCount = $derived(fullSize(quiz.questions.length));
  const canRedo = $derived(!!skill && status !== 'lost' && fullCount > RECALL_COUNT);
  /** La dernière séance lancée était le quiz complet : « Refaire une séance » relance la même. */
  let full = $state(false);

  function start(whole = false) {
    full = whole;
    commit(markQuizOpened(progress.save, lessonId));
    session = planLesson(quizzes, progress.save, lessonId, today, Math.random, { full: whole });
    view = 'run';
  }
  function openQuizPage(ev: MouseEvent) {
    ev.preventDefault();
    navigate({ lessonId: QUIZ });
  }
</script>

{#if view === 'run' && session}
  <QuizRunner {session} {locale} onfinish={(r, g) => { report = r; given = g; view = 'bilan'; }} />
{:else if view === 'bilan' && report}
  <Bilan {report} {given} {locale} onclose={() => (view = 'intro')} onagain={() => start(full)} />
{:else}
  <div class="intro">
    <p class="status"><SkillLine {skill} {today} {locale} />{#if skill && status !== 'lost'}<span class="stage">{tx.stage(skill.stage + 1, INTERVALS.length)}</span>{/if}</p>
    <div class="lead"><Prose text={intro} /></div>
    {#if skill && (status === 'due' || status === 'late')}<p class="quiet">{tx.lastChance(dayPhrase(lastChanceDay(skill), today, locale))}</p>{/if}
    <button class="qz-btn primary" onclick={() => start()}>{action}&nbsp;→</button>
    {#if canRedo}
      <div class="redo">
        <button class="qz-btn" onclick={() => start(true)}>{tx.fullQuiz}&nbsp;→</button>
        <p class="quiet small">{status === 'held' ? tx.fullHint(fullCount) : tx.fullHintDue(fullCount, passMark(fullCount))}</p>
      </div>
    {/if}
    <!-- Compétence détenue, rappel à venir : la date peut s'inscrire dans un agenda (Victor, 2026-12-31). -->
    {#if skill && status === 'held' && skill.dueDay > today}<AgendaLinks reminder={{ day: skill.dueDay, lessons: [lessonId] }} {today} {locale} />{/if}
    {#if skill && status !== 'lost'}<ForgettingCurve {skill} {today} {locale} />{/if}
    {#if wallCount}
      <section>
        <h3>{tx.wallTitle}</h3>
        <p class="quiet">{tx.wallHere(wallCount)}</p>
        <Wall {locale} {lessonId} />
      </section>
    {/if}
    <p class="quiet small">
      {progress.stored ? tx.saved : tx.notStored}
      {#if dayOffset}{tx.simulated(dayOffset)}{/if}
      <a href={routeUrl(locale, QUIZ)} onclick={openQuizPage}>{tx.openQuizPage}</a>
    </p>
  </div>
{/if}

<style>
  .intro { display: flex; flex-direction: column; gap: 16px; max-width: 72ch; }
  .status { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .stage { color: var(--text-dim); font-size: 0.9rem; }
  .lead :global(p) { margin: 0; font-size: 1.05rem; }
  .quiet { margin: 0; color: var(--text-dim); }
  .small { font-size: 0.85rem; }
  .intro > :global(.qz-btn) { align-self: flex-start; }
  .redo { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  section { display: flex; flex-direction: column; gap: 10px; padding-top: 16px; border-top: 1px solid var(--trait); }
  h3 { margin: 0; color: var(--text-dim); font: 700 0.8rem var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; }
  @media (max-width: 800px) {
    .intro > :global(.qz-btn) { align-self: stretch; }
    .redo { align-items: stretch; }
  }
</style>

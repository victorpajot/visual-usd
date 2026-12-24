<script lang="ts">
  /**
   * La page du quiz : la séance du jour, qui mélange toutes les leçons lues, puis les compétences une par
   * une (état, palier, prochain rappel, courbe de l'oubli) et le mur de révision.
   */
  import { INTERVALS, agenda, isRead, lastChanceDay, planHome, skillStatus, type Report, type Session } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { planEntries } from '../../lessons/plan';
  import { lessons } from '../../lessons/registry';
  import { navigate, routeUrl } from '../router.svelte';
  import { lessonUi } from '../ui.svelte';
  import Bilan from './Bilan.svelte';
  import { dayOffset, today as currentDay } from './clock';
  import { quizzes } from './content';
  import { dayPhrase } from './dates';
  import ForgettingCurve from './ForgettingCurve.svelte';
  import { progress } from './progress.svelte';
  import QuizRunner, { type Given } from './QuizRunner.svelte';
  import SkillLine from './SkillLine.svelte';
  import { quizTexts } from './texts';
  import Wall from './Wall.svelte';

  let { locale }: { locale: Locale } = $props();
  const tx = $derived(quizTexts(locale));
  const today = currentDay();
  const todo = $derived(agenda(quizzes, progress.save, today));
  const read = (lesson: string) => isRead(progress.save, lesson) || !!progress.save.skills[lesson];
  const anyRead = $derived(quizzes.some((quiz) => read(quiz.lesson)));
  const due = $derived(todo.recalls.length + todo.lost.length + todo.toAcquire.length + todo.wallDue);
  /** Le nombre de questions de la séance qui serait lancée maintenant. */
  const size = $derived(planHome(quizzes, progress.save, today, Math.random).items.length);
  const lines = $derived(
    [
      todo.late.length ? tx.todoLate(todo.late.length) : '',
      todo.recalls.length - todo.late.length ? tx.todoRecalls(todo.recalls.length - todo.late.length) : '',
      todo.wallDue ? tx.todoWall(todo.wallDue) : '',
      todo.lost.length ? tx.todoLost(todo.lost.length) : '',
      todo.toAcquire.length ? tx.todoAcquire(todo.toAcquire.length) : '',
    ].filter(Boolean),
  );
  const nextRecall = $derived(Math.min(...todo.held.map((lesson) => progress.save.skills[lesson].dueDay)));
  const rows = $derived(quizzes.map((quiz) => ({ quiz, lesson: lessons.find((l) => l.id === quiz.lesson)!, n: planEntries.find((e) => e.lesson?.id === quiz.lesson)?.n ?? 0, skill: progress.save.skills[quiz.lesson] })));

  let view = $state<'home' | 'run' | 'bilan'>('home');
  let session = $state.raw<Session>();
  let report = $state.raw<Report>();
  let given = $state.raw<(Given | undefined)[]>([]);

  function start() {
    session = planHome(quizzes, progress.save, today, Math.random);
    if (session.items.length) view = 'run';
  }
  function open(ev: MouseEvent, lessonId: string, quiz = false) {
    ev.preventDefault();
    navigate({ lessonId });
    lessonUi.tab = quiz ? 'quiz' : 'concept';
  }
</script>

<article class="page">
  {#if view === 'run' && session}
    <QuizRunner {session} {locale} onfinish={(r, g) => { report = r; given = g; view = 'bilan'; }} />
  {:else if view === 'bilan' && report}
    <Bilan {report} {given} {locale} onclose={() => (view = 'home')} onagain={start} />
  {:else}
    <h1>{tx.title}</h1>
    <p class="lead">{tx.lead}</p>

    <section class="today">
      <h2>{tx.todayTitle}</h2>
      {#if !anyRead}
        <p>{tx.nothingRead}</p>
        {#if lessons[0]}<a class="qz-btn primary" href={routeUrl(locale, lessons[0].id)} onclick={(ev) => open(ev, lessons[0].id)}>{tx.firstLesson}&nbsp;→</a>{/if}
      {:else if due}
        <ul class="todo">{#each lines as line (line)}<li>{line}</li>{/each}</ul>
        <button class="qz-btn primary" onclick={start}>{tx.startSession(size)}&nbsp;→</button>
      {:else}
        <p>{tx.nothingDue} {#if todo.held.length}{tx.nextRecall(dayPhrase(nextRecall, today, locale))}.{/if}</p>
        {#if size}<button class="qz-btn" onclick={start}>{tx.trainAll(size)}&nbsp;→</button>{/if}
      {/if}
      <p class="quiet small">{progress.stored ? tx.saved : tx.notStored} {#if dayOffset}{tx.simulated(dayOffset)}{/if}</p>
    </section>

    <section>
      <h2>{tx.skillsTitle}</h2>
      <p class="quiet">{tx.skillsLead}</p>
      <ul class="skills">
        {#each rows as r (r.quiz.lesson)}
          <li>
            <div class="skill-head">
              <span class="num">{r.n}</span>
              <span class="name">{r.lesson.texts[locale].title}</span>
              <SkillLine skill={r.skill} {today} {locale} unread={!read(r.quiz.lesson)} />
            </div>
            {#if r.skill && skillStatus(r.skill, today) !== 'lost'}
              <p class="quiet">
                {tx.stage(r.skill.stage + 1, INTERVALS.length)} · {tx.nextRecall(dayPhrase(r.skill.dueDay, today, locale))}.
                {#if today >= r.skill.dueDay}{tx.lastChance(dayPhrase(lastChanceDay(r.skill), today, locale))}{/if}
              </p>
              <details>
                <summary>{tx.curveTitle}</summary>
                <ForgettingCurve skill={r.skill} {today} {locale} />
              </details>
            {/if}
            <p class="links">
              {#if read(r.quiz.lesson)}
                <a href={routeUrl(locale, r.quiz.lesson)} onclick={(ev) => open(ev, r.quiz.lesson, true)}>{tx.openLessonQuiz}&nbsp;→</a>
              {:else}
                <a href={routeUrl(locale, r.quiz.lesson)} onclick={(ev) => open(ev, r.quiz.lesson)}>{tx.readLesson}&nbsp;→</a>
              {/if}
            </p>
          </li>
        {/each}
      </ul>
    </section>

    <section>
      <h2>{tx.wallTitle}</h2>
      <p class="quiet">{tx.wallLead}</p>
      <Wall {locale} />
    </section>

    <section>
      <h2>{tx.rulesTitle}</h2>
      <ul class="rules">{#each tx.rules as rule (rule)}<li>{rule}</li>{/each}</ul>
    </section>
  {/if}
</article>

<style>
  .page { width: 100%; max-width: 860px; margin: 0 auto; padding: 28px 20px 48px; display: flex; flex-direction: column; gap: 14px; }
  h1 { margin: 0; font-size: clamp(1.7rem, 4vw, 2.3rem); }
  h2 { margin: 0; font-size: 1.25rem; }
  .lead { margin: 0; color: var(--text-dim); max-width: 68ch; font-size: 1.05rem; }
  section { display: flex; flex-direction: column; gap: 12px; margin-top: 22px; }
  section p { margin: 0; }
  .today { padding: 18px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); margin-top: 8px; }
  .today :global(.qz-btn) { align-self: flex-start; }
  .todo { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 4px; font-size: 1.05rem; }
  .quiet { color: var(--text-dim); }
  .small { font-size: 0.85rem; }
  .skills { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .skills li { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); }
  .skill-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .num { font: 700 1.3rem/1 var(--font-display); color: var(--accent); min-width: 1.2em; }
  .name { font: 700 1.02rem/1.3 var(--font-display); flex: 1 1 12em; }
  details summary { cursor: pointer; color: var(--link); font-size: 0.9rem; }
  details[open] summary { margin-bottom: 10px; }
  .links { font-size: 0.92rem; }
  .rules { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 6px; color: var(--sourd); max-width: 72ch; }
  @media (max-width: 800px) {
    .page { padding: 20px 14px 40px; }
    .today { padding: 14px; }
    .today :global(.qz-btn) { align-self: stretch; }
  }
</style>

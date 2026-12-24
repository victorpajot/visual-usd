<script lang="ts">
  /**
   * La page du quiz : une séance sur les thèmes que le lecteur coche (lus ou non), puis les compétences
   * une par une (état, palier, prochain rappel, courbe de l'oubli) et le mur de révision.
   */
  import { INTERVALS, agenda, lastChanceDay, planHome, skillStatus, type Report, type Session } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { planEntries } from '../../lessons/plan';
  import { lessons } from '../../lessons/registry';
  import { uiText } from '../i18n.svelte';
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
  /** Les thèmes cochés. Au départ : ceux qui ont quelque chose à faire aujourd'hui (rappel, compétence perdue, mur). */
  let selected = $state<string[]>(dueLessons());
  function dueLessons(): string[] {
    const agendaNow = agenda(quizzes, progress.save, today);
    const wall = Object.values(progress.save.wall).filter((entry) => entry.dueDay <= today).map((entry) => entry.lesson);
    return quizzes.map((quiz) => quiz.lesson).filter((lesson) => agendaNow.recalls.includes(lesson) || agendaNow.lost.includes(lesson) || wall.includes(lesson));
  }
  const all = $derived(selected.length === quizzes.length);
  function toggle(lesson: string) {
    selected = selected.includes(lesson) ? selected.filter((l) => l !== lesson) : [...selected, lesson];
  }
  function toggleAll() {
    selected = all ? [] : quizzes.map((quiz) => quiz.lesson);
  }
  /** Le nombre de questions de la séance qui serait lancée maintenant. */
  const size = $derived(planHome(quizzes, progress.save, today, Math.random, selected).items.length);
  const lines = $derived(
    [
      todo.late.length ? tx.todoLate(todo.late.length) : '',
      todo.recalls.length - todo.late.length ? tx.todoRecalls(todo.recalls.length - todo.late.length) : '',
      todo.wallDue ? tx.todoWall(todo.wallDue) : '',
      todo.lost.length ? tx.todoLost(todo.lost.length) : '',
    ].filter(Boolean),
  );
  const rows = $derived(quizzes.map((quiz) => ({ quiz, lesson: lessons.find((l) => l.id === quiz.lesson)!, n: planEntries.find((e) => e.lesson?.id === quiz.lesson)?.n ?? 0, skill: progress.save.skills[quiz.lesson] })));

  let view = $state<'home' | 'run' | 'bilan'>('home');
  let session = $state.raw<Session>();
  let report = $state.raw<Report>();
  let given = $state.raw<(Given | undefined)[]>([]);

  function start() {
    session = planHome(quizzes, progress.save, today, Math.random, selected);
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
      <h2>{tx.sessionTitle}</h2>
      <p class="quiet">{tx.pickLead}</p>
      {#if lines.length}<p class="due"><strong>{tx.dueToday}{uiText(locale, 'colon')}</strong> {lines.join(', ')}.</p>{/if}
      <ul class="themes">
        <li>
          <label class="pick all"><input type="checkbox" checked={all} indeterminate={selected.length > 0 && !all} onchange={toggleAll} /><span class="name">{tx.selectAll}</span></label>
        </li>
        {#each rows as r (r.quiz.lesson)}
          <li>
            <label class="pick">
              <input type="checkbox" checked={selected.includes(r.quiz.lesson)} onchange={() => toggle(r.quiz.lesson)} />
              <span class="num">{r.n}</span>
              <span class="name">{r.lesson.texts[locale].title}</span>
              <SkillLine skill={r.skill} {today} {locale} />
            </label>
          </li>
        {/each}
      </ul>
      <button class="qz-btn primary" onclick={start} disabled={!size}>{tx.startSession(size)}&nbsp;→</button>
      {#if !selected.length}<p class="quiet small">{tx.pickOne}</p>{/if}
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
              <SkillLine skill={r.skill} {today} {locale} />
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
              <a href={routeUrl(locale, r.quiz.lesson)} onclick={(ev) => open(ev, r.quiz.lesson)}>{tx.readLesson}&nbsp;→</a>
              <a href={routeUrl(locale, r.quiz.lesson)} onclick={(ev) => open(ev, r.quiz.lesson, true)}>{tx.openLessonQuiz}&nbsp;→</a>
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
  .themes { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; min-height: 48px; padding: 8px 12px; border: 1px solid var(--border); border-radius: var(--radius); cursor: pointer; }
  .pick:has(input:checked) { border-color: var(--or); background: color-mix(in srgb, var(--or) 8%, transparent); }
  .pick.all { border-style: dashed; }
  .pick input { flex: none; width: 22px; height: 22px; margin: 0; accent-color: var(--or); }
  .links { display: flex; flex-wrap: wrap; gap: 6px 18px; }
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

<script lang="ts">
  /**
   * La correction d'une question du bilan, dévoilée par étapes : 1 la correction (ta réponse, la bonne),
   * 2 l'explication et son code exact, 3 la source.
   */
  import { choiceText, counts, promptText, type Choice, type ItemResult, type Presentation, type Question } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { findLesson } from '../../lessons/registry';
  import { planEntries } from '../../lessons/plan';
  import { uiText } from '../i18n.svelte';
  import { routeUrl } from '../router.svelte';
  import { TAB_KEYS } from '../tabs';
  import Prose from '../Prose.svelte';
  import PyCode from './PyCode.svelte';
  import type { Given } from './QuizRunner.svelte';
  import { quizTexts } from './texts';
  import { stressFalse } from './reverse';

  let {
    question,
    presentation,
    given,
    result,
    lessonId,
    locale,
    reveal = 3,
    wallNote,
  }: {
    question: Question;
    presentation: Presentation;
    given: Given | undefined;
    result: ItemResult;
    lessonId: string;
    locale: Locale;
    /** Jusqu'où dévoiler : 1 correction, 2 explication, 3 source. */
    reveal?: number;
    /** La phrase « cette question est sur ton mur… », s'il y a lieu. */
    wallNote?: string;
  } = $props();
  const tx = $derived(quizTexts(locale));
  const texts = $derived(question.texts[locale]);
  const lesson = $derived(findLesson(lessonId));
  const entry = $derived(planEntries.find((e) => e.lesson?.id === lessonId));
  const text = (c: Choice) => choiceText(question, c, locale, tx.nota);
  const mark = (c: Choice, picked: boolean) => (c.correct ? 'right' : picked ? 'wrong' : '');
  const reverse = $derived(presentation.form === 'reverse');
  const prompt = $derived(reverse ? stressFalse(promptText(question, presentation, locale)) : promptText(question, presentation, locale));
  /** À l'envers, chaque phrase dit ce qu'elle est : un ✓ devant une phrase fausse se lirait de travers. */
  const truthTag = (c: Choice) => (c.kind === 'truth' ? tx.tagTrue : c.kind === 'falsehood' ? tx.tagFalse : '');
  const pickedMain = $derived(typeof given?.main === 'number' ? presentation.choices[given.main] : undefined);
  const sourceTab = $derived((question.source in TAB_KEYS ? question.source : 'concept') as keyof typeof TAB_KEYS);
</script>

{#snippet choiceList(choices: Choice[], picked: number | undefined)}
  <ul class="choices">
    {#each choices as c, n (n)}
      <li class={mark(c, picked === n)}>
        {#if truthTag(c)}
          <span class={{ truth: true, isFalse: c.kind === 'falsehood' }}>{truthTag(c)}</span>
        {:else}
          <span class="mark" aria-hidden="true">{c.correct ? '✓' : picked === n ? '✗' : ''}</span>
        {/if}
        <span class="text"><Prose text={text(c)} inline /></span>
        {#if picked === n}<span class="tag">{picked === n && truthTag(c) ? (c.correct ? '✓ ' : '✗ ') : ''}{tx.yourAnswer}</span>{/if}
        {#if c.correct && picked !== n}<span class="tag">{truthTag(c) ? tx.toFind : tx.rightAnswer}</span>{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<div class="review">
  {#if texts.context}<div class="context"><Prose text={texts.context} /></div>{/if}
  {#if question.code}<PyCode source={question.code} />{/if}
  <div class="prompt"><Prose text={prompt} /></div>

  {#if presentation.form === 'typed'}
    <dl class="typed">
      <div class={result.right ? 'right' : 'wrong'}><dt>{tx.yourAnswer}</dt><dd>{String(given?.main ?? '').trim() || tx.noAnswer}</dd></div>
      {#if !result.right}<div class="right"><dt>{tx.rightAnswer}</dt><dd>{texts.answers[0]}</dd></div>{/if}
    </dl>
  {:else}
    {@render choiceList(presentation.choices, typeof given?.main === 'number' ? given.main : undefined)}
    {#if reverse && pickedMain?.kind === 'truth'}<p class="but">{tx.reverseMissed}</p>{/if}
    {#if presentation.nota === 'right'}
      <p class="absent"><span>{reverse ? tx.absentFalse : tx.absentAnswer}{uiText(locale, 'colon')}</span> <Prose text={reverse ? texts.reverse.falsehoods[0] : texts.answers[0]} inline /></p>
    {/if}
  {/if}

  {#if presentation.why && result.whyRight !== undefined}
    {#if !counts(result)}<p class="but">{tx.rightButWhy}</p>{/if}
    <div class="prompt why"><Prose text={texts.why!.prompt} /></div>
    {@render choiceList(presentation.why, given?.why)}
  {/if}

  {#if reveal >= 2}
    <section>
      <h4>{tx.explanation}</h4>
      <div class="explanation"><Prose text={texts.explanation} /></div>
      {#if question.explanationCode}
        <p class="code-title">{tx.exactCode}</p>
        <PyCode source={question.explanationCode} />
      {/if}
    </section>
  {/if}

  {#if reveal >= 3 && lesson && entry}
    <section>
      <h4>{tx.source}</h4>
      <p class="source">
        <a href={`${routeUrl(locale, lesson.id)}#tab-${sourceTab}`} target="_blank" rel="noopener">{tx.sourceLesson(entry.n, lesson.texts[locale].title, uiText(locale, TAB_KEYS[sourceTab]))}</a>
        <a href={lesson.reference.url} target="_blank" rel="noopener">{uiText(locale, 'docs')}{uiText(locale, 'colon')} {lesson.reference.label}</a>
      </p>
      {#if wallNote}<p class="wall-note">{wallNote}</p>{/if}
    </section>
  {/if}
</div>

<style>
  .review { display: flex; flex-direction: column; gap: 14px; }
  .context { color: var(--sourd); }
  .context :global(p), .prompt :global(p), .explanation :global(p:last-child) { margin: 0; }
  .prompt :global(p) { font: 700 1.08rem/1.35 var(--font-display); }
  .prompt.why :global(p) { font-size: 1rem; }
  .choices { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .choices li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; padding: 10px 12px; border: 1px solid var(--border); border-radius: var(--radius); color: var(--text-dim); line-height: 1.45; }
  .choices li.right { border-color: var(--vert); color: var(--text); background: color-mix(in srgb, var(--vert) 10%, transparent); }
  .choices li.wrong { border-color: var(--rouge); color: var(--text); background: color-mix(in srgb, var(--rouge) 10%, transparent); }
  .mark { flex: none; width: 1.1em; font-weight: 700; }
  .truth { flex: none; align-self: flex-start; margin-top: 3px; padding: 2px 7px; border: 1px solid var(--border); border-radius: 999px; color: var(--text-dim); font: 700 0.66rem var(--font-display); letter-spacing: 0.06em; text-transform: uppercase; }
  .truth.isFalse { border-color: var(--text-dim); color: var(--text); }
  .prompt :global(.k.rouge) { text-decoration: underline; text-underline-offset: 4px; }
  .right .mark { color: var(--vert); }
  .wrong .mark { color: var(--rouge); }
  .text { flex: 1 1 12em; min-width: 0; overflow-wrap: anywhere; }
  .tag { flex: none; font: 700 0.7rem var(--font-display); letter-spacing: 0.06em; text-transform: uppercase; }
  .right .tag { color: var(--vert); }
  .wrong .tag { color: var(--rouge); }
  .typed { margin: 0; display: flex; flex-wrap: wrap; gap: 10px; }
  .typed div { padding: 8px 14px; border: 1px solid var(--border); border-radius: var(--radius); }
  .typed .right { border-color: var(--vert); }
  .typed .wrong { border-color: var(--rouge); }
  .typed dt { font: 700 0.7rem var(--font-display); letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-dim); }
  .typed dd { margin: 2px 0 0; font: 600 1.15rem var(--font-mono); }
  .absent { margin: 0; }
  .absent > span:first-child { color: var(--text-dim); }
  .but { margin: 0; padding: 8px 12px; border-left: 3px solid var(--rouge); color: var(--text); }
  section { display: flex; flex-direction: column; gap: 8px; padding-top: 12px; border-top: 1px solid var(--trait); }
  h4 { margin: 0; color: var(--text-dim); font: 700 0.8rem var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; }
  .explanation { color: var(--text); max-width: 68ch; }
  .code-title { margin: 4px 0 0; color: var(--text-dim); font-size: 0.85rem; }
  .source { margin: 0; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
  .wall-note { margin: 0; color: var(--text-dim); font-size: 0.9rem; }
</style>

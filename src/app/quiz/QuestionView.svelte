<script lang="ts">
  /**
   * Une question posée : son contexte, son énoncé et ses choix (ou un champ, quand la réponse est demandée
   * au clavier). Rien ne dit si la réponse est juste : la correction arrive au bilan.
   */
  import { choiceText, promptText, type Presentation, type Question } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import Prose from '../Prose.svelte';
  import PyCode from './PyCode.svelte';
  import { quizTexts } from './texts';
  import { stressFalse } from './reverse';

  let {
    question,
    presentation,
    locale,
    why = false,
    onanswer,
  }: { question: Question; presentation: Presentation; locale: Locale; /** Pose le « pourquoi ? » de la question. */ why?: boolean; onanswer: (given: number | string) => void } = $props();
  const tx = $derived(quizTexts(locale));
  const texts = $derived(question.texts[locale]);
  const choices = $derived(why ? (presentation.why ?? []) : presentation.choices);
  const typed = $derived(!why && presentation.form === 'typed');
  const reverse = $derived(!why && presentation.form === 'reverse');
  const prompt = $derived(reverse ? stressFalse(promptText(question, presentation, locale)) : promptText(question, presentation, locale));
  let selected = $state<number | null>(null);
  let value = $state('');
  const ready = $derived(typed ? value.trim() !== '' : selected !== null);
  const LETTERS = 'ABCD';

  function submit(ev: SubmitEvent) {
    ev.preventDefault();
    if (!ready) return;
    onanswer(typed ? value : selected!);
  }
</script>

<form class="question" onsubmit={submit}>
  {#if why}
    <p class="kicker">{tx.whyKicker}</p>
    <div class="prompt"><Prose text={texts.why!.prompt} /></div>
  {:else}
    {#if texts.context}<div class="context"><Prose text={texts.context} /></div>{/if}
    {#if question.code}<PyCode source={question.code} />{/if}
    {#if reverse}<p class="kicker reverse">{tx.reverseKicker}</p>{/if}
    <div class="prompt"><Prose text={prompt} /></div>
  {/if}

  {#if typed}
    <label class="typed">
      <span>{tx.typedLabel}</span>
      <!-- svelte-ignore a11y_autofocus -- la question vient d'arriver à l'écran : le champ est la seule chose à remplir. -->
      <input type="text" inputmode="decimal" autocomplete="off" autofocus bind:value />
    </label>
  {:else}
    <div class="choices" role="radiogroup">
      {#each choices as choice, n (n)}
        <button type="button" role="radio" aria-checked={selected === n} class={{ choice: true, on: selected === n }} onclick={() => (selected = n)}>
          <span class="letter">{LETTERS[n]}</span>
          <span class="text"><Prose text={choiceText(question, choice, locale, tx.nota)} inline /></span>
        </button>
      {/each}
    </div>
  {/if}

  <button class="qz-btn primary" type="submit" disabled={!ready}>{tx.validate}</button>
</form>

<style>
  .question { display: flex; flex-direction: column; gap: 16px; }
  .kicker { margin: 0; color: var(--or); font: 700 0.8rem/1 var(--font-display); letter-spacing: 0.1em; text-transform: uppercase; }
  .kicker.reverse { color: var(--rouge); margin-bottom: -8px; }
  .prompt :global(.k.rouge) { text-decoration: underline; text-underline-offset: 4px; }
  .context { color: var(--sourd); }
  .context :global(p), .prompt :global(p) { margin: 0; }
  .prompt :global(p) { font: 700 1.15rem/1.35 var(--font-display); }
  .choices { display: flex; flex-direction: column; gap: 10px; }
  .choice { display: flex; align-items: flex-start; gap: 12px; width: 100%; min-height: 52px; padding: 12px 14px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); cursor: pointer; text-align: left; line-height: 1.45; }
  .choice:hover { border-color: var(--sourd); }
  .choice.on { border-color: var(--or); background: color-mix(in srgb, var(--or) 12%, var(--surface)); }
  .letter { flex: none; display: inline-grid; place-items: center; width: 1.7em; height: 1.7em; border-radius: 50%; border: 1px solid var(--border); color: var(--text-dim); font: 700 0.85rem var(--font-mono); }
  .choice.on .letter { border-color: var(--or); background: var(--or); color: var(--encre); }
  .text { min-width: 0; padding-top: 1px; overflow-wrap: anywhere; }
  .typed { display: flex; flex-direction: column; gap: 6px; color: var(--text-dim); font-size: 0.9rem; }
  .typed input { width: 100%; max-width: 12em; padding: 12px 14px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); color: var(--text); font: 600 1.2rem var(--font-mono); }
  .typed input:focus { border-color: var(--or); outline: none; }
  .question > :global(.qz-btn) { align-self: flex-start; }
  @media (max-width: 800px) {
    .question > :global(.qz-btn) { align-self: stretch; }
  }
</style>

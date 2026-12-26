<script lang="ts">
  /** Une ligne d'un cas pratique : le nom de la valeur, la valeur, et son dessin à côté (dessous sur téléphone). */
  import type { Snippet } from 'svelte';
  import Prose from '../Prose.svelte';
  import { codeBreaks } from './codeBreaks';
  let { name, value, note, children }: { name: string; value: string; note?: string; children: Snippet } = $props();
</script>

<div class="line">
  <div class="what">
    <div class="name"><Prose text={name} inline /></div>
    <div class="value"><Prose text={codeBreaks(value)} inline /></div>
    {#if note}<div class="note"><Prose text={note} inline /></div>{/if}
  </div>
  <div class="draw">{@render children()}</div>
</div>

<style>
  .line { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 14px; align-items: center; padding: 12px 0; border-top: 1px solid var(--trait); }
  .line:first-child { border-top: 0; padding-top: 0; }
  .what { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .name { color: var(--text-dim); font-size: 0.85rem; }
  .value { font: 600 1.02rem/1.5 var(--font-mono); overflow-wrap: anywhere; }
  /* Une valeur sur plusieurs lignes : un paragraphe par instruction. Une instruction trop longue pour
     l'écran se coupe avant un `.` ou après une `(`, et sa suite est en retrait. */
  .value > :global(span) { display: block; padding-left: 2ch; text-indent: -2ch; }
  .value :global(code) { background: none; padding: 0; font-size: 1em; }
  .note { color: var(--sourd); font-size: 0.88rem; }
  .draw { min-width: 0; }
  @media (max-width: 700px) {
    .line { grid-template-columns: 1fr; gap: 8px; }
    /* Un appel court tient sur une ligne de téléphone, sans coupure au milieu d'un nom. */
    .value { font-size: 0.9rem; }
  }
</style>

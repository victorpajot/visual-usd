<script lang="ts">
  /** Les crédits de l'accueil, repliés au départ : une fiche, un intitulé puis ses lignes. */
  import type { Locale } from '../lessons/types';
  import { typoDeep } from './typo';
  import { homeText } from './homeText';
  import Prose from './Prose.svelte';

  let { locale }: { locale: Locale } = $props();
  const tx = $derived(typoDeep(homeText[locale].credits));
</script>

<details>
  <summary>{tx.title}</summary>
  <dl>
    {#each tx.rows as [name, lines] (name)}
      <dt>{name}</dt>
      <dd>{#each lines as l (l)}<Prose text={l} />{/each}</dd>
    {/each}
  </dl>
</details>

<style>
  details { border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); }
  summary { display: flex; align-items: baseline; padding: 14px 18px; cursor: pointer; list-style: none; font: 700 1.05rem/1.2 var(--font-display); }
  summary::-webkit-details-marker { display: none; }
  summary::after { content: '▾'; margin-left: auto; color: var(--accent); }
  details[open] summary::after { content: '▴'; }
  summary:hover { color: var(--accent); }
  dl { display: grid; grid-template-columns: 9rem 1fr; gap: 14px 20px; margin: 0; padding: 16px 18px 18px; border-top: 1px solid var(--border); font-size: 0.95rem; overflow-wrap: anywhere; }
  dt { color: var(--pale); font-size: 0.78rem; line-height: 1.9; letter-spacing: 0.06em; text-transform: uppercase; }
  dd { margin: 0; min-width: 0; }
  dd :global(p) { margin: 0 0 2px; }
  @media (max-width: 800px) { dl { grid-template-columns: 1fr; gap: 2px; } dd { margin-bottom: 12px; } }
</style>

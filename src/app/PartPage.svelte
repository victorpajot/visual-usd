<script lang="ts">
  /** La page d'une partie : son sommaire, chapitre par chapitre, et les autres parties en bas (Victor, 2026-12-25). */
  import type { Locale } from '../lessons/types';
  import { parts, type PlanEntry, type PlanPart } from '../lessons/plan';
  import { typo } from './typo';
  import { uiText } from './i18n.svelte';
  import { PART_PAGES } from './router.svelte';
  import Hub from './Hub.svelte';
  import PageLink from './PageLink.svelte';

  let { locale, part }: { locale: Locale; part: PlanPart } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
</script>

{#snippet card(e: PlanEntry)}
  <span class="num">{e.n}</span>
  <span class="body">
    <span class="title">{typo(e.lesson ? e.lesson.texts[locale].title : e.title[locale])}{#if !e.lesson}<em class="badge">{t('soon')}</em>{/if}</span>
    <span class="teaser">{typo(e.teaser[locale])}</span>
  </span>
{/snippet}

<Hub {locale} kicker="{t('part')} {part.n}" title={typo(part.title[locale])} lead={typo(part.lead[locale])} image="/home/{PART_PAGES[part.n]}.webp">
  {#each part.chapters as c (c.n)}
    <!-- Un seul chapitre : la page est ce chapitre, l'intertitre n'apprendrait rien. -->
    {#if part.chapters.length > 1}<h2>{c.title[locale]}</h2>{/if}
    <ol class="toc">
      {#each c.entries as e (e.n)}
        <li>
          {#if e.lesson}
            <PageLink {locale} to={e.lesson.id} class="card">{@render card(e)}</PageLink>
          {:else}
            <div class="card soon" aria-disabled="true">{@render card(e)}</div>
          {/if}
        </li>
      {/each}
    </ol>
  {/each}
  <nav class="more">
    {#each parts.filter((p) => p !== part) as p (p.n)}<PageLink {locale} to={PART_PAGES[p.n]} class="link">{t('part')} {p.n}{t('colon')} {p.title[locale]}</PageLink>{/each}
  </nav>
</Hub>

<style>
  h2 { margin: 28px 0 12px; font-size: 1.25rem; }
  .toc { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .toc :global(.card) { display: flex; gap: 14px; height: 100%; padding: 14px 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); color: var(--text); text-decoration: none; }
  .toc :global(a.card:hover) { border-color: var(--accent); background: var(--surface-2); }
  .num { font: 700 1.4rem/1.1 var(--font-display); color: var(--accent); min-width: 1.6em; }
  .card.soon { opacity: 0.5; }
  .card.soon .num { color: var(--text-dim); }
  .body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .title { font: 700 1.02rem/1.3 var(--font-display); }
  .teaser { color: var(--text-dim); font-size: 0.9rem; }
  .badge { margin-left: 8px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--border); font: 400 0.7rem/1.4 var(--font); color: var(--text-dim); vertical-align: middle; white-space: nowrap; }
  .more { display: flex; flex-wrap: wrap; gap: 10px 22px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--border); }
  .more :global(.link) { color: var(--link); text-decoration: none; }
  .more :global(.link:hover) { text-decoration: underline; }
  @media (max-width: 800px) {
    .toc { grid-template-columns: 1fr; gap: 10px; }
    }
</style>

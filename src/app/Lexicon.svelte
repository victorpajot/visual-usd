<script lang="ts">
  /**
   * Le lexique : tous les mots du parcours (src/lessons/lexicon.ts), une entrée chacun. C'est la source
   * unique des définitions ; les leçons y renvoient par ancre (#lex-<id>).
   */
  import type { Locale } from '../lessons/types';
  import { lexicon, type LexiconEntry } from '../lessons/lexicon';
  import { planEntries, type PlanEntry } from '../lessons/plan';
  import { navigate, routeUrl, cameFrom, HOME } from './router.svelte';
  import { uiText, type UiKey } from './i18n.svelte';
  import Prose from './Prose.svelte';
  import OpTypesFigure from './figures/OpTypesFigure.svelte';

  let { locale }: { locale: Locale } = $props();
  const t = (k: UiKey) => uiText(locale, k);
  const usedBy = (entry: LexiconEntry): PlanEntry[] => planEntries.filter((e) => e.lesson?.lexicon.includes(entry.id));
  function open(ev: MouseEvent, lessonId: string) {
    ev.preventDefault();
    navigate({ lessonId });
  }
  const from = $derived(cameFrom.lessonId ?? HOME);
  const fromEntry = $derived(planEntries.find((e) => e.lesson?.id === from));
  const backLabel = $derived(fromEntry?.lesson ? `${t('backTo')}${t('colon')} ${fromEntry.n}. ${fromEntry.lesson.texts[locale].title}` : t('home'));

  // Arrivée par un lien d'une leçon (#lex-<id>) : on fait défiler jusqu'à l'entrée, une fois la page en place.
  $effect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    const raf = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(raf);
  });
</script>

<article class="lexicon">
  <h1>{t('lexiconTitle')}</h1>
  <p class="lead">{t('lexiconLead')}</p>
  <div class="entries">
    {#each lexicon as e (e.id)}
      <section id={`lex-${e.id}`}>
        <h2 class={e.color ?? ''}>{e.texts[locale].term}</h2>
        <div class="what"><Prose text={e.texts[locale].what} /></div>
        {#if e.reference === 'xformOpTypes'}<div class="reference"><OpTypesFigure {locale} /></div>{/if}
        <dl>
          <div><dt>{t('lexProd')}</dt><dd><Prose text={e.texts[locale].prod} /></dd></div>
          {#if e.api}<div><dt>{t('lexApi')}</dt><dd><code>{e.api}</code></dd></div>{/if}
          {#if usedBy(e).length}
            <div>
              <dt>{t('lexUsedIn')}</dt>
              <dd class="used">
                {#each usedBy(e) as p (p.n)}
                  {#if p.lesson}<a href={routeUrl(locale, p.lesson.id)} onclick={(ev) => open(ev, p.lesson!.id)}>{p.n}. {p.lesson.texts[locale].title}</a>{/if}
                {/each}
              </dd>
            </div>
          {/if}
        </dl>
      </section>
    {/each}
  </div>
</article>
<div class="back"><a href={routeUrl(locale, from)} onclick={(ev) => open(ev, from)}>←&nbsp;{backLabel}</a></div>

<style>
  .lexicon { max-width: 820px; width: 100%; margin: 0 auto; padding: 32px 20px 40px; flex: 1; }
  h1 { font-size: clamp(1.8rem, 5vw, 2.4rem); margin: 0 0 12px; }
  .lead { color: var(--text-dim); max-width: 68ch; margin: 0 0 28px; }
  .entries { display: flex; flex-direction: column; gap: 16px; }
  section { padding: 16px 18px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); scroll-margin-top: 12px; }
  h2 { margin: 0 0 8px; font-size: 1.25rem; }
  h2.or { color: var(--or); }
  h2.ciel { color: var(--ciel); }
  h2.turquoise { color: var(--turquoise); }
  h2.vert { color: var(--vert); }
  h2.violet { color: var(--violet); }
  h2.orange { color: var(--orange); }
  h2.rose { color: var(--rose); }
  h2.lime { color: var(--lime); }
  .what { font-size: 1.02rem; }
  .what :global(p), dd :global(p) { margin: 0; }
  .reference { margin-top: 12px; }
  dl { margin: 12px 0 0; display: flex; flex-direction: column; gap: 8px; }
  dl > div { display: grid; grid-template-columns: 9rem 1fr; gap: 4px 12px; align-items: baseline; }
  dt { color: var(--text-dim); font-size: 0.8rem; letter-spacing: 0.06em; text-transform: uppercase; }
  dd { margin: 0; color: var(--sourd); min-width: 0; }
  dd code { font-family: var(--font-mono); font-size: 0.88em; color: var(--text); overflow-wrap: anywhere; }
  .used { display: flex; flex-wrap: wrap; gap: 4px 14px; }
  .back { position: sticky; bottom: 0; padding: 10px 20px; background: var(--cadre); border-top: 1px solid var(--cadre-trait); text-align: center; }
  .back a { color: var(--accent); font-weight: 600; text-decoration: none; display: inline-block; padding: 6px 10px; }
  @media (max-width: 800px) {
    .lexicon { padding: 24px 14px 32px; }
    dl > div { grid-template-columns: 1fr; }
  }
</style>

<script lang="ts">
  /**
   * Les coulisses : le texte .usda du stage, modifiable. Chaque frappe est relue par le mini moteur
   * (src/engine/usda.ts) ; l'arbre et la vue 3D à côté montrent le stage obtenu, ou la ligne qui pose problème.
   */
  import type { Stage } from '../../engine/stage';
  import { parseUsda, UsdaError } from '../../engine/usda';
  import type { Locale } from '../../lessons/types';
  import { uiText } from '../i18n.svelte';
  import TreeFigure from '../figures/TreeFigure.svelte';
  import Viewport3D from './Viewport3D.svelte';

  let { source, locale }: { source: string; locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  // Le texte repart de celui du stage à chaque changement de réglage.
  let text = $derived(source);
  const parsed = $derived.by<{ stage: Stage; error?: undefined } | { stage?: undefined; error: UsdaError }>(() => {
    try {
      return { stage: parseUsda(text) };
    } catch (e) {
      if (e instanceof UsdaError) return { error: e };
      throw e;
    }
  });
  // Le dernier stage lisible reste affiché pendant qu'on corrige une erreur.
  let lastGood = $state.raw<Stage | undefined>(undefined);
  $effect(() => {
    if (parsed.stage) lastGood = parsed.stage;
  });
  const shown = $derived(parsed.stage ?? lastGood);
  let selected = $state<string | undefined>(undefined);
  $effect(() => {
    if (selected && !shown?.getPrimAtPath(selected)) selected = undefined;
  });
  const rows = $derived(Math.max(8, text.split('\n').length + 1));
</script>

<div class="editor">
  <div class="pane">
    <div class="bar">
      <span class="file">{t('usdaFile')}</span>
      <button onclick={() => (text = source)} disabled={text === source}>{t('usdaReset')}</button>
    </div>
    <textarea bind:value={text} {rows} spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label={t('usdaFile')} class={{ bad: !!parsed.error }}></textarea>
    {#if parsed.error}<p class="error" role="status">{t('usdaError')} {parsed.error.line}{t('colon')} {parsed.error.message}</p>{/if}
  </div>
  <div class={['pane', { stale: !!parsed.error }]}>
    <div class="bar"><span class="file">{t('tree')}</span></div>
    <TreeFigure prims={shown?.rootPrims ?? []} {locale} showType showPath showDefault defaultPrim={shown?.getDefaultPrim()?.path} {selected} onselect={(p) => (selected = selected === p ? undefined : p)} />
    <div class="bar"><span class="file">{t('viewport')}</span></div>
    <div class="view"><Viewport3D prims={shown?.traverse() ?? []} {selected} hint={t('viewportHint')} /></div>
  </div>
</div>

<style>
  .editor { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; align-items: start; }
  .pane { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 32px; }
  .file { color: var(--text-dim); font: 700 0.8rem var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; }
  .bar button { background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px; padding: 4px 10px; cursor: pointer; font-size: 0.8rem; }
  .bar button:disabled { opacity: 0.4; cursor: default; }
  textarea { width: 100%; resize: vertical; padding: 12px 14px; background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: var(--radius); font: 500 0.85rem/1.55 var(--font-mono); tab-size: 4; white-space: pre; overflow-x: auto; font-variant-ligatures: none; }
  textarea.bad { border-color: var(--rouge); }
  .error { margin: 0; color: var(--rouge); font-size: 0.88rem; }
  .stale { opacity: 0.5; }
  .view { height: 300px; }
  @media (max-width: 800px) {
    .editor { grid-template-columns: 1fr; }
    /* 16 px au moins : en dessous, iOS zoome sur le champ quand on le touche. */
    textarea { font-size: 16px; }
  }
</style>

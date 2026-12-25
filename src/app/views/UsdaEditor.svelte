<script lang="ts">
  /**
   * Les coulisses : le texte .usda du stage, modifiable. Chaque frappe est relue par le mini moteur
   * (src/engine/usda.ts) ; l'arbre et la vue 3D à côté montrent le stage obtenu, ou la ligne qui pose problème.
   * Avec `showAttributes`, un tableau dit d'où vient chaque valeur du prim choisi : du fichier ou du schéma.
   */
  import { drawables } from '../../engine/imaging';
  import type { Stage } from '../../engine/stage';
  import { parseUsda, UsdaError } from '../../engine/usda';
  import { composeStage } from '../../engine/compose';
  import { playRange } from '../../engine/time';
  import type { Interpolation } from '../../engine/values';
  import TimeBar from './TimeBar.svelte';
  import type { Locale } from '../../lessons/types';
  import { uiText } from '../i18n.svelte';
  import AttributeTable from '../figures/AttributeTable.svelte';
  import TreeFigure from '../figures/TreeFigure.svelte';
  import { visibilityMarks } from '../figures/visibility';
  import Viewport3D from './Viewport3D.svelte';
  import SchemaPanel from './SchemaPanel.svelte';
  import AttributesByOwner from '../figures/AttributesByOwner.svelte';

  let { source, layers = {}, locale, showAttributes = false, showVisibility = false, showSchemas = false, showTime = false, focusPrim }: { source: string; /** Les autres fichiers du plan (sublayers, assets), par nom : un onglet chacun, à côté de `shot.usda`. */ layers?: Record<string, string>; locale: Locale; showAttributes?: boolean; /** Sous l'arbre, le type du prim choisi, sa lignée et ses API schemas ; ses attributs sont rangés par schéma. */ showSchemas?: boolean; /** L'arbre signale les prims cachés par un ancêtre. */ showVisibility?: boolean; /** Un curseur de time code sous la vue 3D : elle et le tableau lisent les valeurs à ce time code. */ showTime?: boolean; /** Le prim choisi à l'ouverture. */ focusPrim?: string } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  // Les textes repartent de ceux du stage à chaque changement de réglage : shot.usda, puis les autres fichiers.
  const ROOT = 'shot.usda';
  const sources = $derived<Record<string, string>>({ [ROOT]: source, ...layers });
  const names = $derived(Object.keys(sources));
  let texts = $derived({ ...sources });
  let current = $state(ROOT);
  const file = $derived(names.includes(current) ? current : ROOT);
  const text = $derived(texts[file]);
  const changed = $derived(names.some((name) => texts[name] !== sources[name]));
  const parsed = $derived.by<{ stage: Stage; error?: undefined; file?: undefined } | { stage?: undefined; error: UsdaError; file: string }>(() => {
    const files: Record<string, Stage> = {};
    for (const name of names) {
      try {
        files[name] = parseUsda(texts[name]);
      } catch (e) {
        if (e instanceof UsdaError) return { error: e, file: name };
        throw e;
      }
    }
    // Un seul fichier : le stage est ce layer. Plusieurs : le stage les compose, comme `Usd.Stage.Open("shot.usda")`.
    return { stage: names.length > 1 ? composeStage({ root: ROOT, files }) : files[ROOT] };
  });
  // Le dernier stage lisible reste affiché pendant qu'on corrige une erreur.
  let lastGood = $state.raw<Stage | undefined>(undefined);
  $effect(() => {
    if (parsed.stage) lastGood = parsed.stage;
  });
  const shown = $derived(parsed.stage ?? lastGood);
  // svelte-ignore state_referenced_locally -- le prim d'ouverture ne sert qu'une fois.
  let selected = $state<string | undefined>(focusPrim);
  $effect(() => {
    if (selected && shown && !shown.getPrimAtPath(selected)) selected = undefined;
  });
  const selectedPrim = $derived(selected ? shown?.getPrimAtPath(selected) : undefined);
  const marks = $derived(showVisibility && shown ? visibilityMarks(shown, locale) : undefined);
  const rows = $derived(Math.max(8, text.split('\n').length + 1));
  const badFile = $derived(parsed.error ? parsed.file : undefined);
  const range = $derived(showTime && shown ? playRange(shown) : undefined);
  // svelte-ignore state_referenced_locally -- le time code d'ouverture ne sert qu'une fois.
  let time = $state(showTime ? (playRange(parseUsda(source))?.[0] ?? 0) : 0);
  let interpolation = $state<Interpolation>('linear');
  const now = $derived(range ? time : undefined);
</script>

<div class="editor">
  <div class="pane">
    <div class="bar">
      {#if names.length > 1}
        <!-- Un onglet par fichier du plan : le root layer d'abord. -->
        <span class="tabs" role="tablist">
          {#each names as name (name)}
            <button role="tab" aria-selected={file === name} class={{ sel: file === name, bad: badFile === name }} onclick={() => (current = name)}>{name}</button>
          {/each}
        </span>
      {:else}
        <span class="file">{t('usdaFile')}</span>
      {/if}
      <button onclick={() => (texts = { ...sources })} disabled={!changed}>{t('usdaReset')}</button>
    </div>
    <textarea value={text} oninput={(e) => (texts = { ...texts, [file]: e.currentTarget.value })} {rows} spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label={t('usdaFile')} class={{ bad: badFile === file }}></textarea>
    {#if parsed.error}<p class="error" role="status">{#if names.length > 1}{parsed.file} · {/if}{t('usdaError')} {parsed.error.line}{t('colon')} {parsed.error.message}</p>{/if}
  </div>
  <div class={['pane', { stale: !!parsed.error }]}>
    <!-- La vue 3D d'abord : sur téléphone, elle reste juste sous le texte qu'on modifie. -->
    <div class="bar"><span class="file">{t('viewport')}</span></div>
    <div class="view"><Viewport3D drawables={shown ? drawables(shown, now, interpolation) : []} {selected} hint={t('viewportHint')} /></div>
    {#if range}<TimeBar bind:time bind:interpolation {range} {locale} />{/if}
    <div class="bar"><span class="file">{t('tree')}</span></div>
    <TreeFigure prims={shown?.rootPrims ?? []} {locale} showType showPath showDefault defaultPrim={shown?.getDefaultPrim()?.path} badges={marks?.badges} dim={marks?.dim} {selected} onselect={(p) => (selected = selected === p ? undefined : p)} />
    {#if showSchemas}
      <div class="bar"><span class="file">{t('schemaOf')} {selectedPrim?.path ?? '…'}</span></div>
      {#if selectedPrim}<SchemaPanel prim={selectedPrim} {locale} />{:else}<p class="pick">{t('pickPrimSchema')}</p>{/if}
    {/if}
    {#if showAttributes}
      <div class="bar"><span class="file">{t('attributesOf')} {selectedPrim?.path ?? '…'}</span></div>
      {#if selectedPrim && showSchemas}<AttributesByOwner prim={selectedPrim} {locale} />{:else if selectedPrim}<AttributeTable prim={selectedPrim} {locale} header={false} showSource time={now} {interpolation} />{:else}<p class="pick">{t('pickPrim')}</p>{/if}
    {/if}
  </div>
</div>

<style>
  .editor { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; align-items: start; }
  .pane { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 32px; }
  .file { color: var(--text-dim); font: 700 0.8rem var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; }
  .bar button { background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px; padding: 4px 10px; cursor: pointer; font-size: 0.8rem; }
  .bar button:disabled { opacity: 0.4; cursor: default; }
  .tabs { display: flex; flex-wrap: wrap; gap: 4px; min-width: 0; }
  .tabs button { font: 600 0.8rem var(--font-mono); color: var(--text-dim); min-height: 32px; }
  .tabs button.sel { color: var(--ciel); border-color: color-mix(in srgb, var(--ciel) 60%, transparent); }
  .tabs button.bad { border-color: var(--rouge); }
  textarea { width: 100%; resize: vertical; padding: 12px 14px; background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: var(--radius); font: 500 0.85rem/1.55 var(--font-mono); tab-size: 4; white-space: pre; overflow-x: auto; font-variant-ligatures: none; }
  textarea.bad { border-color: var(--rouge); }
  .error { margin: 0; color: var(--rouge); font-size: 0.88rem; }
  .stale { opacity: 0.5; }
  .view { height: 300px; }
  .pick { margin: 0; color: var(--text-dim); font-size: 0.9rem; }
  @media (max-width: 800px) {
    .editor { grid-template-columns: 1fr; }
    /* 16 px au moins : en dessous, iOS zoome sur le champ quand on le touche. */
    textarea { font-size: 16px; }
  }
</style>

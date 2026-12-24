<script lang="ts">
  /**
   * Le prim choisi, situé dans la hiérarchie : son path découpé, son parent, ses enfants et sa visibility
   * une fois ses ancêtres pris en compte. Chaque ligne porte l'appel de l'API qui donne ce résultat ;
   * les noms se touchent pour monter ou descendre dans l'arbre.
   */
  import { getAttribute } from '../../engine/attributes';
  import { getChildren, hiddenBy } from '../../engine/hierarchy';
  import { getParentPath, ROOT_PATH } from '../../engine/path';
  import type { Prim, Stage } from '../../engine/stage';
  import type { Locale } from '../../lessons/types';
  import { uiText, type UiKey } from '../i18n.svelte';
  import PathFigure from '../figures/PathFigure.svelte';

  let { stage, prim, locale, onselect }: { stage: Stage; prim: Prim; locale: Locale; onselect: (path: string) => void } = $props();
  const t = (k: UiKey) => uiText(locale, k);
  const parentPath = $derived(getParentPath(prim.path));
  const children = $derived(getChildren(prim));
  const by = $derived(hiddenBy(stage, prim));
  const written = $derived(getAttribute(prim, 'visibility')?.value);
</script>

<dl class="hier">
  <div class="line">
    <dt><span>{t('hierPath')}</span><code>prim.GetPath()</code></dt>
    <dd><PathFigure path={prim.path} {locale} onpick={onselect} /></dd>
  </div>
  <div class="line">
    <dt><span>{t('hierParent')}</span><code>prim.GetParent()</code></dt>
    <dd>
      {#if parentPath === ROOT_PATH}
        <span class="chip root"><span class="slash">/</span>{t('root')}</span>
      {:else}
        <button class="chip" onclick={() => onselect(parentPath)}>{parentPath}</button>
      {/if}
    </dd>
  </div>
  <div class="line">
    <dt><span>{t('hierChildren')}</span><code>prim.GetChildren()</code></dt>
    <dd>
      {#each children as child (child.path)}<button class="chip" onclick={() => onselect(child.path)}>{child.name}</button>{/each}
      {#if !children.length}<span class="none">{t('hierNoChild')}</span>{/if}
    </dd>
  </div>
  {#if written !== undefined}
    <div class="line">
      <dt><span>{t('hierVisibility')}</span><code>UsdGeom.Imageable(prim).ComputeVisibility()</code></dt>
      <dd>
        <span class="val">{by ? 'invisible' : 'inherited'}</span>
        <span class="why">
          {#if !by}{t('hierDrawn')}{:else if by.path === prim.path}{t('hierOwn')}{:else}{t('hierHiddenBy')} <button class="chip" onclick={() => onselect(by.path)}>{by.path}</button>{/if}
        </span>
      </dd>
    </div>
  {/if}
</dl>

<style>
  .hier { margin: 0; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 4px 12px; }
  .line { display: flex; flex-direction: column; gap: 6px; padding: 10px 0; border-top: 1px solid var(--trait); }
  .line:first-child { border-top: 0; }
  dt { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  dt span { color: var(--text-dim); font-size: 0.85rem; }
  dt code { background: none; padding: 0; color: var(--text); font: 600 0.82rem/1.4 var(--font-mono); overflow-wrap: anywhere; }
  dd { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
  dd :global(.pathfig) { flex: 1; background: var(--bg); }
  .chip { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 4px 10px; border: 1px solid color-mix(in srgb, var(--or) 55%, transparent); border-radius: 8px; background: var(--surface-2); color: var(--or); font: 600 0.88rem var(--font-mono); overflow-wrap: anywhere; text-align: left; }
  button.chip { cursor: pointer; }
  button.chip:hover { border-color: var(--or); }
  .chip.root { border-color: color-mix(in srgb, var(--turquoise) 55%, transparent); color: var(--turquoise); font-family: var(--font); }
  .slash { font: 700 0.95rem var(--font-mono); }
  .none { color: var(--text-dim); font-size: 0.88rem; }
  .val { color: var(--rose); font: 600 0.95rem var(--font-mono); }
  .why { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--sourd); font-size: 0.88rem; }
</style>

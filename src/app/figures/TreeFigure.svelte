<script lang="ts" module>
  /** Une étiquette de l'arbre : `role` (parent, enfant), `value` (une valeur écrite), `quiet` (une remarque). */
  export type TreeBadge = { text: string; tone: 'role' | 'value' | 'quiet' };
</script>

<script lang="ts">
  /**
   * L'arbre des prims d'un stage, présenté comme le Scene Graph Tree de Solaris : une ligne par prim,
   * les enfants en retrait sous leur parent. Sert de schéma dans toutes les leçons.
   *
   * Couleurs des notions : prim = or, path = vert, type = violet, root du stage = turquoise.
   */
  import type { Prim } from '../../engine/stage';
  import type { Locale } from '../../lessons/types';
  import { uiText } from '../i18n.svelte';

  let {
    prims,
    locale,
    showRoot = true,
    showPath = false,
    showType = false,
    showDefault = false,
    defaultPrim,
    compact = false,
    highlight,
    badges,
    dim = [],
    ghost = [],
    numbers,
    selected,
    onselect,
  }: {
    /** Les prims placés sous le root. */
    prims: Prim[];
    locale: Locale;
    /** Affiche le root « / » du stage en première ligne. */
    showRoot?: boolean;
    showPath?: boolean;
    showType?: boolean;
    /** Marque le default prim (`defaultPrim`, son path) d'une étiquette. */
    showDefault?: boolean;
    defaultPrim?: string;
    /** Des lignes plus serrées, pour un arbre qui se répète d'une ligne à l'autre d'un cas pratique. */
    compact?: boolean;
    /** Path du prim mis en avant (« / » pour le root), ou de plusieurs. */
    highlight?: string | string[];
    /** Une étiquette après certains prims : un rôle (parent, enfant), une valeur écrite, ou une remarque discrète. */
    badges?: Record<string, TreeBadge>;
    /** Paths des prims estompés : ceux qu'un ancêtre cache. */
    dim?: string[];
    /** Paths dessinés en pointillé : des prims qui n'existent pas encore. */
    ghost?: string[];
    /** Un numéro devant certains prims (l'ordre d'un parcours). */
    numbers?: Record<string, number>;
    /** Avec `onselect`, les lignes sont cliquables et `selected` est le prim choisi. */
    selected?: string;
    onselect?: (path: string) => void;
  } = $props();

  const lit = (path: string) => (Array.isArray(highlight) ? highlight.includes(path) : highlight === path);
  type Row = { prim: Prim; depth: number; guides: boolean[]; last: boolean };
  const rows = $derived.by(() => {
    const out: Row[] = [];
    const visit = (list: Prim[], depth: number, guides: boolean[]) => {
      list.forEach((prim, k) => {
        const last = k === list.length - 1;
        out.push({ prim, depth, guides, last });
        visit(prim.children, depth + 1, [...guides, !last]);
      });
    };
    visit(prims, showRoot ? 1 : 0, []);
    return out;
  });
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
</script>

{#snippet line(prim: Prim)}
  {#if numbers?.[prim.path]}<span class="n">{numbers[prim.path]}</span>{/if}
  <span class="dot" aria-hidden="true"></span>
  <span class="name">{prim.name}</span>
  {#if showType}<span class={['type', { none: !prim.typeName }]}>{prim.typeName || t('noType')}</span>{/if}
  <!-- Un prim qu'aucun layer ne définit (`over` seul) ou une class : son genre est dit, il n'est pas dans la scène dessinée. -->
  {#if prim.specifier !== 'def'}<span class="badge quiet">{prim.specifier}</span>{/if}
  {#if showDefault && defaultPrim === prim.path}<span class="default">default prim</span>{/if}
  {#if badges?.[prim.path]}<span class={['badge', badges[prim.path].tone]}>{badges[prim.path].text}</span>{/if}
  {#if showPath}<span class="path">{prim.path}</span>{/if}
{/snippet}

<ul class={['tree', { compact }]}>
  {#if showRoot}
    <li class={['row root', { hl: lit('/') }]}>
      <span class="slash">/</span><span class="root-name">{t('root')}</span>
    </li>
  {/if}
  {#each rows as r (r.prim.path)}
    <li class={['row', { hl: lit(r.prim.path), dim: dim.includes(r.prim.path), ghost: ghost.includes(r.prim.path) || r.prim.specifier !== 'def', sel: selected === r.prim.path }]}>
      {#each r.guides as g, k (k)}<span class={['guide', { on: g }]}></span>{/each}
      {#if r.depth > 0}<span class={['elbow', { last: r.last }]}></span>{/if}
      {#if onselect}
        <button class="cell" onclick={() => onselect(r.prim.path)} aria-pressed={selected === r.prim.path}>{@render line(r.prim)}</button>
      {:else}
        <span class="cell">{@render line(r.prim)}</span>
      {/if}
    </li>
  {/each}
  {#if !rows.length && !showRoot}<li class="row empty">{t('emptyStage')}</li>{/if}
</ul>

<style>
  .tree { list-style: none; margin: 0; padding: 10px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); font-size: 0.95rem; min-width: 0; }
  .row { display: flex; align-items: stretch; min-height: 34px; border-radius: 6px; }
  .compact { padding: 6px 10px; font-size: 0.9rem; }
  .compact .row { min-height: 26px; }
  .compact .cell { padding: 1px 6px; }
  .compact .name { font-size: 0.92rem; }
  .guide, .elbow { flex: none; width: 20px; position: relative; }
  .guide.on::before, .elbow::before { content: ''; position: absolute; left: 9px; top: 0; bottom: 0; border-left: 1.5px solid var(--trait); }
  .elbow.last::before { bottom: 50%; }
  .elbow::after { content: ''; position: absolute; left: 9px; right: 2px; top: 50%; border-top: 1.5px solid var(--trait); }
  .cell { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; flex: 1; min-width: 0; padding: 4px 6px; background: none; border: 0; border-radius: 6px; color: inherit; font: inherit; text-align: left; }
  button.cell { cursor: pointer; min-height: 40px; }
  button.cell:hover { background: var(--surface-2); }
  .dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--or); }
  .name { font: 700 1rem var(--font-display); color: var(--or); }
  .type { padding: 1px 7px; border: 1px solid color-mix(in srgb, var(--violet) 55%, transparent); border-radius: 999px; color: var(--violet); font: 500 0.78rem var(--font-mono); }
  .type.none { border-style: dashed; color: var(--text-dim); border-color: var(--trait); font-family: var(--font); }
  .default { padding: 1px 7px; border-radius: 999px; background: var(--texte); color: var(--encre); font: 700 0.72rem var(--font-display); letter-spacing: 0.03em; white-space: nowrap; }
  .path { margin-left: auto; color: var(--vert); font: 500 0.82rem var(--font-mono); overflow-wrap: anywhere; }
  .n { flex: none; display: inline-grid; place-items: center; width: 1.6em; height: 1.6em; border-radius: 50%; background: var(--surface-2); border: 1px solid var(--border); color: var(--text); font: 700 0.78rem var(--font-mono); }
  .root { align-items: center; gap: 8px; padding: 0 6px; }
  .slash { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 5px; background: color-mix(in srgb, var(--turquoise) 22%, transparent); color: var(--turquoise); font: 700 0.9rem var(--font-mono); }
  .root-name { color: var(--turquoise); font-size: 0.82rem; letter-spacing: 0.04em; }
  .hl { background: color-mix(in srgb, var(--or) 13%, transparent); outline: 1px solid color-mix(in srgb, var(--or) 55%, transparent); }
  .root.hl { background: color-mix(in srgb, var(--turquoise) 13%, transparent); outline-color: color-mix(in srgb, var(--turquoise) 55%, transparent); }
  .sel .cell { background: color-mix(in srgb, var(--or) 16%, transparent); outline: 1px solid var(--or); }
  .badge { padding: 1px 7px; border-radius: 999px; border: 1px solid currentColor; font: 600 0.72rem var(--font); white-space: nowrap; }
  .badge.role { color: var(--text); }
  .badge.value { color: var(--rose); font-family: var(--font-mono); }
  .badge.quiet { color: var(--text-dim); border-style: dashed; }
  .dim .dot, .dim .name, .dim .type { opacity: 0.45; }
  .ghost .dot { background: none; border: 1.5px dashed var(--or); }
  .ghost .name { opacity: 0.55; }
  .ghost .cell { outline: 1px dashed var(--trait); }
  .empty { color: var(--text-dim); align-items: center; padding: 0 6px; }
</style>

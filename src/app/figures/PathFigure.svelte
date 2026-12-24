<script lang="ts">
  /**
   * Un path découpé : un nom par prim traversé, puis le nom de l'attribut s'il y en a un.
   * `/` descend d'un prim à son enfant, `.` passe du prim à l'un de ses attributs.
   *
   * Couleurs des notions : path = vert (le cadre et les séparateurs), prim = or, attribut = orange,
   * root du stage = turquoise.
   */
  import { getPrefixes, isPropertyPath, pathName, primNames, ROOT_PATH } from '../../engine/path';
  import type { Locale } from '../../lessons/types';
  import { uiText } from '../i18n.svelte';

  let {
    path,
    locale,
    mark,
    numbers = false,
    labels = false,
    onpick,
  }: {
    path: string;
    locale: Locale;
    /** La partie mise en avant, le reste est estompé : le dernier nom, tout sauf lui, le path du prim, ou le nom de l'attribut. */
    mark?: 'name' | 'parent' | 'prim' | 'property';
    /** Numérote les noms. */
    numbers?: boolean;
    /** Nomme les deux parties d'un path d'attribut. */
    labels?: boolean;
    /** Avec `onpick`, les noms de prims sont cliquables : le path jusqu'à ce nom est rendu. */
    onpick?: (path: string) => void;
  } = $props();

  type Part = { sep: string; text: string; kind: 'prim' | 'property'; path: string; on: boolean };
  const parts = $derived.by<Part[]>(() => {
    const prefixes = getPrefixes(path);
    const names = primNames(path);
    const out: Part[] = names.map((text, k) => ({ sep: '/', text, kind: 'prim', path: prefixes[k], on: true }));
    if (isPropertyPath(path)) out.push({ sep: '.', text: pathName(path), kind: 'property', path, on: true });
    out.forEach((p, k) => {
      const last = k === out.length - 1;
      p.on = mark === 'name' ? last : mark === 'parent' ? !last : mark === 'prim' ? p.kind === 'prim' : mark === 'property' ? p.kind === 'property' : true;
    });
    return out;
  });
  const primParts = $derived(parts.filter((p) => p.kind === 'prim'));
  const property = $derived(parts.find((p) => p.kind === 'property'));
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
</script>

{#snippet part(p: Part, n: number)}
  <span class={['part', p.kind, { off: !p.on }]}>
    <span class="sep">{p.sep}</span>{#if onpick && p.kind === 'prim'}<button class="name" onclick={() => onpick(p.path)}>{p.text}</button>{:else}<span class="name">{p.text}</span>{/if}
    {#if numbers}<span class="n">{n}</span>{/if}
  </span>
{/snippet}

<div class={['pathfig', { labelled: labels, numbered: numbers }]}>
  {#if path === ROOT_PATH}
    <span class="part root"><span class="slash">/</span><span class="root-name">{t('root')}</span></span>
  {:else}
    <span class="grp">
      <span class="parts">{#each primParts as p, k (p.path)}{@render part(p, k + 1)}{/each}</span>
      {#if labels}<small class="lab prim">{t('primPath')}</small>{/if}
    </span>
    {#if property}
      <span class="grp">
        <span class="parts">{@render part(property, primParts.length + 1)}</span>
        {#if labels}<small class="lab property">{t('attributeName')}</small>{/if}
      </span>
    {/if}
  {/if}
</div>

<style>
  .pathfig { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 6px 0; padding: 10px 12px; background: var(--surface); border: 1px solid color-mix(in srgb, var(--vert) 45%, var(--border)); border-radius: var(--radius); font: 600 1.02rem/1.4 var(--font-mono); min-width: 0; }
  .grp { display: inline-flex; flex-direction: column; gap: 4px; min-width: 0; }
  .parts { display: inline-flex; flex-wrap: wrap; gap: 6px 0; }
  .part { position: relative; display: inline-flex; align-items: baseline; }
  .sep { color: var(--vert); font-weight: 700; padding: 0 3px; }
  .name { color: var(--or); overflow-wrap: anywhere; }
  .property .name { color: var(--orange); }
  button.name { padding: 6px 2px; margin: -6px 0; border: 0; background: none; font: inherit; cursor: pointer; text-decoration: underline dotted color-mix(in srgb, var(--or) 60%, transparent); text-underline-offset: 4px; }
  button.name:hover { text-decoration-style: solid; }
  .off { opacity: 0.32; }
  .numbered .part { padding-bottom: 1.5em; }
  .n { position: absolute; left: 50%; bottom: 0; transform: translateX(-10%); display: inline-grid; place-items: center; width: 1.6em; height: 1.6em; border-radius: 50%; background: var(--surface-2); border: 1px solid var(--border); color: var(--text); font: 700 0.72rem var(--font-mono); }
  .lab { padding-top: 3px; border-top: 2px solid currentColor; font: 600 0.72rem/1.2 var(--font); }
  .lab.prim { color: var(--vert); margin-right: 3px; }
  .lab.property { color: var(--orange); }
  .root { align-items: center; gap: 8px; }
  .slash { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 5px; background: color-mix(in srgb, var(--turquoise) 22%, transparent); color: var(--turquoise); font-weight: 700; }
  .root-name { color: var(--turquoise); font: 500 0.82rem var(--font); letter-spacing: 0.04em; }
</style>

<script lang="ts">
  /**
   * Le prim choisi, vu par ses schémas : son type (qui se change), sa lignée allumée dans l'arbre d'héritage,
   * ce que `IsA` répond pour chaque classe, et ses API schemas. Chaque ligne porte l'appel de l'API.
   */
  import { API_MODULES, API_SCHEMAS, SCHEMAS, hasAPI, isA, SCHEMA_CLASSES } from '../../engine/schemas';
  import type { Prim } from '../../engine/stage';
  import type { Locale } from '../../lessons/types';
  import SchemaTree from '../figures/SchemaTree.svelte';

  let { prim, locale, ontype, onapply }: { prim: Prim; locale: Locale; /** Comme `prim.SetTypeName(type)` ; absent : le type se lit sans se changer. */ ontype?: (typeName: string) => void; /** Comme `UsdGeom.VisibilityAPI.Apply(prim)`. */ onapply?: (apiName: string) => void } = $props();

  const types = $derived([...new Set([...Object.keys(SCHEMAS), ...(prim.typeName ? [prim.typeName] : [])])]);
  const answers = $derived(Object.fromEntries(SCHEMA_CLASSES.map((c) => [c.name, isA(prim, c.name)])));
  const L = {
    fr: { type: 'Son type', lineage: 'Sa lignée, et ce que répond IsA', apis: 'Ses API schemas', none: 'aucun', apply: 'Apply' },
    en: { type: 'Its type', lineage: 'Its lineage, and what IsA answers', apis: 'Its API schemas', none: 'none', apply: 'Apply' },
  };
  const l = $derived(L[locale]);
</script>

<dl class="schema">
  <div class="line">
    <dt><span>{l.type}</span><code>prim.GetTypeName()</code></dt>
    <dd>
      {#if ontype}
        <select aria-label={l.type} value={prim.typeName} onchange={(e) => ontype(e.currentTarget.value)}>
          {#each types as name (name)}<option value={name}>{name}</option>{/each}
        </select>
      {:else}
        <span class="k on">{prim.typeName || '—'}</span>
      {/if}
    </dd>
  </div>
  <div class="line">
    <dt><span>{l.lineage}</span><code>prim.IsA(UsdGeom.Xformable)</code></dt>
    <dd class="wide"><SchemaTree {locale} lineage={prim.typeName} {answers} attributes={false} /></dd>
  </div>
  <div class="line">
    <dt><span>{l.apis}</span><code>prim.GetAppliedSchemas()</code></dt>
    <dd>
      {#each prim.apiSchemas as name (name)}<span class="k on">{name}</span>{/each}
      {#if !prim.apiSchemas.length}<span class="none">{l.none}</span>{/if}
      {#if onapply}
        {#each Object.keys(API_SCHEMAS).filter((name) => !hasAPI(prim, name)) as name (name)}
          <button class="apply" onclick={() => onapply(name)}>{API_MODULES[name]}.{name}.{l.apply}(prim)</button>
        {/each}
      {/if}
    </dd>
  </div>
</dl>

<style>
  .schema { margin: 0; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 4px 12px; }
  .line { display: flex; flex-direction: column; gap: 6px; padding: 10px 0; border-top: 1px solid var(--trait); }
  .line:first-child { border-top: 0; }
  dt { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  dt span { color: var(--text-dim); font-size: 0.85rem; }
  dt code { background: none; padding: 0; color: var(--text); font: 600 0.82rem/1.4 var(--font-mono); overflow-wrap: anywhere; }
  dd { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
  dd.wide { display: block; }
  dd.wide :global(.schemas) { border: 0; padding: 0; background: none; }
  select { min-height: 36px; padding: 2px 8px; border: 1px solid var(--violet); border-radius: 8px; background: var(--surface-2); color: var(--violet); font: 600 0.9rem var(--font-mono); }
  .k { padding: 2px 8px; border: 1px solid var(--violet); border-radius: 8px; color: var(--violet); font: 600 0.84rem var(--font-mono); }
  .k.on { background: color-mix(in srgb, var(--violet) 22%, transparent); }
  .none { color: var(--text-dim); font-size: 0.88rem; }
  .apply { min-height: 36px; padding: 4px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text); font: 600 0.8rem var(--font-mono); cursor: pointer; overflow-wrap: anywhere; text-align: left; }
</style>

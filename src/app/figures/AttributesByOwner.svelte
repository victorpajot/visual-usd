<script lang="ts">
  /**
   * Les attributs d'un prim, rangés par schéma qui les apporte : un tableau par étage de la lignée de son
   * type, puis un par API schema, puis ceux que seul le fichier écrit.
   */
  import { getAttributes } from '../../engine/attributes';
  import { API_SCHEMAS, attributeOwner, schemaAncestors } from '../../engine/schemas';
  import type { Prim } from '../../engine/stage';
  import type { Value } from '../../engine/values';
  import type { Locale } from '../../lessons/types';
  import AttributeTable from './AttributeTable.svelte';

  let { prim, locale, editable, onset, onclear }: { prim: Prim; locale: Locale; editable?: string[]; onset?: (name: string, value: Value) => void; onclear?: (name: string) => void } = $props();

  const groups = $derived.by(() => {
    const names = getAttributes(prim).map((a) => a.name);
    const owners = [...schemaAncestors(prim.typeName).reverse(), ...prim.apiSchemas, undefined];
    return owners.map((owner) => ({ owner, api: !!owner && owner in API_SCHEMAS, names: names.filter((n) => attributeOwner(prim, n) === owner) })).filter((g) => g.names.length);
  });
  const L = { fr: { api: 'API schema', file: 'écrits par le fichier seul', none: 'Ce prim n\'a aucun attribut : il n\'a pas de type, ou un type que le mini moteur ne détaille pas encore.' }, en: { api: 'API schema', file: 'written by the file only', none: 'This prim has no attribute: it has no type, or a type the mini engine does not detail yet.' } };
  const l = $derived(L[locale]);
</script>

<div class="groups">
  {#each groups as g (g.owner ?? '')}
    <section>
      <h5>{#if g.owner}<span class="k">{g.owner}</span>{#if g.api}<small>{l.api}</small>{/if}{:else}<small>{l.file}</small>{/if}</h5>
      <AttributeTable {prim} {locale} names={g.names} header={false} showSource {editable} {onset} {onclear} />
    </section>
  {/each}
  {#if !groups.length}<p class="none">{l.none}</p>{/if}
</div>

<style>
  .groups { display: flex; flex-direction: column; gap: 10px; }
  section { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  h5 { display: flex; align-items: center; gap: 8px; margin: 0; }
  .k { padding: 1px 8px; border: 1px solid var(--violet); border-radius: 8px; color: var(--violet); font: 600 0.82rem var(--font-mono); }
  small { color: var(--text-dim); font: 500 0.78rem var(--font); }
  .none { margin: 0; color: var(--text-dim); font-size: 0.9rem; }
</style>

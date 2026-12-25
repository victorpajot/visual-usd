<script lang="ts">
  /**
   * Les xformOps d'un prim, tels que `xformOpOrder` les range : ceux de la liste, numérotés dans l'ordre,
   * puis ceux que le fichier écrit sans que la liste les cite.
   */
  import type { Prim } from '../../engine/stage';
  import { getXformOps, XFORM_OPS } from '../../engine/xform';
  import type { Locale } from '../../lessons/types';
  import { vecText } from './frontView';

  let { prim, locale, values = true, highlight }: { prim: Prim; locale: Locale; /** Montre la valeur de chaque op. */ values?: boolean; /** Le nom de l'op mis en avant. */ highlight?: string } = $props();
  const ops = $derived(getXformOps(prim));
  const L = { fr: { ignored: 'hors de la liste : ignoré', empty: 'Aucun op : le prim reste à la place de son parent.' }, en: { ignored: 'not in the list: ignored', empty: 'No op: the prim stays where its parent is.' } };
</script>

<div class="order">
  <div class="title"><span class="aname">xformOpOrder</span></div>
  <ol>
    {#each ops as op, k (op.name)}
      <li class={{ out: !op.ordered, hl: highlight === op.name }}>
        <span class="rank">{op.ordered ? k + 1 : '–'}</span>
        <span class="aname">{op.name}</span>
        {#if values}<span class="val">{op.type in XFORM_OPS ? vecText(op.value) : op.text}</span>{/if}
        {#if !op.ordered}<span class="why">{L[locale].ignored}</span>{/if}
      </li>
    {/each}
    {#if !ops.length}<li class="none">{L[locale].empty}</li>{/if}
  </ol>
</div>

<style>
  .order { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 8px 12px; font: 500 0.9rem var(--font-mono); min-width: 0; }
  .title { padding-bottom: 6px; border-bottom: 1px solid var(--trait); }
  ol { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; padding: 7px 6px; margin: 0 -6px; border-top: 1px solid var(--trait); border-radius: 6px; }
  li:first-child { border-top: 0; }
  .rank { flex: none; display: inline-grid; place-items: center; width: 1.6em; height: 1.6em; border-radius: 50%; border: 1px solid var(--orange); color: var(--orange); font-weight: 700; font-size: 0.82rem; }
  .aname { color: var(--orange); font-weight: 600; overflow-wrap: anywhere; }
  .val { color: var(--rose); font-weight: 600; margin-left: auto; }
  .out .rank { border-style: dashed; border-color: var(--text-dim); color: var(--text-dim); }
  .out .aname, .out .val { opacity: 0.5; }
  .why { flex-basis: 100%; padding-left: calc(1.6em + 10px); color: var(--text-dim); font: 500 0.82rem var(--font); }
  .hl { background: color-mix(in srgb, var(--orange) 12%, transparent); outline: 1px solid color-mix(in srgb, var(--orange) 55%, transparent); }
  .none { color: var(--text-dim); font: 500 0.85rem var(--font); }
</style>

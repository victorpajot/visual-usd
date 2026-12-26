<script lang="ts">
  /** Dessine les blocs d'un schéma déclaré par une leçon (src/lessons/blocks.ts). */
  import type { Block } from '../../lessons/blocks';
  import type { Locale } from '../../lessons/types';
  import Prose from '../Prose.svelte';
  import Stepper from './Stepper.svelte';
  import TreeFigure from './TreeFigure.svelte';
  import UsdaSnippet from './UsdaSnippet.svelte';
  import XformSketch from './XformSketch.svelte';
  import MeshTopView from './MeshTopView.svelte';

  let { blocks, locale, ui }: { blocks: Block[]; locale: Locale; /** Les réglages de la leçon : les blocs `stepper` et `choice` y écrivent. */ ui: Record<string, number | string> } = $props();
</script>

<div class="blocks">
  {#each blocks as b, n (n)}
    {#if b.kind === 'usda'}
      <div class="file">
        {#if b.file}<span class="fname">{b.file}</span>{/if}
        <UsdaSnippet text={b.text} mark={b.mark} markBlock={b.markBlock} wrap={b.wrap ?? true} />
      </div>
    {:else if b.kind === 'tree'}
      <TreeFigure prims={b.root ? [b.stage.getPrimAtPath(b.root)!] : b.stage.rootPrims} {locale} showType={b.showType ?? true} showPath={b.showPath} highlight={b.highlight} dim={b.dim} ghost={b.ghost} badges={b.badges} compact />
    {:else if b.kind === 'rows'}
      <div class="table">
        {#if b.title}<span class="cap"><Prose text={b.title} inline /></span>{/if}
        <ul class="rows">
          {#each b.rows as r, k (k)}
            <li class={{ on: r.on, dim: r.dim }}>
              <span class="left"><Prose text={r.left} inline /></span>
              {#if r.right !== undefined}<span class="arrow">→</span><b><Prose text={r.right} inline /></b>{/if}
              {#if r.tag}<span class={['tag', r.tone ?? 'ciel']}>{r.tag}</span>{/if}
            </li>
          {/each}
        </ul>
      </div>
    {:else if b.kind === 'layers'}
      <div class="table">
        {#if b.title}<span class="cap"><Prose text={b.title} inline /></span>{/if}
        <!-- Sans aucune opinion à montrer, la pile seule : les noms des layers, du plus fort au plus faible. -->
        <ol class={['layers', { bare: b.layers.every((l) => l.opinion === undefined) }]}>
          {#each b.layers as l, k (`${k} ${l.name}`)}
            <li class={{ wins: l.wins, off: l.off, silent: l.opinion === undefined }}>
              <span class="lname"><span>{l.name}{#if l.target}<em>edit target</em>{/if}</span>{#if l.note}<i>{l.note}</i>{/if}</span>
              <span class="op">{#if l.opinion !== undefined}<Prose text={l.opinion} inline />{:else}—{/if}</span>
            </li>
          {/each}
        </ol>
        {#if b.result}<div class="result"><span class="arrow">↓</span><Prose text={b.result} inline /></div>{/if}
      </div>
    {:else if b.kind === 'sketch'}
      <XformSketch stage={b.stage} ghost={b.ghost} {locale} mark={b.mark} bounds={b.bounds} time={b.time} purposes={b.purposes} renderContext={b.renderContext} />
    {:else if b.kind === 'mesh'}
      <MeshTopView topology={b.topology} colors={b.colors} where={b.where} numbers={b.numbers} title={b.title} />
    {:else if b.kind === 'flow'}
      <div class={['flow', { vertical: b.vertical }]}>
        {#each b.steps as s, k (k)}
          <div class={['box', s.tone ?? '']}><strong><Prose text={s.label} inline /></strong>{#if s.sub}<span><Prose text={s.sub} inline /></span>{/if}</div>
          {#if k < b.steps.length - 1}<div class="link"><span class="arrow">{b.vertical ? '↓' : '→'}</span>{#if s.arrow}<span class="how"><Prose text={s.arrow} inline /></span>{/if}</div>{/if}
        {/each}
      </div>
    {:else if b.kind === 'stepper'}
      <div class="ctl"><span>{b.label}</span><Stepper value={Number(ui[b.id])} min={b.min} max={b.max} step={b.step} label={b.label} onchange={(v) => (ui[b.id] = v)} /></div>
    {:else if b.kind === 'choice'}
      <div class="ctl">
        <span>{b.label}</span>
        <span class="seg" role="group" aria-label={b.label}>
          {#each b.options as o (o.value)}
            <button class={{ sel: ui[b.id] === o.value }} aria-pressed={ui[b.id] === o.value} onclick={() => (ui[b.id] = o.value)}>{o.label}</button>
          {/each}
        </span>
      </div>
    {:else}
      <p class="txt"><Prose text={b.text} inline /></p>
    {/if}
  {/each}
</div>

<style>
  .blocks { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .file { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .fname { align-self: flex-start; padding: 1px 8px; border: 1px solid color-mix(in srgb, var(--ciel) 55%, transparent); border-radius: 6px 6px 0 0; color: var(--ciel); font: 600 0.78rem var(--font-mono); margin-bottom: -5px; background: var(--bg); }
  .table { display: flex; flex-direction: column; gap: 6px; }
  .cap { color: var(--text-dim); font-size: 0.85rem; }
  .rows, .layers { list-style: none; margin: 0; padding: 8px 12px; display: flex; flex-direction: column; gap: 6px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); font: 600 0.86rem/1.45 var(--font-mono); }
  .rows li { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; padding: 2px 6px; margin: 0 -6px; border-radius: 6px; overflow-wrap: anywhere; }
  .rows li.on { background: color-mix(in srgb, var(--ciel) 14%, transparent); outline: 1px solid color-mix(in srgb, var(--ciel) 50%, transparent); }
  .rows li.dim { opacity: 0.5; }
  .rows :global(code), .layers :global(code), .flow :global(code) { background: none; padding: 0; font-size: 1em; }
  .rows b { color: var(--rose); font-weight: 600; }
  .arrow { color: var(--text-dim); }
  .tag { margin-left: auto; padding: 1px 7px; border: 1px solid currentColor; border-radius: 999px; font: 600 0.72rem var(--font); white-space: nowrap; }
  .tag.or { color: var(--or); } .tag.ciel { color: var(--ciel); } .tag.turquoise { color: var(--turquoise); } .tag.vert { color: var(--vert); }
  .tag.violet { color: var(--violet); } .tag.orange { color: var(--orange); } .tag.rose { color: var(--rose); } .tag.rouge { color: var(--rouge); } .tag.lime { color: var(--lime); }

  /* La pile des layers : le plus fort en haut. L'opinion retenue est encadrée, les autres sont barrées. */
  .layers { gap: 4px; padding: 8px; }
  .layers li { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 8px; align-items: center; padding: 6px 8px; border: 1px solid color-mix(in srgb, var(--ciel) 35%, var(--border)); border-radius: 8px; background: var(--bg); }
  .lname { color: var(--ciel); overflow-wrap: anywhere; }
  .lname em { display: inline-block; margin-left: 8px; padding: 0 7px; border: 1px solid currentColor; border-radius: 999px; color: var(--text); font: 600 0.7rem/1.5 var(--font); white-space: nowrap; vertical-align: 1px; }
  .layers li:has(em) { border-style: solid; border-color: var(--text); }
  .lname i { display: block; color: var(--text-dim); font: 500 0.72rem var(--font); }
  .op { color: var(--sourd); text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--sourd) 70%, transparent); overflow-wrap: anywhere; }
  .layers.bare li { grid-template-columns: 1fr; }
  .layers.bare .op { display: none; }
  .layers.bare .lname { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 10px; }
  .layers li.wins { border-color: var(--rose); }
  .layers li.wins .op { color: var(--rose); text-decoration: none; }
  .layers li.silent .op { text-decoration: none; opacity: 0.6; }
  .layers li.off { opacity: 0.45; border-style: dashed; }
  .result { display: flex; align-items: center; gap: 8px; padding: 0 12px; font: 600 0.86rem var(--font-mono); color: var(--rose); }

  .flow { display: flex; align-items: stretch; gap: 6px; }
  .flow.vertical { flex-direction: column; }
  .box { flex: 1; display: flex; flex-direction: column; gap: 2px; justify-content: center; padding: 8px 10px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); min-width: 0; font-size: 0.88rem; }
  .box strong { font: 700 0.9rem var(--font-mono); overflow-wrap: anywhere; }
  .box span { color: var(--sourd); font-size: 0.82rem; }
  .box.ciel { border-color: color-mix(in srgb, var(--ciel) 60%, transparent); } .box.ciel strong { color: var(--ciel); }
  .box.turquoise { border-color: color-mix(in srgb, var(--turquoise) 60%, transparent); } .box.turquoise strong { color: var(--turquoise); }
  .box.or { border-color: color-mix(in srgb, var(--or) 60%, transparent); } .box.or strong { color: var(--or); }
  .box.violet { border-color: color-mix(in srgb, var(--violet) 60%, transparent); } .box.violet strong { color: var(--violet); }
  .box.rose { border-color: color-mix(in srgb, var(--rose) 60%, transparent); } .box.rose strong { color: var(--rose); }
  .box.orange { border-color: color-mix(in srgb, var(--orange) 60%, transparent); } .box.orange strong { color: var(--orange); }
  .link { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; color: var(--text-dim); font-size: 0.78rem; text-align: center; }
  .flow.vertical .link { flex-direction: row; gap: 8px; }

  .ctl { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 10px; color: var(--text-dim); font-size: 0.88rem; }
  .seg { display: inline-flex; gap: 4px; flex-wrap: wrap; justify-content: center; }
  .seg button { min-height: 36px; padding: 4px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text-dim); font: 600 0.85rem var(--font-mono); cursor: pointer; }
  .seg button.sel { border-color: var(--rose); color: var(--text); }
  .txt { margin: 0; color: var(--sourd); font-size: 0.88rem; }
</style>

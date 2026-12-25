<script lang="ts">
  /**
   * Les schémas de l'idée de la leçon « schemas » : la classe d'un schéma dans son module, l'objet Python
   * qui pointe vers un prim, l'arbre d'héritage, puis un API schema posé à côté du type.
   *
   * Couleurs des notions : prim = or, schéma et type = violet, attribut = orange, fichier = ciel.
   */
  import { API_SCHEMAS, SCHEMA_CLASSES, schemaAncestors } from '../../engine/schemas';
  import { exportPrimToString } from '../../engine/usda';
  import type { Locale } from '../../lessons/types';
  import { API, BALL, CRATE, buildStage } from '../../lessons/04-schemas';
  import Prose from '../Prose.svelte';
  import SchemaTree from './SchemaTree.svelte';
  import TreeFigure from './TreeFigure.svelte';
  import UsdaSnippet from './UsdaSnippet.svelte';

  let { which, locale }: { which: 'class' | 'object' | 'tree' | 'api'; locale: Locale } = $props();
  const stage = buildStage();
  const ball = stage.getPrimAtPath(BALL)!;
  const crate = stage.getPrimAtPath(CRATE)!;
  /** Les classes de `UsdGeom` que le stage emploie : les types qu'on écrit après `def`. */
  const geomClasses = SCHEMA_CLASSES.filter((c) => c.module === 'UsdGeom' && c.concrete && !c.later).map((c) => c.name);
  /** Le type dont l'arbre allume la lignée : celui que le lecteur touche. */
  let picked = $state('Sphere');
  const ancestors = $derived(schemaAncestors(picked).slice(1));

  const L = {
    fr: {
      library: 'La librairie USD, dans Python',
      module: 'module',
      stage: 'Le stage',
      same: 'Le {{violet:type}} `Cube` de Crate nomme un schéma. `UsdGeom.Cube` est la classe Python de ce schéma.',
      script: 'Dans le script',
      anyPrim: 'les fonctions de tout prim',
      ofSchema: 'les fonctions du schéma Cube',
      pointsTo: 'pointe vers',
      samePrim: 'le même prim',
      invalid: 'invalide : Ball est une Sphere',
      isAlso: (type: string, list: string) => (list ? `Un prim \`${type}\` est aussi : ${list}.` : `\`${type}\` est la base de tous les types.`),
      touch: 'Touche une classe pour allumer sa lignée.',
      type: 'type',
      one: 'un seul',
      apis: 'API schemas',
      several: 'autant qu\'il en faut',
      brings: 'apporte',
    },
    en: {
      library: 'The USD library, in Python',
      module: 'module',
      stage: 'The stage',
      same: 'The {{violet:type}} `Cube` of Crate names a schema. `UsdGeom.Cube` is the Python class of that schema.',
      script: 'In the script',
      anyPrim: 'the functions of any prim',
      ofSchema: 'the functions of the Cube schema',
      pointsTo: 'points to',
      samePrim: 'the same prim',
      invalid: 'invalid: Ball is a Sphere',
      isAlso: (type: string, list: string) => (list ? `A \`${type}\` prim is also: ${list}.` : `\`${type}\` is the base of every type.`),
      touch: 'Tap a class to light up its lineage.',
      type: 'type',
      one: 'only one',
      apis: 'API schemas',
      several: 'as many as needed',
      brings: 'brings',
    },
  };
  const l = $derived(L[locale]);
</script>

{#snippet target(name: string, type: string, note?: string, bad = false)}
  <span class="to"><span class="arrow">→</span><span class="dot" aria-hidden="true"></span><span class="pname">{name}</span><span class="ptype">{type}</span>{#if note}<span class={['note', { bad }]}>{note}</span>{/if}</span>
{/snippet}

<div class="stack">
  {#if which === 'class'}
    <div class="box">
      <h6>{l.library}</h6>
      <div class="module"><span class="mname">Usd</span><span class="classes"><span class="k plain">Stage</span><span class="k plain">Prim</span></span></div>
      <div class="module">
        <span class="mname">UsdGeom</span>
        <span class="classes">{#each geomClasses as name (name)}<span class={['k', { on: name === crate.typeName }]}>{name}</span>{/each}<span class="etc">…</span></span>
      </div>
    </div>
    <div class="box">
      <h6>{l.stage}</h6>
      <TreeFigure prims={stage.rootPrims} {locale} showType compact highlight={CRATE} />
    </div>
    <p class="caption"><Prose text={l.same} inline /></p>
  {:else if which === 'object'}
    <div class="box">
      <h6>{l.script}</h6>
      <div class="obj">
        <code>caisse = stage.GetPrimAtPath("{CRATE}")</code>
        <span class="is"><b>Usd.Prim</b> {l.anyPrim}</span>
        <span class="fns"><span>GetAttribute</span><span>GetChildren</span><span>IsA</span><span>…</span></span>
        {@render target('Crate', 'Cube')}
      </div>
      <div class="obj">
        <code>cube = UsdGeom.Cube(caisse)</code>
        <span class="is"><b class="violet">UsdGeom.Cube</b> {l.ofSchema}</span>
        <span class="fns"><span>GetSizeAttr</span><span>GetExtentAttr</span><span>GetDisplayColorAttr</span><span>…</span></span>
        {@render target('Crate', 'Cube', l.samePrim)}
      </div>
      <div class="obj off">
        <code>UsdGeom.Cube(balle)</code>
        {@render target('Ball', 'Sphere', l.invalid, true)}
      </div>
    </div>
  {:else if which === 'tree'}
    <SchemaTree {locale} lineage={picked} asked={picked} onask={(name) => (picked = name)} />
    <p class="caption"><Prose text={l.isAlso(picked, ancestors.map((a) => `\`${a}\``).join(', '))} inline /> <span class="hint">{l.touch}</span></p>
  {:else}
    <div class="box">
      <div class="head"><span class="dot" aria-hidden="true"></span><span class="pname">{ball.name}</span></div>
      <div class="slot"><span class="label">{l.type}<small>{l.one}</small></span><span class="k on">{ball.typeName}</span></div>
      <div class="slot">
        <span class="label">{l.apis}<small>{l.several}</small></span>
        <span class="classes">{#each ball.apiSchemas as name (name)}<span class="k api">{name}</span>{/each}<span class="k empty">+</span></span>
      </div>
      <div class="slot"><span class="label">{API}<small>{l.brings}</small></span><span class="fns attr">{#each API_SCHEMAS[API] as a (a.name)}<span>{a.name}</span>{/each}</span></div>
    </div>
    <UsdaSnippet text={exportPrimToString(ball)} mark="apiSchemas" wrap />
  {/if}
</div>

<style>
  .stack { display: flex; flex-direction: column; gap: 8px; }
  .box { display: flex; flex-direction: column; gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 10px 12px; min-width: 0; }
  .box :global(.tree) { border: 0; padding: 0; background: none; }
  h6 { margin: 0; color: var(--text-dim); font: 700 0.76rem var(--font-display); letter-spacing: 0.06em; text-transform: uppercase; }
  .module { display: grid; grid-template-columns: 5.2rem minmax(0, 1fr); gap: 4px 10px; align-items: baseline; padding-top: 6px; border-top: 1px solid var(--trait); }
  .mname { font: 700 0.9rem var(--font-mono); }
  .classes { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
  .k { padding: 1px 8px; border: 1px solid color-mix(in srgb, var(--violet) 55%, transparent); border-radius: 8px; color: var(--violet); font: 600 0.82rem var(--font-mono); }
  .k.on { border-color: var(--violet); background: color-mix(in srgb, var(--violet) 22%, transparent); }
  .k.plain { border-color: var(--trait); color: var(--text); }
  .k.api { border-color: var(--violet); }
  .k.empty { border-style: dashed; color: var(--text-dim); border-color: var(--trait); }
  .etc { color: var(--text-dim); }
  .caption { margin: 0; color: var(--sourd); font-size: 0.88rem; }
  .hint { color: var(--text-dim); }
  .obj { display: flex; flex-direction: column; gap: 4px; padding-top: 8px; border-top: 1px solid var(--trait); min-width: 0; }
  .obj code { background: none; padding: 0; color: var(--text); font: 600 0.84rem/1.4 var(--font-mono); overflow-wrap: anywhere; }
  .obj.off code { color: var(--text-dim); }
  .is { color: var(--sourd); font-size: 0.84rem; }
  .is b { color: var(--text); font: 700 0.84rem var(--font-mono); }
  .is b.violet { color: var(--violet); }
  .fns { display: flex; flex-wrap: wrap; gap: 0 10px; color: var(--text-dim); font: 500 0.78rem var(--font-mono); }
  .fns.attr { color: var(--orange); }
  .to { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .arrow { color: var(--text-dim); font-weight: 700; }
  .dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--or); }
  .pname { font: 700 0.95rem var(--font-display); color: var(--or); }
  .ptype { padding: 1px 7px; border: 1px solid color-mix(in srgb, var(--violet) 55%, transparent); border-radius: 999px; color: var(--violet); font: 500 0.78rem var(--font-mono); }
  .note { color: var(--text-dim); font-size: 0.8rem; }
  .note.bad { padding: 1px 7px; border: 1px dashed var(--trait); border-radius: 999px; }
  .head { display: flex; align-items: center; gap: 8px; }
  .slot { display: grid; grid-template-columns: 7.4rem minmax(0, 1fr); gap: 4px 10px; align-items: center; padding-top: 8px; border-top: 1px solid var(--trait); }
  .label { display: flex; flex-direction: column; font: 600 0.82rem var(--font); }
  .label small { color: var(--text-dim); font-weight: 400; font-size: 0.74rem; }
  .slot .k { justify-self: start; }
</style>

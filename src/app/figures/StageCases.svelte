<script lang="ts">
  /**
   * Les trois cas pratiques de la leçon « stage », rejoués avec les réglages courants par le mini moteur :
   * définir un prim, construire le path d'un enfant, parcourir le stage, désigner le default prim.
   */
  import { Stage, parentPath } from '../../engine/stage';
  import type { Locale, ParamValues } from '../../lessons/types';
  import { definitions } from '../../lessons/01-stage';
  import TreeFigure from './TreeFigure.svelte';
  import WorkedLine from './WorkedLine.svelte';

  let { which, locale, values }: { which: 'definePrim' | 'childPath' | 'traverse' | 'defaultPrim'; locale: Locale; values: ParamValues } = $props();

  const defs = $derived(definitions(values));
  /** Le stage après les `n` premiers appels à DefinePrim. */
  function stageAfter(n: number, withDefault = false): Stage {
    const stage = Stage.createInMemory();
    for (const [path, typeName] of defs.slice(0, n)) stage.definePrim(path, typeName);
    if (withDefault) stage.setDefaultPrim(stage.getPrimAtPath(defs[0][0])!);
    return stage;
  }
  const full = $derived(stageAfter(defs.length));
  const [groupPath, groupType] = $derived(defs[0]);
  const [childPath, childType] = $derived(defs[1]);
  const childName = $derived(childPath.split('/').at(-1)!);
  const childParent = $derived(parentPath(childPath));
  const order = $derived(full.traverse());
  const withDefault = $derived(stageAfter(defs.length, true));
  const groupName = $derived(groupPath.slice(1));

  const L = {
    fr: {
      stage: 'Le {{turquoise:stage}}, vide',
      empty: 'stage = Usd.Stage.CreateInMemory()',
      path: 'Le {{vert:path}} demandé',
      type: 'Le {{violet:type}} demandé',
      define: 'Le {{or:prim}} créé',
      parent: 'Le {{vert:path}} du parent',
      name: 'Le nom du {{or:prim}}',
      child: 'Le {{vert:path}} du prim',
      rootNote: 'Le root du stage a pour path `/` : la barre oblique est déjà là.',
      before: 'Avant : aucun default prim',
      set: 'Le {{or:prim}} désigné',
      written: 'Ce que le {{ciel:fichier}} retient : un nom',
      get: 'Le default prim, relu',
      loop: 'La boucle sur le {{turquoise:stage}}',
      nth: (n: number) => `Tour ${n} : le {{or:prim}} reçu`,
    },
    en: {
      stage: 'The {{turquoise:stage}}, empty',
      empty: 'stage = Usd.Stage.CreateInMemory()',
      path: 'The requested {{vert:path}}',
      type: 'The requested {{violet:type}}',
      define: 'The {{or:prim}} created',
      parent: "The parent's {{vert:path}}",
      name: 'The name of the {{or:prim}}',
      child: "The prim's {{vert:path}}",
      rootNote: 'The root of the stage has the path `/`: the slash is already there.',
      before: 'Before: no default prim',
      set: 'The {{or:prim}} named',
      written: 'What the {{ciel:file}} keeps: a name',
      get: 'The default prim, read back',
      loop: 'The loop over the {{turquoise:stage}}',
      nth: (n: number) => `Pass ${n}: the {{or:prim}} received`,
    },
  };
  const l = $derived(L[locale]);
  /** Les prims déjà rendus par le parcours au rang k, numérotés. */
  const numbersUpTo = (k: number) => Object.fromEntries(order.slice(0, k + 1).map((p, n) => [p.path, n + 1]));
</script>

<div class="worked">
  {#if which === 'definePrim'}
    <WorkedLine name={l.stage} value={l.empty}>
      <TreeFigure prims={[]} {locale} highlight="/" />
    </WorkedLine>
    <WorkedLine name={l.path} value={`{{vert:"${groupPath}"}}`}>
      <TreeFigure prims={stageAfter(1).rootPrims} {locale} ghost={[groupPath]} showPath />
    </WorkedLine>
    <WorkedLine name={l.type} value={`{{violet:"${groupType}"}}`}>
      <TreeFigure prims={stageAfter(1).rootPrims} {locale} ghost={[groupPath]} showType />
    </WorkedLine>
    <WorkedLine name={l.define} value={`stage.DefinePrim({{vert:"${groupPath}"}}, {{violet:"${groupType}"}})`}>
      <TreeFigure prims={stageAfter(1).rootPrims} {locale} highlight={groupPath} showType showPath />
    </WorkedLine>
  {:else if which === 'childPath'}
    <WorkedLine name={l.parent} value={`{{vert:"${childParent}"}}`}>
      <TreeFigure prims={stageAfter(1).rootPrims} {locale} highlight={childParent} showPath />
    </WorkedLine>
    <WorkedLine name={l.name} value={`{{or:"${childName}"}}`}>
      <TreeFigure prims={stageAfter(2).rootPrims} {locale} ghost={[childPath]} />
    </WorkedLine>
    <WorkedLine
      name={l.child}
      value={childParent === '/' ? `{{vert:"/"}} + {{or:"${childName}"}} = {{vert:"${childPath}"}}` : `{{vert:"${childParent}"}} + "/" + {{or:"${childName}"}} = {{vert:"${childPath}"}}`}
      note={childParent === '/' ? l.rootNote : undefined}
    >
      <TreeFigure prims={stageAfter(2).rootPrims} {locale} highlight={childPath} showPath />
    </WorkedLine>
    <WorkedLine name={l.define} value={`stage.DefinePrim({{vert:"${childPath}"}}, {{violet:"${childType}"}})`}>
      <TreeFigure prims={stageAfter(2).rootPrims} {locale} highlight={childPath} showType />
    </WorkedLine>
  {:else if which === 'defaultPrim'}
    <WorkedLine name={l.before} value="bool(stage.GetDefaultPrim()) → False">
      <TreeFigure prims={full.rootPrims} {locale} showDefault />
    </WorkedLine>
    <WorkedLine name={l.set} value={`stage.SetDefaultPrim(stage.GetPrimAtPath({{vert:"${groupPath}"}}))`}>
      <TreeFigure prims={withDefault.rootPrims} {locale} highlight={groupPath} showDefault defaultPrim={groupPath} />
    </WorkedLine>
    <WorkedLine name={l.written} value={`{{ciel:defaultPrim = "${groupName}"}}`}>
      <pre class="usda">#usda 1.0
(
    defaultPrim = "{groupName}"
)</pre>
    </WorkedLine>
    <WorkedLine name={l.get} value={`stage.GetDefaultPrim().GetPath() → {{vert:${groupPath}}}`}>
      <TreeFigure prims={withDefault.rootPrims} {locale} showPath showDefault defaultPrim={groupPath} />
    </WorkedLine>
  {:else}
    <WorkedLine name={l.loop} value="for prim in stage.Traverse():">
      <TreeFigure prims={full.rootPrims} {locale} highlight="/" />
    </WorkedLine>
    {#each order as prim, k (prim.path)}
      <WorkedLine name={l.nth(k + 1)} value={`prim.GetPath() → {{vert:${prim.path}}}\n\nprim.GetTypeName() → {{violet:${prim.typeName}}}`}>
        <TreeFigure prims={full.rootPrims} {locale} highlight={prim.path} numbers={numbersUpTo(k)} />
      </WorkedLine>
    {/each}
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; }
  .usda { margin: 0; padding: 10px 12px; background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); font: 500 0.85rem/1.55 var(--font-mono); overflow-x: auto; }
</style>

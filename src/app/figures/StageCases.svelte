<script lang="ts">
  /**
   * Les trois cas pratiques de la leçon « stage », rejoués avec les réglages courants par le mini moteur :
   * définir un prim, construire le path d'un enfant, parcourir le stage.
   */
  import { Stage, parentPath } from '../../engine/stage';
  import type { Locale, ParamValues } from '../../lessons/types';
  import { definitions, GROUPS } from '../../lessons/01-stage';
  import TreeFigure from './TreeFigure.svelte';
  import WorkedLine from './WorkedLine.svelte';

  let { which, locale, values }: { which: 'definePrim' | 'childPath' | 'traverse'; locale: Locale; values: ParamValues } = $props();

  const defs = $derived(definitions(values));
  /** Le stage après les `n` premiers appels à DefinePrim. */
  function stageAfter(n: number): Stage {
    const stage = Stage.createInMemory();
    for (const [path, typeName] of defs.slice(0, n)) stage.definePrim(path, typeName);
    return stage;
  }
  const full = $derived(stageAfter(defs.length));
  const [groupPath, groupType] = $derived(defs[0]);
  /** Le cas 2 suit la première géométrie : ses groupes sont déjà définis. */
  const [childPath, childType] = $derived(defs[GROUPS]);
  const childName = $derived(childPath.split('/').at(-1)!);
  const childParent = $derived(parentPath(childPath));
  const order = $derived(full.traverse());

  const L = {
    fr: {
      stage: 'Le {{turquoise:stage}}, vide',
      empty: 'stage = Usd.Stage.CreateNew("shot.usda")',
      path: 'Le {{vert:path}} demandé',
      type: 'Le {{violet:type}} demandé',
      define: 'Le {{or:prim}} créé',
      parent: 'Le {{vert:path}} du parent',
      name: 'Le nom du {{or:prim}}',
      child: 'Le {{vert:path}} du prim',
      rootNote: 'Le root du stage a pour path `/` : la barre oblique est déjà là.',
      loop: 'La boucle sur le {{turquoise:stage}}',
      nth: (n: number) => `Tour ${n} : le {{or:prim}} reçu`,
      rest: (from: number, to: number) => `Tours ${from} à ${to} : les {{or:prims}} reçus`,
    },
    en: {
      stage: 'The {{turquoise:stage}}, empty',
      empty: 'stage = Usd.Stage.CreateNew("shot.usda")',
      path: 'The requested {{vert:path}}',
      type: 'The requested {{violet:type}}',
      define: 'The {{or:prim}} created',
      parent: "The parent's {{vert:path}}",
      name: 'The name of the {{or:prim}}',
      child: "The prim's {{vert:path}}",
      rootNote: 'The root of the stage has the path `/`: the slash is already there.',
      loop: 'The loop over the {{turquoise:stage}}',
      nth: (n: number) => `Pass ${n}: the {{or:prim}} received`,
      rest: (from: number, to: number) => `Passes ${from} to ${to}: the {{or:prims}} received`,
    },
  };
  const l = $derived(L[locale]);
  /** Les prims déjà rendus par le parcours au rang k, numérotés. */
  const numbersUpTo = (k: number) => Object.fromEntries(order.slice(0, k + 1).map((p, n) => [p.path, n + 1]));
  /** Les deux premiers tours ont chacun leur ligne ; les suivants partagent la dernière. */
  const SINGLE = 2;
  const single = $derived(order.length > SINGLE + 1 ? order.slice(0, SINGLE) : order);
  const rest = $derived(order.slice(single.length));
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
      <TreeFigure prims={stageAfter(GROUPS).rootPrims} {locale} highlight={childParent} showPath />
    </WorkedLine>
    <WorkedLine name={l.name} value={`{{or:"${childName}"}}`}>
      <TreeFigure prims={stageAfter(GROUPS + 1).rootPrims} {locale} ghost={[childPath]} />
    </WorkedLine>
    <WorkedLine
      name={l.child}
      value={childParent === '/' ? `{{vert:"/"}} + {{or:"${childName}"}} = {{vert:"${childPath}"}}` : `{{vert:"${childParent}"}} + "/" + {{or:"${childName}"}} = {{vert:"${childPath}"}}`}
      note={childParent === '/' ? l.rootNote : undefined}
    >
      <TreeFigure prims={stageAfter(GROUPS + 1).rootPrims} {locale} highlight={childPath} showPath />
    </WorkedLine>
    <WorkedLine name={l.define} value={`stage.DefinePrim({{vert:"${childPath}"}}, {{violet:"${childType}"}})`}>
      <TreeFigure prims={stageAfter(GROUPS + 1).rootPrims} {locale} highlight={childPath} showType />
    </WorkedLine>
  {:else}
    <WorkedLine name={l.loop} value="for prim in stage.Traverse():">
      <TreeFigure prims={full.rootPrims} {locale} highlight="/" />
    </WorkedLine>
    {#each single as prim, k (prim.path)}
      <WorkedLine name={l.nth(k + 1)} value={`prim.GetPath() → {{vert:${prim.path}}}\n\nprim.GetTypeName() → {{violet:${prim.typeName}}}`}>
        <TreeFigure prims={full.rootPrims} {locale} highlight={prim.path} numbers={numbersUpTo(k)} />
      </WorkedLine>
    {/each}
    {#if rest.length}
      <WorkedLine name={l.rest(single.length + 1, order.length)} value={rest.map((prim) => `{{vert:${prim.path}}} {{violet:${prim.typeName}}}`).join('\n\n')}>
        <TreeFigure prims={full.rootPrims} {locale} highlight={rest.map((prim) => prim.path)} numbers={numbersUpTo(order.length - 1)} />
      </WorkedLine>
    {/if}
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; }
</style>

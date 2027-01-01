<script lang="ts">
  /**
   * Une leçon : un onglet à la fois (Idée, Formule, Cas pratiques, Python, Rendu, Coulisses), choisi dans
   * le menu « Étape » de l'en-tête. Le panneau Réglages reste collé en bas des onglets où il agit.
   */
  import { defaultValues, type LessonModule, type Locale, type Tab } from '../lessons/types';
  import { clearAttribute, getAttribute, setAttribute } from '../engine/attributes';
  import { computeIncludedPaths, computeMembershipQuery, getAllCollections } from '../engine/collections';
  import { computeBoundMaterial, computeSurfaceSource, getDirectBinding, surfaceOutputName } from '../engine/shade';
  import { getLights, illuminates, isLight } from '../engine/lights';
  import { getCamera, getProducts, getStageRenderSettings, productVars } from '../engine/render';
  import { DRAWN_ATTRIBUTES, drawables } from '../engine/imaging';
  import type { Purpose } from '../engine/hierarchy';
  import { formatValue, type Interpolation, type Value } from '../engine/values';
  import { playRange } from '../engine/time';
  import TimeBar from './views/TimeBar.svelte';
  import { exportToString } from '../engine/usda';
  import { findEntry } from '../lessons/lexicon';
  import { endStage, otherLayers } from '../lessons/result';
  import { composeStage, editAttribute, editBinding, editInstanceable, editKind, editLayer, editLightLink, editVariantSelection, findLoadable, getLayerStack, isLoaded, sessionName, type Scene } from '../engine/compose';
  import { getVariantNames, getVariantSelection, getVariantSetNames } from '../engine/variants';
  import { getKind, isModel, KINDS } from '../engine/model';
  import { instanceOf, isInstance, isInstanceProxy } from '../engine/instancing';
  import { getRelationships } from '../engine/relationships';
  import { Stage, type Prim } from '../engine/stage';
  import { uiText, type UiKey } from './i18n.svelte';
  import { navigate, routeUrl, LEXICON } from './router.svelte';
  import { lessonUi } from './ui.svelte';
  import { tabsOf, TAB_KEYS } from './tabs';
  import { figureOf, type FigureDef } from './figures';
  import PageLink from './PageLink.svelte';
  import { typo } from './typo';
  import Prose from './Prose.svelte';
  import CaptureFigure from './Capture.svelte';
  import CodeView from './CodeView.svelte';
  import AttributeTable from './figures/AttributeTable.svelte';
  import TreeFigure from './figures/TreeFigure.svelte';
  import Viewport3D from './views/Viewport3D.svelte';
  import UsdaEditor from './views/UsdaEditor.svelte';
  import HierarchyPanel from './views/HierarchyPanel.svelte';
  import XformPanel from './views/XformPanel.svelte';
  import SchemaPanel from './views/SchemaPanel.svelte';
  import LayerPanel from './views/LayerPanel.svelte';
  import AttributesByOwner from './figures/AttributesByOwner.svelte';
  import { API_MODULES, applyAPI, setTypeName } from '../engine/schemas';
  import { addOpName, addXformOp, getXformOpOrder, opName, type EditableOpType } from '../engine/xform';
  import { visibilityMarks } from './figures/visibility';
  import SettingsDrawer, { visibleParams } from './SettingsDrawer.svelte';
  import QuizTab from './quiz/QuizTab.svelte';
  import { noteTab } from './quiz/progress.svelte';
  import { noteRead } from './lastRead.svelte';

  let { lesson, locale, prev, next, onTab }: { lesson: LessonModule; locale: Locale; /** Les leçons voisines. */ prev?: LessonModule; next?: LessonModule; onTab: (tab: Tab) => void } = $props();
  const t = (k: UiKey) => uiText(locale, k);
  const tx = $derived(lesson.texts[locale]);
  const tabs = $derived(tabsOf(lesson));
  const tab = $derived(tabs.includes(lessonUi.tab) ? lessonUi.tab : 'concept');
  const prevTab = $derived(tabs[tabs.indexOf(tab) - 1]);
  const nextTab = $derived(tabs[tabs.indexOf(tab) + 1]);
  // Le quiz retient les onglets ouverts : Idée et Cas pratiques font de la leçon une leçon lue.
  $effect(() => noteTab(lesson.id, tab));
  // L'accueil retient la dernière étape ouverte, pour « Continuer ».
  $effect(() => noteRead(lesson.id, tab));

  // svelte-ignore state_referenced_locally -- la leçon ne change pas pendant la vie du composant ({#key} dans App).
  let values = $state(defaultValues(lesson));
  /**
   * Les changements faits dans le Rendu, dans l'ordre : chacun rejoue un `Set` (ou un `Clear`, valeur `null`)
   * sur le stage des réglages, l'ajout d'un xformOp (`add`), un changement de type (`typeName`) ou un API schema
   * posé (`api`). Changer un réglage repart du stage de la leçon.
   */
  type Edit = { path: string; name: string; value: Value | null; call: string; add?: EditableOpType; typeName?: string; api?: string; /** Le choix d'un variant : le variant set, et le variant (`null` : le choix est effacé). */ variant?: { set: string; name: string | null }; /** Le kind écrit sur le prim (`null` : l'opinion est effacée). */ kind?: string | null; /** `instanceable` écrit sur le prim. */ instanceable?: boolean; /** Le binding écrit sur le prim : le path d'un material (`null` : `UnbindDirectBinding`). */ binding?: string | null; /** Le path d'une lampe qui n'éclaire plus ce prim : `ExcludePath` sur son light linking. */ unlit?: string; /** Le layer où l'opinion s'écrit ; absent : le root layer. */ target?: string };
  let edits = $state.raw<Edit[]>([]);
  /** L'edit target choisi dans le Rendu : le nom d'un layer du layer stack ; absent : le root layer. */
  let target = $state<string>();
  /** Les prims dont le payload est déchargé dans le Rendu : un état du stage, écrit dans aucun layer. */
  let unloaded = $state.raw<string[]>([]);
  /** Le dernier appel de chargement, montré sous la liste des payloads. */
  let loadCall = $state('');
  $effect(() => {
    JSON.stringify(values);
    edits = [];
    unloaded = [];
    loadCall = '';
  });
  const stage = $derived.by(() => {
    let edited = lesson.stage(values);
    // Tout stage a un session layer, vide tant que rien n'y est écrit : il se choisit comme edit target.
    if (lesson.showEditTarget && edited.scene) edited.scene.session ??= Stage.createInMemory();
    if (lesson.showLoad && edited.scene && unloaded.length) {
      edited.scene.unloaded = [...unloaded];
      edited = composeStage(edited.scene);
    }
    for (const e of edits) {
      const prim = edited.getPrimAtPath(e.path);
      if (!prim) continue;
      if (edited.scene) {
        // Un stage de plusieurs layers : l'opinion s'écrit dans le layer de l'edit target, puis le stage se recompose.
        edited.scene.editTarget = e.target;
        if (e.variant) editVariantSelection(edited.scene, e.path, e.variant.set, e.variant.name);
        else if (e.kind !== undefined) editKind(edited.scene, e.path, e.kind);
        else if (e.instanceable !== undefined) editInstanceable(edited.scene, e.path, e.instanceable);
        else if (e.binding !== undefined) editBinding(edited.scene, e.path, e.binding);
        else if (e.unlit !== undefined) editLightLink(edited.scene, e.unlit, e.path);
        // Un prim devenu instance proxy ne reçoit plus d'opinion : pxr refuse d'y écrire.
        else if (prim.instanceProxy) continue;
        else if (!getAttribute(prim, e.name)) continue;
        else editAttribute(edited.scene, prim, e.name, e.value);
        edited = composeStage(edited.scene);
      } else if (e.typeName !== undefined) setTypeName(prim, e.typeName);
      else if (e.api) applyAPI(prim, e.api);
      else if (e.add) {
        if (!getXformOpOrder(prim).includes(opName(e.add))) addXformOp(prim, e.add);
      } else if (!getAttribute(prim, e.name)) continue;
      else if (e.value === null) clearAttribute(prim, e.name);
      else setAttribute(prim, e.name, e.value);
    }
    if (edited.scene) edited.scene.editTarget = target;
    return edited;
  });
  function edit(path: string, name: string, value: Value | null) {
    const typeName = getAttribute(stage.getPrimAtPath(path)!, name)!.typeName;
    const call = `stage.GetPrimAtPath("${path}").GetAttribute("${name}").${value === null ? 'Clear()' : `Set(${formatValue(typeName, value)})`}`;
    edits = [...edits.filter((e) => e.path !== path || e.name !== name || e.target !== target), { path, name, value, call, target }];
  }
  function setType(path: string, typeName: string) {
    const call = `stage.GetPrimAtPath("${path}").SetTypeName("${typeName}")`;
    edits = [...edits.filter((e) => e.path !== path || e.typeName === undefined), { path, name: '=type', value: null, call, typeName }];
  }
  function applyApi(path: string, api: string) {
    const call = `${API_MODULES[api]}.${api}.Apply(stage.GetPrimAtPath("${path}"))`;
    edits = [...edits, { path, name: `+${api}`, value: null, call, api }];
  }
  function addOp(path: string, type: EditableOpType) {
    const call = `UsdGeom.Xformable(stage.GetPrimAtPath("${path}")).${addOpName(type)}()`;
    edits = [...edits, { path, name: `+${type}`, value: null, call, add: type }];
  }
  /** Choisit un variant pour le prim, comme `SetVariantSelection` ; `null` efface le choix du layer où le tableau écrit. */
  function selectVariant(path: string, set: string, name: string | null) {
    const call = `stage.GetPrimAtPath("${path}").GetVariantSet("${set}").${name === null ? 'ClearVariantSelection()' : `SetVariantSelection("${name}")`}`;
    edits = [...edits.filter((e) => e.path !== path || e.variant?.set !== set || e.target !== target), { path, name: `=variant:${set}`, value: null, call, variant: { set, name }, target }];
  }
  /** Écrit le kind du prim, comme `Usd.ModelAPI(prim).SetKind(kind)` ; `null` efface l'opinion du layer où le tableau écrit. */
  function setKindOf(path: string, kind: string | null) {
    const get = `prim = stage.GetPrimAtPath("${path}")\n`;
    const call = get + (kind === null ? 'prim.ClearMetadata("kind")' : `Usd.ModelAPI(prim).SetKind("${kind}")`);
    edits = [...edits.filter((e) => e.path !== path || e.kind === undefined || e.target !== target), { path, name: '=kind', value: null, call, kind, target }];
  }
  /** Écrit `instanceable` sur le prim, comme `prim.SetInstanceable(on)`. */
  function setInstanceableOf(path: string, on: boolean) {
    const call = `stage.GetPrimAtPath("${path}")\n.SetInstanceable(${on ? 'True' : 'False'})`;
    edits = [...edits.filter((e) => e.path !== path || e.instanceable === undefined || e.target !== target), { path, name: '=instanceable', value: null, call, instanceable: on, target }];
  }
  /** Relie le prim à un material, comme `MaterialBindingAPI.Apply(prim).Bind(material)` ; `null` : `UnbindDirectBinding()`. */
  function setBindingOf(path: string, material: string | null) {
    const api = `prim = stage.GetPrimAtPath("${path}")\n`;
    const call = api + (material === null ? 'UsdShade.MaterialBindingAPI(prim)\n.UnbindDirectBinding()' : `material = UsdShade.Material.Get(stage, "${material}")\nUsdShade.MaterialBindingAPI.Apply(prim)\n.Bind(material)`);
    edits = [...edits.filter((e) => e.path !== path || e.binding === undefined || e.target !== target), { path, name: '=binding', value: null, call, binding: material, target }];
  }
  /** Retire le prim de ce qu'une lampe éclaire, comme `ExcludePath` sur son light linking ; un second appui annule. */
  function toggleLightOf(path: string, light: string) {
    const name = `=lightLink:${light}`;
    const known = edits.some((e) => e.path === path && e.name === name);
    const call = `lampe = stage.GetPrimAtPath("${light}")\nlien = UsdLux.LightAPI(lampe)\n.GetLightLinkCollectionAPI()\nlien.ExcludePath("${path}")`;
    edits = known ? edits.filter((e) => e.path !== path || e.name !== name) : [...edits, { path, name, value: null, call, unlit: light, target }];
  }
  /** Charge ou décharge le payload d'un prim, comme `stage.Load(path)` et `stage.Unload(path)`. */
  function load(path: string, loaded: boolean) {
    unloaded = loaded ? unloaded.filter((u) => u !== path) : [...unloaded, path];
    loadCall = `stage.${loaded ? 'Load' : 'Unload'}("${path}")`;
  }
  /** L'appel qui choisit l'edit target courant. */
  function targetCall(scene: Scene): string {
    const name = scene.editTarget ?? scene.root;
    const layer = name === scene.root ? 'stage.GetRootLayer()' : name === sessionName(scene) ? 'stage.GetSessionLayer()' : `Sdf.Layer.FindOrOpen("${name}")`;
    return `stage.SetEditTarget(${layer})`;
  }
  // L'onglet Idée montre toujours le stage par défaut : ses schémas illustrent le texte, pas les réglages.
  const defaultStage = $derived(lesson.stage(defaultValues(lesson)));
  const usda = $derived(exportToString(stage));
  // Les autres fichiers du plan, dans l'ordre du layer stack : un onglet chacun dans les Coulisses.
  const layerTexts = $derived.by(() => {
    const all = otherLayers(stage);
    const order = stage.scene ? getLayerStack(stage.scene, false).map((l) => l.name) : [];
    return Object.fromEntries([...order.filter((name) => name in all), ...Object.keys(all).filter((name) => !order.includes(name))].map((name) => [name, all[name]]));
  });
  // svelte-ignore state_referenced_locally
  let selected = $state<string | undefined>(lesson.focusPrim);
  $effect(() => {
    if (selected && !stage.getPrimAtPath(selected)) selected = undefined;
  });
  const selectedPrim = $derived(selected ? stage.getPrimAtPath(selected) : undefined);
  // Le temps du Rendu : le time code du curseur et l'interpolation du stage. Sans curseur, les valeurs hors animation.
  const range = $derived(lesson.showTime ? playRange(stage) : undefined);
  // svelte-ignore state_referenced_locally
  let time = $state(playRange(lesson.stage(defaultValues(lesson)))?.[0] ?? 0);
  let interpolation = $state<Interpolation>('linear');
  const now = $derived(range ? time : undefined);
  // Les purposes que la vue 3D dessine, en plus de default : au départ ceux de usdview (proxy seul).
  let shownPurposes = $state<Purpose[]>(['proxy']);
  const viewPurposes = $derived<Purpose[] | undefined>(lesson.showPurposes ? ['default', ...shownPurposes] : undefined);
  const togglePurpose = (purpose: Purpose) => (shownPurposes = shownPurposes.includes(purpose) ? shownPurposes.filter((p) => p !== purpose) : [...shownPurposes, purpose]);
  // Les attributs qui se changent dans le tableau du Rendu, et ce que l'arbre dit des prims cachés.
  const editable = $derived(lesson.editableAttributes ?? [...DRAWN_ATTRIBUTES].sort());
  const marks = $derived(lesson.showHierarchy ? visibilityMarks(stage, locale) : undefined);
  // Les kinds dans l'arbre : en clair pour un model, discret pour un kind hors de la model hierarchy.
  const kindBadges = $derived(
    lesson.showKind
      ? Object.fromEntries(
          stage
            .traverse()
            .filter((p) => getKind(p))
            .map((p) => [p.path, { text: getKind(p), tone: isModel(stage, p) ? ('role' as const) : ('quiet' as const) }]),
        )
      : undefined,
  );

  // Les instances dans l'arbre : chacune porte son étiquette, ses instance proxies sont en retrait.
  const instanceBadges = $derived(lesson.showInstances ? Object.fromEntries(stage.traverse().filter(isInstance).map((p) => [p.path, { text: 'instance', tone: 'role' as const }])) : undefined);
  const proxyPaths = $derived(lesson.showInstances ? stage.traverse(true).filter(isInstanceProxy).map((p) => p.path) : undefined);

  // Les materials dans l'arbre : chaque prim relié à un material porte son nom.
  const materialBadges = $derived(
    lesson.showMaterials
      ? Object.fromEntries(
          stage.traverse(true).flatMap((p) => {
            const material = computeBoundMaterial(stage, p)?.material;
            return material ? [[p.path, { text: material.slice(material.lastIndexOf('/') + 1), tone: 'value' as const }]] : [];
          }),
        )
      : undefined,
  );
  /** Les materials du stage : les prims de type Material, par leur path. */
  const materials = $derived(lesson.showMaterials ? stage.traverse().filter((p) => p.typeName === 'Material').map((p) => p.path) : []);
  /** Un material ou un prim rangé sous lui : on ne lui donne pas de binding. */
  const inMaterial = (path: string) => materials.some((material) => path === material || path.startsWith(material + '/'));

  // Le render context que la vue 3D lit sur chaque material, comme un render delegate nomme le sien.
  const RENDER_CONTEXTS = ['glslfx', 'ri'];
  let renderContext = $state('glslfx');
  const viewContext = $derived(lesson.showDelegate ? renderContext : '');
  /** Pour chaque material du stage : le shader que le render context choisi lit, et la sortie qui a répondu. */
  const surfaces = $derived(
    lesson.showDelegate
      ? stage
          .traverse()
          .filter((p) => p.typeName === 'Material')
          .map((material) => {
            const own = surfaceOutputName(renderContext);
            const source = computeSurfaceSource(stage, material, renderContext)?.shader.path;
            const universal = computeSurfaceSource(stage, material)?.shader.path;
            const answered = source && source !== universal ? own : surfaceOutputName();
            return { path: material.path, source, output: source ? answered : undefined };
          })
      : [],
  );
  // Le rendu que le stage désigne : le RenderSettings de `renderSettingsPrimPath`.
  const renderSettings = $derived(lesson.showRender ? getStageRenderSettings(stage) : undefined);

  // Les lampes dans l'arbre : chaque géométrie porte le nom des lampes qui l'éclairent.
  const lights = $derived(lesson.showLights ? getLights(stage) : []);
  const GEOMETRY = new Set(['Sphere', 'Cube', 'Cone', 'Cylinder', 'Mesh']);
  const lightBadges = $derived(
    lesson.showLights
      ? Object.fromEntries(
          stage
            .traverse(true)
            .filter((p) => GEOMETRY.has(p.typeName))
            .map((p) => {
              const names = lights.filter((light) => illuminates(light, p.path)).map((light) => light.name);
              return [p.path, names.length ? { text: names.join(' + '), tone: 'value' as const } : { text: t('noLight'), tone: 'quiet' as const }];
            }),
        )
      : undefined,
  );
  /** Vrai si un appui du Rendu a retiré ce prim de ce que la lampe éclaire. */
  const unlitHere = (path: string, light: string) => edits.some((e) => e.path === path && e.unlit === light);

  // Les collections dans l'arbre : chaque membre porte le nom de sa collection.
  const collectionBadges = $derived.by(() => {
    if (!lesson.showCollections) return undefined;
    const names: Record<string, string[]> = {};
    for (const prim of stage.traverse()) for (const name of getAllCollections(prim)) for (const path of computeIncludedPaths(stage, computeMembershipQuery(prim, name))) (names[path] ??= []).push(name);
    return Object.fromEntries(Object.entries(names).map(([path, list]) => [path, { text: list.join(', '), tone: 'role' as const }]));
  });

  /** Une puce de l'idée : la phrase clé (premier paragraphe), puis le reste. */
  const ideas = $derived(tx.ideas.map((idea) => {
    const [head, ...rest] = idea.split(/\n\s*\n/);
    return { head, body: rest.join('\n\n') };
  }));
  const ideaFigs = $derived(lesson.ideaFigures.map((id) => figureOf(lesson, id)));
  const caseFigs = $derived(tx.cases.map((c) => figureOf(lesson, c.worked)));
  const formulaFig = $derived(figureOf(lesson, lesson.formulaFigure));
  const words = $derived(lesson.lexicon.map(findEntry).filter((e) => !!e));
  function openLexicon(ev: MouseEvent, id: string) {
    ev.preventDefault();
    navigate({ lessonId: LEXICON }, `lex-${id}`);
  }
</script>

{#snippet targetButton(name: string, root: string)}
  <button class={{ sel: (target ?? root) === name }} aria-pressed={(target ?? root) === name} onclick={() => (target = name === root ? undefined : name)}>{name}</button>
{/snippet}

{#snippet variantRow(prim: Prim, set: string)}
  <div class="targets" role="group" aria-label={set}>
    <span class="set">{set}</span>
    {#each getVariantNames(prim, set) as name (name)}
      <button class={{ sel: getVariantSelection(prim, set) === name }} aria-pressed={getVariantSelection(prim, set) === name} onclick={() => selectVariant(prim.path, set, name)}>"{name}"</button>
    {/each}
    <button class="none" onclick={() => selectVariant(prim.path, set, null)}>{t('noSelection')}</button>
  </div>
{/snippet}

{#snippet kindRow(prim: Prim)}
  <div class="targets" role="group" aria-label="kind">
    {#each KINDS as kind (kind)}
      <button class={{ sel: getKind(prim) === kind }} aria-pressed={getKind(prim) === kind} onclick={() => setKindOf(prim.path, kind)}>"{kind}"</button>
    {/each}
    <button class="none" onclick={() => setKindOf(prim.path, null)}>{t('noKind')}</button>
  </div>
{/snippet}

{#snippet loadRow(path: string, on: boolean)}
  <li>
    <button class="loadable" onclick={() => (selected = path)}>{path}</button>
    <span class={['state', { off: !on }]}>{t(on ? 'loaded' : 'unloaded')}</span>
    <button class="toggle" onclick={() => load(path, !on)}>{on ? 'Unload()' : 'Load()'}</button>
  </li>
{/snippet}

{#snippet figure(fig: FigureDef, idea: boolean)}
  <!-- Un schéma de l'idée illustre le texte : il garde le stage par défaut. Un cas pratique suit les réglages. -->
  {#if idea}
    <div class="idea-fig"><fig.is {locale} values={defaultValues(lesson)} {...fig.tree ? { prims: defaultStage.rootPrims, defaultPrim: defaultStage.getDefaultPrim()?.path } : {}} {...fig.props} /></div>
  {:else}
    <fig.is {locale} {values} {...fig.tree ? { prims: stage.rootPrims, defaultPrim: stage.getDefaultPrim()?.path } : {}} {...fig.props} />
  {/if}
{/snippet}

<article class="lesson" data-tab={tab}>
  <div class="panel">
    {#if tab === 'concept'}
      <ul class="ideas">
        {#each ideas as idea, n (n)}
          <li>
            <div class="idea-title"><Prose text={idea.head} /></div>
            {#if idea.body}<div class="idea-body"><Prose text={idea.body} /></div>{/if}
            {#if ideaFigs[n]}{@render figure(ideaFigs[n], true)}{/if}
            {#if lesson.ideaCaptures?.[n]}<CaptureFigure capture={lesson.ideaCaptures[n]} {locale} />{/if}
          </li>
        {/each}
      </ul>
      {#if words.length}
        <p class="words">
          <span>{t('lexWords')}{t('colon')}</span>
          {#each words as w (w.id)}
            <a class="word {w.color ?? ''}" href={`${routeUrl(locale, LEXICON)}#lex-${w.id}`} onclick={(e) => openLexicon(e, w.id)}>{w.texts[locale].term}</a>
          {/each}
        </p>
      {/if}
    {:else if tab === 'formula' && tx.formulaSection}
      <section class="formula">
        <div class="expr"><Prose text={tx.formulaSection.expr} /></div>
        {#if tx.formulaSection.read}<div class="prose"><Prose text={tx.formulaSection.read} /></div>{/if}
        {#if formulaFig}{@render figure(formulaFig, true)}{/if}
        <dl>
          {#each tx.formulaSection.terms as term (term.sym)}
            <div class="term"><dt><span class="sym"><Prose text={term.sym} inline /></span><span class="tname">{term.name}</span></dt><dd><Prose text={term.text} /></dd></div>
          {/each}
        </dl>
      </section>
    {:else if tab === 'practice'}
      {#each tx.cases as c, n (n)}
        <section class="case">
          <h3><span class="num">{n + 1}</span>{c.title}</h3>
          {#if c.text}<div class="prose"><Prose text={c.text} /></div>{/if}
          {#if caseFigs[n]}{@render figure(caseFigs[n], false)}{/if}
        </section>
      {/each}
    {:else if tab === 'code'}
      <div class="prose calls"><Prose text={tx.code} /></div>
      <CodeView source={lesson.python.source} file={lesson.python.file} {locale} saved={exportToString(endStage(lesson))} files={otherLayers(endStage(lesson))} />
    {:else if tab === 'render'}
      <div class="prose"><Prose text={tx.render} /></div>
      <div class="split">
        <div class="pane">
          <h4>{t('tree')}</h4>
          <TreeFigure prims={stage.rootPrims} {locale} showType showDefault defaultPrim={stage.getDefaultPrim()?.path} badges={marks?.badges ?? kindBadges ?? instanceBadges ?? collectionBadges ?? lightBadges ?? materialBadges} dim={marks?.dim ?? proxyPaths} {selected} onselect={(p) => (selected = selected === p ? undefined : p)} />
          {#if lesson.showHierarchy}
            <!-- Sous l'arbre : le prim choisi, situé. La vue 3D et le tableau des attributs restent voisins. -->
            <h4 class="sub">{t('hierOf')} {selectedPrim?.path ?? '…'}</h4>
            {#if selectedPrim}
              <HierarchyPanel {stage} prim={selectedPrim} {locale} onselect={(p) => (selected = p)} />
            {:else}
              <p class="pick">{t('pickPrimHier')}</p>
            {/if}
          {/if}
        </div>
        <div class="pane view">
          <h4>{t('viewport')}</h4>
          <Viewport3D drawables={drawables(stage, now, interpolation, viewPurposes, viewContext)} {selected} hint={t('viewportHint')} />
        </div>
      </div>
      {#if lesson.showDelegate}
        <!-- Le render context d'un render delegate : la sortie de chaque material que la vue 3D lit. -->
        <div class="pane">
          <h4>{t('renderContextOf')}</h4>
          <div class="targets" role="group" aria-label={t('renderContextOf')}>
            {#each RENDER_CONTEXTS as context (context)}
              <button class={{ sel: renderContext === context }} aria-pressed={renderContext === context} onclick={() => (renderContext = context)}>{context}</button>
            {/each}
          </div>
          <ul class="rels">
            {#each surfaces as { path, source, output } (path)}
              <li>
                <button class="loadable" onclick={() => (selected = path)}>{path}</button>
                <span class="rel">ComputeSurfaceSource(<b>"{renderContext}"</b>)</span>
                {#if source}
                  <button class="loadable" onclick={() => (selected = source)}>{source}</button>
                  <span class="rel">{t('readFrom')} <b>{output}</b></span>
                {:else}
                  <span class="rel">{t('noSurface')}</span>
                {/if}
              </li>
            {/each}
          </ul>
        </div>
      {/if}
      {#if lesson.showPurposes}
        <!-- Comme le menu Display Purposes de usdview : default est toujours dessiné, les trois autres au choix. -->
        <div class="pane">
          <h4>{t('displayPurposes')}</h4>
          <div class="targets" role="group" aria-label={t('displayPurposes')}>
            {#each ['proxy', 'render', 'guide'] as const as purpose (purpose)}
              <button class={{ sel: shownPurposes.includes(purpose) }} aria-pressed={shownPurposes.includes(purpose)} onclick={() => togglePurpose(purpose)}>{purpose}</button>
            {/each}
          </div>
        </div>
      {/if}
      {#if range}
        <!-- Sous la vue 3D : le time code où elle lit les valeurs. -->
        <div class="pane">
          <h4>{t('timeOf')}</h4>
          <TimeBar bind:time bind:interpolation {range} {locale} />
        </div>
      {/if}
      {#if lesson.showXform}
        <!-- Sous la vue 3D : les ops du prim choisi, à changer en la regardant. -->
        <div class="pane xform">
          <h4>{t('xformOf')} {selectedPrim?.path ?? '…'}</h4>
          {#if selectedPrim}
            <XformPanel {stage} prim={selectedPrim} {locale} onset={(name, value) => edit(selectedPrim.path, name, value)} onadd={(type) => addOp(selectedPrim.path, type)} />
          {:else}
            <p class="pick">{t('pickPrimXform')}</p>
          {/if}
        </div>
      {/if}
      {#if lesson.showSchemas}
        <!-- Sous la vue 3D : le type du prim choisi, sa lignée et ses API schemas. -->
        <div class="pane xform">
          <h4>{t('schemaOf')} {selectedPrim?.path ?? '…'}</h4>
          {#if selectedPrim}
            <SchemaPanel prim={selectedPrim} {locale} ontype={(typeName) => setType(selectedPrim.path, typeName)} onapply={(api) => applyApi(selectedPrim.path, api)} />
          {:else}
            <p class="pick">{t('pickPrimSchema')}</p>
          {/if}
        </div>
      {/if}
      {#if lesson.showEditTarget && stage.scene}
        <!-- Le layer où le tableau des attributs écrit : un layer du layer stack, le plus fort à gauche. -->
        <div class="pane">
          <h4>{t('editTarget')}</h4>
          <div class="targets" role="group" aria-label={t('editTarget')}>
            {#each getLayerStack(stage.scene) as l (l.name)}
              {@render targetButton(l.name, stage.scene.root)}
            {/each}
          </div>
          <p class="call"><code>{targetCall(stage.scene)}</code></p>
        </div>
      {/if}
      {#if lesson.showVariants && stage.scene}
        <!-- Les variant sets du prim choisi : le choix d'un variant s'écrit dans l'edit target, sur ce prim. -->
        <div class="pane">
          <h4>{t('variantsOf')} {selectedPrim?.path ?? '…'}</h4>
          {#if selectedPrim && getVariantSetNames(selectedPrim).length}
            {#each getVariantSetNames(selectedPrim) as set (set)}
              {@render variantRow(selectedPrim, set)}
            {/each}
          {:else}
            <p class="pick">{t('pickPrimVariant')}</p>
          {/if}
        </div>
      {/if}
      {#if lesson.showKind && stage.scene}
        <!-- Le kind du prim choisi : il s'écrit dans l'edit target, sur ce prim. -->
        <div class="pane">
          <h4>{t('kindOf')} {selectedPrim?.path ?? '…'}</h4>
          {#if selectedPrim}
            {@render kindRow(selectedPrim)}
            <p class="call"><code>prim.IsModel() → {isModel(stage, selectedPrim) ? 'True' : 'False'}</code></p>
          {:else}
            <p class="pick">{t('pickPrimKind')}</p>
          {/if}
        </div>
      {/if}
      {#if lesson.showInstances && stage.scene}
        <!-- `instanceable` sur le prim choisi : il s'écrit dans l'edit target, sur ce prim. -->
        <div class="pane">
          <h4>{t('instanceableOf')} {selectedPrim?.path ?? '…'}</h4>
          {#if selectedPrim && isInstanceProxy(selectedPrim)}
            <p class="pick">{t('proxyOf')} {instanceOf(stage, selectedPrim)?.path}.</p>
          {:else if selectedPrim}
            <div class="targets" role="group" aria-label="instanceable">
              {#each [true, false] as on (on)}
                <button class={{ sel: (selectedPrim.instanceable ?? false) === on }} aria-pressed={(selectedPrim.instanceable ?? false) === on} onclick={() => setInstanceableOf(selectedPrim.path, on)}>{on ? 'True' : 'False'}</button>
              {/each}
            </div>
            <p class="call"><code>prim.IsInstance() → {isInstance(selectedPrim) ? 'True' : 'False'}</code></p>
          {:else}
            <p class="pick">{t('pickPrimInstance')}</p>
          {/if}
        </div>
      {/if}
      {#if lesson.showMaterials && stage.scene}
        <!-- Le binding du prim choisi : il s'écrit dans l'edit target, sur ce prim, et vaut pour ses descendants. -->
        <div class="pane">
          <h4>{t('bindingOf')} {selectedPrim && !inMaterial(selectedPrim.path) ? selectedPrim.path : '…'}</h4>
          {#if selectedPrim && isInstanceProxy(selectedPrim)}
            <p class="pick">{t('proxyOf')} {instanceOf(stage, selectedPrim)?.path}.</p>
          {:else if selectedPrim && !inMaterial(selectedPrim.path)}
            <div class="targets" role="group" aria-label="material:binding">
              {#each materials as material (material)}
                <button class={{ sel: getDirectBinding(selectedPrim) === material }} aria-pressed={getDirectBinding(selectedPrim) === material} onclick={() => setBindingOf(selectedPrim.path, material)}>Bind({material.slice(material.lastIndexOf('/') + 1)})</button>
              {/each}
              <button class="none" onclick={() => setBindingOf(selectedPrim.path, null)}>UnbindDirectBinding()</button>
            </div>
            <p class="call"><code>ComputeBoundMaterial() → {computeBoundMaterial(stage, selectedPrim)?.material ?? 'None'}</code></p>
          {:else}
            <p class="pick">{t('pickPrimBinding')}</p>
          {/if}
        </div>
      {/if}
      {#if lesson.showRender}
        <!-- Ce que le stage demande de rendre : le RenderSettings que le layer désigne, sa caméra, ses images et leurs AOV. -->
        <div class="pane">
          <h4>{t('renderAsk')}</h4>
          {#if renderSettings}
            <ul class="rels">
              <li>
                <span class="rel">renderSettingsPrimPath</span>
                <button class="loadable" onclick={() => (selected = renderSettings.path)}>{renderSettings.path}</button>
                <span class="rel">resolution <b>{formatValue('int2', getAttribute(renderSettings, 'resolution')?.value ?? [])}</b></span>
              </li>
              {#if getCamera(renderSettings)}
                <li>
                  <span class="rel">rel <b>camera</b></span>
                  <button class="loadable" onclick={() => (selected = getCamera(renderSettings))}>{getCamera(renderSettings)}</button>
                </li>
              {/if}
              {#each getProducts(renderSettings).map((path) => ({ path, product: stage.getPrimAtPath(path) })) as { path, product } (path)}
                <li>
                  <span class="rel">rel <b>products</b></span>
                  <button class="loadable" onclick={() => (selected = path)}>{path}</button>
                  {#if product}
                    <span class="rel">productName <b>{getAttribute(product, 'productName')?.value}</b></span>
                    {#each productVars(stage, product) as aov (aov.path)}
                      <button class="loadable" onclick={() => (selected = aov.path)}>{aov.path}</button>
                      <span class="rel">{aov.sourceType} · <b>{aov.sourceName}</b> · {aov.dataType}</span>
                    {/each}
                  {/if}
                </li>
              {/each}
            </ul>
          {:else}
            <p class="pick">{t('noRenderSettings')}</p>
          {/if}
        </div>
      {/if}
      {#if lesson.showLights && stage.scene}
        <!-- Le light linking du prim choisi : pour chaque lampe, s'il est membre de sa collection lightLink. -->
        <div class="pane">
          <h4>{t('lightsOf')} {selectedPrim && !isLight(selectedPrim) ? selectedPrim.path : '…'}</h4>
          {#if selectedPrim && !isLight(selectedPrim)}
            {#each lights as light (light.path)}
              <div class="targets">
                <span class="set">{light.name} : IsPathIncluded → {illuminates(light, selectedPrim.path) ? 'True' : 'False'}</span>
                {#if unlitHere(selectedPrim.path, light.path)}
                  <button class="none" onclick={() => toggleLightOf(selectedPrim.path, light.path)}>{t('undo')}</button>
                {:else if illuminates(light, selectedPrim.path)}
                  <button onclick={() => toggleLightOf(selectedPrim.path, light.path)}>ExcludePath()</button>
                {/if}
              </div>
            {/each}
          {:else}
            <p class="pick">{t('pickPrimLight')}</p>
          {/if}
        </div>
      {/if}
      {#if lesson.showLoad && stage.scene}
        <!-- Les prims qui portent un payload : chacun se charge et se décharge, sans rien écrire dans un layer. -->
        <div class="pane">
          <h4>{t('payloads')}</h4>
          <ul class="loads">
            {#each findLoadable(stage) as path (path)}
              {@render loadRow(path, isLoaded(stage, path))}
            {/each}
          </ul>
          {#if loadCall}<p class="call"><span>{t('lastCall')}{t('colon')}</span> <code>{loadCall}</code></p>{/if}
        </div>
      {/if}
      {#if lesson.showLayers}
        <!-- Ce que le layer écrit pour le prim choisi : son prim spec, qui suit les changements du tableau. -->
        <div class="pane">
          <h4>{t(stage.scene ? 'inLayers' : 'inLayer')} {selectedPrim?.path ?? '…'}</h4>
          {#if selectedPrim}
            <LayerPanel prim={selectedPrim} />
          {:else}
            <p class="pick">{t('pickPrimLayer')}</p>
          {/if}
        </div>
      {/if}
      {#if lesson.showAttributes}
        <div class="pane">
          <div class="attr-head">
            <h4>{t('attributesOf')} {selectedPrim?.path ?? '…'}</h4>
            {#if edits.length}<button class="undo" onclick={() => (edits = [])}>{t('usdaReset')}</button>{/if}
          </div>
          {#if selectedPrim && lesson.showSchemas}
            <AttributesByOwner prim={selectedPrim} {locale} {editable} onset={(name, value) => edit(selectedPrim.path, name, value)} onclear={(name) => edit(selectedPrim.path, name, null)} />
          {:else if selectedPrim}
            <AttributeTable prim={selectedPrim} {locale} header={false} showSource editable={isInstanceProxy(selectedPrim) ? [] : editable} time={now} {interpolation} editLayer={stage.scene ? editLayer(stage.scene).name : undefined} onset={(name, value) => edit(selectedPrim.path, name, value)} onclear={(name) => edit(selectedPrim.path, name, null)} />
          {:else}
            <p class="pick">{t('pickPrim')}</p>
          {/if}
          {#if selectedPrim && isInstanceProxy(selectedPrim)}<p class="pick">{t('proxyReadOnly')}</p>{/if}
          {#if selectedPrim && getRelationships(selectedPrim).length}
            <!-- Les relationships du prim : chacune désigne d'autres prims par leur path. -->
            <ul class="rels">
              {#each getRelationships(selectedPrim) as rel (rel.name)}
                <li>
                  <span class="rel">rel <b>{rel.name}</b></span>
                  {#each rel.targets as target (target)}<button class="loadable" onclick={() => (selected = target)}>{target}</button>{/each}
                </li>
              {/each}
            </ul>
          {/if}
          {#if edits.length}<p class="call"><span>{t('lastCall')}{t('colon')}</span> <code>{edits.at(-1)!.call}</code></p>{/if}
        </div>
      {/if}
    {:else if tab === 'backstage'}
      <div class="prose"><Prose text={tx.backstage} /></div>
      <UsdaEditor source={usda} layers={layerTexts} {locale} showAttributes={lesson.showAttributes} showVisibility={lesson.showHierarchy} showSchemas={lesson.showSchemas} showTime={lesson.showTime} focusPrim={lesson.focusPrim} />
    {:else if tab === 'quiz'}
      <QuizTab lessonId={lesson.id} {locale} />
    {/if}

    <!-- Pied de page, rangé par nature de lien, du plus attendu au plus lointain : 1. les étapes de la leçon, 2. la page annexe,
         3. les leçons voisines. À gauche ce qui ramène en arrière, à droite ce qui fait avancer ; un seul bouton plein, l'étape suivante. -->
    <nav class="nav">
      {#if prevTab || nextTab}
        <div class="steps">
          {#if prevTab}<button class="step-prev" aria-label="{t('prevStep')}{t('colon')} {t(TAB_KEYS[prevTab])}" onclick={() => onTab(prevTab)}>←&nbsp;<span class="pfx">{t('prev')}{t('colon')}&nbsp;</span>{t(TAB_KEYS[prevTab])}</button>{/if}
          {#if nextTab}
            <button class="step-next" onclick={() => onTab(nextTab)}>
              <span class="kicker">{t('nextStep')}</span>
              <span class="name">{t(TAB_KEYS[nextTab])}&nbsp;→</span>
            </button>
          {/if}
        </div>
      {/if}
      <div class="further">
        <span class="kicker">{t('reference')}</span>
        <a class="foot-card" href={lesson.reference.url} target="_blank" rel="noopener">
          <span class="name">{lesson.reference.label}&nbsp;↗</span>
          <span class="sum">{t(lesson.reference.url.includes('/glossary.html') ? 'docsGlossary' : 'docsPage')}</span>
        </a>
      </div>
      {#if prev || next}
        <div class="lessons">
          {#if prev}
            <PageLink {locale} to={prev.id} class="foot-card prev">
              <span class="kicker">←&nbsp;{t('prevLesson')}</span>
              <span class="name">{prev.order}. {typo(prev.texts[locale].title)}</span>
            </PageLink>
          {/if}
          {#if next}
            <PageLink {locale} to={next.id} class="foot-card next">
              <span class="kicker">{t('nextLesson')}&nbsp;→</span>
              <span class="name">{next.order}. {typo(next.texts[locale].title)}</span>
            </PageLink>
          {/if}
        </div>
      {/if}
    </nav>
  </div>

  {#if visibleParams(lesson, tab).length}<SettingsDrawer {lesson} {locale} {tab} bind:values />{/if}
</article>

<style>
  .lesson { width: 100%; max-width: 1080px; margin: 0 auto; padding: 24px 24px 0; display: flex; flex-direction: column; flex: 1; }
  .panel { display: flex; flex-direction: column; gap: 22px; flex: 1; padding-bottom: 32px; }
  .prose { max-width: 68ch; }
  .prose :global(p:last-child) { margin-bottom: 0; }

  /* L'idée : une puce par info, la phrase clé en titre, deux phrases au plus dessous, puis son schéma. */
  .ideas { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 40px; max-width: 72ch; }
  .ideas li { border-left: 3px solid var(--or); padding: 2px 0 2px 16px; }
  .ideas :global(p) { margin: 0; }
  .idea-title :global(p) { font: 700 1.18rem/1.3 var(--font-display); }
  .idea-body { margin-top: 6px; color: var(--sourd); font-size: 1.02rem; }
  .idea-fig { margin-top: 14px; max-width: 480px; }
  .words { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0; color: var(--text-dim); font-size: 0.88rem; }
  .word { padding: 4px 10px; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); color: var(--text); text-decoration: none; font-weight: 600; }
  .word:hover { border-color: currentColor; }
  .word.or { color: var(--or); }
  .word.ciel { color: var(--ciel); }
  .word.turquoise { color: var(--turquoise); }
  .word.vert { color: var(--vert); }
  .word.violet { color: var(--violet); }
  .word.orange { color: var(--orange); }
  .word.rose { color: var(--rose); }
  .word.lime { color: var(--lime); }
  .pick { margin: 0; color: var(--text-dim); font-size: 0.9rem; }
  .attr-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 32px; }
  .undo { background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px; padding: 4px 10px; cursor: pointer; font-size: 0.8rem; }
  .targets { display: flex; flex-wrap: wrap; gap: 6px; }
  .targets button { padding: 6px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--ciel); font: 600 0.8rem var(--font-mono); cursor: pointer; }
  .targets button.sel { border-color: var(--text); background: var(--surface-2); }
  .targets { align-items: center; }
  .targets .set { color: var(--text-dim); font: 600 0.8rem var(--font-mono); }
  .targets button.none { color: var(--text-dim); font-family: inherit; font-weight: 400; }
  .loads { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .loads li { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .loadable { margin-right: auto; padding: 0; border: 0; background: none; color: var(--vert); font: 600 0.85rem var(--font-mono); cursor: pointer; overflow-wrap: anywhere; text-align: left; }
  .state { padding: 2px 8px; border: 1px solid currentColor; border-radius: 999px; color: var(--turquoise); font-size: 0.75rem; }
  .state.off { color: var(--text-dim); border-style: dashed; }
  .toggle { padding: 6px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text); font: 600 0.8rem var(--font-mono); cursor: pointer; }
  .rels { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .rels li { display: grid; gap: 4px; padding: 8px 10px; background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); }
  .rel { color: var(--text-dim); font: 500 0.85rem var(--font-mono); }
  .rel b { color: var(--orange); font-weight: 700; }
  .call { margin: 0; color: var(--text-dim); font-size: 0.85rem; }
  .call code { display: block; margin-top: 4px; padding: 8px 10px; background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); color: var(--text); font: 500 0.82rem/1.5 var(--font-mono); overflow-wrap: anywhere; }

  .case { display: flex; flex-direction: column; gap: 14px; padding: 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: color-mix(in srgb, var(--surface) 55%, transparent); }
  .case h3 { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 1.1rem; }
  .num { display: inline-grid; place-items: center; width: 1.7em; height: 1.7em; border-radius: 50%; border: 1px solid var(--ciel); color: var(--ciel); font: 700 0.85rem var(--font-mono); flex: none; }

  .calls :global(p) { margin-bottom: 0.9em; }
  .split { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 16px; align-items: stretch; }
  .pane { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .pane.view { min-height: 340px; }
  h4.sub { margin-top: 10px; }
  h4 { margin: 0; color: var(--text-dim); font: 700 0.8rem var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; }

  .formula { display: flex; flex-direction: column; gap: 14px; max-width: 72ch; }
  .expr { padding: 12px 16px; background: var(--surface-2); border-radius: 8px; }
  .expr :global(p) { margin: 0; font: 600 1.3rem/1.4 var(--font-mono); }
  .formula dl { margin: 0; display: flex; flex-direction: column; gap: 12px; }
  .term { display: grid; grid-template-columns: 11rem 1fr; gap: 4px 14px; align-items: baseline; }
  dt { display: flex; flex-direction: column; gap: 3px; align-items: flex-start; }
  .sym { padding: 2px 9px; background: var(--surface-2); border-radius: 6px; font: 600 1rem var(--font-mono); }
  .tname { font-size: 0.8rem; color: var(--text-dim); }
  dd { margin: 0; color: var(--sourd); }
  dd :global(p) { margin: 0; }

  .nav { display: flex; flex-direction: column; gap: 12px; margin-top: auto; padding-top: 20px; border-top: 1px solid var(--border); }
  .nav :global(.kicker) { color: var(--text-dim); font: 700 0.72rem/1.3 var(--font); letter-spacing: 0.06em; text-transform: uppercase; }
  .nav :global(.name) { font: 700 0.95rem/1.3 var(--font-display); text-wrap: balance; }
  .steps, .lessons { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .steps { align-items: center; }
  .step-prev { grid-column: 1; justify-self: start; min-height: 44px; padding: 8px 14px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface-2); color: var(--accent); font-weight: 600; text-align: left; cursor: pointer; }
  .step-prev:hover { border-color: var(--accent); }
  .step-next { grid-column: 2; justify-self: end; display: flex; flex-direction: column; align-items: flex-end; gap: 1px; min-height: 44px; padding: 8px 18px; border: 1px solid var(--accent); border-radius: var(--radius); background: var(--accent); color: var(--encre); text-align: right; cursor: pointer; }
  .step-next .kicker { color: inherit; }
  .step-next .name { font-size: 1.05rem; }
  .step-next:hover { filter: brightness(1.08); }
  .further { display: flex; flex-direction: column; gap: 8px; }
  .nav :global(.foot-card) { display: flex; flex-direction: column; gap: 3px; min-height: 44px; padding: 10px 14px; border: 1px dashed var(--border); border-radius: var(--radius-lg); color: var(--text); text-decoration: none; }
  .nav :global(.foot-card:hover) { border-style: solid; border-color: var(--accent); background: var(--surface); }
  .sum { color: var(--text-dim); font-size: 0.9rem; }
  .lessons :global(.prev) { grid-column: 1; justify-self: start; }
  .lessons :global(.next) { grid-column: 2; justify-self: end; align-items: flex-end; text-align: right; }

  @media (max-width: 800px) {
    .lesson { padding: 16px 12px 0; }
    .panel { gap: 18px; padding-bottom: 24px; }
    .ideas { gap: 32px; }
    .ideas li { padding-left: 12px; }
    .case { padding: 12px; }
    .split { grid-template-columns: 1fr; }
    .pane.view { min-height: 0; height: 300px; }
    .term { grid-template-columns: 1fr; }
    .pfx { display: none; }
    .step-prev { padding: 8px 12px; font-size: 0.95rem; }
    .step-next:only-child { grid-column: 1 / -1; justify-self: stretch; align-items: center; padding: 10px 18px; }
  }
</style>

<script lang="ts">
  /**
   * Les quatre cas pratiques de la leçon « schemas », rejoués par le mini moteur pour ce que le lecteur
   * choisit sur place : l'objet d'une classe et ce qu'il écrit, le test du type, l'arbre d'héritage
   * interrogé par `IsA`, puis un API schema posé sur Ball. Deux lignes par cas.
   */
  import { getAttribute } from '../../engine/attributes';
  import { API_MODULES, hasAPI, isA, isValidSchemaObject, schemaAncestors, schemaClass } from '../../engine/schemas';
  import { exportPrimToString } from '../../engine/usda';
  import type { Locale } from '../../lessons/types';
  import { API, BALL, CRATE, LIGHTS, buildStage } from '../../lessons/04-schemas';
  import AttributeTable from './AttributeTable.svelte';
  import SchemaTree from './SchemaTree.svelte';
  import Stepper from './Stepper.svelte';
  import TreeFigure from './TreeFigure.svelte';
  import UsdaSnippet from './UsdaSnippet.svelte';
  import WorkedLine from './WorkedLine.svelte';
  import { schemasUi } from './schemasUi.svelte';

  let { which, locale }: { which: 'schemaObjectCase' | 'rightType' | 'inheritance' | 'applyApi'; locale: Locale } = $props();

  const py = (b: boolean) => `{{rose:${b ? 'True' : 'False'}}}`;
  const call = (name: string) => `${schemaClass(name)?.module ?? API_MODULES[name]}.${schemaClass(name)?.python ?? name}`;

  // Cas 1 : Crate avant et après le Set fait par l'objet.
  const start = buildStage(0);
  const sized = $derived(buildStage(1, schemasUi));
  const sizeBefore = getAttribute(start.getPrimAtPath(CRATE)!, 'size')!.value as number;

  // Cas 2 : un objet de la classe choisie, construit sur le prim choisi.
  const KLASSES = ['Cube', 'Sphere', 'Xform', 'Gprim'];
  const pickedPrim = $derived(sized.getPrimAtPath(schemasUi.picked) ?? sized.getPrimAtPath(BALL)!);
  const valid = $derived(isValidSchemaObject(pickedPrim, schemasUi.klass));
  const lineage = $derived(schemaAncestors(pickedPrim.typeName).reverse());

  // Cas 3 : le Scope créé, puis les prims qui répondent oui à IsA.
  const withScope = $derived(buildStage(2, schemasUi));
  const found = $derived(withScope.traverse().filter((p) => isA(p, schemasUi.asked)));

  // Cas 4 : Ball avant ou après Apply.
  const shown = $derived(buildStage(schemasUi.applied ? 3 : 2, schemasUi));
  const ball = $derived(shown.getPrimAtPath(BALL)!);

  const L = {
    fr: {
      object: 'Un objet de la classe `Cube`',
      twoObjects: "Deux objets dans le script, un seul {{or:prim}} dans le stage. Le {{ciel:fichier}} n'a pas changé.",
      samePrim: 'le même prim',
      write: "Écrire par l'objet",
      size: 'Taille',
      sameAttr: '`GetSizeAttr()` rend le même {{orange:attribut}} que `crate.GetAttribute("size")`.',
      build: 'Construire sur un autre prim',
      pick: 'Touche un prim, choisis une classe.',
      klass: 'Classe',
      valid: 'objet valide',
      invalid: 'objet invalide',
      ask: 'Demander au prim',
      reads: '`IsA` lit le {{violet:type}} du prim et remonte sa lignée.',
      lineageOf: 'Lignée de',
      scope: 'Créer un Scope',
      define: "`Define` crée le prim et rend l'objet de la classe. Un Scope range des prims : il n'a pas de transformation.",
      who: 'Qui répond oui ?',
      touch: "Touche une classe de l'arbre.",
      apply: 'Poser `VisibilityAPI` sur Ball',
      applied: 'Apply',
      oneLine: 'Une ligne de plus dans le {{ciel:fichier}}, entre parenthèses : la liste des API schemas de Ball.',
      before: "Avant `Apply`, le {{ciel:fichier}} ne liste aucun API schema.",
      gains: 'Ce que Ball gagne',
      three: 'Trois {{orange:attributs}} de plus, lus à leur fallback. Le {{violet:type}} de Ball reste `Sphere`.',
      notYet: "Sans l'API schema, l'objet est invalide et le prim n'a pas ces attributs.",
    },
    en: {
      object: 'An object of the `Cube` class',
      twoObjects: 'Two objects in the script, a single {{or:prim}} on the stage. The {{ciel:file}} has not changed.',
      samePrim: 'the same prim',
      write: 'Write through the object',
      size: 'Size',
      sameAttr: '`GetSizeAttr()` returns the same {{orange:attribute}} as `crate.GetAttribute("size")`.',
      build: 'Build on another prim',
      pick: 'Tap a prim, choose a class.',
      klass: 'Class',
      valid: 'valid object',
      invalid: 'invalid object',
      ask: 'Ask the prim',
      reads: '`IsA` reads the {{violet:type}} of the prim and walks up its lineage.',
      lineageOf: 'Lineage of',
      scope: 'Create a Scope',
      define: '`Define` creates the prim and returns the object of the class. A Scope holds prims: it has no transform.',
      who: 'Who answers yes?',
      touch: 'Tap a class in the tree.',
      apply: 'Apply `VisibilityAPI` to Ball',
      applied: 'Apply',
      oneLine: 'One more line in the {{ciel:file}}, between parentheses: the list of the API schemas of Ball.',
      before: 'Before `Apply`, the {{ciel:file}} lists no API schema.',
      gains: 'What Ball gains',
      three: 'Three more {{orange:attributes}}, read at their fallback. The {{violet:type}} of Ball is still `Sphere`.',
      notYet: 'Without the API schema, the object is invalid and the prim does not have these attributes.',
    },
  };
  const l = $derived(L[locale]);
</script>

{#snippet pointer(variable: string, klass: string, note?: string)}
  <div class="ptr">
    <code>{variable}</code><span class="k">{klass}</span>
    <span class="to"><span class="arrow">→</span><span class="dot" aria-hidden="true"></span><span class="pname">Crate</span><span class="ptype">Cube</span>{#if note}<span class="note">{note}</span>{/if}</span>
  </div>
{/snippet}

<div class="worked">
  {#if which === 'schemaObjectCase'}
    <WorkedLine name={l.object} value={`crate = stage\u200b.GetPrimAtPath(\u200b{{vert:"${CRATE}"}})\n\ncube = UsdGeom.Cube(crate)\n\ncube.GetPrim() == crate → ${py(true)}`} note={l.twoObjects}>
      <div class="ptrs">{@render pointer('crate', 'Usd.Prim')}{@render pointer('cube', 'UsdGeom.Cube', l.samePrim)}</div>
      <UsdaSnippet text={exportPrimToString(start.getPrimAtPath(CRATE)!)} wrap />
    </WorkedLine>
    <WorkedLine name={l.write} value={`size = cube.GetSizeAttr()\n\nsize.Get() → {{rose:${sizeBefore.toFixed(1)}}}\n\nsize.Set({{rose:${schemasUi.size}}})`} note={l.sameAttr}>
      <div class="ctl"><span>{l.size}</span><Stepper value={schemasUi.size} min={1} max={4} label={l.size} onchange={(size) => (schemasUi.size = size)} /></div>
      <UsdaSnippet text={exportPrimToString(sized.getPrimAtPath(CRATE)!)} mark="size" wrap />
    </WorkedLine>
  {:else if which === 'rightType'}
    <WorkedLine name={l.build} value={`prim = stage\u200b.GetPrimAtPath(\u200b{{vert:"${pickedPrim.path}"}})\n\nschema_object = ${call(schemasUi.klass)}(prim)\n\nbool(schema_object) → ${py(valid)}`} note={l.pick}>
      <div class="ctl wrap">
        <span>{l.klass}</span>
        {#each KLASSES as name (name)}<button class={['choice', { on: schemasUi.klass === name }]} aria-pressed={schemasUi.klass === name} onclick={() => (schemasUi.klass = name)}>{name}</button>{/each}
      </div>
      <TreeFigure prims={sized.rootPrims} {locale} showType compact selected={pickedPrim.path} onselect={(p) => (schemasUi.picked = p)} badges={{ [pickedPrim.path]: { text: valid ? l.valid : l.invalid, tone: valid ? 'value' : 'quiet' } }} />
    </WorkedLine>
    <WorkedLine name={l.ask} value={`prim.IsA(${call(schemasUi.klass)}) → ${py(isA(pickedPrim, schemasUi.klass))}`} note={l.reads}>
      <div class="lineage">
        <span class="lab">{l.lineageOf} <b>{pickedPrim.name}</b></span>
        <span class="chain">{#each lineage as name, k (name)}{#if k}<span class="sep">›</span>{/if}<span class={['k', { hit: name === schemasUi.klass }]}>{name}</span>{/each}</span>
      </div>
    </WorkedLine>
  {:else if which === 'inheritance'}
    <WorkedLine name={l.scope} value={`lights = UsdGeom.Scope.Define(stage, {{vert:"${LIGHTS}"}})`} note={l.define}>
      <TreeFigure prims={withScope.rootPrims} {locale} showType compact highlight={LIGHTS} />
    </WorkedLine>
    <WorkedLine name={l.who} value={`found = [prim for prim in stage.Traverse() if prim.IsA(${call(schemasUi.asked)})]\n\nlen(found) → {{rose:${found.length}}}`} note={l.touch}>
      <div class="pair">
        <SchemaTree {locale} asked={schemasUi.asked} onask={(name) => (schemasUi.asked = name)} attributes={false} />
        <TreeFigure prims={withScope.rootPrims} {locale} showType compact highlight={found.map((p) => p.path)} />
      </div>
    </WorkedLine>
  {:else}
    <WorkedLine
      name={l.apply}
      value={`ball.HasAPI(UsdGeom.${API}) → ${py(false)}${schemasUi.applied ? `\n\nUsdGeom.${API}.Apply(ball)\n\nball.HasAPI(UsdGeom.${API}) → ${py(true)}` : ''}`}
      note={schemasUi.applied ? l.oneLine : l.before}
    >
      <label class="ctl"><span>{l.applied}</span><input type="checkbox" checked={schemasUi.applied} onchange={(e) => (schemasUi.applied = e.currentTarget.checked)} /></label>
      <UsdaSnippet text={exportPrimToString(ball)} mark="apiSchemas" wrap />
    </WorkedLine>
    <WorkedLine
      name={l.gains}
      value={`visibility_api = UsdGeom.${API}(ball)\n\n${hasAPI(ball, API) ? `guide = visibility_api.GetGuideVisibilityAttr()\n\nguide.Get() → {{rose:${getAttribute(ball, 'guideVisibility')?.value}}}` : `bool(visibility_api) → ${py(false)}`}`}
      note={hasAPI(ball, API) ? l.three : l.notYet}
    >
      <AttributeTable prim={ball} {locale} names={['guideVisibility', 'proxyVisibility', 'renderVisibility']} showSource />
    </WorkedLine>
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; }
  .ctl { display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 8px; color: var(--text-dim); font-size: 0.88rem; }
  .ctl.wrap { flex-wrap: wrap; gap: 6px; }
  label.ctl { min-height: 36px; cursor: pointer; }
  .ctl input { width: 22px; height: 22px; accent-color: var(--violet); }
  .choice { min-height: 36px; padding: 2px 10px; border: 1px solid color-mix(in srgb, var(--violet) 55%, transparent); border-radius: 8px; background: none; color: var(--violet); font: 600 0.84rem var(--font-mono); cursor: pointer; }
  .choice.on { border-color: var(--violet); background: color-mix(in srgb, var(--violet) 22%, transparent); }
  .ptrs { display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px; padding: 8px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); }
  .ptr { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .ptr code { background: none; padding: 0; color: var(--text); font: 700 0.9rem var(--font-mono); }
  .k { padding: 1px 8px; border: 1px solid color-mix(in srgb, var(--violet) 55%, transparent); border-radius: 8px; color: var(--violet); font: 600 0.8rem var(--font-mono); }
  .k.hit { border-color: var(--violet); background: color-mix(in srgb, var(--violet) 22%, transparent); }
  .to { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .arrow { color: var(--text-dim); font-weight: 700; }
  .dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--or); }
  .pname { font: 700 0.95rem var(--font-display); color: var(--or); }
  .ptype { padding: 1px 7px; border: 1px solid color-mix(in srgb, var(--violet) 55%, transparent); border-radius: 999px; color: var(--violet); font: 500 0.78rem var(--font-mono); }
  .note { color: var(--text-dim); font-size: 0.8rem; }
  .lineage { display: flex; flex-direction: column; gap: 6px; padding: 8px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); }
  .lab { color: var(--text-dim); font-size: 0.82rem; }
  .lab b { color: var(--or); }
  .chain { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
  .sep { color: var(--text-dim); }
  .pair { display: flex; flex-direction: column; gap: 8px; }
</style>

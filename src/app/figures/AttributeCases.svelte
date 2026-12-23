<script lang="ts">
  /**
   * Les quatre cas pratiques de la leçon « attributs », rejoués avec les réglages courants par le mini moteur :
   * lire un fallback, écrire une valeur, lire les types de valeurs, comparer ce que deux schémas apportent.
   */
  import { getAttribute, setAttribute } from '../../engine/attributes';
  import { exportPrimToString } from '../../engine/usda';
  import { formatValue, pythonText } from '../../engine/values';
  import type { Locale, ParamValues } from '../../lessons/types';
  import { BALL, CRATE, SET, stageAfter, writes } from '../../lessons/02-attributes';
  import AttributeTable from './AttributeTable.svelte';
  import AttrLine from './AttrLine.svelte';
  import ShapeSketch from './ShapeSketch.svelte';
  import TreeFigure from './TreeFigure.svelte';
  import UsdaSnippet from './UsdaSnippet.svelte';
  import WorkedLine from './WorkedLine.svelte';

  let { which, locale, values }: { which: 'readFallback' | 'writeValue' | 'valueTypes' | 'schemaAttributes'; locale: Locale; values: ParamValues } = $props();

  // Le stage avant tout `Set`, après le premier (radius), et à la fin du script.
  const bare = $derived(stageAfter(values, 0));
  const withRadius = $derived(stageAfter(values, 1));
  const full = $derived(stageAfter(values, 3));
  const ballOf = (stage: typeof bare) => stage.getPrimAtPath(BALL)!;
  const read = (stage: typeof bare, path: string, name: string) => {
    const a = getAttribute(stage.getPrimAtPath(path)!, name)!;
    return pythonText(a.typeName, a.value);
  };
  /** La valeur telle qu'on la tape dans `Set(…)` : celle du fichier, sauf le texte entre guillemets droits. */
  const typed = (path: string, name: string) => {
    const a = getAttribute(full.getPrimAtPath(path)!, name)!;
    return formatValue(a.typeName, a.value!);
  };
  const radius = $derived(Number(values.radius));
  const fallback = $derived(getAttribute(ballOf(bare), 'radius')!.fallback as number);
  const colorCss = $derived(`rgb(${(writes(values)[1][2] as number[][])[0].map((x) => x * 255).join(' ')})`);
  /** Le message de pxr quand `Set` reçoit un texte pour un double : le mini moteur lève la même erreur. */
  const mismatch = $derived.by(() => {
    try {
      setAttribute(ballOf(stageAfter(values, 3)), 'radius', 'gros');
    } catch (e) {
      return (e as Error).message;
    }
    return '';
  });

  const L = {
    fr: {
      prim: 'Le {{or:prim}}',
      fileSays: 'Ce que le {{ciel:fichier}} écrit pour lui',
      noLine: "Aucune ligne d'attribut",
      asked: "L'{{orange:attribut}} demandé",
      readValue: 'La {{rose:valeur}} lue',
      isFallback: 'Le fallback du {{violet:schéma}} `Sphere`.',
      authored: 'Écrite dans le {{ciel:fichier}} ?',
      toWrite: 'La {{rose:valeur}} à écrire',
      write: "L'écriture",
      oneMoreLine: 'Une ligne de plus dans le {{ciel:fichier}}.',
      sameAsFallback: 'Égale au fallback, mais écrite : le fichier la porte.',
      typeOf: (name: string) => `Le {{lime:type de valeur}} de {{orange:${name}}}`,
      double: 'Un nombre à virgule.',
      color: '`color3f` : une couleur, soit trois nombres (rouge, vert, bleu). `[]` : un tableau, ici d\'une seule couleur.',
      token: 'Un mot-clé. Le schéma annonce ceux qu\'il attend : `inherited` et `invisible`.',
      wrong: "Une {{rose:valeur}} d'un autre type",
      refused: 'Erreur, et le {{ciel:fichier}} ne change pas :',
      attrsOf: (name: string, type: string) => `Les {{orange:attributs}} de {{or:${name}}}, un {{violet:${type}}}`,
      notBrought: 'Un attribut que le {{violet:schéma}} `Xform` n\'apporte pas',
      bySchema: 'Le même attribut, par la classe du {{violet:schéma}}',
    },
    en: {
      prim: 'The {{or:prim}}',
      fileSays: 'What the {{ciel:file}} writes for it',
      noLine: 'No attribute line',
      asked: 'The requested {{orange:attribute}}',
      readValue: 'The {{rose:value}} read',
      isFallback: 'The fallback of the `Sphere` {{violet:schema}}.',
      authored: 'Written in the {{ciel:file}}?',
      toWrite: 'The {{rose:value}} to write',
      write: 'The write',
      oneMoreLine: 'One more line in the {{ciel:file}}.',
      sameAsFallback: 'Equal to the fallback, but written: the file holds it.',
      typeOf: (name: string) => `The {{lime:value type}} of {{orange:${name}}}`,
      double: 'A floating-point number.',
      color: '`color3f`: a colour, that is three numbers (red, green, blue). `[]`: an array, here of a single colour.',
      token: 'A keyword. The schema announces the ones it expects: `inherited` and `invisible`.',
      wrong: 'A {{rose:value}} of another type',
      refused: 'Error, and the {{ciel:file}} does not change:',
      attrsOf: (name: string, type: string) => `The {{orange:attributes}} of {{or:${name}}}, a {{violet:${type}}}`,
      notBrought: 'An attribute the `Xform` {{violet:schema}} does not bring',
      bySchema: 'The same attribute, through the class of the {{violet:schema}}',
    },
  };
  const l = $derived(L[locale]);
</script>

<div class="worked">
  {#if which === 'readFallback'}
    <WorkedLine name={l.prim} value={`balle = stage.GetPrimAtPath({{vert:"${BALL}"}})`}>
      <TreeFigure prims={bare.rootPrims} {locale} highlight={BALL} showType />
    </WorkedLine>
    <WorkedLine name={l.fileSays} value={l.noLine}>
      <UsdaSnippet text={exportPrimToString(ballOf(bare))} />
    </WorkedLine>
    <WorkedLine name={l.asked} value={`rayon = balle.GetAttribute({{orange:"radius"}})`}>
      <AttributeTable prim={ballOf(bare)} {locale} names={['radius']} showValue={false} highlight="radius" />
    </WorkedLine>
    <WorkedLine name={l.readValue} value={`rayon.Get() → {{rose:${read(bare, BALL, 'radius')}}}`} note={l.isFallback}>
      <ShapeSketch stage={bare} {locale} radiusOf={BALL} />
    </WorkedLine>
    <WorkedLine name={l.authored} value="rayon.HasAuthoredValue() → False">
      <AttributeTable prim={ballOf(bare)} {locale} names={['radius']} header={false} sources />
    </WorkedLine>
  {:else if which === 'writeValue'}
    <WorkedLine name={l.toWrite} value={`{{rose:${radius}}}`}>
      <ShapeSketch stage={bare} {locale} radiusOf={BALL} ghostRadius={radius} />
    </WorkedLine>
    <WorkedLine name={l.write} value={`rayon.Set({{rose:${radius}}})`} note={l.oneMoreLine}>
      <UsdaSnippet text={exportPrimToString(ballOf(withRadius))} mark=" radius " />
    </WorkedLine>
    <WorkedLine name={l.readValue} value={`rayon.Get() → {{rose:${read(withRadius, BALL, 'radius')}}}`}>
      <ShapeSketch stage={withRadius} {locale} radiusOf={BALL} />
    </WorkedLine>
    <WorkedLine name={l.authored} value="rayon.HasAuthoredValue() → True" note={radius === fallback ? l.sameAsFallback : undefined}>
      <AttributeTable prim={ballOf(withRadius)} {locale} names={['radius']} header={false} sources />
    </WorkedLine>
  {:else if which === 'valueTypes'}
    <WorkedLine name={l.typeOf('radius')} value={`rayon = balle.GetAttribute({{orange:"radius"}})\n\nrayon.GetTypeName() → {{lime:double}}\n\nrayon.Set({{rose:${typed(BALL, 'radius')}}})`} note={l.double}>
      <AttrLine typeName="double" name="radius" value={typed(BALL, 'radius')} {locale} />
    </WorkedLine>
    <WorkedLine
      name={l.typeOf('primvars:displayColor')}
      value={`couleur = balle.GetAttribute({{orange:"primvars:displayColor"}})\n\ncouleur.GetTypeName() → {{lime:color3f[]}}\n\ncouleur.Set({{rose:${typed(BALL, 'primvars:displayColor')}}})`}
      note={l.color}
    >
      <AttrLine typeName="color3f[]" name="primvars:displayColor" value={typed(BALL, 'primvars:displayColor')} swatch={colorCss} {locale} />
    </WorkedLine>
    <WorkedLine name={l.typeOf('visibility')} value={`caisse = stage.GetPrimAtPath({{vert:"${CRATE}"}})\n\nvisibilite = caisse.GetAttribute({{orange:"visibility"}})\n\nvisibilite.GetTypeName() → {{lime:token}}\n\nvisibilite.Set({{rose:${typed(CRATE, 'visibility')}}})`} note={l.token}>
      <AttrLine typeName="token" name="visibility" value={typed(CRATE, 'visibility')} {locale} />
    </WorkedLine>
    <WorkedLine name={l.wrong} value={`rayon.Set({{rose:"gros"}})`} note={`${l.refused} \`${mismatch}\``}>
      <UsdaSnippet text={exportPrimToString(ballOf(full))} mark=" radius " />
    </WorkedLine>
  {:else}
    <WorkedLine name={l.attrsOf('Ball', 'Sphere')} value="balle.GetAttributes()">
      <AttributeTable prim={ballOf(full)} {locale} showSource />
    </WorkedLine>
    <WorkedLine name={l.attrsOf('Set', 'Xform')} value={`decor = stage.GetPrimAtPath({{vert:"${SET}"}})\n\ndecor.GetAttributes()`}>
      <AttributeTable prim={full.getPrimAtPath(SET)!} {locale} showSource />
    </WorkedLine>
    <WorkedLine name={l.notBrought} value={`decor.GetAttribute({{orange:"radius"}}).IsValid() → False`}>
      <AttributeTable prim={full.getPrimAtPath(SET)!} {locale} names={['radius']} />
    </WorkedLine>
    <WorkedLine name={l.bySchema} value={`UsdGeom.Sphere(balle).GetRadiusAttr().Get() → {{rose:${read(full, BALL, 'radius')}}}`}>
      <AttributeTable prim={ballOf(full)} {locale} names={['radius']} showSource highlight="radius" />
    </WorkedLine>
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; }
</style>

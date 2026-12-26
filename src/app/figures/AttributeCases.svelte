<script lang="ts">
  /**
   * Les quatre cas pratiques de la leçon « attributs », rejoués avec les réglages courants par le mini moteur :
   * lire un fallback, écrire une valeur, lire les types de valeurs, comparer ce que deux schémas apportent.
   */
  import { getAttribute, setAttribute } from '../../engine/attributes';
  import { exportPrimToString } from '../../engine/usda';
  import { colorToHex, formatValue, pythonText } from '../../engine/values';
  import type { Locale, ParamValues } from '../../lessons/types';
  import { BALL, CRATE, POLE, SET, WRITES, stageAfter, writes } from '../../lessons/02-attributes';
  import AttributeTable from './AttributeTable.svelte';
  import AttrLine from './AttrLine.svelte';
  import ShapeSketch from './ShapeSketch.svelte';
  import TreeFigure from './TreeFigure.svelte';
  import UsdaSnippet from './UsdaSnippet.svelte';
  import WorkedLine from './WorkedLine.svelte';
  import XformSketch from './XformSketch.svelte';

  let { which, locale, values }: { which: 'readFallback' | 'writeValue' | 'valueTypes' | 'schemaAttributes'; locale: Locale; values: ParamValues } = $props();

  // Le stage que le script ouvre, puis après le premier `Set` (size), et à la fin du script.
  const bare = $derived(stageAfter(values, 0));
  const withSize = $derived(stageAfter(values, 1));
  const full = $derived(stageAfter(values, WRITES));
  const crateOf = (stage: typeof bare) => stage.getPrimAtPath(CRATE)!;
  const read = (stage: typeof bare, path: string, name: string) => {
    const a = getAttribute(stage.getPrimAtPath(path)!, name)!;
    return pythonText(a.typeName, a.value);
  };
  /** La valeur telle qu'on la tape dans `Set(…)` : celle du fichier, sauf le texte entre guillemets droits. */
  const typed = (path: string, name: string) => {
    const a = getAttribute(full.getPrimAtPath(path)!, name)!;
    return formatValue(a.typeName, a.value!);
  };
  const size = $derived(Number(values.size));
  const fallback = $derived(getAttribute(crateOf(bare), 'size')!.fallback as number);
  const colorCss = $derived(colorToHex((writes(values)[1][2] as number[][])[0]));
  /** Le message de pxr quand `Set` reçoit un texte pour un double : le mini moteur lève la même erreur. */
  const mismatch = $derived.by(() => {
    try {
      setAttribute(crateOf(stageAfter(values, WRITES)), 'size', 'gros');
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
      isFallback: 'Le fallback du {{violet:schéma}} `Cube`.',
      authored: 'Écrite dans le {{ciel:fichier}} ?',
      toWrite: 'La {{rose:valeur}} à écrire',
      write: "L'écriture",
      oneMoreLine: 'Une ligne de plus dans le {{ciel:fichier}}.',
      sameAsFallback: 'Égale au fallback, mais écrite : le fichier la porte.',
      typeOf: (name: string) => `Le {{lime:type de valeur}} de {{orange:${name}}}`,
      double: 'Un nombre à virgule.',
      color: '`color3f` : une couleur, soit trois nombres (rouge, vert, bleu). `[]` : un tableau, ici d\'une seule couleur.',
      token: '`axis` dit le long de quel axe le cylindre est dressé : sa `height` se mesure sur cet axe. Un `token` est un mot-clé, et le schéma annonce ceux qu\'il attend : `X`, `Y` et `Z`.',
      wrong: "Une {{rose:valeur}} d'un autre type",
      refused: 'Erreur, et le {{ciel:fichier}} ne change pas :',
      attrsOf: (name: string, type: string) => `Les {{orange:attributs}} de {{or:${name}}}, un {{violet:${type}}}`,
      notBrought: 'Un attribut que le {{violet:schéma}} `Xform` n\'apporte pas',
    },
    en: {
      prim: 'The {{or:prim}}',
      fileSays: 'What the {{ciel:file}} writes for it',
      noLine: 'No attribute line',
      asked: 'The requested {{orange:attribute}}',
      readValue: 'The {{rose:value}} read',
      isFallback: 'The fallback of the `Cube` {{violet:schema}}.',
      authored: 'Written in the {{ciel:file}}?',
      toWrite: 'The {{rose:value}} to write',
      write: 'The write',
      oneMoreLine: 'One more line in the {{ciel:file}}.',
      sameAsFallback: 'Equal to the fallback, but written: the file holds it.',
      typeOf: (name: string) => `The {{lime:value type}} of {{orange:${name}}}`,
      double: 'A floating-point number.',
      color: '`color3f`: a colour, that is three numbers (red, green, blue). `[]`: an array, here of a single colour.',
      token: '`axis` states along which axis the cylinder stands: its `height` is measured along that axis. A `token` is a keyword, and the schema announces the ones it expects: `X`, `Y` and `Z`.',
      wrong: 'A {{rose:value}} of another type',
      refused: 'Error, and the {{ciel:file}} does not change:',
      attrsOf: (name: string, type: string) => `The {{orange:attributes}} of {{or:${name}}}, a {{violet:${type}}}`,
      notBrought: 'An attribute the `Xform` {{violet:schema}} does not bring',
    },
  };
  const l = $derived(L[locale]);
</script>

<div class="worked">
  {#if which === 'readFallback'}
    <WorkedLine name={l.prim} value={`crate = stage\u200b.GetPrimAtPath(\u200b{{vert:"${CRATE}"}})`}>
      <TreeFigure prims={bare.rootPrims} {locale} highlight={CRATE} showType />
    </WorkedLine>
    <WorkedLine name={l.fileSays} value={l.noLine}>
      <UsdaSnippet text={exportPrimToString(crateOf(bare))} />
    </WorkedLine>
    <WorkedLine name={l.asked} value={`size = crate.GetAttribute({{orange:"size"}})`}>
      <AttributeTable prim={crateOf(bare)} {locale} names={['size']} showValue={false} highlight="size" />
    </WorkedLine>
    <WorkedLine name={l.readValue} value={`size.Get() → {{rose:${read(bare, CRATE, 'size')}}}`} note={l.isFallback}>
      <ShapeSketch stage={bare} {locale} sizeOf={CRATE} />
    </WorkedLine>
    <WorkedLine name={l.authored} value="size.HasAuthoredValue() → False">
      <AttributeTable prim={crateOf(bare)} {locale} names={['size']} header={false} sources />
    </WorkedLine>
  {:else if which === 'writeValue'}
    <WorkedLine name={l.toWrite} value={`{{rose:${size}}}`}>
      <ShapeSketch stage={bare} {locale} sizeOf={CRATE} ghostSize={size} />
    </WorkedLine>
    <WorkedLine name={l.write} value={`size.Set({{rose:${size}}})`} note={l.oneMoreLine}>
      <UsdaSnippet text={exportPrimToString(crateOf(withSize))} mark=" size " />
    </WorkedLine>
    <WorkedLine name={l.readValue} value={`size.Get() → {{rose:${read(withSize, CRATE, 'size')}}}`}>
      <ShapeSketch stage={withSize} {locale} sizeOf={CRATE} />
    </WorkedLine>
    <WorkedLine name={l.authored} value="size.HasAuthoredValue() → True" note={size === fallback ? l.sameAsFallback : undefined}>
      <AttributeTable prim={crateOf(withSize)} {locale} names={['size']} header={false} sources />
    </WorkedLine>
  {:else if which === 'valueTypes'}
    <WorkedLine name={l.typeOf('size')} value={`size.GetTypeName() → {{lime:double}}\n\nsize.Set({{rose:${typed(CRATE, 'size')}}})`} note={l.double}>
      <AttrLine typeName="double" name="size" value={typed(CRATE, 'size')} {locale} />
    </WorkedLine>
    <WorkedLine
      name={l.typeOf('primvars:displayColor')}
      value={`ball = stage\u200b.GetPrimAtPath(\u200b{{vert:"${BALL}"}})\n\ncolor = ball\u200b.GetAttribute(\u200b{{orange:"primvars:displayColor"}})\n\ncolor.GetTypeName() → {{lime:color3f[]}}\n\ncolor.Set({{rose:${typed(BALL, 'primvars:displayColor')}}})`}
      note={l.color}
    >
      <AttrLine typeName="color3f[]" name="primvars:displayColor" value={typed(BALL, 'primvars:displayColor')} swatch={colorCss} {locale} />
    </WorkedLine>
    <WorkedLine name={l.typeOf('axis')} value={`pole = stage.GetPrimAtPath({{vert:"${POLE}"}})\n\naxis = pole.GetAttribute({{orange:"axis"}})\n\naxis.GetTypeName() → {{lime:token}}\n\naxis.Set({{rose:${typed(POLE, 'axis')}}})`} note={l.token}>
      <AttrLine typeName="token" name="axis" value={typed(POLE, 'axis')} {locale} />
      <XformSketch stage={full} {locale} mark={[POLE]} bounds={[-3, -3, 3, 3]} />
    </WorkedLine>
    <WorkedLine name={l.wrong} value={`size.Set({{rose:"gros"}})`} note={`${l.refused} \`${mismatch}\``}>
      <UsdaSnippet text={exportPrimToString(crateOf(full))} mark=" size " />
    </WorkedLine>
  {:else}
    <WorkedLine name={l.attrsOf('Crate', 'Cube')} value="crate.GetAttributes()">
      <AttributeTable prim={crateOf(full)} {locale} showSource />
    </WorkedLine>
    <WorkedLine name={l.attrsOf('Set', 'Xform')} value={`set_prim = stage.GetPrimAtPath({{vert:"${SET}"}})\n\nset_prim.GetAttributes()`}>
      <AttributeTable prim={full.getPrimAtPath(SET)!} {locale} showSource />
    </WorkedLine>
    <WorkedLine name={l.notBrought} value={`set_prim.GetAttribute({{orange:"size"}}).IsValid() → False`}>
      <AttributeTable prim={full.getPrimAtPath(SET)!} {locale} names={['size']} />
    </WorkedLine>
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; }
</style>

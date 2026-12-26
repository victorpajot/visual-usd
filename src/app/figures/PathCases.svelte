<script lang="ts">
  /**
   * Les quatre cas pratiques de la leçon « paths », rejoués par le mini moteur pour le prim que le lecteur
   * touche dans un arbre : lire son path, le construire, se déplacer autour de lui, cacher son groupe.
   */
  import { getAttribute } from '../../engine/attributes';
  import { computeVisibility, getChildren, getParent, primRange } from '../../engine/hierarchy';
  import { appendProperty, getParentPath, getPrefixes, hasPrefix, pathElementCount, pathName, ROOT_PATH } from '../../engine/path';
  import { exportPrimToString } from '../../engine/usda';
  import { pythonText } from '../../engine/values';
  import type { Locale } from '../../lessons/types';
  import { SAMPLE_ATTRIBUTE, SET, buildStage } from '../../lessons/03-paths';
  import AttributeTable from './AttributeTable.svelte';
  import PathFigure from './PathFigure.svelte';
  import { pathsUi } from './pathsUi.svelte';
  import TreeFigure from './TreeFigure.svelte';
  import UsdaSnippet from './UsdaSnippet.svelte';
  import { visibilityMarks } from './visibility';
  import WorkedLine from './WorkedLine.svelte';

  let { which, locale }: { which: 'readPath' | 'buildPath' | 'walkHierarchy' | 'subtree'; locale: Locale } = $props();

  // Le stage avant toute écriture de visibility : les trois premiers cas ne s'en servent pas.
  const bare = buildStage();
  const path = $derived(pathsUi.selected);
  const prim = $derived(bare.getPrimAtPath(path)!);
  const pick = (p: string) => (pathsUi.selected = p);
  const names = (list: { name: string }[]) => `[${list.map((p) => `'${p.name}'`).join(', ')}]`;

  // Cas 1 et 2 : le path, nom par nom, puis celui d'un attribut du prim.
  const prefixes = $derived(getPrefixes(path));
  const parentPath = $derived(getParentPath(path));
  const attribute = $derived(SAMPLE_ATTRIBUTE[prim.typeName] ?? 'visibility');
  const attributePath = $derived(appendProperty(path, attribute));
  const attributeView = $derived(getAttribute(prim, attribute)!);

  // Cas 3 : le parent (absent du mini moteur pour un prim placé sous le root), ses enfants, un frère.
  const parent = $derived(getParent(bare, prim));
  const siblings = $derived(parent ? getChildren(parent) : bare.rootPrims);
  const sibling = $derived(siblings.find((p) => p.path !== path));
  const children = $derived(getChildren(prim));

  // Cas 4 : le groupe est le prim choisi s'il a des enfants, sinon son parent.
  const groupPath = $derived(children.length || !parent ? path : parent.path);
  const hidden = $derived(buildStage(groupPath, pathsUi.visibility));
  const group = $derived(hidden.getPrimAtPath(groupPath)!);
  const range = $derived(primRange(group));
  const descendant = $derived(path !== groupPath ? hidden.getPrimAtPath(path)! : range[1]);
  // Un prim hors du groupe, qui n'est pas non plus l'un de ses ancêtres.
  const outside = $derived(hidden.traverse().find((p) => !hasPrefix(p.path, groupPath) && !hasPrefix(groupPath, p.path)));
  const marks = $derived(visibilityMarks(hidden, locale));
  const numbers = $derived(Object.fromEntries(range.map((p, k) => [p.path, k + 1])));

  const L = {
    fr: {
      prim: 'Le {{or:prim}}',
      pick: 'Touche un autre prim : les quatre cas suivent.',
      itsPath: 'Son {{vert:path}}',
      sdfPath: 'Un objet `Sdf.Path`, pas une chaîne de caractères.',
      itsName: 'Son dernier nom',
      parentPath: 'Le {{vert:path}} de son parent',
      rootIsParent: 'Le parent est le root du stage, de path `/`.',
      count: 'Le nombre de noms',
      target: 'Le {{or:prim}} à désigner',
      start: 'Le {{vert:path}} de départ',
      oneDown: "Un niveau plus bas",
      attrPath: "Le {{vert:path}} d'un de ses {{orange:attributs}}",
      dot: "Le point sépare le path du prim et le nom de l'attribut.",
      attrAt: "L'{{orange:attribut}} placé à ce path",
      backToPrim: 'Du path de l\'attribut à celui du {{or:prim}}',
      namespace: 'Un nom d\'attribut avec deux-points',
      nsNote: '`primvars:` range les attributs par famille. Le path garde un seul point.',
      parent: 'Son parent',
      siblings: 'Les enfants de ce parent',
      rootChildren: 'Les prims placés sous le root',
      childrenNote: '`GetChildren()` rend les prims eux-mêmes, dans le même ordre.',
      sibling: 'Un autre enfant, par son nom',
      own: 'Ses propres enfants',
      leaf: "Aucun enfant : ce prim est au bout d'une branche.",
      top: 'Le parent du prim le plus haut',
      pseudoRoot: "Le root du stage, de path `/`. Aucun fichier ne le définit : il n'a ni nom ni type.",
      group: 'Le groupe',
      range: 'Le groupe et ses descendants, dans l\'ordre du parcours',
      rangeNote: '`stage.Traverse()` fait le même parcours depuis le root.',
      write: 'La {{rose:valeur}} écrite sur le groupe',
      toggle: 'Change-la dans le tableau.',
      inFile: 'Ce que le {{ciel:fichier}} écrit',
      oneLine: 'Une seule ligne, sur le groupe.',
      descAttr: "L'{{orange:attribut}} d'un descendant",
      unchanged: 'Le fichier n\'écrit rien pour lui : `inherited` est le fallback du {{violet:schéma}}.',
      computed: 'Sa visibility, ancêtres compris',
      hiddenNote: (name: string) => `{{or:${name}}} est invisible : tout ce qu'il contient l'est aussi.`,
      shownNote: 'Aucun ancêtre invisible : le prim se dessine.',
      outside: 'Un {{or:prim}} hors du groupe',
      outsideNote: "Il n'a pas le groupe parmi ses ancêtres.",
    },
    en: {
      prim: 'The {{or:prim}}',
      pick: 'Tap another prim: the four cases follow.',
      itsPath: 'Its {{vert:path}}',
      sdfPath: 'An `Sdf.Path` object, not a string.',
      itsName: 'Its last name',
      parentPath: "Its parent's {{vert:path}}",
      rootIsParent: 'The parent is the root of the stage, of path `/`.',
      count: 'The number of names',
      target: 'The {{or:prim}} to point to',
      start: 'The starting {{vert:path}}',
      oneDown: 'One level down',
      attrPath: 'The {{vert:path}} of one of its {{orange:attributes}}',
      dot: 'The dot separates the path of the prim from the name of the attribute.',
      attrAt: 'The {{orange:attribute}} found at that path',
      backToPrim: 'From the path of the attribute to that of the {{or:prim}}',
      namespace: 'An attribute name with a colon',
      nsNote: '`primvars:` groups attributes by family. The path still has a single dot.',
      parent: 'Its parent',
      siblings: 'The children of that parent',
      rootChildren: 'The prims placed under the root',
      childrenNote: '`GetChildren()` returns the prims themselves, in the same order.',
      sibling: 'Another child, by name',
      own: 'Its own children',
      leaf: 'No child: this prim is at the end of a branch.',
      top: 'The parent of the topmost prim',
      pseudoRoot: 'The root of the stage, of path `/`. No file defines it: it has no name and no type.',
      group: 'The group',
      range: 'The group and its descendants, in traversal order',
      rangeNote: '`stage.Traverse()` does the same traversal from the root.',
      write: 'The {{rose:value}} written on the group',
      toggle: 'Change it in the table.',
      inFile: 'What the {{ciel:file}} writes',
      oneLine: 'A single line, on the group.',
      descAttr: 'The {{orange:attribute}} of a descendant',
      unchanged: 'The file writes nothing for it: `inherited` is the fallback of the {{violet:schema}}.',
      computed: 'Its visibility, ancestors included',
      hiddenNote: (name: string) => `{{or:${name}}} is invisible: so is everything it contains.`,
      shownNote: 'No invisible ancestor: the prim is drawn.',
      outside: 'A {{or:prim}} outside the group',
      outsideNote: 'The group is not one of its ancestors.',
    },
  };
  const l = $derived(L[locale]);
</script>

<div class="worked">
  {#if which === 'readPath'}
    <WorkedLine name={l.prim} value={`prim = stage.GetPrimAtPath({{vert:"${path}"}})`} note={l.pick}>
      <TreeFigure prims={bare.rootPrims} {locale} showType selected={path} onselect={pick} />
    </WorkedLine>
    <WorkedLine name={l.itsPath} value={`path = prim.GetPath() → {{vert:${path}}}`} note={l.sdfPath}>
      <PathFigure {path} {locale} />
    </WorkedLine>
    <WorkedLine name={l.itsName} value={`path.name → {{or:${pathName(path)}}}`}>
      <PathFigure {path} {locale} mark="name" />
    </WorkedLine>
    <WorkedLine name={l.parentPath} value={`path.GetParentPath() → {{vert:${parentPath}}}`} note={parentPath === ROOT_PATH ? l.rootIsParent : undefined}>
      {#if parentPath === ROOT_PATH}<PathFigure path={ROOT_PATH} {locale} />{:else}<PathFigure {path} {locale} mark="parent" />{/if}
    </WorkedLine>
    <WorkedLine name={l.count} value={`path.pathElementCount → ${pathElementCount(path)}`}>
      <PathFigure {path} {locale} numbers />
    </WorkedLine>
  {:else if which === 'buildPath'}
    <WorkedLine name={l.target} value={`{{vert:${path}}}`}>
      <TreeFigure prims={bare.rootPrims} {locale} showType selected={path} onselect={pick} />
    </WorkedLine>
    <WorkedLine name={l.start} value={`path = Sdf.Path({{vert:"${prefixes[0]}"}})`}>
      <PathFigure path={prefixes[0]} {locale} />
    </WorkedLine>
    {#each prefixes.slice(1) as prefix (prefix)}
      <WorkedLine name={l.oneDown} value={`path = path.AppendChild({{or:"${pathName(prefix)}"}}) → {{vert:${prefix}}}`}>
        <PathFigure path={prefix} {locale} mark="name" />
      </WorkedLine>
    {/each}
    <WorkedLine name={l.attrPath} value={`attribute_path = path.AppendProperty({{orange:"${attribute}"}}) → {{vert:${attributePath.replace(".", "\u200b.")}}}`} note={l.dot}>
      <PathFigure path={attributePath} {locale} labels />
    </WorkedLine>
    <WorkedLine name={l.attrAt} value={`attribute = stage.GetAttributeAtPath(attribute_path)\n\nattribute.Get() → {{rose:${pythonText(attributeView.typeName, attributeView.value)}}}`}>
      <AttributeTable {prim} {locale} names={[attribute]} showSource highlight={attribute} />
    </WorkedLine>
    <WorkedLine name={l.backToPrim} value={`attribute_path.GetPrimPath() → {{vert:${path}}}`}>
      <PathFigure path={attributePath} {locale} mark="prim" />
    </WorkedLine>
    <WorkedLine name={l.namespace} value={`path.AppendProperty({{orange:"primvars:displayColor"}}) → {{vert:${appendProperty(path, 'primvars:displayColor').replace('.', '\u200b.')}}}`} note={l.nsNote}>
      <PathFigure path={appendProperty(path, 'primvars:displayColor')} {locale} labels />
    </WorkedLine>
  {:else if which === 'walkHierarchy'}
    <WorkedLine name={l.prim} value={`prim = stage.GetPrimAtPath({{vert:"${path}"}})`}>
      <TreeFigure prims={bare.rootPrims} {locale} showType selected={path} onselect={pick} />
    </WorkedLine>
    <WorkedLine name={l.parent} value={`parent = prim.GetParent()\n\nparent.GetPath() → {{vert:${parentPath}}}`} note={parent ? undefined : l.pseudoRoot}>
      <TreeFigure prims={bare.rootPrims} {locale} compact highlight={parentPath} />
    </WorkedLine>
    <WorkedLine name={parent ? l.siblings : l.rootChildren} value={`parent.GetChildrenNames() → ${names(siblings)}`} note={l.childrenNote}>
      <TreeFigure prims={bare.rootPrims} {locale} compact highlight={siblings.map((p) => p.path)} />
    </WorkedLine>
    {#if sibling}
      <WorkedLine name={l.sibling} value={`parent.GetChild({{or:"${sibling.name}"}}).GetPath() → {{vert:${sibling.path}}}`}>
        <TreeFigure prims={bare.rootPrims} {locale} compact highlight={sibling.path} />
      </WorkedLine>
    {/if}
    <WorkedLine name={l.own} value={`prim.GetChildrenNames() → ${names(children)}`} note={children.length ? undefined : l.leaf}>
      <TreeFigure prims={bare.rootPrims} {locale} compact highlight={children.map((p) => p.path)} selected={path} />
    </WorkedLine>
    {#if parent}
      <WorkedLine name={l.top} value={`set_prim = stage.GetPrimAtPath({{vert:"${SET}"}})\n\nset_prim.GetParent().GetPath() → {{vert:/}}`} note={l.pseudoRoot}>
        <TreeFigure prims={bare.rootPrims} {locale} compact highlight={ROOT_PATH} />
      </WorkedLine>
    {/if}
  {:else}
    <WorkedLine name={l.group} value={`group = stage.GetPrimAtPath({{vert:"${groupPath}"}})`}>
      <TreeFigure prims={bare.rootPrims} {locale} showType highlight={groupPath} selected={path} onselect={pick} />
    </WorkedLine>
    <WorkedLine name={l.range} value="for prim in Usd.PrimRange(group):" note={l.rangeNote}>
      <TreeFigure prims={bare.rootPrims} {locale} compact highlight={range.map((p) => p.path)} {numbers} />
    </WorkedLine>
    <WorkedLine name={l.write} value={`visibility = group.GetAttribute({{orange:"visibility"}})\n\nvisibility.Set({{rose:"${pathsUi.visibility}"}})`} note={l.toggle}>
      <AttributeTable prim={group} {locale} names={['visibility']} showSource editable={['visibility']} onset={(_, value) => (pathsUi.visibility = value === 'inherited' ? 'inherited' : 'invisible')} />
    </WorkedLine>
    <WorkedLine name={l.inFile} value={l.oneLine}>
      <UsdaSnippet text={exportPrimToString(group)} mark=" visibility " />
    </WorkedLine>
    {#if descendant}
      <WorkedLine name={l.descAttr} value={`descendant = stage.GetPrimAtPath({{vert:"${descendant.path}"}})\n\nvisibility = descendant.GetAttribute({{orange:"visibility"}})\n\nvisibility.Get() → {{rose:${getAttribute(descendant, 'visibility')!.value}}}`} note={l.unchanged}>
        <AttributeTable prim={descendant} {locale} names={['visibility']} showSource />
      </WorkedLine>
      <WorkedLine
        name={l.computed}
        value={`imageable = UsdGeom.Imageable(descendant)\n\nimageable.ComputeVisibility() → {{rose:${computeVisibility(hidden, descendant)}}}`}
        note={computeVisibility(hidden, descendant) === 'invisible' ? l.hiddenNote(group.name) : l.shownNote}
      >
        <TreeFigure prims={hidden.rootPrims} {locale} compact highlight={descendant.path} badges={marks.badges} dim={marks.dim} />
      </WorkedLine>
    {/if}
    {#if outside}
      <WorkedLine name={l.outside} value={`other = stage.GetPrimAtPath({{vert:"${outside.path}"}})\n\nimageable = UsdGeom.Imageable(other)\n\nimageable.ComputeVisibility() → {{rose:${computeVisibility(hidden, outside)}}}`} note={l.outsideNote}>
        <TreeFigure prims={hidden.rootPrims} {locale} compact highlight={outside.path} badges={marks.badges} dim={marks.dim} />
      </WorkedLine>
    {/if}
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; }
</style>

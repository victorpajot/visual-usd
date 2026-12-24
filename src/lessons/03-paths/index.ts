import { getAttribute, setAttribute } from '../../engine/attributes';
import { computeVisibility, getAttributeAtPath, getChild, getChildren, getParent, primRange } from '../../engine/hierarchy';
import { appendChild, appendProperty, getParentPath, getPrimPath, pathElementCount, pathName } from '../../engine/path';
import { Stage } from '../../engine/stage';
import type { LessonModule } from '../types';
import source from '../../../python/lecons/03_paths.py?raw';

export const SET = '/Set';
export const PROPS = '/Set/Props';
export const BALL = '/Set/Props/Ball';
export const CRATE = '/Set/Props/Crate';
export const POLE = '/Set/Pole';

/** L'attribut que les cas pratiques désignent sur un prim, selon son type. */
export const SAMPLE_ATTRIBUTE: Record<string, string> = { Sphere: 'radius', Cube: 'size', Cylinder: 'height', Xform: 'visibility' };

/**
 * Le stage de la leçon : trois niveaux, un groupe (Props) et un prim hors du groupe (Pole).
 * `hidden` est le path du prim que le script rend invisible, s'il y en a un.
 */
export function buildStage(hidden?: string, visibility: 'inherited' | 'invisible' = 'invisible'): Stage {
  const stage = Stage.createInMemory();
  stage.definePrim(SET, 'Xform');
  stage.definePrim(PROPS, 'Xform');
  stage.definePrim(BALL, 'Sphere');
  stage.definePrim(CRATE, 'Cube');
  stage.definePrim(POLE, 'Cylinder');
  // Sans transformations, tous les prims sont à l'origine : des tailles différentes les gardent lisibles.
  setAttribute(stage.getPrimAtPath(BALL)!, 'primvars:displayColor', [[1, 0, 0]]);
  setAttribute(stage.getPrimAtPath(CRATE)!, 'size', 3);
  setAttribute(stage.getPrimAtPath(POLE)!, 'axis', 'Y');
  setAttribute(stage.getPrimAtPath(POLE)!, 'height', 5);
  setAttribute(stage.getPrimAtPath(POLE)!, 'radius', 0.25);
  if (hidden) setAttribute(stage.getPrimAtPath(hidden)!, 'visibility', visibility);
  return stage;
}

export const lesson: LessonModule = {
  id: 'paths',
  order: 3,
  // Pas de réglages : le prim se choisit dans les arbres, la visibility se change dans les tableaux.
  params: [],
  stage: () => buildStage(PROPS),
  // Ce que le script range dans `results` : une ligne par cas pratique.
  results: (stage) => {
    const ball = stage.getPrimAtPath(BALL)!;
    const built = appendChild(appendChild(SET, 'Props'), 'Ball');
    const radiusPath = appendProperty(built, 'radius');
    const parent = getParent(stage, ball)!;
    return [
      [ball.path, pathName(ball.path), getParentPath(ball.path), pathElementCount(ball.path)],
      [built, radiusPath, getAttributeAtPath(stage, radiusPath)!.value, getPrimPath(radiusPath)],
      [parent.path, getChildren(parent).map((p) => p.name), getChild(parent, 'Crate')!.path, getParentPath(SET)],
      [primRange(stage.getPrimAtPath(PROPS)!).map((p) => p.path), getAttribute(ball, 'visibility')!.value, computeVisibility(stage, ball), computeVisibility(stage, stage.getPrimAtPath(POLE)!)],
    ];
  },
  showAttributes: true,
  showHierarchy: true,
  editableAttributes: ['visibility', 'radius', 'size', 'height', 'primvars:displayColor'],
  focusPrim: PROPS,
  ideaFigures: ['pathAddress', 'attributePath', 'parentChildren', 'inheritedVisibility'],
  ideaCaptures: [
    {
      src: '/captures/paths-prim-path.png',
      width: 764,
      height: 376,
      caption: {
        fr: "Le {{or:prim}} `Ball` sélectionné dans usdview : son {{vert:path}} s'affiche dans le champ placé au-dessus de l'arbre.",
        en: 'The {{or:prim}} `Ball` selected in usdview: its {{vert:path}} shows in the field above the tree.',
      },
    },
    null,
    null,
    {
      src: '/captures/paths-visibility.png',
      width: 760,
      height: 270,
      caption: {
        fr: 'La colonne Vis de usdview : `I` pour {{or:Props}}, dont le {{ciel:fichier}} écrit `invisible`. Le `V` de Ball et de Crate est en italique estompé : un ancêtre les cache.',
        en: 'The Vis column of usdview: `I` for {{or:Props}}, for which the {{ciel:file}} writes `invisible`. The `V` of Ball and Crate is dimmed and italic: an ancestor hides them.',
      },
    },
  ],
  python: { source, file: 'python/lecons/03_paths.py' },
  lexicon: ['path', 'propertyPath', 'parent', 'children', 'descendants'],
  reference: { label: 'OpenUSD Glossary', url: 'https://openusd.org/release/glossary.html#usdglossary-path' },
  texts: {
    fr: {
      title: 'Paths et hiérarchie',
      ideas: [
        "**Un path est l'adresse d'un prim : les noms de ses ancêtres, puis le sien.**\n\nChaque `/` descend d'un niveau dans l'arbre, en partant du root. Le {{vert:path}} se lit donc de gauche à droite, du plus haut {{or:prim}} jusqu'à celui qu'il désigne.",
        "**Le {{terme:path d'un attribut}} ajoute un point, puis le nom de l'attribut.**\n\nIl désigne une seule {{rose:valeur}} du {{turquoise:stage}} : le `radius` de ce prim-là. C'est sous cette forme qu'un message d'erreur de USD nomme un {{orange:attribut}}.",
        "**Depuis un prim, on monte à son {{terme:parent}} et on descend à ses {{terme:enfants}}.**\n\nUn {{or:prim}} a un seul parent. Deux enfants du même parent ne portent jamais le même nom : ils auraient le même {{vert:path}}.",
        "**Ce qu'un parent décide vaut pour tous ses {{terme:descendants}}.**\n\nUn groupe rendu `invisible` cache tout ce qu'il contient. C'est ce que dit la valeur `inherited` de leur `visibility` : la même que celle de mon parent.{{note:Les transformations suivent la même règle : déplacer un groupe déplace ce qu'il contient.}}",
      ],
      cases: [
        {
          title: 'Lire un path',
          text: "`GetPath` rend le {{vert:path}} d'un {{or:prim}}. C'est un objet `Sdf.Path` : il donne son dernier nom et le path de son parent, sans découper de texte.",
          worked: 'readPath',
        },
        {
          title: 'Construire un path',
          text: "`AppendChild` descend d'un niveau, `AppendProperty` désigne un {{orange:attribut}}. Chaque appel rend un nouveau {{vert:path}} : celui de départ ne change pas.",
          worked: 'buildPath',
        },
        {
          title: 'Se déplacer dans la hiérarchie',
          text: '`GetParent` monte au parent, `GetChildren` rend les enfants, `GetChild` en demande un par son nom.',
          worked: 'walkHierarchy',
        },
        {
          title: 'Tout ce qui est sous un prim',
          text: '`Usd.PrimRange` parcourt un {{or:prim}} et ses descendants. Une seule {{rose:valeur}} écrite sur le groupe les cache tous.',
          worked: 'subtree',
        },
      ],
      code:
        "`prim.GetPath()` rend le {{vert:path}} du {{or:prim}} : un objet `Sdf.Path`. `path.name` est son dernier nom, `path.GetParentPath()` le path de son parent, `path.pathElementCount` le nombre de noms.{{note:`Sdf` est le module qui décrit le contenu des fichiers USD : les paths et les layers. `str(path)` rend le texte du path.}}\n\n`path.AppendChild(nom)` rend le path d'un enfant, `path.AppendProperty(nom)` celui d'un {{orange:attribut}}. Aucun des deux ne crée quoi que ce soit dans le {{turquoise:stage}} : un path peut désigner un prim qui n'existe pas.\n\n`stage.GetAttributeAtPath(path)` rend l'attribut placé à ce path. `path.GetPrimPath()` revient au path du prim.\n\n`prim.GetParent()` rend le parent, `prim.GetChildren()` les enfants, `prim.GetChild(nom)` l'enfant qui porte ce nom. `prim.GetChildrenNames()` rend seulement leurs noms.\n\n`Usd.PrimRange(prim)` parcourt le prim puis tous ses descendants, comme `stage.Traverse()` le fait depuis le root.\n\n`UsdGeom.Imageable(prim).ComputeVisibility()` rend la visibility du prim une fois ses ancêtres pris en compte : `invisible` si lui ou l'un d'eux l'est, sinon `inherited`.",
      render:
        "Au départ, {{or:Props}} est `invisible` : Ball et Crate sont dans l'arbre, pas dans la vue 3D. Dans le tableau des attributs, remets sa `visibility` sur `inherited`. Sous l'arbre, le {{vert:path}} du prim choisi est découpé : touche un nom pour monter, un enfant pour descendre.{{note:Simplification provisoire : tous les prims restent à l'origine, faute de transformations.}}",
      backstage:
        "Dans le {{ciel:fichier .usda}}, la hiérarchie s'écrit avec des accolades : un {{or:prim}} contient ses enfants. Renomme `Props`, ou déplace le bloc de `Pole` à l'intérieur de celui de `Props` : les {{vert:paths}} de l'arbre suivent.",
      params: {},
    },
    en: {
      title: 'Paths and hierarchy',
      ideas: [
        '**A path is the address of a prim: the names of its ancestors, then its own.**\n\nEach `/` goes one level down the tree, starting from the root. So the {{vert:path}} reads from left to right, from the topmost {{or:prim}} down to the one it points to.',
        '**The {{terme:path of an attribute}} adds a dot, then the name of the attribute.**\n\nIt points to a single {{rose:value}} on the {{turquoise:stage}}: the `radius` of that very prim. This is the form a USD error message uses to name an {{orange:attribute}}.',
        '**From a prim, you go up to its {{terme:parent}} and down to its {{terme:children}}.**\n\nA {{or:prim}} has a single parent. Two children of the same parent never share a name: they would have the same {{vert:path}}.',
        '**What a parent decides holds for all of its {{terme:descendants}}.**\n\nA group made `invisible` hides everything it contains. That is what the `inherited` value of their `visibility` says: the same as my parent.{{note:Transforms follow the same rule: moving a group moves what it contains.}}',
      ],
      cases: [
        {
          title: 'Read a path',
          text: '`GetPath` returns the {{vert:path}} of a {{or:prim}}. It is an `Sdf.Path` object: it gives its last name and the path of its parent, with no text to split.',
          worked: 'readPath',
        },
        {
          title: 'Build a path',
          text: '`AppendChild` goes one level down, `AppendProperty` points to an {{orange:attribute}}. Each call returns a new {{vert:path}}: the starting one does not change.',
          worked: 'buildPath',
        },
        {
          title: 'Move around the hierarchy',
          text: '`GetParent` goes up to the parent, `GetChildren` returns the children, `GetChild` asks for one by name.',
          worked: 'walkHierarchy',
        },
        {
          title: 'Everything under a prim',
          text: '`Usd.PrimRange` visits a {{or:prim}} and its descendants. A single {{rose:value}} written on the group hides them all.',
          worked: 'subtree',
        },
      ],
      code:
        '`prim.GetPath()` returns the {{vert:path}} of the {{or:prim}}: an `Sdf.Path` object. `path.name` is its last name, `path.GetParentPath()` the path of its parent, `path.pathElementCount` the number of names.{{note:`Sdf` is the module that describes what USD files contain: paths and layers. `str(path)` returns the text of the path.}}\n\n`path.AppendChild(name)` returns the path of a child, `path.AppendProperty(name)` the path of an {{orange:attribute}}. Neither creates anything on the {{turquoise:stage}}: a path can point to a prim that does not exist.\n\n`stage.GetAttributeAtPath(path)` returns the attribute found at that path. `path.GetPrimPath()` goes back to the path of the prim.\n\n`prim.GetParent()` returns the parent, `prim.GetChildren()` the children, `prim.GetChild(name)` the child with that name. `prim.GetChildrenNames()` returns their names only.\n\n`Usd.PrimRange(prim)` visits the prim, then all of its descendants, the way `stage.Traverse()` does from the root.\n\n`UsdGeom.Imageable(prim).ComputeVisibility()` returns the visibility of the prim once its ancestors are taken into account: `invisible` if it or one of them is, otherwise `inherited`.',
      render:
        'At first, {{or:Props}} is `invisible`: Ball and Crate are in the tree, not in the 3D view. In the attribute table, set its `visibility` back to `inherited`. Below the tree, the {{vert:path}} of the chosen prim is split: tap a name to go up, a child to go down.{{note:Provisional simplification: every prim stays at the origin, for lack of transforms.}}',
      backstage:
        'In the {{ciel:.usda file}}, the hierarchy is written with braces: a {{or:prim}} contains its children. Rename `Props`, or move the block of `Pole` inside the block of `Props`: the {{vert:paths}} of the tree follow.',
      params: {},
    },
  },
};

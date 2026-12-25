import { Stage } from '../../engine/stage';
import type { LessonModule, ParamValues } from '../types';
import source from '../../../python/lecons/01_stage.py?raw';

/**
 * La scène fil rouge du site, `shot.usda` : cette leçon crée ses cinq prims, les suivantes ouvrent le fichier
 * et le complètent. Les géométries, dans l'ordre où le script les définit, avec le groupe qui les range ;
 * le réglage `count` garde les premières.
 */
export const SHAPES = [
  { group: '/Props', name: 'Ball', typeName: 'Sphere' },
  { group: '/Props', name: 'Crate', typeName: 'Cube' },
  { group: '', name: 'Pole', typeName: 'Cylinder' },
] as const;

/** Le nombre de groupes définis avant les géométries : le parent, puis `Props`. */
export const GROUPS = 2;

/** Les appels à `DefinePrim` de la leçon, dans l'ordre : [path, type]. Les cas pratiques les rejouent un par un. */
export function definitions(values: ParamValues): [string, string][] {
  const root = `/${values.rootName}`;
  const out: [string, string][] = [[root, 'Xform'], [`${root}/Props`, 'Xform']];
  SHAPES.slice(0, Number(values.count)).forEach((s, k) => {
    out.push([k === 0 && values.ballAtRoot ? `/${s.name}` : `${root}${s.group}/${s.name}`, s.typeName]);
  });
  return out;
}

export const lesson: LessonModule = {
  id: 'stage',
  order: 1,
  params: [
    { id: 'count', kind: 'range', min: 1, max: 3, step: 1, default: 3 },
    { id: 'rootName', kind: 'choice', options: ['Set', 'World', 'Shot'], default: 'Set' },
    { id: 'ballAtRoot', kind: 'toggle', default: false },
  ],
  stage(values) {
    const stage = Stage.createInMemory();
    for (const [path, typeName] of definitions(values)) stage.definePrim(path, typeName);
    return stage;
  },
  ideaFigures: ['stageFromFiles', 'primTree', 'pathAndType'],
  ideaCaptures: [
    null,
    {
      src: '/captures/stage-prim-tree.png',
      width: 760,
      height: 270,
      caption: {
        fr: 'Le fichier de cette leçon, ouvert dans usdview : une ligne par {{or:prim}}, les enfants en retrait sous leur parent.',
        en: "This lesson's file, opened in usdview: one row per {{or:prim}}, children indented under their parent.",
      },
    },
    null,
  ],
  python: { source, file: 'python/lecons/01_stage.py' },
  lexicon: ['stage', 'prim', 'path', 'type', 'usda', 'usdview'],
  reference: { label: 'OpenUSD Glossary', url: 'https://openusd.org/release/glossary.html#usdglossary-stage' },
  texts: {
    fr: {
      title: 'Le stage et ses prims',
      ideas: [
        "**Un {{terme:stage}} est la scène telle qu'un logiciel la présente.**\n\nHoudini, Maya ou usdview lisent des {{ciel:fichiers USD}} et en tirent un {{turquoise:stage}}. C'est le stage que le viewport affiche et que le moteur de rendu reçoit.",
        "**Le stage contient des {{terme:prims}}, rangés en arbre.**\n\nUn {{or:prim}} peut en contenir d'autres, qui sont ses enfants. C'est l'arbre qu'affiche usdview, à gauche de sa fenêtre.",
        "**Chaque prim a un {{terme:path}} et un {{terme:type}}.**\n\nLe {{vert:path}} est son adresse dans l'arbre : aucun autre prim du stage n'a la même. Le {{violet:type}} dit ce qu'il est, par le nom d'un schéma USD : `Xform` (le node transform de Maya), `Sphere`, `Mesh`.",
      ],
      cases: [
        {
          title: 'Définir un prim',
          text: '`DefinePrim` reçoit un {{vert:path}} et un {{violet:type}}, et crée le {{or:prim}} à cet endroit du {{turquoise:stage}}.',
          worked: 'definePrim',
        },
        {
          title: "Le path d'un enfant",
          text: "Le {{vert:path}} d'un prim est le path de son parent, une barre oblique, puis son nom.",
          worked: 'childPath',
        },
        {
          title: 'Parcourir le stage',
          text: 'Une boucle `for` sur `stage.Traverse()` reçoit les {{or:prims}} un par un, et interroge chacun. Un parent passe avant ses enfants, et les enfants dans l\'ordre où ils ont été définis.',
          worked: 'traverse',
        },
      ],
      code:
        "`from pxr import Usd` charge le module `Usd` de l'API : c'est lui qui contient le stage et les prims.{{note:L'API s'installe avec `pip install usd-core` ; Houdini et Maya la fournissent déjà dans leur Python.}}\n\n`Usd.Stage.CreateNew(\"shot.usda\")` rend un {{turquoise:stage}} vide et crée son {{ciel:fichier}}. `Usd.Stage.Open(\"shot.usda\")` rend le stage d'un fichier qui existe déjà : c'est par là que commencent les leçons suivantes.\n\n`stage.DefinePrim(path, type)` crée un {{or:prim}} et rend un objet `Usd.Prim`, par lequel on l'interroge ensuite.\n\n`prim.GetPath()` rend son {{vert:path}}, `prim.GetTypeName()` son {{violet:type}}.\n\n`stage.Save()` écrit le {{ciel:fichier}}. Avant cet appel, les prims existent dans le stage, pas encore sur le disque.",
      render:
        "L'arbre du {{turquoise:stage}} et ses {{or:prims}} dans l'espace : touche un prim pour le repérer. Le fichier n'écrit encore aucun attribut, donc chaque prim garde la taille par défaut de son {{violet:type}}, centré à l'origine.",
      backstage: "Le {{ciel:fichier .usda}} de ce {{turquoise:stage}}, c'est-à-dire le format texte d'USD. Modifie le texte : l'arbre et la vue 3D suivent.",
      params: {
        count: 'Nombre de géométries',
        rootName: 'Nom du parent',
        ballAtRoot: 'Ball sous le root',
      },
    },
    en: {
      title: 'The stage and its prims',
      ideas: [
        '**A {{terme:stage}} is the scene as an application presents it.**\n\nHoudini, Maya or usdview read {{ciel:USD files}} and build a {{turquoise:stage}} from them. The stage is what the viewport displays and what the renderer receives.',
        '**The stage holds {{terme:prims}}, arranged as a tree.**\n\nA {{or:prim}} can hold other prims, its children. This is the tree usdview shows, on the left of its window.',
        '**Every prim has a {{terme:path}} and a {{terme:type}}.**\n\nThe {{vert:path}} is its address in the tree: no other prim on the stage has the same one. The {{violet:type}} says what it is, by the name of a USD schema: `Xform` (the Maya transform node), `Sphere`, `Mesh`.',
      ],
      cases: [
        {
          title: 'Define a prim',
          text: '`DefinePrim` takes a {{vert:path}} and a {{violet:type}}, and creates the {{or:prim}} at that place on the {{turquoise:stage}}.',
          worked: 'definePrim',
        },
        {
          title: "A child's path",
          text: "A prim's {{vert:path}} is its parent's path, a slash, then its name.",
          worked: 'childPath',
        },
        {
          title: 'Traverse the stage',
          text: 'A `for` loop over `stage.Traverse()` receives the {{or:prims}} one by one, and queries each of them. A parent comes before its children, and children in the order they were defined.',
          worked: 'traverse',
        },
      ],
      code:
        '`from pxr import Usd` loads the `Usd` module of the API: it holds the stage and the prims.{{note:The API installs with `pip install usd-core`; Houdini and Maya already ship it in their Python.}}\n\n`Usd.Stage.CreateNew("shot.usda")` returns an empty {{turquoise:stage}} and creates its {{ciel:file}}. `Usd.Stage.Open("shot.usda")` returns the stage of a file that already exists: this is how the next lessons start.\n\n`stage.DefinePrim(path, type)` creates a {{or:prim}} and returns a `Usd.Prim` object, used to query it afterwards.\n\n`prim.GetPath()` returns its {{vert:path}}, `prim.GetTypeName()` its {{violet:type}}.\n\n`stage.Save()` writes the {{ciel:file}}. Before that call, the prims exist on the stage, not yet on disk.',
      render:
        'The tree of the {{turquoise:stage}} and its {{or:prims}} in space: tap a prim to spot it. The file writes no attribute yet, so each prim keeps the default size of its {{violet:type}}, centred at the origin.',
      backstage: "The {{ciel:.usda file}} of this {{turquoise:stage}}, that is USD's text format. Edit the text: the tree and the 3D view follow.",
      params: {
        count: 'Number of shapes',
        rootName: 'Parent name',
        ballAtRoot: 'Ball under the root',
      },
    },
  },
};

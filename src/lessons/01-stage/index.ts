import { Stage } from '../../engine/stage';
import type { LessonModule, ParamValues } from '../types';
import source from '../../../python/lecons/01_stage.py?raw';

/** Les enfants du prim parent, dans l'ordre où le script les définit. Le réglage `count` garde les premiers. */
export const CHILDREN = [
  { name: 'Ball', typeName: 'Sphere' },
  { name: 'Crate', typeName: 'Cube' },
  { name: 'Pylon', typeName: 'Cone' },
] as const;

/** Les appels à `DefinePrim` de la leçon, dans l'ordre : [path, type]. Les cas pratiques les rejouent un par un. */
export function definitions(values: ParamValues): [string, string][] {
  const root = `/${values.rootName}`;
  const out: [string, string][] = [[root, 'Xform']];
  CHILDREN.slice(0, Number(values.count)).forEach((c, k) => {
    out.push([k === 0 && values.ballAtRoot ? `/${c.name}` : `${root}/${c.name}`, c.typeName]);
  });
  return out;
}

export const lesson: LessonModule = {
  id: 'stage',
  order: 1,
  params: [
    { id: 'count', kind: 'range', min: 1, max: 3, step: 1, default: 2 },
    { id: 'rootName', kind: 'choice', options: ['Set', 'World', 'Shot'], default: 'Set' },
    { id: 'ballAtRoot', kind: 'toggle', default: false },
  ],
  stage(values) {
    const stage = Stage.createInMemory();
    const defs = definitions(values);
    for (const [path, typeName] of defs) stage.definePrim(path, typeName);
    // Le premier prim défini, placé sous le root, est le default prim.
    stage.setDefaultPrim(stage.getPrimAtPath(defs[0][0])!);
    return stage;
  },
  ideaFigures: ['stageFromFiles', 'primTree', 'pathAndType', 'defaultPrimTree'],
  python: { source, file: 'python/lecons/01_stage.py' },
  lexicon: ['stage', 'prim', 'path', 'type', 'defaultPrim', 'usda'],
  reference: { label: 'OpenUSD Glossary', url: 'https://openusd.org/release/glossary.html#usdglossary-stage' },
  texts: {
    fr: {
      title: 'Le stage et ses prims',
      ideas: [
        "**Un {{terme:stage}} est la scène telle qu'un logiciel la présente.**\n\nHoudini, Maya ou usdview lisent des {{ciel:fichiers USD}} et en tirent un {{turquoise:stage}}. C'est le stage que le viewport affiche et que le moteur de rendu reçoit.",
        "**Le stage contient des {{terme:prims}}, rangés en arbre.**\n\nUn {{or:prim}} peut en contenir d'autres, qui sont ses enfants. C'est l'arbre qu'affiche le Scene Graph Tree de Solaris.",
        "**Chaque prim a un {{terme:path}} et un {{terme:type}}.**\n\nLe {{vert:path}} est son adresse dans l'arbre : aucun autre prim du stage n'a la même. Le {{violet:type}} dit ce qu'il est : une transformation (`Xform`, le node transform de Maya), une sphère (`Sphere`), un maillage (`Mesh`).",
        "**Un fichier peut désigner son {{terme:default prim}}.**\n\nC'est le {{or:prim}}, placé sous le root, qu'un autre fichier obtient quand il référence celui-ci sans donner de {{vert:path}}. Les exports USD de Houdini et de Maya le renseignent.{{note:Les references ont leur leçon au chapitre sur la composition.}}",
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
        {
          title: 'Désigner le default prim',
          text: "`SetDefaultPrim` inscrit le nom d'un {{or:prim}} dans les métadonnées du {{ciel:fichier}}. Un seul prim peut l'être, et il doit être placé sous le root.",
          worked: 'defaultPrim',
        },
      ],
      code:
        "`from pxr import Usd` charge le module `Usd` de l'API : c'est lui qui contient le stage et les prims.{{note:L'API s'installe avec `pip install usd-core` ; Houdini et Maya la fournissent déjà dans leur Python.}}\n\n`Usd.Stage.CreateInMemory()` rend un {{turquoise:stage}} vide. `Usd.Stage.Open(\"shot.usda\")` rendrait celui d'un fichier.\n\n`stage.DefinePrim(path, type)` crée un {{or:prim}} et rend un objet `Usd.Prim`, par lequel on l'interroge ensuite.\n\n`stage.SetDefaultPrim(prim)` désigne le default prim, `stage.GetDefaultPrim()` le rend.\n\n`prim.GetPath()` rend son {{vert:path}}, `prim.GetTypeName()` son {{violet:type}}.",
      render:
        "L'arbre du {{turquoise:stage}} et ses {{or:prims}} dans l'espace : touche un prim pour le repérer. Aucun prim n'a encore d'attribut, donc chacun garde la taille par défaut de son {{violet:type}}, centré à l'origine.{{note:Simplification provisoire : les attributs et les transformations viennent aux leçons suivantes.}}",
      backstage: "Le {{ciel:fichier .usda}} de ce {{turquoise:stage}}, c'est-à-dire le format texte d'USD. Modifie le texte : l'arbre et la vue 3D suivent.",
      params: {
        count: "Nombre d'enfants",
        rootName: 'Nom du parent',
        ballAtRoot: 'Ball sous le root',
      },
    },
    en: {
      title: 'The stage and its prims',
      ideas: [
        '**A {{terme:stage}} is the scene as an application presents it.**\n\nHoudini, Maya or usdview read {{ciel:USD files}} and build a {{turquoise:stage}} from them. The stage is what the viewport displays and what the renderer receives.',
        '**The stage holds {{terme:prims}}, arranged as a tree.**\n\nA {{or:prim}} can hold other prims, its children. This is the tree shown by the Scene Graph Tree in Solaris.',
        '**Every prim has a {{terme:path}} and a {{terme:type}}.**\n\nThe {{vert:path}} is its address in the tree: no other prim on the stage has the same one. The {{violet:type}} says what it is: a transform (`Xform`, the Maya transform node), a sphere (`Sphere`), a mesh (`Mesh`).',
        '**A file can name its {{terme:default prim}}.**\n\nIt is the {{or:prim}}, placed under the root, that another file gets when it references this one without giving a {{vert:path}}. USD exports from Houdini and Maya set it.{{note:References have their own lesson in the composition chapter.}}',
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
        {
          title: 'Name the default prim',
          text: '`SetDefaultPrim` writes the name of a {{or:prim}} into the metadata of the {{ciel:file}}. Only one prim can be the default, and it must be placed under the root.',
          worked: 'defaultPrim',
        },
      ],
      code:
        '`from pxr import Usd` loads the `Usd` module of the API: it holds the stage and the prims.{{note:The API installs with `pip install usd-core`; Houdini and Maya already ship it in their Python.}}\n\n`Usd.Stage.CreateInMemory()` returns an empty {{turquoise:stage}}. `Usd.Stage.Open("shot.usda")` would return the one of a file.\n\n`stage.DefinePrim(path, type)` creates a {{or:prim}} and returns a `Usd.Prim` object, used to query it afterwards.\n\n`stage.SetDefaultPrim(prim)` names the default prim, `stage.GetDefaultPrim()` returns it.\n\n`prim.GetPath()` returns its {{vert:path}}, `prim.GetTypeName()` its {{violet:type}}.',
      render:
        'The tree of the {{turquoise:stage}} and its {{or:prims}} in space: tap a prim to spot it. No prim has an attribute yet, so each keeps the default size of its {{violet:type}}, centred at the origin.{{note:Provisional simplification: attributes and transforms come in the next lessons.}}',
      backstage: "The {{ciel:.usda file}} of this {{turquoise:stage}}, that is USD's text format. Edit the text: the tree and the 3D view follow.",
      params: {
        count: 'Number of children',
        rootName: 'Parent name',
        ballAtRoot: 'Ball under the root',
      },
    },
  },
};

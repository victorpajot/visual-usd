import { getAttribute, setAttribute } from '../../engine/attributes';
import { applyAPI, getAppliedSchemas, hasAPI, isA, isValidSchemaObject } from '../../engine/schemas';
import { Stage } from '../../engine/stage';
import type { LessonModule } from '../types';
import source from '../../../python/lecons/04_schemas.py?raw';

export const SET = '/Set';
export const PROPS = '/Set/Props';
export const BALL = '/Set/Props/Ball';
export const CRATE = '/Set/Props/Crate';
export const POLE = '/Set/Pole';
export const LIGHTS = '/Set/Lights';
/** L'API schema que la leçon pose : il existe pour tout prim, et apporte trois attributs simples. */
export const API = 'VisibilityAPI';

/** Ce que le lecteur change dans les cas pratiques. */
export interface SchemaChoices {
  /** La taille que `cube.GetSizeAttr().Set(…)` écrit sur Crate. */
  size: number;
}
export const DEFAULTS: SchemaChoices = { size: 2 };

/**
 * Le stage de la leçon, tel que le script le laisse après `steps` de ses étapes :
 * 0 la scène de la leçon précédente, 1 la taille de Crate écrite par l'objet `UsdGeom.Cube`,
 * 2 le Scope `/Set/Lights` créé, 3 l'API schema posé sur Ball.
 */
export function buildStage(steps = 3, choices: SchemaChoices = DEFAULTS): Stage {
  const stage = Stage.createInMemory();
  stage.definePrim(SET, 'Xform');
  stage.definePrim(PROPS, 'Xform');
  stage.definePrim(BALL, 'Sphere');
  stage.definePrim(CRATE, 'Cube');
  stage.definePrim(POLE, 'Cylinder');
  setAttribute(stage.getPrimAtPath(BALL)!, 'primvars:displayColor', [[1, 0, 0]]);
  setAttribute(stage.getPrimAtPath(CRATE)!, 'size', 3);
  setAttribute(stage.getPrimAtPath(POLE)!, 'axis', 'Y');
  setAttribute(stage.getPrimAtPath(POLE)!, 'height', 5);
  setAttribute(stage.getPrimAtPath(POLE)!, 'radius', 0.25);
  if (steps >= 1) setAttribute(stage.getPrimAtPath(CRATE)!, 'size', choices.size);
  if (steps >= 2) stage.definePrim(LIGHTS, 'Scope');
  if (steps >= 3) applyAPI(stage.getPrimAtPath(BALL)!, API);
  return stage;
}

export const lesson: LessonModule = {
  id: 'schemas',
  order: 4,
  // Pas de réglages : les prims et les classes se touchent dans les cas pratiques et dans le Rendu.
  params: [],
  stage: () => buildStage(),
  // Ce que le script range dans `results` : une ligne par cas pratique.
  results: (stage) => {
    const ball = stage.getPrimAtPath(BALL)!;
    const crate = stage.getPrimAtPath(CRATE)!;
    const lights = stage.getPrimAtPath(LIGHTS)!;
    return [
      ['Prim', crate.typeName, isValidSchemaObject(crate, 'Cube'), getAttribute(crate, 'size')!.value],
      [isValidSchemaObject(ball, 'Cube'), isA(ball, 'Cube'), isValidSchemaObject(ball, 'Sphere'), isA(ball, 'Sphere')],
      [stage.traverse().filter((p) => isA(p, 'Xformable')).map((p) => p.path), isA(lights, 'Imageable'), isA(lights, 'Xformable')],
      [hasAPI(buildStage(2).getPrimAtPath(BALL)!, API), hasAPI(ball, API), getAppliedSchemas(ball), getAttribute(ball, 'guideVisibility')!.value],
    ];
  },
  showAttributes: true,
  showSchemas: true,
  editableAttributes: ['visibility', 'radius', 'size', 'height', 'primvars:displayColor', 'guideVisibility', 'proxyVisibility', 'renderVisibility'],
  focusPrim: BALL,
  ideaFigures: ['schemaClass', 'schemaObject', 'schemaTree', 'apiSchema'],
  ideaCaptures: [
    {
      src: '/captures/schemas-types.png',
      width: 760,
      height: 306,
      caption: {
        fr: "La colonne Type de usdview : le {{violet:type}} de chaque {{or:prim}}, le nom que le {{ciel:fichier}} écrit après `def`.",
        en: 'The Type column of usdview: the {{violet:type}} of each {{or:prim}}, the name the {{ciel:file}} writes after `def`.',
      },
    },
    null,
    null,
    null,
  ],
  python: { source, file: 'python/lecons/04_schemas.py' },
  lexicon: ['schema', 'schemaClass', 'isA', 'typed', 'imageable', 'xformable', 'boundable', 'gprim', 'scope', 'apiSchema', 'hasAPI'],
  reference: { label: 'OpenUSD Glossary', url: 'https://openusd.org/release/glossary.html#usdglossary-schema' },
  texts: {
    fr: {
      title: 'Schémas et classes Python',
      ideas: [
        "**Chaque schéma a sa {{terme:classe Python}}, rangée dans un module de la librairie.**\n\n`UsdGeom` est un module, comme `Usd` : il regroupe les {{violet:schémas}} de géométrie. `Cube` est une classe de ce module. Ni l'un ni l'autre n'est dans le {{turquoise:stage}}.",
        "**`Classe(prim)` construit un objet Python qui pointe vers le prim.**\n\nCette ligne n'écrit rien dans le {{ciel:fichier}} : ce sont les fonctions de l'objet qui lisent et écrivent les {{orange:attributs}} du schéma. Sur un {{or:prim}} d'un autre {{violet:type}}, l'objet est invalide.",
        "**Les schémas héritent les uns des autres : ils forment un arbre.**\n\nChaque étage apporte ses {{orange:attributs}} : `Imageable` la visibilité, `Xformable` les transformations, `Boundable` la boîte englobante, `Gprim` la couleur d'affichage. `prim.IsA(Classe)` dit si le {{violet:type}} du prim est cette classe, ou en hérite.",
        "**Un {{terme:API schema}} s'ajoute à côté du type.**\n\nUn {{or:prim}} n'a qu'un {{violet:type}}, écrit après `def`. Il peut recevoir plusieurs API schemas, listés dans le {{ciel:fichier}} : chacun apporte ses {{orange:attributs}} et sa classe Python.",
      ],
      cases: [
        {
          title: 'Un objet Python, pas un prim de plus',
          text: "`UsdGeom.Cube(caisse)` construit un objet dans le script. Le {{ciel:fichier}} ne change qu'au `Set`.",
          worked: 'schemaObjectCase',
        },
        {
          title: 'Le bon type',
          text: "Un objet construit sur un {{or:prim}} d'un autre {{violet:type}} est invalide. `IsA` pose la question sans rien construire.",
          worked: 'rightType',
        },
        {
          title: "L'arbre d'héritage",
          text: "`IsA` répond oui pour la classe du prim et pour toutes celles dont elle hérite.",
          worked: 'inheritance',
        },
        {
          title: 'Poser un API schema',
          text: "`Apply` inscrit l'API schema dans le {{ciel:fichier}}. Le {{or:prim}} garde son {{violet:type}} et gagne des {{orange:attributs}}.",
          worked: 'applyApi',
        },
      ],
      code:
        "`from pxr import Usd, UsdGeom` importe deux modules de la librairie USD. `Usd` porte le {{turquoise:stage}} et les {{or:prims}} ; `UsdGeom` porte les classes des {{violet:schémas}} de géométrie.{{note:`UsdLux` porte celles des lights, `UsdShade` celles des materials.}}\n\n`UsdGeom.Cube(prim)` construit un objet de la classe `Cube` qui pointe vers le prim. `objet.GetPrim()` rend ce prim. `bool(objet)` vaut `False` si le prim n'est pas de ce type.\n\n`cube.GetSizeAttr()` rend l'{{orange:attribut}} `size` du prim, comme `prim.GetAttribute(\"size\")`. Chaque attribut du schéma a sa fonction `Get…Attr()` : le nom est vérifié par Python, pas tapé à la main.\n\n`prim.IsA(UsdGeom.Xformable)` répond `True` si le {{violet:type}} du prim est cette classe ou en hérite.\n\n`UsdGeom.Scope.Define(stage, path)` crée un prim de type `Scope` et rend l'objet de la classe. Chaque type a son `Define`.\n\n`UsdGeom.VisibilityAPI.Apply(prim)` pose l'API schema sur le prim et rend l'objet de sa classe. `prim.HasAPI(UsdGeom.VisibilityAPI)` le teste, `prim.GetAppliedSchemas()` les liste tous.",
      render:
        "Touche un {{or:prim}} : sa lignée s'allume dans l'arbre des {{violet:schémas}}, et ses {{orange:attributs}} sont rangés par étage qui les apporte. Change son type : la lignée et les attributs suivent, la vue 3D aussi.{{note:Les types estompés arrivent avec leur leçon : leur place dans l'arbre est exacte, leurs attributs ne sont pas encore détaillés.}}",
      backstage:
        "Dans le {{ciel:fichier .usda}}, le {{violet:type}} s'écrit après `def`, et les API schemas entre parenthèses, avant l'accolade. Change `Sphere` en `Scope` : Ball disparaît de la vue 3D et perd ses attributs de géométrie. Retire la ligne `apiSchemas` : les trois attributs de visibilité s'en vont.",
      params: {},
    },
    en: {
      title: 'Schemas and Python classes',
      ideas: [
        '**Each schema has its {{terme:Python class}}, kept in a module of the library.**\n\n`UsdGeom` is a module, like `Usd`: it gathers the geometry {{violet:schemas}}. `Cube` is a class of that module. Neither of them is on the {{turquoise:stage}}.',
        '**`Class(prim)` builds a Python object that points to the prim.**\n\nThis line writes nothing to the {{ciel:file}}: the functions of the object are what read and write the {{orange:attributes}} of the schema. On a {{or:prim}} of another {{violet:type}}, the object is invalid.',
        '**Schemas inherit from one another: they form a tree.**\n\nEach level brings its {{orange:attributes}}: `Imageable` visibility, `Xformable` transforms, `Boundable` the bounding box, `Gprim` the display colour. `prim.IsA(Class)` tells whether the {{violet:type}} of the prim is that class, or inherits from it.',
        '**An {{terme:API schema}} is added next to the type.**\n\nA {{or:prim}} has a single {{violet:type}}, written after `def`. It can receive several API schemas, listed in the {{ciel:file}}: each one brings its {{orange:attributes}} and its Python class.',
      ],
      cases: [
        {
          title: 'A Python object, not one more prim',
          text: '`UsdGeom.Cube(caisse)` builds an object in the script. The {{ciel:file}} only changes at `Set`.',
          worked: 'schemaObjectCase',
        },
        {
          title: 'The right type',
          text: 'An object built on a {{or:prim}} of another {{violet:type}} is invalid. `IsA` asks the question without building anything.',
          worked: 'rightType',
        },
        {
          title: 'The inheritance tree',
          text: '`IsA` answers yes for the class of the prim and for every class it inherits from.',
          worked: 'inheritance',
        },
        {
          title: 'Apply an API schema',
          text: '`Apply` records the API schema in the {{ciel:file}}. The {{or:prim}} keeps its {{violet:type}} and gains {{orange:attributes}}.',
          worked: 'applyApi',
        },
      ],
      code:
        '`from pxr import Usd, UsdGeom` imports two modules of the USD library. `Usd` holds the {{turquoise:stage}} and the {{or:prims}}; `UsdGeom` holds the classes of the geometry {{violet:schemas}}.{{note:`UsdLux` holds those of lights, `UsdShade` those of materials.}}\n\n`UsdGeom.Cube(prim)` builds an object of the `Cube` class that points to the prim. `object.GetPrim()` returns that prim. `bool(object)` is `False` if the prim is not of that type.\n\n`cube.GetSizeAttr()` returns the `size` {{orange:attribute}} of the prim, like `prim.GetAttribute("size")`. Each attribute of the schema has its `Get…Attr()` function: the name is checked by Python, not typed by hand.\n\n`prim.IsA(UsdGeom.Xformable)` answers `True` if the {{violet:type}} of the prim is that class or inherits from it.\n\n`UsdGeom.Scope.Define(stage, path)` creates a prim of type `Scope` and returns the object of the class. Each type has its `Define`.\n\n`UsdGeom.VisibilityAPI.Apply(prim)` applies the API schema to the prim and returns the object of its class. `prim.HasAPI(UsdGeom.VisibilityAPI)` tests it, `prim.GetAppliedSchemas()` lists them all.',
      render:
        'Tap a {{or:prim}}: its lineage lights up in the tree of {{violet:schemas}}, and its {{orange:attributes}} are grouped by the level that brings them. Change its type: the lineage and the attributes follow, and so does the 3D view.{{note:The dimmed types come with their lesson: their place in the tree is exact, their attributes are not detailed yet.}}',
      backstage:
        'In the {{ciel:.usda file}}, the {{violet:type}} is written after `def`, and the API schemas between parentheses, before the brace. Change `Sphere` to `Scope`: Ball leaves the 3D view and loses its geometry attributes. Remove the `apiSchemas` line: the three visibility attributes go away.',
      params: {},
    },
  },
};

import { getAttributes, setAttribute } from '../../engine/attributes';
import { Stage } from '../../engine/stage';
import type { Value } from '../../engine/values';
import type { LessonModule, ParamValues } from '../types';
import source from '../../../python/lecons/02_attributes.py?raw';

export const SET = '/Set';
export const BALL = '/Set/Ball';
export const CRATE = '/Set/Crate';

/** Les couleurs proposées pour `primvars:displayColor` : rouge, vert, bleu. */
export const DISPLAY_COLORS: Record<string, [number, number, number]> = {
  red: [1, 0, 0],
  green: [0, 1, 0],
  blue: [0, 0, 1],
};

/** Les trois appels à `Set` de la leçon, dans l'ordre du script : [path du prim, attribut, valeur]. */
export function writes(values: ParamValues): [string, string, Value][] {
  return [
    [BALL, 'radius', Number(values.radius)],
    [BALL, 'primvars:displayColor', [DISPLAY_COLORS[String(values.color)]]],
    [CRATE, 'visibility', String(values.crateVisibility)],
  ];
}

/** Le stage après les `count` premiers appels à `Set` (0 : les prims seuls). Les cas pratiques les rejouent un par un. */
export function stageAfter(values: ParamValues, count: number): Stage {
  const stage = Stage.createInMemory();
  stage.definePrim(SET, 'Xform');
  stage.definePrim(BALL, 'Sphere');
  stage.definePrim(CRATE, 'Cube');
  for (const [path, name, value] of writes(values).slice(0, count)) setAttribute(stage.getPrimAtPath(path)!, name, value);
  return stage;
}

export const lesson: LessonModule = {
  id: 'attributes',
  order: 2,
  params: [
    { id: 'radius', kind: 'range', min: 1, max: 3, step: 1, default: 2 },
    { id: 'color', kind: 'choice', options: ['red', 'green', 'blue'], default: 'red' },
    { id: 'crateVisibility', kind: 'choice', options: ['invisible', 'inherited'], default: 'invisible' },
  ],
  stage: (values) => stageAfter(values, 3),
  // Le script range dans `results` les attributs de Ball : [nom, type de valeur, valeur, écrite dans le fichier].
  results: (stage) => getAttributes(stage.getPrimAtPath(BALL)!).map((a) => [a.name, a.typeName, a.value, a.authored]),
  showAttributes: true,
  focusPrim: BALL,
  ideaFigures: ['primAttributes', 'valueTypes', 'schemaFallback'],
  python: { source, file: 'python/lecons/02_attributes.py' },
  lexicon: ['attribute', 'valueType', 'token', 'schema', 'fallback', 'authored'],
  reference: { label: 'OpenUSD Glossary', url: 'https://openusd.org/release/glossary.html#usdglossary-attribute' },
  texts: {
    fr: {
      title: 'Attributs et types de valeurs',
      ideas: [
        "**Un prim porte des {{terme:attributs}}.**\n\nUn {{orange:attribut}} a un nom et une {{rose:valeur}} : le `radius` d'une `Sphere`, sa couleur d'affichage, sa visibilité. Ce sont les lignes du panneau Scene Graph Details de Solaris.",
        "**Chaque attribut a un {{terme:type de valeur}}.**\n\nLe {{lime:type de valeur}} dit ce que l'attribut accepte : un nombre (`double`), un mot-clé (`token`), une couleur (`color3f`). Suivi de `[]`, il désigne un tableau de ces valeurs.",
        "**Le {{violet:type}} du prim est le nom d'un {{terme:schéma}}.**\n\nC'est le {{violet:schéma}} qui apporte les attributs, chacun avec une valeur de repli, le {{terme:fallback}}. Tant que le {{ciel:fichier}} n'écrit rien pour un attribut, c'est le fallback qui est lu.",
      ],
      cases: [
        {
          title: "Lire un attribut que le fichier n'écrit pas",
          text: "`Get` rend la {{rose:valeur}} d'un {{orange:attribut}}. Le {{ciel:fichier}} n'écrit rien pour `radius` : la valeur lue est le fallback du {{violet:schéma}} `Sphere`.",
          worked: 'readFallback',
        },
        {
          title: 'Écrire une valeur',
          text: '`Set` écrit la {{rose:valeur}} dans le {{ciel:fichier}}. À la lecture, elle passe avant le fallback.',
          worked: 'writeValue',
        },
        {
          title: 'Un type de valeur par attribut',
          text: "`GetTypeName` rend le {{lime:type de valeur}} d'un {{orange:attribut}}. `Set` attend une {{rose:valeur}} de ce type.",
          worked: 'valueTypeCases',
        },
        {
          title: 'Ce que le schéma apporte',
          text: "`GetAttributes` rend tous les {{orange:attributs}} d'un {{or:prim}}. Deux prims de {{violet:types}} différents n'ont pas les mêmes.",
          worked: 'schemaAttributes',
        },
      ],
      code:
        "`prim.GetAttribute(nom)` rend un objet `Usd.Attribute`, par lequel on lit et on écrit l'{{orange:attribut}}.\n\n`attribut.Get()` rend sa {{rose:valeur}} : celle du {{ciel:fichier}} s'il en écrit une, sinon le fallback du {{violet:schéma}}. `attribut.HasAuthoredValue()` dit laquelle des deux.\n\n`attribut.Set(valeur)` écrit la valeur dans le fichier. Elle doit être du {{lime:type de valeur}} de l'attribut, que rend `attribut.GetTypeName()`.\n\n`prim.GetAttributes()` rend tous les attributs du prim.\n\n`UsdGeom.Sphere(prim)` ouvre le prim avec la classe de son schéma : `GetRadiusAttr()` rend le même attribut que `GetAttribute(\"radius\")`, sans faute de frappe possible dans le nom.{{note:Les schémas de géométrie sont rangés dans le module `UsdGeom`. `prim.IsA(UsdGeom.Sphere)` dit si le prim suit ce schéma.}}",
      render:
        "La vue 3D suit les {{orange:attributs}} : le rayon et la couleur de `Ball`, la visibilité de `Crate`. Touche un {{or:prim}} pour lire ses attributs, et d'où vient chaque {{rose:valeur}}.{{note:Simplification provisoire : tous les prims restent à l'origine, faute de transformations.}}",
      backstage:
        "Le {{ciel:fichier .usda}} ne contient que les valeurs écrites par `Set`. Change une valeur ou supprime sa ligne : le tableau dit si chaque {{rose:valeur}} vient du fichier ou du fallback du {{violet:schéma}}.",
      params: {
        radius: 'Rayon de Ball',
        color: 'Couleur de Ball',
        'color.red': 'rouge',
        'color.green': 'vert',
        'color.blue': 'bleu',
        crateVisibility: 'Visibilité de Crate',
      },
    },
    en: {
      title: 'Attributes and value types',
      ideas: [
        '**A prim carries {{terme:attributes}}.**\n\nAn {{orange:attribute}} has a name and a {{rose:value}}: the `radius` of a `Sphere`, its display colour, its visibility. These are the rows of the Scene Graph Details panel in Solaris.',
        '**Every attribute has a {{terme:value type}}.**\n\nThe {{lime:value type}} says what the attribute accepts: a number (`double`), a keyword (`token`), a colour (`color3f`). Followed by `[]`, it means an array of such values.',
        "**The prim's {{violet:type}} is the name of a {{terme:schema}}.**\n\nThe {{violet:schema}} is what brings the attributes, each with a default value, the {{terme:fallback}}. As long as the {{ciel:file}} writes nothing for an attribute, the fallback is what gets read.",
      ],
      cases: [
        {
          title: 'Read an attribute the file does not write',
          text: '`Get` returns the {{rose:value}} of an {{orange:attribute}}. The {{ciel:file}} writes nothing for `radius`: the value read is the fallback of the `Sphere` {{violet:schema}}.',
          worked: 'readFallback',
        },
        {
          title: 'Write a value',
          text: '`Set` writes the {{rose:value}} into the {{ciel:file}}. When read, it comes before the fallback.',
          worked: 'writeValue',
        },
        {
          title: 'One value type per attribute',
          text: '`GetTypeName` returns the {{lime:value type}} of an {{orange:attribute}}. `Set` expects a {{rose:value}} of that type.',
          worked: 'valueTypeCases',
        },
        {
          title: 'What the schema brings',
          text: '`GetAttributes` returns every {{orange:attribute}} of a {{or:prim}}. Two prims of different {{violet:types}} do not have the same ones.',
          worked: 'schemaAttributes',
        },
      ],
      code:
        '`prim.GetAttribute(name)` returns a `Usd.Attribute` object, used to read and write the {{orange:attribute}}.\n\n`attribute.Get()` returns its {{rose:value}}: the one in the {{ciel:file}} if it writes one, otherwise the fallback of the {{violet:schema}}. `attribute.HasAuthoredValue()` says which of the two.\n\n`attribute.Set(value)` writes the value into the file. It must be of the attribute\'s {{lime:value type}}, which `attribute.GetTypeName()` returns.\n\n`prim.GetAttributes()` returns every attribute of the prim.\n\n`UsdGeom.Sphere(prim)` opens the prim with the class of its schema: `GetRadiusAttr()` returns the same attribute as `GetAttribute("radius")`, with no room for a typo in the name.{{note:Geometry schemas live in the `UsdGeom` module. `prim.IsA(UsdGeom.Sphere)` says whether the prim follows that schema.}}',
      render:
        'The 3D view follows the {{orange:attributes}}: the radius and colour of `Ball`, the visibility of `Crate`. Tap a {{or:prim}} to read its attributes, and where each {{rose:value}} comes from.{{note:Provisional simplification: every prim stays at the origin, for lack of transforms.}}',
      backstage:
        'The {{ciel:.usda file}} only holds the values written by `Set`. Change a value or delete its line: the table says whether each {{rose:value}} comes from the file or from the fallback of the {{violet:schema}}.',
      params: {
        radius: 'Radius of Ball',
        color: 'Colour of Ball',
        'color.red': 'red',
        'color.green': 'green',
        'color.blue': 'blue',
        crateVisibility: 'Visibility of Crate',
      },
    },
  },
};

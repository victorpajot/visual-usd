import { getAttributes, setAttribute } from '../../engine/attributes';
import type { Stage } from '../../engine/stage';
import type { Value } from '../../engine/values';
import { defaultValues, type LessonModule, type ParamValues } from '../types';
import { lesson as stageLesson } from '../01-stage';
import source from '../../../python/lecons/02_attributes.py?raw';

export const SET = '/Set';
export const BALL = '/Set/Props/Ball';
export const CRATE = '/Set/Props/Crate';
export const POLE = '/Set/Pole';

/** Les couleurs proposées pour `primvars:displayColor` : rouge, vert, bleu. */
export const DISPLAY_COLORS: Record<string, [number, number, number]> = {
  red: [1, 0, 0],
  green: [0, 1, 0],
  blue: [0, 0, 1],
};

/**
 * Les appels à `Set` de la leçon, dans l'ordre du script : [path du prim, attribut, valeur].
 * Le premier est celui que les cas pratiques suivent pas à pas ; les deux derniers finissent le poteau.
 */
export function writes(values: ParamValues): [string, string, Value][] {
  return [
    [CRATE, 'size', Number(values.size)],
    [BALL, 'primvars:displayColor', [DISPLAY_COLORS[String(values.color)]]],
    [POLE, 'axis', String(values.axis)],
    [POLE, 'height', 4],
    [POLE, 'radius', 0.25],
  ];
}
export const WRITES = 5;

/** Le stage que le script ouvre : `shot.usda`, tel que la leçon 1 l'a laissé. */
export function startStage(): Stage {
  return stageLesson.stage(defaultValues(stageLesson));
}

/** Le stage après les `count` premiers appels à `Set` (0 : le fichier de la leçon 1). Les cas pratiques les rejouent un par un. */
export function stageAfter(values: ParamValues, count: number): Stage {
  const stage = startStage();
  for (const [path, name, value] of writes(values).slice(0, count)) setAttribute(stage.getPrimAtPath(path)!, name, value);
  return stage;
}

export const lesson: LessonModule = {
  id: 'attributes',
  order: 2,
  params: [
    // Dans le Rendu, les valeurs se changent dans le tableau des attributs : pas de réglages en double.
    { id: 'size', kind: 'range', min: 1, max: 4, step: 1, default: 3, tabs: ['practice', 'backstage'] },
    { id: 'color', kind: 'choice', options: ['red', 'green', 'blue'], default: 'red', tabs: ['practice', 'backstage'] },
    { id: 'axis', kind: 'choice', options: ['X', 'Y', 'Z'], default: 'Y', tabs: ['practice', 'backstage'] },
  ],
  start: startStage,
  stage: (values) => stageAfter(values, WRITES),
  // Le script range dans `results` les attributs de Crate : [nom, type de valeur, valeur, écrite dans le fichier].
  results: (stage) => getAttributes(stage.getPrimAtPath(CRATE)!).map((a) => [a.name, a.typeName, a.value, a.authored]),
  showAttributes: true,
  focusPrim: CRATE,
  ideaFigures: ['primAttributes', 'valueTypes', 'schemaFallback'],
  ideaCaptures: [
    {
      src: '/captures/attributes-properties.png',
      width: 860,
      height: 454,
      caption: {
        fr: "Le {{or:prim}} `Ball` sélectionné dans usdview : une ligne par {{orange:attribut}}, son nom puis sa {{rose:valeur}}.{{note:La ligne `proxyPrim`, marquée R, n'est pas un attribut : c'est une relationship, un lien vers un autre prim. Devant la couleur, usdview écrit `float3[1]` : la forme de la valeur, un tableau d'un triplet de nombres. Le type de valeur de l'attribut, `color3f[]`, se lit dans l'onglet Meta Data.}}",
        en: 'The {{or:prim}} `Ball` selected in usdview: one row per {{orange:attribute}}, its name then its {{rose:value}}.{{note:The `proxyPrim` row, marked R, is not an attribute: it is a relationship, a link to another prim. Before the colour, usdview writes `float3[1]`: the shape of the value, an array of one triplet of numbers. The value type of the attribute, `color3f[]`, is shown in the Meta Data tab.}}',
      },
    },
    null,
    {
      src: '/captures/attributes-authored-fallback.png',
      width: 860,
      height: 120,
      caption: {
        fr: 'Le {{or:prim}} `Crate` dans usdview : en bleu la {{rose:valeur}} que le {{ciel:fichier}} contient, en orange les fallbacks du {{violet:schéma}}.',
        en: 'The {{or:prim}} `Crate` in usdview: in blue the {{rose:value}} that the {{ciel:file}} holds, in orange the fallbacks of the {{violet:schema}}.',
      },
    },
  ],
  python: { source, file: 'python/lecons/02_attributes.py' },
  lexicon: ['attribute', 'valueType', 'token', 'schema', 'fallback', 'authored'],
  reference: { label: 'OpenUSD Glossary', url: 'https://openusd.org/release/glossary.html#usdglossary-attribute' },
  texts: {
    fr: {
      title: 'Attributs et types de valeurs',
      ideas: [
        "**Un prim porte des {{terme:attributs}}.**\n\nUn {{orange:attribut}} a un nom et une {{rose:valeur}} : le `radius` d'une `Sphere`, sa couleur d'affichage, sa visibilité. Ce sont les lignes que usdview affiche sous son arbre, pour le prim sélectionné.",
        "**Chaque attribut a un {{terme:type de valeur}}.**\n\nLe {{lime:type de valeur}} dit ce que l'attribut accepte : un nombre (`double`), un mot-clé (`token`), une couleur (`color3f`). Suivi de `[]`, il désigne un tableau de ces valeurs.",
        "**Le {{violet:type}} du prim est le nom d'un {{terme:schéma}}.**\n\nC'est le {{violet:schéma}} qui apporte les attributs, chacun avec une valeur de repli, le {{terme:fallback}}. Tant que le {{ciel:fichier}} n'écrit rien pour un attribut, c'est le fallback qui est lu.",
      ],
      cases: [
        {
          title: "Lire un attribut que le fichier n'écrit pas",
          text: "`Get` rend la {{rose:valeur}} d'un {{orange:attribut}}. Le {{ciel:fichier}} n'écrit rien pour `size` : la valeur lue est le fallback du {{violet:schéma}} `Cube`.",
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
          text: "`GetAttributes` rend tous les {{orange:attributs}} d'un {{or:prim}}. Deux prims de {{violet:types}} différents n'ont pas les mêmes. Touche un nom pour lire ce que fait l'attribut.",
          worked: 'schemaAttributes',
        },
      ],
      code:
        "`Usd.Stage.Open(\"shot.usda\")` rend le {{turquoise:stage}} du {{ciel:fichier}} que la leçon précédente a écrit.\n\n`stage.GetPrimAtPath(path)` rend le {{or:prim}} qui se trouve à ce {{vert:path}} du {{turquoise:stage}}.\n\n`prim.GetAttribute(nom)` rend un objet `Usd.Attribute`, par lequel on lit et on écrit l'{{orange:attribut}}.\n\n`attribut.Get()` rend sa {{rose:valeur}} : celle du {{ciel:fichier}} s'il en écrit une, sinon le fallback du {{violet:schéma}}. `attribut.HasAuthoredValue()` dit laquelle des deux.\n\n`attribut.Set(valeur)` écrit la valeur dans le fichier. Elle doit être du {{lime:type de valeur}} de l'attribut, que rend `attribut.GetTypeName()`.\n\n`prim.GetAttributes()` rend tous les attributs du prim.\n\n`stage.Save()` écrit ces valeurs dans `shot.usda`.",
      render:
        "Touche un {{or:prim}} dans l'arbre, puis change une {{rose:valeur}} dans le tableau : c'est un `Set`, et la vue 3D suit. `Clear()` retire la valeur du {{ciel:fichier}} : le fallback revient. Touche le nom d'un {{orange:attribut}} pour lire ce qu'il fait.{{note:Simplification provisoire : tous les prims restent à l'origine, faute de transformations.}}",
      backstage:
        "Le {{ciel:fichier .usda}} ne contient que les valeurs écrites par `Set`. Change une valeur ou supprime sa ligne : le tableau dit si chaque {{rose:valeur}} vient du fichier ou du fallback du {{violet:schéma}}.",
      params: {
        size: 'Taille de Crate',
        color: 'Couleur de Ball',
        'color.red': 'rouge',
        'color.green': 'vert',
        'color.blue': 'bleu',
        axis: 'Axe de Pole',
      },
    },
    en: {
      title: 'Attributes and value types',
      ideas: [
        '**A prim carries {{terme:attributes}}.**\n\nAn {{orange:attribute}} has a name and a {{rose:value}}: the `radius` of a `Sphere`, its display colour, its visibility. These are the rows usdview shows below its tree, for the selected prim.',
        '**Every attribute has a {{terme:value type}}.**\n\nThe {{lime:value type}} says what the attribute accepts: a number (`double`), a keyword (`token`), a colour (`color3f`). Followed by `[]`, it means an array of such values.',
        "**The prim's {{violet:type}} is the name of a {{terme:schema}}.**\n\nThe {{violet:schema}} is what brings the attributes, each with a default value, the {{terme:fallback}}. As long as the {{ciel:file}} writes nothing for an attribute, the fallback is what gets read.",
      ],
      cases: [
        {
          title: 'Read an attribute the file does not write',
          text: '`Get` returns the {{rose:value}} of an {{orange:attribute}}. The {{ciel:file}} writes nothing for `size`: the value read is the fallback of the `Cube` {{violet:schema}}.',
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
          text: '`GetAttributes` returns every {{orange:attribute}} of a {{or:prim}}. Two prims of different {{violet:types}} do not have the same ones. Tap a name to read what the attribute does.',
          worked: 'schemaAttributes',
        },
      ],
      code:
        '`Usd.Stage.Open("shot.usda")` returns the {{turquoise:stage}} of the {{ciel:file}} that the previous lesson wrote.\n\n`stage.GetPrimAtPath(path)` returns the {{or:prim}} found at that {{vert:path}} on the {{turquoise:stage}}.\n\n`prim.GetAttribute(name)` returns a `Usd.Attribute` object, used to read and write the {{orange:attribute}}.\n\n`attribute.Get()` returns its {{rose:value}}: the one in the {{ciel:file}} if it writes one, otherwise the fallback of the {{violet:schema}}. `attribute.HasAuthoredValue()` says which of the two.\n\n`attribute.Set(value)` writes the value into the file. It must be of the attribute\'s {{lime:value type}}, which `attribute.GetTypeName()` returns.\n\n`prim.GetAttributes()` returns every attribute of the prim.\n\n`stage.Save()` writes these values to `shot.usda`.',
      render:
        'Tap a {{or:prim}} in the tree, then change a {{rose:value}} in the table: that is a `Set`, and the 3D view follows. `Clear()` removes the value from the {{ciel:file}}: the fallback comes back. Tap the name of an {{orange:attribute}} to read what it does.{{note:Provisional simplification: every prim stays at the origin, for lack of transforms.}}',
      backstage:
        'The {{ciel:.usda file}} only holds the values written by `Set`. Change a value or delete its line: the table says whether each {{rose:value}} comes from the file or from the fallback of the {{violet:schema}}.',
      params: {
        size: 'Size of Crate',
        color: 'Colour of Ball',
        'color.red': 'red',
        'color.green': 'green',
        'color.blue': 'blue',
        axis: 'Axis of Pole',
      },
    },
  },
};

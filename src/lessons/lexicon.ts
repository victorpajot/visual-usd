/**
 * Le lexique du parcours, déclaré une seule fois (FR / EN). La page /<langue>/lexique le présente en
 * entier ; une leçon cite ses entrées par id (`LessonModule.lexicon`) et n'en répète pas la définition.
 *
 * Ajouter un mot = ajouter une entrée ici. `color` est la couleur de la notion, la même partout.
 */
import type { Locale } from './types';

export interface LexiconText {
  /** Le mot, tel qu'on l'emploie (les termes USD restent en anglais dans les deux langues). */
  term: string;
  /** Sa définition, en une phrase. */
  what: string;
  /** Où on le rencontre en production. */
  prod: string;
}

export interface LexiconEntry {
  id: string;
  /** La couleur de la notion dans les textes et les schémas ; absente si le mot n'en a pas. */
  color?: 'or' | 'ciel' | 'turquoise' | 'vert' | 'violet' | 'orange' | 'rose' | 'lime';
  /** Ce qui lui correspond dans l'API Python ; absent si le mot n'est pas une notion de l'API. */
  api?: string;
  texts: Record<Locale, LexiconText>;
}

export const lexicon: LexiconEntry[] = [
  {
    id: 'stage',
    color: 'turquoise',
    api: 'Usd.Stage',
    texts: {
      fr: {
        term: 'stage',
        what: "La scène telle qu'un logiciel la présente, construite à partir d'un ou de plusieurs fichiers USD.",
        prod: "Dans Solaris, chaque node LOP produit un stage. usdview en ouvre un par fichier.",
      },
      en: {
        term: 'stage',
        what: 'The scene as an application presents it, built from one or several USD files.',
        prod: 'In Solaris, every LOP node outputs a stage. usdview opens one per file.',
      },
    },
  },
  {
    id: 'prim',
    color: 'or',
    api: 'Usd.Prim',
    texts: {
      fr: {
        term: 'prim',
        what: 'Un élément du stage : il a un nom, un type, et il peut contenir d\'autres prims.',
        prod: 'Une ligne du Scene Graph Tree de Solaris, ou de l\'arbre de usdview.',
      },
      en: {
        term: 'prim',
        what: 'An element of the stage: it has a name, a type, and it can hold other prims.',
        prod: 'One row of the Scene Graph Tree in Solaris, or of the usdview tree.',
      },
    },
  },
  {
    id: 'path',
    color: 'vert',
    api: 'prim.GetPath() → Sdf.Path',
    texts: {
      fr: {
        term: 'path',
        what: "L'adresse d'un prim dans l'arbre, du root jusqu'à lui : `/Set/Ball`. Elle est unique dans le stage.",
        prod: 'Même rôle que le chemin DAG `|Set|Ball` de Maya.',
      },
      en: {
        term: 'path',
        what: 'The address of a prim in the tree, from the root down to it: `/Set/Ball`. It is unique on the stage.',
        prod: 'Same role as the DAG path `|Set|Ball` in Maya.',
      },
    },
  },
  {
    id: 'type',
    color: 'violet',
    api: 'prim.GetTypeName()',
    texts: {
      fr: {
        term: 'type',
        what: "Ce que le prim est : `Xform`, `Sphere`, `Mesh`… C'est le nom d'un schéma. Un prim peut aussi ne pas avoir de type.",
        prod: '`Xform` correspond au node transform de Maya, `Mesh` à sa shape mesh.',
      },
      en: {
        term: 'type',
        what: 'What the prim is: `Xform`, `Sphere`, `Mesh`… It is the name of a schema. A prim can also have no type.',
        prod: '`Xform` matches the Maya transform node, `Mesh` its mesh shape.',
      },
    },
  },
  {
    id: 'usda',
    color: 'ciel',
    api: 'stage.GetRootLayer().ExportToString()',
    texts: {
      fr: {
        term: '.usda',
        what: "Le format texte d'USD, lisible dans un éditeur. `.usdc` est son équivalent binaire, et un `.usd` peut être l'un ou l'autre.",
        prod: 'La commande `usdcat fichier.usd` affiche n\'importe quel fichier USD sous cette forme.',
      },
      en: {
        term: '.usda',
        what: "USD's text format, readable in an editor. `.usdc` is its binary equivalent, and a `.usd` can be either.",
        prod: 'The command `usdcat file.usd` prints any USD file in this form.',
      },
    },
  },
  {
    id: 'usdview',
    texts: {
      fr: {
        term: 'usdview',
        what: "Le visualiseur livré avec OpenUSD. Il ouvre un fichier USD et montre son stage : l'arbre des prims, la vue 3D, et les propriétés du prim sélectionné.",
        prod: 'Houdini le fournit dans ses outils en ligne de commande : `usdview fichier.usd`.',
      },
      en: {
        term: 'usdview',
        what: 'The viewer that ships with OpenUSD. It opens a USD file and shows its stage: the prim tree, the 3D view, and the properties of the selected prim.',
        prod: 'Houdini ships it among its command-line tools: `usdview file.usd`.',
      },
    },
  },
  {
    id: 'attribute',
    color: 'orange',
    api: 'prim.GetAttribute("radius") → Usd.Attribute',
    texts: {
      fr: {
        term: 'attribut',
        what: "Une donnée portée par un prim : un nom, un type de valeur et une valeur. `radius` sur une `Sphere`.",
        prod: 'Une ligne de la liste des propriétés de usdview, ou du panneau Scene Graph Details de Solaris. Même rôle qu\'un attribut de node dans Maya.',
      },
      en: {
        term: 'attribute',
        what: 'A piece of data carried by a prim: a name, a value type and a value. `radius` on a `Sphere`.',
        prod: 'One row of the property list in usdview, or of the Scene Graph Details panel in Solaris. Same role as a node attribute in Maya.',
      },
    },
  },
  {
    id: 'valueType',
    color: 'lime',
    api: 'attribut.GetTypeName()',
    texts: {
      fr: {
        term: 'type de valeur',
        what: "Ce qu'un attribut accepte comme valeur : `double`, `token`, `color3f`… Suivi de `[]`, c'est un tableau.",
        prod: 'Même rôle que le type d\'un attribut Maya (`double`, `float3`, `enum`). Le fichier .usda l\'écrit devant le nom de l\'attribut.',
      },
      en: {
        term: 'value type',
        what: 'What an attribute accepts as a value: `double`, `token`, `color3f`… Followed by `[]`, it is an array.',
        prod: 'Same role as the type of a Maya attribute (`double`, `float3`, `enum`). The .usda file writes it before the attribute name.',
      },
    },
  },
  {
    id: 'token',
    api: 'attribut.Set("invisible")',
    texts: {
      fr: {
        term: 'token',
        what: "Un type de valeur : un mot-clé. Le schéma annonce souvent ceux qu'il attend, comme `inherited` et `invisible` pour `visibility`.",
        prod: 'Quand le schéma annonce une liste de mots, le token joue le rôle d\'un attribut enum de Maya ou d\'un menu de paramètre Houdini.',
      },
      en: {
        term: 'token',
        what: 'A value type: a keyword. The schema often announces the ones it expects, such as `inherited` and `invisible` for `visibility`.',
        prod: 'When the schema announces a list of words, the token plays the role of a Maya enum attribute or a Houdini parameter menu.',
      },
    },
  },
  {
    id: 'schema',
    color: 'violet',
    api: 'UsdGeom.Sphere(prim), prim.IsA(UsdGeom.Sphere)',
    texts: {
      fr: {
        term: 'schéma',
        what: "La définition d'un type de prim : la liste de ses attributs, avec leur type de valeur et leur fallback. Le type `Sphere` nomme le schéma `Sphere`.",
        prod: '`UsdGeom` rassemble les schémas de géométrie, `UsdLux` ceux des lumières, `UsdShade` ceux des materials.',
      },
      en: {
        term: 'schema',
        what: 'The definition of a prim type: the list of its attributes, with their value type and fallback. The type `Sphere` names the `Sphere` schema.',
        prod: '`UsdGeom` gathers the geometry schemas, `UsdLux` the light schemas, `UsdShade` the material schemas.',
      },
    },
  },
  {
    id: 'fallback',
    api: 'attribut.Get()',
    texts: {
      fr: {
        term: 'fallback',
        what: "La valeur de repli qu'un schéma donne à un attribut : celle qu'on lit tant qu'aucun fichier n'en écrit une.",
        prod: 'Même rôle que la valeur par défaut d\'un paramètre Houdini ou d\'un attribut Maya. Un fallback n\'apparaît dans aucun fichier ; usdview l\'écrit en orange.',
      },
      en: {
        term: 'fallback',
        what: 'The default value a schema gives an attribute: the one read as long as no file writes one.',
        prod: 'Same role as the default value of a Houdini parameter or a Maya attribute. A fallback appears in no file; usdview writes it in orange.',
      },
    },
  },
  {
    id: 'authored',
    color: 'ciel',
    api: 'attribut.HasAuthoredValue()',
    texts: {
      fr: {
        term: 'valeur écrite (authored)',
        what: "Une valeur qu'un fichier contient, par opposition au fallback du schéma. `Set` en écrit une.",
        prod: 'usdview l\'écrit en bleu. `usdcat fichier.usd` ne montre que les valeurs écrites.',
      },
      en: {
        term: 'authored value',
        what: 'A value that a file holds, as opposed to the fallback of the schema. `Set` writes one.',
        prod: 'usdview writes it in blue. `usdcat file.usd` only shows authored values.',
      },
    },
  },
  {
    id: 'propertyPath',
    color: 'vert',
    api: 'path.AppendProperty(nom) · stage.GetAttributeAtPath(path)',
    texts: {
      fr: {
        term: "path d'attribut",
        what: "Le path d'un prim, un point, puis le nom d'un de ses attributs : `/Set/Props/Ball.radius`. USD dit « property path ».",
        prod: "C'est ainsi que les messages d'erreur de USD nomment un attribut : `</Set/Props/Ball.radius>`.",
      },
      en: {
        term: 'attribute path',
        what: 'The path of a prim, a dot, then the name of one of its attributes: `/Set/Props/Ball.radius`. USD calls it a "property path".',
        prod: 'This is how USD error messages name an attribute: `</Set/Props/Ball.radius>`.',
      },
    },
  },
  {
    id: 'parent',
    api: 'prim.GetParent()',
    texts: {
      fr: {
        term: 'parent',
        what: 'Le prim qui en contient directement un autre. Chaque prim a un seul parent ; celui des prims les plus hauts est le root du stage, de path `/`.',
        prod: "Le parent d'un node dans l'Outliner de Maya.",
      },
      en: {
        term: 'parent',
        what: 'The prim that directly contains another one. Every prim has a single parent; for the topmost prims it is the root of the stage, of path `/`.',
        prod: 'The parent of a node in the Maya Outliner.',
      },
    },
  },
  {
    id: 'children',
    api: 'prim.GetChildren()',
    texts: {
      fr: {
        term: 'enfants',
        what: 'Les prims placés directement sous un prim. Leurs noms sont tous différents.',
        prod: "Les lignes en retrait d'un cran sous un prim, dans l'arbre de usdview.",
      },
      en: {
        term: 'children',
        what: 'The prims placed directly under a prim. Their names are all different.',
        prod: 'The rows indented one step under a prim, in the usdview tree.',
      },
    },
  },
  {
    id: 'descendants',
    api: 'Usd.PrimRange(prim)',
    texts: {
      fr: {
        term: 'descendants',
        what: "Tous les prims placés sous un prim, à n'importe quelle profondeur : ses enfants, leurs enfants, et ainsi de suite.",
        prod: 'Rendre un groupe invisible cache tous ses descendants.',
      },
      en: {
        term: 'descendants',
        what: 'All the prims placed under a prim, at any depth: its children, their children, and so on.',
        prod: 'Making a group invisible hides all of its descendants.',
      },
    },
  },
  {
    id: 'xformOp',
    color: 'orange',
    api: 'UsdGeom.Xformable(prim).AddTranslateOp()',
    texts: {
      fr: {
        term: 'xformOp',
        what: "Un attribut qui porte une opération de transformation. Son nom dit laquelle : une translation (`xformOp:translate`, `translateX`…), une rotation (`rotateX`, `rotateXYZ` et ses autres ordres, `orient`), une échelle (`scale`, `scaleX`…) ou une matrice entière (`transform`).",
        prod: "Les lignes `xformOp:…` d'un prim, dans les propriétés de usdview.",
      },
      en: {
        term: 'xformOp',
        what: 'An attribute that holds one transform operation. Its name says which: a translation (`xformOp:translate`, `translateX`…), a rotation (`rotateX`, `rotateXYZ` and its other orders, `orient`), a scale (`scale`, `scaleX`…) or a whole matrix (`transform`).',
        prod: 'The `xformOp:…` rows of a prim, in the usdview properties.',
      },
    },
  },
  {
    id: 'xformOpOrder',
    color: 'orange',
    api: 'UsdGeom.Xformable(prim).GetOrderedXformOps()',
    texts: {
      fr: {
        term: 'xformOpOrder',
        what: "L'attribut qui liste les xformOps à appliquer, dans l'ordre. Un op écrit sur le prim mais absent de la liste est ignoré.",
        prod: "`UsdGeom.XformCommonAPI` lit et écrit une liste fixe (translate, pivot, rotate, scale), pensée pour l'échange entre logiciels.",
      },
      en: {
        term: 'xformOpOrder',
        what: 'The attribute that lists the xformOps to apply, in order. An op written on the prim but missing from the list is ignored.',
        prod: '`UsdGeom.XformCommonAPI` reads and writes a fixed list (translate, pivot, rotate, scale), meant for interchange between applications.',
      },
    },
  },
  {
    id: 'localTransform',
    api: 'UsdGeom.Xformable(prim).GetLocalTransformation()',
    texts: {
      fr: {
        term: 'transformation locale',
        what: 'La transformation que le prim écrit lui-même, par rapport au repère de son parent : ses xformOps, réunis en une matrice.',
        prod: 'Les valeurs translate, rotate et scale de la Channel Box de Maya sont locales, elles aussi.',
      },
      en: {
        term: 'local transform',
        what: 'The transform the prim writes itself, relative to the frame of its parent: its xformOps, gathered into one matrix.',
        prod: 'The translate, rotate and scale values of the Maya Channel Box are local as well.',
      },
    },
  },
  {
    id: 'worldTransform',
    api: 'UsdGeom.Xformable(prim).ComputeLocalToWorldTransform(time)',
    texts: {
      fr: {
        term: 'transformation monde',
        what: 'La place du prim dans le monde : sa transformation locale, puis celles de tous ses ancêtres. Aucun fichier ne l\'écrit, elle se calcule.',
        prod: 'La ligne « Local to World Xform » des propriétés de usdview.',
      },
      en: {
        term: 'world transform',
        what: 'The place of the prim in the world: its local transform, then those of all its ancestors. No file writes it, it is computed.',
        prod: 'The “Local to World Xform” row of the usdview properties.',
      },
    },
  },
];

export function findEntry(id: string): LexiconEntry | undefined {
  return lexicon.find((e) => e.id === id);
}

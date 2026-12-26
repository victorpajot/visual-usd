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
  /** Une liste de référence montrée sous la définition (la même que la leçon garde repliée dans son Idée). */
  reference?: 'xformOpTypes';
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
    api: 'attribute.GetTypeName()',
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
    api: 'attribute.Set("invisible")',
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
    api: 'attribute.Get()',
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
    api: 'attribute.HasAuthoredValue()',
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
    api: 'path.AppendProperty(name) · stage.GetAttributeAtPath(path)',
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
    id: 'schemaClass',
    color: 'violet',
    api: "UsdGeom.Cube(prim)",
    texts: {
      fr: {
        term: "classe de schéma",
        what: "La classe Python d'un schéma, rangée dans un module de la librairie : `UsdGeom.Cube`. `Classe(prim)` construit un objet qui pointe vers le prim et porte les fonctions du schéma. Rien n'est écrit dans le fichier.",
        prod: "`UsdGeom` porte les classes de géométrie, `UsdLux` celles des lights, `UsdShade` celles des materials.",
      },
      en: {
        term: "schema class",
        what: "The Python class of a schema, kept in a module of the library: `UsdGeom.Cube`. `Class(prim)` builds an object that points to the prim and carries the functions of the schema. Nothing is written to the file.",
        prod: "`UsdGeom` holds the geometry classes, `UsdLux` those of lights, `UsdShade` those of materials.",
      },
    },
  },
  {
    id: 'isA',
    api: "prim.IsA(UsdGeom.Xformable)",
    texts: {
      fr: {
        term: "IsA",
        what: "La question posée à un prim : ton type est-il cette classe, ou en hérite-t-il ? Les schémas forment un arbre : une `Sphere` est aussi un `Gprim`, un `Boundable`, un `Xformable`, un `Imageable`.",
        prod: "Trier les prims d'un stage : tout ce qui se transforme avec `Xformable`, toute la géométrie avec `Gprim`.",
      },
      en: {
        term: "IsA",
        what: "The question asked of a prim: is your type this class, or does it inherit from it? Schemas form a tree: a `Sphere` is also a `Gprim`, a `Boundable`, an `Xformable`, an `Imageable`.",
        prod: "Sorting the prims of a stage: everything that can be transformed with `Xformable`, all geometry with `Gprim`.",
      },
    },
  },
  {
    id: 'typed',
    color: 'violet',
    api: "Usd.Typed",
    texts: {
      fr: {
        term: "Typed",
        what: "La classe de base de tous les schémas qui donnent un type à un prim. Elle n'apporte aucun attribut.",
        prod: "`prim.IsA(Usd.Typed)` est vrai pour tout prim dont le type est connu.",
      },
      en: {
        term: "Typed",
        what: "The base class of every schema that gives a prim its type. It brings no attribute.",
        prod: "`prim.IsA(Usd.Typed)` is true for any prim whose type is known.",
      },
    },
  },
  {
    id: 'imageable',
    color: 'violet',
    api: "UsdGeom.Imageable(prim)",
    texts: {
      fr: {
        term: "Imageable",
        what: "La classe de base de tout ce qui peut se dessiner ou se rendre. Elle apporte `visibility` et `purpose`.",
        prod: "`UsdGeom.Imageable(prim).ComputeVisibility()` rend la visibilité d'un prim, ancêtres compris.",
      },
      en: {
        term: "Imageable",
        what: "The base class of everything that can be drawn or rendered. It brings `visibility` and `purpose`.",
        prod: "`UsdGeom.Imageable(prim).ComputeVisibility()` returns the visibility of a prim, ancestors included.",
      },
    },
  },
  {
    id: 'primvar',
    color: 'orange',
    api: 'UsdGeom.PrimvarsAPI(prim).CreatePrimvar(name, type)',
    texts: {
      fr: {
        term: 'primvar',
        what: "Un attribut du namespace `primvars:`, que le moteur de rendu transmet aux shaders : une couleur, des UV, une valeur au nom libre. Un primvar `constant` vaut aussi pour les descendants du prim.",
        prod: "`primvars:displayColor` est la couleur d'affichage ; `primvars:st`, les UV d'un mesh.",
      },
      en: {
        term: 'primvar',
        what: 'An attribute of the `primvars:` namespace, which the renderer passes to the shaders: a colour, UVs, a value with a free name. A `constant` primvar also holds for the descendants of the prim.',
        prod: '`primvars:displayColor` is the display colour; `primvars:st`, the UVs of a mesh.',
      },
    },
  },
  {
    id: 'primvarInterpolation',
    api: 'primvar.GetInterpolation()',
    texts: {
      fr: {
        term: "interpolation d'un primvar",
        what: "Une métadonnée du primvar qui dit combien de valeurs il porte et où elles se posent : `constant` (une pour le prim), `uniform` (une par face), `vertex` (une par point), `faceVarying` (une par coin de face).",
        prod: "Les UV sont `faceVarying` : deux faces voisines peuvent avoir des valeurs différentes au même point, c'est une couture. `varying` se compte comme `vertex` sur un mesh.",
      },
      en: {
        term: 'primvar interpolation',
        what: 'A metadata of the primvar that states how many values it holds and where they sit: `constant` (one for the prim), `uniform` (one per face), `vertex` (one per point), `faceVarying` (one per face corner).',
        prod: 'UVs are `faceVarying`: two neighbouring faces can have different values at the same point, which is a seam. `varying` is counted like `vertex` on a mesh.',
      },
    },
  },
  {
    id: 'mesh',
    color: 'violet',
    api: 'UsdGeom.Mesh.Define(stage, path)',
    texts: {
      fr: {
        term: 'Mesh',
        what: "Le schéma d'une géométrie faite de points et de faces : `points`, `faceVertexCounts` (le nombre de coins de chaque face) et `faceVertexIndices` (le point de chaque coin).",
        prod: "`subdivisionScheme` dit s'il est subdivisé au rendu : `catmullClark` par défaut, `none` pour un mesh polygonal.",
      },
      en: {
        term: 'Mesh',
        what: 'The schema of a geometry made of points and faces: `points`, `faceVertexCounts` (the number of corners of each face) and `faceVertexIndices` (the point of each corner).',
        prod: '`subdivisionScheme` states whether it is subdivided at render time: `catmullClark` by default, `none` for a polygonal mesh.',
      },
    },
  },
  {
    id: 'instance',
    color: 'or',
    api: 'prim.SetInstanceable(True)',
    texts: {
      fr: {
        term: 'instance',
        what: "Un prim qui porte `instanceable = true` et un arc de composition. Ses descendants ne sont pas composés pour lui : il les lit dans un prototype, partagé avec les instances faites des mêmes arcs.",
        prod: "Les assets d'un décor posés en nombre : chaque instance garde sa position et sa visibility, la géométrie est composée une fois.",
      },
      en: {
        term: 'instance',
        what: 'A prim that holds `instanceable = true` and a composition arc. Its descendants are not composed for it: it reads them in a prototype, shared with the instances made of the same arcs.',
        prod: 'The assets of a set placed in numbers: each instance keeps its position and its visibility, the geometry is composed once.',
      },
    },
  },
  {
    id: 'prototype',
    color: 'or',
    api: 'stage.GetPrototypes()',
    texts: {
      fr: {
        term: 'prototype',
        what: "Les descendants que plusieurs instances partagent, composés une seule fois. Le stage le range sous le root, sous un nom comme `/__Prototype_1`, qui peut changer d'une ouverture à l'autre.",
        prod: "`prim.GetPrototype()` rend le prototype d'une instance. Dans usdview : le menu Show, option Prototype Prims.",
      },
      en: {
        term: 'prototype',
        what: 'The descendants that several instances share, composed once. The stage stores it under the root, under a name like `/__Prototype_1`, which can change from one opening to the next.',
        prod: '`prim.GetPrototype()` returns the prototype of an instance. In usdview: the Show menu, option Prototype Prims.',
      },
    },
  },
  {
    id: 'instanceProxy',
    color: 'or',
    api: 'prim.IsInstanceProxy()',
    texts: {
      fr: {
        term: 'instance proxy',
        what: "Un descendant d'une instance, tel que le stage le rend à son path sous l'instance. Il se lit comme un prim, mais rien ne s'écrit sur lui : ses valeurs sont celles du prototype.",
        prod: "`stage.Traverse()` ne les parcourt pas ; `stage.Traverse(Usd.TraverseInstanceProxies())` les ajoute.",
      },
      en: {
        term: 'instance proxy',
        what: 'A descendant of an instance, as the stage returns it at its path under the instance. It reads like a prim, but nothing is written on it: its values are those of the prototype.',
        prod: '`stage.Traverse()` does not traverse them; `stage.Traverse(Usd.TraverseInstanceProxies())` adds them.',
      },
    },
  },
  {
    id: 'pointInstancer',
    color: 'violet',
    api: 'UsdGeom.PointInstancer.Define(stage, path)',
    texts: {
      fr: {
        term: 'PointInstancer',
        what: "Un prim qui place beaucoup de copies de ses prototypes. Chaque copie est une ligne dans ses tableaux (`protoIndices`, `positions`, `orientations`, `scales`), pas un prim : elle n'a pas de path.",
        prod: "Les cailloux, les feuilles, les débris d'une simulation : des milliers de copies dans un seul prim.",
      },
      en: {
        term: 'PointInstancer',
        what: 'A prim that places many copies of its prototypes. Each copy is a row in its arrays (`protoIndices`, `positions`, `orientations`, `scales`), not a prim: it has no path.',
        prod: 'Rocks, leaves, the debris of a simulation: thousands of copies in a single prim.',
      },
    },
  },
  {
    id: 'material',
    color: 'or',
    api: 'UsdShade.Material.Define(stage, path)',
    texts: {
      fr: {
        term: 'material',
        what: "Un prim de type Material, qui contient un réseau de shaders. Ses sorties (`outputs:surface`, `outputs:displacement`, `outputs:volume`) sont branchées sur les shaders que le moteur de rendu exécute.",
        prod: "Le look d'un asset : un material par matière, rangé avec l'asset, relié à ses géométries par des bindings.",
      },
      en: {
        term: 'material',
        what: 'A prim of type Material, which contains a network of shaders. Its outputs (`outputs:surface`, `outputs:displacement`, `outputs:volume`) are plugged into the shaders that the renderer runs.',
        prod: 'The look of an asset: one material per kind of surface, stored with the asset, tied to its geometries by bindings.',
      },
    },
  },
  {
    id: 'shader',
    color: 'or',
    api: 'UsdShade.Shader.Define(stage, path)',
    texts: {
      fr: {
        term: 'shader',
        what: "Un prim de type Shader, un nœud du réseau d'un material. `info:id` nomme le shader à exécuter ; ses réglages sont des attributs `inputs:`, ses résultats des attributs `outputs:`.",
        prod: "Une surface, une texture, un bruit : chaque nœud d'un réseau de shading est un prim Shader, branché aux autres par des connexions.",
      },
      en: {
        term: 'shader',
        what: 'A prim of type Shader, a node of the network of a material. `info:id` names the shader to run; its settings are `inputs:` attributes, its results `outputs:` attributes.',
        prod: 'A surface, a texture, a noise: each node of a shading network is a Shader prim, plugged into the others by connections.',
      },
    },
  },
  {
    id: 'binding',
    color: 'orange',
    api: 'UsdShade.MaterialBindingAPI.Apply(prim).Bind(material)',
    texts: {
      fr: {
        term: 'binding',
        what: "La relationship `material:binding`, qui relie un prim à son material. Écrite sur un parent, elle vaut pour ses descendants ; le binding le plus proche du prim décide.",
        prod: "Assigner un material à une géométrie, à un asset entier, ou à une collection de prims.",
      },
      en: {
        term: 'binding',
        what: 'The `material:binding` relationship, which ties a prim to its material. Written on a parent, it holds for its descendants; the binding closest to the prim decides.',
        prod: 'Assigning a material to a geometry, to a whole asset, or to a collection of prims.',
      },
    },
  },
  {
    id: 'light',
    color: 'or',
    api: 'UsdLux.SphereLight.Define(stage, path)',
    texts: {
      fr: {
        term: 'lampe',
        what: "Un prim qui porte l'API schema `LightAPI` : chaque type de lampe (DistantLight, SphereLight, RectLight, DomeLight) le porte d'office. Ses réglages sont des attributs `inputs:` ; ses xformOps la placent.",
        prod: "Une key, une fill, un dôme HDRI : chaque lampe du plan est un prim, rangé et surchargé comme les autres.",
      },
      en: {
        term: 'light',
        what: 'A prim that has the `LightAPI` API schema: each light type (DistantLight, SphereLight, RectLight, DomeLight) has it built in. Its settings are `inputs:` attributes; its xformOps place it.',
        prod: 'A key, a fill, an HDRI dome: each light of the shot is a prim, stored and overridden like the others.',
      },
    },
  },
  {
    id: 'lightLinking',
    color: 'violet',
    api: 'UsdLux.LightAPI(prim).GetLightLinkCollectionAPI()',
    texts: {
      fr: {
        term: 'light linking',
        what: "La collection `lightLink` d'une lampe : ce qu'elle éclaire. Tant que rien n'est écrit, elle contient tout le stage ; `excludes` en retire des prims. La collection `shadowLink` fait de même pour les ombres.",
        prod: "Une rim qui n'éclaire que le personnage, une fill qui ignore le décor.",
      },
      en: {
        term: 'light linking',
        what: 'The `lightLink` collection of a light: what it illuminates. As long as nothing is written, it contains the whole stage; `excludes` removes prims from it. The `shadowLink` collection does the same for shadows.',
        prod: 'A rim that only lights the character, a fill that ignores the set.',
      },
    },
  },
  {
    id: 'renderSettings',
    color: 'or',
    api: 'UsdRender.Settings.Define(stage, path)',
    texts: {
      fr: {
        term: 'RenderSettings',
        what: "Un prim qui décrit un rendu : sa caméra (relationship `camera`), sa résolution, et les images à produire (relationship `products`). Rangé sous `/Render`. La métadonnée `renderSettingsPrimPath` du layer dit lequel rendre.",
        prod: "Les réglages de rendu d'un plan, écrits dans la scène : une passe beauty, une passe en demi-résolution, chacune son RenderSettings.",
      },
      en: {
        term: 'RenderSettings',
        what: 'A prim that describes a render: its camera (`camera` relationship), its resolution, and the images to produce (`products` relationship). Stored under `/Render`. The `renderSettingsPrimPath` metadata of the layer tells which one to render.',
        prod: 'The render settings of a shot, written in the scene: a beauty pass, a half resolution pass, each one its RenderSettings.',
      },
    },
  },
  {
    id: 'renderProduct',
    color: 'or',
    api: 'UsdRender.Product.Define(stage, path)',
    texts: {
      fr: {
        term: 'RenderProduct',
        what: "Un prim qui décrit une image à écrire : son nom (`productName`) et ses AOV dans l'ordre (relationship `orderedVars`).",
        prod: "Un EXR multicouche : un RenderProduct, et un RenderVar par couche.",
      },
      en: {
        term: 'RenderProduct',
        what: 'A prim that describes an image to write: its name (`productName`) and its AOVs in order (`orderedVars` relationship).',
        prod: 'A multilayer EXR: one RenderProduct, and one RenderVar per layer.',
      },
    },
  },
  {
    id: 'renderVar',
    color: 'or',
    api: 'UsdRender.Var.Define(stage, path)',
    texts: {
      fr: {
        term: 'RenderVar',
        what: "Un prim qui décrit un AOV : `sourceName` nomme ce que le moteur de rendu calcule, `sourceType` dit comment lire ce nom (`raw`, `primvar`, `lpe`), `dataType` donne le type de ses valeurs.",
        prod: "Un AOV : la beauty, l'alpha, une passe de diffus direct.",
      },
      en: {
        term: 'RenderVar',
        what: 'A prim that describes an AOV: `sourceName` names what the renderer computes, `sourceType` tells how to read this name (`raw`, `primvar`, `lpe`), `dataType` gives the type of its values.',
        prod: 'An AOV: the beauty, the alpha, a direct diffuse pass.',
      },
    },
  },
  {
    id: 'lpe',
    color: 'rose',
    api: 'var.CreateSourceTypeAttr("lpe")',
    texts: {
      fr: {
        term: 'LPE',
        what: "Light path expression : une expression qui décrit des chemins de lumière, de la caméra à la source. Dans USD, c'est le `sourceName` d'un RenderVar dont `sourceType` vaut `lpe`.",
        prod: "Séparer le diffus direct, le spéculaire, l'indirect, ou la contribution d'un groupe de lampes, pour le compositing.",
      },
      en: {
        term: 'LPE',
        what: 'Light path expression: an expression that describes light paths, from the camera to the source. In USD, it is the `sourceName` of a RenderVar whose `sourceType` is `lpe`.',
        prod: 'Splitting direct diffuse, specular, indirect, or the contribution of a group of lights, for compositing.',
      },
    },
  },
  {
    id: 'collection',
    color: 'violet',
    api: 'Usd.CollectionAPI.Apply(prim, name)',
    texts: {
      fr: {
        term: 'collection',
        what: "Une liste nommée de prims, portée par un prim. Deux relationships la décrivent, `includes` et `excludes` ; l'attribut `expansionRule` dit si une inclusion s'étend aux descendants.",
        prod: "Les objets qu'une lampe éclaire, ceux qui reçoivent son ombre, les géométries auxquelles un material s'applique.",
      },
      en: {
        term: 'collection',
        what: 'A named list of prims, held by a prim. Two relationships describe it, `includes` and `excludes`; the `expansionRule` attribute tells whether an inclusion extends to the descendants.',
        prod: 'The objects a light illuminates, the ones that receive its shadow, the geometries a material applies to.',
      },
    },
  },
  {
    id: 'relationship',
    color: 'orange',
    api: 'prim.CreateRelationship(name).SetTargets(paths)',
    texts: {
      fr: {
        term: 'relationship',
        what: "Une propriété d'un prim qui désigne d'autres prims par leur path, là où un attribut porte une valeur. Dans le fichier : `rel prototypes = </Set/Rocks/Prototypes/Pebble>`.",
        prod: "Les prototypes d'un PointInstancer, le material d'une géométrie, les membres d'une collection, les objets qu'une lampe éclaire.",
      },
      en: {
        term: 'relationship',
        what: 'A property of a prim that points at other prims by their path, where an attribute holds a value. In the file: `rel prototypes = </Set/Rocks/Prototypes/Pebble>`.',
        prod: 'The prototypes of a PointInstancer, the material of a geometry, the members of a collection, the objects a light illuminates.',
      },
    },
  },
  {
    id: 'purpose',
    color: 'orange',
    api: 'UsdGeom.Imageable(prim).ComputePurpose()',
    texts: {
      fr: {
        term: 'purpose',
        what: "Un attribut qui dit à quoi sert un prim : `render` (la géométrie du rendu final), `proxy` (sa version légère), `guide` (un repère), `default` (aucun rôle particulier). Un prim qui n'en écrit pas reçoit celui de son parent.",
        prod: "Chaque outil choisit les purposes qu'il dessine. Dans usdview : le menu Display Purposes.",
      },
      en: {
        term: 'purpose',
        what: 'An attribute that states what a prim is for: `render` (the geometry of the final render), `proxy` (its lightweight version), `guide` (a marker), `default` (no special role). A prim that writes none receives the one of its parent.',
        prod: 'Each tool chooses the purposes it draws. In usdview: the Display Purposes menu.',
      },
    },
  },
  {
    id: 'visibility',
    color: 'orange',
    api: 'UsdGeom.Imageable(prim).ComputeVisibility()',
    texts: {
      fr: {
        term: 'visibility',
        what: "Un attribut qui cache un prim et ses descendants : `invisible`, ou `inherited` pour suivre son parent. Elle peut s'animer.",
        prod: "`MakeInvisible()` et `MakeVisible()` l'écrivent. Un prim invisible n'est dessiné par aucun outil, quel que soit son purpose.",
      },
      en: {
        term: 'visibility',
        what: 'An attribute that hides a prim and its descendants: `invisible`, or `inherited` to follow its parent. It can be animated.',
        prod: '`MakeInvisible()` and `MakeVisible()` write it. An invisible prim is drawn by no tool, whatever its purpose.',
      },
    },
  },
  {
    id: 'xformable',
    color: 'violet',
    api: "UsdGeom.Xformable(prim)",
    texts: {
      fr: {
        term: "Xformable",
        what: "La classe de base de tout ce qui peut porter une transformation. Elle apporte `xformOpOrder` et les fonctions qui ajoutent des xformOps.",
        prod: "Les groupes `Xform`, la géométrie, les caméras et les lights en héritent. Un `Scope` et un `Material`, non.",
      },
      en: {
        term: "Xformable",
        what: "The base class of everything that can carry a transform. It brings `xformOpOrder` and the functions that add xformOps.",
        prod: "`Xform` groups, geometry, cameras and lights inherit from it. A `Scope` and a `Material` do not.",
      },
    },
  },
  {
    id: 'boundable',
    color: 'violet',
    api: "UsdGeom.Boundable(prim)",
    texts: {
      fr: {
        term: "Boundable",
        what: "La classe de base de tout ce qui occupe un volume. Elle apporte `extent`, la boîte englobante.",
        prod: "La géométrie en hérite, et une light qui a une forme, comme `SphereLight`. Une caméra ou une `DistantLight`, non.",
      },
      en: {
        term: "Boundable",
        what: "The base class of everything that occupies a volume. It brings `extent`, the bounding box.",
        prod: "Geometry inherits from it, and so does a light with a shape, such as `SphereLight`. A camera or a `DistantLight` does not.",
      },
    },
  },
  {
    id: 'gprim',
    color: 'violet',
    api: "UsdGeom.Gprim(prim)",
    texts: {
      fr: {
        term: "Gprim",
        what: "La classe de base de toute géométrie qui se rend. Elle apporte `primvars:displayColor`, `primvars:displayOpacity`, `doubleSided` et `orientation`.",
        prod: "`Mesh`, `Sphere`, `Cube`, les courbes et les points en héritent.",
      },
      en: {
        term: "Gprim",
        what: "The base class of all geometry that renders. It brings `primvars:displayColor`, `primvars:displayOpacity`, `doubleSided` and `orientation`.",
        prod: "`Mesh`, `Sphere`, `Cube`, curves and points inherit from it.",
      },
    },
  },
  {
    id: 'scope',
    color: 'violet',
    api: "UsdGeom.Scope.Define(stage, path)",
    texts: {
      fr: {
        term: "Scope",
        what: "Un type de prim qui regroupe d'autres prims sans pouvoir les transformer : il hérite de `Imageable`, pas de `Xformable`. Un `Xform` est un groupe qui se transforme.",
        prod: "Le prim qui regroupe les materials d'un asset est souvent un Scope : des materials n'ont pas de position.",
      },
      en: {
        term: "Scope",
        what: "A prim type that groups other prims and cannot transform them: it inherits from `Imageable`, not from `Xformable`. An `Xform` is a group that can be transformed.",
        prod: "The prim that groups the materials of an asset is often a Scope: materials have no position.",
      },
    },
  },
  {
    id: 'apiSchema',
    color: 'violet',
    api: "UsdGeom.VisibilityAPI.Apply(prim)",
    texts: {
      fr: {
        term: "API schema",
        what: "Un schéma qui s'ajoute à un prim à côté de son type, et lui apporte des attributs. Un prim n'a qu'un type, il peut recevoir plusieurs API schemas ; le fichier les liste dans `apiSchemas`.",
        prod: "`MaterialBindingAPI` relie un material à une géométrie. `MeshLightAPI` fait d'un mesh une light.",
      },
      en: {
        term: "API schema",
        what: "A schema added to a prim next to its type, which brings it attributes. A prim has a single type, and can receive several API schemas; the file lists them in `apiSchemas`.",
        prod: "`MaterialBindingAPI` binds a material to geometry. `MeshLightAPI` turns a mesh into a light.",
      },
    },
  },
  {
    id: 'hasAPI',
    api: "prim.HasAPI(UsdGeom.VisibilityAPI)",
    texts: {
      fr: {
        term: "HasAPI",
        what: "La question posée à un prim : as-tu reçu cet API schema ? `prim.GetAppliedSchemas()` les liste tous.",
        prod: "Avant de lire l'assignation d'un material : `prim.HasAPI(UsdShade.MaterialBindingAPI)`.",
      },
      en: {
        term: "HasAPI",
        what: "The question asked of a prim: have you received this API schema? `prim.GetAppliedSchemas()` lists them all.",
        prod: "Before reading a material assignment: `prim.HasAPI(UsdShade.MaterialBindingAPI)`.",
      },
    },
  },
  {
    id: 'xformOp',
    reference: 'xformOpTypes',
    color: 'orange',
    api: 'UsdGeom.Xformable(prim).AddTranslateOp()',
    texts: {
      fr: {
        term: 'xformOp',
        what: "Un attribut qui porte une opération de transformation. Son nom, après `xformOp:`, dit laquelle : une translation, une rotation, une échelle ou une matrice entière.",
        prod: "Les lignes `xformOp:…` d'un prim, dans les propriétés de usdview.",
      },
      en: {
        term: 'xformOp',
        what: 'An attribute that holds one transform operation. Its name, after `xformOp:`, says which: a translation, a rotation, a scale or a whole matrix.',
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
  {
    id: 'timeSample',
    api: 'attr.Set(value, time)',
    texts: {
      fr: {
        term: 'time sample',
        what: "La valeur d'un attribut à un time code. Un attribut animé en porte plusieurs, écrits dans le fichier sous son nom.",
        prod: "Un cache d'animation ou de simulation exporté en USD écrit un time sample par frame sur chaque attribut animé.",
      },
      en: {
        term: 'time sample',
        what: 'The value of an attribute at one time code. An animated attribute holds several, written in the file under its name.',
        prod: 'An animation or simulation cache exported to USD writes one time sample per frame on each animated attribute.',
      },
    },
  },
  {
    id: 'timeCode',
    api: 'Usd.TimeCode',
    texts: {
      fr: {
        term: 'time code',
        what: "Un instant du plan, noté par un nombre. `Usd.TimeCode.Default()` désigne à part la lecture hors animation.",
        prod: 'Le numéro de frame de la timeline de Maya ou de Houdini, tant que la cadence du fichier est celle des images.',
      },
      en: {
        term: 'time code',
        what: 'A moment of the shot, written as a number. `Usd.TimeCode.Default()` stands apart for a read outside of any animation.',
        prod: 'The frame number of the Maya or Houdini timeline, as long as the rate of the file is the frame rate.',
      },
    },
  },
  {
    id: 'interpolation',
    api: 'stage.SetInterpolationType(Usd.InterpolationTypeHeld)',
    texts: {
      fr: {
        term: 'interpolation',
        what: 'Ce que la lecture rend entre deux time samples : une valeur en ligne droite de l\'un à l\'autre (linear), ou celle du précédent (held).',
        prod: 'Une visibility animée passe d\'un coup de `invisible` à `inherited` : un token est toujours tenu.',
      },
      en: {
        term: 'interpolation',
        what: 'What a read returns between two time samples: a value on a straight line from one to the other (linear), or that of the previous one (held).',
        prod: 'An animated visibility jumps from `invisible` to `inherited`: a token is always held.',
      },
    },
  },
  {
    id: 'defaultValue',
    color: 'rose',
    api: 'attr.Get()',
    texts: {
      fr: {
        term: 'valeur par défaut',
        what: "La valeur d'un attribut hors animation : celle que `Set(valeur)` écrit sans time code, et que `Get()` rend sans time code.",
        prod: "Une géométrie exportée sans animation n'écrit que des valeurs par défaut.",
      },
      en: {
        term: 'default value',
        what: 'The value of an attribute outside of any animation: the one `Set(value)` writes with no time code, and `Get()` returns with no time code.',
        prod: 'A geometry exported with no animation only writes default values.',
      },
    },
  },
  {
    id: 'timeCodeRange',
    color: 'ciel',
    api: 'stage.GetStartTimeCode()',
    texts: {
      fr: {
        term: 'startTimeCode, endTimeCode',
        what: 'Le premier et le dernier time code du plan : deux métadonnées écrites en tête du fichier.',
        prod: 'La plage que la réglette de temps de usdview affiche à l\'ouverture du fichier.',
      },
      en: {
        term: 'startTimeCode, endTimeCode',
        what: 'The first and the last time code of the shot: two metadata written at the top of the file.',
        prod: 'The range the time slider of usdview shows when the file opens.',
      },
    },
  },
  {
    id: 'timeCodesPerSecond',
    color: 'ciel',
    api: 'stage.GetTimeCodesPerSecond()',
    texts: {
      fr: {
        term: 'timeCodesPerSecond',
        what: 'Le nombre de time codes dans une seconde : une métadonnée du fichier, qui vaut 24 quand il ne l\'écrit pas.',
        prod: 'Un plan tourné à 25 images par seconde écrit `timeCodesPerSecond = 25`.',
      },
      en: {
        term: 'timeCodesPerSecond',
        what: 'The number of time codes in one second: a metadata of the file, worth 24 when the file does not write it.',
        prod: 'A shot filmed at 25 frames per second writes `timeCodesPerSecond = 25`.',
      },
    },
  },
  {
    id: 'layer',
    color: 'ciel',
    api: 'stage.GetRootLayer()',
    texts: {
      fr: {
        term: 'layer',
        what: 'Un fichier de scène USD et ce qu\'il contient : les prims, les attributs et les métadonnées que quelqu\'un y a écrits.',
        prod: 'Dans usdview, l\'onglet Layer Stack liste les layers qui parlent du prim choisi.',
      },
      en: {
        term: 'layer',
        what: 'A USD scene file and what it contains: the prims, attributes and metadata someone wrote in it.',
        prod: 'In usdview, the Layer Stack tab lists the layers that talk about the selected prim.',
      },
    },
  },
  {
    id: 'rootLayer',
    color: 'ciel',
    api: 'stage.GetRootLayer()',
    texts: {
      fr: {
        term: 'root layer',
        what: 'Le layer passé à `Usd.Stage.Open` : celui par lequel le stage commence sa lecture.',
        prod: 'Le fichier donné à usdview sur la ligne de commande : `usdview shot.usda`.',
      },
      en: {
        term: 'root layer',
        what: 'The layer passed to `Usd.Stage.Open`: the one the stage starts reading from.',
        prod: 'The file given to usdview on the command line: `usdview shot.usda`.',
      },
    },
  },
  {
    id: 'opinion',
    texts: {
      fr: {
        term: 'opinion',
        what: 'Ce qu\'un layer écrit sur un prim ou un attribut : son existence, son type, une valeur.',
        prod: 'La ligne `double size = 2` de `shot.usda` est une opinion sur la taille de Crate.',
      },
      en: {
        term: 'opinion',
        what: 'What a layer writes about a prim or an attribute: its existence, its type, a value.',
        prod: 'The line `double size = 2` of `shot.usda` is an opinion about the size of Crate.',
      },
    },
  },
  {
    id: 'primSpec',
    api: 'layer.GetPrimAtPath(path)',
    texts: {
      fr: {
        term: 'prim spec',
        what: 'Ce qu\'un layer écrit pour un prim : son specifier (`def`), son type et ses attributs écrits. Un objet `Sdf.PrimSpec`.',
        prod: '`prim.GetPrimStack()` rend les prim specs dont un prim est fait, un par layer qui parle de lui.',
      },
      en: {
        term: 'prim spec',
        what: 'What a layer writes for a prim: its specifier (`def`), its type and its written attributes. An `Sdf.PrimSpec` object.',
        prod: '`prim.GetPrimStack()` returns the prim specs a prim is made of, one per layer that talks about it.',
      },
    },
  },
  {
    id: 'sdf',
    api: 'from pxr import Sdf',
    texts: {
      fr: {
        term: 'Sdf',
        what: 'Le module Python qui lit et écrit les layers : `Sdf.Layer`, `Sdf.PrimSpec`, `Sdf.Path`. Le module `Usd` s\'appuie sur lui.',
        prod: '`Sdf.Path`, vu dans la leçon Paths et hiérarchie, vient de ce module.',
      },
      en: {
        term: 'Sdf',
        what: 'The Python module that reads and writes layers: `Sdf.Layer`, `Sdf.PrimSpec`, `Sdf.Path`. The `Usd` module builds on it.',
        prod: '`Sdf.Path`, seen in the Paths and hierarchy lesson, comes from this module.',
      },
    },
  },
  {
    id: 'sublayer',
    color: 'ciel',
    api: 'layer.subLayerPaths',
    texts: {
      fr: {
        term: 'sublayer',
        what: 'Un layer cité dans la liste `subLayers` d\'un autre layer : ses opinions s\'ajoutent à celles du layer qui le cite, en plus faible.',
        prod: 'Un plan empile souvent un layer par département : layout, animation, lighting.',
      },
      en: {
        term: 'sublayer',
        what: 'A layer listed in the `subLayers` list of another layer: its opinions are added to those of the layer that lists it, as weaker ones.',
        prod: 'A shot often stacks one layer per department: layout, animation, lighting.',
      },
    },
  },
  {
    id: 'layerStack',
    color: 'ciel',
    api: 'stage.GetLayerStack()',
    texts: {
      fr: {
        term: 'layer stack',
        what: 'Les layers d\'un stage, rangés du plus fort au plus faible : le root layer, puis ses sublayers dans l\'ordre de leur liste.',
        prod: 'Dans usdview, l\'onglet Layer Stack montre ceux qui écrivent le prim ou l\'attribut choisi, dans cet ordre.',
      },
      en: {
        term: 'layer stack',
        what: 'The layers of a stage, ordered from strongest to weakest: the root layer, then its sublayers in the order of their list.',
        prod: 'In usdview, the Layer Stack tab shows those that write the selected prim or attribute, in that order.',
      },
    },
  },
  {
    id: 'editTarget',
    color: 'ciel',
    api: 'stage.SetEditTarget(layer)',
    texts: {
      fr: {
        term: 'edit target',
        what: 'Le layer où le stage écrit ses opinions : le root layer à l\'ouverture, ou un autre layer de son layer stack.',
        prod: 'Dans usdview, l\'edit target est le session layer : ce qu\'on y change ne touche aucun fichier.',
      },
      en: {
        term: 'edit target',
        what: 'The layer the stage writes its opinions into: the root layer when it opens, or another layer of its layer stack.',
        prod: 'In usdview, the edit target is the session layer: what you change there touches no file.',
      },
    },
  },
  {
    id: 'sessionLayer',
    color: 'ciel',
    api: 'stage.GetSessionLayer()',
    texts: {
      fr: {
        term: 'session layer',
        what: 'Un layer en mémoire, propre à chaque stage et plus fort que son root layer : `Save()` ne l\'écrit dans aucun fichier.',
        prod: 'Dans usdview, Make Invisible cache un prim par une opinion dans le session layer.',
      },
      en: {
        term: 'session layer',
        what: 'A layer in memory, specific to each stage and stronger than its root layer: `Save()` writes it to no file.',
        prod: 'In usdview, Make Invisible hides a prim with an opinion in the session layer.',
      },
    },
  },
  {
    id: 'over',
    api: 'stage.OverridePrim(path)',
    texts: {
      fr: {
        term: 'over',
        what: 'Le specifier d\'un prim spec qui ne définit pas le prim : il porte des opinions sur un prim qu\'un autre layer définit avec `def`.',
        prod: 'Un layer d\'animation ou de lighting est fait d\'`over` : il modifie la scène sans la redéfinir.',
      },
      en: {
        term: 'over',
        what: 'The specifier of a prim spec that does not define the prim: it carries opinions about a prim another layer defines with `def`.',
        prod: 'An animation or lighting layer is made of `over`s: it modifies the scene without redefining it.',
      },
    },
  },
  {
    id: 'specifier',
    api: 'prim.GetSpecifier()',
    texts: {
      fr: {
        term: 'specifier',
        what: 'Le mot qui ouvre un prim spec : `def`, `over` ou `class`. Il dit si le layer définit le prim, le modifie, ou en fait un modèle.',
        prod: 'Dans un fichier .usda, c\'est le premier mot de chaque prim : `def Xform "Set"`.',
      },
      en: {
        term: 'specifier',
        what: 'The word that opens a prim spec: `def`, `over` or `class`. It tells whether the layer defines the prim, modifies it, or makes it a template.',
        prod: 'In a .usda file, it is the first word of each prim: `def Xform "Set"`.',
      },
    },
  },
  {
    id: 'def',
    api: 'stage.DefinePrim(path, typeName)',
    texts: {
      fr: {
        term: 'def',
        what: 'Le specifier qui définit un prim : il suffit d\'un `def` dans un layer du layer stack pour que le prim soit dans la scène.',
        prod: '`prim.IsDefined()` dit si un prim et tous ses ancêtres sont définis ; `stage.Traverse()` ne rend que ceux-là.',
      },
      en: {
        term: 'def',
        what: 'The specifier that defines a prim: a single `def` in one layer of the layer stack is enough for the prim to be in the scene.',
        prod: '`prim.IsDefined()` tells whether a prim and all its ancestors are defined; `stage.Traverse()` only returns those.',
      },
    },
  },
  {
    id: 'classPrim',
    api: 'stage.CreateClassPrim(path)',
    texts: {
      fr: {
        term: 'class',
        what: 'Le specifier d\'un prim modèle : défini, mais abstrait. Il n\'est ni parcouru ni dessiné ; d\'autres prims héritent de ses opinions.',
        prod: 'Les exemples de la documentation OpenUSD la nomment avec le préfixe `_class_`. `prim.IsAbstract()` la reconnaît.',
      },
      en: {
        term: 'class',
        what: 'The specifier of a template prim: defined, but abstract. It is neither traversed nor drawn; other prims inherit its opinions.',
        prod: 'The examples of the OpenUSD documentation name it with the `_class_` prefix. `prim.IsAbstract()` recognises it.',
      },
    },
  },
  {
    id: 'asset',
    texts: {
      fr: {
        term: 'asset',
        what: 'Un élément de la scène rangé dans son propre fichier, pour servir dans plusieurs plans : un prop, un personnage, un décor.',
        prod: 'Un plan référence ses assets : il cite leurs fichiers, il ne les copie pas.',
      },
      en: {
        term: 'asset',
        what: 'An element of the scene stored in its own file, to be used in several shots: a prop, a character, a set.',
        prod: 'A shot references its assets: it names their files, it does not copy them.',
      },
    },
  },
  {
    id: 'reference',
    api: 'prim.GetReferences().AddReference(file)',
    texts: {
      fr: {
        term: 'reference',
        what: 'Un arc de composition écrit sur un prim : il lui ajoute les opinions d\'un prim d\'un autre fichier, plus faibles que les siennes.',
        prod: 'Dans usdview, l\'onglet Composition montre les fichiers atteints par les references du prim choisi.',
      },
      en: {
        term: 'reference',
        what: 'A composition arc written on a prim: it adds to it the opinions of a prim from another file, weaker than its own.',
        prod: 'In usdview, the Composition tab shows the files reached by the references of the selected prim.',
      },
    },
  },
  {
    id: 'payload',
    api: 'prim.GetPayloads().AddPayload(file)',
    texts: {
      fr: {
        term: 'payload',
        what: 'Un arc de composition écrit sur un prim, comme une reference, que le stage peut ne pas charger : le prim reste alors sur le stage, sans ce que le fichier apporte.',
        prod: 'Dans usdview, l\'option `--unloaded` ouvre un plan sans ses payloads ; le menu contextuel d\'un prim propose Load et Unload.',
      },
      en: {
        term: 'payload',
        what: 'A composition arc written on a prim, like a reference, that the stage can leave unloaded: the prim then stays on the stage, without what the file brings.',
        prod: 'In usdview, the `--unloaded` option opens a shot without its payloads; the context menu of a prim offers Load and Unload.',
      },
    },
  },
  {
    id: 'inherit',
    api: 'prim.GetInherits().AddInherit(path)',
    texts: {
      fr: {
        term: 'inherit',
        what: 'Un arc de composition écrit sur un prim : il lui ajoute les opinions d\'une class, nommée par son path. Tous les prims qui héritent de la class suivent ce qu\'on y écrit.',
        prod: 'Un layer plus fort peut écrire sur la class d\'un asset : l\'opinion atteint chaque prim qui référence cet asset.',
      },
      en: {
        term: 'inherit',
        what: 'A composition arc written on a prim: it adds to it the opinions of a class, named by its path. Every prim that inherits from the class follows what is written there.',
        prod: 'A stronger layer can write on the class of an asset: the opinion reaches every prim that references that asset.',
      },
    },
  },
  {
    id: 'specialize',
    api: 'prim.GetSpecializes().AddSpecialize(path)',
    texts: {
      fr: {
        term: 'specialize',
        what: 'Un arc de composition écrit sur un prim : il lui ajoute les opinions d\'un prim de base, nommé par son path. Ces opinions sont les plus faibles : tout ce que le prim écrit ou reçoit par un autre arc passe avant.',
        prod: 'Un layer plus fort peut écrire sur le prim de base : son opinion vaut pour le prim là où celui-ci ne dit rien.',
      },
      en: {
        term: 'specialize',
        what: 'A composition arc written on a prim: it adds to it the opinions of a base prim, named by its path. Those opinions are the weakest: everything the prim writes or receives through another arc comes first.',
        prod: 'A stronger layer can write on the base prim: its opinion holds for the prim wherever the prim says nothing.',
      },
    },
  },
  {
    id: 'compositionArc',
    api: 'Usd.PrimCompositionQuery(prim).GetCompositionArcs()',
    texts: {
      fr: {
        term: 'arc de composition',
        what: 'Ce qui relie un prim à d\'autres prim specs que les siens : un inherit, un variant, une reference, un payload, un specialize. Chaque arc ajoute des opinions au prim.',
        prod: 'Dans usdview, l\'onglet Composition liste les arcs du prim sélectionné, du plus fort au plus faible.',
      },
      en: {
        term: 'composition arc',
        what: 'What links a prim to prim specs other than its own: an inherit, a variant, a reference, a payload, a specialize. Each arc adds opinions to the prim.',
        prod: 'In usdview, the Composition tab lists the arcs of the selected prim, from strongest to weakest.',
      },
    },
  },
  {
    id: 'livrps',
    api: 'attr.GetPropertyStack()',
    texts: {
      fr: {
        term: 'LIVRPS',
        what: 'L\'ordre de force des opinions sur un prim, du plus fort au plus faible : Local, Inherits, Variant sets, References, Payloads, Specializes. Derrière chaque arc, le même ordre range ce que l\'arc apporte.',
        prod: 'Local couvre tout le layer stack : session layer, root layer et sublayers.',
      },
      en: {
        term: 'LIVRPS',
        what: 'The strength order of the opinions on a prim, from strongest to weakest: Local, Inherits, Variant sets, References, Payloads, Specializes. Behind each arc, the same order sorts what the arc brings.',
        prod: 'Local covers the whole layer stack: session layer, root layer and sublayers.',
      },
    },
  },
  {
    id: 'kind',
    api: 'Usd.ModelAPI(prim).SetKind(Kind.Tokens.component)',
    texts: {
      fr: {
        term: 'kind',
        what: 'Une métadonnée d\'un prim qui dit son rôle dans la scène : `component` (un asset complet), `group` et `assembly` (un prim qui rassemble des assets), `subcomponent` (une partie nommée d\'un component).',
        prod: 'Un assembly est un group : le kind d\'un ensemble publié, un décor par exemple.',
      },
      en: {
        term: 'kind',
        what: 'A metadata of a prim that states its role in the scene: `component` (a complete asset), `group` and `assembly` (a prim that gathers assets), `subcomponent` (a named part of a component).',
        prod: 'An assembly is a group: the kind of a published aggregate, a set for example.',
      },
    },
  },
  {
    id: 'component',
    api: 'prim.IsComponent()',
    texts: {
      fr: {
        term: 'component',
        what: 'Le kind d\'un asset complet : un model qui ne contient pas d\'autre model. Le parcours de la model hierarchy s\'arrête à lui.',
        prod: 'Les components d\'un plan sont ses assets : `prim.IsComponent()` les reconnaît.',
      },
      en: {
        term: 'component',
        what: 'The kind of a complete asset: a model that contains no other model. The walk of the model hierarchy stops at it.',
        prod: 'The components of a shot are its assets: `prim.IsComponent()` recognizes them.',
      },
    },
  },
  {
    id: 'modelHierarchy',
    api: 'stage.Traverse(Usd.PrimIsModel)',
    texts: {
      fr: {
        term: 'model hierarchy',
        what: 'Les prims qui portent un kind de model, du root jusqu\'aux components, sans trou : un prim est un model si son parent est le root ou un group.',
        prod: 'Elle se parcourt sans descendre dans la géométrie des assets : `prim.IsModel()`, `stage.Traverse(Usd.PrimIsModel)`.',
      },
      en: {
        term: 'model hierarchy',
        what: 'The prims that hold a model kind, from the root down to the components, with no gap: a prim is a model if its parent is the root or a group.',
        prod: 'It can be walked without going down into the geometry of the assets: `prim.IsModel()`, `stage.Traverse(Usd.PrimIsModel)`.',
      },
    },
  },
  {
    id: 'variantSet',
    api: 'prim.GetVariantSets().AddVariantSet(name)',
    texts: {
      fr: {
        term: 'variant set',
        what: 'Un ensemble nommé de versions d\'un prim, écrit sur ce prim. Le stage n\'en compose qu\'une à la fois.',
        prod: 'Dans usdview, l\'onglet Meta Data du prim choisi montre chaque variant set avec une liste déroulante de ses variants.',
      },
      en: {
        term: 'variant set',
        what: 'A named set of versions of a prim, written on that prim. The stage composes only one of them at a time.',
        prod: 'In usdview, the Meta Data tab of the selected prim shows each variant set with a drop-down list of its variants.',
      },
    },
  },
  {
    id: 'variant',
    api: 'variantSet.AddVariant(name)',
    texts: {
      fr: {
        term: 'variant',
        what: 'Une version d\'un prim dans un variant set : des opinions (attributs, enfants, arcs) que le stage ne compose que si ce variant est choisi.',
        prod: 'Les opinions d\'un variant sont plus faibles que celles écrites sur le prim, et plus fortes que celles d\'une reference.',
      },
      en: {
        term: 'variant',
        what: 'One version of a prim in a variant set: opinions (attributes, children, arcs) the stage composes only if that variant is selected.',
        prod: 'The opinions of a variant are weaker than those written on the prim, and stronger than those of a reference.',
      },
    },
  },
  {
    id: 'variantSelection',
    api: 'variantSet.SetVariantSelection(name)',
    texts: {
      fr: {
        term: 'variant selection',
        what: 'Le nom du variant choisi pour un variant set, écrit parmi les métadonnées d\'un prim. C\'est une opinion : celle du layer le plus fort l\'emporte.',
        prod: 'Dans un .usda : `variants = { string season = "autumn" }`.',
      },
      en: {
        term: 'variant selection',
        what: 'The name of the variant selected for a variant set, written among the metadata of a prim. It is an opinion: the one of the strongest layer wins.',
        prod: 'In a .usda: `variants = { string season = "autumn" }`.',
      },
    },
  },
  {
    id: 'hydra',
    texts: {
      fr: {
        term: 'Hydra',
        what: "La partie d'OpenUSD qui relie une scène à un moteur de rendu. Elle lit le stage composé, suit ses changements, et donne à un render delegate ce qu'il faut dessiner : géométries, matrices, materials, lampes, caméra.",
        prod: 'Le viewport de usdview passe par Hydra ; un rendu final lancé depuis un stage aussi.',
      },
      en: {
        term: 'Hydra',
        what: 'The part of OpenUSD that ties a scene to a renderer. It reads the composed stage, tracks its changes, and hands a render delegate what must be drawn: geometry, matrices, materials, lights, camera.',
        prod: 'The usdview viewport goes through Hydra; so does a final render launched from a stage.',
      },
    },
  },
  {
    id: 'renderDelegate',
    texts: {
      fr: {
        term: 'render delegate',
        what: "Un plugin qui branche un moteur de rendu sur Hydra. Hydra lui donne la scène, il calcule l'image. Changer de render delegate change de moteur de rendu sans changer le stage.",
        prod: "Storm pour le viewport, le render delegate du moteur de production pour l'image finale.",
      },
      en: {
        term: 'render delegate',
        what: 'A plugin that plugs a renderer into Hydra. Hydra hands it the scene, it computes the image. Switching render delegates switches renderers without changing the stage.',
        prod: 'Storm for the viewport, the render delegate of the production renderer for the final image.',
      },
    },
  },
  {
    id: 'storm',
    texts: {
      fr: {
        term: 'Storm',
        what: 'Le render delegate livré avec OpenUSD : un moteur de rendu temps réel, par rastérisation. Son render context est `glslfx`.',
        prod: 'Le viewport de usdview.',
      },
      en: {
        term: 'Storm',
        what: 'The render delegate shipped with OpenUSD: a real-time, rasterizing renderer. Its render context is `glslfx`.',
        prod: 'The usdview viewport.',
      },
    },
  },
  {
    id: 'renderContext',
    color: 'rose',
    api: 'material.ComputeSurfaceSource(renderContext)',
    texts: {
      fr: {
        term: 'render context',
        what: "Le nom sous lequel un moteur de rendu range ses sorties dans un material : `outputs:glslfx:surface` pour le render context `glslfx`. Sans nom, la sortie est universelle (`outputs:surface`) : tout moteur la lit quand il n'a pas la sienne.",
        prod: 'Un même material porte un shader de viewport et le shader du moteur de production.',
      },
      en: {
        term: 'render context',
        what: 'The name under which a renderer stores its outputs in a material: `outputs:glslfx:surface` for the `glslfx` render context. With no name, the output is universal (`outputs:surface`): any renderer reads it when it has none of its own.',
        prod: 'One material holds a viewport shader and the shader of the production renderer.',
      },
    },
  },
  {
    id: 'defaultPrim',
    color: 'or',
    api: 'stage.SetDefaultPrim(prim)',
    texts: {
      fr: {
        term: 'default prim',
        what: 'Une métadonnée d\'un layer qui nomme un de ses prims placés sous le root : celui qu\'une reference prend quand elle ne cite que le fichier.',
        prod: 'Un fichier d\'asset sans default prim ne se référence que par le path d\'un de ses prims.',
      },
      en: {
        term: 'default prim',
        what: 'A metadata of a layer naming one of its prims placed under the root: the one a reference takes when it only names the file.',
        prod: 'An asset file with no default prim can only be referenced by the path of one of its prims.',
      },
    },
  },
];

export function findEntry(id: string): LexiconEntry | undefined {
  return lexicon.find((e) => e.id === id);
}

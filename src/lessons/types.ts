/**
 * Contrat d'un module de leçon. Une leçon ne contient que du contenu : son stage, ses réglages, ses
 * textes, les ids de ses schémas. Le cœur (src/app, src/engine) ne connaît aucune leçon : il les
 * découvre via le registre (src/lessons/registry.ts).
 *
 * Ajouter une leçon = ajouter un dossier src/lessons/<nn>-<id>/index.ts qui exporte `lesson`.
 */
import type { Stage } from '../engine/stage';
import type { Value } from '../engine/values';
import type { Block, Env, Line } from './blocks';

export type Locale = 'fr' | 'en';
export const LOCALES: Locale[] = ['fr', 'en'];

/** Les onglets d'une leçon : Idée, Formule (si utile), Cas pratiques, Python, Rendu, Coulisses, puis Quiz (optionnel). */
export type Tab = 'concept' | 'formula' | 'practice' | 'code' | 'render' | 'backstage' | 'quiz';

interface ParamBase {
  id: string;
  /** Onglets où le réglage est proposé (par défaut, tous sauf Idée et Python). */
  tabs?: Tab[];
}
export interface RangeParam extends ParamBase {
  kind: 'range';
  min: number;
  max: number;
  step: number;
  default: number;
}
export interface ToggleParam extends ParamBase {
  kind: 'toggle';
  default: boolean;
}
export interface ChoiceParam extends ParamBase {
  kind: 'choice';
  options: string[];
  default: string;
}
export type ParamDef = RangeParam | ToggleParam | ChoiceParam;
export type ParamValues = Record<string, number | boolean | string>;

/** Ce que la CI compare entre le mini moteur et le script Python de la leçon (fixtures/lecons.json). */
export interface LessonResult {
  /** Les prims dans l'ordre de `stage.Traverse()` : [path, type]. */
  prims: [string, string][];
  /** Le path du default prim ; chaîne vide s'il n'y en a pas. */
  defaultPrim: string;
  /** Les valeurs écrites dans le fichier, prim par prim : [path de l'attribut, type de valeur, valeur]. */
  authored: [string, string, Value | null][];
  /**
   * Les matrices des prims d'un stage qui porte des xformOps : [path, matrice locale, matrice monde],
   * seize nombres chacune, comme `Gf.Matrix4d`. Liste vide pour un stage sans transformation.
   */
  xforms: [string, number[], number[]][];
  /** La plage du plan et sa cadence : [startTimeCode, endTimeCode, timeCodesPerSecond, framesPerSecond, plage écrite ou non]. */
  timeRange: [number, number, number, number, boolean];
  /**
   * Les attributs qui portent des time samples : [path de l'attribut, ses time codes, puis pour chaque time
   * code d'essai (`probeTimes`) : time code, valeur interpolée, valeur tenue].
   */
  samples: [string, number[], [number, Value | null, Value | null][]][];
  /** Les matrices des prims dont la place change avec le temps, à chaque time code entier d'essai : [time code, path, locale, monde]. */
  timedXforms: [number, string, number[], number[]][];
  /** Le texte .usda du stage : celui de son root layer. */
  usda: string;
  /** Les autres fichiers d'un stage composé de plusieurs layers, par nom : leur texte .usda. Vide pour un stage d'un seul layer. */
  layers: Record<string, string>;
  /**
   * Sur un stage composé : d'où vient chaque prim et chaque valeur écrite. [path du prim ou de l'attribut,
   * noms des layers qui l'écrivent, du plus fort au plus faible], comme `GetPrimStack()` et `GetPropertyStack()`.
   */
  stacks: [string, string[]][];
  /**
   * Les prims que `Traverse()` ne rend pas : ceux qu'aucun layer ne définit (`over` seuls) et les classes.
   * [path, genre comme `GetSpecifier()` l'affiche, `IsDefined()`, `IsAbstract()`], dans l'ordre de `TraverseAll()`.
   */
  /** Les instances de chaque prototype (paths triés), et pour chaque instance proxy : son path, son type, ses valeurs écrites. */
  /** Les relationships écrites : le path de chacune, et ses cibles. */
  relationships: [string, string[]][];
  /** Les connexions écrites : le path de l'attribut, et les paths des attributs auxquels il est branché. */
  connections: [string, string[]][];
  /** Le rendu que le stage désigne : le path du RenderSettings, celui de sa caméra (ou null), ceux de ses images ; null s'il n'en désigne aucun. */
  render: [string, string | null, string[]] | null;
  /** Le shader de surface de chaque material pour les render contexts universel, `glslfx` et `ri` (path ou null). */
  surfaces: [string, (string | null)[]][];
  /** Les bindings : le path du prim, celui de son material (ou null), celui de la relationship retenue. */
  bindings: [string, string | null, string][];
  /** Les collections : le path de chacune, et les paths des prims qu'elle contient. */
  collections: [string, string[]][];
  instances: string[][];
  proxies: [string, string, [string, Value][]][];
  notTraversed: [string, string, boolean, boolean][];
  /**
   * Pour chaque prim composé de plusieurs sites : [path, [arc, root layer du site, path du site][]], du site
   * le plus fort au plus faible, comme les nœuds de `prim.GetPrimIndex()` qui portent des prim specs.
   */
  arcs: [string, [string, string, string][]][];
}

export interface PracticeCase {
  /** Titre court. */
  title: string;
  /** Une phrase, au plus deux. */
  text?: string;
  /** Le pas à pas chiffré (composant de src/app/figures, voir figures/index.ts). */
  worked: string;
}

export interface FormulaSection {
  expr: string;
  read?: string;
  terms: { sym: string; name: string; text: string }[];
}

export interface LessonTexts {
  title: string;
  /** L'idée : une info par puce. Première ligne en **gras** (la phrase clé), puis deux phrases au plus, sans chiffre. */
  ideas: string[];
  cases: PracticeCase[];
  formulaSection?: FormulaSection;
  /** Comment le script Python traduit l'idée : un paragraphe par appel de l'API. */
  code: string;
  render: string;
  backstage: string;
  /** Libellés des réglages, par id ; `<id>.<option>` pour le libellé d'une option. */
  params: Record<string, string>;
}

/** Une capture d'écran de usdview, faite sur le fichier de la leçon (tools/captures, public/captures). */
export interface Capture {
  /** L'URL de l'image, enregistrée à deux pixels par point. */
  src: string;
  /** Sa taille en pixels. */
  width: number;
  height: number;
  /** Ce qu'il faut y regarder, en une phrase. */
  caption: Record<Locale, string>;
}

export interface LessonModule {
  /** Identifiant stable, utilisé dans l'URL. */
  id: string;
  /** Numéro de la leçon dans le parcours (voir plan.ts). */
  order: number;
  params: ParamDef[];
  /** Le stage que le script ouvre (`shot.usda`) : celui que la leçon précédente laisse, avec ses réglages par défaut. */
  start?: () => Stage;
  /** Le stage de la leçon, fonction pure des réglages. */
  stage: (values: ParamValues) => Stage;
  /**
   * Le stage que le script enregistre dans `shot.usda`, quand il diffère de celui que la leçon montre
   * (une leçon peut montrer un état que son script défait avant d'enregistrer). Par défaut : `stage`
   * avec les réglages par défaut.
   */
  end?: () => Stage;
  /**
   * Ce que le script Python range dans sa variable `results`, pour les réglages par défaut.
   * Par défaut : les prims du parcours, [path, type].
   */
  results?: (stage: Stage) => unknown;
  /** La leçon montre les attributs : tableau sous la vue 3D (Rendu) et sous le fichier (Coulisses). */
  showAttributes?: boolean;
  /**
   * La leçon montre la hiérarchie : dans le Rendu, le path du prim choisi, son parent, ses enfants et sa
   * visibility calculée ; dans l'arbre, les prims cachés par un ancêtre.
   */
  showHierarchy?: boolean;
  /** Les attributs qui se changent dans le tableau du Rendu, dans l'ordre où ils s'affichent ; par défaut, ceux que la vue 3D suit. */
  editableAttributes?: string[];
  /**
   * La leçon montre les transformations : dans le Rendu, les xformOps du prim choisi, leur ordre et sa
   * position dans le monde, modifiables.
   */
  showXform?: boolean;
  /**
   * La leçon montre les schémas : dans le Rendu, le type du prim choisi (qui se change), sa lignée dans
   * l'arbre d'héritage, ses API schemas, et ses attributs rangés par schéma qui les apporte.
   */
  showSchemas?: boolean;
  /**
   * La leçon montre le temps : dans le Rendu et les Coulisses, un curseur de time code et le choix de
   * l'interpolation ; la vue 3D et le tableau des attributs lisent les valeurs à ce time code.
   */
  showTime?: boolean;
  /**
   * La leçon montre les layers : dans le Rendu, ce que chaque layer écrit pour le prim choisi (son prim spec).
   */
  showLayers?: boolean;
  /**
   * La leçon montre l'edit target : dans le Rendu, le choix du layer où le tableau des attributs écrit,
   * session layer compris.
   */
  showEditTarget?: boolean;
  /**
   * La leçon montre les variant sets : dans le Rendu, les variants du prim choisi, et le choix du variant
   * (`SetVariantSelection`), écrit dans l'edit target.
   */
  showVariants?: boolean;
  /**
   * La leçon montre le chargement des payloads : dans le Rendu, chaque prim qui porte un payload se charge
   * et se décharge (`stage.Load`, `stage.Unload`).
   */
  showLoad?: boolean;
  /**
   * La leçon montre les kinds : dans le Rendu, l'arbre porte le kind de chaque prim, et celui du prim choisi
   * se change (`Usd.ModelAPI(prim).SetKind`), écrit dans l'edit target.
   */
  showKind?: boolean;
  /**
   * La leçon montre les purposes : le Rendu offre de choisir ceux que la vue 3D dessine (proxy, render,
   * guide), comme le menu Display Purposes de usdview. Sans ce choix, la vue dessine default et render.
   */
  showPurposes?: boolean;
  /**
   * La leçon montre les instances : dans le Rendu, l'arbre marque chaque instance et met ses instance proxies
   * en retrait, `instanceable` se change sur le prim choisi (`prim.SetInstanceable`), et le tableau d'un
   * instance proxy ne se modifie pas.
   */
  showInstances?: boolean;
  /**
   * La leçon montre les collections : dans le Rendu, l'arbre marque chaque membre du nom de sa collection
   * (`Usd.CollectionAPI.ComputeIncludedPaths`).
   */
  showCollections?: boolean;
  /**
   * La leçon montre les materials : dans le Rendu, l'arbre marque chaque prim du nom de son material
   * (`ComputeBoundMaterial`), et le binding se change sur le prim choisi (`Bind`, `UnbindDirectBinding`).
   */
  showMaterials?: boolean;
  /**
   * La leçon montre les lampes : dans le Rendu, l'arbre marque chaque géométrie du nom des lampes qui
   * l'éclairent (leur collection `lightLink`), et `ExcludePath` se fait sur le prim choisi.
   */
  showLights?: boolean;
  /**
   * La leçon montre les réglages du rendu : dans le Rendu, un volet suit le RenderSettings que le stage
   * désigne, sa caméra, ses images et leurs AOV.
   */
  showRender?: boolean;
  /**
   * La leçon montre les render delegates : le Rendu offre de choisir le render context que la vue 3D lit sur
   * chaque material (`material.ComputeSurfaceSource(renderContext)`), `glslfx` comme Storm ou un autre nom.
   */
  showDelegate?: boolean;
  /** Le prim choisi à l'ouverture des onglets Rendu et Coulisses. */
  focusPrim?: string;
  /**
   * Les schémas que la leçon déclare elle-même (src/lessons/blocks.ts), par id : `ideaFigures` et
   * `formulaFigure` les citent comme ceux de src/app/figures.
   */
  figures?: Record<string, (env: Env) => Block[]>;
  /** Les lignes des cas pratiques que la leçon déclare elle-même, par id (`cases[].worked`). */
  worked?: Record<string, (env: Env) => Line[]>;
  /** Les réglages que le lecteur change sur place dans ces schémas, avec leur valeur de départ. */
  controls?: Record<string, number | string>;
  /** Le schéma de chaque puce de l'idée, dans le même ordre (ids de src/app/figures). */
  ideaFigures: string[];
  /** Le schéma de l'onglet Formule, sous sa lecture (id de src/app/figures). */
  formulaFigure?: string;
  /** La capture de usdview de chaque puce de l'idée, dans le même ordre ; `null` pour une puce sans capture. */
  ideaCaptures?: (Capture | null)[];
  /** Le script Python affiché (python/lecons/*.py, exécuté en CI). Il correspond aux réglages par défaut. */
  python: { source: string; file: string };
  /** Les entrées du lexique que la leçon introduit ou emploie (ids de lexicon.ts). */
  lexicon: string[];
  /** La page de la documentation OpenUSD qui fait référence pour cette leçon. */
  reference: { label: string; url: string };
  texts: Record<Locale, LessonTexts>;
}

export function defaultValues(lesson: LessonModule): ParamValues {
  return Object.fromEntries(lesson.params.map((p) => [p.id, p.default]));
}

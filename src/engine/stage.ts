/**
 * Mini moteur USD : le stage et ses prims, limités à ce que les leçons enseignent.
 *
 * Les noms suivent l'API Python de Pixar (pxr.Usd), en camelCase : `Usd.Stage.CreateInMemory()` devient
 * `Stage.createInMemory()`, `stage.DefinePrim()` devient `stage.definePrim()`. Chaque leçon a un script
 * Python (python/lecons) qui fait la même chose avec la vraie API ; la CI compare les deux résultats
 * (fixtures/lecons.json), donc ce que les schémas montrent est ce que USD fait.
 *
 * Un layer se range dans la même structure qu'un stage : ses prim specs sous `rootPrims`, ses métadonnées.
 * Un stage composé de plusieurs layers (src/engine/compose.ts) garde ses fichiers dans `scene` ; ses prims
 * et leurs attributs portent alors leur `stack` : les specs qui les composent, du plus fort au plus faible.
 */
import type { Scene } from './compose';

/** Le genre d'un prim dans le fichier : `def` le définit, `over` le modifie, `class` sert de modèle. */
export type Specifier = 'def' | 'over' | 'class';

/** Un attribut tel qu'il est écrit dans le .usda. La valeur reste du texte tant qu'aucune leçon ne la calcule. */
export interface Attribute {
  /** Le type USD : `double`, `float3`, `token`… */
  typeName: string;
  /** Le nom, espaces de noms compris : `radius`, `xformOp:translate`. */
  name: string;
  /** La valeur, telle qu'écrite : `2`, `(0, 1, 0)`, `"Y"`. Absente pour une déclaration sans valeur. */
  value?: string;
  /** Les mots placés avant le type : `custom`, `uniform`. */
  qualifiers: string[];
  /**
   * La métadonnée `interpolation` d'un primvar, écrite entre parenthèses après sa valeur : `constant`,
   * `uniform`, `vertex`, `faceVarying`. Absente si le fichier ne l'écrit pas (le primvar est alors `constant`).
   */
  interpolation?: string;
  /**
   * Les time samples, tels qu'écrits : un time code et le texte de sa valeur, par time code croissant
   * (`xformOp:translate.timeSamples = { 1: (0, 2, 0), 4: (0, 5, 0) }`). Absents pour un attribut sans animation.
   */
  timeSamples?: [number, string][];
  /**
   * Les connexions de l'attribut, telles qu'écrites (`token outputs:surface.connect = </Set/Looks/Wood/Surface.outputs:surface>`) :
   * le path de chaque attribut auquel celui-ci est branché. Absentes pour un attribut sans connexion.
   */
  connections?: string[];
  /**
   * Sur un stage composé : les specs de cet attribut, du layer le plus fort au plus faible, comme
   * `attr.GetPropertyStack()`. La valeur et les time samples ci-dessus sont ceux que le stage retient.
   */
  stack?: { layer: string; spec: Attribute }[];
  /** Sur un stage composé : le layer dont vient la valeur par défaut retenue, et celui des time samples. */
  valueLayer?: string;
  samplesLayer?: string;
}

export interface Prim {
  /** Le nom, unique parmi les enfants du même parent. */
  name: string;
  /** Le chemin absolu : `/Decor/Balle`. */
  path: string;
  /** Le type (schéma) : `Xform`, `Sphere`… Chaîne vide pour un prim sans type. */
  typeName: string;
  specifier: Specifier;
  /** Les API schemas posés sur le prim, tels que le fichier les liste : `prepend apiSchemas = ["VisibilityAPI"]`. */
  apiSchemas: string[];
  attributes: Attribute[];
  children: Prim[];
  /**
   * Les arcs de composition que ce prim spec écrit parmi ses métadonnées, dans l'ordre du fichier :
   * `prepend references = @assets/barrel.usda@</Barrel>`, `prepend payload = …`, `prepend inherits = </_class_Prop>`,
   * `prepend specializes = …`. Absents pour un prim spec sans arc.
   */
  references?: Reference[];
  payloads?: Reference[];
  inherits?: string[];
  specializes?: string[];
  /**
   * Les variant sets : leurs noms dans l'ordre du fichier (`prepend variantSets = "season"`), le variant
   * choisi pour chacun (`variants = { string season = "summer" }`), et le contenu de chaque variant.
   * Sur un stage composé : les noms des variant sets du prim, et le variant que le stage retient pour chacun.
   */
  variantSetNames?: string[];
  variantSelections?: Record<string, string>;
  variantSets?: VariantSet[];
  /**
   * Le kind : le rôle du prim dans la model hierarchy (`kind = "component"`), écrit parmi ses métadonnées.
   * Sur un stage composé : celui de l'opinion la plus forte. Absent pour un prim sans kind.
   */
  kind?: string;
  /**
   * `instanceable = true`, écrit parmi les métadonnées : le prim demande à partager ses descendants.
   * Sur un stage composé : la valeur de l'opinion la plus forte.
   */
  instanceable?: boolean;
  /**
   * Sur un stage composé : le prim est une instance (`prim.IsInstance()`), il est instanceable et porte un arc
   * de composition. `prototype` nomme le prototype dont il lit ses descendants, comme `prim.GetPrototype()`.
   */
  instance?: boolean;
  prototype?: string;
  /** Sur un stage composé : le prim est un descendant d'une instance, lu dans son prototype (`prim.IsInstanceProxy()`). */
  instanceProxy?: boolean;
  /** Sur un stage composé : les prim specs de ce prim, du plus fort au plus faible, comme `prim.GetPrimStack()`. */
  stack?: PrimSite[];
  /**
   * Sur un stage composé : les sites qui apportent des prim specs à ce prim, du plus fort au plus faible,
   * avec l'arc qui mène à chacun. Comme les nœuds de `prim.GetPrimIndex()` qui portent des specs.
   */
  arcs?: ArcSite[];
}

/** Un variant set d'un prim spec : son nom, et ses variants. */
export interface VariantSet {
  name: string;
  variants: Variant[];
}

/** Un variant : son nom, et ce qu'il écrit pour le prim (attributs, enfants), rangé comme un prim spec. */
export interface Variant {
  name: string;
  spec: Prim;
}

/** Le path d'un enfant : sous un variant (`/Tree{season=autumn}`), le nom suit l'accolade sans barre oblique. */
export function childPath(parent: string, name: string): string {
  if (parent.endsWith('}')) return parent + name;
  return `${parent === '/' ? '' : parent}/${name}`;
}

/** La cible d'une reference ou d'un payload : un fichier (vide pour le layer lui-même) et le path d'un prim (vide pour le default prim). */
export interface Reference {
  asset: string;
  primPath: string;
}

/** Un prim spec dans la pile d'un prim composé : le layer qui l'écrit, et le path où il l'écrit. */
export interface PrimSite {
  layer: string;
  spec: Prim;
  /** Le path du prim spec dans son layer ; absent s'il est celui du prim composé. */
  path?: string;
}

/** Le genre d'arc qui mène à un site : `root` pour le layer stack du stage lui-même. */
export type ArcType = 'root' | 'inherit' | 'variant' | 'reference' | 'payload' | 'specialize';

/** Un site d'un prim composé : l'arc qui y mène, le root layer de son layer stack, le path du prim dans ce layer stack. */
export interface ArcSite {
  arc: ArcType;
  layer: string;
  path: string;
}

/** Un nom de prim valide : lettres, chiffres et `_`, sans chiffre en tête (règle des identifiants USD). */
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function isValidName(name: string): boolean {
  return IDENTIFIER.test(name);
}

/** Les noms qui composent un chemin absolu : `/Decor/Balle` → ['Decor', 'Balle']. */
export function pathNames(path: string): string[] {
  if (!path.startsWith('/')) throw new Error(`Chemin relatif : ${path}`);
  const names = path.split('/').slice(1);
  if (path === '/') return [];
  for (const n of names) if (!isValidName(n)) throw new Error(`Nom de prim invalide dans ${path} : « ${n} »`);
  return names;
}

/** Le chemin du parent : `/Decor/Balle` → `/Decor` ; `/Decor` → `/` (la racine du stage). */
export function parentPath(path: string): string {
  const names = pathNames(path);
  return names.length <= 1 ? '/' : '/' + names.slice(0, -1).join('/');
}

export class Stage {
  /** Les prims placés directement sous le root `/`. */
  readonly rootPrims: Prim[] = [];
  /**
   * Le nom du default prim, tel que le fichier l'écrit (`defaultPrim = "Set"`) ; chaîne vide s'il n'y en a pas.
   * C'est une métadonnée du layer : elle nomme un prim placé sous le root.
   */
  defaultPrimName = '';
  /**
   * Le path du prim RenderSettings à rendre, tel que le fichier l'écrit (`renderSettingsPrimPath`) ; chaîne
   * vide s'il n'y en a pas. C'est une métadonnée du layer.
   */
  renderSettingsPrimPath = '';
  /**
   * La plage du plan et sa cadence, telles que le fichier les écrit parmi les métadonnées du layer
   * (`startTimeCode = 1`) ; `undefined` pour une métadonnée absente.
   */
  startTimeCode?: number;
  endTimeCode?: number;
  timeCodesPerSecond?: number;
  framesPerSecond?: number;
  /**
   * Les sublayers, tels que le layer les liste parmi ses métadonnées (`subLayers = [@lighting.usda@, @anim.usda@]`) :
   * des noms de fichiers, du plus fort au plus faible. Comme `layer.subLayerPaths`.
   */
  subLayers: string[] = [];
  /** Pour un stage composé de plusieurs layers : ses fichiers, son root layer, son edit target. */
  scene?: Scene;

  /** Comme `stage.GetStartTimeCode()` : 0 si le fichier ne l'écrit pas. */
  getStartTimeCode(): number {
    return this.startTimeCode ?? 0;
  }
  /** Comme `stage.GetEndTimeCode()` : 0 si le fichier ne l'écrit pas. */
  getEndTimeCode(): number {
    return this.endTimeCode ?? 0;
  }
  /** Comme `stage.HasAuthoredTimeCodeRange()` : le fichier écrit le début et la fin du plan. */
  hasAuthoredTimeCodeRange(): boolean {
    return this.startTimeCode !== undefined && this.endTimeCode !== undefined;
  }
  /** Comme `stage.GetFramesPerSecond()` : 24 si le fichier ne l'écrit pas. */
  getFramesPerSecond(): number {
    return this.framesPerSecond ?? 24;
  }
  /** Comme `stage.GetTimeCodesPerSecond()` : à défaut, `framesPerSecond` s'il est écrit, sinon 24. */
  getTimeCodesPerSecond(): number {
    return this.timeCodesPerSecond ?? this.framesPerSecond ?? 24;
  }

  /** Comme `stage.SetDefaultPrim(prim)` : le prim doit être placé directement sous le root. */
  setDefaultPrim(prim: Prim): void {
    if (parentPath(prim.path) !== '/') throw new Error(`Le default prim doit être sous le root : ${prim.path}`);
    this.defaultPrimName = prim.name;
  }

  /** Comme `stage.GetDefaultPrim()` ; `undefined` si le fichier n'en nomme pas, ou nomme un prim absent. */
  getDefaultPrim(): Prim | undefined {
    return this.defaultPrimName ? this.rootPrims.find((p) => p.name === this.defaultPrimName && p.specifier === 'def') : undefined;
  }

  /** Comme `Usd.Stage.CreateInMemory()` : un stage vide, sans fichier. */
  static createInMemory(): Stage {
    return new Stage();
  }

  /** Comme `stage.GetPrimAtPath(path)` ; `undefined` si aucun prim n'a ce chemin. */
  getPrimAtPath(path: string): Prim | undefined {
    let level = this.rootPrims;
    let prim: Prim | undefined;
    for (const name of pathNames(path)) {
      prim = level.find((p) => p.name === name);
      if (!prim) return undefined;
      level = prim.children;
    }
    return prim;
  }

  /**
   * Comme `stage.DefinePrim(path, typeName)` : crée le prim, et ses parents manquants (sans type), puis le rend.
   * Si le prim existe déjà, son type est remplacé.
   */
  definePrim(path: string, typeName = ''): Prim {
    const names = pathNames(path);
    if (!names.length) throw new Error('La racine « / » existe toujours : on ne la définit pas.');
    let level = this.rootPrims;
    let current = '';
    let prim!: Prim;
    for (const name of names) {
      current += '/' + name;
      let next = level.find((p) => p.name === name);
      if (!next) {
        next = { name, path: current, typeName: '', specifier: 'def', apiSchemas: [], attributes: [], children: [] };
        level.push(next);
      }
      prim = next;
      level = next.children;
    }
    prim.typeName = typeName;
    prim.specifier = 'def';
    return prim;
  }

  /**
   * Comme `stage.OverridePrim(path)` : rend le prim spec de ce path, créé comme `over` s'il manque, avec ses
   * parents manquants. Un prim spec déjà là reste tel quel : un `over` ne change ni le genre ni le type.
   */
  overridePrim(path: string): Prim {
    const names = pathNames(path);
    if (!names.length) throw new Error('La racine « / » existe toujours : on ne la modifie pas.');
    let level = this.rootPrims;
    let current = '';
    let prim!: Prim;
    for (const name of names) {
      current += '/' + name;
      let next = level.find((p) => p.name === name);
      if (!next) {
        next = { name, path: current, typeName: '', specifier: 'over', apiSchemas: [], attributes: [], children: [] };
        level.push(next);
      }
      prim = next;
      level = next.children;
    }
    return prim;
  }

  /**
   * Comme `stage.CreateClassPrim(path)` : crée un prim de genre `class`, sans type, placé sous le root.
   * Une class sert de modèle : elle n'est ni parcourue par `Traverse()` ni dessinée.
   */
  createClassPrim(path: string): Prim {
    const names = pathNames(path);
    if (names.length !== 1) throw new Error(`Une class se crée sous le root : ${path}`);
    let prim = this.rootPrims.find((p) => p.name === names[0]);
    if (!prim) {
      prim = { name: names[0], path, typeName: '', specifier: 'class', apiSchemas: [], attributes: [], children: [] };
      this.rootPrims.push(prim);
    }
    prim.specifier = 'class';
    return prim;
  }

  /** Comme `stage.TraverseAll()` : tous les prims, y compris ceux qu'aucun layer ne définit (`over` seuls) et les classes. */
  traverseAll(instanceProxies = false): Prim[] {
    const visit = (prims: Prim[]): Prim[] => prims.flatMap((p) => [p, ...(p.instance && !instanceProxies ? [] : visit(p.children))]);
    return visit(this.rootPrims);
  }

  /**
   * Comme `stage.Traverse()` : tous les prims, le parent avant ses enfants, les enfants dans l'ordre du fichier.
   * Les descendants d'une instance n'en font pas partie, sauf avec `instanceProxies`, comme
   * `stage.Traverse(Usd.TraverseInstanceProxies())`.
   */
  traverse(instanceProxies = false): Prim[] {
    const out: Prim[] = [];
    const unloaded = this.scene?.unloaded ?? [];
    const visit = (prims: Prim[]) => {
      for (const p of prims) {
        // Traverse() ne rend que les prims définis : un `over` seul ou une `class` n'en font pas partie.
        if (p.specifier !== 'def') continue;
        // Ni les prims dont le payload n'est pas chargé.
        if (unloaded.some((u) => p.path === u || p.path.startsWith(`${u}/`))) continue;
        out.push(p);
        if (!p.instance || instanceProxies) visit(p.children);
      }
    };
    visit(this.rootPrims);
    return out;
  }
}

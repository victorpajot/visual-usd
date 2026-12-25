/**
 * Mini moteur USD : le stage et ses prims, limités à ce que les leçons enseignent.
 *
 * Les noms suivent l'API Python de Pixar (pxr.Usd), en camelCase : `Usd.Stage.CreateInMemory()` devient
 * `Stage.createInMemory()`, `stage.DefinePrim()` devient `stage.definePrim()`. Chaque leçon a un script
 * Python (python/lecons) qui fait la même chose avec la vraie API ; la CI compare les deux résultats
 * (fixtures/lecons.json), donc ce que les schémas montrent est ce que USD fait.
 *
 * Simplification assumée à ce stade : un stage = un seul layer, sans composition. Les layers et les
 * arcs de composition arrivent avec les leçons qui les enseignent.
 */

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

  /** Comme `stage.Traverse()` : tous les prims, le parent avant ses enfants, les enfants dans l'ordre du fichier. */
  traverse(): Prim[] {
    const out: Prim[] = [];
    const visit = (prims: Prim[]) => {
      for (const p of prims) {
        // Traverse() ne rend que les prims définis : un `over` seul ou une `class` n'en font pas partie.
        if (p.specifier !== 'def') continue;
        out.push(p);
        visit(p.children);
      }
    };
    visit(this.rootPrims);
    return out;
  }
}

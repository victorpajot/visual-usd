/**
 * Les collections, comme `Usd.CollectionAPI`.
 *
 * Une collection est une liste nommée de prims, portée par un prim : `Usd.CollectionAPI.Apply(prim, "hero")`
 * inscrit `CollectionAPI:hero` dans ses `apiSchemas`. Ses membres sont décrits par deux relationships,
 * `collection:hero:includes` et `collection:hero:excludes`, et par l'attribut `collection:hero:expansionRule`,
 * qui dit jusqu'où va une inclusion : au prim nommé (`explicitOnly`), à ses descendants (`expandPrims`, le
 * fallback), ou à ses descendants et à leurs propriétés (`expandPrimsAndProperties`).
 *
 * Hors périmètre : `membershipExpression` (une collection décrite par une expression de paths) et les
 * collections incluses dans une autre collection.
 */
import { getAttribute } from './attributes';
import { getParentPath, hasPrefix, isPrimPath } from './path';
import { addTarget, getTargets } from './relationships';
import { applyAPI, getAppliedSchemas, instanceProperty } from './schemas';
import type { Prim, Stage } from './stage';

export const COLLECTION_API = 'CollectionAPI';
const PREFIX = 'collection';

export type ExpansionRule = 'explicitOnly' | 'expandPrims' | 'expandPrimsAndProperties';
/** Ce que la collection dit d'un path qu'elle nomme : sa règle d'inclusion, ou `exclude`. */
export type MembershipRule = ExpansionRule | 'exclude';
/** Comme `UsdCollectionMembershipQuery` : chaque path nommé par la collection, avec sa règle. */
export type MembershipQuery = Map<string, MembershipRule>;

const property = (name: string, suffix: string) => instanceProperty(PREFIX, name, suffix);

/** Comme `Usd.CollectionAPI.Apply(prim, name)` : inscrit la collection sur le prim spec. */
export function applyCollection(prim: Prim, name: string): void {
  applyAPI(prim, `${COLLECTION_API}:${name}`);
}

/** Comme `Usd.CollectionAPI.GetAllCollections(prim)` : les noms des collections du prim, dans l'ordre du fichier. */
export function getAllCollections(prim: Prim): string[] {
  // Celles que le type du prim porte d'office (`lightLink` et `shadowLink` d'une lampe), puis celles du fichier.
  return getAppliedSchemas(prim).filter((s) => s.startsWith(`${COLLECTION_API}:`)).map((s) => s.slice(COLLECTION_API.length + 1));
}

/** Comme `collection.GetCollectionPath()` : `/Set.collection:hero`, le path par lequel on désigne la collection. */
export function getCollectionPath(prim: Prim, name: string): string {
  return `${prim.path}.${property(name, '')}`;
}

/** Comme `collection.GetExpansionRuleAttr().Get()` : `expandPrims` quand rien n'est écrit. */
export function getExpansionRule(prim: Prim, name: string): ExpansionRule {
  return (getAttribute(prim, property(name, 'expansionRule'))?.value as ExpansionRule | undefined) ?? 'expandPrims';
}

/** Comme `collection.GetIncludesRel().GetTargets()`. */
export function getIncludes(prim: Prim, name: string): string[] {
  return getTargets(prim, property(name, 'includes'));
}

/** Comme `collection.GetExcludesRel().GetTargets()`. */
export function getExcludes(prim: Prim, name: string): string[] {
  return getTargets(prim, property(name, 'excludes'));
}

/**
 * Comme `collection.ComputeMembershipQuery()` : les paths inclus reçoivent la règle de la collection, les
 * paths exclus la règle `exclude`. Avec `includeRoot`, le root `/` compte parmi les paths inclus.
 */
export function computeMembershipQuery(prim: Prim, name: string): MembershipQuery {
  const rule = getExpansionRule(prim, name);
  const query: MembershipQuery = new Map();
  if (getAttribute(prim, property(name, 'includeRoot'))?.value === true) query.set('/', rule);
  for (const path of getIncludes(prim, name)) query.set(path, rule);
  for (const path of getExcludes(prim, name)) query.set(path, 'exclude');
  return query;
}

/**
 * Comme `query.IsPathIncluded(path)`. Le path nommé le plus proche décide : le path lui-même, sinon son
 * plus proche ancêtre. Un ancêtre inclus en `explicitOnly` n'apporte pas ses descendants ; en `expandPrims`,
 * il apporte les prims mais pas les propriétés. La question porte sur un path : le prim n'a pas à exister.
 */
export function isPathIncluded(query: MembershipQuery, path: string): boolean {
  for (let p = path; p; p = p === '/' ? '' : getParentPath(p)) {
    const rule = query.get(p);
    if (rule === undefined) continue;
    if (rule === 'exclude') return false;
    if (p === path) return true;
    return rule === 'expandPrimsAndProperties' || (rule === 'expandPrims' && isPrimPath(path));
  }
  return false;
}

/**
 * Comme `Usd.CollectionAPI.ComputeIncludedPaths(query, stage)` : les prims du stage que la collection
 * contient, triés par path. Le parcours est celui de `stage.Traverse()` : ni class, ni instance proxy, sauf
 * avec `instanceProxies` (`Usd.TraverseInstanceProxies()`). Les propriétés qu'apporte
 * `expandPrimsAndProperties` ne sont pas listées ici.
 */
export function computeIncludedPaths(stage: Stage, query: MembershipQuery, instanceProxies = false): string[] {
  const included = new Set<string>();
  const prims = stage.traverse(instanceProxies);
  for (const [path, rule] of query) {
    if (rule === 'exclude' || (path !== '/' && !isPrimPath(path))) continue;
    if (rule === 'explicitOnly') {
      if (prims.some((p) => p.path === path)) included.add(path);
      continue;
    }
    for (const prim of prims) if ((path === '/' || hasPrefix(prim.path, path)) && isPathIncluded(query, prim.path)) included.add(prim.path);
  }
  return [...included].sort();
}

/** pxr retire alors la cible avec une liste `delete rel` : le mini moteur ne l'écrit pas. */
const unsupported = (path: string) => new Error(`Le mini moteur ne retire pas une cible déjà écrite : ${path}`);

/**
 * Comme `collection.IncludePath(path)` sur un prim spec : sans effet si le path est déjà membre, sinon le
 * path rejoint `includes` (`prepend rel collection:hero:includes`). Hors périmètre : inclure un path que
 * `excludes` nomme.
 */
export function includePath(prim: Prim, name: string, path: string): void {
  if (isPathIncluded(computeMembershipQuery(prim, name), path)) return;
  if (getExcludes(prim, name).includes(path)) throw unsupported(path);
  addTarget(prim, property(name, 'includes'), path);
}

/**
 * Comme `collection.ExcludePath(path)` sur un prim spec : sans effet si la collection nomme déjà des paths
 * et que celui-ci n'est pas membre, sinon le path rejoint `excludes`. Hors périmètre : exclure un path que
 * `includes` nomme.
 */
export function excludePath(prim: Prim, name: string, path: string): void {
  const query = computeMembershipQuery(prim, name);
  if (query.size && !isPathIncluded(query, path)) return;
  if (getIncludes(prim, name).includes(path)) throw unsupported(path);
  addTarget(prim, property(name, 'excludes'), path);
}

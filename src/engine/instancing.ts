/**
 * L'instancing, comme `prim.SetInstanceable`, `prim.IsInstance`, `stage.GetPrototypes` dans pxr.
 *
 * Un prim instanceable qui porte un arc de composition (une reference, un payload, un inherit…) est une
 * instance : ses descendants ne sont pas composés pour lui, ils sont lus dans un prototype que partagent
 * toutes les instances faites des mêmes arcs. Le mini moteur garde ces descendants sous chaque instance, comme
 * pxr les rend en instance proxies : `stage.traverse()` ne les parcourt pas, les opinions locales écrites
 * sous l'instance ne comptent pas, et rien ne s'écrit sur eux.
 */
import type { Prim, Stage } from './stage';

/** Écrit `instanceable` sur un prim spec, comme `prim.SetInstanceable(on)`. */
export function setInstanceable(prim: Prim, on: boolean): void {
  prim.instanceable = on;
}

/** Comme `prim.IsInstanceable()` : la valeur de la métadonnée, `false` si rien ne l'écrit. */
export function isInstanceable(prim: Prim): boolean {
  return prim.instanceable === true;
}

/** Comme `prim.IsInstance()` : un prim instanceable qui porte un arc de composition. */
export function isInstance(prim: Prim): boolean {
  return prim.instance === true;
}

/** Comme `prim.IsInstanceProxy()` : un descendant d'une instance, lu dans le prototype. */
export function isInstanceProxy(prim: Prim): boolean {
  return prim.instanceProxy === true;
}

/** Un prototype : son path (`/__Prototype_1`, un nom que pxr ne garantit pas d'une ouverture à l'autre) et ses instances. */
export interface Prototype {
  path: string;
  instances: Prim[];
}

/** Comme `stage.GetPrototypes()`, chacun avec ses instances (`prototype.GetInstances()`), dans l'ordre du stage. */
export function getPrototypes(stage: Stage): Prototype[] {
  const found = new Map<string, Prim[]>();
  for (const prim of stage.traverse()) {
    if (!prim.instance || !prim.prototype) continue;
    found.set(prim.prototype, [...(found.get(prim.prototype) ?? []), prim]);
  }
  return [...found].map(([path, instances]) => ({ path, instances }));
}

/** L'instance dont ce prim est un descendant (`undefined` hors d'une instance). */
export function instanceOf(stage: Stage, prim: Prim): Prim | undefined {
  if (!prim.instanceProxy) return undefined;
  const names = prim.path.split('/').filter(Boolean);
  for (let k = names.length - 1; k > 0; k--) {
    const ancestor = stage.getPrimAtPath(`/${names.slice(0, k).join('/')}`);
    if (ancestor?.instance) return ancestor;
  }
  return undefined;
}

/** Comme `prim.GetChildren()` : une instance n'a pas d'enfant, ses descendants sont ceux du prototype. */
export function getChildren(prim: Prim): Prim[] {
  return prim.instance ? [] : prim.children;
}

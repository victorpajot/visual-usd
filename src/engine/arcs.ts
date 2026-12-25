/**
 * Les arcs de composition écrits sur un prim spec : references, payloads, inherits, specializes.
 * Chaque fonction suit l'appel pxr du même nom et écrit, comme lui, en fin de liste `prepend`.
 */
import type { Prim, Reference } from './stage';

function add(list: Reference[] | undefined, asset: string, primPath: string): Reference[] {
  const out = list ?? [];
  if (!out.some((r) => r.asset === asset && r.primPath === primPath)) out.push({ asset, primPath });
  return out;
}

/** Comme `prim.GetReferences().AddReference(asset, primPath)` ; sans `primPath`, la reference vise le default prim du fichier. */
export function addReference(prim: Prim, asset: string, primPath = ''): void {
  prim.references = add(prim.references, asset, primPath);
}

/** Comme `prim.GetReferences().AddInternalReference(primPath)` : une reference vers un prim du même layer stack. */
export function addInternalReference(prim: Prim, primPath: string): void {
  prim.references = add(prim.references, '', primPath);
}

/** Comme `prim.GetPayloads().AddPayload(asset, primPath)`. */
export function addPayload(prim: Prim, asset: string, primPath = ''): void {
  prim.payloads = add(prim.payloads, asset, primPath);
}

/** Comme `prim.GetInherits().AddInherit(path)`. */
export function addInherit(prim: Prim, path: string): void {
  prim.inherits = [...(prim.inherits ?? []).filter((p) => p !== path), path];
}

/** Comme `prim.GetSpecializes().AddSpecialize(path)`. */
export function addSpecialize(prim: Prim, path: string): void {
  prim.specializes = [...(prim.specializes ?? []).filter((p) => p !== path), path];
}

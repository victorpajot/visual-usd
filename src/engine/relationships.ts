/**
 * Les relationships, comme `prim.CreateRelationship(name)`, `rel.SetTargets(paths)`, `rel.GetTargets()`.
 *
 * Une relationship est une propriété qui désigne d'autres prims par leur path : `rel prototypes = </Set/A>`.
 * Dans un prim spec, elle se range avec les attributs, sous le type `rel` ; sa valeur est le texte de ses cibles.
 * Sur un stage composé, l'opinion la plus forte donne les cibles. Hors périmètre : la traduction des paths
 * d'un asset référencé vers le plan, et les listes `prepend`, `append`, `delete`.
 */
import { REL } from './attributes';
import type { Prim } from './stage';
import { relTargets } from './usda';

export interface Relationship {
  name: string;
  targets: string[];
}

const textOf = (targets: string[]) => (targets.length === 1 ? `<${targets[0]}>` : `[${targets.map((t) => `<${t}>`).join(', ')}]`);

/** Comme `prim.CreateRelationship(name).SetTargets(targets)` sur un prim spec. */
export function setTargets(prim: Prim, name: string, targets: string[]): void {
  const known = prim.attributes.find((a) => a.name === name);
  if (known) known.value = textOf(targets);
  else prim.attributes.push({ typeName: REL, name, qualifiers: [], value: textOf(targets) });
}

/** Comme `prim.GetRelationship(name).GetTargets()` : une liste vide sans relationship de ce nom. */
export function getTargets(prim: Prim, name: string): string[] {
  const rel = prim.attributes.find((a) => a.name === name && a.typeName === REL);
  return rel ? relTargets(rel.value) : [];
}

/** Comme `prim.GetAuthoredRelationships()`, par ordre alphabétique. */
export function getRelationships(prim: Prim): Relationship[] {
  return prim.attributes
    .filter((a) => a.typeName === REL)
    .map((a) => ({ name: a.name, targets: relTargets(a.value) }))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
}

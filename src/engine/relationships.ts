/**
 * Les relationships, comme `prim.CreateRelationship(name)`, `rel.SetTargets(paths)`, `rel.GetTargets()`.
 *
 * Une relationship est une propriété qui désigne d'autres prims par leur path : `rel prototypes = </Set/A>`.
 * Dans un prim spec, elle se range avec les attributs, sous le type `rel` ; sa valeur est le texte de ses cibles.
 * Sur un stage composé, l'opinion la plus forte donne les cibles. `rel.AddTarget(path)` écrit une liste
 * `prepend rel` : ses cibles se lisent comme celles d'une liste simple, une liste `delete rel` n'en donne pas.
 * Hors périmètre : la traduction des paths d'un asset référencé vers le plan, et le mélange des listes
 * `prepend`, `append`, `delete` de plusieurs layers.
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

const targetsOf = (rel: { value?: string; qualifiers: string[] }) => (rel.qualifiers.includes('delete') ? [] : relTargets(rel.value));

/** Comme `prim.GetRelationship(name).GetTargets()` : une liste vide sans relationship de ce nom. */
export function getTargets(prim: Prim, name: string): string[] {
  const rel = prim.attributes.find((a) => a.name === name && a.typeName === REL);
  return rel ? targetsOf(rel) : [];
}

/**
 * Comme `prim.CreateRelationship(name).AddTarget(target)` sur un prim spec : une relationship nouvelle s'écrit
 * `prepend rel` ; une cible déjà présente ne s'ajoute pas deux fois.
 */
export function addTarget(prim: Prim, name: string, target: string): void {
  const known = prim.attributes.find((a) => a.name === name);
  if (!known) prim.attributes.push({ typeName: REL, name, qualifiers: ['prepend'], value: textOf([target]) });
  else if (!targetsOf(known).includes(target)) {
    if (known.qualifiers.includes('delete')) known.qualifiers = ['prepend'];
    known.value = textOf([...targetsOf(known), target]);
  }
}

/** Comme `prim.GetAuthoredRelationships()`, par ordre alphabétique. */
export function getRelationships(prim: Prim): Relationship[] {
  return prim.attributes
    .filter((a) => a.typeName === REL)
    .map((a) => ({ name: a.name, targets: targetsOf(a) }))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
}

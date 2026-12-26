/**
 * Les variant sets, comme `prim.GetVariantSets()` et `Usd.VariantSet`.
 * Sur un prim spec (un layer) : créer un variant set, un variant, écrire dans un variant, choisir un variant.
 * Sur un prim composé : lire les noms, le variant retenu.
 */
import { childPath, type Prim, type Variant } from './stage';

/** Comme `prim.GetVariantSets().AddVariantSet(name)` : le variant set rejoint la liste du prim spec. */
export function addVariantSet(prim: Prim, name: string): void {
  if (!prim.variantSetNames?.includes(name)) prim.variantSetNames = [...(prim.variantSetNames ?? []), name];
  prim.variantSets ??= [];
  if (!prim.variantSets.some((set) => set.name === name)) prim.variantSets.push({ name, variants: [] });
}

/** Comme `variantSet.AddVariant(name)` : rend le variant, vide à sa création. Le fichier les range par nom. */
export function addVariant(prim: Prim, setName: string, name: string): Variant {
  addVariantSet(prim, setName);
  const set = prim.variantSets!.find((s) => s.name === setName)!;
  let variant = set.variants.find((v) => v.name === name);
  if (!variant) {
    variant = { name, spec: { name, path: `${prim.path}{${setName}=${name}}`, typeName: '', specifier: 'over', apiSchemas: [], attributes: [], children: [] } };
    set.variants.push(variant);
    set.variants.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  }
  return variant;
}

/**
 * Le prim spec d'un enfant dans un variant, comme ce que `stage.OverridePrim(path)` écrit dans un
 * `with variantSet.GetVariantEditContext():`.
 */
export function variantChild(variant: Variant, name: string): Prim {
  let child = variant.spec.children.find((c) => c.name === name);
  if (!child) {
    child = { name, path: childPath(variant.spec.path, name), typeName: '', specifier: 'over', apiSchemas: [], attributes: [], children: [] };
    variant.spec.children.push(child);
  }
  return child;
}

/** Comme `variantSet.SetVariantSelection(name)` sur un prim spec ; `null` efface le choix (`ClearVariantSelection`). */
export function setVariantSelection(prim: Prim, setName: string, name: string | null): void {
  const selections = { ...(prim.variantSelections ?? {}) };
  if (name === null || name === '') delete selections[setName];
  else selections[setName] = name;
  if (Object.keys(selections).length) prim.variantSelections = selections;
  else delete prim.variantSelections;
}

/** Comme `prim.GetVariantSets().GetNames()` sur un prim composé. */
export function getVariantSetNames(prim: Prim): string[] {
  return prim.variantSetNames ?? [];
}

/** Comme `variantSet.GetVariantNames()` sur un prim composé : les variants de tous ses prim specs, par ordre alphabétique. */
export function getVariantNames(prim: Prim, setName: string): string[] {
  const specs = prim.stack?.map((s) => s.spec) ?? [prim];
  const names = new Set<string>();
  for (const spec of specs) for (const variant of spec.variantSets?.find((set) => set.name === setName)?.variants ?? []) names.add(variant.name);
  return [...names].sort();
}

/** Comme `variantSet.GetVariantSelection()` : le variant que le stage retient, ou une chaîne vide. */
export function getVariantSelection(prim: Prim, setName: string): string {
  return prim.variantSelections?.[setName] ?? '';
}

/**
 * Les attributs d'un prim, tels que l'API les présente : ceux que le fichier écrit et ceux que ses schémas
 * apportent (son type, ses API schemas), chacun avec sa valeur et d'où elle vient.
 *
 * Les noms suivent l'API Python : `prim.GetAttribute(name)` devient `getAttribute(prim, name)`,
 * `attr.Set(value)` devient `setAttribute(prim, name, value)`.
 */
import type { Prim } from './stage';
import { primSchemaAttributes } from './schemas';
import { formatValue, isKnownType, matchesType, mismatchMessage, parseValue, type Value } from './values';

/** D'où vient la valeur lue : écrite dans le fichier (authored), fallback du schéma, ou aucune valeur. */
export type ValueSource = 'authored' | 'fallback' | 'none';

export interface AttributeView {
  name: string;
  /** Le type de valeur : `double`, `token`, `color3f[]`. */
  typeName: string;
  /** Comme `attr.Get()` ; `null` si l'attribut n'a ni valeur écrite ni fallback. */
  value: Value | null;
  /** Comme `attr.HasAuthoredValue()`. */
  authored: boolean;
  source: ValueSource;
  /** Le fallback du schéma, même quand une valeur écrite passe avant lui. */
  fallback?: Value;
  /** Vrai si le schéma du prim apporte cet attribut. */
  builtin: boolean;
  allowedTokens?: string[];
}

function view(prim: Prim, name: string): AttributeView | undefined {
  const schema = primSchemaAttributes(prim).find((a) => a.name === name);
  const written = prim.attributes.find((a) => a.name === name);
  if (!schema && !written) return undefined;
  const typeName = schema?.typeName ?? written!.typeName;
  let authoredValue: Value | undefined;
  if (written?.value !== undefined && isKnownType(typeName)) {
    try {
      authoredValue = parseValue(typeName, written.value);
    } catch {
      // Une valeur illisible pour ce type : on la traite comme absente plutôt que d'inventer.
    }
  }
  const authored = authoredValue !== undefined;
  const value = authored ? authoredValue! : (schema?.fallback ?? null);
  return {
    name,
    typeName,
    value,
    authored,
    source: authored ? 'authored' : schema?.fallback !== undefined ? 'fallback' : 'none',
    fallback: schema?.fallback,
    builtin: !!schema,
    allowedTokens: schema?.allowedTokens,
  };
}

/** Comme `prim.GetAttribute(name)` ; `undefined` si le prim n'a pas cet attribut. */
export function getAttribute(prim: Prim, name: string): AttributeView | undefined {
  return view(prim, name);
}

/** Comme `prim.GetAttributes()` : les attributs du schéma et ceux du fichier, par ordre alphabétique. */
export function getAttributes(prim: Prim): AttributeView[] {
  const names = new Set([...primSchemaAttributes(prim).map((a) => a.name), ...prim.attributes.map((a) => a.name)]);
  return [...names].sort().map((name) => view(prim, name)!);
}

/**
 * Comme `prim.GetAttribute(name).Set(value)` : écrit la valeur dans le fichier.
 * Lève une erreur, avec le message de pxr, si la valeur n'est pas du type de l'attribut.
 */
export function setAttribute(prim: Prim, name: string, value: Value): void {
  const schema = primSchemaAttributes(prim).find((a) => a.name === name);
  const written = prim.attributes.find((a) => a.name === name);
  const typeName = schema?.typeName ?? written?.typeName;
  if (!typeName) throw new Error(`Le prim ${prim.path} n'a pas d'attribut « ${name} »`);
  if (!matchesType(typeName, value)) throw new Error(mismatchMessage(`${prim.path}.${name}`, typeName, value));
  const text = formatValue(typeName, value);
  if (written) written.value = text;
  else prim.attributes.push({ name, typeName, value: text, qualifiers: schema?.uniform ? ['uniform'] : [] });
}

/**
 * Comme `prim.GetAttribute(name).Clear()` : retire la valeur du fichier. La ligne de l'attribut reste,
 * sans valeur (`double radius`), et la lecture retombe sur le fallback du schéma.
 */
export function clearAttribute(prim: Prim, name: string): void {
  const written = prim.attributes.find((a) => a.name === name);
  if (written) written.value = undefined;
}

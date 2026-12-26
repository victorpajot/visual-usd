/**
 * Les attributs d'un prim, tels que l'API les présente : ceux que le fichier écrit et ceux que ses schémas
 * apportent (son type, ses API schemas), chacun avec sa valeur et d'où elle vient.
 *
 * Les noms suivent l'API Python : `prim.GetAttribute(name)` devient `getAttribute(prim, name)`,
 * `attr.Set(value)` devient `setAttribute(prim, name, value)`.
 */
import type { Prim } from './stage';
import { primSchemaAttributes } from './schemas';
import { formatValue, isKnownType, matchesType, mismatchMessage, parseValue, valueAtTime, type Interpolation, type Value } from './values';

/**
 * D'où vient la valeur lue : des time samples du fichier (samples), de la valeur par défaut qu'il écrit
 * (authored), du fallback du schéma, ou de nulle part.
 */
/** Le mot qui ouvre une relationship dans un .usda, rangé à la place du type. */
export const REL = 'rel';

export type ValueSource = 'samples' | 'authored' | 'fallback' | 'none';

/**
 * Le moment de la lecture, comme `Usd.TimeCode` : un time code, ou `undefined` pour `Usd.TimeCode.Default()`,
 * qui demande la valeur par défaut, hors animation.
 */
export type TimeCode = number | undefined;

export interface AttributeView {
  name: string;
  /** Le type de valeur : `double`, `token`, `color3f[]`. */
  typeName: string;
  /** Comme `attr.Get(time)` ; `null` si l'attribut n'a ni valeur écrite ni fallback. */
  value: Value | null;
  /** Comme `attr.HasAuthoredValue()` : le fichier écrit une valeur par défaut ou des time samples. */
  authored: boolean;
  /** La valeur par défaut que le fichier écrit, s'il en écrit une : ce que rend `attr.Get()` sans time code. */
  defaultValue?: Value;
  /** Les time samples que le fichier écrit, par time code croissant ; `attr.GetTimeSamples()` en rend les time codes. */
  timeSamples: [number, Value][];
  source: ValueSource;
  /** Sur un stage composé de plusieurs layers : le nom du layer dont vient la valeur lue. */
  layer?: string;
  /** Sur un stage composé : les layers qui écrivent cet attribut, du plus fort au plus faible, comme `attr.GetPropertyStack()`. */
  stack?: string[];
  /** Le fallback du schéma, même quand une valeur écrite passe avant lui. */
  fallback?: Value;
  /** Vrai si le schéma du prim apporte cet attribut. */
  builtin: boolean;
  allowedTokens?: string[];
}

function view(prim: Prim, name: string, time?: TimeCode, interpolation?: Interpolation): AttributeView | undefined {
  const schema = primSchemaAttributes(prim).find((a) => a.name === name);
  const written = prim.attributes.find((a) => a.name === name);
  // Une relationship (`rel`) n'est pas un attribut : src/engine/relationships.ts la lit.
  if ((!schema && !written) || written?.typeName === REL) return undefined;
  const typeName = schema?.typeName ?? written!.typeName;
  let authoredValue: Value | undefined;
  if (written?.value !== undefined && isKnownType(typeName)) {
    try {
      authoredValue = parseValue(typeName, written.value);
    } catch {
      // Une valeur illisible pour ce type : on la traite comme absente plutôt que d'inventer.
    }
  }
  const timeSamples: [number, Value][] = [];
  if (isKnownType(typeName)) {
    for (const [sampleTime, text] of written?.timeSamples ?? []) {
      try {
        timeSamples.push([sampleTime, parseValue(typeName, text)]);
      } catch {
        // Un time sample illisible pour ce type est ignoré, comme une valeur par défaut illisible.
      }
    }
  }
  // À un time code, les time samples passent avant la valeur par défaut. Sans time code, ils ne comptent pas.
  const sampled = time !== undefined && timeSamples.length > 0;
  const hasDefault = authoredValue !== undefined;
  const value = sampled ? valueAtTime(typeName, timeSamples, time, interpolation) : hasDefault ? authoredValue! : (schema?.fallback ?? null);
  return {
    name,
    typeName,
    value,
    authored: hasDefault || timeSamples.length > 0,
    defaultValue: authoredValue,
    timeSamples,
    source: sampled ? 'samples' : hasDefault ? 'authored' : schema?.fallback !== undefined ? 'fallback' : 'none',
    layer: sampled ? written?.samplesLayer : hasDefault ? written?.valueLayer : undefined,
    stack: written?.stack?.map((s) => s.layer),
    fallback: schema?.fallback,
    builtin: !!schema,
    allowedTokens: schema?.allowedTokens,
  };
}

/**
 * Comme `prim.GetAttribute(name)` ; `undefined` si le prim n'a pas cet attribut. La valeur est lue au
 * time code donné (`attr.Get(time)`), ou hors animation sans time code (`attr.Get()`).
 */
export function getAttribute(prim: Prim, name: string, time?: TimeCode, interpolation?: Interpolation): AttributeView | undefined {
  return view(prim, name, time, interpolation);
}

/** Comme `prim.GetAttributes()` : les attributs du schéma et ceux du fichier, par ordre alphabétique. */
export function getAttributes(prim: Prim, time?: TimeCode, interpolation?: Interpolation): AttributeView[] {
  const names = new Set([...primSchemaAttributes(prim).map((a) => a.name), ...prim.attributes.filter((a) => a.typeName !== REL).map((a) => a.name)]);
  return [...names].sort().map((name) => view(prim, name, time, interpolation)!);
}

/**
 * Comme `prim.CreateAttribute(name, typeName)` ou un `Create…Attr()` de schéma : déclare l'attribut dans le
 * prim spec, sans valeur, s'il n'y est pas déjà. Sur un `over` sans type, c'est ce qui donne son type à l'attribut.
 */
export function createAttribute(prim: Prim, name: string, typeName: string, qualifiers: string[] = []): void {
  if (!prim.attributes.some((a) => a.name === name)) prim.attributes.push({ name, typeName, qualifiers });
}

/**
 * Comme `prim.GetAttribute(name).Set(value)` : écrit la valeur dans le fichier. Avec un time code,
 * comme `Set(value, time)` : écrit un time sample, sans toucher à la valeur par défaut.
 * Lève une erreur, avec le message de pxr, si la valeur n'est pas du type de l'attribut.
 */
export function setAttribute(prim: Prim, name: string, value: Value, time?: TimeCode): void {
  const schema = primSchemaAttributes(prim).find((a) => a.name === name);
  const written = prim.attributes.find((a) => a.name === name);
  const typeName = schema?.typeName ?? written?.typeName;
  if (!typeName) throw new Error(`Le prim ${prim.path} n'a pas d'attribut « ${name} »`);
  if (!matchesType(typeName, value)) throw new Error(mismatchMessage(`${prim.path}.${name}`, typeName, value));
  const text = formatValue(typeName, value);
  const target = written ?? { name, typeName, qualifiers: schema?.uniform ? ['uniform'] : [] };
  if (!written) prim.attributes.push(target);
  if (time === undefined) target.value = text;
  else target.timeSamples = [...(target.timeSamples ?? []).filter(([t]) => t !== time), [time, text] as [number, string]].sort((a, b) => a[0] - b[0]);
}

/**
 * Comme `prim.GetAttribute(name).Clear()` : retire du fichier la valeur par défaut et les time samples.
 * La ligne de l'attribut reste, sans valeur (`double radius`), et la lecture retombe sur le fallback du schéma.
 */
export function clearAttribute(prim: Prim, name: string): void {
  const written = prim.attributes.find((a) => a.name === name);
  if (!written) return;
  written.value = undefined;
  delete written.timeSamples;
}

/**
 * Comme `attr.GetResolveInfo(time).GetSource()`, tel que Python l'affiche : d'où le stage tire la valeur.
 * Une valeur par défaut ou des time samples écrits dans un layer, le fallback du schéma, ou rien.
 */
export function resolveInfoSource(view: AttributeView): string {
  return `Usd.ResolveInfoSource${{ samples: 'TimeSamples', authored: 'Default', fallback: 'Fallback', none: 'None' }[view.source]}`;
}

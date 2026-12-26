/**
 * Les valeurs d'attribut et leur écriture dans le .usda, pour les types que les leçons emploient.
 *
 * Un type de valeur se lit en deux morceaux : sa base (`double`, `token`, `color3f`) et, s'il finit par
 * `[]`, le fait que c'est un tableau. Une base à trois composantes (`color3f`, `float3`) s'écrit entre
 * parenthèses, un tableau entre crochets : `[(1, 0, 0), (0, 1, 0)]`. Un quaternion (`quatf`) a quatre
 * composantes, une matrice (`matrix4d`) quatre lignes de quatre nombres.
 */

/** Une valeur lue ou écrite : un nombre, un booléen, un texte, ou une liste de valeurs (triplet, tableau). */
export type Value = number | boolean | string | Value[];

const NUMBERS = new Set(['double', 'float', 'half', 'int', 'int64']);
/** Les types entiers. */
const INTEGERS = new Set(['int', 'int64']);
const TEXTS = new Set(['token', 'string']);
/** Les bases à trois composantes. */
const TRIPLETS = new Set(['color3f', 'color3d', 'float3', 'double3', 'point3f', 'normal3f', 'vector3f']);
/** Les bases à deux composantes (`int2` : une résolution) et à quatre (`float4` : une fenêtre). */
const PAIRS = new Set(['int2', 'float2', 'double2']);
const QUADS = new Set(['float4', 'double4']);
/** Les quaternions : la partie réelle, puis les trois imaginaires. */
const QUATERNIONS = new Set(['quatf', 'quatd', 'quath']);
const MATRIX = 'matrix4d';

export function isArrayType(typeName: string): boolean {
  return typeName.endsWith('[]');
}
/** La base d'un type : `color3f[]` → `color3f`. */
export function baseType(typeName: string): string {
  return isArrayType(typeName) ? typeName.slice(0, -2) : typeName;
}
export function isKnownType(typeName: string): boolean {
  const base = baseType(typeName);
  return NUMBERS.has(base) || TEXTS.has(base) || TRIPLETS.has(base) || PAIRS.has(base) || QUADS.has(base) || QUATERNIONS.has(base) || base === MATRIX || base === 'bool';
}

/** Le nom du type d'une valeur, tel que pxr le donne dans ses messages d'erreur. */
function kindOf(value: Value): string {
  if (typeof value === 'string') return 'string';
  if (typeof value === 'boolean') return 'bool';
  if (typeof value === 'number') return Number.isInteger(value) ? 'int' : 'double';
  return 'list';
}

function checkBase(base: string, value: Value): boolean {
  if (NUMBERS.has(base)) return typeof value === 'number' && (!INTEGERS.has(base) || Number.isInteger(value));
  if (TEXTS.has(base)) return typeof value === 'string';
  if (base === 'bool') return typeof value === 'boolean';
  const numbers = (v: Value, count: number) => Array.isArray(v) && v.length === count && v.every((c) => typeof c === 'number');
  if (base === MATRIX) return Array.isArray(value) && value.length === 4 && value.every((row) => numbers(row, 4));
  if (base === 'int2') return numbers(value, 2) && (value as number[]).every(Number.isInteger);
  return numbers(value, PAIRS.has(base) ? 2 : QUATERNIONS.has(base) || QUADS.has(base) ? 4 : 3);
}

/** Vrai si la valeur convient au type : `2` pour `double`, `[[1, 0, 0]]` pour `color3f[]`. */
export function matchesType(typeName: string, value: Value): boolean {
  const base = baseType(typeName);
  if (!isArrayType(typeName)) return checkBase(base, value);
  return Array.isArray(value) && value.every((v) => checkBase(base, v));
}

/** Le message de pxr quand `Set` reçoit une valeur d'un autre type. */
export function mismatchMessage(attributePath: string, typeName: string, value: Value): string {
  return `Type mismatch for <${attributePath}>: expected '${typeName}', got '${kindOf(value)}'`;
}

/** Les types dont chaque nombre tient sur 32 bits : un fallback de 0.53 y est rangé comme 0.5299999713897705. */
const SINGLES = new Set(['float', 'float2', 'float3', 'float4', 'color3f', 'color4f', 'normal3f', 'point3f', 'vector3f', 'texCoord2f', 'quatf']);

/** Le nombre le plus court qui désigne le même nombre sur 32 bits : c'est lui que pxr écrit dans un .usda (`0.53`). */
function shortest(value: number): number {
  const single = Math.fround(value);
  if (single !== value) return value;
  for (let digits = 1; digits <= 9; digits++) {
    const short = Number(value.toPrecision(digits));
    if (Math.fround(short) === single) return short;
  }
  return value;
}

function formatBase(base: string, value: Value): string {
  if (typeof value === 'string') return JSON.stringify(value);
  // Dans un .usda, un booléen s'écrit 1 ou 0.
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') return String(SINGLES.has(base) ? shortest(value) : value);
  // Une matrice s'écrit avec une espace à l'intérieur de ses parenthèses : `( (1, 0, 0, 0), … )`.
  if (base === MATRIX && Array.isArray(value[0])) return `( ${value.map((row) => formatBase(base, row)).join(', ')} )`;
  return `(${value.map((c) => formatBase(base, c)).join(', ')})`;
}

/** Le texte d'une valeur dans le .usda : `2`, `"invisible"`, `[(1, 0, 0)]`. */
export function formatValue(typeName: string, value: Value): string {
  const base = baseType(typeName);
  if (!isArrayType(typeName)) return formatBase(base, value);
  return `[${(value as Value[]).map((v) => formatBase(base, v)).join(', ')}]`;
}

/**
 * Ce que `print(attribut.Get())` affiche en Python : `2.0` pour un double, `inherited` pour un token,
 * `[(1, 0, 0)]` pour un tableau de couleurs, `None` quand l'attribut n'a pas de valeur.
 */
export function pythonText(typeName: string, value: Value | null): string {
  if (value === null) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'string') return value;
  // Un double est un float Python : il garde sa virgule, même entier.
  if (typeof value === 'number') return !INTEGERS.has(typeName) && Number.isInteger(value) ? value.toFixed(1) : String(value);
  if (TEXTS.has(baseType(typeName))) return `[${value.join(', ')}]`;
  return formatValue(typeName, value);
}

/**
 * Une couleur USD (`color3f`, trois nombres linéaires entre 0 et 1) vers la couleur d'écran `#rrggbb`,
 * et retour. L'écran attend du sRGB : chaque composante passe par la courbe sRGB.
 */
export function colorToHex(color: number[]): string {
  const toScreen = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  return '#' + color.map((x) => Math.round(Math.min(1, Math.max(0, toScreen(x))) * 255).toString(16).padStart(2, '0')).join('');
}
export function hexToColor(hex: string): [number, number, number] {
  const toLinear = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  // Deux décimales suffisent à l'œil, et gardent des valeurs lisibles dans le fichier.
  const channel = (k: number) => Math.round(toLinear(parseInt(hex.slice(1 + 2 * k, 3 + 2 * k), 16) / 255) * 100) / 100;
  return [channel(0), channel(1), channel(2)];
}

/** Lit le texte d'une valeur du .usda. Lève une erreur si le texte ne convient pas au type. */
export function parseValue(typeName: string, text: string): Value {
  let pos = 0;
  const fail = (): never => {
    throw new Error(`« ${text} » n'est pas une valeur de type ${typeName}`);
  };
  const skip = () => {
    while (text[pos] === ' ') pos++;
  };
  function read(): Value {
    skip();
    const c = text[pos];
    if (c === '(' || c === '[') {
      const close = c === '(' ? ')' : ']';
      pos++;
      const items: Value[] = [];
      skip();
      while (pos < text.length && text[pos] !== close) {
        items.push(read());
        skip();
        if (text[pos] === ',') pos++;
        skip();
      }
      if (text[pos] !== close) fail();
      pos++;
      return items;
    }
    if (c === '"' || c === "'") {
      const end = text.indexOf(c, pos + 1);
      if (end < 0) fail();
      const s = text.slice(pos + 1, end);
      pos = end + 1;
      return s;
    }
    const m = /^[^\s,()[\]]+/.exec(text.slice(pos));
    if (!m) return fail();
    pos += m[0].length;
    if (m[0] === 'true' || m[0] === 'false') return m[0] === 'true';
    const n = Number(m[0]);
    return Number.isNaN(n) ? fail() : n;
  }
  let value = read();
  skip();
  if (pos < text.length) fail();
  // Un booléen s'écrit aussi 1 ou 0.
  if (baseType(typeName) === 'bool' && typeof value === 'number') value = value !== 0;
  if (!matchesType(typeName, value)) fail();
  return value;
}

/** Comme `Usd.InterpolationType` : entre deux time samples, la valeur est interpolée (`linear`) ou tenue (`held`). */
export type Interpolation = 'linear' | 'held';

/**
 * Vrai si USD interpole ce type entre deux time samples : les nombres à virgule et ce qui en est fait
 * (triplets, matrices, tableaux). Un `token`, un `string`, un `bool` ou un `int` est toujours tenu.
 * Hors périmètre : les quaternions, que pxr interpole le long d'un arc (slerp) ; ici ils sont tenus.
 */
export function isInterpolable(typeName: string): boolean {
  const base = baseType(typeName);
  return base === 'double' || base === 'float' || base === 'half' || TRIPLETS.has(base) || base === MATRIX;
}

function mix(a: Value, b: Value, u: number): Value | undefined {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * u;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return undefined;
  const out: Value[] = [];
  for (let k = 0; k < a.length; k++) {
    const item = mix(a[k], b[k], u);
    if (item === undefined) return undefined;
    out.push(item);
  }
  return out;
}

/**
 * Comme `attr.Get(time)` pour un attribut qui porte des time samples (triés par time code croissant) :
 * avant le premier, sa valeur ; après le dernier, la sienne ; entre deux, l'interpolation des deux voisins,
 * ou la valeur du précédent si le type ne s'interpole pas ou si le stage tient les valeurs (`held`).
 * Deux tableaux de longueurs différentes ne s'interpolent pas : le précédent est tenu.
 */
export function valueAtTime(typeName: string, samples: [number, Value][], time: number, interpolation: Interpolation = 'linear'): Value {
  if (time <= samples[0][0]) return samples[0][1];
  const last = samples[samples.length - 1];
  if (time >= last[0]) return last[1];
  let k = 0;
  while (samples[k + 1][0] <= time) k++;
  const [t0, lower] = samples[k];
  const [t1, upper] = samples[k + 1];
  if (interpolation === 'held' || !isInterpolable(typeName) || time === t0) return lower;
  return mix(lower, upper, (time - t0) / (t1 - t0)) ?? lower;
}

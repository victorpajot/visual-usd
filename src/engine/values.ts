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

const NUMBERS = new Set(['double', 'float', 'half', 'int']);
const TEXTS = new Set(['token', 'string']);
/** Les bases à trois composantes. */
const TRIPLETS = new Set(['color3f', 'color3d', 'float3', 'double3', 'point3f', 'normal3f', 'vector3f']);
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
  return NUMBERS.has(base) || TEXTS.has(base) || TRIPLETS.has(base) || QUATERNIONS.has(base) || base === MATRIX || base === 'bool';
}

/** Le nom du type d'une valeur, tel que pxr le donne dans ses messages d'erreur. */
function kindOf(value: Value): string {
  if (typeof value === 'string') return 'string';
  if (typeof value === 'boolean') return 'bool';
  if (typeof value === 'number') return Number.isInteger(value) ? 'int' : 'double';
  return 'list';
}

function checkBase(base: string, value: Value): boolean {
  if (NUMBERS.has(base)) return typeof value === 'number' && (base !== 'int' || Number.isInteger(value));
  if (TEXTS.has(base)) return typeof value === 'string';
  if (base === 'bool') return typeof value === 'boolean';
  const numbers = (v: Value, count: number) => Array.isArray(v) && v.length === count && v.every((c) => typeof c === 'number');
  if (base === MATRIX) return Array.isArray(value) && value.length === 4 && value.every((row) => numbers(row, 4));
  return numbers(value, QUATERNIONS.has(base) ? 4 : 3);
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

function formatBase(base: string, value: Value): string {
  if (typeof value === 'string') return JSON.stringify(value);
  // Dans un .usda, un booléen s'écrit 1 ou 0.
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') return String(value);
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
  if (typeof value === 'number') return typeName !== 'int' && Number.isInteger(value) ? value.toFixed(1) : String(value);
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

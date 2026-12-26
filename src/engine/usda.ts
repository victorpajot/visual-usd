/**
 * Le format texte d'USD (.usda) : écriture et lecture, pour le sous-ensemble que les leçons emploient
 * (prims imbriqués, attributs typés et leurs time samples, `defaultPrim`, `subLayers`, la plage du plan et sa
 * cadence parmi les métadonnées du layer, `apiSchemas` et les arcs de composition parmi celles d'un prim).
 *
 * `exportToString` rend, caractère pour caractère, ce que rend `stage.GetRootLayer().ExportToString()`
 * avec usd-core : la CI le vérifie (python/tests).
 */
import { Stage, childPath, isValidName, type Attribute, type Prim, type Reference, type Specifier, type VariantSet } from './stage';
import { formatValue, isKnownType, parseValue } from './values';

const INDENT = '    ';
/** Ce qui suit le nom d'un attribut pour écrire ses connexions : `outputs:surface.connect`. */
const CONNECT = '.connect';
/** La valeur d'une relationship bloquée. */
const BLOCKED = 'None';

/** Les cibles d'une relationship, lues dans le texte de sa valeur : `</Set/A>` ou `[</Set/A>, </Set/B>]`. */
export function relTargets(value: string | undefined): string[] {
  return [...(value ?? '').matchAll(/<([^<>]*)>/g)].map((m) => m[1]);
}

function writeAttribute(a: Attribute, pad: string): string {
  const head = [...a.qualifiers, a.typeName, a.name].join(' ');
  if (a.typeName === 'rel') {
    // Une relationship : une cible sur la ligne, plusieurs en liste, une par ligne, chacune suivie d'une virgule.
    const targets = relTargets(a.value);
    if (a.value === undefined) return `${pad}${head}\n`;
    // `rel material:binding = None` : une relationship bloquée, sans cible, comme `rel.SetTargets([])` l'écrit.
    if (a.value === BLOCKED) return `${pad}${head} = ${BLOCKED}\n`;
    if (targets.length === 1) return `${pad}${head} = <${targets[0]}>\n`;
    return `${pad}${head} = [\n${targets.map((t) => `${pad}${INDENT}<${t}>,\n`).join('')}${pad}]\n`;
  }
  // Les métadonnées de l'attribut suivent sa valeur, entre parenthèses : l'interpolation d'un primvar.
  const meta = a.interpolation ? ` (\n${pad}${INDENT}interpolation = "${a.interpolation}"\n${pad})` : '';
  if (a.connections?.length) {
    // Les connexions suivent la valeur, sur leur propre ligne ; un attribut sans valeur n'écrit que ses connexions.
    const targets = a.connections.length === 1 ? `<${a.connections[0]}>` : `[\n${a.connections.map((t) => `${pad}${INDENT}<${t}>,\n`).join('')}${pad}]`;
    return `${a.value !== undefined ? `${pad}${head} = ${a.value}${meta}\n` : ''}${pad}${head}${CONNECT} = ${targets}\n`;
  }
  if (!a.timeSamples?.length) return `${pad}${head}${a.value !== undefined ? ` = ${a.value}` : ''}${meta}\n`;
  // La valeur par défaut d'abord, si le fichier en écrit une, puis les time samples : un par ligne.
  const samples = a.timeSamples.map(([time, value]) => `${pad}${INDENT}${time}: ${value},\n`).join('');
  return `${a.value !== undefined ? `${pad}${head} = ${a.value}\n` : ''}${pad}${head}.timeSamples = {\n${samples}${pad}}\n`;
}

/**
 * Les métadonnées d'un prim spec, une par ligne, par ordre alphabétique de leur champ comme pxr les écrit :
 * les API schemas (`Apply`), les arcs de composition (inherits, payload, references, specializes), puis le
 * variant choisi pour chaque variant set et la liste des variant sets.
 */
function writeMetadata(prim: Prim, pad: string): string {
  const inner = pad + INDENT;
  const listOp = (name: string, items: string[]) => (items.length === 1 ? `${inner}prepend ${name} = ${items[0]}\n` : `${inner}prepend ${name} = [\n${items.map((item) => `${inner}${INDENT}${item}`).join(',\n')}\n${inner}]\n`);
  const target = (r: Reference) => `${r.asset ? `@${r.asset}@` : ''}${r.primPath ? `<${r.primPath}>` : ''}`;
  let metadata = '';
  if (prim.apiSchemas.length) metadata += `${inner}prepend apiSchemas = [${prim.apiSchemas.map((s) => `"${s}"`).join(', ')}]\n`;
  if (prim.inherits?.length) metadata += listOp('inherits', prim.inherits.map((path) => `<${path}>`));
  if (prim.instanceable !== undefined) metadata += `${inner}instanceable = ${prim.instanceable}\n`;
  if (prim.kind) metadata += `${inner}kind = "${prim.kind}"\n`;
  if (prim.payloads?.length) metadata += listOp('payload', prim.payloads.map(target));
  if (prim.references?.length) metadata += listOp('references', prim.references.map(target));
  if (prim.specializes?.length) metadata += listOp('specializes', prim.specializes.map((path) => `<${path}>`));
  const selections = Object.entries(prim.variantSelections ?? {}).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  if (selections.length) metadata += `${inner}variants = {\n${selections.map(([set, name]) => `${inner}${INDENT}string ${set} = "${name}"\n`).join('')}${inner}}\n`;
  const sets = (prim.variantSetNames ?? []).map((name) => `"${name}"`);
  if (sets.length) metadata += `${inner}prepend variantSets = ${sets.length === 1 ? sets[0] : `[${sets.join(', ')}]`}\n`;
  return metadata;
}

/** Les attributs, par ordre alphabétique comme USD les écrit, quel que soit l'ordre où ils ont été créés. */
function writeAttributes(prim: Prim, pad: string): string {
  const attributes = [...prim.attributes].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return attributes.map((a) => writeAttribute(a, pad)).join('');
}

/**
 * Les variant sets d'un prim spec, à la suite de ses enfants : un bloc par variant set, dans l'ordre de leur
 * liste, ses variants par ordre alphabétique. Chaque variant écrit ses attributs puis ses enfants, comme un prim.
 */
function writeVariantSets(prim: Prim, depth: number): string {
  const pad = INDENT.repeat(depth);
  const order = prim.variantSetNames ?? [];
  const sets = [...(prim.variantSets ?? [])].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  let out = '';
  for (const set of sets) {
    out += `${pad}variantSet "${set.name}" = {\n`;
    for (const variant of [...set.variants].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const metadata = writeMetadata(variant.spec, pad + INDENT);
      out += `${pad}${INDENT}"${variant.name}"${metadata ? ` (\n${metadata}${pad}${INDENT})` : ''} {\n`;
      const attributes = writeAttributes(variant.spec, pad + INDENT + INDENT);
      const children = variant.spec.children.map((c) => writePrim(c, depth + 2) + '\n').join('');
      out += attributes + (attributes ? '\n' : '') + children + writeVariantSets(variant.spec, depth + 2);
      if (!attributes && !children) out += '\n';
      out += `${pad}${INDENT}}\n`;
    }
    out += `${pad}}\n`;
  }
  return out;
}

function writePrim(prim: Prim, depth: number): string {
  const pad = INDENT.repeat(depth);
  let head = [prim.specifier, prim.typeName, `"${prim.name}"`].filter(Boolean).join(' ');
  const metadata = writeMetadata(prim, pad);
  if (metadata) head += ` (\n${metadata}${pad})`;
  let body = '';
  body += writeAttributes(prim, pad + INDENT);
  // Une ligne vide sépare les attributs des prims enfants, et les prims enfants entre eux.
  const children = prim.children.map((c) => writePrim(c, depth + 1));
  if (prim.attributes.length && children.length) body += '\n';
  body += children.join('\n');
  // Les variant sets suivent les enfants, sans ligne vide.
  body += writeVariantSets(prim, depth + 1);
  return `${pad}${head}\n${pad}{\n${body}${pad}}\n`;
}

/** Le texte .usda d'un prim seul, avec ses attributs et sans ses enfants : de quoi montrer ce que le fichier écrit pour lui. */
export function exportPrimToString(prim: Prim): string {
  return writePrim({ ...prim, children: [] }, 0);
}

/** Le texte d'un prim spec et de ses enfants, tel que le layer l'écrit. */
export function exportPrimTreeToString(prim: Prim): string {
  return writePrim(prim, 0);
}

/**
 * Le texte .usda d'un layer. Pour un stage composé de plusieurs layers, celui de son root layer, comme
 * `stage.GetRootLayer().ExportToString()`.
 */
export function exportToString(stage: Stage): string {
  if (stage.scene) return exportToString(stage.scene.files[stage.scene.root]);
  // Les métadonnées du layer, par ordre alphabétique, comme pxr les écrit. La liste des sublayers : un par ligne.
  const subLayers = stage.subLayers.length ? `[\n${stage.subLayers.map((name) => `${INDENT}${INDENT}@${name}@`).join(',\n')}\n${INDENT}]` : undefined;
  const fields: [string, string | number | undefined][] = [
    ['defaultPrim', stage.defaultPrimName ? `"${stage.defaultPrimName}"` : undefined],
    ['endTimeCode', stage.endTimeCode],
    ['framesPerSecond', stage.framesPerSecond],
    ['renderSettingsPrimPath', stage.renderSettingsPrimPath ? `"${stage.renderSettingsPrimPath}"` : undefined],
    ['startTimeCode', stage.startTimeCode],
    ['subLayers', subLayers],
    ['timeCodesPerSecond', stage.timeCodesPerSecond],
  ];
  const lines = fields.filter(([, value]) => value !== undefined).map(([name, value]) => `${INDENT}${name} = ${value}\n`);
  const metadata = lines.length ? `(\n${lines.join('')})\n` : '';
  return '#usda 1.0\n' + metadata + '\n' + stage.rootPrims.map((p) => writePrim(p, 0) + '\n').join('');
}

/** Une erreur de lecture, avec sa ligne (à partir de 1) pour la montrer dans l'éditeur. */
export class UsdaError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

type Token = { kind: 'word' | 'string' | 'punct'; text: string; line: number };

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let line = 1;
  let i = 0;
  while (i < source.length) {
    const c = source[i];
    if (c === '\n') {
      line++;
      i++;
    } else if (/\s/.test(c)) {
      i++;
    } else if (c === '#') {
      while (i < source.length && source[i] !== '\n') i++;
    } else if (c === '"' || c === "'") {
      const triple = source.startsWith(c.repeat(3), i);
      const quote = triple ? c.repeat(3) : c;
      const start = line;
      let j = i + quote.length;
      while (j < source.length && !source.startsWith(quote, j)) {
        if (source[j] === '\\') j++;
        if (source[j] === '\n') {
          if (!triple) throw new UsdaError('Guillemet non fermé', start);
          line++;
        }
        j++;
      }
      if (j >= source.length) throw new UsdaError('Guillemet non fermé', start);
      tokens.push({ kind: 'string', text: source.slice(i, j + quote.length), line: start });
      i = j + quote.length;
    } else if ('{}()[]=,;'.includes(c)) {
      tokens.push({ kind: 'punct', text: c, line });
      i++;
    } else {
      let j = i;
      while (j < source.length && !/[\s{}()[\]=,;"'#]/.test(source[j])) j++;
      tokens.push({ kind: 'word', text: source.slice(i, j), line });
      i = j;
    }
  }
  return tokens;
}

const SPECIFIERS = new Set<string>(['def', 'over', 'class']);
// `prepend`, `append`, `add`, `delete` : devant une relationship, ce que `rel.AddTarget(path)` écrit.
const QUALIFIERS = new Set<string>(['custom', 'uniform', 'varying', 'config', 'prepend', 'append', 'add', 'delete']);
const CLOSERS: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
const TIME_SAMPLES = '.timeSamples';
/** Les métadonnées du layer qui portent un nombre : la plage du plan et sa cadence. */
const LAYER_NUMBERS = ['startTimeCode', 'endTimeCode', 'timeCodesPerSecond', 'framesPerSecond'] as const;

/** Lit un texte .usda et rend le stage. Lève `UsdaError` (avec la ligne) si le texte n'est pas lisible. */
type PrimMetadata = Pick<Prim, 'apiSchemas' | 'references' | 'payloads' | 'inherits' | 'specializes' | 'variantSetNames' | 'variantSelections' | 'kind' | 'instanceable'>;

export function parseUsda(source: string): Stage {
  if (!/^#usda \d+\.\d+/.test(source)) throw new UsdaError('La première ligne doit être « #usda 1.0 »', 1);
  const tokens = tokenize(source);
  const lastLine = source.split('\n').length;
  let pos = 0;
  const peek = () => tokens[pos];
  const lineHere = () => peek()?.line ?? lastLine;
  const is = (text: string) => peek()?.text === text && peek()?.kind !== 'string';

  /** Saute un groupe équilibré ( … ), [ … ] ou { … } et rend son texte, tel qu'il s'écrit sur une ligne. */
  function group(): string {
    const open = tokens[pos++];
    const close = CLOSERS[open.text];
    let text = open.text;
    while (pos < tokens.length && !is(close)) {
      const piece = peek().kind === 'punct' && peek().text in CLOSERS ? group() : tokens[pos++].text;
      text += (piece === ',' || text.endsWith(open.text) ? '' : ' ') + piece;
      if (piece === ',') text = text.trimEnd();
    }
    if (pos >= tokens.length) throw new UsdaError(`« ${open.text} » jamais refermé`, open.line);
    pos++;
    return text + close;
  }

  /**
   * Les métadonnées d'un prim, entre parenthèses : la liste `apiSchemas` et les arcs de composition
   * (`references`, `payload`, `inherits`, `specializes`). `prepend`, `append`, `add` ou rien devant : les
   * éléments listés rejoignent la liste, dans l'ordre du fichier ; `delete` les retire. Le reste est lu et ignoré.
   */
  function primMetadata(): PrimMetadata {
    const start = pos;
    group();
    const end = pos - 1;
    const out: PrimMetadata = { apiSchemas: [] };
    const pathOf = (tok: Token): string => {
      if (tok.kind !== 'word' || !/^<\/[^<>]*>$/.test(tok.text)) throw new UsdaError('Un path de prim s\'écrit entre chevrons : </Set/Props>', tok.line);
      return tok.text.slice(1, -1);
    };
    const referenceOf = (tok: Token): Reference => {
      const match = tok.kind === 'word' ? /^(?:@([^@]*)@)?(?:<(\/[^<>]*)>)?$/.exec(tok.text) : null;
      if (!match || (!match[1] && !match[2])) throw new UsdaError('Une reference s\'écrit @fichier.usda@, @fichier.usda@</Prim> ou </Prim>', tok.line);
      return { asset: match[1] ?? '', primPath: match[2] ?? '' };
    };
    let depth = 0;
    for (let k = start + 1; k < end; k++) {
      const tok = tokens[k];
      if (tok.kind === 'punct' && tok.text in CLOSERS) depth++;
      else if (tok.kind === 'punct' && Object.values(CLOSERS).includes(tok.text)) depth--;
      if (depth > 0 || tok.kind !== 'word' || tokens[k + 1]?.text !== '=' || tokens[k + 1].kind !== 'punct') continue;
      const removed = tokens[k - 1]?.kind === 'word' && tokens[k - 1].text === 'delete';
      // La valeur : un élément seul, ou une liste entre crochets.
      const items: Token[] = [];
      if (tokens[k + 2]?.kind === 'punct' && tokens[k + 2].text === '[') {
        for (let j = k + 3; j < end && !(tokens[j].kind === 'punct' && tokens[j].text === ']'); j++) {
          // Un décalage de temps peut suivre une reference, entre parenthèses : il est lu, sans être retenu.
          if (tokens[j].kind === 'punct' && tokens[j].text === '(') while (j < end && tokens[j].text !== ')') j++;
          else if (tokens[j].kind !== 'punct') items.push(tokens[j]);
        }
      } else if (tokens[k + 2] && tokens[k + 2].kind !== 'punct') items.push(tokens[k + 2]);
      const merge = <T,>(list: T[] | undefined, added: T[], key: (item: T) => string): T[] => {
        const kept = (list ?? []).filter((item) => !added.some((a) => key(a) === key(item)));
        return removed ? kept : [...kept, ...added];
      };
      if (tok.text === 'apiSchemas') {
        if (tokens[k + 2]?.text !== '[' || tokens[k + 2].kind !== 'punct') throw new UsdaError('apiSchemas attend une liste de noms : ["VisibilityAPI"]', tok.line);
        const names = items.map((item) => {
          if (item.kind !== 'string') throw new UsdaError('Un nom de schéma s\'écrit entre guillemets', item.line);
          return item.text.slice(1, -1);
        });
        out.apiSchemas = merge(out.apiSchemas, names, String);
      } else if (tok.text === 'references' || tok.text === 'payload') {
        const field = tok.text === 'references' ? 'references' : 'payloads';
        out[field] = merge(out[field], items.map(referenceOf), (r) => `${r.asset}|${r.primPath}`);
      } else if (tok.text === 'inherits' || tok.text === 'specializes') {
        out[tok.text] = merge(out[tok.text], items.map(pathOf), String);
      } else if (tok.text === 'instanceable') {
        // `instanceable = true` : un booléen.
        if (items[0]?.kind !== 'word' || !['true', 'false'].includes(items[0].text)) throw new UsdaError('instanceable attend true ou false', tok.line);
        out.instanceable = items[0].text === 'true';
      } else if (tok.text === 'kind') {
        // `kind = "component"` : un seul nom, entre guillemets.
        if (items[0]?.kind !== 'string') throw new UsdaError('kind attend un nom entre guillemets : "component"', tok.line);
        out.kind = items[0].text.slice(1, -1);
      } else if (tok.text === 'variantSets') {
        const names = items.map((item) => {
          if (item.kind !== 'string') throw new UsdaError('Un nom de variant set s\'écrit entre guillemets', item.line);
          return item.text.slice(1, -1);
        });
        out.variantSetNames = merge(out.variantSetNames, names, String);
      } else if (tok.text === 'variants') {
        // `variants = { string season = "summer" }` : un choix par variant set.
        if (tokens[k + 2]?.text !== '{' || tokens[k + 2].kind !== 'punct') throw new UsdaError('variants attend un dictionnaire : { string season = "summer" }', tok.line);
        const selections: Record<string, string> = {};
        let j = k + 3;
        for (; j < end && !(tokens[j].kind === 'punct' && tokens[j].text === '}'); j++) {
          if (tokens[j].kind === 'word' && tokens[j + 1]?.kind === 'word' && tokens[j + 2]?.text === '=' && tokens[j + 3]?.kind === 'string') {
            selections[tokens[j + 1].text] = tokens[j + 3].text.slice(1, -1);
            j += 3;
          }
        }
        if (Object.keys(selections).length) out.variantSelections = selections;
      }
    }
    for (const field of ['references', 'payloads', 'inherits', 'specializes', 'variantSetNames'] as const) if (!out[field]?.length) delete out[field];
    return out;
  }

  function value(): string {
    const t = peek();
    if (!t) throw new UsdaError('Valeur attendue après « = »', lastLine);
    if (t.kind === 'punct' && t.text in CLOSERS) return group();
    if (t.kind === 'punct') throw new UsdaError(`Valeur attendue, « ${t.text} » trouvé`, t.line);
    pos++;
    return t.text;
  }

  /** Le dictionnaire des time samples : `{ 1: (0, 2, 0), 4: (0, 5, 0), }`, rendu trié par time code. */
  function timeSamples(typeName: string, line: number): [number, string][] {
    if (!is('=') || tokens[pos + 1]?.text !== '{') throw new UsdaError('Les time samples s\'écrivent « = { time code: valeur, } »', line);
    const open = tokens[(pos += 2) - 1];
    const samples = new Map<number, string>();
    while (pos < tokens.length && !is('}')) {
      const timeTok = tokens[pos++];
      // Le time code et ses deux-points arrivent collés (`1:`) ou séparés (`1 :`).
      let timeText = timeTok.text;
      if (timeText.endsWith(':')) timeText = timeText.slice(0, -1);
      else if (is(':')) pos++;
      else throw new UsdaError(`Time code attendu, suivi de « : » (« ${timeTok.text} » trouvé)`, timeTok.line);
      const time = Number(timeText);
      if (timeTok.kind !== 'word' || timeText === '' || Number.isNaN(time)) throw new UsdaError(`« ${timeText} » n'est pas un time code`, timeTok.line);
      let text = value();
      if (isKnownType(typeName)) {
        try {
          const parsed = parseValue(typeName, text);
          if (typeName === 'matrix4d') text = formatValue(typeName, parsed);
        } catch (e) {
          throw new UsdaError((e as Error).message, timeTok.line);
        }
      }
      samples.set(time, text);
      if (is(',')) pos++;
    }
    if (pos >= tokens.length) throw new UsdaError('« { » des time samples jamais refermé', open.line);
    pos++;
    return [...samples].sort((a, b) => a[0] - b[0]);
  }

  function prims(parent: string, closing: boolean): { prims: Prim[]; attributes: Attribute[]; variantSets: VariantSet[] } {
    const out: Prim[] = [];
    const attributes: Attribute[] = [];
    const variantSets: VariantSet[] = [];
    while (pos < tokens.length) {
      const t = peek();
      if (is('}')) {
        if (!closing) throw new UsdaError('« } » en trop', t.line);
        return { prims: out, attributes, variantSets };
      }
      if (is(';')) {
        pos++;
      } else if (t.kind === 'word' && SPECIFIERS.has(t.text)) {
        pos++;
        let typeName = '';
        if (peek()?.kind === 'word') typeName = tokens[pos++].text;
        const nameTok = peek();
        if (nameTok?.kind !== 'string') throw new UsdaError('Nom du prim attendu, entre guillemets', nameTok?.line ?? t.line);
        pos++;
        const name = nameTok.text.slice(1, -1);
        if (!isValidName(name)) throw new UsdaError(`Nom de prim invalide : « ${name} » (lettres, chiffres et _, sans chiffre en tête)`, nameTok.line);
        if (out.some((p) => p.name === name)) throw new UsdaError(`Deux prims portent le nom « ${name} » sous le même parent`, nameTok.line);
        const metadata = is('(') ? primMetadata() : { apiSchemas: [] };
        if (!is('{')) throw new UsdaError(`« { » attendu après le prim « ${name} »`, lineHere());
        const open = tokens[pos++];
        const path = childPath(parent, name);
        const inner = prims(path, true);
        if (!is('}')) throw new UsdaError(`« { » du prim « ${name} » jamais refermé`, open.line);
        pos++;
        out.push({ name, path, typeName, specifier: t.text as Specifier, ...metadata, attributes: inner.attributes, children: inner.prims, ...(inner.variantSets.length ? { variantSets: inner.variantSets } : {}) });
      } else if (t.kind === 'word' && t.text === 'variantSet' && closing) {
        // `variantSet "season" = { "autumn" { … } "summer" { … } }` : chaque variant se lit comme le corps d'un prim.
        pos++;
        const setTok = peek();
        if (setTok?.kind !== 'string') throw new UsdaError('Nom du variant set attendu, entre guillemets', setTok?.line ?? t.line);
        pos++;
        if (!is('=') || tokens[pos + 1]?.text !== '{') throw new UsdaError('Un variant set s\'écrit : variantSet "nom" = { "variant" { … } }', setTok.line);
        const openSet = tokens[(pos += 2) - 1];
        const set: VariantSet = { name: setTok.text.slice(1, -1), variants: [] };
        while (pos < tokens.length && !is('}')) {
          const variantTok = peek();
          if (variantTok.kind !== 'string') throw new UsdaError(`Nom de variant attendu, entre guillemets (« ${variantTok.text} » trouvé)`, variantTok.line);
          pos++;
          const name = variantTok.text.slice(1, -1);
          const metadata = is('(') ? primMetadata() : { apiSchemas: [] };
          if (!is('{')) throw new UsdaError(`« { » attendu après le variant « ${name} »`, lineHere());
          const openVariant = tokens[pos++];
          const path = `${parent}{${set.name}=${name}}`;
          const inner = prims(path, true);
          if (!is('}')) throw new UsdaError(`« { » du variant « ${name} » jamais refermé`, openVariant.line);
          pos++;
          set.variants.push({ name, spec: { name, path, typeName: '', specifier: 'over', ...metadata, attributes: inner.attributes, children: inner.prims, ...(inner.variantSets.length ? { variantSets: inner.variantSets } : {}) } });
        }
        if (pos >= tokens.length) throw new UsdaError(`« { » du variant set « ${set.name} » jamais refermé`, openSet.line);
        pos++;
        variantSets.push(set);
      } else if (t.kind === 'word' && closing) {
        // Une propriété : [custom] [uniform] type nom [= valeur] [(métadonnées)]. Les relations (`rel`) se lisent pareil.
        const qualifiers: string[] = [];
        while (peek()?.kind === 'word' && QUALIFIERS.has(peek().text)) qualifiers.push(tokens[pos++].text);
        const typeTok = tokens[pos++];
        let typeName = typeTok?.text ?? '';
        if (is('[')) typeName += group();
        const nameTok = peek();
        if (typeTok?.kind !== 'word' || nameTok?.kind !== 'word') throw new UsdaError('Attribut attendu : type, nom, puis « = valeur »', t.line);
        pos++;
        if (nameTok.text.endsWith(TIME_SAMPLES)) {
          // `type nom.timeSamples = { time code: valeur, … }` : les time samples rejoignent l'attribut de ce nom.
          const name = nameTok.text.slice(0, -TIME_SAMPLES.length);
          const samples = timeSamples(typeName, nameTok.line);
          const known = attributes.find((a) => a.name === name);
          if (known) known.timeSamples = samples;
          else attributes.push({ typeName, name, qualifiers, timeSamples: samples });
          continue;
        }
        if (nameTok.text.endsWith(CONNECT)) {
          // `type nom.connect = </path.attribut>` : les connexions rejoignent l'attribut de ce nom.
          const name = nameTok.text.slice(0, -CONNECT.length);
          if (!is('=')) throw new UsdaError('Une connexion attend « = </path> »', nameTok.line);
          pos++;
          const connections = relTargets(value());
          const known = attributes.find((a) => a.name === name);
          if (known) known.connections = connections;
          else attributes.push({ typeName, name, qualifiers, connections });
          continue;
        }
        const attribute: Attribute = { typeName, name: nameTok.text, qualifiers };
        if (is('=')) {
          pos++;
          attribute.value = value();
          // Les cibles d'une relationship se rangent toujours de la même façon, quelle que soit la mise en page du fichier.
          if (typeName === 'rel' && attribute.value !== BLOCKED) {
            const targets = relTargets(attribute.value);
            attribute.value = targets.length === 1 ? `<${targets[0]}>` : `[${targets.map((t) => `<${t}>`).join(', ')}]`;
          }
          // Une valeur qui ne convient pas à son type est signalée tout de suite, avec sa ligne.
          if (isKnownType(typeName)) {
            try {
              const parsed = parseValue(typeName, attribute.value);
              // Une matrice se réécrit comme pxr l'écrit, avec ses espaces intérieures.
              if (typeName === 'matrix4d') attribute.value = formatValue(typeName, parsed);
            } catch (e) {
              throw new UsdaError((e as Error).message, nameTok.line);
            }
          }
        }
        if (is('(')) {
          // Les métadonnées de l'attribut : le mini moteur retient l'interpolation d'un primvar.
          const interpolation = /interpolation\s*=\s*"([^"]+)"/.exec(group());
          if (interpolation) attribute.interpolation = interpolation[1];
        }
        attributes.push(attribute);
      } else {
        throw new UsdaError(`« ${t.text} » inattendu : un prim commence par def, over ou class`, t.line);
      }
    }
    return { prims: out, attributes, variantSets };
  }

  // Les métadonnées du layer, entre parenthèses en tête de fichier : `defaultPrim`, la plage du plan et sa cadence.
  const stage = Stage.createInMemory();
  if (is('(')) {
    const start = pos;
    group();
    for (let k = start + 1; k < pos - 1; k++) {
      if (tokens[k].kind === 'word' && tokens[k].text === 'defaultPrim' && tokens[k + 1]?.text === '=') {
        const name = tokens[k + 2];
        if (name?.kind !== 'string') throw new UsdaError('defaultPrim attend un nom de prim entre guillemets', tokens[k].line);
        stage.defaultPrimName = name.text.slice(1, -1);
      }
      if (tokens[k].kind === 'word' && tokens[k].text === 'renderSettingsPrimPath' && tokens[k + 1]?.text === '=') {
        const path = tokens[k + 2];
        if (path?.kind !== 'string') throw new UsdaError('renderSettingsPrimPath attend un path entre guillemets', tokens[k].line);
        stage.renderSettingsPrimPath = path.text.slice(1, -1);
      }
      for (const field of LAYER_NUMBERS) {
        if (tokens[k].kind !== 'word' || tokens[k].text !== field || tokens[k + 1]?.text !== '=') continue;
        const number = Number(tokens[k + 2]?.text);
        if (tokens[k + 2]?.kind !== 'word' || Number.isNaN(number)) throw new UsdaError(`${field} attend un nombre`, tokens[k].line);
        stage[field] = number;
      }
      if (tokens[k].kind === 'word' && tokens[k].text === 'subLayers' && tokens[k + 1]?.text === '=') {
        if (tokens[k + 2]?.text !== '[' || tokens[k + 2].kind !== 'punct') throw new UsdaError('subLayers attend une liste de fichiers : [@anim.usda@]', tokens[k].line);
        let depth = 0;
        for (let j = k + 3; j < pos - 1 && (depth > 0 || tokens[j].text !== ']'); j++) {
          // Un décalage de temps peut suivre un fichier, entre parenthèses : il est lu, sans être retenu.
          if (tokens[j].kind === 'punct') depth += tokens[j].text === '(' ? 1 : tokens[j].text === ')' ? -1 : 0;
          else if (depth === 0) {
            const file = tokens[j].text;
            if (tokens[j].kind !== 'word' || !/^@[^@]+@$/.test(file)) throw new UsdaError('Un sublayer s\'écrit entre arobases : @anim.usda@', tokens[j].line);
            stage.subLayers.push(file.slice(1, -1));
          }
        }
      }
    }
  }
  stage.rootPrims.push(...prims('/', false).prims);
  return stage;
}

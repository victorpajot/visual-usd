/**
 * Le format texte d'USD (.usda) : écriture et lecture, pour le sous-ensemble que les leçons emploient
 * (prims imbriqués, attributs typés, `defaultPrim` parmi les métadonnées du layer, `apiSchemas` parmi
 * celles d'un prim).
 *
 * `exportToString` rend, caractère pour caractère, ce que rend `stage.GetRootLayer().ExportToString()`
 * avec usd-core : la CI le vérifie (python/tests).
 */
import { Stage, isValidName, type Attribute, type Prim, type Specifier } from './stage';
import { formatValue, isKnownType, parseValue } from './values';

const INDENT = '    ';

function writeAttribute(a: Attribute, pad: string): string {
  const head = [...a.qualifiers, a.typeName, a.name].join(' ');
  return `${pad}${head}${a.value !== undefined ? ` = ${a.value}` : ''}\n`;
}

function writePrim(prim: Prim, depth: number): string {
  const pad = INDENT.repeat(depth);
  let head = [prim.specifier, prim.typeName, `"${prim.name}"`].filter(Boolean).join(' ');
  // Les métadonnées du prim, entre parenthèses : ici la liste de ses API schemas, comme `Apply` l'écrit.
  if (prim.apiSchemas.length) head += ` (\n${pad}${INDENT}prepend apiSchemas = [${prim.apiSchemas.map((s) => `"${s}"`).join(', ')}]\n${pad})`;
  let body = '';
  // USD écrit les attributs d'un prim par ordre alphabétique, quel que soit l'ordre où ils ont été créés.
  const attributes = [...prim.attributes].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const a of attributes) body += writeAttribute(a, pad + INDENT);
  // Une ligne vide sépare les attributs des prims enfants, et les prims enfants entre eux.
  const children = prim.children.map((c) => writePrim(c, depth + 1));
  if (prim.attributes.length && children.length) body += '\n';
  body += children.join('\n');
  return `${pad}${head}\n${pad}{\n${body}${pad}}\n`;
}

/** Le texte .usda d'un prim seul, avec ses attributs et sans ses enfants : de quoi montrer ce que le fichier écrit pour lui. */
export function exportPrimToString(prim: Prim): string {
  return writePrim({ ...prim, children: [] }, 0);
}

/** Le texte .usda d'un stage. */
export function exportToString(stage: Stage): string {
  const metadata = stage.defaultPrimName ? `(\n${INDENT}defaultPrim = "${stage.defaultPrimName}"\n)\n` : '';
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
const QUALIFIERS = new Set<string>(['custom', 'uniform', 'varying', 'config']);
const CLOSERS: Record<string, string> = { '(': ')', '[': ']', '{': '}' };

/** Lit un texte .usda et rend le stage. Lève `UsdaError` (avec la ligne) si le texte n'est pas lisible. */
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
   * Les métadonnées d'un prim, entre parenthèses : seule la liste `apiSchemas` est retenue. `prepend`,
   * `append`, `add` ou rien devant : les noms listés sont posés sur le prim ; `delete` les retire.
   */
  function primApiSchemas(): string[] {
    const start = pos;
    group();
    const names: string[] = [];
    for (let k = start + 1; k < pos - 1; k++) {
      if (tokens[k].kind !== 'word' || tokens[k].text !== 'apiSchemas' || tokens[k + 1]?.text !== '=') continue;
      if (tokens[k + 2]?.text !== '[' || tokens[k + 2].kind !== 'punct') throw new UsdaError('apiSchemas attend une liste de noms : ["VisibilityAPI"]', tokens[k].line);
      const removed = tokens[k - 1]?.kind === 'word' && tokens[k - 1].text === 'delete';
      for (let j = k + 3; j < pos - 1 && tokens[j].text !== ']'; j++) {
        if (tokens[j].kind === 'punct') continue;
        if (tokens[j].kind !== 'string') throw new UsdaError('Un nom de schéma s\'écrit entre guillemets', tokens[j].line);
        const name = tokens[j].text.slice(1, -1);
        if (removed) names.splice(0, names.length, ...names.filter((n) => n !== name));
        else if (!names.includes(name)) names.push(name);
      }
    }
    return names;
  }

  function value(): string {
    const t = peek();
    if (!t) throw new UsdaError('Valeur attendue après « = »', lastLine);
    if (t.kind === 'punct' && t.text in CLOSERS) return group();
    if (t.kind === 'punct') throw new UsdaError(`Valeur attendue, « ${t.text} » trouvé`, t.line);
    pos++;
    return t.text;
  }

  function prims(parent: string, closing: boolean): { prims: Prim[]; attributes: Attribute[] } {
    const out: Prim[] = [];
    const attributes: Attribute[] = [];
    while (pos < tokens.length) {
      const t = peek();
      if (is('}')) {
        if (!closing) throw new UsdaError('« } » en trop', t.line);
        return { prims: out, attributes };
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
        const apiSchemas = is('(') ? primApiSchemas() : [];
        if (!is('{')) throw new UsdaError(`« { » attendu après le prim « ${name} »`, lineHere());
        const open = tokens[pos++];
        const path = `${parent === '/' ? '' : parent}/${name}`;
        const inner = prims(path, true);
        if (!is('}')) throw new UsdaError(`« { » du prim « ${name} » jamais refermé`, open.line);
        pos++;
        out.push({ name, path, typeName, specifier: t.text as Specifier, apiSchemas, attributes: inner.attributes, children: inner.prims });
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
        const attribute: Attribute = { typeName, name: nameTok.text, qualifiers };
        if (is('=')) {
          pos++;
          attribute.value = value();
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
        if (is('(')) group();
        attributes.push(attribute);
      } else {
        throw new UsdaError(`« ${t.text} » inattendu : un prim commence par def, over ou class`, t.line);
      }
    }
    if (closing) return { prims: out, attributes };
    return { prims: out, attributes };
  }

  // Les métadonnées du layer, entre parenthèses en tête de fichier : seul `defaultPrim` est retenu pour l'instant.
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
    }
  }
  stage.rootPrims.push(...prims('/', false).prims);
  return stage;
}

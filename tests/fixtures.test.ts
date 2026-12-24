/**
 * fixtures/lecons.json : ce que le mini moteur trouve pour chaque leçon, comparé en CI à la vraie API USD
 * (python/tests/test_lecons.py). Le fichier est versionné ; ce test échoue s'il n'est plus à jour.
 * Pour le régénérer : `npm run fixtures`.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import { lessons } from '../src/lessons/registry';
import { defaultValues } from '../src/lessons/types';
import { allValues, lessonResult, scriptResults } from '../src/lessons/result';
import { SCHEMAS } from '../src/engine/schemas';
import { appendChild, appendProperty, getParentPath, getPrefixes, getPrimPath, hasPrefix, isPrimPath, isPropertyPath, pathElementCount, pathName } from '../src/engine/path';

/** Les paths que la CI passe aux fonctions du mini moteur et à `Sdf.Path`. */
const PATHS = ['/', '/Set', '/Set/Props', '/Set/Props/Ball', '/Set/Props/Ball.radius', '/Set/Props/Ball.primvars:displayColor', '/Set/Pole.axis'];

const FILE = resolve(import.meta.dirname, '../fixtures/lecons.json');

test('fixtures/lecons.json est à jour', () => {
  const data = {
    // La table des schémas du mini moteur : [nom, type de valeur, fallback, uniform, tokens annoncés].
    schemas: Object.fromEntries(Object.entries(SCHEMAS).map(([type, attributes]) => [type, attributes.map((a) => [a.name, a.typeName, a.fallback ?? null, !!a.uniform, a.allowedTokens ?? null])])),
    // Les fonctions de path, une ligne par path : [path, name, GetParentPath, GetPrimPath, pathElementCount, IsPrimPath, IsPropertyPath, GetPrefixes].
    paths: PATHS.map((p) => [p, pathName(p), getParentPath(p), getPrimPath(p), pathElementCount(p), isPrimPath(p), isPropertyPath(p), getPrefixes(p)]),
    // [path, nom, AppendChild(nom)] puis [path, nom, AppendProperty(nom)] et [path, préfixe, HasPrefix(préfixe)].
    appendChild: [['/', 'Set'], ['/Set', 'Props'], ['/Set/Props', 'Ball']].map(([p, name]) => [p, name, appendChild(p, name)]),
    appendProperty: [['/Set', 'visibility'], ['/Set/Props/Ball', 'radius'], ['/Set/Props/Ball', 'primvars:displayColor']].map(([p, name]) => [p, name, appendProperty(p, name)]),
    hasPrefix: [['/Set/Props/Ball', '/Set/Props'], ['/Set/Props/Ball', '/Set/Pole'], ['/Set/PropsB', '/Set/Props'], ['/Set/Props/Ball.radius', '/Set/Props'], ['/Set', '/Set'], ['/Set', '/'], ['/Set', '/Set/Props']].map(([p, prefix]) => [p, prefix, hasPrefix(p, prefix)]),
    lessons: Object.fromEntries(
      lessons.map((l) => [
        l.id,
        {
          script: l.python.file,
          default: { ...lessonResult(l, defaultValues(l)), results: scriptResults(l) },
          variants: allValues(l).map((values) => ({ values, ...lessonResult(l, values) })),
        },
      ]),
    ),
  };
  // Une ligne par leçon et par variante : le fichier reste lisible dans un diff.
  const text = JSON.stringify(data, null, 1) + '\n';
  if (process.env.UPDATE_FIXTURES) writeFileSync(FILE, text);
  expect(existsSync(FILE) && readFileSync(FILE, 'utf8')).toBe(text);
});

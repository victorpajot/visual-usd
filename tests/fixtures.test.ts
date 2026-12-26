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
import { allValues, endStage, lessonResult, otherLayers, scriptResults, stageResult } from '../src/lessons/result';
import { composeStage } from '../src/engine/compose';
import { COMPOSE_CASES } from './composeCases';
import { exportToString, parseUsda } from '../src/engine/usda';
import { API_SCHEMAS, SCHEMAS, SCHEMA_CLASSES, appliedSchemaAttributes, getAppliedSchemas, schemaAttributes } from '../src/engine/schemas';
import { addXformOp, getLocalTransformation, setXformOpOrder, opName, OP_VALUE_TYPES, type XformOpType } from '../src/engine/xform';
import type { Value } from '../src/engine/values';
import { Stage } from '../src/engine/stage';
import { appendChild, appendProperty, getParentPath, getPrefixes, getPrimPath, hasPrefix, isPrimPath, isPropertyPath, pathElementCount, pathName } from '../src/engine/path';

/** Les paths que la CI passe aux fonctions du mini moteur et à `Sdf.Path`. */
const PATHS = ['/', '/Set', '/Set/Props', '/Set/Props/Ball', '/Set/Props/Ball.radius', '/Set/Props/Ball.primvars:displayColor', '/Set/Pole.axis'];

/**
 * Les listes d'ops que la CI donne au mini moteur et à `UsdGeom.Xformable` : chaque op avec sa valeur, dans
 * l'ordre de `xformOpOrder`. Un op suivi de `false` est écrit sur le prim, mais retiré de la liste.
 */
const XFORM_CASES: [XformOpType, Value, boolean?][][] = [
  [['translate', [2, 0, 0]]],
  [['rotateXYZ', [90, 0, 0]]],
  [['rotateXYZ', [0, 90, 0]]],
  [['rotateXYZ', [0, 0, 90]]],
  [['rotateXYZ', [30, 45, 60]]],
  [['scale', [2, 1, 3]]],
  [['translate', [4, 0, 0]], ['rotateXYZ', [0, 0, 90]]],
  [['rotateXYZ', [0, 0, 90]], ['translate', [4, 0, 0]]],
  [['translate', [4, 0, 0]], ['rotateXYZ', [0, 0, 45]], ['scale', [2, 1, 2]]],
  [['scale', [2, 1, 2]], ['rotateXYZ', [10, 20, 30]], ['translate', [1, 2, 3]]],
  [['translate', [4, 0, 0]], ['rotateXYZ', [0, 0, 90]], ['scale', [2, 1, 2], false]],
  // Les autres types d'ops : un axe à la fois, les six ordres de rotation, le quaternion, la matrice.
  [['translateX', 2], ['translateY', 3], ['translateZ', 4]],
  [['scaleX', 2], ['scaleY', 3], ['scaleZ', 4]],
  [['rotateX', 30]],
  [['rotateY', 30]],
  [['rotateZ', 30]],
  [['rotateXZY', [30, 45, 60]]],
  [['rotateYXZ', [30, 45, 60]]],
  [['rotateYZX', [30, 45, 60]]],
  [['rotateZXY', [30, 45, 60]]],
  [['rotateZYX', [30, 45, 60]]],
  [['orient', [0.5, 0.5, 0.5, 0.5]]],
  [['orient', [0.5, -0.5, 0.5, 0.5]]],
  [['transform', [[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [2, 3, 4, 1]]]],
  [['translate', [1, 2, 3]], ['orient', [0, 1, 0, 0]], ['rotateX', 90], ['scaleY', 2], ['transform', [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 5, 0, 1]]]],
];
function localMatrix(ops: [XformOpType, Value, boolean?][]): number[] {
  const prim = Stage.createInMemory().definePrim('/Prim', 'Xform');
  for (const [type, value] of ops) addXformOp(prim, type, value);
  setXformOpOrder(prim, ops.filter(([, , ordered]) => ordered !== false).map(([type]) => opName(type)));
  return getLocalTransformation(prim);
}

const FILE = resolve(import.meta.dirname, '../fixtures/lecons.json');

test('fixtures/lecons.json est à jour', () => {
  const data = {
    // La table des schémas du mini moteur : [nom, type de valeur, fallback, uniform, tokens annoncés].
    // Mesh s'y ajoute : l'arbre de la leçon « Schémas » le range parmi les types à venir, mais ses attributs sont détaillés.
    schemas: Object.fromEntries(Object.entries({ ...SCHEMAS, Mesh: schemaAttributes('Mesh'), PointInstancer: schemaAttributes('PointInstancer'), Material: schemaAttributes('Material'), Shader: schemaAttributes('Shader'), DistantLight: schemaAttributes('DistantLight'), SphereLight: schemaAttributes('SphereLight'), RenderSettings: schemaAttributes('RenderSettings'), RenderProduct: schemaAttributes('RenderProduct'), RenderVar: schemaAttributes('RenderVar') }).map(([type, attributes]) => [type, attributes.map((a) => [a.name, a.typeName, a.fallback ?? null, !!a.uniform, a.allowedTokens ?? null])])),
    // L'arbre des classes de schémas : [nom, module, parent, concret, attributs de cet étage (pour les classes détaillées), nom de la classe Python].
    schemaClasses: SCHEMA_CLASSES.map((c) => [c.name, c.module, c.parent ?? null, c.concrete, c.later ? null : c.attributes.map((a) => a.name).sort(), c.python ?? c.name]),
    // Les API schemas du mini moteur : [nom, type de valeur, fallback, uniform, tokens annoncés] pour chaque attribut.
    // `CollectionAPI:hero` : un API schema appliqué sous un nom, que ses attributs portent.
    apiSchemas: Object.fromEntries(Object.entries({ ...API_SCHEMAS, 'CollectionAPI:hero': appliedSchemaAttributes('CollectionAPI:hero'), MaterialBindingAPI: appliedSchemaAttributes('MaterialBindingAPI') }).map(([name, attributes]) => [name, attributes.map((a) => [a.name, a.typeName, a.fallback ?? null, !!a.uniform, a.allowedTokens ?? null])])),
    // Les fonctions de path, une ligne par path : [path, name, GetParentPath, GetPrimPath, pathElementCount, IsPrimPath, IsPropertyPath, GetPrefixes].
    paths: PATHS.map((p) => [p, pathName(p), getParentPath(p), getPrimPath(p), pathElementCount(p), isPrimPath(p), isPropertyPath(p), getPrefixes(p)]),
    // [path, nom, AppendChild(nom)] puis [path, nom, AppendProperty(nom)] et [path, préfixe, HasPrefix(préfixe)].
    appendChild: [['/', 'Set'], ['/Set', 'Props'], ['/Set/Props', 'Ball']].map(([p, name]) => [p, name, appendChild(p, name)]),
    appendProperty: [['/Set', 'visibility'], ['/Set/Props/Ball', 'radius'], ['/Set/Props/Ball', 'primvars:displayColor']].map(([p, name]) => [p, name, appendProperty(p, name)]),
    hasPrefix: [['/Set/Props/Ball', '/Set/Props'], ['/Set/Props/Ball', '/Set/Pole'], ['/Set/PropsB', '/Set/Props'], ['/Set/Props/Ball.radius', '/Set/Props'], ['/Set', '/Set'], ['/Set', '/'], ['/Set', '/Set/Props']].map(([p, prefix]) => [p, prefix, hasPrefix(p, prefix)]),
    // [liste d'ops, matrice locale] : `GetLocalTransformation()` pour chaque liste.
    // Les types d'ops du mini moteur : [type, type de valeur], par ordre alphabétique.
    opTypes: Object.entries(OP_VALUE_TYPES).sort(([a], [b]) => (a < b ? -1 : 1)),
    xformCases: XFORM_CASES.map((ops) => [ops.map(([type, value, ordered]) => [type, value, ordered !== false]), localMatrix(ops)]),
    // Des plans de plusieurs layers écrits à la main : les fichiers, puis le stage que le mini moteur compose,
    // et les API schemas de chaque prim.
    composeCases: COMPOSE_CASES.map((c) => {
      const stage = composeStage({ root: 'shot.usda', files: Object.fromEntries(Object.entries(c.files).map(([name, text]) => [name, parseUsda(text)])), ...(c.session ? { session: parseUsda(c.session) } : {}) });
      return { name: c.name, session: c.session ?? '', ...stageResult(stage), applied: stage.traverse().map((p) => [p.path, getAppliedSchemas(p)]) };
    }),
    lessons: Object.fromEntries(
      lessons.map((l) => [
        l.id,
        {
          script: l.python.file,
          default: { ...lessonResult(l, defaultValues(l)), results: scriptResults(l) },
          // Le texte de shot.usda une fois le script terminé : ce que la leçon suivante ouvre.
          end: exportToString(endStage(l)),
          // Les autres fichiers que le script laisse à côté de shot.usda (sublayers, assets), par nom.
          endLayers: otherLayers(endStage(l)),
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

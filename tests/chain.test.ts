/**
 * La scène fil rouge : `shot.usda` passe d'une leçon à la suivante. Le stage qu'une leçon ouvre (`start`)
 * est celui que la leçon d'avant laisse avec ses réglages par défaut. Côté pxr, python/tests fait tourner
 * chaque script sur ce même fichier.
 */
import { expect, test } from 'vitest';
import { lessons } from '../src/lessons/registry';
import { endStage, otherLayers } from '../src/lessons/result';
import { exportToString } from '../src/engine/usda';

const ordered = [...lessons].sort((a, b) => a.order - b.order);

test('la première leçon crée le fichier, les suivantes l\'ouvrent', () => {
  expect(ordered[0].start).toBeUndefined();
  for (const lesson of ordered.slice(1)) expect(lesson.start, lesson.id).toBeDefined();
});

test.each(ordered.slice(1).map((l) => [l.id, l] as const))('la leçon %s ouvre le fichier laissé par la précédente', (_id, lesson) => {
  const previous = ordered[ordered.indexOf(lesson) - 1];
  expect(exportToString(lesson.start!())).toBe(exportToString(endStage(previous)));
  expect(otherLayers(lesson.start!())).toEqual(otherLayers(endStage(previous)));
});

test.each(ordered.slice(1).map((l) => [l.id, l] as const))('la leçon %s garde tous les prims du fichier qu\'elle ouvre', (_id, lesson) => {
  // Instance proxies compris : une instance garde ses descendants, hors du parcours ordinaire.
  const before = lesson.start!().traverse(true).map((p) => `${p.path} ${p.typeName}`);
  const after = endStage(lesson).traverse(true).map((p) => `${p.path} ${p.typeName}`);
  for (const prim of before) expect(after).toContain(prim);
});

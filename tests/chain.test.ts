/**
 * La scène fil rouge : `shot.usda` passe d'une leçon à la suivante. Le stage qu'une leçon ouvre (`start`)
 * est celui que la leçon d'avant laisse avec ses réglages par défaut. Côté pxr, python/tests fait tourner
 * chaque script sur ce même fichier.
 */
import { expect, test } from 'vitest';
import { lessons } from '../src/lessons/registry';
import { defaultValues } from '../src/lessons/types';
import { exportToString } from '../src/engine/usda';

const ordered = [...lessons].sort((a, b) => a.order - b.order);

test.each(ordered.filter((l) => l.start).map((l) => [l.id, l] as const))('la leçon %s ouvre le fichier laissé par la précédente', (_id, lesson) => {
  const previous = ordered[ordered.indexOf(lesson) - 1];
  expect(previous).toBeDefined();
  expect(exportToString(lesson.start!())).toBe(exportToString(previous.stage(defaultValues(previous))));
});

/** La dernière page lue : ce que l'accueil relit pour proposer « Continuer ». */
import { expect, test } from 'vitest';
import { lessons } from '../src/lessons/registry';
import { readLast, writeLast } from '../src/app/lastRead';

test('sans rien de gardé, ou avec un contenu illisible, il n’y a rien à continuer', () => {
  for (const raw of [null, '', '{pas du json', '42', 'null']) expect(readLast(raw, lessons)).toBeUndefined();
});

test('la leçon et l’étape gardées sont retrouvées', () => {
  const last = readLast(writeLast('attributes', 'practice'), lessons);
  expect(last?.lesson.id).toBe('attributes');
  expect(last?.tab).toBe('practice');
});

test('une leçon qui n’existe plus : rien à continuer ; une étape qui n’existe plus : la première de la leçon', () => {
  expect(readLast(writeLast('disparue', 'concept'), lessons)).toBeUndefined();
  expect(readLast(writeLast('attributes', 'inconnue'), lessons)?.tab).toBe('concept');
});

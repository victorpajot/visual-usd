/**
 * Les réglages que le lecteur change sur place dans les schémas déclarés d'une leçon (`controls`) : un état
 * par leçon, partagé par tous ses schémas et ses cas pratiques, gardé tant que la page reste ouverte.
 */
import { lessons } from '../lessons/registry';
import type { LessonModule } from '../lessons/types';

const store = $state<Record<string, Record<string, number | string>>>(Object.fromEntries(lessons.map((l) => [l.id, { ...(l.controls ?? {}) }])));

export function controlsOf(lesson: LessonModule): Record<string, number | string> {
  return store[lesson.id];
}

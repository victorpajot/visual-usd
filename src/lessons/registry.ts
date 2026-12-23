/** Découverte automatique des leçons : tout dossier src/lessons/<id>/index.ts qui exporte `lesson`. */
import type { LessonModule } from './types';

const modules = import.meta.glob<{ lesson: LessonModule }>('./*/index.ts', { eager: true });

export const lessons: LessonModule[] = Object.values(modules)
  .map((m) => m.lesson)
  .sort((a, b) => a.order - b.order);

export function findLesson(id: string): LessonModule | undefined {
  return lessons.find((l) => l.id === id);
}

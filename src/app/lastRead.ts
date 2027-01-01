/**
 * La dernière page lue (Victor, 2027-01-01) : la leçon et l'étape ouvertes en dernier, gardées dans le navigateur
 * pour que l'accueil propose « Continuer ». Sans compte ni serveur, comme la progression des quiz, et sous sa propre
 * clé : la sauvegarde des quiz n'en dépend pas.
 */
import type { LessonModule, Tab } from '../lessons/types';
import { tabsOf } from './tabs';

export const LAST_READ_KEY = 'visual-usd:last';

export interface LastRead {
  lesson: LessonModule;
  tab: Tab;
}

export const writeLast = (lesson: string, tab: string): string => JSON.stringify({ lesson, tab });

/**
 * Relit ce qui a été gardé. Une leçon qui n'existe plus : rien à continuer. Une étape qui n'existe plus (une
 * leçon redécoupée depuis) : la première étape de la leçon.
 */
export function readLast(raw: string | null, lessons: LessonModule[]): LastRead | undefined {
  if (!raw) return undefined;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (typeof data !== 'object' || data === null) return undefined;
  const { lesson: id, tab } = data as { lesson?: unknown; tab?: unknown };
  const lesson = lessons.find((l) => l.id === id);
  if (!lesson) return undefined;
  const tabs = tabsOf(lesson);
  return { lesson, tab: tabs.find((k) => k === tab) ?? tabs[0] };
}

/**
 * Les onglets d'une leçon, dans l'ordre pédagogique. « Formule » n'existe que pour les leçons qui en ont
 * une, « Quiz » que pour celles dont les questions sont écrites (src/quiz/content).
 */
import type { LessonModule, Tab } from '../lessons/types';
import { quizOf } from './quiz/content';

export const TAB_KEYS = { concept: 'tabConcept', formula: 'tabFormula', practice: 'tabPractice', code: 'tabCode', render: 'tabRender', backstage: 'tabBackstage', quiz: 'tabQuiz' } as const;

export function tabsOf(lesson: LessonModule): Tab[] {
  return (['concept', 'formula', 'practice', 'code', 'render', 'backstage', 'quiz'] as Tab[]).filter((k) => (k === 'formula' ? !!lesson.texts.fr.formulaSection : k === 'quiz' ? !!quizOf(lesson.id) : true));
}

/** L'onglet nommé par l'ancre de l'adresse (`#tab-practice`) : le bilan du quiz y renvoie comme source. */
export function tabFromHash(hash: string): Tab | undefined {
  const name = /^#tab-(\w+)$/.exec(hash)?.[1];
  return name && name in TAB_KEYS ? (name as Tab) : undefined;
}

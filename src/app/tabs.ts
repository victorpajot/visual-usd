/** Les onglets d'une leçon, dans l'ordre pédagogique. « Formule » n'existe que pour les leçons qui en ont une. */
import type { LessonModule, Tab } from '../lessons/types';

export const TAB_KEYS = { concept: 'tabConcept', formula: 'tabFormula', practice: 'tabPractice', code: 'tabCode', render: 'tabRender', backstage: 'tabBackstage' } as const;

export function tabsOf(lesson: LessonModule): Tab[] {
  return (['concept', 'formula', 'practice', 'code', 'render', 'backstage'] as Tab[]).filter((k) => k !== 'formula' || !!lesson.texts.fr.formulaSection);
}

/**
 * Vérifie qu'un fichier de questions a la forme que le moteur attend. L'audit Python (python/quiz/audit.py)
 * juge la qualité des QCM ; ici, seulement ce sans quoi un tirage échouerait.
 */
import type { LessonQuiz } from './types';

const LOCALES = ['fr', 'en'] as const;

/** Rend la liste des défauts ; vide si le fichier est bon. */
export function checkQuiz(raw: unknown): string[] {
  const errors: string[] = [];
  const quiz = raw as LessonQuiz;
  if (!quiz || quiz.format !== 1 || typeof quiz.lesson !== 'string' || !Array.isArray(quiz.questions)) return ['fichier : format, lesson ou questions manquant'];
  const ids = new Set<string>();
  for (const q of quiz.questions) {
    const where = `${quiz.lesson}/${q.id}`;
    if (ids.has(q.id)) errors.push(`${where} : id en double`);
    ids.add(q.id);
    if (![1, 2, 3].includes(q.level)) errors.push(`${where} : niveau`);
    if (!q.figure || !q.source) errors.push(`${where} : figure ou source manquante`);
    const sizes: string[] = [];
    for (const locale of LOCALES) {
      const t = q.texts?.[locale];
      if (!t) {
        errors.push(`${where} : textes ${locale} manquants`);
        continue;
      }
      if (t.prompts.length < 2) errors.push(`${where} (${locale}) : au moins deux formulations`);
      if (t.answers.length < 1) errors.push(`${where} (${locale}) : pas de bonne réponse`);
      if (t.decoys.length < 6) errors.push(`${where} (${locale}) : au moins six leurres`);
      if (t.reverse.prompts.length < 1 || t.reverse.truths.length < 3 || t.reverse.falsehoods.length < 2) errors.push(`${where} (${locale}) : formulation à l'envers incomplète`);
      if (t.why && t.why.decoys.length < 3) errors.push(`${where} (${locale}) : « pourquoi ? » avec moins de trois leurres`);
      if (!t.card || !t.explanation) errors.push(`${where} (${locale}) : fiche ou explication manquante`);
      sizes.push([t.prompts.length, t.answers.length, t.decoys.length, t.reverse.prompts.length, t.reverse.truths.length, t.reverse.falsehoods.length, t.why ? t.why.decoys.length : -1].join(','));
    }
    if (new Set(sizes).size > 1) errors.push(`${where} : les listes n'ont pas la même taille en français et en anglais`);
  }
  return errors;
}

/** Un contenu de quiz fabriqué pour les tests du moteur : des leçons, des questions sur trois niveaux. */
import { emptySave } from '../../src/quiz/store';
import type { LessonQuiz, Level, Question, QuestionTexts, Save } from '../../src/quiz/types';

function texts(id: string, numeric: boolean, why: boolean): QuestionTexts {
  return {
    prompts: [`${id} ?`, `${id}, autrement dit ?`, `${id}, encore ?`],
    answers: numeric ? ['3'] : [`${id} juste A`, `${id} juste B`],
    // Des leurres de longueurs inégales : trois plus courts que les bonnes réponses, trois au moins aussi longs.
    decoys: numeric ? ['0', '1', '2', '4', '5', '6'] : Array.from({ length: 6 }, (_, k) => (k < 3 ? `${id} non ${k}` : `${id} leurre ${k}`)),
    reverse: {
      prompts: [`${id} : laquelle est fausse ?`],
      truths: Array.from({ length: 4 }, (_, k) => (k < 2 ? `${id} oui ${k}` : `${id} vrai ${k}`)),
      falsehoods: Array.from({ length: 2 }, (_, k) => `${id} faux ${k}`),
    },
    ...(why ? { why: { prompt: 'Pourquoi ?', answer: `${id} raison`, decoys: Array.from({ length: 4 }, (_, k) => (k < 2 ? `${id} non ${k}` : `${id} fausse raison ${k}`)) } } : {}),
    card: `${id} fiche`,
    explanation: `${id} explication`,
  };
}

export function makeQuestion(id: string, level: Level, options: { numeric?: boolean; why?: boolean; nota?: boolean } = {}): Question {
  const t = texts(id, !!options.numeric, !!options.why);
  return { id, level, source: 'concept', figure: 'primTree', ...(options.numeric ? { numeric: true } : {}), ...(options.nota === false ? { nota: false } : {}), texts: { fr: t, en: t } };
}

/** Une leçon de `count` questions : les niveaux 1, 2, 3 tour à tour. */
export function makeLesson(lesson: string, count = 10): LessonQuiz {
  return { format: 1, lesson, questions: Array.from({ length: count }, (_, k) => makeQuestion(`${lesson}-q${k}`, ((k % 3) + 1) as Level, { why: k % 2 === 0 })) };
}

/** Une sauvegarde où les leçons citées sont lues. */
export function readSave(...lessons: string[]): Save {
  const save = emptySave();
  for (const lesson of lessons) save.lessons[lesson] = { tabs: ['concept', 'practice'] };
  return save;
}

/** Les questions du quiz (src/quiz/content/*.json, produites par python/quiz), dans l'ordre des leçons. */
import type { LessonQuiz, Question } from '../../quiz';
import { lessons } from '../../lessons/registry';

const files = import.meta.glob<LessonQuiz>('../../quiz/content/*.json', { eager: true, import: 'default' });
const byLesson = new Map(Object.values(files).map((quiz) => [quiz.lesson, quiz]));

/** Les quiz des leçons en ligne, dans l'ordre du parcours. */
export const quizzes: LessonQuiz[] = lessons.map((l) => byLesson.get(l.id)).filter((quiz) => !!quiz);

export function quizOf(lessonId: string): LessonQuiz | undefined {
  return quizzes.find((quiz) => quiz.lesson === lessonId);
}

const questions = new Map<string, Question>(quizzes.flatMap((quiz) => quiz.questions.map((q) => [q.id, q] as const)));

export function findQuestion(id: string): Question | undefined {
  return questions.get(id);
}

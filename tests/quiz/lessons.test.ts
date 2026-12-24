/**
 * Les questions des leçons (src/quiz/content/*.json, écrites dans python/quiz/lecons) : chaque fichier a la
 * forme que le moteur attend, cite une leçon, des schémas et des onglets qui existent, et se joue.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { lessons } from '../../src/lessons/registry';
import { choiceText, draw, remember, visible } from '../../src/quiz/draw';
import { seeded } from '../../src/quiz/rng';
import { ACQUIRE_COUNT, planLesson } from '../../src/quiz/session';
import { emptySave } from '../../src/quiz/store';
import type { LessonQuiz, QuestionMemory, QuizLocale } from '../../src/quiz/types';
import { checkQuiz } from '../../src/quiz/validate';
import { FALSE_WORD } from '../../src/app/quiz/reverse';

const dir = resolve(import.meta.dirname, '../../src/quiz/content');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const quizzes = files.map((f) => JSON.parse(readFileSync(resolve(dir, f), 'utf8')) as LessonQuiz);

/** Les onglets qu'une question peut citer comme source : ceux d'une leçon, hors quiz. */
const SOURCES = ['concept', 'formula', 'practice', 'code', 'render', 'backstage'];

describe('questions des leçons', () => {
  test('chaque leçon en ligne a son quiz', () => {
    expect(quizzes.map((q) => q.lesson).sort()).toEqual(lessons.map((l) => l.id).sort());
    expect(files.sort()).toEqual(lessons.map((l) => `${l.id}.json`).sort());
  });

  test('une formulation à l’envers dit le mot que l’interface met en rouge', () => {
    for (const quiz of quizzes)
      for (const question of quiz.questions)
        for (const locale of ['fr', 'en'] as const)
          for (const prompt of question.texts[locale].reverse.prompts) expect(prompt, question.id).toMatch(FALSE_WORD);
  });

  test.each(quizzes.map((q) => [q.lesson, q] as const))('%s : forme, schémas et sources', (id, quiz) => {
    expect(checkQuiz(quiz)).toEqual([]);
    const lesson = lessons.find((l) => l.id === id)!;
    for (const question of quiz.questions) {
      expect(lesson.ideaFigures, question.id).toContain(question.figure);
      expect(SOURCES, question.id).toContain(question.source);
    }
  });

  test.each(quizzes.map((q) => [q.lesson, q] as const))('%s : la bonne réponse n’est jamais la plus longue', (_id, quiz) => {
    const rng = seeded(11);
    for (const question of quiz.questions) {
      let memory: QuestionMemory | undefined;
      for (let k = 0; k < 200; k++) {
        const p = draw(question, memory, rng);
        memory = remember(p, memory, k);
        for (const locale of ['fr', 'en'] as QuizLocale[]) {
          for (const shown of [p.choices, p.why ?? []]) {
            const texts = shown.map((c) => choiceText(question, c, locale, 'Aucune de ces réponses'));
            expect(new Set(texts).size, question.id).toBe(texts.length);
            const right = shown.find((c) => c.correct && c.kind !== 'nota');
            if (!right || question.numeric) continue;
            const size = (c: (typeof shown)[number]) => visible(choiceText(question, c, locale, '')).length;
            expect(shown.some((c) => !c.correct && c.kind !== 'nota' && size(c) >= size(right)), question.id).toBe(true);
          }
        }
      }
    }
  });

  test.each(quizzes.map((q) => [q.lesson, q] as const))('%s : une première séance pose huit questions sur trois niveaux', (id, quiz) => {
    const session = planLesson([quiz], emptySave(), id, 20_000, seeded(5));
    expect(session.items).toHaveLength(ACQUIRE_COUNT);
    const levels = session.items.map((item) => quiz.questions.find((q) => q.id === item.questionId)!.level);
    expect(new Set(levels)).toEqual(new Set([1, 2, 3]));
  });
});

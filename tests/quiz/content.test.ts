/**
 * Le format des fichiers de questions : ce que produit le générateur Python (python/quiz) est ce que le
 * moteur attend. tests/quiz/exemple.json vient de python/tests/exemples/quiz_exemple.py.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { choiceText, draw, isRight, promptText, remember, visible } from '../../src/quiz/draw';
import { seeded } from '../../src/quiz/rng';
import { applySession, planLesson } from '../../src/quiz/session';
import { emptySave } from '../../src/quiz/store';
import type { LessonQuiz, QuestionMemory, QuizLocale } from '../../src/quiz/types';
import { checkQuiz } from '../../src/quiz/validate';

const exemple = JSON.parse(readFileSync(resolve(import.meta.dirname, 'exemple.json'), 'utf8')) as LessonQuiz;

describe('fichier de questions produit par Python', () => {
  test('il a la forme que le moteur attend', () => {
    expect(checkQuiz(exemple)).toEqual([]);
    expect(exemple.questions.map((q) => q.level)).toEqual([1, 2, 3]);
  });

  test('un fichier abîmé est refusé', () => {
    expect(checkQuiz({})).toHaveLength(1);
    const broken = structuredClone(exemple);
    broken.questions[0].texts.en.decoys.pop();
    broken.questions[1].id = broken.questions[0].id;
    const errors = checkQuiz(broken);
    expect(errors.some((e) => e.includes('même taille'))).toBe(true);
    expect(errors.some((e) => e.includes('id en double'))).toBe(true);
  });

  test('chaque tirage a un énoncé, des choix tous différents, et une bonne réponse qui n’est jamais la plus longue', () => {
    const rng = seeded(7);
    for (const question of exemple.questions) {
      let memory: QuestionMemory | undefined;
      for (let k = 0; k < 400; k++) {
        const p = draw(question, memory, rng);
        memory = remember(p, memory, k);
        for (const locale of ['fr', 'en'] as QuizLocale[]) {
          expect(promptText(question, p, locale)).toBeTruthy();
          for (const shown of [p.choices, p.why ?? []]) {
            const texts = shown.map((c) => choiceText(question, c, locale, 'Aucune de ces réponses'));
            expect(texts.every((t) => !!t)).toBe(true);
            expect(new Set(texts).size).toBe(texts.length);
            const right = shown.find((c) => c.correct && c.kind !== 'nota');
            if (!right || question.numeric) continue;
            const size = (c: (typeof shown)[number]) => visible(choiceText(question, c, locale, '')).length;
            expect(shown.some((c) => !c.correct && c.kind !== 'nota' && size(c) >= size(right))).toBe(true);
          }
        }
        if (p.form === 'typed') expect(isRight(question, p, question.texts.fr.answers[0])).toBe(true);
      }
    }
  });

  test('une séance se joue de bout en bout sur ce fichier', () => {
    const session = planLesson([exemple], emptySave(), 'exemple', 20_000, seeded(3));
    expect(session.items).toHaveLength(3);
    const report = applySession(emptySave(), session, session.items.map(() => ({ right: true })));
    expect(report.outcomes[0]).toMatchObject({ verdict: 'acquired', successes: 3, mark: 3 });
  });
});

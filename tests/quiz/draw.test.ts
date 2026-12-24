/** Le tirage : mélange des choix, leurres renouvelés, variantes, « Aucune de ces réponses », « pourquoi ? », saisie. */
import { describe, expect, test } from 'vitest';
import { NOTA_RATE, REVERSE_RATE, TYPED_RATE, WHY_RATE, choiceText, draw, isRight, parseNumber, promptText, remember, visible, type Choice, type Presentation } from '../../src/quiz/draw';
import { seeded, shuffle } from '../../src/quiz/rng';
import type { QuestionMemory } from '../../src/quiz/types';
import { makeQuestion } from './factory';

const N = 6000;
const question = makeQuestion('q', 2, { why: true });
const keys = (p: Presentation) => p.choices.map((c) => `${c.kind}:${c.index}`);

/** `count` passages enchaînés, chacun avec la mémoire du précédent. */
function passes(q = question, count = N, seed = 1): Presentation[] {
  const rng = seeded(seed);
  const out: Presentation[] = [];
  let memory: QuestionMemory | undefined;
  for (let k = 0; k < count; k++) {
    const p = draw(q, memory, rng);
    memory = remember(p, memory, k);
    out.push(p);
  }
  return out;
}

describe('mélange des choix', () => {
  test('le mélange garde tous les éléments et ne modifie pas la liste donnée', () => {
    const items = [1, 2, 3, 4, 5];
    const out = shuffle(items, seeded(3));
    expect([...out].sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });

  test('la même graine rend le même tirage', () => {
    expect(draw(question, undefined, seeded(42))).toEqual(draw(question, undefined, seeded(42)));
  });

  test('un passage direct propose quatre choix distincts, dont un seul juste', () => {
    for (const p of passes().filter((x) => x.form === 'direct')) {
      expect(p.choices).toHaveLength(4);
      expect(new Set(keys(p)).size).toBe(4);
      expect(p.choices.filter((c) => c.correct)).toHaveLength(1);
    }
  });

  test('la bonne réponse occupe chaque position aussi souvent', () => {
    const positions = [0, 0, 0, 0];
    const plain = passes().filter((p) => p.form === 'direct' && p.nota === 'absent');
    for (const p of plain) positions[p.choices.findIndex((c) => c.correct)]++;
    for (const count of positions) expect(count / plain.length).toBeGreaterThan(0.21);
    for (const count of positions) expect(count / plain.length).toBeLessThan(0.29);
  });

  test("l'ordre des choix change d'un passage au suivant", () => {
    const all = passes();
    for (let k = 1; k < all.length; k++) {
      if (all[k].form === 'typed' || all[k - 1].form === 'typed') continue;
      expect(keys(all[k]).join(' ')).not.toBe(keys(all[k - 1]).join(' '));
    }
  });
});

describe('la bonne réponse ne se devine pas à sa forme', () => {
  const size = (c: Choice) => visible(choiceText(question, c, 'fr', '')).length;

  test('elle n’est jamais le plus long des choix affichés, quelle que soit la forme du passage', () => {
    for (const p of passes()) {
      for (const shown of [p.choices.filter((c) => c.kind !== 'nota'), p.why ?? []]) {
        const right = shown.find((c) => c.correct);
        if (!right) continue;
        expect(shown.some((c) => !c.correct && size(c) >= size(right))).toBe(true);
      }
    }
  });

  test('le texte visible ignore les marques de mise en forme', () => {
    expect(visible('Le {{or:prim}} `Ball` est **ici**. ')).toBe('Le prim Ball est ici.');
  });

  test('question chiffrée : la bonne valeur occupe chaque rang aussi souvent', () => {
    const numeric = makeQuestion('n', 2, { numeric: true });
    const ranks = [0, 0, 0, 0];
    const plain = passes(numeric).filter((p) => p.form === 'direct' && p.nota === 'absent');
    for (const p of plain) {
      const values = p.choices.map((c) => Number(choiceText(numeric, c, 'fr', ''))).sort((a, b) => a - b);
      ranks[values.indexOf(3)]++;
    }
    for (const count of ranks) expect(count / plain.length).toBeGreaterThan(0.21);
    for (const count of ranks) expect(count / plain.length).toBeLessThan(0.29);
  });
});

describe('leurres en réserve', () => {
  test('deux passages directs de suite renouvellent leurs leurres', () => {
    const all = passes();
    let checked = 0;
    for (let k = 1; k < all.length; k++) {
      if (all[k].form !== 'direct' || all[k - 1].form !== 'direct') continue;
      const before = new Set(keys(all[k - 1]).filter((x) => x.startsWith('decoy')));
      // Un leurre au plus peut revenir : celui qui empêche la bonne réponse d'être la plus longue.
      expect(keys(all[k]).filter((x) => before.has(x)).length).toBeLessThanOrEqual(1);
      checked++;
    }
    expect(checked).toBeGreaterThan(1000);
  });

  test('tous les leurres de la réserve finissent par sortir', () => {
    const seen = new Set(passes(question, 200).flatMap((p) => keys(p).filter((x) => x.startsWith('decoy'))));
    expect(seen.size).toBe(question.texts.fr.decoys.length);
  });
});

describe('variantes', () => {
  test("la formulation change d'un passage au suivant", () => {
    const all = passes();
    for (let k = 1; k < all.length; k++) expect(`${all[k].form}:${all[k].prompt}`).not.toBe(`${all[k - 1].form}:${all[k - 1].prompt}`);
  });

  test('toutes les formulations directes sortent', () => {
    const seen = new Set(passes(question, 300).filter((p) => p.form === 'direct').map((p) => p.prompt));
    expect(seen.size).toBe(question.texts.fr.prompts.length);
  });

  test("à l'envers : trois affirmations vraies, une fausse, et c'est la fausse qu'il faut désigner", () => {
    const reversed = passes().filter((p) => p.form === 'reverse');
    expect(reversed.length / N).toBeGreaterThan(REVERSE_RATE * 0.6);
    expect(reversed.length / N).toBeLessThan(REVERSE_RATE);
    for (const p of reversed) {
      expect(p.choices.filter((c) => c.kind === 'truth' && !c.correct)).toHaveLength(3);
      expect(p.choices.filter((c) => c.kind === 'falsehood' && c.correct)).toHaveLength(1);
      expect(p.nota).toBe('absent');
      expect(p.why).toBeNull();
      expect(promptText(question, p, 'fr')).toContain('fausse');
    }
  });

  test("le texte d'un choix vient de la liste que sa nature désigne", () => {
    const t = question.texts.fr;
    expect(choiceText(question, { kind: 'answer', index: 1, correct: true }, 'fr', 'Aucune')).toBe(t.answers[1]);
    expect(choiceText(question, { kind: 'decoy', index: 4, correct: false }, 'fr', 'Aucune')).toBe(t.decoys[4]);
    expect(choiceText(question, { kind: 'truth', index: 2, correct: false }, 'fr', 'Aucune')).toBe(t.reverse.truths[2]);
    expect(choiceText(question, { kind: 'falsehood', index: 0, correct: true }, 'fr', 'Aucune')).toBe(t.reverse.falsehoods[0]);
    expect(choiceText(question, { kind: 'whyDecoy', index: 3, correct: false }, 'fr', 'Aucune')).toBe(t.why!.decoys[3]);
    expect(choiceText(question, { kind: 'nota', index: 0, correct: false }, 'fr', 'Aucune')).toBe('Aucune');
  });
});

describe('« Aucune de ces réponses »', () => {
  const all = passes();
  const withNota = all.filter((p) => p.nota !== 'absent');

  test('apparaît dans environ 15 % des passages', () => {
    expect(withNota.length / N).toBeGreaterThan(NOTA_RATE - 0.02);
    expect(withNota.length / N).toBeLessThan(NOTA_RATE + 0.02);
  });

  test('est juste environ une fois sur deux', () => {
    const right = withNota.filter((p) => p.nota === 'right').length / withNota.length;
    expect(right).toBeGreaterThan(0.44);
    expect(right).toBeLessThan(0.56);
  });

  test('juste : la bonne réponse est absente ; faux : elle est parmi les choix', () => {
    for (const p of withNota) {
      expect(p.form).toBe('direct');
      expect(p.choices).toHaveLength(4);
      expect(p.choices.at(-1)!.kind).toBe('nota');
      expect(p.choices.filter((c) => c.correct)).toHaveLength(1);
      const hasAnswer = p.choices.some((c) => c.kind === 'answer');
      expect(hasAnswer).toBe(p.nota === 'wrong');
      expect(p.choices.at(-1)!.correct).toBe(p.nota === 'right');
    }
  });

  test("n'est jamais proposé pour une question qui le refuse", () => {
    const refused = passes(makeQuestion('r', 1, { nota: false }), 500);
    expect(refused.every((p) => p.nota === 'absent')).toBe(true);
  });
});

describe('« pourquoi ? »', () => {
  test('est tiré pour une part des passages directs, jamais quand « Aucune de ces réponses » est juste', () => {
    const eligible = passes().filter((p) => p.form === 'direct' && p.nota !== 'right');
    const asked = eligible.filter((p) => p.why);
    expect(asked.length / eligible.length).toBeGreaterThan(WHY_RATE - 0.04);
    expect(asked.length / eligible.length).toBeLessThan(WHY_RATE + 0.04);
    expect(passes().filter((p) => p.nota === 'right').every((p) => p.why === null)).toBe(true);
  });

  test('propose la bonne raison et trois mauvaises', () => {
    for (const p of passes(question, 500).filter((x) => x.why)) {
      expect(p.why).toHaveLength(4);
      expect(p.why!.filter((c) => c.kind === 'whyAnswer' && c.correct)).toHaveLength(1);
      expect(new Set(p.why!.map((c) => `${c.kind}:${c.index}`)).size).toBe(4);
    }
  });

  test("n'est jamais tiré pour une question qui n'en a pas", () => {
    expect(passes(makeQuestion('s', 1), 500).every((p) => p.why === null)).toBe(true);
  });
});

describe('réponse au clavier', () => {
  const numeric = makeQuestion('n', 2, { numeric: true });

  test('seulement pour les questions chiffrées, dans une part des passages', () => {
    expect(passes().some((p) => p.form === 'typed')).toBe(false);
    const typed = passes(numeric).filter((p) => p.form === 'typed');
    expect(typed.length / N).toBeGreaterThan(TYPED_RATE * 0.6);
    expect(typed.length / N).toBeLessThan(TYPED_RATE);
    expect(typed.every((p) => p.choices.length === 0 && p.nota === 'absent')).toBe(true);
  });

  test('accepte le nombre attendu, avec un point ou une virgule', () => {
    const typed = passes(numeric, 200).find((p) => p.form === 'typed')!;
    expect(isRight(numeric, typed, '3')).toBe(true);
    expect(isRight(numeric, typed, ' 3,0 ')).toBe(true);
    expect(isRight(numeric, typed, '3.0')).toBe(true);
    expect(isRight(numeric, typed, '4')).toBe(false);
    expect(isRight(numeric, typed, 'trois')).toBe(false);
    expect(isRight(numeric, typed, '')).toBe(false);
  });

  test('parseNumber refuse ce qui n’est pas un nombre', () => {
    expect(parseNumber('2,5')).toBe(2.5);
    expect(parseNumber('-1')).toBe(-1);
    expect(parseNumber('1e3')).toBeNaN();
    expect(parseNumber('3 prims')).toBeNaN();
  });
});

describe('correction', () => {
  test('seul le choix juste est accepté', () => {
    for (const p of passes(question, 300).filter((x) => x.form !== 'typed')) {
      p.choices.forEach((c, n) => expect(isRight(question, p, n)).toBe(c.correct));
      expect(isRight(question, p, 9)).toBe(false);
    }
  });

  test('la mémoire retient le nombre de passages, la formulation et les choix affichés', () => {
    const p = draw(question, undefined, seeded(5));
    const once = remember(p, undefined, 100);
    expect(once).toEqual({ asked: 1, lastDay: 100, variant: `${p.form}:${p.prompt}`, shown: [...p.choices, ...(p.why ?? [])].map((c) => `${c.kind}:${c.index}`) });
    expect(remember(p, once, 101).asked).toBe(2);
  });
});

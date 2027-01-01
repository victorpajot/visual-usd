/** Les séances : composition, priorités, verdicts, mur de révision. */
import { describe, expect, test } from 'vitest';
import { seeded } from '../../src/quiz/rng';
import { acquire, promote, skillStatus } from '../../src/quiz/schedule';
import { ACQUIRE_COUNT, RECALL_COUNT, agenda, applySession, counts, isRead, markQuizOpened, markTab, passMark, pickQuestions, planHome, planLesson, wallDue, type ItemResult, type Session } from '../../src/quiz/session';
import { emptySave } from '../../src/quiz/store';
import type { Save } from '../../src/quiz/types';
import { makeLesson } from './factory';

const J = 20_000;
const content = [makeLesson('stage'), makeLesson('attributes'), makeLesson('paths')];
const RIGHT: ItemResult = { right: true };
const WRONG: ItemResult = { right: false };

/** Répond à toute la séance : `wrong` questions ratées (les premières de la série visée), le reste juste. */
function answer(session: Session, wrong = 0, lesson?: string): ItemResult[] {
  let left = wrong;
  return session.items.map((item) => {
    if (left > 0 && item.purpose !== 'wall' && (!lesson || item.lesson === lesson)) {
      left--;
      return WRONG;
    }
    return RIGHT;
  });
}
const levels = (session: Session, lesson = 'stage') => {
  const quiz = content.find((c) => c.lesson === lesson)!;
  return session.items.map((item) => quiz.questions.find((q) => q.id === item.questionId)!.level).sort();
};

describe('leçon lue', () => {
  test('une leçon est lue quand Idée et Cas pratiques ont été ouverts', () => {
    let save = emptySave();
    expect(isRead(save, 'stage')).toBe(false);
    save = markTab(save, 'stage', 'concept');
    expect(isRead(save, 'stage')).toBe(false);
    save = markTab(markTab(save, 'stage', 'practice'), 'stage', 'practice');
    expect(isRead(save, 'stage')).toBe(true);
    expect(save.lessons.stage.tabs).toEqual(['concept', 'practice']);
  });

  test('ou quand le quiz est lancé depuis la leçon', () => {
    expect(isRead(markQuizOpened(emptySave(), 'paths'), 'paths')).toBe(true);
  });
});

describe('séance lancée depuis une leçon', () => {
  test('compétence jamais obtenue : huit questions, sur les trois niveaux', () => {
    const session = planLesson(content, emptySave(), 'stage', J, seeded(1));
    expect(session.items).toHaveLength(ACQUIRE_COUNT);
    expect(session.items.every((i) => i.purpose === 'acquire' && i.lesson === 'stage')).toBe(true);
    expect(new Set(session.items.map((i) => i.questionId)).size).toBe(ACQUIRE_COUNT);
    expect(levels(session)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
  });

  test('six bonnes réponses sur huit donnent la compétence, cinq ne la donnent pas', () => {
    expect(passMark(ACQUIRE_COUNT)).toBe(6);
    expect(passMark(RECALL_COUNT)).toBe(3);
    const session = planLesson(content, emptySave(), 'stage', J, seeded(1));
    const passed = applySession(emptySave(), session, answer(session, 2));
    expect(passed.outcomes).toEqual([{ lesson: 'stage', purpose: 'acquire', total: 8, successes: 6, mark: 6, verdict: 'acquired', skill: acquire(undefined, J) }]);
    expect(passed.save.skills.stage.dueDay).toBe(J + 1);
    const missed = applySession(emptySave(), session, answer(session, 3));
    expect(missed.outcomes[0].verdict).toBe('missed');
    expect(missed.save.skills.stage).toBeUndefined();
  });

  test('rappel dû : quatre questions ; trois bonnes réponses font passer au palier suivant', () => {
    const save: Save = { ...emptySave(), skills: { stage: acquire(undefined, J) } };
    const session = planLesson(content, save, 'stage', J + 1, seeded(2));
    expect(session.items).toHaveLength(RECALL_COUNT);
    expect(session.items.every((i) => i.purpose === 'recall')).toBe(true);
    expect(levels(session)).toEqual([1, 2, 2, 3]);
    const report = applySession(save, session, answer(session, 1));
    expect(report.outcomes[0]).toMatchObject({ verdict: 'kept', successes: 3, mark: 3 });
    expect(report.save.skills.stage).toEqual({ stage: 1, passedDay: J + 1, dueDay: J + 4, firstDay: J });
  });

  test('rappel raté : la compétence est perdue, et la séance suivante la fait repasser en huit questions', () => {
    const save: Save = { ...emptySave(), skills: { stage: promote(acquire(undefined, J), J + 1) } };
    const session = planLesson(content, save, 'stage', J + 4, seeded(3));
    const report = applySession(save, session, answer(session, 2));
    expect(report.outcomes[0]).toMatchObject({ verdict: 'lost', successes: 2, skill: undefined });
    expect(skillStatus(report.save.skills.stage, J + 4)).toBe('lost');
    const again = planLesson(content, report.save, 'stage', J + 4, seeded(4));
    expect(again.items.filter((i) => i.purpose === 'acquire')).toHaveLength(ACQUIRE_COUNT);
    const back = applySession(report.save, again, answer(again));
    expect(back.save.skills.stage).toEqual({ stage: 0, passedDay: J + 4, dueDay: J + 5, firstDay: J });
  });

  test('rappel trop en retard : la compétence est perdue sans même répondre', () => {
    const save: Save = { ...emptySave(), skills: { stage: acquire(undefined, J) } };
    const session = planLesson(content, save, 'stage', J + 9, seeded(5));
    expect(session.items.every((i) => i.purpose === 'acquire')).toBe(true);
  });

  test('quiz refait avant la date du rappel : entraînement, le palier ne bouge pas, les erreurs vont au mur', () => {
    const skill = promote(acquire(undefined, J), J + 1);
    const save: Save = { ...emptySave(), skills: { stage: skill } };
    const session = planLesson(content, save, 'stage', J + 2, seeded(6));
    expect(session.items).toHaveLength(RECALL_COUNT);
    expect(session.items.every((i) => i.purpose === 'train')).toBe(true);
    const report = applySession(save, session, answer(session, 4));
    expect(report.outcomes[0]).toMatchObject({ verdict: 'trained', successes: 0 });
    expect(report.save.skills.stage).toEqual(skill);
    expect(Object.keys(report.save.wall)).toHaveLength(4);
  });

  test('quiz complet refait avant la date du rappel : huit questions, le palier et la date ne bougent pas', () => {
    const skill = promote(acquire(undefined, J), J + 1);
    const save: Save = { ...emptySave(), skills: { stage: skill } };
    const session = planLesson(content, save, 'stage', J + 2, seeded(6), { full: true });
    expect(session.items).toHaveLength(ACQUIRE_COUNT);
    expect(session.items.every((i) => i.purpose === 'full')).toBe(true);
    expect(levels(session)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
    for (const wrong of [0, 8]) {
      const report = applySession(save, session, answer(session, wrong));
      expect(report.outcomes[0]).toMatchObject({ purpose: 'full', verdict: 'trained', total: 8, successes: 8 - wrong });
      expect(report.save.skills.stage).toEqual(skill);
    }
  });

  test('quiz complet réussi avec un rappel dû : il vaut le rappel, la compétence passe au palier suivant', () => {
    const save: Save = { ...emptySave(), skills: { stage: acquire(undefined, J) } };
    const session = planLesson(content, save, 'stage', J + 1, seeded(6), { full: true });
    expect(session.items.filter((i) => i.purpose === 'full')).toHaveLength(ACQUIRE_COUNT);
    const report = applySession(save, session, answer(session, 2));
    expect(report.outcomes[0]).toMatchObject({ purpose: 'full', verdict: 'kept', successes: 6, mark: 6 });
    expect(report.save.skills.stage).toEqual({ stage: 1, passedDay: J + 1, dueDay: J + 4, firstDay: J });
  });

  test('quiz complet raté avec un rappel dû : la compétence reste, et le rappel reste à passer', () => {
    const skill = acquire(undefined, J);
    const save: Save = { ...emptySave(), skills: { stage: skill } };
    const session = planLesson(content, save, 'stage', J + 1, seeded(6), { full: true });
    const report = applySession(save, session, answer(session, 3));
    expect(report.outcomes[0]).toMatchObject({ purpose: 'full', verdict: 'trained', successes: 5, mark: 6 });
    expect(report.save.skills.stage).toEqual(skill);
    expect(skillStatus(report.save.skills.stage, J + 1)).toBe('due');
    const recall = planLesson(content, report.save, 'stage', J + 1, seeded(7));
    expect(recall.items.filter((i) => i.purpose === 'recall')).toHaveLength(RECALL_COUNT);
  });

  test('quiz complet demandé sans compétence : la série habituelle, qui permet de l’obtenir', () => {
    const session = planLesson(content, emptySave(), 'stage', J, seeded(6), { full: true });
    expect(session.items.every((i) => i.purpose === 'acquire')).toBe(true);
  });

  test('les questions les moins posées passent d’abord', () => {
    const first = planLesson(content, emptySave(), 'stage', J, seeded(7));
    const save = applySession(emptySave(), first, answer(first, 8)).save;
    const fresh = content[0].questions.filter((q) => !save.questions[q.id]).map((q) => q.id);
    expect(fresh).toHaveLength(2);
    const second = pickQuestions(content[0], ACQUIRE_COUNT, save, seeded(8)).map((q) => q.id);
    expect(second).toEqual(expect.arrayContaining(fresh));
  });

  test('une séance interrompue ne change pas la compétence, mais retient les réponses données', () => {
    const session = planLesson(content, emptySave(), 'stage', J, seeded(9));
    const report = applySession(emptySave(), session, [WRONG, RIGHT]);
    expect(report.outcomes).toEqual([]);
    expect(report.items).toHaveLength(2);
    expect(Object.keys(report.save.wall)).toEqual([session.items[0].questionId]);
    expect(Object.keys(report.save.questions)).toHaveLength(2);
  });
});

describe('bonne réponse, mauvaise raison', () => {
  test('ne compte pas', () => {
    expect(counts({ right: true })).toBe(true);
    expect(counts({ right: true, whyRight: true })).toBe(true);
    expect(counts({ right: true, whyRight: false })).toBe(false);
    expect(counts({ right: false })).toBe(false);
  });

  test('fait manquer la compétence et envoie la question au mur', () => {
    const session = planLesson(content, emptySave(), 'stage', J, seeded(10));
    const results = session.items.map((_, n): ItemResult => (n < 3 ? { right: true, whyRight: false } : RIGHT));
    const report = applySession(emptySave(), session, results);
    expect(report.outcomes[0]).toMatchObject({ verdict: 'missed', successes: 5 });
    expect(Object.keys(report.save.wall).sort()).toEqual(session.items.slice(0, 3).map((i) => i.questionId).sort());
  });
});

describe('mur de révision', () => {
  const session = planLesson(content, emptySave(), 'stage', J, seeded(11));
  const report = applySession(emptySave(), session, answer(session, 2));
  const missed = session.items.slice(0, 2).map((i) => i.questionId);

  test('une question ratée y entre, et revient dès le lendemain', () => {
    expect(report.items.slice(0, 2).map((i) => i.wall)).toEqual(['added', 'added']);
    for (const id of missed) expect(report.save.wall[id]).toEqual({ lesson: 'stage', addedDay: J, dueDay: J + 1, misses: 1 });
    expect(wallDue(report.save, J)).toEqual([]);
    expect(wallDue(report.save, J + 1).sort()).toEqual([...missed].sort());
  });

  test('la séance du lendemain la repose, et la réussir l’efface', () => {
    const next = planLesson(content, report.save, 'stage', J + 1, seeded(12));
    expect(next.items.map((i) => i.questionId)).toEqual(expect.arrayContaining(missed));
    expect(new Set(next.items.map((i) => i.questionId)).size).toBe(next.items.length);
    const done = applySession(report.save, next, answer(next));
    expect(done.save.wall).toEqual({});
    expect(done.items.filter((i) => i.wall === 'erased').map((i) => i.item.questionId).sort()).toEqual([...missed].sort());
  });

  test('la réussir le jour même ne l’efface pas ; la rater encore repousse son retour', () => {
    const sameDay: Session = { origin: 'lesson', day: J, items: [session.items[0]] };
    expect(applySession(report.save, sameDay, [RIGHT]).save.wall[missed[0]]).toBeDefined();
    const later: Session = { origin: 'lesson', day: J + 3, items: [session.items[0]] };
    const again = applySession(report.save, later, [WRONG]);
    expect(again.items[0].wall).toBe('kept');
    expect(again.save.wall[missed[0]]).toEqual({ lesson: 'stage', addedDay: J, dueDay: J + 4, misses: 2 });
  });
});

describe('séance lancée depuis la page du quiz', () => {
  test('aucun thème coché : rien à poser', () => {
    expect(planHome(content, emptySave(), J, seeded(1), []).items).toEqual([]);
  });

  test('elle porte sur les thèmes cochés, lus ou non, et les mélange', () => {
    const session = planHome(content, emptySave(), J, seeded(2), ['stage', 'attributes']);
    expect(session.items).toHaveLength(2 * ACQUIRE_COUNT);
    expect(new Set(session.items.map((i) => i.lesson))).toEqual(new Set(['stage', 'attributes']));
    const order = session.items.map((i) => i.lesson).join(' ');
    expect(order).not.toBe([...session.items].map((i) => i.lesson).sort().join(' '));
  });

  test('tout sélectionner : une série par thème, sans question en double', () => {
    const session = planHome(content, emptySave(), J, seeded(3));
    expect(session.items).toHaveLength(content.length * ACQUIRE_COUNT);
    expect(new Set(session.items.map((i) => i.questionId)).size).toBe(session.items.length);
  });

  test('les rappels en retard de deux jours ou plus passent avant tout le reste', () => {
    const save = emptySave();
    save.skills = { stage: acquire(undefined, J), attributes: acquire(undefined, J + 3) };
    const session = planHome(content, save, J + 4, seeded(4));
    const purposes = session.items.map((i) => `${i.lesson}:${i.purpose}`);
    expect(purposes.slice(0, 4)).toEqual(Array(4).fill('stage:recall'));
    expect(purposes.slice(4).sort()).toEqual([...Array(4).fill('attributes:recall'), ...Array(8).fill('paths:acquire')].sort());
    expect(new Set(session.items.map((i) => i.questionId)).size).toBe(16);
  });

  test('un thème décoché n’apporte ni rappel ni question du mur', () => {
    const save = emptySave();
    save.skills = { stage: acquire(undefined, J) };
    save.wall = { [content[0].questions[0].id]: { lesson: 'stage', addedDay: J, dueDay: J + 1, misses: 1 } };
    const session = planHome(content, save, J + 1, seeded(8), ['paths']);
    expect(session.items.map((i) => `${i.lesson}:${i.purpose}`)).toEqual(Array(8).fill('paths:acquire'));
  });

  test('le mur des thèmes cochés revient, sans poser deux fois une question', () => {
    const save = emptySave();
    save.skills = { attributes: acquire(undefined, J) };
    save.wall = Object.fromEntries(content[0].questions.map((q) => [q.id, { lesson: 'stage', addedDay: J, dueDay: J + 1, misses: 1 }]));
    const session = planHome(content, save, J + 1, seeded(5), ['stage', 'attributes']);
    const count = (lesson: string, purpose: string) => session.items.filter((i) => i.lesson === lesson && i.purpose === purpose).length;
    expect(count('attributes', 'recall')).toBe(RECALL_COUNT);
    // La série de la leçon reste entière ; le mur n'ajoute que les questions qu'elle ne pose pas déjà.
    expect(count('stage', 'acquire')).toBe(ACQUIRE_COUNT);
    expect(count('stage', 'wall')).toBe(content[0].questions.length - ACQUIRE_COUNT);
    expect(new Set(session.items.map((i) => i.questionId)).size).toBe(session.items.length);
  });

  test('thèmes déjà acquis : entraînement, sans changer les paliers', () => {
    const save: Save = { ...emptySave(), skills: { stage: acquire(undefined, J), attributes: acquire(undefined, J) } };
    const session = planHome(content, save, J, seeded(6), ['stage', 'attributes']);
    expect(session.items).toHaveLength(8);
    expect(session.items.every((i) => i.purpose === 'train')).toBe(true);
    expect(new Set(session.items.map((i) => i.lesson)).size).toBe(2);
    expect(applySession(save, session, answer(session)).save.skills).toEqual(save.skills);
  });

  test('chaque série est jugée à part', () => {
    const save: Save = { ...emptySave(), skills: { stage: acquire(undefined, J), attributes: acquire(undefined, J) } };
    const session = planHome(content, save, J + 1, seeded(7), ['stage', 'attributes']);
    const report = applySession(save, session, answer(session, 2, 'stage'));
    const verdicts = Object.fromEntries(report.outcomes.map((o) => [o.lesson, o.verdict]));
    expect(verdicts).toEqual({ stage: 'lost', attributes: 'kept' });
  });
});

describe('ce qu’il y a à faire aujourd’hui', () => {
  test('rappels, retards, compétences perdues, compétences à obtenir, mur', () => {
    const save = emptySave();
    save.skills = { stage: acquire(undefined, J), attributes: acquire(undefined, J + 4) };
    save.wall = { 'paths-q0': { lesson: 'paths', addedDay: J, dueDay: J + 1, misses: 1 }, 'paths-q1': { lesson: 'paths', addedDay: J + 5, dueDay: J + 6, misses: 1 }, disparue: { lesson: 'paths', addedDay: J, dueDay: J + 1, misses: 1 } };
    expect(agenda(content, save, J + 5)).toEqual({ recalls: ['stage', 'attributes'], late: ['stage'], lost: [], toAcquire: ['paths'], held: [], wallDue: 1, wallTotal: 2 });
    expect(agenda(content, save, J + 9)).toMatchObject({ recalls: ['attributes'], late: ['attributes'], lost: ['stage'] });
    expect(agenda(content, emptySave(), J)).toEqual({ recalls: [], late: [], lost: [], toAcquire: ['stage', 'attributes', 'paths'], held: [], wallDue: 0, wallTotal: 0 });
  });
});

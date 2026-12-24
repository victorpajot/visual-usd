/** La programmation des rappels et la perte de compétence. */
import { describe, expect, test } from 'vitest';
import { INTERVALS, THRESHOLD, acquire, lastChanceDay, lose, promote, retention, settle, skillStatus } from '../../src/quiz/schedule';
import { emptySave } from '../../src/quiz/store';

const J = 20_000;

describe('programmation des rappels', () => {
  test('une compétence obtenue programme son premier rappel le lendemain', () => {
    const skill = acquire(undefined, J);
    expect(skill).toEqual({ stage: 0, passedDay: J, dueDay: J + 1, firstDay: J });
    expect(skillStatus(skill, J)).toBe('held');
    expect(skillStatus(skill, J + 1)).toBe('due');
  });

  test('chaque rappel réussi fait passer au palier suivant : 1, 3, 7, 14, 30, 90, 180 jours', () => {
    let skill = acquire(undefined, J);
    let day = J;
    const waits = [skill.dueDay - day];
    for (let k = 1; k < INTERVALS.length; k++) {
      day = skill.dueDay;
      skill = promote(skill, day);
      waits.push(skill.dueDay - day);
    }
    expect(waits).toEqual([1, 3, 7, 14, 30, 90, 180]);
  });

  test('au dernier palier, le rappel revient tous les 180 jours', () => {
    let skill = acquire(undefined, J);
    for (let k = 0; k < 10; k++) skill = promote(skill, skill.dueDay);
    expect(skill.stage).toBe(INTERVALS.length - 1);
    expect(skill.dueDay - skill.passedDay).toBe(180);
  });

  test('un rappel passé en retard compte le palier suivant à partir du jour où il est passé', () => {
    const skill = promote(acquire(undefined, J), J + 4);
    expect(skill.passedDay).toBe(J + 4);
    expect(skill.dueDay).toBe(J + 4 + 3);
    expect(skill.firstDay).toBe(J);
  });

  test('un rappel en retard de deux jours ou plus est prioritaire', () => {
    const skill = acquire(undefined, J);
    expect(skillStatus(skill, J + 2)).toBe('due');
    expect(skillStatus(skill, J + 3)).toBe('late');
  });
});

describe('perte de compétence', () => {
  test('un rappel raté fait perdre la compétence', () => {
    const skill = lose(acquire(undefined, J), J + 1, 'failed');
    expect(skillStatus(skill, J + 1)).toBe('lost');
    expect(skill.lost).toEqual({ day: J + 1, reason: 'failed' });
  });

  test('le retard toléré vaut la durée du palier, sept jours au moins', () => {
    const first = acquire(undefined, J);
    expect(lastChanceDay(first)).toBe(J + 1 + 7);
    expect(skillStatus(first, J + 8)).toBe('late');
    expect(skillStatus(first, J + 9)).toBe('lost');

    let month = first;
    for (let k = 0; k < 4; k++) month = promote(month, month.dueDay);
    expect(month.dueDay - month.passedDay).toBe(30);
    expect(lastChanceDay(month)).toBe(month.dueDay + 30);
    expect(skillStatus(month, month.dueDay + 30)).toBe('late');
    expect(skillStatus(month, month.dueDay + 31)).toBe('lost');
  });

  test('settle inscrit dans la sauvegarde les compétences perdues par retard, et seulement elles', () => {
    const save = { ...emptySave(), skills: { stage: acquire(undefined, J), paths: acquire(undefined, J + 20) } };
    const settled = settle(save, J + 21);
    expect(settled.skills.stage.lost).toEqual({ day: J + 9, reason: 'late' });
    expect(settled.skills.paths.lost).toBeUndefined();
    expect(settle(settled, J + 21)).toBe(settled);
    expect(save.skills.stage.lost).toBeUndefined();
  });

  test('une compétence perdue puis repassée repart du premier palier, en gardant sa première date', () => {
    const lost = lose(promote(promote(acquire(undefined, J), J + 1), J + 4), J + 11, 'failed');
    const again = acquire(lost, J + 12);
    expect(again).toEqual({ stage: 0, passedDay: J + 12, dueDay: J + 13, firstDay: J });
    expect(skillStatus(again, J + 12)).toBe('held');
  });
});

describe('courbe de l’oubli', () => {
  test('elle part de 100 % et atteint le seuil le jour du rappel', () => {
    for (let stage = 0; stage < INTERVALS.length; stage++) {
      const skill = { stage, passedDay: J, dueDay: J + INTERVALS[stage], firstDay: J };
      expect(retention(skill, J)).toBe(1);
      expect(retention(skill, skill.dueDay)).toBeCloseTo(THRESHOLD, 10);
      expect(retention(skill, skill.dueDay + 1)).toBeLessThan(THRESHOLD);
    }
  });

  test('plus le palier est haut, plus elle descend lentement', () => {
    const at = (stage: number) => retention({ stage, passedDay: J, dueDay: J + INTERVALS[stage], firstDay: J }, J + 7);
    expect(at(0)).toBeLessThan(at(2));
    expect(at(2)).toBeLessThan(at(5));
  });
});

/** La sauvegarde locale : aller-retour, versions, migrations, sauvegarde illisible. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { localDay, dayToDate } from '../../src/quiz/days';
import { seeded } from '../../src/quiz/rng';
import { applySession, planLesson } from '../../src/quiz/session';
import { BACKUP_KEY, SAVE_KEY, SAVE_VERSION, emptySave, loadSave, migrate, parseSave, writeSave, type SaveStorage } from '../../src/quiz/store';
import { makeLesson } from './factory';

function memoryStorage(initial: Record<string, string> = {}): SaveStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

describe('sauvegarde locale', () => {
  test('sans sauvegarde, on part d’une sauvegarde vide à la version courante', () => {
    expect(loadSave(memoryStorage())).toEqual({ version: SAVE_VERSION, lessons: {}, skills: {}, wall: {}, questions: {} });
  });

  test('ce qui est enregistré est relu à l’identique', () => {
    const content = [makeLesson('stage')];
    const session = planLesson(content, emptySave(), 'stage', 20_000, seeded(1));
    const save = applySession(emptySave(), session, session.items.map((_, n) => ({ right: n > 0 }))).save;
    const storage = memoryStorage();
    expect(writeSave(storage, save)).toBe(true);
    expect(loadSave(storage)).toEqual(save);
    expect(JSON.parse(storage.data[SAVE_KEY]).version).toBe(SAVE_VERSION);
  });

  test('une sauvegarde illisible est mise de côté, pas écrasée en silence', () => {
    for (const broken of ['{pas du json', '[]', '{"version":1}', JSON.stringify({ ...emptySave(), version: SAVE_VERSION + 1 })]) {
      const storage = memoryStorage({ [SAVE_KEY]: broken });
      expect(loadSave(storage)).toEqual(emptySave());
      expect(storage.data[BACKUP_KEY]).toBe(broken);
    }
  });

  test('un stockage qui refuse de lire ou d’écrire ne fait pas planter le quiz', () => {
    const refusing: SaveStorage = {
      getItem: () => {
        throw new Error('refusé');
      },
      setItem: () => {
        throw new Error('plein');
      },
    };
    expect(loadSave(refusing)).toEqual(emptySave());
    expect(writeSave(refusing, emptySave())).toBe(false);
  });
});

describe('versions et migrations', () => {
  test('la progression enregistrée avec la version 1 se relit avec le site d’aujourd’hui', () => {
    // Ce fichier est figé : il ne doit jamais être régénéré. Si ce test casse, il manque une migration.
    const text = readFileSync(resolve(import.meta.dirname, 'sauvegarde-v1.json'), 'utf8');
    const save = parseSave(text)!;
    expect(save.version).toBe(SAVE_VERSION);
    expect(save.skills.stage).toEqual({ stage: 2, passedDay: 20454, dueDay: 20461, firstDay: 20450 });
    expect(save.skills.attributes.lost).toEqual({ day: 20452, reason: 'failed' });
    expect(save.wall['attributes-fallback']).toEqual({ lesson: 'attributes', addedDay: 20452, dueDay: 20453, misses: 2 });
    expect(save.lessons.paths).toEqual({ tabs: ['concept'] });
    expect(save.questions['stage-traverse-order'].asked).toBe(3);
  });

  test('les migrations s’enchaînent de version en version', () => {
    const migrations = {
      0: (old: Record<string, unknown>) => ({ version: 1, skills: old.competences }),
      1: (old: Record<string, unknown>) => ({ ...old, version: 2, wall: {} }),
    };
    expect(migrate({ version: 0, competences: { stage: 1 } }, migrations, 2)).toEqual({ version: 2, skills: { stage: 1 }, wall: {} });
    expect(migrate({ version: 1, skills: {} }, migrations, 2)).toEqual({ version: 2, skills: {}, wall: {} });
    expect(migrate({ version: 2, skills: {} }, migrations, 2)).toEqual({ version: 2, skills: {} });
  });

  test('une migration manquante, une version inconnue ou plus récente : rien n’est inventé', () => {
    expect(migrate({ version: 0 }, {}, 1)).toBeNull();
    expect(migrate({ version: 3 }, {}, 2)).toBeNull();
    expect(migrate({ version: 'un' }, {}, 1)).toBeNull();
    expect(migrate(null)).toBeNull();
    expect(migrate({ version: 0 }, { 0: (old) => ({ ...old, version: 5 }) }, 5)).toBeNull();
  });
});

describe('jours locaux', () => {
  test('un jour du calendrier a un seul numéro, du matin au soir', () => {
    const morning = new Date(2026, 11, 24, 0, 5);
    const night = new Date(2026, 11, 24, 23, 55);
    expect(localDay(morning)).toBe(localDay(night));
    expect(localDay(new Date(2026, 11, 25, 0, 5))).toBe(localDay(morning) + 1);
  });

  test('le numéro d’un jour se reconvertit en date', () => {
    const date = dayToDate(localDay(new Date(2026, 11, 24, 15, 30)));
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 11, 24, 0]);
  });
});

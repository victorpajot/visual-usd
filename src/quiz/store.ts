/**
 * La sauvegarde du lecteur : locale (localStorage), sans compte ni serveur, et versionnée. Quand le
 * format change, on ajoute une migration ici et on incrémente SAVE_VERSION : une progression enregistrée
 * avec une ancienne version du site est convertie à l'ouverture, jamais effacée.
 */
import type { Save } from './types';

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'visual-usd:quiz';
/** Une sauvegarde illisible (abîmée, ou écrite par une version plus récente du site) est mise de côté ici. */
export const BACKUP_KEY = 'visual-usd:quiz:illisible';

/** Ce dont le moteur a besoin d'un stockage : `localStorage` dans l'app, un objet en mémoire dans les tests. */
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem'>;

type Versioned = { version: number } & Record<string, unknown>;
/** `MIGRATIONS[n]` convertit une sauvegarde de version n en version n + 1. */
export type Migrations = Record<number, (old: Versioned) => Versioned>;
export const MIGRATIONS: Migrations = {};

export function emptySave(): Save {
  return { version: SAVE_VERSION, lessons: {}, skills: {}, wall: {}, questions: {} };
}

/** Amène une sauvegarde à la version `target` en enchaînant les migrations. `null` si c'est impossible. */
export function migrate(raw: unknown, migrations: Migrations = MIGRATIONS, target: number = SAVE_VERSION): Versioned | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  let save = raw as Versioned;
  if (!Number.isInteger(save.version) || save.version < 0 || save.version > target) return null;
  while (save.version < target) {
    const step = migrations[save.version];
    if (!step) return null;
    const from = save.version;
    save = step(save);
    if (save.version !== from + 1) return null;
  }
  return save;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Lit une sauvegarde depuis son texte JSON. `null` si elle n'est pas lisible. */
export function parseSave(text: string): Save | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const save = migrate(raw);
  if (!save || !isRecord(save.lessons) || !isRecord(save.skills) || !isRecord(save.wall) || !isRecord(save.questions)) return null;
  return save as unknown as Save;
}

/** Charge la sauvegarde. Une sauvegarde illisible est mise de côté, et l'on repart d'une sauvegarde vide. */
export function loadSave(storage: SaveStorage): Save {
  let text: string | null = null;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return emptySave();
  }
  if (text === null) return emptySave();
  const save = parseSave(text);
  if (save) return save;
  try {
    storage.setItem(BACKUP_KEY, text);
  } catch {
    // Stockage plein ou refusé : rien à mettre de côté.
  }
  return emptySave();
}

/** Enregistre la sauvegarde. Rend `false` si le navigateur refuse (navigation privée, stockage plein). */
export function writeSave(storage: SaveStorage, save: Save): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

/**
 * La courbe de l'oubli : une compétence réussie programme des rappels à intervalles croissants.
 * Chaque rappel réussi fait passer au palier suivant ; un rappel raté ou trop en retard la fait perdre.
 */
import type { Save, Skill } from './types';

/** Les intervalles entre deux rappels, en jours, palier par palier. Le dernier se répète. */
export const INTERVALS = [1, 3, 7, 14, 30, 90, 180] as const;
/** Un rappel en retard d'au moins ce nombre de jours passe avant tout le reste. */
export const LATE_PRIORITY_DAYS = 2;
/** Le retard toléré vaut la durée du palier, sans descendre sous ce nombre de jours. */
export const MIN_GRACE_DAYS = 7;
/** Ce qu'il reste en mémoire le jour du rappel, selon l'estimation de la courbe. */
export const THRESHOLD = 0.8;

export function intervalOf(stage: number): number {
  return INTERVALS[Math.min(Math.max(stage, 0), INTERVALS.length - 1)];
}

/** Le dernier jour où le rappel peut encore être passé. Le lendemain, la compétence est perdue. */
export function lastChanceDay(skill: Skill): number {
  return skill.dueDay + Math.max(intervalOf(skill.stage), MIN_GRACE_DAYS);
}

/**
 * L'état d'une compétence un jour donné :
 * `none` jamais obtenue, `held` détenue et à jour, `due` rappel à faire, `late` rappel en retard de
 * deux jours ou plus, `lost` perdue.
 */
export type SkillStatus = 'none' | 'held' | 'due' | 'late' | 'lost';

export function skillStatus(skill: Skill | undefined, today: number): SkillStatus {
  if (!skill) return 'none';
  if (skill.lost || today > lastChanceDay(skill)) return 'lost';
  if (today - skill.dueDay >= LATE_PRIORITY_DAYS) return 'late';
  return today >= skill.dueDay ? 'due' : 'held';
}

/** Le nombre de jours de retard d'un rappel (0 s'il n'est pas encore dû). */
export function lateness(skill: Skill, today: number): number {
  return Math.max(0, today - skill.dueDay);
}

/** La compétence vient d'être obtenue : premier rappel au premier palier. */
export function acquire(previous: Skill | undefined, today: number): Skill {
  return { stage: 0, passedDay: today, dueDay: today + intervalOf(0), firstDay: previous?.firstDay ?? today };
}

/** Le rappel est réussi : palier suivant, et prochain rappel compté à partir d'aujourd'hui. */
export function promote(skill: Skill, today: number): Skill {
  const stage = Math.min(skill.stage + 1, INTERVALS.length - 1);
  return { stage, passedDay: today, dueDay: today + intervalOf(stage), firstDay: skill.firstDay };
}

/** Le rappel est raté : la compétence est perdue. */
export function lose(skill: Skill, today: number, reason: 'failed' | 'late'): Skill {
  return { ...skill, lost: { day: today, reason } };
}

/** Inscrit dans la sauvegarde les compétences perdues par retard. À appeler à l'ouverture du site. */
export function settle(save: Save, today: number): Save {
  let skills = save.skills;
  for (const [lesson, skill] of Object.entries(save.skills)) {
    if (!skill.lost && today > lastChanceDay(skill)) {
      if (skills === save.skills) skills = { ...save.skills };
      skills[lesson] = lose(skill, lastChanceDay(skill) + 1, 'late');
    }
  }
  return skills === save.skills ? save : { ...save, skills };
}

/**
 * Ce qu'il reste en mémoire, entre 0 et 1 : une estimation, qui part de 1 le jour de la réussite et
 * atteint le seuil (THRESHOLD) le jour du rappel. Plus le palier est haut, plus elle descend lentement.
 */
export function retention(skill: Skill, day: number): number {
  const elapsed = Math.max(0, day - skill.passedDay);
  return Math.pow(THRESHOLD, elapsed / intervalOf(skill.stage));
}

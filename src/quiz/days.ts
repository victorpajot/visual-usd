/**
 * Le moteur compte en jours locaux : un entier par jour du calendrier du lecteur. Un rappel « à J+1 »
 * est dû le lendemain, quelle que soit l'heure de la veille.
 */
const DAY_MS = 86_400_000;

/** Le numéro du jour local d'une date. */
export function localDay(date: Date = new Date()): number {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / DAY_MS);
}

/** La date (à minuit, heure locale) d'un numéro de jour. */
export function dayToDate(day: number): Date {
  const utc = new Date(day * DAY_MS);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
}

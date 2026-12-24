/** Les dates du quiz, écrites pour le lecteur : « aujourd'hui », « demain », puis le jour et le mois. */
import { dayToDate } from '../../quiz';
import type { Locale } from '../../lessons/types';

const WORDS = { fr: { today: "aujourd'hui", tomorrow: 'demain', yesterday: 'hier' }, en: { today: 'today', tomorrow: 'tomorrow', yesterday: 'yesterday' } };

/** « 27 décembre », avec l'année si ce n'est pas celle d'aujourd'hui. */
export function dayLabel(day: number, today: number, locale: Locale, short = false): string {
  const date = dayToDate(day);
  const sameYear = date.getFullYear() === dayToDate(today).getFullYear();
  const label = new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: short ? 'short' : 'long', ...(sameYear ? {} : { year: 'numeric' }) }).format(date);
  return locale === 'fr' ? label.replace(/^1 /, '1er ') : label;
}

/** « demain, le 25 décembre » ; `plain` : sans le mot quand ce n'est ni hier, ni aujourd'hui, ni demain. */
export function dayPhrase(day: number, today: number, locale: Locale): string {
  const words = WORDS[locale];
  const label = dayLabel(day, today, locale);
  if (day === today) return words.today;
  if (day === today + 1) return locale === 'fr' ? `${words.tomorrow}, le ${label}` : `${words.tomorrow}, ${label}`;
  if (day === today - 1) return locale === 'fr' ? `${words.yesterday}, le ${label}` : `${words.yesterday}, ${label}`;
  return locale === 'fr' ? `le ${label}` : `on ${label}`;
}

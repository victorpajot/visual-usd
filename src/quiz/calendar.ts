/**
 * Le rappel d'une séance, à inscrire dans un agenda : un lien Google Agenda pré-rempli et un fichier .ics
 * (Apple, Outlook). Tout se fait dans le navigateur : le site ne lit aucun agenda et n'ouvre aucun compte.
 */
import type { Report } from './session';

const DAY_MS = 86_400_000;

/** Le jour du rappel le plus proche après une séance, et les leçons attendues ce jour-là. */
export interface Reminder {
  day: number;
  lessons: string[];
}

/**
 * Le prochain jour où la séance donne quelque chose à revoir : le rappel d'une compétence détenue, ou le
 * lendemain pour une compétence manquée, perdue, ou une question restée sur le mur de révision.
 */
export function nextReminder(report: Report, today: number): Reminder | undefined {
  const days = new Map<number, Set<string>>();
  const add = (day: number, lesson: string) => days.set(day, (days.get(day) ?? new Set()).add(lesson));
  for (const o of report.outcomes) {
    if (o.verdict === 'missed' || o.verdict === 'lost' || !o.skill) add(today + 1, o.lesson);
    else if (o.skill.dueDay > today) add(o.skill.dueDay, o.lesson);
  }
  for (const row of report.items) if (row.wall === 'added' || row.wall === 'kept') add(today + 1, row.item.lesson);
  if (!days.size) return undefined;
  const day = Math.min(...days.keys());
  return { day, lessons: [...days.get(day)!] };
}

/** Un événement d'une journée entière. */
export interface CalendarEvent {
  /** Un identifiant stable : rouvrir le même fichier ne crée pas un second événement. */
  uid: string;
  title: string;
  details: string;
  /** L'adresse à ouvrir le jour du rappel. */
  url: string;
  /** Le numéro du jour local (voir days.ts). */
  day: number;
}

/** « 20270103 » : la date d'un numéro de jour, sans heure ni fuseau. */
export function compactDate(day: number): string {
  const date = new Date(day * DAY_MS);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${two(date.getUTCMonth() + 1)}${two(date.getUTCDate())}`;
}

/** Le lien qui ouvre Google Agenda sur l'événement pré-rempli ; la personne le confirme elle-même. */
export function googleCalendarUrl(event: CalendarEvent): string {
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    // Une journée entière : la date de fin est le lendemain.
    dates: `${compactDate(event.day)}/${compactDate(event.day + 1)}`,
    details: `${event.details}\n${event.url}`,
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}

const escapeText = (text: string) => text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** RFC 5545 : une ligne ne dépasse pas 75 octets ; la suite commence par une espace. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = '';
      size = 0;
    }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

/** Le fichier .ics de l'événement, avec une alerte à 9 h le jour du rappel. `stamp` : le moment de la création. */
export function icsFile(event: CalendarEvent, stamp: Date): string {
  const utc = stamp.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//visual-usd//quiz//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${utc}`,
    `DTSTART;VALUE=DATE:${compactDate(event.day)}`,
    `DTEND;VALUE=DATE:${compactDate(event.day + 1)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(`${event.details}\n${event.url}`)}`,
    `URL:${event.url}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(event.title)}`,
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Le fichier .ics en adresse `data:` : un simple lien le télécharge, ou l'ouvre dans l'agenda sur iPhone. */
export function icsDataUrl(ics: string): string {
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

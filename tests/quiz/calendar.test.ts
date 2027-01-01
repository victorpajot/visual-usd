/** Le rappel à inscrire dans un agenda : le jour retenu, le lien Google Agenda, le fichier .ics. */
import { describe, expect, test } from 'vitest';
import { compactDate, googleCalendarUrl, icsDataUrl, icsFile, nextReminder, type CalendarEvent } from '../../src/quiz/calendar';
import { seeded } from '../../src/quiz/rng';
import { acquire } from '../../src/quiz/schedule';
import { applySession, planLesson, type ItemResult, type Session } from '../../src/quiz/session';
import { emptySave } from '../../src/quiz/store';
import type { Save } from '../../src/quiz/types';
import { makeLesson } from './factory';

const J = 20_819; // le 1er janvier 2027
const content = [makeLesson('stage'), makeLesson('paths')];
const answers = (session: Session, wrong: number): ItemResult[] => session.items.map((_, n) => ({ right: n >= wrong }));
const event: CalendarEvent = { uid: 'quiz-20821-stage@example.org', title: 'Rappel de quiz : règles, faits', details: 'Séance courte ; quatre questions.', url: 'https://example.org/fr/rules#tab-quiz', day: J + 2 };

describe('le jour du rappel', () => {
  test('compétence obtenue : le rappel est le lendemain', () => {
    const session = planLesson(content, emptySave(), 'stage', J, seeded(1));
    expect(nextReminder(applySession(emptySave(), session, answers(session, 0)), J)).toEqual({ day: J + 1, lessons: ['stage'] });
  });

  test('rappel réussi : le jour du palier suivant, trois jours plus tard', () => {
    const save: Save = { ...emptySave(), skills: { stage: acquire(undefined, J - 1) } };
    const session = planLesson(content, save, 'stage', J, seeded(2));
    expect(nextReminder(applySession(save, session, answers(session, 0)), J)).toEqual({ day: J + 3, lessons: ['stage'] });
  });

  test('compétence manquée : le lendemain, pour réessayer', () => {
    const session = planLesson(content, emptySave(), 'stage', J, seeded(1));
    expect(nextReminder(applySession(emptySave(), session, answers(session, 8)), J)).toEqual({ day: J + 1, lessons: ['stage'] });
  });

  test('une question ratée reste sur le mur : le lendemain passe avant un rappel plus lointain', () => {
    const save: Save = { ...emptySave(), skills: { stage: acquire(undefined, J - 1) } };
    const session = planLesson(content, save, 'stage', J, seeded(2));
    const report = applySession(save, session, answers(session, 1));
    expect(report.outcomes[0].verdict).toBe('kept');
    expect(nextReminder(report, J)).toEqual({ day: J + 1, lessons: ['stage'] });
  });

  test('séance sans réponse : aucun rappel à proposer', () => {
    const session = planLesson(content, emptySave(), 'stage', J, seeded(1));
    expect(nextReminder(applySession(emptySave(), session, []), J)).toBeUndefined();
  });
});

describe('le lien Google Agenda', () => {
  test('une journée entière : la fin est le lendemain, y compris au changement de mois', () => {
    expect(compactDate(J)).toBe('20270101');
    expect(compactDate(J + 30)).toBe('20270131');
    const url = new URL(googleCalendarUrl({ ...event, day: J + 30 }));
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render');
    expect(url.searchParams.get('action')).toBe('TEMPLATE');
    expect(url.searchParams.get('dates')).toBe('20270131/20270201');
  });

  test('le titre et le lien du quiz sont transmis tels quels', () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.searchParams.get('text')).toBe(event.title);
    expect(url.searchParams.get('details')).toBe(`${event.details}\n${event.url}`);
  });
});

describe('le fichier .ics', () => {
  const ics = icsFile(event, new Date(Date.UTC(2027, 0, 1, 9, 15, 30)));
  const lines = ics.split('\r\n');

  test('un événement d’une journée, avec son identifiant, sa date de création et une alerte', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines.at(-2)).toBe('END:VCALENDAR');
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(lines).toContain('UID:quiz-20821-stage@example.org');
    expect(lines).toContain('DTSTAMP:20270101T091530Z');
    expect(lines).toContain('DTSTART;VALUE=DATE:20270103');
    expect(lines).toContain('DTEND;VALUE=DATE:20270104');
    expect(lines).toContain('TRIGGER:PT9H');
    expect(lines.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(1);
  });

  test('les virgules, points-virgules et retours à la ligne du texte sont échappés', () => {
    expect(lines).toContain('SUMMARY:Rappel de quiz : règles\\, faits');
    expect(ics.replace(/\r\n /g, '')).toContain('DESCRIPTION:Séance courte \\; quatre questions.\\nhttps://example.org/fr/rules#tab-quiz');
  });

  test('aucune ligne ne dépasse 75 octets, même avec des accents', () => {
    const long = icsFile({ ...event, title: 'é'.repeat(120) }, new Date(0));
    for (const line of long.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(long.replace(/\r\n /g, '')).toContain(`SUMMARY:${'é'.repeat(120)}`);
  });

  test('l’adresse data: redonne le fichier', () => {
    const href = icsDataUrl(ics);
    expect(href.startsWith('data:text/calendar;charset=utf-8,')).toBe(true);
    expect(decodeURIComponent(href.split(',')[1])).toBe(ics);
  });
});

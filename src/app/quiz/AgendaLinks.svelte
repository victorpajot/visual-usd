<script lang="ts">
  /**
   * Le rappel à inscrire dans un agenda : un lien Google Agenda pré-rempli et un fichier .ics, sans compte
   * ni serveur. Affiché dans le bilan d'une séance et dans l'onglet Quiz d'une compétence détenue.
   */
  import { googleCalendarUrl, icsDataUrl, icsFile, type CalendarEvent, type Reminder } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { findLesson } from '../../lessons/registry';
  import { QUIZ, routeUrl } from '../router.svelte';
  import { typo } from '../typo';
  import { dayPhrase } from './dates';
  import { quizTexts } from './texts';

  let { reminder, today, locale }: { reminder: Reminder; today: number; locale: Locale } = $props();
  const tx = $derived(quizTexts(locale));
  const title = (lessonId: string) => findLesson(lessonId)?.texts[locale].title ?? lessonId;
  const event = $derived.by((): CalendarEvent => {
    const one = reminder.lessons.length === 1 ? reminder.lessons[0] : undefined;
    return {
      uid: `quiz-${reminder.day}-${reminder.lessons.join('-')}@${location.hostname}`,
      title: tx.agendaEvent(reminder.lessons.map(title)),
      details: tx.agendaDetails,
      url: location.origin + (one ? `${routeUrl(locale, one)}#tab-quiz` : routeUrl(locale, QUIZ)),
      day: reminder.day,
    };
  });
</script>

<div class="agenda">
  <p>{typo(tx.agendaAsk(dayPhrase(reminder.day, today, locale)))}</p>
  <div class="agenda-links">
    <a class="qz-btn" href={googleCalendarUrl(event)} target="_blank" rel="noopener">{tx.agendaGoogle}</a>
    <a class="qz-btn" href={icsDataUrl(icsFile(event, new Date()))} download="rappel-quiz.ics">{tx.agendaFile}</a>
  </div>
</div>

<style>
  .agenda { display: flex; flex-direction: column; gap: 10px; padding: 12px 16px; border: 1px dashed var(--border); border-radius: var(--radius); }
  .agenda p { margin: 0; }
  .agenda-links { display: flex; flex-wrap: wrap; gap: 10px; }
  @media (max-width: 800px) {
    .agenda-links :global(.qz-btn) { flex: 1 1 auto; }
  }
</style>

<script lang="ts">
  /** L'état d'une compétence, en une étiquette : à obtenir, acquise, rappel à faire, en retard, perdue. */
  import { skillStatus, type Skill } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { quizTexts } from './texts';

  let { skill, today, locale, unread = false }: { skill: Skill | undefined; today: number; locale: Locale; /** La leçon n'est pas encore lue. */ unread?: boolean } = $props();
  const tx = $derived(quizTexts(locale));
  const status = $derived(skillStatus(skill, today));
  const LABELS = { none: 'statusNone', held: 'statusHeld', due: 'statusDue', late: 'statusLate', lost: 'statusLost' } as const;
</script>

<span class="chip {unread && status === 'none' ? 'unread' : status}">{unread && status === 'none' ? tx.statusUnread : tx[LABELS[status]]}</span>

<style>
  .chip { display: inline-block; padding: 2px 10px; border-radius: 999px; border: 1px solid var(--border); color: var(--text-dim); font: 700 0.72rem/1.6 var(--font-display); letter-spacing: 0.05em; text-transform: uppercase; white-space: nowrap; }
  .chip.held { border-color: var(--or); color: var(--or); }
  .chip.due { border-color: var(--ciel); color: var(--ciel); }
  .chip.late, .chip.lost { border-color: var(--rouge); color: var(--rouge); }
  .chip.unread { opacity: 0.7; }
</style>

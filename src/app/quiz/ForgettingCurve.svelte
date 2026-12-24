<script lang="ts">
  /**
   * La courbe de l'oubli d'une compétence : ce qu'il reste en mémoire (de 0 à 100 %) au fil du temps,
   * avec le seuil, aujourd'hui et la date du prochain rappel. C'est une estimation (voir schedule.ts).
   */
  import { THRESHOLD, intervalOf, retention, type Skill } from '../../quiz';
  import type { Locale } from '../../lessons/types';
  import { dayLabel, dayPhrase } from './dates';
  import { quizTexts } from './texts';

  let { skill, today, locale }: { skill: Skill; today: number; locale: Locale } = $props();
  const tx = $derived(quizTexts(locale));
  /** « 80 % » en français, « 80% » en anglais. */
  const share100 = (share: number) => `${Math.round(share * 100)}${locale === 'fr' ? '\u00a0%' : '%'}`;

  // Le repère : marges pour les graduations et les noms des axes.
  const W = 360;
  const H = 236;
  const L = 46;
  const R = 14;
  const T = 30;
  const B = 58;
  const plotW = W - L - R;
  const plotH = H - T - B;

  const first = $derived(skill.passedDay);
  const last = $derived(Math.max(skill.dueDay + Math.max(1, Math.round(intervalOf(skill.stage) * 0.5)), today + 1));
  const x = (day: number) => L + ((day - first) / (last - first)) * plotW;
  const y = (share: number) => T + (1 - share) * plotH;
  const path = $derived(
    Array.from({ length: 61 }, (_, k) => first + ((last - first) * k) / 60)
      .map((day, k) => `${k ? 'L' : 'M'}${x(day).toFixed(1)},${y(retention(skill, day)).toFixed(1)}`)
      .join(' '),
  );
  const now = $derived(Math.min(Math.max(today, first), last));
  const percent = $derived(Math.round(retention(skill, now) * 100));
  const GRID = [0, 0.2, 0.4, 0.6, 0.8, 1];
  /** Les graduations du temps : réussite, aujourd'hui, rappel. Deux dates confondues partagent leur graduation. */
  const ticks = $derived.by(() => {
    const out: { day: number; words: string[] }[] = [];
    const add = (day: number, word: string) => {
      const same = out.find((t) => t.day === day);
      if (same) same.words.push(word);
      else out.push({ day, words: [word] });
    };
    add(first, tx.curvePassed);
    add(now, tx.curveToday);
    add(skill.dueDay, tx.curveRecall);
    return out.sort((a, b) => a.day - b.day);
  });
  /** L'ancrage du texte d'une graduation, pour qu'il ne sorte pas du cadre. */
  const anchor = (day: number) => (x(day) < L + 34 ? 'start' : x(day) > W - R - 34 ? 'end' : 'middle');
</script>

<figure class="curve">
  <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={tx.curveAlt(percent, dayPhrase(skill.dueDay, today, locale))}>
    <text class="axis" x={L - 36} y={14}>{tx.curveY}</text>
    {#each GRID as g (g)}
      <line class="grid" x1={L} x2={W - R} y1={y(g)} y2={y(g)} />
      <text class="tick" x={L - 6} y={y(g) + 4} text-anchor="end">{share100(g)}</text>
    {/each}
    <!-- Après la date du rappel : la zone où la compétence est en retard. -->
    <rect class="late" x={x(skill.dueDay)} y={T} width={W - R - x(skill.dueDay)} height={plotH} />
    <line class="threshold" x1={L} x2={W - R} y1={y(THRESHOLD)} y2={y(THRESHOLD)} />
    <text class="threshold-label" x={W - R - 4} y={y(THRESHOLD) - 5} text-anchor="end">{tx.curveThreshold} {share100(THRESHOLD)}</text>
    <line class="frame" x1={L} x2={L} y1={T} y2={T + plotH} />
    <line class="frame" x1={L} x2={W - R} y1={T + plotH} y2={T + plotH} />
    <path class="line" d={path} />
    <line class="recall" x1={x(skill.dueDay)} x2={x(skill.dueDay)} y1={T} y2={T + plotH} />
    <line class="today" x1={x(now)} x2={x(now)} y1={T} y2={T + plotH} />
    <circle class="dot" cx={x(now)} cy={y(retention(skill, now))} r="4.5" />
    {#each ticks as t (t.day)}
      <line class="frame" x1={x(t.day)} x2={x(t.day)} y1={T + plotH} y2={T + plotH + 5} />
      <text class={{ tick: true, strong: t.day === now }} x={x(t.day)} y={T + plotH + 18} text-anchor={anchor(t.day)}>{t.words.join(', ')}</text>
      <text class="tick date" x={x(t.day)} y={T + plotH + 32} text-anchor={anchor(t.day)}>{dayLabel(t.day, today, locale, true)}</text>
    {/each}
    <text class="axis" x={W - R} y={H - 6} text-anchor="end">{tx.curveX}</text>
  </svg>
  <figcaption>{tx.curveNote}</figcaption>
</figure>

<style>
  .curve { margin: 0; display: flex; flex-direction: column; gap: 6px; max-width: 480px; }
  svg { display: block; width: 100%; height: auto; }
  .grid { stroke: var(--trait); stroke-width: 1; opacity: 0.6; }
  .frame { stroke: var(--sourd); stroke-width: 1; }
  .tick { fill: var(--text-dim); font: 400 10px var(--font); }
  .tick.strong { fill: var(--ciel); font-weight: 700; }
  .tick.date { fill: var(--pale); }
  .axis { fill: var(--text-dim); font: 700 10.5px var(--font-display); letter-spacing: 0.04em; }
  .late { fill: var(--rouge); opacity: 0.07; }
  .threshold { stroke: var(--rouge); stroke-width: 1.2; stroke-dasharray: 5 4; }
  .threshold-label { fill: var(--rouge); font: 700 10px var(--font); }
  .line { fill: none; stroke: var(--or); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .recall { stroke: var(--rouge); stroke-width: 1; opacity: 0.7; }
  .today { stroke: var(--ciel); stroke-width: 1.4; }
  .dot { fill: var(--ciel); stroke: var(--bg); stroke-width: 2; }
  figcaption { color: var(--text-dim); font-size: 0.8rem; line-height: 1.45; }
</style>

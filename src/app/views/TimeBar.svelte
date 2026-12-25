<script lang="ts">
  /**
   * Le curseur de temps : le time code où la vue 3D et le tableau des attributs lisent les valeurs, et le
   * choix de l'interpolation du stage. La plage déborde d'un time code de chaque côté, pour voir la valeur
   * tenue avant le premier time sample et après le dernier.
   */
  import type { Interpolation } from '../../engine/values';
  import type { Locale } from '../../lessons/types';
  import { uiText } from '../i18n.svelte';

  let { time = $bindable(), interpolation = $bindable(), range, locale }: { time: number; interpolation: Interpolation; /** Le premier et le dernier time code du plan. */ range: [number, number]; locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  const [min, max] = $derived([range[0] - 1, range[1] + 1]);
  // Un time code hors de la plage (le fichier vient de changer) revient dans la plage.
  $effect(() => {
    if (time < min || time > max) time = Math.min(max, Math.max(min, time));
  });
</script>

<div class="timebar">
  <label class="slider">
    <span class="what">{t('timeCode')}</span>
    <input type="range" {min} {max} step="0.5" bind:value={time} />
    <output>{time}</output>
  </label>
  <div class="interp" role="group" aria-label={t('interpolation')}>
    <span class="what">{t('interpolation')}</span>
    <button class={{ on: interpolation === 'linear' }} aria-pressed={interpolation === 'linear'} onclick={() => (interpolation = 'linear')}>linear</button>
    <button class={{ on: interpolation === 'held' }} aria-pressed={interpolation === 'held'} onclick={() => (interpolation = 'held')}>held</button>
  </div>
  <p class="call"><code>Get({time})</code>{#if interpolation === 'held'} · <code>Usd.InterpolationTypeHeld</code>{/if}</p>
</div>

<style>
  .timebar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; padding: 8px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); }
  .slider { display: flex; align-items: center; gap: 10px; flex: 1 1 260px; min-width: 0; }
  .what { color: var(--text-dim); font-size: 0.85rem; white-space: nowrap; }
  input { flex: 1; min-width: 0; height: 36px; accent-color: var(--rose); }
  output { min-width: 2.4em; text-align: right; color: var(--rose); font: 600 0.95rem var(--font-mono); }
  .interp { display: flex; align-items: center; gap: 6px; }
  button { min-height: 36px; padding: 4px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text-dim); font: 600 0.85rem var(--font-mono); cursor: pointer; }
  button.on { color: var(--text); border-color: var(--rose); }
  .call { margin: 0; flex-basis: 100%; color: var(--text-dim); font-size: 0.8rem; }
  .call code { font: 500 0.8rem var(--font-mono); color: var(--text); }
</style>

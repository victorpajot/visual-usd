<script lang="ts">
  /** Une valeur qui se change d'un pas à la fois : moins, la valeur, plus. */
  let { value, step = 1, min, max, label, text, onchange }: { value: number; step?: number; min: number; max: number; /** Ce que la valeur règle, pour les lecteurs d'écran. */ label: string; /** La valeur telle qu'elle s'affiche ; par défaut, le nombre. */ text?: string; onchange: (value: number) => void } = $props();
</script>

<span class="stepper">
  <button onclick={() => onchange(Math.max(min, value - step))} disabled={value <= min} aria-label={`${label} − ${step}`}>−</button>
  <output aria-label={label}>{text ?? value}</output>
  <button onclick={() => onchange(Math.min(max, value + step))} disabled={value >= max} aria-label={`${label} + ${step}`}>+</button>
</span>

<style>
  .stepper { display: inline-flex; align-items: center; gap: 2px; }
  button { width: 36px; height: 36px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text); font: 700 1.1rem var(--font-mono); cursor: pointer; }
  button:disabled { opacity: 0.35; cursor: default; }
  output { min-width: 2.6em; text-align: center; color: var(--rose); font: 600 0.95rem var(--font-mono); }
</style>

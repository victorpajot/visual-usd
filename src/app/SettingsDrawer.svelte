<script lang="ts" module>
  import type { LessonModule, ParamDef, Tab } from '../lessons/types';
  /** Les réglages proposés sur un onglet. Par défaut : là où ils agissent (cas pratiques, rendu, coulisses). */
  export function visibleParams(lesson: LessonModule, tab: Tab): ParamDef[] {
    return lesson.params.filter((p) => (p.tabs ?? ['practice', 'render', 'backstage']).includes(tab));
  }
</script>

<script lang="ts">
  /**
   * Panneau Réglages collé en bas de la page. Replié : une ligne qui résume les valeurs ; ouvert : les
   * contrôles. L'état ouvert ou replié est gardé d'une leçon à l'autre.
   */
  import { defaultValues, type Locale, type ParamValues } from '../lessons/types';
  import { uiText } from './i18n.svelte';
  import { settingsDrawer } from './ui.svelte';
  import { typo } from './typo';

  let { lesson, locale, tab, values = $bindable() }: { lesson: LessonModule; locale: Locale; tab: Tab; values: ParamValues } = $props();
  const labels = $derived(lesson.texts[locale].params);
  const shown = $derived(visibleParams(lesson, tab));
  const label = (id: string) => typo(labels[id] ?? id);
  const summary = $derived(
    shown
      .filter((p) => p.kind !== 'toggle' || values[p.id])
      .map((p) => `${label(p.id)} ${p.kind === 'toggle' ? '✓' : (labels[`${p.id}.${values[p.id]}`] ?? values[p.id])}`)
      .join(' · '),
  );
  const isDefault = $derived(lesson.params.every((p) => values[p.id] === p.default));
</script>

<aside class={['drawer', { open: settingsDrawer.open }]} aria-label={uiText(locale, 'controls')}>
  <button class="bar" aria-expanded={settingsDrawer.open} onclick={() => (settingsDrawer.open = !settingsDrawer.open)}>
    <span class="title">⚙ {uiText(locale, 'controls')}</span>
    <span class="summary">{summary}</span>
    <span class="chev" aria-hidden="true">{settingsDrawer.open ? '▼' : '▲'}</span>
  </button>
  {#if settingsDrawer.open}
    <div class="body">
      {#each shown as p (p.id)}
        <label>
          <span class="name">{label(p.id)}</span>
          {#if p.kind === 'range'}
            <input type="range" min={p.min} max={p.max} step={p.step} value={values[p.id]} oninput={(e) => (values[p.id] = +e.currentTarget.value)} />
            <output>{values[p.id]}</output>
          {:else if p.kind === 'toggle'}
            <input type="checkbox" checked={!!values[p.id]} onchange={(e) => (values[p.id] = e.currentTarget.checked)} />
          {:else}
            <select bind:value={values[p.id]}>
              {#each p.options as o (o)}<option value={o}>{labels[`${p.id}.${o}`] ?? o}</option>{/each}
            </select>
          {/if}
        </label>
      {/each}
      <button class="reset" disabled={isDefault} onclick={() => (values = defaultValues(lesson))}>{uiText(locale, 'reset')}</button>
    </div>
  {/if}
</aside>

<style>
  .drawer { position: sticky; bottom: 0; z-index: 3; margin: 6px -8px 0; background: repeating-linear-gradient(45deg, rgb(255 255 255 / 0.015) 0 3px, transparent 3px 10px), var(--cadre); border: 1px solid var(--cadre-trait); border-bottom: none; border-radius: var(--radius) var(--radius) 0 0; box-shadow: 0 -8px 24px rgb(0 0 0 / 0.35); }
  .bar { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 14px; background: none; border: none; cursor: pointer; color: var(--text); text-align: left; font: inherit; min-height: 44px; }
  .title { color: var(--accent); font: 600 0.95rem var(--font-display); white-space: nowrap; }
  .summary { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-dim); font-size: 0.85rem; }
  .open .summary { visibility: hidden; }
  .chev { color: var(--text-dim); font-size: 0.75rem; }
  .body { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 8px 28px; padding: 12px 14px 14px; max-height: 48vh; overflow-y: auto; border-top: 1px solid var(--cadre-trait); }
  label { display: grid; grid-template-columns: 11rem 1fr 2.5rem; align-items: center; gap: 8px; font-size: 0.9rem; min-height: 40px; }
  select { grid-column: 2 / -1; font: inherit; min-height: 36px; padding: 4px 8px; border-radius: 8px; border: 1px solid var(--cadre-trait); background: var(--cadre-2); color: var(--text); }
  output { font-family: var(--font-mono); text-align: right; }
  input[type='range'] { width: 100%; accent-color: var(--accent); min-height: 32px; }
  input[type='checkbox'] { width: 22px; height: 22px; accent-color: var(--accent); justify-self: start; }
  .reset { grid-column: 1 / -1; justify-self: start; background: var(--cadre-2); border: 1px solid var(--cadre-trait); border-radius: var(--radius); padding: 6px 12px; cursor: pointer; font-size: 0.85rem; }
  .reset:disabled { opacity: 0.4; cursor: default; }
  @media (max-width: 800px) {
    .drawer { margin: 6px -4px 0; }
    .bar { padding: 8px 10px; gap: 8px; }
    .body { grid-template-columns: 1fr; max-height: 55vh; }
    label { grid-template-columns: 1fr 1fr 2rem; min-height: 44px; }
    select { min-height: 44px; }
  }
</style>

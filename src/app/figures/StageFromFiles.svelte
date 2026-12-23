<script lang="ts">
  /** Idée 1 de la leçon « stage » : des fichiers USD, le stage que le logiciel en tire, et ceux qui le lisent. */
  import type { Locale } from '../../lessons/types';
  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: { files: 'fichiers USD', stage: 'stage', view: 'viewport', render: 'moteur de rendu', alt: 'Des fichiers USD sont lus et donnent un stage. Le viewport et le moteur de rendu lisent le stage.' },
    en: { files: 'USD files', stage: 'stage', view: 'viewport', render: 'renderer', alt: 'USD files are read and give a stage. The viewport and the renderer read the stage.' },
  };
  const l = $derived(L[locale]);
</script>

<svg viewBox="0 0 360 176" role="img" aria-label={l.alt}>
  <defs>
    <marker id="sff-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--sourd)" /></marker>
  </defs>
  <!-- Les fichiers : trois feuilles décalées. -->
  {#each [0, 1, 2] as k (k)}
    <g transform={`translate(${14 + k * 9} ${40 + k * 12})`}>
      <path d="M0 0 H42 L56 14 V62 H0 Z" fill="var(--encre-2)" stroke="var(--ciel)" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M42 0 V14 H56" fill="none" stroke="var(--ciel)" stroke-width="1.6" stroke-linejoin="round" />
    </g>
  {/each}
  <text x="60" y="86" class="mono ciel" text-anchor="middle">.usd</text>
  <text x="54" y="150" class="lab ciel" text-anchor="middle">{l.files}</text>

  <path d="M100 82 H128" class="arrow" marker-end="url(#sff-arrow)" />

  <!-- Le stage : un cadre qui contient l'arbre des prims. -->
  <rect x="136" y="22" width="104" height="112" rx="10" fill="color-mix(in srgb, var(--turquoise) 8%, var(--encre-2))" stroke="var(--turquoise)" stroke-width="1.8" />
  <path d="M158 50 V112 M158 76 H176 M158 112 H176" fill="none" stroke="var(--trait)" stroke-width="1.6" />
  <circle cx="158" cy="48" r="6.5" fill="var(--or)" />
  <circle cx="182" cy="76" r="6.5" fill="var(--or)" />
  <circle cx="182" cy="112" r="6.5" fill="var(--or)" />
  <rect x="172" y="43" width="46" height="10" rx="5" fill="var(--trait)" />
  <rect x="196" y="71" width="30" height="10" rx="5" fill="var(--trait)" />
  <rect x="196" y="107" width="36" height="10" rx="5" fill="var(--trait)" />
  <text x="188" y="150" class="lab turquoise" text-anchor="middle">{l.stage}</text>

  <path d="M246 62 H272" class="arrow" marker-end="url(#sff-arrow)" />
  <path d="M246 104 H272" class="arrow" marker-end="url(#sff-arrow)" />

  <!-- Ceux qui lisent le stage. -->
  <rect x="278" y="42" width="74" height="38" rx="8" class="reader" />
  <rect x="278" y="86" width="74" height="38" rx="8" class="reader" />
  <text x="315" y="65" class="small" text-anchor="middle">{l.view}</text>
  {#each l.render.split(' de ') as part, k (k)}
    <text x="315" y={l.render.includes(' de ') ? 102 + k * 13 : 109} class="small" text-anchor="middle">{k ? 'de ' + part : part}</text>
  {/each}
</svg>

<style>
  svg { display: block; width: 100%; max-width: 480px; height: auto; }
  .arrow { fill: none; stroke: var(--sourd); stroke-width: 1.8; }
  .reader { fill: var(--encre-2); stroke: var(--trait); stroke-width: 1.5; }
  .lab { font: 700 13px var(--font-display); }
  .small { font: 500 11.5px var(--font); fill: var(--texte); }
  .mono { font: 600 12px var(--font-mono); }
  .ciel { fill: var(--ciel); }
  .turquoise { fill: var(--turquoise); }
</style>

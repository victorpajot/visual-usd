<script lang="ts">
  /** Un extrait du fichier .usda : le texte tel qu'il est écrit, avec les lignes à regarder mises en avant. */
  let { text, mark }: { text: string; /** Les lignes qui contiennent ce texte sont mises en avant. */ mark?: string } = $props();
  const lines = $derived(text.replace(/\n+$/, '').split('\n'));
</script>

<pre class="usda">{#each lines as l, k (k)}<span class={{ on: !!mark && l.includes(mark) }}>{l || ' '}</span>{/each}</pre>

<style>
  .usda { margin: 0; padding: 10px 12px; background: var(--bg); border: 1px solid color-mix(in srgb, var(--ciel) 40%, var(--border)); border-radius: var(--radius); font: 500 0.82rem/1.55 var(--font-mono); overflow-x: auto; tab-size: 4; }
  .usda span { display: block; padding: 0 6px; margin: 0 -6px; border-radius: 4px; white-space: pre; }
  .usda .on { background: color-mix(in srgb, var(--ciel) 16%, transparent); outline: 1px solid color-mix(in srgb, var(--ciel) 55%, transparent); }
</style>

<script lang="ts">
  /** Un extrait du fichier .usda : le texte tel qu'il est écrit, avec les lignes à regarder mises en avant. */
  let { text, mark, markBlock, wrap = false }: { text: string; /** Les lignes qui contiennent ce texte sont mises en avant. */ mark?: string; /** Met en avant tout un bloc : de la première ligne qui contient ce texte à l'accolade qui le referme. */ markBlock?: string; /** Une ligne trop longue passe à la ligne, en retrait, au lieu de sortir du cadre : pour un extrait dont la fin des lignes compte. */ wrap?: boolean } = $props();
  const lines = $derived.by(() => {
    const rows = text.replace(/\n+$/, '').split('\n');
    const first = markBlock ? rows.findIndex((line) => line.includes(markBlock)) : -1;
    const last = first < 0 ? -1 : rows.findIndex((line, k) => k > first && line.trim() === '}');
    return rows.map((line, k) => ({ line, indent: line.length - line.trimStart().length, on: (!!mark && line.includes(mark)) || (first >= 0 && k >= first && k <= last) }));
  });
</script>

{#if wrap}
  <!-- Le retrait de chaque ligne devient une marge : la suite d'une ligne coupée s'aligne un cran plus loin. -->
  <pre class="usda wrap">{#each lines as l, k (k)}<span class={{ on: l.on }} style:padding-left={`calc(6px + ${l.indent + 4}ch)`}>{l.line.trimStart() || ' '}</span>{/each}</pre>
{:else}
  <pre class="usda">{#each lines as l, k (k)}<span class={{ on: l.on }}>{l.line || ' '}</span>{/each}</pre>
{/if}

<style>
  .usda { margin: 0; padding: 10px 12px; background: var(--bg); border: 1px solid color-mix(in srgb, var(--ciel) 40%, var(--border)); border-radius: var(--radius); font: 500 0.82rem/1.55 var(--font-mono); overflow-x: auto; tab-size: 4; }
  .usda span { display: block; padding: 0 6px; margin: 0 -6px; border-radius: 4px; white-space: pre; }
  .usda.wrap span { white-space: pre-wrap; overflow-wrap: anywhere; text-indent: -4ch; }
  .usda .on { background: color-mix(in srgb, var(--ciel) 16%, transparent); outline: 1px solid color-mix(in srgb, var(--ciel) 55%, transparent); }
  @media (max-width: 700px) {
    .usda.wrap { font-size: 0.76rem; }
  }
</style>

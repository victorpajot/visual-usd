<script lang="ts">
  /** Un script Python court, dans un énoncé ou une explication du quiz. */
  import { highlight } from '../python';

  let { source }: { source: string } = $props();
  const lines = $derived(source.replace(/\s+$/, '').split('\n').map(highlight));
</script>

<pre>{#each lines as l, k (k)}{#each l as t, m (m)}{#if t.kind === 'plain'}{t.text}{:else}<span class={t.kind}>{t.text}</span>{/if}{/each}
{/each}</pre>

<style>
  pre { margin: 0; padding: 10px 14px; background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); overflow-x: auto; font-family: var(--font-mono); font-size: 0.82rem; line-height: 1.55; tab-size: 4; font-variant-ligatures: none; }
  .comment { color: var(--or); }
  .string { color: #b5e08c; }
  .number { color: var(--ciel); }
  .keyword { color: #d6a5ff; }
  .builtin { color: var(--ciel); }
  .def { color: var(--texte); font-weight: 700; }
  @media (max-width: 800px) {
    pre { font-size: 0.74rem; padding: 8px 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
  }
</style>

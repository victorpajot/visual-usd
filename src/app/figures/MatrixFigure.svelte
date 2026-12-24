<script lang="ts">
  /** Une matrice de transformation, comme `Gf.Matrix4d` l'affiche : quatre lignes, la translation dans la dernière. */
  import type { Matrix4 } from '../../engine/xform';
  import { num } from './frontView';

  let { matrix, caption }: { matrix: Matrix4; /** Ce que dit la ligne mise en avant. */ caption?: string } = $props();
  const rows = $derived([0, 1, 2, 3].map((r) => matrix.slice(4 * r, 4 * r + 4)));
</script>

<figure>
  <div class="matrix" role="img" aria-label={rows.map((r) => r.map(num).join(' ')).join(' / ')}>
    {#each rows as row, r (r)}
      {#each row as x, c (c)}<span class={{ on: r === 3 && c < 3 }}>{num(x)}</span>{/each}
    {/each}
  </div>
  {#if caption}<figcaption>{caption}</figcaption>{/if}
</figure>

<style>
  figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .matrix { display: grid; grid-template-columns: repeat(4, minmax(2.6em, auto)); gap: 2px 4px; padding: 8px 12px; border-left: 2px solid var(--sourd); border-right: 2px solid var(--sourd); border-radius: 6px; font: 600 0.95rem var(--font-mono); }
  span { padding: 3px 6px; text-align: right; color: var(--sourd); border-radius: 4px; }
  .on { color: var(--rose); background: color-mix(in srgb, var(--rose) 12%, transparent); }
  figcaption { color: var(--rose); font-size: 0.8rem; font-weight: 600; }
</style>

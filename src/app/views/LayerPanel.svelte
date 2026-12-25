<script lang="ts">
  /**
   * Ce que le layer écrit pour un prim : son prim spec, tel que le fichier le porte. Il suit les changements
   * faits dans le tableau des attributs, qui écrivent ou retirent des opinions.
   * Sur un stage de plusieurs layers : un prim spec par layer qui parle du prim, le plus fort en haut.
   */
  import type { Prim } from '../../engine/stage';
  import { exportPrimToString } from '../../engine/usda';
  import Blocks from '../figures/Blocks.svelte';

  let { prim, file = 'shot.usda' }: { prim: Prim; /** Le nom du layer. */ file?: string } = $props();
</script>

<Blocks blocks={prim.stack ? prim.stack.map((s) => ({ kind: 'usda' as const, file: s.layer, text: exportPrimToString(s.spec) })) : [{ kind: 'usda', file, text: exportPrimToString(prim) }]} locale="fr" ui={{}} />

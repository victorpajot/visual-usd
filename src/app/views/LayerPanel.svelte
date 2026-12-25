<script lang="ts">
  /**
   * Ce que le layer écrit pour un prim : son prim spec, tel que le fichier le porte. Il suit les changements
   * faits dans le tableau des attributs, qui écrivent ou retirent des opinions.
   */
  import type { Prim } from '../../engine/stage';
  import { exportPrimToString } from '../../engine/usda';
  import Blocks from '../figures/Blocks.svelte';

  let { prim, file = 'shot.usda' }: { prim: Prim; /** Le nom du layer. */ file?: string } = $props();
</script>

<Blocks blocks={[{ kind: 'usda', file, text: exportPrimToString(prim) }]} locale="fr" ui={{}} />

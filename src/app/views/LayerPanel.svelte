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

  /** Le variant où un prim spec est écrit, tel que son path le porte : `{season=autumn}` ; vide hors d'un variant. */
  const variantOf = (path = '') => (path.match(/\{[^}]*\}/g) ?? []).join('');
  /**
   * Le texte d'un prim spec. Les blocs `variantSet` du prim n'y sont pas répétés : le variant retenu a son
   * propre cadre, à sa place dans la pile. Le prim spec d'un variant s'écrit comme dans le fichier : `"autumn" {`.
   */
  function specText(spec: Prim, path?: string): string {
    const text = exportPrimToString({ ...spec, variantSets: undefined });
    return path?.endsWith('}') ? text.replace(/^over ("[^"]*")\n\{/, '$1 {') : text;
  }
</script>

<Blocks blocks={prim.stack ? prim.stack.map((s) => ({ kind: 'usda' as const, file: [s.layer, variantOf(s.path)].filter(Boolean).join(' '), text: specText(s.spec, s.path) })) : [{ kind: 'usda', file, text: specText(prim) }]} locale="fr" ui={{}} />

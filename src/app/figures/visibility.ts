/** Ce que l'arbre dit de la visibility : le prim `invisible` porte sa valeur, ses descendants le nom de celui qui les cache. */
import { getAttribute } from '../../engine/attributes';
import { hiddenBy } from '../../engine/hierarchy';
import type { Stage } from '../../engine/stage';
import type { Locale } from '../../lessons/types';
import type { TreeBadge } from './TreeFigure.svelte';

const HIDDEN_BY = { fr: 'caché par', en: 'hidden by' };

export function visibilityMarks(stage: Stage, locale: Locale): { badges: Record<string, TreeBadge>; dim: string[] } {
  const badges: Record<string, TreeBadge> = {};
  const dim: string[] = [];
  for (const prim of stage.traverse()) {
    const by = hiddenBy(stage, prim);
    if (!by) continue;
    dim.push(prim.path);
    if (getAttribute(prim, 'visibility')?.value === 'invisible') badges[prim.path] = { text: 'invisible', tone: 'value' };
    else badges[prim.path] = { text: `${HIDDEN_BY[locale]} ${by.name}`, tone: 'quiet' };
  }
  return { badges, dim };
}

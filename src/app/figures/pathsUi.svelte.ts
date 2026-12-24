/**
 * Ce que le lecteur a choisi dans les cas pratiques de la leçon « paths » : le prim touché dans un arbre,
 * et la visibility écrite sur le groupe. Les quatre cas partagent ces choix, pour se suivre.
 */
import { BALL } from '../../lessons/03-paths';

export const pathsUi = $state<{ selected: string; visibility: 'inherited' | 'invisible' }>({ selected: BALL, visibility: 'invisible' });

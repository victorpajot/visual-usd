/**
 * Ce que le lecteur a choisi dans les cas pratiques de la leçon « animation » : la hauteur de Ball au
 * time sample du milieu, et le time code où les cas lisent la valeur. Les quatre cas partagent ces choix.
 */
import { DEFAULTS, type AnimChoices } from '../../lessons/06-animation';

export const animUi = $state<AnimChoices>({ ...DEFAULTS });

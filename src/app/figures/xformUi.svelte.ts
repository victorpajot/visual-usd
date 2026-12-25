/**
 * Ce que le lecteur a choisi dans les cas pratiques de la leçon « transforms » : la hauteur de Ball,
 * la présence de scale dans la liste de Pole, son angle, l'ordre de ses ops, le déplacement de Props.
 * Les quatre cas partagent ces choix, pour se suivre.
 */
import { DEFAULTS, type XformChoices } from '../../lessons/05-transforms';

export const xformUi = $state<XformChoices>({ ...DEFAULTS });

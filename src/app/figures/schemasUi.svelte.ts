/**
 * Ce que le lecteur a choisi dans les cas pratiques de la leçon « schemas » : la taille écrite sur Crate,
 * le prim et la classe du test de type, la classe demandée à `IsA`, et l'API schema posé ou non sur Ball.
 * Les quatre cas partagent ces choix, pour se suivre.
 */
import { BALL, DEFAULTS } from '../../lessons/04-schemas';

export const schemasUi = $state({
  ...DEFAULTS,
  /** Le prim sur lequel le cas 2 construit un objet. */
  picked: BALL,
  /** La classe dont le cas 2 construit l'objet. */
  klass: 'Cube',
  /** La classe que le cas 3 demande à `IsA`. */
  asked: 'Xformable',
  /** Le cas 4 montre Ball avant ou après `Apply`. */
  applied: true,
});

/**
 * Le jour courant du quiz. `?jour=N` dans l'adresse décale « aujourd'hui » de N jours le temps de la
 * visite : c'est ainsi qu'on essaie un rappel sans attendre (ex. /fr/quiz?jour=1).
 * Ce module est importé en premier (main.ts), avant que le routeur ne réécrive l'adresse.
 */
import { localDay } from '../../quiz';

export const dayOffset = Math.trunc(Number(new URLSearchParams(location.search).get('jour'))) || 0;

export function today(): number {
  return localDay() + dayOffset;
}

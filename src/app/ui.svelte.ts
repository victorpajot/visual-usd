/** État d'interface partagé entre les leçons. */
import type { Tab } from '../lessons/types';
import { tabFromHash } from './tabs';

/** Le panneau Réglages (en bas de page) reste ouvert ou replié d'une leçon à l'autre. */
export const settingsDrawer = $state({ open: false });

/** L'onglet courant de la leçon, choisi depuis le menu « Étape » de l'en-tête. */
export const lessonUi = $state<{ tab: Tab }>({ tab: tabFromHash(location.hash) ?? 'concept' });

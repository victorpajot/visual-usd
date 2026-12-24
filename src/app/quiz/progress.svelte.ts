/** La progression du lecteur : la sauvegarde du quiz, lue dans le navigateur au démarrage et réécrite à chaque changement. */
import { loadSave, markTab, settle, writeSave, type Save, type SaveStorage } from '../../quiz';
import { today } from './clock';

/** `localStorage`, ou un stockage en mémoire si le navigateur le refuse (navigation privée stricte). */
function browserStorage(): SaveStorage {
  try {
    const storage = window.localStorage;
    storage.getItem('visual-usd');
    return storage;
  } catch {
    const data = new Map<string, string>();
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
  }
}

const storage = browserStorage();

export const progress = $state<{ save: Save; /** Le navigateur a accepté d'enregistrer. */ stored: boolean }>({
  save: settle(loadSave(storage), today()),
  stored: true,
});

export function commit(save: Save) {
  if (save === progress.save) return;
  progress.save = save;
  progress.stored = writeSave(storage, save);
}

/** Un onglet d'une leçon vient d'être ouvert : Idée et Cas pratiques font d'elle une leçon lue. */
export function noteTab(lesson: string, tab: string) {
  if (tab === 'concept' || tab === 'practice') commit(markTab(progress.save, lesson, tab));
}

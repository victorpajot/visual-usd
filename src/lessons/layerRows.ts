/** De quoi dessiner une pile de layers (bloc `layers`) à partir d'un stage composé. */
import { getLayerStack, sessionName } from '../engine/compose';
import type { Stage } from '../engine/stage';
import type { LayerRow } from './blocks';

/**
 * Le layer stack du stage, du plus fort au plus faible, avec ce que chaque layer écrit pour un attribut :
 * sa valeur par défaut telle que le fichier l'écrit, ou rien. L'opinion que le stage retient est marquée.
 * Sans attribut, la pile seule. `notes` ajoute une précision sous le nom d'un layer.
 */
export function layerRows(stage: Stage, path?: string, name?: string, notes: Record<string, string> = {}): LayerRow[] {
  const scene = stage.scene;
  if (!scene) return [];
  const attribute = path && name ? stage.getPrimAtPath(path)?.attributes.find((a) => a.name === name) : undefined;
  return getLayerStack(scene).map((l): LayerRow => {
    const spec = attribute?.stack?.find((s) => s.layer === l.name)?.spec;
    const note = notes[l.name] ?? (l.name === scene.root ? 'root layer' : l.name === sessionName(scene) ? 'session layer' : 'sublayer');
    return { name: l.name, note, ...(spec?.value !== undefined ? { opinion: spec.value, wins: attribute?.valueLayer === l.name } : {}) };
  });
}

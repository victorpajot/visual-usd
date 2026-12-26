/**
 * Les schémas déclarés par une leçon : une liste de blocs (un extrait de fichier, un arbre, un tableau, une
 * pile de layers, une vue de face, un réglage) que le composant `Blocks` dessine. Une leçon décrit ainsi
 * ses schémas et ses cas pratiques dans son module, sans composant à elle : `figures` pour l'Idée,
 * `worked` pour les lignes des cas pratiques, recalculés quand le lecteur change un réglage (`controls`).
 */
import type { Purpose } from '../engine/hierarchy';
import type { MeshTopology, PrimvarInterpolation, Vec3 } from '../engine/primvars';
import type { Stage } from '../engine/stage';
import type { Locale } from './types';

/** Une couleur de notion (voir src/app/proseText.ts). */
export type Tone = 'or' | 'ciel' | 'turquoise' | 'vert' | 'violet' | 'orange' | 'rose' | 'rouge' | 'lime';

/** Une ligne d'un tableau : à gauche ce qu'on lit ou appelle, à droite ce qu'on obtient, puis une étiquette. */
export interface Row {
  left: string;
  right?: string;
  tag?: string;
  tone?: Tone;
  /** La ligne dont parle le texte. */
  on?: boolean;
  /** Une ligne en retrait : elle ne compte pas dans le résultat. */
  dim?: boolean;
}

/** Un layer d'une pile, du plus fort (en haut) au plus faible. */
export interface LayerRow {
  /** Le nom du fichier : `shot.usda`. */
  name: string;
  /** Ce que ce layer écrit sur le sujet du schéma ; absent s'il ne dit rien. */
  opinion?: string;
  /** L'opinion retenue par le stage. */
  wins?: boolean;
  /** Une précision à droite du nom : « root layer », « session layer ». */
  note?: string;
  /** Le layer où le stage écrit : il porte l'étiquette « edit target ». */
  target?: boolean;
  /** Le layer n'est pas dans la pile (pas encore chargé, ou ignoré). */
  off?: boolean;
}

/** Une case d'un enchaînement : un fichier, un stage, un prim, reliés par des flèches. */
export interface FlowStep {
  label: string;
  sub?: string;
  tone?: Tone;
  /** Ce que dit la flèche qui mène à la case suivante. */
  arrow?: string;
}

export type Block =
  | { kind: 'usda'; text: string; /** Le nom du fichier, en titre de l'extrait. */ file?: string; mark?: string; markBlock?: string; wrap?: boolean }
  | { kind: 'tree'; stage: Stage; /** Le prim dont l'arbre part ; absent : le root. */ root?: string; showType?: boolean; showPath?: boolean; highlight?: string | string[]; dim?: string[]; ghost?: string[]; badges?: Record<string, { text: string; tone: 'role' | 'value' | 'quiet' }> }
  | { kind: 'rows'; rows: Row[]; title?: string }
  | { kind: 'layers'; layers: LayerRow[]; /** Ce que le stage retient, sous la pile. */ result?: string; title?: string }
  | { kind: 'sketch'; stage: Stage; mark?: string[]; ghost?: Stage; bounds?: [number, number, number, number]; time?: number; purposes?: Purpose[]; renderContext?: string }
  /**
   * Un Mesh vu de dessus (X vers la droite, Z vers le bas) : ses faces, colorées par les valeurs d'un primvar
   * ramenées aux coins (`colors`), les endroits où ces valeurs se posent (`where`), et des numéros.
   */
  | { kind: 'mesh'; topology: MeshTopology; colors?: Vec3[][]; where?: PrimvarInterpolation; numbers?: 'points' | 'corners' | 'faces'; title?: string }
  | { kind: 'flow'; steps: FlowStep[]; vertical?: boolean }
  | { kind: 'stepper'; id: string; label: string; min: number; max: number; step?: number }
  | { kind: 'choice'; id: string; label: string; options: { value: string; label: string }[] }
  | { kind: 'text'; text: string };

/** Une ligne d'un cas pratique : le nom de la valeur, l'appel et son résultat, une remarque, et son dessin. */
export interface Line {
  name: string;
  value: string;
  note?: string;
  blocks: Block[];
}

/** Ce qu'une leçon reçoit pour décrire ses schémas : la langue, et les réglages que le lecteur a choisis sur place. */
export interface Env {
  locale: Locale;
  /** Le texte dans la langue du lecteur. */
  t: <T>(fr: T, en: T) => T;
  /** Les réglages de la leçon (`controls`), par id. */
  ui: Record<string, number | string>;
}

export function envOf(locale: Locale, ui: Record<string, number | string>): Env {
  return { locale, ui, t: (fr, en) => (locale === 'fr' ? fr : en) };
}

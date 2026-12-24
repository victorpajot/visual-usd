/**
 * Le quiz : un QCM à répétition espacée, une compétence par leçon.
 *
 * Le contenu (les questions) est du JSON produit par les scripts Python de python/quiz ; le moteur
 * (ce dossier) le tire, le corrige et programme les rappels. Il ne connaît ni Svelte ni le navigateur :
 * le jour courant, le hasard et le stockage lui sont passés en argument, ce qui rend les tests reproductibles.
 */
export type QuizLocale = 'fr' | 'en';

/** 1 : reconnaître une notion ; 2 : prédire un résultat ; 3 : diagnostiquer une scène. */
export type Level = 1 | 2 | 3;

export interface WhyTexts {
  prompt: string;
  /** La bonne raison. */
  answer: string;
  /** Les mauvaises raisons : trois sont tirées à chaque passage. */
  decoys: string[];
}

export interface QuestionTexts {
  /** Le contexte de l'énoncé, s'il en faut un en plus du code. */
  context?: string;
  /** Les formulations directes : une est tirée à chaque passage. */
  prompts: string[];
  /** Les bonnes réponses, toutes équivalentes : une est tirée à chaque passage. */
  answers: string[];
  /** Les leurres en réserve : trois sont tirés à chaque passage. */
  decoys: string[];
  /** La formulation à l'envers (« laquelle est fausse ? ») : trois affirmations vraies et une fausse. */
  reverse: { prompts: string[]; truths: string[]; falsehoods: string[] };
  /** La question « pourquoi ? », posée parfois après une bonne réponse. */
  why?: WhyTexts;
  /** La fiche du mur de révision : ce qu'il faut retenir, en une phrase. */
  card: string;
  /** L'explication longue : le pourquoi. */
  explanation: string;
}

export interface Question {
  /** Identifiant stable : la sauvegarde du lecteur le cite. */
  id: string;
  level: Level;
  /** Le code Python de l'énoncé, le même dans les deux langues. */
  code?: string;
  /** Tous les choix sont des nombres de même unité : la réponse est parfois demandée au clavier. */
  numeric?: boolean;
  /** `false` : « Aucune de ces réponses » n'est jamais proposé pour cette question. */
  nota?: boolean;
  /** Le code exact de l'explication, exécuté avec usd-core quand le contenu est généré. */
  explanationCode?: string;
  /** L'onglet de la leçon qui fait source. */
  source: string;
  /** Le schéma de la leçon affiché sur la fiche (id de src/app/figures). */
  figure: string;
  texts: Record<QuizLocale, QuestionTexts>;
}

/** Le fichier JSON d'une leçon (src/quiz/content/<leçon>.json). */
export interface LessonQuiz {
  /** Version du format du fichier. */
  format: 1;
  /** L'id de la leçon : c'est aussi la compétence. */
  lesson: string;
  questions: Question[];
}

/** Une compétence détenue : le palier atteint et la date du prochain rappel, en jours locaux (voir days.ts). */
export interface Skill {
  /** Le palier : l'indice de l'intervalle en cours dans INTERVALS. */
  stage: number;
  /** Le jour de la dernière réussite (obtention ou rappel). */
  passedDay: number;
  /** Le jour du prochain rappel. */
  dueDay: number;
  /** Le jour où la compétence a été obtenue pour la première fois. */
  firstDay: number;
  /** La compétence est perdue : rappel raté, ou trop en retard. Il faut la repasser. */
  lost?: { day: number; reason: 'failed' | 'late' };
}

/** Une question ratée, sur le mur de révision. */
export interface WallEntry {
  lesson: string;
  /** Le jour de la première erreur. */
  addedDay: number;
  /** Le jour à partir duquel la question revient : le lendemain de la dernière erreur. */
  dueDay: number;
  /** Le nombre d'erreurs. */
  misses: number;
}

/** Ce que le moteur retient du dernier passage d'une question, pour renouveler le suivant. */
export interface QuestionMemory {
  /** Le nombre de passages. */
  asked: number;
  lastDay: number;
  /** La formulation du dernier passage : `<forme>:<n>`. */
  variant: string;
  /** Les choix du dernier passage, dans l'ordre affiché : `<nature>:<indice>`. */
  shown: string[];
}

/** La sauvegarde du lecteur (localStorage), versionnée : voir store.ts. */
export interface Save {
  version: 1;
  /** Les leçons ouvertes : les onglets lus, et si le quiz a été lancé depuis la leçon. */
  lessons: Record<string, { tabs: string[]; quiz?: boolean }>;
  skills: Record<string, Skill>;
  wall: Record<string, WallEntry>;
  questions: Record<string, QuestionMemory>;
}

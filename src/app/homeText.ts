/** Les textes de l'accueil et de la page méthode, crédits compris. Ceux des parties sont dans src/lessons/plan.ts. */
import type { Locale, Tab } from '../lessons/types';

const REPO_NAME = 'github.com/victorpajot/visual-usd';
const REPO = `[${REPO_NAME}](https://${REPO_NAME})`;

export interface HomeText {
  title: string;
  lead: string;
  start: string;
  /** Le même bouton quand une leçon a déjà été ouverte, et le lien vers le début du parcours. */
  resume: string;
  restart: string;
  /** Le lien du bandeau de la méthode, sous la bannière. */
  methodBand: string;
  lessons: string;
  /** « 3 sur 10 leçons », tant qu'une partie est incomplète. */
  outOf: string;
  /** La tuile du quiz : ce qu'il fait, et l'unité de son compte. */
  quiz: string;
  quizzes: string;
  method: { lead: string; tabs: [Tab, string][]; formula: string; example: string; settingsTitle: string; settings: string; colorsTitle: string; colors: string; colorList: string[] };
  /** Les crédits, en fiche : un intitulé, puis ses lignes. */
  credits: { title: string; rows: [string, string[]][] };
}

export const homeText: Record<Locale, HomeText> = {
  fr: {
    title: 'USD, une notion à la fois',
    lead: "Une présentation interactive d'Universal Scene Description pour les graphistes. Chaque leçon explique une notion avec des schémas à manipuler et le code Python de l'API USD.",
    start: 'Commencer la leçon 1',
    resume: 'Continuer',
    restart: 'Reprendre au début',
    methodBand: 'Comment lire une leçon',
    lessons: 'leçons',
    outOf: 'sur',
    quiz: 'Retenir ce que tu as lu',
    quizzes: 'quiz',
    method: {
      lead: "Toutes les leçons suivent le même chemin, de l'idée jusqu'au fichier. Les onglets se lisent dans l'ordre, mais rien n'oblige à tous les ouvrir.",
      tabs: [
        ['concept', 'Deux à quatre phrases clés, chacune avec son schéma.'],
        ['practice', 'Un exemple concret, pas à pas, avec des valeurs à changer.'],
        ['code', "Les mêmes gestes avec l'API USD, appel par appel."],
        ['render', 'Le stage obtenu : son arbre de prims et sa vue 3D.'],
        ['backstage', "Ce qui est écrit dans les fichiers, et d'où vient chaque valeur."],
        ['quiz', 'Optionnel : huit questions, puis des rappels de plus en plus espacés.'],
      ],
      formula: 'Certaines leçons ajoutent un onglet Formule.',
      example: 'Exemple : leçon',
      settingsTitle: 'Les réglages',
      settings: "Quand une leçon a des réglages, le panneau en bas de page change la scène dans tous les onglets à la fois. « Par défaut » rétablit les valeurs de départ.",
      colorsTitle: 'Le code couleur',
      colors: "Une notion garde sa couleur d'une leçon à l'autre, dans les textes comme dans les schémas.",
      colorList: ['{{turquoise:stage}}', '{{ciel:layer, fichier USD}}', '{{or:prim}}', '{{vert:path}}', '{{violet:type, schéma}}', '{{orange:attribut}}', '{{lime:type de valeur}}', '{{rose:valeur}}'],
    },
    credits: {
      title: 'Crédits',
      rows: [
        ['Site', ['[Victor Pajot](https://victorpajot.com/)', 'Du même auteur : [Le ray tracing, rayon par rayon](https://raytracing.victorpajot.com)']],
        ['Code source', [REPO, 'Licence CC0 1.0 (domaine public)']],
        ['Références', [
          '[Documentation OpenUSD](https://openusd.org/release/index.html) (en anglais)',
          "[usd-core](https://pypi.org/project/usd-core/) : le code Python de chaque leçon est exécuté avec ce paquet à chaque modification du site",
        ]],
        ['Ressources', [
          "[Cycles](https://www.cycles-renderer.org/), le moteur de rendu de Blender (images de l'accueil)",
          '[three.js](https://threejs.org/) (vues 3D)',
          'Polices Lato, Oxygen et JetBrains Mono (SIL Open Font License)',
        ]],
      ],
    },
  },
  en: {
    title: 'USD, one notion at a time',
    lead: 'An interactive presentation of Universal Scene Description for CG artists. Each lesson explains one notion with diagrams to play with and the Python code of the USD API.',
    start: 'Start lesson 1',
    resume: 'Continue',
    restart: 'Start from the beginning',
    methodBand: 'How to read a lesson',
    lessons: 'lessons',
    outOf: 'of',
    quiz: 'Remember what you have read',
    quizzes: 'quizzes',
    method: {
      lead: 'Every lesson follows the same path, from the idea to the file. The tabs read in order, but you do not have to open them all.',
      tabs: [
        ['concept', 'Two to four key sentences, each with its diagram.'],
        ['practice', 'A concrete example, step by step, with values to change.'],
        ['code', 'The same moves with the USD API, call by call.'],
        ['render', 'The resulting stage: its tree of prims and its 3D view.'],
        ['backstage', 'What is written in the files, and where each value comes from.'],
        ['quiz', 'Optional: eight questions, then recalls spaced further and further apart.'],
      ],
      formula: 'Some lessons add a Formula tab.',
      example: 'Example: lesson',
      settingsTitle: 'The settings',
      settings: 'When a lesson has settings, the panel at the bottom of the page changes the scene in every tab at once. “Defaults” restores the starting values.',
      colorsTitle: 'The colour code',
      colors: 'A notion keeps its colour from one lesson to the next, in the text and in the diagrams.',
      colorList: ['{{turquoise:stage}}', '{{ciel:layer, USD file}}', '{{or:prim}}', '{{vert:path}}', '{{violet:type, schema}}', '{{orange:attribute}}', '{{lime:value type}}', '{{rose:value}}'],
    },
    credits: {
      title: 'Credits',
      rows: [
        ['Website', ['[Victor Pajot](https://victorpajot.com/)', 'By the same author: [Ray tracing, one ray at a time](https://raytracing.victorpajot.com)']],
        ['Source code', [REPO, 'CC0 1.0 licence (public domain)']],
        ['References', [
          '[OpenUSD documentation](https://openusd.org/release/index.html)',
          '[usd-core](https://pypi.org/project/usd-core/): the Python code of every lesson is run with this package each time the site changes',
        ]],
        ['Resources', [
          '[Cycles](https://www.cycles-renderer.org/), the Blender renderer (home page images)',
          '[three.js](https://threejs.org/) (3D views)',
          'Lato, Oxygen and JetBrains Mono fonts (SIL Open Font License)',
        ]],
      ],
    },
  },
};

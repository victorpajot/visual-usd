/**
 * Le lexique du parcours, déclaré une seule fois (FR / EN). La page /<langue>/lexique le présente en
 * entier ; une leçon cite ses entrées par id (`LessonModule.lexicon`) et n'en répète pas la définition.
 *
 * Ajouter un mot = ajouter une entrée ici. `color` est la couleur de la notion, la même partout.
 */
import type { Locale } from './types';

export interface LexiconText {
  /** Le mot, tel qu'on l'emploie (les termes USD restent en anglais dans les deux langues). */
  term: string;
  /** Sa définition, en une phrase. */
  what: string;
  /** Où on le rencontre en production. */
  prod: string;
}

export interface LexiconEntry {
  id: string;
  /** La couleur de la notion dans les textes et les schémas ; absente si le mot n'en a pas. */
  color?: 'or' | 'ciel' | 'turquoise' | 'vert' | 'violet';
  /** Ce qui lui correspond dans l'API Python. */
  api: string;
  texts: Record<Locale, LexiconText>;
}

export const lexicon: LexiconEntry[] = [
  {
    id: 'stage',
    color: 'turquoise',
    api: 'Usd.Stage',
    texts: {
      fr: {
        term: 'stage',
        what: "La scène telle qu'un logiciel la présente, construite à partir d'un ou de plusieurs fichiers USD.",
        prod: "Dans Solaris, chaque node LOP produit un stage. usdview en ouvre un par fichier.",
      },
      en: {
        term: 'stage',
        what: 'The scene as an application presents it, built from one or several USD files.',
        prod: 'In Solaris, every LOP node outputs a stage. usdview opens one per file.',
      },
    },
  },
  {
    id: 'prim',
    color: 'or',
    api: 'Usd.Prim',
    texts: {
      fr: {
        term: 'prim',
        what: 'Un élément du stage : il a un nom, un type, et il peut contenir d\'autres prims.',
        prod: 'Une ligne du Scene Graph Tree de Solaris, ou de l\'arbre de usdview.',
      },
      en: {
        term: 'prim',
        what: 'An element of the stage: it has a name, a type, and it can hold other prims.',
        prod: 'One row of the Scene Graph Tree in Solaris, or of the usdview tree.',
      },
    },
  },
  {
    id: 'path',
    color: 'vert',
    api: 'prim.GetPath() → Sdf.Path',
    texts: {
      fr: {
        term: 'path',
        what: "L'adresse d'un prim dans l'arbre, du root jusqu'à lui : `/Set/Ball`. Elle est unique dans le stage.",
        prod: 'Même rôle que le chemin DAG `|Set|Ball` de Maya.',
      },
      en: {
        term: 'path',
        what: 'The address of a prim in the tree, from the root down to it: `/Set/Ball`. It is unique on the stage.',
        prod: 'Same role as the DAG path `|Set|Ball` in Maya.',
      },
    },
  },
  {
    id: 'type',
    color: 'violet',
    api: 'prim.GetTypeName()',
    texts: {
      fr: {
        term: 'type',
        what: 'Ce que le prim est : `Xform`, `Sphere`, `Mesh`… Un prim peut aussi ne pas avoir de type.',
        prod: '`Xform` correspond au node transform de Maya, `Mesh` à sa shape mesh.',
      },
      en: {
        term: 'type',
        what: 'What the prim is: `Xform`, `Sphere`, `Mesh`… A prim can also have no type.',
        prod: '`Xform` matches the Maya transform node, `Mesh` its mesh shape.',
      },
    },
  },
  {
    id: 'defaultPrim',
    api: 'stage.SetDefaultPrim(prim), stage.GetDefaultPrim()',
    texts: {
      fr: {
        term: 'default prim',
        what: "Le prim, placé sous le root, qu'un fichier désigne comme sa cible : un autre fichier l'obtient en référençant celui-ci sans donner de path.",
        prod: "Le node USD ROP de Houdini a un paramètre Default Prim. Dans le fichier, c'est la ligne `defaultPrim = \"Set\"` de l'en-tête.",
      },
      en: {
        term: 'default prim',
        what: 'The prim, placed under the root, that a file names as its target: another file gets it by referencing this one without giving a path.',
        prod: 'The USD ROP node in Houdini has a Default Prim parameter. In the file, it is the `defaultPrim = "Set"` line of the header.',
      },
    },
  },
  {
    id: 'usda',
    color: 'ciel',
    api: 'stage.GetRootLayer().ExportToString()',
    texts: {
      fr: {
        term: '.usda',
        what: "Le format texte d'USD, lisible dans un éditeur. `.usdc` est son équivalent binaire, et un `.usd` peut être l'un ou l'autre.",
        prod: 'La commande `usdcat fichier.usd` affiche n\'importe quel fichier USD sous cette forme.',
      },
      en: {
        term: '.usda',
        what: "USD's text format, readable in an editor. `.usdc` is its binary equivalent, and a `.usd` can be either.",
        prod: 'The command `usdcat file.usd` prints any USD file in this form.',
      },
    },
  },
];

export function findEntry(id: string): LexiconEntry | undefined {
  return lexicon.find((e) => e.id === id);
}

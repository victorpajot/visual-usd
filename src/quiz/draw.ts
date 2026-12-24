/**
 * Le tirage d'une question : à chaque passage, une formulation, des leurres et un ordre différents,
 * pour qu'on ne retienne pas la position ou la forme de la bonne réponse à la place du savoir.
 */
import { randomIndex, shuffle, type Rng } from './rng';
import type { Question, QuestionMemory, QuizLocale } from './types';

/** « Aucune de ces réponses » est proposé dans cette part des passages… */
export const NOTA_RATE = 0.15;
/** … et c'est la bonne réponse dans cette part de ces passages-là. */
export const NOTA_RIGHT_RATE = 0.5;
/** La part des passages posés à l'envers (« laquelle est fausse ? »). */
export const REVERSE_RATE = 0.25;
/** La part des passages où une réponse chiffrée est demandée au clavier. */
export const TYPED_RATE = 0.3;
/** La part des bonnes réponses suivies d'un « pourquoi ? », quand la question en a un. */
export const WHY_RATE = 0.4;

export type ChoiceKind = 'answer' | 'decoy' | 'truth' | 'falsehood' | 'nota' | 'whyAnswer' | 'whyDecoy';
/** Un choix affiché : sa nature et son indice dans la liste du contenu. */
export interface Choice {
  kind: ChoiceKind;
  index: number;
  correct: boolean;
}

export type Form = 'direct' | 'reverse' | 'typed';

/** Un passage d'une question : ce qui est affiché, indépendamment de la langue. */
export interface Presentation {
  questionId: string;
  form: Form;
  /** L'indice de la formulation, dans `prompts` ou dans `reverse.prompts`. */
  prompt: number;
  /** Les choix, dans l'ordre affiché. Vide quand la réponse est demandée au clavier. */
  choices: Choice[];
  /** « Aucune de ces réponses » : absent, proposé et juste, proposé et faux. */
  nota: 'absent' | 'right' | 'wrong';
  /** Les choix du « pourquoi ? », s'il doit être posé après une bonne réponse. */
  why: Choice[] | null;
}

const key = (c: Choice) => `${c.kind}:${c.index}`;
const LOCALES: QuizLocale[] = ['fr', 'en'];

/** Le texte tel que le lecteur le voit, sans les marques de mise en forme : c'est lui qui a une longueur. */
export function visible(text: string): string {
  return text.replace(/\{\{[a-z]+:([^}]*)\}\}/g, '$1').replace(/\*\*|`/g, '').trim();
}

/** Les indices de `size` éléments, mélangés, ceux qui n'étaient pas au dernier passage d'abord. */
function freshFirst(kind: ChoiceKind, size: number, last: Set<string>, rng: Rng): number[] {
  const all = shuffle(Array.from({ length: size }, (_, i) => i), rng);
  return [...all.filter((i) => !last.has(`${kind}:${i}`)), ...all.filter((i) => last.has(`${kind}:${i}`))];
}

/** La première combinaison de `count` éléments de `ordered` (dans cet ordre de préférence) que `valid` accepte. */
function firstValid(ordered: number[], count: number, valid: (chosen: number[]) => boolean): number[] | null {
  const walk = (from: number, chosen: number[]): number[] | null => {
    if (chosen.length === count) return valid(chosen) ? chosen : null;
    for (let i = from; i <= ordered.length - (count - chosen.length); i++) {
      const found = walk(i + 1, [...chosen, ordered[i]]);
      if (found) return found;
    }
    return null;
  };
  return walk(0, []);
}

/**
 * Le bon choix n'est jamais le plus long des choix affichés : dans chaque langue, au moins un mauvais
 * choix affiché est aussi long que lui. `rights[langue]` et `wrongs[langue][indice]` sont les textes.
 */
function covered(right: Record<QuizLocale, string>, wrongs: Record<QuizLocale, string[]>, chosen: number[]): boolean {
  return LOCALES.every((l) => chosen.some((i) => visible(wrongs[l][i]).length >= visible(right[l]).length));
}

/**
 * Tire un bon choix et `count` mauvais choix qui le couvrent (voir `covered`), en préférant ce qui n'était
 * pas au dernier passage. Sans couverture possible (l'audit du contenu l'interdit), prend les premiers.
 */
function pickCovered(
  right: { kind: ChoiceKind; texts: Record<QuizLocale, string[]> },
  wrong: { kind: ChoiceKind; texts: Record<QuizLocale, string[]> },
  count: number,
  last: Set<string>,
  rng: Rng,
): { right: number; wrong: number[] } {
  const rights = freshFirst(right.kind, right.texts.fr.length, last, rng);
  const wrongs = freshFirst(wrong.kind, wrong.texts.fr.length, last, rng);
  for (const r of rights) {
    const text = { fr: right.texts.fr[r], en: right.texts.en[r] };
    const chosen = firstValid(wrongs, count, (c) => covered(text, wrong.texts, c));
    if (chosen) return { right: r, wrong: chosen };
  }
  return { right: rights[0], wrong: wrongs.slice(0, count) };
}

/**
 * Question chiffrée : la bonne valeur est aussi souvent la plus petite, la deuxième, la troisième ou la
 * plus grande des choix affichés. On tire d'abord son rang, puis les leurres de part et d'autre : ni
 * « la valeur du milieu » ni « la plus grande » ne permettent de deviner.
 */
function pickAround(answers: string[], decoys: string[], count: number, last: Set<string>, rng: Rng): { right: number; wrong: number[] } {
  const right = freshFirst('answer', answers.length, last, rng)[0];
  const value = parseNumber(answers[right]);
  const order = freshFirst('decoy', decoys.length, last, rng);
  const below = order.filter((i) => parseNumber(decoys[i]) < value);
  const above = order.filter((i) => parseNumber(decoys[i]) > value);
  const ranks = Array.from({ length: count + 1 }, (_, k) => k).filter((k) => k <= below.length && count - k <= above.length);
  if (!ranks.length) return { right, wrong: order.slice(0, count) };
  const rank = ranks[randomIndex(ranks.length, rng)];
  return { right, wrong: [...below.slice(0, rank), ...above.slice(0, count - rank)] };
}

/** Une formulation différente de celle du dernier passage, quand il y en a plusieurs. */
function nextPrompt(form: Form, size: number, lastVariant: string | undefined, rng: Rng): number {
  const candidates = Array.from({ length: size }, (_, i) => i).filter((i) => `${form}:${i}` !== lastVariant);
  return candidates.length ? candidates[randomIndex(candidates.length, rng)] : 0;
}

/** Mélange les choix ; si l'ordre est celui du dernier passage, recommence. */
function shuffled(choices: Choice[], lastOrder: string, rng: Rng): Choice[] {
  let out = shuffle(choices, rng);
  for (let tries = 0; tries < 8 && out.map(key).join(' ') === lastOrder; tries++) out = shuffle(choices, rng);
  return out;
}

/**
 * Tire un passage de la question. `memory` est ce que la sauvegarde retient du passage précédent.
 * Les listes ont la même taille dans les deux langues (l'audit le vérifie) : le tirage vaut pour les deux.
 */
export function draw(question: Question, memory: QuestionMemory | undefined, rng: Rng): Presentation {
  const { fr, en } = question.texts;
  const last = new Set(memory?.shown ?? []);
  const lastOrder = (memory?.shown ?? []).join(' ');
  const lastVariant = memory?.variant;
  const as = (kind: ChoiceKind, indexes: number[], correct: boolean): Choice[] => indexes.map((index) => ({ kind, index, correct }));

  let form: Form = 'direct';
  let nota: Presentation['nota'] = 'absent';
  if (question.nota !== false && rng() < NOTA_RATE) {
    nota = rng() < NOTA_RIGHT_RATE ? 'right' : 'wrong';
  } else {
    const r = rng();
    const typedShare = question.numeric ? TYPED_RATE : 0;
    if (r < typedShare) form = 'typed';
    else if (r < typedShare + REVERSE_RATE) form = 'reverse';
    // Une seule formulation à l'envers, déjà posée au dernier passage : on change de forme.
    if (form === 'reverse' && fr.reverse.prompts.length === 1 && lastVariant === 'reverse:0') form = 'direct';
  }

  let choices: Choice[] = [];
  if (form === 'reverse') {
    const picked = pickCovered({ kind: 'falsehood', texts: { fr: fr.reverse.falsehoods, en: en.reverse.falsehoods } }, { kind: 'truth', texts: { fr: fr.reverse.truths, en: en.reverse.truths } }, 3, last, rng);
    choices = shuffled([...as('truth', picked.wrong, false), ...as('falsehood', [picked.right], true)], lastOrder, rng);
  } else if (form === 'direct') {
    if (nota === 'right') {
      choices = shuffled(as('decoy', freshFirst('decoy', fr.decoys.length, last, rng).slice(0, 3), false), lastOrder, rng);
    } else {
      const count = nota === 'wrong' ? 2 : 3;
      const picked = question.numeric
        ? pickAround(fr.answers, fr.decoys, count, last, rng)
        : pickCovered({ kind: 'answer', texts: { fr: fr.answers, en: en.answers } }, { kind: 'decoy', texts: { fr: fr.decoys, en: en.decoys } }, count, last, rng);
      choices = shuffled([...as('answer', [picked.right], true), ...as('decoy', picked.wrong, false)], lastOrder, rng);
    }
    // « Aucune de ces réponses » reste en dernier : c'est sa place habituelle, et elle ne renseigne sur rien.
    if (nota !== 'absent') choices.push({ kind: 'nota', index: 0, correct: nota === 'right' });
  }

  const prompt = form === 'reverse' ? nextPrompt('reverse', fr.reverse.prompts.length, lastVariant, rng) : nextPrompt(form, fr.prompts.length, lastVariant, rng);

  let why: Choice[] | null = null;
  if (fr.why && en.why && form !== 'reverse' && nota !== 'right' && rng() < WHY_RATE) {
    const picked = pickCovered({ kind: 'whyAnswer', texts: { fr: [fr.why.answer], en: [en.why.answer] } }, { kind: 'whyDecoy', texts: { fr: fr.why.decoys, en: en.why.decoys } }, 3, last, rng);
    why = shuffled([{ kind: 'whyAnswer', index: 0, correct: true }, ...as('whyDecoy', picked.wrong, false)], lastOrder, rng);
  }
  return { questionId: question.id, form, prompt, choices, nota, why };
}

/** Ce que la sauvegarde retient d'un passage. */
export function remember(presentation: Presentation, memory: QuestionMemory | undefined, today: number): QuestionMemory {
  return {
    asked: (memory?.asked ?? 0) + 1,
    lastDay: today,
    variant: `${presentation.form}:${presentation.prompt}`,
    shown: [...presentation.choices, ...(presentation.why ?? [])].map(key),
  };
}

/** L'énoncé du passage dans une langue. */
export function promptText(question: Question, presentation: Presentation, locale: QuizLocale): string {
  const texts = question.texts[locale];
  return presentation.form === 'reverse' ? texts.reverse.prompts[presentation.prompt] : texts.prompts[presentation.prompt];
}

/** Le texte d'un choix dans une langue. `notaLabel` est le libellé de « Aucune de ces réponses ». */
export function choiceText(question: Question, choice: Choice, locale: QuizLocale, notaLabel: string): string {
  const texts = question.texts[locale];
  switch (choice.kind) {
    case 'answer':
      return texts.answers[choice.index];
    case 'decoy':
      return texts.decoys[choice.index];
    case 'truth':
      return texts.reverse.truths[choice.index];
    case 'falsehood':
      return texts.reverse.falsehoods[choice.index];
    case 'whyAnswer':
      return texts.why!.answer;
    case 'whyDecoy':
      return texts.why!.decoys[choice.index];
    case 'nota':
      return notaLabel;
  }
}

/** Lit un nombre tapé au clavier : la virgule française vaut un point. `NaN` si ce n'en est pas un. */
export function parseNumber(text: string): number {
  const clean = text.trim().replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
}

/** La réponse donnée est-elle la bonne ? `given` : l'indice du choix touché, ou le texte tapé. */
export function isRight(question: Question, presentation: Presentation, given: number | string): boolean {
  if (presentation.form === 'typed') {
    const value = parseNumber(String(given));
    return question.texts.fr.answers.some((a) => Math.abs(parseNumber(a) - value) < 1e-9);
  }
  return typeof given === 'number' && !!presentation.choices[given]?.correct;
}

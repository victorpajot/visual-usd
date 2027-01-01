/**
 * Une séance de quiz : les questions à poser, puis ce que les réponses changent dans la sauvegarde.
 *
 * Depuis une leçon, la séance porte sur cette leçon : obtenir la compétence, passer son rappel, ou
 * s'entraîner. Depuis la page du quiz, elle mélange les thèmes que le lecteur a cochés, par ordre de priorité.
 */
import { draw, remember, type Presentation } from './draw';
import { shuffle, type Rng } from './rng';
import { acquire, lateness, lose, promote, settle, skillStatus, type SkillStatus } from './schedule';
import type { LessonQuiz, Level, Question, Save, Skill } from './types';

/** Obtenir la compétence : tant de questions, sur les trois niveaux. */
export const ACQUIRE_COUNT = 8;
/** Passer un rappel, ou s'entraîner. */
export const RECALL_COUNT = 4;
/** La part de bonnes réponses qui valide une série : 6 sur 8, 3 sur 4. */
export const PASS_SHARE = 0.75;
/** Une séance lancée depuis une leçon ajoute au plus ce nombre de questions du mur. */
export const LESSON_WALL_MAX = 4;

/** Combien de questions de chaque niveau (1, 2, 3) dans une série. */
const QUOTAS: Record<number, [number, number, number]> = { [ACQUIRE_COUNT]: [3, 3, 2], [RECALL_COUNT]: [1, 2, 1] };

/**
 * `acquire` obtenir la compétence, `recall` passer son rappel, `train` s'entraîner, `wall` question du mur,
 * `full` refaire le quiz complet quand la compétence est détenue.
 */
export type Purpose = 'acquire' | 'recall' | 'train' | 'full' | 'wall';

export interface SessionItem {
  questionId: string;
  lesson: string;
  purpose: Purpose;
  presentation: Presentation;
}

export interface Session {
  origin: 'lesson' | 'home';
  /** Le jour de la séance. */
  day: number;
  items: SessionItem[];
}

/** La réponse à une question de la séance. */
export interface ItemResult {
  /** La réponse est la bonne. */
  right: boolean;
  /** Le « pourquoi ? » a été posé, et sa réponse est la bonne. */
  whyRight?: boolean;
}

/** Une réponse compte si elle est bonne et, quand le « pourquoi ? » a été posé, donnée pour la bonne raison. */
export function counts(result: ItemResult): boolean {
  return result.right && result.whyRight !== false;
}

export function passMark(total: number): number {
  return Math.ceil(total * PASS_SHARE);
}

/** Le nombre de questions d'une série d'une leçon, selon ce qu'elle vise. */
export function seriesSize(purpose: Purpose, available: number): number {
  return Math.min(purpose === 'acquire' ? ACQUIRE_COUNT : RECALL_COUNT, available);
}

/** Le nombre de questions du quiz complet, refait sans effet sur la compétence : celui du premier passage. */
export function fullSize(available: number): number {
  return Math.min(ACQUIRE_COUNT, available);
}

/**
 * Une leçon est lue quand ses onglets Idée et Cas pratiques ont été ouverts, ou son quiz lancé depuis la
 * leçon. Ce n'est qu'une indication pour le lecteur : un thème pas encore lu peut être coché quand même.
 */
export function isRead(save: Save, lesson: string): boolean {
  const seen = save.lessons[lesson];
  return !!seen && (!!seen.quiz || (seen.tabs.includes('concept') && seen.tabs.includes('practice')));
}

export function markTab(save: Save, lesson: string, tab: string): Save {
  const seen = save.lessons[lesson] ?? { tabs: [] };
  if (seen.tabs.includes(tab)) return save;
  return { ...save, lessons: { ...save.lessons, [lesson]: { ...seen, tabs: [...seen.tabs, tab] } } };
}

export function markQuizOpened(save: Save, lesson: string): Save {
  const seen = save.lessons[lesson] ?? { tabs: [] };
  return seen.quiz ? save : { ...save, lessons: { ...save.lessons, [lesson]: { ...seen, quiz: true } } };
}

/** Ce que vise une série sur une leçon, selon l'état de la compétence. */
export function purposeOf(status: SkillStatus): 'acquire' | 'recall' | 'train' {
  return status === 'none' || status === 'lost' ? 'acquire' : status === 'held' ? 'train' : 'recall';
}

/**
 * Choisit `count` questions d'une leçon, réparties sur les trois niveaux. Les questions les moins
 * posées passent d'abord ; à égalité, le hasard décide. `exclude` : les questions déjà dans la séance.
 */
export function pickQuestions(quiz: LessonQuiz, count: number, save: Save, rng: Rng, exclude: Set<string> = new Set()): Question[] {
  const asked = (q: Question) => save.questions[q.id]?.asked ?? 0;
  const pool = shuffle(quiz.questions.filter((q) => !exclude.has(q.id)), rng).sort((a, b) => asked(a) - asked(b));
  const quotas = QUOTAS[count] ?? [0, 0, 0];
  const chosen: Question[] = [];
  ([1, 2, 3] as Level[]).forEach((level, k) => chosen.push(...pool.filter((q) => q.level === level).slice(0, quotas[k])));
  for (const q of pool) {
    if (chosen.length >= count) break;
    if (!chosen.includes(q)) chosen.push(q);
  }
  return chosen.slice(0, count);
}

/** Les questions du mur qui reviennent aujourd'hui, les plus anciennes d'abord. `lesson` : celles d'une seule leçon. */
export function wallDue(save: Save, today: number, lesson?: string): string[] {
  return Object.entries(save.wall)
    .filter(([, entry]) => entry.dueDay <= today && (!lesson || entry.lesson === lesson))
    .sort(([a, x], [b, y]) => x.addedDay - y.addedDay || a.localeCompare(b))
    .map(([id]) => id);
}

function findQuestion(content: LessonQuiz[], id: string): { quiz: LessonQuiz; question: Question } | undefined {
  for (const quiz of content) {
    const question = quiz.questions.find((q) => q.id === id);
    if (question) return { quiz, question };
  }
  return undefined;
}

function toItems(questions: Question[], lesson: string, purpose: Purpose, save: Save, rng: Rng): SessionItem[] {
  return questions.map((q) => ({ questionId: q.id, lesson, purpose, presentation: draw(q, save.questions[q.id], rng) }));
}

/**
 * La séance lancée depuis une leçon : la série de la leçon, puis ses questions du mur qui reviennent aujourd'hui.
 *
 * `full` (demande de Victor, 2027-01-01) : refaire le quiz complet. Quand la compétence est détenue, la
 * série compte autant de questions que le premier passage. Réussie alors qu'un rappel est dû, elle vaut ce
 * rappel ; ratée, ou passée avant la date du rappel, elle ne change ni le palier ni la date.
 */
export function planLesson(content: LessonQuiz[], saved: Save, lesson: string, today: number, rng: Rng, options: { full?: boolean } = {}): Session {
  const save = settle(saved, today);
  const quiz = content.find((c) => c.lesson === lesson);
  if (!quiz) return { origin: 'lesson', day: today, items: [] };
  const usual = purposeOf(skillStatus(save.skills[lesson], today));
  const full = !!options.full && usual !== 'acquire';
  const purpose = full ? 'full' : usual;
  const series = pickQuestions(quiz, full ? fullSize(quiz.questions.length) : seriesSize(purpose, quiz.questions.length), save, rng);
  const taken = new Set(series.map((q) => q.id));
  const wall = wallDue(save, today, lesson)
    .filter((id) => !taken.has(id))
    .slice(0, LESSON_WALL_MAX)
    .map((id) => quiz.questions.find((q) => q.id === id))
    .filter((q) => !!q);
  return { origin: 'lesson', day: today, items: shuffle([...toItems(series, lesson, purpose, save, rng), ...toItems(wall, lesson, 'wall', save, rng)], rng) };
}

/**
 * La séance lancée depuis la page du quiz, sur les thèmes cochés (`lessons` ; absent : tous), lus ou non.
 * Les rappels en retard de deux jours ou plus passent d'abord. Suivent, mélangés : les rappels du jour,
 * les compétences à obtenir (perdues ou jamais passées), un entraînement sur celles détenues, et les
 * questions du mur qui reviennent aujourd'hui et que ces séries ne posent pas déjà.
 */
export function planHome(content: LessonQuiz[], saved: Save, today: number, rng: Rng, lessons?: string[]): Session {
  const save = settle(saved, today);
  const chosen = content.filter((quiz) => !lessons || lessons.includes(quiz.lesson));
  const status = (quiz: LessonQuiz) => skillStatus(save.skills[quiz.lesson], today);
  const taken = new Set<string>();
  const first: SessionItem[] = [];
  const rest: SessionItem[] = [];

  const addSeries = (quiz: LessonQuiz, purpose: 'acquire' | 'recall' | 'train', into: SessionItem[]) => {
    const series = pickQuestions(quiz, seriesSize(purpose, quiz.questions.length), save, rng, taken);
    series.forEach((q) => taken.add(q.id));
    into.push(...toItems(series, quiz.lesson, purpose, save, rng));
  };

  const late = chosen.filter((quiz) => status(quiz) === 'late').sort((a, b) => lateness(save.skills[b.lesson], today) - lateness(save.skills[a.lesson], today));
  for (const quiz of late) addSeries(quiz, 'recall', first);

  for (const quiz of chosen.filter((q) => status(q) === 'due')) addSeries(quiz, 'recall', rest);
  for (const quiz of chosen.filter((q) => status(q) === 'lost' || status(q) === 'none')) addSeries(quiz, 'acquire', rest);
  for (const quiz of chosen.filter((q) => status(q) === 'held')) addSeries(quiz, 'train', rest);
  for (const id of wallDue(save, today)) {
    const found = findQuestion(chosen, id);
    if (!found || taken.has(id)) continue;
    taken.add(id);
    rest.push(...toItems([found.question], found.quiz.lesson, 'wall', save, rng));
  }
  // Les rappels en retard passent avant tout le reste ; le reste est mélangé, tous thèmes confondus.
  return { origin: 'home', day: today, items: [...shuffle(first, rng), ...shuffle(rest, rng)] };
}

/** `acquired` compétence obtenue, `missed` pas obtenue, `kept` rappel réussi, `lost` rappel raté, `trained` entraînement. */
export type Verdict = 'acquired' | 'missed' | 'kept' | 'lost' | 'trained';

/** Le résultat d'une série : une leçon, ce qu'elle visait, et ce que la compétence devient. */
export interface Outcome {
  lesson: string;
  purpose: 'acquire' | 'recall' | 'train' | 'full';
  total: number;
  successes: number;
  /** Le nombre de bonnes réponses à atteindre. */
  mark: number;
  verdict: Verdict;
  /** La compétence après la séance, si elle est détenue. */
  skill?: Skill;
}

/** Ce que la séance a fait d'une question sur le mur : ajoutée, gardée (encore ratée), effacée, ou rien. */
export type WallChange = 'added' | 'kept' | 'erased' | 'none';

export interface Report {
  save: Save;
  outcomes: Outcome[];
  /** Une ligne par question, dans l'ordre de la séance. */
  items: { item: SessionItem; result: ItemResult; success: boolean; wall: WallChange }[];
}

/**
 * Applique les réponses d'une séance à la sauvegarde. `results[n]` répond à `session.items[n]` ; une
 * question sans réponse (séance interrompue) est ignorée, et une série incomplète ne change pas la compétence.
 */
export function applySession(saved: Save, session: Session, results: (ItemResult | undefined)[]): Report {
  const today = session.day;
  const save: Save = { ...settle(saved, today) };
  save.wall = { ...save.wall };
  save.questions = { ...save.questions };
  save.skills = { ...save.skills };

  const items: Report['items'] = [];
  session.items.forEach((item, n) => {
    const result = results[n];
    if (!result) return;
    const success = counts(result);
    const entry = save.wall[item.questionId];
    let wall: WallChange = 'none';
    if (!success) {
      wall = entry ? 'kept' : 'added';
      save.wall[item.questionId] = { lesson: item.lesson, addedDay: entry?.addedDay ?? today, dueDay: today + 1, misses: (entry?.misses ?? 0) + 1 };
    } else if (entry && entry.dueDay <= today) {
      wall = 'erased';
      delete save.wall[item.questionId];
    }
    save.questions[item.questionId] = remember(item.presentation, save.questions[item.questionId], today);
    items.push({ item, result, success, wall });
  });

  const outcomes: Outcome[] = [];
  const series = new Map<string, { lesson: string; purpose: Outcome['purpose']; indexes: number[] }>();
  session.items.forEach((item, n) => {
    if (item.purpose === 'wall') return;
    const id = `${item.lesson}:${item.purpose}`;
    if (!series.has(id)) series.set(id, { lesson: item.lesson, purpose: item.purpose, indexes: [] });
    series.get(id)!.indexes.push(n);
  });
  for (const { lesson, purpose, indexes } of series.values()) {
    if (indexes.some((n) => !results[n])) continue;
    const total = indexes.length;
    const successes = indexes.filter((n) => counts(results[n]!)).length;
    const mark = passMark(total);
    const passed = successes >= mark;
    const before = save.skills[lesson];
    let verdict: Verdict = 'trained';
    if (purpose === 'acquire') {
      verdict = passed ? 'acquired' : 'missed';
      if (passed) save.skills[lesson] = acquire(before, today);
    } else if (purpose === 'recall' && before) {
      verdict = passed ? 'kept' : 'lost';
      save.skills[lesson] = passed ? promote(before, today) : lose(before, today, 'failed');
    } else if (purpose === 'full' && before && passed && skillStatus(before, today) !== 'held') {
      // Le quiz complet, réussi alors qu'un rappel est dû, vaut ce rappel. Raté, il ne coûte rien.
      verdict = 'kept';
      save.skills[lesson] = promote(before, today);
    }
    const after = save.skills[lesson];
    outcomes.push({ lesson, purpose, total, successes, mark, verdict, skill: after && !after.lost ? after : undefined });
  }
  return { save, outcomes, items };
}

/** Ce qu'il y a à faire aujourd'hui, pour l'accueil et la page du quiz. */
export interface Agenda {
  /** Les leçons dont le rappel est à faire (en retard compris), les plus en retard d'abord. */
  recalls: string[];
  /** Parmi elles, celles en retard de deux jours ou plus. */
  late: string[];
  /** Les compétences perdues, à repasser. */
  lost: string[];
  /** Les leçons lues dont la compétence n'a jamais été obtenue. */
  toAcquire: string[];
  /** Les compétences détenues et à jour. */
  held: string[];
  /** Les questions du mur qui reviennent aujourd'hui, et toutes celles du mur. */
  wallDue: number;
  wallTotal: number;
}

export function agenda(content: LessonQuiz[], saved: Save, today: number): Agenda {
  const save = settle(saved, today);
  const of = (wanted: SkillStatus[]) => content.filter((quiz) => wanted.includes(skillStatus(save.skills[quiz.lesson], today))).map((quiz) => quiz.lesson);
  const known = new Set(content.flatMap((quiz) => quiz.questions.map((q) => q.id)));
  return {
    recalls: of(['late', 'due']).sort((a, b) => lateness(save.skills[b], today) - lateness(save.skills[a], today)),
    late: of(['late']),
    lost: of(['lost']),
    toAcquire: of(['none']),
    held: of(['held']),
    wallDue: wallDue(save, today).filter((id) => known.has(id)).length,
    wallTotal: Object.keys(save.wall).filter((id) => known.has(id)).length,
  };
}

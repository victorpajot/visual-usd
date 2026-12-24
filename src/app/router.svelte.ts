/**
 * Routage minimal : /<langue>/<leçon>, ex. /fr/stage ; /<langue> seul = page d'accueil ;
 * /fr/lexique et /en/glossary = le lexique (ancres #lex-<id>) ; /fr/quiz et /en/quiz = la page du quiz. Une URL par leçon pour partager un lien direct.
 * Cloudflare renvoie toutes les routes vers index.html (wrangler.jsonc).
 */
import { LOCALES, type Locale } from '../lessons/types';
import { lessons } from '../lessons/registry';
import { detectLocale } from './i18n.svelte';

export interface Route {
  locale: Locale;
  /** Identifiant de la leçon ; chaîne vide = page d'accueil. */
  lessonId: string;
}

export const HOME = '';
/** La page du quiz : la séance du jour, les compétences, le mur de révision. */
export const QUIZ = 'quiz';
/** Le lexique (src/lessons/lexicon.ts) : un « lessonId » réservé, qui n'est pas une leçon, avec une adresse par langue. */
export const LEXICON = 'lexique';
const SLUGS: Record<string, Record<Locale, string>> = {
  [LEXICON]: { fr: 'lexique', en: 'glossary' },
  [QUIZ]: { fr: 'quiz', en: 'quiz' },
};

export function routeUrl(locale: Locale, lessonId: string): string {
  const slug = SLUGS[lessonId]?.[locale] ?? lessonId;
  return slug ? `/${locale}/${slug}` : `/${locale}`;
}

function parse(pathname: string): Route {
  const [, lang, slug] = pathname.split('/');
  const locale = (LOCALES as string[]).includes(lang) ? (lang as Locale) : detectLocale();
  const page = Object.keys(SLUGS).find((id) => Object.values(SLUGS[id]).includes(slug));
  return { locale, lessonId: page ?? (lessons.some((l) => l.id === slug) ? slug : HOME) };
}

export const route = $state<Route>(parse(location.pathname));
/** La page d'où l'on est venu sur le lexique : son bouton « ← Retour » y ramène. */
export const cameFrom = $state<{ lessonId: string | null }>({ lessonId: null });

function sync() {
  const url = routeUrl(route.locale, route.lessonId);
  if (location.pathname !== url) history.replaceState(null, '', url + location.hash);
  document.documentElement.lang = route.locale;
}
sync();

/** Change de page ; `hash` (sans le #) cible une ancre de la page, ex. une entrée du lexique. */
export function navigate(next: Partial<Route>, hash = '') {
  const to = next.lessonId;
  if (to === LEXICON && route.lessonId !== LEXICON) cameFrom.lessonId = route.lessonId;
  Object.assign(route, next);
  const url = routeUrl(route.locale, route.lessonId) + (hash ? `#${hash}` : '');
  if (location.pathname + location.hash !== url) history.pushState(null, '', url);
  document.documentElement.lang = route.locale;
}

addEventListener('popstate', () => Object.assign(route, parse(location.pathname)));

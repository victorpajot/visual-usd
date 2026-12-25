<script lang="ts">
  import { lessons, findLesson } from '../lessons/registry';
  import { LOCALES, type Tab } from '../lessons/types';
  import { parts, plan } from '../lessons/plan';
  import { route, navigate, routeUrl, HOME, LEXICON, METHOD, PART_PAGES, QUIZ } from './router.svelte';
  import { uiText } from './i18n.svelte';
  import { tabsOf, TAB_KEYS } from './tabs';
  import { lessonUi } from './ui.svelte';
  import { swipe } from './swipe';
  import Menu, { type MenuItem } from './Menu.svelte';
  import LessonView from './LessonView.svelte';
  import Home from './Home.svelte';
  import PartPage from './PartPage.svelte';
  import Method from './Method.svelte';
  import Lexicon from './Lexicon.svelte';
  import QuizPage from './quiz/QuizPage.svelte';
  import { quizTexts } from './quiz/texts';

  const lesson = $derived(findLesson(route.lessonId));
  const lexiconPage = $derived(route.lessonId === LEXICON);
  const quizPage = $derived(route.lessonId === QUIZ);
  // Les pages ouvertes depuis l'accueil (une partie, la méthode) : même en-tête que l'accueil.
  const part = $derived(parts.find((p) => PART_PAGES[p.n] === route.lessonId));
  const methodPage = $derived(route.lessonId === METHOD);
  const index = $derived(lesson ? lessons.indexOf(lesson) : -1);
  const t = (k: Parameters<typeof uiText>[1]) => uiText(route.locale, k);
  let mainEl: HTMLElement;

  /** Change de leçon ; on arrive sur l'onglet demandé (le premier par défaut). */
  function goLesson(lessonId: string, tab: Tab = 'concept') {
    navigate({ lessonId });
    lessonUi.tab = tab;
  }
  function goTab(tab: Tab) {
    lessonUi.tab = tab;
    mainEl?.scrollTo({ top: 0 });
  }
  function goHome(e: MouseEvent) {
    e.preventDefault();
    goLesson(HOME);
  }

  // Les deux menus de l'en-tête : le chapitre (la leçon) et l'étape (l'onglet). Le menu Chapitre finit par le lexique.
  const tabs = $derived(lesson ? tabsOf(lesson) : []);
  const tab = $derived(tabs.includes(lessonUi.tab) ? lessonUi.tab : 'concept');
  const chapterItems = $derived<MenuItem[]>([
    { id: HOME, label: `⌂ ${t('home')}` },
    ...plan.flatMap((c) => [
      { id: `chapter-${c.n}`, label: `${c.n}. ${c.title[route.locale]}`, heading: true },
      ...c.entries.map((e) => ({
        id: e.lesson?.id ?? `soon-${e.n}`,
        label: `${e.n}. ${e.lesson ? e.lesson.texts[route.locale].title : e.title[route.locale]}`,
        hint: e.lesson ? undefined : t('soon'),
        disabled: !e.lesson,
      })),
    ]),
    { id: 'extra', label: t('reference'), heading: true },
    { id: QUIZ, label: `✓ ${t('tabQuiz')}`, hint: t('quizHint') },
    { id: LEXICON, label: `Aa ${t('lexicon')}`, hint: t('lexiconHint') },
  ]);
  const tabItems = $derived<MenuItem[]>(tabs.map((k, n) => ({ id: k, label: `${n + 1}. ${t(TAB_KEYS[k])}` })));
  const otherLocale = $derived(LOCALES.find((l) => l !== route.locale) ?? route.locale);

  // Balayage sur l'en-tête (téléphone) : onglet suivant / précédent, puis leçon suivante / précédente.
  function swipeBy(d: 1 | -1) {
    if (!lesson) return;
    const k = tabs.indexOf(tab) + d;
    if (k >= 0 && k < tabs.length) goTab(tabs[k]);
    else if (d > 0 && index < lessons.length - 1) goLesson(lessons[index + 1].id);
    // En revenant à la leçon précédente, on arrive sur son dernier onglet de lecture : le quiz est optionnel.
    else if (d < 0 && index > 0) goLesson(lessons[index - 1].id, tabsOf(lessons[index - 1]).filter((k) => k !== 'quiz').at(-1));
  }

  // La page défile dans <main> : nouvelle page = retour en haut.
  $effect(() => {
    void route.lessonId;
    mainEl?.scrollTo({ top: 0 });
  });
  $effect(() => {
    const page = lesson ? lesson.texts[route.locale].title : lexiconPage ? t('lexiconTitle') : quizPage ? quizTexts(route.locale).title : part ? part.title[route.locale] : methodPage ? t('method') : '';
    document.title = page ? `${page} · ${t('appTitle')}` : t('appTitle');
  });
</script>

{#snippet logo()}
  <svg class="logo" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 9 V16 M16 16 H8 V21 M16 16 H24 V21" fill="none" stroke="var(--ciel)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="16" cy="7" r="4.2" fill="var(--or)" />
    <circle cx="8" cy="24" r="4.2" fill="var(--or)" />
    <circle cx="24" cy="24" r="4.2" fill="var(--or)" />
  </svg>
{/snippet}

<div class="shell">
  {#if lesson || lexiconPage || quizPage}
    <!-- En-tête d'une leçon : le chapitre et l'étape, cliquables ; rien d'autre. -->
    <header class="lesson" {@attach (node) => swipe(node, { left: () => swipeBy(1), right: () => swipeBy(-1) }).destroy}>
      <a class="home" href={routeUrl(route.locale, HOME)} onclick={goHome} aria-label={t('home')} title={t('home')}>{@render logo()}</a>
      <div class="crumb">
        <Menu kicker={t('chapterMenu')} label={lesson ? lesson.texts[route.locale].title : quizPage ? t('tabQuiz') : t('lexicon')} items={chapterItems} current={route.lessonId} onpick={(id) => goLesson(id)} />
      </div>
      {#if lesson}
        <span class="sep" aria-hidden="true">›</span>
        <div class="crumb">
          <Menu kicker={t('stepMenu')} label={t(TAB_KEYS[tab])} items={tabItems} current={tab} onpick={(id) => goTab(id as Tab)} align="right" />
        </div>
      {/if}
      <a class="signature" href="https://victorpajot.com/" aria-label={t('signatureLabel')}>Victor <b>Pajot</b></a>
      <button class="lang-one" onclick={() => navigate({ locale: otherLocale })} aria-label={otherLocale === 'fr' ? 'Français' : 'English'}>{otherLocale.toUpperCase()}</button>
    </header>
  {:else}
    <header>
      <a class="brand" href={routeUrl(route.locale, HOME)} onclick={goHome}>
        {@render logo()}
        <div class="titles">
          <strong>{t('appTitle')}</strong>
          <span class="tagline">{t('tagline')}</span>
        </div>
      </a>
      <a class="signature" href="https://victorpajot.com/" aria-label={t('signatureLabel')}>Victor <b>Pajot</b></a>
      <nav class="lang" aria-label="Langue / Language">
        {#each LOCALES as l (l)}
          <button class={{ active: route.locale === l }} onclick={() => navigate({ locale: l })}>{l.toUpperCase()}</button>
        {/each}
      </nav>
    </header>
  {/if}

  <main bind:this={mainEl}>
    {#if lesson}
      {#key lesson.id}
        <LessonView
          {lesson}
          locale={route.locale}
          onNext={index < lessons.length - 1 ? () => goLesson(lessons[index + 1].id) : undefined}
          onPrev={index > 0 ? () => goLesson(lessons[index - 1].id) : undefined}
          onTab={goTab}
        />
      {/key}
    {:else if quizPage}
      <QuizPage locale={route.locale} />
    {:else if lexiconPage}
      {#key route.locale}<Lexicon locale={route.locale} />{/key}
    {:else if part}
      <PartPage locale={route.locale} {part} />
    {:else if methodPage}
      <Method locale={route.locale} />
    {:else}
      <Home locale={route.locale} />
    {/if}
  </main>
</div>

<style>
  .shell { --header-h: 60px; display: flex; flex-direction: column; height: 100dvh; }
  /* L'en-tête fait partie du cadre, pas de la page : teinte pétrole (--cadre). */
  header { display: flex; align-items: center; gap: 12px; height: var(--header-h); flex: none; padding: 0 16px; border-bottom: 1px solid var(--cadre-trait); background: var(--cadre); }
  .brand { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; color: var(--text); text-decoration: none; }
  .brand:hover strong { color: var(--accent); }
  .logo { width: 30px; height: 30px; flex: none; }
  .titles { display: flex; flex-direction: column; min-width: 0; }
  .titles strong { font-family: var(--font-display); font-weight: 700; font-size: 1.05rem; letter-spacing: 0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .signature { font: 700 0.8rem/1 var(--font-display); letter-spacing: 0.12em; text-transform: uppercase; color: var(--text); text-decoration: none; white-space: nowrap; }
  .signature b { color: var(--or); font-weight: inherit; }
  .signature:hover { color: var(--or); }
  .tagline { color: var(--text-dim); font-size: 0.8rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .lang { display: flex; gap: 4px; }
  header button { background: var(--cadre-2); border: 1px solid var(--cadre-trait); border-radius: var(--radius); padding: 6px 10px; cursor: pointer; }
  .lang button.active { border-color: var(--accent); color: var(--accent); }

  header.lesson { gap: 6px; }
  .home { display: flex; align-items: center; justify-content: center; flex: none; width: 40px; height: 40px; margin-left: -8px; border-radius: var(--radius); }
  .home .logo { width: 26px; height: 26px; }
  .home:hover { background: var(--cadre-2); }
  .crumb { min-width: 0; flex: 1 1 auto; max-width: max-content; }
  .sep { color: var(--text-dim); font-size: 1.3rem; }
  header.lesson .signature { margin-left: auto; }
  .lang-one { font-weight: 600; }

  main { flex: 1; display: flex; flex-direction: column; min-width: 0; overflow-y: auto; }

  @media (max-width: 800px) {
    header { padding: 0 8px; }
    header .signature { display: none; }
    .home { width: 36px; height: 36px; margin-left: -4px; }
    header.lesson .crumb { flex: 1 1 0; max-width: none; }
    .lang-one { margin-left: auto; padding: 6px 8px; }
  }
</style>

<script lang="ts">
  import type { Locale } from '../lessons/types';
  import { typo, typoDeep } from './typo';
  import { plan, planEntries, type PlanEntry } from '../lessons/plan';
  import { navigate, routeUrl, LEXICON, QUIZ } from './router.svelte';
  import { agenda, isRead } from '../quiz';
  import { today } from './quiz/clock';
  import { quizzes } from './quiz/content';
  import { progress } from './quiz/progress.svelte';
  import { quizTexts } from './quiz/texts';
  import { uiText } from './i18n.svelte';

  let { locale }: { locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);

  const REPO_URL = 'https://github.com/victorpajot/visual-usd';
  const DOCS_URL = 'https://openusd.org/release/index.html';
  const RAYTRACING_URL = 'https://raytracing.victorpajot.com';

  const text = {
    fr: {
      kicker: 'Universal Scene Description, en images',
      title: 'USD, une notion à la fois',
      lead: [
        "USD est le format de scène que Pixar a ouvert et que Houdini, Maya, Katana, RenderMan ou Arnold lisent aujourd'hui. Stage, layer, reference, variant : ses mots reviennent dans chaque réunion de pipeline.",
        "Ce site les explique un par un aux graphistes, avec des schémas que tu peux manipuler et le code Python qui fait la même chose avec la vraie API. Il se lit aussi bien sur téléphone que sur ordinateur.",
      ],
      start: 'Commencer : leçon 1',
      readDocs: 'Documentation OpenUSD (en anglais)',
      howTitle: 'Comment se lit une leçon',
      how: [
        ['Idée', 'Deux à quatre phrases clés, chacune avec son schéma.'],
        ['Cas pratiques', 'Un exemple concret, pas à pas, avec des réglages à manipuler.'],
        ['Python', 'Les mêmes gestes avec l’API USD, appel par appel.'],
        ['Rendu', 'Le stage obtenu : son arbre de prims et sa vue 3D.'],
        ['Coulisses', 'Ce qui est écrit dans les fichiers, et d’où vient chaque valeur.'],
      ],
      howNote: 'Certaines leçons ajoutent un onglet Formule. Chaque leçon finit par un onglet Quiz, optionnel.',
      tocTitle: 'Sommaire',
      tocSoon: 'Les leçons grisées arrivent bientôt.',
      lexLead: 'Stage, prim, path, type… chaque mot du parcours a une entrée : ce qu’il désigne, où on le rencontre en production et ce qui lui correspond dans l’API. Les leçons y renvoient.',
      lexLink: 'Voir le lexique',
      footSite: 'Le site',
      footCode: 'Code sur GitHub',
      footLicense: 'Domaine public (CC0)',
      footSources: 'Les sources',
      footElse: 'Du même auteur',
      footRay: 'Le ray tracing, rayon par rayon',
      footNote: 'Le code Python de chaque leçon est exécuté avec usd-core à chaque modification du site, et comparé à ce que montrent les schémas.',
    },
    en: {
      kicker: 'Universal Scene Description, in pictures',
      title: 'USD, one notion at a time',
      lead: [
        'USD is the scene format that Pixar opened and that Houdini, Maya, Katana, RenderMan or Arnold read today. Stage, layer, reference, variant: its words come up in every pipeline meeting.',
        'This site explains them one by one to CG artists, with diagrams you can play with and the Python code that does the same thing with the real API. It reads as well on a phone as on a desktop.',
      ],
      start: 'Start: lesson 1',
      readDocs: 'OpenUSD documentation',
      howTitle: 'How a lesson works',
      how: [
        ['Idea', 'Two to four key sentences, each with its diagram.'],
        ['Worked examples', 'A concrete example, step by step, with settings to play with.'],
        ['Python', 'The same moves with the USD API, call by call.'],
        ['Render', 'The resulting stage: its tree of prims and its 3D view.'],
        ['Backstage', 'What is written in the files, and where each value comes from.'],
      ],
      howNote: 'Some lessons add a Formula tab. Each lesson ends with an optional Quiz tab.',
      tocTitle: 'Contents',
      tocSoon: 'Greyed-out lessons are coming soon.',
      lexLead: 'Stage, prim, path, type… every word of the course has an entry: what it refers to, where you meet it in production and what matches it in the API. The lessons link to it.',
      lexLink: 'See the glossary',
      footSite: 'The site',
      footCode: 'Code on GitHub',
      footLicense: 'Public domain (CC0)',
      footSources: 'Sources',
      footElse: 'By the same author',
      footRay: 'Ray tracing, one ray at a time',
      footNote: 'The Python code of every lesson is run with usd-core each time the site changes, and compared with what the diagrams show.',
    },
  } as const;

  const tx = $derived(typoDeep(text[locale]));
  const first = planEntries.find((e) => e.lesson);

  function open(ev: MouseEvent, e: PlanEntry) {
    if (!e.lesson) return;
    ev.preventDefault();
    navigate({ lessonId: e.lesson.id });
  }
  // Le quiz : ce qu'il y a à faire aujourd'hui, en une ligne.
  const qx = $derived(quizTexts(locale));
  const todo = $derived(agenda(quizzes, progress.save, today()));
  const quizLine = $derived.by(() => {
    const parts = [
      todo.recalls.length ? qx.todoRecalls(todo.recalls.length) : '',
      todo.wallDue ? qx.todoWall(todo.wallDue) : '',
      todo.lost.length ? qx.todoLost(todo.lost.length) : '',
      todo.toAcquire.length ? qx.todoAcquire(todo.toAcquire.length) : '',
    ].filter(Boolean);
    if (parts.length) return parts.join(' · ');
    return quizzes.some((quiz) => isRead(progress.save, quiz.lesson) || !!progress.save.skills[quiz.lesson]) ? qx.homeNothing : qx.homeUnread;
  });
  const quizDue = $derived(todo.recalls.length + todo.wallDue + todo.lost.length + todo.toAcquire.length);
  function openQuiz(ev: MouseEvent) {
    ev.preventDefault();
    navigate({ lessonId: QUIZ });
  }
  function openLexicon(ev: MouseEvent) {
    ev.preventDefault();
    navigate({ lessonId: LEXICON });
  }
</script>

<article class="home">
  <section class="hero">
    <p class="kicker">{tx.kicker}</p>
    <h1>{tx.title}</h1>
    {#each tx.lead as p, i (i)}<p class="lead">{p}</p>{/each}
    <div class="cta">
      {#if first?.lesson}<a class="btn primary" href={routeUrl(locale, first.lesson.id)} onclick={(ev) => open(ev, first)}>{tx.start} →</a>{/if}
      <a class="btn" href={DOCS_URL} target="_blank" rel="noopener">{tx.readDocs} ↗</a>
    </div>
  </section>

  <section>
    <h2>{tx.howTitle}</h2>
    <ol class="how">
      {#each tx.how as [name, desc], i (name)}
        <li><span class="how-num">{i + 1}</span><strong>{name}</strong><span>{desc}</span></li>
      {/each}
    </ol>
    <p class="dim small">{tx.howNote}</p>
  </section>

  <section>
    <h2>{tx.tocTitle}</h2>
    <p class="dim">{tx.tocSoon}</p>
    {#each plan as c (c.n)}
      <h3><span class="chap">{t('chapter')} {c.n}</span>{c.title[locale]}</h3>
      <ol class="toc">
        {#each c.entries as e (e.n)}
          <li>
            {#if e.lesson}
              <a class="card" href={routeUrl(locale, e.lesson.id)} onclick={(ev) => open(ev, e)}>
                <span class="num">{e.n}</span>
                <span class="body"><span class="title">{e.lesson.texts[locale].title}</span><span class="teaser">{typo(e.teaser[locale])}</span></span>
              </a>
            {:else}
              <div class="card soon" aria-disabled="true">
                <span class="num">{e.n}</span>
                <span class="body"><span class="title">{e.title[locale]}<em class="badge">{t('soon')}</em></span><span class="teaser">{typo(e.teaser[locale])}</span></span>
              </div>
            {/if}
          </li>
        {/each}
      </ol>
    {/each}
  </section>

  <section>
    <h2>{qx.homeTitle}</h2>
    <p class="dim">{qx.homeLead}</p>
    <p class="quiz-line"><a class={{ btn: true, primary: quizDue > 0 }} href={routeUrl(locale, QUIZ)} onclick={openQuiz}>{qx.homeOpen} →</a><span class={{ due: quizDue > 0 }}>{quizLine}</span></p>
  </section>

  <section>
    <h2>{t('lexiconTitle')}</h2>
    <p class="dim">{tx.lexLead}</p>
    <p><a class="btn" href={routeUrl(locale, LEXICON)} onclick={openLexicon}>{tx.lexLink} →</a></p>
  </section>

  <!-- Pied de page, rangé par nature de lien : le site, les sources, le reste. -->
  <footer>
    <div>
      <h4>{tx.footSite}</h4>
      <a href={REPO_URL}>{tx.footCode}</a>
      <a href="https://creativecommons.org/publicdomain/zero/1.0/">{tx.footLicense}</a>
    </div>
    <div>
      <h4>{tx.footSources}</h4>
      <a href={DOCS_URL}>{tx.readDocs}</a>
      <a href="https://pypi.org/project/usd-core/">usd-core (PyPI)</a>
    </div>
    <div>
      <h4>{tx.footElse}</h4>
      <a href={RAYTRACING_URL}>{tx.footRay}</a>
      <a href="https://victorpajot.com/">victorpajot.com</a>
    </div>
    <p class="dim small">{tx.footNote}</p>
  </footer>
</article>

<style>
  .home { max-width: 960px; width: 100%; margin: 0 auto; padding: 32px 20px 48px; }
  .kicker { color: var(--accent); font: 700 0.8rem/1 var(--font-display); letter-spacing: 0.12em; text-transform: uppercase; margin: 0 0 12px; }
  h1 { font-size: clamp(2rem, 5vw, 3rem); margin: 0 0 20px; }
  h2 { font-size: 1.4rem; margin: 40px 0 12px; }
  h3 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; font-size: 1.15rem; margin: 28px 0 0; }
  .chap { color: var(--accent); font: 700 0.75rem/1 var(--font-display); letter-spacing: 0.1em; text-transform: uppercase; }
  .lead { color: var(--text); font-size: 1.05rem; max-width: 68ch; margin: 0 0 12px; }
  .dim { color: var(--text-dim); }
  .small { font-size: 0.85rem; }
  .cta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
  .btn { display: inline-block; padding: 10px 18px; border-radius: var(--radius); border: 1px solid var(--border); background: var(--surface-2); color: var(--text); text-decoration: none; font-weight: 700; }
  .btn:hover { border-color: var(--accent); }
  .btn.primary { background: var(--accent); border-color: var(--accent); color: var(--encre); }
  .btn.primary:hover { filter: brightness(1.08); }
  .quiz-line { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; margin: 0; color: var(--text-dim); }
  .quiz-line .due { color: var(--text); font-weight: 600; }

  .how { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
  .how li { display: flex; flex-direction: column; gap: 6px; padding: 14px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); font-size: 0.9rem; color: var(--text-dim); }
  .how strong { color: var(--text); font-family: var(--font-display); font-size: 1rem; }
  .how-num { color: var(--accent); font: 700 0.8rem/1 var(--font-mono); }

  .toc { list-style: none; padding: 0; margin: 12px 0 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .card { display: flex; gap: 14px; height: 100%; padding: 14px 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); color: var(--text); text-decoration: none; }
  a.card:hover { border-color: var(--accent); background: var(--surface-2); }
  .card .num { font: 700 1.4rem/1.1 var(--font-display); color: var(--accent); min-width: 1.6em; }
  .card.soon { opacity: 0.5; }
  .card.soon .num { color: var(--text-dim); }
  .body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .title { font: 700 1.02rem/1.3 var(--font-display); }
  .teaser { color: var(--text-dim); font-size: 0.9rem; }
  .badge { margin-left: 8px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--border); font: 400 0.7rem/1.4 var(--font); font-style: normal; color: var(--text-dim); vertical-align: middle; white-space: nowrap; }

  footer { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 48px; padding-top: 24px; border-top: 1px solid var(--trait); font-size: 0.9rem; }
  footer div { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
  footer h4 { margin: 0 0 2px; color: var(--text-dim); font-size: 0.75rem; letter-spacing: 0.1em; text-transform: uppercase; }
  footer p { grid-column: 1 / -1; margin: 0; }

  @media (max-width: 800px) {
    .home { padding: 24px 16px 40px; }
    .how { grid-template-columns: repeat(2, 1fr); }
    .toc { grid-template-columns: 1fr; }
    footer { grid-template-columns: 1fr; }
  }
</style>

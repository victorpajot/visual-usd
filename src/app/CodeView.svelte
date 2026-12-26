<script lang="ts">
  /** Le script Python de la leçon, commentaires dans la langue courante. */
  import type { Locale } from '../lessons/types';
  import { uiText } from './i18n.svelte';
  import { codeBreaks } from './figures/codeBreaks';
  import { localizedSource, parsePython, type Line } from './python';
  import { typo } from './typo';

  let { source, file, locale, saved, files = {} }: { source: string; file: string; locale: Locale; /** Le texte de `shot.usda` une fois le script terminé. */ saved?: string; /** Les autres fichiers que le script laisse à côté (sublayers, assets), par nom. */ files?: Record<string, string> } = $props();
  const others = $derived(Object.entries(files));
  const blocks = $derived(parsePython(source, locale));
  const repoUrl = $derived(`https://github.com/victorpajot/visual-usd/blob/main/${file}`);
  let copied = $state(false);

  /** Les morceaux d'un texte de code entre lesquels une ligne trop longue peut se couper. */
  const pieces = (text: string) => codeBreaks(text).replaceAll('\u2060', '').split('\u200b');
  /** Le retrait, en caractères, de la suite d'une ligne coupée : sous le texte d'un commentaire, quatre de plus que la ligne pour du code. */
  function hang(line: Line): number {
    const text = line.map((t) => t.text).join('');
    const lead = text.length - text.trimStart().length;
    return lead + (text.trimStart().startsWith('#') ? 2 : 4);
  }

  async function copy() {
    await navigator.clipboard.writeText(localizedSource(source, locale));
    copied = true;
    setTimeout(() => (copied = false), 1500);
  }
</script>

<div class="code">
  <div class="bar">
    <span class="file">{file.split('/').at(-1)}</span>
    <a href={repoUrl} target="_blank" rel="noopener">{uiText(locale, 'sourceFile')}</a>
    <button onclick={copy}>{copied ? uiText(locale, 'copied') : uiText(locale, 'copy')}</button>
  </div>
  {#each blocks as b, n (n)}
    {#if b.kind === 'reprise'}
      <details class="reprise">
        <summary>{uiText(locale, 'reprise')} {b.step} · {b.lines.length} {uiText(locale, 'lines')}</summary>
        {@render lines(b.lines)}
      </details>
    {:else}
      {@render lines(b.lines)}
    {/if}
  {/each}
  {#if saved}
    <div class="saved">
      <span>{uiText(locale, others.length ? 'savedFiles' : 'savedFile')}</span>
      <a download="shot.usda" href={`data:text/plain;charset=utf-8,${encodeURIComponent(saved)}`}>shot.usda ↓</a>
      {#each others as [name, text] (name)}
        <a download={name.split('/').at(-1)} href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}>{name} ↓</a>
      {/each}
    </div>
  {/if}
</div>

{#snippet lines(ls: typeof blocks[number]['lines'])}
  <!-- Les commentaires sont de la prose : la typo française s'y applique à l'affichage (le bouton Copier copie la source brute). -->
  <pre>{#each ls as l, k (k)}<span class="l" style:--hang={hang(l)}>{#each l as t, m (m)}{#if t.kind === 'plain'}{#each pieces(t.text) as piece, j (j)}{#if j}<wbr />{/if}{piece}{/each}{:else}<span class={t.kind}>{t.kind === 'comment' ? typo(t.text) : t.text}</span>{/if}{/each}{'\n'}</span>{/each}</pre>
{/snippet}

<style>
  .code { background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }
  .bar { display: flex; align-items: center; gap: 12px; padding: 6px 10px; border-bottom: 1px solid var(--border); background: var(--surface-2); font-size: 0.8rem; }
  .file { font-family: var(--font-mono); color: var(--text-dim); flex: 1; }
  .saved { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; padding: 8px 12px; border-top: 1px solid var(--border); background: var(--surface-2); font-size: 0.85rem; color: var(--text-dim); }
  .saved span { flex: 1 1 200px; }
  .saved a { font-family: var(--font-mono); font-weight: 700; color: var(--ciel); border: 1px solid color-mix(in srgb, var(--ciel) 55%, transparent); border-radius: 6px; padding: 5px 12px; text-decoration: none; white-space: nowrap; }
  .bar button { background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 4px 10px; cursor: pointer; }
  pre { margin: 0; padding: 10px 14px; overflow-x: auto; font-family: var(--font-mono); font-size: 0.82rem; line-height: 1.55; tab-size: 4; font-variant-ligatures: none; }
  .l { display: block; }
  .reprise { border-block: 1px dashed var(--border); }
  .reprise summary { padding: 6px 14px; cursor: pointer; color: var(--text-dim); font-size: 0.8rem; list-style-position: inside; }
  .reprise pre { opacity: 0.75; }
  .comment { color: var(--or); }
  .string { color: #b5e08c; }
  .number { color: var(--ciel); }
  .keyword { color: #d6a5ff; }
  .builtin { color: var(--ciel); }
  .def { color: var(--texte); font-weight: 700; }
  @media (max-width: 800px) {
    /* Sur téléphone, les lignes longues (surtout les commentaires) passent à la ligne au lieu de défiler. */
    pre { font-size: 0.74rem; padding: 8px 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
    /* Une ligne coupée se lit comme une seule instruction : sa suite est en retrait. */
    .l { padding-left: calc(var(--hang) * 1ch); text-indent: calc(var(--hang) * -1ch); }
  }
</style>

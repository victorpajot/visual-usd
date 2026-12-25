<script lang="ts">
  /**
   * Texte de leçon : paragraphes séparés par une ligne vide, `code` entre accents graves, **gras**,
   * liens [texte](https://…), et les jetons de couleur {{or:prim}}, {{ciel:layer}}, {{turquoise:stage}},
   * {{vert:chemin}}, {{violet:type}}… (le code couleur des notions, le même que dans les schémas).
   * {{terme:…}} : le mot que la leçon introduit, surligné.
   * {{note:…}} : une précision cachée derrière un astérisque cliquable, pour alléger la lecture.
   * `inline` : des <span> au lieu de <p>, pour un texte d'un seul paragraphe (légende, étiquette).
   */
  import { typo } from './typo';
  import { COLORS } from './proseText';
  import { lessonUi } from './ui.svelte';

  let { text, inline = false }: { text: string; inline?: boolean } = $props();
  type Part =
    | { kind: 'text' | 'code' | 'term'; text: string }
    | { kind: 'strong'; parts: Part[] }
    | { kind: 'color'; color: string; text: string }
    | { kind: 'note'; id: number; parts: Part[] }
    | { kind: 'link'; text: string; href: string };
  const INLINE = new RegExp(
    '`([^`]+)`|\\[([^\\]]+)\\]\\(((?:https:\\/\\/|\\/)[^)\\s]+)\\)|\\*\\*((?:[^*]|\\*(?!\\*))+)\\*\\*|\\{\\{(' + COLORS.join('|') + '):([^}]+)\\}\\}|\\{\\{note:((?:[^}]|\\}(?!\\}))+)\\}\\}|\\{\\{terme:([^}]+)\\}\\}',
    'g',
  );

  let openNotes = $state<Record<number, boolean>>({});
  let noteCount = 0;

  /** Un lien vers une page du site reste dans l'app : le routeur relit l'adresse. */
  function follow(event: MouseEvent, href: string) {
    event.preventDefault();
    history.pushState(null, '', href);
    lessonUi.tab = 'concept';
    dispatchEvent(new PopStateEvent('popstate'));
    scrollTo(0, 0);
  }

  function parse(p: string): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of p.matchAll(INLINE)) {
      if (m.index > last) out.push({ kind: 'text', text: typo(p.slice(last, m.index)) });
      if (m[1] !== undefined) out.push({ kind: 'code', text: m[1] });
      else if (m[2] !== undefined) out.push({ kind: 'link', text: typo(m[2]), href: m[3] });
      else if (m[4] !== undefined) out.push({ kind: 'strong', parts: parse(m[4]) });
      else if (m[5] !== undefined) out.push({ kind: 'color', color: m[5], text: typo(m[6]) });
      else if (m[7] !== undefined) out.push({ kind: 'note', id: noteCount++, parts: parse(m[7]) });
      else out.push({ kind: 'term', text: typo(m[8]) });
      last = m.index + m[0].length;
    }
    if (last < p.length) out.push({ kind: 'text', text: typo(p.slice(last)) });
    return out;
  }
  const paragraphs = $derived.by(() => {
    noteCount = 0;
    return text.split(/\n\s*\n/).map(parse);
  });
  const toggle = (id: number) => (openNotes[id] = !openNotes[id]);
</script>

{#snippet run(parts: Part[])}
  {#each parts as part, k (k)}{#if part.kind === 'code'}<code>{part.text}</code>{:else if part.kind === 'strong'}<strong>{@render run(part.parts)}</strong>{:else if part.kind === 'color'}<span class="k {part.color}">{part.text}</span>{:else if part.kind === 'note'}<span class="note"><span class="note-mark" role="button" tabindex="0" aria-label="Note" aria-expanded={!!openNotes[part.id]} onclick={() => toggle(part.id)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(part.id); } }}>*</span>{#if openNotes[part.id]}<span class="note-text">{@render run(part.parts)}</span>{/if}</span>{:else if part.kind === 'term'}<span class="term">{part.text}</span>{:else if part.kind === 'link'}{#if part.href.startsWith('/')}<a href={part.href} onclick={(e) => follow(e, part.href)}>{part.text}</a>{:else}<a href={part.href} target="_blank" rel="noopener">{part.text}</a>{/if}{:else}{part.text}{/if}{/each}
{/snippet}

{#each paragraphs as parts, n (n)}
  {#if inline}<span>{@render run(parts)}</span>{:else}<p>{@render run(parts)}</p>{/if}
{/each}

<style>
  p { margin: 0 0 0.8em; line-height: 1.6; }
  strong { color: var(--text); }
  .k { font-weight: 600; }
  /* Le mot que la leçon introduit : surligné, puisque les couleurs désignent les notions. */
  .term { font-weight: 600; color: var(--text); background: color-mix(in srgb, var(--or) 18%, transparent); border-radius: 4px; padding: 0 4px; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
  .k.or { color: var(--or); }
  .k.ciel { color: var(--ciel); }
  .k.turquoise { color: var(--turquoise); }
  .k.vert { color: var(--vert); }
  .k.violet { color: var(--violet); }
  .k.orange { color: var(--orange); }
  .k.rose { color: var(--rose); }
  .k.rouge { color: var(--rouge); }
  .k.lime { color: var(--lime); }
  code { font-family: var(--font-mono); font-size: 0.88em; background: var(--surface-2); padding: 1px 5px; border-radius: 4px; color: var(--text); overflow-wrap: anywhere; }
  .note-mark { display: inline; padding: 0 2px 0 1px; cursor: pointer; user-select: none; color: var(--or); font: 700 1.05em/1 var(--font-display); vertical-align: super; }
  .note-mark:hover, .note-mark[aria-expanded='true'] { color: var(--text); }
  .note-text { color: var(--text-dim); font-size: 0.92em; font-style: italic; margin-left: 2px; }
  .note-text::before { content: '('; }
  .note-text::after { content: ')'; }
</style>

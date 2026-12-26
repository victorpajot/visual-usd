<script lang="ts">
  /**
   * L'arbre d'héritage des schémas (src/engine/schemas.ts) : une ligne par classe, ses enfants en retrait,
   * et les attributs que chaque étage apporte. Un type concret (qu'on écrit après `def`) a un bord plein,
   * une classe de base un bord en pointillé. Les classes des leçons à venir restent repliées.
   *
   * Couleurs des notions : schéma = violet, attribut = orange.
   */
  import { SCHEMA_CLASSES, schemaAncestors, type SchemaClass } from '../../engine/schemas';
  import type { Locale } from '../../lessons/types';

  let {
    locale,
    lineage,
    asked,
    onask,
    attributes = true,
    answers,
  }: {
    locale: Locale;
    /** Le type dont la lignée est allumée : lui-même et ses ancêtres. */
    lineage?: string;
    /** La classe choisie. Avec `onask`, les classes se touchent. */
    asked?: string;
    onask?: (name: string) => void;
    /** Montre les attributs que chaque étage apporte. */
    attributes?: boolean;
    /** Une réponse à côté de certaines classes : ce que rend `IsA` pour le prim choisi. */
    answers?: Record<string, boolean>;
  } = $props();

  /** Les classes des leçons à venir (caméra, mesh, lights, material) : repliées au départ. */
  let more = $state(false);
  type Row = { c: SchemaClass; guides: boolean[]; last: boolean; depth: number };
  const rows = $derived.by(() => {
    const shown = SCHEMA_CLASSES.filter((c) => more || !c.later);
    const out: Row[] = [];
    const visit = (parent: string | undefined, depth: number, guides: boolean[]) => {
      const children = shown.filter((c) => c.parent === parent);
      children.forEach((c, k) => {
        const last = k === children.length - 1;
        out.push({ c, guides, last, depth });
        visit(c.name, depth + 1, [...guides, !last]);
      });
    };
    visit(undefined, 0, []);
    return out;
  });
  const lit = $derived(new Set(lineage ? schemaAncestors(lineage) : []));

  const L = {
    fr: { concrete: 'type : s\'écrit après `def`', base: 'classe de base', later: 'plus tard', more: 'Voir aussi caméra, mesh, lights, material', less: 'Masquer les types des leçons suivantes', yes: 'True', no: 'False' },
    en: { concrete: 'type: written after `def`', base: 'base class', later: 'later', more: 'Also show camera, mesh, lights, material', less: 'Hide the types of later lessons', yes: 'True', no: 'False' },
  };
  const l = $derived(L[locale]);
</script>

{#snippet chip(c: SchemaClass)}
  <span class={['klass', { concrete: c.concrete, lit: lit.has(c.name), later: c.later, asked: asked === c.name }]}><span class="mod">{c.module}.</span>{c.python ?? c.name}</span>
{/snippet}

<div class="schemas">
  <ul>
    {#each rows as r (r.c.name)}
      <li class="row">
        {#each r.guides.slice(1) as g, k (k)}<span class={['guide', { on: g }]}></span>{/each}
        {#if r.depth > 0}<span class={['elbow', { last: r.last }]}></span>{/if}
        <span class="cell">
          {#if onask}
            <button class="pick" onclick={() => onask(r.c.name)} aria-pressed={asked === r.c.name}>{@render chip(r.c)}</button>
          {:else}
            {@render chip(r.c)}
          {/if}
          {#if answers && r.c.name in answers}<span class={['answer', { yes: answers[r.c.name] }]}>{answers[r.c.name] ? l.yes : l.no}</span>{/if}
          {#if r.c.later}<span class="soon">{l.later}</span>{/if}
          {#if attributes && r.c.attributes.length}<span class="brings">{#each r.c.attributes as a (a.name)}<span>{a.name}</span>{/each}</span>{/if}
        </span>
      </li>
    {/each}
  </ul>
  <div class="foot">
    <span class="legend"><span class="klass concrete">Cube</span>{l.concrete.replaceAll('`', '')}</span>
    <span class="legend"><span class="klass">Gprim</span>{l.base}</span>
    <button class="more" onclick={() => (more = !more)} aria-expanded={more}>{more ? l.less : l.more}</button>
  </div>
</div>

<style>
  .schemas { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 8px 12px; min-width: 0; font-size: 0.88rem; }
  ul { list-style: none; margin: 0; padding: 0; }
  .row { display: flex; align-items: stretch; min-height: 34px; }
  .guide, .elbow { flex: none; width: 16px; position: relative; }
  .guide.on::before, .elbow::before { content: ''; position: absolute; left: 7px; top: 0; bottom: 0; border-left: 1.5px solid var(--trait); }
  .elbow.last::before { bottom: 50%; }
  .elbow::after { content: ''; position: absolute; left: 7px; right: 2px; top: 50%; border-top: 1.5px solid var(--trait); }
  .cell { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; flex: 1; min-width: 0; padding: 3px 0; }
  .klass { display: inline-block; padding: 2px 8px; border: 1px dashed color-mix(in srgb, var(--violet) 55%, transparent); border-radius: 8px; color: var(--violet); font: 600 0.84rem var(--font-mono); white-space: nowrap; }
  .klass.concrete { border-style: solid; border-color: var(--violet); }
  .klass.lit { background: color-mix(in srgb, var(--violet) 22%, transparent); }
  .klass.later { opacity: 0.55; }
  .klass.asked { outline: 2px solid var(--violet); outline-offset: 1px; }
  .mod { color: var(--text-dim); font-weight: 500; font-size: 0.74rem; }
  .pick { padding: 4px 0; margin: -4px 0; border: 0; background: none; cursor: pointer; }
  .brings { display: inline-flex; flex-wrap: wrap; gap: 0 8px; color: var(--orange); font: 500 0.78rem var(--font-mono); }
  .soon { color: var(--text-dim); font-size: 0.74rem; }
  .answer { padding: 1px 7px; border-radius: 999px; border: 1px solid currentColor; color: var(--text-dim); font: 600 0.74rem var(--font-mono); }
  .answer.yes { color: var(--rose); }
  .foot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--trait); color: var(--text-dim); font-size: 0.78rem; }
  .legend { display: inline-flex; align-items: center; gap: 6px; }
  .legend .klass { font-size: 0.74rem; padding: 1px 6px; }
  .more { margin-left: auto; min-height: 32px; padding: 2px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text); font-size: 0.78rem; cursor: pointer; }
  @media (max-width: 700px) {
    .guide, .elbow { width: 12px; }
    .guide.on::before, .elbow::before, .elbow::after { left: 5px; }
    .more { margin-left: 0; }
  }
</style>

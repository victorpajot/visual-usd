<script lang="ts">
  /**
   * Les attributs d'un prim, présentés comme le Scene Graph Details de Solaris : une ligne par attribut.
   * Chaque ligne se lit comme dans le fichier : type de valeur, nom, valeur.
   *
   * Couleurs des notions : attribut = orange, type de valeur = lime, valeur = rose, schéma = violet,
   * fichier = ciel.
   */
  import { getAttribute, getAttributes, type AttributeView } from '../../engine/attributes';
  import type { Prim } from '../../engine/stage';
  import { baseType, colorToHex, hexToColor, isArrayType, pythonText, type Interpolation, type Value } from '../../engine/values';
  import type { Locale } from '../../lessons/types';
  import { attributeDoc } from '../../lessons/attributeDocs';
  import { uiText, type UiKey } from '../i18n.svelte';
  import Prose from '../Prose.svelte';

  let {
    prim,
    locale,
    names,
    header = true,
    legend = false,
    showType = true,
    showValue = true,
    showSource = false,
    sources = false,
    highlight,
    editable,
    time,
    interpolation,
    editLayer,
    onset,
    onclear,
  }: {
    prim: Prim;
    locale: Locale;
    /** Les attributs à montrer, dans cet ordre ; par défaut, tous ceux du prim. Un nom que le prim n'a pas donne une ligne en pointillé. */
    names?: string[];
    /** Rappelle le prim en tête : son nom et son type. */
    header?: boolean;
    /** Une ligne de légende : type de valeur, attribut, valeur. */
    legend?: boolean;
    showType?: boolean;
    showValue?: boolean;
    /** Une étiquette par valeur : écrite dans le fichier (sur un stage de plusieurs layers, le nom du layer d'où elle vient), ou fallback du schéma. */
    showSource?: boolean;
    /** Trois cases par attribut : le fallback du schéma, ce que le fichier écrit, la valeur lue. */
    sources?: boolean;
    /** Le nom de l'attribut mis en avant. */
    highlight?: string;
    /** Les attributs dont la valeur se change ici (avec `onset`), dans l'ordre où ils s'affichent : nombre, token annoncé par le schéma, couleur. */
    editable?: string[];
    /** Le time code de la lecture, comme `attribut.Get(time)` ; sans lui, la valeur hors animation. */
    time?: number;
    interpolation?: Interpolation;
    /** Sur un stage de plusieurs layers : le nom du layer où `Set` et `Clear` écrivent. `Clear()` n'est proposé que si ce layer écrit l'attribut. */
    editLayer?: string;
    /** Comme `attribut.Set(valeur)`. */
    onset?: (name: string, value: Value) => void;
    /** Comme `attribut.Clear()` : retire la valeur du fichier. */
    onclear?: (name: string) => void;
  } = $props();

  const t = (k: UiKey) => uiText(locale, k);
  /** L'attribut dont l'explication est ouverte : un appui sur son nom l'ouvre, un second la referme. */
  let explained = $state<string | undefined>(undefined);
  type Row = { name: string; view?: AttributeView };
  const rows = $derived.by<Row[]>(() => {
    if (names) return names.map((name) => ({ name, view: getAttribute(prim, name, time, interpolation) }));
    const all = getAttributes(prim, time, interpolation).map((view) => ({ name: view.name, view }));
    // Les attributs qui se changent ici passent en tête, près de la vue 3D ; les autres suivent, par ordre alphabétique.
    const order = (r: { name: string }) => editable?.indexOf(r.name) ?? 0;
    // Puis ceux qui portent des time samples, quand le tableau lit à un time code.
    const still = (r: { view: AttributeView }) => (time !== undefined && r.view.timeSamples.length ? 0 : 1);
    return [...all.filter((r) => editor(r.view)).sort((a, b) => order(a) - order(b)), ...all.filter((r) => !editor(r.view)).sort((a, b) => still(a) - still(b))];
  });
  const SOURCE_KEYS = { samples: 'srcSamples', authored: 'srcAuthored', fallback: 'srcFallback', none: 'srcNone' } as const;

  /** La couleur à montrer à côté d'une valeur `color3f[]` : son premier élément. */
  /** Les couleurs d'un tableau de plusieurs couleurs (jusqu'à huit) ; `undefined` pour une seule couleur ou aucune. */
  function colorList(view: AttributeView): number[][] | undefined {
    const value = view.value;
    if (!view.typeName.startsWith('color3') || !Array.isArray(value) || value.length < 2 || value.length > 8) return undefined;
    return value.every((c) => Array.isArray(c) && c.length === 3 && c.every((x) => typeof x === 'number')) ? (value as number[][]) : undefined;
  }

  function swatch(view: AttributeView, value: Value | null | undefined): string | undefined {
    if (!view.typeName.startsWith('color3') || !Array.isArray(value)) return undefined;
    const c = Array.isArray(value[0]) ? value[0] : value;
    if (c.length !== 3 || c.some((x) => typeof x !== 'number')) return undefined;
    return colorToHex(c as number[]);
  }

  /** Comment la valeur d'un attribut se change ici ; `undefined` s'il reste en lecture seule. */
  function editor(view: AttributeView): 'number' | 'token' | 'color' | undefined {
    if (!onset || !editable?.includes(view.name)) return undefined;
    const base = baseType(view.typeName);
    if (!isArrayType(view.typeName) && (base === 'double' || base === 'float')) return 'number';
    if (view.typeName === 'token' && view.allowedTokens) return 'token';
    if (view.typeName === 'color3f[]' || view.typeName === 'color3f') return 'color';
    return undefined;
  }
  // Des pas d'une demi-unité, entre des bornes qui gardent la forme visible et dans le cadre.
  const STEP = 0.5;
  const MIN = 0.5;
  const MAX = 5;
  const step = (view: AttributeView, direction: number) => onset?.(view.name, Math.min(MAX, Math.max(MIN, Number(view.value ?? 0) + direction * STEP)));
</script>

{#snippet valueText(view: AttributeView, value: Value | null)}
  {#if swatch(view, value)}<span class="swatch" style:background={swatch(view, value)}></span>{/if}{pythonText(view.typeName, value)}
{/snippet}

<div class="attrs">
  {#if header}
    <div class="head"><span class="dot" aria-hidden="true"></span><span class="pname">{prim.name}</span>{#if prim.typeName}<span class="ptype">{prim.typeName}</span>{/if}</div>
  {/if}
  {#if legend}
    <div class="legend">{#if showType}<span class="vtype">{t('legendType')}</span>{/if}<span class="aname">{t('legendName')}</span>{#if showValue}<span class="val">{t('legendValue')}</span>{/if}</div>
  {/if}
  <ul>
    {#each rows as r (r.name)}
      <li class={['row', { hl: highlight === r.name, missing: !r.view, wide: sources }]}>
        <span class="decl">{#if showType && r.view}<span class="vtype">{r.view.typeName}</span>{/if}{#if r.view && attributeDoc(r.name)}<button class="aname" aria-expanded={explained === r.name} onclick={() => (explained = explained === r.name ? undefined : r.name)}>{r.name}</button>{:else}<span class="aname">{r.name}</span>{/if}</span>
        {#if !r.view}
          <span class="none">{t('attrMissing')}</span>
        {:else if sources}
          <span class="cells">
            <span class={['cell schema', { lost: r.view.authored && r.view.fallback !== undefined, empty: r.view.fallback === undefined }]}>
              <small>{t('colFallback')}</small>
              <b>{#if r.view.fallback !== undefined}{@render valueText(r.view, r.view.fallback)}{:else}{t('nothing')}{/if}</b>
            </span>
            <span class={['cell file', { empty: !r.view.authored }]}>
              <small>{t('colFile')}</small>
              <b>{#if r.view.authored}{@render valueText(r.view, r.view.value)}{:else}{t('nothing')}{/if}</b>
            </span>
            <span class={['cell read', { empty: r.view.value === null }]}>
              <small>{t('colRead')}</small>
              <b>{@render valueText(r.view, r.view.value)}</b>
            </span>
          </span>
        {:else if showValue}
          <span class="right">
            {#if editor(r.view) === 'number'}
              <span class="stepper">
                <button onclick={() => step(r.view!, -1)} disabled={Number(r.view.value) <= MIN} aria-label={`${r.name} − ${STEP}`}>−</button>
                <output class="val">{pythonText(r.view.typeName, r.view.value)}</output>
                <button onclick={() => step(r.view!, 1)} disabled={Number(r.view.value) >= MAX} aria-label={`${r.name} + ${STEP}`}>+</button>
              </span>
            {:else if editor(r.view) === 'token'}
              <select class="val" aria-label={r.name} value={r.view.value} onchange={(e) => onset?.(r.name, e.currentTarget.value)}>
                {#each r.view.allowedTokens ?? [] as token (token)}<option value={token}>{token}</option>{/each}
              </select>
            {:else if editor(r.view) === 'color'}
              {#if colorList(r.view)}
                <!-- Un primvar à plusieurs valeurs (une par face, par point…) : une pastille par valeur, leur nombre ne change pas. -->
                <span class="colors">
                  {#each colorList(r.view) ?? [] as c, k (k)}
                    <input type="color" aria-label={`${r.name}[${k}]`} value={colorToHex(c)} oninput={(e) => onset?.(r.name, (colorList(r.view!) ?? []).map((old, i) => (i === k ? hexToColor(e.currentTarget.value) : old)))} />
                  {/each}
                </span>
              {:else}
                <label class="color">
                  <input type="color" aria-label={r.name} value={swatch(r.view, r.view.value) ?? '#a9acc8'} oninput={(e) => onset?.(r.name, isArrayType(r.view!.typeName) ? [hexToColor(e.currentTarget.value)] : hexToColor(e.currentTarget.value))} />
                  <span class={['val', { empty: r.view.value === null }]}>{pythonText(r.view.typeName, r.view.value)}</span>
                </label>
              {/if}
            {:else}
              <span class={['val', { empty: r.view.value === null }]}>{@render valueText(r.view, r.view.value)}</span>
            {/if}
            {#if showSource}<span class={['src', r.view.source]}>{r.view.layer ?? t(SOURCE_KEYS[r.view.source])}</span>{/if}
            {#if editor(r.view) && onclear && r.view.authored && (!editLayer || r.view.stack?.includes(editLayer))}<button class="clear" onclick={() => onclear?.(r.name)} title={t('clearValue')} aria-label={`${r.name} : ${t('clearValue')}`}>Clear()</button>{/if}
          </span>
        {/if}
        {#if explained === r.name && r.view}<span class="doc"><Prose text={attributeDoc(r.name)![locale]} inline /></span>{/if}
      </li>
    {/each}
    {#if !rows.length}<li class="row none">{t('noAttribute')}</li>{/if}
  </ul>
</div>

<style>
  .attrs { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 8px 12px; min-width: 0; font-size: 0.9rem; }
  .head { display: flex; align-items: center; gap: 8px; padding: 2px 0 8px; border-bottom: 1px solid var(--trait); }
  .dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--or); }
  .pname { font: 700 1rem var(--font-display); color: var(--or); }
  .ptype { padding: 1px 7px; border: 1px solid color-mix(in srgb, var(--violet) 55%, transparent); border-radius: 999px; color: var(--violet); font: 500 0.78rem var(--font-mono); }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 12px; padding: 8px 0 2px; font-size: 0.78rem; font-weight: 600; }
  .legend .val { margin-left: auto; }
  ul { list-style: none; margin: 0; padding: 0; }
  .row { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 12px; padding: 7px 6px; margin: 0 -6px; border-top: 1px solid var(--trait); border-radius: 6px; font-family: var(--font-mono); }
  .row:first-child { border-top: 0; }
  .decl { display: inline-flex; flex-wrap: wrap; gap: 0 8px; min-width: 0; }
  .vtype { color: var(--lime); }
  .aname { color: var(--orange); font-weight: 600; overflow-wrap: anywhere; }
  /* Un nom d'attribut se touche : son explication s'ouvre sous la ligne. */
  button.aname { padding: 7px 0; margin: -7px 0; border: 0; background: none; font: inherit; font-weight: 600; text-align: left; cursor: pointer; text-decoration: underline dotted color-mix(in srgb, var(--orange) 60%, transparent); text-underline-offset: 4px; }
  button.aname[aria-expanded='true'] { text-decoration-style: solid; }
  .doc { flex-basis: 100%; padding: 6px 10px; border-left: 2px solid var(--orange); background: color-mix(in srgb, var(--orange) 7%, transparent); border-radius: 0 6px 6px 0; color: var(--sourd); font: 400 0.88rem/1.5 var(--font); }
  .right { display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 2px 8px; margin-left: auto; min-width: 0; }
  .val { color: var(--rose); font-weight: 600; overflow-wrap: anywhere; text-align: right; }
  .val.empty { color: var(--text-dim); font-weight: 500; }
  .swatch { display: inline-block; width: 0.8em; height: 0.8em; margin-right: 6px; border-radius: 3px; border: 1px solid var(--trait); vertical-align: -1px; }
  .src { padding: 1px 7px; border-radius: 999px; border: 1px solid currentColor; font: 600 0.72rem var(--font); white-space: nowrap; }
  .src.authored, .src.samples { color: var(--ciel); }
  .src.fallback { color: var(--violet); }
  .src.none { color: var(--text-dim); border-style: dashed; }
  /* Les valeurs qui se changent ici. */
  .stepper { display: inline-flex; align-items: center; gap: 2px; }
  .stepper button { width: 36px; height: 36px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text); font: 700 1.1rem var(--font-mono); cursor: pointer; }
  .stepper button:disabled { opacity: 0.35; cursor: default; }
  .stepper output { min-width: 3.2em; text-align: center; }
  select.val { min-height: 36px; padding: 2px 6px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); font: 600 0.9rem var(--font-mono); text-align: left; }
  .color { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
  .colors { display: inline-flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; }
  .colors input { width: 36px; height: 36px; padding: 2px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); cursor: pointer; }
  .color input { width: 40px; height: 36px; padding: 2px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); cursor: pointer; }
  .clear { min-height: 32px; padding: 2px 8px; border: 1px solid var(--border); border-radius: 8px; background: none; color: var(--text-dim); font: 600 0.78rem var(--font-mono); cursor: pointer; }
  .clear:hover { color: var(--text); border-color: var(--text-dim); }
  .hl { background: color-mix(in srgb, var(--orange) 12%, transparent); outline: 1px solid color-mix(in srgb, var(--orange) 55%, transparent); }
  .missing { outline: 1px dashed var(--trait); }
  .missing .aname { opacity: 0.55; }
  .none { color: var(--text-dim); font: 500 0.85rem var(--font); }

  /* D'où vient la valeur : trois cases sous le nom de l'attribut. */
  .row.wide { flex-direction: column; align-items: stretch; gap: 6px; }
  .cells { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .cell { display: flex; flex-direction: column; gap: 2px; padding: 5px 7px; border: 1px solid var(--trait); border-radius: 6px; min-width: 0; }
  .cell small { font: 600 0.68rem/1.2 var(--font); }
  .cell b { font-weight: 600; overflow-wrap: anywhere; color: var(--text); }
  .cell.schema small { color: var(--violet); }
  .cell.file small { color: var(--ciel); }
  .cell.read small { color: var(--rose); }
  .cell.schema { border-color: color-mix(in srgb, var(--violet) 45%, transparent); }
  .cell.file { border-color: color-mix(in srgb, var(--ciel) 45%, transparent); }
  .cell.read { border-color: color-mix(in srgb, var(--rose) 55%, transparent); background: color-mix(in srgb, var(--rose) 9%, transparent); }
  .cell.read b { color: var(--rose); }
  /* Le fallback que la valeur écrite remplace, et les cases vides. */
  .cell.lost b { text-decoration: line-through; color: var(--text-dim); font-weight: 500; }
  .cell.empty { border-style: dashed; }
  .cell.empty b { color: var(--text-dim); font: 500 0.85rem var(--font); }
  /* Sur téléphone, une case par ligne : son nom à gauche, sa valeur à droite. */
  @media (max-width: 700px) {
    .cells { grid-template-columns: 1fr; gap: 4px; }
    .cell { flex-direction: row; align-items: baseline; justify-content: space-between; gap: 10px; }
    .cell small { font-size: 0.74rem; }
    .cell b { text-align: right; }
  }
</style>

<script lang="ts">
  /**
   * Les transformations du prim choisi : ses xformOps dans l'ordre de `xformOpOrder`, puis ceux que la liste
   * ne cite pas. Tout se change ici : les valeurs, la place d'un op dans la liste, sa présence dans la
   * liste. La dernière ligne donne la position du prim dans le monde, ancêtres compris.
   */
  import type { Prim, Stage } from '../../engine/stage';
  import type { Value } from '../../engine/values';
  import { addOpName, computeLocalToWorldTransform, extractTranslation, getXformOpOrder, getXformOps, ORDER, XFORM_OPS, type EditableOpType, type Vec3, type XformOp } from '../../engine/xform';
  import type { Locale } from '../../lessons/types';
  import { uiText, type UiKey } from '../i18n.svelte';
  import { num, vecText } from '../figures/frontView';

  let {
    stage,
    prim,
    locale,
    onset,
    onadd,
  }: {
    stage: Stage;
    prim: Prim;
    locale: Locale;
    /** Comme `prim.GetAttribute(name).Set(value)`, pour la valeur d'un op ou pour `xformOpOrder`. */
    onset: (name: string, value: Value) => void;
    /** Comme `UsdGeom.Xformable(prim).AddTranslateOp()` et ses voisins. */
    onadd: (type: EditableOpType) => void;
  } = $props();
  const t = (k: UiKey) => uiText(locale, k);
  const ops = $derived(getXformOps(prim));
  const order = $derived(getXformOpOrder(prim));
  const missing = $derived((Object.keys(XFORM_OPS) as EditableOpType[]).filter((type) => !ops.some((op) => op.type === type)));
  const position = $derived(extractTranslation(computeLocalToWorldTransform(stage, prim)));

  // Des pas d'une unité, de 45 degrés pour une rotation, entre des bornes qui gardent le prim dans le cadre.
  const RANGE: Record<EditableOpType, { step: number; min: number; max: number }> = {
    translate: { step: 1, min: -6, max: 6 },
    rotateXYZ: { step: 45, min: -180, max: 180 },
    scale: { step: 1, min: 1, max: 4 },
  };
  const AXES = ['x', 'y', 'z'];
  /** Les bornes d'un op qui se change ici ; `undefined` pour les autres types d'ops, montrés en lecture seule. */
  const rangeOf = (op: XformOp) => (op.type in RANGE ? RANGE[op.type as EditableOpType] : undefined);
  function setAxis(op: XformOp, axis: number, value: number) {
    const next = [...op.value] as Vec3;
    next[axis] = value;
    onset(op.name, next);
  }
  function toggle(op: XformOp) {
    onset(ORDER, op.ordered ? order.filter((name) => name !== op.name) : [...order, op.name]);
  }
  function move(op: XformOp, by: number) {
    const k = order.indexOf(op.name);
    const next = [...order];
    [next[k], next[k + by]] = [next[k + by], next[k]];
    onset(ORDER, next);
  }
</script>

{#snippet axes(op: XformOp, range: { step: number; min: number; max: number })}
  <div class="xyz">
    {#each AXES as axis, a (axis)}
      <span class="axis">
        <span class="read"><span class="letter">{axis}</span><output class="val" aria-label={`${op.name} ${axis}`}>{num(op.value[a])}</output></span>
        <span class="steps">
          <button onclick={() => setAxis(op, a, Math.max(range.min, op.value[a] - range.step))} disabled={op.value[a] <= range.min} aria-label={`${op.name} ${axis} − ${range.step}`}>−</button>
          <button onclick={() => setAxis(op, a, Math.min(range.max, op.value[a] + range.step))} disabled={op.value[a] >= range.max} aria-label={`${op.name} ${axis} + ${range.step}`}>+</button>
        </span>
      </span>
    {/each}
  </div>
{/snippet}

<div class="xf">
  <ol>
    {#each ops as op, k (op.name)}
      <li class={{ out: !op.ordered }}>
        <div class="head">
          <label class="in" title={t('xformListed')}>
            <input type="checkbox" checked={op.ordered} onchange={() => toggle(op)} aria-label={`${op.name} ${t('xformListed')}`} />
            <span class="rank">{op.ordered ? k + 1 : '–'}</span>
          </label>
          <span class="aname">{op.name}</span>
          <span class="move">
            <button onclick={() => move(op, -1)} disabled={!op.ordered || k === 0} aria-label={`${op.name} : ${t('xformEarlier')}`}>↑</button>
            <button onclick={() => move(op, 1)} disabled={!op.ordered || k >= order.length - 1} aria-label={`${op.name} : ${t('xformLater')}`}>↓</button>
          </span>
        </div>
        {#if rangeOf(op)}
          {@render axes(op, rangeOf(op)!)}
        {:else}
          <output class="val">{op.text}</output>
        {/if}
        {#if !op.ordered}<p class="why">{t('xformUnlisted')}</p>{/if}
      </li>
    {/each}
    {#if !ops.length}<li class="none">{t('xformNone')}</li>{/if}
  </ol>
  {#if missing.length}
    <div class="add">
      <span>{t('xformAdd')}{t('colon')}</span>
      {#each missing as type (type)}<button onclick={() => onadd(type)}>{addOpName(type)}()</button>{/each}
    </div>
  {/if}
  <div class="world">
    <span>{t('xformWorld')}</span>
    <code>ComputeLocalToWorldTransform(time)</code>
    <code>.ExtractTranslation()</code>
    <output class="val">{vecText(position)}</output>
  </div>
</div>

<style>
  .xf { display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 4px 12px; min-width: 0; }
  ol { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-direction: column; gap: 6px; padding: 10px 0; border-top: 1px solid var(--trait); }
  li:first-child { border-top: 0; }
  .head { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .in { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; cursor: pointer; }
  .in input { width: 20px; height: 20px; accent-color: var(--orange); }
  .rank { display: inline-grid; place-items: center; width: 1.6em; height: 1.6em; border-radius: 50%; border: 1px solid var(--orange); color: var(--orange); font: 700 0.8rem var(--font-mono); }
  .aname { color: var(--orange); font: 600 0.9rem var(--font-mono); overflow-wrap: anywhere; }
  .move { display: inline-flex; gap: 4px; margin-left: auto; }
  .move button, .steps button { width: 36px; height: 36px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text); font: 700 1rem var(--font-mono); cursor: pointer; }
  .move button:disabled, .steps button:disabled { opacity: 0.3; cursor: default; }
  /* Une colonne par axe : la valeur, et ses deux boutons dessous. Les trois tiennent sur un téléphone. */
  .xyz { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .axis { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; }
  .read { display: inline-flex; align-items: baseline; gap: 8px; }
  .steps { display: inline-flex; gap: 4px; }
  .letter { color: var(--text-dim); font: 600 0.85rem var(--font-mono); }
  .out .rank { border-style: dashed; border-color: var(--text-dim); color: var(--text-dim); }
  .out .aname { opacity: 0.55; }
  .why { margin: 0; color: var(--text-dim); font-size: 0.82rem; }
  .none { color: var(--text-dim); font-size: 0.88rem; }
  .add { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; padding: 10px 0; border-top: 1px solid var(--trait); color: var(--text-dim); font-size: 0.85rem; }
  .add button { min-height: 36px; padding: 4px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text); font: 600 0.82rem var(--font-mono); cursor: pointer; }
  .add button:hover { border-color: var(--orange); }
  .world { display: flex; flex-direction: column; gap: 2px; padding: 10px 0; border-top: 1px solid var(--trait); }
  .world span { color: var(--text-dim); font-size: 0.85rem; }
  .world code { background: none; padding: 0; color: var(--text); font: 600 0.8rem/1.4 var(--font-mono); overflow-wrap: anywhere; }
  .val { color: var(--rose); font: 600 0.95rem var(--font-mono); }
  /* Sur un écran large, les ops se lisent côte à côte, dans l'ordre de la liste. */
  @media (min-width: 801px) {
    ol { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 20px; }
    li { border-top: 0; }
    .add { border-top: 1px solid var(--trait); }
  }
</style>

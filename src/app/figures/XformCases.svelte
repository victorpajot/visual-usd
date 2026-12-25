<script lang="ts">
  /**
   * Les quatre cas pratiques de la leçon « transforms », rejoués par le mini moteur pour les valeurs que le
   * lecteur change sur place : déplacer Ball, empiler trois ops sur Pole, échanger deux ops, déplacer le groupe.
   * Deux ou trois lignes par cas : l'appel, son dessin, et ce que le fichier écrit quand c'est lui qui surprend.
   */
  import type { Stage } from '../../engine/stage';
  import { exportPrimToString } from '../../engine/usda';
  import { computeLocalToWorldTransform, extractTranslation, getLocalTransformation, IDENTITY, localSteps, type Vec3 } from '../../engine/xform';
  import type { Locale } from '../../lessons/types';
  import { BALL, CRATE, POLE, PROPS, buildStage } from '../../lessons/04-transforms';
  import { vecText } from './frontView';
  import Stepper from './Stepper.svelte';
  import UsdaSnippet from './UsdaSnippet.svelte';
  import WorkedLine from './WorkedLine.svelte';
  import XformSketch from './XformSketch.svelte';
  import { xformUi } from './xformUi.svelte';

  let { which, locale }: { which: 'translatePrim' | 'stackOps' | 'opOrderCases' | 'localWorldCases'; locale: Locale } = $props();

  const prim = (stage: Stage, path: string) => stage.getPrimAtPath(path)!;
  const local = (stage: Stage, path: string) => getLocalTransformation(prim(stage, path));
  const world = (stage: Stage, path: string) => computeLocalToWorldTransform(stage, prim(stage, path));
  const ORIGIN: Vec3 = [0, 0, 0];

  // Cas 1 : Ball, à l'origine puis déplacée.
  const origin = buildStage(0);
  const moved = $derived(buildStage(1, xformUi));

  // Cas 2 : Pole avant ses ops, avec ses trois ops, puis la liste réécrite. L'ordre reste celui du script.
  const choices = $derived({ ...xformUi, swapped: false });
  const start = $derived(buildStage(1, choices));
  const three = $derived(buildStage(2, choices));
  const listed = $derived(buildStage(3, choices));

  // Cas 3 : les deux mêmes ops, dans les deux ordres. Le repère de Pole est dessiné après chaque op.
  const inPlace = $derived(buildStage(3, { ...xformUi, swapped: false }));
  const around = $derived(buildStage(3, { ...xformUi, swapped: true }));
  const steps = (stage: Stage) => {
    const all = [IDENTITY, ...localSteps(prim(stage, POLE))];
    return all.map((matrix, k) => ({ matrix, faint: k < all.length - 1 }));
  };
  const position = (stage: Stage) => extractTranslation(local(stage, POLE));

  // Cas 4 : le groupe déplacé, et Ball qui le suit.
  const before = $derived(buildStage(3, xformUi));
  const placed = $derived(buildStage(4, xformUi));
  const propsAt = $derived(extractTranslation(world(placed, PROPS)));
  const ballAt = $derived(extractTranslation(world(placed, BALL)));

  const WIDE: [number, number, number, number] = [-2.5, -2.5, 6.5, 4.5];
  const L = {
    fr: {
      newOp: 'Un op de translation, et sa {{rose:valeur}}',
      height: 'Hauteur',
      changeHeight: 'Change la hauteur : Ball se pose sur Crate à 2.',
      inFile: 'Ce que le {{ciel:fichier}} écrit',
      twoLines: 'Deux lignes sur Ball : son op, et la liste qui le cite.',
      threeOps: 'Trois ops sur Pole',
      eachAdd: "La rotation est en degrés. L'échelle agit dans le repère de Pole, déjà tourné : il épaissit sans s'allonger.",
      rewrite: 'Réécrire la liste',
      keepScale: 'scale dans la liste',
      inList: 'Les trois ops de la liste sont appliqués.',
      outOfList: "Hors de la liste, l'op n'est plus appliqué.",
      scaleStays: 'La ligne de `xformOp:scale` reste dans le fichier.',
      angle: 'Angle autour de Z',
      translateFirst: 'Translate, puis rotate',
      turnsInPlace: "Le repère se déplace, puis tourne sur place. Change l'angle : à 0, les deux ordres donnent la même place.",
      rotateFirst: 'Rotate, puis translate',
      turnsAround: 'Le repère tourne, puis se déplace le long de son axe X, déjà tourné.',
      moveGroup: 'Déplacer le groupe',
      shift: 'Déplacement en X',
      follow: 'Ball et Crate suivent Props.',
      ballLocal: 'La transformation locale de Ball',
      fromParent: "Mesurée depuis le repère de Props. Le fichier n'écrit rien de plus pour Ball.",
      ballWorld: 'Sa transformation dans le monde',
      timeNote: '`Usd.TimeCode.Default()` demande la valeur hors animation.',
    },
    en: {
      newOp: 'A translate op, and its {{rose:value}}',
      height: 'Height',
      changeHeight: 'Change the height: Ball sits on Crate at 2.',
      inFile: 'What the {{ciel:file}} writes',
      twoLines: 'Two lines on Ball: its op, and the list that names it.',
      threeOps: 'Three ops on Pole',
      eachAdd: 'The rotation is in degrees. The scale acts in the frame of Pole, already turned: it gets thicker, not longer.',
      rewrite: 'Rewrite the list',
      keepScale: 'scale in the list',
      inList: 'The three ops of the list are applied.',
      outOfList: 'Out of the list, the op is no longer applied.',
      scaleStays: 'The line of `xformOp:scale` stays in the file.',
      angle: 'Angle around Z',
      translateFirst: 'Translate, then rotate',
      turnsInPlace: 'The frame moves, then turns in place. Change the angle: at 0, both orders give the same place.',
      rotateFirst: 'Rotate, then translate',
      turnsAround: 'The frame turns, then moves along its X axis, already turned.',
      moveGroup: 'Move the group',
      shift: 'Move along X',
      follow: 'Ball and Crate follow Props.',
      ballLocal: 'The local transform of Ball',
      fromParent: 'Measured from the frame of Props. The file writes nothing more for Ball.',
      ballWorld: 'Its transform in the world',
      timeNote: '`Usd.TimeCode.Default()` asks for the value outside of any animation.',
    },
  };
  const l = $derived(L[locale]);
</script>

<div class="worked">
  {#if which === 'translatePrim'}
    <WorkedLine name={l.newOp} value={`balle = stage.GetPrimAtPath({{vert:"${BALL}"}})\n\nxform = UsdGeom.Xformable(balle)\n\ntranslation = xform.AddTranslateOp()\n\ntranslation.Set({{rose:${vecText([0, xformUi.ballY, 0])}}})`} note={l.changeHeight}>
      <div class="ctl"><span>{l.height}</span><Stepper value={xformUi.ballY} min={0} max={3} label={l.height} onchange={(y) => (xformUi.ballY = y)} /></div>
      <XformSketch stage={moved} ghost={origin} {locale} mark={[BALL, CRATE]} arrows={[{ from: ORIGIN, to: [0, xformUi.ballY, 0] }]} bounds={[-3, -2.5, 3, 4.5]} />
    </WorkedLine>
    <WorkedLine name={l.inFile} value={l.twoLines}>
      <UsdaSnippet text={exportPrimToString(prim(moved, BALL))} mark="xformOp" wrap />
    </WorkedLine>
  {:else if which === 'stackOps'}
    <WorkedLine name={l.threeOps} value={`poteau = stage.GetPrimAtPath({{vert:"${POLE}"}})\n\nxform = UsdGeom.Xformable(poteau)\n\nxform.AddTranslateOp().Set({{rose:(4, 0, 0)}})\n\nxform.AddRotateXYZOp().Set({{rose:${vecText([0, 0, choices.angle])}}})\n\nxform.AddScaleOp().Set({{rose:(2, 1, 2)}})`} note={l.eachAdd}>
      <XformSketch stage={three} ghost={start} {locale} mark={[POLE]} frames={[{ matrix: local(three, POLE) }]} arrows={[{ from: ORIGIN, to: [4, 0, 0] }]} bounds={WIDE} />
    </WorkedLine>
    <WorkedLine name={l.rewrite} value={`translation, rotation, echelle = xform.GetOrderedXformOps()\n\nxform.SetXformOpOrder([translation, rotation${xformUi.scaleOrdered ? ', echelle' : ''}])`} note={xformUi.scaleOrdered ? l.inList : l.outOfList}>
      <label class="ctl"><span>{l.keepScale}</span><input type="checkbox" checked={xformUi.scaleOrdered} onchange={(e) => (xformUi.scaleOrdered = e.currentTarget.checked)} /></label>
      <XformSketch stage={listed} ghost={three} {locale} mark={[POLE]} bounds={WIDE} />
    </WorkedLine>
    <WorkedLine name={l.inFile} value={l.scaleStays}>
      <UsdaSnippet text={exportPrimToString(prim(listed, POLE))} mark="scale" wrap />
    </WorkedLine>
  {:else if which === 'opOrderCases'}
    <WorkedLine name={l.translateFirst} value={`xform.SetXformOpOrder([translation, rotation])\n\nlocale = xform.GetLocalTransformation()\n\nlocale.ExtractTranslation() → {{rose:${vecText(position(inPlace))}}}`} note={l.turnsInPlace}>
      <div class="ctl"><span>{l.angle}</span><Stepper value={xformUi.angle} step={45} min={0} max={90} label={l.angle} text={`${xformUi.angle}°`} onchange={(a) => (xformUi.angle = a)} /></div>
      <XformSketch stage={inPlace} {locale} mark={[POLE]} frames={steps(inPlace)} arrows={[{ from: ORIGIN, to: position(inPlace) }]} bounds={[-2.5, -2.5, 6.5, 5]} />
    </WorkedLine>
    <WorkedLine name={l.rotateFirst} value={`xform.SetXformOpOrder([rotation, translation])\n\nlocale = xform.GetLocalTransformation()\n\nlocale.ExtractTranslation() → {{rose:${vecText(position(around))}}}`} note={l.turnsAround}>
      <XformSketch stage={around} {locale} mark={[POLE]} frames={steps(around)} arrows={[{ from: ORIGIN, to: position(around) }]} bounds={[-2.5, -2.5, 6.5, 5]} />
    </WorkedLine>
  {:else}
    <WorkedLine name={l.moveGroup} value={`groupe = stage.GetPrimAtPath({{vert:"${PROPS}"}})\n\nxform = UsdGeom.Xformable(groupe)\n\nxform.AddTranslateOp().Set({{rose:${vecText([xformUi.propsX, 0, 0])}}})`} note={l.follow}>
      <div class="ctl"><span>{l.shift}</span><Stepper value={xformUi.propsX} min={-3} max={0} label={l.shift} onchange={(x) => (xformUi.propsX = x)} /></div>
      <XformSketch stage={placed} ghost={before} {locale} mark={[BALL, CRATE]} frames={[{ matrix: world(placed, PROPS), label: 'Props' }]} arrows={[{ from: ORIGIN, to: propsAt }]} bounds={[-4.5, -2.5, 6.5, 4.5]} />
    </WorkedLine>
    <WorkedLine name={l.ballLocal} value={`balle = stage.GetPrimAtPath({{vert:"${BALL}"}})\n\nxform = UsdGeom.Xformable(balle)\n\nlocale = xform.GetLocalTransformation()\n\nlocale.ExtractTranslation() → {{rose:${vecText(extractTranslation(local(placed, BALL)))}}}`} note={l.fromParent}>
      <XformSketch stage={placed} {locale} mark={[BALL]} frames={[{ matrix: world(placed, PROPS), label: 'Props' }]} arrows={[{ from: propsAt, to: ballAt, label: vecText(extractTranslation(local(placed, BALL))) }]} bounds={[-4.5, -2.5, 6.5, 4.5]} />
    </WorkedLine>
    <WorkedLine name={l.ballWorld} value={`temps = Usd.TimeCode.Default()\n\nmonde = xform.\u200bComputeLocalToWorldTransform(temps)\n\nmonde.ExtractTranslation() → {{rose:${vecText(ballAt)}}}`} note={l.timeNote}>
      <XformSketch stage={placed} {locale} mark={[BALL]} frames={[{ matrix: IDENTITY, faint: true }, { matrix: world(placed, BALL), label: 'Ball' }]} arrows={[{ from: ORIGIN, to: propsAt }, { from: propsAt, to: ballAt }]} bounds={[-4.5, -2.5, 6.5, 4.5]} />
    </WorkedLine>
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; }
  /* Un réglage posé sur le dessin qu'il change. */
  .ctl { display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 8px; color: var(--text-dim); font-size: 0.88rem; }
  label.ctl { min-height: 36px; cursor: pointer; }
  .ctl input { width: 22px; height: 22px; accent-color: var(--orange); }
</style>

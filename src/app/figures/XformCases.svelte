<script lang="ts">
  /**
   * Les quatre cas pratiques de la leçon « transforms », rejoués par le mini moteur pour les valeurs que le
   * lecteur change sur place : déplacer Ball, empiler trois ops sur Pole, échanger deux ops, déplacer le groupe.
   */
  import type { Stage } from '../../engine/stage';
  import { exportPrimToString } from '../../engine/usda';
  import { addXformOp, computeLocalToWorldTransform, extractTranslation, getLocalTransformation, IDENTITY, localSteps, type Vec3 } from '../../engine/xform';
  import type { Locale } from '../../lessons/types';
  import { BALL, CRATE, POLE, PROPS, buildStage } from '../../lessons/04-transforms';
  import { vecText } from './frontView';
  import MatrixFigure from './MatrixFigure.svelte';
  import OpOrderFigure from './OpOrderFigure.svelte';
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

  // Cas 1 : Ball, à l'origine, puis avec son op sans valeur, puis déplacée.
  const origin = buildStage(0);
  const declared = buildStage(0);
  addXformOp(prim(declared, BALL), 'translate');
  const moved = $derived(buildStage(1, xformUi));

  // Cas 2 : les ops de Pole, ajoutés un à un, puis la liste réécrite. L'ordre reste celui du script.
  const choices = $derived({ ...xformUi, swapped: false });
  const poleWith = (count: number) => {
    const stage = buildStage(1, choices);
    if (count >= 1) addXformOp(prim(stage, POLE), 'translate', [4, 0, 0]);
    if (count >= 2) addXformOp(prim(stage, POLE), 'rotateXYZ', [0, 0, choices.angle]);
    return stage;
  };
  const stacked = $derived([0, 1, 2].map(poleWith));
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
  /** Vrai si le calcul laisse un nombre minuscule à la place d'un zéro : Python l'affiche tel quel. */
  const noisy = (v: Vec3) => v.some((x) => x !== 0 && Math.abs(x) < 1e-9);

  // Cas 4 : le groupe déplacé, et Ball qui le suit.
  const before = $derived(buildStage(3, xformUi));
  const placed = $derived(buildStage(4, xformUi));
  const propsAt = $derived(extractTranslation(world(placed, PROPS)));
  const ballAt = $derived(extractTranslation(world(placed, BALL)));

  const WIDE: [number, number, number, number] = [-2.5, -2.5, 6.5, 4.5];
  const L = {
    fr: {
      atOrigin: "Le {{or:prim}}, à l'origine",
      newOp: 'Un op de translation',
      declared: "L'{{orange:attribut}} existe, encore sans valeur. `xformOpOrder` le cite déjà.",
      itsValue: 'Sa {{rose:valeur}}',
      height: 'Hauteur',
      changeHeight: 'Change la hauteur : Ball se pose sur Crate à 2.',
      inFile: 'Ce que le {{ciel:fichier}} écrit',
      twoLines: 'Deux lignes sur Ball : son op, et la liste qui le cite.',
      localPlace: 'Sa place par rapport à son parent',
      lastRow: 'La dernière ligne de la matrice porte la translation.',
      translation: 'la translation',
      pole: 'Le {{or:prim}}',
      aTranslation: 'Une translation',
      aRotation: 'Une rotation',
      degrees: 'Des degrés, autour de X, de Y, de Z. Z vient vers toi : Pole tourne dans le plan du dessin.',
      aScale: 'Une échelle',
      thicker: 'Pole double en X et en Z de son propre repère, déjà tourné : il épaissit sans s\'allonger.',
      ordered: 'Les ops de la liste, dans l\'ordre',
      eachAdd: 'Chaque `Add…Op` a ajouté son op à la fin.',
      rewrite: 'Réécrire la liste',
      keepScale: 'scale dans la liste',
      outOfList: "Hors de la liste, l'op n'est plus appliqué.",
      scaleStays: 'La ligne de `xformOp:scale` reste dans le fichier.',
      twoOps: 'Les deux ops de Pole',
      angle: 'Angle autour de Z',
      changeAngle: "Change l'angle : à 0, les deux ordres donnent la même place.",
      translateFirst: 'Translate, puis rotate',
      turnsInPlace: 'Le repère se déplace, puis tourne sur place.',
      rotateFirst: 'Rotate, puis translate',
      turnsAround: 'Le repère tourne, puis se déplace le long de son axe X, déjà tourné.',
      result: 'La position obtenue',
      noise: "Python affiche un nombre minuscule, comme `8.9e-16`, à la place d'un zéro : l'arrondi du calcul.",
      moveGroup: 'Déplacer le groupe',
      shift: 'Déplacement en X',
      follow: 'Ball et Crate suivent Props.',
      forBall: 'Ce que le {{ciel:fichier}} écrit pour Ball',
      nothingMore: 'Rien de plus : sa transformation locale ne change pas.',
      ballLocal: 'La transformation locale de Ball',
      fromParent: 'Mesurée depuis le repère de Props.',
      ballWorld: 'Sa transformation dans le monde',
      timeNote: '`Usd.TimeCode.Default()` demande la valeur hors animation.',
    },
    en: {
      atOrigin: 'The {{or:prim}}, at the origin',
      newOp: 'A translate op',
      declared: 'The {{orange:attribute}} exists, with no value yet. `xformOpOrder` already lists it.',
      itsValue: 'Its {{rose:value}}',
      height: 'Height',
      changeHeight: 'Change the height: Ball sits on Crate at 2.',
      inFile: 'What the {{ciel:file}} writes',
      twoLines: 'Two lines on Ball: its op, and the list that names it.',
      localPlace: 'Its place relative to its parent',
      lastRow: 'The last row of the matrix holds the translation.',
      translation: 'the translation',
      pole: 'The {{or:prim}}',
      aTranslation: 'A translation',
      aRotation: 'A rotation',
      degrees: 'Degrees, around X, Y, Z. Z comes towards you: Pole turns in the plane of the drawing.',
      aScale: 'A scale',
      thicker: 'Pole doubles along X and Z of its own frame, already turned: it gets thicker, not longer.',
      ordered: 'The ops of the list, in order',
      eachAdd: 'Each `Add…Op` added its op at the end.',
      rewrite: 'Rewrite the list',
      keepScale: 'scale in the list',
      outOfList: 'Out of the list, the op is no longer applied.',
      scaleStays: 'The line of `xformOp:scale` stays in the file.',
      twoOps: 'The two ops of Pole',
      angle: 'Angle around Z',
      changeAngle: 'Change the angle: at 0, both orders give the same place.',
      translateFirst: 'Translate, then rotate',
      turnsInPlace: 'The frame moves, then turns in place.',
      rotateFirst: 'Rotate, then translate',
      turnsAround: 'The frame turns, then moves along its X axis, already turned.',
      result: 'The resulting position',
      noise: 'Python prints a tiny number, such as `8.9e-16`, in place of a zero: rounding in the computation.',
      moveGroup: 'Move the group',
      shift: 'Move along X',
      follow: 'Ball and Crate follow Props.',
      forBall: 'What the {{ciel:file}} writes for Ball',
      nothingMore: 'Nothing more: its local transform does not change.',
      ballLocal: 'The local transform of Ball',
      fromParent: 'Measured from the frame of Props.',
      ballWorld: 'Its transform in the world',
      timeNote: '`Usd.TimeCode.Default()` asks for the value outside of any animation.',
    },
  };
  const l = $derived(L[locale]);
</script>

<div class="worked">
  {#if which === 'translatePrim'}
    <WorkedLine name={l.atOrigin} value={`balle = stage.GetPrimAtPath({{vert:"${BALL}"}})`}>
      <XformSketch stage={origin} {locale} mark={[BALL, CRATE]} bounds={[-3, -2.5, 3, 4.5]} />
    </WorkedLine>
    <WorkedLine name={l.newOp} value={`xform = UsdGeom.Xformable(balle)\n\ntranslation = xform.AddTranslateOp()`} note={l.declared}>
      <UsdaSnippet text={exportPrimToString(prim(declared, BALL))} mark="xformOp" wrap />
    </WorkedLine>
    <WorkedLine name={l.itsValue} value={`translation.Set({{rose:${vecText([0, xformUi.ballY, 0])}}})`} note={l.changeHeight}>
      <div class="ctl"><span>{l.height}</span><Stepper value={xformUi.ballY} min={0} max={3} label={l.height} onchange={(y) => (xformUi.ballY = y)} /></div>
      <XformSketch stage={moved} ghost={origin} {locale} mark={[BALL, CRATE]} arrows={[{ from: ORIGIN, to: [0, xformUi.ballY, 0] }]} bounds={[-3, -2.5, 3, 4.5]} />
    </WorkedLine>
    <WorkedLine name={l.inFile} value={l.twoLines}>
      <UsdaSnippet text={exportPrimToString(prim(moved, BALL))} mark="xformOp" wrap />
    </WorkedLine>
    <WorkedLine name={l.localPlace} value={`locale = xform.GetLocalTransformation()\n\nlocale.ExtractTranslation() → {{rose:${vecText(extractTranslation(local(moved, BALL)))}}}`} note={l.lastRow}>
      <MatrixFigure matrix={local(moved, BALL)} caption={l.translation} />
    </WorkedLine>
  {:else if which === 'stackOps'}
    <WorkedLine name={l.pole} value={`poteau = stage.GetPrimAtPath({{vert:"${POLE}"}})\n\nxform = UsdGeom.Xformable(poteau)`}>
      <XformSketch stage={stacked[0]} {locale} mark={[POLE]} bounds={WIDE} />
    </WorkedLine>
    <WorkedLine name={l.aTranslation} value={`translation = xform.AddTranslateOp()\n\ntranslation.Set({{rose:(4, 0, 0)}})`}>
      <XformSketch stage={stacked[1]} ghost={stacked[0]} {locale} mark={[POLE]} arrows={[{ from: ORIGIN, to: [4, 0, 0] }]} bounds={WIDE} />
    </WorkedLine>
    <WorkedLine name={l.aRotation} value={`rotation = xform.AddRotateXYZOp()\n\nrotation.Set({{rose:${vecText([0, 0, choices.angle])}}})`} note={l.degrees}>
      <XformSketch stage={stacked[2]} ghost={stacked[1]} {locale} mark={[POLE]} frames={[{ matrix: local(stacked[2], POLE) }]} bounds={WIDE} />
    </WorkedLine>
    <WorkedLine name={l.aScale} value={`echelle = xform.AddScaleOp()\n\nechelle.Set({{rose:(2, 1, 2)}})`} note={l.thicker}>
      <XformSketch stage={three} ghost={stacked[2]} {locale} mark={[POLE]} frames={[{ matrix: local(three, POLE) }]} bounds={WIDE} />
    </WorkedLine>
    <WorkedLine name={l.ordered} value={`ops = xform.GetOrderedXformOps()\n\n[op.GetOpName() for op in ops]`} note={l.eachAdd}>
      <OpOrderFigure prim={prim(three, POLE)} {locale} />
    </WorkedLine>
    <WorkedLine name={l.rewrite} value={`xform.SetXformOpOrder([translation, rotation${xformUi.scaleOrdered ? ', echelle' : ''}])`} note={xformUi.scaleOrdered ? undefined : l.outOfList}>
      <label class="ctl"><span>{l.keepScale}</span><input type="checkbox" checked={xformUi.scaleOrdered} onchange={(e) => (xformUi.scaleOrdered = e.currentTarget.checked)} /></label>
      <XformSketch stage={listed} ghost={three} {locale} mark={[POLE]} bounds={WIDE} />
    </WorkedLine>
    <WorkedLine name={l.inFile} value={l.scaleStays}>
      <UsdaSnippet text={exportPrimToString(prim(listed, POLE))} mark="scale" wrap />
    </WorkedLine>
  {:else if which === 'opOrderCases'}
    <WorkedLine name={l.twoOps} value={`translation.Get() → {{rose:(4, 0, 0)}}\n\nrotation.Get() → {{rose:${vecText([0, 0, xformUi.angle])}}}`} note={l.changeAngle}>
      <div class="ctl"><span>{l.angle}</span><Stepper value={xformUi.angle} step={45} min={0} max={90} label={l.angle} text={`${xformUi.angle}°`} onchange={(a) => (xformUi.angle = a)} /></div>
      <OpOrderFigure prim={prim(inPlace, POLE)} {locale} />
    </WorkedLine>
    <WorkedLine name={l.translateFirst} value={`xform.SetXformOpOrder([translation, rotation])`} note={l.turnsInPlace}>
      <XformSketch stage={inPlace} {locale} mark={[POLE]} frames={steps(inPlace)} arrows={[{ from: ORIGIN, to: position(inPlace) }]} bounds={[-2.5, -2.5, 6.5, 5]} />
    </WorkedLine>
    <WorkedLine name={l.result} value={`locale = xform.GetLocalTransformation()\n\nlocale.ExtractTranslation() → {{rose:${vecText(position(inPlace))}}}`}>
      <MatrixFigure matrix={local(inPlace, POLE)} caption={l.translation} />
    </WorkedLine>
    <WorkedLine name={l.rotateFirst} value={`xform.SetXformOpOrder([rotation, translation])`} note={l.turnsAround}>
      <XformSketch stage={around} {locale} mark={[POLE]} frames={steps(around)} arrows={[{ from: ORIGIN, to: position(around) }]} bounds={[-2.5, -2.5, 6.5, 5]} />
    </WorkedLine>
    <WorkedLine name={l.result} value={`locale = xform.GetLocalTransformation()\n\nlocale.ExtractTranslation() → {{rose:${vecText(position(around))}}}`} note={noisy(position(around)) ? l.noise : undefined}>
      <MatrixFigure matrix={local(around, POLE)} caption={l.translation} />
    </WorkedLine>
  {:else}
    <WorkedLine name={l.moveGroup} value={`groupe = stage.GetPrimAtPath({{vert:"${PROPS}"}})\n\nxform = UsdGeom.Xformable(groupe)\n\nxform.AddTranslateOp().Set({{rose:${vecText([xformUi.propsX, 0, 0])}}})`} note={l.follow}>
      <div class="ctl"><span>{l.shift}</span><Stepper value={xformUi.propsX} min={-3} max={0} label={l.shift} onchange={(x) => (xformUi.propsX = x)} /></div>
      <XformSketch stage={placed} ghost={before} {locale} mark={[BALL, CRATE]} frames={[{ matrix: world(placed, PROPS), label: 'Props' }]} arrows={[{ from: ORIGIN, to: propsAt }]} bounds={[-4.5, -2.5, 6.5, 4.5]} />
    </WorkedLine>
    <WorkedLine name={l.forBall} value={l.nothingMore}>
      <UsdaSnippet text={exportPrimToString(prim(placed, BALL))} mark="xformOp" wrap />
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

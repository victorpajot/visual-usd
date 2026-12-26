import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, editAttribute, getLayerStack, sceneOf, sessionName, type Scene } from '../../engine/compose';
import { Stage } from '../../engine/stage';
import { exportPrimToString, exportToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import type { LayerRow } from '../blocks';
import { layerRows } from '../layerRows';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as specifiersLesson } from '../09-specifiers';
import { ANIM, CRATE, POLE, ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/10_session.py?raw';

export const SESSION = 'shot-session.usda';
const ROTATE = 'xformOp:rotateXYZ';
const VISIBILITY = 'visibility';
const SIZE = 'size';

/** Le stage que le script ouvre : `shot.usda` et ses deux sublayers, tels que la leçon 9 les a laissés. */
export function startStage(): Stage {
  return endStage(specifiersLesson);
}

/**
 * Les fichiers du plan après le script : anim.usda reçoit deux time samples sur la rotation de Crate, écrits
 * depuis le stage avec anim.usda pour edit target. `session` : avec l'opinion que le script écrit dans le
 * session layer (Pole caché), que `Save()` n'enregistre dans aucun fichier.
 */
export function buildScene(session = false): Scene {
  const scene = sceneOf(startStage());
  const crate = scene.files[ANIM].getPrimAtPath(CRATE)!;
  setAttribute(crate, ROTATE, [0, 45, 0], 1);
  setAttribute(crate, ROTATE, [0, 135, 0], 7);
  // Tout stage a un session layer : vide, tant que rien n'y est écrit.
  scene.session = Stage.createInMemory();
  if (session) {
    const pole = scene.session.overridePrim(POLE);
    createAttribute(pole, VISIBILITY, 'token');
    setAttribute(pole, VISIBILITY, 'invisible');
  }
  return scene;
}

/** Le stage que la leçon montre et que le script enregistre : celui qu'un `Usd.Stage.Open` à neuf compose. */
export function buildStage(): Stage {
  const scene = buildScene();
  delete scene.session;
  return composeStage(scene);
}

/** `size` de Crate passe à 4 dans le layer choisi comme edit target : le cas « Où écrire ? ». */
function sizeIn(target: string): Stage {
  const scene = buildScene();
  scene.editTarget = target;
  editAttribute(scene, composeStage(scene).getPrimAtPath(CRATE)!, SIZE, 4);
  return composeStage(scene);
}

const read = (stage: Stage, path: string, name: string, time?: number) => {
  const view = getAttribute(stage.getPrimAtPath(path)!, name, time, 'linear')!;
  return pythonText(view.typeName, view.value);
};
/** Le layer stack, avec l'edit target marqué. */
const withTarget = (rows: LayerRow[], target: string): LayerRow[] => rows.map((r) => ({ ...r, target: r.name === target }));
/** Le prim spec qu'un layer écrit pour un prim, tel que le fichier le porte. */
const specText = (stage: Stage, layer: string, path: string) => {
  const scene = stage.scene!;
  return exportPrimToString((layer === sessionName(scene) ? scene.session! : scene.files[layer]).getPrimAtPath(path)!);
};
const TARGET_CALLS: Record<string, string> = {
  [ROOT_LAYER]: 'stage.SetEditTarget(\u200bstage.GetRootLayer())',
  [ANIM]: 'stage.SetEditTarget(anim)',
  [SESSION]: 'stage.SetEditTarget(\u200bstage.GetSessionLayer())',
};
const BOUNDS: [number, number, number, number] = [-4.5, -1.5, 2.5, 4.5];

export const lesson: LessonModule = {
  id: 'session',
  order: 10,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : l'edit target à l'ouverture, la rotation lue au time code 4,
  // le layer stack, Pole caché par le session layer, puis Pole dans un stage ouvert à neuf.
  results: (stage) => {
    const live = composeStage(buildScene(true));
    return [
      ROOT_LAYER,
      getAttribute(stage.getPrimAtPath(CRATE)!, ROTATE, 4, 'linear')!.value,
      getLayerStack(live.scene!).map((l) => l.name),
      [getAttribute(live.getPrimAtPath(POLE)!, VISIBILITY)!.value, true],
      getAttribute(stage.getPrimAtPath(POLE)!, VISIBILITY)!.value,
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showEditTarget: true,
  editableAttributes: [SIZE, VISIBILITY, 'radius', 'height', 'axis', 'primvars:displayColor'],
  focusPrim: CRATE,
  controls: { target: ANIM },
  ideaFigures: ['editTarget', 'chooseTarget', 'targetNotWinner', 'sessionLayer'],
  ideaCaptures: [
    null,
    null,
    null,
    {
      src: '/captures/session-layer-stack.png',
      width: 860,
      height: 234,
      caption: {
        fr: 'Dans usdview, Make Invisible cache Pole en écrivant dans le session layer. L\'onglet Layer Stack de `visibility` le montre en haut, sans nom de fichier.',
        en: 'In usdview, Make Invisible hides Pole by writing in the session layer. The Layer Stack tab of `visibility` shows it on top, with no file name.',
      },
    },
  ],
  figures: {
    editTarget: ({ t }) => [{ kind: 'layers', title: t('À l\'ouverture du stage', 'When the stage opens'), layers: withTarget(layerRows(composeStage(buildScene())), ROOT_LAYER) }],
    chooseTarget: () => {
      const stage = composeStage(buildScene());
      return [
        { kind: 'layers', layers: withTarget(layerRows(stage), ANIM) },
        { kind: 'usda', file: ANIM, text: specText(stage, ANIM, CRATE), markBlock: 'timeSamples' },
      ];
    },
    targetNotWinner: ({ t }) => {
      const stage = sizeIn(ANIM);
      return [
        {
          kind: 'layers',
          title: t('Crate · {{orange:size}}, écrit dans anim.usda', 'Crate · {{orange:size}}, written in anim.usda'),
          layers: withTarget(layerRows(stage, CRATE, SIZE), ANIM),
          result: `size → ${read(stage, CRATE, SIZE)}`,
        },
      ];
    },
    sessionLayer: ({ t }) => {
      const stage = composeStage(buildScene(true));
      return [
        {
          kind: 'layers',
          title: t('Pole · {{orange:visibility}}', 'Pole · {{orange:visibility}}'),
          layers: layerRows(stage, POLE, VISIBILITY, { [SESSION]: t('session layer, sans fichier', 'session layer, no file') }),
          result: `visibility → ${read(stage, POLE, VISIBILITY)}`,
        },
      ];
    },
  },
  worked: {
    whereItWrites: ({ t }) => {
      const stage = composeStage(buildScene());
      return [
        {
          name: t('L\'edit target à l\'ouverture', 'The edit target when the stage opens'),
          value: `stage.GetEditTarget()\u200b.GetLayer().GetDisplayName()\n\n→ ${ROOT_LAYER}`,
          note: t('Le stage écrit dans le root layer.', 'The stage writes into the root layer.'),
          blocks: [{ kind: 'layers', layers: withTarget(layerRows(stage), ROOT_LAYER) }],
        },
        {
          name: t('anim.usda devient l\'edit target', 'anim.usda becomes the edit target'),
          value: `anim = Sdf.Layer.FindOrOpen("${ANIM}")\n\nstage.SetEditTarget(anim)`,
          note: t('Le stage reste celui de shot.usda. Ses prochaines écritures vont dans anim.usda.', 'The stage is still the one of shot.usda. Its next writes go into anim.usda.'),
          blocks: [{ kind: 'layers', layers: withTarget(layerRows(stage), ANIM) }],
        },
      ];
    },
    animateFromStage: ({ t }) => {
      const stage = composeStage(buildScene());
      return [
        {
          name: t('Deux time samples, écrits depuis le stage', 'Two time samples, written from the stage'),
          value: `rotation.Set({{rose:(0, 45, 0)}}, 1)\n\nrotation.Set({{rose:(0, 135, 0)}}, 7)`,
          note: t('Ils arrivent dans anim.usda. shot.usda ne change pas.', 'They land in anim.usda. shot.usda does not change.'),
          blocks: [{ kind: 'usda', file: ANIM, text: specText(stage, ANIM, CRATE), markBlock: 'timeSamples' }],
        },
        {
          name: t('La rotation lue sur le stage', 'The rotation read on the stage'),
          value: `rotation.Get(4) → {{rose:${read(stage, CRATE, ROTATE, 4)}}}`,
          note: t('Le stage compose les layers comme avant : il lit les time samples de anim.usda.', 'The stage composes the layers as before: it reads the time samples of anim.usda.'),
          blocks: [
            {
              kind: 'rows',
              rows: [1, 4, 7].map((time) => ({ left: `rotation.Get(${time})`, right: read(stage, CRATE, ROTATE, time), on: time === 4 })),
            },
          ],
        },
      ];
    },
    whereToWrite: ({ t, ui }) => {
      const target = String(ui.target);
      const stage = sizeIn(target);
      const value = read(stage, CRATE, SIZE);
      const notes: Record<string, string> = {
        [ROOT_LAYER]: t('L\'opinion de shot.usda est remplacée : la valeur lue change.', 'The opinion of shot.usda is replaced: the value read changes.'),
        [ANIM]: t('L\'opinion est écrite, mais shot.usda est plus fort : la valeur lue ne change pas.', 'The opinion is written, but shot.usda is stronger: the value read does not change.'),
        [SESSION]: t('Le session layer est le plus fort : son opinion gagne, et aucun fichier ne change.', 'The session layer is the strongest: its opinion wins, and no file changes.'),
      };
      return [
        {
          name: t('Une opinion dans le layer choisi', 'An opinion in the chosen layer'),
          value: `${TARGET_CALLS[target]}\n\nsize.Set({{rose:4}})`,
          note: t('`size` est l\'attribut du même nom sur Crate, que shot.usda écrit déjà.', '`size` is the attribute of the same name on Crate, which shot.usda already writes.'),
          blocks: [
            {
              kind: 'choice',
              id: 'target',
              label: 'Edit target',
              options: [
                { value: SESSION, label: 'session layer' },
                { value: ROOT_LAYER, label: ROOT_LAYER },
                { value: ANIM, label: ANIM },
              ],
            },
            { kind: 'usda', file: target, text: specText(stage, target, CRATE), mark: 'double size' },
          ],
        },
        {
          name: t('La valeur lue', 'The value read'),
          value: `size.Get() → {{rose:${value}}}`,
          note: notes[target],
          blocks: [{ kind: 'layers', layers: withTarget(layerRows(stage, CRATE, SIZE), target), result: `size → ${value}` }],
        },
      ];
    },
    sessionCase: ({ t }) => {
      const live = composeStage(buildScene(true));
      const reopened = composeStage(buildScene());
      return [
        {
          name: t('Une opinion dans le session layer', 'An opinion in the session layer'),
          value: `session = stage.GetSessionLayer()\n\nstage.SetEditTarget(session)\n\nvisibility.Set({{rose:"invisible"}})`,
          note: t('`visibility` est l\'attribut du même nom sur Pole. L\'opinion part dans un layer en mémoire, sans fichier.', '`visibility` is the attribute of the same name on Pole. The opinion goes into a layer in memory, with no file.'),
          blocks: [{ kind: 'usda', file: SESSION, text: exportToString(live.scene!.session!).trimEnd(), mark: 'visibility' }],
        },
        {
          name: t('La valeur lue', 'The value read'),
          value: `visibility.Get() → {{rose:${read(live, POLE, VISIBILITY)}}}`,
          note: t('Le session layer est en haut du layer stack : il gagne sur lighting.usda.', 'The session layer is on top of the layer stack: it wins over lighting.usda.'),
          blocks: [
            { kind: 'layers', layers: layerRows(live, POLE, VISIBILITY) },
            { kind: 'sketch', stage: live, bounds: BOUNDS },
          ],
        },
        {
          name: t('Après Save(), dans un stage ouvert à neuf', 'After Save(), in a freshly opened stage'),
          value: `stage.Save()\n\nreopened = Usd.Stage.Open("${ROOT_LAYER}")\n\nreopened.GetPrimAtPath({{vert:"${POLE}"}})\u200b.GetAttribute("visibility").Get()\n\n→ {{rose:${read(reopened, POLE, VISIBILITY)}}}`,
          note: t('`Save()` a écrit shot.usda et anim.usda. L\'opinion du session layer n\'est dans aucun fichier : le nouveau stage ne la connaît pas.', '`Save()` wrote shot.usda and anim.usda. The opinion of the session layer is in no file: the new stage does not know it.'),
          blocks: [
            { kind: 'layers', layers: layerRows(reopened, POLE, VISIBILITY) },
            { kind: 'sketch', stage: reopened, mark: [POLE], bounds: BOUNDS },
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/10_session.py' },
  lexicon: ['editTarget', 'sessionLayer', 'layerStack', 'opinion', 'sublayer'],
  reference: { label: 'Edit Target (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-edittarget' },
  texts: {
    fr: {
      title: 'Session layer et edit target',
      ideas: [
        "**Un {{turquoise:stage}} écrit dans un seul {{ciel:layer}} à la fois : son {{terme:edit target}}.**\n\nÀ l'ouverture, c'est le root layer. Chaque `Set()` y écrit une opinion.",
        "**Changer d'edit target, c'est choisir le fichier qui reçoit l'opinion.**\n\nLe stage reste le même. L'animation s'écrit dans `anim.usda` sans ouvrir ce fichier à part.",
        "**L'edit target dit où l'opinion s'écrit, pas si elle gagne.**\n\nUn layer plus fort garde le dernier mot : la valeur lue peut rester celle d'avant.",
        "**Le {{terme:session layer}} est le layer le plus fort du stage, et il n'a pas de fichier.**\n\nSes opinions gagnent sur celles des autres layers. `Save()` ne les écrit nulle part : un stage ouvert à neuf ne les connaît pas.",
      ],
      cases: [
        { title: 'L\'edit target', text: 'Le layer où le stage écrit.', worked: 'whereItWrites' },
        { title: 'Animer depuis le stage', text: 'La rotation de Crate, écrite dans `anim.usda`.', worked: 'animateFromStage' },
        { title: 'Où écrire ?', text: 'Choisis l\'edit target : la même opinion gagne ou perd selon le layer qui la reçoit.', worked: 'whereToWrite' },
        { title: 'Le session layer', text: 'Cacher Pole sans toucher à un fichier.', worked: 'sessionCase' },
      ],
      code:
        "`stage.GetEditTarget().GetLayer()` rend le {{ciel:layer}} où le stage écrit. `stage.SetEditTarget(layer)` le change : le layer doit faire partie du layer stack du stage, sinon l'appel lève une erreur.\n\n`Sdf.Layer.FindOrOpen(fichier)` rend le layer d'un fichier. Si le stage l'a déjà chargé, c'est le même objet : aucune copie.\n\n`stage.GetSessionLayer()` rend le {{terme:session layer}}. Son nom affiché, `shot-session.usda`, ne désigne aucun fichier : `layer.anonymous` vaut `True` pour un layer en mémoire.\n\nÀ la leçon précédente, le script ouvrait `anim.usda` comme un stage à part pour y écrire un `over`. Avec l'edit target, il écrit dans `anim.usda` en restant sur le stage du plan : il voit tout de suite le résultat composé.",
      render:
        "Choisis l'edit target, puis change une valeur dans le tableau : le cadre « Dans les layers » montre le layer qui la reçoit. Avec `anim.usda`, change `size` de Crate : la valeur lue ne bouge pas, `shot.usda` est plus fort. Avec `shot-session.usda`, le session layer, elle change.",
      backstage:
        "Chaque fichier du plan a son onglet. Le session layer n'a pas de fichier : il n'a pas d'onglet. Dans `anim.usda`, change la rotation du time code 7 de Crate, puis déplace le curseur de temps.",
      params: {},
    },
    en: {
      title: 'Session layer and edit target',
      ideas: [
        '**A {{turquoise:stage}} writes into one {{ciel:layer}} at a time: its {{terme:edit target}}.**\n\nWhen the stage opens, it is the root layer. Each `Set()` writes an opinion in it.',
        '**Changing the edit target means choosing the file that receives the opinion.**\n\nThe stage stays the same. The animation is written in `anim.usda` without opening that file separately.',
        '**The edit target tells where the opinion is written, not whether it wins.**\n\nA stronger layer keeps the last word: the value read can stay the one from before.',
        '**The {{terme:session layer}} is the strongest layer of the stage, and it has no file.**\n\nIts opinions win over those of the other layers. `Save()` writes them nowhere: a freshly opened stage does not know them.',
      ],
      cases: [
        { title: 'The edit target', text: 'The layer the stage writes into.', worked: 'whereItWrites' },
        { title: 'Animating from the stage', text: 'The rotation of Crate, written in `anim.usda`.', worked: 'animateFromStage' },
        { title: 'Where to write?', text: 'Pick the edit target: the same opinion wins or loses depending on the layer that receives it.', worked: 'whereToWrite' },
        { title: 'The session layer', text: 'Hiding Pole without touching a file.', worked: 'sessionCase' },
      ],
      code:
        '`stage.GetEditTarget().GetLayer()` returns the {{ciel:layer}} the stage writes into. `stage.SetEditTarget(layer)` changes it: the layer has to be part of the layer stack of the stage, otherwise the call raises an error.\n\n`Sdf.Layer.FindOrOpen(file)` returns the layer of a file. If the stage already loaded it, it is the same object: no copy.\n\n`stage.GetSessionLayer()` returns the {{terme:session layer}}. Its display name, `shot-session.usda`, points to no file: `layer.anonymous` is `True` for a layer in memory.\n\nIn the previous lesson, the script opened `anim.usda` as a separate stage to write an `over` in it. With the edit target, it writes in `anim.usda` while staying on the stage of the shot: it sees the composed result right away.',
      render:
        'Pick the edit target, then change a value in the table: the “In the layers” frame shows the layer that receives it. With `anim.usda`, change `size` of Crate: the value read does not move, `shot.usda` is stronger. With `shot-session.usda`, the session layer, it changes.',
      backstage:
        'Each file of the shot has its tab. The session layer has no file: it has no tab. In `anim.usda`, change the rotation of Crate at time code 7, then move the time slider.',
      params: {},
    },
  },
};

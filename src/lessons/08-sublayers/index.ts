import { createAttribute, getAttribute, getAttributes, setAttribute } from '../../engine/attributes';
import { composeStage, getLayerStack, propertyStackLayers, sceneOf, type Scene } from '../../engine/compose';
import { Stage } from '../../engine/stage';
import { exportPrimToString, exportToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import { addXformOp } from '../../engine/xform';
import type { Row } from '../blocks';
import { layerRows } from '../layerRows';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as layerLesson } from '../07-layer';
import source from '../../../python/lecons/08_sublayers.py?raw';

export const BALL = '/Set/Props/Ball';
export const CRATE = '/Set/Props/Crate';
export const POLE = '/Set/Pole';
export const ROOT_LAYER = 'shot.usda';
export const ANIM = 'anim.usda';
export const LIGHTING = 'lighting.usda';
const ROTATE = 'xformOp:rotateXYZ';
const TRANSLATE = 'xformOp:translate';
const VISIBILITY = 'visibility';

/** Le stage que le script ouvre : `shot.usda`, tel que la leçon 7 l'a laissé. */
export function startStage(): Stage {
  return endStage(layerLesson);
}

/** anim.usda : trois `over`, sur Ball, Crate et Pole, écrits comme le script les écrit. */
export function animLayer(): Stage {
  const anim = Stage.createInMemory();
  addXformOp(anim.overridePrim(BALL), 'translate', [3, 2, 0]);
  addXformOp(anim.overridePrim(CRATE), 'rotateXYZ', [0, 45, 0]);
  const pole = anim.overridePrim(POLE);
  createAttribute(pole, VISIBILITY, 'token');
  setAttribute(pole, VISIBILITY, 'invisible');
  return anim;
}

/** lighting.usda : une seule opinion, sur la visibility de Pole. */
export function lightingLayer(): Stage {
  const lighting = Stage.createInMemory();
  const pole = lighting.overridePrim(POLE);
  createAttribute(pole, VISIBILITY, 'token');
  setAttribute(pole, VISIBILITY, 'inherited');
  return lighting;
}

/**
 * Les fichiers du plan après le script : shot.usda et ses deux sublayers. `first` est le sublayer cité en
 * premier dans la liste, donc le plus fort des deux : lighting.usda dans le script.
 */
export function buildScene(first: string = LIGHTING): Scene {
  const scene = sceneOf(startStage(), ROOT_LAYER);
  scene.files[ANIM] = animLayer();
  scene.files[LIGHTING] = lightingLayer();
  scene.files[ROOT_LAYER].subLayers = first === ANIM ? [ANIM, LIGHTING] : [LIGHTING, ANIM];
  return scene;
}

export function buildStage(first: string = LIGHTING): Stage {
  return composeStage(buildScene(first));
}

/** Les premières lignes d'un fichier : ses métadonnées, jusqu'à la parenthèse fermante. */
const header = (text: string) => text.slice(0, text.indexOf('\n)\n') + 2);
const read = (stage: Stage, path: string, name: string) => {
  const view = getAttribute(stage.getPrimAtPath(path)!, name)!;
  return pythonText(view.typeName, view.value);
};

export const lesson: LessonModule = {
  id: 'sublayers',
  order: 8,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : le layer stack, puis pour trois attributs les layers qui l'écrivent et la valeur lue.
  results: (stage) => {
    const [crate, pole, ball] = [CRATE, POLE, BALL].map((path) => stage.getPrimAtPath(path)!);
    return [
      getLayerStack(stage.scene!, false).map((l) => l.name),
      propertyStackLayers(crate, ROTATE),
      getAttribute(crate, ROTATE)!.value,
      propertyStackLayers(pole, VISIBILITY),
      getAttribute(pole, VISIBILITY)!.value,
      propertyStackLayers(ball, TRANSLATE),
      getAttribute(ball, TRANSLATE)!.value,
      pole.stack!.map((s) => [s.layer, `Sdf.Specifier${s.spec.specifier[0].toUpperCase()}${s.spec.specifier.slice(1)}`]),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  focusPrim: POLE,
  controls: { first: LIGHTING },
  ideaFigures: ['listOfSublayers', 'layerStack', 'strongestWins', 'mergedPrim'],
  ideaCaptures: [
    null,
    {
      src: '/captures/sublayers-layer-stack.png',
      width: 860,
      height: 234,
      caption: {
        fr: 'Dans usdview, Pole est sélectionné. L\'onglet Layer Stack liste les trois layers qui parlent de lui, le plus fort en haut.',
        en: 'In usdview, Pole is selected. The Layer Stack tab lists the three layers that talk about it, strongest on top.',
      },
    },
    null,
    null,
  ],
  figures: {
    listOfSublayers: () => {
      const scene = buildScene();
      return [
        { kind: 'usda', file: ROOT_LAYER, text: header(exportToString(scene.files[ROOT_LAYER])) + '\n…', markBlock: 'subLayers', wrap: false },
        { kind: 'usda', file: LIGHTING, text: exportToString(scene.files[LIGHTING]).trimEnd(), wrap: false },
      ];
    },
    layerStack: ({ t }) => [{ kind: 'layers', title: t('Du plus fort au plus faible', 'From strongest to weakest'), layers: layerRows(buildStage()) }],
    strongestWins: ({ t }) => {
      const stage = buildStage();
      return [
        {
          kind: 'layers',
          title: t('Pole · {{orange:visibility}}', 'Pole · {{orange:visibility}}'),
          layers: layerRows(stage, POLE, VISIBILITY),
          result: `visibility → ${read(stage, POLE, VISIBILITY)}`,
        },
      ];
    },
    mergedPrim: ({ t }) => {
      const crate = buildStage().getPrimAtPath(CRATE)!;
      return [
        {
          kind: 'rows',
          title: t('Les attributs écrits de {{or:Crate}}, et le {{ciel:layer}} d\'où vient chaque valeur', 'The written attributes of {{or:Crate}}, and the {{ciel:layer}} each value comes from'),
          rows: getAttributes(crate)
            .filter((v) => v.authored)
            .map((v): Row => ({ left: `{{orange:${v.name}}}`, right: pythonText(v.typeName, v.value), tag: v.layer, tone: 'ciel', on: v.layer !== ROOT_LAYER })),
        },
      ];
    },
  },
  worked: {
    newLayers: ({ t }) => {
      const scene = buildScene();
      const stage = composeStage(scene);
      return [
        {
          name: t('Un second layer : anim.usda', 'A second layer: anim.usda'),
          value: `anim = Usd.Stage.CreateNew("${ANIM}")\n\ncrate_anim = anim\u200b.OverridePrim(\u200b{{vert:"${CRATE}"}})`,
          note: t('`over` : ce layer ne définit pas Crate. Il porte des opinions sur un prim défini ailleurs.', '`over`: this layer does not define Crate. It carries opinions about a prim defined elsewhere.'),
          blocks: [{ kind: 'usda', file: ANIM, text: exportToString(scene.files[ANIM]).trimEnd(), mark: 'over "Crate"', wrap: false }],
        },
        {
          name: t('La liste des sublayers', 'The list of sublayers'),
          value: `root = stage.GetRootLayer()\n\nroot.subLayerPaths\u200b.append(\u200b"${LIGHTING}")\n\nroot.subLayerPaths\u200b.append(\u200b"${ANIM}")`,
          note: t('Une métadonnée du root layer : des noms de fichiers.', 'A metadata of the root layer: file names.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: header(exportToString(scene.files[ROOT_LAYER])) + '\n…', markBlock: 'subLayers', wrap: false }],
        },
        {
          name: t('Le layer stack', 'The layer stack'),
          value: `stage.GetLayerStack(\u200bincludeSessionLayers=False)\n\n→ ${getLayerStack(scene, false).map((l) => `{{ciel:${l.name}}}`).join(', ')}`,
          note: t('Le root layer d\'abord, puis ses sublayers dans l\'ordre de la liste.', 'The root layer first, then its sublayers in the order of the list.'),
          blocks: [{ kind: 'layers', layers: layerRows(stage) }],
        },
      ];
    },
    oneOpinion: ({ t }) => {
      const stage = buildStage();
      const crate = stage.getPrimAtPath(CRATE)!;
      return [
        {
          name: t('Qui parle de la rotation de Crate', 'Who talks about the rotation of Crate'),
          value: `rotation = crate\u200b.GetAttribute(\u200b"${ROTATE}")\n\nrotation.GetPropertyStack()\n\n→ ${propertyStackLayers(crate, ROTATE).length} spec, ${t('dans', 'in')} {{ciel:${propertyStackLayers(crate, ROTATE)[0]}}}`,
          note: t('Un spec par layer qui écrit l\'attribut.', 'One spec per layer that writes the attribute.'),
          blocks: [{ kind: 'layers', layers: layerRows(stage, CRATE, ROTATE) }],
        },
        {
          name: t('La valeur lue sur le stage', 'The value read on the stage'),
          value: `rotation.Get() → {{rose:${read(stage, CRATE, ROTATE)}}}`,
          note: t('Aucun autre layer n\'en parle : l\'opinion de anim.usda s\'applique. Crate tourne.', 'No other layer talks about it: the opinion of anim.usda applies. Crate turns.'),
          blocks: [{ kind: 'sketch', stage, ghost: startStage(), mark: [CRATE], bounds: [-4.5, -1.5, 2.5, 4.5] }],
        },
      ];
    },
    twoSublayers: ({ t, ui }) => {
      const scene = buildScene(String(ui.first));
      const stage = composeStage(scene);
      const pole = stage.getPrimAtPath(POLE)!;
      const value = read(stage, POLE, VISIBILITY);
      return [
        {
          name: t('Deux opinions sur la visibility de Pole', 'Two opinions about the visibility of Pole'),
          value: `visibility = pole\u200b.GetAttribute(\u200b"${VISIBILITY}")\n\nvisibility.GetPropertyStack()\n\n→ ${propertyStackLayers(pole, VISIBILITY).map((l) => `{{ciel:${l}}}`).join(', ')}`,
          note: t('Le plus fort d\'abord : celui que la liste cite en premier.', 'Strongest first: the one the list names first.'),
          blocks: [
            { kind: 'choice', id: 'first', label: t('En tête de liste', 'First in the list'), options: [{ value: LIGHTING, label: LIGHTING }, { value: ANIM, label: ANIM }] },
            { kind: 'usda', file: ROOT_LAYER, text: header(exportToString(scene.files[ROOT_LAYER])) + '\n…', markBlock: 'subLayers', wrap: false },
          ],
        },
        {
          name: t('La valeur lue sur le stage', 'The value read on the stage'),
          value: `visibility.Get() → {{rose:${value}}}`,
          note: value === 'inherited' ? t('L\'opinion de lighting.usda gagne : Pole se dessine.', 'The opinion of lighting.usda wins: Pole is drawn.') : t('L\'opinion de anim.usda gagne : Pole ne se dessine plus.', 'The opinion of anim.usda wins: Pole is no longer drawn.'),
          blocks: [
            { kind: 'layers', layers: layerRows(stage, POLE, VISIBILITY), result: `visibility → ${value}` },
            { kind: 'sketch', stage, ghost: startStage(), bounds: [-4.5, -1.5, 5.5, 4.5] },
          ],
        },
      ];
    },
    rootFirst: ({ t }) => {
      const stage = buildStage();
      const ball = stage.getPrimAtPath(BALL)!;
      return [
        {
          name: t('Deux opinions sur la translation de Ball', 'Two opinions about the translation of Ball'),
          value: `translation = ball\u200b.GetAttribute(\u200b"${TRANSLATE}")\n\ntranslation.GetPropertyStack()\n\n→ ${propertyStackLayers(ball, TRANSLATE).map((l) => `{{ciel:${l}}}`).join(', ')}`,
          note: t('shot.usda écrit cette translation depuis la leçon Transformations.', 'shot.usda has written this translation since the Transforms lesson.'),
          blocks: [{ kind: 'layers', layers: layerRows(stage, BALL, TRANSLATE) }],
        },
        {
          name: t('La valeur lue sur le stage', 'The value read on the stage'),
          value: `translation.Get() → {{rose:${read(stage, BALL, TRANSLATE)}}}`,
          note: t('Le root layer passe avant ses sublayers. Pour que anim.usda décide, shot.usda ne doit plus écrire cet attribut.', 'The root layer comes before its sublayers. For anim.usda to decide, shot.usda must stop writing this attribute.'),
          blocks: [{ kind: 'usda', file: ANIM, text: exportPrimToString(stage.scene!.files[ANIM].getPrimAtPath(BALL)!), mark: 'double3' }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/08_sublayers.py' },
  lexicon: ['sublayer', 'layerStack', 'over', 'layer', 'rootLayer', 'opinion', 'primSpec'],
  reference: { label: 'SubLayers (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-sublayers' },
  texts: {
    fr: {
      title: 'Sublayers et layer stack',
      ideas: [
        "**Un layer peut citer d'autres layers : ses {{terme:sublayers}}.**\n\nLe {{ciel:root layer}} liste des fichiers. Chacun apporte ses {{terme:opinions}} sur les mêmes {{or:prims}}, avec des `over`.",
        "**Le {{terme:layer stack}} range ces layers du plus fort au plus faible.**\n\nLe {{ciel:root layer}} vient en tête. Ses sublayers suivent, dans l'ordre de la liste.",
        "**Pour chaque {{orange:attribut}}, l'opinion du layer le plus fort gagne.**\n\nLes autres opinions restent dans leurs fichiers. Le {{turquoise:stage}} ne les efface pas : il ne les retient pas.",
        "**Un layer plus faible complète ce que les plus forts n'écrivent pas.**\n\nLe {{or:prim}} du {{turquoise:stage}} réunit les opinions de tous les layers, attribut par attribut.",
      ],
      cases: [
        { title: 'Deux fichiers de plus', text: 'Le script crée `anim.usda` et `lighting.usda`, puis les cite dans `shot.usda`.', worked: 'newLayers' },
        { title: 'Une seule opinion', text: 'Seul `anim.usda` parle de la rotation de Crate.', worked: 'oneOpinion' },
        { title: 'Deux sublayers en désaccord', text: '`anim.usda` cache Pole, `lighting.usda` le montre. Change l\'ordre de la liste.', worked: 'twoSublayers' },
        { title: 'Le root layer contre un sublayer', text: '`anim.usda` propose une autre translation pour Ball.', worked: 'rootFirst' },
      ],
      code:
        "`Usd.Stage.CreateNew(fichier)` crée un layer de plus. `OverridePrim(path)` y écrit un `over` : un {{terme:prim spec}} qui ne définit pas le {{or:prim}}, il porte des opinions sur lui. Les classes de schéma (`UsdGeom.Xformable`, `UsdGeom.Imageable`) écrivent ensuite les attributs dans ce layer.\n\n`layer.subLayerPaths` est la liste des {{terme:sublayers}} d'un layer : `append(fichier)` en ajoute un à la fin, donc plus faible que les précédents.\n\n`stage.GetLayerStack()` rend les layers du {{turquoise:stage}}, du plus fort au plus faible. `attribut.GetPropertyStack()` rend les opinions sur un attribut dans le même ordre, et `prim.GetPrimStack()` les prim specs d'un prim. Chaque spec connaît son layer : `spec.layer`.",
      render:
        "Choisis un {{or:prim}} : le cadre « Dans les layers » montre ce que chaque {{ciel:layer}} écrit pour lui, le plus fort en haut. Dans le tableau, chaque {{rose:valeur}} écrite porte le nom du layer d'où elle vient. Change une valeur : elle s'écrit dans `shot.usda`, le root layer, et passe avant les sublayers.",
      backstage:
        "Les trois fichiers du plan, un onglet chacun. Dans `shot.usda`, inverse les deux lignes de `subLayers` : Pole disparaît, car `anim.usda` devient le plus fort. Dans `anim.usda`, change la rotation de Crate : aucun autre layer n'en parle, la caisse suit.",
      params: {},
    },
    en: {
      title: 'Sublayers and the layer stack',
      ideas: [
        '**A layer can list other layers: its {{terme:sublayers}}.**\n\nThe {{ciel:root layer}} lists files. Each one brings its {{terme:opinions}} about the same {{or:prims}}, with `over`.',
        '**The {{terme:layer stack}} orders these layers from strongest to weakest.**\n\nThe {{ciel:root layer}} comes first. Its sublayers follow, in the order of the list.',
        '**For each {{orange:attribute}}, the opinion of the strongest layer wins.**\n\nThe other opinions stay in their files. The {{turquoise:stage}} does not erase them: it does not keep them.',
        '**A weaker layer fills in what the stronger ones do not write.**\n\nThe {{or:prim}} of the {{turquoise:stage}} gathers the opinions of every layer, attribute by attribute.',
      ],
      cases: [
        { title: 'Two more files', text: 'The script creates `anim.usda` and `lighting.usda`, then lists them in `shot.usda`.', worked: 'newLayers' },
        { title: 'A single opinion', text: 'Only `anim.usda` talks about the rotation of Crate.', worked: 'oneOpinion' },
        { title: 'Two sublayers that disagree', text: '`anim.usda` hides Pole, `lighting.usda` shows it. Change the order of the list.', worked: 'twoSublayers' },
        { title: 'The root layer against a sublayer', text: '`anim.usda` proposes another translation for Ball.', worked: 'rootFirst' },
      ],
      code:
        '`Usd.Stage.CreateNew(file)` creates one more layer. `OverridePrim(path)` writes an `over` in it: a {{terme:prim spec}} that does not define the {{or:prim}}, it carries opinions about it. The schema classes (`UsdGeom.Xformable`, `UsdGeom.Imageable`) then write the attributes in that layer.\n\n`layer.subLayerPaths` is the list of the {{terme:sublayers}} of a layer: `append(file)` adds one at the end, hence weaker than the previous ones.\n\n`stage.GetLayerStack()` returns the layers of the {{turquoise:stage}}, from strongest to weakest. `attribute.GetPropertyStack()` returns the opinions about an attribute in the same order, and `prim.GetPrimStack()` the prim specs of a prim. Each spec knows its layer: `spec.layer`.',
      render:
        'Pick a {{or:prim}}: the “In the layers” frame shows what each {{ciel:layer}} writes for it, strongest on top. In the table, each written {{rose:value}} carries the name of the layer it comes from. Change a value: it is written in `shot.usda`, the root layer, and comes before the sublayers.',
      backstage:
        'The three files of the shot, one tab each. In `shot.usda`, swap the two lines of `subLayers`: Pole disappears, because `anim.usda` becomes the strongest. In `anim.usda`, change the rotation of Crate: no other layer talks about it, the crate follows.',
      params: {},
    },
  },
};

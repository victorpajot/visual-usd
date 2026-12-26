import { addInherit } from '../../engine/arcs';
import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { Stage, type Prim } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import type { LayerRow } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as variantsLesson } from '../13-variants';
import { BARREL_FILE, BODY1, BODY2 } from '../11-references';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/14_inherits.py?raw';

const CLASS = '/_class_Prop';
const BARREL_CLASS = '/_class_Barrel';
const CONE = '/Set/Props/Cone';
const BALL = '/Set/Props/Ball';
const COLOR = 'primvars:displayColor';
const CLASS_COLORS: Record<string, [number, number, number]> = { yellow: [1, 1, 0], magenta: [1, 0, 1], cyan: [0, 1, 1] };

/** Le stage que le script ouvre : le plan tel que la leçon 13 l'a laissé. */
export function startStage(): Stage {
  return endStage(variantsLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, Cone hérite de _class_Prop ;
 * 2, Ball aussi ; 3, la class change de couleur (`classColor`) ; 4, Barrel hérite de _class_Barrel dans
 * barrel.usda ; 5, le plan écrit une couleur sur _class_Barrel/Body.
 */
export function buildScene(steps = 5, classColor = 'magenta'): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  if (steps >= 1) addInherit(root.getPrimAtPath(CONE)!, CLASS);
  if (steps >= 2) addInherit(root.getPrimAtPath(BALL)!, CLASS);
  if (steps >= 3) setAttribute(root.getPrimAtPath(CLASS)!, COLOR, [CLASS_COLORS[classColor]]);
  if (steps >= 4) {
    const asset = scene.files[BARREL_FILE];
    asset.createClassPrim(BARREL_CLASS);
    addInherit(asset.getPrimAtPath('/Barrel')!, BARREL_CLASS);
  }
  if (steps >= 5) {
    const body = root.overridePrim(`${BARREL_CLASS}/Body`);
    createAttribute(body, COLOR, 'color3f[]');
    setAttribute(body, COLOR, [[0.5, 0.5, 0.5]]);
  }
  return scene;
}

export function buildStage(steps = 5, classColor = 'magenta'): Stage {
  return composeStage(buildScene(steps, classColor));
}

const displayName = (layer: string) => layer.split('/').pop()!;
const read = (stage: Stage, path: string, name: string) => {
  const view = getAttribute(stage.getPrimAtPath(path)!, name);
  return view && view.value !== undefined ? pythonText(view.typeName, view.value) : 'None';
};
const specText = (stage: Stage, path: string, file = ROOT_LAYER) => exportPrimToString(stage.scene!.files[file].getPrimAtPath(path)!);
/** Les opinions sur la couleur d'un prim : chaque prim spec qui en écrit une, avec le path où il l'écrit. */
const colorRows = (prim: Prim): LayerRow[] => {
  const written = prim.stack!.filter((s) => s.spec.attributes.some((a) => a.name === COLOR && a.value !== undefined));
  return written.map((s, k) => ({ name: displayName(s.layer), note: s.path ?? prim.path, opinion: s.spec.attributes.find((a) => a.name === COLOR)!.value, wins: k === 0 }));
};
const BOUNDS: [number, number, number, number] = [-8.5, -1, 10, 4.5];

export const lesson: LessonModule = {
  id: 'inherits',
  order: 14,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : la couleur de Cone avant et après l'inherit, celle de Ball et ses
  // opinions, les deux après le changement de la class, les deux tonneaux, les prim specs du corps de Barrel1.
  results: (stage) => {
    const colorOf = (s: Stage, path: string) => getAttribute(s.getPrimAtPath(path)!, COLOR)?.value ?? null;
    const ball = stage.getPrimAtPath(BALL)!;
    const body = stage.getPrimAtPath(BODY1)!;
    return [
      colorOf(composeStage(buildScene(0)), CONE),
      colorOf(composeStage(buildScene(1)), CONE),
      colorOf(stage, BALL),
      ball.attributes.find((a) => a.name === COLOR)!.stack!.map((s) => ball.stack!.find((site) => site.spec.attributes.includes(s.spec))!.path ?? ball.path),
      [colorOf(stage, CONE), colorOf(stage, BALL)],
      [colorOf(stage, BODY1), colorOf(stage, BODY2)],
      body.stack!.map((s) => [displayName(s.layer), s.path ?? body.path]),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  focusPrim: CLASS,
  controls: { classColor: 'magenta' },
  ideaFigures: ['inherit', 'broadcast', 'localWins', 'assetClass'],
  ideaCaptures: [
    {
      src: '/captures/inherits-composition.png',
      width: 860,
      height: 270,
      caption: {
        fr: 'Dans usdview, Cone est sélectionné. L\'onglet Composition montre l\'arc inherit vers `/_class_Prop`, après les layers du plan.',
        en: 'In usdview, Cone is selected. The Composition tab shows the inherit arc to `/_class_Prop`, after the layers of the shot.',
      },
    },
    null,
    null,
    null,
  ],
  figures: {
    inherit: () => {
      const stage = buildStage(1, 'yellow');
      return [
        { kind: 'usda', file: ROOT_LAYER, text: specText(stage, CONE), mark: 'inherits' },
        { kind: 'usda', file: ROOT_LAYER, text: specText(stage, CLASS) },
      ];
    },
    broadcast: ({ t }) => {
      const stage = buildStage(3);
      return [
        {
          kind: 'rows',
          title: t('Les prims qui héritent de {{or:_class_Prop}}, et leur couleur', 'The prims that inherit from {{or:_class_Prop}}, and their colour'),
          rows: [
            { left: `{{vert:${CLASS}}}`, right: `{{rose:${read(stage, CLASS, COLOR)}}}`, tag: 'class', tone: 'or', on: true },
            { left: `{{vert:${CONE}}}`, right: `{{rose:${read(stage, CONE, COLOR)}}}`, tag: 'inherit', tone: 'ciel' },
            { left: `{{vert:${BALL}}}`, right: `{{rose:${read(stage, BALL, COLOR)}}}`, tag: 'inherit', tone: 'ciel' },
          ],
        },
        { kind: 'sketch', stage, mark: [CONE, BALL], bounds: BOUNDS },
      ];
    },
    localWins: ({ t }) => {
      const stage = buildStage(3);
      return [
        {
          kind: 'layers',
          title: t('Ball · {{orange:primvars:displayColor}}', 'Ball · {{orange:primvars:displayColor}}'),
          layers: colorRows(stage.getPrimAtPath(BALL)!),
          result: `primvars:displayColor → ${read(stage, BALL, COLOR)}`,
        },
      ];
    },
    assetClass: ({ t }) => {
      const stage = buildStage();
      return [
        {
          kind: 'layers',
          title: t('Barrel1/Body · {{orange:primvars:displayColor}}', 'Barrel1/Body · {{orange:primvars:displayColor}}'),
          layers: colorRows(stage.getPrimAtPath(BODY1)!),
          result: `primvars:displayColor → ${read(stage, BODY1, COLOR)}`,
        },
      ];
    },
  },
  worked: {
    oneInherit: ({ t }) => {
      const before = buildStage(0);
      const stage = buildStage(1, 'yellow');
      const cone = stage.getPrimAtPath(CONE)!;
      return [
        {
          name: t('Un inherit sur Cone', 'An inherit on Cone'),
          value: `cone.GetInherits()\u200b.AddInherit({{vert:"${CLASS}"}})`,
          note: t('Le prim nomme la class par son path. Elle vit dans le même fichier, sous le root.', 'The prim names the class by its path. It lives in the same file, under the root.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: specText(stage, CONE), mark: 'inherits' }],
        },
        {
          name: t('La couleur de Cone', 'The colour of Cone'),
          value: `couleur_cone.Get() → {{rose:${read(before, CONE, COLOR)}}}\n\ncouleur_cone.Get() → {{rose:${read(stage, CONE, COLOR)}}}`,
          note: t('Avant l\'inherit, puis après : Cone n\'écrit pas de couleur, celle de la class s\'applique.', 'Before the inherit, then after: Cone writes no colour, the one of the class applies.'),
          blocks: [{ kind: 'sketch', stage, mark: [CONE], bounds: BOUNDS }],
        },
        {
          name: t('Les prim specs de Cone', 'The prim specs of Cone'),
          value: '[[spec.layer.GetDisplayName(), str(spec.path)] for spec in cone.GetPrimStack()]',
          note: t('Les siens d\'abord, dans chaque layer du plan. Celui de la class vient ensuite : il est plus faible.', 'Its own first, in each layer of the shot. The one of the class comes next: it is weaker.'),
          blocks: [
            {
              kind: 'rows',
              rows: cone.stack!.map((s) => ({ left: `{{ciel:${displayName(s.layer)}}}`, right: `{{vert:${s.path ?? cone.path}}}`, tag: s.path ? 'inherit' : t('local', 'local'), tone: 'ciel' as const })),
            },
          ],
        },
      ];
    },
    manyPrims: ({ t, ui }) => {
      const stage = buildStage(3, String(ui.classColor));
      return [
        {
          name: t('Ball hérite de la même class', 'Ball inherits from the same class'),
          value: `balle.GetInherits()\u200b.AddInherit({{vert:"${CLASS}"}})\n\ncouleur_balle.Get() → {{rose:${read(stage, BALL, COLOR)}}}`,
          note: t('Ball écrit sa couleur sur le prim : elle gagne sur celle de la class.', 'Ball writes its colour on the prim: it wins over the one of the class.'),
          blocks: [{ kind: 'layers', layers: colorRows(stage.getPrimAtPath(BALL)!) }],
        },
        {
          name: t('Une opinion sur la class', 'An opinion on the class'),
          value: `classe.GetAttribute(\u200b"${COLOR}")\u200b.Set({{rose:${pythonText('color3f[]', [CLASS_COLORS[String(ui.classColor)]])}}})`,
          note: t('Change la couleur de la class : une seule opinion, écrite une fois.', 'Change the colour of the class: a single opinion, written once.'),
          blocks: [
            {
              kind: 'choice',
              id: 'classColor',
              label: '_class_Prop',
              options: [
                { value: 'magenta', label: '(1, 0, 1)' },
                { value: 'yellow', label: '(1, 1, 0)' },
                { value: 'cyan', label: '(0, 1, 1)' },
              ],
            },
            { kind: 'usda', file: ROOT_LAYER, text: specText(stage, CLASS), mark: COLOR },
          ],
        },
        {
          name: t('Les prims qui en héritent', 'The prims that inherit from it'),
          value: `couleur_cone.Get() → {{rose:${read(stage, CONE, COLOR)}}}\n\ncouleur_balle.Get() → {{rose:${read(stage, BALL, COLOR)}}}`,
          note: t('Cone suit la class. Ball garde sa couleur.', 'Cone follows the class. Ball keeps its colour.'),
          blocks: [{ kind: 'sketch', stage, mark: [CONE, BALL], bounds: BOUNDS }],
        },
      ];
    },
    assetClassCase: ({ t }) => {
      const stage = buildStage();
      const body = stage.getPrimAtPath(BODY1)!;
      return [
        {
          name: t('Une class dans l\'asset', 'A class in the asset'),
          value: `asset.CreateClassPrim({{vert:"${BARREL_CLASS}"}})\n\ntonneau.GetInherits()\u200b.AddInherit({{vert:"${BARREL_CLASS}"}})`,
          note: t('Dans barrel.usda, Barrel hérite d\'une class vide : une place prévue pour des opinions à venir.', 'In barrel.usda, Barrel inherits from an empty class: a place set aside for opinions to come.'),
          blocks: [{ kind: 'usda', file: BARREL_FILE, text: `${specText(stage, BARREL_CLASS, BARREL_FILE)}\n${specText(stage, '/Barrel', BARREL_FILE)}`, mark: 'inherits' }],
        },
        {
          name: t('Le plan écrit sur cette class', 'The shot writes on that class'),
          value: `corps_classe = stage.OverridePrim(\u200b{{vert:"${BARREL_CLASS}/Body"}})\n\nUsdGeom.Gprim(corps_classe)\u200b.CreateDisplayColorAttr(\u200b{{rose:[(0.5, 0.5, 0.5)]}})`,
          note: t('Un `over` au même path, dans shot.usda. Le plan ne touche ni à l\'asset ni aux tonneaux.', 'An `over` at the same path, in shot.usda. The shot touches neither the asset nor the barrels.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString({ ...stage.scene!.files[ROOT_LAYER].getPrimAtPath(BARREL_CLASS)!, children: [] }).replace('{\n}', `{\n${specText(stage, `${BARREL_CLASS}/Body`).replace(/^/gm, '    ')}}`), mark: COLOR }],
        },
        {
          name: t('Les tonneaux du plan', 'The barrels of the shot'),
          value: `couleur_1.Get() → {{rose:${read(stage, BODY1, COLOR)}}}\n\ncouleur_2.Get() → {{rose:${read(stage, BODY2, COLOR)}}}`,
          note: t('Barrel1 prend la couleur de la class : elle gagne sur celle de l\'asset. Barrel2 garde la couleur que le plan écrit sur lui.', 'Barrel1 takes the colour of the class: it wins over the one of the asset. Barrel2 keeps the colour the shot writes on it.'),
          blocks: [
            { kind: 'layers', layers: colorRows(body) },
            { kind: 'sketch', stage, mark: [BODY1, BODY2], bounds: BOUNDS },
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/14_inherits.py' },
  lexicon: ['inherit', 'classPrim', 'opinion', 'primSpec', 'asset'],
  reference: { label: 'Inherits (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-inherits' },
  texts: {
    fr: {
      title: 'Inherits',
      ideas: [
        "**Un {{terme:inherit}} ajoute à un {{or:prim}} les opinions d'une {{terme:class}}.**\n\nLe prim nomme la class par son {{vert:path}}. Ce qu'elle écrit vaut pour lui, comme s'il l'écrivait lui-même, en plus faible.",
        "**Une opinion écrite sur la class vaut pour tous les prims qui en héritent.**\n\nElle s'écrit une fois. Chaque prim la reçoit, et la suit quand elle change.",
        "**Une opinion écrite sur le prim gagne sur celle de la class.**\n\nLa class donne la valeur commune. Un prim garde la sienne en l'écrivant.",
        "**Le plan peut écrire sur la class d'un asset.**\n\nChaque prim du plan qui référence cet asset reçoit l'opinion : elle gagne sur celles de l'asset, sans modifier son fichier.",
      ],
      cases: [
        { title: 'Hériter d\'une class', text: 'Cone n\'a pas de couleur. La class `_class_Prop` en porte une.', worked: 'oneInherit' },
        { title: 'Une class, plusieurs prims', text: 'Ball hérite de la même class, puis la class change de couleur.', worked: 'manyPrims' },
        { title: 'La class d\'un asset', text: 'Le tonneau prévoit sa class. Le plan y écrit pour tous ses tonneaux.', worked: 'assetClassCase' },
      ],
      code:
        "`prim.GetInherits()` rend l'objet qui gère la liste d'{{terme:inherit}} du {{or:prim}} ; `AddInherit(path)` y ajoute le path d'une {{terme:class}}.\n\n`stage.CreateClassPrim(path)` crée une class. `stage.OverridePrim(path)` écrit un `over` : c'est ainsi que le plan écrit sur la class d'un asset, au même path, sans la définir.\n\n`attr.GetPropertyStack()` rend les opinions d'un attribut, de la plus forte à la plus faible : celle du prim, puis celle de la class.",
      render:
        "La class `_class_Prop` est choisie dans l'arbre. Change sa couleur : Cone suit, Ball garde la sienne. Choisis ensuite Ball et touche `Clear()` sur sa couleur : la couleur de la class s'applique.",
      backstage:
        "Dans `shot.usda`, ajoute `prepend inherits = </_class_Prop>` entre parenthèses après `def Cube \"Crate\"` : sa couleur ne change pas, elle est écrite sur le prim. Efface la couleur de `_class_Barrel` : Barrel1 reprend celle de l'asset.",
      params: {},
    },
    en: {
      title: 'Inherits',
      ideas: [
        '**An {{terme:inherit}} adds the opinions of a {{terme:class}} to a {{or:prim}}.**\n\nThe prim names the class by its {{vert:path}}. What the class writes holds for the prim, as if it wrote it itself, only weaker.',
        '**An opinion written on the class holds for every prim that inherits from it.**\n\nIt is written once. Each prim receives it, and follows it when it changes.',
        '**An opinion written on the prim wins over the one of the class.**\n\nThe class gives the common value. A prim keeps its own by writing it.',
        '**The shot can write on the class of an asset.**\n\nEach prim of the shot that references that asset receives the opinion: it wins over those of the asset, without changing its file.',
      ],
      cases: [
        { title: 'Inheriting from a class', text: 'Cone has no colour. The class `_class_Prop` holds one.', worked: 'oneInherit' },
        { title: 'One class, several prims', text: 'Ball inherits from the same class, then the class changes colour.', worked: 'manyPrims' },
        { title: 'The class of an asset', text: 'The barrel provides its class. The shot writes on it for all its barrels.', worked: 'assetClassCase' },
      ],
      code:
        '`prim.GetInherits()` returns the object that manages the {{terme:inherit}} list of the {{or:prim}}; `AddInherit(path)` adds the path of a {{terme:class}} to it.\n\n`stage.CreateClassPrim(path)` creates a class. `stage.OverridePrim(path)` writes an `over`: that is how the shot writes on the class of an asset, at the same path, without defining it.\n\n`attr.GetPropertyStack()` returns the opinions of an attribute, from strongest to weakest: the one of the prim, then the one of the class.',
      render:
        'The class `_class_Prop` is selected in the tree. Change its colour: Cone follows, Ball keeps its own. Then select Ball and tap `Clear()` on its colour: the colour of the class applies.',
      backstage:
        'In `shot.usda`, add `prepend inherits = </_class_Prop>` between parentheses after `def Cube "Crate"`: its colour does not change, it is written on the prim. Delete the colour of `_class_Barrel`: Barrel1 takes back the one of the asset.',
      params: {},
    },
  },
};

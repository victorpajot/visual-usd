import { addInherit, addReference, addSpecialize } from '../../engine/arcs';
import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { Stage, type Prim } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import { addXformOp } from '../../engine/xform';
import type { LayerRow } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as inheritsLesson } from '../14-inherits';
import { BARREL_FILE, BODY1 } from '../11-references';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/15_specializes.py?raw';

const BASE = '/Barrel';
const TALL = '/TallBarrel';
const BARREL3 = '/Set/Props/Barrel3';
const BODY3 = `${BARREL3}/Body`;
type Arc = 'specializes' | 'inherits';

/** Le stage que le script ouvre : le plan tel que la leçon 14 l'a laissé. */
export function startStage(): Stage {
  return endStage(inheritsLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, TallBarrel spécialise Barrel dans
 * barrel.usda ; 2, il écrit sa hauteur ; 3, Barrel3 référence TallBarrel ; 4, le plan écrit sur /Barrel/Body.
 * `arc` : l'arc écrit sur TallBarrel ; un inherit sert à la comparaison du dernier cas pratique.
 */
export function buildScene(steps = 4, arc: Arc = 'specializes'): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  const asset = scene.files[BARREL_FILE];
  if (steps >= 1) (arc === 'specializes' ? addSpecialize : addInherit)(asset.definePrim(TALL), BASE);
  if (steps >= 2) {
    const body = asset.overridePrim(`${TALL}/Body`);
    createAttribute(body, 'height', 'double');
    setAttribute(body, 'height', 3);
  }
  if (steps >= 3) {
    const third = root.definePrim(BARREL3);
    addReference(third, BARREL_FILE, TALL);
    addXformOp(third, 'translate', [-7, 1.5, 0]);
  }
  if (steps >= 4) {
    const body = root.overridePrim(`${BASE}/Body`);
    createAttribute(body, 'radius', 'double');
    setAttribute(body, 'radius', 1);
    createAttribute(body, 'height', 'double');
    setAttribute(body, 'height', 5);
  }
  return scene;
}

export function buildStage(steps = 4, arc: Arc = 'specializes'): Stage {
  return composeStage(buildScene(steps, arc));
}

/** Le stage de l'asset ouvert seul, comme `Usd.Stage.Open("assets/barrel.usda")`. */
const assetStage = (scene: Scene): Stage => composeStage({ root: BARREL_FILE, files: { [BARREL_FILE]: scene.files[BARREL_FILE] } });

const displayName = (layer: string) => layer.split('/').pop()!;
const value = (stage: Stage, path: string, name: string) => getAttribute(stage.getPrimAtPath(path)!, name)?.value ?? null;
const read = (stage: Stage, path: string, name: string) => {
  const view = getAttribute(stage.getPrimAtPath(path)!, name);
  return view && view.value !== undefined ? pythonText(view.typeName, view.value) : 'None';
};
const specText = (stage: Stage, path: string, file = ROOT_LAYER) => exportPrimToString(stage.scene!.files[file].getPrimAtPath(path)!);
/** Un prim spec et, à l'intérieur, celui de son enfant Body. */
const withBody = (stage: Stage, path: string, file: string) => {
  const spec = stage.scene!.files[file].getPrimAtPath(path)!;
  const body = spec.children.find((c) => c.name === 'Body');
  const outer = exportPrimToString({ ...spec, children: [] });
  return body ? outer.replace(/\{\n\}\s*$/, `{\n${exportPrimToString(body).replace(/^(?=.)/gm, '    ')}}\n`) : outer;
};
/** Les opinions sur un attribut d'un prim : chaque prim spec qui en écrit une, avec le path où il l'écrit. */
const opinionRows = (prim: Prim, name: string): LayerRow[] => {
  const written = prim.stack!.filter((s) => s.spec.attributes.some((a) => a.name === name && a.value !== undefined));
  return written.map((s, k) => ({ name: displayName(s.layer), note: s.path ?? prim.path, opinion: String(s.spec.attributes.find((a) => a.name === name)!.value), wins: k === 0 }));
};
const BOUNDS: [number, number, number, number] = [-11, -1, 10, 5];

export const lesson: LessonModule = {
  id: 'specializes',
  order: 15,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : la hauteur et le rayon de TallBarrel dans l'asset, ceux de Barrel3
  // avant et après l'over du plan sur Barrel, les opinions sur sa hauteur, la hauteur et le rayon de Barrel1.
  results: (stage) => {
    const pair = (s: Stage, path: string) => [value(s, path, 'height'), value(s, path, 'radius')];
    const body = stage.getPrimAtPath(BODY3)!;
    return [
      pair(assetStage(buildScene(2)), `${TALL}/Body`),
      pair(buildStage(3), BODY3),
      pair(stage, BODY3),
      body.stack!.filter((s) => s.spec.attributes.some((a) => a.name === 'height')).map((s) => [displayName(s.layer), s.path ?? body.path]),
      pair(stage, BODY1),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  focusPrim: BODY3,
  controls: { arc: 'specializes' },
  ideaFigures: ['specialize', 'weakest', 'shotOnBase', 'versusInherit'],
  ideaCaptures: [
    {
      src: '/captures/specializes-composition.png',
      width: 860,
      height: 522,
      caption: {
        fr: 'Dans usdview, le Body de Barrel3 est sélectionné. L\'onglet Composition montre la reference vers TallBarrel, puis les arcs specialize vers Barrel : celui du plan, puis celui de l\'asset.',
        en: 'In usdview, the Body of Barrel3 is selected. The Composition tab shows the reference to TallBarrel, then the specialize arcs to Barrel: the one of the shot, then the one of the asset.',
      },
    },
    null,
    null,
    null,
  ],
  figures: {
    specialize: () => {
      const stage = buildStage(2);
      return [{ kind: 'usda', file: BARREL_FILE, text: withBody(stage, TALL, BARREL_FILE), mark: 'specializes' }];
    },
    weakest: ({ t }) => {
      const stage = buildStage(3);
      return [
        {
          kind: 'layers',
          title: t('Barrel3/Body · {{orange:height}}', 'Barrel3/Body · {{orange:height}}'),
          layers: opinionRows(stage.getPrimAtPath(BODY3)!, 'height'),
          result: `height → ${read(stage, BODY3, 'height')}`,
        },
      ];
    },
    shotOnBase: ({ t }) => {
      const stage = buildStage();
      return [
        {
          kind: 'layers',
          title: t('Barrel3/Body · {{orange:radius}}', 'Barrel3/Body · {{orange:radius}}'),
          layers: opinionRows(stage.getPrimAtPath(BODY3)!, 'radius'),
          result: `radius → ${read(stage, BODY3, 'radius')}`,
        },
      ];
    },
    versusInherit: ({ t }) =>
      (['specializes', 'inherits'] as Arc[]).map((arc) => {
        const stage = buildStage(4, arc);
        return {
          kind: 'layers' as const,
          title: t(`Avec \`${arc}\` · {{orange:height}}`, `With \`${arc}\` · {{orange:height}}`),
          layers: opinionRows(stage.getPrimAtPath(BODY3)!, 'height'),
          result: `height → ${read(stage, BODY3, 'height')}`,
        };
      }),
  },
  worked: {
    oneSpecialize: ({ t }) => {
      const first = buildStage(1);
      const stage = buildStage(2);
      const asset = assetStage(stage.scene!);
      return [
        {
          name: t('Un specialize sur TallBarrel', 'A specialize on TallBarrel'),
          value: `tall_barrel = asset.DefinePrim({{vert:"${TALL}"}})\n\ntall_barrel.GetSpecializes()\u200b.AddSpecialize({{vert:"${BASE}"}})`,
          note: t('Dans barrel.usda, un nouveau prim nomme Barrel par son path. Il n\'écrit rien d\'autre.', 'In barrel.usda, a new prim names Barrel by its path. It writes nothing else.'),
          blocks: [{ kind: 'usda', file: BARREL_FILE, text: specText(first, TALL, BARREL_FILE), mark: 'specializes' }],
        },
        {
          name: t('Sa propre hauteur', 'Its own height'),
          value: `tall_body = asset.GetPrimAtPath(\u200b{{vert:"${TALL}/Body"}})\n\ntall_body.GetAttribute("height")\u200b.Set({{rose:3}})`,
          note: t('Body est déjà là : il vient de Barrel. `Set` écrit un `over` sous TallBarrel.', 'Body is already there: it comes from Barrel. `Set` writes an `over` under TallBarrel.'),
          blocks: [{ kind: 'usda', file: BARREL_FILE, text: withBody(stage, TALL, BARREL_FILE), mark: 'height' }],
        },
        {
          name: t('Ce que TallBarrel lit', 'What TallBarrel reads'),
          value: `height → {{rose:${read(asset, `${TALL}/Body`, 'height')}}}\n\nradius → {{rose:${read(asset, `${TALL}/Body`, 'radius')}}}`,
          note: t('Sa hauteur, et le rayon de Barrel : il n\'en écrit pas.', 'Its own height, and the radius of Barrel: it writes none.'),
          blocks: [
            { kind: 'layers', title: '{{orange:height}}', layers: opinionRows(asset.getPrimAtPath(`${TALL}/Body`)!, 'height') },
            { kind: 'layers', title: '{{orange:radius}}', layers: opinionRows(asset.getPrimAtPath(`${TALL}/Body`)!, 'radius') },
          ],
        },
      ];
    },
    inShot: ({ t }) => {
      const before = buildStage(3);
      const stage = buildStage();
      return [
        {
          name: t('Barrel3 référence TallBarrel', 'Barrel3 references TallBarrel'),
          value: `barrel3.GetReferences()\u200b.AddReference(\u200b{{ciel:"${BARREL_FILE}"}}, {{vert:"${TALL}"}})`,
          note: t('Un troisième tonneau dans le plan, plus haut que les deux autres.', 'A third barrel in the shot, taller than the other two.'),
          blocks: [{ kind: 'sketch', stage: before, mark: [BODY3], bounds: BOUNDS }],
        },
        {
          name: t('Le plan écrit sur Barrel', 'The shot writes on Barrel'),
          value: `barrel_body = UsdGeom.Cylinder(\u200bstage.OverridePrim(\u200b{{vert:"${BASE}/Body"}}))\n\nbarrel_body.CreateRadiusAttr({{rose:1}})\n\nbarrel_body.CreateHeightAttr({{rose:5}})`,
          note: t('Un `over` dans shot.usda, au path du prim de base, comme pour une class.', 'An `over` in shot.usda, at the path of the base prim, as for a class.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: withBody(stage, BASE, ROOT_LAYER), markBlock: 'over "Body"' }],
        },
      ];
    },
    whoWins: ({ t, ui }) => {
      const stage = buildStage();
      const compared = buildStage(4, ui.arc === 'inherits' ? 'inherits' : 'specializes');
      return [
        {
          name: t('Le rayon de Barrel3', 'The radius of Barrel3'),
          value: `radius.Get() → {{rose:${read(stage, BODY3, 'radius')}}}`,
          note: t('TallBarrel n\'écrit pas de rayon : l\'opinion du plan sur Barrel s\'applique.', 'TallBarrel writes no radius: the opinion of the shot on Barrel applies.'),
          blocks: [{ kind: 'layers', layers: opinionRows(stage.getPrimAtPath(BODY3)!, 'radius') }],
        },
        {
          name: t('Sa hauteur', 'Its height'),
          value: `height.Get() → {{rose:${read(compared, BODY3, 'height')}}}`,
          note: t(
            'TallBarrel écrit sa hauteur : elle passe avant celle du plan sur Barrel. Remplace le specialize par un inherit.',
            'TallBarrel writes its height: it comes before the one of the shot on Barrel. Replace the specialize with an inherit.',
          ),
          blocks: [
            {
              kind: 'choice',
              id: 'arc',
              label: 'TallBarrel',
              options: [
                { value: 'specializes', label: 'specializes' },
                { value: 'inherits', label: 'inherits' },
              ],
            },
            { kind: 'layers', layers: opinionRows(compared.getPrimAtPath(BODY3)!, 'height') },
            { kind: 'sketch', stage: compared, mark: [BODY3], bounds: BOUNDS },
          ],
        },
        {
          name: t('Un tonneau sans specialize', 'A barrel with no specialize'),
          value: `[height, radius] → {{rose:[${read(stage, BODY1, 'height')}, ${read(stage, BODY1, 'radius')}]}}`,
          note: t('Barrel1 référence Barrel. L\'`over` du plan sur `/Barrel` ne l\'atteint pas : une reference ne suit pas ce path dans le plan.', 'Barrel1 references Barrel. The `over` of the shot on `/Barrel` does not reach it: a reference does not follow that path in the shot.'),
          blocks: [{ kind: 'sketch', stage, mark: [BODY1], bounds: BOUNDS }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/15_specializes.py' },
  lexicon: ['specialize', 'inherit', 'reference', 'opinion', 'primSpec'],
  reference: { label: 'Specializes (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-specializes' },
  texts: {
    fr: {
      title: 'Specializes',
      ideas: [
        "**Un {{terme:specialize}} ajoute à un {{or:prim}} les opinions d'un prim de base.**\n\nLe prim nomme ce prim par son {{vert:path}}, comme pour un inherit. Il reçoit tout ce qu'il écrit, enfants compris.",
        "**Ces opinions sont les plus faibles de toutes.**\n\nTout ce que le prim écrit, et tout ce qu'il reçoit par un autre arc, passe avant. Le prim de base donne les valeurs de départ.",
        "**Le plan peut écrire sur le prim de base.**\n\nSon opinion vaut pour le prim là où celui-ci ne dit rien.",
        "**Ce que le prim écrit dans l'asset passe avant l'opinion du plan sur le prim de base.**\n\nAvec un inherit, c'est l'inverse : l'opinion du plan sur la class gagne sur celles de l'asset.",
      ],
      cases: [
        { title: 'Spécialiser un prim', text: 'Dans l\'asset, TallBarrel part de Barrel et change sa hauteur.', worked: 'oneSpecialize' },
        { title: 'Dans le plan', text: 'Un tonneau du plan référence TallBarrel, puis le plan écrit sur Barrel.', worked: 'inShot' },
        { title: 'Qui gagne', text: 'Le plan écrit un rayon et une hauteur sur Barrel. Barrel3 en reçoit une partie.', worked: 'whoWins' },
      ],
      code:
        "`prim.GetSpecializes()` rend l'objet qui gère la liste de {{terme:specialize}} du {{or:prim}} ; `AddSpecialize(path)` y ajoute le path du prim de base.\n\nLe reste est connu : `GetPrimAtPath` pour retrouver `Body`, que TallBarrel reçoit de Barrel, et `OverridePrim` pour écrire depuis le plan au path du prim de base.\n\n`attr.GetPropertyStack()` rend les opinions de la plus forte à la plus faible : celle de TallBarrel, celle du plan sur Barrel, celle de Barrel dans l'asset.",
      render:
        "Le `Body` de Barrel3 est choisi dans l'arbre. « Dans les layers » montre ses prim specs, du plus fort au plus faible. Change `height` : le plan écrit alors sur Barrel3, plus fort que tout le reste. `Clear()` rend la main à TallBarrel.",
      backstage:
        "Dans `shot.usda`, change `double radius = 1` sous `over \"Barrel\"` : Barrel3 suit. Change `double height = 5` : rien ne bouge, TallBarrel écrit la sienne dans l'asset.",
      params: {},
    },
    en: {
      title: 'Specializes',
      ideas: [
        '**A {{terme:specialize}} adds the opinions of a base prim to a {{or:prim}}.**\n\nThe prim names that prim by its {{vert:path}}, as for an inherit. It receives everything the base writes, children included.',
        '**Those opinions are the weakest of all.**\n\nEverything the prim writes, and everything it receives through another arc, comes first. The base prim gives the starting values.',
        '**The shot can write on the base prim.**\n\nIts opinion holds for the prim wherever the prim says nothing.',
        '**What the prim writes in the asset comes before the opinion of the shot on the base prim.**\n\nWith an inherit, it is the reverse: the opinion of the shot on the class wins over those of the asset.',
      ],
      cases: [
        { title: 'Specializing a prim', text: 'In the asset, TallBarrel starts from Barrel and changes its height.', worked: 'oneSpecialize' },
        { title: 'In the shot', text: 'A barrel of the shot references TallBarrel, then the shot writes on Barrel.', worked: 'inShot' },
        { title: 'Who wins', text: 'The shot writes a radius and a height on Barrel. Barrel3 receives part of it.', worked: 'whoWins' },
      ],
      code:
        '`prim.GetSpecializes()` returns the object that manages the {{terme:specialize}} list of the {{or:prim}}; `AddSpecialize(path)` adds the path of the base prim to it.\n\nThe rest is known: `GetPrimAtPath` to get `Body`, which TallBarrel receives from Barrel, and `OverridePrim` to write from the shot at the path of the base prim.\n\n`attr.GetPropertyStack()` returns the opinions from strongest to weakest: the one of TallBarrel, the one of the shot on Barrel, the one of Barrel in the asset.',
      render:
        'The `Body` of Barrel3 is selected in the tree. "In the layers" shows its prim specs, from strongest to weakest. Change `height`: the shot then writes on Barrel3, stronger than everything else. `Clear()` hands it back to TallBarrel.',
      backstage:
        'In `shot.usda`, change `double radius = 1` under `over "Barrel"`: Barrel3 follows. Change `double height = 5`: nothing moves, TallBarrel writes its own in the asset.',
      params: {},
    },
  },
};

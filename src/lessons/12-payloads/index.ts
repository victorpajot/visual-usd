import { addPayload } from '../../engine/arcs';
import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, findLoadable, isLoaded, sceneOf, type Scene } from '../../engine/compose';
import { Stage } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import { addXformOp } from '../../engine/xform';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as referencesLesson } from '../11-references';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/12_payloads.py?raw';

export const TREE_FILE = 'assets/tree.usda';
export const TREE1 = '/Set/Tree1';
const TRUNK1 = `${TREE1}/Trunk`;
const CROWN1 = `${TREE1}/Crown`;
const COLOR = 'primvars:displayColor';
const TRANSLATE = 'xformOp:translate';

/** Le stage que le script ouvre : le plan tel que la leçon 11 l'a laissé. */
export function startStage(): Stage {
  return endStage(referencesLesson);
}

/** assets/tree.usda : un Xform, un tronc et un feuillage sous lui. */
export function treeLayer(): Stage {
  const asset = Stage.createInMemory();
  asset.definePrim('/Tree', 'Xform');
  const trunk = asset.definePrim('/Tree/Trunk', 'Cylinder');
  setAttribute(trunk, 'axis', 'Y');
  setAttribute(trunk, 'height', 2);
  setAttribute(trunk, 'radius', 0.25);
  createAttribute(trunk, COLOR, 'color3f[]');
  setAttribute(trunk, COLOR, [[0.5, 0.25, 0]]);
  const crown = asset.definePrim('/Tree/Crown', 'Cone');
  setAttribute(crown, 'axis', 'Y');
  setAttribute(crown, 'height', 2);
  setAttribute(crown, 'radius', 1);
  createAttribute(crown, COLOR, 'color3f[]');
  setAttribute(crown, COLOR, [[0, 0.5, 0]]);
  addXformOp(crown, 'translate', [0, 2, 0]);
  asset.defaultPrimName = 'Tree';
  return asset;
}

/** Les fichiers du plan : Tree1 porte un payload vers tree.usda. `loaded` : faux, le stage ne charge pas ce payload. */
export function buildScene(loaded = true): Scene {
  const scene = sceneOf(startStage());
  scene.files[TREE_FILE] = treeLayer();
  const tree = scene.files[ROOT_LAYER].definePrim(TREE1);
  addPayload(tree, TREE_FILE);
  addXformOp(tree, 'translate', [8, 1, 0]);
  if (!loaded) scene.unloaded = [TREE1];
  return scene;
}

export function buildStage(loaded = true): Stage {
  return composeStage(buildScene(loaded));
}

const specText = (stage: Stage, path: string) => exportPrimToString(stage.scene!.files[ROOT_LAYER].getPrimAtPath(path)!);
const read = (stage: Stage, path: string, name: string) => {
  const view = getAttribute(stage.getPrimAtPath(path)!, name)!;
  return pythonText(view.typeName, view.value);
};
const BOUNDS: [number, number, number, number] = [-8.5, -1, 10, 4.5];

export const lesson: LessonModule = {
  id: 'payloads',
  order: 12,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : Tree1 chargé, puis déchargé ; le payload écrit ; un stage ouvert sans rien charger.
  results: (stage) => {
    const light = composeStage({ ...stage.scene!, unloaded: findLoadable(stage) });
    const tree = stage.getPrimAtPath(TREE1)!;
    const bare = light.getPrimAtPath(TREE1)!;
    return [
      [isLoaded(stage, TREE1), tree.typeName, tree.children.length],
      [isLoaded(light, TREE1), bare.typeName, bare.children.length, getAttribute(bare, TRANSLATE)!.value],
      bare.stack!.some((s) => !!s.spec.payloads?.length),
      findLoadable(light),
      [light.traverse().length, stage.traverse().length],
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showLoad: true,
  focusPrim: TREE1,
  controls: { loaded: 'no' },
  ideaFigures: ['deferred', 'unloadedPrim', 'stageState'],
  ideaCaptures: [
    null,
    {
      src: '/captures/payloads-unloaded.png',
      width: 760,
      height: 522,
      caption: {
        fr: 'Dans usdview, après Unload sur Tree1 : le prim reste dans l\'arbre, sans type et sans enfant.',
        en: 'In usdview, after Unload on Tree1: the prim stays in the tree, with no type and no child.',
      },
    },
    null,
  ],
  figures: {
    deferred: () => {
      const stage = buildStage();
      return [
        { kind: 'usda', file: ROOT_LAYER, text: specText(stage, TREE1), mark: 'payload' },
        { kind: 'tree', stage, highlight: [TREE1, TRUNK1, CROWN1] },
      ];
    },
    unloadedPrim: () => {
      const stage = buildStage(false);
      return [
        { kind: 'tree', stage, highlight: [TREE1] },
        { kind: 'sketch', stage, ghost: buildStage(), bounds: BOUNDS },
      ];
    },
    stageState: ({ t }) => [
      {
        kind: 'rows',
        title: t('L\'appel, et l\'état des payloads sur ce {{turquoise:stage}}', 'The call, and the state of the payloads on that {{turquoise:stage}}'),
        rows: [
          { left: 'Usd.Stage.Open(fichier)', right: t('chargés', 'loaded'), tone: 'turquoise' },
          { left: 'Usd.Stage.Open(fichier,\u200b Usd.Stage.LoadNone)', right: t('non chargés', 'not loaded'), tone: 'turquoise' },
          { left: 'stage.Load(path)', right: t('chargé sous ce path', 'loaded under that path'), tone: 'turquoise' },
          { left: 'stage.Unload(path)', right: t('non chargé sous ce path', 'not loaded under that path'), tone: 'turquoise' },
        ],
      },
    ],
  },
  worked: {
    onePayload: ({ t }) => {
      const stage = buildStage();
      const tree = stage.getPrimAtPath(TREE1)!;
      return [
        {
          name: t('Un fichier pour l\'asset', 'A file for the asset'),
          value: `asset = Usd.Stage.CreateNew(\u200b"${TREE_FILE}")\n\nasset.SetDefaultPrim(tree.GetPrim())`,
          note: t('Un Xform, un tronc et un feuillage. Tree est son default prim.', 'An Xform, a trunk and a crown. Tree is its default prim.'),
          blocks: [{ kind: 'tree', stage: treeLayer() }],
        },
        {
          name: t('Un payload sur un prim du plan', 'A payload on a prim of the shot'),
          value: `tree1 = stage.DefinePrim({{vert:"${TREE1}"}})\n\ntree1.GetPayloads()\u200b.AddPayload("${TREE_FILE}")`,
          note: t('Il s\'écrit à la place d\'une reference : même fichier visé, même default prim.', 'It is written where a reference would be: same target file, same default prim.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: specText(stage, TREE1), mark: 'payload' }],
        },
        {
          name: t('Ce que le prim reçoit', 'What the prim receives'),
          value: `tree1.IsLoaded() → ${isLoaded(stage, TREE1) ? 'True' : 'False'}\n\ntree1.GetTypeName() → {{violet:${tree.typeName}}}\n\nlen(tree1.GetChildren()) → ${tree.children.length}`,
          note: t('Chargé, le payload apporte ce qu\'une reference apporterait.', 'Loaded, the payload brings what a reference would bring.'),
          blocks: [{ kind: 'tree', stage, highlight: [TREE1, TRUNK1, CROWN1] }],
        },
      ];
    },
    unload: ({ t, ui }) => {
      const loaded = ui.loaded === 'yes';
      const stage = buildStage(loaded);
      const tree = stage.getPrimAtPath(TREE1)!;
      return [
        {
          name: t('L\'état du payload', 'The state of the payload'),
          value: `stage.${loaded ? 'Load' : 'Unload'}({{vert:"${TREE1}"}})`,
          note: loaded
            ? t('Le stage lit tree.usda : le tronc et le feuillage sont là.', 'The stage reads tree.usda: the trunk and the crown are there.')
            : t('Le stage cesse de lire tree.usda : le tronc et le feuillage quittent le stage.', 'The stage stops reading tree.usda: the trunk and the crown leave the stage.'),
          blocks: [
            {
              kind: 'choice',
              id: 'loaded',
              label: 'Tree1',
              options: [
                { value: 'no', label: 'Unload()' },
                { value: 'yes', label: 'Load()' },
              ],
            },
            { kind: 'sketch', stage, ghost: loaded ? undefined : buildStage(), mark: loaded ? [TRUNK1, CROWN1] : undefined, bounds: BOUNDS },
          ],
        },
        {
          name: t('Ce que le prim devient', 'What the prim becomes'),
          value: `tree1.IsLoaded() → ${loaded ? 'True' : 'False'}\n\ntree1.GetTypeName() → {{violet:${tree.typeName || '""'}}}\n\nlen(tree1.GetChildren()) → ${tree.children.length}`,
          note: loaded
            ? t('Son type et ses enfants viennent du payload.', 'Its type and its children come from the payload.')
            : t('Le prim reste sur le stage, sans type et sans enfant : ils venaient du payload.', 'The prim stays on the stage, with no type and no child: they came from the payload.'),
          blocks: [{ kind: 'tree', stage, highlight: [TREE1, ...tree.children.map((c) => c.path)] }],
        },
        {
          name: t('Ce que le plan écrit pour lui', 'What the shot writes for it'),
          value: `position = tree1.GetAttribute(\u200b"${TRANSLATE}")\n\nposition.Get() → {{rose:${read(stage, TREE1, TRANSLATE)}}}\n\ntree1.HasAuthoredPayloads() → True`,
          note: t('Chargé ou non, shot.usda est le même : sa place et son payload y restent écrits.', 'Loaded or not, shot.usda is the same: its position and its payload stay written there.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: specText(stage, TREE1), mark: 'payload' }],
        },
      ];
    },
    loadNone: ({ t }) => {
      const full = buildStage();
      const light = buildStage(false);
      return [
        {
          name: t('Un stage ouvert sans rien charger', 'A stage opened with nothing loaded'),
          value: `unloaded_stage = Usd.Stage.Open("shot.usda",\u200b Usd.Stage.LoadNone)\n\nunloaded_stage.FindLoadable() → {{vert:${findLoadable(light).join(', ')}}}`,
          note: t('tree.usda n\'est pas lu. Les tonneaux sont complets : une reference est chargée dans tous les cas.', 'tree.usda is not read. The barrels are complete: a reference is loaded in every case.'),
          blocks: [{ kind: 'tree', stage: light, highlight: [TREE1] }],
        },
        {
          name: t('Les prims parcourus', 'The prims traversed'),
          value: `len(list(unloaded_stage.Traverse())) → ${light.traverse().length}\n\nlen(list(stage.Traverse())) → ${full.traverse().length}`,
          note: t('`Traverse()` passe un prim non chargé : Tree1 et ses deux enfants manquent au compte.', '`Traverse()` skips a prim that is not loaded: Tree1 and its two children are missing from the count.'),
          blocks: [
            {
              kind: 'rows',
              rows: [
                { left: '{{turquoise:leger}}', right: t(`${light.traverse().length} prims`, `${light.traverse().length} prims`), tag: 'LoadNone', tone: 'turquoise' },
                { left: '{{turquoise:stage}}', right: t(`${full.traverse().length} prims`, `${full.traverse().length} prims`), tag: t('tout chargé', 'all loaded'), tone: 'turquoise' },
              ],
            },
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/12_payloads.py' },
  lexicon: ['payload', 'reference', 'defaultPrim', 'asset'],
  reference: { label: 'Payload (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-payload' },
  texts: {
    fr: {
      title: 'Payloads',
      ideas: [
        "**Un {{terme:payload}} est une reference que le {{turquoise:stage}} peut ne pas charger.**\n\nIl s'écrit sur un {{or:prim}} et vise un prim d'un autre fichier, comme une {{terme:reference}}. Chargé, il apporte la même chose : type, attributs, descendants.",
        "**Non chargé, le prim reste sur le stage, sans ce que le payload apporte.**\n\nSon nom et les opinions du plan se lisent encore. Le fichier du payload n'est pas lu : un plan lourd s'ouvre sans tout charger.",
        "**Charger ou non est un état du stage : aucun fichier ne l'écrit.**\n\nChaque stage ouvert sur le plan choisit les payloads qu'il charge. Une reference, elle, est chargée dans tous les cas.",
      ],
      cases: [
        { title: 'Un payload', text: 'Un arbre, rangé dans son fichier, arrive dans le plan par un payload.', worked: 'onePayload' },
        { title: 'Décharger, recharger', text: 'Décharge le payload de Tree1, puis recharge-le.', worked: 'unload' },
        { title: 'Ouvrir sans charger', text: 'Le même plan, ouvert une seconde fois, sans ses payloads.', worked: 'loadNone' },
      ],
      code:
        "`prim.GetPayloads()` rend l'objet qui gère la liste de {{terme:payload}} du {{or:prim}} ; `AddPayload(fichier)` s'emploie comme `AddReference`.\n\n`stage.Unload(path)` décharge les payloads de ce prim et de ses descendants, `stage.Load(path)` les recharge. `prim.IsLoaded()` dit où en est le prim.\n\n`Usd.Stage.Open(fichier, Usd.Stage.LoadNone)` ouvre le plan sans charger aucun payload ; `stage.FindLoadable()` rend les paths des prims qui en portent un.",
      render:
        "Le cadre « Payloads du stage » liste les prims qui en portent un. Touche `Unload()` : Tree1 perd son type et ses enfants, l'arbre quitte la vue 3D. Dans le cadre « Dans les layers », `shot.usda` ne change pas : rien n'y est écrit.",
      backstage:
        "Chaque fichier a son onglet. Dans `shot.usda`, remplace `payload` par `references` sur Tree1 : le stage compose le même arbre. Dans `assets/tree.usda`, change `radius` du feuillage : Tree1 suit.",
      params: {},
    },
    en: {
      title: 'Payloads',
      ideas: [
        '**A {{terme:payload}} is a reference the {{turquoise:stage}} can leave unloaded.**\n\nIt is written on a {{or:prim}} and targets a prim of another file, like a {{terme:reference}}. Loaded, it brings the same thing: type, attributes, descendants.',
        '**Not loaded, the prim stays on the stage, without what the payload brings.**\n\nIts name and the opinions of the shot still read. The file of the payload is not read: a heavy shot opens without loading everything.',
        '**Loaded or not is a state of the stage: no file writes it.**\n\nEach stage opened on the shot chooses the payloads it loads. A reference is loaded in every case.',
      ],
      cases: [
        { title: 'A payload', text: 'A tree, stored in its own file, comes into the shot through a payload.', worked: 'onePayload' },
        { title: 'Unload, load again', text: 'Unload the payload of Tree1, then load it again.', worked: 'unload' },
        { title: 'Open without loading', text: 'The same shot, opened a second time, without its payloads.', worked: 'loadNone' },
      ],
      code:
        '`prim.GetPayloads()` returns the object that manages the {{terme:payload}} list of the {{or:prim}}; `AddPayload(file)` is used like `AddReference`.\n\n`stage.Unload(path)` unloads the payloads of that prim and of its descendants, `stage.Load(path)` loads them again. `prim.IsLoaded()` tells where the prim stands.\n\n`Usd.Stage.Open(file, Usd.Stage.LoadNone)` opens the shot without loading any payload; `stage.FindLoadable()` returns the paths of the prims that hold one.',
      render:
        'The “Payloads of the stage” frame lists the prims that hold one. Tap `Unload()`: Tree1 loses its type and its children, the tree leaves the 3D view. In the “In the layers” frame, `shot.usda` does not change: nothing is written there.',
      backstage:
        'Each file has its tab. In `shot.usda`, replace `payload` with `references` on Tree1: the stage composes the same tree. In `assets/tree.usda`, change `radius` of the crown: Tree1 follows.',
      params: {},
    },
  },
};

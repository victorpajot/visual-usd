import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { getKind, isComponent, isModel, setKind, traverseModels } from '../../engine/model';
import { Stage } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import type { Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as livrpsLesson } from '../16-livrps';
import { TREE_FILE, TREE1 } from '../12-payloads';
import { BARREL_FILE, BARREL1 } from '../11-references';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/17_kinds.py?raw';

const SET = '/Set';
const PROPS = '/Set/Props';

/** Le stage que le script ouvre : le plan tel que la leçon 16 l'a laissé. */
export function startStage(): Stage {
  return endStage(livrpsLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, le default prim de barrel.usda et de
 * tree.usda devient un component ; 2, Set devient un assembly ; 3, Props reçoit `propsKind` (group dans le
 * script ; une chaîne vide : aucun kind). `unloaded` : le payload de Tree1 n'est pas chargé.
 */
export function buildScene(steps = 3, propsKind = 'group', unloaded = false): Scene {
  const scene = sceneOf(startStage());
  if (steps >= 1) {
    setKind(scene.files[BARREL_FILE].getPrimAtPath('/Barrel')!, 'component');
    setKind(scene.files[TREE_FILE].getPrimAtPath('/Tree')!, 'component');
  }
  const root = scene.files[ROOT_LAYER];
  if (steps >= 2) setKind(root.getPrimAtPath(SET)!, 'assembly');
  if (steps >= 3 && propsKind) setKind(root.getPrimAtPath(PROPS)!, propsKind);
  if (unloaded) scene.unloaded = [TREE1];
  return scene;
}

export function buildStage(steps = 3, propsKind = 'group', unloaded = false): Stage {
  return composeStage(buildScene(steps, propsKind, unloaded));
}

const python = (value: boolean) => (value ? 'True' : 'False');
const kindOf = (stage: Stage, path: string) => getKind(stage.getPrimAtPath(path)!);
const modelAt = (stage: Stage, path: string) => isModel(stage, stage.getPrimAtPath(path)!);
/** Du root jusqu'à un prim : chaque prim, son kind, et s'il est un model. */
const chainRows = (stage: Stage, path: string, t: (fr: string, en: string) => string): Row[] => {
  const names = path.split('/').filter(Boolean);
  return names.map((_, k) => {
    const at = '/' + names.slice(0, k + 1).join('/');
    const kind = kindOf(stage, at);
    const model = modelAt(stage, at);
    return { left: `{{vert:${at}}}`, right: kind ? `"${kind}"` : t('sans kind', 'no kind'), tag: model ? 'model' : t('hors hiérarchie', 'not a model'), tone: model ? ('or' as const) : ('rouge' as const), on: k === names.length - 1, dim: !kind };
  });
};
/** Les kinds à côté des prims d'un arbre : en clair pour un model, discrets sinon. */
const kindBadges = (stage: Stage) =>
  Object.fromEntries(
    stage
      .traverse()
      .filter((p) => getKind(p))
      .map((p) => [p.path, { text: getKind(p), tone: isModel(stage, p) ? ('role' as const) : ('quiet' as const) }]),
  );
const notModels = (stage: Stage) => stage.traverse().filter((p) => !isModel(stage, p)).map((p) => p.path);

export const lesson: LessonModule = {
  id: 'kinds',
  order: 17,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : le kind de Barrel1 et s'il est un model, avant puis après les kinds
  // de Set et de Props ; les models et leur kind ; leur nombre et celui de tous les prims ; les components ;
  // le kind de Tree1 et s'il est un model, payload non chargé.
  results: (stage) => {
    const pair = (s: Stage, path: string) => [kindOf(s, path), modelAt(s, path)];
    const models = traverseModels(stage);
    return [
      pair(buildStage(1), BARREL1),
      pair(stage, BARREL1),
      models.map((p) => [p.path, getKind(p)]),
      [models.length, stage.traverse().length],
      models.filter((p) => isComponent(stage, p)).map((p) => p.path),
      pair(buildStage(3, 'group', true), TREE1),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showKind: true,
  focusPrim: PROPS,
  controls: { propsKind: 'group', tree: 'unloaded' },
  ideaFigures: ['roles', 'asset', 'hierarchy', 'modelWalk'],
  ideaCaptures: [
    {
      src: '/captures/kinds-metadata.png',
      width: 860,
      height: 414,
      caption: {
        fr: 'Dans usdview, Barrel1 est sélectionné. L\'onglet Meta Data montre son kind, lu dans l\'asset qu\'il référence.',
        en: 'In usdview, Barrel1 is selected. The Meta Data tab shows its kind, read from the asset it references.',
      },
    },
    null,
    null,
    null,
  ],
  figures: {
    roles: ({ t }) => {
      const stage = buildStage();
      return [
        {
          kind: 'rows',
          title: t('Un kind par rôle', 'One kind per role'),
          rows: [SET, PROPS, BARREL1, TREE1].map((path) => ({ left: `{{vert:${path}}}`, right: `"${kindOf(stage, path)}"`, tag: kindOf(stage, path) === 'component' ? 'asset' : t('groupe', 'group'), tone: 'or' as const })),
        },
      ];
    },
    asset: () => {
      const stage = buildStage();
      return [{ kind: 'usda', file: BARREL_FILE, text: exportPrimToString(stage.scene!.files[BARREL_FILE].getPrimAtPath('/Barrel')!), mark: 'kind' }];
    },
    hierarchy: ({ t }) => [
      { kind: 'rows', title: t('Props sans kind', 'Props with no kind'), rows: chainRows(buildStage(3, ''), BARREL1, t) },
      { kind: 'rows', title: t('Props avec le kind group', 'Props with the kind group'), rows: chainRows(buildStage(), BARREL1, t) },
    ],
    modelWalk: () => {
      const stage = buildStage();
      return [{ kind: 'tree', stage, badges: kindBadges(stage), dim: notModels(stage) }];
    },
  },
  worked: {
    assetKind: ({ t }) => {
      const stage = buildStage(1);
      return [
        {
          name: t('Le default prim de l\'asset', 'The default prim of the asset'),
          value: 'model_api = Usd.ModelAPI(\u200basset.GetDefaultPrim())\n\nmodel_api.SetKind(Kind.Tokens.component)',
          note: t('Dans barrel.usda, puis dans tree.usda. `Kind.Tokens.component` vaut `"component"`.', 'In barrel.usda, then in tree.usda. `Kind.Tokens.component` is `"component"`.'),
          blocks: [{ kind: 'usda', file: BARREL_FILE, text: exportPrimToString(stage.scene!.files[BARREL_FILE].getPrimAtPath('/Barrel')!), mark: 'kind' }],
        },
        {
          name: t('Barrel1, dans le plan', 'Barrel1, in the shot'),
          value: `Usd.ModelAPI(barrel1)\u200b.GetKind() → {{rose:"${kindOf(stage, BARREL1)}"}}\n\nbarrel1.IsModel() → {{rose:${python(modelAt(stage, BARREL1))}}}`,
          note: t('Le kind arrive avec la reference. Mais ni Set ni Props n\'ont de kind : Barrel1 n\'est pas un model.', 'The kind comes with the reference. But neither Set nor Props has a kind: Barrel1 is not a model.'),
          blocks: [{ kind: 'rows', rows: chainRows(stage, BARREL1, t) }],
        },
      ];
    },
    modelHierarchy: ({ t, ui }) => {
      const propsKind = ui.propsKind === 'none' ? '' : String(ui.propsKind);
      const stage = buildStage(3, propsKind);
      return [
        {
          name: t('Un kind sur Set et sur Props', 'A kind on Set and on Props'),
          value: 'set_model = Usd.ModelAPI(\u200bstage.GetPrimAtPath("/Set"))\n\nset_model.SetKind(Kind.Tokens.assembly)\n\nprops_model.SetKind(Kind.Tokens.group)',
          note: t('`props_model` : le même objet, pour Props. `assembly` pour le décor entier, `group` pour un prim qui range des assets. Un assembly est un group.', '`props_model`: the same object, for Props. `assembly` for the whole set, `group` for a prim that holds assets. An assembly is a group.'),
          blocks: [{ kind: 'rows', rows: chainRows(buildStage(), BARREL1, t) }],
        },
        {
          name: t('Barrel1 est un model', 'Barrel1 is a model'),
          value: `barrel1.IsModel() → {{rose:${python(modelAt(stage, BARREL1))}}}`,
          note: t('Change le kind de Props. Sous un component ou sous un prim sans kind, Barrel1 sort de la model hierarchy.', 'Change the kind of Props. Under a component or under a prim with no kind, Barrel1 leaves the model hierarchy.'),
          blocks: [
            {
              kind: 'choice',
              id: 'propsKind',
              label: 'Props',
              options: [
                { value: 'group', label: '"group"' },
                { value: 'component', label: '"component"' },
                { value: 'none', label: t('sans kind', 'no kind') },
              ],
            },
            { kind: 'rows', rows: chainRows(stage, BARREL1, t) },
          ],
        },
      ];
    },
    walk: ({ t, ui }) => {
      const stage = buildStage();
      const models = traverseModels(stage);
      const unloaded = buildStage(3, 'group', ui.tree === 'unloaded');
      return [
        {
          name: t('Les models du plan', 'The models of the shot'),
          value: `stage.Traverse(Usd.PrimIsModel)\n\n→ {{rose:${models.length}}} prims\n\nstage.Traverse()\n\n→ {{rose:${stage.traverse().length}}} prims`,
          note: t('Le parcours s\'arrête à chaque component : il ne descend pas dans sa géométrie.', 'The walk stops at each component: it does not go down into its geometry.'),
          blocks: [{ kind: 'tree', stage, badges: kindBadges(stage), dim: notModels(stage) }],
        },
        {
          name: t('Les assets du plan', 'The assets of the shot'),
          value: '[prim for prim in stage.Traverse(\u200bUsd.PrimIsModel) if prim.IsComponent()]',
          note: t('Les components : les trois tonneaux et l\'arbre. Sign n\'a pas de kind.', 'The components: the three barrels and the tree. Sign has no kind.'),
          blocks: [{ kind: 'rows', rows: models.filter((p) => isComponent(stage, p)).map((p) => ({ left: `{{vert:${p.path}}}`, tag: 'component', tone: 'or' as const })) }],
        },
        {
          name: ui.tree === 'unloaded' ? t('Tree1, payload non chargé', 'Tree1, payload unloaded') : t('Tree1, payload chargé', 'Tree1, payload loaded'),
          value: `Usd.ModelAPI(tree1)\u200b.GetKind() → {{rose:"${kindOf(unloaded, TREE1)}"}}\n\ntree1.IsModel() → {{rose:${python(modelAt(unloaded, TREE1))}}}`,
          note: t('Le kind de Tree1 est écrit dans le fichier de son payload : non chargé, il n\'est plus lisible.', 'The kind of Tree1 is written in the file of its payload: unloaded, it can no longer be read.'),
          blocks: [
            {
              kind: 'choice',
              id: 'tree',
              label: 'Tree1',
              options: [
                { value: 'loaded', label: 'Load' },
                { value: 'unloaded', label: 'Unload' },
              ],
            },
            { kind: 'rows', rows: chainRows(unloaded, TREE1, t) },
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/17_kinds.py' },
  lexicon: ['kind', 'component', 'modelHierarchy', 'defaultPrim', 'payload'],
  reference: { label: 'Kind (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-kind' },
  texts: {
    fr: {
      title: 'Structure d\'un asset et kinds',
      ideas: [
        "**Un {{terme:kind}} dit le rôle d'un {{or:prim}} dans la scène.**\n\nC'est une métadonnée du prim. `component` désigne un asset complet ; `group` et `assembly`, un prim qui rassemble des assets.",
        "**Dans son fichier, le prim que le plan référence porte le kind `component`.**\n\nLe kind arrive dans le plan avec la reference. Un {{terme:component}} ne contient pas d'autre asset.",
        "**Du root jusqu'à un component, chaque prim porte un kind de groupe : c'est la {{terme:model hierarchy}}.**\n\nUn component placé sous un prim sans kind n'en fait pas partie.",
        "**Parcourir la model hierarchy donne les assets du plan sans descendre dans leur géométrie.**\n\nLe parcours s'arrête à chaque component.",
      ],
      cases: [
        { title: 'Le kind d\'un asset', text: 'Le tonneau et l\'arbre deviennent des components, dans leur fichier.', worked: 'assetKind' },
        { title: 'La model hierarchy', text: 'Il manque un kind à Set et à Props pour relier les assets au root.', worked: 'modelHierarchy' },
        { title: 'Parcourir les assets', text: 'Le plan compte beaucoup de prims, et quelques assets.', worked: 'walk' },
      ],
      code:
        "`Usd.ModelAPI(prim)` lit et écrit le kind d'un {{or:prim}} : `SetKind(kind)`, `GetKind()`. Les noms des kinds sont dans `Kind.Tokens` : `component`, `group`, `assembly`, `subcomponent`.\n\n`prim.IsModel()` dit si le prim fait partie de la model hierarchy ; `prim.IsComponent()` et `prim.IsGroup()` précisent son rôle.\n\n`stage.Traverse(Usd.PrimIsModel)` parcourt les models et eux seuls. `asset.GetDefaultPrim()` rend le default prim d'un stage.",
      render:
        "L'arbre écrit le kind de chaque prim. Props est choisi : efface son kind, les trois tonneaux sortent de la model hierarchy et leur kind s'estompe. Choisis ensuite Sign et donne-lui le kind `component`.",
      backstage:
        "Dans `shot.usda`, remplace `kind = \"group\"` par `kind = \"component\"` sur Props : un component ne contient pas d'autre model, les tonneaux n'en sont plus.",
      params: {},
    },
    en: {
      title: 'Asset structure and kinds',
      ideas: [
        '**A {{terme:kind}} states the role of a {{or:prim}} in the scene.**\n\nIt is a metadata of the prim. `component` means a complete asset; `group` and `assembly`, a prim that gathers assets.',
        '**In its file, the prim the shot references holds the kind `component`.**\n\nThe kind comes into the shot with the reference. A {{terme:component}} contains no other asset.',
        '**From the root down to a component, each prim holds a group kind: that is the {{terme:model hierarchy}}.**\n\nA component placed under a prim with no kind is not part of it.',
        '**Walking the model hierarchy gives the assets of the shot without going down into their geometry.**\n\nThe walk stops at each component.',
      ],
      cases: [
        { title: 'The kind of an asset', text: 'The barrel and the tree become components, in their own file.', worked: 'assetKind' },
        { title: 'The model hierarchy', text: 'Set and Props lack a kind to link the assets to the root.', worked: 'modelHierarchy' },
        { title: 'Walking the assets', text: 'The shot holds many prims, and a few assets.', worked: 'walk' },
      ],
      code:
        '`Usd.ModelAPI(prim)` reads and writes the kind of a {{or:prim}}: `SetKind(kind)`, `GetKind()`. The names of the kinds are in `Kind.Tokens`: `component`, `group`, `assembly`, `subcomponent`.\n\n`prim.IsModel()` tells whether the prim is part of the model hierarchy; `prim.IsComponent()` and `prim.IsGroup()` state its role.\n\n`stage.Traverse(Usd.PrimIsModel)` walks the models and nothing else. `asset.GetDefaultPrim()` returns the default prim of a stage.',
      render:
        'The tree writes the kind of each prim. Props is selected: clear its kind, the three barrels leave the model hierarchy and their kind fades. Then select Sign and give it the kind `component`.',
      backstage:
        'In `shot.usda`, replace `kind = "group"` with `kind = "component"` on Props: a component contains no other model, the barrels are no longer models.',
      params: {},
    },
  },
};

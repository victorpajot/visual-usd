import { getAttribute } from '../../engine/attributes';
import { cloneLayer, composeStage, editAttribute, sceneOf, type Scene } from '../../engine/compose';
import { getChildren, getPrototypes, isInstance, isInstanceProxy, setInstanceable } from '../../engine/instancing';
import { Stage } from '../../engine/stage';
import { exportPrimToString, exportPrimTreeToString } from '../../engine/usda';
import { pythonText, type Value } from '../../engine/values';
import type { Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as primvarsLesson } from '../19-primvars';
import { BARREL1, BARREL2, BODY1, BODY2 } from '../11-references';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/20_instances.py?raw';

const BARREL3 = '/Set/Props/Barrel3';
const BARRELS = [BARREL1, BARREL2, BARREL3];
const COLOR = 'primvars:displayColor';
const TRANSLATE = 'xformOp:translate';
/** Le cadre des vues de face : les trois Barrel. */
const BOUNDS: [number, number, number, number] = [-10.5, -0.5, -3.5, 3.5];

/** Le stage que le script ouvre : le plan tel que la leçon 19 l'a laissé. */
export function startStage(): Stage {
  return endStage(primvarsLesson);
}

/** Les fichiers du plan quand les Barrel cochés portent `instanceable = true` (les trois, dans le script). */
export function buildScene(instanceable: boolean[] = [true, true, true]): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  BARRELS.forEach((path, k) => {
    if (instanceable[k]) setInstanceable(root.getPrimAtPath(path)!, true);
  });
  return scene;
}

export function buildStage(instanceable: boolean[] = [true, true, true]): Stage {
  return composeStage(buildScene(instanceable));
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const python = (value: boolean) => (value ? 'True' : 'False');
/** La première couleur d'affichage d'un prim. */
const colorOf = (stage: Stage, path: string): Value => (getAttribute(stage.getPrimAtPath(path)!, COLOR)!.value as Value[])[0];
const translateOf = (stage: Stage, path: string): Value => getAttribute(stage.getPrimAtPath(path)!, TRANSLATE)!.value!;
const prototypeOf = (stage: Stage, path: string) => stage.getPrimAtPath(path)!.prototype;
/** Deux prims partagent un prototype : comme `a.GetPrototype() == b.GetPrototype()`. */
const samePrototype = (stage: Stage, a: string, b: string) => prototypeOf(stage, a) === prototypeOf(stage, b);
/** Comme `Set` sur un instance proxy : pxr le refuse. */
const refused = (stage: Stage, path: string) => {
  const scene = stage.scene!;
  const copy: Scene = { ...scene, files: Object.fromEntries(Object.entries(scene.files).map(([name, layer]) => [name, cloneLayer(layer)])) };
  try {
    editAttribute(copy, stage.getPrimAtPath(path)!, 'radius', 2);
    return false;
  } catch {
    return true;
  }
};
const proxies = (stage: Stage) => stage.traverse(true).filter(isInstanceProxy);
/** Chaque Barrel et le prototype où il lit ses descendants. */
const prototypeRows = (stage: Stage, t: (fr: string, en: string) => string): Row[] =>
  BARRELS.map((path) => {
    const prim = stage.getPrimAtPath(path)!;
    const target = path === BARREL3 ? '</TallBarrel>' : '</Barrel>';
    return isInstance(prim)
      ? { left: `{{vert:${path}}}`, right: `{{vert:${prim.prototype}}}`, tag: `reference ${target}`, tone: 'or' as const }
      : { left: `{{vert:${path}}}`, right: t('ses propres descendants', 'its own descendants'), dim: true };
  });
/** Les badges de l'arbre : chaque instance, et ses descendants en retrait. */
const treeMarks = (stage: Stage) => ({
  badges: Object.fromEntries(stage.traverse().filter(isInstance).map((p) => [p.path, { text: 'instance', tone: 'role' as const }])),
  dim: proxies(stage).map((p) => p.path),
});

export const lesson: LessonModule = {
  id: 'instances',
  order: 20,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : le nombre de prims parcourus et la couleur du Body de Barrel2 avant ;
  // Barrel1 est une instance et le nombre de prototypes ; les prototypes partagés ; les prims parcourus sans et
  // avec les instance proxies ; les enfants de Barrel1 et la nature de son Body ; la couleur du Body de Barrel2
  // après ; l'écriture refusée sur un instance proxy et la position de Barrel1.
  results: (stage) => {
    const before = startStage();
    return [
      [before.traverse().length, colorOf(before, BODY2)],
      [isInstance(stage.getPrimAtPath(BARREL1)!), getPrototypes(stage).length],
      [samePrototype(stage, BARREL1, BARREL2), samePrototype(stage, BARREL1, BARREL3)],
      [stage.traverse().length, stage.traverse(true).length],
      [getChildren(stage.getPrimAtPath(BARREL1)!).length, isInstanceProxy(stage.getPrimAtPath(BODY1)!)],
      colorOf(stage, BODY2),
      [refused(stage, BODY1), translateOf(stage, BARREL1)],
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showInstances: true,
  focusPrim: BARREL2,
  controls: { second: 'True' },
  ideaFigures: ['shared', 'readOnly', 'own'],
  ideaCaptures: [
    {
      src: '/captures/instances-prototypes.png',
      width: 760,
      height: 918,
      caption: {
        fr: 'Dans usdview, les instances sont en bleu clair et leurs instance proxies en bleu. Le menu Show, option Prototype Prims, ajoute les prototypes à la fin de l\'arbre.',
        en: 'In usdview, the instances are light blue and their instance proxies blue. The Show menu, option Prototype Prims, adds the prototypes at the end of the tree.',
      },
    },
    null,
    null,
  ],
  figures: {
    shared: ({ t }) => [{ kind: 'rows', title: t('Chaque instance et son prototype', 'Each instance and its prototype'), rows: prototypeRows(buildStage(), t) }],
    readOnly: ({ t }) => [
      { kind: 'text', text: t('Sans instance : le Body de Barrel2 est vert, par une opinion du plan', 'With no instance: the Body of Barrel2 is green, by an opinion of the shot') },
      { kind: 'sketch', stage: startStage(), bounds: BOUNDS, mark: [BODY2] },
      { kind: 'text', text: t('Barrel2 est une instance : son Body est celui du prototype', 'Barrel2 is an instance: its Body is the one of the prototype') },
      { kind: 'sketch', stage: buildStage(), bounds: BOUNDS, mark: [BODY2] },
    ],
    own: ({ t }) => {
      const stage = buildStage();
      return [
        {
          kind: 'rows',
          title: t('Écrit sur chaque instance', 'Written on each instance'),
          rows: BARRELS.map((path) => ({ left: `{{vert:${path}}}`, right: `{{orange:${TRANSLATE}}} ${pythonText('double3', translateOf(stage, path))}`, tone: 'orange' as const })),
        },
      ];
    },
  },
  worked: {
    sharing: ({ t, ui }) => {
      const before = startStage();
      const stage = buildStage([true, ui.second !== 'False', true]);
      return [
        {
          name: t('Avant', 'Before'),
          value: `len(stage.GetPrototypes()) → {{rose:${getPrototypes(before).length}}}`,
          note: t('Chaque Barrel compose ses propres descendants, même quand ils sont identiques à ceux d\'un autre.', 'Each Barrel composes its own descendants, even when they are identical to those of another one.'),
          blocks: [{ kind: 'rows', rows: BARRELS.map((path) => ({ left: `{{vert:${path}/Body}}`, right: before.getPrimAtPath(`${path}/Body`)!.typeName, tag: t(`composé pour ${nameOf(path)}`, `composed for ${nameOf(path)}`), tone: 'or' as const })) }],
        },
        {
          name: 'instanceable',
          value: 'barrel1.SetInstanceable(True)',
          note: t('Une métadonnée du prim, écrite dans shot.usda. Le script fait de même pour Barrel2 et Barrel3.', 'A metadata of the prim, written in shot.usda. The script does the same for Barrel2 and Barrel3.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(buildScene().files[ROOT_LAYER].getPrimAtPath(BARREL1)!), mark: 'instanceable' }],
        },
        {
          name: t('Les prototypes', 'The prototypes'),
          value: `len(stage.GetPrototypes()) → {{rose:${getPrototypes(stage).length}}}\n\nbarrel1.GetPrototype() == barrel2.GetPrototype()\n\n→ {{rose:${python(isInstance(stage.getPrimAtPath(BARREL2)!) && samePrototype(stage, BARREL1, BARREL2))}}}`,
          note: t(
            'Barrel1 et Barrel2 sont faits des mêmes arcs : un prototype pour les deux. Barrel3 référence TallBarrel : il a le sien. Le nom d\'un prototype peut changer d\'une ouverture à l\'autre.',
            'Barrel1 and Barrel2 are made of the same arcs: one prototype for both. Barrel3 references TallBarrel: it has its own. The name of a prototype can change from one opening to the next.',
          ),
          blocks: [
            {
              kind: 'choice',
              id: 'second',
              label: 'Barrel2 instanceable',
              options: [
                { value: 'True', label: 'True' },
                { value: 'False', label: 'False' },
              ],
            },
            { kind: 'rows', rows: prototypeRows(stage, t) },
          ],
        },
      ];
    },
    walking: ({ t }) => {
      const before = startStage();
      const stage = buildStage();
      return [
        {
          name: 'Traverse()',
          value: `len(list(stage.Traverse())) → {{rose:${stage.traverse().length}}}\n\nlen(barrel1.GetChildren()) → {{rose:${getChildren(stage.getPrimAtPath(BARREL1)!).length}}}`,
          note: t(`Le parcours s'arrête aux instances. Avant, il rendait ${before.traverse().length} prims.`, `The traversal stops at the instances. Before, it returned ${before.traverse().length} prims.`),
          blocks: [{ kind: 'tree', stage, root: '/Set/Props', ...treeMarks(stage) }],
        },
        {
          name: t('Avec les instance proxies', 'With the instance proxies'),
          value: `with_proxies = Usd.TraverseInstanceProxies()\n\nlen(list(stage.Traverse(with_proxies))) → {{rose:${stage.traverse(true).length}}}\n\nbody1.IsInstanceProxy() → {{rose:${python(isInstanceProxy(stage.getPrimAtPath(BODY1)!))}}}`,
          note: t('Un instance proxy se lit comme un prim : son type, ses attributs, sa position. `stage.GetPrimAtPath` le rend aussi.', 'An instance proxy reads like a prim: its type, its attributes, its position. `stage.GetPrimAtPath` returns it too.'),
          blocks: [{ kind: 'rows', rows: proxies(stage).map((p) => ({ left: `{{vert:${p.path}}}`, right: p.typeName, tag: 'instance proxy', tone: 'violet' as const })) }],
        },
      ];
    },
    ownOpinions: ({ t, ui }) => {
      const stage = buildStage([true, ui.second !== 'False', true]);
      return [
        {
          name: t('L\'opinion sous Barrel2', 'The opinion under Barrel2'),
          value: `body2.GetDisplayColorAttr().Get()\n\n→ {{rose:${pythonText('color3f[]', [colorOf(stage, BODY2)])}}}`,
          note: t(
            'Le `over "Body"` vert reste dans shot.usda. Une instance ne lit pas les opinions écrites sous elle : son Body est celui du prototype.',
            'The green `over "Body"` stays in shot.usda. An instance does not read the opinions written under it: its Body is the one of the prototype.',
          ),
          blocks: [
            {
              kind: 'choice',
              id: 'second',
              label: 'Barrel2 instanceable',
              options: [
                { value: 'True', label: 'True' },
                { value: 'False', label: 'False' },
              ],
            },
            { kind: 'usda', file: ROOT_LAYER, text: exportPrimTreeToString(stage.scene!.files[ROOT_LAYER].getPrimAtPath(BARREL2)!), mark: COLOR },
            { kind: 'sketch', stage, bounds: BOUNDS, mark: [BODY2] },
          ],
        },
        {
          name: t('Écrire sur un instance proxy', 'Writing on an instance proxy'),
          value: `body1.GetAttribute("radius").Set(2)\n\n→ {{rouge:${refused(buildStage(), BODY1) ? 'Tf.ErrorException' : 'True'}}}`,
          note: t(
            '« authoring to an instance proxy is not allowed » : pxr refuse. Pour changer un seul Barrel, `SetInstanceable(False)` lui rend ses propres descendants.',
            '"authoring to an instance proxy is not allowed": pxr refuses. To change a single Barrel, `SetInstanceable(False)` gives it back its own descendants.',
          ),
          blocks: [{ kind: 'rows', rows: [{ left: `{{vert:${BODY1}}}`, right: t('lecture seule', 'read-only'), tag: 'instance proxy', tone: 'violet' as const }] }],
        },
        {
          name: t('Sur l\'instance elle-même', 'On the instance itself'),
          value: `barrel1.GetAttribute(\u200b"${TRANSLATE}").Get()\n\n→ {{rose:${pythonText('double3', translateOf(stage, BARREL1))}}}`,
          note: t('Ce qui est écrit sur le prim de l\'instance reste lu : sa position, sa visibility. Chaque instance se place où elle veut.', 'What is written on the prim of the instance is still read: its position, its visibility. Each instance sits where it wants.'),
          blocks: [{ kind: 'sketch', stage, bounds: BOUNDS, mark: BARRELS }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/20_instances.py' },
  lexicon: ['instance', 'prototype', 'instanceProxy', 'reference', 'opinion'],
  reference: { label: 'Instancing (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-instancing' },
  texts: {
    fr: {
      title: 'Instances',
      ideas: [
        "**Une {{terme:instance}} lit ses descendants dans un {{terme:prototype}} partagé.**\n\n`instanceable = true` sur un {{or:prim}} qui porte une reference : ses descendants sont composés une seule fois, pour toutes les instances faites des mêmes arcs.",
        "**Les descendants d'une instance sont en lecture seule.**\n\nChacun se lit encore, comme {{terme:instance proxy}}. Une opinion écrite sous l'instance n'est plus lue.",
        "**Ce qui est écrit sur l'instance elle-même reste à elle.**\n\nSa position, sa visibility : chaque instance garde les siennes.",
      ],
      cases: [
        { title: 'Trois Barrel, deux prototypes', text: 'Les Barrel du plan deviennent des instances.', worked: 'sharing' },
        { title: 'Ce que le stage parcourt', text: 'Les descendants d\'une instance quittent le parcours, sans quitter le stage.', worked: 'walking' },
        { title: 'Ce qui reste propre à une instance', text: 'Ce qui est écrit sous l\'instance, et ce qui est écrit sur elle.', worked: 'ownOpinions' },
      ],
      code:
        "`prim.SetInstanceable(True)` écrit la métadonnée. `prim.IsInstance()` dit si le {{or:prim}} est une instance, `prim.GetPrototype()` rend son prototype, `stage.GetPrototypes()` les rend tous.\n\n`stage.Traverse()` s'arrête aux instances. Avec `Usd.TraverseInstanceProxies()`, il parcourt aussi leurs descendants, pour lesquels `prim.IsInstanceProxy()` rend `True`.\n\nÉcrire sur un instance proxy lève `Tf.ErrorException`.",
      render:
        "Barrel2 est choisi : une instance, dont le Body est gris. Sous la vue, passe `instanceable` à `False` : son Body redevient le sien, vert par l'opinion du plan. Touche Barrel1/Body dans l'arbre : un instance proxy, que le tableau ne change pas.",
      backstage:
        "Dans `shot.usda`, retire la ligne `instanceable = true` de Barrel2 : son `over \"Body\"` est lu de nouveau, et son Body redevient vert.",
      params: {},
    },
    en: {
      title: 'Instances',
      ideas: [
        '**An {{terme:instance}} reads its descendants in a shared {{terme:prototype}}.**\n\n`instanceable = true` on a {{or:prim}} that holds a reference: its descendants are composed once, for all the instances made of the same arcs.',
        '**The descendants of an instance are read-only.**\n\nEach one still reads, as an {{terme:instance proxy}}. An opinion written under the instance is no longer read.',
        '**What is written on the instance itself stays its own.**\n\nIts position, its visibility: each instance keeps its own.',
      ],
      cases: [
        { title: 'Three Barrels, two prototypes', text: 'The Barrels of the shot become instances.', worked: 'sharing' },
        { title: 'What the stage traverses', text: 'The descendants of an instance leave the traversal, without leaving the stage.', worked: 'walking' },
        { title: 'What stays specific to an instance', text: 'What is written under the instance, and what is written on it.', worked: 'ownOpinions' },
      ],
      code:
        '`prim.SetInstanceable(True)` writes the metadata. `prim.IsInstance()` tells whether the {{or:prim}} is an instance, `prim.GetPrototype()` returns its prototype, `stage.GetPrototypes()` returns them all.\n\n`stage.Traverse()` stops at the instances. With `Usd.TraverseInstanceProxies()`, it also traverses their descendants, for which `prim.IsInstanceProxy()` returns `True`.\n\nWriting on an instance proxy raises `Tf.ErrorException`.',
      render:
        'Barrel2 is selected: an instance, whose Body is grey. Under the view, switch `instanceable` to `False`: its Body becomes its own again, green by the opinion of the shot. Tap Barrel1/Body in the tree: an instance proxy, which the table does not change.',
      backstage:
        'In `shot.usda`, remove the line `instanceable = true` from Barrel2: its `over "Body"` is read again, and its Body turns green again.',
      params: {},
    },
  },
};

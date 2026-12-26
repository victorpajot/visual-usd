import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { computeInstanceTransforms, computeMask, getInstanceCount, getPrototypePaths, visibleCopies } from '../../engine/pointInstancer';
import { setTargets } from '../../engine/relationships';
import { Stage } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText, type Value } from '../../engine/values';
import type { Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as instancesLesson } from '../20-instances';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/21_pointinstancer.py?raw';

const ROCKS = '/Set/Rocks';
const FOLDER = `${ROCKS}/Prototypes`;
const PEBBLE = `${FOLDER}/Pebble`;
const BLOCK = `${FOLDER}/Block`;
const INDICES = [0, 1, 0, 0, 1];
const POSITIONS = [
  [-8, 0.5, 1],
  [-4, 0.5, 1],
  [0, 1, 1],
  [4, 0.5, 1],
  [8, 0.5, 1],
];
const SCALES = [
  [1, 1, 1],
  [1, 1, 1],
  [2, 2, 2],
  [1, 1, 1],
  [1, 1, 1],
];
/** Le cadre des vues de face : le sol, d'un bout à l'autre. */
const BOUNDS: [number, number, number, number] = [-11, -0.5, 11, 3.5];

/** Le stage que le script ouvre : le plan tel que la leçon 20 l'a laissé. */
export function startStage(): Stage {
  return endStage(instancesLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, le PointInstancer Rocks et ses deux
 * prototypes ; 2, la relationship `prototypes` ; 3, `protoIndices` (la deuxième copie montre le prototype
 * `second`) ; 4, `positions` ; 5, `scales` ; 6, `invisibleIds` (la copie `hidden`).
 */
export function buildScene(steps = 6, second = 1, hidden = 3): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  const set = (path: string, name: string, typeName: string, value: Value) => {
    const prim = root.getPrimAtPath(path)!;
    createAttribute(prim, name, typeName);
    setAttribute(prim, name, value);
  };
  if (steps >= 1) {
    root.definePrim(ROCKS, 'PointInstancer');
    root.definePrim(FOLDER, 'Scope');
    root.definePrim(PEBBLE, 'Sphere');
    set(PEBBLE, 'radius', 'double', 0.5);
    root.definePrim(BLOCK, 'Cube');
    set(BLOCK, 'size', 'double', 1);
  }
  if (steps >= 2) setTargets(root.getPrimAtPath(ROCKS)!, 'prototypes', [PEBBLE, BLOCK]);
  if (steps >= 3) set(ROCKS, 'protoIndices', 'int[]', INDICES.map((index, k) => (k === 1 ? second : index)));
  if (steps >= 4) set(ROCKS, 'positions', 'point3f[]', POSITIONS);
  if (steps >= 5) set(ROCKS, 'scales', 'float3[]', SCALES);
  if (steps >= 6) set(ROCKS, 'invisibleIds', 'int64[]', [hidden]);
  return scene;
}

export function buildStage(steps = 6, second = 1, hidden = 3): Stage {
  return composeStage(buildScene(steps, second, hidden));
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const rocksOf = (stage: Stage) => stage.getPrimAtPath(ROCKS)!;
/** Comme `Usd.PrimRange(rocks.GetPrim())` : Rocks et ses descendants. */
const underRocks = (stage: Stage) => stage.traverse().filter((p) => p.path === ROCKS || p.path.startsWith(`${ROCKS}/`));
/** Une matrice en quatre lignes, comme `Gf.Matrix4d`. */
const rowsOf = (matrix: number[]) => [0, 1, 2, 3].map((k) => matrix.slice(4 * k, 4 * k + 4));
const matrixText = (matrix: number[]) => `( ${rowsOf(matrix).map((row) => `(${row.join(', ')})`).join(', ')} )`;
const specText = (stage: Stage) => exportPrimToString(stage.scene!.files[ROOT_LAYER].getPrimAtPath(ROCKS)!);
/** Une ligne par copie : son rang, le prototype qu'elle montre, et ce que `detail` en dit. */
const copyRows = (stage: Stage, t: (fr: string, en: string) => string, detail: (k: number) => string | undefined = () => undefined, on?: number): Row[] => {
  const rocks = rocksOf(stage);
  const prototypes = getPrototypePaths(rocks);
  const indices = (getAttribute(rocks, 'protoIndices')?.value as number[] | undefined) ?? [];
  const mask = visibleCopies(rocks);
  return indices.map((index, k) => ({
    left: t(`rang ${k}`, `rank ${k}`),
    right: `{{rose:${index}}} → ${nameOf(prototypes[index] ?? '?')}${detail(k) ? ` · ${detail(k)}` : ''}`,
    tag: mask[k] ? undefined : 'invisibleIds',
    tone: 'rouge' as const,
    on: k === on,
    dim: !mask[k],
  }));
};

export const lesson: LessonModule = {
  id: 'pointinstancer',
  order: 21,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : le nombre de copies ; la matrice de la troisième ; les noms des
  // prims que le stage compte sous Rocks ; le masque des copies visibles ; les cibles de `prototypes`.
  results: (stage) => {
    const rocks = rocksOf(stage);
    return [getInstanceCount(rocks), rowsOf(computeInstanceTransforms(rocks)[2]), underRocks(stage).map((p) => p.name), computeMask(rocks), getPrototypePaths(rocks)];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  focusPrim: ROCKS,
  controls: { second: '1', hidden: 3 },
  ideaFigures: ['onePrim', 'arrays', 'noPath'],
  ideaCaptures: [
    null,
    {
      src: '/captures/pointinstancer-properties.png',
      width: 860,
      height: 414,
      caption: {
        fr: 'Dans usdview, les propriétés de Rocks : un A devant un attribut, un R devant une relationship. Les tableaux portent une valeur par copie.',
        en: 'In usdview, the properties of Rocks: an A in front of an attribute, an R in front of a relationship. The arrays hold one value per copy.',
      },
    },
    null,
  ],
  figures: {
    onePrim: ({ t }) => {
      const stage = buildStage(5);
      return [
        { kind: 'text', text: t('Ce que le stage contient', 'What the stage contains') },
        { kind: 'tree', stage, root: ROCKS, highlight: ROCKS },
        { kind: 'text', text: t('Ce qui est dessiné', 'What is drawn') },
        { kind: 'sketch', stage, bounds: BOUNDS, mark: [ROCKS] },
      ];
    },
    arrays: ({ t }) => {
      const stage = buildStage(5);
      const positions = getAttribute(rocksOf(stage), 'positions')!.value as Value[];
      return [{ kind: 'rows', title: t('Chaque copie : son prototype, sa position', 'Each copy: its prototype, its position'), rows: copyRows(stage, t, (k) => pythonText('point3f', positions[k])) }];
    },
    noPath: ({ t }) => {
      const stage = buildStage();
      return [
        { kind: 'rows', title: t('Une copie cachée par son id', 'A copy hidden by its id'), rows: copyRows(stage, t) },
        { kind: 'sketch', stage, bounds: BOUNDS, mark: [ROCKS] },
      ];
    },
  },
  worked: {
    setup: ({ t }) => {
      const stage = buildStage(2);
      return [
        {
          name: t('Le PointInstancer et ses prototypes', 'The PointInstancer and its prototypes'),
          value: `rocks = UsdGeom.PointInstancer.Define(\u200bstage, {{vert:"${ROCKS}"}})`,
          note: t(
            'Pebble, une Sphere, et Block, un Cube, sont rangés sous Rocks : ce qu\'un PointInstancer contient n\'est dessiné qu\'à travers ses copies.',
            'Pebble, a Sphere, and Block, a Cube, are stored under Rocks: what a PointInstancer contains is only drawn through its copies.',
          ),
          blocks: [{ kind: 'tree', stage, root: ROCKS, highlight: ROCKS }],
        },
        {
          name: 'prototypes',
          value: 'prototypes = rocks.CreatePrototypesRel()\n\nprototypes.SetTargets(\u200b[pebble.GetPath(), block.GetPath()])',
          note: t(
            'Une relationship : une propriété qui désigne d\'autres prims par leur path. L\'ordre compte : Pebble a le rang 0, Block le rang 1.',
            'A relationship: a property that points at other prims by their path. The order matters: Pebble has rank 0, Block rank 1.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: specText(stage), mark: 'Prototypes/' }],
        },
      ];
    },
    copies: ({ t, ui }) => {
      const second = Number(ui.second);
      const indexed = buildStage(3, second);
      const placed = buildStage(4, second);
      const scaled = buildStage(5, second);
      const indices = getAttribute(rocksOf(indexed), 'protoIndices')!.value!;
      return [
        {
          name: 'protoIndices',
          value: `rocks.CreateProtoIndicesAttr(\u200b${pythonText('int[]', indices)})\n\nrocks.GetInstanceCount() → {{rose:${getInstanceCount(rocksOf(indexed))}}}`,
          note: t('Une valeur par copie : le rang de son prototype. Change celui de la copie de rang 1.', 'One value per copy: the rank of its prototype. Change the one of the copy of rank 1.'),
          blocks: [
            {
              kind: 'choice',
              id: 'second',
              label: 'protoIndices[1]',
              options: [
                { value: '0', label: '0 · Pebble' },
                { value: '1', label: '1 · Block' },
              ],
            },
            { kind: 'rows', rows: copyRows(indexed, t, undefined, 1) },
          ],
        },
        {
          name: 'positions',
          value: 'rocks.CreatePositionsAttr(places)',
          note: t('Une position par copie, au même rang, dans l\'espace local de Rocks.', 'One position per copy, at the same rank, in the local space of Rocks.'),
          blocks: [
            { kind: 'usda', file: ROOT_LAYER, text: specText(placed), mark: 'positions' },
            { kind: 'sketch', stage: placed, bounds: BOUNDS, mark: [ROCKS] },
          ],
        },
        {
          name: 'scales',
          value: `matrices = rocks\u200b.ComputeInstanceTransformsAtTime(\u200btemps, temps)\n\nmatrices[2] → {{rose:${matrixText(computeInstanceTransforms(rocksOf(scaled))[2])}}}`,
          note: t(
            'Une échelle par copie. `ComputeInstanceTransformsAtTime` rend la matrice de chaque copie : son échelle, son orientation, sa position.',
            'One scale per copy. `ComputeInstanceTransformsAtTime` returns the matrix of each copy: its scale, its orientation, its position.',
          ),
          blocks: [{ kind: 'sketch', stage: scaled, bounds: BOUNDS, mark: [ROCKS] }],
        },
      ];
    },
    notPrim: ({ t, ui }) => {
      const hidden = Number(ui.hidden);
      const stage = buildStage(6, 1, hidden);
      const rocks = rocksOf(stage);
      return [
        {
          name: t('Ce que le stage compte', 'What the stage counts'),
          value: `[prim.GetName() for prim in Usd.PrimRange(rocks.GetPrim())]\n\n→ {{rose:[${underRocks(stage).map((p) => `'${p.name}'`).join(', ')}]}}`,
          note: t(
            `${getInstanceCount(rocks)} copies dessinées, ${underRocks(stage).length} prims. Une instance de la leçon précédente est un prim, avec son path et ses opinions ; une copie n'a ni l'un ni les autres.`,
            `${getInstanceCount(rocks)} copies drawn, ${underRocks(stage).length} prims. An instance of the previous lesson is a prim, with its path and its opinions; a copy has neither.`,
          ),
          blocks: [{ kind: 'tree', stage, root: ROCKS }],
        },
        {
          name: 'invisibleIds',
          value: `rocks.CreateInvisibleIdsAttr([{{rose:${hidden}}}])\n\nrocks.ComputeMaskAtTime(temps)\n\n→ {{rose:[${computeMask(rocks).map((visible) => (visible ? 'True' : 'False')).join(', ')}]}}`,
          note: t(
            'Sans `ids` écrits, l\'id d\'une copie est son rang. La copie cachée garde sa place dans les tableaux.',
            'With no `ids` written, the id of a copy is its rank. The hidden copy keeps its place in the arrays.',
          ),
          blocks: [
            { kind: 'stepper', id: 'hidden', label: t('id caché', 'hidden id'), min: 0, max: 4 },
            { kind: 'rows', rows: copyRows(stage, t, undefined, hidden) },
            { kind: 'sketch', stage, bounds: BOUNDS, mark: [ROCKS] },
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/21_pointinstancer.py' },
  lexicon: ['pointInstancer', 'relationship', 'instance', 'path'],
  reference: { label: 'UsdGeomPointInstancer (documentation OpenUSD)', url: 'https://openusd.org/release/api/class_usd_geom_point_instancer.html' },
  texts: {
    fr: {
      title: 'PointInstancer',
      ideas: [
        "**Un {{terme:PointInstancer}} est un seul {{or:prim}} qui place beaucoup de copies.**\n\nUne copie est une ligne dans des tableaux, pas un prim. Des milliers de copies n'ajoutent rien à l'arbre du stage.",
        "**`prototypes` désigne les prims à copier, `protoIndices` choisit celui de chaque copie.**\n\n`prototypes` est une {{terme:relationship}} : une propriété qui désigne des prims par leur {{vert:path}}. `positions`, `orientations` et `scales` placent chaque copie, au même rang.",
        "**Une copie n'a pas de path.**\n\nElle se désigne par son rang, ou par son id. `invisibleIds` cache les copies qu'il nomme.",
      ],
      cases: [
        { title: 'Un prim, deux prototypes', text: 'Des cailloux sur le sol : un PointInstancer, et les deux formes qu\'il copie.', worked: 'setup' },
        { title: 'Cinq copies', text: 'Trois tableaux, une valeur par copie.', worked: 'copies' },
        { title: 'Une copie n\'est pas un prim', text: 'Ce que le stage compte, et comment cacher une copie.', worked: 'notPrim' },
      ],
      code:
        "`UsdGeom.PointInstancer.Define(stage, path)` crée le {{or:prim}}. `CreatePrototypesRel()` rend sa relationship `prototypes` ; `SetTargets(paths)` lui donne ses cibles, `GetTargets()` les lit.\n\n`CreateProtoIndicesAttr`, `CreatePositionsAttr`, `CreateScalesAttr` et `CreateInvisibleIdsAttr` écrivent les tableaux. `GetInstanceCount()` compte les copies, `ComputeInstanceTransformsAtTime(temps, temps)` rend leurs matrices, `ComputeMaskAtTime(temps)` dit lesquelles sont visibles.\n\n`Usd.PrimRange(prim)` parcourt un prim et ses descendants, comme `Traverse()` parcourt le stage.",
      render:
        "Rocks est choisi : quatre copies visibles, une cachée. Touche Pebble dans l'arbre et change son `radius` : les copies de ce prototype suivent toutes. Passe la `visibility` de Rocks à `invisible` : ses copies disparaissent ensemble.",
      backstage:
        "Dans `shot.usda`, ajoute une sixième copie : une valeur de plus dans `protoIndices`, dans `positions` et dans `scales`. Vide ensuite `invisibleIds` : la copie cachée revient.",
      params: {},
    },
    en: {
      title: 'PointInstancer',
      ideas: [
        '**A {{terme:PointInstancer}} is a single {{or:prim}} that places many copies.**\n\nA copy is a row in arrays, not a prim. Thousands of copies add nothing to the tree of the stage.',
        '**`prototypes` points at the prims to copy, `protoIndices` picks the one of each copy.**\n\n`prototypes` is a {{terme:relationship}}: a property that points at prims by their {{vert:path}}. `positions`, `orientations` and `scales` place each copy, at the same rank.',
        '**A copy has no path.**\n\nIt is referred to by its rank, or by its id. `invisibleIds` hides the copies it names.',
      ],
      cases: [
        { title: 'One prim, two prototypes', text: 'Rocks on the ground: a PointInstancer, and the two shapes it copies.', worked: 'setup' },
        { title: 'Five copies', text: 'Three arrays, one value per copy.', worked: 'copies' },
        { title: 'A copy is not a prim', text: 'What the stage counts, and how to hide a copy.', worked: 'notPrim' },
      ],
      code:
        '`UsdGeom.PointInstancer.Define(stage, path)` creates the {{or:prim}}. `CreatePrototypesRel()` returns its `prototypes` relationship; `SetTargets(paths)` gives it its targets, `GetTargets()` reads them.\n\n`CreateProtoIndicesAttr`, `CreatePositionsAttr`, `CreateScalesAttr` and `CreateInvisibleIdsAttr` write the arrays. `GetInstanceCount()` counts the copies, `ComputeInstanceTransformsAtTime(time, time)` returns their matrices, `ComputeMaskAtTime(time)` tells which ones are visible.\n\n`Usd.PrimRange(prim)` traverses a prim and its descendants, like `Traverse()` traverses the stage.',
      render:
        'Rocks is selected: four visible copies, one hidden. Tap Pebble in the tree and change its `radius`: the copies of that prototype all follow. Switch the `visibility` of Rocks to `invisible`: its copies disappear together.',
      backstage:
        'In `shot.usda`, add a sixth copy: one more value in `protoIndices`, in `positions` and in `scales`. Then empty `invisibleIds`: the hidden copy comes back.',
      params: {},
    },
  },
};

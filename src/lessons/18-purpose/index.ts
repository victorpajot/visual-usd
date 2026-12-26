import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { computePurpose, computeVisibility, type Purpose } from '../../engine/hierarchy';
import { DRAWN_ATTRIBUTES } from '../../engine/imaging';
import { Stage, type Prim } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { addXformOp } from '../../engine/xform';
import type { Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as kindsLesson } from '../17-kinds';
import { TREE_FILE, TREE1 } from '../12-payloads';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/18_purpose.py?raw';

const POLE = '/Set/Pole';
const BALL = '/Set/Props/Ball';
const CROWN = `${TREE1}/Crown`;
const TRUNK = `${TREE1}/Trunk`;
const PROXY = `${TREE1}/Proxy`;
const PURPOSE = 'purpose';
const PURPOSES: Purpose[] = ['default', 'render', 'proxy', 'guide'];
const GPRIMS = new Set(['Sphere', 'Cube', 'Cone', 'Cylinder']);
/** Le cadre des vues de face : tout le plan, de Barrel3 à Tree1. */
const BOUNDS: [number, number, number, number] = [-11, -1, 10, 5];

/** Le stage que le script ouvre : le plan tel que la leçon 17 l'a laissé. */
export function startStage(): Stage {
  return endStage(kindsLesson);
}

const writePurpose = (prim: Prim, purpose: string) => {
  createAttribute(prim, PURPOSE, 'token', ['uniform']);
  setAttribute(prim, PURPOSE, purpose);
};

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, Tree reçoit `treePurpose` dans
 * tree.usda (render dans le script ; une chaîne vide : aucun purpose écrit) ; 2, le Cube Proxy, de purpose
 * proxy ; 3, Pole devient un guide et Tree1 porte la visibility que `MakeVisible()` laisse (`hidden` :
 * celle que `MakeInvisible()` écrit).
 */
export function buildScene(steps = 3, treePurpose = 'render', hidden = false): Scene {
  const scene = sceneOf(startStage());
  const asset = scene.files[TREE_FILE];
  if (steps >= 1 && treePurpose) writePurpose(asset.getPrimAtPath('/Tree')!, treePurpose);
  if (steps >= 2) {
    const proxy = asset.definePrim('/Tree/Proxy', 'Cube');
    createAttribute(proxy, 'size', 'double');
    setAttribute(proxy, 'size', 2);
    createAttribute(proxy, 'primvars:displayColor', 'color3f[]');
    setAttribute(proxy, 'primvars:displayColor', [[0, 0.5, 0]]);
    addXformOp(proxy, 'translate', [0, 1, 0]);
    addXformOp(proxy, 'scale', [1, 2, 1]);
    writePurpose(proxy, 'proxy');
  }
  if (steps >= 3) {
    const root = scene.files[ROOT_LAYER];
    writePurpose(root.getPrimAtPath(POLE)!, 'guide');
    const tree1 = root.getPrimAtPath(TREE1)!;
    createAttribute(tree1, 'visibility', 'token');
    setAttribute(tree1, 'visibility', hidden ? 'invisible' : 'inherited');
  }
  return scene;
}

export function buildStage(steps = 3, treePurpose = 'render', hidden = false): Stage {
  return composeStage(buildScene(steps, treePurpose, hidden));
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);
/** Comme `GetPurposeAttr().Get()` : la valeur écrite, sinon le fallback du schéma. */
const authoredPurpose = (stage: Stage, path: string) => String(getAttribute(stage.getPrimAtPath(path)!, PURPOSE)?.value ?? 'default');
const isAuthored = (stage: Stage, path: string) => Boolean(getAttribute(stage.getPrimAtPath(path)!, PURPOSE)?.authored);
const computed = (stage: Stage, path: string) => computePurpose(stage, stage.getPrimAtPath(path)!);
/** La géométrie du plan, rangée par purpose calculé, dans l'ordre du parcours. */
const byPurpose = (stage: Stage): [Purpose, string[]][] => {
  const gprims = stage.traverse().filter((p) => GPRIMS.has(p.typeName));
  return PURPOSES.map((purpose) => [purpose, gprims.filter((p) => computePurpose(stage, p) === purpose).map((p) => nameOf(p.path))]);
};
/** Tree1 et ses enfants : le purpose calculé de chacun, écrit sur lui ou reçu de son parent. */
const familyRows = (stage: Stage, t: (fr: string, en: string) => string, on?: string): Row[] =>
  [TREE1, TRUNK, CROWN, PROXY].map((path) => {
    const authored = isAuthored(stage, path);
    const received = !authored && computed(stage, path) !== 'default';
    return { left: `{{vert:${path}}}`, right: `"${computed(stage, path)}"`, tag: authored ? t('écrit', 'written') : received ? t('reçu', 'received') : 'fallback', tone: authored ? ('orange' as const) : ('violet' as const), on: path === on, dim: !authored && !received };
  });
/** Le début du prim spec de Tree, sans ses variant sets. */
const head = (text: string) => {
  const lines = text.split('\n');
  const cut = lines.findIndex((l) => l.trim().startsWith('variantSet'));
  return cut < 0 ? text : [...lines.slice(0, cut), '    …', '}'].join('\n');
};

export const lesson: LessonModule = {
  id: 'purpose',
  order: 18,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : pour quatre prims, le purpose que rend l'attribut puis le purpose
  // calculé ; la géométrie du plan rangée par purpose ; la visibility calculée de Crown et de Proxy quand
  // Tree1 est invisible.
  results: (stage) => {
    const hidden = buildStage(3, 'render', true);
    return [
      [TREE1, CROWN, PROXY, BALL].map((path) => [path, authoredPurpose(stage, path), computed(stage, path)]),
      byPurpose(stage),
      [CROWN, PROXY].map((path) => [path, computeVisibility(hidden, hidden.getPrimAtPath(path)!)]),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showPurposes: true,
  editableAttributes: [...DRAWN_ATTRIBUTES, PURPOSE].sort(),
  focusPrim: PROXY,
  controls: { treePurpose: 'render', view: 'render' },
  ideaFigures: ['roles', 'received', 'whoDraws', 'hidden'],
  ideaCaptures: [
    null,
    null,
    {
      src: '/captures/purpose-display.png',
      width: 248,
      height: 146,
      caption: {
        fr: 'Dans usdview, le menu Display Purposes choisit les purposes dessinés. À l\'ouverture, seul proxy est coché.',
        en: 'In usdview, the Display Purposes menu picks the purposes that are drawn. On opening, only proxy is checked.',
      },
    },
    null,
  ],
  figures: {
    roles: ({ t }) => {
      const stage = buildStage();
      const tags: Record<string, string> = { render: t('rendu final', 'final render'), proxy: t('version légère', 'lightweight version'), guide: t('repère', 'marker'), default: t('aucun rôle particulier', 'no special role') };
      return [
        {
          kind: 'rows',
          title: t('Un purpose par rôle', 'One purpose per role'),
          rows: [CROWN, PROXY, POLE, BALL].map((path) => ({ left: `{{vert:${path}}}`, right: `"${computed(stage, path)}"`, tag: tags[computed(stage, path)], tone: 'orange' as const })),
        },
      ];
    },
    received: ({ t }) => [{ kind: 'rows', title: t('Le purpose de Tree1 et de ses enfants', 'The purpose of Tree1 and of its children'), rows: familyRows(buildStage(), t) }],
    whoDraws: ({ t }) => {
      const stage = buildStage();
      return [
        { kind: 'text', text: t('Rendu final : `default` et `render`', 'Final render: `default` and `render`') },
        { kind: 'sketch', stage, bounds: BOUNDS, purposes: ['default', 'render'] },
        { kind: 'text', text: t('Viewport de travail : `default` et `proxy`', 'Working viewport: `default` and `proxy`') },
        { kind: 'sketch', stage, bounds: BOUNDS, purposes: ['default', 'proxy'] },
      ];
    },
    hidden: ({ t }) => {
      const stage = buildStage(3, 'render', true);
      const row = (path: string): Row => ({ left: `{{vert:${path}}}`, right: `"${computed(stage, path)}"`, tag: t('caché', 'hidden'), tone: 'rouge' as const, dim: true });
      return [
        {
          kind: 'rows',
          title: t('Tree1 est invisible', 'Tree1 is invisible'),
          rows: [{ left: `{{vert:${TREE1}}}`, right: '{{orange:visibility}} "invisible"', tag: t('écrit', 'written'), tone: 'orange' as const, on: true }, row(CROWN), row(TRUNK), row(PROXY)],
        },
      ];
    },
  },
  worked: {
    assetPurpose: ({ t }) => {
      const scene = buildScene();
      const asset = scene.files[TREE_FILE];
      return [
        {
          name: t('render sur Tree', 'render on Tree'),
          value: 'tree = UsdGeom.Imageable(\u200basset.GetDefaultPrim())\n\ntree.CreatePurposeAttr(\u200bUsdGeom.Tokens.render)',
          note: t('Dans tree.usda. `purpose` est un attribut de tout prim qui peut se dessiner ; son fallback est `default`.', 'In tree.usda. `purpose` is an attribute of every prim that can be drawn; its fallback is `default`.'),
          blocks: [{ kind: 'usda', file: TREE_FILE, text: head(exportPrimToString(asset.getPrimAtPath('/Tree')!)), mark: PURPOSE }],
        },
        {
          name: t('Proxy, la version légère', 'Proxy, the lightweight version'),
          value: 'proxy = UsdGeom.Cube.Define(\u200basset, "/Tree/Proxy")\n\nproxy.CreatePurposeAttr(\u200bUsdGeom.Tokens.proxy)',
          note: t('Un Cube à la taille de l\'arbre, sous Tree.', 'A Cube the size of the tree, under Tree.'),
          blocks: [{ kind: 'usda', file: TREE_FILE, text: exportPrimToString(asset.getPrimAtPath('/Tree/Proxy')!), mark: PURPOSE }],
        },
        {
          name: t('Pole, un repère', 'Pole, a marker'),
          value: 'poteau = UsdGeom.Imageable.Get(\u200bstage, "/Set/Pole")\n\npoteau.CreatePurposeAttr(\u200bUsdGeom.Tokens.guide)',
          note: t('Dans shot.usda.', 'In shot.usda.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(scene.files[ROOT_LAYER].getPrimAtPath(POLE)!), mark: PURPOSE }],
        },
      ];
    },
    receivedPurpose: ({ t, ui }) => {
      const treePurpose = ui.treePurpose === 'none' ? '' : String(ui.treePurpose);
      const stage = buildStage(3, treePurpose);
      return [
        {
          name: t('L\'attribut de Crown', 'The attribute of Crown'),
          value: `crown.GetPurposeAttr().Get() → {{rose:"${authoredPurpose(stage, CROWN)}"}}`,
          note: t('Crown n\'écrit pas de purpose : `Get()` rend le fallback du schéma.', 'Crown writes no purpose: `Get()` returns the fallback of the schema.'),
          blocks: [{ kind: 'usda', file: TREE_FILE, text: exportPrimToString(stage.scene!.files[TREE_FILE].getPrimAtPath('/Tree/Crown')!) }],
        },
        {
          name: t('Le purpose de Crown', 'The purpose of Crown'),
          value: `crown.ComputePurpose() → {{rose:"${computed(stage, CROWN)}"}}`,
          note: t('`ComputePurpose()` regarde aussi les ancêtres. Change le purpose écrit sur Tree : Trunk et Crown le reçoivent, Proxy garde le sien.', '`ComputePurpose()` also looks at the ancestors. Change the purpose written on Tree: Trunk and Crown receive it, Proxy keeps its own.'),
          blocks: [
            {
              kind: 'choice',
              id: 'treePurpose',
              label: 'Tree',
              options: [
                { value: 'render', label: '"render"' },
                { value: 'guide', label: '"guide"' },
                { value: 'none', label: t('rien d\'écrit', 'nothing written') },
              ],
            },
            { kind: 'rows', rows: familyRows(stage, t, CROWN) },
          ],
        },
      ];
    },
    whoDrawsWhat: ({ t, ui }) => {
      const stage = buildStage();
      const view = String(ui.view) as Purpose;
      const hidden = buildStage(3, 'render', true);
      const visibility = (path: string) => computeVisibility(hidden, hidden.getPrimAtPath(path)!);
      return [
        {
          name: t('La géométrie, par purpose', 'The geometry, by purpose'),
          value: 'UsdGeom.Imageable(prim)\u200b.ComputePurpose()',
          note: t('Pour chaque prim de géométrie du plan : `prim.IsA(UsdGeom.Gprim)`.', 'For each geometry prim of the shot: `prim.IsA(UsdGeom.Gprim)`.'),
          blocks: [{ kind: 'rows', rows: byPurpose(stage).map(([purpose, names]) => ({ left: `"${purpose}"`, right: names.join(', '), tone: 'orange' as const })) }],
        },
        {
          name: t('Ce qu\'un outil dessine', 'What a tool draws'),
          value: `"default" + {{rose:"${view}"}}`,
          note: t('Chaque outil choisit. Le rendu final demande `render`, un viewport de travail `proxy` ; `guide` se montre à la demande.', 'Each tool chooses. The final render asks for `render`, a working viewport for `proxy`; `guide` is shown on demand.'),
          blocks: [
            {
              kind: 'choice',
              id: 'view',
              label: t('En plus de default', 'On top of default'),
              options: [
                { value: 'render', label: 'render' },
                { value: 'proxy', label: 'proxy' },
                { value: 'guide', label: 'guide' },
              ],
            },
            { kind: 'sketch', stage, bounds: BOUNDS, purposes: ['default', view] },
          ],
        },
        {
          name: t('Tree1 invisible', 'Tree1 invisible'),
          value: `arbre.MakeInvisible()\n\ncrown.ComputeVisibility() → {{rose:"${visibility(CROWN)}"}}\n\nproxy.ComputeVisibility() → {{rose:"${visibility(PROXY)}"}}`,
          note: t('La visibility passe avant le purpose : quel que soit le choix de l\'outil, rien de Tree1 n\'est dessiné.', 'The visibility comes before the purpose: whatever the tool chooses, nothing of Tree1 is drawn.'),
          blocks: [{ kind: 'sketch', stage: hidden, bounds: BOUNDS, purposes: ['default', view] }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/18_purpose.py' },
  lexicon: ['purpose', 'visibility', 'imageable', 'fallback', 'gprim'],
  reference: { label: 'Purpose (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-purpose' },
  texts: {
    fr: {
      title: 'Purpose et visibilité',
      ideas: [
        "**Le {{terme:purpose}} dit à quoi sert un {{or:prim}}.**\n\n`render` : la géométrie du rendu final. `proxy` : sa version légère. `guide` : un repère. Sans rien écrire, un prim a le purpose `default`.",
        "**Un prim qui n'écrit pas de purpose reçoit celui de son parent.**\n\nÉcrit sur Tree, `render` vaut pour Trunk et Crown. Proxy écrit le sien.",
        "**Chaque outil choisit les purposes qu'il dessine.**\n\n`default` est toujours dessiné. Le rendu final y ajoute `render`, un viewport de travail `proxy`.",
        "**La {{terme:visibility}} passe avant : un prim `invisible` cache ses descendants, quel que soit leur purpose.**\n\nUne visibility peut s'animer ; un purpose, non.",
      ],
      cases: [
        { title: 'Le purpose d\'un asset', text: 'L\'arbre reçoit sa géométrie de rendu et sa version légère ; le poteau devient un repère.', worked: 'assetPurpose' },
        { title: 'Le purpose qu\'un prim reçoit', text: 'Crown n\'écrit rien : son purpose vient de plus haut.', worked: 'receivedPurpose' },
        { title: 'Qui dessine quoi', text: 'Le même plan, vu par des outils qui ne demandent pas les mêmes purposes.', worked: 'whoDrawsWhat' },
      ],
      code:
        "`UsdGeom.Imageable(prim)` donne accès à `purpose` et à `visibility` ; `UsdGeom.Imageable.Get(stage, path)` fait de même à partir d'un path. `CreatePurposeAttr(valeur)` écrit le purpose, `GetPurposeAttr().Get()` lit l'attribut du {{or:prim}}, `ComputePurpose()` compte aussi ses ancêtres.\n\nLes noms sont dans `UsdGeom.Tokens` : `render`, `proxy`, `guide`, et `default_` avec un tiret bas.\n\n`MakeInvisible()` et `MakeVisible()` écrivent la visibility ; `ComputeVisibility()` la calcule, ancêtres compris.",
      render:
        "La vue dessine `default` et `proxy`, comme usdview à l'ouverture : l'arbre est une boîte. Sous la vue, coche `render` et décoche `proxy`. Proxy est choisi : change son purpose dans le tableau.",
      backstage:
        "Dans `shot.usda`, ajoute `uniform token purpose = \"proxy\"` dans Props, sous sa ligne `visibility`. Tout ce que Props contient reçoit ce purpose et quitte la vue, qui dessine `default` et `render`.",
      params: {},
    },
    en: {
      title: 'Purpose and visibility',
      ideas: [
        '**The {{terme:purpose}} states what a {{or:prim}} is for.**\n\n`render`: the geometry of the final render. `proxy`: its lightweight version. `guide`: a marker. With nothing written, a prim has the purpose `default`.',
        '**A prim that writes no purpose receives the one of its parent.**\n\nWritten on Tree, `render` holds for Trunk and Crown. Proxy writes its own.',
        '**Each tool chooses the purposes it draws.**\n\n`default` is always drawn. The final render adds `render`, a working viewport `proxy`.',
        '**The {{terme:visibility}} comes first: an `invisible` prim hides its descendants, whatever their purpose.**\n\nA visibility can be animated; a purpose cannot.',
      ],
      cases: [
        { title: 'The purpose of an asset', text: 'The tree gets its render geometry and its lightweight version; the pole becomes a marker.', worked: 'assetPurpose' },
        { title: 'The purpose a prim receives', text: 'Crown writes nothing: its purpose comes from higher up.', worked: 'receivedPurpose' },
        { title: 'Who draws what', text: 'The same shot, seen by tools that do not ask for the same purposes.', worked: 'whoDrawsWhat' },
      ],
      code:
        '`UsdGeom.Imageable(prim)` gives access to `purpose` and to `visibility`; `UsdGeom.Imageable.Get(stage, path)` does the same from a path. `CreatePurposeAttr(value)` writes the purpose, `GetPurposeAttr().Get()` reads the attribute of the {{or:prim}}, `ComputePurpose()` also counts its ancestors.\n\nThe names are in `UsdGeom.Tokens`: `render`, `proxy`, `guide`, and `default_` with an underscore.\n\n`MakeInvisible()` and `MakeVisible()` write the visibility; `ComputeVisibility()` computes it, ancestors included.',
      render:
        'The view draws `default` and `proxy`, like usdview on opening: the tree is a box. Under the view, check `render` and uncheck `proxy`. Proxy is selected: change its purpose in the table.',
      backstage:
        'In `shot.usda`, add `uniform token purpose = "proxy"` in Props, under its `visibility` line. Everything Props contains receives that purpose and leaves the view, which draws `default` and `render`.',
      params: {},
    },
  },
};

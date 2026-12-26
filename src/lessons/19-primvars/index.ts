import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { cornerValues, expectedCount, findPrimvarWithInheritance, getInterpolation, hasPrimvar, meshTopology, setInterpolation, type MeshTopology, type PrimvarInterpolation, type Vec3 } from '../../engine/primvars';
import { Stage } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import type { Block, Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as purposeLesson } from '../18-purpose';
import { BARREL1 } from '../11-references';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/19_primvars.py?raw';

const GROUND = '/Set/Ground';
const PROPS = '/Set/Props';
const BALL = '/Set/Props/Ball';
const BODY1 = `${BARREL1}/Body`;
const COLOR = 'primvars:displayColor';
const WETNESS = 'primvars:wetness';
const POINTS: Vec3[] = [
  [-10, 0, -2],
  [0, 0, -2],
  [10, 0, -2],
  [-10, 0, 2],
  [0, 0, 2],
  [10, 0, 2],
];
const GREEN: Vec3 = [0, 0.5, 0];
const OLIVE: Vec3 = [0.5, 0.5, 0];
const BROWN: Vec3 = [0.5, 0.25, 0];
/** Les couleurs du sol pour chaque interpolation : autant de valeurs que l'interpolation en demande. */
const PALETTE: Record<string, Vec3[]> = {
  constant: [GREEN],
  uniform: [GREEN, OLIVE],
  vertex: [GREEN, OLIVE, BROWN, GREEN, OLIVE, BROWN],
  faceVarying: [GREEN, GREEN, OLIVE, OLIVE, GREEN, GREEN, OLIVE, OLIVE],
};
const SHOWN: PrimvarInterpolation[] = ['constant', 'uniform', 'vertex', 'faceVarying'];

/** Le stage que le script ouvre : le plan tel que la leçon 18 l'a laissé. */
export function startStage(): Stage {
  return endStage(purposeLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, le Mesh Ground, ses points et ses
 * faces ; 2, sa couleur, avec l'interpolation `interpolation` (uniform dans le script) et autant de valeurs
 * qu'elle en demande ; 3, le primvar wetness sur Props.
 */
export function buildScene(steps = 3, interpolation: PrimvarInterpolation = 'uniform'): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  if (steps >= 1) {
    const ground = root.definePrim(GROUND, 'Mesh');
    setAttribute(ground, 'points', POINTS);
    setAttribute(ground, 'faceVertexCounts', [4, 4]);
    setAttribute(ground, 'faceVertexIndices', [0, 3, 4, 1, 1, 4, 5, 2]);
    setAttribute(ground, 'subdivisionScheme', 'none');
    if (steps >= 2) {
      setAttribute(ground, COLOR, PALETTE[interpolation]);
      setInterpolation(ground, 'displayColor', interpolation);
    }
  }
  if (steps >= 3) {
    const props = root.getPrimAtPath(PROPS)!;
    createAttribute(props, WETNESS, 'float');
    setAttribute(props, WETNESS, 0.5);
  }
  return scene;
}

export function buildStage(steps = 3, interpolation: PrimvarInterpolation = 'uniform'): Stage {
  return composeStage(buildScene(steps, interpolation));
}

const topologyOf = (stage: Stage): MeshTopology => meshTopology(stage.getPrimAtPath(GROUND)!)!;
const cornerCount = (topology: MeshTopology) => expectedCount(topology, 'faceVarying');
/** Le sol vu de dessus, coloré par sa couleur d'affichage ramenée aux coins des faces. */
const groundView = (stage: Stage, extra: Partial<Extract<Block, { kind: 'mesh' }>> = {}): Block => {
  const ground = stage.getPrimAtPath(GROUND)!;
  const topology = topologyOf(stage);
  const values = getAttribute(ground, COLOR)?.value;
  const interpolation = getInterpolation(ground, 'displayColor');
  return { kind: 'mesh', topology, colors: Array.isArray(values) ? (cornerValues(topology, values, interpolation) as Vec3[][]) : undefined, ...extra };
};
const WHERE: Record<string, [string, string]> = {
  constant: ['une pour tout le prim', 'one for the whole prim'],
  uniform: ['une par face', 'one per face'],
  vertex: ['une par point', 'one per point'],
  faceVarying: ['une par coin de face', 'one per face corner'],
};
/** Qui a le primvar wetness : le prim qui l'écrit, ceux qui le reçoivent, ceux qui ne l'ont pas. */
const wetnessRows = (stage: Stage, t: (fr: string, en: string) => string): Row[] =>
  [PROPS, BALL, BODY1, GROUND].map((path) => {
    const prim = stage.getPrimAtPath(path)!;
    const found = findPrimvarWithInheritance(stage, prim, 'wetness');
    const own = hasPrimvar(prim, 'wetness');
    return { left: `{{vert:${path}}}`, right: found ? pythonText('float', found.view.value!) : t('aucune valeur', 'no value'), tag: own ? t('écrit', 'written') : found ? t('reçu', 'received') : undefined, tone: own ? ('orange' as const) : ('violet' as const), on: own, dim: !found };
  });

export const lesson: LessonModule = {
  id: 'primvars',
  order: 19,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : le nombre de points, de faces et de coins du sol ; l'interpolation
  // de sa couleur et son nombre de valeurs ; le nombre de valeurs attendu par interpolation ; l'interpolation
  // de la couleur de Ball ; ce que Ball sait de wetness (il ne l'écrit pas, sa valeur, l'attribut qui la donne).
  results: (stage) => {
    const ground = stage.getPrimAtPath(GROUND)!;
    const topology = topologyOf(stage);
    const ball = stage.getPrimAtPath(BALL)!;
    const found = findPrimvarWithInheritance(stage, ball, 'wetness')!;
    return [
      [topology.points.length, topology.faces.length, cornerCount(topology)],
      [getInterpolation(ground, 'displayColor'), (getAttribute(ground, COLOR)!.value as unknown[]).length],
      SHOWN.map((interpolation) => [interpolation, expectedCount(topology, interpolation)]),
      getInterpolation(ball, 'displayColor'),
      [hasPrimvar(ball, 'wetness'), found.view.value, `${found.prim.path}.${WETNESS}`],
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  focusPrim: GROUND,
  controls: { interpolation: 'uniform' },
  ideaFigures: ['named', 'fourWays', 'seam', 'received'],
  ideaCaptures: [
    null,
    {
      src: '/captures/primvars-interpolation.png',
      width: 860,
      height: 234,
      caption: {
        fr: 'Dans usdview, l\'attribut primvars:displayColor de Ground est sélectionné. L\'onglet Meta Data montre son interpolation.',
        en: 'In usdview, the attribute primvars:displayColor of Ground is selected. The Meta Data tab shows its interpolation.',
      },
    },
    null,
    null,
  ],
  figures: {
    named: ({ t }) => [
      {
        kind: 'rows',
        title: t('Trois attributs de Ground', 'Three attributes of Ground'),
        rows: [
          { left: '{{orange:points}}', tag: t('géométrie', 'geometry'), tone: 'violet' as const, dim: true },
          { left: '{{orange:faceVertexIndices}}', tag: t('géométrie', 'geometry'), tone: 'violet' as const, dim: true },
          { left: '{{orange:primvars:displayColor}}', tag: 'primvar', tone: 'orange' as const, on: true },
        ],
      },
    ],
    fourWays: () => SHOWN.map((interpolation) => groundView(buildStage(3, interpolation), { where: interpolation, title: `\`${interpolation}\`` })),
    seam: () => [groundView(buildStage(3, 'vertex'), { where: 'vertex', title: '`vertex`' }), groundView(buildStage(3, 'faceVarying'), { where: 'faceVarying', title: '`faceVarying`' })],
    received: ({ t }) => [{ kind: 'rows', title: t('Le primvar wetness', 'The primvar wetness'), rows: wetnessRows(buildStage(), t) }],
  },
  worked: {
    groundMesh: ({ t }) => {
      const stage = buildStage(1);
      const topology = topologyOf(stage);
      return [
        {
          name: t('Les points', 'The points'),
          value: `ground = UsdGeom.Mesh.Define(\u200bstage, "/Set/Ground")\n\nground.CreatePointsAttr(\u200b[(-10, 0, -2), (0, 0, -2), …])\n\nlen(ground.GetPointsAttr().Get()) → {{rose:${topology.points.length}}}`,
          note: t('Le sol vu de dessus : X vers la droite, Z vers le bas. Chaque point a un numéro, son rang dans la liste.', 'The ground seen from above: X to the right, Z downwards. Each point has an index, its rank in the list.'),
          blocks: [{ kind: 'mesh', topology, numbers: 'points' }],
        },
        {
          name: t('Les faces', 'The faces'),
          value: `ground.CreateFaceVertexCountsAttr([4, 4])\n\nground.CreateFaceVertexIndicesAttr(\u200b[0, 3, 4, 1, 1, 4, 5, 2])\n\nground.GetFaceCount() → {{rose:${topology.faces.length}}}`,
          note: t(`Deux faces de quatre coins. Les quatre premiers numéros sont les points de la première face : ${cornerCount(topology)} coins en tout, numérotés en rose.`, `Two faces of four corners. The first four indices are the points of the first face: ${cornerCount(topology)} corners in all, numbered in pink.`),
          blocks: [{ kind: 'mesh', topology, numbers: 'corners' }],
        },
      ];
    },
    oneColor: ({ t, ui }) => {
      const interpolation = String(ui.interpolation) as PrimvarInterpolation;
      const stage = buildStage(2, interpolation);
      const topology = topologyOf(stage);
      const count = expectedCount(topology, interpolation);
      const attribute = stage.getPrimAtPath(GROUND)!.attributes.find((a) => a.name === COLOR)!;
      return [
        {
          name: t('L\'interpolation', 'The interpolation'),
          value: `color = ground.CreateDisplayColorPrimvar(\u200bUsdGeom.Tokens.${interpolation})`,
          note: t('Elle dit combien de valeurs le primvar porte sur ce sol.', 'It states how many values the primvar holds on this ground.'),
          blocks: [
            { kind: 'choice', id: 'interpolation', label: 'interpolation', options: SHOWN.map((value) => ({ value, label: value })) },
            { kind: 'rows', rows: SHOWN.map((value) => ({ left: `"${value}"`, right: `{{rose:${expectedCount(topology, value)}}}`, tag: t(...WHERE[value]), tone: 'orange' as const, on: value === interpolation, dim: value !== interpolation })) },
          ],
        },
        {
          name: t('Les valeurs', 'The values'),
          value: `color.Set(values)\n\nlen(color.Get()) → {{rose:${count}}}`,
          note: t('Une pastille par valeur, là où elle se pose. Entre deux valeurs, le moteur de rendu fait un dégradé.', 'One dot per value, where it sits. Between two values, the renderer makes a gradient.'),
          blocks: [groundView(stage, { where: interpolation })],
        },
        {
          name: t('Dans le fichier', 'In the file'),
          value: `color.GetInterpolation() → {{rose:"${interpolation}"}}`,
          note: t('L\'interpolation est une métadonnée de l\'attribut, entre parenthèses après sa valeur.', 'The interpolation is a metadata of the attribute, between parentheses after its value.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: `color3f[] primvars:displayColor = ${attribute.value} (\n    interpolation = "${interpolation}"\n)`, mark: 'interpolation', wrap: true }],
        },
      ];
    },
    forShaders: ({ t }) => {
      const stage = buildStage();
      const found = findPrimvarWithInheritance(stage, stage.getPrimAtPath(BALL)!, 'wetness')!;
      return [
        {
          name: t('wetness, sur Props', 'wetness, on Props'),
          value: 'props_api = UsdGeom.PrimvarsAPI(\u200bstage.GetPrimAtPath("/Set/Props"))\n\nwetness = props_api.CreatePrimvar(\u200b"wetness", Sdf.ValueTypeNames.Float)\n\nwetness.Set(0.5)',
          note: t('Un primvar au nom libre, pour un shader. Sans interpolation écrite, il est `constant`.', 'A primvar with a free name, for a shader. With no written interpolation, it is `constant`.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(stage.scene!.files[ROOT_LAYER].getPrimAtPath(PROPS)!), mark: 'wetness' }],
        },
        {
          name: t('Ball le reçoit', 'Ball receives it'),
          value: `api = UsdGeom.PrimvarsAPI(ball)\n\napi.HasPrimvar("wetness") → {{rose:${hasPrimvar(stage.getPrimAtPath(BALL)!, 'wetness') ? 'True' : 'False'}}}\n\napi.FindPrimvarWithInheritance(\u200b"wetness").Get() → {{rose:${pythonText('float', found.view.value!)}}}`,
          note: t('Ball n\'écrit pas wetness : il reçoit celui de Props, comme tous les descendants de Props. Ground, hors de Props, n\'a rien.', 'Ball does not write wetness: it receives the one of Props, like all the descendants of Props. Ground, outside Props, has nothing.'),
          blocks: [{ kind: 'rows', rows: wetnessRows(stage, t) }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/19_primvars.py' },
  lexicon: ['primvar', 'primvarInterpolation', 'mesh', 'attribute', 'gprim'],
  reference: { label: 'Primvar (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-primvar' },
  texts: {
    fr: {
      title: 'Primvars et interpolation',
      ideas: [
        "**Un {{terme:primvar}} est un attribut que le moteur de rendu transmet aux shaders.**\n\nSon nom commence par `primvars:`. La couleur d'affichage, `primvars:displayColor`, en est un.",
        "**Son interpolation dit combien de valeurs il porte et où elles se posent.**\n\n`constant` : une pour tout le prim. `uniform` : une par face. `vertex` : une par point. `faceVarying` : une par coin de face.",
        "**Avec `vertex`, deux faces voisines partagent les valeurs de leurs points communs. Avec `faceVarying`, chaque face a les siennes.**\n\nC'est ce qui permet une couture dans des UV.",
        "**Un primvar `constant` écrit sur un prim vaut pour ses descendants.**\n\nUn primvar d'une autre interpolation reste sur son prim.",
      ],
      cases: [
        { title: 'Le sol, un Mesh', text: 'Pour compter des valeurs par face ou par point, il faut des faces et des points.', worked: 'groundMesh' },
        { title: 'Une couleur, quatre interpolations', text: 'La même couleur d\'affichage, posée de quatre façons sur le sol.', worked: 'oneColor' },
        { title: 'Un primvar pour les shaders', text: 'Une valeur écrite une fois sur Props, lue par toute la géométrie de Props.', worked: 'forShaders' },
      ],
      code:
        "`UsdGeom.Mesh` porte les points et les faces. `CreateDisplayColorPrimvar(interpolation)` rend un `UsdGeom.Primvar` : `Set(values)`, `Get()`, `GetInterpolation()`.\n\n`UsdGeom.PrimvarsAPI(prim)` crée et cherche les primvars d'un {{or:prim}} : `CreatePrimvar(name, type)`, `HasPrimvar(name)`, et `FindPrimvarWithInheritance(name)` qui compte aussi les ancêtres.\n\n`Sdf.ValueTypeNames` porte les types de valeurs : `Float`, `Color3fArray`.",
      render:
        "Ground est choisi. Dans le tableau, `primvars:displayColor` a une pastille par valeur : change la couleur d'une face. Choisis ensuite Props et regarde `primvars:wetness`.",
      backstage:
        "Dans `shot.usda`, sur Ground, remplace `\"uniform\"` par `\"constant\"` et ne garde qu'une couleur entre les crochets : tout le sol la prend.",
      params: {},
    },
    en: {
      title: 'Primvars and interpolation',
      ideas: [
        '**A {{terme:primvar}} is an attribute that the renderer passes to the shaders.**\n\nIts name starts with `primvars:`. The display colour, `primvars:displayColor`, is one of them.',
        '**Its interpolation states how many values it holds and where they sit.**\n\n`constant`: one for the whole prim. `uniform`: one per face. `vertex`: one per point. `faceVarying`: one per face corner.',
        '**With `vertex`, two neighbouring faces share the values of their common points. With `faceVarying`, each face has its own.**\n\nThat is what allows a seam in UVs.',
        '**A `constant` primvar written on a prim holds for its descendants.**\n\nA primvar of another interpolation stays on its prim.',
      ],
      cases: [
        { title: 'The ground, a Mesh', text: 'To count values per face or per point, you need faces and points.', worked: 'groundMesh' },
        { title: 'One colour, four interpolations', text: 'The same display colour, laid on the ground in four ways.', worked: 'oneColor' },
        { title: 'A primvar for the shaders', text: 'A value written once on Props, read by all the geometry of Props.', worked: 'forShaders' },
      ],
      code:
        '`UsdGeom.Mesh` holds the points and the faces. `CreateDisplayColorPrimvar(interpolation)` returns a `UsdGeom.Primvar`: `Set(values)`, `Get()`, `GetInterpolation()`.\n\n`UsdGeom.PrimvarsAPI(prim)` creates and looks up the primvars of a {{or:prim}}: `CreatePrimvar(name, type)`, `HasPrimvar(name)`, and `FindPrimvarWithInheritance(name)` which also counts the ancestors.\n\n`Sdf.ValueTypeNames` holds the value types: `Float`, `Color3fArray`.',
      render:
        'Ground is selected. In the table, `primvars:displayColor` has one swatch per value: change the colour of a face. Then select Props and look at `primvars:wetness`.',
      backstage:
        'In `shot.usda`, on Ground, replace `"uniform"` with `"constant"` and keep a single colour between the brackets: the whole ground takes it.',
      params: {},
    },
  },
};

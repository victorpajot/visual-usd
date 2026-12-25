import { setAttribute } from '../../engine/attributes';
import { Stage } from '../../engine/stage';
import { addXformOp, computeLocalToWorldTransform, extractTranslation, getLocalTransformation, getXformOpOrder, opName, setXformOpOrder } from '../../engine/xform';
import type { LessonModule } from '../types';
import source from '../../../python/lecons/05_transforms.py?raw';

export const SET = '/Set';
export const PROPS = '/Set/Props';
export const BALL = '/Set/Props/Ball';
export const CRATE = '/Set/Props/Crate';
export const POLE = '/Set/Pole';

/** Ce que le lecteur change dans les cas pratiques ; les valeurs par défaut sont celles du script. */
export interface XformChoices {
  /** La hauteur de Ball : le `y` de son `xformOp:translate`. */
  ballY: number;
  /** `xformOp:scale` de Pole est cité par `xformOpOrder`. */
  scaleOrdered: boolean;
  /** L'angle de la rotation de Pole autour de Z, en degrés. */
  angle: number;
  /** Rotate avant translate dans la liste de Pole. */
  swapped: boolean;
  /** Le déplacement du groupe Props : le `x` de son `xformOp:translate`. */
  propsX: number;
}
export const DEFAULTS: XformChoices = { ballY: 2, scaleOrdered: false, angle: 90, swapped: false, propsX: -2 };

/**
 * Le stage après les `steps` premières étapes du script :
 * 0, les prims à l'origine ; 1, Ball posée sur Crate ; 2, les trois ops de Pole ; 3, la liste de Pole
 * réécrite (sans scale, dans l'ordre choisi) ; 4, le groupe Props déplacé.
 */
export function buildStage(steps = 4, choices: XformChoices = DEFAULTS): Stage {
  const stage = Stage.createInMemory();
  stage.definePrim(SET, 'Xform');
  stage.definePrim(PROPS, 'Xform');
  const ball = stage.definePrim(BALL, 'Sphere');
  stage.definePrim(CRATE, 'Cube');
  const pole = stage.definePrim(POLE, 'Cylinder');
  setAttribute(ball, 'primvars:displayColor', [[1, 0, 0]]);
  setAttribute(pole, 'axis', 'Y');
  setAttribute(pole, 'height', 4);
  setAttribute(pole, 'radius', 0.25);
  if (steps >= 1) addXformOp(ball, 'translate', [0, choices.ballY, 0]);
  if (steps >= 2) {
    addXformOp(pole, 'translate', [4, 0, 0]);
    addXformOp(pole, 'rotateXYZ', [0, 0, choices.angle]);
    addXformOp(pole, 'scale', [2, 1, 2]);
  }
  if (steps >= 3) {
    const order = choices.swapped ? [opName('rotateXYZ'), opName('translate')] : [opName('translate'), opName('rotateXYZ')];
    setXformOpOrder(pole, choices.scaleOrdered ? [...order, opName('scale')] : order);
  }
  if (steps >= 4) addXformOp(stage.getPrimAtPath(PROPS)!, 'translate', [choices.propsX, 0, 0]);
  return stage;
}

export const lesson: LessonModule = {
  id: 'transforms',
  order: 5,
  // Pas de réglages : les valeurs, l'ordre des ops et leur présence dans la liste se changent là où on les lit.
  params: [],
  stage: () => buildStage(),
  // Ce que le script range dans `results` : la liste des ops de Pole, puis les positions des cas 3 et 4.
  results: (stage) => {
    const ball = stage.getPrimAtPath(BALL)!;
    const pole = stage.getPrimAtPath(POLE)!;
    return [
      getXformOpOrder(buildStage(2).getPrimAtPath(POLE)!),
      getXformOpOrder(pole),
      extractTranslation(getLocalTransformation(pole)),
      extractTranslation(getLocalTransformation(buildStage(3, { ...DEFAULTS, swapped: true }).getPrimAtPath(POLE)!)),
      extractTranslation(getLocalTransformation(ball)),
      extractTranslation(computeLocalToWorldTransform(stage, ball)),
    ];
  },
  showAttributes: true,
  showXform: true,
  focusPrim: POLE,
  ideaFigures: ['xformOps', 'opOrder', 'orderMatters', 'localWorld'],
  formulaFigure: 'localWorldFormula',
  ideaCaptures: [
    null,
    {
      src: '/captures/transforms-xformops.png',
      width: 1020,
      height: 160,
      caption: {
        fr: 'Les propriétés de `Pole` dans usdview : trois {{orange:xformOps}} écrits, et `xformOpOrder`, qui en nomme deux.',
        en: 'The properties of `Pole` in usdview: three {{orange:xformOps}} written, and `xformOpOrder`, which names two of them.',
      },
    },
    null,
    {
      src: '/captures/transforms-local-to-world.png',
      width: 1020,
      height: 40,
      caption: {
        fr: "`Ball` dans usdview : la ligne « Local to World Xform » est calculée, aucun {{ciel:fichier}} ne l'écrit. Sa dernière parenthèse porte la place de `Ball` dans le monde.",
        en: '`Ball` in usdview: the “Local to World Xform” row is computed, no {{ciel:file}} writes it. Its last parenthesis holds the place of `Ball` in the world.',
      },
    },
  ],
  python: { source, file: 'python/lecons/05_transforms.py' },
  lexicon: ['xformOp', 'xformOpOrder', 'localTransform', 'worldTransform'],
  reference: { label: 'UsdGeomXformable', url: 'https://openusd.org/release/api/class_usd_geom_xformable.html#details' },
  texts: {
    fr: {
      title: 'Transformations',
      ideas: [
        "**Une transformation s'écrit avec des attributs : les {{terme:xformOps}}.**\n\nChaque {{orange:xformOp}} porte une opération : une translation, une rotation, une échelle, ou une matrice entière. Un {{or:prim}} sans xformOp reste à la place de son parent.",
        "**`xformOpOrder` liste les ops à appliquer, dans l'ordre.**\n\nUn op que la liste ne cite pas reste dans le {{ciel:fichier}}, sans effet. Dans Maya, un transform a toujours les mêmes opérations, dans le même ordre : ici, chaque prim a sa propre liste.",
        "**Les mêmes ops, dans un autre ordre, donnent un autre résultat.**\n\nChaque op agit dans le repère que lui laissent ceux qui le précèdent dans la liste. Translate puis rotate fait tourner le prim sur place, rotate puis translate le fait tourner autour de l'origine.",
        "**La transformation d'un prim est {{terme:locale}} : elle part du repère de son parent.**\n\nSa place {{terme:dans le monde}} cumule les transformations de tous ses ancêtres. Déplacer un groupe déplace ce qu'il contient, sans rien écrire sur ses enfants.",
      ],
      formulaSection: {
        expr: '`p_monde = p_local × M_locale × M_parent`',
        read: "La place d'un point dans le monde : sa place dans le repère du {{or:prim}}, passée par la matrice du prim, puis par celle de son parent.{{note:USD écrit un point comme un vecteur ligne : la matrice la plus proche du point s'écrit en premier.}}",
        terms: [
          { sym: '`p_local`', name: 'point local', text: 'Un point de la géométrie, dans le repère du prim. Le centre de Ball est en `(0, 0, 0)`.' },
          { sym: '`M_locale`', name: 'matrice locale', text: 'Les {{orange:xformOps}} du prim, réunis en une matrice : `GetLocalTransformation()`. Pour Ball, une montée de 2.' },
          { sym: '`M_parent`', name: 'matrice du parent', text: 'Les transformations de tous les ancêtres, réunies elles aussi. Pour Ball, le déplacement de Props.' },
          { sym: '`p_monde`', name: 'point dans le monde', text: 'Le point, une fois tout appliqué : `(-2, 2, 0)` pour le centre de Ball. `ComputeLocalToWorldTransform()` rend le produit des deux matrices.' },
        ],
      },
      cases: [
        {
          title: 'Déplacer un prim',
          text: "`AddTranslateOp` crée l'{{orange:xformOp}} et l'inscrit dans `xformOpOrder`. `Set` lui donne sa {{rose:valeur}}.",
          worked: 'translatePrim',
        },
        {
          title: 'Empiler des ops',
          text: "Chaque `Add…Op` ajoute son op à la fin de `xformOpOrder`. Seuls les ops de la liste s'appliquent.",
          worked: 'stackOps',
        },
        {
          title: "L'ordre compte",
          text: 'Deux ops, deux ordres, deux positions. Le repère du {{or:prim}} est dessiné après chaque op, dans le sens de la liste.',
          worked: 'opOrderCases',
        },
        {
          title: 'Local et monde',
          text: "Le {{ciel:fichier}} n'écrit que la transformation locale de chaque {{or:prim}}. Sa place dans le monde se calcule, ancêtres compris.",
          worked: 'localWorldCases',
        },
      ],
      code:
        "`UsdGeom.Xformable(prim)` construit un objet Python qui pointe vers le {{or:prim}} et porte les fonctions des prims transformables : `Xform`, `Sphere`, `Cube` et les autres géométries. Rappel dans [Schémas et classes Python](/fr/schemas).\n\n`xform.AddTranslateOp()`, `xform.AddRotateXYZOp()` et `xform.AddScaleOp()` créent chacun un {{orange:xformOp}} et ajoutent son nom à la fin de `xformOpOrder`. Ils rendent l'op, dont `Set((x, y, z))` écrit la {{rose:valeur}}.{{note:Une translation s'écrit en `double3`, une rotation et une échelle en `float3` : ce sont les types de valeurs que ces appels choisissent. La rotation est en degrés.}}\n\n`xform.GetOrderedXformOps()` rend les ops que cite `xformOpOrder`, dans l'ordre. `xform.SetXformOpOrder(ops)` réécrit la liste.\n\n`xform.GetLocalTransformation()` rend la matrice du prim par rapport à son parent, un `Gf.Matrix4d`. `matrice.ExtractTranslation()` rend la position qu'elle donne.\n\n`xform.ComputeLocalToWorldTransform(time)` rend la matrice du prim dans le monde. `Usd.TimeCode.Default()` demande la valeur hors animation.",
      render:
        "Touche un {{or:prim}}, puis change ses {{orange:xformOps}} : leurs {{rose:valeurs}}, leur ordre, leur présence dans `xformOpOrder`. Sur Pole, échange translate et rotateXYZ : il quitte sa place. Déplace Props : Ball et Crate suivent.",
      backstage:
        "Le {{ciel:fichier .usda}} écrit un {{orange:attribut}} par op, et `xformOpOrder`. Retire un nom de la liste : l'op n'est plus appliqué, sa ligne reste. Sors le bloc de `Ball` de celui de `Props` : il ne suit plus le groupe. Les autres types d'ops se lisent aussi : `float xformOp:rotateZ = 45`, une fois nommé dans la liste.",
      params: {},
    },
    en: {
      title: 'Transforms',
      ideas: [
        '**A transform is written with attributes: the {{terme:xformOps}}.**\n\nEach {{orange:xformOp}} holds one operation: a translation, a rotation, a scale, or a whole matrix. A {{or:prim}} with no xformOp stays where its parent is.',
        '**`xformOpOrder` lists the ops to apply, in order.**\n\nAn op the list does not name stays in the {{ciel:file}}, with no effect. In Maya, a transform always has the same operations, in the same order: here, each prim has its own list.',
        '**The same ops, in another order, give another result.**\n\nEach op acts in the frame left by the ones before it in the list. Translate then rotate turns the prim in place, rotate then translate turns it around the origin.',
        '**The transform of a prim is {{terme:local}}: it starts from the frame of its parent.**\n\nIts place {{terme:in the world}} accumulates the transforms of all its ancestors. Moving a group moves what it contains, with nothing written on its children.',
      ],
      formulaSection: {
        expr: '`p_world = p_local × M_local × M_parent`',
        read: 'The place of a point in the world: its place in the frame of the {{or:prim}}, passed through the matrix of the prim, then through that of its parent.{{note:USD writes a point as a row vector: the matrix closest to the point is written first.}}',
        terms: [
          { sym: '`p_local`', name: 'local point', text: 'A point of the geometry, in the frame of the prim. The centre of Ball is at `(0, 0, 0)`.' },
          { sym: '`M_local`', name: 'local matrix', text: 'The {{orange:xformOps}} of the prim, gathered into one matrix: `GetLocalTransformation()`. For Ball, a rise of 2.' },
          { sym: '`M_parent`', name: 'matrix of the parent', text: 'The transforms of all the ancestors, gathered as well. For Ball, the move of Props.' },
          { sym: '`p_world`', name: 'point in the world', text: 'The point, once everything is applied: `(-2, 2, 0)` for the centre of Ball. `ComputeLocalToWorldTransform()` returns the product of the two matrices.' },
        ],
      },
      cases: [
        {
          title: 'Move a prim',
          text: '`AddTranslateOp` creates the {{orange:xformOp}} and records it in `xformOpOrder`. `Set` gives it its {{rose:value}}.',
          worked: 'translatePrim',
        },
        {
          title: 'Stack ops',
          text: 'Each `Add…Op` adds its op at the end of `xformOpOrder`. Only the ops of the list are applied.',
          worked: 'stackOps',
        },
        {
          title: 'Order matters',
          text: 'Two ops, two orders, two positions. The frame of the {{or:prim}} is drawn after each op, in list order.',
          worked: 'opOrderCases',
        },
        {
          title: 'Local and world',
          text: 'The {{ciel:file}} only writes the local transform of each {{or:prim}}. Its place in the world is computed, ancestors included.',
          worked: 'localWorldCases',
        },
      ],
      code:
        '`UsdGeom.Xformable(prim)` builds a Python object that points to the {{or:prim}} and carries the functions of transformable prims: `Xform`, `Sphere`, `Cube` and the other geometries. Reminder in [Schemas and Python classes](/en/schemas).\n\n`xform.AddTranslateOp()`, `xform.AddRotateXYZOp()` and `xform.AddScaleOp()` each create an {{orange:xformOp}} and add its name at the end of `xformOpOrder`. They return the op, whose `Set((x, y, z))` writes the {{rose:value}}.{{note:A translation is written as a `double3`, a rotation and a scale as a `float3`: these are the value types those calls pick. The rotation is in degrees.}}\n\n`xform.GetOrderedXformOps()` returns the ops that `xformOpOrder` lists, in order. `xform.SetXformOpOrder(ops)` rewrites the list.\n\n`xform.GetLocalTransformation()` returns the matrix of the prim relative to its parent, a `Gf.Matrix4d`. `matrix.ExtractTranslation()` returns the position it gives.\n\n`xform.ComputeLocalToWorldTransform(time)` returns the matrix of the prim in the world. `Usd.TimeCode.Default()` asks for the value outside of any animation.',
      render:
        'Tap a {{or:prim}}, then change its {{orange:xformOps}}: their {{rose:values}}, their order, their presence in `xformOpOrder`. On Pole, swap translate and rotateXYZ: it leaves its place. Move Props: Ball and Crate follow.',
      backstage:
        'The {{ciel:.usda file}} writes one {{orange:attribute}} per op, and `xformOpOrder`. Remove a name from the list: the op is no longer applied, its line stays. Take the block of `Ball` out of the block of `Props`: it no longer follows the group. The other types of ops are read too: `float xformOp:rotateZ = 45`, once the list names it.',
      params: {},
    },
  },
};

import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { isAbstract, isDefined, specifierName } from '../../engine/hierarchy';
import type { Stage } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import { addXformOp } from '../../engine/xform';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as sublayersLesson, ANIM, CRATE, ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/09_specifiers.py?raw';

export const CONE = '/Set/Props/Cone';
export const CLASS = '/_class_Prop';
const TRANSLATE = 'xformOp:translate';
const COLOR = 'primvars:displayColor';

/** Le stage que le script ouvre : `shot.usda` et ses deux sublayers, tels que la leçon 8 les a laissés. */
export function startStage(): Stage {
  return endStage(sublayersLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, l'over de Cone dans anim.usda ;
 * 2, le def de Cone dans shot.usda ; 3, la class `_class_Prop` dans shot.usda.
 */
export function buildScene(steps = 3): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  if (steps >= 1) addXformOp(scene.files[ANIM].overridePrim(CONE), 'translate', [3, 0, 0]);
  if (steps >= 2) root.definePrim(CONE, 'Cone');
  if (steps >= 3) {
    const model = root.createClassPrim(CLASS);
    createAttribute(model, COLOR, 'color3f[]');
    setAttribute(model, COLOR, [[1, 1, 0]]);
  }
  return scene;
}

export function buildStage(steps = 3): Stage {
  return composeStage(buildScene(steps));
}

const names = (stage: Stage) => stage.traverse().map((p) => p.name);
const py = (value: boolean) => (value ? 'True' : 'False');
/** Le prim spec qu'un layer écrit pour un prim, tel que le fichier le porte. */
const specText = (stage: Stage, layer: string, path: string) => exportPrimToString(stage.scene!.files[layer].getPrimAtPath(path)!);
const BOUNDS: [number, number, number, number] = [-4.5, -1.5, 2.5, 4.5];

export const lesson: LessonModule = {
  id: 'specifiers',
  order: 9,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : les specifiers de Crate, Cone avant et après son def, la class.
  results: (stage) => {
    const crate = stage.getPrimAtPath(CRATE)!;
    const before = buildStage(1);
    const ghost = before.getPrimAtPath(CONE)!;
    const cone = stage.getPrimAtPath(CONE)!;
    const model = stage.getPrimAtPath(CLASS)!;
    return [
      crate.stack!.map((s) => specifierName(s.spec.specifier)),
      specifierName(crate.specifier),
      [!!ghost, isDefined(before, ghost), names(before).includes('Cone')],
      [isDefined(stage, cone), names(stage).includes('Cone')],
      getAttribute(cone, TRANSLATE)!.value,
      [specifierName(model.specifier), isDefined(stage, model), isAbstract(stage, model), names(stage).includes('_class_Prop')],
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  focusPrim: CONE,
  controls: { define: 'def' },
  ideaFigures: ['threeSpecifiers', 'defAndOver', 'overAlone', 'classPrim'],
  ideaCaptures: [
    null,
    null,
    null,
    {
      src: '/captures/specifiers-abstract-prims.png',
      width: 760,
      height: 378,
      caption: {
        fr: 'Dans usdview, l\'arbre ne montre pas les classes. Le menu Show, option Abstract Prims (Classes), les affiche : `_class_Prop` apparaît en bas, sans type.',
        en: 'In usdview, the tree does not show classes. The Show menu, option Abstract Prims (Classes), displays them: `_class_Prop` appears at the bottom, with no type.',
      },
    },
  ],
  figures: {
    threeSpecifiers: ({ t }) => [
      {
        kind: 'rows',
        rows: [
          { left: '`def Cube "Crate"`', tag: t('définit le prim', 'defines the prim'), tone: 'or' },
          { left: '`over "Crate"`', tag: t('modifie un prim défini ailleurs', 'modifies a prim defined elsewhere'), tone: 'ciel' },
          { left: '`class "_class_Prop"`', tag: t('définit un modèle', 'defines a template'), tone: 'violet' },
        ],
      },
    ],
    defAndOver: ({ t }) => {
      const crate = buildStage().getPrimAtPath(CRATE)!;
      return [
        {
          kind: 'layers',
          title: t('Les prim specs de {{or:Crate}}', 'The prim specs of {{or:Crate}}'),
          layers: crate.stack!.map((s) => ({ name: s.layer, opinion: [s.spec.specifier, s.spec.typeName, `"${s.spec.name}"`].filter(Boolean).join(' '), wins: s.spec.specifier !== 'over' })),
          result: t('sur le stage : def Cube "Crate"', 'on the stage: def Cube "Crate"'),
        },
      ];
    },
    overAlone: () => [{ kind: 'tree', stage: buildStage(1), highlight: CONE }],
    classPrim: () => {
      const stage = buildStage();
      return [
        { kind: 'usda', file: ROOT_LAYER, text: specText(stage, ROOT_LAYER, CLASS), mark: 'class' },
        { kind: 'tree', stage, highlight: CLASS },
      ];
    },
  },
  worked: {
    specifierOfSpecs: ({ t }) => {
      const stage = buildStage();
      const crate = stage.getPrimAtPath(CRATE)!;
      return [
        {
          name: t('Le specifier de chaque prim spec de Crate', 'The specifier of each prim spec of Crate'),
          value: `[spec.specifier for spec in crate.GetPrimStack()]\n\n→ ${crate.stack!.map((s) => specifierName(s.spec.specifier)).join(', ')}`,
          note: t('Un `def` dans shot.usda, un `over` dans anim.usda.', 'A `def` in shot.usda, an `over` in anim.usda.'),
          blocks: crate.stack!.map((s) => ({ kind: 'usda' as const, file: s.layer, text: exportPrimToString(s.spec), mark: s.spec.specifier === 'def' ? 'def Cube' : 'over' })),
        },
        {
          name: t('Le specifier du prim du stage', 'The specifier of the prim of the stage'),
          value: `crate.GetSpecifier() → ${specifierName(crate.specifier)}`,
          note: t('Un seul `def` suffit, dans n\'importe quel layer du layer stack : le prim est défini.', 'A single `def` is enough, in any layer of the layer stack: the prim is defined.'),
          blocks: [{ kind: 'tree', stage, highlight: CRATE }],
        },
      ];
    },
    overWithoutDef: ({ t }) => {
      const stage = buildStage(1);
      const cone = stage.getPrimAtPath(CONE)!;
      return [
        {
          name: t('Un over sur un prim que personne ne définit', 'An over on a prim nobody defines'),
          value: `anim = Usd.Stage.Open("${ANIM}")\n\ncone_anim = anim\u200b.OverridePrim(\u200b{{vert:"${CONE}"}})`,
          note: t('anim.usda place déjà Cone, que le plan ne contient pas encore.', 'anim.usda already places Cone, which the shot does not contain yet.'),
          blocks: [{ kind: 'usda', file: ANIM, text: specText(stage, ANIM, CONE), mark: 'over' }],
        },
        {
          name: t('Le prim, vu du stage', 'The prim, seen from the stage'),
          value: `cone = stage.GetPrimAtPath({{vert:"${CONE}"}})\n\ncone.IsValid() → ${py(!!cone)}\n\ncone.IsDefined() → ${py(isDefined(stage, cone))}`,
          note: t('Le stage le connaît, mais aucun layer ne le définit : il n\'a pas de type.', 'The stage knows it, but no layer defines it: it has no type.'),
          blocks: [{ kind: 'tree', stage, highlight: CONE }],
        },
        {
          name: t('Le parcours du stage', 'The traversal of the stage'),
          value: `[prim.GetName() for prim in stage.Traverse()]\n\n→ ${names(stage).join(', ')}`,
          note: t('Cone n\'y est pas : `Traverse()` ne rend que les prims définis. Rien ne se dessine.', 'Cone is not in it: `Traverse()` only returns defined prims. Nothing is drawn.'),
          blocks: [{ kind: 'sketch', stage, bounds: BOUNDS }],
        },
      ];
    },
    defArrives: ({ t, ui }) => {
      const defined = ui.define === 'def';
      const stage = buildStage(defined ? 2 : 1);
      const cone = stage.getPrimAtPath(CONE)!;
      return [
        {
          name: t('Un def dans shot.usda', 'A def in shot.usda'),
          value: `stage.DefinePrim({{vert:"${CONE}"}}, {{violet:"Cone"}})\n\ncone.IsDefined() → ${py(isDefined(stage, cone))}`,
          note: defined ? t('Le prim est défini : il a un type, `Traverse()` le rend.', 'The prim is defined: it has a type, `Traverse()` returns it.') : t('Sans ce `def`, le prim reste hors de la scène.', 'Without this `def`, the prim stays out of the scene.'),
          blocks: [
            { kind: 'choice', id: 'define', label: t('Dans shot.usda', 'In shot.usda'), options: [{ value: 'def', label: 'def Cone "Cone"' }, { value: 'none', label: t('rien', 'nothing') }] },
            { kind: 'tree', stage, highlight: CONE },
          ],
        },
        {
          name: t('L\'opinion de anim.usda', 'The opinion of anim.usda'),
          value: `cone.GetAttribute("${TRANSLATE}").Get()\n\n→ {{rose:${pythonText('double3', getAttribute(cone, TRANSLATE)!.value)}}}`,
          note: defined ? t('Elle était déjà là. Maintenant que le prim est défini, elle le place.', 'It was already there. Now that the prim is defined, it places it.') : t('L\'opinion se lit, mais elle ne place rien : le prim n\'est pas défini.', 'The opinion can be read, but it places nothing: the prim is not defined.'),
          blocks: [{ kind: 'sketch', stage, mark: defined ? [CONE] : undefined, bounds: BOUNDS }],
        },
      ];
    },
    classCase: ({ t }) => {
      const stage = buildStage();
      const model = stage.getPrimAtPath(CLASS)!;
      return [
        {
          name: t('Une class dans shot.usda', 'A class in shot.usda'),
          value: `class_prop = stage.CreateClassPrim({{vert:"${CLASS}"}})\n\nUsdGeom.Gprim(class_prop)\u200b.CreateDisplayColorAttr([(1, 1, 0)])`,
          note: t('Un prim modèle, avec une opinion : une couleur.', 'A template prim, with one opinion: a colour.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: specText(stage, ROOT_LAYER, CLASS), mark: 'class' }],
        },
        {
          name: t('Définie, mais abstraite', 'Defined, but abstract'),
          value: `class_prop.IsDefined() → ${py(isDefined(stage, model))}\n\nclass_prop.IsAbstract() → ${py(isAbstract(stage, model))}\n\n"_class_Prop" in traversal → ${py(names(stage).includes('_class_Prop'))}`,
          note: t('`Traverse()` saute les prims abstraits. Sa couleur ne touche aucun prim de la scène.', '`Traverse()` skips abstract prims. Its colour touches no prim of the scene.'),
          blocks: [{ kind: 'tree', stage, highlight: CLASS }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/09_specifiers.py' },
  lexicon: ['specifier', 'def', 'over', 'classPrim', 'primSpec', 'layerStack'],
  reference: { label: 'Specifier (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-specifier' },
  texts: {
    fr: {
      title: 'def, over, class',
      ideas: [
        "**Chaque {{terme:prim spec}} commence par un {{terme:specifier}} : `def`, `over` ou `class`.**\n\nIl dit ce que le {{ciel:layer}} fait du {{or:prim}} : le définir, le modifier, ou en faire un modèle.",
        "**Un {{or:prim}} est défini dès qu'un layer du layer stack écrit `def`.**\n\nLes `over` des autres layers s'ajoutent à lui. Qu'ils soient plus forts ou plus faibles, ils ne changent pas ce `def`.",
        "**Un prim fait seulement d'`over` reste hors de la scène.**\n\nLe {{turquoise:stage}} le connaît et lit ses opinions. Mais `Traverse()` ne le rend pas, et rien ne se dessine.",
        "**Une `class` est un prim modèle.**\n\nElle est définie, mais abstraite : `Traverse()` la saute. D'autres prims peuvent hériter de ses opinions.",
      ],
      cases: [
        { title: 'Le specifier', text: 'Crate a deux prim specs : un par layer qui parle de lui.', worked: 'specifierOfSpecs' },
        { title: 'Un over sans def', text: '`anim.usda` parle d\'un prim que `shot.usda` ne définit pas.', worked: 'overWithoutDef' },
        { title: 'Le def arrive', text: 'Retire le `def` de `shot.usda`, puis remets-le.', worked: 'defArrives' },
        { title: 'Une class', text: 'Un modèle pour les props, placé sous le root.', worked: 'classCase' },
      ],
      code:
        "`spec.specifier` est le {{terme:specifier}} d'un prim spec : `Sdf.SpecifierDef`, `Sdf.SpecifierOver` ou `Sdf.SpecifierClass`. `prim.GetSpecifier()` rend celui du {{or:prim}} du stage, une fois les layers assemblés.\n\n`stage.OverridePrim(path)` écrit un `over`, `stage.DefinePrim(path, type)` un `def`, `stage.CreateClassPrim(path)` une `class`.\n\n`prim.IsValid()` dit que le stage connaît le prim. `prim.IsDefined()` dit qu'un layer le définit, lui et tous ses ancêtres. `prim.IsAbstract()` dit que c'est une class, ou un descendant d'une class. `stage.Traverse()` ne rend que les prims définis et non abstraits.",
      render:
        "L'arbre montre aussi `_class_Prop`, en pointillé : la vue 3D ne la dessine pas. Choisis-la pour lire sa couleur dans le tableau. Choisis Cone : le cadre « Dans les layers » montre son `def` dans `shot.usda` et son `over` dans `anim.usda`.",
      backstage:
        "Dans `shot.usda`, remplace `def Cone \"Cone\"` par `over \"Cone\"` : le cône quitte la vue 3D, et l'arbre le montre en pointillé. Remplace `class` par `def` devant `\"_class_Prop\"` : le prim rejoint la scène, sans type.",
      params: {},
    },
    en: {
      title: 'def, over, class',
      ideas: [
        '**Every {{terme:prim spec}} starts with a {{terme:specifier}}: `def`, `over` or `class`.**\n\nIt tells what the {{ciel:layer}} does with the {{or:prim}}: define it, modify it, or make it a template.',
        '**A {{or:prim}} is defined as soon as one layer of the layer stack writes `def`.**\n\nThe `over`s of the other layers are added to it. Stronger or weaker, they do not change that `def`.',
        '**A prim made only of `over`s stays out of the scene.**\n\nThe {{turquoise:stage}} knows it and reads its opinions. But `Traverse()` does not return it, and nothing is drawn.',
        '**A `class` is a template prim.**\n\nIt is defined, but abstract: `Traverse()` skips it. Other prims can inherit its opinions.',
      ],
      cases: [
        { title: 'The specifier', text: 'Crate has two prim specs: one per layer that talks about it.', worked: 'specifierOfSpecs' },
        { title: 'An over with no def', text: '`anim.usda` talks about a prim `shot.usda` does not define.', worked: 'overWithoutDef' },
        { title: 'The def arrives', text: 'Remove the `def` from `shot.usda`, then put it back.', worked: 'defArrives' },
        { title: 'A class', text: 'A template for the props, placed under the root.', worked: 'classCase' },
      ],
      code:
        '`spec.specifier` is the {{terme:specifier}} of a prim spec: `Sdf.SpecifierDef`, `Sdf.SpecifierOver` or `Sdf.SpecifierClass`. `prim.GetSpecifier()` returns that of the {{or:prim}} of the stage, once the layers are assembled.\n\n`stage.OverridePrim(path)` writes an `over`, `stage.DefinePrim(path, type)` a `def`, `stage.CreateClassPrim(path)` a `class`.\n\n`prim.IsValid()` tells that the stage knows the prim. `prim.IsDefined()` tells that a layer defines it, and all its ancestors. `prim.IsAbstract()` tells that it is a class, or a descendant of a class. `stage.Traverse()` only returns prims that are defined and not abstract.',
      render:
        'The tree also shows `_class_Prop`, dashed: the 3D view does not draw it. Pick it to read its colour in the table. Pick Cone: the “In the layers” frame shows its `def` in `shot.usda` and its `over` in `anim.usda`.',
      backstage:
        'In `shot.usda`, replace `def Cone "Cone"` with `over "Cone"`: the cone leaves the 3D view, and the tree shows it dashed. Replace `class` with `def` in front of `"_class_Prop"`: the prim joins the scene, with no type.',
      params: {},
    },
  },
};

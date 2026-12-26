import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { bind, computeBoundMaterial, computeSurfaceSource, connect, getConnections, getInputs, PREVIEW_SURFACE } from '../../engine/shade';
import { Stage } from '../../engine/stage';
import { exportPrimToString, exportPrimTreeToString } from '../../engine/usda';
import { pythonText, type Value } from '../../engine/values';
import type { Block, Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as collectionsLesson } from '../22-collections';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/23_materials.py?raw';

const PROPS = '/Set/Props';
const BALL = `${PROPS}/Ball`;
const CRATE = `${PROPS}/Crate`;
const LOOKS = '/Set/Looks';
const WOOD = `${LOOKS}/Wood`;
const SURFACE = `${WOOD}/Surface`;
const OUTPUT = 'outputs:surface';
const DIFFUSE = 'inputs:diffuseColor';
const ROUGHNESS = 'inputs:roughness';
const TINT = [0.75, 0.5, 0.25];
/** Les prims que le cas pratique propose de relier au material. */
const HOLDERS = [CRATE, PROPS];
/** Le cadre des vues de face : Props et ses descendants. */
const BOUNDS: [number, number, number, number] = [-10.5, -0.5, 6.5, 4.5];

/** Le stage que le script ouvre : le plan tel que la leçon 22 l'a laissé. */
export function startStage(): Stage {
  return endStage(collectionsLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, le Scope Looks et le Material Wood ;
 * 2, le Shader Surface et son `info:id` ; 3, ses inputs ; 4, la connexion de la sortie surface ; 5, le
 * binding sur `holder`.
 */
export function buildScene(steps = 5, holder = CRATE): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  const set = (path: string, name: string, typeName: string, value: Value, qualifiers: string[] = []) => {
    const prim = root.getPrimAtPath(path)!;
    createAttribute(prim, name, typeName, qualifiers);
    setAttribute(prim, name, value);
  };
  if (steps >= 1) {
    root.definePrim(LOOKS, 'Scope');
    root.definePrim(WOOD, 'Material');
  }
  if (steps >= 2) {
    root.definePrim(SURFACE, 'Shader');
    set(SURFACE, 'info:id', 'token', PREVIEW_SURFACE, ['uniform']);
  }
  if (steps >= 3) {
    set(SURFACE, DIFFUSE, 'color3f', TINT);
    set(SURFACE, ROUGHNESS, 'float', 0.5);
  }
  if (steps >= 4) {
    connect(root.getPrimAtPath(WOOD)!, OUTPUT, 'token', `${SURFACE}.${OUTPUT}`);
    createAttribute(root.getPrimAtPath(SURFACE)!, OUTPUT, 'token');
  }
  if (steps >= 5) bind(root.getPrimAtPath(holder)!, WOOD);
  return scene;
}

export function buildStage(steps = 5, holder = CRATE): Stage {
  return composeStage(buildScene(steps, holder));
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const spec = (stage: Stage, path: string) => stage.scene!.files[ROOT_LAYER].getPrimAtPath(path)!;
/** Comme `UsdShade.MaterialBindingAPI(prim).ComputeBoundMaterial()[0]` : le path du material du prim, s'il en a un. */
const materialOf = (stage: Stage, path: string) => computeBoundMaterial(stage, stage.getPrimAtPath(path)!)?.material;
/** Les prims dessinés qui ont un material. */
const boundPaths = (stage: Stage) => stage.traverse(true).filter((p) => materialOf(stage, p.path)).map((p) => p.path);
/** L'arbre de Props : le nom du material sur chaque prim qui en a un. */
const boundTree = (stage: Stage): Block => ({
  kind: 'tree',
  stage,
  root: PROPS,
  badges: Object.fromEntries(boundPaths(stage).map((path) => [path, { text: nameOf(materialOf(stage, path)!), tone: 'value' as const }])),
});
/** Le réseau : les inputs du shader, sa sortie, la sortie du material. */
const network = (stage: Stage, t: (fr: string, en: string) => string): Block => {
  const shader = stage.getPrimAtPath(SURFACE)!;
  return {
    kind: 'flow',
    vertical: true,
    steps: [
      { label: getInputs(shader).map((input) => `inputs:${input.name}`).join(' · '), sub: t('les réglages du shader Surface', 'the settings of the Surface shader'), tone: 'orange', arrow: PREVIEW_SURFACE },
      { label: `Surface.${OUTPUT}`, sub: t('ce que le shader rend', 'what the shader returns'), tone: 'orange', arrow: '.connect' },
      { label: `Wood.${OUTPUT}`, sub: t('ce que le moteur de rendu lit sur le material', 'what the renderer reads on the material'), tone: 'or' },
    ],
  };
};

export const lesson: LessonModule = {
  id: 'materials',
  order: 23,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : le nom complet de l'input ; les connexions de la sortie du
  // material ; le shader de surface ; le material de Crate ; celui de Ball.
  results: (stage) => {
    const wood = stage.getPrimAtPath(WOOD)!;
    return [DIFFUSE, getConnections(wood, OUTPUT), computeSurfaceSource(stage, wood)?.shader.path ?? null, materialOf(stage, CRATE) ?? null, materialOf(stage, BALL) ?? null];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showMaterials: true,
  editableAttributes: ['axis', 'height', 'primvars:displayColor', 'radius', 'size', 'visibility', DIFFUSE],
  focusPrim: SURFACE,
  controls: { holder: CRATE },
  ideaFigures: ['materialPrim', 'wires', 'bound'],
  ideaCaptures: [
    null,
    {
      src: '/captures/materials-shader.png',
      width: 860,
      height: 254,
      caption: {
        fr: 'Dans usdview, les propriétés du shader Surface : le nom du shader dans info:id, ses deux inputs, sa sortie.',
        en: 'In usdview, the properties of the Surface shader: the name of the shader in info:id, its two inputs, its output.',
      },
    },
    null,
  ],
  figures: {
    materialPrim: ({ t }) => {
      const stage = buildStage(3);
      return [
        { kind: 'tree', stage, root: LOOKS, highlight: WOOD },
        {
          kind: 'rows',
          title: t('Les réglages du shader Surface', 'The settings of the Surface shader'),
          rows: getInputs(stage.getPrimAtPath(SURFACE)!).map((input): Row => ({ left: `inputs:${input.name}`, right: `{{rose:${pythonText(input.typeName, input.value)}}}`, tone: 'orange' })),
        },
      ];
    },
    wires: ({ t }) => [network(buildStage(4), t)],
    bound: ({ t }) => {
      const stage = buildStage();
      return [
        { kind: 'text', text: t('Crate est relié à Wood : il prend sa couleur', 'Crate is bound to Wood: it takes its colour') },
        boundTree(stage),
        { kind: 'sketch', stage, bounds: BOUNDS, mark: boundPaths(stage) },
      ];
    },
  },
  worked: {
    build: ({ t }) => {
      const made = buildStage(1);
      const shaded = buildStage(2);
      const set = buildStage(3);
      return [
        {
          name: 'Material',
          value: `material = UsdShade.Material.Define(\u200bstage, {{vert:"${WOOD}"}})`,
          note: t('Un prim de type Material, rangé sous le Scope Looks, à côté de la géométrie.', 'A prim of type Material, stored under the Looks Scope, next to the geometry.'),
          blocks: [{ kind: 'tree', stage: made, root: LOOKS, highlight: WOOD }],
        },
        {
          name: 'Shader',
          value: `shader = UsdShade.Shader.Define(\u200bstage, {{vert:"${SURFACE}"}})\n\nshader.CreateIdAttr({{rose:"${PREVIEW_SURFACE}"}})`,
          note: t(
            'Un prim sous le material. `info:id` nomme le shader : `UsdPreviewSurface`, le shader de prévisualisation que décrit la spécification USD.',
            'A prim under the material. `info:id` names the shader: `UsdPreviewSurface`, the preview shader that the USD specification describes.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimTreeToString(spec(shaded, WOOD)), mark: 'info:id' }],
        },
        {
          name: 'inputs',
          value: `diffuse_color = shader.CreateInput(\u200b"diffuseColor", Sdf.ValueTypeNames.Color3f)\n\ndiffuse_color.Set({{rose:${pythonText('color3f', getAttribute(set.getPrimAtPath(SURFACE)!, DIFFUSE)!.value)}}})\n\ndiffuse_color.GetFullName() → {{orange:${DIFFUSE}}}`,
          note: t(
            'Un réglage du shader est un attribut dont le nom commence par `inputs:`. `CreateInput` prend son nom et son type de valeur.',
            'A setting of the shader is an attribute whose name starts with `inputs:`. `CreateInput` takes its name and its value type.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimTreeToString(spec(set, WOOD)), mark: 'inputs:' }],
        },
      ];
    },
    wire: ({ t }) => {
      const stage = buildStage(4);
      const wood = stage.getPrimAtPath(WOOD)!;
      return [
        {
          name: t('La connexion', 'The connection'),
          value: 'output = material.CreateSurfaceOutput()\n\noutput.ConnectToSource(\u200bshader.ConnectableAPI(), "surface")',
          note: t(
            'La connexion s\'écrit sur l\'attribut qui reçoit, avec `.connect` : la sortie `surface` du material lit celle du shader.',
            'The connection is written on the attribute that receives, with `.connect`: the `surface` output of the material reads the one of the shader.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimTreeToString(spec(stage, WOOD)), mark: '.connect' }],
        },
        {
          name: t('Le shader de surface', 'The surface shader'),
          value: `output.GetAttr().GetConnections() → {{vert:[${getConnections(wood, OUTPUT).join(', ').replaceAll('.', '.\u200b')}]}}\n\nmaterial.ComputeSurfaceSource()[0].GetPath() → {{vert:${computeSurfaceSource(stage, wood)?.shader.path}}}`,
          note: t(
            '`GetConnections` rend les paths écrits. `ComputeSurfaceSource` suit la connexion jusqu\'au shader.',
            '`GetConnections` returns the written paths. `ComputeSurfaceSource` follows the connection down to the shader.',
          ),
          blocks: [network(stage, t)],
        },
      ];
    },
    bindCase: ({ t, ui }) => {
      const holder = HOLDERS.includes(String(ui.holder)) ? String(ui.holder) : CRATE;
      const stage = buildStage(5, holder);
      return [
        {
          name: 'material:binding',
          value: `prim = stage.GetPrimAtPath({{vert:"${holder}"}})\n\nbinding = UsdShade\u200b.MaterialBindingAPI.Apply(prim)\n\nbinding.Bind(material)`,
          note: t(
            'Un API schema, et une relationship écrite sur la géométrie : elle désigne le material par son path. Relie Crate, ou son parent Props.',
            'An API schema, and a relationship written on the geometry: it points at the material by its path. Bind Crate, or its parent Props.',
          ),
          blocks: [
            { kind: 'choice', id: 'holder', label: t('Prim relié', 'Bound prim'), options: HOLDERS.map((path) => ({ value: path, label: nameOf(path) })) },
            { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(stage, holder)), mark: 'material:binding' },
          ],
        },
        {
          name: t('Le material d\'un prim', 'The material of a prim'),
          value: 'api = UsdShade.MaterialBindingAPI(prim)\n\napi.ComputeBoundMaterial()[0].GetPath()',
          note: t(
            'Le binding le plus proche décide : celui du prim, sinon celui de son plus proche ancêtre qui en écrit un.',
            'The closest binding decides: the one of the prim, otherwise the one of its closest ancestor that writes one.',
          ),
          blocks: [
            {
              kind: 'rows',
              rows: [CRATE, BALL].map((path): Row => {
                const material = materialOf(stage, path);
                return { left: `{{vert:${path}}}`, right: material ? `{{vert:${material}}}` : '{{rose:None}}', dim: !material };
              }),
            },
            boundTree(stage),
            { kind: 'sketch', stage, bounds: BOUNDS, mark: boundPaths(stage) },
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/23_materials.py' },
  lexicon: ['material', 'shader', 'binding', 'relationship'],
  reference: { label: 'UsdShade (documentation OpenUSD)', url: 'https://openusd.org/release/api/usd_shade_page_front.html' },
  texts: {
    fr: {
      title: 'Matériaux et bindings',
      ideas: [
        "**Un {{terme:material}} est un {{or:prim}}, rangé dans la scène comme un autre.**\n\nSous lui, chaque {{terme:shader}} est un prim dont les attributs `inputs:` portent les réglages.",
        "**Des connexions branchent les shaders entre eux, et au material.**\n\nLa sortie `surface` du material est branchée sur la sortie d'un shader. C'est ce réseau que le moteur de rendu lit.",
        "**Un {{terme:binding}} relie une géométrie à son material.**\n\nC'est une relationship, `material:binding`, écrite sur la géométrie. Posée sur un parent, elle vaut pour ses descendants.",
      ],
      cases: [
        { title: 'Un material et son shader', text: 'Du bois pour Crate : un Material, un Shader, deux réglages.', worked: 'build' },
        { title: 'Brancher le shader', text: 'La sortie du material lit celle du shader.', worked: 'wire' },
        { title: 'Relier la géométrie', text: 'Le binding, et ce qu\'il donne à chaque prim.', worked: 'bindCase' },
      ],
      code:
        "`UsdShade.Material.Define` et `UsdShade.Shader.Define` créent les {{or:prims}}. `CreateIdAttr(name)` écrit `info:id`, `CreateInput(name, type)` crée un attribut `inputs:`.\n\n`CreateSurfaceOutput()` rend la sortie `surface` du material ; `ConnectToSource(shader.ConnectableAPI(), \"surface\")` la branche sur la sortie du shader.\n\n`UsdShade.MaterialBindingAPI.Apply(prim)` puis `Bind(material)` écrivent le binding. `ComputeBoundMaterial()` rend deux valeurs : le material du prim, et la relationship qui le lui donne.",
      render:
        "Surface est choisi : change `inputs:diffuseColor`, Crate change de couleur. Dans cette vue 3D, un prim relié à un material prend son `diffuseColor` ; sans material, il garde son `displayColor`. Touche Props dans l'arbre et relie-le à Wood : ses descendants prennent le material.",
      backstage:
        "Dans `shot.usda`, déplace la ligne `rel material:binding = </Set/Looks/Wood>` de Crate vers Ball, avec `prepend apiSchemas = [\"MaterialBindingAPI\"]`. Change ensuite `inputs:diffuseColor` dans le shader.",
      params: {},
    },
    en: {
      title: 'Materials and bindings',
      ideas: [
        '**A {{terme:material}} is a {{or:prim}}, stored in the scene like any other.**\n\nUnder it, each {{terme:shader}} is a prim whose `inputs:` attributes hold the settings.',
        '**Connections plug the shaders into each other, and into the material.**\n\nThe `surface` output of the material is plugged into the output of a shader. This network is what the renderer reads.',
        '**A {{terme:binding}} ties a geometry to its material.**\n\nIt is a relationship, `material:binding`, written on the geometry. Put on a parent, it holds for its descendants.',
      ],
      cases: [
        { title: 'A material and its shader', text: 'Wood for Crate: a Material, a Shader, two settings.', worked: 'build' },
        { title: 'Plugging the shader', text: 'The output of the material reads the one of the shader.', worked: 'wire' },
        { title: 'Binding the geometry', text: 'The binding, and what it gives each prim.', worked: 'bindCase' },
      ],
      code:
        '`UsdShade.Material.Define` and `UsdShade.Shader.Define` create the {{or:prims}}. `CreateIdAttr(name)` writes `info:id`, `CreateInput(name, type)` creates an `inputs:` attribute.\n\n`CreateSurfaceOutput()` returns the `surface` output of the material; `ConnectToSource(shader.ConnectableAPI(), "surface")` plugs it into the output of the shader.\n\n`UsdShade.MaterialBindingAPI.Apply(prim)` then `Bind(material)` write the binding. `ComputeBoundMaterial()` returns two values: the material of the prim, and the relationship that gives it.',
      render:
        'Surface is selected: change `inputs:diffuseColor`, Crate changes colour. In this 3D view, a prim bound to a material takes its `diffuseColor`; with no material, it keeps its `displayColor`. Tap Props in the tree and bind it to Wood: its descendants take the material.',
      backstage:
        'In `shot.usda`, move the line `rel material:binding = </Set/Looks/Wood>` from Crate to Ball, with `prepend apiSchemas = ["MaterialBindingAPI"]`. Then change `inputs:diffuseColor` in the shader.',
      params: {},
    },
  },
};

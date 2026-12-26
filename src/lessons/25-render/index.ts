import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { setTargets } from '../../engine/relationships';
import { getStageRenderSettings, productVars } from '../../engine/render';
import { Stage } from '../../engine/stage';
import { exportPrimToString, exportToString } from '../../engine/usda';
import { pythonText, type Value } from '../../engine/values';
import { addXformOp } from '../../engine/xform';
import type { Block, Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as lightsLesson } from '../24-lights';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/25_render.py?raw';

const CAMERA = '/Set/Camera';
const RENDER = '/Render';
const SETTINGS = `${RENDER}/Settings`;
const BEAUTY = `${RENDER}/Beauty`;
const VARS = `${RENDER}/Vars`;
const COLOR = `${VARS}/color`;
const DIFFUSE = `${VARS}/diffuse`;
const RESOLUTION = [1280, 720];
const IMAGE = 'beauty.exr';
/** Les LPE que le cas pratique propose : la lumière directe, diffuse ou spéculaire. */
const LPES: Record<string, { expression: string; bounce: string; fr: string; en: string; bounceFr: string; bounceEn: string }> = {
  diffuse: { expression: 'C<RD>[<L.>O]', bounce: '<RD>', fr: 'diffus direct', en: 'direct diffuse', bounceFr: 'une réflexion diffuse sur une surface', bounceEn: 'one diffuse reflection on a surface' },
  specular: { expression: 'C<RS>[<L.>O]', bounce: '<RS>', fr: 'spéculaire direct', en: 'direct specular', bounceFr: 'une réflexion spéculaire sur une surface', bounceEn: 'one specular reflection on a surface' },
};

/** Le stage que le script ouvre : le plan tel que la leçon 24 l'a laissé. */
export function startStage(): Stage {
  return endStage(lightsLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, la caméra ; 2, le RenderSettings et sa
 * résolution ; 3, sa relationship `camera` ; 4, le RenderProduct, son nom, et `products` ; 5, le RenderVar
 * color ; 6, le RenderVar diffuse et sa LPE ; 7, `orderedVars` ; 8, `renderSettingsPrimPath`.
 */
export function buildScene(steps = 8, lpe = 'diffuse'): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  const set = (path: string, name: string, typeName: string, value: Value, qualifiers: string[] = []) => {
    const prim = root.getPrimAtPath(path)!;
    createAttribute(prim, name, typeName, qualifiers);
    setAttribute(prim, name, value);
  };
  if (steps >= 1) addXformOp(root.definePrim(CAMERA, 'Camera'), 'translate', [0, 2, 20]);
  if (steps >= 2) {
    root.definePrim(RENDER, 'Scope');
    root.definePrim(SETTINGS, 'RenderSettings');
    set(SETTINGS, 'resolution', 'int2', RESOLUTION, ['uniform']);
  }
  if (steps >= 3) setTargets(root.getPrimAtPath(SETTINGS)!, 'camera', [CAMERA]);
  if (steps >= 4) {
    root.definePrim(BEAUTY, 'RenderProduct');
    set(BEAUTY, 'productName', 'token', IMAGE);
    setTargets(root.getPrimAtPath(SETTINGS)!, 'products', [BEAUTY]);
  }
  if (steps >= 5) {
    root.definePrim(VARS, 'Scope');
    root.definePrim(COLOR, 'RenderVar');
    set(COLOR, 'sourceName', 'string', 'Ci', ['uniform']);
  }
  if (steps >= 6) {
    root.definePrim(DIFFUSE, 'RenderVar');
    set(DIFFUSE, 'sourceType', 'token', 'lpe', ['uniform']);
    set(DIFFUSE, 'sourceName', 'string', (LPES[lpe] ?? LPES.diffuse).expression, ['uniform']);
  }
  if (steps >= 7) setTargets(root.getPrimAtPath(BEAUTY)!, 'orderedVars', [COLOR, DIFFUSE]);
  if (steps >= 8) root.renderSettingsPrimPath = SETTINGS;
  return scene;
}

export function buildStage(steps = 8, lpe = 'diffuse'): Stage {
  return composeStage(buildScene(steps, lpe));
}

const spec = (stage: Stage, path: string) => stage.scene!.files[ROOT_LAYER].getPrimAtPath(path)!;
const read = (stage: Stage, path: string, name: string) => getAttribute(stage.getPrimAtPath(path)!, name)!;
/** L'en-tête du root layer : ses métadonnées, entre parenthèses. */
const header = (stage: Stage) => {
  const text = exportToString(stage);
  return text.slice(0, text.indexOf('\n)\n') + 3);
};
/** Du RenderSettings aux AOV : les relationships à suivre. */
const chain = (stage: Stage, t: (fr: string, en: string) => string): Block => ({
  kind: 'flow',
  vertical: true,
  steps: [
    { label: 'Settings', sub: t('le rendu : sa caméra, sa résolution', 'the render: its camera, its resolution'), tone: 'or', arrow: 'products' },
    { label: 'Beauty', sub: t(`une image : ${IMAGE}`, `one image: ${IMAGE}`), tone: 'or', arrow: 'orderedVars' },
    { label: productVars(stage, stage.getPrimAtPath(BEAUTY)!).map((v) => v.name).join(' · '), sub: t('ses AOV, dans l\'ordre', 'its AOVs, in order'), tone: 'or' },
  ],
});
/** Les AOV de l'image : pour chacun, comment lire sa source, et sa source. */
const varRows = (stage: Stage, t: (fr: string, en: string) => string): Block => ({
  kind: 'rows',
  title: t('Les AOV de Beauty : sourceType, puis sourceName', 'The AOVs of Beauty: sourceType, then sourceName'),
  rows: productVars(stage, stage.getPrimAtPath(BEAUTY)!).map((v): Row => ({ left: `{{or:${v.name}}}`, right: `{{rose:${v.sourceType}}} · {{rose:${v.sourceName}}}`, on: v.sourceType === 'lpe' })),
});

export const lesson: LessonModule = {
  id: 'render',
  order: 25,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : la résolution ; le sourceType et le dataType de color (leurs
  // fallbacks) ; le RenderSettings du stage ; le nom de l'image ; les sources de ses AOV.
  results: (stage) => {
    const settings = getStageRenderSettings(stage);
    return [
      read(stage, SETTINGS, 'resolution').value,
      read(stage, COLOR, 'sourceType').value,
      read(stage, COLOR, 'dataType').value,
      settings?.path ?? null,
      read(stage, BEAUTY, 'productName').value,
      productVars(stage, stage.getPrimAtPath(BEAUTY)!).map((v) => v.sourceName),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showRender: true,
  editableAttributes: ['aspectRatioConformPolicy', 'axis', 'height', 'pixelAspectRatio', 'primvars:displayColor', 'productType', 'radius', 'size', 'sourceType', 'visibility'],
  focusPrim: SETTINGS,
  controls: { lpe: 'diffuse' },
  ideaFigures: ['renderPrims', 'renderChain', 'renderSources'],
  ideaCaptures: [
    {
      src: '/captures/render-settings.png',
      width: 860,
      height: 534,
      caption: {
        fr: 'Dans usdview, les propriétés de Settings : en rouge, les relationships camera et products ; en bleu, la résolution écrite.',
        en: 'In usdview, the properties of Settings: in red, the camera and products relationships; in blue, the written resolution.',
      },
    },
    null,
    {
      src: '/captures/render-var.png',
      width: 860,
      height: 174,
      caption: {
        fr: 'Dans usdview, les propriétés du RenderVar diffuse : sa source est une LPE.',
        en: 'In usdview, the properties of the diffuse RenderVar: its source is an LPE.',
      },
    },
  ],
  figures: {
    renderPrims: () => [{ kind: 'tree', stage: buildStage(), root: RENDER, highlight: SETTINGS }],
    renderChain: ({ t }) => [chain(buildStage(), t)],
    renderSources: ({ t }) => [varRows(buildStage(), t)],
  },
  worked: {
    settings: ({ t }) => {
      const sized = buildStage(2);
      const aimed = buildStage(3);
      const chosen = buildStage();
      return [
        {
          name: 'RenderSettings',
          value: `settings = UsdRender.Settings.Define(\u200bstage, {{vert:"${SETTINGS}"}})\n\nsettings.CreateResolutionAttr(\u200bGf.Vec2i({{rose:${RESOLUTION.join(', ')}}}))`,
          note: t(
            'Un prim, rangé sous `/Render`. `resolution` est un `int2` : `Set` attend un `Gf.Vec2i`, pas un tuple.',
            'A prim, stored under `/Render`. `resolution` is an `int2`: `Set` expects a `Gf.Vec2i`, not a tuple.',
          ),
          blocks: [
            { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(sized, SETTINGS)), mark: 'resolution' },
            {
              kind: 'rows',
              rows: [
                { left: 'resolution', right: `{{rose:${pythonText('int2', read(sized, SETTINGS, 'resolution').fallback ?? null)}}}`, tag: 'fallback', tone: 'orange', dim: true },
                { left: 'resolution', right: `{{rose:${pythonText('int2', read(sized, SETTINGS, 'resolution').value)}}}`, tag: ROOT_LAYER, tone: 'orange' },
              ],
            },
          ],
        },
        {
          name: 'camera',
          value: `vers_camera = settings.CreateCameraRel()\n\nvers_camera.SetTargets([{{vert:"${CAMERA}"}}])`,
          note: t('Une relationship désigne la caméra du rendu : un prim Camera, placé dans la scène.', 'A relationship points at the render camera: a Camera prim, placed in the scene.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(aimed, SETTINGS)), mark: 'rel camera' }],
        },
        {
          name: 'renderSettingsPrimPath',
          value: `stage.SetMetadata(\u200b"renderSettingsPrimPath", {{vert:"${SETTINGS}"}})\n\nUsdRender.Settings\u200b.GetStageRenderSettings(stage)\u200b.GetPath() → {{vert:${getStageRenderSettings(chosen)?.path}}}`,
          note: t(
            'Un stage peut contenir plusieurs RenderSettings. Une métadonnée du layer dit lequel rendre.',
            'A stage can contain several RenderSettings. A layer metadata tells which one to render.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: header(chosen), mark: 'renderSettingsPrimPath', wrap: true }],
        },
      ];
    },
    product: ({ t }) => {
      const made = buildStage(4);
      const colored = buildStage(5);
      const ordered = buildStage(7);
      return [
        {
          name: 'RenderProduct',
          value: `product = UsdRender.Product.Define(\u200bstage, {{vert:"${BEAUTY}"}})\n\nproduct.CreateProductNameAttr(\u200b{{rose:"${IMAGE}"}})\n\nvers_images = settings.CreateProductsRel()\n\nvers_images.SetTargets(\u200b[{{vert:"${BEAUTY}"}}])`,
          note: t(
            'Une image à écrire est un prim. `productName` porte son nom ; la relationship `products` du RenderSettings la désigne.',
            'An image to write is a prim. `productName` holds its name; the `products` relationship of the RenderSettings points at it.',
          ),
          blocks: [
            { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(made, BEAUTY)), mark: 'productName' },
            { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(made, SETTINGS)), mark: 'rel products' },
          ],
        },
        {
          name: 'RenderVar',
          value: `color = UsdRender.Var.Define(\u200bstage, {{vert:"${COLOR}"}})\n\ncolor.CreateSourceNameAttr({{rose:"Ci"}})`,
          note: t(
            'Un AOV est un prim. `sourceName` nomme ce que le moteur de rendu calcule. `sourceType` vaut `raw` : le nom lui est passé tel quel, chaque moteur a les siens.',
            'An AOV is a prim. `sourceName` names what the renderer computes. `sourceType` is `raw`: the name is passed to it as is, each renderer has its own.',
          ),
          blocks: [
            {
              kind: 'rows',
              rows: ['sourceName', 'sourceType', 'dataType'].map((name): Row => {
                const view = read(colored, COLOR, name);
                return { left: name, right: `{{rose:${pythonText(view.typeName, view.value)}}}`, tag: view.authored ? ROOT_LAYER : 'fallback', tone: 'orange', dim: !view.authored };
              }),
            },
          ],
        },
        {
          name: 'orderedVars',
          value: `aovs = [{{vert:"${COLOR}"}}, {{vert:"${DIFFUSE}"}}]\n\nproduct.CreateOrderedVarsRel()\u200b.SetTargets(aovs)`,
          note: t('La relationship `orderedVars` liste les AOV de l\'image, dans l\'ordre.', 'The `orderedVars` relationship lists the AOVs of the image, in order.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(ordered, BEAUTY)), mark: 'orderedVars' }, chain(ordered, t)],
        },
      ];
    },
    lpe: ({ t, ui }) => {
      const key = String(ui.lpe) in LPES ? String(ui.lpe) : 'diffuse';
      const lpe = LPES[key];
      const stage = buildStage(8, key);
      return [
        {
          name: 'sourceType',
          value: `diffuse.CreateSourceTypeAttr({{rose:"lpe"}})\n\ndiffuse.CreateSourceNameAttr(\u200b{{rose:"${lpe.expression}"}})`,
          note: t(
            'Avec `sourceType` à `lpe`, `sourceName` porte une light path expression. Choisis laquelle.',
            'With `sourceType` set to `lpe`, `sourceName` holds a light path expression. Choose which one.',
          ),
          blocks: [
            { kind: 'choice', id: 'lpe', label: 'LPE', options: Object.entries(LPES).map(([value, l]) => ({ value, label: t(l.fr, l.en) })) },
            { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(stage, DIFFUSE)), mark: 'sourceName' },
          ],
        },
        {
          name: t('Lire la LPE', 'Reading the LPE'),
          value: `{{rose:${lpe.expression}}}`,
          note: t(
            'Une LPE décrit un chemin de lumière, de la caméra à la source. Le moteur de rendu range dans l\'AOV la lumière des chemins qui lui correspondent.',
            'An LPE describes a light path, from the camera to the source. The renderer stores in the AOV the light of the paths that match it.',
          ),
          blocks: [
            {
              kind: 'rows',
              rows: [
                { left: 'C', right: t('la caméra', 'the camera') },
                { left: lpe.bounce, right: t(lpe.bounceFr, lpe.bounceEn), on: true },
                { left: '[<L.>O]', right: t('une lampe, ou une surface qui émet', 'a light, or a surface that emits') },
              ],
            },
            varRows(stage, t),
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/25_render.py' },
  lexicon: ['renderSettings', 'renderProduct', 'renderVar', 'lpe', 'relationship'],
  reference: { label: 'UsdRender (documentation OpenUSD)', url: 'https://openusd.org/release/api/usd_render_page_front.html' },
  texts: {
    fr: {
      title: 'Render settings, AOV et LPE',
      ideas: [
        "**Les réglages d'un rendu sont un {{or:prim}} : un {{terme:RenderSettings}}, rangé sous `/Render`.**\n\nIl désigne la caméra, porte la résolution, et liste les images à produire.",
        "**Chaque image est un prim {{terme:RenderProduct}}, chaque AOV un prim {{terme:RenderVar}}.**\n\nDes relationships les relient : du rendu à ses images, de chaque image à ses AOV.",
        "**Une {{terme:LPE}} est la source d'un RenderVar.**\n\nL'attribut `sourceName` porte l'expression, `sourceType` dit que c'est une LPE.",
      ],
      cases: [
        { title: 'Un RenderSettings', text: 'La résolution, la caméra, et le rendu que le stage désigne.', worked: 'settings' },
        { title: 'Une image et ses AOV', text: 'Un RenderProduct, un RenderVar, et la relationship qui les ordonne.', worked: 'product' },
        { title: 'Une LPE', text: 'La source d\'un AOV, lue morceau par morceau.', worked: 'lpe' },
      ],
      code:
        "`UsdRender.Settings`, `UsdRender.Product` et `UsdRender.Var` sont les classes Python des schémas RenderSettings, RenderProduct et RenderVar.\n\n`CreateCameraRel()`, `CreateProductsRel()` et `CreateOrderedVarsRel()` rendent des relationships : `SetTargets` y écrit des paths.\n\n`stage.SetMetadata(\"renderSettingsPrimPath\", path)` désigne le rendu ; `UsdRender.Settings.GetStageRenderSettings(stage)` le retrouve.",
      render:
        "Settings est choisi. Le volet « Ce que le stage demande » suit ses relationships : la caméra, l'image, ses AOV. Touche diffuse dans l'arbre et change `sourceType` : le volet suit. Rien ici ne change la vue 3D : ces prims décrivent les images à produire, c'est le moteur de rendu qui les lit.",
      backstage:
        "Dans `shot.usda`, ajoute un RenderVar sous Vars : `def RenderVar \"alpha\"` avec `uniform token dataType = \"float\"` et `uniform string sourceName = \"a\"`. Ajoute ensuite `</Render/Vars/alpha>` à `orderedVars`.",
      params: {},
    },
    en: {
      title: 'Render settings, AOVs and LPEs',
      ideas: [
        '**The settings of a render are a {{or:prim}}: a {{terme:RenderSettings}}, stored under `/Render`.**\n\nIt points at the camera, holds the resolution, and lists the images to produce.',
        '**Each image is a {{terme:RenderProduct}} prim, each AOV a {{terme:RenderVar}} prim.**\n\nRelationships tie them: from the render to its images, from each image to its AOVs.',
        '**An {{terme:LPE}} is the source of a RenderVar.**\n\nThe `sourceName` attribute holds the expression, `sourceType` tells that it is an LPE.',
      ],
      cases: [
        { title: 'A RenderSettings', text: 'The resolution, the camera, and the render the stage points at.', worked: 'settings' },
        { title: 'An image and its AOVs', text: 'A RenderProduct, a RenderVar, and the relationship that orders them.', worked: 'product' },
        { title: 'An LPE', text: 'The source of an AOV, read piece by piece.', worked: 'lpe' },
      ],
      code:
        '`UsdRender.Settings`, `UsdRender.Product` and `UsdRender.Var` are the Python classes of the RenderSettings, RenderProduct and RenderVar schemas.\n\n`CreateCameraRel()`, `CreateProductsRel()` and `CreateOrderedVarsRel()` return relationships: `SetTargets` writes paths in them.\n\n`stage.SetMetadata("renderSettingsPrimPath", path)` points at the render; `UsdRender.Settings.GetStageRenderSettings(stage)` finds it.',
      render:
        'Settings is selected. The "What the stage asks for" pane follows its relationships: the camera, the image, its AOVs. Tap diffuse in the tree and change `sourceType`: the pane follows. Nothing here changes the 3D view: these prims describe the images to produce, the renderer is what reads them.',
      backstage:
        'In `shot.usda`, add a RenderVar under Vars: `def RenderVar "alpha"` with `uniform token dataType = "float"` and `uniform string sourceName = "a"`. Then add `</Render/Vars/alpha>` to `orderedVars`.',
      params: {},
    },
  },
};

import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { computePurpose, computeVisibility, type Purpose } from '../../engine/hierarchy';
import { illuminates } from '../../engine/lights';
import { getStageRenderSettings } from '../../engine/render';
import { computeBoundMaterial, computeSurfaceSource, connect, PREVIEW_SURFACE, surfaceOutputName } from '../../engine/shade';
import { Stage } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText, type Value } from '../../engine/values';
import { computeLocalToWorldTransform, extractTranslation } from '../../engine/xform';
import type { Block, Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as renderLesson } from '../25-render';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/26_hydra.py?raw';

const PROPS = '/Set/Props';
const CRATE = `${PROPS}/Crate`;
const PROXY = '/Set/Tree1/Proxy';
const LIGHTS = ['/Set/Lights/Key', '/Set/Lights/Fill'];
const WOOD = '/Set/Looks/Wood';
const VIEWPORT = `${WOOD}/Viewport`;
const DIFFUSE = 'inputs:diffuseColor';
const OUTPUT = 'outputs:surface';
/** La couleur du shader que Storm seul lit. */
const TINT = [0.25, 0.5, 0.75];
/** Le render context de Storm, et celui que la documentation de UsdShade donne en exemple. */
const STORM = 'glslfx';
const CONTEXTS = [STORM, 'ri'];
/** Le cadre des vues de face : Props, Ground et leurs voisins. */
const BOUNDS: [number, number, number, number] = [-10.5, -0.5, 10.5, 4.5];

/** Le stage que le script ouvre : le plan tel que la leçon 25 l'a laissé. */
export function startStage(): Stage {
  return endStage(renderLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, le Shader Viewport, son `info:id`
 * et sa couleur ; 2, la sortie `outputs:glslfx:surface` du material Wood, branchée sur lui.
 */
export function buildScene(steps = 2): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  const set = (path: string, name: string, typeName: string, value: Value, qualifiers: string[] = []) => {
    const prim = root.getPrimAtPath(path)!;
    createAttribute(prim, name, typeName, qualifiers);
    setAttribute(prim, name, value);
  };
  if (steps >= 1) {
    root.definePrim(VIEWPORT, 'Shader');
    set(VIEWPORT, 'info:id', 'token', PREVIEW_SURFACE, ['uniform']);
    set(VIEWPORT, DIFFUSE, 'color3f', TINT);
  }
  if (steps >= 2) {
    connect(root.getPrimAtPath(WOOD)!, surfaceOutputName(STORM), 'token', `${VIEWPORT}.${OUTPUT}`);
    createAttribute(root.getPrimAtPath(VIEWPORT)!, OUTPUT, 'token');
  }
  return scene;
}

export function buildStage(steps = 2): Stage {
  return composeStage(buildScene(steps));
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const spec = (stage: Stage, path: string) => stage.scene!.files[ROOT_LAYER].getPrimAtPath(path)!;
const prim = (stage: Stage, path: string) => stage.getPrimAtPath(path)!;
/** Comme `material.ComputeSurfaceSource(renderContext)[0].GetPath()`. */
const surfaceOf = (stage: Stage, renderContext: string) => computeSurfaceSource(stage, prim(stage, WOOD), renderContext)?.shader.path ?? null;
/** Comme `settings.GetIncludedPurposesAttr().Get()` sur le RenderSettings que le stage désigne. */
const includedPurposes = (stage: Stage) => (getAttribute(getStageRenderSettings(stage)!, 'includedPurposes')?.value ?? []) as Purpose[];
/** Où Crate se trouve dans le monde. */
const position = (stage: Stage) => extractTranslation(computeLocalToWorldTransform(stage, prim(stage, CRATE)));
/** Du stage à l'image : qui lit quoi. */
const chain = (t: (fr: string, en: string) => string): Block => ({
  kind: 'flow',
  vertical: true,
  steps: [
    { label: 'stage', sub: t('les prims, une fois les layers composés', 'the prims, once the layers are composed'), tone: 'turquoise', arrow: t('Hydra lit', 'Hydra reads') },
    { label: 'render delegate', sub: t('un moteur de rendu, branché sur Hydra', 'a renderer, plugged into Hydra'), tone: 'violet', arrow: t('calcule', 'computes') },
    { label: 'image', sub: t('un viewport, ou un fichier', 'a viewport, or a file') },
  ],
});
/** Les sorties surface du material Wood : le shader au bout de chacune, et celle que le render context lit. */
const outputRows = (stage: Stage, renderContext: string, t: (fr: string, en: string) => string): Block => {
  const read = surfaceOf(stage, renderContext);
  return {
    kind: 'rows',
    title: t('Les sorties surface de Wood, et le shader au bout', 'The surface outputs of Wood, and the shader at the end'),
    rows: [
      { context: STORM, tag: 'Storm' },
      { context: '', tag: t('universelle', 'universal') },
    ].map(({ context, tag }): Row => {
      const shader = surfaceOf(stage, context);
      // La sortie universelle répond aussi pour un render context qui n'a pas la sienne.
      const own = context === '' ? read === shader : renderContext === context;
      return { left: `{{orange:${surfaceOutputName(context)}}}`, right: `{{or:${nameOf(shader ?? '')}}}`, tag, tone: 'orange', on: own, dim: !own };
    }),
  };
};

export const lesson: LessonModule = {
  id: 'hydra',
  order: 26,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : le purpose et la visibilité de Crate, sa position dans le monde,
  // son material, si Key et Fill l'éclairent, le nom de la sortie créée, le shader lu par `glslfx` puis par
  // `ri`, et les purposes que le RenderSettings demande.
  results: (stage) => [
    computePurpose(stage, prim(stage, CRATE)),
    computeVisibility(stage, prim(stage, CRATE)),
    position(stage),
    computeBoundMaterial(stage, prim(stage, CRATE))?.material ?? null,
    LIGHTS.map((light) => illuminates(prim(stage, light), CRATE)),
    surfaceOutputName(STORM),
    surfaceOf(stage, STORM),
    surfaceOf(stage, 'ri'),
    includedPurposes(stage),
  ],
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showPurposes: true,
  showDelegate: true,
  editableAttributes: ['axis', 'height', 'primvars:displayColor', 'radius', 'size', 'visibility', DIFFUSE],
  focusPrim: VIEWPORT,
  controls: { context: STORM },
  ideaFigures: ['hydraChain', 'hydraDelegates', 'hydraContexts'],
  ideaCaptures: [
    null,
    {
      src: '/captures/hydra-renderer.png',
      width: 414,
      height: 288,
      caption: {
        fr: 'Dans usdview, le menu Renderer : en tête, les render delegates installés, ici Storm seul ; dessous, les réglages et les AOV de Hydra.',
        en: 'In usdview, the Renderer menu: at the top, the installed render delegates, here Storm alone; below, the settings and the AOVs of Hydra.',
      },
    },
    {
      src: '/captures/hydra-viewport.png',
      width: 860,
      height: 777,
      caption: {
        fr: 'Dans usdview, vu par la caméra du plan : Storm dessine Crate de la couleur du shader Viewport, celui de la sortie outputs:glslfx:surface.',
        en: 'In usdview, seen through the shot camera: Storm draws Crate in the colour of the Viewport shader, the one of the outputs:glslfx:surface output.',
      },
    },
  ],
  figures: {
    hydraChain: ({ t }) => [chain(t)],
    hydraDelegates: ({ t }) => [
      {
        kind: 'rows',
        title: t('Un stage, plusieurs render delegates', 'One stage, several render delegates'),
        rows: [
          { left: 'Storm', right: t('livré avec OpenUSD : le viewport de usdview', 'shipped with OpenUSD: the usdview viewport'), on: true },
          { left: t('un autre', 'another one'), right: t('un plugin par moteur de rendu', 'one plugin per renderer') },
        ],
      },
    ],
    hydraContexts: ({ t }) => [outputRows(buildStage(), STORM, t)],
  },
  worked: {
    asks: ({ t }) => {
      const stage = buildStage(0);
      const crate = prim(stage, CRATE);
      const where = position(stage);
      const material = computeBoundMaterial(stage, crate)?.material;
      return [
        {
          name: t('Le dessiner ?', 'Draw it?'),
          value: `imageable = UsdGeom.Imageable(crate)\n\nimageable.ComputePurpose() → {{rose:"${computePurpose(stage, crate)}"}}\n\nimageable.ComputeVisibility() → {{rose:"${computeVisibility(stage, crate)}"}}`,
          note: t(
            'Un prim invisible n\'est pas dessiné. Un prim dont l\'application n\'a pas demandé le purpose non plus.',
            'An invisible prim is not drawn. Neither is a prim whose purpose the application did not ask for.',
          ),
          blocks: [{ kind: 'sketch', stage, bounds: BOUNDS, mark: [CRATE] }],
        },
        {
          name: t('Où ?', 'Where?'),
          value: `xformable = UsdGeom.Xformable(crate)\n\nworld = xformable\u200b.ComputeLocalToWorldTransform(\u200btime)\n\nworld.ExtractTranslation() → {{rose:${pythonText('double3', where)}}}`,
          note: t('La matrice du prim dans le monde, celles de ses ancêtres comprises.', 'The matrix of the prim in the world, those of its ancestors included.'),
          blocks: [{ kind: 'rows', rows: [{ left: `{{vert:${CRATE}}}`, right: `{{rose:${pythonText('double3', where)}}}`, tag: t('dans le monde', 'in the world'), tone: 'vert' }] }],
        },
        {
          name: t('Quel material ?', 'Which material?'),
          value: `binding = UsdShade.MaterialBindingAPI(crate)\n\nbinding.ComputeBoundMaterial()[0]\u200b.GetPath() → {{vert:${material}}}`,
          note: t('Le binding le plus proche décide : celui du prim, sinon celui d\'un ancêtre.', 'The closest binding decides: the one of the prim, otherwise the one of an ancestor.'),
          blocks: [{ kind: 'rows', rows: [{ left: `{{vert:${CRATE}}}`, right: `{{vert:${material}}}`, tag: 'material:binding', tone: 'orange' }] }],
        },
        {
          name: t('Quelles lampes ?', 'Which lights?'),
          value: `query = link\u200b.ComputeMembershipQuery()\n\nquery.IsPathIncluded(path)`,
          note: t('Chaque lampe répond par sa collection `lightLink`.', 'Each light answers through its `lightLink` collection.'),
          blocks: [
            {
              kind: 'rows',
              rows: LIGHTS.map((light): Row => {
                const lit = illuminates(prim(stage, light), CRATE);
                return { left: `{{or:${nameOf(light)}}}`, right: `{{rose:${lit ? 'True' : 'False'}}}`, tag: 'lightLink', tone: 'orange', dim: !lit };
              }),
            },
          ],
        },
      ];
    },
    contexts: ({ t, ui }) => {
      const context = CONTEXTS.includes(String(ui.context)) ? String(ui.context) : STORM;
      const shaded = buildStage(1);
      const stage = buildStage();
      return [
        {
          name: 'Viewport',
          value: `viewport = UsdShade.Shader.Define(\u200bstage, {{vert:"${VIEWPORT}"}})\n\ncolor.Set({{rose:${pythonText('color3f', TINT)}}})`,
          note: t(
            'Un second shader dans le material Wood, d\'une autre couleur que `Surface`, pour voir lequel est lu.',
            'A second shader in the Wood material, of another colour than `Surface`, to see which one is read.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(shaded, VIEWPORT)), mark: DIFFUSE }],
        },
        {
          name: surfaceOutputName(STORM),
          value: `output = wood.CreateSurfaceOutput(\u200b{{rose:"${STORM}"}})\n\nsource = viewport.ConnectableAPI()\n\noutput.ConnectToSource(\u200bsource, "surface")`,
          note: t(
            'La sortie d\'un render context porte son nom. `glslfx` est celui de Storm.',
            'The output of a render context carries its name. `glslfx` is the one of Storm.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(stage, WOOD)), mark: STORM, wrap: true }],
        },
        {
          name: 'ComputeSurfaceSource',
          value: `wood.ComputeSurfaceSource(\u200b{{rose:"${context}"}})[0]\u200b.GetPath() → {{vert:${surfaceOf(stage, context)}}}`,
          note: t(
            'Storm demande `glslfx` et lit `Viewport`. `ri` est le render context que la documentation de UsdShade donne en exemple : Wood n\'a pas de sortie à ce nom, la sortie universelle répond.',
            'Storm asks for `glslfx` and reads `Viewport`. `ri` is the render context the UsdShade documentation gives as an example: Wood has no output under this name, the universal output answers.',
          ),
          blocks: [
            { kind: 'choice', id: 'context', label: 'render context', options: CONTEXTS.map((value) => ({ value, label: value })) },
            outputRows(stage, context, t),
            { kind: 'sketch', stage, bounds: BOUNDS, mark: [CRATE], renderContext: context },
          ],
        },
      ];
    },
    purposes: ({ t }) => {
      const stage = buildStage();
      const included = includedPurposes(stage);
      return [
        {
          name: 'includedPurposes',
          value: `settings = UsdRender.Settings\u200b.GetStageRenderSettings(stage)\n\nsettings\u200b.GetIncludedPurposesAttr().Get() → {{rose:[${included.join(', ')}]}}`,
          note: t(
            'Pour l\'image finale, le RenderSettings liste les purposes à rendre. Tree1 y montre son arbre.',
            'For the final image, the RenderSettings lists the purposes to render. Tree1 shows its tree there.',
          ),
          blocks: [{ kind: 'sketch', stage, bounds: BOUNDS, purposes: included }],
        },
        {
          name: t('Le viewport', 'The viewport'),
          value: `UsdGeom.Imageable(proxy)\u200b.ComputePurpose() → {{rose:"${computePurpose(stage, prim(stage, PROXY))}"}}`,
          note: t(
            'usdview dessine `default` et `proxy` tant que son menu Display Purposes n\'est pas touché. Tree1 y montre sa boîte Proxy, et Storm lit `glslfx`.',
            'usdview draws `default` and `proxy` as long as its Display Purposes menu is untouched. Tree1 shows its Proxy box there, and Storm reads `glslfx`.',
          ),
          blocks: [{ kind: 'sketch', stage, bounds: BOUNDS, purposes: ['default', 'proxy'], renderContext: STORM }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/26_hydra.py' },
  lexicon: ['hydra', 'renderDelegate', 'storm', 'renderContext', 'purpose'],
  reference: { label: 'Hydra (documentation OpenUSD)', url: 'https://openusd.org/dev/api/_page__hydra__getting__started__guide.html' },
  texts: {
    fr: {
      title: 'Hydra et les render delegates',
      ideas: [
        "**{{terme:Hydra}} lit le {{turquoise:stage}} et donne à un moteur de rendu ce qu'il faut dessiner.**\n\nIl lit le stage composé, pas les fichiers. De chaque prim, il tire sa géométrie, sa place, son material, ses lampes.",
        "**Un {{terme:render delegate}} branche un moteur de rendu sur Hydra.**\n\n{{terme:Storm}} dessine le viewport de usdview. Un autre render delegate rend le même stage avec un autre moteur.",
        "**Un material porte une sortie par {{terme:render context}}.**\n\nChaque render delegate lit la sortie à son nom, `glslfx` pour Storm. Sans elle, il lit la sortie universelle.",
      ],
      cases: [
        { title: 'Ce que Hydra demande au stage', text: 'Pour dessiner Crate, des réponses que l\'API donne déjà.', worked: 'asks' },
        { title: 'Une sortie par render context', text: 'Un second shader, que Storm seul lit.', worked: 'contexts' },
        { title: 'Les purposes d\'une image', text: 'Le même stage, lu pour l\'image finale ou pour le viewport.', worked: 'purposes' },
      ],
      code:
        "Rien dans ce script n'appelle Hydra : il pose au stage les questions qu'Hydra lui pose. `Imageable`, `Xformable`, `MaterialBindingAPI` et `LightAPI` donnent ce qu'il faut pour dessiner un prim.\n\n`wood.CreateSurfaceOutput(\"glslfx\")` crée la sortie d'un render context ; `ComputeSurfaceSource(\"glslfx\")` rend le shader qu'il lit.\n\nHydra se pilote en C++, ou en Python par le module `UsdImagingGL`, absent du paquet `usd-core`.",
      render:
        "La vue 3D lit le stage comme Storm dans usdview : render context `glslfx`, purposes `default` et `proxy`. Crate a la couleur du shader Viewport ; change-la dans le tableau. Choisis `ri` : Wood n'a pas de sortie à ce nom, Crate prend la couleur de Surface. Le stage n'a pas changé, seul son lecteur a changé. Cette vue n'est pas Hydra : c'est le lecteur de ce site, qui fait ici les mêmes choix.",
      backstage:
        "Ici la vue 3D lit la sortie universelle. Dans `shot.usda`, change `inputs:diffuseColor` de `Surface` : Crate suit. Change celle de `Viewport` : rien ne bouge. Branche ensuite `outputs:surface` sur `</Set/Looks/Wood/Viewport.outputs:surface>`.",
      params: {},
    },
    en: {
      title: 'Hydra and render delegates',
      ideas: [
        '**{{terme:Hydra}} reads the {{turquoise:stage}} and hands a renderer what must be drawn.**\n\nIt reads the composed stage, not the files. From each prim, it takes its geometry, its place, its material, its lights.',
        '**A {{terme:render delegate}} plugs a renderer into Hydra.**\n\n{{terme:Storm}} draws the usdview viewport. Another render delegate renders the same stage with another renderer.',
        '**A material holds one output per {{terme:render context}}.**\n\nEach render delegate reads the output under its name, `glslfx` for Storm. Without it, it reads the universal output.',
      ],
      cases: [
        { title: 'What Hydra asks the stage', text: 'To draw Crate, answers the API already gives.', worked: 'asks' },
        { title: 'One output per render context', text: 'A second shader, that only Storm reads.', worked: 'contexts' },
        { title: 'The purposes of an image', text: 'The same stage, read for the final image or for the viewport.', worked: 'purposes' },
      ],
      code:
        'Nothing in this script calls Hydra: it asks the stage the questions Hydra asks it. `Imageable`, `Xformable`, `MaterialBindingAPI` and `LightAPI` give what is needed to draw a prim.\n\n`wood.CreateSurfaceOutput("glslfx")` creates the output of a render context; `ComputeSurfaceSource("glslfx")` returns the shader it reads.\n\nHydra is driven from C++, or from Python through the `UsdImagingGL` module, absent from the `usd-core` package.',
      render:
        'The 3D view reads the stage like Storm in usdview: render context `glslfx`, purposes `default` and `proxy`. Crate has the colour of the Viewport shader; change it in the table. Choose `ri`: Wood has no output under this name, Crate takes the colour of Surface. The stage did not change, only its reader did. This view is not Hydra: it is the reader of this site, which makes the same choices here.',
      backstage:
        'Here the 3D view reads the universal output. In `shot.usda`, change `inputs:diffuseColor` of `Surface`: Crate follows. Change the one of `Viewport`: nothing moves. Then connect `outputs:surface` to `</Set/Looks/Wood/Viewport.outputs:surface>`.',
      params: {},
    },
  },
};

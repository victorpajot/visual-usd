import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { excludePath, getCollectionPath } from '../../engine/collections';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { getLights, illuminates, isLight } from '../../engine/lights';
import { LIGHT_LINK } from '../../engine/schemas';
import { Stage } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText, type Value } from '../../engine/values';
import { addXformOp } from '../../engine/xform';
import type { Block, Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as materialsLesson } from '../23-materials';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/24_lights.py?raw';

const LIGHTS = '/Set/Lights';
const KEY = `${LIGHTS}/Key`;
const FILL = `${LIGHTS}/Fill`;
const PROPS = '/Set/Props';
const CRATE = `${PROPS}/Crate`;
const BALL = `${PROPS}/Ball`;
const GROUND = '/Set/Ground';
const INTENSITY = 'inputs:intensity';
const EXPOSURE = 'inputs:exposure';
const COLOR = 'inputs:color';
const INCLUDE_ROOT = `collection:${LIGHT_LINK}:includeRoot`;
/** Les prims que le cas pratique propose de retirer de ce que Fill éclaire. */
const EXCLUDED = [GROUND, PROPS, CRATE];
/** Les géométries dont le cas pratique dit qui les éclaire. */
const WATCHED = [CRATE, BALL, GROUND];
/** Le cadre des vues de face : Props, Ground et leurs voisins. */
const BOUNDS: [number, number, number, number] = [-10.5, -0.5, 10.5, 4.5];

/** Le stage que le script ouvre : le plan tel que la leçon 23 l'a laissé. */
export function startStage(): Stage {
  return endStage(materialsLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, la DistantLight Key et sa rotation ;
 * 2, son intensité ; 3, la SphereLight Fill et sa position ; 4, sa couleur et son intensité ; 5, son
 * exposition ; 6, `excluded` retiré de ce que Fill éclaire.
 */
export function buildScene(steps = 6, excluded = GROUND, exposure = 1): Scene {
  const scene = sceneOf(startStage());
  const root = scene.files[ROOT_LAYER];
  const set = (path: string, name: string, typeName: string, value: Value) => {
    const prim = root.getPrimAtPath(path)!;
    createAttribute(prim, name, typeName);
    setAttribute(prim, name, value);
  };
  if (steps >= 1) addXformOp(root.definePrim(KEY, 'DistantLight'), 'rotateXYZ', [-45, 30, 0]);
  if (steps >= 2) set(KEY, INTENSITY, 'float', 2);
  if (steps >= 3) addXformOp(root.definePrim(FILL, 'SphereLight'), 'translate', [0, 4, 3]);
  if (steps >= 4) {
    set(FILL, COLOR, 'color3f', [1, 0.5, 0.25]);
    set(FILL, INTENSITY, 'float', 4);
  }
  if (steps >= 5) set(FILL, EXPOSURE, 'float', exposure);
  if (steps >= 6) excludePath(root.getPrimAtPath(FILL)!, LIGHT_LINK, excluded);
  return scene;
}

export function buildStage(steps = 6, excluded = GROUND, exposure = 1): Stage {
  return composeStage(buildScene(steps, excluded, exposure));
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const spec = (stage: Stage, path: string) => stage.scene!.files[ROOT_LAYER].getPrimAtPath(path)!;
const read = (stage: Stage, path: string, name: string) => getAttribute(stage.getPrimAtPath(path)!, name)!;
/** Ce qu'une lampe émet, hors couleur : `intensity` × 2 puissance `exposure`. */
const scaleOf = (stage: Stage, path: string) => Number(read(stage, path, INTENSITY).value) * 2 ** Number(read(stage, path, EXPOSURE).value);
/** Les noms des lampes qui éclairent ce path. */
const litBy = (stage: Stage, path: string) => getLights(stage).filter((light) => illuminates(light, path)).map((light) => light.name);
/** Qui éclaire quoi : une ligne par géométrie. */
const linkRows = (stage: Stage, t: (fr: string, en: string) => string): Block => ({
  kind: 'rows',
  title: t('Les lampes qui éclairent chaque géométrie', 'The lights that illuminate each geometry'),
  rows: WATCHED.map((path): Row => {
    const names = litBy(stage, path);
    return { left: `{{vert:${path}}}`, right: names.length ? `{{or:${names.join(' + ')}}}` : t('aucune lampe', 'no light'), dim: names.length < getLights(stage).length };
  }),
});

export const lesson: LessonModule = {
  id: 'lights',
  order: 24,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : qui est une lampe (Key, Fill, Crate) ; ce que Fill émet hors
  // couleur ; le path de sa collection lightLink ; son includeRoot ; si elle éclaire Crate, puis Ground.
  results: (stage) => {
    const fill = stage.getPrimAtPath(FILL)!;
    return [[KEY, FILL, CRATE].map((path) => isLight(stage.getPrimAtPath(path)!)), scaleOf(stage, FILL), getCollectionPath(fill, LIGHT_LINK), read(stage, FILL, INCLUDE_ROOT).value, [CRATE, GROUND].map((path) => illuminates(fill, path))];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showLights: true,
  editableAttributes: ['axis', 'height', 'primvars:displayColor', 'radius', 'size', 'visibility', COLOR, EXPOSURE, INTENSITY],
  focusPrim: FILL,
  controls: { excluded: GROUND, exposure: 1 },
  ideaFigures: ['lightPrims', 'lightInputs', 'lightLinks'],
  ideaCaptures: [
    null,
    {
      src: '/captures/lights-inputs.png',
      width: 860,
      height: 414,
      caption: {
        fr: 'Dans usdview, les réglages de Fill. En bleu, les valeurs écrites ; en orange, les fallbacks.',
        en: 'In usdview, the settings of Fill. In blue, the written values; in orange, the fallbacks.',
      },
    },
    {
      src: '/captures/lights-lightlink.png',
      width: 860,
      height: 334,
      caption: {
        fr: 'Dans usdview, la collection lightLink de Fill : Ground est dans excludes, includeRoot vaut True.',
        en: 'In usdview, the lightLink collection of Fill: Ground is in excludes, includeRoot is True.',
      },
    },
  ],
  figures: {
    lightPrims: ({ t }) => {
      const stage = buildStage(3);
      return [
        { kind: 'tree', stage, root: LIGHTS },
        {
          kind: 'rows',
          title: t('Le type dit la forme de la lampe', 'The type tells the shape of the light'),
          rows: [
            { left: '{{violet:DistantLight}}', right: t('lointaine, le long de son axe \u2011Z', 'far away, along its \u2011Z axis') },
            { left: '{{violet:SphereLight}}', right: t('une sphère, dans toutes les directions', 'a sphere, in every direction') },
            { left: '{{violet:RectLight}}', right: t('un rectangle', 'a rectangle'), dim: true },
            { left: '{{violet:DomeLight}}', right: t('un dôme autour de la scène', 'a dome around the scene'), dim: true },
          ],
        },
      ];
    },
    lightInputs: ({ t }) => {
      const stage = buildStage(5);
      return [
        {
          kind: 'rows',
          title: t('Les réglages de Fill', 'The settings of Fill'),
          rows: [COLOR, INTENSITY, EXPOSURE].map((name): Row => ({ left: name, right: `{{rose:${pythonText(read(stage, FILL, name).typeName, read(stage, FILL, name).value)}}}`, tone: 'orange' })),
        },
      ];
    },
    lightLinks: ({ t }) => {
      const stage = buildStage();
      return [
        { kind: 'text', text: t('Fill éclaire tout, sauf Ground', 'Fill lights everything, except Ground') },
        { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(stage, FILL)), mark: 'collection:lightLink', wrap: true },
        linkRows(stage, t),
      ];
    },
  },
  worked: {
    define: ({ t }) => {
      const keyed = buildStage(1);
      const both = buildStage(3);
      return [
        {
          name: 'DistantLight',
          value: `key = UsdLux.DistantLight.Define(\u200bstage, {{vert:"${KEY}"}})\n\nkey.AddRotateXYZOp().Set({{rose:(-45, 30, 0)}})`,
          note: t(
            'Une lampe lointaine : elle éclaire le long de son axe `-Z`. Sa position ne compte pas, sa rotation dit d\'où vient la lumière.',
            'A far away light: it shines along its `-Z` axis. Its position does not matter, its rotation tells where the light comes from.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(keyed, KEY)), mark: 'DistantLight' }],
        },
        {
          name: 'SphereLight',
          value: `fill = UsdLux.SphereLight.Define(\u200bstage, {{vert:"${FILL}"}})\n\nfill.AddTranslateOp().Set({{rose:(0, 4, 3)}})`,
          note: t('Une sphère qui émet dans toutes les directions. Elle se place avec des xformOps, comme une géométrie.', 'A sphere that emits in every direction. It is placed with xformOps, like a geometry.'),
          blocks: [
            { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(both, FILL)), mark: 'SphereLight' },
            { kind: 'tree', stage: both, root: LIGHTS },
          ],
        },
        {
          name: 'LightAPI',
          value: 'prim.HasAPI(UsdLux.LightAPI)',
          note: t(
            'Une lampe est un prim qui porte l\'API schema `LightAPI`. Chaque type de lampe le porte d\'office : le fichier ne l\'écrit pas.',
            'A light is a prim that has the `LightAPI` API schema. Each light type has it built in: the file does not write it.',
          ),
          blocks: [
            {
              kind: 'rows',
              rows: [KEY, FILL, CRATE].map((path): Row => {
                const light = isLight(both.getPrimAtPath(path)!);
                return { left: `{{vert:${path}}}`, right: `{{rose:${light ? 'True' : 'False'}}}`, dim: !light };
              }),
            },
          ],
        },
      ];
    },
    settings: ({ t, ui }) => {
      const exposure = Math.min(3, Math.max(0, Math.round(Number(ui.exposure))));
      const bare = buildStage(1);
      const stage = buildStage(6, GROUND, exposure);
      const intensity = Number(read(stage, FILL, INTENSITY).value);
      return [
        {
          name: 'inputs:intensity',
          value: `fill.CreateColorAttr({{rose:(1, 0.5, 0.25)}})\n\nfill.CreateIntensityAttr({{rose:${intensity}}})`,
          note: t(
            'Les réglages d\'une lampe sont des attributs `inputs:`, les mêmes pour tous les types. La lumière est proportionnelle à `intensity`.',
            'The settings of a light are `inputs:` attributes, the same for every type. The light is proportional to `intensity`.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(buildStage(4), FILL)), mark: 'inputs:' }],
        },
        {
          name: 'inputs:exposure',
          value: `fill.CreateExposureAttr({{rose:${exposure}}})\n\nintensity × 2^exposure = ${intensity} × ${2 ** exposure} = {{rose:${scaleOf(stage, FILL)}}}`,
          note: t(
            '`exposure` compte en stops : un de plus double la lumière. Change-la : la scène s\'éclaire, sauf Ground, que Fill n\'éclaire pas.',
            '`exposure` counts in stops: one more doubles the light. Change it: the scene gets brighter, except Ground, which Fill does not light.',
          ),
          blocks: [
            { kind: 'stepper', id: 'exposure', label: 'inputs:exposure', min: 0, max: 3 },
            { kind: 'sketch', stage, bounds: BOUNDS },
          ],
        },
        {
          name: t('Le fallback de intensity', 'The fallback of intensity'),
          value: 'key.GetIntensityAttr().Get()',
          note: t(
            'Avant qu\'on l\'écrive, `intensity` vaut son fallback. Celui d\'une DistantLight est grand, pour approcher le soleil.',
            'Before it is written, `intensity` is worth its fallback. The one of a DistantLight is large, to approximate sunlight.',
          ),
          blocks: [
            {
              kind: 'rows',
              rows: [
                { left: '{{violet:DistantLight}}', right: `{{rose:${pythonText('float', read(bare, KEY, INTENSITY).value)}}}`, tag: 'fallback' },
                { left: '{{violet:SphereLight}}', right: `{{rose:${pythonText('float', read(buildStage(3), FILL, INTENSITY).value)}}}`, tag: 'fallback' },
              ],
            },
          ],
        },
      ];
    },
    link: ({ t, ui }) => {
      const excluded = EXCLUDED.includes(String(ui.excluded)) ? String(ui.excluded) : GROUND;
      const open = buildStage(5);
      const stage = buildStage(6, excluded);
      const fill = stage.getPrimAtPath(FILL)!;
      return [
        {
          name: 'collection:lightLink',
          value: `light_api = UsdLux.LightAPI(fill)\n\nlight_link = light_api\u200b.GetLightLinkCollectionAPI()\n\nlight_link.GetIncludeRootAttr().Get() → {{rose:${pythonText('bool', read(open, FILL, INCLUDE_ROOT).value)}}}`,
          note: t(
            'Chaque lampe porte une collection, `lightLink` : ce qu\'elle éclaire. Son `includeRoot` vaut True : tant que rien n\'est écrit, elle éclaire tout le stage.',
            'Each light holds a collection, `lightLink`: what it lights. Its `includeRoot` is True: as long as nothing is written, it lights the whole stage.',
          ),
          blocks: [linkRows(open, t)],
        },
        {
          name: 'ExcludePath',
          value: `light_link.ExcludePath({{vert:"${excluded}"}})`,
          note: t('Le prim rejoint `excludes` : Fill ne l\'éclaire plus, ni ses descendants. Choisis le prim retiré.', 'The prim joins `excludes`: Fill no longer lights it, nor its descendants. Choose the removed prim.'),
          blocks: [
            { kind: 'choice', id: 'excluded', label: t('Prim retiré', 'Removed prim'), options: EXCLUDED.map((path) => ({ value: path, label: nameOf(path) })) },
            { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(spec(stage, FILL)), mark: 'collection:lightLink', wrap: true },
          ],
        },
        {
          name: t('Qui éclaire quoi', 'What lights what'),
          value: `query = light_link.ComputeMembershipQuery()\n\nquery.IsPathIncluded(\u200b{{vert:"${CRATE}"}}) → {{rose:${illuminates(fill, CRATE) ? 'True' : 'False'}}}`,
          note: t(
            'Le light linking se lit comme toute collection. Un moteur de rendu pose la même question à chaque lampe, pour chaque géométrie.',
            'Light linking is read like any collection. A renderer asks each light the same question, for each geometry.',
          ),
          blocks: [linkRows(stage, t), { kind: 'sketch', stage, bounds: BOUNDS }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/24_lights.py' },
  lexicon: ['light', 'lightLinking', 'collection', 'fallback'],
  reference: { label: 'UsdLux (documentation OpenUSD)', url: 'https://openusd.org/release/api/usd_lux_page_front.html' },
  texts: {
    fr: {
      title: 'Lampes et light linking',
      ideas: [
        "**Une {{terme:lampe}} est un {{or:prim}}, placé comme une géométrie.**\n\nSon {{violet:type}} dit sa forme. Ses xformOps disent où elle est, et vers où elle éclaire.",
        "**Ses réglages sont des attributs `inputs:`, les mêmes pour toutes les lampes.**\n\nL'API schema `LightAPI` les apporte : la couleur, l'intensité, l'exposition.",
        "**Le {{terme:light linking}} est une collection portée par la lampe.**\n\n`lightLink` liste ce que la lampe éclaire : tout le stage, moins ce qu'on en retire. `shadowLink` fait de même pour les ombres.",
      ],
      cases: [
        { title: 'Deux lampes', text: 'Une DistantLight et une SphereLight sous le Scope Lights.', worked: 'define' },
        { title: 'Les réglages d\'une lampe', text: 'Couleur, intensité, exposition.', worked: 'settings' },
        { title: 'Le light linking', text: 'Ce que Fill éclaire, et ce qu\'on lui retire.', worked: 'link' },
      ],
      code:
        "`UsdLux.DistantLight.Define` et `UsdLux.SphereLight.Define` créent les {{or:prims}}. `CreateIntensityAttr`, `CreateExposureAttr` et `CreateColorAttr` écrivent les attributs `inputs:`.\n\n`prim.HasAPI(UsdLux.LightAPI)` dit si un prim est une lampe.\n\n`UsdLux.LightAPI(prim)` puis `GetLightLinkCollectionAPI()` rendent la collection `lightLink` : `ExcludePath`, `IncludePath` et `ComputeMembershipQuery` sont ceux de toute collection.",
      render:
        "Fill est choisi : change `inputs:exposure`, `inputs:intensity` ou `inputs:color`. Dans cette vue 3D, chaque géométrie reçoit la somme des lampes qui l'éclairent : c'est une simplification, sans distance, sans angle, sans ombre. Touche une géométrie dans l'arbre : `ExcludePath()` la retire de ce qu'une lampe éclaire.",
      backstage:
        "Dans `shot.usda`, sous Fill, remplace `</Set/Ground>` par `</Set/Props>` dans `collection:lightLink:excludes`. Passe ensuite `inputs:intensity` de Key à 0 : seul ce que Fill éclaire reste visible.",
      params: {},
    },
    en: {
      title: 'Lights and light linking',
      ideas: [
        '**A {{terme:light}} is a {{or:prim}}, placed like a geometry.**\n\nIts {{violet:type}} tells its shape. Its xformOps tell where it is, and where it shines.',
        '**Its settings are `inputs:` attributes, the same for every light.**\n\nThe `LightAPI` API schema brings them: colour, intensity, exposure.',
        '**The {{terme:light linking}} of a light is a collection that it holds.**\n\n`lightLink` lists what the light illuminates: the whole stage, minus what is removed from it. `shadowLink` does the same for shadows.',
      ],
      cases: [
        { title: 'Two lights', text: 'A DistantLight and a SphereLight under the Lights Scope.', worked: 'define' },
        { title: 'The settings of a light', text: 'Colour, intensity, exposure.', worked: 'settings' },
        { title: 'Light linking', text: 'What Fill lights, and what is removed from it.', worked: 'link' },
      ],
      code:
        '`UsdLux.DistantLight.Define` and `UsdLux.SphereLight.Define` create the {{or:prims}}. `CreateIntensityAttr`, `CreateExposureAttr` and `CreateColorAttr` write the `inputs:` attributes.\n\n`prim.HasAPI(UsdLux.LightAPI)` tells whether a prim is a light.\n\n`UsdLux.LightAPI(prim)` then `GetLightLinkCollectionAPI()` return the `lightLink` collection: `ExcludePath`, `IncludePath` and `ComputeMembershipQuery` are those of any collection.',
      render:
        'Fill is selected: change `inputs:exposure`, `inputs:intensity` or `inputs:color`. In this 3D view, each geometry receives the sum of the lights that illuminate it: this is a simplification, with no distance, no angle, no shadow. Tap a geometry in the tree: `ExcludePath()` removes it from what a light illuminates.',
      backstage:
        'In `shot.usda`, under Fill, replace `</Set/Ground>` with `</Set/Props>` in `collection:lightLink:excludes`. Then set `inputs:intensity` of Key to 0: only what Fill lights stays visible.',
      params: {},
    },
  },
};

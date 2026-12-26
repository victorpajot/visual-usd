/**
 * Les réglages du rendu, comme `UsdRender`.
 *
 * Un prim `RenderSettings` décrit un rendu : sa caméra (`camera`), sa résolution, et les images à produire
 * (`products`). Chaque image est un prim `RenderProduct` : son nom (`productName`) et ses AOV dans l'ordre
 * (`orderedVars`). Chaque AOV est un prim `RenderVar` : `sourceName` nomme ce que le moteur de rendu
 * calcule, `sourceType` dit comment lire ce nom (`raw`, `primvar`, `lpe`, `intrinsic`). Le layer dit quel
 * RenderSettings rendre par sa métadonnée `renderSettingsPrimPath`.
 *
 * Hors périmètre : `RenderPass`, et ce qu'un RenderProduct surcharge du RenderSettings.
 */
import { getAttribute } from './attributes';
import { getTargets } from './relationships';
import type { Prim, Stage } from './stage';

export const RENDER_SETTINGS = 'RenderSettings';
export const RENDER_PRODUCT = 'RenderProduct';
export const RENDER_VAR = 'RenderVar';

/**
 * Comme `UsdRender.Settings.GetStageRenderSettings(stage)` : le prim que nomme `renderSettingsPrimPath`,
 * s'il existe et s'il est un RenderSettings.
 */
export function getStageRenderSettings(stage: Stage): Prim | undefined {
  const prim = stage.renderSettingsPrimPath ? stage.getPrimAtPath(stage.renderSettingsPrimPath) : undefined;
  return prim?.typeName === RENDER_SETTINGS ? prim : undefined;
}

/** Comme `settings.GetCameraRel().GetTargets()[0]` : le path de la caméra du rendu. */
export function getCamera(settings: Prim): string | undefined {
  return getTargets(settings, 'camera')[0];
}

/** Comme `settings.GetProductsRel().GetTargets()` : les paths des images à produire. */
export function getProducts(settings: Prim): string[] {
  return getTargets(settings, 'products');
}

/** Comme `product.GetOrderedVarsRel().GetTargets()` : les paths des AOV de l'image, dans l'ordre. */
export function getOrderedVars(product: Prim): string[] {
  return getTargets(product, 'orderedVars');
}

/** Un AOV tel que le moteur de rendu le lit : son nom, sa source, son type de données. */
export interface RenderVarView {
  path: string;
  name: string;
  sourceName: string;
  sourceType: string;
  dataType: string;
}

/** Ce qu'un prim RenderVar décrit : `sourceName`, `sourceType` et `dataType`, écrits ou par fallback. */
export function describeVar(prim: Prim): RenderVarView {
  const read = (name: string) => String(getAttribute(prim, name)?.value ?? '');
  return { path: prim.path, name: prim.name, sourceName: read('sourceName'), sourceType: read('sourceType'), dataType: read('dataType') };
}

/** Les AOV d'une image : les prims RenderVar que `orderedVars` désigne et qui existent, dans l'ordre. */
export function productVars(stage: Stage, product: Prim): RenderVarView[] {
  return getOrderedVars(product)
    .map((path) => stage.getPrimAtPath(path))
    .filter((prim): prim is Prim => prim?.typeName === RENDER_VAR)
    .map(describeVar);
}

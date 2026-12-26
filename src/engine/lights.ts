/**
 * Les lampes, comme `UsdLux`.
 *
 * Une lampe est un prim qui porte `LightAPI` : chaque type de lampe (`DistantLight`, `SphereLight`…) le
 * reçoit d'office. `LightAPI` apporte les réglages communs (`inputs:intensity`, `inputs:exposure`,
 * `inputs:color`) et deux collections : `lightLink`, ce que la lampe éclaire, et `shadowLink`, ce qui
 * projette son ombre. Tant que rien n'est écrit, les deux contiennent tout le stage (`includeRoot`).
 *
 * Hors périmètre : les light filters, la température de couleur, `MeshLightAPI` et `VolumeLightAPI`.
 */
import { getAttribute } from './attributes';
import { computeMembershipQuery, isPathIncluded, type MembershipQuery } from './collections';
import { LIGHT_API, LIGHT_LINK, getAppliedSchemas } from './schemas';
import type { Prim, Stage } from './stage';

export type Rgb = [number, number, number];

/** Comme `prim.HasAPI(UsdLux.LightAPI)` : le prim est une lampe. */
export function isLight(prim: Prim): boolean {
  return getAppliedSchemas(prim).includes(LIGHT_API);
}

/** Les lampes du stage, dans l'ordre de `stage.Traverse()`. */
export function getLights(stage: Stage): Prim[] {
  return stage.traverse().filter(isLight);
}

/** Comme `UsdLux.LightAPI(light).GetLightLinkCollectionAPI().ComputeMembershipQuery()`. */
export function lightLinkQuery(light: Prim): MembershipQuery {
  return computeMembershipQuery(light, LIGHT_LINK);
}

/** Vrai si la lampe éclaire ce path : il est membre de sa collection `lightLink`. */
export function illuminates(light: Prim, path: string): boolean {
  return isPathIncluded(lightLinkQuery(light), path);
}

/** Les lampes du stage qui éclairent ce path. */
export function lightsOf(stage: Stage, path: string): Prim[] {
  return getLights(stage).filter((light) => illuminates(light, path));
}

/**
 * Ce que la lampe émet, par composante : `inputs:color` × `inputs:intensity` × 2 puissance `inputs:exposure`.
 * `intensity` compte en proportion, `exposure` en stops : un de plus double la lumière.
 */
export function emission(light: Prim): Rgb {
  const read = (name: string) => getAttribute(light, name)?.value;
  const color = (read('inputs:color') as Rgb | undefined) ?? [1, 1, 1];
  const scale = Number(read('inputs:intensity') ?? 1) * 2 ** Number(read('inputs:exposure') ?? 0);
  return [color[0] * scale, color[1] * scale, color[2] * scale];
}

/**
 * La lumière que reçoit un path dans la vue 3D des leçons : la somme de ce qu'émettent les lampes qui
 * l'éclairent. C'est une simplification : ni distance, ni angle, ni ombre. `undefined` sans lampe dans le
 * stage : la vue montre alors les couleurs telles quelles.
 */
export function receivedLight(lights: { light: Prim; query: MembershipQuery; emission: Rgb }[], path: string): Rgb | undefined {
  if (!lights.length) return undefined;
  const sum: Rgb = [0, 0, 0];
  for (const { query, emission: e } of lights) {
    if (!isPathIncluded(query, path)) continue;
    for (let i = 0; i < 3; i++) sum[i] += e[i];
  }
  return sum;
}

/** Les lampes du stage, avec leur requête d'appartenance et leur émission, calculées une fois pour un dessin. */
export function lightRig(stage: Stage): { light: Prim; query: MembershipQuery; emission: Rgb }[] {
  return getLights(stage).map((light) => ({ light, query: lightLinkQuery(light), emission: emission(light) }));
}

/**
 * La couleur d'une surface sous cette lumière, pour la vue 3D : chaque composante est multipliée par
 * `lumière / (1 + lumière)`. Sans lumière, noir ; avec beaucoup de lumière, la couleur de la surface.
 */
export function shade(color: Rgb, light: Rgb | undefined): Rgb {
  if (!light) return color;
  return [0, 1, 2].map((i) => color[i] * (light[i] / (1 + light[i]))) as Rgb;
}

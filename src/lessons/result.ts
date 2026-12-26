/** Le résultat d'une leçon pour des réglages donnés : ce que la CI compare au script Python. */
import { getAttribute, getAttributes } from '../engine/attributes';
import type { Stage } from '../engine/stage';
import { exportToString } from '../engine/usda';
import { primStackLayers } from '../engine/compose';
import { getPrototypes } from '../engine/instancing';
import { computeIncludedPaths, computeMembershipQuery, getAllCollections, getCollectionPath } from '../engine/collections';
import { getCamera, getProducts, getStageRenderSettings } from '../engine/render';
import { getRelationships } from '../engine/relationships';
import { computeBoundMaterial, computeSurfaceSource } from '../engine/shade';
import type { Value } from '../engine/values';
import { ancestors, isAbstract, isDefined, specifierName } from '../engine/hierarchy';
import { computeLocalToWorldTransform, getLocalTransformation, getXformOps, transformMightBeTimeVarying } from '../engine/xform';
import { defaultValues, type LessonModule, type LessonResult, type ParamValues } from './types';

/**
 * Les time codes où la CI compare les valeurs animées : de un time code avant le premier time sample du
 * stage à un après le dernier, par demi-pas. Liste vide pour un stage sans time sample.
 */
/** Les render contexts que la CI interroge sur chaque material : l'universel, celui de Storm, et un nom sans sortie. */
const SURFACE_CONTEXTS = ['', 'glslfx', 'ri'];

/** Comme `UsdRender.Settings.GetStageRenderSettings(stage)`, puis ses relationships `camera` et `products`. */
function renderOf(stage: Stage): LessonResult['render'] {
  const settings = getStageRenderSettings(stage);
  return settings ? [settings.path, getCamera(settings) ?? null, getProducts(settings)] : null;
}

export function probeTimes(stage: Stage): number[] {
  const times = stage.traverse().flatMap((p) => getAttributes(p).flatMap((a) => a.timeSamples.map(([time]) => time)));
  if (!times.length) return [];
  const [first, last] = [Math.floor(Math.min(...times)) - 1, Math.ceil(Math.max(...times)) + 1];
  return Array.from({ length: 2 * (last - first) + 1 }, (_, k) => first + k / 2);
}

export function lessonResult(lesson: LessonModule, values: ParamValues): LessonResult {
  return stageResult(lesson.stage(values));
}

/** Ce que la CI compare à pxr pour un stage : ses prims, ses valeurs, ses matrices, son temps, ses textes, ses layers. */
export function stageResult(stage: Stage): LessonResult {
  const probes = probeTimes(stage);
  const moving = stage.traverse().filter((p) => [p, ...ancestors(stage, p)].some(transformMightBeTimeVarying));
  return {
    prims: stage.traverse().map((p) => [p.path, p.typeName]),
    defaultPrim: stage.getDefaultPrim()?.path ?? '',
    authored: stage.traverse().flatMap((p) =>
      // Comme `prim.GetAuthoredAttributes()` : tout attribut qu'un layer écrit, même sans valeur (une sortie de shader, une connexion).
      getAttributes(p)
        .filter((a) => a.authored || p.attributes.some((written) => written.name === a.name))
        .map((a): [string, string, Value | null] => [`${p.path}.${a.name}`, a.typeName, a.value]),
    ),
    xforms: stage.traverse().some((p) => getXformOps(p).length) ? stage.traverse().map((p) => [p.path, getLocalTransformation(p), computeLocalToWorldTransform(stage, p)]) : [],
    timeRange: [stage.getStartTimeCode(), stage.getEndTimeCode(), stage.getTimeCodesPerSecond(), stage.getFramesPerSecond(), stage.hasAuthoredTimeCodeRange()],
    samples: stage.traverse().flatMap((p) =>
      getAttributes(p)
        .filter((a) => a.timeSamples.length)
        .map((a): LessonResult['samples'][number] => [
          `${p.path}.${a.name}`,
          a.timeSamples.map(([time]) => time),
          probes.map((time) => [time, getAttribute(p, a.name, time, 'linear')!.value, getAttribute(p, a.name, time, 'held')!.value]),
        ]),
    ),
    timedXforms: probes
      .filter(Number.isInteger)
      .flatMap((time) => moving.map((p): LessonResult['timedXforms'][number] => [time, p.path, getLocalTransformation(p, time), computeLocalToWorldTransform(stage, p, time)])),
    usda: exportToString(stage),
    layers: otherLayers(stage),
    stacks: stage.scene
      ? stage.traverse().flatMap((p): [string, string[]][] => [
          [p.path, primStackLayers(p)],
          ...getAttributes(p)
            .filter((a) => a.authored || p.attributes.some((written) => written.name === a.name))
            .map((a): [string, string[]] => [`${p.path}.${a.name}`, a.stack ?? []]),
        ])
      : [],
    arcs: stage
      .traverse()
      .filter((p) => p.arcs)
      .map((p) => [p.path, p.arcs!.map((a): [string, string, string] => [a.arc, a.layer, a.path])]),
    // Les relationships écrites : [path de la relationship, cibles].
    relationships: stage.traverse().flatMap((p) => getRelationships(p).map((rel): [string, string[]] => [`${p.path}.${rel.name}`, rel.targets])),
    // Les connexions écrites : [path de l'attribut, paths des attributs auxquels il est branché], triées par path.
    connections: stage
      .traverse()
      .flatMap((p) => p.attributes.filter((a) => a.connections?.length).map((a): [string, string[]] => [`${p.path}.${a.name}`, a.connections!]))
      .sort((a, b) => (a[0] < b[0] ? -1 : 1)),
    // Les bindings : [path du prim, path de son material ou null, path de la relationship retenue].
    bindings: stage.traverse().flatMap((p): [string, string | null, string][] => {
      const bound = computeBoundMaterial(stage, p);
      return bound ? [[p.path, bound.material ?? null, bound.binding]] : [];
    }),
    // Le shader de surface de chaque material, pour le render context universel, `glslfx` et `ri` : [path, [paths ou null]].
    surfaces: stage
      .traverse()
      .filter((p) => p.typeName === 'Material')
      .map((p): [string, (string | null)[]] => [p.path, SURFACE_CONTEXTS.map((context) => computeSurfaceSource(stage, p, context)?.shader.path ?? null)]),
    // Le rendu que le stage désigne : [path du RenderSettings, path de sa caméra ou null, paths de ses images] ; null sans RenderSettings désigné.
    render: renderOf(stage),
    // Les collections : [path de la collection, paths des prims qu'elle contient].
    collections: stage.traverse().flatMap((p) => getAllCollections(p).map((name): [string, string[]] => [getCollectionPath(p, name), computeIncludedPaths(stage, computeMembershipQuery(p, name))])),
    // Les instances de chaque prototype, et ce que le stage lit sur chaque instance proxy.
    instances: getPrototypes(stage)
      .map((prototype) => prototype.instances.map((p) => p.path).sort())
      .sort((a, b) => (a[0] < b[0] ? -1 : 1)),
    proxies: stage
      .traverse(true)
      .filter((p) => p.instanceProxy)
      .map((p) => [
        p.path,
        p.typeName,
        getAttributes(p)
          .filter((a) => a.authored)
          .map((a): [string, Value] => [a.name, a.value!]),
      ]),
    notTraversed: stage
      .traverseAll()
      .filter((p) => !isDefined(stage, p) || isAbstract(stage, p))
      .map((p) => [p.path, specifierName(p.specifier), isDefined(stage, p), isAbstract(stage, p)]),
  };
}

/** Les fichiers d'un stage composé, hors root layer : [nom, texte .usda], par ordre alphabétique. Vide pour un stage d'un seul layer. */
export function otherLayers(stage: Stage): Record<string, string> {
  const scene = stage.scene;
  if (!scene) return {};
  return Object.fromEntries(
    Object.keys(scene.files)
      .filter((name) => name !== scene.root)
      .sort()
      .map((name) => [name, exportToString(scene.files[name])]),
  );
}

/** Le stage que le script de la leçon enregistre dans `shot.usda` : celui que la leçon suivante ouvre. */
export function endStage(lesson: LessonModule): Stage {
  return lesson.end ? lesson.end() : lesson.stage(defaultValues(lesson));
}

/** Ce que le script Python de la leçon doit ranger dans `results`, pour les réglages par défaut. */
export function scriptResults(lesson: LessonModule): unknown {
  const stage = lesson.stage(defaultValues(lesson));
  return lesson.results ? lesson.results(stage) : stage.traverse().map((p) => [p.path, p.typeName]);
}

/** Toutes les combinaisons de réglages d'une leçon (elles restent peu nombreuses : petites plages, peu de choix). */
export function allValues(lesson: LessonModule): ParamValues[] {
  let out: ParamValues[] = [{}];
  for (const p of lesson.params) {
    const options: (number | boolean | string)[] =
      p.kind === 'toggle' ? [false, true] : p.kind === 'choice' ? p.options : Array.from({ length: Math.floor((p.max - p.min) / p.step) + 1 }, (_, k) => p.min + k * p.step);
    out = out.flatMap((v) => options.map((o) => ({ ...v, [p.id]: o })));
  }
  return out;
}

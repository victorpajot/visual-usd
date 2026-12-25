/** Le résultat d'une leçon pour des réglages donnés : ce que la CI compare au script Python. */
import { getAttribute, getAttributes } from '../engine/attributes';
import type { Stage } from '../engine/stage';
import { exportToString } from '../engine/usda';
import type { Value } from '../engine/values';
import { ancestors } from '../engine/hierarchy';
import { computeLocalToWorldTransform, getLocalTransformation, getXformOps, transformMightBeTimeVarying } from '../engine/xform';
import { defaultValues, type LessonModule, type LessonResult, type ParamValues } from './types';

/**
 * Les time codes où la CI compare les valeurs animées : de un time code avant le premier time sample du
 * stage à un après le dernier, par demi-pas. Liste vide pour un stage sans time sample.
 */
export function probeTimes(stage: Stage): number[] {
  const times = stage.traverse().flatMap((p) => getAttributes(p).flatMap((a) => a.timeSamples.map(([time]) => time)));
  if (!times.length) return [];
  const [first, last] = [Math.floor(Math.min(...times)) - 1, Math.ceil(Math.max(...times)) + 1];
  return Array.from({ length: 2 * (last - first) + 1 }, (_, k) => first + k / 2);
}

export function lessonResult(lesson: LessonModule, values: ParamValues): LessonResult {
  const stage = lesson.stage(values);
  const probes = probeTimes(stage);
  const moving = stage.traverse().filter((p) => [p, ...ancestors(stage, p)].some(transformMightBeTimeVarying));
  return {
    prims: stage.traverse().map((p) => [p.path, p.typeName]),
    defaultPrim: stage.getDefaultPrim()?.path ?? '',
    authored: stage.traverse().flatMap((p) =>
      getAttributes(p)
        .filter((a) => a.authored)
        .map((a): [string, string, Value] => [`${p.path}.${a.name}`, a.typeName, a.value!]),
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
  };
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

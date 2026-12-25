/** Le résultat d'une leçon pour des réglages donnés : ce que la CI compare au script Python. */
import { getAttributes } from '../engine/attributes';
import type { Stage } from '../engine/stage';
import { exportToString } from '../engine/usda';
import type { Value } from '../engine/values';
import { computeLocalToWorldTransform, getLocalTransformation, getXformOps } from '../engine/xform';
import { defaultValues, type LessonModule, type LessonResult, type ParamValues } from './types';

export function lessonResult(lesson: LessonModule, values: ParamValues): LessonResult {
  const stage = lesson.stage(values);
  return {
    prims: stage.traverse().map((p) => [p.path, p.typeName]),
    defaultPrim: stage.getDefaultPrim()?.path ?? '',
    authored: stage.traverse().flatMap((p) =>
      getAttributes(p)
        .filter((a) => a.authored)
        .map((a): [string, string, Value] => [`${p.path}.${a.name}`, a.typeName, a.value!]),
    ),
    xforms: stage.traverse().some((p) => getXformOps(p).length) ? stage.traverse().map((p) => [p.path, getLocalTransformation(p), computeLocalToWorldTransform(stage, p)]) : [],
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

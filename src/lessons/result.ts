/** Le résultat d'une leçon pour des réglages donnés : ce que la CI compare au script Python. */
import { exportToString } from '../engine/usda';
import type { LessonModule, LessonResult, ParamValues } from './types';

export function lessonResult(lesson: LessonModule, values: ParamValues): LessonResult {
  const stage = lesson.stage(values);
  return { prims: stage.traverse().map((p) => [p.path, p.typeName]), defaultPrim: stage.getDefaultPrim()?.path ?? '', usda: exportToString(stage) };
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

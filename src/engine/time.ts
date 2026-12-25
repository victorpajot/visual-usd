/**
 * Le temps d'un stage : la plage du plan que le layer écrit (`startTimeCode`, `endTimeCode`), et les
 * time codes où ses attributs portent des time samples.
 */
import { getAttributes } from './attributes';
import type { Stage } from './stage';

/** Tous les time codes où un attribut du stage porte un time sample, sans doublon, par ordre croissant. */
export function stageTimeSamples(stage: Stage): number[] {
  const times = new Set(stage.traverse().flatMap((p) => getAttributes(p).flatMap((a) => a.timeSamples.map(([time]) => time))));
  return [...times].sort((a, b) => a - b);
}

/**
 * La plage à parcourir pour voir l'animation : celle que le layer écrit, sinon celle que couvrent les
 * time samples ; `undefined` pour un stage sans plage ni time sample.
 */
export function playRange(stage: Stage): [number, number] | undefined {
  if (stage.hasAuthoredTimeCodeRange()) return [stage.getStartTimeCode(), stage.getEndTimeCode()];
  const times = stageTimeSamples(stage);
  return times.length ? [times[0], times[times.length - 1]] : undefined;
}

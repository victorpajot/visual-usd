/**
 * Le registre des schémas : une leçon cite ses schémas par id (`ideaFigures`, `cases[].worked`), le
 * composant et ses propriétés sont déclarés ici. Tous reçoivent `locale`, `values` (les réglages) et
 * `stage` (le stage de la leçon pour ces réglages).
 */
import type { Component } from 'svelte';
import StageFromFiles from './StageFromFiles.svelte';
import TreeFigure from './TreeFigure.svelte';
import StageCases from './StageCases.svelte';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type FigureDef = { is: Component<any>; props?: Record<string, unknown>; /** Le schéma reçoit `prims` : les prims placés sous le root, et `defaultPrim`, le path du default prim. */ tree?: boolean };

export const FIGURES: Record<string, FigureDef> = {
  stageFromFiles: { is: StageFromFiles },
  primTree: { is: TreeFigure, tree: true },
  pathAndType: { is: TreeFigure, tree: true, props: { showPath: true, showType: true } },
  definePrim: { is: StageCases, props: { which: 'definePrim' } },
  childPath: { is: StageCases, props: { which: 'childPath' } },
  traverse: { is: StageCases, props: { which: 'traverse' } },
  defaultPrimTree: { is: TreeFigure, tree: true, props: { showDefault: true } },
  defaultPrim: { is: StageCases, props: { which: 'defaultPrim' } },
};

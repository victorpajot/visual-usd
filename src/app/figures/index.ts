/**
 * Le registre des schémas : une leçon cite ses schémas par id (`ideaFigures`, `cases[].worked`), le
 * composant et ses propriétés sont déclarés ici. Tous reçoivent `locale` et `values` (les réglages).
 */
import type { Component } from 'svelte';
import type { LessonModule } from '../../lessons/types';
import Declared from './Declared.svelte';
import StageFromFiles from './StageFromFiles.svelte';
import TreeFigure from './TreeFigure.svelte';
import StageCases from './StageCases.svelte';
import AttributeIdeas from './AttributeIdeas.svelte';
import AttributeCases from './AttributeCases.svelte';
import PathIdeas from './PathIdeas.svelte';
import PathCases from './PathCases.svelte';
import XformIdeas from './XformIdeas.svelte';
import XformCases from './XformCases.svelte';
import SchemaIdeas from './SchemaIdeas.svelte';
import SchemaCases from './SchemaCases.svelte';
import AnimIdeas from './AnimIdeas.svelte';
import AnimCases from './AnimCases.svelte';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type FigureDef = { is: Component<any>; props?: Record<string, unknown>; /** Le schéma reçoit `prims` : les prims placés sous le root, et `defaultPrim`, le path du default prim. */ tree?: boolean };

export const FIGURES: Record<string, FigureDef> = {
  stageFromFiles: { is: StageFromFiles },
  primTree: { is: TreeFigure, tree: true },
  pathAndType: { is: TreeFigure, tree: true, props: { showPath: true, showType: true } },
  definePrim: { is: StageCases, props: { which: 'definePrim' } },
  childPath: { is: StageCases, props: { which: 'childPath' } },
  traverse: { is: StageCases, props: { which: 'traverse' } },
  primAttributes: { is: AttributeIdeas, props: { which: 'carries' } },
  valueTypes: { is: AttributeIdeas, props: { which: 'types' } },
  schemaFallback: { is: AttributeIdeas, props: { which: 'sources' } },
  readFallback: { is: AttributeCases, props: { which: 'readFallback' } },
  writeValue: { is: AttributeCases, props: { which: 'writeValue' } },
  valueTypeCases: { is: AttributeCases, props: { which: 'valueTypes' } },
  schemaAttributes: { is: AttributeCases, props: { which: 'schemaAttributes' } },
  pathAddress: { is: PathIdeas, props: { which: 'address' } },
  attributePath: { is: PathIdeas, props: { which: 'attribute' } },
  parentChildren: { is: PathIdeas, props: { which: 'family' } },
  inheritedVisibility: { is: PathIdeas, props: { which: 'inherited' } },
  readPath: { is: PathCases, props: { which: 'readPath' } },
  buildPath: { is: PathCases, props: { which: 'buildPath' } },
  walkHierarchy: { is: PathCases, props: { which: 'walkHierarchy' } },
  subtree: { is: PathCases, props: { which: 'subtree' } },
  schemaClass: { is: SchemaIdeas, props: { which: 'class' } },
  schemaObject: { is: SchemaIdeas, props: { which: 'object' } },
  schemaTree: { is: SchemaIdeas, props: { which: 'tree' } },
  apiSchema: { is: SchemaIdeas, props: { which: 'api' } },
  schemaObjectCase: { is: SchemaCases, props: { which: 'schemaObjectCase' } },
  rightType: { is: SchemaCases, props: { which: 'rightType' } },
  inheritance: { is: SchemaCases, props: { which: 'inheritance' } },
  applyApi: { is: SchemaCases, props: { which: 'applyApi' } },
  xformOps: { is: XformIdeas, props: { which: 'ops' } },
  opOrder: { is: XformIdeas, props: { which: 'order' } },
  orderMatters: { is: XformIdeas, props: { which: 'matters' } },
  localWorld: { is: XformIdeas, props: { which: 'localWorld' } },
  localWorldFormula: { is: XformIdeas, props: { which: 'formula' } },
  translatePrim: { is: XformCases, props: { which: 'translatePrim' } },
  stackOps: { is: XformCases, props: { which: 'stackOps' } },
  opOrderCases: { is: XformCases, props: { which: 'opOrderCases' } },
  localWorldCases: { is: XformCases, props: { which: 'localWorldCases' } },
  timeSamples: { is: AnimIdeas, props: { which: 'samples' } },
  interpolation: { is: AnimIdeas, props: { which: 'interpolation' } },
  defaultValue: { is: AnimIdeas, props: { which: 'default' } },
  timeRange: { is: AnimIdeas, props: { which: 'range' } },
  interpolationFormula: { is: AnimIdeas, props: { which: 'formula' } },
  writeSamples: { is: AnimCases, props: { which: 'writeSamples' } },
  readAtTime: { is: AnimCases, props: { which: 'readAtTime' } },
  defaultValueCases: { is: AnimCases, props: { which: 'defaultValueCases' } },
  timeRangeCases: { is: AnimCases, props: { which: 'timeRangeCases' } },
};

/** Le schéma d'un id : un composant du registre, ou un schéma que la leçon déclare elle-même. */
export function figureOf(lesson: LessonModule, id: string | undefined): FigureDef | undefined {
  if (!id) return undefined;
  if (FIGURES[id]) return FIGURES[id];
  return lesson.figures?.[id] || lesson.worked?.[id] ? { is: Declared, props: { lesson, id } } : undefined;
}

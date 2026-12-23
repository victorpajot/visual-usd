/**
 * Les schémas que le mini moteur connaît : pour chaque type de prim, les attributs que le schéma apporte,
 * leur type de valeur et leur fallback (la valeur lue quand le fichier n'écrit rien).
 *
 * Recopié des schémas UsdGeom de Pixar. La CI compare cette table, attribut par attribut, à ce que rend
 * `prim.GetAttributes()` avec usd-core (python/tests) : une erreur de recopie fait échouer la parité.
 */
import type { Value } from './values';

export interface SchemaAttribute {
  name: string;
  typeName: string;
  /** La valeur de repli du schéma ; absente si le schéma n'en donne pas (l'attribut n'a alors aucune valeur). */
  fallback?: Value;
  /** Pour un token, les valeurs que le schéma annonce. */
  allowedTokens?: string[];
  /** `uniform` : la valeur ne peut pas être animée. */
  uniform?: boolean;
}

/** Imageable : tout ce qui peut se dessiner ou se rendre. */
const IMAGEABLE: SchemaAttribute[] = [
  { name: 'purpose', typeName: 'token', fallback: 'default', allowedTokens: ['default', 'render', 'proxy', 'guide'], uniform: true },
  { name: 'visibility', typeName: 'token', fallback: 'inherited', allowedTokens: ['inherited', 'invisible'] },
];
/** Xformable : tout ce qui peut porter des transformations. */
const XFORMABLE: SchemaAttribute[] = [...IMAGEABLE, { name: 'xformOpOrder', typeName: 'token[]', uniform: true }];
const UNIT_BOX: Value = [
  [-1, -1, -1],
  [1, 1, 1],
];
/** Gprim : toute géométrie. L'`extent` par défaut des formes simples est la boîte de leurs dimensions par défaut. */
const GPRIM: SchemaAttribute[] = [
  ...XFORMABLE,
  { name: 'doubleSided', typeName: 'bool', fallback: false, uniform: true },
  { name: 'extent', typeName: 'float3[]', fallback: UNIT_BOX },
  { name: 'orientation', typeName: 'token', fallback: 'rightHanded', allowedTokens: ['rightHanded', 'leftHanded'], uniform: true },
  { name: 'primvars:displayColor', typeName: 'color3f[]' },
  { name: 'primvars:displayOpacity', typeName: 'float[]' },
];
const AXIS: SchemaAttribute = { name: 'axis', typeName: 'token', fallback: 'Z', allowedTokens: ['X', 'Y', 'Z'], uniform: true };

const byName = (attributes: SchemaAttribute[]) => [...attributes].sort((a, b) => (a.name < b.name ? -1 : 1));

export const SCHEMAS: Record<string, SchemaAttribute[]> = {
  Xform: byName(XFORMABLE),
  Sphere: byName([...GPRIM, { name: 'radius', typeName: 'double', fallback: 1 }]),
  Cube: byName([...GPRIM, { name: 'size', typeName: 'double', fallback: 2 }]),
  Cone: byName([...GPRIM, AXIS, { name: 'height', typeName: 'double', fallback: 2 }, { name: 'radius', typeName: 'double', fallback: 1 }]),
  Cylinder: byName([...GPRIM, AXIS, { name: 'height', typeName: 'double', fallback: 2 }, { name: 'radius', typeName: 'double', fallback: 1 }]),
};

/** Les attributs que le schéma d'un type apporte ; liste vide pour un type inconnu ou un prim sans type. */
export function schemaAttributes(typeName: string): SchemaAttribute[] {
  return SCHEMAS[typeName] ?? [];
}

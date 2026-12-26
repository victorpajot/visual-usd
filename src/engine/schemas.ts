/**
 * Les schémas que le mini moteur connaît, rangés comme dans USD : un arbre d'héritage de classes. Chaque
 * classe apporte quelques attributs, avec leur type de valeur et leur fallback (la valeur lue quand le
 * fichier n'écrit rien) ; un type hérite de tous ceux de ses ancêtres. Les API schemas s'ajoutent à côté.
 *
 * Recopié des schémas de Pixar. La CI compare à pxr (python/tests) : la place de chaque classe dans
 * l'arbre, les attributs que chaque étage apporte, et la liste complète des attributs de chaque type.
 */
import type { Prim } from './stage';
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

/** Le module Python de la librairie qui porte la classe d'un schéma : `UsdGeom.Sphere`. */
export type SchemaModule = 'Usd' | 'UsdGeom' | 'UsdLux' | 'UsdRender' | 'UsdShade';

export interface SchemaClass {
  name: string;
  module: SchemaModule;
  /** Le nom de la classe dans son module Python, quand il diffère du nom du schéma : `UsdRender.Settings` pour `RenderSettings`. */
  python?: string;
  /** La classe dont celle-ci hérite ; absente pour `Typed`, la base de tous les types. */
  parent?: string;
  /** Un type concret s'écrit après `def` ; une classe de base, non. */
  concrete: boolean;
  /** Les attributs que cet étage apporte, en plus de ceux dont il hérite. */
  attributes: SchemaAttribute[];
  /** Les fallbacks que cet étage donne à des attributs hérités (l'`extent` d'une forme simple). */
  fallbacks?: Record<string, Value>;
  /**
   * Une classe des leçons à venir : sa place dans l'arbre est exacte, mais le mini moteur ne détaille pas
   * encore ses attributs et ne la dessine pas.
   */
  later?: boolean;
}

const UNIT_BOX: Value = [
  [-1, -1, -1],
  [1, 1, 1],
];
const AXIS: SchemaAttribute = { name: 'axis', typeName: 'token', fallback: 'Z', allowedTokens: ['X', 'Y', 'Z'], uniform: true };
const HEIGHT: SchemaAttribute = { name: 'height', typeName: 'double', fallback: 2 };
const RADIUS: SchemaAttribute = { name: 'radius', typeName: 'double', fallback: 1 };
/** Une forme simple donne à `extent` la boîte de ses dimensions par défaut. */
const shape = (name: string, attributes: SchemaAttribute[]): SchemaClass => ({ name, module: 'UsdGeom', parent: 'Gprim', concrete: true, attributes, fallbacks: { extent: UNIT_BOX } });
const later = (name: string, module: SchemaModule, parent: string, concrete: boolean): SchemaClass => ({ name, module, parent, concrete, attributes: [], later: true });

/**
 * `LightAPI` : ce qui fait d'un prim une lampe. Chaque type de lampe le porte d'office, avec deux collections,
 * `lightLink` (ce que la lampe éclaire) et `shadowLink` (ce qui projette son ombre).
 */
const LIGHT_API_ATTRIBUTES: SchemaAttribute[] = [
  { name: 'inputs:color', typeName: 'color3f', fallback: [1, 1, 1] },
  { name: 'inputs:colorTemperature', typeName: 'float', fallback: 6500 },
  { name: 'inputs:diffuse', typeName: 'float', fallback: 1 },
  { name: 'inputs:enableColorTemperature', typeName: 'bool', fallback: false },
  { name: 'inputs:exposure', typeName: 'float', fallback: 0 },
  { name: 'inputs:intensity', typeName: 'float', fallback: 1 },
  { name: 'inputs:normalize', typeName: 'bool', fallback: false },
  { name: 'inputs:specular', typeName: 'float', fallback: 1 },
  { name: 'light:materialSyncMode', typeName: 'token', fallback: 'noMaterialResponse', allowedTokens: ['materialGlowTintsLight', 'independent', 'noMaterialResponse'], uniform: true },
  { name: 'light:shaderId', typeName: 'token', fallback: '', uniform: true },
];
export const LIGHT_API = 'LightAPI';
export const LIGHT_LINK = 'lightLink';
export const SHADOW_LINK = 'shadowLink';
const LIGHT_SCHEMAS = [LIGHT_API, `CollectionAPI:${LIGHT_LINK}`, `CollectionAPI:${SHADOW_LINK}`];
/** Une lampe éclaire tout, et tout projette son ombre, tant que rien n'est écrit : ses deux collections partent du root. */
const lightFallbacks = (shaderId: string, more: Record<string, Value> = {}): Record<string, Value> => ({
  'collection:lightLink:includeRoot': true,
  'collection:shadowLink:includeRoot': true,
  'light:shaderId': shaderId,
  ...more,
});

/**
 * Les API schemas qu'un type porte d'office, sans que le fichier les écrive : un Shader reçoit `NodeDefAPI`,
 * qui lui apporte `info:id` ; une lampe reçoit `LightAPI` et ses deux collections.
 */
const BUILTIN_API_SCHEMAS: Record<string, string[]> = { Shader: ['NodeDefAPI'], DistantLight: LIGHT_SCHEMAS, SphereLight: LIGHT_SCHEMAS };

/** L'arbre, le parent avant ses enfants. */
export const SCHEMA_CLASSES: SchemaClass[] = [
  { name: 'Typed', module: 'Usd', concrete: false, attributes: [] },
  {
    // Imageable : tout ce qui peut se dessiner ou se rendre.
    name: 'Imageable',
    module: 'UsdGeom',
    parent: 'Typed',
    concrete: false,
    attributes: [
      { name: 'purpose', typeName: 'token', fallback: 'default', allowedTokens: ['default', 'render', 'proxy', 'guide'], uniform: true },
      { name: 'visibility', typeName: 'token', fallback: 'inherited', allowedTokens: ['inherited', 'invisible'] },
    ],
  },
  { name: 'Scope', module: 'UsdGeom', parent: 'Imageable', concrete: true, attributes: [] },
  // Xformable : tout ce qui peut porter des transformations.
  { name: 'Xformable', module: 'UsdGeom', parent: 'Imageable', concrete: false, attributes: [{ name: 'xformOpOrder', typeName: 'token[]', uniform: true }] },
  { name: 'Xform', module: 'UsdGeom', parent: 'Xformable', concrete: true, attributes: [] },
  later('Camera', 'UsdGeom', 'Xformable', true),
  later('NonboundableLightBase', 'UsdLux', 'Xformable', false),
  {
    // DistantLight : une lampe très lointaine, qui éclaire le long de son axe -Z. Son intensité par défaut approche celle du soleil.
    name: 'DistantLight',
    module: 'UsdLux',
    parent: 'NonboundableLightBase',
    concrete: true,
    later: true,
    // Un float tient sur 32 bits : 0.53 y est rangé comme 0.5299999713897705, la valeur que pxr rend.
    attributes: [{ name: 'inputs:angle', typeName: 'float', fallback: Math.fround(0.53) }],
    fallbacks: lightFallbacks('DistantLight', { 'inputs:intensity': 50000 }),
  },
  // Boundable : tout ce qui occupe un volume, donc a une boîte englobante.
  { name: 'Boundable', module: 'UsdGeom', parent: 'Xformable', concrete: false, attributes: [{ name: 'extent', typeName: 'float3[]' }] },
  {
    // Gprim : toute géométrie.
    name: 'Gprim',
    module: 'UsdGeom',
    parent: 'Boundable',
    concrete: false,
    attributes: [
      { name: 'doubleSided', typeName: 'bool', fallback: false, uniform: true },
      { name: 'orientation', typeName: 'token', fallback: 'rightHanded', allowedTokens: ['rightHanded', 'leftHanded'], uniform: true },
      { name: 'primvars:displayColor', typeName: 'color3f[]' },
      { name: 'primvars:displayOpacity', typeName: 'float[]' },
    ],
  },
  shape('Sphere', [RADIUS]),
  shape('Cube', [{ name: 'size', typeName: 'double', fallback: 2 }]),
  shape('Cone', [AXIS, HEIGHT, RADIUS]),
  shape('Cylinder', [AXIS, HEIGHT, RADIUS]),
  // PointBased et Mesh : leurs attributs sont ceux de pxr (la CI les compare), mais l'arbre de la leçon
  // « Schémas » les range encore parmi les types des leçons suivantes (`later`).
  {
    name: 'PointBased',
    module: 'UsdGeom',
    parent: 'Gprim',
    concrete: false,
    later: true,
    attributes: [
      { name: 'accelerations', typeName: 'vector3f[]' },
      { name: 'normals', typeName: 'normal3f[]' },
      { name: 'points', typeName: 'point3f[]' },
      { name: 'velocities', typeName: 'vector3f[]' },
    ],
  },
  {
    name: 'Mesh',
    module: 'UsdGeom',
    parent: 'PointBased',
    concrete: true,
    later: true,
    attributes: [
      { name: 'cornerIndices', typeName: 'int[]', fallback: [] },
      { name: 'cornerSharpnesses', typeName: 'float[]', fallback: [] },
      { name: 'creaseIndices', typeName: 'int[]', fallback: [] },
      { name: 'creaseLengths', typeName: 'int[]', fallback: [] },
      { name: 'creaseSharpnesses', typeName: 'float[]', fallback: [] },
      { name: 'faceVaryingLinearInterpolation', typeName: 'token', fallback: 'cornersPlus1', allowedTokens: ['none', 'cornersOnly', 'cornersPlus1', 'cornersPlus2', 'boundaries', 'all'] },
      { name: 'faceVertexCounts', typeName: 'int[]' },
      { name: 'faceVertexIndices', typeName: 'int[]' },
      { name: 'holeIndices', typeName: 'int[]', fallback: [] },
      { name: 'interpolateBoundary', typeName: 'token', fallback: 'edgeAndCorner', allowedTokens: ['none', 'edgeOnly', 'edgeAndCorner'] },
      { name: 'subdivisionScheme', typeName: 'token', fallback: 'catmullClark', allowedTokens: ['catmullClark', 'loop', 'bilinear', 'none'], uniform: true },
      { name: 'triangleSubdivisionRule', typeName: 'token', fallback: 'catmullClark', allowedTokens: ['catmullClark', 'smooth'] },
    ],
  },
  {
    // PointInstancer : un seul prim qui place beaucoup de copies de ses prototypes.
    name: 'PointInstancer',
    module: 'UsdGeom',
    parent: 'Boundable',
    concrete: true,
    later: true,
    attributes: [
      { name: 'accelerations', typeName: 'vector3f[]' },
      { name: 'angularVelocities', typeName: 'vector3f[]' },
      { name: 'ids', typeName: 'int64[]' },
      { name: 'invisibleIds', typeName: 'int64[]', fallback: [] },
      { name: 'orientations', typeName: 'quath[]' },
      { name: 'orientationsf', typeName: 'quatf[]' },
      { name: 'positions', typeName: 'point3f[]' },
      { name: 'protoIndices', typeName: 'int[]' },
      { name: 'scales', typeName: 'float3[]' },
      { name: 'velocities', typeName: 'vector3f[]' },
    ],
  },
  later('BoundableLightBase', 'UsdLux', 'Boundable', false),
  {
    // SphereLight : une sphère qui émet dans toutes les directions.
    name: 'SphereLight',
    module: 'UsdLux',
    parent: 'BoundableLightBase',
    concrete: true,
    later: true,
    attributes: [
      { name: 'inputs:radius', typeName: 'float', fallback: 0.5 },
      { name: 'treatAsPoint', typeName: 'bool', fallback: false },
    ],
    fallbacks: lightFallbacks('SphereLight'),
  },
  later('NodeGraph', 'UsdShade', 'Typed', true),
  {
    // Material : un réseau de shaders ; ses sorties disent ce qui décrit la surface, le relief, le volume.
    name: 'Material',
    module: 'UsdShade',
    parent: 'NodeGraph',
    concrete: true,
    later: true,
    attributes: [
      { name: 'outputs:displacement', typeName: 'token' },
      { name: 'outputs:surface', typeName: 'token' },
      { name: 'outputs:volume', typeName: 'token' },
    ],
  },
  {
    // Shader : un nœud du réseau ; `info:id` dit lequel, ses `inputs:` portent ses réglages.
    name: 'Shader',
    module: 'UsdShade',
    parent: 'Typed',
    concrete: true,
    later: true,
    attributes: [
      { name: 'info:id', typeName: 'token', uniform: true },
      { name: 'info:implementationSource', typeName: 'token', fallback: 'id', allowedTokens: ['id', 'sourceAsset', 'sourceCode'], uniform: true },
    ],
  },
  {
    // RenderSettingsBase : ce qu'un rendu et une image ont en commun, la résolution et le cadrage.
    name: 'RenderSettingsBase',
    python: 'SettingsBase',
    module: 'UsdRender',
    parent: 'Typed',
    concrete: false,
    later: true,
    attributes: [
      { name: 'aspectRatioConformPolicy', typeName: 'token', fallback: 'expandAperture', allowedTokens: ['expandAperture', 'cropAperture', 'adjustApertureWidth', 'adjustApertureHeight', 'adjustPixelAspectRatio'], uniform: true },
      { name: 'dataWindowNDC', typeName: 'float4', fallback: [0, 0, 1, 1], uniform: true },
      { name: 'disableDepthOfField', typeName: 'bool', fallback: false, uniform: true },
      { name: 'disableMotionBlur', typeName: 'bool', fallback: false, uniform: true },
      { name: 'instantaneousShutter', typeName: 'bool', fallback: false, uniform: true },
      { name: 'pixelAspectRatio', typeName: 'float', fallback: 1, uniform: true },
      { name: 'resolution', typeName: 'int2', fallback: [2048, 1080], uniform: true },
    ],
  },
  {
    // RenderSettings : un rendu. Sa caméra, sa résolution, les images à produire (`products`).
    name: 'RenderSettings',
    python: 'Settings',
    module: 'UsdRender',
    parent: 'RenderSettingsBase',
    concrete: true,
    later: true,
    attributes: [
      { name: 'includedPurposes', typeName: 'token[]', fallback: ['default', 'render'], uniform: true },
      { name: 'materialBindingPurposes', typeName: 'token[]', fallback: ['full', ''], allowedTokens: ['full', 'preview', ''], uniform: true },
      { name: 'renderingColorSpace', typeName: 'token', uniform: true },
    ],
  },
  {
    // RenderProduct : une image à écrire. Son nom, et ses AOV dans l'ordre (`orderedVars`).
    name: 'RenderProduct',
    python: 'Product',
    module: 'UsdRender',
    parent: 'RenderSettingsBase',
    concrete: true,
    later: true,
    attributes: [
      { name: 'productName', typeName: 'token', fallback: '' },
      { name: 'productType', typeName: 'token', fallback: 'raster', allowedTokens: ['raster', 'deepRaster'], uniform: true },
    ],
  },
  {
    // RenderVar : un AOV. `sourceName` nomme ce que le moteur de rendu calcule, `sourceType` dit comment lire ce nom.
    name: 'RenderVar',
    python: 'Var',
    module: 'UsdRender',
    parent: 'Typed',
    concrete: true,
    later: true,
    attributes: [
      { name: 'dataType', typeName: 'token', fallback: 'color3f', uniform: true },
      { name: 'sourceName', typeName: 'string', fallback: '', uniform: true },
      { name: 'sourceType', typeName: 'token', fallback: 'raw', allowedTokens: ['raw', 'primvar', 'lpe', 'intrinsic'], uniform: true },
    ],
  },
];

const BY_NAME = new Map(SCHEMA_CLASSES.map((c) => [c.name, c]));

/** La classe d'un schéma, par son nom ; `undefined` si le mini moteur ne la connaît pas. */
export function schemaClass(name: string): SchemaClass | undefined {
  return BY_NAME.get(name);
}

/** La lignée d'un type : lui-même, puis ses ancêtres jusqu'à `Typed`. Liste vide pour un type inconnu ou un prim sans type. */
export function schemaAncestors(typeName: string): string[] {
  const out: string[] = [];
  for (let c = BY_NAME.get(typeName); c; c = c.parent ? BY_NAME.get(c.parent) : undefined) out.push(c.name);
  return out;
}

/** Les attributs d'un API schema porté d'office : ceux de `LightAPI`, ou ceux d'une collection nommée. */
function builtinAttributes(api: string): SchemaAttribute[] {
  return api === LIGHT_API ? LIGHT_API_ATTRIBUTES : appliedSchemaAttributes(api);
}

const byName = (attributes: SchemaAttribute[]) => [...attributes].sort((a, b) => (a.name < b.name ? -1 : 1));

function flatten(typeName: string): SchemaAttribute[] {
  // Du haut de l'arbre vers le type : un étage peut donner un fallback à un attribut hérité.
  const lineage = schemaAncestors(typeName).reverse().map((name) => BY_NAME.get(name)!);
  const out = new Map<string, SchemaAttribute>();
  for (const c of lineage) for (const a of c.attributes) out.set(a.name, a);
  // Les API schemas que le type porte d'office apportent leurs attributs comme s'ils étaient les siens.
  for (const api of BUILTIN_API_SCHEMAS[typeName] ?? []) for (const a of builtinAttributes(api)) out.set(a.name, a);
  for (const c of lineage) for (const [name, fallback] of Object.entries(c.fallbacks ?? {})) out.set(name, { ...out.get(name)!, fallback });
  return byName([...out.values()]);
}

/** Les types que le mini moteur détaille : ceux qu'on écrit après `def`, avec tous leurs attributs, hérités compris. */
export const SCHEMAS: Record<string, SchemaAttribute[]> = Object.fromEntries(SCHEMA_CLASSES.filter((c) => c.concrete && !c.later).map((c) => [c.name, flatten(c.name)]));

/** Les attributs que le schéma d'un type apporte, hérités compris ; liste vide pour un type inconnu ou un prim sans type. */
export function schemaAttributes(typeName: string): SchemaAttribute[] {
  return SCHEMAS[typeName] ?? flatten(typeName);
}

const VISIBILITY_TOKENS = ['inherited', 'invisible', 'visible'];
/**
 * Les API schemas que le mini moteur connaît, et les attributs que chacun apporte au prim qui le reçoit.
 * `VisibilityAPI` : la visibilité selon le `purpose` des prims placés dessous.
 */
export const API_SCHEMAS: Record<string, SchemaAttribute[]> = {
  VisibilityAPI: [
    { name: 'guideVisibility', typeName: 'token', fallback: 'invisible', allowedTokens: VISIBILITY_TOKENS, uniform: true },
    { name: 'proxyVisibility', typeName: 'token', fallback: 'inherited', allowedTokens: VISIBILITY_TOKENS, uniform: true },
    { name: 'renderVisibility', typeName: 'token', fallback: 'inherited', allowedTokens: VISIBILITY_TOKENS, uniform: true },
  ],
};
/** Le module Python de chaque API schema connu : `UsdGeom.VisibilityAPI`. */
export const API_MODULES: Record<string, SchemaModule> = { VisibilityAPI: 'UsdGeom' };

/**
 * Les API schemas qui s'appliquent plusieurs fois sur un prim, chaque fois sous un nom : `CollectionAPI:hero`
 * dans `apiSchemas`. Leurs propriétés portent ce nom : `collection:hero:expansionRule`. Ici, la fin du nom de
 * chaque attribut ; une chaîne vide pour l'attribut qui porte le nom de la collection elle-même.
 */
export const MULTIPLE_APPLY_SCHEMAS: Record<string, { prefix: string; attributes: SchemaAttribute[] }> = {
  CollectionAPI: {
    prefix: 'collection',
    attributes: [
      { name: '', typeName: 'opaque', uniform: true },
      { name: 'expansionRule', typeName: 'token', fallback: 'expandPrims', allowedTokens: ['explicitOnly', 'expandPrims', 'expandPrimsAndProperties'], uniform: true },
      { name: 'includeRoot', typeName: 'bool', uniform: true },
      { name: 'membershipExpression', typeName: 'pathExpression', uniform: true },
      { name: 'mode', typeName: 'token', fallback: 'automatic', allowedTokens: ['automatic', 'relationship', 'expression'], uniform: true },
    ],
  },
};

/** Le nom d'une propriété d'un API schema appliqué sous un nom : `collection:hero:expansionRule`. */
export function instanceProperty(prefix: string, instance: string, name: string): string {
  return name ? `${prefix}:${instance}:${name}` : `${prefix}:${instance}`;
}

/** Les attributs qu'apporte un API schema tel que `apiSchemas` l'écrit : `VisibilityAPI`, `CollectionAPI:hero`. */
export function appliedSchemaAttributes(applied: string): SchemaAttribute[] {
  if (API_SCHEMAS[applied]) return API_SCHEMAS[applied];
  const [base, ...rest] = applied.split(':');
  const schema = MULTIPLE_APPLY_SCHEMAS[base];
  const instance = rest.join(':');
  return schema && instance ? schema.attributes.map((a) => ({ ...a, name: instanceProperty(schema.prefix, instance, a.name) })) : [];
}

/** Comme `prim.IsA(UsdGeom.Xformable)` : le type du prim est cette classe, ou en hérite. */
export function isA(prim: Prim, className: string): boolean {
  return schemaAncestors(prim.typeName).includes(className);
}

/** Comme `prim.GetAppliedSchemas()` : les API schemas que son type porte d'office, puis ceux posés sur le prim, dans l'ordre du fichier. */
export function getAppliedSchemas(prim: Prim): string[] {
  return [...(BUILTIN_API_SCHEMAS[prim.typeName] ?? []), ...prim.apiSchemas];
}

/** Comme `prim.HasAPI(UsdGeom.VisibilityAPI)`. */
export function hasAPI(prim: Prim, apiName: string): boolean {
  return prim.apiSchemas.includes(apiName);
}

/** Comme `UsdGeom.VisibilityAPI.Apply(prim)` : inscrit l'API schema sur le prim, dans le fichier. Sans effet s'il y est déjà. */
export function applyAPI(prim: Prim, apiName: string): void {
  if (!prim.apiSchemas.includes(apiName)) prim.apiSchemas.push(apiName);
}

/** Comme `prim.SetTypeName(typeName)`. */
export function setTypeName(prim: Prim, typeName: string): void {
  prim.typeName = typeName;
}

/**
 * Comme `bool(UsdGeom.Cube(prim))` : l'objet construit par la classe d'un schéma est valide si le prim est
 * de ce type (ou en hérite) ; pour un API schema, si le prim l'a reçu.
 */
export function isValidSchemaObject(prim: Prim, className: string): boolean {
  return className in API_SCHEMAS ? hasAPI(prim, className) : isA(prim, className);
}

/** Tous les attributs que les schémas apportent à un prim : ceux de son type, puis ceux de ses API schemas. */
export function primSchemaAttributes(prim: Prim): SchemaAttribute[] {
  const applied = prim.apiSchemas.flatMap(appliedSchemaAttributes);
  return applied.length ? byName([...schemaAttributes(prim.typeName), ...applied]) : schemaAttributes(prim.typeName);
}

/**
 * Le schéma qui apporte un attribut à un prim : une classe de la lignée de son type, ou un API schema ;
 * `undefined` pour un attribut que seul le fichier écrit.
 */
export function attributeOwner(prim: Prim, name: string): string | undefined {
  const api = prim.apiSchemas.find((s) => appliedSchemaAttributes(s).some((a) => a.name === name));
  if (api) return api;
  const builtin = (BUILTIN_API_SCHEMAS[prim.typeName] ?? []).find((s) => builtinAttributes(s).some((a) => a.name === name));
  if (builtin) return builtin;
  // L'étage le plus haut qui déclare l'attribut : `extent` vient de Boundable, même si Sphere lui donne un fallback.
  return schemaAncestors(prim.typeName)
    .reverse()
    .find((c) => BY_NAME.get(c)!.attributes.some((a) => a.name === name));
}

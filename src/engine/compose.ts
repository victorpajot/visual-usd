/**
 * La composition : un stage assemblé à partir de plusieurs layers.
 *
 * Une `Scene` réunit les fichiers d'un plan : le root layer (`shot.usda`) et ceux qu'il cite. `composeStage`
 * rend le stage que `Usd.Stage.Open` donnerait : pour chaque prim, les prim specs de tous les layers du
 * layer stack, du plus fort au plus faible, et pour chaque attribut l'opinion retenue.
 *
 * Les règles suivies ici sont celles de pxr, vérifiées en CI (fixtures/lecons.json) :
 *  - le layer stack : le session layer s'il existe, le root layer, puis ses sublayers dans l'ordre de leur
 *    liste, chacun suivi de ses propres sublayers ;
 *  - le genre d'un prim : celui du prim spec le plus fort qui n'est pas un `over` ; son type : le plus fort écrit ;
 *  - la valeur par défaut d'un attribut : celle du layer le plus fort qui en écrit une ; ses time samples :
 *    ceux du layer le plus fort qui en écrit, sauf si un layer plus fort écrit une valeur par défaut ;
 *  - l'ordre des enfants : les noms du layer le plus faible d'abord, puis ceux que chaque layer plus fort ajoute.
 */
import { primSchemaAttributes } from './schemas';
import { Stage, type Attribute, type Prim } from './stage';
import { clearAttribute, setAttribute } from './attributes';
import type { Value } from './values';

/** Les fichiers d'un plan. Chaque layer se range dans un `Stage` : ses prim specs et ses métadonnées. */
export interface Scene {
  /** Le nom du root layer : le fichier que `Usd.Stage.Open` reçoit. */
  root: string;
  /** Tous les fichiers, par nom : `shot.usda`, `anim.usda`… */
  files: Record<string, Stage>;
  /** Le session layer : des opinions plus fortes que le root layer, que `Save()` n'écrit dans aucun fichier. */
  session?: Stage;
  /** Le layer où le stage écrit, comme `stage.GetEditTarget().GetLayer()` : le root layer par défaut. */
  editTarget?: string;
}

/** Le nom que pxr donne au session layer d'un stage ouvert sur `shot.usda`. */
export function sessionName(scene: Scene): string {
  return scene.root.replace(/\.usda$/, '-session.usda');
}

/** Un layer du layer stack : son nom de fichier et son contenu. */
export interface StackedLayer {
  name: string;
  layer: Stage;
}

/**
 * Comme `stage.GetLayerStack(includeSessionLayers)` : les layers du plus fort au plus faible. Un sublayer
 * dont le fichier manque est laissé de côté, un fichier déjà dans la pile n'y revient pas.
 */
export function getLayerStack(scene: Scene, includeSessionLayers = true): StackedLayer[] {
  const out: StackedLayer[] = [];
  if (includeSessionLayers && scene.session) out.push({ name: sessionName(scene), layer: scene.session });
  const visit = (name: string) => {
    const layer = scene.files[name];
    if (!layer || out.some((l) => l.name === name)) return;
    out.push({ name, layer });
    layer.subLayers.forEach(visit);
  };
  visit(scene.root);
  return out;
}

type PrimSite = { layer: string; spec: Prim };

function composeAttribute(name: string, stack: { layer: string; spec: Attribute }[]): Attribute {
  const top = stack[0].spec;
  const out: Attribute = { typeName: top.typeName, name, qualifiers: [...top.qualifiers], stack };
  const withDefault = stack.find((s) => s.spec.value !== undefined);
  if (withDefault) {
    out.value = withDefault.spec.value;
    out.valueLayer = withDefault.layer;
  }
  // Le premier layer qui dit quelque chose décide : s'il porte des time samples, ils sont retenus ;
  // s'il n'écrit qu'une valeur par défaut, elle cache les time samples des layers plus faibles.
  const first = stack.find((s) => s.spec.value !== undefined || s.spec.timeSamples?.length);
  if (first?.spec.timeSamples?.length) {
    out.timeSamples = first.spec.timeSamples;
    out.samplesLayer = first.layer;
  }
  return out;
}

function composePrim(name: string, path: string, stack: PrimSite[]): Prim {
  const defined = stack.find((s) => s.spec.specifier !== 'over');
  const typed = stack.find((s) => s.spec.typeName);
  // `prepend apiSchemas` : les noms d'un layer plus fort passent devant ceux des layers plus faibles.
  const apiSchemas: string[] = [];
  for (const s of stack) for (const api of s.spec.apiSchemas) if (!apiSchemas.includes(api)) apiSchemas.push(api);
  const names: string[] = [];
  for (const s of stack) for (const a of s.spec.attributes) if (!names.includes(a.name)) names.push(a.name);
  const attributes = names.map((n) =>
    composeAttribute(
      n,
      stack.flatMap((s) => {
        const spec = s.spec.attributes.find((a) => a.name === n);
        return spec ? [{ layer: s.layer, spec }] : [];
      }),
    ),
  );
  return {
    name,
    path,
    typeName: typed?.spec.typeName ?? '',
    specifier: defined?.spec.specifier ?? 'over',
    apiSchemas,
    attributes,
    children: composeChildren(path, stack.map((s) => ({ layer: s.layer, prims: s.spec.children }))),
    stack,
  };
}

/** Les enfants d'un prim composé : `sites` donne, du plus fort au plus faible, les prim specs enfants de chaque layer. */
function composeChildren(parent: string, sites: { layer: string; prims: Prim[] }[]): Prim[] {
  const names: string[] = [];
  for (const site of [...sites].reverse()) for (const p of site.prims) if (!names.includes(p.name)) names.push(p.name);
  return names.map((name) =>
    composePrim(
      name,
      `${parent === '/' ? '' : parent}/${name}`,
      sites.flatMap((site) => {
        const spec = site.prims.find((p) => p.name === name);
        return spec ? [{ layer: site.layer, spec }] : [];
      }),
    ),
  );
}

/**
 * Comme `Usd.Stage.Open(root)` : le stage composé des layers de la scène. Ses métadonnées (default prim,
 * plage du plan) sont celles du root layer. Le stage rendu est une lecture : pour écrire, passer par
 * `editAttribute` ou par les layers de la scène, puis composer de nouveau.
 */
export function composeStage(scene: Scene): Stage {
  const root = scene.files[scene.root];
  if (!root) throw new Error(`Le root layer « ${scene.root} » manque`);
  const stage = new Stage();
  stage.defaultPrimName = root.defaultPrimName;
  stage.startTimeCode = root.startTimeCode;
  stage.endTimeCode = root.endTimeCode;
  stage.timeCodesPerSecond = root.timeCodesPerSecond;
  stage.framesPerSecond = root.framesPerSecond;
  stage.subLayers = [...root.subLayers];
  stage.scene = scene;
  stage.rootPrims.push(...composeChildren('/', getLayerStack(scene).map((l) => ({ layer: l.name, prims: l.layer.rootPrims }))));
  return stage;
}

/** Le layer où le stage écrit : l'edit target, le root layer par défaut. */
export function editLayer(scene: Scene): StackedLayer {
  const name = scene.editTarget ?? scene.root;
  const layer = name === sessionName(scene) ? scene.session : scene.files[name];
  if (!layer) throw new Error(`Le layer « ${name} » n'est pas dans la scène`);
  return { name, layer };
}

/**
 * Comme `prim.GetAttribute(name).Set(value)` sur un stage composé : l'opinion s'écrit dans le layer de l'edit
 * target, sur un prim spec `over` créé au besoin. `null` retire l'opinion de ce layer, comme `Clear()`.
 * `prim` est le prim composé : son schéma donne le type de l'attribut. Composer de nouveau pour lire le résultat.
 */
export function editAttribute(scene: Scene, prim: Prim, name: string, value: Value | null): void {
  const { layer } = editLayer(scene);
  if (value === null) {
    const spec = layer.getPrimAtPath(prim.path);
    if (spec) clearAttribute(spec, name);
    return;
  }
  const schema = primSchemaAttributes(prim).find((a) => a.name === name);
  const typeName = schema?.typeName ?? prim.attributes.find((a) => a.name === name)?.typeName;
  if (!typeName) throw new Error(`Le prim ${prim.path} n'a pas d'attribut « ${name} »`);
  const spec = layer.overridePrim(prim.path);
  if (!spec.attributes.some((a) => a.name === name)) spec.attributes.push({ name, typeName, qualifiers: schema?.uniform ? ['uniform'] : [] });
  setAttribute(spec, name, value);
}

/** Les noms des layers qui écrivent un prim spec pour ce prim, du plus fort au plus faible, comme `prim.GetPrimStack()`. */
export function primStackLayers(prim: Prim): string[] {
  return prim.stack?.map((s) => s.layer) ?? [];
}

/** Les noms des layers qui écrivent cet attribut, du plus fort au plus faible, comme `attr.GetPropertyStack()`. */
export function propertyStackLayers(prim: Prim, name: string): string[] {
  return prim.attributes.find((a) => a.name === name)?.stack?.map((s) => s.layer) ?? [];
}

/** Une copie d'un layer, pour le modifier sans toucher à l'original. */
export function cloneLayer(layer: Stage): Stage {
  const copy = new Stage();
  const clonePrim = (p: Prim): Prim => ({
    name: p.name,
    path: p.path,
    typeName: p.typeName,
    specifier: p.specifier,
    apiSchemas: [...p.apiSchemas],
    attributes: p.attributes.map((a) => ({ typeName: a.typeName, name: a.name, qualifiers: [...a.qualifiers], ...(a.value !== undefined ? { value: a.value } : {}), ...(a.timeSamples ? { timeSamples: a.timeSamples.map(([t, v]): [number, string] => [t, v]) } : {}) })),
    children: p.children.map(clonePrim),
  });
  copy.defaultPrimName = layer.defaultPrimName;
  copy.startTimeCode = layer.startTimeCode;
  copy.endTimeCode = layer.endTimeCode;
  copy.timeCodesPerSecond = layer.timeCodesPerSecond;
  copy.framesPerSecond = layer.framesPerSecond;
  copy.subLayers = [...layer.subLayers];
  copy.rootPrims.push(...layer.rootPrims.map(clonePrim));
  return copy;
}

/**
 * La scène d'un stage : la sienne s'il est composé ; sinon une scène d'un seul fichier, dont il devient le
 * root layer. Une leçon s'en sert pour ajouter des layers au stage que la précédente laisse.
 */
export function sceneOf(stage: Stage, root = 'shot.usda'): Scene {
  return stage.scene ?? { root, files: { [root]: stage } };
}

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
 *  - l'ordre des enfants : les noms du layer le plus faible d'abord, puis ceux que chaque layer plus fort ajoute ;
 *  - les arcs (references, payloads, inherits, specializes) : chacun ajoute au prim les prim specs du prim qu'il
 *    vise, plus faibles que les specs locaux, dans l'ordre LIVRPS.
 */
import { bind, unbind } from './shade';
import { LIGHT_LINK, primSchemaAttributes } from './schemas';
import { excludePath } from './collections';
import { Stage, childPath, parentPath, pathNames, type ArcSite, type ArcType, type Attribute, type Prim, type PrimSite } from './stage';
import { clearAttribute, setAttribute } from './attributes';
import type { Value } from './values';
import { setVariantSelection } from './variants';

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
  /** Les paths des prims dont le payload n'est pas chargé, comme après `stage.Unload(path)`. */
  unloaded?: string[];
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

function composeAttribute(name: string, stack: { layer: string; spec: Attribute }[]): Attribute {
  const top = stack[0].spec;
  const out: Attribute = { typeName: top.typeName, name, qualifiers: [...top.qualifiers], stack };
  const interpolation = stack.find((s) => s.spec.interpolation)?.spec.interpolation;
  if (interpolation) out.interpolation = interpolation;
  // Les connexions : celles du layer le plus fort qui en écrit.
  const connections = stack.find((s) => s.spec.connections?.length)?.spec.connections;
  if (connections) out.connections = [...connections];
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

/** Un layer stack : celui du stage (session layer, root layer, sublayers) ou celui d'un fichier qu'un arc ouvre. */
interface LayerStack {
  /** Le root layer de ce layer stack : le nom de son fichier. */
  root: string;
  layers: StackedLayer[];
}

/**
 * Un site d'un prim : un path dans un layer stack, avec les prim specs que ses layers y écrivent, et les
 * sites que ses arcs lui ajoutent. L'arbre des sites d'un prim est son index, comme `prim.GetPrimIndex()`.
 */
interface Site {
  arc: ArcType;
  layers: LayerStack;
  path: string;
  /** Les prim specs écrits à ce site, du layer le plus fort au plus faible. */
  specs: PrimSite[];
  children: Site[];
  parent?: Site;
  /** Le nombre de noms du path du prim composé là où l'arc a été écrit : un arc écrit plus bas est plus fort. */
  depth: number;
  /** Pour un arc : le path visé dans ce layer stack, et le path du site qui porte l'arc. Les descendants suivent. */
  map?: [string, string];
  /** Pour la classe d'un asset reprise dans un layer stack plus proche du prim : l'arc d'où elle vient. */
  origin?: Site;
  /** Pour un variant : choisi au niveau de ce prim. Faux ou absent : il vient d'un ancêtre, son choix est fait. */
  own?: boolean;
}

const ARC_RANK: Record<ArcType, number> = { root: 0, inherit: 1, variant: 2, reference: 3, payload: 4, specialize: 5 };
const joinPath = childPath;

/** Le fichier qu'un arc désigne, vu du layer qui l'écrit : `assets/barrel.usda` cité depuis `shot.usda`. */
export function resolveAsset(asset: string, fromLayer: string): string {
  if (asset.startsWith('/')) return asset.slice(1);
  const parts = fromLayer.split('/').slice(0, -1);
  for (const piece of asset.split('/')) {
    if (piece === '.' || piece === '') continue;
    if (piece === '..') parts.pop();
    else parts.push(piece);
  }
  return parts.join('/');
}

/**
 * La composition d'un stage : pour chaque prim, l'arbre de ses sites (LIVRPS), puis le prim composé.
 * L'ordre de force suit pxr : les specs locaux, puis les inherits, les references, les payloads, et les
 * specializes en dernier ; un arc écrit sur un prim passe avant un arc hérité d'un ancêtre.
 */
class Composer {
  private readonly rootStack: LayerStack;
  private readonly stacks = new Map<string, LayerStack | undefined>();
  private readonly cache = new Map<string, Site | undefined>();
  private readonly active = new Set<string>();
  private readonly prototypes = new Map<string, string>();

  constructor(private readonly scene: Scene) {
    this.rootStack = { root: scene.root, layers: getLayerStack(scene) };
  }

  /** Le layer stack d'un fichier : lui, puis ses sublayers. `undefined` si le fichier manque. */
  private stackOf(file: string): LayerStack | undefined {
    if (file === this.scene.root) return this.rootStack;
    if (!this.stacks.has(file)) {
      const layers: StackedLayer[] = [];
      const visit = (name: string) => {
        const layer = this.scene.files[name];
        if (!layer || layers.some((l) => l.name === name)) return;
        layers.push({ name, layer });
        layer.subLayers.forEach((sub) => visit(resolveAsset(sub, name)));
      };
      visit(file);
      this.stacks.set(file, layers.length ? { root: file, layers } : undefined);
    }
    return this.stacks.get(file);
  }

  /** L'index du prim de ce path dans ce layer stack ; `undefined` si aucun layer n'en parle. */
  private index(layers: LayerStack, path: string): Site | undefined {
    const key = `${layers.root}|${path}`;
    if (this.cache.has(key)) return this.cache.get(key);
    // Un arc qui revient sur lui-même (une reference vers son propre prim) ne mène nulle part.
    if (this.active.has(key)) return undefined;
    this.active.add(key);
    const names = pathNames(path);
    let site: Site | undefined;
    if (names.length === 1) {
      site = {
        arc: 'root',
        layers,
        path,
        specs: layers.layers.flatMap((l) => {
          const spec = l.layer.rootPrims.find((p) => p.name === names[0]);
          return spec ? [{ layer: l.name, spec }] : [];
        }),
        children: [],
        depth: 1,
      };
      this.expand(site, 1);
      this.selectVariants(site, 1);
    } else if (names.length > 1) {
      const parent = this.index(layers, parentPath(path));
      if (parent) site = this.child(parent, names[names.length - 1], names.length);
    }
    this.active.delete(key);
    if (site && !flatten(site).some((s) => s.specs.length)) site = undefined;
    this.cache.set(key, site);
    return site;
  }

  /**
   * L'index de l'enfant `name` d'un prim : les sites du parent, un nom plus bas, puis les arcs écrits sur l'enfant.
   * Sous une instance (`shared`), les prim specs locaux ne comptent pas : le descendant est lu dans le prototype.
   */
  private child(parent: Site, name: string, depth: number, shared = false): Site {
    const copies = new Map<Site, Site>();
    const derive = (site: Site, above?: Site): Site => {
      const out: Site = {
        arc: site.arc,
        layers: site.layers,
        path: joinPath(site.path, name),
        specs: site.specs.flatMap((s) => {
          const spec = s.spec.children.find((p) => p.name === name);
          return spec ? [{ layer: s.layer, spec }] : [];
        }),
        children: [],
        parent: above,
        depth: site.depth,
        map: site.map,
        origin: site.origin,
      };
      copies.set(site, out);
      out.children = site.children.map((c) => derive(c, out));
      return out;
    };
    const root = derive(parent);
    if (shared) root.specs = [];
    for (const site of copies.values()) if (site.origin) site.origin = copies.get(site.origin);
    for (const site of flatten(root)) this.expand(site, depth);
    this.selectVariants(root, depth);
    return root;
  }

  /**
   * Les variants d'un prim. Le variant retenu pour un variant set est celui que nomme l'opinion la plus forte
   * de tout l'index : un layer du plan peut choisir un autre variant que celui que l'asset propose. Les
   * variants choisis par un index greffé (une reference, un payload) sont donc repris ici, avec tout l'index.
   */
  private selectVariants(root: Site, depth: number): void {
    const mine = new Set<Site>();
    const done = new Map<Site, Set<string>>();
    const strip = (site: Site) => {
      site.children = site.children.filter((c) => !(c.arc === 'variant' && c.own && !mine.has(c)));
      site.children.forEach(strip);
    };
    for (let pass = 0; pass < 32; pass++) {
      strip(root);
      const sites = flatten(root);
      let added = false;
      for (const site of sites) {
        for (const { item: name } of listOf(site.specs, (spec) => spec.variantSetNames)) {
          const seen = done.get(site) ?? new Set<string>();
          done.set(site, seen);
          if (seen.has(name)) continue;
          seen.add(name);
          // L'opinion la plus forte sur ce variant set, parmi tous les sites du prim.
          let selection: string | undefined;
          for (const other of sites) {
            for (const s of other.specs) selection ??= s.spec.variantSelections?.[name];
            if (selection !== undefined) break;
          }
          if (!selection) continue;
          const specs: PrimSite[] = site.specs.flatMap((s) => {
            const variant = s.spec.variantSets?.find((set) => set.name === name)?.variants.find((v) => v.name === selection);
            return variant ? [{ layer: s.layer, spec: variant.spec }] : [];
          });
          if (!specs.length) continue;
          const variant: Site = { arc: 'variant', layers: site.layers, path: `${site.path}{${name}=${selection}}`, specs, children: [], parent: site, depth: site.depth, map: site.map, own: true };
          site.children.push(variant);
          mine.add(variant);
          // Un variant peut écrire ses propres arcs : une reference, un inherit.
          this.expand(variant, depth);
          added = true;
        }
      }
      if (!added) break;
    }
  }

  /** Une copie de l'index d'un prim, pour le greffer sous un site par un arc. */
  private graft(target: Site, arc: ArcType, under: Site, depth: number): Site {
    const copies = new Map<Site, Site>();
    const copy = (site: Site, above?: Site): Site => {
      const out: Site = { ...site, children: [], parent: above };
      copies.set(site, out);
      out.children = site.children.map((c) => copy(c, out));
      return out;
    };
    const site = copy(target, under);
    for (const inner of copies.values()) if (inner.origin) inner.origin = copies.get(inner.origin);
    site.arc = arc;
    site.depth = depth;
    site.map = [target.path, under.path];
    under.children.push(site);
    return site;
  }

  /** Les arcs écrits sur les prim specs d'un site : chacun greffe l'index du prim qu'il vise. */
  private expand(site: Site, depth: number): void {
    for (const path of listOf(site.specs, (spec) => spec.inherits)) this.classArc(site, 'inherit', path.item, depth);
    for (const arc of ['reference', 'payload'] as const) {
      for (const { item, layer } of listOf(site.specs, (spec) => (arc === 'reference' ? spec.references : spec.payloads), (r) => `${r.asset}|${r.primPath}`)) {
        if (arc === 'payload' && !isLoadedPath(this.scene, pathOfRoot(site))) continue;
        const layers = item.asset ? this.stackOf(resolveAsset(item.asset, layer)) : site.layers;
        if (!layers) continue;
        const defaultPrim = layers.layers[0].layer.defaultPrimName;
        const path = item.primPath || (defaultPrim ? `/${defaultPrim}` : '');
        const target = path ? this.index(layers, path) : undefined;
        if (!target) continue;
        const grafted = this.graft(target, arc, site, depth);
        // Les classes dont héritent les prims du fichier référencé existent aussi dans le layer stack qui le référence.
        for (const inner of flatten(grafted)) {
          if ((inner.arc === 'inherit' || inner.arc === 'specialize') && inner !== grafted && inner.parent) this.imply(inner.parent, inner, depth);
        }
      }
    }
    for (const path of listOf(site.specs, (spec) => spec.specializes)) this.classArc(site, 'specialize', path.item, depth);
  }

  /** Un inherit ou un specialize : la classe visée, dans le layer stack du site, puis dans ceux qui mènent à lui. */
  private classArc(site: Site, arc: 'inherit' | 'specialize', path: string, depth: number): void {
    if (site.children.some((c) => c.arc === arc && c.layers === site.layers && c.path === path)) return;
    const target = this.index(site.layers, path);
    const empty: Site = { arc, layers: site.layers, path, specs: [], children: [], parent: site, depth, map: [path, site.path] };
    if (!target) site.children.push(empty);
    this.imply(site, target ? this.graft(target, arc, site, depth) : empty, depth);
  }

  /**
   * La classe d'un site atteint par un arc existe aussi dans le layer stack d'où part cet arc, au path que
   * l'arc lui donne : c'est là qu'un plan modifie tous les prims qui héritent de la classe d'un asset.
   */
  private imply(from: Site, origin: Site, depth: number): void {
    const { arc, path } = origin;
    let site = from;
    let mapped = path;
    // Le specialize que la remontée traverse : la class d'un prim de base reste avec lui, parmi les plus faibles.
    let through: Site | undefined;
    while (site.parent) {
      const [source, to] = site.map ?? ['', ''];
      if (source && (mapped === source || mapped.startsWith(source + '/'))) mapped = to + mapped.slice(source.length);
      const parent = site.parent;
      if (arc === 'inherit' && site.arc === 'specialize') through ??= site.origin ?? site;
      const same = parent.layers === from.layers && mapped === path;
      const base = through;
      const host = (base && parent.children.find((c) => c.arc === 'specialize' && c.layers === parent.layers && c.origin === base)) || parent;
      if (!same && !host.children.some((c) => c.arc === arc && c.layers === parent.layers && c.path === mapped)) {
        const target = this.index(parent.layers, mapped);
        const source = origin.origin ?? origin;
        if (target) this.graft(target, arc, host, depth).origin = source;
        // Un prim de base dont ce layer stack ne parle pas garde sa place : sa class peut s'y greffer.
        else if (arc === 'specialize') parent.children.push({ arc, layers: parent.layers, path: mapped, specs: [], children: [], parent, depth, map: [mapped, parent.path], origin: source });
      }
      site = parent;
    }
  }

  private compose(name: string, path: string, index: Site, depth: number, proxy = false): Prim {
    const sites = flatten(index);
    const stack: PrimSite[] = sites.flatMap((site) => site.specs.map((s) => (site.path === path ? s : { ...s, path: site.path })));
    const defined = stack.find((s) => s.spec.specifier !== 'over');
    const typed = stack.find((s) => s.spec.typeName);
    // `prepend apiSchemas` : les noms d'un site plus fort passent devant ceux des sites plus faibles.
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
    // Les enfants : les noms du site le plus faible d'abord, puis ceux que chaque site plus fort ajoute.
    const children: string[] = [];
    for (const s of [...stack].reverse()) for (const p of s.spec.children) if (!children.includes(p.name)) children.push(p.name);
    const withSpecs = sites.filter((site) => site.specs.length);
    // Le kind : une métadonnée, celle de l'opinion la plus forte.
    const kind = stack.find((s) => s.spec.kind)?.spec.kind;
    // Une instance : un prim instanceable qui porte lui-même un arc de composition. Ses descendants sont lus
    // dans un prototype, que partagent les instances faites des mêmes arcs.
    const instanceable = stack.find((s) => s.spec.instanceable !== undefined)?.spec.instanceable;
    const direct = sites.filter((site) => site !== index && (site.depth === depth || site.own));
    const instance = !proxy && instanceable === true && direct.length > 0;
    // Les variant sets du prim, et le variant que l'opinion la plus forte nomme pour chacun.
    const variantSetNames = listOf(stack, (spec) => spec.variantSetNames).map((entry) => entry.item);
    const variantSelections: Record<string, string> = {};
    for (const set of variantSetNames) {
      const chosen = stack.find((s) => s.spec.variantSelections?.[set])?.spec.variantSelections?.[set];
      if (chosen) variantSelections[set] = chosen;
    }
    return {
      name,
      path,
      typeName: typed?.spec.typeName ?? '',
      specifier: defined?.spec.specifier ?? 'over',
      apiSchemas,
      attributes,
      children: children.map((child) => this.compose(child, joinPath(path, child), this.child(index, child, depth + 1, proxy || instance), depth + 1, proxy || instance)),
      stack,
      ...(instanceable !== undefined ? { instanceable } : {}),
      ...(instance ? { instance, prototype: this.prototypeOf(sites.filter((site) => site !== index), variantSelections) } : {}),
      ...(proxy ? { instanceProxy: true } : {}),
      ...(variantSetNames.length ? { variantSetNames, variantSelections } : {}),
      ...(kind ? { kind } : {}),
      ...(withSpecs.length > 1 ? { arcs: withSpecs.map((site): ArcSite => ({ arc: site.arc, layer: site.layers.root, path: site.path })) } : {}),
    };
  }

  /** Le prototype d'une instance : deux instances faites des mêmes arcs et des mêmes variants partagent le même. */
  private prototypeOf(sites: Site[], variants: Record<string, string>): string {
    const key = JSON.stringify([sites.map((site) => [site.arc, site.layers.root, site.path]), Object.entries(variants).sort()]);
    if (!this.prototypes.has(key)) this.prototypes.set(key, `/__Prototype_${this.prototypes.size + 1}`);
    return this.prototypes.get(key)!;
  }

  /** Les prims placés sous le root : les noms du layer le plus faible d'abord. */
  rootPrims(): Prim[] {
    const names: string[] = [];
    for (const l of [...this.rootStack.layers].reverse()) for (const p of l.layer.rootPrims) if (!names.includes(p.name)) names.push(p.name);
    return names.flatMap((name) => {
      const index = this.index(this.rootStack, `/${name}`);
      return index ? [this.compose(name, `/${name}`, index, 1)] : [];
    });
  }
}

/** Le path du prim composé qu'un site sert : celui de la racine de son arbre. */
function pathOfRoot(site: Site): string {
  let top = site;
  while (top.parent) top = top.parent;
  return top.path;
}

/**
 * Les éléments d'une liste (`prepend references = …`) composée sur les prim specs d'un site : ceux du layer
 * le plus fort d'abord, sans doublon, chacun avec le layer qui l'écrit.
 */
function listOf<T>(specs: PrimSite[], read: (spec: Prim) => T[] | undefined, key: (item: T) => string = String): { item: T; layer: string }[] {
  const out: { item: T; layer: string }[] = [];
  const seen = new Set<string>();
  for (const s of specs) {
    for (const item of read(s.spec) ?? []) {
      if (seen.has(key(item))) continue;
      seen.add(key(item));
      out.push({ item, layer: s.layer });
    }
  }
  return out;
}

/**
 * Les sites d'un index, du plus fort au plus faible (LIVRPS) : le site lui-même, puis ses arcs par genre ;
 * à genre égal, l'arc écrit le plus bas dans la hiérarchie d'abord. Les specializes passent après tout le reste.
 */
function flatten(root: Site): Site[] {
  const out: Site[] = [];
  // Les specializes dans l'ordre où le parcours les croise. La classe d'un asset reprise dans un layer stack
  // plus proche du prim passe juste avant l'arc d'où elle vient, la plus proche du prim d'abord.
  const last: { site: Site; level: number }[] = [];
  const visit = (site: Site, into: Site[], level: number) => {
    into.push(site);
    const children = site.children.map((c, k) => ({ c, k })).sort((a, b) => ARC_RANK[a.c.arc] - ARC_RANK[b.c.arc] || b.c.depth - a.c.depth || a.k - b.k);
    for (const { c } of children) {
      if (c.arc === 'specialize') last.push({ site: c, level });
      else visit(c, into, level + 1);
    }
  };
  visit(root, out, 0);
  const tail: Site[] = [];
  const done = new Set<Site>();
  // `last` grandit pendant la boucle : un specialize peut en porter d'autres.
  for (let k = 0; k < last.length; k++) {
    const entry = last[k];
    // Une classe reprise est rendue avec l'arc d'où elle vient.
    if (done.has(entry.site) || (entry.site.origin && last.some((e) => e.site === entry.site.origin))) continue;
    const implied = last.filter((e) => e.site.origin === entry.site && !done.has(e.site)).sort((a, b) => a.level - b.level);
    for (const e of [...implied, entry]) {
      done.add(e.site);
      visit(e.site, tail, e.level + 1);
    }
  }
  return [...out, ...tail];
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
  stage.renderSettingsPrimPath = root.renderSettingsPrimPath;
  stage.startTimeCode = root.startTimeCode;
  stage.endTimeCode = root.endTimeCode;
  stage.timeCodesPerSecond = root.timeCodesPerSecond;
  stage.framesPerSecond = root.framesPerSecond;
  stage.subLayers = [...root.subLayers];
  stage.scene = scene;
  stage.rootPrims.push(...new Composer(scene).rootPrims());
  return stage;
}

/** Un path est chargé tant qu'aucun path déchargé n'est le sien ou celui d'un de ses ancêtres. */
function isLoadedPath(scene: Scene, path: string): boolean {
  return !(scene.unloaded ?? []).some((u) => path === u || path.startsWith(`${u}/`));
}

/** Comme `stage.FindLoadable()` : les paths des prims qui portent un payload, chargé ou non. */
export function findLoadable(stage: Stage): string[] {
  return stage.traverseAll().filter((prim) => prim.stack?.some((s) => s.spec.payloads?.length)).map((prim) => prim.path);
}

/** Comme `prim.IsLoaded()` : faux pour un prim dont le payload, ou celui d'un ancêtre, n'est pas chargé. */
export function isLoaded(stage: Stage, path: string): boolean {
  return !stage.scene || isLoadedPath(stage.scene, path);
}

/**
 * Comme `stage.Load(path)` et `stage.Unload(path)` : charge ou décharge les payloads de ce prim et de ses
 * descendants, puis rend le stage recomposé. Rien n'est écrit dans un layer : c'est un état du stage.
 */
export function setLoaded(stage: Stage, path: string, loaded: boolean): Stage {
  const scene = stage.scene!;
  const inside = (other: string) => other === path || other.startsWith(`${path}/`) || path === '/';
  const kept = (scene.unloaded ?? []).filter((u) => !inside(u));
  // Pour décharger, la liste des payloads se lit sur le stage tout chargé : un payload peut en cacher un autre.
  const all = loaded ? [] : findLoadable(composeStage({ ...scene, unloaded: [] })).filter(inside);
  scene.unloaded = [...kept, ...all];
  return composeStage(scene);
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
  // pxr refuse d'écrire sur un instance proxy : ses opinions locales ne seraient pas lues.
  if (prim.instanceProxy) throw new Error(`Cannot create property spec at path <${prim.path}>; authoring to an instance proxy is not allowed.`);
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

/**
 * Comme `prim.GetVariantSet(set).SetVariantSelection(name)` sur un stage : le choix s'écrit sur le prim spec
 * de ce prim dans l'edit target. `null` l'efface (`ClearVariantSelection`).
 */
export function editVariantSelection(scene: Scene, path: string, set: string, name: string | null): void {
  const { layer } = editLayer(scene);
  const spec = name === null ? layer.getPrimAtPath(path) : layer.overridePrim(path);
  if (spec) setVariantSelection(spec, set, name);
}

/** Écrit `instanceable` sur un prim dans l'edit target, comme `prim.SetInstanceable(on)` ; `null` efface cette opinion. */
export function editInstanceable(scene: Scene, path: string, on: boolean | null): void {
  const { layer } = editLayer(scene);
  const spec = on === null ? layer.getPrimAtPath(path) : layer.overridePrim(path);
  if (!spec) return;
  if (on === null) delete spec.instanceable;
  else spec.instanceable = on;
}

/**
 * Écrit le binding d'un prim dans l'edit target : un path de material, comme
 * `UsdShade.MaterialBindingAPI.Apply(prim).Bind(material)` ; `null`, comme `UnbindDirectBinding()`.
 */
export function editBinding(scene: Scene, path: string, material: string | null): void {
  const spec = editLayer(scene).layer.overridePrim(path);
  if (material === null) unbind(spec);
  else bind(spec, material);
}

/**
 * Retire un path de ce qu'une lampe éclaire, dans l'edit target, comme
 * `UsdLux.LightAPI(light).GetLightLinkCollectionAPI().ExcludePath(path)`.
 */
export function editLightLink(scene: Scene, light: string, path: string): void {
  excludePath(editLayer(scene).layer.overridePrim(light), LIGHT_LINK, path);
}

/** Écrit le kind d'un prim dans l'edit target, comme `Usd.ModelAPI(prim).SetKind(kind)` ; `null` efface cette opinion. */
export function editKind(scene: Scene, path: string, kind: string | null): void {
  const { layer } = editLayer(scene);
  const spec = kind === null ? layer.getPrimAtPath(path) : layer.overridePrim(path);
  if (!spec) return;
  if (kind === null) delete spec.kind;
  else spec.kind = kind;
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
  // Un layer ne porte que des données : ses prim specs se copient en profondeur, arcs compris.
  const clonePrim = (p: Prim): Prim => structuredClone(p);
  copy.defaultPrimName = layer.defaultPrimName;
  copy.renderSettingsPrimPath = layer.renderSettingsPrimPath;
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

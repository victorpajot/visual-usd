import { addReference } from '../../engine/arcs';
import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { Stage, type Prim } from '../../engine/stage';
import { exportPrimToString, exportToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import { addXformOp } from '../../engine/xform';
import type { LayerRow } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as sessionLesson } from '../10-session';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/11_references.py?raw';

export const BARREL_FILE = 'assets/barrel.usda';
export const BARREL1 = '/Set/Props/Barrel1';
export const BARREL2 = '/Set/Props/Barrel2';
export const BODY1 = `${BARREL1}/Body`;
export const BODY2 = `${BARREL2}/Body`;
const COLOR = 'primvars:displayColor';

/** Le stage que le script ouvre : le plan tel que la leçon 10 l'a laissé. */
export function startStage(): Stage {
  return endStage(sessionLesson);
}

/**
 * assets/barrel.usda : un Xform et son Cylinder. `defaultPrim` : le nom de son default prim, ou vide.
 * `keg` ajoute un second prim sous le root, pour le cas pratique qui change de default prim.
 */
export function barrelLayer(defaultPrim = 'Barrel', keg = false): Stage {
  const asset = Stage.createInMemory();
  asset.definePrim('/Barrel', 'Xform');
  const body = asset.definePrim('/Barrel/Body', 'Cylinder');
  setAttribute(body, 'axis', 'Y');
  setAttribute(body, 'height', 2);
  setAttribute(body, 'radius', 0.75);
  createAttribute(body, COLOR, 'color3f[]');
  setAttribute(body, COLOR, [[0.5, 0.25, 0]]);
  if (keg) {
    const small = asset.definePrim('/Keg', 'Cylinder');
    setAttribute(small, 'axis', 'Y');
    setAttribute(small, 'height', 1);
    setAttribute(small, 'radius', 0.5);
  }
  asset.defaultPrimName = defaultPrim;
  return asset;
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, Barrel1 référence barrel.usda ;
 * 2, Barrel1 est placé ; 3, Barrel2 référence le même fichier, par le path du prim ; 4, Barrel2 devient vert.
 */
export function buildScene(steps = 4, asset: Stage = barrelLayer()): Scene {
  const scene = sceneOf(startStage());
  scene.files[BARREL_FILE] = asset;
  const root = scene.files[ROOT_LAYER];
  if (steps >= 1) addReference(root.definePrim(BARREL1), BARREL_FILE);
  if (steps >= 2) addXformOp(root.getPrimAtPath(BARREL1)!, 'translate', [-3, 1, 0]);
  if (steps >= 3) {
    const second = root.definePrim(BARREL2);
    addReference(second, BARREL_FILE, '/Barrel');
    addXformOp(second, 'translate', [-5, 1, 0]);
  }
  if (steps >= 4) {
    const body = root.overridePrim(BODY2);
    createAttribute(body, COLOR, 'color3f[]');
    setAttribute(body, COLOR, [[0, 0.5, 0]]);
  }
  return scene;
}

export function buildStage(steps = 4, asset?: Stage): Stage {
  return composeStage(buildScene(steps, asset));
}

/** Le nom d'un layer comme `layer.GetDisplayName()` : son fichier, sans son dossier. */
const displayName = (layer: string) => layer.split('/').pop()!;
const read = (stage: Stage, path: string, name: string) => {
  const view = getAttribute(stage.getPrimAtPath(path)!, name)!;
  return pythonText(view.typeName, view.value);
};
/** Les opinions d'un attribut, du site le plus fort au plus faible : de quoi dessiner la pile. */
const opinionRows = (prim: Prim, name: string, notes: Record<string, string>): LayerRow[] => {
  const attribute = prim.attributes.find((a) => a.name === name)!;
  return attribute.stack!.map((s) => ({ name: s.layer.split('/').pop()!, note: notes[s.layer], opinion: s.spec.value, wins: s.layer === attribute.valueLayer }));
};
/** Les premières lignes d'un fichier : ses métadonnées, jusqu'à la parenthèse fermante. */
const header = (text: string) => (text.includes('\n)\n') ? text.slice(0, text.indexOf('\n)\n') + 2) : '#usda 1.0');
const specText = (stage: Stage, path: string) => exportPrimToString(stage.scene!.files[ROOT_LAYER].getPrimAtPath(path)!);
const BOUNDS: [number, number, number, number] = [-8.5, -1, 1.5, 4];

export const lesson: LessonModule = {
  id: 'references',
  order: 11,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : le type et les enfants de Barrel1, ses prim specs, les deux couleurs.
  results: (stage) => {
    const first = stage.getPrimAtPath(BARREL1)!;
    const color = stage.getPrimAtPath(BODY2)!.attributes.find((a) => a.name === COLOR)!;
    return [
      first.typeName,
      first.children.map((c) => c.path),
      first.stack!.map((s) => [displayName(s.layer), s.path ?? first.path]),
      getAttribute(stage.getPrimAtPath(BODY1)!, COLOR)!.value,
      getAttribute(stage.getPrimAtPath(BODY2)!, COLOR)!.value,
      color.stack!.map((s) => displayName(s.layer)),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  focusPrim: BODY2,
  controls: { defaultPrim: 'Barrel' },
  ideaFigures: ['graft', 'renamed', 'defaultPrim', 'localWins'],
  ideaCaptures: [
    {
      src: '/captures/references-composition.png',
      width: 860,
      height: 198,
      caption: {
        fr: 'Dans usdview, Barrel1 est sélectionné. L\'onglet Composition liste les layers et les arcs : `shot.usda`, ses sublayers, puis `barrel.usda`, atteint par une reference.',
        en: 'In usdview, Barrel1 is selected. The Composition tab lists the layers and the arcs: `shot.usda`, its sublayers, then `barrel.usda`, reached by a reference.',
      },
    },
    null,
    null,
    null,
  ],
  figures: {
    graft: () => {
      const stage = buildStage(1);
      return [
        { kind: 'usda', file: ROOT_LAYER, text: specText(stage, BARREL1), mark: 'references' },
        { kind: 'tree', stage, highlight: [BARREL1, BODY1] },
      ];
    },
    renamed: ({ t }) => [
      {
        kind: 'rows',
        title: t('Dans {{ciel:barrel.usda}}, puis sur le {{turquoise:stage}}', 'In {{ciel:barrel.usda}}, then on the {{turquoise:stage}}'),
        rows: [
          { left: '{{vert:/Barrel}}', right: `{{vert:${BARREL1}}}` },
          { left: '{{vert:/Barrel/Body}}', right: `{{vert:${BODY1}}}` },
        ],
      },
    ],
    defaultPrim: ({ t }) => [
      { kind: 'usda', file: BARREL_FILE, text: header(exportToString(barrelLayer())) + '\n…', mark: 'defaultPrim' },
      {
        kind: 'rows',
        title: t('La reference, et le prim qu\'elle vise', 'The reference, and the prim it targets'),
        rows: [
          { left: `@${BARREL_FILE}@`, right: '{{vert:/Barrel}}', tag: 'default prim', tone: 'vert' },
          { left: `@${BARREL_FILE}@\u200b</Barrel>`, right: '{{vert:/Barrel}}', tag: t('path écrit', 'written path'), tone: 'vert' },
        ],
      },
    ],
    localWins: ({ t }) => {
      const stage = buildStage();
      return [
        {
          kind: 'layers',
          title: t('Barrel2/Body · {{orange:primvars:displayColor}}', 'Barrel2/Body · {{orange:primvars:displayColor}}'),
          layers: opinionRows(stage.getPrimAtPath(BODY2)!, COLOR, { [ROOT_LAYER]: t('le plan', 'the shot'), [BARREL_FILE]: t('le fichier référencé', 'the referenced file') }),
          result: `primvars:displayColor → ${read(stage, BODY2, COLOR)}`,
        },
      ];
    },
  },
  worked: {
    assetFile: ({ t }) => {
      const asset = barrelLayer();
      return [
        {
          name: t('Un fichier pour l\'asset', 'A file for the asset'),
          value: `asset = Usd.Stage.CreateNew(\u200b"${BARREL_FILE}")\n\nUsdGeom.Xform.Define(asset, {{vert:"/Barrel"}})\n\nUsdGeom.Cylinder.Define(asset, {{vert:"/Barrel/Body"}})`,
          note: t('Un Xform, et un Cylinder sous lui. Le plan ne le connaît pas encore.', 'An Xform, and a Cylinder under it. The shot does not know it yet.'),
          blocks: [{ kind: 'tree', stage: asset }],
        },
        {
          name: t('Son default prim', 'Its default prim'),
          value: 'asset.SetDefaultPrim(tonneau.GetPrim())',
          note: t('Une métadonnée du layer : le prim que ce fichier propose à qui le référence.', 'A metadata of the layer: the prim this file offers to whoever references it.'),
          blocks: [{ kind: 'usda', file: BARREL_FILE, text: header(exportToString(asset)) + '\n\ndef Xform "Barrel"\n…', mark: 'defaultPrim' }],
        },
      ];
    },
    oneReference: ({ t }) => {
      const stage = buildStage(1);
      const first = stage.getPrimAtPath(BARREL1)!;
      return [
        {
          name: t('Une reference sur un prim du plan', 'A reference on a prim of the shot'),
          value: `tonneau_1 = stage.DefinePrim({{vert:"${BARREL1}"}})\n\ntonneau_1.GetReferences().\u200bAddReference("${BARREL_FILE}")`,
          note: t('shot.usda n\'écrit qu\'une ligne : le nom du fichier.', 'shot.usda writes a single line: the name of the file.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: specText(stage, BARREL1), mark: 'references' }],
        },
        {
          name: t('Ce que le prim reçoit', 'What the prim receives'),
          value: `tonneau_1.GetTypeName() → {{violet:${first.typeName}}}\n\n[str(enfant.GetPath()) for enfant in tonneau_1.GetChildren()]\n\n→ {{vert:${first.children.map((c) => c.path).join(', ')}}}`,
          note: t('Le type et l\'enfant viennent de l\'asset. Son `/Barrel/Body` se lit ici sous Barrel1.', 'The type and the child come from the asset. Its `/Barrel/Body` reads here under Barrel1.'),
          blocks: [{ kind: 'tree', stage, highlight: [BARREL1, BODY1] }],
        },
        {
          name: t('Les prim specs de Barrel1', 'The prim specs of Barrel1'),
          value: `[[spec.layer.GetDisplayName(), str(spec.path)] for spec in tonneau_1.GetPrimStack()]`,
          note: t('Deux prim specs : celui du plan, plus fort, puis celui de l\'asset.', 'Two prim specs: the one of the shot, stronger, then the one of the asset.'),
          blocks: [
            {
              kind: 'rows',
              rows: first.stack!.map((s, k) => ({ left: `{{ciel:${displayName(s.layer)}}}`, right: `{{vert:${s.path ?? first.path}}}`, tag: k === 0 ? t('local', 'local') : 'reference', tone: 'ciel' as const })),
            },
          ],
        },
      ];
    },
    defaultPrimCase: ({ t, ui }) => {
      const name = String(ui.defaultPrim);
      const asset = barrelLayer(name, true);
      const stage = buildStage(1, asset);
      const first = stage.getPrimAtPath(BARREL1)!;
      const call = name ? `asset.SetDefaultPrim(\u200basset.GetPrimAtPath({{vert:"/${name}"}}))` : 'asset.ClearDefaultPrim()';
      const notes: Record<string, string> = {
        Barrel: t('La reference apporte Barrel : un Xform et son enfant.', 'The reference brings Barrel: an Xform and its child.'),
        Keg: t('La même reference apporte maintenant Keg : un Cylinder, sans enfant. shot.usda n\'a pas changé.', 'The same reference now brings Keg: a Cylinder, with no child. shot.usda did not change.'),
        '': t('Sans default prim, la reference n\'apporte rien : Barrel1 reste un prim vide, et USD affiche « Unresolved reference prim path ».', 'With no default prim, the reference brings nothing: Barrel1 stays an empty prim, and USD prints “Unresolved reference prim path”.'),
      };
      return [
        {
          name: t('Le default prim de barrel.usda', 'The default prim of barrel.usda'),
          value: call,
          note: t('Le fichier a deux prims sous son root. Sa métadonnée en nomme un, ou aucun.', 'The file has two prims under its root. Its metadata names one, or none.'),
          blocks: [
            {
              kind: 'choice',
              id: 'defaultPrim',
              label: 'defaultPrim',
              options: [
                { value: 'Barrel', label: '"Barrel"' },
                { value: 'Keg', label: '"Keg"' },
                { value: '', label: t('aucun', 'none') },
              ],
            },
            { kind: 'usda', file: BARREL_FILE, text: header(exportToString(asset)), mark: 'defaultPrim' },
            { kind: 'tree', stage: asset, highlight: name ? `/${name}` : undefined },
          ],
        },
        {
          name: t('Ce que la reference apporte à Barrel1', 'What the reference brings to Barrel1'),
          value: `tonneau_1.GetTypeName() → {{violet:${first.typeName ? first.typeName : '""'}}}\n\nlen(tonneau_1.GetChildren()) → ${first.children.length}`,
          note: notes[name],
          blocks: [{ kind: 'tree', stage, highlight: [BARREL1, ...first.children.map((c) => c.path)] }],
        },
      ];
    },
    twoBarrels: ({ t }) => {
      const stage = buildStage();
      return [
        {
          name: t('Le même fichier, une seconde fois', 'The same file, a second time'),
          value: `tonneau_2.GetReferences().\u200bAddReference("${BARREL_FILE}", {{vert:"/Barrel"}})`,
          note: t('Le path du prim visé est écrit : cette reference ne dépend pas du default prim.', 'The path of the target prim is written: this reference does not depend on the default prim.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: specText(stage, BARREL2), mark: 'references' }],
        },
        {
          name: t('Une opinion du plan sur Barrel2', 'An opinion of the shot about Barrel2'),
          value: `couleur_2.Set({{rose:[(0, 0.5, 0)]}})\n\ncouleur_1.Get() → {{rose:${read(stage, BODY1, COLOR)}}}\n\ncouleur_2.Get() → {{rose:${read(stage, BODY2, COLOR)}}}`,
          note: t('L\'opinion du plan gagne pour Barrel2. Le fichier de l\'asset n\'a pas changé : Barrel1 garde sa couleur.', 'The opinion of the shot wins for Barrel2. The file of the asset did not change: Barrel1 keeps its colour.'),
          blocks: [
            { kind: 'layers', layers: opinionRows(stage.getPrimAtPath(BODY2)!, COLOR, { [ROOT_LAYER]: t('le plan', 'the shot'), [BARREL_FILE]: t('le fichier référencé', 'the referenced file') }) },
            { kind: 'sketch', stage, mark: [BODY2], bounds: BOUNDS },
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/11_references.py' },
  lexicon: ['reference', 'defaultPrim', 'asset', 'primSpec', 'opinion'],
  reference: { label: 'References (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-references' },
  texts: {
    fr: {
      title: 'References',
      ideas: [
        "**Une {{terme:reference}} greffe un {{or:prim}} d'un autre fichier sur un prim du {{turquoise:stage}}.**\n\nSon type, ses attributs et ses descendants arrivent sous le prim qui porte la reference. Le fichier n'est pas copié : le stage le relit à chaque ouverture.",
        "**Le prim référencé prend le nom et la place du prim qui le référence.**\n\nSes descendants suivent : leurs {{vert:paths}} se lisent sous ce prim.",
        "**Sans path de prim, une reference vise le {{terme:default prim}} du fichier.**\n\nC'est une métadonnée du {{ciel:layer}}, qui nomme un prim placé sous son root. Sans elle, la reference n'apporte rien.",
        "**Une opinion du plan gagne sur celle du fichier référencé.**\n\nLe fichier reste intact. Chaque prim qui le référence part des mêmes valeurs, puis porte ses propres opinions.",
      ],
      cases: [
        { title: 'L\'asset', text: 'Un tonneau, rangé dans son propre fichier.', worked: 'assetFile' },
        { title: 'Une reference', text: 'Barrel1, un prim vide du plan, référence ce fichier.', worked: 'oneReference' },
        { title: 'Le default prim', text: 'Ici, `barrel.usda` contient un second prim sous son root : Keg. Change son default prim.', worked: 'defaultPrimCase' },
        { title: 'Deux tonneaux, un fichier', text: 'Barrel2 référence le même fichier, puis change de couleur.', worked: 'twoBarrels' },
      ],
      code:
        "`prim.GetReferences()` rend l'objet qui gère la liste de {{terme:reference}} du {{or:prim}}. `AddReference(fichier)` en ajoute une vers le {{terme:default prim}} du fichier ; `AddReference(fichier, path)` vise le prim de ce path.\n\nLe nom du fichier se lit depuis le dossier du layer qui l'écrit : `assets/barrel.usda` est cherché à côté de `shot.usda`.\n\n`stage.SetDefaultPrim(prim)` écrit le default prim dans le root layer du stage. `prim.GetPrimStack()` rend les prim specs qui composent le prim, du plus fort au plus faible : ici celui du plan, puis celui de l'asset.",
      render:
        "Barrel2 et son Body sont choisis : le cadre « Dans les layers » montre l'`over` du plan, puis le `def` de `assets/barrel.usda`. Touche `Clear()` sur la couleur : l'opinion du plan disparaît, celle de l'asset revient. Change `radius` : le plan écrit une opinion de plus, l'asset ne bouge pas.",
      backstage:
        "Chaque fichier a son onglet. Dans `assets/barrel.usda`, change `radius` : les deux tonneaux changent. Dans `shot.usda`, retire `</Barrel>` de la reference de Barrel2, puis efface la ligne `defaultPrim` de l'asset : les deux tonneaux se vident.",
      params: {},
    },
    en: {
      title: 'References',
      ideas: [
        '**A {{terme:reference}} grafts a {{or:prim}} from another file onto a prim of the {{turquoise:stage}}.**\n\nIts type, its attributes and its descendants arrive under the prim that holds the reference. The file is not copied: the stage reads it again each time it opens.',
        '**The referenced prim takes the name and the place of the prim that references it.**\n\nIts descendants follow: their {{vert:paths}} read under that prim.',
        '**With no prim path, a reference targets the {{terme:default prim}} of the file.**\n\nIt is a metadata of the {{ciel:layer}}, naming a prim placed under its root. Without it, the reference brings nothing.',
        '**An opinion of the shot wins over the one of the referenced file.**\n\nThe file stays intact. Each prim that references it starts from the same values, then holds its own opinions.',
      ],
      cases: [
        { title: 'The asset', text: 'A barrel, stored in its own file.', worked: 'assetFile' },
        { title: 'A reference', text: 'Barrel1, an empty prim of the shot, references that file.', worked: 'oneReference' },
        { title: 'The default prim', text: 'Here, `barrel.usda` holds a second prim under its root: Keg. Change its default prim.', worked: 'defaultPrimCase' },
        { title: 'Two barrels, one file', text: 'Barrel2 references the same file, then changes colour.', worked: 'twoBarrels' },
      ],
      code:
        '`prim.GetReferences()` returns the object that manages the {{terme:reference}} list of the {{or:prim}}. `AddReference(file)` adds one to the {{terme:default prim}} of the file; `AddReference(file, path)` targets the prim of that path.\n\nThe file name is read from the folder of the layer that writes it: `assets/barrel.usda` is looked up next to `shot.usda`.\n\n`stage.SetDefaultPrim(prim)` writes the default prim in the root layer of the stage. `prim.GetPrimStack()` returns the prim specs that compose the prim, from strongest to weakest: here the one of the shot, then the one of the asset.',
      render:
        'Barrel2 and its Body are selected: the “In the layers” frame shows the `over` of the shot, then the `def` of `assets/barrel.usda`. Tap `Clear()` on the colour: the opinion of the shot goes away, the one of the asset comes back. Change `radius`: the shot writes one more opinion, the asset does not move.',
      backstage:
        'Each file has its tab. In `assets/barrel.usda`, change `radius`: both barrels change. In `shot.usda`, remove `</Barrel>` from the reference of Barrel2, then delete the `defaultPrim` line of the asset: both barrels become empty.',
      params: {},
    },
  },
};

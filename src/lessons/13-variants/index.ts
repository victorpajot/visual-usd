import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { Stage, type Prim } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import { addVariant, addVariantSet, getVariantNames, getVariantSelection, getVariantSetNames, setVariantSelection, variantChild } from '../../engine/variants';
import type { LayerRow } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as payloadsLesson, TREE1, TREE_FILE } from '../12-payloads';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/13_variants.py?raw';

const CROWN1 = `${TREE1}/Crown`;
const COLOR = 'primvars:displayColor';
const SET = 'season';
const COLORS: Record<string, [number, number, number]> = { summer: [0, 0.5, 0], autumn: [1, 0.5, 0] };

/** Le stage que le script ouvre : le plan tel que la leçon 12 l'a laissé. */
export function startStage(): Stage {
  return endStage(payloadsLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, le variant set et ses deux variants,
 * vides ; 2, la couleur du feuillage quitte le prim et rejoint chaque variant ; 3, l'asset choisit summer ;
 * 4, le plan choisit `selection` pour Tree1 (chaîne vide : il ne choisit rien).
 * `local` : le plan écrit en plus une couleur sur le feuillage de Tree1.
 */
export function buildScene(steps = 4, selection = 'autumn', local = false): Scene {
  const scene = sceneOf(startStage());
  const tree = scene.files[TREE_FILE].getPrimAtPath('/Tree')!;
  const crown = scene.files[TREE_FILE].getPrimAtPath('/Tree/Crown')!;
  if (steps >= 1) {
    addVariantSet(tree, SET);
    addVariant(tree, SET, 'summer');
    addVariant(tree, SET, 'autumn');
  }
  if (steps >= 2) {
    crown.attributes = crown.attributes.filter((a) => a.name !== COLOR);
    for (const name of ['summer', 'autumn']) {
      const over = variantChild(addVariant(tree, SET, name), 'Crown');
      createAttribute(over, COLOR, 'color3f[]');
      setAttribute(over, COLOR, [COLORS[name]]);
    }
  }
  if (steps >= 3) setVariantSelection(tree, SET, 'summer');
  if (steps >= 4 && selection) setVariantSelection(scene.files[ROOT_LAYER].getPrimAtPath(TREE1)!, SET, selection);
  if (local) {
    const over = scene.files[ROOT_LAYER].overridePrim(CROWN1);
    createAttribute(over, COLOR, 'color3f[]');
    setAttribute(over, COLOR, [[1, 0, 0]]);
  }
  return scene;
}

export function buildStage(steps = 4, selection = 'autumn', local = false): Stage {
  return composeStage(buildScene(steps, selection, local));
}

const read = (stage: Stage, path: string, name: string) => {
  const view = getAttribute(stage.getPrimAtPath(path)!, name);
  return view ? pythonText(view.typeName, view.value) : 'None';
};
const treeSpec = (stage: Stage) => exportPrimToString(stage.scene!.files[TREE_FILE].getPrimAtPath('/Tree')!);
const shotSpec = (stage: Stage) => exportPrimToString(stage.scene!.files[ROOT_LAYER].getPrimAtPath(TREE1)!);
/** Les opinions sur le choix du variant, du layer le plus fort au plus faible. */
const selectionRows = (prim: Prim, notes: Record<string, string>): LayerRow[] => {
  // Un prim spec par fichier : celui que le layer écrit sur le prim, pas celui du variant retenu.
  const rows = prim.stack!.filter((s) => s.layer in notes && !(s.path ?? '').includes('{'));
  const winner = rows.find((s) => s.spec.variantSelections?.[SET]);
  return rows.map((s) => ({
    name: s.layer.split('/').pop()!,
    note: notes[s.layer],
    opinion: s.spec.variantSelections?.[SET] ? `${SET} = "${s.spec.variantSelections[SET]}"` : undefined,
    wins: s === winner,
  }));
};
/** Les opinions sur la couleur du feuillage : chaque prim spec qui en écrit une, et d'où il vient. */
const colorRows = (prim: Prim, t: (fr: string, en: string) => string): LayerRow[] => {
  const attribute = prim.attributes.find((a) => a.name === COLOR);
  const written = prim.stack!.filter((s) => s.spec.attributes.some((a) => a.name === COLOR && a.value !== undefined));
  return written.map((s, k) => ({
    name: s.layer.split('/').pop()!,
    note: (s.path ?? prim.path).includes('{') ? t(`dans le variant ${/=(\w+)\}/.exec(s.path!)![1]}`, `in the variant ${/=(\w+)\}/.exec(s.path!)![1]}`) : t('sur le prim', 'on the prim'),
    opinion: s.spec.attributes.find((a) => a.name === COLOR)!.value,
    wins: k === 0 && !!attribute,
  }));
};
const BOUNDS: [number, number, number, number] = [-8.5, -1, 10, 4.5];

export const lesson: LessonModule = {
  id: 'variants',
  order: 13,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : Tree1 avant le choix du plan, après, puis les prim specs du feuillage.
  results: (stage) => {
    const before = composeStage(buildScene(3));
    const tree = before.getPrimAtPath(TREE1)!;
    const crown = stage.getPrimAtPath(CROWN1)!;
    return [
      [getVariantSetNames(tree), getVariantNames(tree, SET), getVariantSelection(tree, SET), getAttribute(before.getPrimAtPath(CROWN1)!, COLOR)!.value],
      [getVariantSelection(stage.getPrimAtPath(TREE1)!, SET), getAttribute(crown, COLOR)!.value],
      crown.stack!.map((s) => s.path ?? crown.path),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showVariants: true,
  focusPrim: TREE1,
  controls: { season: 'autumn' },
  ideaFigures: ['versions', 'oneVariant', 'selectionOpinion', 'localBeats'],
  ideaCaptures: [
    null,
    {
      src: '/captures/variants-selection.png',
      width: 860,
      height: 234,
      caption: {
        fr: 'Dans usdview, Tree1 est sélectionné. L\'onglet Meta Data montre le variant set `season` dans une liste déroulante : le variant retenu, et ceux qu\'on peut choisir.',
        en: 'In usdview, Tree1 is selected. The Meta Data tab shows the variant set `season` in a drop-down list: the selected variant, and those that can be chosen.',
      },
    },
    null,
    null,
  ],
  figures: {
    versions: () => [{ kind: 'usda', file: TREE_FILE, text: treeSpec(buildStage(3)), mark: 'variantSet "season"' }],
    oneVariant: ({ t }) => {
      const stage = buildStage();
      const chosen = getVariantSelection(stage.getPrimAtPath(TREE1)!, SET);
      return [
        {
          kind: 'rows',
          title: t('Les variants de {{or:Tree1}}, et la couleur du feuillage', 'The variants of {{or:Tree1}}, and the colour of the crown'),
          rows: getVariantNames(stage.getPrimAtPath(TREE1)!, SET).map((name) => ({
            left: `"${name}"`,
            right: `{{rose:${pythonText('color3f[]', [COLORS[name]])}}}`,
            tag: name === chosen ? 'variant selection' : undefined,
            tone: 'turquoise' as const,
            on: name === chosen,
            dim: name !== chosen,
          })),
        },
        { kind: 'sketch', stage, mark: [CROWN1], bounds: BOUNDS },
      ];
    },
    selectionOpinion: ({ t }) => {
      const stage = buildStage();
      return [
        {
          kind: 'layers',
          title: t('Tree1 · le choix du variant', 'Tree1 · the variant choice'),
          layers: selectionRows(stage.getPrimAtPath(TREE1)!, { [ROOT_LAYER]: t('le plan', 'the shot'), [TREE_FILE]: t('l\'asset', 'the asset') }),
          result: `${SET} → "${getVariantSelection(stage.getPrimAtPath(TREE1)!, SET)}"`,
        },
      ];
    },
    localBeats: ({ t }) => {
      const stage = buildStage(4, 'autumn', true);
      return [
        {
          kind: 'layers',
          title: t('Tree1/Crown · {{orange:primvars:displayColor}}', 'Tree1/Crown · {{orange:primvars:displayColor}}'),
          layers: colorRows(stage.getPrimAtPath(CROWN1)!, t),
          result: `primvars:displayColor → ${read(stage, CROWN1, COLOR)}`,
        },
      ];
    },
  },
  worked: {
    inAsset: ({ t }) => [
      {
        name: t('Un variant set sur Tree', 'A variant set on Tree'),
        value: 'saisons = arbre.GetVariantSets()\u200b.AddVariantSet("season")\n\nsaisons.AddVariant("summer")\n\nsaisons.AddVariant("autumn")',
        note: t('Un nom, et deux variants encore vides. Le fichier les range par ordre alphabétique.', 'A name, and two variants still empty. The file sorts them alphabetically.'),
        blocks: [{ kind: 'usda', file: TREE_FILE, text: treeSpec(buildStage(1)), mark: 'variantSet' }],
      },
      {
        name: t('Écrire dans un variant', 'Writing in a variant'),
        value: 'saisons.SetVariantSelection("autumn")\n\nwith saisons.GetVariantEditContext():\n\n    UsdGeom.Gprim(feuillage)\u200b.CreateDisplayColorAttr(\u200b{{rose:[(1, 0.5, 0)]}})',
        note: t('Dans le bloc `with`, l\'opinion s\'écrit dans le variant choisi, sur un `over` du feuillage.', 'Inside the `with` block, the opinion is written in the selected variant, on an `over` of the crown.'),
        blocks: [{ kind: 'usda', file: TREE_FILE, text: treeSpec(buildStage(2)), mark: 'primvars:displayColor' }],
      },
      {
        name: t('Le choix de l\'asset', 'The choice of the asset'),
        value: 'saisons.SetVariantSelection("summer")',
        note: t('La variant selection s\'écrit parmi les métadonnées du prim : c\'est le variant d\'un plan qui ne choisit rien.', 'The variant selection is written among the metadata of the prim: it is the variant of a shot that chooses nothing.'),
        blocks: [{ kind: 'usda', file: TREE_FILE, text: treeSpec(buildStage(3)).split('\n').slice(0, 7).join('\n') + '\n…', mark: 'string season' }],
      },
    ],
    shotSelects: ({ t, ui }) => {
      const selection = String(ui.season);
      const stage = buildStage(4, selection);
      const tree = stage.getPrimAtPath(TREE1)!;
      const crown = stage.getPrimAtPath(CROWN1)!;
      return [
        {
          name: t('La variant selection de Tree1', 'The variant selection of Tree1'),
          value: selection ? `saisons_1.SetVariantSelection(\u200b"${selection}")` : 'saisons_1.ClearVariantSelection()',
          note: selection
            ? t('Le choix du plan s\'écrit dans shot.usda, sur Tree1. tree.usda ne change pas.', 'The choice of the shot is written in shot.usda, on Tree1. tree.usda does not change.')
            : t('Le plan ne choisit rien : shot.usda n\'écrit pas de variant selection.', 'The shot chooses nothing: shot.usda writes no variant selection.'),
          blocks: [
            {
              kind: 'choice',
              id: 'season',
              label: 'season',
              options: [
                { value: 'autumn', label: '"autumn"' },
                { value: 'summer', label: '"summer"' },
                { value: '', label: t('aucun choix', 'no choice') },
              ],
            },
            { kind: 'usda', file: ROOT_LAYER, text: shotSpec(stage), mark: 'string season' },
          ],
        },
        {
          name: t('Le variant retenu', 'The selected variant'),
          value: `saisons_1.GetVariantSelection() → "${getVariantSelection(tree, SET)}"\n\ncouleur.Get() → {{rose:${read(stage, CROWN1, COLOR)}}}`,
          note: selection
            ? t('L\'opinion du plan est plus forte que celle de l\'asset.', 'The opinion of the shot is stronger than the one of the asset.')
            : t('Sans opinion du plan, le choix de l\'asset s\'applique.', 'With no opinion from the shot, the choice of the asset applies.'),
          blocks: [
            { kind: 'layers', layers: selectionRows(tree, { [ROOT_LAYER]: t('le plan', 'the shot'), [TREE_FILE]: t('l\'asset', 'the asset') }) },
            { kind: 'sketch', stage, mark: [CROWN1], bounds: BOUNDS },
          ],
        },
        {
          name: t('Les prim specs du feuillage', 'The prim specs of the crown'),
          value: '[str(spec.path) for spec in feuillage_1.GetPrimStack()]',
          note: t('Le prim spec du variant retenu s\'ajoute à celui que l\'asset écrit sur le prim. Son path porte le variant entre accolades.', 'The prim spec of the selected variant is added to the one the asset writes on the prim. Its path holds the variant between braces.'),
          blocks: [
            {
              kind: 'rows',
              rows: crown.stack!.map((s) => ({ left: `\`${s.path ?? crown.path}\``, tag: (s.path ?? '').includes('{') ? 'variant' : 'payload', tone: 'ciel' as const })),
            },
          ],
        },
      ];
    },
    localWins: ({ t }) => {
      const autumn = buildStage(4, 'autumn', true);
      const summer = buildStage(4, 'summer', true);
      return [
        {
          name: t('Une couleur écrite par le plan', 'A colour written by the shot'),
          value: `couleur.Set({{rose:[(1, 0, 0)]}})\n\ncouleur.Get() → {{rose:${read(autumn, CROWN1, COLOR)}}}`,
          note: t('Le plan écrit sur le prim. Cette opinion passe avant celle du variant.', 'The shot writes on the prim. That opinion comes before the one of the variant.'),
          blocks: [{ kind: 'layers', layers: colorRows(autumn.getPrimAtPath(CROWN1)!, t) }],
        },
        {
          name: t('Changer de variant', 'Switching variant'),
          value: `saisons_1.SetVariantSelection(\u200b"summer")\n\ncouleur.Get() → {{rose:${read(summer, CROWN1, COLOR)}}}`,
          note: t('Le variant change, la couleur non : l\'opinion du plan la cache. `couleur.Clear()` rendrait la main au variant.', 'The variant changes, the colour does not: the opinion of the shot hides it. `couleur.Clear()` would hand it back to the variant.'),
          blocks: [
            { kind: 'layers', layers: colorRows(summer.getPrimAtPath(CROWN1)!, t) },
            { kind: 'sketch', stage: summer, mark: [CROWN1], bounds: BOUNDS },
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/13_variants.py' },
  lexicon: ['variantSet', 'variant', 'variantSelection', 'opinion', 'primSpec'],
  reference: { label: 'VariantSet (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-variantset' },
  texts: {
    fr: {
      title: 'Variant sets',
      ideas: [
        "**Un {{terme:variant set}} range plusieurs versions d'un {{or:prim}} sous un même nom.**\n\nChaque {{terme:variant}} écrit ses propres opinions : des attributs, des enfants. Ici, les saisons d'un arbre.",
        "**Le {{turquoise:stage}} compose un seul variant : celui que nomme la {{terme:variant selection}}.**\n\nLes autres variants restent dans le fichier, sans être lus.",
        "**La variant selection est une opinion : un layer plus fort peut en écrire une autre.**\n\nL'asset propose un variant. Le plan en choisit un autre, sans toucher au fichier de l'asset.",
        "**Une opinion écrite sur le prim gagne sur celle d'un variant.**\n\nCe qu'un variant doit changer ne s'écrit donc pas aussi sur le prim, ni dans l'asset ni dans le plan.",
      ],
      cases: [
        { title: 'Un variant set dans l\'asset', text: 'L\'arbre reçoit deux saisons, écrites dans `tree.usda`.', worked: 'inAsset' },
        { title: 'Le plan choisit', text: 'Choisis le variant de Tree1 depuis le plan.', worked: 'shotSelects' },
        { title: 'Une opinion sur le prim', text: 'Ici, le plan écrit en plus une couleur sur le feuillage de Tree1.', worked: 'localWins' },
      ],
      code:
        "`prim.GetVariantSets().AddVariantSet(nom)` crée le {{terme:variant set}} et rend un `Usd.VariantSet` ; `prim.GetVariantSet(nom)` rend celui qui existe. `AddVariant(nom)` lui ajoute un {{terme:variant}}, `SetVariantSelection(nom)` en choisit un.\n\n`with variantSet.GetVariantEditContext():` déplace l'edit target dans le variant choisi : tout ce que le bloc écrit va dans ce variant. Sans lui, l'opinion s'écrit sur le prim.\n\n`RemoveProperty(nom)` retire un attribut du prim spec : la couleur du feuillage ne doit plus être écrite sur le prim, sinon elle gagnerait sur celle des variants.",
      render:
        "Tree1 est choisi : le cadre « Variant sets » propose ses variants. Touche `summer` : le feuillage change de couleur, et `shot.usda` écrit ce choix sur Tree1. Choisis ensuite Crown dans l'arbre et change sa couleur : le variant ne la change plus.",
      backstage:
        "Chaque fichier a son onglet. Dans `assets/tree.usda`, ajoute un variant `\"winter\"` au bloc `variantSet`, puis écris `string season = \"winter\"` dans `shot.usda`. Efface ensuite la ligne `variants` de Tree1 : le choix de l'asset revient.",
      params: {},
    },
    en: {
      title: 'Variant sets',
      ideas: [
        '**A {{terme:variant set}} stores several versions of a {{or:prim}} under one name.**\n\nEach {{terme:variant}} writes its own opinions: attributes, children. Here, the seasons of a tree.',
        '**The {{turquoise:stage}} composes a single variant: the one the {{terme:variant selection}} names.**\n\nThe other variants stay in the file, without being read.',
        '**The variant selection is an opinion: a stronger layer can write another one.**\n\nThe asset offers a variant. The shot selects another one, without touching the file of the asset.',
        '**An opinion written on the prim wins over the one of a variant.**\n\nSo what a variant has to change is not also written on the prim, neither in the asset nor in the shot.',
      ],
      cases: [
        { title: 'A variant set in the asset', text: 'The tree gets two seasons, written in `tree.usda`.', worked: 'inAsset' },
        { title: 'The shot selects', text: 'Select the variant of Tree1 from the shot.', worked: 'shotSelects' },
        { title: 'An opinion on the prim', text: 'Here, the shot also writes a colour on the crown of Tree1.', worked: 'localWins' },
      ],
      code:
        '`prim.GetVariantSets().AddVariantSet(name)` creates the {{terme:variant set}} and returns a `Usd.VariantSet`; `prim.GetVariantSet(name)` returns the existing one. `AddVariant(name)` adds a {{terme:variant}} to it, `SetVariantSelection(name)` selects one.\n\n`with variantSet.GetVariantEditContext():` moves the edit target into the selected variant: everything the block writes goes into that variant. Without it, the opinion is written on the prim.\n\n`RemoveProperty(name)` removes an attribute from the prim spec: the colour of the crown must no longer be written on the prim, otherwise it would win over the one of the variants.',
      render:
        'Tree1 is selected: the “Variant sets” frame offers its variants. Tap `summer`: the crown changes colour, and `shot.usda` writes that choice on Tree1. Then select Crown in the tree and change its colour: the variant no longer changes it.',
      backstage:
        'Each file has its tab. In `assets/tree.usda`, add a `"winter"` variant to the `variantSet` block, then write `string season = "winter"` in `shot.usda`. Then delete the `variants` line of Tree1: the choice of the asset comes back.',
      params: {},
    },
  },
};

import { addInherit, addPayload, addReference, addSpecialize } from '../../engine/arcs';
import { createAttribute, getAttribute, setAttribute } from '../../engine/attributes';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { Stage, type ArcSite, type Prim } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import { addVariant, addVariantSet, setVariantSelection } from '../../engine/variants';
import { addXformOp } from '../../engine/xform';
import type { Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as specializesLesson } from '../15-specializes';
import { TREE1 } from '../12-payloads';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/16_livrps.py?raw';

const SIGN = '/Set/Props/Sign';
const SIGN_FILE = 'assets/sign.usda';
const SIGN_PAYLOAD = 'assets/sign_payload.usda';
const CLASS = '/_class_Prop';
const BASE = '/_class_Base';
const BODY3 = '/Set/Props/Barrel3/Body';
const COLOR = 'primvars:displayColor';
type Rgb = [number, number, number];

/** Le stage que le script ouvre : le plan tel que la leçon 15 l'a laissé. */
export function startStage(): Stage {
  return endStage(specializesLesson);
}

/** Un asset du panneau : un Cube, avec la couleur que ce fichier écrit (aucune si `color` manque). */
function signLayer(color?: Rgb): Stage {
  const asset = Stage.createInMemory();
  const sign = asset.definePrim('/Sign', 'Cube');
  if (color) {
    createAttribute(sign, COLOR, 'color3f[]');
    setAttribute(sign, COLOR, [color]);
  }
  asset.defaultPrimName = 'Sign';
  return asset;
}

/**
 * Les fichiers du plan à la fin du script. `removed` retire les opinions sur la couleur de Sign, de la plus
 * forte à la plus faible : 1, l'opinion locale ; 2, l'inherit ; 3, le choix du variant ; 4, la couleur de
 * l'asset référencé ; 5, celle de l'asset qui arrive par le payload.
 */
export function buildScene(removed = 0): Scene {
  const scene = sceneOf(startStage());
  scene.files[SIGN_FILE] = signLayer(removed >= 4 ? undefined : [0, 1, 0]);
  scene.files[SIGN_PAYLOAD] = signLayer(removed >= 5 ? undefined : [0, 1, 1]);
  const root = scene.files[ROOT_LAYER];
  const base = root.createClassPrim(BASE);
  createAttribute(base, COLOR, 'color3f[]');
  setAttribute(base, COLOR, [[0, 0, 1]]);
  const sign = root.definePrim(SIGN);
  addSpecialize(sign, BASE);
  addPayload(sign, SIGN_PAYLOAD);
  addReference(sign, SIGN_FILE);
  addVariantSet(sign, 'tint');
  const yellow = addVariant(sign, 'tint', 'yellow').spec;
  createAttribute(yellow, COLOR, 'color3f[]');
  setAttribute(yellow, COLOR, [[1, 1, 0]]);
  if (removed < 3) setVariantSelection(sign, 'tint', 'yellow');
  if (removed < 2) addInherit(sign, CLASS);
  if (removed < 1) {
    createAttribute(sign, COLOR, 'color3f[]');
    setAttribute(sign, COLOR, [[1, 0, 0]]);
  }
  addXformOp(sign, 'translate', [6, 1, 0]);
  return scene;
}

export function buildStage(removed = 0): Stage {
  return composeStage(buildScene(removed));
}

const displayName = (layer: string) => layer.split('/').pop()!;
const read = (stage: Stage, path: string, name: string) => {
  const view = getAttribute(stage.getPrimAtPath(path)!, name);
  return view && view.value !== undefined ? pythonText(view.typeName, view.value) : 'None';
};
const LETTER: Record<string, string> = { root: 'L', inherit: 'I', variant: 'V', reference: 'R', payload: 'P', specialize: 'S' };
const NAME: Record<string, string> = { root: 'local', inherit: 'inherit', variant: 'variant', reference: 'reference', payload: 'payload', specialize: 'specialize' };
/** Un path dans un texte : en vert, ou entre backticks s'il porte un variant (ses accolades fermeraient la balise). */
const pathText = (path: string) => (path.includes('{') ? `\`${path}\`` : `{{vert:${path}}}`);
/** Les arcs d'un prim, du plus fort au plus faible : la lettre et le genre de l'arc, le path visé, le fichier. */
const arcRows = (arcs: ArcSite[], on?: number): Row[] =>
  arcs.map((a, k) => ({ left: `${LETTER[a.arc]} · ${NAME[a.arc]}`, right: pathText(a.path), tag: displayName(a.layer), tone: 'ciel' as const, on: k === on }));
/** Les prim specs d'un prim qui écrivent une couleur, du plus fort au plus faible, avec l'arc qui mène à chacun. */
const opinions = (prim: Prim) =>
  prim
    .stack!.filter((s) => s.spec.attributes.some((a) => a.name === COLOR && a.value !== undefined))
    .map((s) => {
      const path = s.path ?? prim.path;
      const arc = prim.arcs!.find((a) => a.path === path && a.layer === s.layer) ?? prim.arcs!.find((a) => a.path === path)!;
      return { layer: s.layer, path, arc: arc.arc, text: pythonText('color3f[]', s.spec.attributes.find((a) => a.name === COLOR)!.value!) };
    });
/** Les six opinions sur la couleur de Sign ; les `removed` plus fortes sont en retrait, la suivante gagne. */
const colorRows = (removed = 0): Row[] =>
  opinions(buildStage().getPrimAtPath(SIGN)!).map((o, k) => ({
    left: `${LETTER[o.arc]} · ${NAME[o.arc]}`,
    right: `{{rose:${o.text}}}`,
    tag: displayName(o.layer),
    tone: 'ciel' as const,
    on: k === removed,
    dim: k < removed,
  }));
const BOUNDS: [number, number, number, number] = [-11, -1, 10, 5];

export const lesson: LessonModule = {
  id: 'livrps',
  order: 16,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : les arcs de Sign, les opinions sur sa couleur (fichier et path du
  // prim spec), la couleur retenue, les arcs de Tree1.
  results: (stage) => {
    const sign = stage.getPrimAtPath(SIGN)!;
    return [
      sign.arcs!.map((a) => a.arc),
      opinions(sign).map((o) => [displayName(o.layer), o.path]),
      getAttribute(sign, COLOR)!.value,
      stage.getPrimAtPath(TREE1)!.arcs!.map((a) => a.arc),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showVariants: true,
  showLoad: true,
  focusPrim: SIGN,
  controls: { removed: 0 },
  ideaFigures: ['order', 'local', 'next', 'behind'],
  ideaCaptures: [
    null,
    {
      src: '/captures/livrps-composition.png',
      width: 860,
      height: 558,
      caption: {
        fr: 'Dans usdview, Sign est sélectionné. L\'onglet Composition range ses arcs du plus fort au plus faible. Sous `root`, les layers du plan : ses opinions locales.',
        en: 'In usdview, Sign is selected. The Composition tab lists its arcs from strongest to weakest. Under `root`, the layers of the shot: its local opinions.',
      },
    },
    null,
    null,
  ],
  figures: {
    order: ({ t }) => {
      const stage = buildStage();
      return [
        { kind: 'rows', title: t('Sign · {{orange:primvars:displayColor}}', 'Sign · {{orange:primvars:displayColor}}'), rows: colorRows() },
        { kind: 'sketch', stage, mark: [SIGN], bounds: BOUNDS },
      ];
    },
    local: ({ t }) => {
      const stage = buildStage();
      return [
        {
          kind: 'layers',
          title: t('L · le layer stack du plan', 'L · the layer stack of the shot'),
          layers: [ROOT_LAYER, ...stage.subLayers].map((name, k) => ({ name, note: k === 0 ? 'root layer' : 'sublayer' })),
        },
      ];
    },
    next: ({ t }) => {
      const stage = buildStage(2);
      return [
        { kind: 'rows', title: t('Sans les deux opinions les plus fortes', 'Without the two strongest opinions'), rows: colorRows(2) },
        { kind: 'sketch', stage, mark: [SIGN], bounds: BOUNDS },
      ];
    },
    behind: ({ t }) => [{ kind: 'rows', title: t('Les arcs de Tree1', 'The arcs of Tree1'), rows: arcRows(buildStage().getPrimAtPath(TREE1)!.arcs!, 2) }],
  },
  worked: {
    sixOpinions: ({ t }) => {
      const stage = buildStage();
      const files = stage.scene!.files;
      return [
        {
          name: t('Deux assets', 'Two assets'),
          value: `Usd.Stage.CreateNew(\u200b{{ciel:"${SIGN_FILE}"}})\n\nUsd.Stage.CreateNew(\u200b{{ciel:"${SIGN_PAYLOAD}"}})`,
          note: t('Chacun définit un Cube et lui écrit une couleur.', 'Each defines a Cube and writes it a colour.'),
          blocks: [
            { kind: 'usda', file: SIGN_FILE, text: exportPrimToString(files[SIGN_FILE].getPrimAtPath('/Sign')!) },
            { kind: 'usda', file: SIGN_PAYLOAD, text: exportPrimToString(files[SIGN_PAYLOAD].getPrimAtPath('/Sign')!) },
          ],
        },
        {
          name: t('Cinq arcs et une opinion locale', 'Five arcs and a local opinion'),
          value: [
            `panneau.GetInherits()\u200b.AddInherit({{vert:"${CLASS}"}})`,
            'teinte.SetVariantSelection("yellow")',
            `panneau.GetReferences()\u200b.AddReference(\u200b{{ciel:"${SIGN_FILE}"}})`,
            `panneau.GetPayloads()\u200b.AddPayload(\u200b{{ciel:"${SIGN_PAYLOAD}"}})`,
            `panneau.GetSpecializes()\u200b.AddSpecialize({{vert:"${BASE}"}})`,
          ].join('\n\n'),
          note: t('Sign, dans shot.usda. Chaque arc mène à une couleur ; le prim écrit aussi la sienne.', 'Sign, in shot.usda. Each arc leads to a colour; the prim also writes its own.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(files[ROOT_LAYER].getPrimAtPath(SIGN)!) }],
        },
        {
          name: t('Les arcs de Sign', 'The arcs of Sign'),
          value: 'Usd.PrimCompositionQuery(panneau)\u200b.GetCompositionArcs()',
          note: t('Du plus fort au plus faible. `root` est le prim lui-même dans le plan : ses opinions locales.', 'From strongest to weakest. `root` is the prim itself in the shot: its local opinions.'),
          blocks: [{ kind: 'rows', rows: arcRows(stage.getPrimAtPath(SIGN)!.arcs!) }],
        },
      ];
    },
    whoWins: ({ t, ui }) => {
      const removed = Math.max(0, Math.min(5, Number(ui.removed) || 0));
      const stage = buildStage(removed);
      return [
        {
          name: t('Les opinions sur la couleur', 'The opinions on the colour'),
          value: `couleur.GetPropertyStack()\n\ncouleur.Get() → {{rose:${read(buildStage(), SIGN, COLOR)}}}`,
          note: t('Six opinions, dans l\'ordre des arcs. La première gagne.', 'Six opinions, in the order of the arcs. The first one wins.'),
          blocks: [{ kind: 'rows', rows: colorRows() }],
        },
        {
          name: t('Sans les plus fortes', 'Without the strongest ones'),
          value: `couleur.Get() → {{rose:${read(stage, SIGN, COLOR)}}}`,
          note: t('Retire les opinions une à une, de la plus forte à la plus faible : la suivante s\'applique.', 'Remove the opinions one by one, from strongest to weakest: the next one applies.'),
          blocks: [
            { kind: 'stepper', id: 'removed', label: t('Opinions retirées', 'Opinions removed'), min: 0, max: 5 },
            { kind: 'rows', rows: colorRows(removed) },
            { kind: 'sketch', stage, mark: [SIGN], bounds: BOUNDS },
          ],
        },
      ];
    },
    behindAnArc: ({ t }) => {
      const stage = buildStage();
      return [
        {
          name: t('Les arcs de Tree1', 'The arcs of Tree1'),
          value: 'Usd.PrimCompositionQuery(arbre)\u200b.GetCompositionArcs()',
          note: t('Le variant est écrit dans l\'asset : il arrive avec le payload, après lui.', 'The variant is written in the asset: it comes with the payload, after it.'),
          blocks: [{ kind: 'rows', rows: arcRows(stage.getPrimAtPath(TREE1)!.arcs!, 2) }],
        },
        {
          name: t('Les arcs du Body de Barrel3', 'The arcs of the Body of Barrel3'),
          value: 'Usd.PrimCompositionQuery(corps)\u200b.GetCompositionArcs()',
          note: t('La class de Barrel arrive avec le specialize vers Barrel : après la reference.', 'The class of Barrel comes with the specialize to Barrel: after the reference.'),
          blocks: [{ kind: 'rows', rows: arcRows(stage.getPrimAtPath(BODY3)!.arcs!, 2) }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/16_livrps.py' },
  lexicon: ['livrps', 'compositionArc', 'opinion', 'layerStack', 'primSpec'],
  reference: { label: 'LIVRPS Strength Ordering (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#livrps-strength-ordering' },
  texts: {
    fr: {
      title: 'L\'ordre de force : LIVRPS',
      ideas: [
        "**Quand plusieurs arcs donnent une opinion sur la même valeur, leur genre décide.**\n\nDu plus fort au plus faible : local, inherits, variant sets, references, payloads, specializes. Les initiales donnent {{terme:LIVRPS}}.",
        "**Local désigne tout le layer stack du plan.**\n\nUne opinion du root layer ou d'un sublayer est locale : elle passe avant tous les arcs.",
        "**Sans l'opinion la plus forte, la suivante s'applique.**\n\nLes opinions plus faibles sont toujours là, dans l'ordre.",
        "**Derrière chaque arc, le même ordre a déjà rangé ce qu'il apporte.**\n\nUn variant écrit dans un asset arrive avec le payload de cet asset, à son rang.",
      ],
      cases: [
        { title: 'Six opinions sur une couleur', text: 'Un panneau, Sign, reçoit une couleur par chaque arc, plus une opinion locale.', worked: 'sixOpinions' },
        { title: 'Qui gagne', text: 'Les six opinions sont rangées. Retire-les une à une.', worked: 'whoWins' },
        { title: 'Derrière un arc', text: 'Deux prims du plan dont les arcs en cachent d\'autres.', worked: 'behindAnArc' },
      ],
      code:
        "`Usd.PrimCompositionQuery(prim)` interroge la composition d'un {{or:prim}} ; `GetCompositionArcs()` rend ses arcs, du plus fort au plus faible. `arc.GetArcType().displayName` est le genre de l'arc : `root`, `inherit`, `variant`, `reference`, `payload`, `specialize`.\n\n`attr.GetPropertyStack()` rend les opinions sur un attribut dans le même ordre ; `spec.path.GetParentPath()` est le path du prim spec qui porte l'opinion.",
      render:
        "Sign est choisi : « Dans les layers » range ses prim specs dans l'ordre LIVRPS. Retire des opinions : `Clear()` sur la couleur pour l'opinion locale, « aucun choix » pour le variant, « Unload » pour le payload.",
      backstage:
        "Dans `shot.usda`, efface la ligne `color3f[] primvars:displayColor = [(1, 0, 0)]` de Sign, puis sa ligne `prepend inherits` : la couleur passe au magenta, puis au jaune du variant.",
      params: {},
    },
    en: {
      title: 'Strength order: LIVRPS',
      ideas: [
        '**When several arcs give an opinion on the same value, their kind decides.**\n\nFrom strongest to weakest: local, inherits, variant sets, references, payloads, specializes. The initials spell {{terme:LIVRPS}}.',
        '**Local means the whole layer stack of the shot.**\n\nAn opinion of the root layer or of a sublayer is local: it comes before all the arcs.',
        '**Without the strongest opinion, the next one applies.**\n\nThe weaker opinions are still there, in order.',
        '**Behind each arc, the same order has already sorted what it brings.**\n\nA variant written in an asset comes with the payload of that asset, at its rank.',
      ],
      cases: [
        { title: 'Six opinions on one colour', text: 'A sign, Sign, receives a colour through each arc, plus a local opinion.', worked: 'sixOpinions' },
        { title: 'Who wins', text: 'The six opinions are sorted. Remove them one by one.', worked: 'whoWins' },
        { title: 'Behind an arc', text: 'Two prims of the shot whose arcs hide others.', worked: 'behindAnArc' },
      ],
      code:
        '`Usd.PrimCompositionQuery(prim)` queries the composition of a {{or:prim}}; `GetCompositionArcs()` returns its arcs, from strongest to weakest. `arc.GetArcType().displayName` is the kind of the arc: `root`, `inherit`, `variant`, `reference`, `payload`, `specialize`.\n\n`attr.GetPropertyStack()` returns the opinions on an attribute in the same order; `spec.path.GetParentPath()` is the path of the prim spec that holds the opinion.',
      render:
        'Sign is selected: "In the layers" lists its prim specs in LIVRPS order. Remove opinions: `Clear()` on the colour for the local opinion, "no selection" for the variant, "Unload" for the payload.',
      backstage:
        'In `shot.usda`, delete the line `color3f[] primvars:displayColor = [(1, 0, 0)]` of Sign, then its `prepend inherits` line: the colour turns magenta, then the yellow of the variant.',
      params: {},
    },
  },
};

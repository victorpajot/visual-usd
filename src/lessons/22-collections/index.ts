import { createAttribute, setAttribute } from '../../engine/attributes';
import { applyCollection, computeIncludedPaths, computeMembershipQuery, excludePath, getCollectionPath, getExpansionRule, includePath, isPathIncluded, type ExpansionRule } from '../../engine/collections';
import { composeStage, sceneOf, type Scene } from '../../engine/compose';
import { getAppliedSchemas } from '../../engine/schemas';
import { Stage } from '../../engine/stage';
import { exportPrimToString } from '../../engine/usda';
import type { Block, Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as pointInstancerLesson } from '../21-pointinstancer';
import { ROOT_LAYER } from '../08-sublayers';
import source from '../../../python/lecons/22_collections.py?raw';

const SET = '/Set';
const PROPS = '/Set/Props';
const BALL = `${PROPS}/Ball`;
const SIGN = `${PROPS}/Sign`;
const POLE = '/Set/Pole';
const HERO = 'hero';
const RULE = `collection:${HERO}:expansionRule`;
/** Les prims que le cas pratique propose d'exclure. */
const EXCLUDABLE = [SIGN, `${PROPS}/Crate`, `${PROPS}/Barrel1`];
/** Le cadre des vues de face : Props et ses descendants, Pole à droite. */
const BOUNDS: [number, number, number, number] = [-10.5, -0.5, 6.5, 4.5];

/** Le stage que le script ouvre : le plan tel que la leçon 21 l'a laissé. */
export function startStage(): Stage {
  return endStage(pointInstancerLesson);
}

/**
 * Les fichiers du plan après les `steps` premières étapes du script : 1, la collection `hero` sur Set ;
 * 2, Props dans `includes` ; 3, `excluded` dans `excludes` ; 4, `expansionRule` écrit, avec la valeur `rule`.
 */
export function buildScene(steps = 4, excluded = SIGN, rule: ExpansionRule = 'expandPrims'): Scene {
  const scene = sceneOf(startStage());
  const set = scene.files[ROOT_LAYER].getPrimAtPath(SET)!;
  if (steps >= 1) applyCollection(set, HERO);
  if (steps >= 2) includePath(set, HERO, PROPS);
  if (steps >= 3) excludePath(set, HERO, excluded);
  if (steps >= 4) {
    createAttribute(set, RULE, 'token', ['uniform']);
    setAttribute(set, RULE, rule);
  }
  return scene;
}

export function buildStage(steps = 4, excluded = SIGN, rule: ExpansionRule = 'expandPrims'): Stage {
  return composeStage(buildScene(steps, excluded, rule));
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const setOf = (stage: Stage) => stage.getPrimAtPath(SET)!;
const queryOf = (stage: Stage) => computeMembershipQuery(setOf(stage), HERO);
/** Comme `Usd.CollectionAPI.ComputeIncludedPaths(query, stage)` pour la collection `hero`. */
const membersOf = (stage: Stage) => computeIncludedPaths(stage, queryOf(stage));
const specText = (stage: Stage) => exportPrimToString(stage.scene!.files[ROOT_LAYER].getPrimAtPath(SET)!);
const pythonList = (paths: string[]) => `[${paths.map((p) => `'${p}'`).join(', ')}]`;
/** L'arbre de Props : une étiquette sur chaque membre de la collection, les autres prims en retrait. */
const membersTree = (stage: Stage): Block => {
  const members = membersOf(stage);
  const under = stage.traverse(true).filter((p) => p.path === PROPS || p.path.startsWith(`${PROPS}/`));
  return {
    kind: 'tree',
    stage,
    root: PROPS,
    badges: Object.fromEntries(members.map((path) => [path, { text: HERO, tone: 'role' as const }])),
    dim: under.map((p) => p.path).filter((path) => !members.includes(path)),
  };
};

export const lesson: LessonModule = {
  id: 'collections',
  order: 22,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : les API schemas de Set ; le path de la collection ; le nombre de
  // membres avant l'exclusion ; trois paths, membres ou non ; les membres en `explicitOnly` ; les membres à la fin.
  results: (stage) => {
    const query = queryOf(stage);
    return [
      getAppliedSchemas(setOf(stage)),
      getCollectionPath(setOf(stage), HERO),
      membersOf(buildStage(2)).length,
      [BALL, SIGN, POLE].map((path) => isPathIncluded(query, path)),
      membersOf(buildStage(4, SIGN, 'explicitOnly')),
      membersOf(stage),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  showCollections: true,
  editableAttributes: ['axis', 'height', 'primvars:displayColor', 'radius', 'size', 'visibility', RULE],
  focusPrim: SET,
  controls: { excluded: SIGN, rule: 'explicitOnly' },
  ideaFigures: ['named', 'inOut', 'howFar'],
  ideaCaptures: [
    null,
    {
      src: '/captures/collections-properties.png',
      width: 860,
      height: 334,
      caption: {
        fr: 'Dans usdview, les propriétés de Set : la collection hero, ses deux relationships et ses attributs.',
        en: 'In usdview, the properties of Set: the hero collection, its two relationships and its attributes.',
      },
    },
    null,
  ],
  figures: {
    named: ({ t }) => {
      const stage = buildStage();
      return [
        { kind: 'text', text: t('La collection hero de Set : ses membres', 'The hero collection of Set: its members') },
        membersTree(stage),
        { kind: 'sketch', stage, bounds: BOUNDS, mark: membersOf(stage) },
      ];
    },
    inOut: ({ t }) => [{ kind: 'text', text: t('Props est inclus, Sign en est retiré', 'Props is included, Sign is removed from it') }, { kind: 'usda', file: ROOT_LAYER, text: specText(buildStage(3)), markBlock: 'collection:hero' }],
    howFar: ({ t }) => [
      {
        kind: 'rows',
        title: t('Les membres, selon la règle', 'The members, depending on the rule'),
        rows: (['expandPrims', 'explicitOnly'] as const).map((rule): Row => ({ left: rule, right: membersOf(buildStage(4, SIGN, rule)).map(nameOf).join(', '), tag: rule === 'expandPrims' ? 'fallback' : undefined, tone: 'violet' })),
      },
    ],
  },
  worked: {
    apply: ({ t }) => {
      const applied = buildStage(1);
      const included = buildStage(2);
      return [
        {
          name: 'CollectionAPI',
          value: `hero = Usd.CollectionAPI.Apply(\u200bset_prim, "hero")\n\nhero.GetCollectionPath() → {{vert:${getCollectionPath(setOf(applied), HERO)}}}`,
          note: t(
            'Un API schema qui s\'applique plusieurs fois sur un prim : chaque collection a son nom, écrit dans `apiSchemas`.',
            'An API schema that is applied several times on a prim: each collection has its name, written in `apiSchemas`.',
          ),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: specText(applied), mark: 'apiSchemas' }],
        },
        {
          name: 'includes',
          value: `hero.IncludePath({{vert:"${PROPS}"}})`,
          note: t('Une relationship : `collection:hero:includes` désigne Props par son path.', 'A relationship: `collection:hero:includes` points at Props by its path.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: specText(included), mark: 'includes' }],
        },
        {
          name: t('Les membres', 'The members'),
          value: `query = hero.ComputeMembershipQuery()\n\nUsd.CollectionAPI\u200b.ComputeIncludedPaths(\u200bquery, stage) → {{rose:${membersOf(included).length}}} paths`,
          note: t(
            'Props et ses descendants. Le parcours est celui de `Traverse()` : il s\'arrête aux instances, sans leurs instance proxies.',
            'Props and its descendants. The traversal is the one of `Traverse()`: it stops at the instances, without their instance proxies.',
          ),
          blocks: [membersTree(included)],
        },
      ];
    },
    exclude: ({ t, ui }) => {
      const excluded = EXCLUDABLE.includes(String(ui.excluded)) ? String(ui.excluded) : SIGN;
      const stage = buildStage(3, excluded);
      const query = queryOf(stage);
      return [
        {
          name: 'excludes',
          value: `hero.ExcludePath({{vert:"${excluded}"}})`,
          note: t('Une deuxième relationship : ce qu\'elle désigne sort de la collection, avec ses descendants.', 'A second relationship: what it points at leaves the collection, with its descendants.'),
          blocks: [
            { kind: 'choice', id: 'excluded', label: t('Prim exclu', 'Excluded prim'), options: EXCLUDABLE.map((path) => ({ value: path, label: nameOf(path) })) },
            { kind: 'usda', file: ROOT_LAYER, text: specText(stage), mark: 'excludes' },
            membersTree(stage),
          ],
        },
        {
          name: t('Un path est-il membre ?', 'Is a path a member?'),
          value: 'query = hero.ComputeMembershipQuery()\n\nquery.IsPathIncluded(path)',
          note: t(
            'Le path nommé le plus proche décide : le path lui-même, sinon son plus proche ancêtre. Pole n\'a pas d\'ancêtre nommé.',
            'The closest named path decides: the path itself, otherwise its closest ancestor. Pole has no named ancestor.',
          ),
          blocks: [
            {
              kind: 'rows',
              rows: [BALL, excluded, POLE].map((path): Row => {
                const member = isPathIncluded(query, path);
                return { left: `{{vert:${path}}}`, right: `{{rose:${member ? 'True' : 'False'}}}`, dim: !member };
              }),
            },
          ],
        },
      ];
    },
    rule: ({ t, ui }) => {
      const rule: ExpansionRule = ui.rule === 'expandPrims' ? 'expandPrims' : 'explicitOnly';
      const before = buildStage(3);
      const stage = buildStage(4, SIGN, rule);
      return [
        {
          name: t('Sans rien écrire', 'With nothing written'),
          value: `regle = hero.GetExpansionRuleAttr()\n\nregle.Get() → {{rose:${getExpansionRule(setOf(before), HERO)}}}`,
          note: t('Le fallback du schéma. Trois valeurs sont possibles.', 'The fallback of the schema. Three values are possible.'),
          blocks: [
            {
              kind: 'rows',
              rows: [
                { left: 'explicitOnly', right: t('le prim nommé', 'the named prim'), tone: 'violet' },
                { left: 'expandPrims', right: t('le prim nommé et ses descendants', 'the named prim and its descendants'), tag: 'fallback', tone: 'violet' },
                { left: 'expandPrimsAndProperties', right: t('ses descendants et leurs propriétés', 'its descendants and their properties'), tone: 'violet' },
              ],
            },
          ],
        },
        {
          name: 'expansionRule',
          value: `regle.Set(Usd.Tokens.${rule})\n\nUsd.CollectionAPI\u200b.ComputeIncludedPaths(\u200bquery, stage)\n\n→ {{rose:${pythonList(membersOf(stage))}}}`,
          note: t(
            'La règle vaut pour toute la collection. La requête se recalcule après chaque changement : `hero.ComputeMembershipQuery()`.',
            'The rule holds for the whole collection. The query is recomputed after each change: `hero.ComputeMembershipQuery()`.',
          ),
          blocks: [
            {
              kind: 'choice',
              id: 'rule',
              label: 'expansionRule',
              options: [
                { value: 'explicitOnly', label: 'explicitOnly' },
                { value: 'expandPrims', label: 'expandPrims' },
              ],
            },
            { kind: 'usda', file: ROOT_LAYER, text: specText(stage), mark: 'expansionRule' },
            membersTree(stage),
          ],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/22_collections.py' },
  lexicon: ['collection', 'relationship', 'apiSchema', 'path'],
  reference: { label: 'UsdCollectionAPI (documentation OpenUSD)', url: 'https://openusd.org/release/api/class_usd_collection_a_p_i.html' },
  texts: {
    fr: {
      title: 'Collections',
      ideas: [
        "**Une {{terme:collection}} est une liste nommée de {{or:prims}}, portée par un prim.**\n\nElle désigne des prims sans les déplacer ni les modifier. Une lampe s'en sert pour dire ce qu'elle éclaire, un material pour dire où il s'applique.",
        "**Deux relationships la décrivent : `includes` et `excludes`.**\n\nInclure un prim inclut ses descendants. `excludes` en retire une partie.",
        "**`expansionRule` dit jusqu'où va une inclusion.**\n\n`expandPrims` prend le prim nommé et ses descendants. `explicitOnly` s'arrête au prim nommé.",
      ],
      cases: [
        { title: 'Une collection sur Set', text: 'Les props du plan, réunis sous un nom : hero.', worked: 'apply' },
        { title: 'Retirer un prim', text: 'Tout Props, sauf un de ses enfants.', worked: 'exclude' },
        { title: 'Jusqu\'où va une inclusion', text: 'La règle d\'expansion de la collection.', worked: 'rule' },
      ],
      code:
        "`Usd.CollectionAPI.Apply(prim, nom)` pose une collection sur le {{or:prim}} et rend l'objet qui la manipule. `IncludePath(path)` et `ExcludePath(path)` écrivent ses deux relationships.\n\n`ComputeMembershipQuery()` rend une requête : `query.IsPathIncluded(path)` dit si un {{vert:path}} est membre, `Usd.CollectionAPI.ComputeIncludedPaths(query, stage)` rend les paths de tous les membres.\n\n`GetExpansionRuleAttr()` rend l'attribut `expansionRule` ; ses valeurs sont dans `Usd.Tokens`.",
      render:
        "Set est choisi : dans l'arbre, l'étiquette `hero` marque les membres de sa collection. Dans le tableau, passe `collection:hero:expansionRule` à `explicitOnly` : seul Props reste membre. Touche une cible de `includes` ou de `excludes` pour aller au prim qu'elle désigne.",
      backstage:
        "Dans `shot.usda`, remplace la cible de `collection:hero:excludes` par `</Set/Props/Ball>`, ou ajoute `</Set/Pole>` aux cibles de `includes` : `rel collection:hero:includes = [</Set/Props>, </Set/Pole>]`.",
      params: {},
    },
    en: {
      title: 'Collections',
      ideas: [
        '**A {{terme:collection}} is a named list of {{or:prims}}, held by a prim.**\n\nIt points at prims without moving or changing them. A light uses one to say what it illuminates, a material to say where it applies.',
        '**Two relationships describe it: `includes` and `excludes`.**\n\nIncluding a prim includes its descendants. `excludes` removes a part of them.',
        '**`expansionRule` says how far an inclusion goes.**\n\n`expandPrims` takes the named prim and its descendants. `explicitOnly` stops at the named prim.',
      ],
      cases: [
        { title: 'A collection on Set', text: 'The props of the shot, gathered under one name: hero.', worked: 'apply' },
        { title: 'Removing a prim', text: 'All of Props, except one of its children.', worked: 'exclude' },
        { title: 'How far an inclusion goes', text: 'The expansion rule of the collection.', worked: 'rule' },
      ],
      code:
        '`Usd.CollectionAPI.Apply(prim, name)` puts a collection on the {{or:prim}} and returns the object that handles it. `IncludePath(path)` and `ExcludePath(path)` write its two relationships.\n\n`ComputeMembershipQuery()` returns a query: `query.IsPathIncluded(path)` tells whether a {{vert:path}} is a member, `Usd.CollectionAPI.ComputeIncludedPaths(query, stage)` returns the paths of all the members.\n\n`GetExpansionRuleAttr()` returns the `expansionRule` attribute; its values are in `Usd.Tokens`.',
      render:
        'Set is selected: in the tree, the `hero` label marks the members of its collection. In the table, switch `collection:hero:expansionRule` to `explicitOnly`: only Props remains a member. Tap a target of `includes` or `excludes` to go to the prim it points at.',
      backstage:
        'In `shot.usda`, replace the target of `collection:hero:excludes` with `</Set/Props/Ball>`, or add `</Set/Pole>` to the targets of `includes`: `rel collection:hero:includes = [</Set/Props>, </Set/Pole>]`.',
      params: {},
    },
  },
};

import { getAttribute, getAttributes, resolveInfoSource, setAttribute } from '../../engine/attributes';
import type { Stage } from '../../engine/stage';
import { exportPrimToString, exportToString } from '../../engine/usda';
import { pythonText } from '../../engine/values';
import type { Row } from '../blocks';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as animationLesson } from '../06-animation';
import source from '../../../python/lecons/07_layer.py?raw';

export const BALL = '/Set/Props/Ball';
export const CRATE = '/Set/Props/Crate';
/** Le nom du root layer : le fichier que tous les scripts ouvrent. */
export const ROOT_LAYER = 'shot.usda';
const COLOR = 'primvars:displayColor';
const TRANSLATE = 'xformOp:translate';

/** Les couleurs que le lecteur peut écrire sur Crate ; la première est celle du script. */
export const COLORS: Record<string, [number, number, number]> = { blue: [0, 0, 1], yellow: [1, 1, 0], green: [0, 1, 0] };

/** Le stage que le script ouvre : `shot.usda`, tel que la leçon 6 l'a laissé. */
export function startStage(): Stage {
  return endStage(animationLesson);
}

/** Le stage après les `steps` premières étapes du script : 0, la scène de la leçon 6 ; 1, la couleur écrite sur Crate. */
export function buildStage(steps = 1, color = 'blue'): Stage {
  const stage = startStage();
  if (steps >= 1) setAttribute(stage.getPrimAtPath(CRATE)!, COLOR, [COLORS[color] ?? COLORS.blue]);
  return stage;
}

/** Les noms des attributs qu'un layer écrit pour un prim, comme `sorted(spec.attributes.keys())`. */
const written = (stage: Stage, path: string) => stage.getPrimAtPath(path)!.attributes.map((a) => a.name).sort();
const pyList = (names: string[]) => `[${names.map((n) => `'${n}'`).join(', ')}]`;

export const lesson: LessonModule = {
  id: 'layer',
  order: 7,
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : le nom du layer, le prim spec de Crate, trois sources de valeur, le spec après le Set.
  results: (stage) => {
    const before = startStage();
    const crate = before.getPrimAtPath(CRATE)!;
    const ball = before.getPrimAtPath(BALL)!;
    return [
      ROOT_LAYER,
      crate.specifier === 'def',
      crate.typeName,
      written(before, CRATE),
      getAttribute(crate, 'size')!.defaultValue,
      getAttributes(crate).length,
      resolveInfoSource(getAttribute(crate, 'size')!),
      resolveInfoSource(getAttribute(ball, 'radius')!),
      resolveInfoSource(getAttribute(ball, TRANSLATE, 4)!),
      written(stage, CRATE),
    ];
  },
  showAttributes: true,
  showLayers: true,
  showTime: true,
  focusPrim: CRATE,
  controls: { color: 'blue' },
  ideaFigures: ['layerAndStage', 'opinions', 'opinionThenFallback', 'usdAndSdf'],
  ideaCaptures: [
    {
      src: '/captures/layer-layer-stack.png',
      width: 860,
      height: 114,
      caption: {
        fr: "L'onglet Layer Stack de usdview, `Crate` choisi : le {{ciel:layer}} qui parle de ce {{or:prim}}, et le path où il en parle.",
        en: 'The Layer Stack tab of usdview, with `Crate` selected: the {{ciel:layer}} that talks about this {{or:prim}}, and the path where it does.',
      },
    },
    null,
    null,
    null,
  ],
  figures: {
    layerAndStage: ({ t }) => [
      {
        kind: 'flow',
        steps: [
          { label: ROOT_LAYER, sub: t('le layer : ce que le fichier écrit', 'the layer: what the file writes'), tone: 'ciel', arrow: '`Usd.Stage.Open`' },
          { label: 'stage', sub: t('la scène : ce que les logiciels lisent', 'the scene: what applications read'), tone: 'turquoise' },
        ],
      },
    ],
    opinions: ({ t }) => {
      const crate = startStage().getPrimAtPath(CRATE)!;
      return [
        { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(crate) },
        {
          kind: 'rows',
          rows: [
            { left: '`def Cube "Crate"`', tag: t('un prim existe, avec ce type', 'a prim exists, with this type'), tone: 'or' },
            { left: '`double size = 2`', tag: t('la valeur d\'un attribut', 'the value of an attribute'), tone: 'rose' },
          ],
        },
      ];
    },
    opinionThenFallback: ({ t }) => {
      const stage = startStage();
      const [crate, ball] = [stage.getPrimAtPath(CRATE)!, stage.getPrimAtPath(BALL)!];
      const read = (prim: typeof crate, name: string) => pythonText(getAttribute(prim, name)!.typeName, getAttribute(prim, name)!.value);
      return [
        {
          kind: 'rows',
          rows: [
            { left: 'Crate · {{orange:size}}', right: read(crate, 'size'), tag: t('opinion du layer', 'opinion of the layer'), tone: 'ciel' },
            { left: 'Ball · {{orange:radius}}', right: read(ball, 'radius'), tag: t('fallback du schéma', 'fallback of the schema'), tone: 'violet' },
          ],
        },
      ];
    },
    usdAndSdf: ({ t }) => {
      const crate = startStage().getPrimAtPath(CRATE)!;
      const views = getAttributes(crate);
      const row = (name: string): Row => {
        const view = views.find((v) => v.name === name)!;
        return { left: `{{orange:${name}}}`, right: pythonText(view.typeName, view.value), tag: view.authored ? t('layer', 'layer') : t('schéma', 'schema'), tone: view.authored ? 'ciel' : 'violet' };
      };
      return [
        { kind: 'rows', title: t('`stage.GetPrimAtPath(path)` : le {{or:prim}} du {{turquoise:stage}}', '`stage.GetPrimAtPath(path)`: the {{or:prim}} of the {{turquoise:stage}}'), rows: [row('size'), row('purpose'), row('visibility'), { left: t(`… ${views.length} attributs`, `… ${views.length} attributes`), dim: true }] },
        { kind: 'rows', title: t('`layer.GetPrimAtPath(path)` : le prim spec du {{ciel:layer}}', '`layer.GetPrimAtPath(path)`: the prim spec of the {{ciel:layer}}'), rows: [row('size')] },
      ];
    },
  },
  worked: {
    rootLayer: ({ t }) => {
      const text = exportToString(startStage()).split('\n');
      return [
        {
          name: t('Le layer que le stage a ouvert', 'The layer the stage opened'),
          value: `layer = stage.GetRootLayer()\n\nlayer.GetDisplayName() → {{ciel:${ROOT_LAYER}}}`,
          note: t('Le root layer : le fichier passé à `Usd.Stage.Open`.', 'The root layer: the file passed to `Usd.Stage.Open`.'),
          blocks: [{ kind: 'flow', steps: [{ label: ROOT_LAYER, sub: 'root layer', tone: 'ciel', arrow: '`Open`' }, { label: 'stage', tone: 'turquoise' }] }],
        },
        {
          name: t('Le texte du layer', 'The text of the layer'),
          value: 'layer.ExportToString()',
          note: t('Le texte que chaque script affiche depuis la première leçon : les opinions du layer.', 'The text every script has printed since the first lesson: the opinions of the layer.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: [...text.slice(0, 9), '        …'].join('\n'), wrap: false }],
        },
      ];
    },
    primSpec: ({ t }) => {
      const stage = startStage();
      const crate = stage.getPrimAtPath(CRATE)!;
      const views = getAttributes(crate);
      return [
        {
          name: t('Ce que le layer écrit pour Crate', 'What the layer writes for Crate'),
          value: `spec = layer.GetPrimAtPath({{vert:"${CRATE}"}})\n\nspec.typeName → {{violet:${crate.typeName}}}\n\nspec.specifier → Sdf.SpecifierDef`,
          note: t('Un prim spec. `def` : ce layer définit le prim.', 'A prim spec. `def`: this layer defines the prim.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(crate), mark: 'def Cube' }],
        },
        {
          name: t('Les attributs écrits', 'The attributes written'),
          value: `sorted(spec.attributes.keys()) → ${pyList(written(stage, CRATE))}\n\nspec.attributes["size"].default → {{rose:${pythonText('double', getAttribute(crate, 'size')!.defaultValue!)}}}`,
          note: t('Une ligne dans le fichier, un attribut dans le spec.', 'One line in the file, one attribute in the spec.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(crate), mark: 'size' }],
        },
        {
          name: t('Les attributs du prim, sur le stage', 'The attributes of the prim, on the stage'),
          value: `crate = stage.GetPrimAtPath({{vert:"${CRATE}"}})\n\nlen(crate.GetAttributes()) → {{rose:${views.length}}}`,
          note: t('Le stage ajoute ceux du schéma Cube, avec leurs fallbacks.', 'The stage adds those of the Cube schema, with their fallbacks.'),
          blocks: [
            {
              kind: 'rows',
              rows: views.map((v): Row => ({ left: `{{orange:${v.name}}}`, tag: v.authored ? t('layer', 'layer') : t('schéma', 'schema'), tone: v.authored ? 'ciel' : 'violet', on: v.authored })),
            },
          ],
        },
      ];
    },
    valueSource: ({ t }) => {
      const stage = startStage();
      const [crate, ball] = [stage.getPrimAtPath(CRATE)!, stage.getPrimAtPath(BALL)!];
      return [
        {
          name: t('Une valeur par défaut écrite dans le layer', 'A default value written in the layer'),
          value: `size = crate.GetAttribute("size")\n\nsize.GetResolveInfo().GetSource()\n\n→ ${resolveInfoSource(getAttribute(crate, 'size')!)}`,
          note: t('`Default` : une opinion du layer, hors animation.', '`Default`: an opinion of the layer, outside of any animation.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(crate), mark: 'size' }],
        },
        {
          name: t('Une valeur que le layer n\'écrit pas', 'A value the layer does not write'),
          value: `radius = ball.GetAttribute("radius")\n\nradius.GetResolveInfo().GetSource()\n\n→ ${resolveInfoSource(getAttribute(ball, 'radius')!)}`,
          note: t('Aucune ligne `radius` dans le layer : la valeur vient du schéma Sphere.', 'No `radius` line in the layer: the value comes from the Sphere schema.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(ball) }],
        },
        {
          name: t('Une valeur lue à un time code', 'A value read at a time code'),
          value: `translation = ball\u200b.GetAttribute(\u200b"${TRANSLATE}")\n\ntranslation\u200b.GetResolveInfo(\u200b4).GetSource()\n\n→ ${resolveInfoSource(getAttribute(ball, TRANSLATE, 4)!)}`,
          note: t('Les time samples sont aussi des opinions du layer.', 'Time samples are opinions of the layer too.'),
          blocks: [{ kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(ball), markBlock: 'timeSamples' }],
        },
      ];
    },
    writeOpinion: ({ t, ui }) => {
      const color = String(ui.color);
      const stage = buildStage(1, color);
      const crate = stage.getPrimAtPath(CRATE)!;
      return [
        {
          name: t('Une couleur pour Crate', 'A colour for Crate'),
          value: `color = crate\u200b.GetAttribute(\u200b"${COLOR}")\n\ncolor.Set({{rose:${pythonText('color3f[]', [COLORS[color]])}}})`,
          note: t('`Set` écrit l\'opinion dans le root layer.', '`Set` writes the opinion in the root layer.'),
          blocks: [
            { kind: 'choice', id: 'color', label: t('Couleur', 'Colour'), options: [{ value: 'blue', label: t('bleu', 'blue') }, { value: 'yellow', label: t('jaune', 'yellow') }, { value: 'green', label: t('vert', 'green') }] },
            { kind: 'usda', file: ROOT_LAYER, text: exportPrimToString(crate), mark: COLOR },
          ],
        },
        {
          name: t('Le prim spec après le Set', 'The prim spec after the Set'),
          value: `sorted(spec.attributes.keys())\n\n→ ${pyList(written(stage, CRATE))}`,
          note: t('Le spec a gagné un attribut. `stage.Save()` écrit le layer sur le disque.', 'The spec gained an attribute. `stage.Save()` writes the layer to disk.'),
          blocks: [{ kind: 'sketch', stage, mark: [CRATE], bounds: [-4.5, -1.5, 2.5, 4.5] }],
        },
      ];
    },
  },
  python: { source, file: 'python/lecons/07_layer.py' },
  lexicon: ['layer', 'rootLayer', 'opinion', 'primSpec', 'sdf', 'authored', 'fallback'],
  reference: { label: 'Layer (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-layer' },
  texts: {
    fr: {
      title: 'Un layer, des opinions',
      ideas: [
        "**Un {{terme:layer}} est un fichier de scène et ce qu'il contient.**\n\n`shot.usda` est un {{ciel:layer}}. Le {{turquoise:stage}} l'a ouvert : c'est son {{terme:root layer}}.",
        "**Un layer ne contient que des {{terme:opinions}}.**\n\nUne opinion dit qu'un {{or:prim}} existe, quel est son {{violet:type}}, ou combien vaut un {{orange:attribut}}. Ce que personne n'a écrit n'est pas dans le layer.",
        "**Le {{turquoise:stage}} cherche d'abord une opinion, puis le fallback du schéma.**\n\nLa {{rose:valeur}} d'un attribut vient du layer quand il en écrit une. Sinon elle vient du {{violet:schéma}}, et le layer n'en garde aucune trace.",
        "**`Usd` lit la scène, `Sdf` lit un layer.**\n\nLe {{or:prim}} du stage répond avec son schéma et ses fallbacks. Le {{terme:prim spec}} du layer ne rend que ce que ce layer écrit pour ce prim.",
      ],
      cases: [
        { title: 'Le root layer', text: 'Le {{turquoise:stage}} garde la main sur le {{ciel:layer}} qu\'il a ouvert.', worked: 'rootLayer' },
        { title: 'Un prim spec', text: 'Le même path, demandé au layer puis au stage.', worked: 'primSpec' },
        { title: "D'où vient une valeur", text: '`GetResolveInfo` dit où le stage a trouvé la {{rose:valeur}} qu\'il rend.', worked: 'valueSource' },
        { title: 'Écrire une opinion', text: 'Tous les `Set` des leçons précédentes ont écrit des opinions dans ce layer.', worked: 'writeOpinion' },
      ],
      code:
        "`stage.GetRootLayer()` rend le {{ciel:layer}} que le stage a ouvert : un objet `Sdf.Layer`. `Sdf` est le module qui lit et écrit les layers, sans schéma ni fallback.\n\n`layer.GetPrimAtPath(path)` rend un {{terme:prim spec}} : `spec.specifier`, `spec.typeName` et `spec.attributes`, les attributs que ce layer écrit. `spec.attributes[name].default` est la {{rose:valeur}} par défaut écrite.\n\n`attribute.GetResolveInfo().GetSource()` dit d'où le stage tire la valeur : `Usd.ResolveInfoSourceDefault` ou `Usd.ResolveInfoSourceTimeSamples` pour une opinion d'un layer, `Usd.ResolveInfoSourceFallback` pour le schéma. `GetResolveInfo(time code)` répond pour un time code.\n\n`layer.ExportToString()` rend le texte du layer. `stage.Save()` l'écrit sur le disque.",
      render:
        "Choisis un {{or:prim}} : le cadre « Dans le layer » montre son prim spec, ce que `shot.usda` écrit pour lui. Change une {{rose:valeur}} dans le tableau : une ligne s'ajoute au {{ciel:layer}}. `Clear()` retire la valeur du layer, et la lecture retombe sur le fallback.",
      backstage:
        "Le texte de `shot.usda` : chaque ligne est une opinion. Ajoute `double radius = 2` dans `Ball` : dans le tableau, `radius` passe du fallback au {{ciel:fichier}}. Retire la ligne `double size = 2` de `Crate` : sa taille ne change pas, mais elle vient maintenant du schéma.",
      params: {},
    },
    en: {
      title: 'One layer, many opinions',
      ideas: [
        '**A {{terme:layer}} is a scene file and what it contains.**\n\n`shot.usda` is a {{ciel:layer}}. The {{turquoise:stage}} opened it: it is its {{terme:root layer}}.',
        '**A layer contains nothing but {{terme:opinions}}.**\n\nAn opinion says that a {{or:prim}} exists, what its {{violet:type}} is, or what an {{orange:attribute}} is worth. What nobody wrote is not in the layer.',
        '**The {{turquoise:stage}} looks for an opinion first, then for the fallback of the schema.**\n\nThe {{rose:value}} of an attribute comes from the layer when it writes one. Otherwise it comes from the {{violet:schema}}, and the layer keeps no trace of it.',
        '**`Usd` reads the scene, `Sdf` reads a layer.**\n\nThe {{or:prim}} of the stage answers with its schema and its fallbacks. The {{terme:prim spec}} of the layer only returns what this layer writes for that prim.',
      ],
      cases: [
        { title: 'The root layer', text: 'The {{turquoise:stage}} keeps hold of the {{ciel:layer}} it opened.', worked: 'rootLayer' },
        { title: 'A prim spec', text: 'The same path, asked of the layer and then of the stage.', worked: 'primSpec' },
        { title: 'Where a value comes from', text: '`GetResolveInfo` tells where the stage found the {{rose:value}} it returns.', worked: 'valueSource' },
        { title: 'Write an opinion', text: 'Every `Set` of the previous lessons wrote opinions in this layer.', worked: 'writeOpinion' },
      ],
      code:
        '`stage.GetRootLayer()` returns the {{ciel:layer}} the stage opened: an `Sdf.Layer` object. `Sdf` is the module that reads and writes layers, with no schema and no fallback.\n\n`layer.GetPrimAtPath(path)` returns a {{terme:prim spec}}: `spec.specifier`, `spec.typeName` and `spec.attributes`, the attributes this layer writes. `spec.attributes[name].default` is the default {{rose:value}} written.\n\n`attribute.GetResolveInfo().GetSource()` tells where the stage takes the value from: `Usd.ResolveInfoSourceDefault` or `Usd.ResolveInfoSourceTimeSamples` for an opinion of a layer, `Usd.ResolveInfoSourceFallback` for the schema. `GetResolveInfo(time code)` answers for a time code.\n\n`layer.ExportToString()` returns the text of the layer. `stage.Save()` writes it to disk.',
      render:
        'Pick a {{or:prim}}: the “In the layer” frame shows its prim spec, what `shot.usda` writes for it. Change a {{rose:value}} in the table: a line is added to the {{ciel:layer}}. `Clear()` removes the value from the layer, and the read falls back on the fallback.',
      backstage:
        'The text of `shot.usda`: every line is an opinion. Add `double radius = 2` in `Ball`: in the table, `radius` goes from fallback to {{ciel:file}}. Remove the line `double size = 2` from `Crate`: its size does not change, but it now comes from the schema.',
      params: {},
    },
  },
};

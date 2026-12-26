import { getAttribute, setAttribute } from '../../engine/attributes';
import type { Stage } from '../../engine/stage';
import { computeLocalToWorldTransform, extractTranslation, opName } from '../../engine/xform';
import type { LessonModule } from '../types';
import { endStage } from '../result';
import { lesson as transformsLesson } from '../05-transforms';
import source from '../../../python/lecons/06_animation.py?raw';

export const PROPS = '/Set/Props';
export const BALL = '/Set/Props/Ball';
export const CRATE = '/Set/Props/Crate';
export const TRANSLATE = opName('translate');

/** Les time codes des trois time samples de Ball, et ceux qui bornent le plan. */
export const TIMES = [1, 4, 7] as const;
export const START = 1;
export const END = 7;

/** Ce que le lecteur change dans les cas pratiques ; les valeurs par défaut sont celles du script. */
export interface AnimChoices {
  /** La hauteur de Ball au time sample du milieu : le `y` de sa translation. */
  peak: number;
  /** Le time code où les cas pratiques lisent la valeur. */
  time: number;
}
export const DEFAULTS: AnimChoices = { peak: 5, time: 2 };

/** Le stage que le script ouvre : `shot.usda`, tel que la leçon 5 l'a laissé. */
export function startStage(): Stage {
  return endStage(transformsLesson);
}

/**
 * Le stage après les `steps` premières étapes du script :
 * 0, la scène de la leçon 5 ; 1, les trois time samples de Ball ; 2, la plage du plan.
 */
export function buildStage(steps = 2, choices: AnimChoices = DEFAULTS): Stage {
  const stage = startStage();
  const ball = stage.getPrimAtPath(BALL)!;
  if (steps >= 1) {
    setAttribute(ball, TRANSLATE, [0, 2, 0], TIMES[0]);
    setAttribute(ball, TRANSLATE, [0, choices.peak, 0], TIMES[1]);
    setAttribute(ball, TRANSLATE, [0, 2, 0], TIMES[2]);
  }
  if (steps >= 2) {
    stage.startTimeCode = START;
    stage.endTimeCode = END;
  }
  return stage;
}

export const lesson: LessonModule = {
  id: 'animation',
  order: 6,
  // Pas de réglages : le time code et la hauteur se changent là où on les lit.
  params: [],
  start: startStage,
  stage: () => buildStage(),
  // Ce que le script range dans `results` : les time codes, cinq lectures, une taille sans animation, la plage, une place dans le monde.
  results: (stage) => {
    const ball = stage.getPrimAtPath(BALL)!;
    const read = (time?: number, held = false) => getAttribute(ball, TRANSLATE, time, held ? 'held' : 'linear')!.value;
    return [
      getAttribute(ball, TRANSLATE)!.timeSamples.map(([time]) => time),
      read(2),
      read(4),
      read(8),
      read(2, true),
      read(),
      getAttribute(stage.getPrimAtPath(CRATE)!, 'size', 4)!.value,
      [stage.getStartTimeCode(), stage.getEndTimeCode(), stage.getTimeCodesPerSecond()],
      extractTranslation(computeLocalToWorldTransform(stage, ball, 4)),
    ];
  },
  showAttributes: true,
  showTime: true,
  focusPrim: BALL,
  ideaFigures: ['timeSamples', 'interpolation', 'defaultValue', 'timeRange'],
  formulaFigure: 'interpolationFormula',
  ideaCaptures: [
    {
      src: '/captures/animation-time-samples.png',
      width: 860,
      height: 80,
      caption: {
        fr: "`Ball` dans usdview : la ligne de `xformOp:translate` est verte, la couleur des {{rose:valeurs}} lues dans des time samples. Celle de `xformOpOrder` est bleue, la couleur d'une valeur par défaut.",
        en: '`Ball` in usdview: the row of `xformOp:translate` is green, the colour of {{rose:values}} read from time samples. The row of `xformOpOrder` is blue, the colour of a default value.',
      },
    },
    null,
    null,
    {
      src: '/captures/animation-timeline.png',
      width: 1040,
      height: 176,
      caption: {
        fr: 'Le bas de la fenêtre de usdview : la plage du plan à gauche et à droite de la réglette, le time code courant dans la case « Frame ».',
        en: 'The bottom of the usdview window: the range of the shot on the left and right of the slider, the current time code in the “Frame” field.',
      },
    },
  ],
  python: { source, file: 'python/lecons/06_animation.py' },
  lexicon: ['timeSample', 'timeCode', 'interpolation', 'defaultValue', 'timeCodeRange', 'timeCodesPerSecond'],
  reference: { label: 'Time-sampled values (glossaire OpenUSD)', url: 'https://openusd.org/release/glossary.html#usdglossary-timesample' },
  texts: {
    fr: {
      title: 'Valeurs animées',
      ideas: [
        "**Un {{orange:attribut}} peut porter une valeur par {{terme:time code}} : ses {{terme:time samples}}.**\n\nLe {{ciel:fichier}} les écrit sous l'attribut, un time code et sa {{rose:valeur}} par ligne.",
        "**Entre deux time samples, USD {{terme:interpole}} la valeur.**\n\nElle va en ligne droite d'un time sample au suivant, ou reste tenue si le {{turquoise:stage}} le demande. Avant le premier et après le dernier, elle ne bouge plus.",
        "**La {{terme:valeur par défaut}} reste à part.**\n\nUne lecture sans time code la rend, une lecture à un time code rend les time samples. Un attribut sans time sample rend sa valeur par défaut à tous les time codes.",
        "**Le {{ciel:fichier}} écrit aussi la plage du plan et sa cadence.**\n\n`startTimeCode` et `endTimeCode` bornent le plan, `timeCodesPerSecond` compte les time codes d'une seconde. Tant que cette cadence est celle des images, un time code est un numéro de frame.",
      ],
      formulaSection: {
        expr: '`v = v0 + (v1 − v0) × (t − t0) ÷ (t1 − t0)`',
        read: "La {{rose:valeur}} lue au time code `t` : celle du time sample précédent, plus la part du chemin déjà parcourue vers le suivant.",
        terms: [
          { sym: '`t`', name: 'time code demandé', text: "Celui que reçoit `Get(t)`. Il n'a pas besoin d'être entier." },
          { sym: '`t0`, `t1`', name: 'time samples voisins', text: 'Les time codes des deux time samples qui encadrent `t`. `attribute.GetBracketingTimeSamples(t)` les rend.' },
          { sym: '`v0`, `v1`', name: 'leurs valeurs', text: 'Les {{rose:valeurs}} que le {{ciel:fichier}} écrit à ces deux time codes.' },
          { sym: '`v`', name: 'valeur lue', text: 'Pour la hauteur de Ball au time code 2 : `2 + (5 − 2) × (2 − 1) ÷ (4 − 1) = 3`. Chaque composante se calcule à part.' },
        ],
      },
      cases: [
        {
          title: 'Écrire des time samples',
          text: "`Set(value, time code)` écrit un {{terme:time sample}}. Le même `Set`, sans time code, écrit la {{rose:valeur}} par défaut.",
          worked: 'writeSamples',
        },
        {
          title: 'Lire à un time code',
          text: "`Get(time code)` lit la {{rose:valeur}} à ce time code, qu'un time sample s'y trouve ou non.",
          worked: 'readAtTime',
        },
        {
          title: 'La valeur par défaut',
          text: "`Get()` sans time code ne regarde pas les time samples. Le {{ciel:fichier}} garde les deux.",
          worked: 'defaultValueCases',
        },
        {
          title: 'La plage du plan',
          text: 'Le premier et le dernier time code du plan sont des métadonnées du {{ciel:fichier}}, écrites en tête.',
          worked: 'timeRangeCases',
        },
      ],
      code:
        "`attribute.Set(value, time code)` écrit un {{terme:time sample}}. `attribute.GetTimeSamples()` rend la liste des time codes écrits.\n\n`attribute.Get(time code)` lit la {{rose:valeur}} à ce time code : interpolée entre deux time samples, tenue avant le premier et après le dernier. `attribute.Get()` sans time code rend la valeur par défaut. C'est ce que demandait `Usd.TimeCode.Default()` dans la leçon [Transformations](/fr/transforms).{{note:Un time sample ne porte pas de tangente. Les versions récentes d'USD savent aussi écrire une courbe à tangentes sur un attribut, une spline : ce parcours s'en tient aux time samples.}}\n\n`stage.SetInterpolationType(type)` choisit entre `Usd.InterpolationTypeLinear` et `Usd.InterpolationTypeHeld`. C'est un réglage du {{turquoise:stage}} ouvert : le {{ciel:fichier}} ne l'écrit pas.\n\n`stage.SetStartTimeCode(time code)` et `stage.SetEndTimeCode(time code)` écrivent la plage du plan. `stage.GetTimeCodesPerSecond()` rend la cadence, 24 tant que le fichier n'en écrit pas d'autre.\n\n`xform.ComputeLocalToWorldTransform(time code)` rend la place du {{or:prim}} dans le monde à ce time code.",
      render:
        "Déplace le curseur de temps : Ball suit ses {{terme:time samples}}. Passe l'interpolation sur held : elle saute d'une {{rose:valeur}} à la suivante. Le tableau lit les {{orange:attributs}} du {{or:prim}} choisi au time code du curseur, et dit d'où vient chaque valeur.",
      backstage:
        "Le {{ciel:fichier .usda}} écrit les time samples entre accolades, sous la {{rose:valeur}} par défaut. Change la valeur du time code 4, ou ajoute la ligne `10: (0, 2, 0),` : la vue 3D suit le curseur. Retire `startTimeCode` et `endTimeCode` : le curseur se cale sur les time samples.",
      params: {},
    },
    en: {
      title: 'Animated values',
      ideas: [
        '**An {{orange:attribute}} can hold one value per {{terme:time code}}: its {{terme:time samples}}.**\n\nThe {{ciel:file}} writes them under the attribute, one time code and its {{rose:value}} per line.',
        '**Between two time samples, USD {{terme:interpolates}} the value.**\n\nIt goes in a straight line from one time sample to the next, or stays held if the {{turquoise:stage}} asks for it. Before the first and after the last, it no longer moves.',
        '**The {{terme:default value}} stays apart.**\n\nA read with no time code returns it, a read at a time code returns the time samples. An attribute with no time sample returns its default value at every time code.',
        '**The {{ciel:file}} also writes the range of the shot and its rate.**\n\n`startTimeCode` and `endTimeCode` bound the shot, `timeCodesPerSecond` counts the time codes in one second. As long as that rate is the frame rate, a time code is a frame number.',
      ],
      formulaSection: {
        expr: '`v = v0 + (v1 − v0) × (t − t0) ÷ (t1 − t0)`',
        read: 'The {{rose:value}} read at time code `t`: that of the previous time sample, plus the share of the way already covered towards the next one.',
        terms: [
          { sym: '`t`', name: 'requested time code', text: 'The one `Get(t)` receives. It does not have to be a whole number.' },
          { sym: '`t0`, `t1`', name: 'neighbouring time samples', text: 'The time codes of the two time samples around `t`. `attribute.GetBracketingTimeSamples(t)` returns them.' },
          { sym: '`v0`, `v1`', name: 'their values', text: 'The {{rose:values}} the {{ciel:file}} writes at those two time codes.' },
          { sym: '`v`', name: 'value read', text: 'For the height of Ball at time code 2: `2 + (5 − 2) × (2 − 1) ÷ (4 − 1) = 3`. Each component is computed on its own.' },
        ],
      },
      cases: [
        {
          title: 'Write time samples',
          text: '`Set(value, time code)` writes a {{terme:time sample}}. The same `Set`, with no time code, writes the default {{rose:value}}.',
          worked: 'writeSamples',
        },
        {
          title: 'Read at a time code',
          text: '`Get(time code)` reads the {{rose:value}} at that time code, whether a time sample sits there or not.',
          worked: 'readAtTime',
        },
        {
          title: 'The default value',
          text: '`Get()` with no time code does not look at the time samples. The {{ciel:file}} keeps both.',
          worked: 'defaultValueCases',
        },
        {
          title: 'The range of the shot',
          text: 'The first and the last time code of the shot are metadata of the {{ciel:file}}, written at its top.',
          worked: 'timeRangeCases',
        },
      ],
      code:
        '`attribute.Set(value, time code)` writes a {{terme:time sample}}. `attribute.GetTimeSamples()` returns the list of time codes written.\n\n`attribute.Get(time code)` reads the {{rose:value}} at that time code: interpolated between two time samples, held before the first and after the last. `attribute.Get()` with no time code returns the default value. That is what `Usd.TimeCode.Default()` asked for in the [Transforms](/en/transforms) lesson.{{note:A time sample holds no tangent. Recent versions of USD can also write a curve with tangents on an attribute, a spline: this course sticks to time samples.}}\n\n`stage.SetInterpolationType(type)` picks between `Usd.InterpolationTypeLinear` and `Usd.InterpolationTypeHeld`. It is a setting of the open {{turquoise:stage}}: the {{ciel:file}} does not write it.\n\n`stage.SetStartTimeCode(time code)` and `stage.SetEndTimeCode(time code)` write the range of the shot. `stage.GetTimeCodesPerSecond()` returns the rate, 24 as long as the file writes no other.\n\n`xform.ComputeLocalToWorldTransform(time code)` returns the place of the {{or:prim}} in the world at that time code.',
      render:
        'Move the time slider: Ball follows its {{terme:time samples}}. Switch the interpolation to held: it jumps from one {{rose:value}} to the next. The table reads the {{orange:attributes}} of the chosen {{or:prim}} at the time code of the slider, and says where each value comes from.',
      backstage:
        'The {{ciel:.usda file}} writes the time samples between braces, under the default {{rose:value}}. Change the value at time code 4, or add the line `10: (0, 2, 0),`: the 3D view follows the slider. Remove `startTimeCode` and `endTimeCode`: the slider snaps to the time samples.',
      params: {},
    },
  },
};

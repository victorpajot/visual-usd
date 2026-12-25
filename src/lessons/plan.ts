/**
 * Le sommaire du parcours : trois parties, cinq chapitres, une ligne par leçon. Une leçon est « prête » dès qu'un
 * module du registre porte son numéro ; les autres s'affichent grisées (« bientôt »).
 */
import { lessons } from './registry';
import type { LessonModule, Locale } from './types';

type T = Record<Locale, string>;
const t = (fr: string, en: string): T => ({ fr, en });

const CHAPTERS: { title: T; lessons: { title: T; teaser: T }[] }[] = [
  {
    title: t('La scène', 'The scene'),
    lessons: [
      { title: t('Le stage et ses prims', 'The stage and its prims'), teaser: t('La scène, son arbre de prims, leurs paths et leurs types.', 'The scene, its tree of prims, their paths and types.') },
      { title: t('Attributs et types de valeurs', 'Attributes and value types'), teaser: t('Ce qu\'un prim porte : un rayon, une couleur, une visibilité.', 'What a prim carries: a radius, a colour, a visibility.') },
      { title: t('Paths et hiérarchie', 'Paths and hierarchy'), teaser: t('Adresser un prim, un attribut, un parent.', 'Addressing a prim, an attribute, a parent.') },
      { title: t('Schémas et classes Python', 'Schemas and Python classes'), teaser: t('Ce que fait UsdGeom.Xformable(prim) : classes, héritage, API schemas.', 'What UsdGeom.Xformable(prim) does: classes, inheritance, API schemas.') },
      { title: t('Transformations', 'Transforms'), teaser: t('Les xformOps et leur ordre.', 'xformOps and their order.') },
      { title: t('Valeurs animées', 'Animated values'), teaser: t('Les time samples et leur interpolation.', 'Time samples and their interpolation.') },
    ],
  },
  {
    title: t('Les layers', 'Layers'),
    lessons: [
      { title: t('Un layer, des opinions', 'A layer, opinions'), teaser: t('Un fichier donne son avis sur des valeurs.', 'A file states its opinion on values.') },
      { title: t('Sublayers et layer stack', 'Sublayers and the layer stack'), teaser: t('Empiler des fichiers : le plus fort gagne.', 'Stacking files: the strongest wins.') },
      { title: t('def, over, class', 'def, over, class'), teaser: t('Définir un prim, le modifier, ou en faire un modèle.', 'Define a prim, override it, or make it a template.') },
      { title: t('Session layer et edit target', 'Session layer and edit target'), teaser: t('Où vont les modifications que tu fais.', 'Where the edits you make are written.') },
    ],
  },
  {
    title: t('La composition', 'Composition'),
    lessons: [
      { title: t('References', 'References'), teaser: t('Amener un asset dans un plan, et le rôle du default prim.', 'Bringing an asset into a shot, and the role of the default prim.') },
      { title: t('Payloads', 'Payloads'), teaser: t('Une reference que l\'on peut décharger.', 'A reference that can be unloaded.') },
      { title: t('Variant sets', 'Variant sets'), teaser: t('Plusieurs versions dans un même asset.', 'Several versions inside one asset.') },
      { title: t('Inherits', 'Inherits'), teaser: t('Modifier d\'un coup tous les prims d\'une même classe.', 'Editing every prim of one class at once.') },
      { title: t('Specializes', 'Specializes'), teaser: t('Dériver un prim d\'un autre, en gardant la main.', 'Deriving one prim from another.') },
      { title: t('L\'ordre de force : LIVRPS', 'Strength order: LIVRPS'), teaser: t('Quand plusieurs arcs parlent, lequel gagne.', 'When several arcs speak, which one wins.') },
    ],
  },
  {
    title: t('Les assets en production', 'Assets in production'),
    lessons: [
      { title: t('Structure d\'un asset et kinds', 'Asset structure and kinds'), teaser: t('Component, group, assembly.', 'Component, group, assembly.') },
      { title: t('Purpose et visibilité', 'Purpose and visibility'), teaser: t('Proxy, render, guide : qui voit quoi.', 'Proxy, render, guide: who sees what.') },
      { title: t('Primvars et interpolation', 'Primvars and interpolation'), teaser: t('Des données par face, par point, par objet.', 'Data per face, per point, per object.') },
      { title: t('Instances', 'Instances'), teaser: t('Un seul asset en mémoire, placé plusieurs fois.', 'One asset in memory, placed many times.') },
      { title: t('PointInstancer', 'PointInstancer'), teaser: t('Des milliers de copies dans un seul prim.', 'Thousands of copies in a single prim.') },
      { title: t('Collections', 'Collections'), teaser: t('Désigner un ensemble de prims.', 'Naming a set of prims.') },
    ],
  },
  {
    title: t('Lighting et rendu', 'Lighting and rendering'),
    lessons: [
      { title: t('Matériaux et bindings', 'Materials and bindings'), teaser: t('UsdShade : relier un matériau à une géométrie.', 'UsdShade: binding a material to geometry.') },
      { title: t('Lampes et light linking', 'Lights and light linking'), teaser: t('UsdLux : les lampes et ce qu\'elles éclairent.', 'UsdLux: lights and what they illuminate.') },
      { title: t('Render settings, AOV et LPE', 'Render settings, AOVs and LPEs'), teaser: t('UsdRender : décrire les images à produire.', 'UsdRender: describing the images to produce.') },
      { title: t('Hydra et les render delegates', 'Hydra and render delegates'), teaser: t('Du stage au moteur de rendu.', 'From the stage to the renderer.') },
    ],
  },
];

export interface PlanEntry {
  /** Numéro de la leçon dans le parcours. */
  n: number;
  title: T;
  teaser: T;
  /** Le module, si la leçon est prête. */
  lesson?: LessonModule;
}
export interface PlanChapter {
  n: number;
  title: T;
  entries: PlanEntry[];
}

let n = 0;
export const plan: PlanChapter[] = CHAPTERS.map((c, k) => ({
  n: k + 1,
  title: c.title,
  entries: c.lessons.map((l) => {
    n++;
    const order = n;
    return { n: order, ...l, lesson: lessons.find((m) => m.order === order) };
  }),
}));

export const planEntries: PlanEntry[] = plan.flatMap((c) => c.entries);

/** Les trois parties de la page d'accueil (Victor, 2026-12-25) : une tuile et une page chacune, un ou deux chapitres. */
export type PartNumber = 1 | 2 | 3;
export interface PlanPart {
  n: PartNumber;
  title: T;
  /** Ce que raconte la partie, en une phrase. */
  lead: T;
  chapters: PlanChapter[];
}
const part = (n: PartNumber, title: T, lead: T, chapters: number[]): PlanPart => ({ n, title, lead, chapters: plan.filter((c) => chapters.includes(c.n)) });
export const parts: PlanPart[] = [
  part(1, t('Décrire une scène', 'Describing a scene'), t('Les prims, leurs attributs, leur place dans l\'arbre, leurs transformations et leur animation.', 'Prims, their attributes, their place in the tree, their transforms and their animation.'), [1]),
  part(2, t('Assembler des fichiers', 'Assembling files'), t('Comment plusieurs fichiers forment une seule scène, et lequel décide de chaque valeur.', 'How several files make a single scene, and which one decides each value.'), [2, 3]),
  part(3, t('Produire des images', 'Producing images'), t('Organiser les assets d\'un plan, les éclairer et les envoyer au moteur de rendu.', 'Organising the assets of a shot, lighting them and sending them to the renderer.'), [4, 5]),
];

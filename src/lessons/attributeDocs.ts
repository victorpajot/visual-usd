/**
 * Ce que fait chaque attribut des schémas du mini moteur (src/engine/schemas.ts), en une ou deux phrases.
 * Les tableaux d'attributs l'affichent quand on touche le nom de l'attribut.
 *
 * Un test vérifie que chaque attribut des schémas a son explication (tests/engine.test.ts).
 */
import type { Locale } from './types';

export const ATTRIBUTE_DOCS: Record<string, Record<Locale, string>> = {
  axis: {
    fr: "L'axe le long duquel la forme est dressée : `X`, `Y` ou `Z`.",
    en: 'The axis along which the shape stands: `X`, `Y` or `Z`.',
  },
  doubleSided: {
    fr: '`True` : la surface se voit des deux côtés. `False` : un moteur de rendu peut ignorer les faces vues de dos.',
    en: '`True`: the surface is visible from both sides. `False`: a renderer may skip faces seen from behind.',
  },
  extent: {
    fr: "La boîte englobante de la géométrie dans son espace local, donnée par deux coins. Les logiciels s'en servent pour cadrer et pour écarter ce qui est hors champ, sans lire la géométrie. `Set` sur `radius` ne la recalcule pas.",
    en: 'The bounding box of the geometry in its local space, given by two corners. Applications use it to frame and to cull what is out of view, without reading the geometry. `Set` on `radius` does not recompute it.',
  },
  height: {
    fr: 'La longueur de la forme le long de son axe.',
    en: 'The length of the shape along its axis.',
  },
  orientation: {
    fr: 'Le sens dans lequel les faces sont décrites, donc le côté vers lequel pointe la normale. `leftHanded` retourne la surface, comme « Opposite » sur une shape Maya.',
    en: 'The winding order of the faces, hence the side the normal points to. `leftHanded` flips the surface, like "Opposite" on a Maya shape.',
  },
  'primvars:displayColor': {
    fr: "La couleur du prim dans un viewport, quand aucun material ne lui est assigné. C'est un tableau : une seule couleur ici, mais il peut en porter une par face ou par point.",
    en: 'The colour of the prim in a viewport, when no material is assigned to it. It is an array: a single colour here, but it can hold one per face or per point.',
  },
  'primvars:displayOpacity': {
    fr: "L'opacité du prim dans un viewport, de 0 (transparent) à 1 (opaque). Comme la couleur, c'est un tableau.",
    en: 'The opacity of the prim in a viewport, from 0 (transparent) to 1 (opaque). Like the colour, it is an array.',
  },
  purpose: {
    fr: 'À quoi sert le prim : `render` pour la géométrie du rendu final, `proxy` pour sa version légère de viewport, `guide` pour les aides visuelles, `default` pour tout le reste. Le viewport et le moteur de rendu choisissent chacun les purposes qu\'ils montrent.',
    en: 'What the prim is for: `render` for final-render geometry, `proxy` for its lightweight viewport version, `guide` for visual helpers, `default` for everything else. The viewport and the renderer each choose which purposes they show.',
  },
  radius: {
    fr: 'Le rayon de la forme, dans son espace local.',
    en: 'The radius of the shape, in its local space.',
  },
  size: {
    fr: "La longueur d'un côté du cube.",
    en: 'The length of one side of the cube.',
  },
  visibility: {
    fr: "`invisible` masque le prim et tous ses descendants. `inherited` suit le parent : le prim se voit tant qu'aucun de ses ancêtres n'est invisible.",
    en: '`invisible` hides the prim and all its descendants. `inherited` follows the parent: the prim shows as long as none of its ancestors is invisible.',
  },
  xformOpOrder: {
    fr: "La liste des xformOps à appliquer, dans l'ordre. Sans valeur, le prim n'est pas transformé ; un op écrit sur le prim mais absent de la liste est ignoré.",
    en: 'The list of the xformOps to apply, in order. With no value, the prim is not transformed; an op written on the prim but missing from the list is ignored.',
  },
  'xformOp:translate': {
    fr: 'Une translation : le déplacement en X, Y et Z, en unités de la scène. Elle agit si `xformOpOrder` la cite.',
    en: 'A translation: the move along X, Y and Z, in scene units. It acts if `xformOpOrder` lists it.',
  },
  'xformOp:rotateXYZ': {
    fr: "Une rotation, en degrés : autour de X, puis de Y, puis de Z. Elle agit si `xformOpOrder` la cite.",
    en: 'A rotation, in degrees: around X, then Y, then Z. It acts if `xformOpOrder` lists it.',
  },
  'xformOp:scale': {
    fr: 'Une échelle : le facteur en X, Y et Z, 1 laissant la taille telle quelle. Elle agit si `xformOpOrder` la cite.',
    en: 'A scale: the factor along X, Y and Z, 1 leaving the size as it is. It acts if `xformOpOrder` lists it.',
  },
};

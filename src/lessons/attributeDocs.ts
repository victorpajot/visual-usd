/**
 * Ce que fait chaque attribut des schémas du mini moteur (src/engine/schemas.ts), en une ou deux phrases.
 * Les tableaux d'attributs l'affichent quand on touche le nom de l'attribut.
 *
 * Un test vérifie que chaque attribut des schémas a son explication (tests/engine.test.ts).
 */
import type { Locale } from './types';

export const ATTRIBUTE_DOCS: Record<string, Record<Locale, string>> = {
  'info:id': {
    fr: "Le nom du shader à exécuter, que le moteur de rendu reconnaît : `UsdPreviewSurface` est le shader de prévisualisation que décrit la spécification USD.",
    en: 'The name of the shader to run, which the renderer recognises: `UsdPreviewSurface` is the preview shader that the USD specification describes.',
  },
  'info:implementationSource': {
    fr: "Où trouver le shader : par son nom dans `info:id` (`id`), dans un fichier (`sourceAsset`) ou dans du code écrit sur le prim (`sourceCode`).",
    en: 'Where to find the shader: by its name in `info:id` (`id`), in a file (`sourceAsset`) or in code written on the prim (`sourceCode`).',
  },
  'inputs:diffuseColor': {
    fr: "La couleur de la surface, un réglage du shader `UsdPreviewSurface`. La vue 3D de ce site peint la géométrie de cette couleur.",
    en: 'The colour of the surface, a setting of the `UsdPreviewSurface` shader. The 3D view of this site paints the geometry with this colour.',
  },
  aspectRatioConformPolicy: {
    fr: "Que faire quand le rapport largeur sur hauteur de l'image n'est pas celui de l'ouverture de la caméra : agrandir l'ouverture (`expandAperture`), la rogner (`cropAperture`), ou ajuster une de ses dimensions ou les pixels.",
    en: 'What to do when the width to height ratio of the image is not the one of the camera aperture: expand the aperture (`expandAperture`), crop it (`cropAperture`), or adjust one of its dimensions or the pixels.',
  },
  dataType: {
    fr: "Le type des valeurs de cet AOV, nommé comme un type de valeur USD : `color3f` pour une couleur, `float` pour un nombre par pixel.",
    en: 'The type of the values of this AOV, named like a USD value type: `color3f` for a colour, `float` for one number per pixel.',
  },
  dataWindowNDC: {
    fr: "La région de l'image que le moteur de rendu calcule : xmin, ymin, xmax, ymax, où 0 et 1 sont les bords de l'ouverture. `(0, 0, 1, 1)` : toute l'image.",
    en: 'The region of the image that the renderer computes: xmin, ymin, xmax, ymax, where 0 and 1 are the edges of the aperture. `(0, 0, 1, 1)`: the whole image.',
  },
  disableDepthOfField: {
    fr: 'Vrai : le rendu se fait sans profondeur de champ, quel que soit le réglage de la caméra.',
    en: 'True: the render is done with no depth of field, whatever the camera says.',
  },
  disableMotionBlur: {
    fr: "Vrai : le rendu se fait sans flou de mouvement. L'obturateur de la caméra ne prend qu'un échantillon, au time code courant.",
    en: 'True: the render is done with no motion blur. The camera shutter takes a single sample, at the current time code.',
  },
  includedPurposes: {
    fr: "Les purposes que ce rendu dessine. Seuls les prims dont le purpose est dans la liste sont rendus : `default` et `render` par défaut.",
    en: 'The purposes that this render draws. Only prims whose purpose is in the list are rendered: `default` and `render` by default.',
  },
  instantaneousShutter: {
    fr: 'Ancien nom de `disableMotionBlur`, gardé pour les vieux fichiers. Utiliser `disableMotionBlur`.',
    en: 'Former name of `disableMotionBlur`, kept for old files. Use `disableMotionBlur`.',
  },
  materialBindingPurposes: {
    fr: "Les purposes de binding que ce rendu suit, dans l'ordre : un material relié pour `full` passe avant le binding ordinaire, noté par la chaîne vide.",
    en: 'The binding purposes that this render follows, in order: a material bound for `full` comes before the ordinary binding, noted by the empty string.',
  },
  pixelAspectRatio: {
    fr: "Le rapport largeur sur hauteur d'un pixel de l'image. 1 : des pixels carrés.",
    en: 'The width to height ratio of one pixel of the image. 1: square pixels.',
  },
  productName: {
    fr: "Le nom de l'image à écrire. Le moteur de rendu et les outils du pipeline s'en servent, par exemple comme nom de fichier.",
    en: 'The name of the image to write. The renderer and the pipeline tools use it, for instance as the file name.',
  },
  productType: {
    fr: "Le genre d'image à produire : `raster`, une image ordinaire, ou `deepRaster`, une image deep.",
    en: 'The kind of image to produce: `raster`, an ordinary image, or `deepRaster`, a deep image.',
  },
  renderingColorSpace: {
    fr: "L'espace colorimétrique dans lequel le moteur de rendu calcule. Sans valeur, le moteur de rendu prend le sien.",
    en: 'The colour space in which the renderer computes. With no value, the renderer uses its own.',
  },
  resolution: {
    fr: "La résolution de l'image, en pixels : largeur, puis hauteur.",
    en: 'The resolution of the image, in pixels: width, then height.',
  },
  sourceName: {
    fr: "Ce que le moteur de rendu doit calculer pour cet AOV. `sourceType` dit comment lire ce nom : un nom que le moteur connaît, un primvar, ou une LPE.",
    en: 'What the renderer has to compute for this AOV. `sourceType` tells how to read this name: a name the renderer knows, a primvar, or an LPE.',
  },
  sourceType: {
    fr: "Comment lire `sourceName` : `raw`, un nom passé tel quel au moteur de rendu ; `primvar`, le nom d'un primvar ; `lpe`, une light path expression ; `intrinsic`, réservé à de futurs AOV communs à tous les moteurs.",
    en: 'How to read `sourceName`: `raw`, a name passed as is to the renderer; `primvar`, the name of a primvar; `lpe`, a light path expression; `intrinsic`, reserved for future AOVs common to all renderers.',
  },
  'inputs:angle': {
    fr: "Le diamètre angulaire d'une DistantLight, en degrés. Plus il est grand, moins ses rayons sont parallèles : les ombres sont plus douces. La vue 3D de ce site ne le montre pas.",
    en: 'The angular diameter of a DistantLight, in degrees. The larger it is, the less parallel its rays: shadows get softer. The 3D view of this site does not show it.',
  },
  'inputs:color': {
    fr: 'La couleur de la lumière émise par la lampe.',
    en: 'The colour of the light emitted by the light.',
  },
  'inputs:colorTemperature': {
    fr: 'La température de couleur de la lampe, en kelvins. Elle ne compte que si `inputs:enableColorTemperature` est vrai. La vue 3D de ce site ne la montre pas.',
    en: 'The colour temperature of the light, in kelvins. It only counts if `inputs:enableColorTemperature` is true. The 3D view of this site does not show it.',
  },
  'inputs:diffuse': {
    fr: "Un multiplicateur de l'effet de la lampe sur la réponse diffuse des materials. La vue 3D de ce site ne le montre pas.",
    en: 'A multiplier for the effect of the light on the diffuse response of materials. The 3D view of this site does not show it.',
  },
  'inputs:enableColorTemperature': {
    fr: 'Vrai : la lampe tient compte de `inputs:colorTemperature`.',
    en: 'True: the light takes `inputs:colorTemperature` into account.',
  },
  'inputs:exposure': {
    fr: "L'exposition de la lampe, en stops : sa lumière est multipliée par 2 puissance `exposure`. Un de plus double la lumière.",
    en: 'The exposure of the light, in stops: its light is multiplied by 2 to the power `exposure`. One more doubles the light.',
  },
  'inputs:intensity': {
    fr: "L'intensité de base de la lampe : sa lumière lui est proportionnelle. Son fallback est 1, sauf pour une DistantLight : 50000, pour approcher le soleil.",
    en: 'The base intensity of the light: its light is proportional to it. Its fallback is 1, except for a DistantLight: 50000, to approximate sunlight.',
  },
  'inputs:normalize': {
    fr: "Vrai : la puissance de la lampe est divisée par sa surface. Elle reste alors la même quand la taille de la lampe change. La vue 3D de ce site ne le montre pas.",
    en: 'True: the power of the light is divided by its surface area. It then stays the same when the size of the light changes. The 3D view of this site does not show it.',
  },
  'inputs:radius': {
    fr: 'Le rayon de la sphère qui émet. La vue 3D de ce site ne dessine pas les lampes.',
    en: 'The radius of the emitting sphere. The 3D view of this site does not draw lights.',
  },
  'inputs:specular': {
    fr: "Un multiplicateur de l'effet de la lampe sur la réponse spéculaire des materials. La vue 3D de ce site ne le montre pas.",
    en: 'A multiplier for the effect of the light on the specular response of materials. The 3D view of this site does not show it.',
  },
  'light:materialSyncMode': {
    fr: "Pour un prim qui émet et qui a un material : comment la lumière émise et le material se répondent. Sans effet sur une lampe sans material.",
    en: 'For a prim that emits and has a material: how the emitted light and the material respond to each other. No effect on a light with no material.',
  },
  'light:shaderId': {
    fr: 'Le nom du shader de la lampe, pour le moteur de rendu : par défaut, celui de son type.',
    en: 'The name of the shader of the light, for the renderer: by default, the one of its type.',
  },
  treatAsPoint: {
    fr: 'Vrai : un moteur de rendu peut traiter cette lampe comme un point, sans rayon.',
    en: 'True: a renderer may treat this light as a point, with no radius.',
  },
  'inputs:roughness': {
    fr: "La rugosité de la surface, de 0 (reflets nets) à 1 (reflets diffus), un réglage du shader `UsdPreviewSurface`. La vue 3D de ce site ne la montre pas.",
    en: 'The roughness of the surface, from 0 (sharp reflections) to 1 (blurry reflections), a setting of the `UsdPreviewSurface` shader. The 3D view of this site does not show it.',
  },
  'outputs:displacement': {
    fr: "La sortie « displacement » du material : on y branche le shader qui déplace la surface. Sans connexion, pas de displacement.",
    en: 'The "displacement" output of the material: the shader that displaces the surface is connected to it. With no connection, no displacement.',
  },
  'outputs:surface': {
    fr: "La sortie « surface » : sur un material, on y branche le shader qui décrit la surface ; sur un shader, c'est le résultat qu'il rend.",
    en: 'The "surface" output: on a material, the shader that describes the surface is connected to it; on a shader, it is the result it returns.',
  },
  'outputs:*:surface': {
    fr: "La sortie « surface » d'un render context : seul le moteur de rendu qui porte ce nom la lit, `glslfx` pour Storm. Les autres lisent la sortie universelle `outputs:surface`.",
    en: 'The "surface" output of a render context: only the renderer that carries this name reads it, `glslfx` for Storm. The others read the universal output `outputs:surface`.',
  },
  'outputs:volume': {
    fr: "La sortie « volume » du material : on y branche le shader qui décrit l'intérieur d'un volume. Sans connexion, pas de volume.",
    en: 'The "volume" output of the material: the shader that describes the inside of a volume is connected to it. With no connection, no volume.',
  },
  // Les attributs d'une collection portent son nom : `collection:hero:expansionRule`. L'étoile en tient lieu.
  'collection:*': {
    fr: "La collection elle-même. Un attribut sans valeur : il donne un path, comme `/Set.collection:hero`, par lequel une autre collection peut l'inclure.",
    en: 'The collection itself. An attribute with no value: it gives a path, like `/Set.collection:hero`, through which another collection can include it.',
  },
  'collection:lightLink': {
    fr: "La collection de ce que la lampe éclaire. Un attribut sans valeur : il donne un path, comme `/Set/Lights/Fill.collection:lightLink`.",
    en: 'The collection of what the light illuminates. An attribute with no value: it gives a path, like `/Set/Lights/Fill.collection:lightLink`.',
  },
  'collection:shadowLink': {
    fr: "La collection de ce qui projette une ombre sous cette lampe. Un attribut sans valeur : il donne un path, comme `/Set/Lights/Fill.collection:shadowLink`.",
    en: 'The collection of what casts a shadow under this light. An attribute with no value: it gives a path, like `/Set/Lights/Fill.collection:shadowLink`.',
  },
  'collection:*:expansionRule': {
    fr: "Jusqu'où va une inclusion : au prim nommé (`explicitOnly`), à ses descendants (`expandPrims`), ou à ses descendants et à leurs propriétés (`expandPrimsAndProperties`).",
    en: 'How far an inclusion goes: to the named prim (`explicitOnly`), to its descendants (`expandPrims`), or to its descendants and their properties (`expandPrimsAndProperties`).',
  },
  'collection:*:includeRoot': {
    fr: 'Vrai : le root `/` compte parmi les paths inclus. La collection contient alors tout le stage, moins ce que `excludes` retire.',
    en: 'True: the root `/` counts among the included paths. The collection then contains the whole stage, minus what `excludes` removes.',
  },
  'collection:*:membershipExpression': {
    fr: "Une expression de paths, comme `//Barrel*` : une autre façon de désigner les membres, lue quand `includes` n'a pas de cible.",
    en: 'A path expression, like `//Barrel*`: another way to describe the members, read when `includes` has no target.',
  },
  'collection:*:mode': {
    fr: "Ce que la collection lit pour trouver ses membres : ses relationships (`relationship`), son expression (`expression`), ou l'une ou l'autre selon ce qui est écrit (`automatic`).",
    en: 'What the collection reads to find its members: its relationships (`relationship`), its expression (`expression`), or one or the other depending on what is written (`automatic`).',
  },
  accelerations: {
    fr: "L'accélération de chaque point d'un mesh, ou de chaque copie d'un PointInstancer, pour un flou de mouvement courbe entre deux time samples.",
    en: 'The acceleration of each point of a mesh, or of each copy of a PointInstancer, for a curved motion blur between two time samples.',
  },
  angularVelocities: {
    fr: 'La vitesse de rotation de chaque copie, en degrés par seconde autour d\'un axe : le flou de mouvement d\'une copie qui tourne.',
    en: 'The rotation speed of each copy, in degrees per second around an axis: the motion blur of a spinning copy.',
  },
  ids: {
    fr: "Un numéro stable pour chaque copie, qui la suit d'un time sample à l'autre même si son rang change. Sans `ids`, l'id d'une copie est son rang.",
    en: 'A stable number for each copy, which follows it from one time sample to the next even if its rank changes. Without `ids`, the id of a copy is its rank.',
  },
  invisibleIds: {
    fr: 'Les ids des copies à ne pas dessiner. Les autres tableaux gardent leur taille : la copie existe toujours, cachée.',
    en: 'The ids of the copies not to draw. The other arrays keep their size: the copy still exists, hidden.',
  },
  orientations: {
    fr: "La rotation de chaque copie, en quaternion : la partie réelle, puis les trois imaginaires. Même rang que `positions`.",
    en: 'The rotation of each copy, as a quaternion: the real part, then the three imaginary ones. Same rank as `positions`.',
  },
  orientationsf: {
    fr: 'Comme `orientations`, en précision float au lieu de half. S\'il est écrit, il passe avant `orientations`.',
    en: 'Like `orientations`, in float precision instead of half. If written, it comes before `orientations`.',
  },
  positions: {
    fr: "La position de chaque copie, dans l'espace local du PointInstancer.",
    en: 'The position of each copy, in the local space of the PointInstancer.',
  },
  protoIndices: {
    fr: 'Pour chaque copie, le rang du prototype qu\'elle montre dans la liste `prototypes`. Sa longueur est le nombre de copies.',
    en: 'For each copy, the rank of the prototype it shows in the `prototypes` list. Its length is the number of copies.',
  },
  scales: {
    fr: "L'échelle de chaque copie sur ses trois axes. Même rang que `positions`.",
    en: 'The scale of each copy on its three axes. Same rank as `positions`.',
  },
  axis: {
    fr: "L'axe le long duquel la forme est dressée : `X`, `Y` ou `Z`.",
    en: 'The axis along which the shape stands: `X`, `Y` or `Z`.',
  },
  cornerIndices: {
    fr: 'Les points que la subdivision garde pointus, par leur numéro dans `points`.',
    en: 'The points that subdivision keeps sharp, by their index in `points`.',
  },
  cornerSharpnesses: {
    fr: 'La dureté de chaque point de `cornerIndices` : plus elle est grande, plus le coin reste pointu.',
    en: 'The sharpness of each point of `cornerIndices`: the larger, the sharper the corner stays.',
  },
  creaseIndices: {
    fr: 'Les arêtes que la subdivision garde vives : pour chaque pli, les numéros des points qu\'il suit.',
    en: 'The edges that subdivision keeps sharp: for each crease, the indices of the points it follows.',
  },
  creaseLengths: {
    fr: 'Le nombre de points de chaque pli de `creaseIndices`.',
    en: 'The number of points of each crease of `creaseIndices`.',
  },
  creaseSharpnesses: {
    fr: 'La dureté de chaque pli de `creaseIndices`.',
    en: 'The sharpness of each crease of `creaseIndices`.',
  },
  doubleSided: {
    fr: '`True` : la surface se voit des deux côtés. `False` : un moteur de rendu peut ignorer les faces vues de dos.',
    en: '`True`: the surface is visible from both sides. `False`: a renderer may skip faces seen from behind.',
  },
  extent: {
    fr: "La boîte englobante de la géométrie dans son espace local, donnée par deux coins. Les logiciels s'en servent pour cadrer et pour écarter ce qui est hors champ, sans lire la géométrie. `Set` sur `radius` ne la recalcule pas.",
    en: 'The bounding box of the geometry in its local space, given by two corners. Applications use it to frame and to cull what is out of view, without reading the geometry. `Set` on `radius` does not recompute it.',
  },
  faceVaryingLinearInterpolation: {
    fr: 'Comment la subdivision traite les primvars `faceVarying`, des UV par exemple, près des bords et des coins.',
    en: 'How subdivision treats `faceVarying` primvars, UVs for example, near boundaries and corners.',
  },
  faceVertexCounts: {
    fr: 'Le nombre de coins de chaque face. Sa longueur est le nombre de faces du mesh.',
    en: 'The number of corners of each face. Its length is the number of faces of the mesh.',
  },
  faceVertexIndices: {
    fr: 'Pour chaque coin de chaque face, le numéro de son point dans `points`. Les faces se suivent, dans l\'ordre de `faceVertexCounts`.',
    en: 'For each corner of each face, the index of its point in `points`. Faces follow one another, in the order of `faceVertexCounts`.',
  },
  guideVisibility: {
    fr: "Dit si la géométrie de `purpose` `guide`, sur ce prim et dessous, est visible : `inherited`, `invisible` ou `visible`. Son fallback est `invisible`. Apporté par l'API schema `VisibilityAPI`.",
    en: 'Tells whether geometry of `purpose` `guide`, on this prim and below, is visible: `inherited`, `invisible` or `visible`. Its fallback is `invisible`. Brought by the `VisibilityAPI` API schema.',
  },
  holeIndices: {
    fr: 'Les faces traitées comme des trous, par leur numéro : elles ne sont pas rendues.',
    en: 'The faces treated as holes, by their index: they are not rendered.',
  },
  interpolateBoundary: {
    fr: 'Comment la subdivision traite le bord d\'un mesh ouvert : `edgeAndCorner` garde les bords et les coins, `edgeOnly` arrondit les coins, `none` laisse le bord se rétracter.',
    en: 'How subdivision treats the boundary of an open mesh: `edgeAndCorner` keeps edges and corners, `edgeOnly` rounds the corners, `none` lets the boundary shrink.',
  },
  normals: {
    fr: 'Une normale par point, pour un mesh polygonal. Sur un mesh subdivisé, la subdivision calcule les normales et celles-ci ne servent pas.',
    en: 'One normal per point, for a polygonal mesh. On a subdivided mesh, subdivision computes the normals and these are not used.',
  },
  height: {
    fr: 'La longueur de la forme le long de son axe.',
    en: 'The length of the shape along its axis.',
  },
  points: {
    fr: 'La position de chaque point du mesh, dans son espace local. Les faces les désignent par leur numéro.',
    en: 'The position of each point of the mesh, in its local space. Faces refer to them by index.',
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
  proxyVisibility: {
    fr: "Dit si la géométrie de `purpose` `proxy`, sur ce prim et dessous, est visible. `inherited` : comme pour son parent. Apporté par l'API schema `VisibilityAPI`.",
    en: 'Tells whether geometry of `purpose` `proxy`, on this prim and below, is visible. `inherited`: same as for its parent. Brought by the `VisibilityAPI` API schema.',
  },
  purpose: {
    fr: 'À quoi sert le prim : `render` pour la géométrie du rendu final, `proxy` pour sa version légère de viewport, `guide` pour les aides visuelles, `default` pour tout le reste. Le viewport et le moteur de rendu choisissent chacun les purposes qu\'ils montrent.',
    en: 'What the prim is for: `render` for final-render geometry, `proxy` for its lightweight viewport version, `guide` for visual helpers, `default` for everything else. The viewport and the renderer each choose which purposes they show.',
  },
  radius: {
    fr: 'Le rayon de la forme, dans son espace local.',
    en: 'The radius of the shape, in its local space.',
  },
  renderVisibility: {
    fr: "Dit si la géométrie de `purpose` `render`, sur ce prim et dessous, est visible. `inherited` : comme pour son parent. Apporté par l'API schema `VisibilityAPI`.",
    en: 'Tells whether geometry of `purpose` `render`, on this prim and below, is visible. `inherited`: same as for its parent. Brought by the `VisibilityAPI` API schema.',
  },
  size: {
    fr: "La longueur d'un côté du cube.",
    en: 'The length of one side of the cube.',
  },
  subdivisionScheme: {
    fr: 'La subdivision appliquée au rendu : `catmullClark` (le fallback) lisse le mesh, `none` le garde polygonal, `loop` et `bilinear` sont deux autres règles.',
    en: 'The subdivision applied at render time: `catmullClark` (the fallback) smooths the mesh, `none` keeps it polygonal, `loop` and `bilinear` are two other rules.',
  },
  triangleSubdivisionRule: {
    fr: 'La règle appliquée aux triangles d\'un mesh subdivisé en `catmullClark` : `catmullClark` ou `smooth`.',
    en: 'The rule applied to the triangles of a mesh subdivided with `catmullClark`: `catmullClark` or `smooth`.',
  },
  velocities: {
    fr: 'La vitesse de chaque point d\'un mesh, ou de chaque copie d\'un PointInstancer, en unités par seconde : le flou de mouvement s\'en sert quand leur nombre change d\'un time sample à l\'autre.',
    en: 'The velocity of each point of a mesh, or of each copy of a PointInstancer, in units per second: motion blur uses it when their count changes from one time sample to the next.',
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

// Les autres types de xformOps : un axe seul, les autres ordres de rotation, le quaternion, la matrice.
const LISTED = { fr: 'Elle agit si `xformOpOrder` la cite.', en: 'It acts if `xformOpOrder` lists it.' };
for (const axis of ['X', 'Y', 'Z']) {
  ATTRIBUTE_DOCS[`xformOp:translate${axis}`] = {
    fr: `Une translation le long de ${axis} seul : un nombre, en unités de la scène. ${LISTED.fr}`,
    en: `A translation along ${axis} alone: one number, in scene units. ${LISTED.en}`,
  };
  ATTRIBUTE_DOCS[`xformOp:rotate${axis}`] = {
    fr: `Une rotation autour de ${axis} seul : un angle, en degrés. ${LISTED.fr}`,
    en: `A rotation around ${axis} alone: one angle, in degrees. ${LISTED.en}`,
  };
  ATTRIBUTE_DOCS[`xformOp:scale${axis}`] = {
    fr: `Une échelle le long de ${axis} seul : un facteur, 1 laissant la taille telle quelle. ${LISTED.fr}`,
    en: `A scale along ${axis} alone: one factor, 1 leaving the size as it is. ${LISTED.en}`,
  };
}
for (const [a, b, c] of ['XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX']) {
  ATTRIBUTE_DOCS[`xformOp:rotate${a}${b}${c}`] = {
    fr: `Une rotation, en degrés : autour de ${a}, puis de ${b}, puis de ${c}. La valeur reste rangée en (x, y, z). ${LISTED.fr}`,
    en: `A rotation, in degrees: around ${a}, then ${b}, then ${c}. The value is still stored as (x, y, z). ${LISTED.en}`,
  };
}
ATTRIBUTE_DOCS['xformOp:orient'] = {
  fr: `Une rotation écrite en quaternion : la partie réelle, puis les trois imaginaires. ${LISTED.fr}`,
  en: `A rotation written as a quaternion: the real part, then the three imaginary ones. ${LISTED.en}`,
};
ATTRIBUTE_DOCS['xformOp:transform'] = {
  fr: `Une matrice entière, quatre lignes de quatre nombres : translation, rotation et échelle en une seule valeur. La translation est dans la dernière ligne. ${LISTED.fr}`,
  en: `A whole matrix, four rows of four numbers: translation, rotation and scale in a single value. The translation is in the last row. ${LISTED.en}`,
};

/**
 * L'explication d'un attribut par son nom. Un attribut de collection porte le nom de sa collection
 * (`collection:hero:expansionRule`) : son explication est rangée sous `collection:*:expansionRule`.
 */
export function attributeDoc(name: string): Record<Locale, string> | undefined {
  if (ATTRIBUTE_DOCS[name]) return ATTRIBUTE_DOCS[name];
  const [prefix, , ...rest] = name.split(':');
  if (prefix === 'collection') return ATTRIBUTE_DOCS[['collection', '*', ...rest].join(':')];
  // La sortie d'un render context : `outputs:glslfx:surface` se lit comme `outputs:*:surface`.
  return prefix === 'outputs' && rest.length === 1 ? ATTRIBUTE_DOCS[['outputs', '*', ...rest].join(':')] : undefined;
}

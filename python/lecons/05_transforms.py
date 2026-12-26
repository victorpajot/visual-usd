from pxr import Usd, UsdGeom

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr UsdGeom.Xformable(prim) construit un objet Python qui pointe vers le prim : il porte les fonctions de transformation.
#fr AddTranslateOp() crée l'attribut xformOp:translate et ajoute son nom à xformOpOrder.
#fr Set((x, y, z)) écrit sa valeur : Ball monte de 2 et se pose sur Crate.
#en UsdGeom.Xformable(prim) builds a Python object that points to the prim: it carries the transform functions.
#en AddTranslateOp() creates the attribute xformOp:translate and adds its name to xformOpOrder.
#en Set((x, y, z)) writes its value: Ball goes up by 2 and sits on Crate.
ball = stage.GetPrimAtPath("/Set/Props/Ball")
ball_translation = UsdGeom.Xformable(ball).AddTranslateOp()
ball_translation.Set((0, 2, 0))

#fr Trois ops sur Pole : une translation, une rotation de 90 degrés autour de Z, une échelle.
#fr Chaque Add…Op() ajoute son op à la fin de xformOpOrder.
#en Three ops on Pole: a translation, a rotation of 90 degrees around Z, a scale.
#en Each Add…Op() adds its op at the end of xformOpOrder.
pole = stage.GetPrimAtPath("/Set/Pole")
xform = UsdGeom.Xformable(pole)
translation = xform.AddTranslateOp()
translation.Set((4, 0, 0))
rotation = xform.AddRotateXYZOp()
rotation.Set((0, 0, 90))
scale = xform.AddScaleOp()
scale.Set((2, 1, 2))

#fr GetOrderedXformOps() rend les ops que cite xformOpOrder, dans l'ordre.
#en GetOrderedXformOps() returns the ops that xformOpOrder lists, in order.
names = [op.GetOpName() for op in xform.GetOrderedXformOps()]
print(names)  # ['xformOp:translate', 'xformOp:rotateXYZ', 'xformOp:scale']

#fr SetXformOpOrder(ops) réécrit la liste. L'op scale n'y est plus : sa ligne reste dans le
#fr fichier, mais il n'est plus appliqué.
#en SetXformOpOrder(ops) rewrites the list. The scale op is no longer in it: its line stays in
#en the file, but it is no longer applied.
xform.SetXformOpOrder([translation, rotation])

#fr L'ordre compte. GetLocalTransformation() rend la matrice du prim par rapport à son parent,
#fr ExtractTranslation() la position qu'elle donne. Translate puis rotate : Pole tourne sur place.
#fr Rotate puis translate : il tourne autour de l'origine.
#en Order matters. GetLocalTransformation() returns the matrix of the prim relative to its parent,
#en ExtractTranslation() the position it gives. Translate then rotate: Pole turns in place.
#en Rotate then translate: it turns around the origin.
position_in_place = xform.GetLocalTransformation().ExtractTranslation()
xform.SetXformOpOrder([rotation, translation])
position_around_origin = xform.GetLocalTransformation().ExtractTranslation()
#fr Le premier nombre de la seconde position est un zéro, à l'arrondi du calcul près.
#en The first number of the second position is a zero, up to rounding in the computation.
print(position_in_place, position_around_origin)  # (4, 0, 0) (8.881784197001252e-16, 4, 0)
xform.SetXformOpOrder([translation, rotation])

#fr Le groupe Props est déplacé. Le fichier n'écrit rien de plus pour Ball : sa transformation
#fr locale ne change pas. ComputeLocalToWorldTransform(time) cumule celles de ses ancêtres.
#fr Usd.TimeCode.Default() demande la valeur hors animation.
#en The Props group is moved. The file writes nothing more for Ball: its local transform does
#en not change. ComputeLocalToWorldTransform(time) accumulates those of its ancestors.
#en Usd.TimeCode.Default() asks for the value outside of any animation.
props = stage.GetPrimAtPath("/Set/Props")
UsdGeom.Xformable(props).AddTranslateOp().Set((-2, 0, 0))
local = UsdGeom.Xformable(ball).GetLocalTransformation()
world = UsdGeom.Xformable(ball).ComputeLocalToWorldTransform(Usd.TimeCode.Default())
print(local.ExtractTranslation(), world.ExtractTranslation())  # (0, 2, 0) (-2, 2, 0)

results = [
    names,
    [str(name) for name in xform.GetXformOpOrderAttr().Get()],
    list(position_in_place),
    list(position_around_origin),
    list(local.ExtractTranslation()),
    list(world.ExtractTranslation()),
]

usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Save() écrit shot.usda : la leçon suivante continue cette scène.
#en Save() writes shot.usda: the next lesson carries on with this scene.
stage.Save()

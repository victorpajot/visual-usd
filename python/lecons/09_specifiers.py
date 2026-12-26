from pxr import Usd, UsdGeom

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée, avec ses deux sublayers.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left, with its two sublayers.
stage = Usd.Stage.Open("shot.usda")

#fr Chaque prim spec commence par un specifier : def, over ou class.
#fr GetPrimStack() rend les prim specs de Crate : un def dans shot.usda, un over dans anim.usda.
#fr GetSpecifier() rend le specifier du prim du stage : def, car un layer le définit.
#en Every prim spec starts with a specifier: def, over or class.
#en GetPrimStack() returns the prim specs of Crate: a def in shot.usda, an over in anim.usda.
#en GetSpecifier() returns the specifier of the prim of the stage: def, because one layer defines it.
crate = stage.GetPrimAtPath("/Set/Props/Crate")
crate_specifiers = [str(spec.specifier) for spec in crate.GetPrimStack()]
print(crate_specifiers)  # ['Sdf.SpecifierDef', 'Sdf.SpecifierOver']
print(crate.GetSpecifier())  # Sdf.SpecifierDef

#fr anim.usda reçoit un over sur un prim qu'aucun layer ne définit : /Set/Props/Cone.
#en anim.usda receives an over on a prim no layer defines: /Set/Props/Cone.
anim = Usd.Stage.Open("anim.usda")
cone_anim = anim.OverridePrim("/Set/Props/Cone")
UsdGeom.Xformable(cone_anim).AddTranslateOp().Set((3, 0, 0))
anim.Save()

#fr Le stage connaît ce prim (IsValid), mais il n'est pas défini (IsDefined) : Traverse() ne le rend pas,
#fr il n'a pas de type, rien ne se dessine.
#en The stage knows this prim (IsValid), but it is not defined (IsDefined): Traverse() does not return it,
#en it has no type, nothing is drawn.
cone = stage.GetPrimAtPath("/Set/Props/Cone")
traversal = [prim.GetName() for prim in stage.Traverse()]
before = [cone.IsValid(), cone.IsDefined(), "Cone" in traversal]
print(before)  # [True, False, False]

#fr DefinePrim écrit un def dans shot.usda : le prim est défini, Traverse() le rend,
#fr et l'opinion de anim.usda s'applique.
#en DefinePrim writes a def in shot.usda: the prim is defined, Traverse() returns it,
#en and the opinion of anim.usda applies.
stage.DefinePrim("/Set/Props/Cone", "Cone")
traversal = [prim.GetName() for prim in stage.Traverse()]
after = [cone.IsDefined(), "Cone" in traversal]
translation = cone.GetAttribute("xformOp:translate").Get()
print(after, translation)  # [True, True] (3, 0, 0)

#fr CreateClassPrim écrit une class : un prim modèle, placé sous le root.
#fr Elle est définie, mais abstraite (IsAbstract) : Traverse() la saute, rien ne la dessine.
#en CreateClassPrim writes a class: a template prim, placed under the root.
#en It is defined, but abstract (IsAbstract): Traverse() skips it, nothing draws it.
class_prop = stage.CreateClassPrim("/_class_Prop")
UsdGeom.Gprim(class_prop).CreateDisplayColorAttr([(1, 1, 0)])
traversal = [prim.GetName() for prim in stage.Traverse()]
class_info = [str(class_prop.GetSpecifier()), class_prop.IsDefined(), class_prop.IsAbstract(), "_class_Prop" in traversal]
print(class_info)  # ['Sdf.SpecifierClass', True, True, False]

results = [
    crate_specifiers,
    str(crate.GetSpecifier()),
    before,
    after,
    translation,
    class_info,
]

#fr ExportToString() rend le texte du root layer : le def de Cone et la class y sont, l'over de Cone est dans anim.usda.
#en ExportToString() returns the text of the root layer: the def of Cone and the class are in it, the over of Cone is in anim.usda.
usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Save() écrit shot.usda. anim.usda est déjà sur le disque.
#en Save() writes shot.usda. anim.usda is already on disk.
stage.Save()

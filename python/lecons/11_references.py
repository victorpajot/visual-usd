from pxr import Usd, UsdGeom

#fr Un asset se range dans son propre fichier. CreateNew crée assets/barrel.usda : un Xform, et un Cylinder sous lui.
#en An asset lives in its own file. CreateNew creates assets/barrel.usda: an Xform, and a Cylinder under it.
asset = Usd.Stage.CreateNew("assets/barrel.usda")
barrel = UsdGeom.Xform.Define(asset, "/Barrel")
body = UsdGeom.Cylinder.Define(asset, "/Barrel/Body")
body.CreateAxisAttr("Y")
body.CreateHeightAttr(2)
body.CreateRadiusAttr(0.75)
body.CreateDisplayColorAttr([(0.5, 0.25, 0)])

#fr Le default prim est le prim qu'une reference prend quand elle ne nomme que le fichier.
#en The default prim is the prim a reference takes when it only names the file.
asset.SetDefaultPrim(barrel.GetPrim())
asset.Save()

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Barrel1 est un prim vide du plan. AddReference y greffe le default prim de barrel.usda :
#fr son type, ses attributs et ses enfants arrivent sous /Set/Props/Barrel1.
#en Barrel1 is an empty prim of the shot. AddReference grafts the default prim of barrel.usda onto it:
#en its type, its attributes and its children arrive under /Set/Props/Barrel1.
barrel1 = stage.DefinePrim("/Set/Props/Barrel1")
barrel1.GetReferences().AddReference("assets/barrel.usda")
print(barrel1.GetTypeName())  # Xform
children = [str(child.GetPath()) for child in barrel1.GetChildren()]
print(children)  # ['/Set/Props/Barrel1/Body']

#fr Le prim du plan est fait de deux prim specs : le sien, puis celui du fichier référencé.
#en The prim of the shot is made of two prim specs: its own, then the one of the referenced file.
specs = [[spec.layer.GetDisplayName(), str(spec.path)] for spec in barrel1.GetPrimStack()]
print(specs)  # [['shot.usda', '/Set/Props/Barrel1'], ['barrel.usda', '/Barrel']]

#fr Une opinion du plan sur Barrel1 : sa place. Le fichier de l'asset ne change pas.
#en An opinion of the shot about Barrel1: its position. The file of the asset does not change.
UsdGeom.Xformable(barrel1).AddTranslateOp().Set((-3, 1, 0))

#fr Le même fichier, référencé une seconde fois. Le path du prim visé peut s'écrire : il passe avant le default prim.
#en The same file, referenced a second time. The path of the target prim can be written: it comes before the default prim.
barrel2 = stage.DefinePrim("/Set/Props/Barrel2")
barrel2.GetReferences().AddReference("assets/barrel.usda", "/Barrel")
UsdGeom.Xformable(barrel2).AddTranslateOp().Set((-5, 1, 0))

#fr Une opinion locale gagne sur celle du fichier référencé : Barrel2 devient vert, Barrel1 garde la couleur de l'asset.
#en A local opinion wins over the one of the referenced file: Barrel2 turns green, Barrel1 keeps the colour of the asset.
body2 = stage.GetPrimAtPath("/Set/Props/Barrel2/Body")
color2 = body2.GetAttribute("primvars:displayColor")
color2.Set([(0, 0.5, 0)])
color1 = stage.GetPrimAtPath("/Set/Props/Barrel1/Body").GetAttribute("primvars:displayColor")
print(color1.Get(), color2.Get())  # [(0.5, 0.25, 0)] [(0, 0.5, 0)]

results = [
    barrel1.GetTypeName(),
    children,
    specs,
    color1.Get(),
    color2.Get(),
    [spec.layer.GetDisplayName() for spec in color2.GetPropertyStack()],
]

#fr ExportToString() rend le texte du root layer : il cite barrel.usda, il n'en contient pas les prims.
#en ExportToString() returns the text of the root layer: it names barrel.usda, it does not contain its prims.
usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Save() écrit shot.usda. assets/barrel.usda est déjà sur le disque.
#en Save() writes shot.usda. assets/barrel.usda is already on disk.
stage.Save()

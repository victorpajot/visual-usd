from pxr import Usd, UsdGeom

#fr Un arbre, rangé dans son propre fichier : un Xform, un tronc et un feuillage sous lui.
#en A tree, stored in its own file: an Xform, a trunk and a crown under it.
asset = Usd.Stage.CreateNew("assets/tree.usda")
tree = UsdGeom.Xform.Define(asset, "/Tree")
trunk = UsdGeom.Cylinder.Define(asset, "/Tree/Trunk")
trunk.CreateAxisAttr("Y")
trunk.CreateHeightAttr(2)
trunk.CreateRadiusAttr(0.25)
trunk.CreateDisplayColorAttr([(0.5, 0.25, 0)])
crown = UsdGeom.Cone.Define(asset, "/Tree/Crown")
crown.CreateAxisAttr("Y")
crown.CreateHeightAttr(2)
crown.CreateRadiusAttr(1)
crown.CreateDisplayColorAttr([(0, 0.5, 0)])
crown.AddTranslateOp().Set((0, 2, 0))
asset.SetDefaultPrim(tree.GetPrim())
asset.Save()

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Un payload s'écrit comme une reference : sur un prim du plan, avec le nom du fichier.
#fr Chargé, il apporte le default prim de tree.usda : son type et ses enfants.
#en A payload is written like a reference: on a prim of the shot, with the name of the file.
#en Loaded, it brings the default prim of tree.usda: its type and its children.
tree1 = stage.DefinePrim("/Set/Tree1")
tree1.GetPayloads().AddPayload("assets/tree.usda")
UsdGeom.Xformable(tree1).AddTranslateOp().Set((8, 1, 0))
loaded = [tree1.IsLoaded(), tree1.GetTypeName(), len(tree1.GetChildren())]
print(loaded)  # [True, 'Xform', 2]

#fr Unload(path) décharge le payload. Le prim reste sur le stage, avec ce que le plan écrit pour lui :
#fr sa place. Son type et ses enfants venaient du payload.
#en Unload(path) unloads the payload. The prim stays on the stage, with what the shot writes for it:
#en its place. Its type and its children came from the payload.
stage.Unload("/Set/Tree1")
position = tree1.GetAttribute("xformOp:translate").Get()
unloaded = [tree1.IsLoaded(), tree1.GetTypeName(), len(tree1.GetChildren()), position]
print(unloaded)  # [False, '', 0, Gf.Vec3d(8.0, 1.0, 0.0)]

#fr Le payload reste écrit dans shot.usda : seul ce stage a cessé de le lire. Load(path) le recharge.
#en The payload stays written in shot.usda: only this stage stopped reading it. Load(path) loads it again.
authored = tree1.HasAuthoredPayloads()
stage.Load("/Set/Tree1")
print(authored, tree1.IsLoaded())  # True True

#fr Save() écrit shot.usda. Charger ou non n'y est pas écrit : c'est un état du stage.
#en Save() writes shot.usda. Loaded or not is not written there: it is a state of the stage.
stage.Save()

#fr LoadNone ouvre le plan sans charger aucun payload : tree.usda n'est pas lu.
#fr Les tonneaux sont là : une reference est chargée dans tous les cas.
#en LoadNone opens the shot without loading any payload: tree.usda is not read.
#en The barrels are there: a reference is loaded in every case.
unloaded_stage = Usd.Stage.Open("shot.usda", Usd.Stage.LoadNone)
loadable = [str(path) for path in unloaded_stage.FindLoadable()]
prim_counts = [len(list(unloaded_stage.Traverse())), len(list(stage.Traverse()))]
print(loadable, prim_counts)  # ['/Set/Tree1'] [11, 14]

results = [loaded, unloaded, authored, loadable, prim_counts]

#fr ExportToString() rend le texte du root layer : il cite tree.usda, il n'en contient pas les prims.
#en ExportToString() returns the text of the root layer: it names tree.usda, it does not hold its prims.
usda = stage.GetRootLayer().ExportToString()
print(usda)

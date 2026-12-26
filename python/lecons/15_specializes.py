from pxr import Usd, UsdGeom

#fr L'asset du tonneau. Un nouveau prim, TallBarrel, part de Barrel : AddSpecialize écrit un specialize vers lui.
#en The barrel asset. A new prim, TallBarrel, starts from Barrel: AddSpecialize writes a specialize to it.
asset = Usd.Stage.Open("assets/barrel.usda")
grand = asset.DefinePrim("/TallBarrel")
grand.GetSpecializes().AddSpecialize("/Barrel")

#fr TallBarrel reçoit tout ce que Barrel écrit, Body compris. Il écrit sa propre hauteur.
#en TallBarrel receives everything Barrel writes, Body included. It writes its own height.
corps_grand = asset.GetPrimAtPath("/TallBarrel/Body")
corps_grand.GetAttribute("height").Set(3)
lu_dans_l_asset = [corps_grand.GetAttribute("height").Get(), corps_grand.GetAttribute("radius").Get()]
print(lu_dans_l_asset)  # [3.0, 0.75]
asset.Save()

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Un troisième tonneau référence TallBarrel dans le fichier de l'asset.
#en A third barrel references TallBarrel in the file of the asset.
tonneau = stage.DefinePrim("/Set/Props/Barrel3")
tonneau.GetReferences().AddReference("assets/barrel.usda", "/TallBarrel")
UsdGeom.Xformable(tonneau).AddTranslateOp().Set((-7, 1.5, 0))
corps = stage.GetPrimAtPath("/Set/Props/Barrel3/Body")
hauteur = corps.GetAttribute("height")
rayon = corps.GetAttribute("radius")
avant = [hauteur.Get(), rayon.Get()]
print(avant)  # [3.0, 0.75]

#fr Le plan écrit sur Barrel, le prim de base de TallBarrel : un over au même path, comme pour une class.
#en The shot writes on Barrel, the base prim of TallBarrel: an over at the same path, as for a class.
corps_base = UsdGeom.Cylinder(stage.OverridePrim("/Barrel/Body"))
corps_base.CreateRadiusAttr(1)
corps_base.CreateHeightAttr(5)

#fr Le rayon suit : TallBarrel n'en écrit pas. La hauteur reste celle de TallBarrel : son opinion, écrite dans
#fr l'asset, passe avant celle du plan sur le prim de base.
#en The radius follows: TallBarrel writes none. The height stays the one of TallBarrel: its opinion, written in
#en the asset, comes before the one of the shot on the base prim.
apres = [hauteur.Get(), rayon.Get()]
print(apres)  # [3.0, 1.0]

#fr GetPropertyStack rend les opinions sur la hauteur, de la plus forte à la plus faible.
#en GetPropertyStack returns the opinions on the height, from strongest to weakest.
opinions = [[spec.layer.GetDisplayName(), str(spec.path.GetPrimPath())] for spec in hauteur.GetPropertyStack()]
print(opinions)  # [['barrel.usda', '/TallBarrel/Body'], ['shot.usda', '/Barrel/Body'], ['barrel.usda', '/Barrel/Body']]

#fr Barrel1 référence Barrel sans specialize : l'over du plan sur /Barrel ne le concerne pas.
#en Barrel1 references Barrel with no specialize: the over of the shot on /Barrel does not concern it.
corps_1 = stage.GetPrimAtPath("/Set/Props/Barrel1/Body")
autre = [corps_1.GetAttribute("height").Get(), corps_1.GetAttribute("radius").Get()]
print(autre)  # [2.0, 0.75]

results = [lu_dans_l_asset, avant, apres, opinions, autre]
usda = stage.GetRootLayer().ExportToString()
stage.Save()

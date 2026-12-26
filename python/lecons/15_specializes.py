from pxr import Usd, UsdGeom

#fr L'asset du tonneau. Un nouveau prim, TallBarrel, part de Barrel : AddSpecialize écrit un specialize vers lui.
#en The barrel asset. A new prim, TallBarrel, starts from Barrel: AddSpecialize writes a specialize to it.
asset = Usd.Stage.Open("assets/barrel.usda")
tall_barrel = asset.DefinePrim("/TallBarrel")
tall_barrel.GetSpecializes().AddSpecialize("/Barrel")

#fr TallBarrel reçoit tout ce que Barrel écrit, Body compris. Il écrit sa propre hauteur.
#en TallBarrel receives everything Barrel writes, Body included. It writes its own height.
tall_body = asset.GetPrimAtPath("/TallBarrel/Body")
tall_body.GetAttribute("height").Set(3)
in_asset = [tall_body.GetAttribute("height").Get(), tall_body.GetAttribute("radius").Get()]
print(in_asset)  # [3.0, 0.75]
asset.Save()

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Un troisième tonneau référence TallBarrel dans le fichier de l'asset.
#en A third barrel references TallBarrel in the file of the asset.
barrel3 = stage.DefinePrim("/Set/Props/Barrel3")
barrel3.GetReferences().AddReference("assets/barrel.usda", "/TallBarrel")
UsdGeom.Xformable(barrel3).AddTranslateOp().Set((-7, 1.5, 0))
body3 = stage.GetPrimAtPath("/Set/Props/Barrel3/Body")
height = body3.GetAttribute("height")
radius = body3.GetAttribute("radius")
before = [height.Get(), radius.Get()]
print(before)  # [3.0, 0.75]

#fr Le plan écrit sur Barrel, le prim de base de TallBarrel : un over au même path, comme pour une class.
#en The shot writes on Barrel, the base prim of TallBarrel: an over at the same path, as for a class.
barrel_body = UsdGeom.Cylinder(stage.OverridePrim("/Barrel/Body"))
barrel_body.CreateRadiusAttr(1)
barrel_body.CreateHeightAttr(5)

#fr Le rayon suit : TallBarrel n'en écrit pas. La hauteur reste celle de TallBarrel : son opinion, écrite dans
#fr l'asset, passe avant celle du plan sur le prim de base.
#en The radius follows: TallBarrel writes none. The height stays the one of TallBarrel: its opinion, written in
#en the asset, comes before the one of the shot on the base prim.
after = [height.Get(), radius.Get()]
print(after)  # [3.0, 1.0]

#fr GetPropertyStack rend les opinions sur la hauteur, de la plus forte à la plus faible.
#en GetPropertyStack returns the opinions on the height, from strongest to weakest.
opinions = [[spec.layer.GetDisplayName(), str(spec.path.GetPrimPath())] for spec in height.GetPropertyStack()]
print(opinions)  # [['barrel.usda', '/TallBarrel/Body'], ['shot.usda', '/Barrel/Body'], ['barrel.usda', '/Barrel/Body']]

#fr Barrel1 référence Barrel sans specialize : l'over du plan sur /Barrel ne le concerne pas.
#en Barrel1 references Barrel with no specialize: the over of the shot on /Barrel does not concern it.
body1 = stage.GetPrimAtPath("/Set/Props/Barrel1/Body")
other = [body1.GetAttribute("height").Get(), body1.GetAttribute("radius").Get()]
print(other)  # [2.0, 0.75]

results = [in_asset, before, after, opinions, other]
usda = stage.GetRootLayer().ExportToString()
stage.Save()

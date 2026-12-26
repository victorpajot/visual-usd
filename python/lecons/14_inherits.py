from pxr import Usd, UsdGeom

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr La class _class_Prop existe depuis la leçon sur def, over et class : elle porte une couleur. Cone n'en a pas.
#en The class _class_Prop exists since the lesson on def, over and class: it holds a colour. Cone has none.
cone = stage.GetPrimAtPath("/Set/Props/Cone")
cone_color = cone.GetAttribute("primvars:displayColor")
before = cone_color.Get()
print(before)  # None

#fr AddInherit écrit un inherit sur Cone : les opinions de la class s'ajoutent aux siennes.
#en AddInherit writes an inherit on Cone: the opinions of the class are added to its own.
cone.GetInherits().AddInherit("/_class_Prop")
after = cone_color.Get()
print(after)  # [(1, 1, 0)]

#fr Ball hérite de la même class. Sa couleur est écrite sur le prim : elle gagne sur celle de la class.
#en Ball inherits from the same class. Its colour is written on the prim: it wins over the one of the class.
ball = stage.GetPrimAtPath("/Set/Props/Ball")
ball.GetInherits().AddInherit("/_class_Prop")
ball_color = ball.GetAttribute("primvars:displayColor")
opinions = [str(spec.path.GetPrimPath()) for spec in ball_color.GetPropertyStack()]
print(ball_color.Get(), opinions)  # [(1, 0, 0)] ['/Set/Props/Ball', '/_class_Prop']

#fr Une opinion écrite sur la class vaut pour tous les prims qui en héritent : Cone suit, Ball garde sa couleur.
#en An opinion written on the class holds for every prim that inherits from it: Cone follows, Ball keeps its colour.
class_prop = stage.GetPrimAtPath("/_class_Prop")
class_prop.GetAttribute("primvars:displayColor").Set([(1, 0, 1)])
followed = [cone_color.Get(), ball_color.Get()]
print(followed)  # [[(1, 0, 1)], [(1, 0, 0)]]

#fr Un asset peut prévoir sa propre class. Barrel hérite de _class_Barrel, vide dans barrel.usda.
#en An asset can provide its own class. Barrel inherits from _class_Barrel, empty in barrel.usda.
asset = Usd.Stage.Open("assets/barrel.usda")
asset.CreateClassPrim("/_class_Barrel")
asset.GetPrimAtPath("/Barrel").GetInherits().AddInherit("/_class_Barrel")
asset.Save()

#fr Le plan écrit sur cette class, à son path : chaque tonneau du plan reçoit l'opinion.
#fr Elle gagne sur la couleur de l'asset (Barrel1), pas sur une couleur écrite dans le plan (Barrel2).
#en The shot writes on that class, at its path: every barrel of the shot receives the opinion.
#en It wins over the colour of the asset (Barrel1), not over a colour written in the shot (Barrel2).
class_body = stage.OverridePrim("/_class_Barrel/Body")
UsdGeom.Gprim(class_body).CreateDisplayColorAttr([(0.5, 0.5, 0.5)])
body1 = stage.GetPrimAtPath("/Set/Props/Barrel1/Body")
body2 = stage.GetPrimAtPath("/Set/Props/Barrel2/Body")
barrels = [body1.GetAttribute("primvars:displayColor").Get(), body2.GetAttribute("primvars:displayColor").Get()]
print(barrels)  # [[(0.5, 0.5, 0.5)], [(0, 0.5, 0)]]
specs = [[spec.layer.GetDisplayName(), str(spec.path)] for spec in body1.GetPrimStack()]
print(specs)  # [['shot.usda', '/_class_Barrel/Body'], ['barrel.usda', '/Barrel/Body']]

results = [before, after, ball_color.Get(), opinions, followed, barrels, specs]

#fr ExportToString() rend le texte du root layer : les inherits de Cone et de Ball, les opinions écrites sur les deux classes.
#en ExportToString() returns the text of the root layer: the inherits of Cone and Ball, the opinions written on both classes.
usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Save() écrit shot.usda. assets/barrel.usda est déjà sur le disque.
#en Save() writes shot.usda. assets/barrel.usda is already on disk.
stage.Save()

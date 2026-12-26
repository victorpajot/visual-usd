from pxr import Tf, Usd, UsdGeom

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")
props = "/Set/Props/"
barrel1 = stage.GetPrimAtPath(props + "Barrel1")
barrel2 = stage.GetPrimAtPath(props + "Barrel2")
barrel3 = stage.GetPrimAtPath(props + "Barrel3")


def couleur(path):
    corps = UsdGeom.Gprim.Get(stage, path)
    return corps.GetDisplayColorAttr().Get()[0]


#fr Avant : chaque Barrel compose son propre Body. Celui de Barrel2 est vert, par une opinion du plan.
#en Before: each Barrel composes its own Body. The one of Barrel2 is green, by an opinion of the shot.
avant = len(list(stage.Traverse()))
vert = couleur(props + "Barrel2/Body")
print(avant, len(stage.GetPrototypes()), vert)  # 19 0 (0, 0.5, 0)

#fr instanceable = true : le prim demande à partager ses descendants.
#en instanceable = true: the prim asks to share its descendants.
for barrel in [barrel1, barrel2, barrel3]:
    barrel.SetInstanceable(True)

#fr Une instance lit ses descendants dans un prototype. Barrel1 et Barrel2 sont faits des mêmes arcs :
#fr ils partagent le leur. Barrel3 référence TallBarrel : il a le sien.
#en An instance reads its descendants in a prototype. Barrel1 and Barrel2 are made of the same arcs:
#en they share theirs. Barrel3 references TallBarrel: it has its own.
print(barrel1.IsInstance(), len(stage.GetPrototypes()))  # True 2
meme = barrel1.GetPrototype() == barrel2.GetPrototype()
autre = barrel1.GetPrototype() == barrel3.GetPrototype()
print(meme, autre)  # True False

#fr Traverse() s'arrête aux instances. Leurs descendants restent lisibles : des instance proxies.
#en Traverse() stops at the instances. Their descendants stay readable: instance proxies.
apres = len(list(stage.Traverse()))
tout = Usd.TraverseInstanceProxies()
complet = len(list(stage.Traverse(tout)))
print(apres, complet)  # 16 19
corps1 = stage.GetPrimAtPath(props + "Barrel1/Body")
enfants = len(barrel1.GetChildren())
print(enfants, corps1.IsInstanceProxy())  # 0 True

#fr L'opinion du plan sous Barrel2 ne compte plus : son Body est celui du prototype.
#en The opinion of the shot under Barrel2 no longer counts: its Body is the one of the prototype.
gris = couleur(props + "Barrel2/Body")
print(gris)  # (0.5, 0.5, 0.5)

#fr Écrire sur un instance proxy est refusé. Ce qui est écrit sur l'instance elle-même reste lu.
#en Writing on an instance proxy is refused. What is written on the instance itself is still read.
try:
    corps1.GetAttribute("radius").Set(2)
    refuse = False
except Tf.ErrorException:
    refuse = True
position = barrel1.GetAttribute("xformOp:translate").Get()
print(refuse, position)  # True (-3, 1, 0)

results = [
    [avant, list(vert)],
    [barrel1.IsInstance(), len(stage.GetPrototypes())],
    [meme, autre],
    [apres, complet],
    [enfants, corps1.IsInstanceProxy()],
    list(gris),
    [refuse, list(position)],
]
usda = stage.GetRootLayer().ExportToString()
stage.Save()

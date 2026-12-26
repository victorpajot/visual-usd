from pxr import Usd, UsdGeom

#fr L'asset de la leçon précédente. Le variant set s'écrit sur son prim Tree : un nom, puis ses variants.
#en The asset of the previous lesson. The variant set is written on its prim Tree: a name, then its variants.
asset = Usd.Stage.Open("assets/tree.usda")
arbre = asset.GetPrimAtPath("/Tree")
feuillage = asset.GetPrimAtPath("/Tree/Crown")
saisons = arbre.GetVariantSets().AddVariantSet("season")
saisons.AddVariant("summer")
saisons.AddVariant("autumn")

#fr La couleur du feuillage quitte le prim : une opinion écrite sur le prim gagnerait sur celle d'un variant.
#en The colour of the crown leaves the prim: an opinion written on the prim would win over the one of a variant.
feuillage.RemoveProperty("primvars:displayColor")

#fr Chaque variant porte sa couleur. Dans le bloc with, l'opinion s'écrit dans le variant choisi, pas sur le prim.
#en Each variant holds its colour. Inside the with block, the opinion is written in the selected variant, not on the prim.
saisons.SetVariantSelection("summer")
with saisons.GetVariantEditContext():
    UsdGeom.Gprim(feuillage).CreateDisplayColorAttr([(0, 0.5, 0)])
saisons.SetVariantSelection("autumn")
with saisons.GetVariantEditContext():
    UsdGeom.Gprim(feuillage).CreateDisplayColorAttr([(1, 0.5, 0)])

#fr La variant selection écrite dans l'asset : le variant que reçoit un plan qui ne choisit rien.
#en The variant selection written in the asset: the variant a shot receives when it chooses nothing.
saisons.SetVariantSelection("summer")
asset.Save()

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Tree1 reçoit tree.usda par son payload : son variant set arrive avec, et le choix de l'asset aussi.
#en Tree1 receives tree.usda through its payload: its variant set comes along, and so does the choice of the asset.
arbre_1 = stage.GetPrimAtPath("/Set/Tree1")
saisons_1 = arbre_1.GetVariantSet("season")
couleur = stage.GetPrimAtPath("/Set/Tree1/Crown").GetAttribute("primvars:displayColor")
avant = [arbre_1.GetVariantSets().GetNames(), saisons_1.GetVariantNames(), saisons_1.GetVariantSelection(), couleur.Get()]
print(avant)  # [['season'], ['autumn', 'summer'], 'summer', [(0, 0.5, 0)]]

#fr Le plan choisit un autre variant. Son choix s'écrit dans shot.usda, sur Tree1 : tree.usda ne change pas.
#en The shot selects another variant. Its choice is written in shot.usda, on Tree1: tree.usda does not change.
saisons_1.SetVariantSelection("autumn")
apres = [saisons_1.GetVariantSelection(), couleur.Get()]
print(apres)  # ['autumn', [(1, 0.5, 0)]]

#fr Les prim specs du feuillage : celui que l'asset écrit sur le prim, puis celui du variant retenu.
#en The prim specs of the crown: the one the asset writes on the prim, then the one of the selected variant.
specs = [str(spec.path) for spec in stage.GetPrimAtPath("/Set/Tree1/Crown").GetPrimStack()]
print(specs)  # ['/Tree/Crown', '/Tree{season=autumn}Crown']

results = [avant, apres, specs]

#fr ExportToString() rend le texte du root layer : Tree1 y porte son payload et son choix de variant.
#en ExportToString() returns the text of the root layer: Tree1 holds its payload and its variant choice there.
usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Save() écrit shot.usda. assets/tree.usda est déjà sur le disque.
#en Save() writes shot.usda. assets/tree.usda is already on disk.
stage.Save()

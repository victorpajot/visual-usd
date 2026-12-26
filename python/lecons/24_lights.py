from pxr import Usd, UsdLux

#fr Open(fichier) rend le stage de shot.usda : la
#fr scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the
#en scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Une lampe est un prim. DistantLight : une lampe
#fr lointaine, qui éclaire le long de son axe -Z.
#en A light is a prim. DistantLight: a far away
#en light, which shines along its -Z axis.
key = UsdLux.DistantLight.Define(stage, "/Set/Lights/Key")
key.AddRotateXYZOp().Set((-45, 30, 0))
#fr Le fallback de intensity dépend du type de lampe.
#en The fallback of intensity depends on the light type.
print(key.GetIntensityAttr().Get())  # 50000.0
key.CreateIntensityAttr(2)

#fr SphereLight : une sphère qui émet dans toutes
#fr les directions. Elle se place comme une géométrie.
#en SphereLight: a sphere that emits in every
#en direction. It is placed like a geometry.
fill = UsdLux.SphereLight.Define(stage, "/Set/Lights/Fill")
fill.AddTranslateOp().Set((0, 4, 3))
fill.CreateColorAttr((1, 0.5, 0.25))
fill.CreateIntensityAttr(4)
#fr exposure compte en stops : un de plus double la
#fr lumière. Ici, 4 × 2 puissance 1 = 8.
#en exposure counts in stops: one more doubles the
#en light. Here, 4 × 2 to the power 1 = 8.
fill.CreateExposureAttr(1)
intensite = fill.GetIntensityAttr().Get()
exposition = fill.GetExposureAttr().Get()
print(intensite * 2**exposition)  # 8.0

#fr Une lampe est un prim qui porte LightAPI.
#en A light is a prim that has LightAPI.
chemins = ["/Set/Lights/Key", "/Set/Lights/Fill", "/Set/Props/Crate"]
lampes = []
for chemin in chemins:
    prim = stage.GetPrimAtPath(chemin)
    lampes.append(prim.HasAPI(UsdLux.LightAPI))
print(lampes)  # [True, True, False]

#fr Le light linking : une collection portée par la
#fr lampe. Par défaut, elle contient tout le stage.
#en Light linking: a collection held by the light.
#en By default, it contains the whole stage.
lampe = UsdLux.LightAPI(fill)
lien = lampe.GetLightLinkCollectionAPI()
print(lien.GetCollectionPath())
# /Set/Lights/Fill.collection:lightLink
print(lien.GetIncludeRootAttr().Get())  # True

#fr ExcludePath retire un prim, et ses descendants :
#fr Fill n'éclaire plus Ground.
#en ExcludePath removes a prim, and its descendants:
#en Fill no longer lights Ground.
lien.ExcludePath("/Set/Ground")
requete = lien.ComputeMembershipQuery()
eclaires = [
    requete.IsPathIncluded("/Set/Props/Crate"),
    requete.IsPathIncluded("/Set/Ground"),
]
print(eclaires)  # [True, False]

results = [
    lampes,
    intensite * 2**exposition,
    str(lien.GetCollectionPath()),
    lien.GetIncludeRootAttr().Get(),
    eclaires,
]
usda = stage.GetRootLayer().ExportToString()
stage.Save()

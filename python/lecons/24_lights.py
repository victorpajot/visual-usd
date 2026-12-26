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
intensity = fill.GetIntensityAttr().Get()
exposure = fill.GetExposureAttr().Get()
print(intensity * 2**exposure)  # 8.0

#fr Une lampe est un prim qui porte LightAPI.
#en A light is a prim that has LightAPI.
paths = ["/Set/Lights/Key", "/Set/Lights/Fill", "/Set/Props/Crate"]
are_lights = []
for path in paths:
    prim = stage.GetPrimAtPath(path)
    are_lights.append(prim.HasAPI(UsdLux.LightAPI))
print(are_lights)  # [True, True, False]

#fr Le light linking : une collection portée par la
#fr lampe. Par défaut, elle contient tout le stage.
#en Light linking: a collection held by the light.
#en By default, it contains the whole stage.
light_api = UsdLux.LightAPI(fill)
light_link = light_api.GetLightLinkCollectionAPI()
print(light_link.GetCollectionPath())
# /Set/Lights/Fill.collection:lightLink
print(light_link.GetIncludeRootAttr().Get())  # True

#fr ExcludePath retire un prim, et ses descendants :
#fr Fill n'éclaire plus Ground.
#en ExcludePath removes a prim, and its descendants:
#en Fill no longer lights Ground.
light_link.ExcludePath("/Set/Ground")
query = light_link.ComputeMembershipQuery()
lit = [
    query.IsPathIncluded("/Set/Props/Crate"),
    query.IsPathIncluded("/Set/Ground"),
]
print(lit)  # [True, False]

results = [
    are_lights,
    intensity * 2**exposure,
    str(light_link.GetCollectionPath()),
    light_link.GetIncludeRootAttr().Get(),
    lit,
]
usda = stage.GetRootLayer().ExportToString()
stage.Save()

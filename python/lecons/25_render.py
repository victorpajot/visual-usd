from pxr import Gf, Usd, UsdGeom, UsdRender

#fr Open(fichier) rend le stage de shot.usda : la
#fr scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the
#en scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr La caméra du rendu : un prim, placé comme un autre.
#en The render camera: a prim, placed like any other.
camera = UsdGeom.Camera.Define(stage, "/Set/Camera")
camera.AddTranslateOp().Set((0, 2, 20))

#fr Les réglages du rendu sont des prims, rangés
#fr sous /Render. RenderSettings décrit un rendu :
#fr sa caméra, sa résolution, ses images.
#en Render settings are prims, stored under /Render.
#en RenderSettings describes one render: its camera,
#en its resolution, its images.
UsdGeom.Scope.Define(stage, "/Render")
settings = UsdRender.Settings.Define(stage, "/Render/Settings")
print(settings.GetResolutionAttr().Get())  # (2048, 1080)
#fr resolution est un int2 : Set attend un Gf.Vec2i.
#en resolution is an int2: Set expects a Gf.Vec2i.
settings.CreateResolutionAttr(Gf.Vec2i(1280, 720))
camera_rel = settings.CreateCameraRel()
camera_rel.SetTargets(["/Set/Camera"])

#fr RenderProduct : une image à écrire.
#en RenderProduct: an image to write.
product = UsdRender.Product.Define(stage, "/Render/Beauty")
product.CreateProductNameAttr("beauty.exr")
products_rel = settings.CreateProductsRel()
products_rel.SetTargets(["/Render/Beauty"])

#fr RenderVar : un AOV. sourceName nomme ce que le
#fr moteur de rendu doit calculer.
#en RenderVar: an AOV. sourceName names what the
#en renderer has to compute.
UsdGeom.Scope.Define(stage, "/Render/Vars")
color = UsdRender.Var.Define(stage, "/Render/Vars/color")
color.CreateSourceNameAttr("Ci")
print(color.GetSourceTypeAttr().Get())  # raw
print(color.GetDataTypeAttr().Get())  # color3f

#fr Une LPE est la source d'un RenderVar : sourceType
#fr vaut lpe, sourceName porte l'expression.
#en An LPE is the source of a RenderVar: sourceType
#en is lpe, sourceName holds the expression.
diffuse = UsdRender.Var.Define(stage, "/Render/Vars/diffuse")
diffuse.CreateSourceTypeAttr("lpe")
diffuse.CreateSourceNameAttr("C<RD>[<L.>O]")

#fr orderedVars : les AOV de l'image, dans l'ordre.
#en orderedVars: the AOVs of the image, in order.
aovs = ["/Render/Vars/color", "/Render/Vars/diffuse"]
product.CreateOrderedVarsRel().SetTargets(aovs)

#fr Le stage dit quel RenderSettings rendre : une
#fr métadonnée du layer, renderSettingsPrimPath.
#en The stage tells which RenderSettings to render:
#en a layer metadata, renderSettingsPrimPath.
stage.SetMetadata("renderSettingsPrimPath", "/Render/Settings")
chosen = UsdRender.Settings.GetStageRenderSettings(stage)
print(chosen.GetPath())  # /Render/Settings

#fr Du RenderSettings aux AOV, en suivant les
#fr relationships.
#en From the RenderSettings to the AOVs, following
#en the relationships.
product_paths = chosen.GetProductsRel().GetTargets()
beauty = UsdRender.Product.Get(stage, product_paths[0])
sources = []
for path in beauty.GetOrderedVarsRel().GetTargets():
    aov = UsdRender.Var.Get(stage, path)
    sources.append(aov.GetSourceNameAttr().Get())
print(sources)  # ['Ci', 'C<RD>[<L.>O]']

results = [
    list(settings.GetResolutionAttr().Get()),
    color.GetSourceTypeAttr().Get(),
    color.GetDataTypeAttr().Get(),
    str(chosen.GetPath()),
    beauty.GetProductNameAttr().Get(),
    sources,
]
usda = stage.GetRootLayer().ExportToString()
stage.Save()

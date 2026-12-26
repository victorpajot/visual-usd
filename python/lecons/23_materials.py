from pxr import Sdf, Usd, UsdGeom, UsdShade

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Un material est un prim. On le range sous un Scope, à côté de la géométrie.
#en A material is a prim. It is stored under a Scope, next to the geometry.
UsdGeom.Scope.Define(stage, "/Set/Looks")
material = UsdShade.Material.Define(stage, "/Set/Looks/Wood")

#fr Un shader est un prim, sous le material. info:id dit lequel : UsdPreviewSurface.
#en A shader is a prim, under the material. info:id tells which one: UsdPreviewSurface.
shader = UsdShade.Shader.Define(stage, "/Set/Looks/Wood/Surface")
shader.CreateIdAttr("UsdPreviewSurface")

#fr Ses réglages sont des attributs inputs: : CreateInput(nom, type de valeur).
#en Its settings are inputs: attributes: CreateInput(name, value type).
teinte = shader.CreateInput("diffuseColor", Sdf.ValueTypeNames.Color3f)
teinte.Set((0.75, 0.5, 0.25))
shader.CreateInput("roughness", Sdf.ValueTypeNames.Float).Set(0.5)
print(teinte.GetFullName())  # inputs:diffuseColor

#fr Une connexion branche la sortie surface du material sur celle du shader.
#en A connection plugs the surface output of the material into the one of the shader.
sortie = material.CreateSurfaceOutput()
sortie.ConnectToSource(shader.ConnectableAPI(), "surface")
branches = sortie.GetAttr().GetConnections()
print(branches[0])  # /Set/Looks/Wood/Surface.outputs:surface
source = material.ComputeSurfaceSource()[0]
print(source.GetPath())  # /Set/Looks/Wood/Surface

#fr Un binding relie une géométrie à son material : la relationship material:binding.
#en A binding ties a geometry to its material: the material:binding relationship.
crate = stage.GetPrimAtPath("/Set/Props/Crate")
binding = UsdShade.MaterialBindingAPI.Apply(crate)
binding.Bind(material)


#fr ComputeBoundMaterial cherche le binding du prim, puis celui de ses ancêtres.
#en ComputeBoundMaterial looks for the binding of the prim, then the one of its ancestors.
def material_de(path):
    prim = stage.GetPrimAtPath(path)
    api = UsdShade.MaterialBindingAPI(prim)
    trouve = api.ComputeBoundMaterial()[0]
    return str(trouve.GetPath()) if trouve else None


print(material_de("/Set/Props/Crate"))  # /Set/Looks/Wood
print(material_de("/Set/Props/Ball"))  # None

results = [
    teinte.GetFullName(),
    [str(path) for path in branches],
    str(source.GetPath()),
    material_de("/Set/Props/Crate"),
    material_de("/Set/Props/Ball"),
]
usda = stage.GetRootLayer().ExportToString()
stage.Save()

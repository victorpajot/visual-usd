from pxr import Usd, UsdGeom

# @reprise 1
stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Set/Ball", "Sphere")
stage.DefinePrim("/Set/Crate", "Cube")
# @fin

#fr GetPrimAtPath(path) rend le prim qui se trouve à ce path du stage.
#en GetPrimAtPath(path) returns the prim found at that path on the stage.
balle = stage.GetPrimAtPath("/Set/Ball")

#fr GetAttribute(nom) rend l'attribut du prim qui porte ce nom.
#en GetAttribute(name) returns the attribute of the prim that has this name.
rayon = balle.GetAttribute("radius")

#fr Le fichier n'écrit rien pour radius : Get() rend le fallback du schéma Sphere.
#en The file writes nothing for radius: Get() returns the fallback of the Sphere schema.
print(rayon.Get(), rayon.HasAuthoredValue())  # 1.0 False

#fr Set(valeur) écrit la valeur dans le fichier. Elle passe avant le fallback.
#en Set(value) writes the value into the file. It comes before the fallback.
rayon.Set(2)
print(rayon.Get(), rayon.HasAuthoredValue())  # 2.0 True

#fr Chaque attribut a son type de valeur, et Set attend une valeur de ce type.
#en Each attribute has its value type, and Set expects a value of that type.
couleur = balle.GetAttribute("primvars:displayColor")
couleur.Set([(1, 0, 0)])
caisse = stage.GetPrimAtPath("/Set/Crate")
visibilite = caisse.GetAttribute("visibility")
visibilite.Set("invisible")
print(rayon.GetTypeName(), couleur.GetTypeName(), visibilite.GetTypeName())  # double color3f[] token

#fr GetAttributes() rend tous les attributs du prim : ceux que son schéma apporte.
#en GetAttributes() returns every attribute of the prim: the ones its schema brings.
results = []
for attribut in balle.GetAttributes():
    nom = attribut.GetName()
    type_de_valeur = str(attribut.GetTypeName())
    valeur = attribut.Get()
    ecrite_dans_le_fichier = attribut.HasAuthoredValue()
    results.append([nom, type_de_valeur, valeur, ecrite_dans_le_fichier])
    print(nom, type_de_valeur, valeur, ecrite_dans_le_fichier)

#fr Le type du prim, Sphere, est le nom d'un schéma. UsdGeom.Sphere est la classe
#fr de ce schéma : elle rend ses attributs sans avoir à écrire leur nom.
#en The type of the prim, Sphere, is the name of a schema. UsdGeom.Sphere is the class
#en of that schema: it returns its attributes without having to spell their names.
print(balle.IsA(UsdGeom.Sphere))  # True
sphere = UsdGeom.Sphere(balle)
print(sphere.GetRadiusAttr().Get())  # 2.0

usda = stage.GetRootLayer().ExportToString()
print(usda)

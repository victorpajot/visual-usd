from pxr import Usd

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon 1 a écrite.
#en Open(file) returns the stage of shot.usda: the scene that lesson 1 wrote.
stage = Usd.Stage.Open("shot.usda")

#fr GetPrimAtPath(path) rend le prim qui se trouve à ce path du stage.
#en GetPrimAtPath(path) returns the prim found at that path on the stage.
caisse = stage.GetPrimAtPath("/Set/Props/Crate")

#fr GetAttribute(nom) rend l'attribut du prim qui porte ce nom.
#en GetAttribute(name) returns the attribute of the prim that has this name.
taille = caisse.GetAttribute("size")

#fr Le fichier n'écrit rien pour size : Get() rend le fallback du schéma Cube.
#en The file writes nothing for size: Get() returns the fallback of the Cube schema.
print(taille.Get(), taille.HasAuthoredValue())  # 2.0 False

#fr Set(valeur) écrit la valeur dans le fichier. Elle passe avant le fallback.
#en Set(value) writes the value into the file. It comes before the fallback.
taille.Set(3)
print(taille.Get(), taille.HasAuthoredValue())  # 3.0 True

#fr Chaque attribut a son type de valeur, et Set attend une valeur de ce type.
#en Each attribute has its value type, and Set expects a value of that type.
balle = stage.GetPrimAtPath("/Set/Props/Ball")
couleur = balle.GetAttribute("primvars:displayColor")
couleur.Set([(1, 0, 0)])
poteau = stage.GetPrimAtPath("/Set/Pole")
axe = poteau.GetAttribute("axis")
axe.Set("Y")
print(taille.GetTypeName(), couleur.GetTypeName(), axe.GetTypeName())  # double color3f[] token

#fr Deux nombres de plus, et le cylindre devient un poteau : haut et fin.
#en Two more numbers, and the cylinder becomes a pole: tall and thin.
poteau.GetAttribute("height").Set(4)
poteau.GetAttribute("radius").Set(0.25)

#fr GetAttributes() rend tous les attributs du prim : ceux que son schéma apporte.
#en GetAttributes() returns every attribute of the prim: the ones its schema brings.
results = []
for attribut in caisse.GetAttributes():
    nom = attribut.GetName()
    type_de_valeur = str(attribut.GetTypeName())
    valeur = attribut.Get()
    ecrite_dans_le_fichier = attribut.HasAuthoredValue()
    results.append([nom, type_de_valeur, valeur, ecrite_dans_le_fichier])
    print(nom, type_de_valeur, valeur, ecrite_dans_le_fichier)

usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Save() écrit ces valeurs dans shot.usda : la leçon suivante les retrouve.
#en Save() writes these values to shot.usda: the next lesson finds them there.
stage.Save()

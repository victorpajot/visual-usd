from pxr import Sdf, Usd

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr GetRootLayer() rend le layer que le stage a ouvert : le fichier shot.usda et son contenu.
#en GetRootLayer() returns the layer the stage opened: the file shot.usda and its content.
layer = stage.GetRootLayer()
nom = layer.GetDisplayName()
print(nom)  # shot.usda

#fr GetPrimAtPath(path) sur un layer rend un prim spec : ce que ce layer écrit pour ce prim, rien de plus.
#fr Son specifier (def), son type, et les attributs qui ont une ligne dans le fichier.
#en GetPrimAtPath(path) on a layer returns a prim spec: what this layer writes for that prim, nothing more.
#en Its specifier (def), its type, and the attributes that have a line in the file.
spec = layer.GetPrimAtPath("/Set/Props/Crate")
est_un_def = spec.specifier == Sdf.SpecifierDef
ecrits = sorted(spec.attributes.keys())
taille = spec.attributes["size"].default
print(est_un_def, spec.typeName, ecrits, taille)  # True Cube ['size'] 2.0

#fr Le même path sur le stage rend le prim : il ajoute les attributs de son schéma.
#en The same path on the stage returns the prim: it adds the attributes of its schema.
caisse = stage.GetPrimAtPath("/Set/Props/Crate")
nombre = len(caisse.GetAttributes())
print(nombre)  # 9

#fr GetResolveInfo().GetSource() dit d'où le stage tire une valeur : d'une opinion du layer
#fr (valeur par défaut ou time samples), ou du fallback du schéma.
#en GetResolveInfo().GetSource() tells where the stage takes a value from: an opinion of the layer
#en (default value or time samples), or the fallback of the schema.
balle = stage.GetPrimAtPath("/Set/Props/Ball")
source_taille = caisse.GetAttribute("size").GetResolveInfo().GetSource()
source_rayon = balle.GetAttribute("radius").GetResolveInfo().GetSource()
source_translation = balle.GetAttribute("xformOp:translate").GetResolveInfo(4).GetSource()
print(source_taille)  # Usd.ResolveInfoSourceDefault
print(source_rayon)  # Usd.ResolveInfoSourceFallback
print(source_translation)  # Usd.ResolveInfoSourceTimeSamples

#fr Set(valeur) écrit une opinion dans le layer : le prim spec de Crate gagne un attribut.
#en Set(value) writes an opinion in the layer: the prim spec of Crate gains an attribute.
caisse.GetAttribute("primvars:displayColor").Set([(0, 0, 1)])
apres = sorted(spec.attributes.keys())
print(apres)  # ['primvars:displayColor', 'size']

results = [
    nom,
    est_un_def,
    spec.typeName,
    ecrits,
    taille,
    nombre,
    str(source_taille),
    str(source_rayon),
    str(source_translation),
    apres,
]

#fr ExportToString() rend le texte du layer : ses opinions, telles que le fichier les écrit.
#en ExportToString() returns the text of the layer: its opinions, as the file writes them.
usda = layer.ExportToString()
print(usda)

#fr Save() écrit shot.usda : la leçon suivante continue cette scène.
#en Save() writes shot.usda: the next lesson continues this scene.
stage.Save()

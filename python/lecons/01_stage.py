from pxr import Usd

#fr Un stage vide, gardé en mémoire : aucun fichier n'est écrit.
#en An empty stage, kept in memory: no file is written.
stage = Usd.Stage.CreateInMemory()

#fr DefinePrim(path, type) crée le prim à cet endroit de l'arbre.
#en DefinePrim(path, type) creates the prim at that place in the tree.
decor = stage.DefinePrim("/Set", "Xform")
balle = stage.DefinePrim("/Set/Ball", "Sphere")
caisse = stage.DefinePrim("/Set/Crate", "Cube")

#fr Le default prim : celui qu'un autre fichier obtient en référençant celui-ci.
#en The default prim: the one another file gets when it references this one.
stage.SetDefaultPrim(decor)
default_prim = str(stage.GetDefaultPrim().GetPath())
print("default prim", default_prim)

#fr Traverse() donne les prims un par un, le parent avant ses enfants.
#en Traverse() yields the prims one by one, the parent before its children.
results = []
for prim in stage.Traverse():
    path = str(prim.GetPath())
    type_du_prim = prim.GetTypeName()
    results.append([path, type_du_prim])
    print(path, type_du_prim)

#fr Le même stage, écrit au format texte d'USD.
#en The same stage, written in USD's text format.
usda = stage.GetRootLayer().ExportToString()
print(usda)

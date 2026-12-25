from pxr import Usd

#fr Un stage vide. Son fichier s'appellera shot.usda : c'est la scène de toutes les leçons.
#en An empty stage. Its file will be named shot.usda: it is the scene of every lesson.
stage = Usd.Stage.CreateNew("shot.usda")

#fr DefinePrim(path, type) crée le prim à cet endroit de l'arbre.
#en DefinePrim(path, type) creates the prim at that place in the tree.
decor = stage.DefinePrim("/Set", "Xform")
accessoires = stage.DefinePrim("/Set/Props", "Xform")
balle = stage.DefinePrim("/Set/Props/Ball", "Sphere")
caisse = stage.DefinePrim("/Set/Props/Crate", "Cube")
poteau = stage.DefinePrim("/Set/Pole", "Cylinder")

#fr Traverse() donne les prims un par un, le parent avant ses enfants.
#en Traverse() yields the prims one by one, the parent before its children.
results = []
for prim in stage.Traverse():
    path = str(prim.GetPath())
    type_du_prim = prim.GetTypeName()
    results.append([path, type_du_prim])
    print(path, type_du_prim)

#fr Le stage, au format texte d'USD : c'est ce que contiendra shot.usda.
#en The stage, in USD's text format: this is what shot.usda will hold.
usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Save() écrit le fichier. La leçon suivante l'ouvre et continue la scène.
#en Save() writes the file. The next lesson opens it and carries on with the scene.
stage.Save()

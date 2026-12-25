from pxr import Usd, UsdGeom

# @reprise 3
stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Set/Props", "Xform")
stage.DefinePrim("/Set/Props/Ball", "Sphere")
stage.DefinePrim("/Set/Props/Crate", "Cube")
stage.DefinePrim("/Set/Pole", "Cylinder")
stage.GetPrimAtPath("/Set/Props/Ball").GetAttribute("primvars:displayColor").Set([(1, 0, 0)])
stage.GetPrimAtPath("/Set/Props/Crate").GetAttribute("size").Set(3)
stage.GetPrimAtPath("/Set/Pole").GetAttribute("axis").Set("Y")
stage.GetPrimAtPath("/Set/Pole").GetAttribute("height").Set(5)
stage.GetPrimAtPath("/Set/Pole").GetAttribute("radius").Set(0.25)
# @fin

#fr UsdGeom est un module de la librairie USD, comme Usd. Cube est une classe de ce module :
#fr la classe Python du schéma Cube. Cube(prim) construit un objet Python qui pointe vers le prim.
#fr Cette ligne n'écrit rien dans le stage.
#en UsdGeom is a module of the USD library, like Usd. Cube is a class of that module: the Python
#en class of the Cube schema. Cube(prim) builds a Python object that points to the prim.
#en This line writes nothing to the stage.
caisse = stage.GetPrimAtPath("/Set/Props/Crate")
cube = UsdGeom.Cube(caisse)
print(type(caisse).__name__, type(cube).__name__, cube.GetPrim() == caisse)  # Prim Cube True

#fr L'objet porte les fonctions du schéma. GetSizeAttr() rend l'attribut size du prim :
#fr le même que caisse.GetAttribute("size"). C'est Set qui écrit dans le fichier.
#en The object carries the functions of the schema. GetSizeAttr() returns the size attribute of
#en the prim: the same one as caisse.GetAttribute("size"). Set is what writes to the file.
taille = cube.GetSizeAttr()
print(taille.Get())  # 3.0
taille.Set(2)
print(taille.Get())  # 2.0

#fr Sur un prim d'un autre type, l'objet est invalide : bool(objet) vaut False.
#fr prim.IsA(Classe) pose la question sans construire d'objet.
#en On a prim of another type, the object is invalid: bool(object) is False.
#en prim.IsA(Class) asks the question without building an object.
balle = stage.GetPrimAtPath("/Set/Props/Ball")
print(bool(UsdGeom.Cube(balle)), balle.IsA(UsdGeom.Cube))  # False False
print(bool(UsdGeom.Sphere(balle)), balle.IsA(UsdGeom.Sphere))  # True True

#fr Classe.Define(stage, path) crée un prim de ce type, comme stage.DefinePrim(path, "Scope"),
#fr et rend l'objet de la classe. Un Scope range des prims, sans pouvoir les transformer.
#en Class.Define(stage, path) creates a prim of that type, like stage.DefinePrim(path, "Scope"),
#en and returns the object of the class. A Scope holds prims, and cannot transform them.
lumieres = UsdGeom.Scope.Define(stage, "/Set/Lights")

#fr Les schémas héritent les uns des autres. IsA répond True pour la classe du prim et pour
#fr toutes celles dont elle hérite : une Sphere est aussi un Xformable, un Scope non.
#en Schemas inherit from one another. IsA answers True for the class of the prim and for every
#en class it inherits from: a Sphere is also an Xformable, a Scope is not.
transformables = [str(prim.GetPath()) for prim in stage.Traverse() if prim.IsA(UsdGeom.Xformable)]
print(transformables)  # ['/Set', '/Set/Props', '/Set/Props/Ball', '/Set/Props/Crate', '/Set/Pole']
print(lumieres.GetPrim().IsA(UsdGeom.Imageable))  # True

#fr Un API schema s'ajoute à un prim, quel que soit son type. Apply l'inscrit dans le fichier
#fr et rend l'objet de sa classe. HasAPI le teste.
#en An API schema is added to a prim, whatever its type. Apply records it in the file and
#en returns the object of its class. HasAPI tests it.
avant = balle.HasAPI(UsdGeom.VisibilityAPI)
visibilites = UsdGeom.VisibilityAPI.Apply(balle)
print(avant, balle.HasAPI(UsdGeom.VisibilityAPI))  # False True
print(balle.GetAppliedSchemas())  # ['VisibilityAPI']

#fr L'API schema apporte ses attributs au prim, avec leurs fallbacks.
#en The API schema brings its attributes to the prim, with their fallbacks.
print(visibilites.GetGuideVisibilityAttr().Get())  # invisible

results = [
    [type(caisse).__name__, type(cube).__name__, cube.GetPrim() == caisse, taille.Get()],
    [bool(UsdGeom.Cube(balle)), balle.IsA(UsdGeom.Cube), bool(UsdGeom.Sphere(balle)), balle.IsA(UsdGeom.Sphere)],
    [transformables, lumieres.GetPrim().IsA(UsdGeom.Imageable), lumieres.GetPrim().IsA(UsdGeom.Xformable)],
    [avant, balle.HasAPI(UsdGeom.VisibilityAPI), balle.GetAppliedSchemas(), visibilites.GetGuideVisibilityAttr().Get()],
]

usda = stage.GetRootLayer().ExportToString()
print(usda)

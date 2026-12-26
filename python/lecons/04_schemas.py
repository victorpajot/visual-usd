from pxr import Usd, UsdGeom

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr UsdGeom est un module de la librairie USD, comme Usd. Cube est une classe de ce module :
#fr la classe Python du schéma Cube. Cube(prim) construit un objet Python qui pointe vers le prim.
#fr Cette ligne n'écrit rien dans le stage.
#en UsdGeom is a module of the USD library, like Usd. Cube is a class of that module: the Python
#en class of the Cube schema. Cube(prim) builds a Python object that points to the prim.
#en This line writes nothing to the stage.
crate = stage.GetPrimAtPath("/Set/Props/Crate")
cube = UsdGeom.Cube(crate)
print(type(crate).__name__, type(cube).__name__, cube.GetPrim() == crate)  # Prim Cube True

#fr L'objet porte les fonctions du schéma. GetSizeAttr() rend l'attribut size du prim :
#fr le même que crate.GetAttribute("size"). C'est Set qui écrit dans le fichier.
#en The object carries the functions of the schema. GetSizeAttr() returns the size attribute of
#en the prim: the same one as crate.GetAttribute("size"). Set is what writes to the file.
size = cube.GetSizeAttr()
print(size.Get())  # 3.0
size.Set(2)
print(size.Get())  # 2.0

#fr Sur un prim d'un autre type, l'objet est invalide : bool(objet) vaut False.
#fr prim.IsA(Classe) pose la question sans construire d'objet.
#en On a prim of another type, the object is invalid: bool(object) is False.
#en prim.IsA(Class) asks the question without building an object.
ball = stage.GetPrimAtPath("/Set/Props/Ball")
print(bool(UsdGeom.Cube(ball)), ball.IsA(UsdGeom.Cube))  # False False
print(bool(UsdGeom.Sphere(ball)), ball.IsA(UsdGeom.Sphere))  # True True

#fr Classe.Define(stage, path) crée un prim de ce type, comme stage.DefinePrim(path, "Scope"),
#fr et rend l'objet de la classe. Un Scope range des prims, sans pouvoir les transformer.
#en Class.Define(stage, path) creates a prim of that type, like stage.DefinePrim(path, "Scope"),
#en and returns the object of the class. A Scope holds prims, and cannot transform them.
lights = UsdGeom.Scope.Define(stage, "/Set/Lights")

#fr Les schémas héritent les uns des autres. IsA répond True pour la classe du prim et pour
#fr toutes celles dont elle hérite : une Sphere est aussi un Xformable, un Scope non.
#en Schemas inherit from one another. IsA answers True for the class of the prim and for every
#en class it inherits from: a Sphere is also an Xformable, a Scope is not.
xformables = [str(prim.GetPath()) for prim in stage.Traverse() if prim.IsA(UsdGeom.Xformable)]
print(xformables)  # ['/Set', '/Set/Props', '/Set/Props/Ball', '/Set/Props/Crate', '/Set/Pole']
print(lights.GetPrim().IsA(UsdGeom.Imageable))  # True

#fr Un API schema s'ajoute à un prim, quel que soit son type. Apply l'inscrit dans le fichier
#fr et rend l'objet de sa classe. HasAPI le teste.
#en An API schema is added to a prim, whatever its type. Apply records it in the file and
#en returns the object of its class. HasAPI tests it.
before = ball.HasAPI(UsdGeom.VisibilityAPI)
visibility_api = UsdGeom.VisibilityAPI.Apply(ball)
print(before, ball.HasAPI(UsdGeom.VisibilityAPI))  # False True
print(ball.GetAppliedSchemas())  # ['VisibilityAPI']

#fr L'API schema apporte ses attributs au prim, avec leurs fallbacks.
#en The API schema brings its attributes to the prim, with their fallbacks.
print(visibility_api.GetGuideVisibilityAttr().Get())  # invisible

results = [
    [type(crate).__name__, type(cube).__name__, cube.GetPrim() == crate, size.Get()],
    [bool(UsdGeom.Cube(ball)), ball.IsA(UsdGeom.Cube), bool(UsdGeom.Sphere(ball)), ball.IsA(UsdGeom.Sphere)],
    [xformables, lights.GetPrim().IsA(UsdGeom.Imageable), lights.GetPrim().IsA(UsdGeom.Xformable)],
    [before, ball.HasAPI(UsdGeom.VisibilityAPI), ball.GetAppliedSchemas(), visibility_api.GetGuideVisibilityAttr().Get()],
]

usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Save() écrit shot.usda : la leçon suivante continue cette scène.
#en Save() writes shot.usda: the next lesson carries on with this scene.
stage.Save()

from pxr import Sdf, Usd, UsdGeom

# @reprise 2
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

#fr GetPath() rend le path du prim. C'est un objet Sdf.Path, pas une chaîne de caractères :
#fr il sait donner son dernier nom, le path de son parent, et le nombre de noms qu'il contient.
#en GetPath() returns the path of the prim. It is an Sdf.Path object, not a string:
#en it can give its last name, the path of its parent, and how many names it holds.
balle = stage.GetPrimAtPath("/Set/Props/Ball")
path = balle.GetPath()
print(path, path.name, path.GetParentPath(), path.pathElementCount)  # /Set/Props/Ball Ball /Set/Props 3

#fr AppendChild(nom) rend le path d'un enfant. AppendProperty(nom) rend le path d'un attribut :
#fr le path du prim, un point, le nom de l'attribut.
#en AppendChild(name) returns the path of a child. AppendProperty(name) returns the path of an
#en attribute: the path of the prim, a dot, the name of the attribute.
path_construit = Sdf.Path("/Set").AppendChild("Props").AppendChild("Ball")
path_du_rayon = path_construit.AppendProperty("radius")
print(path_construit == path, path_du_rayon)  # True /Set/Props/Ball.radius

#fr GetAttributeAtPath(path) rend l'attribut qui se trouve à ce path du stage.
#fr GetPrimPath() revient du path de l'attribut à celui de son prim.
#en GetAttributeAtPath(path) returns the attribute found at that path on the stage.
#en GetPrimPath() goes back from the path of the attribute to the path of its prim.
rayon = stage.GetAttributeAtPath(path_du_rayon)
print(rayon.Get(), path_du_rayon.GetPrimPath())  # 1.0 /Set/Props/Ball

#fr GetParent() rend le parent du prim, GetChildren() ses enfants, GetChild(nom) l'un d'eux.
#en GetParent() returns the parent of the prim, GetChildren() its children, GetChild(name) one of them.
parent = balle.GetParent()
caisse = parent.GetChild("Crate")
print(parent.GetPath(), parent.GetChildrenNames(), caisse.GetPath())  # /Set/Props ['Ball', 'Crate'] /Set/Props/Crate

#fr Le parent de /Set est le root du stage. Son path est /.
#en The parent of /Set is the root of the stage. Its path is /.
print(stage.GetPrimAtPath("/Set").GetParent().GetPath())  # /

#fr Usd.PrimRange(prim) parcourt le prim puis tous ses descendants.
#en Usd.PrimRange(prim) visits the prim, then all of its descendants.
groupe = stage.GetPrimAtPath("/Set/Props")
sous_arbre = [str(prim.GetPath()) for prim in Usd.PrimRange(groupe)]
print(sous_arbre)  # ['/Set/Props', '/Set/Props/Ball', '/Set/Props/Crate']

#fr Le groupe devient invisible. L'attribut visibility de Ball ne change pas : il vaut toujours
#fr inherited, « comme mon parent ». ComputeVisibility() donne le résultat pour ce prim, une fois
#fr tous ses ancêtres pris en compte.
#en The group becomes invisible. The visibility attribute of Ball does not change: it still reads
#en inherited, "same as my parent". ComputeVisibility() gives the result for this prim, once all
#en of its ancestors are taken into account.
groupe.GetAttribute("visibility").Set("invisible")
poteau = stage.GetPrimAtPath("/Set/Pole")
print(balle.GetAttribute("visibility").Get())  # inherited
print(UsdGeom.Imageable(balle).ComputeVisibility())  # invisible
print(UsdGeom.Imageable(poteau).ComputeVisibility())  # inherited

results = [
    [str(path), path.name, str(path.GetParentPath()), path.pathElementCount],
    [str(path_construit), str(path_du_rayon), rayon.Get(), str(path_du_rayon.GetPrimPath())],
    [str(parent.GetPath()), parent.GetChildrenNames(), str(caisse.GetPath()), str(stage.GetPrimAtPath("/Set").GetParent().GetPath())],
    [sous_arbre, balle.GetAttribute("visibility").Get(), UsdGeom.Imageable(balle).ComputeVisibility(), UsdGeom.Imageable(poteau).ComputeVisibility()],
]

usda = stage.GetRootLayer().ExportToString()
print(usda)

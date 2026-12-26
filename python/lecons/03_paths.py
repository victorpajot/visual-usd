from pxr import Sdf, Usd, UsdGeom

#fr Open(file) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr GetPath() rend le path du prim. C'est un objet Sdf.Path, pas une chaîne de caractères :
#fr il sait donner son dernier nom, le path de son parent, et le nombre de noms qu'il contient.
#en GetPath() returns the path of the prim. It is an Sdf.Path object, not a string:
#en it can give its last name, the path of its parent, and how many names it holds.
ball = stage.GetPrimAtPath("/Set/Props/Ball")
path = ball.GetPath()
print(path, path.name, path.GetParentPath(), path.pathElementCount)  # /Set/Props/Ball Ball /Set/Props 3

#fr AppendChild(name) rend le path d'un enfant. AppendProperty(name) rend le path d'un attribut :
#fr le path du prim, un point, le nom de l'attribut.
#en AppendChild(name) returns the path of a child. AppendProperty(name) returns the path of an
#en attribute: the path of the prim, a dot, the name of the attribute.
built_path = Sdf.Path("/Set").AppendChild("Props").AppendChild("Ball")
radius_path = built_path.AppendProperty("radius")
print(built_path == path, radius_path)  # True /Set/Props/Ball.radius

#fr GetAttributeAtPath(path) rend l'attribut qui se trouve à ce path du stage.
#fr GetPrimPath() revient du path de l'attribut à celui de son prim.
#en GetAttributeAtPath(path) returns the attribute found at that path on the stage.
#en GetPrimPath() goes back from the path of the attribute to the path of its prim.
radius = stage.GetAttributeAtPath(radius_path)
print(radius.Get(), radius_path.GetPrimPath())  # 1.0 /Set/Props/Ball

#fr GetParent() rend le parent du prim, GetChildren() ses enfants, GetChild(name) l'un d'eux.
#en GetParent() returns the parent of the prim, GetChildren() its children, GetChild(name) one of them.
parent = ball.GetParent()
crate = parent.GetChild("Crate")
print(parent.GetPath(), parent.GetChildrenNames(), crate.GetPath())  # /Set/Props ['Ball', 'Crate'] /Set/Props/Crate

#fr Le parent de /Set est le root du stage. Son path est /.
#en The parent of /Set is the root of the stage. Its path is /.
print(stage.GetPrimAtPath("/Set").GetParent().GetPath())  # /

#fr Usd.PrimRange(prim) parcourt le prim puis tous ses descendants.
#en Usd.PrimRange(prim) visits the prim, then all of its descendants.
props = stage.GetPrimAtPath("/Set/Props")
subtree = [str(prim.GetPath()) for prim in Usd.PrimRange(props)]
print(subtree)  # ['/Set/Props', '/Set/Props/Ball', '/Set/Props/Crate']

#fr Le groupe devient invisible. L'attribut visibility de Ball ne change pas : il vaut toujours
#fr inherited, « comme mon parent ». ComputeVisibility() donne le résultat pour ce prim, une fois
#fr tous ses ancêtres pris en compte.
#en The group becomes invisible. The visibility attribute of Ball does not change: it still reads
#en inherited, "same as my parent". ComputeVisibility() gives the result for this prim, once all
#en of its ancestors are taken into account.
props.GetAttribute("visibility").Set("invisible")
pole = stage.GetPrimAtPath("/Set/Pole")
print(ball.GetAttribute("visibility").Get())  # inherited
print(UsdGeom.Imageable(ball).ComputeVisibility())  # invisible
print(UsdGeom.Imageable(pole).ComputeVisibility())  # inherited

results = [
    [str(path), path.name, str(path.GetParentPath()), path.pathElementCount],
    [str(built_path), str(radius_path), radius.Get(), str(radius_path.GetPrimPath())],
    [str(parent.GetPath()), parent.GetChildrenNames(), str(crate.GetPath()), str(stage.GetPrimAtPath("/Set").GetParent().GetPath())],
    [subtree, ball.GetAttribute("visibility").Get(), UsdGeom.Imageable(ball).ComputeVisibility(), UsdGeom.Imageable(pole).ComputeVisibility()],
]

usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Props redevient visible, puis Save() écrit shot.usda : la leçon suivante retrouve tous les prims.
#en Props becomes visible again, then Save() writes shot.usda: the next lesson finds every prim.
props.GetAttribute("visibility").Set("inherited")
stage.Save()

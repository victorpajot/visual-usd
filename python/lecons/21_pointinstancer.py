from pxr import Usd, UsdGeom

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Un PointInstancer : un seul prim, qui place toutes les copies.
#en A PointInstancer: a single prim, which places all the copies.
rocks = UsdGeom.PointInstancer.Define(stage, "/Set/Rocks")

#fr Ses prototypes, rangés sous lui : ce qu'il contient n'est dessiné qu'à travers ses copies.
#en Its prototypes, stored under it: what it contains is only drawn through its copies.
dossier = "/Set/Rocks/Prototypes"
UsdGeom.Scope.Define(stage, dossier)
pebble = UsdGeom.Sphere.Define(stage, dossier + "/Pebble")
pebble.GetRadiusAttr().Set(0.5)
block = UsdGeom.Cube.Define(stage, dossier + "/Block")
block.GetSizeAttr().Set(1)

#fr prototypes est une relationship : une propriété qui désigne d'autres prims par leur path.
#fr L'ordre compte : Pebble a le rang 0, Block le rang 1.
#en prototypes is a relationship: a property that points at other prims by their path.
#en The order matters: Pebble has rank 0, Block rank 1.
prototypes = rocks.CreatePrototypesRel()
prototypes.SetTargets([pebble.GetPath(), block.GetPath()])

#fr Cinq copies. protoIndices donne le rang du prototype de chacune, positions sa place.
#en Five copies. protoIndices gives the rank of the prototype of each one, positions its place.
rocks.CreateProtoIndicesAttr([0, 1, 0, 0, 1])
places = [(-8, 0.5, 1), (-4, 0.5, 1), (0, 1, 1), (4, 0.5, 1), (8, 0.5, 1)]
rocks.CreatePositionsAttr(places)
print(rocks.GetInstanceCount())  # 5

#fr scales : l'échelle de chaque copie, au même rang. La troisième est deux fois plus grande.
#en scales: the scale of each copy, at the same rank. The third one is twice as big.
rocks.CreateScalesAttr([(1, 1, 1), (1, 1, 1), (2, 2, 2), (1, 1, 1), (1, 1, 1)])
temps = Usd.TimeCode.Default()
matrices = rocks.ComputeInstanceTransformsAtTime(temps, temps)
print(matrices[2])
#fr ( (2, 0, 0, 0), (0, 2, 0, 0), (0, 0, 2, 0), (0, 1, 1, 1) )
#en ( (2, 0, 0, 0), (0, 2, 0, 0), (0, 0, 2, 0), (0, 1, 1, 1) )

#fr Une copie n'est pas un prim : sous Rocks, le stage ne compte que les prototypes.
#en A copy is not a prim: under Rocks, the stage only has the prototypes.
sous_rocks = [prim.GetName() for prim in Usd.PrimRange(rocks.GetPrim())]
print(sous_rocks)  # ['Rocks', 'Prototypes', 'Pebble', 'Block']

#fr invisibleIds cache des copies. Sans ids écrits, l'id d'une copie est son rang.
#en invisibleIds hides copies. With no ids written, the id of a copy is its rank.
rocks.CreateInvisibleIdsAttr([3])
masque = rocks.ComputeMaskAtTime(temps)
print(list(masque))  # [True, True, True, False, True]

results = [
    rocks.GetInstanceCount(),
    [list(row) for row in matrices[2]],
    sous_rocks,
    list(masque),
    [str(path) for path in prototypes.GetTargets()],
]
usda = stage.GetRootLayer().ExportToString()
stage.Save()

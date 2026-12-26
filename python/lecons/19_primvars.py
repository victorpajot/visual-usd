from pxr import Sdf, Usd, UsdGeom

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Le sol : un Mesh de six points. faceVertexCounts donne le nombre de coins de chaque face,
#fr faceVertexIndices le point de chaque coin.
#en The ground: a Mesh of six points. faceVertexCounts gives the number of corners of each face,
#en faceVertexIndices the point of each corner.
ground = UsdGeom.Mesh.Define(stage, "/Set/Ground")
ground.CreatePointsAttr([(-10, 0, -2), (0, 0, -2), (10, 0, -2), (-10, 0, 2), (0, 0, 2), (10, 0, 2)])
ground.CreateFaceVertexCountsAttr([4, 4])
ground.CreateFaceVertexIndicesAttr([0, 3, 4, 1, 1, 4, 5, 2])
#fr none : le sol reste polygonal, sans subdivision au rendu.
#en none: the ground stays polygonal, with no subdivision at render time.
no_subdiv = UsdGeom.Tokens.none
ground.CreateSubdivisionSchemeAttr(no_subdiv)

points = len(ground.GetPointsAttr().Get())
faces = ground.GetFaceCount()
corners = len(ground.GetFaceVertexIndicesAttr().Get())
print(points, faces, corners)  # 6 2 8

#fr displayColor est un primvar. Son interpolation dit où se posent ses valeurs : uniform, une par face.
#en displayColor is a primvar. Its interpolation states where its values sit: uniform, one per face.
per_face = UsdGeom.Tokens.uniform
color = ground.CreateDisplayColorPrimvar(per_face)
color.Set([(0, 0.5, 0), (0.5, 0.5, 0)])
print(color.GetInterpolation(), len(color.Get()))  # uniform 2

#fr Le nombre de valeurs qu'un primvar du sol doit porter, pour chaque interpolation.
#en The number of values a primvar of the ground has to hold, for each interpolation.
expected = {"constant": 1, "uniform": faces, "vertex": points, "faceVarying": corners}
print(expected)  # {'constant': 1, 'uniform': 2, 'vertex': 6, 'faceVarying': 8}

#fr Un primvar qui n'écrit pas d'interpolation est constant : une valeur pour tout le prim.
#en A primvar that writes no interpolation is constant: one value for the whole prim.
ball = UsdGeom.Sphere.Get(stage, "/Set/Props/Ball")
red = ball.GetDisplayColorPrimvar()
print(red.GetInterpolation())  # constant

#fr Un primvar destiné aux shaders, écrit sur Props. Il est constant : les descendants de Props le reçoivent.
#en A primvar meant for the shaders, written on Props. It is constant: the descendants of Props receive it.
props = stage.GetPrimAtPath("/Set/Props")
props_api = UsdGeom.PrimvarsAPI(props)
wetness = props_api.CreatePrimvar("wetness", Sdf.ValueTypeNames.Float)
wetness.Set(0.5)

api = UsdGeom.PrimvarsAPI(ball)
received = api.FindPrimvarWithInheritance("wetness")
print(api.HasPrimvar("wetness"), received.Get(), received.GetAttr().GetPath())
#fr False 0.5 /Set/Props.primvars:wetness
#en False 0.5 /Set/Props.primvars:wetness

results = [
    [points, faces, corners],
    [color.GetInterpolation(), len(color.Get())],
    [[name, count] for name, count in expected.items()],
    red.GetInterpolation(),
    [api.HasPrimvar("wetness"), received.Get(), str(received.GetAttr().GetPath())],
]
usda = stage.GetRootLayer().ExportToString()
stage.Save()

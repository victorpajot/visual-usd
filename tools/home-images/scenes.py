"""Les scènes de la page d'accueil, écrites avec l'API USD (usd-core).

    python tools/home-images/scenes.py <dossier de sortie>

Chacune part de la scène fil rouge, `shot.usda`, telle que la dernière leçon « Valeurs animées » l'enregistre :
elle l'ouvre en sublayer ou en reference et n'écrit que ses propres opinions par-dessus.
Chaque scène est écrite deux fois : `<nom>.usda`, à ouvrir dans usdview, et `<nom>.render.usda`, à plat et en
maillages, que render.py rend avec Cycles (l'import USD de Blender ne lit pas le matériau d'un Sphere ou d'un Cube).
"""
import json
import math
import random
import sys
from pathlib import Path

from pxr import Gf, Sdf, Usd, UsdGeom, UsdLux, UsdShade, Vt

ROOT = Path(__file__).resolve().parents[2]
# Charte du site (or, ciel, rouge, rose, turquoise, violet) en linéaire : couleur, metallic, roughness.
LOOKS = {
    "Gold": ((0.88, 0.48, 0.06), 1.0, 0.28),
    "Sky": ((0.10, 0.42, 0.85), 0.0, 0.22),
    "Red": ((0.72, 0.05, 0.04), 0.0, 0.12),
    "Rose": ((0.80, 0.16, 0.34), 0.0, 0.3),
    "Teal": ((0.03, 0.45, 0.38), 0.0, 0.3),
    "Violet": ((0.28, 0.14, 0.72), 0.0, 0.3),
    "Chrome": ((0.92, 0.92, 0.94), 1.0, 0.04),
    "Floor": ((0.05, 0.06, 0.125), 0.0, 0.45),
}


def material(stage, root, name):
    color, metallic, roughness = LOOKS[name]
    mat = UsdShade.Material.Define(stage, f"{root}/{name}")
    shader = UsdShade.Shader.Define(stage, f"{root}/{name}/Surface")
    shader.CreateIdAttr("UsdPreviewSurface")
    shader.CreateInput("diffuseColor", Sdf.ValueTypeNames.Color3f).Set(Gf.Vec3f(*color))
    shader.CreateInput("metallic", Sdf.ValueTypeNames.Float).Set(metallic)
    shader.CreateInput("roughness", Sdf.ValueTypeNames.Float).Set(roughness)
    mat.CreateSurfaceOutput().ConnectToSource(shader.ConnectableAPI(), "surface")
    return mat


def bind(prim, mat):
    UsdShade.MaterialBindingAPI.Apply(prim).Bind(mat)


def look_at(prim, eye, target):
    matrix = Gf.Matrix4d().SetLookAt(Gf.Vec3d(*eye), Gf.Vec3d(*target), Gf.Vec3d(0, 1, 0)).GetInverse()
    UsdGeom.Xformable(prim).AddTransformOp().Set(matrix)


def camera(stage, eye, target, focal, fstop=0.0, focus=None):
    cam = UsdGeom.Camera.Define(stage, "/Camera")
    look_at(cam.GetPrim(), eye, target)
    cam.CreateFocalLengthAttr(focal)
    cam.CreateHorizontalApertureAttr(36)
    cam.CreateVerticalApertureAttr(22.5)
    cam.CreateClippingRangeAttr(Gf.Vec2f(0.1, 1000))
    cam.CreateFStopAttr(fstop)
    cam.CreateFocusDistanceAttr(focus or (Gf.Vec3d(*eye) - Gf.Vec3d(*target)).GetLength())


def rect_light(stage, name, eye, target, size, power, color=(1, 1, 1)):
    light = UsdLux.RectLight.Define(stage, f"/Stage/{name}")
    look_at(light.GetPrim(), eye, target)
    light.CreateWidthAttr(size[0])
    light.CreateHeightAttr(size[1])
    light.CreateIntensityAttr(power)
    light.CreateColorAttr(Gf.Vec3f(*color))


def floor(stage, back=-16.0, y=-1.0, half=120.0, front=60.0, radius=8.0, height=60.0):
    """Un sol qui remonte en courbe derrière la scène, comme un cyclorama de studio : pas d'horizon."""
    profile = [(y, front), (y, back + radius)]
    profile += [(y + radius * (1 - math.cos(a)), back + radius - radius * math.sin(a)) for a in (math.pi / 2 * k / 24 for k in range(1, 25))]
    profile.append((height, back))
    mesh = UsdGeom.Mesh.Define(stage, "/Stage/Floor")
    mesh.CreatePointsAttr([Gf.Vec3f(x, py, pz) for py, pz in profile for x in (-half, half)])
    mesh.CreateFaceVertexCountsAttr([4] * (len(profile) - 1))
    mesh.CreateFaceVertexIndicesAttr([i for k in range(len(profile) - 1) for i in (2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2)])
    mesh.CreateSubdivisionSchemeAttr(UsdGeom.Tokens.none)
    bind(mesh.GetPrim(), material(stage, "/Stage/Looks", "Floor"))


def new_stage(path):
    path.unlink(missing_ok=True)
    stage = Usd.Stage.CreateNew(str(path))
    UsdGeom.SetStageUpAxis(stage, UsdGeom.Tokens.y)
    UsdGeom.SetStageMetersPerUnit(stage, 1)
    return stage


def studio(stage, target=(0, 0.5, 0)):
    """Une grande face à gauche, un contre bleuté, une débouche faible, et une lampe pour le fond."""
    x, y, z = target
    rect_light(stage, "Key", (x - 7, y + 8, z + 6), target, (5, 5), 30, (1, 0.93, 0.82))
    rect_light(stage, "Rim", (x + 7, y + 5, z - 8), target, (7, 4), 14, (0.5, 0.72, 1))
    rect_light(stage, "Backdrop", (x, y + 12, z - 6), (x, y, z - 16), (14, 4), 10, (0.45, 0.55, 1))
    rect_light(stage, "Fill", (x + 9, y + 3, z + 8), target, (8, 6), 3.5, (0.75, 0.82, 1))


def dress(stage, root="/Set", ball="Red", crate="Gold", pole="Sky"):
    """Matériaux de la scène des leçons ; Pole, couché par la leçon 5, est posé sur le sol."""
    for name, look in (("Props/Ball", ball), ("Props/Crate", crate), ("Pole", pole)):
        bind(stage.OverridePrim(f"{root}/{name}"), material(stage, "/Stage/Looks", look))
    stage.OverridePrim(f"{root}/Pole").CreateAttribute("xformOp:translate", Sdf.ValueTypeNames.Double3).Set((3.2, -0.75, 0.6))


def lesson_scene(out, name, back=-16.0):
    stage = new_stage(out / f"{name}.usda")
    stage.GetRootLayer().subLayerPaths.append("./shot.usda")
    dress(stage)
    floor(stage, back)
    return stage


def part_1(out):
    stage = lesson_scene(out, "partie-1")
    studio(stage)
    camera(stage, (4.4, 3.4, 12.5), (0.95, 0.55, 0), 46)
    stage.Save()


def asset(out):
    """Un asset, Ball sur Crate, avec un variant set « look »."""
    stage = new_stage(out / "asset.usda")
    root = UsdGeom.Xform.Define(stage, "/Asset").GetPrim()
    stage.SetDefaultPrim(root)
    ball = UsdGeom.Sphere.Define(stage, "/Asset/Ball")
    ball.AddTranslateOp().Set((0, 2, 0))
    crate = UsdGeom.Cube.Define(stage, "/Asset/Crate")
    looks = root.GetVariantSets().AddVariantSet("look")
    for variant, crate_look, ball_look in (("gold", "Gold", "Red"), ("sky", "Sky", "Gold"), ("rose", "Rose", "Chrome"), ("teal", "Teal", "Rose"), ("violet", "Violet", "Sky")):
        looks.AddVariant(variant)
        looks.SetVariantSelection(variant)
        with looks.GetVariantEditContext():
            bind(crate.GetPrim(), material(stage, "/Asset/Looks", crate_look))
            bind(ball.GetPrim(), material(stage, "/Asset/Looks", ball_look))
    looks.SetVariantSelection("gold")
    stage.Save()


def reference(stage, path, position, variant, turn=0.0):
    prim = UsdGeom.Xform.Define(stage, path)
    prim.AddTranslateOp().Set(position)
    prim.AddRotateYOp().Set(turn)
    prim.GetPrim().GetReferences().AddReference("./asset.usda")
    prim.GetPrim().GetVariantSet("look").SetVariantSelection(variant)


def part_2(out):
    stage = new_stage(out / "partie-2.usda")
    floor(stage)
    for k, variant in enumerate(("teal", "sky", "gold", "rose", "violet")):
        reference(stage, f"/World/Asset_{k + 1}", ((k - 2) * 3.1, 0, -abs(k - 2) * 1.1), variant, 24)
    studio(stage)
    camera(stage, (0, 3.4, 17), (0, 0.7, -0.6), 44)
    stage.Save()


def part_3(out):
    stage = new_stage(out / "partie-3.usda")
    floor(stage, back=-70.0)
    rng = random.Random(7)
    instancer = UsdGeom.PointInstancer.Define(stage, "/World/Instancer")
    looks = ("Gold", "Sky", "Rose", "Chrome")
    for look in looks:
        for kind in ("Sphere", "Cube"):
            path = f"/World/Instancer/Prototypes/{kind}_{look}"
            geom = UsdGeom.Sphere.Define(stage, path) if kind == "Sphere" else UsdGeom.Cube.Define(stage, path)
            bind(geom.GetPrim(), material(stage, "/Stage/Looks", look))
            instancer.CreatePrototypesRel().AddTarget(path)
    positions, scales, orientations, indices = [], [], [], []
    for row in range(64):
        for column in range(64):
            size = rng.uniform(0.2, 0.42)
            x, z = (column - 31.5) * 1.05 + rng.uniform(-0.3, 0.3), 7 - row * 1.05 + rng.uniform(-0.3, 0.3)
            positions.append(Gf.Vec3f(x, -1 + size, z))
            scales.append(Gf.Vec3f(size))
            orientations.append(Gf.Quath(Gf.Rotation(Gf.Vec3d(0, 1, 0), rng.uniform(0, 90)).GetQuat()))
            indices.append(rng.randrange(2 * len(looks)))
    instancer.CreatePositionsAttr(positions)
    instancer.CreateScalesAttr(scales)
    instancer.CreateOrientationsAttr(Vt.QuathArray(orientations))
    instancer.CreateProtoIndicesAttr(indices)
    rect_light(stage, "Warm", (-9, 5, 0), (-2, -1, -3), (3, 3), 60, (1, 0.55, 0.2))
    rect_light(stage, "Cool", (10, 6, -8), (1, -1, -4), (4, 4), 60, (0.25, 0.55, 1))
    rect_light(stage, "Pink", (0, 7, -26), (0, -1, -12), (8, 4), 45, (1, 0.3, 0.55))
    rect_light(stage, "Top", (0, 12, 6), (0, -1, 0), (6, 6), 9)
    camera(stage, (0, 3.6, 11), (0, -1.4, 0), 36)
    stage.Save()


def quiz(out):
    """La même scène que la partie 1 : render.py en garde la passe de normales."""
    stage = lesson_scene(out, "quiz")
    studio(stage)
    camera(stage, (4.4, 3.4, 12.5), (0.95, 0.55, 0), 46)
    stage.Save()


def banner(out):
    """La scène des leçons en gros plan à droite, l'asset référencé en profondeur, la place du titre à gauche."""
    stage = lesson_scene(out, "banniere", back=-46.0)
    variants = ("teal", "sky", "rose", "violet", "gold")
    rng = random.Random(3)
    k = 0
    for row in range(5):
        for column in range(9):
            position = ((column - 5) * 5.2 + (row % 2) * 2.6 + rng.uniform(-0.6, 0.6), 0, -8 - row * 6 + rng.uniform(-0.8, 0.8))
            reference(stage, f"/World/Asset_{k + 1:02}", position, variants[rng.randrange(5)], rng.uniform(0, 90))
            k += 1
    studio(stage)
    rect_light(stage, "Back", (-4, 14, -24), (-2, 0, -16), (24, 6), 6, (0.8, 0.86, 1))
    stage.GetPrimAtPath("/Set/Pole").GetAttribute("xformOp:translate").Set((1.7, -0.75, 1.4))
    camera(stage, (-2.2, 3.4, 23), (-4.4, 0.95, 0), 50, fstop=3.2, focus=22)
    stage.Save()


def grid_mesh(prim, points, faces):
    mesh = UsdGeom.Mesh(prim)
    prim.SetTypeName("Mesh")
    mesh.CreatePointsAttr([Gf.Vec3f(*p) for p in points])
    mesh.CreateFaceVertexCountsAttr([len(f) for f in faces])
    mesh.CreateFaceVertexIndicesAttr([i for f in faces for i in f])
    mesh.CreateSubdivisionSchemeAttr(UsdGeom.Tokens.none)


def sphere_mesh(prim, radius, rings=48, segments=96):
    points = [(0, radius, 0), (0, -radius, 0)]
    for i in range(1, rings):
        a = math.pi * i / rings
        for j in range(segments):
            b = 2 * math.pi * j / segments
            points.append((radius * math.sin(a) * math.sin(b), radius * math.cos(a), radius * math.sin(a) * math.cos(b)))
    at = lambda i, j: 2 + (i - 1) * segments + j % segments
    faces = [(0, at(1, j), at(1, j + 1)) for j in range(segments)]
    faces += [(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)) for i in range(1, rings - 1) for j in range(segments)]
    faces += [(1, at(rings - 1, j + 1), at(rings - 1, j)) for j in range(segments)]
    grid_mesh(prim, points, faces)


def cube_mesh(prim, size):
    h = size / 2
    points = [(x, y, z) for x in (-h, h) for y in (-h, h) for z in (-h, h)]
    grid_mesh(prim, points, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])


def cylinder_mesh(prim, radius, height, segments=64):
    """Axe Y, comme Pole."""
    points = [(radius * math.sin(2 * math.pi * j / segments), y, radius * math.cos(2 * math.pi * j / segments)) for y in (-height / 2, height / 2) for j in range(segments)]
    n = segments
    faces = [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)]
    faces += [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    grid_mesh(prim, points, faces)


def flatten_for_render(out, name):
    layer = Usd.Stage.Open(str(out / f"{name}.usda")).Flatten()
    stage = Usd.Stage.Open(layer)
    for prim in stage.Traverse():
        if prim.IsA(UsdGeom.Sphere):
            sphere_mesh(prim, UsdGeom.Sphere(prim).GetRadiusAttr().Get())
        elif prim.IsA(UsdGeom.Cube):
            cube_mesh(prim, UsdGeom.Cube(prim).GetSizeAttr().Get())
        elif prim.IsA(UsdGeom.Cylinder):
            cylinder = UsdGeom.Cylinder(prim)
            cylinder_mesh(prim, cylinder.GetRadiusAttr().Get(), cylinder.GetHeightAttr().Get())
    layer.Export(str(out / f"{name}.render.usda"))


def main():
    out = Path(sys.argv[1]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    lessons = json.loads((ROOT / "fixtures/lecons.json").read_text())["lessons"]
    (out / "shot.usda").write_text(lessons["animation"]["default"]["usda"])
    asset(out)
    for write in (banner, part_1, part_2, part_3, quiz):
        write(out)
    for name in ("banniere", "partie-1", "partie-2", "partie-3", "quiz"):
        flatten_for_render(out, name)


main()

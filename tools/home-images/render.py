"""Rend les scènes de scenes.py avec Cycles, le path tracer de Blender (paquet pip bpy), en WebP.

    python tools/home-images/render.py <dossier de scenes.py> <dossier des images> [nom…]
    QUALITY=0.1 python tools/home-images/render.py …      essai rapide, moins de samples
"""
import os
import sys
from pathlib import Path

import bpy

IMAGES = {  # largeur, hauteur, samples
    "banniere": (1920, 800, 128),
    "partie-1": (640, 400, 200),
    "partie-2": (640, 400, 200),
    "partie-3": (640, 400, 200),
    "quiz": (640, 400, 64),
}
QUALITY = float(os.environ.get("QUALITY", 1))


def soften():
    """Une arête vive ne renvoie aucun reflet : un petit biseau sur les cubes, un lissé sur les surfaces rondes."""
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        if len(obj.data.polygons) == 6:
            bevel = obj.modifiers.new("Bevel", "BEVEL")
            bevel.width, bevel.segments = 0.04, 3
        else:
            for face in obj.data.polygons:
                face.use_smooth = len(face.vertices) <= 4


def link_prototypes():
    """L'import crée le PointInstancer mais laisse vide la collection de ses prototypes : la remplir."""
    for cloud in [o for o in bpy.data.objects if o.type == "POINTCLOUD"]:
        prototypes = bpy.data.collections.new("Prototypes")
        for obj in [o for o in bpy.data.objects if o.name.startswith(("Sphere_", "Cube_"))]:
            for owner in list(obj.users_collection):
                owner.objects.unlink(obj)
            prototypes.objects.link(obj)
        for modifier in cloud.modifiers:
            for node in modifier.node_group.nodes:
                if node.type == "COLLECTION_INFO":
                    node.inputs["Collection"].default_value = prototypes


def world(color, strength):
    w = bpy.data.worlds.new("World")
    bpy.context.scene.world = w
    w.use_nodes = True
    background = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    background.inputs[0].default_value = (*color, 1)
    background.inputs[1].default_value = strength


def render(name, source, target):
    width, height, samples = IMAGES[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.usd_import(filepath=str(source / f"{name}.render.usda"), set_frame_range=False)
    soften()
    link_prototypes()
    scene = bpy.context.scene
    scene.frame_set(1)
    scene.camera = next(o for o in bpy.data.objects if o.type == "CAMERA")
    # Le fond : l'encre de la charte.
    world((0.007, 0.01, 0.026), 1.0)
    scene.render.engine = "CYCLES"
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 100
    scene.cycles.samples = max(8, round(samples * QUALITY))
    scene.cycles.use_denoising = name != "quiz"
    if name == "quiz":
        normals(scene, target / "quiz.webp")
        return
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 84
    scene.render.filepath = str(target / f"{name}.webp")
    bpy.ops.render.render(write_still=True)


def normals(scene, path):
    """La passe de normales, ramenée de [-1, 1] à [0, 1] par un matériau émissif posé sur toute la scène."""
    mat = bpy.data.materials.new("Normals")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    geometry = nodes.new("ShaderNodeNewGeometry")
    scale = nodes.new("ShaderNodeVectorMath")
    scale.operation = "MULTIPLY_ADD"
    scale.inputs[1].default_value = scale.inputs[2].default_value = (0.5, 0.5, 0.5)
    emission = nodes.new("ShaderNodeEmission")
    output = nodes.new("ShaderNodeOutputMaterial")
    links.new(geometry.outputs["Normal"], scale.inputs[0])
    links.new(scale.outputs[0], emission.inputs[0])
    links.new(emission.outputs[0], output.inputs[0])
    scene.view_layers[0].material_override = mat
    for light in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(light)
    scene.view_settings.view_transform = "Raw"
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 84
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


source, target = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
target.mkdir(parents=True, exist_ok=True)
for name in sys.argv[3:] or IMAGES:
    render(name, source, target)

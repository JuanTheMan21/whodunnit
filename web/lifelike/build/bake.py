"""Bake the kitchen to a few textures and export browser geometry.

  blender -b kitchen.blend -P bake.py -- OUT_DIR [GROUP ...]

Each group becomes one mesh with one UV map and up to three images:
  *_albedo (colour), *_orm (roughness in G, metal in B), *_light (baked light, HDR)
The KEY lamp is left out of the direct light, because the browser casts it live.
"""

from __future__ import annotations

import sys
from pathlib import Path

import bpy
from mathutils import Matrix

ARGS = sys.argv[sys.argv.index("--") + 1 :]
OUT = Path(ARGS[0]).resolve()
ONLY = ARGS[1:]  # group names to redo; empty means everything
# group: (colour size, light size or 0 for things the player picks up)
GROUPS = {
    "ROOM": (4096, 2048),
    "COUNTER": (2048, 1024),
    "PROPS": (4096, 2048),
    "COOKER": (1024, 0),
    "PIN": (1024, 0),
    "SHEET": (2048, 0),
}
scene = bpy.context.scene


def setup() -> None:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type == "OPTIX"
    scene.render.engine, scene.cycles.device = "CYCLES", "GPU"
    scene.cycles.max_bounces = 6
    scene.render.bake.margin = 8


def merge(group: str):
    """Join a group into one mesh with a fresh, non-overlapping UV map."""
    objs = [o for o in bpy.data.collections[group].objects if o.type == "MESH"]
    root = objs[0].parent
    frame = root.matrix_world.copy() if root else Matrix()
    bpy.ops.object.select_all(action="DESELECT")
    deps = bpy.context.evaluated_depsgraph_get()
    for obj in objs:
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(deps))
        mesh.transform(obj.matrix_world)
        obj.modifiers.clear()
        obj.data, obj.parent = mesh, None
        obj.matrix_world = Matrix()
        if mesh.uv_layers and mesh.uv_layers.active:
            mesh.uv_layers.active.name = "src"  # same name everywhere, so joining keeps it
        else:
            mesh.uv_layers.new(name="src")
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    obj = objs[0]
    obj.name = obj.data.name = group
    for mat in obj.data.materials:  # pin original image lookups to the source UVs
        for node in list(mat.node_tree.nodes):
            if node.type == "TEX_IMAGE" and not node.inputs["Vector"].is_linked:
                uv = mat.node_tree.nodes.new("ShaderNodeUVMap")
                uv.uv_map = "src"
                mat.node_tree.links.new(uv.outputs[0], node.inputs["Vector"])
    obj.data.uv_layers.active = obj.data.uv_layers.new(name="bake")
    obj.data.uv_layers["bake"].active_render = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.0015, area_weight=0.2)
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj, frame


def aim(obj, image) -> None:
    for mat in obj.data.materials:
        nodes = mat.node_tree.nodes
        node = nodes.get("BAKE") or nodes.new("ShaderNodeTexImage")
        node.name, node.image = "BAKE", image
        nodes.active = node


def emit_bake(obj, name: str, size: int, wire) -> None:
    """Bake any shader input by routing it through emission."""
    image = bpy.data.images.new(name, size, size)
    if name.endswith("orm"):
        image.colorspace_settings.name = "Non-Color"
    aim(obj, image)
    undo = []
    for mat in obj.data.materials:
        tree = mat.node_tree
        out = next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output)
        old = out.inputs["Surface"].links[0].from_socket
        emit = tree.nodes.new("ShaderNodeEmission")
        wire(tree, tree.nodes.get("Principled BSDF") or old.node, emit.inputs["Color"])
        tree.links.new(emit.outputs[0], out.inputs["Surface"])
        undo.append((tree, old, out))
    scene.cycles.samples = 8
    bpy.ops.object.bake(type="EMIT")
    for tree, old, out in undo:
        tree.links.new(old, out.inputs["Surface"])
    image.filepath_raw, image.file_format = str(OUT / f"{name}.png"), "PNG"
    image.save()


def feed(tree, bsdf, name: str, target) -> None:
    sock = bsdf.inputs[name]
    if sock.is_linked:
        tree.links.new(sock.links[0].from_socket, target)
    else:
        target.default_value = sock.default_value


def orm(tree, bsdf, target) -> None:
    pack = tree.nodes.new("ShaderNodeCombineColor")
    pack.inputs["Red"].default_value = 1
    feed(tree, bsdf, "Roughness", pack.inputs["Green"])
    feed(tree, bsdf, "Metallic", pack.inputs["Blue"])
    tree.links.new(pack.outputs[0], target)


def light_bake(obj, size: int) -> None:
    """All lamps, plus only the bounced part of KEY. Metal is baked as if it were matt."""
    for mat in obj.data.materials:
        sock = mat.node_tree.nodes["Principled BSDF"].inputs["Metallic"]
        for link in list(sock.links):
            mat.node_tree.links.remove(link)
        sock.default_value = 0
    lamps = [o for o in bpy.data.objects if o.type == "LIGHT"]
    glow = bpy.data.collections["GLOW"].objects
    scene.cycles.samples = 700
    for tag, live, passes in (("a", False, {"DIRECT", "INDIRECT"}), ("b", True, {"INDIRECT"})):
        image = bpy.data.images.new(f"light_{tag}", size, size, float_buffer=True)
        aim(obj, image)
        for lamp in lamps:
            lamp.hide_render = (lamp.name == "KEY") != live
        for item in glow:
            item.hide_render = live
        bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes)
        image.filepath_raw = str(OUT / f"{obj.name.lower()}_light_{tag}.exr")
        image.file_format = "OPEN_EXR"
        image.save()
    for item in [*lamps, *glow]:
        item.hide_render = False


def environment() -> None:
    """What shiny things reflect: the room seen from above the counter."""
    cam = bpy.data.objects.new("pano", bpy.data.cameras.new("pano"))
    scene.collection.objects.link(cam)
    cam.data.type, cam.data.panorama_type = "PANO", "EQUIRECTANGULAR"
    cam.location, cam.rotation_euler = (0, -0.75, 1.35), (1.5708, 0, 0)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 512, 256
    scene.cycles.samples, scene.cycles.use_denoising = 256, True
    scene.render.image_settings.file_format = "HDR"
    scene.view_settings.view_transform = "Raw"
    scene.render.filepath = str(OUT / "env.hdr")
    bpy.ops.render.render(write_still=True)


def export(objs) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    for obj, frame in objs:
        obj.data.transform(frame.inverted())
        obj.matrix_world = frame
        obj.data.uv_layers.remove(obj.data.uv_layers["src"])
        plain = bpy.data.materials.new(obj.name)
        obj.data.materials.clear()
        obj.data.materials.append(plain)
        for poly in obj.data.polygons:
            poly.material_index = 0
        obj.select_set(True)
    for obj in [*bpy.data.collections["GLOW"].objects, *bpy.data.collections["VOID"].objects]:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / "kitchen_raw.glb"), use_selection=True, export_apply=True
    )


setup()
merged = {name: merge(name) for name in GROUPS}
for name in ("COOKER", "PIN", "SHEET"):
    merged[name][0].hide_render = True
if not ONLY:
    environment()
for name, (size, light) in GROUPS.items():
    if ONLY and name not in ONLY:
        continue
    obj = merged[name][0]
    obj.hide_render = False
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    low = name.lower()
    emit_bake(obj, f"{low}_albedo", size, lambda t, b, s: feed(t, b, "Base Color", s))
    emit_bake(obj, f"{low}_orm", min(size, 2048), orm)
    if light:
        light_bake(obj, light)
    else:
        obj.hide_render = True
    print("BAKED", name, len(obj.data.vertices), flush=True)
if not ONLY:
    export(merged.values())

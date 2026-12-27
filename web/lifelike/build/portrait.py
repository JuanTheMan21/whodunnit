"""Render review portraits of a saved character.

blender -b emran.blend -P portrait.py -- OUT.png [shape=weight ...]
"""

from __future__ import annotations

import math
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1 :]
scene = bpy.context.scene
for obj in bpy.data.objects:
    if obj.type == "MESH" and obj.data.shape_keys:
        for pair in args[1:]:
            name, value = pair.split("=")
            if name in obj.data.shape_keys.key_blocks:
                obj.data.shape_keys.key_blocks[name].value = float(value)
eyes = next(o for o in bpy.data.objects if "high-poly" in o.name)
z = sum((eyes.matrix_world @ v.co).z for v in eyes.data.vertices) / len(eyes.data.vertices)


def look(obj, at):
    obj.rotation_euler = (Vector(at) - obj.location).to_track_quat("-Z", "Y").to_euler()


def lamp(loc, power, size, color):
    light = bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA"))
    light.data.energy, light.data.size, light.data.color = power, size, color
    light.location = loc
    look(light, (0, 0, z - 0.05))
    scene.collection.objects.link(light)


lamp((0.9, -1.1, z + 0.7), 32, 0.5, (1, 0.86, 0.7))
lamp((-1.1, 0.5, z + 0.3), 40, 0.4, (0.5, 0.75, 1))
lamp((-0.6, -1.4, z - 0.1), 4, 1.2, (0.7, 0.85, 1))
scene.world = bpy.data.worlds.new("w")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.01, 0.014, 0.016, 1)
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.get_devices()
for dev in prefs.devices:
    dev.use = dev.type == "OPTIX"
scene.render.engine = "CYCLES"
scene.cycles.device = "GPU"
scene.cycles.samples = 96
scene.cycles.use_denoising = True
scene.view_settings.view_transform = "AgX"
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
scene.collection.objects.link(cam)
scene.camera = cam
scene.render.resolution_x, scene.render.resolution_y = 640, 760
for tag, loc, at, lens in (
    ("face", (0.22, -1.25, z + 0.02), (0, 0, z - 0.035), 85),
    ("body", (-0.35, -2.6, z - 0.1), (0, 0, z - 0.38), 55),
):
    cam.location, cam.data.lens = loc, lens
    look(cam, at)
    scene.render.filepath = args[0].replace(".png", f"_{tag}.png")
    bpy.ops.render.render(write_still=True)
print("done", math.floor(z * 100))

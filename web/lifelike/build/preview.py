"""Render the kitchen with Emran in it, from the player's eye, to judge the look.

blender -b kitchen.blend -P preview.py -- EMRAN_BLEND OUT.png [cam_x cam_y cam_z aim_x aim_y aim_z lens]
"""

from __future__ import annotations

import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1 :]
nums = [float(x) for x in args[2:]] or [0.0, -2.55, 1.58, 0, 0.2, 1.28, 30]
with bpy.data.libraries.load(args[0]) as (src, dst):
    dst.objects = src.objects
for obj in dst.objects:
    if obj:
        bpy.context.scene.collection.objects.link(obj)
scene = bpy.context.scene
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.get_devices()
for dev in prefs.devices:
    dev.use = dev.type == "OPTIX"
scene.render.engine = "CYCLES"
scene.cycles.device = "GPU"
scene.cycles.samples, scene.cycles.use_denoising = 128, True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
cam.location, cam.data.lens = nums[:3], nums[6]
cam.rotation_euler = (Vector(nums[3:6]) - cam.location).to_track_quat("-Z", "Y").to_euler()
scene.camera = cam
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
scene.render.filepath = args[1]
bpy.ops.render.render(write_still=True)

"""The Studio Kitchen set after the extinguisher went off.

  blender -b -P kitchen.py -- POLYHAVEN_CACHE OUT_DIR

Emran stands at the origin facing -Y. The counter is between him and the player.
"""

from __future__ import annotations

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
import exhibits
from geo import box, haven, lathe, link, material
from powder import dust

PH, OUT = (Path(p).resolve() for p in sys.argv[sys.argv.index("--") + 1 :][:2])
OUT.mkdir(parents=True, exist_ok=True)
TOP = 0.93  # counter height
GAP = (0.60, -0.60, math.radians(8))  # where the pin lay when the powder fell


def lights() -> None:
    def add(kind, at, aim, power, color, size=0.3, angle=60):
        data = bpy.data.lights.new("lamp", kind)
        data.energy, data.color = power, color
        if kind == "SPOT":
            data.spot_size, data.spot_blend = math.radians(angle), 0.6
            data.shadow_soft_size = size
        else:
            data.size = size
        obj = bpy.data.objects.new("lamp", data)
        obj.location = at
        obj.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(obj)
        return obj

    warm, cool, teal = (1, 0.66, 0.36), (0.45, 0.68, 1), (0.25, 0.85, 0.8)
    key = add("SPOT", (0.0, -0.62, 2.12), (0, -0.52, 0.9), 72, warm, 0.09, 112)
    key.name = "KEY"  # stays a live light in the browser, so people and exhibits cast shadows
    add("SPOT", (-2.0, 1.15, 2.12), (-2.0, 1.35, 0.9), 55, warm, 0.09, 110)
    add("SPOT", (3.3, 0.9, 2.9), (-0.4, 0.8, 0.8), 420, cool, 0.25, 48)
    add("AREA", (-2.9, -2.2, 2.6), (0.4, 1.4, 0.8), 40, teal, 1.0)
    add("AREA", (1.9, 1.22, 1.60), (1.9, 1.35, 0.9), 3.5, (1, 0.8, 0.55), 0.5)
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.010, 0.016, 0.02, 1)


def shell() -> None:
    floor = dust(
        material("floor", (0.33, 0.35, 0.36), maps=PH / "worn_tile_floor", tile=0.55), 0.36, 2.2
    )
    tile = material("tile", (0.10, 0.36, 0.35), maps=PH / "square_tiled_wall", tile=0.75)
    wall = material("wall", (0.09, 0.15, 0.16), maps=PH / "white_plaster_02", tile=0.4)
    black = material("black", (0.012, 0.012, 0.014), 0.7)
    ply = material("ply", (0.36, 0.23, 0.12), 0.75)
    room = "ROOM"
    box("floor", (6.6, 4.4, 0.1), (0, -0.4, -0.05), floor, room, 0)
    box("tiles", (6.4, 0.08, 1.55), (0, 1.74, 0.775), tile, room, 0)
    box("flat", (6.4, 0.08, 1.75), (0, 1.76, 2.425), wall, room, 0)
    box(
        "ledge", (6.4, 0.06, 0.03), (0, 1.70, 1.565), material("ledge", (0.45, 0.3, 0.1), 0.5), room
    )
    box("side", (0.08, 3.0, 3.3), (-3.2, 0.25, 1.65), wall, room, 0)
    # the set ends here: raw timber framing gives away that this kitchen is scenery
    for y in (-1.22, -0.4):
        box("stud", (0.09, 0.05, 3.3), (-3.12, y, 1.65), ply, room)
    for z in (0.05, 1.6, 3.25):
        box("rail", (0.09, 1.0, 0.05), (-3.12, -0.8, z), ply, room)
    box("void_back", (9, 0.05, 4.6), (0, 2.6, 2.3), black, "VOID", 0)
    box("void_r", (0.05, 8, 4.6), (4.2, -1, 2.3), black, "VOID", 0)
    box("void_l", (0.05, 8, 4.6), (-4.2, -1, 2.3), black, "VOID", 0)
    box("void_f", (9, 0.05, 4.6), (0, -4.7, 2.3), black, "VOID", 0)
    box("void_top", (9, 8, 0.05), (0, -1, 4.5), black, "VOID", 0)
    pipe = material("pipe", (0.03, 0.03, 0.034), 0.45, 0.8)
    for y in (-0.55, 1.0):
        lathe(
            "truss",
            [(0.026, -3.6), (0.026, 3.6)],
            (0, y, 3.02),
            pipe,
            room,
            14,
            (0, math.pi / 2, 0),
        )
    sign()


def sign() -> None:
    glow = material("sign_glow", (1.0, 0.55, 0.14), 0.4, glow=5.5)
    back = material("sign_back", (0.33, 0.045, 0.035), 0.5)
    box("sign_board", (2.1, 0.06, 0.66), (0, 1.69, 2.28), back, "ROOM", 0.02)
    for text, z, size in (("MASALA", 2.31, 0.27), ("MASTERS", 2.03, 0.235)):
        data = bpy.data.curves.new("sign", "FONT")
        data.body, data.size, data.align_x, data.extrude = text, size, "CENTER", 0.012
        data.font = bpy.data.fonts.load("C:/Windows/Fonts/bahnschrift.ttf", check_existing=True)
        data.resolution_u = 3
        obj = bpy.data.objects.new("sign", data)
        bpy.context.scene.collection.objects.link(obj)
        obj.location, obj.rotation_euler = (0, 1.645, z), (math.pi / 2, 0, 0)
        bpy.context.view_layer.update()
        mesh = bpy.data.meshes.new_from_object(obj)
        mesh.transform(obj.matrix_world)
        bpy.data.objects.remove(obj)
        mesh.materials.clear()
        mesh.materials.append(glow)
        link(bpy.data.objects.new("sign", mesh), "GLOW")


def counters() -> None:
    steel = dust(material("steel", (0.42, 0.43, 0.43), 0.34, 1.0), 0.70, 5.0, GAP)
    front = material("front", (0.50, 0.17, 0.045), 0.5)
    dark = material("kick", (0.02, 0.02, 0.022), 0.6)
    knob = material("knob", (0.55, 0.4, 0.2), 0.35, 1.0)
    here = "COUNTER"
    box("island_top", (2.5, 0.76, 0.045), (0, -0.63, TOP - 0.0225), steel, here, 0.006)
    box("island", (2.4, 0.62, 0.79), (0, -0.63, 0.49), front, here, 0.004)
    box("island_kick", (2.3, 0.56, 0.1), (0, -0.63, 0.05), dark, here, 0)
    for i in range(4):
        x = -0.9 + i * 0.6
        box("door", (0.55, 0.02, 0.66), (x, -0.948, 0.50), front, here, 0.006)
        lathe(
            "pull",
            [(0.011, 0), (0.011, 0.02), (0, 0.022)],
            (x + 0.2, -0.958, 0.74),
            knob,
            here,
            14,
            (math.pi / 2, 0, 0),
        )
    plate = material("plate", (0.03, 0.10, 0.10), 0.5)
    box("number", (0.34, 0.012, 0.2), (0, -0.963, 0.50), plate, here, 0.004)
    worktop = dust(material("worktop", (0.30, 0.31, 0.31), 0.36, 1.0), 0.6, 4.0)
    box("back_top", (6.2, 0.62, 0.04), (0, 1.38, TOP - 0.02), worktop, "ROOM", 0.005)
    box("back_base", (6.1, 0.56, 0.84), (0, 1.40, 0.47), front, "ROOM", 0.003)
    for i in range(10):
        box("bdoor", (0.57, 0.02, 0.72), (-2.75 + i * 0.61, 1.112, 0.48), front, "ROOM", 0.006)


def shelves() -> None:
    wood = dust(material("shelf", (0.26, 0.14, 0.06), 0.6), 0.3, 6)
    glass_lids = material("lid", (0.55, 0.38, 0.12), 0.35, 1.0)
    spices = [
        (0.62, 0.05, 0.02),
        (0.8, 0.42, 0.03),
        (0.30, 0.15, 0.05),
        (0.42, 0.36, 0.08),
        (0.16, 0.06, 0.03),
    ]
    mats = [material(f"spice{i}", c, 0.35) for i, c in enumerate(spices)]
    rng = random.Random(4)
    for x0, z in ((-2.35, 1.42), (1.45, 1.80)):
        box("plank", (1.5, 0.22, 0.03), (x0 + 0.35, 1.58, z), wood, "PROPS", 0.004)
        x = x0 - 0.3
        while x < x0 + 1.02:
            r, h = rng.uniform(0.032, 0.046), rng.uniform(0.09, 0.15)
            body = [(0, 0), (r, 0), (r, h * 0.85), (r * 0.8, h)]
            lathe("jar", body, (x, 1.58, z + 0.015), rng.choice(mats), "PROPS", 18)
            lathe(
                "lid",
                [(r * 0.86, h), (r * 0.86, h + 0.02), (0, h + 0.02)],
                (x, 1.58, z + 0.015),
                glass_lids,
                "PROPS",
                18,
            )
            x += r * 2 + rng.uniform(0.012, 0.05)


def dressing() -> None:
    p = "PROPS"
    haven(PH, "electric_stove", (1.9, 1.36, 0), p, 0.95)
    haven(PH, "brass_pot_01", (1.72, 1.32, 0.955), p, 0.19, 30)
    haven(PH, "brass_pan_01", (2.12, 1.30, 0.955), p, None, 200)
    haven(PH, "pot_enamel_01", (-0.75, 1.40, TOP), p, 0.2, 40)
    haven(PH, "brass_pot_02", (-1.25, 1.42, TOP), p, 0.21, 10)
    haven(PH, "metal_jug", (0.72, 1.42, TOP), p, 0.24, 60)
    haven(PH, "wooden_bowl_02", (-1.95, 1.32, TOP), p, 0.09)
    haven(PH, "tea_set_01", (0.05, 1.42, TOP), p, None, 20)
    haven(PH, "brass_vase_03", (2.65, 1.45, TOP), p, 0.28)
    haven(PH, "wooden_cutting_board", (-0.62, -0.62, TOP), p, None, 96)
    haven(PH, "yellow_onion", (-0.58, -0.56, TOP + 0.02), p, 0.065, 20)
    haven(PH, "food_ginger_01", (-0.72, -0.68, TOP + 0.02), p, 0.04, 70)
    haven(PH, "lemon", (-0.86, -0.50, TOP), p, 0.05, 15)
    haven(PH, "food_lime_01", (-0.93, -0.58, TOP), p, 0.045, 80)
    haven(PH, "wooden_bowl_01", (-0.98, -0.75, TOP), p, 0.075, 15)
    haven(PH, "korean_fire_extinguisher_01", (1.62, -0.78, 0), p, 0.50, 210, 0.15)
    haven(PH, "metal_stool_01", (-1.75, -1.15, 0), p, None, 25)
    haven(PH, "plastic_crate_02", (-2.6, -0.1, 0), p, None, 12)
    haven(PH, "cardboard_box_01", (-2.62, -0.1, 0.31), p, 0.26, 28)
    haven(PH, "fire_alarm", (2.75, 1.70, 2.15), p, None, 0, 0)
    haven(PH, "wall_clock", (-1.75, 1.69, 2.15), p, 0.34, 0, 0)
    haven(PH, "hanging_industrial_lamp", (0, -0.55, 2.16), p, None, 0, 0)
    haven(PH, "hanging_industrial_lamp", (-2.0, 1.15, 2.16), p, None, 0, 0)
    haven(PH, "flood_lights", (-1.4, -0.55, 2.42), p, 0.55, 200, 0)
    haven(PH, "vintage_video_camera", (2.35, -1.6, 1.30), p, 0.34, 145, 0)
    leg = material("tripod", (0.03, 0.03, 0.033), 0.45, 0.6)
    for k in range(3):
        a = k * 2.094 + 0.4
        foot = Vector((2.35 + 0.42 * math.cos(a), -1.6 + 0.42 * math.sin(a), 0.0))
        head = Vector((2.35, -1.6, 1.31))
        way = foot - head
        turn = way.to_track_quat("Z", "Y").to_euler()
        lathe("leg", [(0.016, 0), (0.012, way.length)], head, leg, p, 10, turn)


for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj)
shell()
counters()
shelves()
dressing()
exhibits.cooker((0.03, -0.70, TOP), -28)
exhibits.pin((0.68, -0.82, TOP), -24)
exhibits.sheet((-0.36, -0.82, TOP), 14, OUT)
lights()
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "kitchen.blend"))

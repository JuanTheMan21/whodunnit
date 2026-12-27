"""The three exhibits, modelled so that the clue is visible on the object itself."""

from __future__ import annotations

import math
from pathlib import Path

import bpy
import geo
from powder import dust


def cooker(at, turn):
    """An Indian pressure cooker. Powder lies unbroken on the lid and on both handles."""
    steel = dust(geo.material("ck_steel", (0.62, 0.62, 0.61), 0.3, 1.0), 1, 16)
    black = dust(geo.material("ck_black", (0.018, 0.018, 0.02), 0.42), 1, 20)
    brass = geo.material("ck_brass", (0.72, 0.5, 0.2), 0.3, 1.0)
    group = "COOKER"
    body = [(0, 0), (0.088, 0), (0.104, 0.008), (0.11, 0.024), (0.111, 0.128), (0.1165, 0.132)]
    body += [(0.1165, 0.139), (0.108, 0.141)]
    lid = [(0.108, 0.141), (0.103, 0.150), (0.085, 0.160), (0.05, 0.168), (0.022, 0.171)]
    lid += [(0.02, 0.176), (0, 0.176)]
    parts = [
        geo.lathe("ck_body", body, (0, 0, 0), steel, group, 64),
        geo.lathe("ck_lid", lid, (0, 0, 0), steel, group, 64),
        geo.lathe(
            "ck_whistle",
            [
                (0.006, 0.17),
                (0.006, 0.182),
                (0.015, 0.184),
                (0.0165, 0.202),
                (0.012, 0.21),
                (0, 0.211),
            ],
            (0, 0, 0),
            brass,
            group,
            28,
        ),
        geo.lathe(
            "ck_valve",
            [(0.007, 0.0), (0.007, 0.012), (0, 0.014)],
            (0.05, 0.03, 0.163),
            brass,
            group,
            18,
        ),
        # paired long handles (pan below, lid above) and the short helper handle opposite
        geo.box("ck_arm", (0.05, 0.022, 0.012), (0.128, 0, 0.125), steel, group, 0.003),
        geo.box("ck_long_low", (0.165, 0.030, 0.022), (0.222, 0, 0.122), black, group, 0.007),
        geo.box("ck_long_top", (0.185, 0.032, 0.023), (0.212, 0, 0.1475), black, group, 0.007),
        geo.box("ck_help_arm", (0.022, 0.05, 0.012), (-0.118, 0, 0.118), steel, group, 0.003),
        geo.box("ck_help", (0.034, 0.082, 0.022), (-0.140, 0, 0.12), black, group, 0.007),
    ]
    return place(parts, at, turn)


def pin(at, turn):
    """Rolling pin. Its powder is smudged: it lay in the cloud and was picked up afterwards."""
    wood = dust(geo.material("pin_wood", (0.43, 0.235, 0.105), 0.5), 0.2, 34)
    dark = dust(geo.material("pin_grip", (0.25, 0.115, 0.05), 0.42), 0.16, 34)
    group, half = "PIN", 0.125
    roller = [(0, -half), (0.022, -half), (0.026, -half + 0.005), (0.027, -0.04), (0.027, 0.04)]
    roller += [(0.026, half - 0.005), (0.022, half), (0, half)]
    grip = [(0.009, 0), (0.0085, 0.012), (0.0125, 0.03), (0.0135, 0.052), (0.011, 0.072), (0, 0.08)]
    side = math.pi / 2
    parts = [
        geo.lathe("pin_roll", roller, (0, 0, 0.027), wood, group, 40, (0, side, 0)),
        geo.lathe("pin_a", grip, (half, 0, 0.027), dark, group, 24, (0, side, 0)),
        geo.lathe("pin_b", grip, (-half, 0, 0.027), dark, group, 24, (0, -side, 0)),
    ]
    return place(parts, at, turn)


def sheet(at, turn, out: Path):
    board = dust(geo.material("sh_board", (0.20, 0.105, 0.05), 0.6), 0.25, 18)
    clip = geo.material("sh_clip", (0.6, 0.6, 0.6), 0.3, 1.0)
    paper = geo.material("sh_paper", (1, 1, 1), 0.9)
    nodes, links = paper.node_tree.nodes, paper.node_tree.links
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(out / "sheet.jpg"))
    links.new(tex.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
    page = bpy.data.meshes.new("page")
    w, h, z = 0.099, 0.1355, 0.0062
    page.from_pydata([(-w, -h, z), (w, -h, z), (w, h, z), (-w, h, z)], [], [(0, 1, 2, 3)])
    layer = page.uv_layers.new(name="UVMap")
    for loop, uv in zip(layer.data, ((0, 0), (1, 0), (1, 1), (0, 1)), strict=True):
        loop.uv = uv
    page.materials.append(paper)
    sheet_obj = geo.link(bpy.data.objects.new("sh_page", page), "SHEET")
    parts = [
        geo.box("sh_back", (0.228, 0.315, 0.005), (0, 0, 0.0028), board, "SHEET", 0.002),
        sheet_obj,
        geo.box("sh_clip", (0.09, 0.022, 0.008), (0, 0.146, 0.010), clip, "SHEET", 0.003),
        geo.box("sh_lever", (0.05, 0.026, 0.003), (0, 0.158, 0.015), clip, "SHEET", 0.001),
    ]
    return place(parts, at, turn)


def place(parts, at, turn):
    """Parent the parts to one empty, so the exhibit can be picked up as a whole."""
    root = bpy.data.objects.new(parts[0].users_collection[0].name + "_root", None)
    bpy.context.scene.collection.objects.link(root)
    for obj in parts:
        obj.parent = root
    root.location, root.rotation_euler = at, (0, 0, math.radians(turn))
    return root

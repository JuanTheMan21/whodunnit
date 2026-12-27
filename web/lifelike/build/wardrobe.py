"""Clothing modelled around the character: bandana and apron."""

from __future__ import annotations

import math

import bmesh
import bpy
from mathutils import Vector


def material(name: str, color, rough: float, image=None, normal=None, metal: float = 0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if image:
        tex = tree.nodes.new("ShaderNodeTexImage")
        tex.image = image
        tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if normal:
        tex = tree.nodes.new("ShaderNodeTexImage")
        tex.image = normal
        tex.image.colorspace_settings.name = "Non-Color"
        bump = tree.nodes.new("ShaderNodeNormalMap")
        bump.inputs["Strength"].default_value = 0.7
        tree.links.new(tex.outputs["Color"], bump.inputs["Color"])
        tree.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def add_mesh(name: str, bm, mat) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def follow_bone(obj, rig, bone: str) -> None:
    """Weight the whole object to one bone."""
    group = obj.vertex_groups.new(name=bone)
    group.add(range(len(obj.data.vertices)), 1.0, "REPLACE")
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = rig
    obj.parent = rig


def bandana(cast, center: Vector, head: dict, mat) -> bpy.types.Object:
    """A cloth cap draped over the skull by casting rays from the head centre."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    around, rings, grid = 72, 22, []
    for i in range(rings + 1):
        row = []
        for j in range(around):
            ang = 2 * math.pi * j / around
            front = -math.sin(ang)  # -1 at the back, 1 over the face
            low = math.radians(5 + 17 * max(front, 0) - 16 * max(-front, 0))
            elev = math.radians(90) + (low - math.radians(90)) * i / rings
            way = Vector(
                (
                    math.cos(ang) * math.cos(elev),
                    math.sin(ang) * math.cos(elev),
                    math.sin(elev),
                )
            )
            reach = cast(center, way) or 0.1
            fold = 0.0022 * math.sin(ang * 9 + i * 0.7) * (i / rings) ** 1.5
            band = 0.0035 if i >= rings - 3 else 0
            tuck = 0.004 if i == rings else 0
            row.append((bm.verts.new(center + way * (reach + 0.007 + fold + band - tuck)), way))
        grid.append(row)
    for i in range(rings):
        for j in range(around):
            a, b = grid[i][j], grid[i][(j + 1) % around]
            c, d = grid[i + 1][(j + 1) % around], grid[i + 1][j]
            face = bm.faces.new((a[0], d[0], c[0], b[0]))
            for loop, src in zip(face.loops, (a, d, c, b), strict=True):
                way = src[1]
                flat = math.acos(max(-1, min(1, way.z))) / math.pi
                ang = math.atan2(way.y, way.x)
                loop[uv].uv = (0.5 + flat * math.cos(ang) * 1.5, 0.5 + flat * math.sin(ang) * 1.5)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    # knot and two tails at the back
    knot = center + Vector((0.012, 0.118, -0.018))
    ball = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.017)
    for v in ball["verts"]:
        v.co = knot + Vector((v.co.x * 1.25, v.co.y * 0.9, v.co.z))
    for lean in (-0.5, 0.45):
        prev = None
        for k in range(9):
            t = k / 8
            mid = knot + Vector((lean * 0.10 * t, 0.012 + 0.025 * math.sin(t * 3), -0.13 * t))
            wide = 0.010 + 0.017 * math.sin(math.pi * min(t * 0.8 + 0.1, 1))
            pair = [bm.verts.new(mid + Vector((s * wide, 0.004 * s, 0))) for s in (-1, 1)]
            if prev:
                face = bm.faces.new((prev[0], prev[1], pair[1], pair[0]))
                for loop, co in zip(
                    face.loops, ((0, 0), (0.1, 0), (0.1, 0.06), (0, 0.06)), strict=True
                ):
                    loop[uv].uv = (co[0], co[1] + t * 0.5)
            prev = pair
    mat.use_backface_culling = False
    return add_mesh("bandana", bm, mat)


def apron(cast_front, top: float, bottom: float, mat, strap_mat) -> list[bpy.types.Object]:
    """Bib apron: a grid pushed back onto the chest from the front, plus neck straps."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    cols, rows, grid = 28, 44, []
    for i in range(rows + 1):
        t = i / rows
        z = top + (bottom - top) * t
        half = 0.105 + 0.115 * min(1, max(0, (t - 0.16) / 0.24)) ** 1.3
        row, depth = [], []
        for j in range(cols + 1):
            x = (j / cols * 2 - 1) * half
            depth.append(cast_front(x, z))
            row.append((x, z))
        known = [d for d in depth if d is not None]
        near = min(known) if known else 0
        verts = []
        for (x, z), d in zip(row, depth, strict=True):
            y = near + 0.05 if d is None else d
            hang = near + 0.02 * abs(x / half) ** 2  # cloth bridges hollows in the body
            y = min(y, hang + 0.03) - 0.009
            y -= 0.004 * math.sin(x * 60 + z * 9) * min(1, t * 1.8)
            verts.append(bm.verts.new((x, y, z)))
        grid.append(verts)
    for i in range(rows):
        for j in range(cols):
            face = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            for loop, (a, b) in zip(
                face.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)), strict=True
            ):
                loop[uv].uv = (b / cols * 1.4, 1 - a / rows * 2.6)
    corners = [grid[0][1].co.copy(), grid[0][-2].co.copy()]
    out = [add_mesh("apron", bm, mat)]
    for corner in corners:
        side = 1 if corner.x > 0 else -1
        bm = bmesh.new()
        prev = None
        for k in range(15):
            t = k / 14
            x = corner.x + (side * 0.072 - corner.x) * t
            z = corner.z - 0.012 + 0.165 * t
            d = cast_front(x, z)
            y = (d if d is not None else corner.y + 0.12) - 0.006
            pair = [bm.verts.new((x + s * 0.011, y, z)) for s in (-1, 1)]
            if prev:
                bm.faces.new((prev[0], prev[1], pair[1], pair[0]))
            prev = pair
        out.append(add_mesh("strap", bm, strap_mat))
    return out

"""Shared modelling helpers: boxes, lathes, materials, powder and Poly Haven imports."""

from __future__ import annotations

import math
from itertools import pairwise
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector
from powder import dust


def link(obj, group: str):
    """File an object under a bake group (one collection per group)."""
    coll = bpy.data.collections.get(group) or bpy.data.collections.new(group)
    if coll.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(coll)
    for old in list(obj.users_collection):
        old.objects.unlink(obj)
    coll.objects.link(obj)
    return obj


def finish(name: str, bm, mat, group: str, smooth: bool = True):
    mesh = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    link(obj, group)
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
        mesh.set_sharp_from_angle(angle=math.radians(35))
    return obj


def box(name, size, at, mat, group, bevel=0.004, turn=(0, 0, 0)):
    """Box by full size and centre, with a small bevel so edges catch light."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=3, profile=0.5, affect="EDGES")
    obj = finish(name, bm, mat, group)
    obj.location, obj.rotation_euler = at, turn
    return obj


def lathe(name, profile, at, mat, group, steps=48, turn=(0, 0, 0)):
    """Spin (radius, height) points around Z."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-5:
            rings.append([bm.verts.new((0, 0, z))])
            continue
        spin = [2 * math.pi * k / steps for k in range(steps)]
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in spin])
    for low, high in pairwise(rings):
        for k in range(steps):
            n = (k + 1) % steps
            quad = [low[k % len(low)], low[n % len(low)], high[n % len(high)], high[k % len(high)]]
            quad = list(dict.fromkeys(quad))
            if len(quad) > 2:
                bm.faces.new(quad)
    obj = finish(name, bm, mat, group)
    obj.location, obj.rotation_euler = at, turn
    return obj


def material(name, color=(0.5, 0.5, 0.5), rough=0.5, metal=0.0, glow=0.0, maps=None, tile=1.0):
    """Principled material; `maps` is a Poly Haven texture folder, tiled by world position."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if glow:
        bsdf.inputs["Emission Color"].default_value = (*color, 1)
        bsdf.inputs["Emission Strength"].default_value = glow
    if maps:
        geo, scale = nodes.new("ShaderNodeNewGeometry"), nodes.new("ShaderNodeVectorMath")
        scale.operation = "SCALE"
        scale.inputs["Scale"].default_value = tile
        links.new(geo.outputs["Position"], scale.inputs[0])

        def texture(file, data):
            tex = nodes.new("ShaderNodeTexImage")
            tex.image = bpy.data.images.load(str(Path(maps) / file), check_existing=True)
            tex.projection, tex.projection_blend = "BOX", 0.1
            if data:
                tex.image.colorspace_settings.name = "Non-Color"
            links.new(scale.outputs[0], tex.inputs["Vector"])
            return tex.outputs["Color"]

        tint = nodes.new("ShaderNodeMix")
        tint.data_type, tint.blend_type = "RGBA", "MULTIPLY"
        tint.inputs["Factor"].default_value = 1
        tint.inputs["B"].default_value = (*color, 1)
        for sock in tint.inputs:
            if sock.type == "RGBA" and sock.name == "B":
                sock.default_value = (*color, 1)
            if sock.type == "RGBA" and sock.name == "A":
                links.new(texture("diff.jpg", False), sock)
        out = next(o for o in tint.outputs if o.type == "RGBA")
        links.new(out, bsdf.inputs["Base Color"])
        links.new(texture("rough.jpg", True), bsdf.inputs["Roughness"])
    return mat


def haven(root: Path, asset: str, at, group: str, height=None, turn=0.0, powder=0.35, limit=4500):
    """Import a Poly Haven model as one object standing on `at`."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(root / asset / f"{asset}.gltf"))
    new = [o for o in bpy.data.objects if o not in before]
    parts = [o for o in new if o.type == "MESH"]
    bm = bmesh.new()
    mats = []
    for obj in parts:
        mesh = obj.data.copy()
        mesh.transform(obj.matrix_world)
        remap = []
        for mat in obj.data.materials:
            if mat not in mats:
                mats.append(mat)
            remap.append(mats.index(mat))
        for poly in mesh.polygons:
            poly.material_index = remap[poly.material_index] if remap else 0
        bm.from_mesh(mesh)
    mesh = bpy.data.meshes.new(asset)
    bm.to_mesh(mesh)
    bm.free()
    for mat in mats:
        mesh.materials.append(mat)
        if powder and "dusted" not in mat:
            dust(mat, powder)
            mat["dusted"] = True
    for obj in new:
        bpy.data.objects.remove(obj)
    low = Vector([min(v.co[i] for v in mesh.vertices) for i in range(3)])
    top = Vector([max(v.co[i] for v in mesh.vertices) for i in range(3)])
    size = height / (top.z - low.z) if height else 1.0
    base = Vector(((low.x + top.x) / 2, (low.y + top.y) / 2, low.z))
    mesh.transform(Matrix.Scale(size, 4) @ Matrix.Translation(-base))
    obj = bpy.data.objects.new(asset, mesh)
    link(obj, group)
    if len(mesh.vertices) > limit:
        thin = obj.modifiers.new("thin", "DECIMATE")
        thin.ratio = limit / len(mesh.vertices)
    obj.location, obj.rotation_euler = at, (0, 0, math.radians(turn))
    print(f"HAVEN {asset}: {[round(x * size, 2) for x in (top - low)]} {len(mesh.vertices)} verts")
    return obj

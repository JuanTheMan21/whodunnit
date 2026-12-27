"""Build Emran in Blender with MPFB and export a rigged GLB with face shapes.

blender -b -P emran.py -- MPFB_ASSETS POLYHAVEN_CACHE OUT_DIR
"""

from __future__ import annotations

import importlib
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).parent))
import paint
import wardrobe

ASSETS, TEXTURES, OUT = (Path(p).resolve() for p in sys.argv[sys.argv.index("--") + 1 :][:3])
OUT.mkdir(parents=True, exist_ok=True)
SHAPES = [
    "eyeBlinkLeft",
    "eyeBlinkRight",
    "eyeSquintLeft",
    "eyeSquintRight",
    "eyeWideLeft",
    "eyeWideRight",
    "browInnerUp",
    "browDownLeft",
    "browDownRight",
    "browOuterUpLeft",
    "browOuterUpRight",
    "jawOpen",
    "mouthFrownLeft",
    "mouthFrownRight",
    "mouthPressLeft",
    "mouthPressRight",
    "mouthSmileLeft",
    "mouthSmileRight",
    "noseSneerLeft",
    "noseSneerRight",
    "eyeLookDownLeft",
    "eyeLookDownRight",
    "eyeLookUpLeft",
    "eyeLookUpRight",
    "eyeLookInLeft",
    "eyeLookInRight",
    "eyeLookOutLeft",
    "eyeLookOutRight",
]


def service(name: str):
    """MPFB's package name depends on how it was installed, so look it up."""
    for mod in list(sys.modules):
        if mod.endswith(f"mpfb.services.{name.lower()}"):
            return getattr(importlib.import_module(mod), name)
    raise RuntimeError(f"MPFB service not found: {name}")


Human, Target, Face = service("HumanService"), service("TargetService"), service("FaceService")
Export = service("ExportService")
_find_target = Target.target_full_path


def find_target(name: str):
    """MPFB only indexes packs installed through its UI, so look in our folder first."""
    hits = list((ASSETS / "targets").rglob(f"{name}.target"))
    return str(hits[0]) if hits else _find_target(name)


def find_part(obj, *_args, **_kwargs):
    """Same reason: the fit file of an attached part, found by its name."""
    hits = list(ASSETS.rglob(f"{obj.name.split('.', 1)[-1]}.mhclo"))
    return str(hits[0]) if hits else None


Target.target_full_path = staticmethod(find_target)
service("ClothesService").find_clothes_absolute_path = staticmethod(find_part)


def asset(folder: str, name: str) -> str:
    return str(next((ASSETS / folder).rglob(name)))


def build_body():
    macro = Target.get_default_macro_info_dict()
    macro.update(gender=1.0, age=0.6, muscle=0.62, weight=0.58, height=0.55, proportions=0.6)
    macro["race"] = {"asian": 0.22, "caucasian": 0.56, "african": 0.22}
    body = Human.create_human(macro_detail_dict=macro)
    face = {
        "nose-hump-incr": 0.4,
        "nose-scale-vert-incr": 0.2,
        "chin-width-incr": 0.3,
        "head-rectangular": 0.3,
        "eyebrows-trans-down": 0.2,
    }
    for name, weight in face.items():
        Target.load_target(body, Target.target_full_path(name), weight=weight, name=name)
    skin = asset("skins", "mindfront_skin_male_african_middleage.mhmat")
    Human.set_character_skin(skin, body, skin_type="GAMEENGINE")
    rig = Human.add_builtin_rig(body, "game_engine")
    for folder, name, kind in (
        ("eyes", "high-poly.mhclo", "Eyes"),
        ("eyebrows", "mindfront_eyebrows_08.mhclo", "Eyebrows"),
        ("eyelashes", "eyelashes01.mhclo", "Eyelashes"),
        ("tongue", "tongue01.mhclo", "Tongue"),
        ("teeth", "teeth_base.mhclo", "Teeth"),
        ("clothes", "male_casualsuit06.mhclo", "Clothes"),
    ):
        Human.add_mhclo_asset(
            asset(folder, name), body, asset_type=kind, subdiv_levels=0, material_type="GAMEENGINE"
        )
    Target.bake_targets(body)
    Face.load_targets(
        body, load_microsoft_visemes=False, load_meta_visemes=True, load_arkit_faceunits=True
    )
    trim_shapes(body)  # plain names, which is what the transfer to teeth and lashes matches on
    Face.interpolate_targets(body)
    Export.bake_modifiers_remove_helpers(body, bake_masks=True, bake_subdiv=False)
    return body, rig


def part(word: str):
    return next(o for o in bpy.data.objects if o.type == "MESH" and word in o.name)


def landmarks(rig, eyes, teeth) -> dict:
    """Heights measured from the parts themselves, so face edits keep working."""
    eye = sum((eyes.matrix_world @ v.co).z for v in eyes.data.vertices) / len(eyes.data.vertices)
    mouth = sum((teeth.matrix_world @ v.co).z for v in teeth.data.vertices)
    mouth /= len(teeth.data.vertices)
    front = min((eyes.matrix_world @ v.co).y for v in eyes.data.vertices)
    neck = (rig.matrix_world @ rig.data.bones["neck_01"].head_local).z
    return {
        "eye": eye,
        "mouth": mouth,
        "nose": mouth + (eye - mouth) * 0.36,
        "chin": mouth - (eye - mouth) * 0.46,
        "neck": neck + 0.02,
        "front": front - 0.012,
    }


def trim_shapes(obj) -> None:
    keys = obj.data.shape_keys
    if not keys:
        return
    for block in list(keys.key_blocks)[1:]:
        plain = block.name.replace("!ex-", "").replace("!vs-", "")
        if plain in SHAPES or plain.startswith("viseme_"):
            block.name = plain
        else:
            obj.shape_key_remove(block)


def pose(rig) -> None:
    """Both hands resting on the counter, solved with temporary IK and then kept as plain bones."""
    bones, view = rig.pose.bones, bpy.context.view_layer
    goals = []
    for side, s in (("l", 1), ("r", -1)):
        goal = bpy.data.objects.new("goal", None)
        goal.location = (s * 0.29, -0.36, 0.985)
        elbow = bpy.data.objects.new("elbow", None)
        elbow.location = (s * 0.75, 0.35, 0.9)
        for obj in (goal, elbow):
            bpy.context.scene.collection.objects.link(obj)
        ik = bones[f"lowerarm_{side}"].constraints.new("IK")
        ik.target, ik.pole_target, ik.chain_count = goal, elbow, 2
        best = None
        for angle in range(-180, 180, 15):  # rigs differ in roll, so search for the natural elbow
            ik.pole_angle = math.radians(angle)
            view.update()
            miss = (bones[f"lowerarm_{side}"].head - elbow.location).length
            best = min(best or (9, 0), (miss, angle))
        ik.pole_angle = math.radians(best[1])
        goals += [goal, elbow]
    view.update()
    names = [f"{b}_{s}" for s in "lr" for b in ("upperarm", "lowerarm")]
    kept = {n: bones[n].matrix.copy() for n in names}
    for side in "lr":
        held = bones[f"lowerarm_{side}"].constraints
        held.remove(held[0])
    for name in names:
        bones[name].matrix = kept[name]
        view.update()
    for side, s in (("l", 1), ("r", -1)):  # palms down, fingers towards the middle
        hand = bones[f"hand_{side}"]
        along = Vector((-s * 0.45, -0.88, -0.12)).normalized()
        turn = hand.vector.normalized().rotation_difference(along).to_matrix().to_4x4()
        spot = Matrix.Translation(hand.head)
        hand.matrix = spot @ turn @ spot.inverted() @ hand.matrix
        view.update()
        thumb = bones[f"thumb_01_{side}"].head - bones[f"pinky_01_{side}"].head
        flat = Vector((-s, 0, 0))
        thumb -= along * thumb.dot(along)
        flat -= along * flat.dot(along)
        roll = thumb.normalized().rotation_difference(flat.normalized()).to_matrix().to_4x4()
        spot = Matrix.Translation(hand.head)
        hand.matrix = spot @ roll @ spot.inverted() @ hand.matrix
        view.update()
    for obj in goals:
        bpy.data.objects.remove(obj)


for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj)
body, rig = build_body()
bpy.context.view_layer.update()
head = landmarks(rig, part("high-poly"), part("teeth"))
print("LANDMARKS", {k: round(v, 3) for k, v in head.items()})

skin_mat = body.data.materials[0]
for node in skin_mat.node_tree.nodes:
    if node.type == "TEX_IMAGE" and node.image and "norm" not in node.image.name.lower():
        node.image = paint.skin(node.image, body, head, str(OUT / "emran_skin.jpg"))
        break
skin_mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.52

linen = bpy.data.images.load(str(TEXTURES / "rough_linen/nor.jpg"))
cotton = bpy.data.images.load(str(TEXTURES / "cotton_jersey/nor.jpg"))
tee = part("casualsuit06")
tee_mat = tee.data.materials[0]
tee_bsdf = tee_mat.node_tree.nodes["Principled BSDF"]
shade = bpy.data.images.load(asset("clothes", "male_casualsuit06_ao.png"))
for node in tee_mat.node_tree.nodes:  # the stock shirt has a logo: keep only its soft shading
    if node.type == "TEX_IMAGE" and node.image and "diffuse" in node.image.filepath.lower():
        node.image = shade
tee_bsdf.inputs["Roughness"].default_value = 0.9
tee_bsdf.inputs["Specular IOR Level"].default_value = 0.2

deps = bpy.context.evaluated_depsgraph_get()
skull = BVHTree.FromObject(body, deps)
torso = BVHTree.FromObject(tee, deps)
center = Vector((0, head["front"] + 0.098, head["eye"] + 0.012))


def cast(origin, way):
    hit = skull.ray_cast(origin + way * 0.4, -way, 0.4)
    return (hit[0] - origin).length if hit[0] else None


def cast_front(x, z):
    hits = [t.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))[0] for t in (torso, skull)]
    ys = [h.y for h in hits if h]
    return min(ys) if ys else None


cloth = wardrobe.material("bandana", (0.5, 0.05, 0.04), 0.88, paint.polka(str(OUT / "polka.jpg")))
wardrobe.follow_bone(wardrobe.bandana(cast, center, head, cloth), rig, "head")
apron_mat = wardrobe.material("apron", (0.012, 0.05, 0.055), 0.86, normal=linen)
strap_mat = wardrobe.material("strap", (0.16, 0.07, 0.03), 0.6)
for piece in wardrobe.apron(cast_front, head["neck"] - 0.19, 0.55, apron_mat, strap_mat):
    wardrobe.follow_bone(piece, rig, "spine_03" if piece.name.startswith("strap") else "spine_02")

for obj in bpy.data.objects:
    if obj.type == "MESH":
        trim_shapes(obj)
        keys = obj.data.shape_keys
        print("MESH", obj.name, len(obj.data.vertices), len(keys.key_blocks) if keys else 0)
pose(rig)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "emran.blend"))

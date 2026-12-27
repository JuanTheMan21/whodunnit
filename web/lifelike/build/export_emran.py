"""Export Emran for the browser: one skinned model with face shapes, and small separate textures.

  blender -b emran.blend -P export_emran.py -- OUT_DIR

Materials are exported plain. The page builds its own skin, cloth and eye materials from the textures.
"""

from __future__ import annotations

import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from paint import position_map

OUT = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
NAMES = {
    "Human": "body", "Human.eyelashes01": "lashes", "Human.high-poly": "eyes", "Human.teeth_base": "teeth",
    "Human.male_casualsuit06": "shirt", "Human.mindfront_eyebrows_08": "brows", "Human.tongue01": "tongue",
    "apron": "apron", "bandana": "bandana", "strap": "strap_l", "strap.001": "strap_r",
}  # fmt: skip
TEXTURES = {  # image name -> (file, size)
    "emran_skin": ("skin.jpg", 2048),
    "skin_male_african_middleage_NRM.png": ("skin_nor.jpg", 2048),
    "eyelashes01.png": ("lashes.png", 256),
    "brown_eye.png": ("eye.png", 512),
    "male_casualsuit06_ao.png": ("shirt.jpg", 1024),
    "male_casualsuit06_normal.png": ("shirt_nor.jpg", 1024),
    "teeth.png": ("teeth.jpg", 512),
    "tongue01_diffuse.png": ("tongue.jpg", 256),
    "polka": ("polka.jpg", 1024),
}


def brown(image) -> None:
    """The stock iris is close to red under warm light: pull it to a dark brown, leave the white."""
    px = np.empty(len(image.pixels), np.float32)
    image.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    red = np.clip((px[:, 0] - px[:, 1] - 0.10) / 0.12, 0, 1)[:, None]
    value = px[:, :1]
    iris = value * np.array([0.42, 0.25, 0.13], np.float32)
    px[:, :3] = px[:, :3] * (1 - red) + iris * red
    image.pixels.foreach_set(px.ravel())


def modest(image, seen: np.ndarray, plain: tuple) -> None:
    """Blank the parts of the body image that clothes cover: the file is public, so they must not ship."""
    px = np.empty(len(image.pixels), np.float32)
    image.pixels.foreach_get(px)
    px = px.reshape(*seen.shape, 4)
    px[~seen, :3] = plain
    image.pixels.foreach_set(px.ravel())


def seen_skin(size: int) -> np.ndarray:
    """Texels of the head, neck and arms, grown a little so seams do not show."""
    pos = position_map(bpy.data.objects["Human"], size, -10)
    with np.errstate(invalid="ignore"):
        seen = (pos[..., 2] > 1.38) | (np.abs(pos[..., 0]) > 0.24)
    for _ in range(6):
        for axis in (0, 1):
            seen = seen | np.roll(seen, 1, axis) | np.roll(seen, -1, axis)
    return seen


def textures() -> None:
    seen = seen_skin(2048)
    for name, (file, size) in TEXTURES.items():
        image = bpy.data.images[name].copy()
        image.scale(size, size)
        if file == "eye.png":
            brown(image)
        elif file.startswith("skin"):
            modest(image, seen, (0.5, 0.5, 1.0) if "nor" in file else (0.45, 0.30, 0.22))
        image.file_format = "PNG" if file.endswith("png") else "JPEG"
        image.save(filepath=str(OUT / file), quality=88)


def tidy(obj) -> None:
    """Drop shapes that barely move this part, to keep the download small."""
    keys = obj.data.shape_keys
    if not keys:
        return
    base = keys.key_blocks[0].data
    for key in list(keys.key_blocks)[1:]:
        far = max((a.co - b.co).length for a, b in zip(key.data, base, strict=True))
        if far < 0.0008 or obj.name == "shirt":
            obj.shape_key_remove(key)
    if len(keys.key_blocks) == 1:
        obj.shape_key_remove(keys.key_blocks[0])


textures()
bpy.ops.object.select_all(action="DESELECT")
for old, new in NAMES.items():
    obj = bpy.data.objects[old]
    obj.name = obj.data.name = new
    tidy(obj)
    obj.data.materials.clear()
    obj.data.materials.append(bpy.data.materials.new(new))
    for poly in obj.data.polygons:
        poly.material_index = 0
    obj.select_set(True)
    shapes = obj.data.shape_keys
    print("PART", new, len(obj.data.vertices), len(shapes.key_blocks) - 1 if shapes else 0)
rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
rig.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "emran_raw.glb"),
    use_selection=True,
    export_morph=True,
    export_morph_normal=True,
    export_animations=False,
    export_current_frame=True,
    export_rest_position_armature=False,
)

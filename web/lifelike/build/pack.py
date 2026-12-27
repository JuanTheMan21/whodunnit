"""Turn the bakes into what the page downloads.

blender -b -P pack.py -- light BAKE_DIR     # joins the baked light into *_light.png + light.json
python pack.py web BAKE_DIR EMRAN_DIR ASSET_DIR   # webp textures, compressed models
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

GROUPS = ("ROOM", "COUNTER", "PROPS")


def light(folder: Path) -> None:
    """Sum the two light passes and store them as sRGB with a per-group scale."""
    import bpy
    import numpy as np

    scales = {}
    for name in GROUPS:
        total = None
        for tag in "ab":
            image = bpy.data.images.load(str(folder / f"{name.lower()}_light_{tag}.exr"))
            size = image.size[0]
            px = np.empty(size * size * 4, np.float32)
            image.pixels.foreach_get(px)
            total = px if total is None else total + px
        rgb = total.reshape(size, size, 4)[..., :3]
        scale = float(np.percentile(rgb.max(axis=2), 99.7))
        rgb = np.clip(rgb / scale, 0, 1)
        code = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055)
        out = bpy.data.images.new(name, size, size)
        out.colorspace_settings.name = "Non-Color"  # already encoded: write the numbers as they are
        full = np.ones((size, size, 4), np.float32)
        full[..., :3] = code
        out.pixels.foreach_set(full.ravel())
        out.filepath_raw, out.file_format = str(folder / f"{name.lower()}_light.png"), "PNG"
        out.save()
        scales[name] = round(scale, 4)
    (folder / "light.json").write_text(json.dumps(scales), "utf8")
    print("LIGHT", scales)


def web(bake: Path, emran: Path, out: Path) -> None:
    from PIL import Image

    out.mkdir(parents=True, exist_ok=True)
    for src in [*bake.glob("*.png"), *emran.glob("*.jpg")]:
        quality = 90 if "light" in src.stem or "sheet" in src.stem else 80
        Image.open(src).convert("RGB").save(out / f"{src.stem}.webp", quality=quality, method=5)
        if src.stem.split("_")[0] in ("room", "props"):  # half size, for phones
            small = Image.open(src).convert("RGB")
            small.thumbnail((small.width // 2, small.height // 2))
            small.save(out / f"{src.stem}_small.webp", quality=quality, method=5)
    for src in (emran / "eye.png", emran / "lashes.png", bake / "env.hdr", bake / "light.json"):
        shutil.copy(src, out / src.name)
    npx = shutil.which("npx")
    for src, name in ((bake / "kitchen_raw.glb", "kitchen"), (emran / "emran_raw.glb", "emran")):
        tool = [
            npx,
            "-y",
            "@gltf-transform/cli@4.5.1",
            "meshopt",
            str(src),
            str(out / f"{name}.glb"),
        ]
        subprocess.run([*tool, "--level", "medium"], check=True, capture_output=True)
    files = sorted(out.iterdir(), key=lambda f: -f.stat().st_size)
    for f in files:
        print(f"{f.stat().st_size // 1024:6} KB  {f.name}")
    print(f"{sum(f.stat().st_size for f in files) / 1e6:.1f} MB in all")


args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
if args[0] == "light":
    light(Path(args[1]))
else:
    web(*(Path(p) for p in args[1:4]))

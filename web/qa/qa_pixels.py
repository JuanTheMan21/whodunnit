"""Pixel check for stale transition overlays: share of the screen still covered by the wipe or flash colour."""

import io

import numpy as np
from PIL import Image

WIPE = (0x10, 0x14, 0x17)  # #wipe background (--ink)
FLASH = (255, 255, 255)  # #flash background
TOL = 5
LIMIT = 2.0  # percent of the screen


def _share(arr: np.ndarray, colour: tuple[int, int, int]) -> float:
    d = np.abs(arr[:, :, :3].astype(int) - np.array(colour)).max(axis=2)
    return float((d <= TOL).mean() * 100)


def overlay_cover(png: bytes) -> dict:
    """Percent of pixels matching the wipe / flash colours (+-5 per channel)."""
    arr = np.array(Image.open(io.BytesIO(png)).convert("RGB"))
    return {"wipe": round(_share(arr, WIPE), 2), "flash": round(_share(arr, FLASH), 2)}


def changed(a: bytes, b: bytes) -> float:
    """Percent of pixels that differ between two screenshots (the same screen with and without the overlays)."""
    x = np.array(Image.open(io.BytesIO(a)).convert("RGB")).astype(int)
    y = np.array(Image.open(io.BytesIO(b)).convert("RGB")).astype(int)
    return float((np.abs(x - y).max(axis=2) > 12).mean() * 100)


def suspicious(png: bytes) -> list[str]:
    """Overlay colours that cover more than LIMIT percent. The art has ink and white of its own, so the caller
    confirms with a second shot taken with #wipe and #flash hidden."""
    c = overlay_cover(png)
    return [k for k in ("wipe", "flash") if c[k] > LIMIT]

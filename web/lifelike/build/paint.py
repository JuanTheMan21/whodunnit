"""Texture painting for the characters: skin tone, stubble and printed cloth."""

from __future__ import annotations

import bpy
import numpy as np


def pixels(image) -> np.ndarray:
    w, h = image.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(buf)
    return buf.reshape(h, w, 4)


def new_image(name: str, data: np.ndarray, path: str, quality: int = 90):
    h, w = data.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False)
    img.pixels.foreach_set(np.clip(data, 0, 1).astype(np.float32).ravel())
    img.filepath_raw, img.file_format = path, "JPEG"
    img.save(quality=quality)
    return img


def position_map(obj, size: int, z_min: float) -> np.ndarray:
    """World position of every texel for the faces above z_min (NaN elsewhere)."""
    mesh, out = obj.data, np.full((size, size, 3), np.nan, dtype=np.float32)
    mesh.calc_loop_triangles()
    uv = mesh.uv_layers.active.data
    world = [obj.matrix_world @ v.co for v in mesh.vertices]
    for tri in mesh.loop_triangles:
        pts = np.array([world[i] for i in tri.vertices])
        if pts[:, 2].min() < z_min:
            continue
        tex = np.array([uv[i].uv for i in tri.loops]) * size
        x0, y0 = np.floor(tex.min(0)).astype(int)
        x1, y1 = np.ceil(tex.max(0)).astype(int) + 1
        xs, ys = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
        a, b, c = tex
        area = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(area) < 1e-9:
            continue
        w0 = ((b[1] - c[1]) * (xs - c[0]) + (c[0] - b[0]) * (ys - c[1])) / area
        w1 = ((c[1] - a[1]) * (xs - c[0]) + (a[0] - c[0]) * (ys - c[1])) / area
        w2 = 1 - w0 - w1
        hit = (w0 > -0.05) & (w1 > -0.05) & (w2 > -0.05)
        hit &= (xs >= 0) & (ys >= 0) & (xs < size) & (ys < size)
        out[ys[hit], xs[hit]] = (
            w0[hit, None] * pts[0] + w1[hit, None] * pts[1] + w2[hit, None] * pts[2]
        )
    return out


def smooth(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def skin(image, body, head: dict, path: str):
    """Warm, lighten and add stubble. `head` holds landmark heights and the face front."""
    src = pixels(image)
    size = 2048
    step = max(1, src.shape[0] // size)
    rgb = src[::step, ::step, :3][:size, :size].copy()
    grey = rgb.mean(2, keepdims=True)
    rgb = grey + (rgb - grey) * 0.92
    rgb = np.power(np.clip(rgb, 0, 1), 0.74) * np.array([1.06, 0.985, 0.90])

    pos = position_map(body, rgb.shape[0], head["chin"] - 0.07)
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    with np.errstate(invalid="ignore"):
        jaw = smooth(head["chin"] - 0.05, head["chin"] - 0.012, z)
        jaw *= 1 - smooth(head["mouth"] + 0.012, head["nose"] + 0.004, z)
        side = np.abs(x) > 0.038
        cheek = 1 - smooth(head["mouth"] - 0.01, head["nose"] + 0.012, z)
        jaw = np.where(side, np.minimum(jaw, cheek + 0.25 * (z < head["eye"])), jaw)
        jaw *= smooth(head["front"] + 0.15, head["front"] + 0.095, y)
        oval = (x / 0.0255) ** 2 + ((z - head["mouth"] + 0.0024) / 0.0078) ** 2
        lips = np.nan_to_num(1 - smooth(0.55, 1.25, oval)) * (
            np.nan_to_num(y, nan=9) < head["front"] + 0.05
        )
    jaw = np.nan_to_num(jaw) * (1 - lips)
    rgb *= 1 - lips[..., None] * np.array([0.22, 0.40, 0.38])
    rng = np.random.default_rng(7)
    dots = rng.random(jaw.shape)
    grain = np.where(dots > 0.6, 0.62, 0.2) + 0.1
    shade = 1 - (jaw * grain)[..., None] * np.array([0.92, 0.9, 0.82])
    out = np.ones((*jaw.shape, 4), dtype=np.float32)
    out[..., :3] = rgb * shade
    return new_image("emran_skin", out, path, 92)


def polka(path: str, size: int = 1024):
    """Red cotton bandana with an offset grid of cream dots and a faint weave."""
    ys, xs = np.mgrid[0:size, 0:size] / size
    rng = np.random.default_rng(3)
    cells = 12
    row = np.floor(ys * cells)
    u = (xs * cells + 0.5 * (row % 2)) % 1 - 0.5
    v = (ys * cells) % 1 - 0.5
    dot = 1 - smooth(0.15, 0.19, np.sqrt(u * u + v * v))
    weave = 0.93 + 0.05 * np.sin(xs * size * 1.6) * np.sin(ys * size * 1.6)
    weave = weave + rng.normal(0, 0.02, weave.shape)
    red, cream = np.array([0.55, 0.045, 0.04]), np.array([0.86, 0.80, 0.70])
    out = np.ones((size, size, 4), dtype=np.float32)
    out[..., :3] = (red + (cream - red) * dot[..., None]) * weave[..., None]
    return new_image("polka", out, path)

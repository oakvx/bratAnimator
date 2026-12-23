#!/usr/bin/env python3
"""Prepares the beach scene out of photographs (all CC0, Poly Haven).

    python3 -I scripts/pack_beach.py PANORAMA.hdr SAND_diff.jpg SAND_nor_gl.jpg

PANORAMA  "Secluded Beach" by Greg Zaal, equirectangular, 16K (8K works too)
SAND_*    "Damp Beach Sand", colour and relief

Writes the panorama with its bright parts squeezed to fit a web picture, the
part seen from close in high definition, the
map of where the water is, a small panorama for lights and the grain of the sand.
Needs numpy and Pillow.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")


# The part of the panorama that is seen from close, as fractions of it: left, top, right, bottom.
NEAR = (159 / 360, 76 / 180, 287 / 360, 158 / 180)
NEAR_SIZE = (3584, 2296)
WIDE_SIZE = (2048, 1024)


def light_of(rows):
    return rows[..., :3] * np.exp2(rows[..., 3:].astype(np.float32) - 136)


def squeeze(light):
    v = light * 2.0
    return np.round(np.power(v / (1 + v), 1 / 2.2) * 255).astype(np.uint8)


def radiance(path):
    """Reads row by row: the whole view made small, and the near part at full size."""
    data = open(path, "rb").read()
    at = data.index(b"\n\n") + 2
    end = data.index(b"\n", at)
    size = data[at:end].split()
    height, width, at = int(size[1]), int(size[3]), end + 1
    left, top, right, bottom = (round(f * n) for f, n in zip(NEAR, (width, height, width, height)))
    step = width // WIDE_SIZE[0]
    wide = np.zeros((*WIDE_SIZE[::-1], 3), np.float32)
    near = np.zeros((bottom - top, right - left, 3), np.uint8)
    row = np.zeros((width, 4), np.uint8)
    for y in range(height):
        at += 4
        for c in range(4):
            x = 0
            while x < width:
                n = data[at]; at += 1
                if n > 128:
                    n -= 128; row[x:x + n, c] = data[at]; at += 1
                else:
                    row[x:x + n, c] = np.frombuffer(data, np.uint8, n, at); at += n
                x += n
        light = light_of(row)
        wide[y // step] += light.reshape(-1, step, 3).mean(1) / step
        if top <= y < bottom:
            near[y - top] = squeeze(light[left:right])
    return wide, near


# Outlines drawn over the photograph, on a 4096 x 2048 grid, minus (1520, 880).
WATER = [(0, 235), (38, 232), (100, 197), (150, 192), (245, 194), (305, 192), (330, 181), (415, 183), (440, 173), (480, 175), (520, 183), (590, 186), (600, 198), (680, 198),
         (690, 183), (715, 171), (725, 185), (790, 184), (905, 178), (985, 183), (1000, 191), (1080, 191), (1180, 187), (1182, 212), (1230, 219), (1300, 218), (1345, 206),
         (1420, 203), (1440, 193), (1530, 193), (1560, 188), (1590, 235), (1530, 265), (1400, 300), (1250, 320), (1100, 350), (1000, 375), (910, 410), (800, 424), (700, 432),
         (620, 447), (540, 457), (430, 457), (320, 442), (200, 397), (110, 332), (60, 312), (0, 287)]
ROCKS = [[(752, 225), (755, 205), (790, 180), (840, 153), (885, 163), (908, 208), (900, 224), (830, 233)],
         [(600, 291), (625, 274), (700, 267), (790, 260), (833, 271), (831, 291), (780, 305), (700, 310), (630, 302)],
         [(541, 396), (550, 368), (600, 360), (650, 368), (710, 378), (723, 400), (690, 413), (640, 407), (600, 404), (560, 405)],
         [(744, 409), (775, 378), (790, 348), (840, 350), (872, 385), (866, 400), (800, 417), (770, 420)],
         [(867, 406), (880, 388), (905, 393), (911, 413), (885, 416)],
         [(1304, 271), (1340, 233), (1400, 213), (1419, 240), (1422, 281), (1380, 295), (1330, 292)],
         [(1420, 264), (1440, 248), (1475, 220), (1481, 233), (1445, 270)]]


def main(panorama, colour, relief):
    light, near = radiance(panorama)
    height, width = light.shape[:2]
    Image.fromarray(squeeze(light)).save(OUT + "/textures/beach.webp", quality=88, method=6)
    Image.fromarray(near).resize(NEAR_SIZE, Image.LANCZOS).save(OUT + "/textures/beach-near.webp", quality=80, method=6)

    small = light.reshape(64, height // 64, 128, width // 128, 3).mean((1, 3))
    top = np.maximum(small.max(-1), 1e-9)
    power = np.ceil(np.log2(top))
    raw = np.zeros((64, 128, 4), np.uint8)
    raw[..., :3] = np.clip(small / np.exp2(power)[..., None] * 256, 0, 255)
    raw[..., 3] = power + 128
    open(OUT + "/models/beach.hdr", "wb").write(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 64 +X 128\n" + raw.tobytes())

    mask = Image.new("L", (4096, 2048))
    pen = ImageDraw.Draw(mask)
    move = lambda points: [(x + 1520, y + 880) for x, y in points]
    pen.polygon(move(WATER), fill=255)
    for rock in ROCKS:
        pen.polygon(move(rock), fill=0)
        pen.line(move(rock + rock[:2]), fill=0, width=5)
    mask.filter(ImageFilter.GaussianBlur(3)).resize((2048, 1024), Image.LANCZOS).save(OUT + "/textures/beach-water.webp", quality=80, method=6)

    # Grain: red and green lean of the surface, blue lightness around its mean.
    size = (1024, 1024)
    tone = np.asarray(Image.open(colour).convert("L").resize(size, Image.LANCZOS)).astype(np.float32)
    wide = np.asarray(Image.fromarray(np.tile(tone, (3, 3)).astype(np.uint8)).filter(ImageFilter.GaussianBlur(60)))[1024:2048, 1024:2048].astype(np.float32)
    lean = np.asarray(Image.open(relief).convert("RGB").resize(size, Image.LANCZOS))
    Image.fromarray(np.dstack([lean[..., 0], lean[..., 1], np.clip(tone / wide * 128, 0, 255)]).astype(np.uint8)).save(OUT + "/textures/beach-grain.webp", quality=84, method=6)


if __name__ == "__main__":
    main(*sys.argv[1:4])

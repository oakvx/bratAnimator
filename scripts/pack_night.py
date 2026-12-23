#!/usr/bin/env python3
"""Prepares the city behind the foggy window out of a photograph (CC0, Poly Haven).

    python3 -I scripts/pack_night.py PANORAMA.hdr

PANORAMA  "Shanghai Bund" by Greg Zaal, equirectangular, 8K

Writes the city as a lens focused on the glass sees it: every light becomes a
disc, computed on the real brightness of the photograph. The lights are split in
three pictures, so that they can answer to different parts of the music. A small
sharp panorama is what each drop of water shows upside down.
Needs numpy and Pillow.
"""
import os, sys
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "textures")
# What is seen through the window: left, top, right, bottom in pixels of the 8K original.
VIEW = (3700, 1148, 6300, 2948)
LENS = 19      # radius of the discs, in the same pixels


def radiance(path):
    data = open(path, "rb").read()
    at = data.index(b"\n\n") + 2
    end = data.index(b"\n", at)
    size = data[at:end].split()
    height, width, at = int(size[1]), int(size[3]), end + 1
    out = np.zeros((height, width, 4), np.uint8)
    for y in range(height):
        at += 4
        for c in range(4):
            x = 0
            while x < width:
                n = data[at]; at += 1
                if n > 128:
                    n -= 128; out[y, x:x + n, c] = data[at]; at += 1
                else:
                    out[y, x:x + n, c] = np.frombuffer(data, np.uint8, n, at); at += n
                x += n
    return out


def linear(part):
    return part[..., :3] * np.exp2(part[..., 3:].astype(np.float32) - 136)


def half(picture):
    h, w = picture.shape[0] // 2, picture.shape[1] // 2
    return picture[:h * 2, :w * 2].reshape(h, 2, w, 2, 3).mean((1, 3))


def squeeze(light):
    v = np.maximum(light, 0) * 2.0
    return Image.fromarray(np.round(np.power(v / (1 + v), 1 / 2.2) * 255).astype(np.uint8))


def aperture(radius):
    """Seven blades, a little brighter at the rim, as in a real lens."""
    n = int(radius * 2 + 5) | 1
    y, x = np.mgrid[:n, :n] - n // 2
    d, a = np.hypot(x, y), np.arctan2(y, x)
    k = np.clip(radius * (1 - 0.018 * np.cos(a * 7)) - d + 0.5, 0, 1) * (1 + 0.35 * np.clip((d / radius - 0.72) / 0.28, 0, 1) ** 2)
    return k / k.sum()


def through(picture, kernel):
    n = kernel.shape[0] // 2
    wide = np.pad(picture, ((n, n), (n, n), (0, 0)), mode="edge")
    size = (wide.shape[0] + kernel.shape[0], wide.shape[1] + kernel.shape[1])
    done = np.fft.irfft2(np.fft.rfft2(wide, size, axes=(0, 1)) * np.fft.rfft2(kernel, size)[..., None], size, axes=(0, 1))
    return done[2 * n:2 * n + picture.shape[0], 2 * n:2 * n + picture.shape[1]]


def main(path):
    raw = radiance(path)
    left, top, right, bottom = VIEW
    view = np.minimum(half(linear(raw[top:bottom, left:right])), 80)
    # Lights belong to the nearest of many scattered points; each point has a group.
    dice = np.random.default_rng(7)
    h, w = view.shape[:2]
    points = dice.uniform(0, 1, (260, 2)) * (h, w)
    y, x = np.mgrid[:h, :w]
    near = np.full((h, w), 1e9, np.float32); group = np.zeros((h, w), np.int8)
    for i, (py, px) in enumerate(points):
        d = (y - py) ** 2 + (x - px) ** 2
        closer = d < near
        near[closer] = d[closer]; group[closer] = i % 3
    bright = view * np.clip((view.max(-1, keepdims=True) - 0.5) / 0.7, 0, 1)
    kernel = aperture(LENS / 2)
    for name, picture in (("night", view - bright * (group != 0)[..., None]), ("night-one", bright * (group == 1)[..., None]), ("night-two", bright * (group == 2)[..., None])):
        squeeze(through(picture, kernel)).save(f"{OUT}/{name}.webp", quality=95, method=6)

    # The whole panorama, small; a faint halo keeps the lights alive at this size.
    whole = np.zeros((512, 1024, 3), np.float32)
    for i in range(512):
        whole[i] = np.minimum(linear(raw[i * 8:i * 8 + 8]), 200).reshape(8, 1024, 8, 3).mean((0, 2))
    soft = np.exp(-np.arange(-6, 7) ** 2 / (2 * 1.6 ** 2)); soft /= soft.sum()
    halo = sum(k * np.roll(whole, i - 6, 0) for i, k in enumerate(soft))
    halo = sum(k * np.roll(halo, i - 6, 1) for i, k in enumerate(soft))
    squeeze(whole * 0.6 + halo * 0.6).save(f"{OUT}/night-around.webp", quality=84, method=6)


if __name__ == "__main__":
    main(sys.argv[1])

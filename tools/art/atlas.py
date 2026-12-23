"""Sprites with everything the light needs, and the packer that writes them out.

A Sprite carries four same-sized layers:
  color   H x W x 4 uint8    what it looks like under white light; alpha is 0 or 255
  normal  H x W x 3 float    which way the surface faces: x east, y south, z up
  z       H x W     float    how high above the ground the surface is, in pixels
  glow    H x W x 3 uint8    light it gives off
plus  mains  H x W bool      True where the glow comes from the city grid (goes out
                             in a blackout), False where it has its own power
      gloss  H x W float     0 matte .. 1 mirror; 2 means open water

ax, ay is the pixel that stands on the ground at the sprite's position.

save_atlas writes four files the game loads together, the pictures as lossless WebP:
  name.webp    color
  name_n.webp  r = nx, g = ny (0..255 for -1..1, in steps of 8), b = z, a = 128 + 122 * gloss (255 = water)
  name_e.webp  rgb = glow, a = 255 mains, 128 own power
  name.json   {"size": [w, h], "frames": {"name": [x, y, w, h, ax, ay], ...}}
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public', 'art')


class Sprite:
    def __init__(self, w, h, ax=None, ay=None):
        self.w, self.h = int(w), int(h)
        self.ax = self.w // 2 if ax is None else ax
        self.ay = self.h - 1 if ay is None else ay
        self.color = np.zeros((self.h, self.w, 4), np.uint8)
        self.normal = np.zeros((self.h, self.w, 3), np.float32)
        self.normal[..., 2] = 1
        self.z = np.zeros((self.h, self.w), np.float32)
        self.glow = np.zeros((self.h, self.w, 3), np.uint8)
        self.mains = np.ones((self.h, self.w), bool)
        self.gloss = np.zeros((self.h, self.w), np.float32)

    def layers(self):
        n = self.normal / np.maximum(1e-6, np.linalg.norm(self.normal, axis=2, keepdims=True))
        nn = np.zeros((self.h, self.w, 4), np.uint8)
        nn[..., 0] = np.clip(np.round(n[..., 0] * 127 + 128), 0, 255)
        nn[..., 1] = np.clip(np.round(n[..., 1] * 127 + 128), 0, 255)
        nn[..., 2] = np.clip(np.round(self.z), 0, 255)
        nn[..., 3] = np.where(self.gloss > 1.5, 255, np.clip(128 + 122 * self.gloss, 128, 250))
        ee = np.zeros((self.h, self.w, 4), np.uint8)
        ee[..., :3] = self.glow
        ee[..., 3] = np.where(self.mains, 255, 128)
        return self.color, nn, ee


def _pack(items, width, pad):
    """Shelf packing, tallest first. Returns placements and the height used."""
    order = sorted(items, key=lambda kv: (-kv[1].h, -kv[1].w, kv[0]))
    x = y = pad
    shelf = 0
    out = {}
    for name, s in order:
        if s.w + 2 * pad > width:
            raise ValueError(f'{name} is {s.w} px wide, page is {width}')
        if x + s.w + pad > width:
            x, y, shelf = pad, y + shelf + pad, 0
        out[name] = (x, y)
        x += s.w + pad
        shelf = max(shelf, s.h)
    return out, y + shelf + pad


def write_page(path, page):
    # exact: keep the colour under transparent pixels, the lighting reads it
    Image.fromarray(page, 'RGBA').save(path, 'WEBP', lossless=True, exact=True, quality=100, method=6)


def coarse(page):
    """Normals in steps of 8: the light falls in bands anyway, and the file is a third smaller."""
    page = page.copy()
    page[..., :2] = np.clip(np.round((page[..., :2].astype(np.int32) - 128) / 8) * 8 + 128, 0, 255)
    return page


def list_atlases(out=OUT):
    """index.json saves the game from guessing how many pages there are."""
    names = sorted(f[:-7] for f in os.listdir(out) if f.endswith('_n.webp'))
    with open(os.path.join(out, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump({'atlases': names}, f, separators=(',', ':'))


def save_atlas(name, sprites, width=2048, pad=1, out=OUT, max_height=4096, flat=False):
    """sprites: {frame name: Sprite}. One page per call; split by calling twice. flat: color only, for the interface."""
    os.makedirs(out, exist_ok=True)
    places, height = _pack(list(sprites.items()), width, pad)
    if height > max_height:
        raise ValueError(f'atlas {name} needs {height} px of height, the limit is {max_height}: split it')
    pages = [np.zeros((height, width, 4), np.uint8) for _ in range(3)]
    pages[1][...] = (128, 128, 0, 128)
    pages[2][...] = (0, 0, 0, 255)
    frames = {}
    for key, (x, y) in places.items():
        s = sprites[key]
        for page, layer in zip(pages, s.layers()):
            page[y:y + s.h, x:x + s.w] = layer
        frames[key] = [x, y, s.w, s.h, int(s.ax), int(s.ay)]
    write_page(os.path.join(out, f'{name}.webp'), pages[0])
    if not flat:
        write_page(os.path.join(out, f'{name}_n.webp'), coarse(pages[1]))
        write_page(os.path.join(out, f'{name}_e.webp'), pages[2])
        list_atlases(out)
    with open(os.path.join(out, f'{name}.json'), 'w', encoding='utf-8') as f:
        json.dump({'size': [width, height], 'frames': dict(sorted(frames.items()))}, f, separators=(',', ':'))
    return frames


def preview(sprites, path, scale=3, cols=8, light=(0.4, 0.5, 0.75), ambient=0.35, bg=(38, 42, 60), glow=True):
    """A contact sheet lit from one side, to check sprites by eye."""
    names = list(sprites)
    cw = max(s.w for s in sprites.values()) + 4
    ch = max(s.h for s in sprites.values()) + 4
    rows = (len(names) + cols - 1) // cols
    sheet = np.zeros((rows * ch, cols * cw, 3), np.float32)
    sheet[...] = bg
    lv = np.array(light, np.float32)
    lv /= np.linalg.norm(lv)
    for i, key in enumerate(names):
        s = sprites[key]
        n = s.normal / np.maximum(1e-6, np.linalg.norm(s.normal, axis=2, keepdims=True))
        lit = ambient + (1 - ambient) * np.clip((n * lv).sum(2), 0, 1) * 1.25
        rgb = s.color[..., :3].astype(np.float32)
        key1 = (s.color[..., 0] == s.color[..., 2]) & (s.color[..., 1] == 0) & (s.color[..., 0] > 0)
        key2 = (s.color[..., 1] == s.color[..., 2]) & (s.color[..., 0] == 0) & (s.color[..., 1] > 0)
        rgb[key1] = rgb[key1][:, :1] * np.array([0.9, 0.3, 0.25])
        rgb[key2] = rgb[key2][:, 1:2] * np.array([0.95, 0.92, 0.85])
        rgb = np.clip(rgb * lit[..., None] + (s.glow * 0.9 if glow else 0), 0, 255)
        r, col = divmod(i, cols)
        oy, ox = r * ch + 2 + (ch - 4 - s.h), col * cw + 2 + (cw - 4 - s.w) // 2
        m = s.color[..., 3:] > 127
        sheet[oy:oy + s.h, ox:ox + s.w] = np.where(m, rgb, sheet[oy:oy + s.h, ox:ox + s.w])
    im = Image.fromarray(sheet.astype(np.uint8))
    im.resize((im.width * scale, im.height * scale), Image.NEAREST).save(path)

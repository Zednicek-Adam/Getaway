"""Draws the ground atlas: python tools/art/ground.py

Two layers of 16 x 16 tiles, put together by src/render/groundTiles.js:

  base   <region>_<surface>_<v>_<xy>   every surface is a 64 x 64 swatch cut into 4 x 4 tiles, x and y 0..3 picked
                                       by position, v (0..3) by a hash of the 64 px cell. Slabs can be bigger than
                                       a tile and nothing repeats every 16 px.
         <region>_rail_<h|v><width>_<n>_<k>   tracks: strip is <width> tiles wide, n across it, k along it
  over   <region>_kerb_<road|street>_<mask>   on pavement: kerb stones against the road
         <region>_gutter_<road|street>_<mask>[_k]  on the road: dirt line under the kerb
         <region>_<surface>_edge_<mask>[_k]   soft ground creeping over the tile
         <region>_quay_<mask>, <region>_wall_<mask>[_k], <region>_shore_<mask>, <region>_jetty_<mask>   where land meets water
         <region>_mark_<code>[_k]             road paint, code = M.* in types.js
         <region>_d_<name>[_xy]               decals

mask: which neighbours are the other thing. N 1, E 2, S 4, W 8, NE 16, SE 32, SW 64, NW 128; a corner only counts
when both sides next to it are clear.
"""
import sys

import numpy as np

from atlas import Sprite, save_atlas
from palette import REGIONS
from props_draw import Can, FONT3, NAMES, SOUTH, UP, norm

T = 16
SW = 64
VARIANTS = 4
GOLD_PAINT = ('gold', 2)


# --- surfaces ----------------------------------------------------------------------------------------------------------

def swatch(ramp, i, gloss=0.):
    c = Can(SW, SW, 0, 0, wrap=True)
    c.put(np.ones((SW, SW), bool), ramp, i, UP, 0, gloss)
    return c


def patches(c, rng, n, k, size=(5, 10), stretch=1.5):
    """Broad quiet stains one step up or down: three overlapping ovals each."""
    for _ in range(n):
        x, y, r = rng.uniform(0, SW), rng.uniform(0, SW), rng.uniform(*size)
        m = np.zeros((SW, SW), bool)
        for _ in range(4):
            m |= c.ell(x + rng.uniform(-r, r), y + rng.uniform(-r, r) * .6, r * rng.uniform(.6, 1) * stretch, r * rng.uniform(.4, .8))
        c.shade(m, k)


def flecks(c, rng, n, k, shapes=((2, 1), (1, 1), (3, 1))):
    for _ in range(n):
        w, h = shapes[rng.integers(len(shapes))]
        c.shade(c.rect(rng.integers(SW), rng.integers(SW), w, h), k)


def crack(c, rng, k=-1, length=18, at=None, wide=False):
    x, y = at if at else (rng.uniform(12, 44), rng.uniform(12, 44))
    a = rng.uniform(0, 6.28)
    pts = [(x, y)]
    for _ in range(max(2, int(length // 5))):
        a += rng.uniform(-.8, .8)
        x, y = x + np.cos(a) * 5, y + np.sin(a) * 5
        pts.append((x, y))
    m = c.line(pts)
    if len(pts) > 3:
        b = pts[len(pts) // 2]
        m |= c.line([b, (b[0] + np.cos(a + 1.4) * 6, b[1] + np.sin(a + 1.4) * 6)])
    c.shade(m, k)
    c.tilt(m, 0, -.3)
    c.tilt(np.roll(m, 1, 0) & ~m, 0, .2)
    return m


def asphalt(rng, vr, ramp='asphalt', i=2, gloss=0., *_):
    c = swatch(ramp, i, gloss)
    flecks(c, vr, 9, 1)
    flecks(c, vr, 7, -1)
    return c


def blot(c, rng, ramp, i, size=(3, 6), gloss=None):
    x, y, r = rng.uniform(12, 52), rng.uniform(12, 52), rng.uniform(*size)
    m = np.zeros((SW, SW), bool)
    for _ in range(4):
        m |= c.ell(x + rng.uniform(-r, r) * .8, y + rng.uniform(-r, r) * .6, r * rng.uniform(.5, 1), r * rng.uniform(.4, .8))
    c.tint(m, ramp, i)
    if gloss is not None:
        c.gloss[m] = gloss
    return m


def bevel(c, x, y, w, h, t=.28):
    """Round the edge of one stone so a passing light picks it out."""
    c.tilt(c.rect(x, y, w, 1), 0, -t)
    c.tilt(c.rect(x, y + h - 1, w, 1), 0, t)
    c.tilt(c.rect(x, y, 1, h), -t, 0)
    c.tilt(c.rect(x + w - 1, y, 1, h), t, 0)


def cobbles(rng, vr, ramp='stone', i=2, row=8, wide=(6, 10), gloss=.3, moss=0, alt=None, odd=.22):
    c = swatch(ramp, i - 1, gloss * .5)
    for ry in range(0, SW, row):
        x = int(rng.integers(0, 6))
        end = x + SW
        while x < end:
            w = int(rng.integers(wide[0], wide[1] + 1))
            if end - x - w < wide[0]:
                w = end - x
            m = c.rect(x, ry, w - 1, row - 1)
            q = vr.random() if x + w <= SW else 1
            k = i + (1 if q < odd else 0)
            rr = ramp
            if alt and x + w <= SW and vr.random() < alt[2]:
                rr, k = alt[0], alt[1]
            c.put(m, rr, k, UP, 0, gloss)
            for cx, cy in ((x, ry), (x + w - 2, ry), (x, ry + row - 2), (x + w - 2, ry + row - 2)):
                c.shade(c.rect(cx, cy, 1, 1), -1)
            bevel(c, x, ry, w - 1, row - 1, .32)
            if q > .8 and w > 6 and x + w <= SW:
                c.shade(c.rect(x + 2, ry + 2, 2, 1), 1)
            x += w
    for _ in range(moss):
        x, y = vr.integers(8, 50), vr.integers(1, 7) * row - 1
        for k in range(3):
            c.put(c.rect(x + k * 3, y + (k % 2), vr.integers(2, 5), 1), 'leaf', 2, UP, 0, 0)
    return c


def slabs(rng, vr, ramp='stone', i=3, w=16, h=16, shift=8, gloss=.05, odd=.18, cracks=1, joint=-1, chips=2, alt=None):
    c = swatch(ramp, i, gloss)
    for r, y in enumerate(range(0, SW, h)):
        off = (r * shift) % w
        for x in range(off, off + SW, w):
            q = vr.random() if x + w <= SW else 1
            if q < odd:
                c.shade(c.rect(x, y, w, h), 1 if q < odd * .45 else -1)
            if alt and x + w <= SW and vr.random() < alt[2]:
                c.tint(c.rect(x, y, w, h), alt[0], alt[1])
            c.shade(c.rect(x, y, w, 1), joint)
            c.shade(c.rect(x, y, 1, h), joint)
            c.tilt(c.rect(x, y + 1, w, 1), 0, -.25)
            c.tilt(c.rect(x, y, w, 1), 0, .3)
            c.tilt(c.rect(x + 1, y, 1, h), -.25, 0)
            c.tilt(c.rect(x, y, 1, h), .3, 0)
    for _ in range(chips):
        x, y = vr.integers(1, SW // w) * w + 1, vr.integers(1, SW // h) * h + 1
        c.shade(c.rect(x, y, 2, 1) | c.rect(x, y, 1, 2), -1)
    for _ in range(cracks):
        crack(c, vr, -1, vr.integers(8, 16))
    return c


def grass(rng, vr, ramp='leaf', i=3, tufts=14, stripes=False, flowers=None, blades=1):
    c = swatch(ramp, i)
    if stripes:
        c.shade(c.rect(0, 0, 32, SW), -1)
    else:
        pass
    for _ in range(tufts):
        x, y = vr.integers(1, SW - 4), vr.integers(1, SW - 4)
        c.shade(c.rect(x, y, 1, 2) | c.rect(x + 2, y, 1, 2) | c.rect(x + 1, y + 1, 1, 1), blades)
        c.shade(c.rect(x, y + 2, 3, 1), -1)
        c.tilt(c.rect(x, y, 3, 2), 0, -.3)
        c.tilt(c.rect(x, y + 2, 3, 1), 0, .35)
    if flowers:
        for _ in range(flowers[2]):
            x, y = vr.integers(3, 58), vr.integers(3, 58)
            c.put(c.rect(x, y, 2, 2), flowers[0], flowers[1], UP, 0)
            c.shade(c.rect(x, y + 2, 2, 1), -1)
    return c


def sand(rng, vr, ramp='sand', i=3, ripples=9, pebbles=2, dunes=2):
    c = swatch(ramp, i)
    for _ in range(ripples):
        n = vr.uniform(8, 20)
        x, y = vr.uniform(1, SW - n - 1), vr.integers(3, SW - 4)
        ph = vr.uniform(0, 6)
        f = lambda t: (x + t * n, y + np.sin(ph + t * 4) * 1.6)
        m = c.curve(f)
        c.shade(m, -1)
        c.tilt(m, 0, .4)
        up = np.roll(m, -1, 0) & ~m
        c.tilt(up, 0, -.35)
        c.shade(up & c.ell(x + n / 2, y, n * .3, 4), 1)
    for _ in range(pebbles):
        x, y = vr.integers(4, 58), vr.integers(4, 58)
        c.put(c.rect(x, y, 3, 2), 'stone', 4, UP, 0)
        c.shade(c.rect(x, y + 1, 3, 1), -1)
        c.shade(c.rect(x, y + 2, 3, 1), -1)
        bevel(c, x, y, 3, 2, .4)
    return c


def snow(rng, vr, i=4, drifts=5, tufts=0, tracks=0):
    c = swatch('ice', i, .1)
    for _ in range(drifts):
        r = vr.uniform(6, 12)
        x, y = vr.uniform(r * 1.6, SW - r * 1.6), vr.uniform(9, SW - 9)
        m = c.ell(x, y, r * 1.6, r * .7)
        c.shade(m & ~c.ell(x, y - 2, r * 1.7, r * .7), -1)
        c.tilt(m & ~c.ell(x, y - 3, r * 1.7, r * .7), 0, .35)
        c.shade(m & ~c.ell(x, y + 2, r * 1.7, r * .7), 1)
        c.tilt(m & ~c.ell(x, y + 3, r * 1.7, r * .7), 0, -.3)
    for _ in range(3):
        c.shade(c.rect(rng.integers(SW), rng.integers(SW), 2, 1), 1)
    for _ in range(tufts):
        x, y = vr.integers(4, 58), vr.integers(4, 58)
        c.put(c.rect(x, y, 1, 3) | c.rect(x + 2, y - 1, 1, 4) | c.rect(x + 4, y + 1, 1, 2), 'olive', 3, UP, 0)
    for _ in range(tracks):
        x, y = vr.integers(6, 40), vr.integers(6, 40)
        for k in range(4):
            c.shade(c.rect(x + k * 5, y + k * 4 + (k % 2) * 3, 2, 3), -1)
            c.tilt(c.rect(x + k * 5, y + k * 4 + (k % 2) * 3, 2, 1), 0, .4)
    return c


def gravel(rng, vr, ramp='sand', i=3, stones=26, stone=None, gloss=0., patchy=2):
    c = swatch(ramp, i, gloss)
    for _ in range(stones):
        x, y = vr.integers(SW - 4), vr.integers(SW - 3)
        w = int(rng.integers(2, 4))
        m = c.rect(x, y, w, 2)
        if stone and rng.random() < .35:
            c.tint(m, *stone)
        else:
            c.shade(m, 1)
        c.shade(c.rect(x, y + 2, w, 1), -1)
        bevel(c, x, y, w, 2, .35)
    return c


def planks(rng, vr, ramp='wood', i=3, w=8, vertical=False, gloss=.05):
    c = swatch(ramp, i, gloss)
    for k, y in enumerate(range(0, SW, w)):
        q = rng.random()
        c.shade(c.rect(0, y, SW, w), 1 if q < .2 else -1 if q > .85 else 0)
        c.shade(c.rect(0, y + w - 1, SW, 1), -2)
        c.shade(c.rect(0, y, SW, 1), 1)
        c.tilt(c.rect(0, y, SW, 1), 0, -.35)
        c.tilt(c.rect(0, y + w - 2, SW, 2), 0, .35)
        j = int(rng.integers(0, 4)) * 16 + 8
        c.shade(c.rect(j, y, 1, w - 1), -2)
        c.tilt(c.rect(j + 1, y, 1, w - 1), -.3, 0)
        c.shade(c.rect(j + 3, y + 3, 1, 1) | c.rect(j - 3, y + 3, 1, 1), -2)
        for _ in range(2):
            x = int(rng.integers(SW))
            c.shade(c.rect(x, y + int(rng.integers(2, w - 2)), int(rng.integers(5, 12)), 1), -1)
    if vertical:
        for a in ('r', 'i', 'gloss'):
            setattr(c, a, getattr(c, a).T.copy())
        c.n = np.transpose(c.n, (1, 0, 2))[..., [1, 0, 2]].copy()
    return c


def water(rng, vr, ramp='navy', i=1, waves=9):
    c = swatch(ramp, i, 2)
    for _ in range(waves):
        n = vr.integers(6, 15)
        x, y = vr.uniform(0, SW - n), vr.integers(2, SW - 2)
        m = c.rect(x, y, n, 1) | c.rect(x + 2, y - 1, n - 5, 1)
        c.shade(m, 1)
        c.tilt(m, 0, -.3)
        c.tilt(c.rect(x + 1, y + 1, n - 2, 1), 0, .35)
        if n > 11:
            c.shade(c.rect(x + 4, y, 3, 1), 1)
    c.gloss[:] = 2
    return c


def ice(rng, vr):
    c = swatch('ice', 3, .7)
    for _ in range(1):
        m = crack(c, vr, 1, vr.integers(20, 34))
        c.shade(np.roll(m, 1, 0) & ~m, -1)
    for _ in range(4):
        x, y = vr.integers(2, SW - 8), vr.integers(8, SW - 4)
        for k in range(5):
            c.shade(c.rect(x + k, y - k, 2, 1), 1)
    return c


def slag(rng, vr):
    """Dark crust plates drifting on orange metal."""
    c = swatch('gold', 3)
    c.light(c.on, (255, 128, 34), False)
    for _ in range(9):
        x, y, r = rng.uniform(0, SW), rng.uniform(0, SW), rng.uniform(4, 9)
        a = c.ell(x, y, r * 1.7 + 2, r * .8 + 2)
        c.put(a, 'gold', 2, UP, 0, None, (226, 74, 22), False)
    for _ in range(9):
        x, y, r = rng.uniform(0, SW), rng.uniform(0, SW), rng.uniform(4, 8)
        a = c.ell(x, y, r * 1.6 + 1, r * .75 + 1)
        c.put(a, 'red', 2, UP, 0, None, (150, 34, 20), False)
        b = c.ell(x, y, r * 1.6 - 1, r * .75 - 1)
        c.put(b, 'rust', 1, UP, 0, None, (34, 8, 8), False)
        c.shade(b & ~c.ell(x, y + 1.5, r * 1.6, r * .75), 1)
        c.tilt(b & ~c.ell(x, y + 1.5, r * 1.6, r * .75), 0, -.4)
    for _ in range(5):
        x, y = rng.integers(SW), rng.integers(SW)
        c.put(c.rect(x, y, int(rng.integers(4, 9)), 1), 'gold', 5, UP, 0, None, (255, 214, 96), False)
    return c


def steel(rng, vr, ramp='concrete', i=2, plate=32):
    """Riveted floor plates with raised lozenges."""
    c = slabs(rng, vr, ramp, i, plate, plate, 0, .4, .3, 0, -2, 0)
    for y in range(0, SW, 8):
        for x in range(0, SW, 8):
            k = (x // 8 + y // 8) % 2
            m = c.rect(x + 3, y + 3, 3, 1) if k else c.rect(x + 4, y + 2, 1, 3)
            c.shade(m, 1)
            c.tilt(m, -.3 if k else 0, 0 if k else -.3)
    for y in range(0, SW, plate):
        for x in range(0, SW, plate):
            for dx, dy in ((2, 2), (plate - 3, 2), (2, plate - 3), (plate - 3, plate - 3)):
                c.shade(c.rect(x + dx, y + dy, 2, 2), 2)
                c.shade(c.rect(x + dx, y + dy + 1, 2, 1), -1)
    return c


def plaza_old(rng, vr):
    """Fan-laid setts: the smart square of an old city."""
    c = swatch('stone', 2, .3)
    for r in range(9):
        for q in range(5):
            cx = q * 16 + (8 if r % 2 else 0)
            cy = r * 8 + 8
            for k, rad in enumerate((8.6, 5.4, 2.4)):
                m = c.ell(cx, cy, rad, rad) & c.rect(0 if cx > 20 and cx < 50 else -30, cy - 9, 200, 9)
                ring = m & ~c.ell(cx, cy, rad - 1.1, rad - 1.1)
                c.put(m, 'stone', 3 + (k == 2), UP, 0, .3)
                c.shade(ring, -1)
                c.tilt(ring, 0, -.3)
    return c


def plaza_neon(rng, vr):
    """Casino paving: big glossy diamonds inside a gold line."""
    c = swatch('purple', 1, .55)
    d = lambda cx, cy, r: (np.abs((c.X - cx + 32) % 64 - 32) + np.abs((c.Y - cy + 32) % 64 - 32)) < r
    for cx, cy in ((0, 0), (32, 32), (32, 0), (0, 32)):
        big = (cx == cy)
        c.put(d(cx, cy, 15), 'pink' if big else 'navy', 1 if big else 2, UP, 0, .55)
        c.put(d(cx, cy, 13), 'purple', 2, UP, 0, .55)
        c.put(d(cx, cy, 6), 'pink' if big else 'cyan', 2 if big else 1, UP, 0, .55)
        ring = d(cx, cy, 17) & ~d(cx, cy, 16)
        c.put(ring, 'gold', 1, UP, 0, .6)
    return c


def plaza_beach(rng, vr):
    """Black and cream waves, like the promenade in Rio, but in coral."""
    c = swatch('sand', 4, .1)
    wave = np.sin(c.X / 32 * np.pi) * 5
    band = ((c.Y + wave) % 32)
    c.put(band < 14, 'coral', 3, UP, 0, .1)
    c.shade((band >= 14) & (band < 15.2), -1)
    c.shade((band >= 31), -1)
    g = (c.X % 8 == 0) | (c.Y % 8 == 0)
    c.tilt(g, .15, .15)
    return c


def plaza_downtown(rng, vr):
    c = slabs(rng, vr, 'concrete', 3, 32, 32, 0, .35, 0, 0, -1, 0)
    for x, y in ((0, 0), (32, 32)):
        m = c.rect(x + 1, y + 1, 31, 31)
        c.shade(m, 1)
        c.shade(c.rect(x + 1, y + 1, 31, 1), 0)
    for x, y in ((0, 32), (32, 0)):
        c.put(c.rect(x + 11, y + 11, 11, 11), 'navy', 3, UP, 0, .5)
        c.seam(c.rect(x + 11, y + 11, 11, 11), -1)
    return c


def plaza_garden(rng, vr):
    c = slabs(rng, vr, 'stone', 4, 16, 16, 0, .1, .12, 0, -1, 0)
    for x in range(0, SW, 16):
        c.put(c.rect(x, 0, 1, SW), 'leaf', 2, UP, 0)
        c.put(c.rect(0, x, SW, 1), 'leaf', 2, UP, 0)
        c.put(c.rect(x, x, 3, 1), 'leaf', 3, UP, 0)
        c.put(c.rect(x + 5, (x + 32) % 64, 2, 2), 'leaf', 3, UP, 0)
    return c


# What each region's surfaces are. Every entry: function(rng for the structure, rng for this variant)
def surfaces():
    s = {}
    lawn = lambda r, v: grass(r, v, 'leaf', 2, 12, flowers=('sand', 5, 1))
    deck = lambda r, v: planks(r, v, 'wood', 3)
    s['old'] = dict(
        road=lambda r, v: asphalt(r, v, 'asphalt', 2, .12, 2, 1, 1),
        street=lambda r, v: cobbles(r, v, 'stone', 1, moss=1),
        sidewalk=lambda r, v: slabs(r, v, 'stone', 4, 16, 16, 8, .15, .2, 1),
        lot=lambda r, v: cobbles(r, v, 'stone', 3, 16, (12, 20), .12, moss=1, odd=.12),
        plaza=plaza_old,
        parking=lambda r, v: asphalt(r, v, 'asphalt', 2, .1, 2, 1, 1),
        water=lambda r, v: water(r, v, 'navy', 1),
        grass=lawn, path=lambda r, v: gravel(r, v, 'sand', 1, 18), wood=deck,
        sand=lambda r, v: sand(r, v, 'sand', 2),
        bridge=lambda r, v: cobbles(r, v, 'stone', 3, 8, (10, 14), .25))
    s['docks'] = dict(
        road=lambda r, v: asphalt(r, v, 'asphalt', 2, .4, 2, 1, 1),
        street=lambda r, v: slabs(r, v, 'concrete', 1, 32, 32, 0, .4, .12, 1, -1, 1),
        sidewalk=lambda r, v: slabs(r, v, 'concrete', 3, 32, 16, 16, .3, .25, 1),
        lot=lambda r, v: slabs(r, v, 'concrete', 2, 32, 32, 0, .35, .2, 1, -1, 2),
        plaza=lambda r, v: slabs(r, v, 'concrete', 3, 16, 16, 0, .1, .3, 0, alt=('teal', 3, .16)),
        parking=lambda r, v: asphalt(r, v, 'asphalt', 3, .3, 2, 1, 1),
        water=lambda r, v: water(r, v, 'cyan', 0, 10),
        grass=lambda r, v: grass(r, v, 'olive', 2, 12), path=lambda r, v: gravel(r, v, 'concrete', 2, 20),
        wood=lambda r, v: planks(r, v, 'wood', 2, gloss=.3),
        sand=lambda r, v: sand(r, v, 'sand', 1),
        bridge=lambda r, v: steel(r, v, 'navy', 2, 32))
    s['frost'] = dict(
        road=lambda r, v: snowed(asphalt(r, v, 'asphalt', 2, .25), v, 1),
        street=lambda r, v: snowed(asphalt(r, v, 'asphalt', 2, .2), v, 2),
        sidewalk=lambda r, v: snowed(slabs(r, v, 'stone', 4, 16, 16, 8, .1, .2, 0), v, 6),
        lot=lambda r, v: snow(r, v, 4, 2, 0, 1),
        plaza=lambda r, v: snowed(cobbles(r, v, 'stone', 3, 8, (8, 12), .2), v, 4),
        parking=lambda r, v: ploughed(r, v),
        water=lambda r, v: water(r, v, 'navy', 1),
        grass=lambda r, v: snow(r, v, 4, 2, 3), path=lambda r, v: snow(r, v, 3, 2, 0, 2),
        ice=ice, wood=lambda r, v: snowed(planks(r, v, 'wood', 3), v, 3),
        sand=lambda r, v: snow(r, v, 4),
        bridge=lambda r, v: snowed(planks(r, v, 'wood', 2, vertical=True), v, 3))
    s['foundry'] = dict(
        road=lambda r, v: asphalt(r, v, 'asphalt', 2, .1),
        street=lambda r, v: slabs(r, v, 'concrete', 1, 32, 32, 0, .1, .3, 2, -1, 2),
        sidewalk=lambda r, v: slabs(r, v, 'concrete', 2, 32, 16, 16, .1, .3, 1),
        lot=lambda r, v: slabs(r, v, 'concrete', 1, 32, 32, 0, .1, .25, 1, -1, 1),
        plaza=lambda r, v: steel(r, v),
        parking=lambda r, v: asphalt(r, v, 'asphalt', 2, .1, 2, 1, 1),
        water=lambda r, v: water(r, v, 'olive', 0),
        grass=lambda r, v: grass(r, v, 'olive', 1, 12), path=lambda r, v: gravel(r, v, 'rust', 1, 22, ('concrete', 2)),
        slag=slag, wood=lambda r, v: planks(r, v, 'wood', 1),
        sand=lambda r, v: gravel(r, v, 'rust', 1, 20),
        bridge=lambda r, v: steel(r, v, 'rust', 2))
    s['neon'] = dict(
        road=lambda r, v: asphalt(r, v, 'ink', 2, .5, 2, 1, 0),
        street=lambda r, v: asphalt(r, v, 'ink', 3, .5, 2, 1, 1),
        sidewalk=lambda r, v: slabs(r, v, 'purple', 2, 16, 16, 0, .4, .12, 0),
        lot=lambda r, v: asphalt(r, v, 'ink', 3, .4, 3, 1, 1),
        plaza=plaza_neon,
        parking=lambda r, v: asphalt(r, v, 'ink', 2, .5, 1, 1, 0),
        water=lambda r, v: water(r, v, 'cyan', 1),
        grass=lambda r, v: grass(r, v, 'teal', 2, 12), path=lambda r, v: slabs(r, v, 'navy', 2, 16, 16, 8, .4),
        wood=deck, sand=lambda r, v: sand(r, v, 'sand', 2),
        bridge=lambda r, v: steel(r, v, 'purple', 2))
    s['beach'] = dict(
        road=lambda r, v: sanded(asphalt(r, v, 'asphalt', 2, 0, 2, 1, 1), v, 1),
        street=lambda r, v: sanded(asphalt(r, v, 'asphalt', 3, 0, 2, 0, 1), v, 1),
        sidewalk=lambda r, v: slabs(r, v, 'sand', 4, 16, 16, 0, .05, 0, 0, alt=('coral', 4, .3)),
        lot=lambda r, v: sand(r, v, 'sand', 3),
        plaza=plaza_beach,
        parking=lambda r, v: sanded(asphalt(r, v, 'stone', 2, 0, 2, 0, 1), v, 2),
        water=lambda r, v: water(r, v, 'cyan', 2),
        grass=lambda r, v: grass(r, v, 'leaf', 3, 12, flowers=('pink', 5, 2)), path=lambda r, v: sand(r, v, 'sand', 2, 5, 3),
        wood=lambda r, v: planks(r, v, 'wood', 4),
        sand=lambda r, v: sand(r, v, 'sand', 4),
        bridge=lambda r, v: planks(r, v, 'wood', 3))
    s['desert'] = dict(
        road=lambda r, v: sanded(asphalt(r, v, 'asphalt', 2, 0, 3, 1, 3), v, 1, 'rust', 2),
        street=lambda r, v: sanded(asphalt(r, v, 'asphalt', 3, 0, 2, 1, 1), v, 2, 'rust', 2),
        sidewalk=lambda r, v: slabs(r, v, 'sand', 2, 16, 16, 8, 0, .25, 2),
        lot=lambda r, v: sand(r, v, 'rust', 3, 7, 2),
        plaza=lambda r, v: slabs(r, v, 'brick', 4, 16, 16, 0, 0, .3, 1),
        parking=lambda r, v: gravel(r, v, 'sand', 1, 18),
        water=lambda r, v: water(r, v, 'cyan', 1),
        grass=lambda r, v: grass(r, v, 'olive', 3, 14), path=lambda r, v: gravel(r, v, 'sand', 2, 18, ('stone', 3)),
        wood=lambda r, v: planks(r, v, 'wood', 3),
        sand=lambda r, v: sand(r, v, 'rust', 4, 10, 1),
        bridge=lambda r, v: planks(r, v, 'wood', 2, vertical=True))
    s['garden'] = dict(
        road=lambda r, v: asphalt(r, v, 'asphalt', 2, .15, 2, 0, 0),
        street=lambda r, v: gravel(r, v, 'sand', 2, 24, patchy=1),
        sidewalk=lambda r, v: slabs(r, v, 'stone', 5, 16, 16, 8, .1, .15, 0),
        lot=lambda r, v: grass(r, v, 'leaf', 3, 10),
        plaza=plaza_garden,
        parking=lambda r, v: gravel(r, v, 'stone', 3, 20),
        water=lambda r, v: water(r, v, 'teal', 1),
        grass=lambda r, v: grass(r, v, 'leaf', 3, 7, stripes=True), path=lambda r, v: gravel(r, v, 'sand', 3, 22, patchy=1),
        wood=deck, sand=lambda r, v: sand(r, v, 'sand', 3),
        bridge=lambda r, v: planks(r, v, 'wood', 4))
    s['downtown'] = dict(
        road=lambda r, v: asphalt(r, v, 'asphalt', 2, .3, 1, 1, 0),
        street=lambda r, v: asphalt(r, v, 'asphalt', 3, .25, 2, 1, 1),
        sidewalk=lambda r, v: slabs(r, v, 'concrete', 4, 32, 16, 16, .3, .2, 0),
        lot=lambda r, v: slabs(r, v, 'concrete', 3, 32, 32, 0, .2, .2, 1),
        plaza=plaza_downtown,
        parking=lambda r, v: asphalt(r, v, 'asphalt', 3, .2, 1, 1, 0),
        water=lambda r, v: water(r, v, 'navy', 1),
        grass=lambda r, v: grass(r, v, 'leaf', 2, 8, stripes=True), path=lambda r, v: slabs(r, v, 'stone', 3, 16, 16, 8, .2),
        wood=deck, sand=lambda r, v: sand(r, v, 'sand', 2),
        bridge=lambda r, v: steel(r, v, 'concrete', 2))
    for reg, d in s.items():
        d.setdefault('ice', ice)
        d.setdefault('slag', slag)
    return s


def stained(c, rng, ramp, i, n=1, gloss=None):
    for _ in range(n):
        blot(c, rng, ramp, i, gloss=gloss)
    return c


def snowed(c, rng, n):
    """Patches of snow lying on something."""
    for _ in range(n):
        x, y, r = rng.uniform(14, SW - 14), rng.uniform(6, SW - 6), rng.uniform(2.5, 5.5)
        m = np.zeros((SW, SW), bool)
        for _ in range(3):
            m |= c.ell(x + rng.uniform(-r, r), y + rng.uniform(-r, r) * .4, r * 1.3, r * .6)
        c.put(m, 'ice', 4, UP, 0, .1)
        low = m & ~np.roll(m, -1, 0)
        c.shade(low, -1)
        c.tilt(low, 0, .45)
        c.tilt(m & ~np.roll(m, 1, 0), 0, -.4)
    return c


def ploughed(rng, vr):
    c = swatch('ice', 3, .2)
    for _ in range(6):
        n = vr.integers(8, 22)
        x, y = vr.uniform(0, SW - n), vr.integers(1, SW - 2)
        c.shade(c.rect(x, y, n, 1), 1)
        c.tilt(c.rect(x, y, n, 1), 0, -.4)
        c.tilt(c.rect(x, y + 1, n, 1), 0, .3)
    blot(c, vr, 'asphalt', 4, (2, 4))
    return c


def sanded(c, rng, n, ramp='sand', i=3):
    for _ in range(n):
        x, y, r = rng.uniform(14, SW - 14), rng.uniform(6, SW - 6), rng.uniform(3, 6)
        m = np.zeros((SW, SW), bool)
        for _ in range(3):
            m |= c.ell(x + rng.uniform(-r, r) * 1.6, y + rng.uniform(-r, r) * .4, r * 1.6, r * .45)
        c.put(m, ramp, i, UP, 0, 0)
        c.shade(m & ~np.roll(m, -1, 0), -1)
        c.tilt(m & ~np.roll(m, -1, 0), 0, .3)
    return c


# --- edges ------------------------------------------------------------------------------------------------------------

N, E, S_, W, NE, SE, SW_, NW = 1, 2, 4, 8, 16, 32, 64, 128


def reduce(mask):
    """Corners only count when both of their sides are clear."""
    if mask & (N | E):
        mask &= ~NE
    if mask & (S_ | E):
        mask &= ~SE
    if mask & (S_ | W):
        mask &= ~SW_
    if mask & (N | W):
        mask &= ~NW
    return mask


MASKS = sorted({reduce(m) for m in range(1, 256)})


def other(mask):
    """48 x 48 picture of the tile and its neighbours: True where the other thing is."""
    a = np.zeros((48, 48), bool)
    cells = {N: (0, 1), E: (1, 2), S_: (2, 1), W: (1, 0), NE: (0, 2), SE: (2, 2), SW_: (2, 0), NW: (0, 0)}
    for b, (y, x) in cells.items():
        if mask & b:
            a[y * 16:y * 16 + 16, x * 16:x * 16 + 16] = True
    for d, p, q in ((NE, N, E), (SE, S_, E), (SW_, S_, W), (NW, N, W)):
        if mask & (p | q):
            y, x = cells[d]
            a[y * 16:y * 16 + 16, x * 16:x * 16 + 16] = True
    return a


_yy, _xx = np.mgrid[0:48, 0:48]


def dist(a):
    """Distance of every pixel to the nearest True one."""
    p = np.argwhere(a)
    if not len(p):
        return np.full((48, 48), 99.)
    d = (_yy[..., None] - p[:, 0]) ** 2 + (_xx[..., None] - p[:, 1]) ** 2
    return np.sqrt(d.min(-1))


_cache = {}


def edge_field(mask, radius=0, lip=0):
    """(top, face, gone, d, nx, ny) for a raised tile whose masked neighbours are lower. Corners rounded by
    radius; lip = rows of upright face seen on south edges."""
    key = (mask, radius, lip)
    if key in _cache:
        return _cache[key]
    low = other(mask)
    high = ~low
    if radius:
        core = dist(low) > radius
        high = dist(core) <= radius if core.any() else high
        high &= ~low
    top = high.copy()
    if lip:
        down = np.roll(high, -lip, 0)
        down[-lip:] = True
        top = high & down
    d = dist(~top)
    gy, gx = np.gradient(d)
    k = np.s_[16:32, 16:32]
    out = (top[k], (high & ~top)[k], (~high)[k], d[k], -gx[k], -gy[k])
    _cache[key] = out
    return out


def tile():
    return Can(T, T, 0, 0)


KERB = {'old': ('stone', 5), 'docks': ('concrete', 4), 'frost': ('ice', 5), 'foundry': ('concrete', 3), 'neon': ('purple', 4),
        'beach': ('sand', 5), 'desert': ('stone', 4), 'garden': ('stone', 5), 'downtown': ('concrete', 5)}
ROADCOL = {}   # region -> {'road': (ramp, i, gloss), 'street': ...}, read off the swatches


def kerb(reg, mask, road, k=0):
    c = tile()
    ramp, i = KERB[reg]
    lip = 3
    top, face, gone, d, gx, gy = edge_field(mask, 7, lip)
    rr, ri, rg = ROADCOL[reg][road]
    strip = top & (d < 3.5)
    c.put(gone, rr, max(0, ri - 1), UP, 0, rg)
    ring = top & (d >= 3.5) & (d < 4.5)
    c.put(ring, ramp, max(0, i - 3), norm(np.stack([-gx * .3, -gy * .3, np.ones_like(gx)], -1)), 0, .1)
    n = norm(np.stack([gx * .28, gy * .28, np.ones_like(gx)], -1))
    c.put(strip, ramp, i, n, 0, .1)
    c.shade(strip & (d < 1.5), 1)
    c.n[strip & (d < 1.5)] = norm(np.stack([gx * .8, gy * .8, np.ones_like(gx)], -1))[strip & (d < 1.5)]
    if reg != 'frost':
        horiz = np.abs(gy) > .8
        vert = np.abs(gx) > .8
        j = strip & ((horiz & (c.X == 7)) | (vert & (c.Y == 7)))
        c.shade(j, -2)
    else:
        for x, y, w in ((2, 5, 6), (10, 9, 5), (5, 12, 4)):
            c.shade(strip & c.rect(x, y, w, 2) & (d > 1.5), -1)
    c.put(face, ramp, i - 2, SOUTH, 0, .1)
    foot = face & ~np.roll(face, -1, 0)
    c.put(foot, ramp, max(0, i - 4), SOUTH, 0)
    return c


def gutter(reg, mask, road, k=0):
    """Dirt and shadow in the angle under the kerb; k 1 adds a drain, 2 leaves."""
    c = tile()
    rr, ri, rg = ROADCOL[reg][road]
    top, _, _, d, _, _ = edge_field(mask, 0, 0)
    c.put(top & (d < 2.5), rr, max(0, ri - 1), UP, 0, rg)
    c.shade(top & (d < 1.5), -1)
    side = {N: (4, 1, 9, 4), S_: (4, 11, 9, 4), W: (1, 4, 4, 9), E: (11, 4, 4, 9)}.get(mask)
    if k == 1 and side:
        x, y, w, h = side
        c.put(c.rect(x, y, w, h), 'ink', 4, UP, 0, .4)
        c.shade(c.rect(x, y, w, 1), 1)
        for q in range(1, max(w, h) - 1, 2):
            c.put(c.rect(x + q, y + 1, 1, h - 2) if w > h else c.rect(x + 1, y + q, w - 2, 1), 'ink', 0, UP, 0)
    if k == 2 and side:
        x, y, w, h = side
        col = {'desert': ('sand', 3), 'frost': ('ice', 4), 'beach': ('sand', 4), 'neon': ('pink', 4), 'foundry': ('rust', 2)}.get(reg, ('gold', 2))
        for q in ((0, 1), (3, 2), (6, 0)):
            a, b = q if w > h else (q[1], q[0])
            c.put(c.rect(x + a, y + b, 2, 1) | c.rect(x + a + 1, y + b + 1, 1, 1), *col, UP, 0)
            c.tilt(c.rect(x + a, y + b, 1, 1), -.3, -.3)
    return c


def creep(mask, col, depth=4, seed=3, rim=-1, gloss=0., bumps=(2.2, 1.4), tufts=None, k=0):
    """Soft ground growing over a hard tile's masked sides, with a lumpy front that meets itself at tile ends."""
    c = tile()
    rng = np.random.default_rng(seed + mask * 7 + k * 101)
    m = np.zeros((T, T), bool)
    a, b, p, q = rng.uniform(.5, 1), rng.uniform(.4, .8), rng.integers(1, 3) * .5, 1
    sg = 1 if rng.random() < .5 else -1
    f = lambda t: depth + np.sin(t / 16 * np.pi) * (sg * bumps[0] * a * np.sin(t / 16 * np.pi * 2 * p + .5) + bumps[1] * b * np.sin(t / 16 * np.pi * 2 * q + 1) * .8)
    if mask & N:
        m |= c.cy < f(c.cx)
    if mask & S_:
        m |= (16 - c.cy) < f(16 - c.cx)
    if mask & W:
        m |= c.cx < f(c.cy)
    if mask & E:
        m |= (16 - c.cx) < f(16 - c.cy)
    for bit, x, y in ((NE, 16, 0), (SE, 16, 16), (SW_, 0, 16), (NW, 0, 0)):
        if mask & bit:
            m |= np.hypot(c.cx - x, c.cy - y) < depth + .3
    for bits, x, y in ((N | E, 16, 0), (S_ | E, 16, 16), (S_ | W, 0, 16), (N | W, 0, 0)):
        if mask & bits == bits:
            m |= np.hypot(c.cx - x, c.cy - y) < depth + 4.5
    ramp, i = col
    c.put(m, ramp, i, UP, 0, gloss)
    front = m & ~(np.roll(m, -1, 0) | (c.Y == 15))
    south = m.copy()
    south[:-1] = m[:-1] & ~m[1:]
    south[-1] = False
    c.shade(south, rim)
    c.tilt(south, 0, .5)
    north = m.copy()
    north[1:] = m[1:] & ~m[:-1]
    north[0] = False
    c.shade(north, 1)
    c.tilt(north, 0, -.45)
    for dx in (1, -1):
        s = m & ~np.roll(m, dx, 1)
        s[:, 0 if dx == 1 else 15] = False
        c.tilt(s, -.45 * dx, 0)
    if tufts:
        for _ in range(tufts):
            ys, xs = np.nonzero(south)
            if len(ys):
                j = rng.integers(len(ys))
                c.put(c.rect(xs[j], ys[j] - 1, 1, 3), ramp, i + 1, (0, .4, 1), 0)
    return c


def quay(reg, mask):
    """Coping stones along the water, on the land side. Iron-edged at the docks."""
    c = tile()
    ramp, i = KERB[reg]
    top, _, gone, d, gx, gy = edge_field(mask, 2, 0)
    strip = top & (d < 6)
    c.put(gone, 'navy', 0, UP, 0, .3)
    c.put(strip, ramp, i, UP, 0, .3)
    c.shade(strip & (d >= 5), -2)
    e = strip & (d < 1.5)
    c.shade(e, 1)
    c.n[e] = norm(np.stack([gx, gy, np.ones_like(gx)], -1))[e]
    horiz = np.abs(gy) > .8
    vert = np.abs(gx) > .8
    c.shade(strip & ((horiz & (c.X == 0)) | (vert & (c.Y == 0))), -2)
    if reg == 'docks':
        m = strip & (d >= 2) & (d < 4.5) & (((c.X + c.Y) // 4) % 2 == 0)
        c.tint(m, 'gold', 2)
        c.tint(strip & (d >= 2) & (d < 4.5) & ~m, 'ink', 3)
    return c


def quay_wall(reg, mask, k=0):
    """On the water tile: the wall you see when the land is to the north, and the dark under it elsewhere."""
    c = tile()
    ramp, i = {'docks': ('teal', 2), 'foundry': ('brick', 2), 'downtown': ('concrete', 2), 'neon': ('purple', 2)}.get(reg, ('stone', 2))
    wr, wi = WATERCOL[reg]
    if mask & N:
        h = 11
        w = c.rect(0, 0, 16, h)
        c.put(w, ramp, i, SOUTH, 0, .1)
        for y, o in ((0, 0), (5, 8)):
            c.shade(c.rect(0, y, 16, 1), -1)
            c.shade(c.rect(o, y, 1, 5), -1)
            c.tilt(c.rect(0, y + 1, 16, 1), 0, -.4)
        c.put(c.rect(0, h - 3, 16, 3), 'leaf', 1, SOUTH, 0, .3)
        c.put(c.rect(2, h - 4, 4, 1) | c.rect(10, h - 4, 3, 1), 'leaf', 1, SOUTH, 0, .3)
        c.put(c.rect(0, h, 16, 1), wr, wi + 2, UP, 0, 2)
        c.put(c.rect(3, h + 1, 6, 1), wr, wi + 1, UP, 0, 2)
        c.put(c.rect(0, h + 1, 3, 1) | c.rect(9, h + 1, 7, 1), wr, max(0, wi - 1), UP, 0, 2)
        if k == 1:      # ladder
            for x in (4, 10):
                c.put(c.rect(x, 0, 2, h + 1), 'rust', 4, (0, 1, .2), 0, .3)
            for y in (1, 4, 7, 10):
                c.put(c.rect(4, y, 8, 1), 'rust', 3, (0, 1, .5), 0, .3)
        if k == 2:      # tyre fender on a rope
            c.put(c.rect(7, 0, 1, 3), 'sand', 3, SOUTH, 0)
            m = c.ell(8, 6.5, 4.6, 4.6)
            c.put(m, 'ink', 2, SOUTH, 0, .1)
            c.shade(m & ~c.ell(8, 7.5, 4.6, 4.6), 2)
            c.put(c.ell(8, 6.5, 1.9, 1.9), ramp, 0, SOUTH, 0)
        if k == 3:      # mooring ring and rust run
            c.put(c.rect(6, 2, 4, 3) & ~c.rect(7, 3, 2, 1), 'rust', 4, SOUTH, 0, .3)
            c.put(c.rect(7, 5, 1, 4) | c.rect(9, 5, 1, 2), 'rust', 2, SOUTH, 0)
    m = np.zeros((T, T), bool)
    if mask & W:
        m |= c.X < 2
    if mask & E:
        m |= c.X > 13
    if mask & S_:
        m |= c.Y > 14
    m &= ~c.on
    c.put(m, wr, max(0, wi - 1), UP, 0, 2)
    return c


def shore(reg, mask, k=0):
    """Beach running into the water: wet sand, then a line of foam."""
    land = {'beach': ('sand', 3), 'desert': ('rust', 2), 'frost': ('ice', 4), 'garden': ('leaf', 2), 'old': ('leaf', 2)}[reg]
    wr, wi = WATERCOL[reg]
    a = creep(mask, (wr, wi + 2 if reg == 'beach' else wi + 1), 8.2, 5, 0, 2, (2.4, 1.6))
    if reg == 'beach':
        foam = creep(mask, ('cyan', 5), 6.2, 5, 0, .2, (2.4, 1.6))
        merge(a, foam)
    merge(a, creep(mask, (land[0], max(0, land[1] - 1)), 4.8, 5, 0, .6, (2.4, 1.6)))
    merge(a, creep(mask, land, 2.4, 5, 0, .1, (1.2, .8)))
    return a


def merge(a, b):
    m = b.on
    for k in ('r', 'i', 'n', 'z', 'glow', 'mains', 'gloss'):
        getattr(a, k)[m] = getattr(b, k)[m]
    return a


def jetty(reg, mask):
    """Water beside a jetty: its shadow and, on the south side, the ends of the planks on posts."""
    c = tile()
    wr, wi = WATERCOL[reg]
    if mask & N:
        c.put(c.rect(0, 0, 16, 9), wr, 0, UP, 0, 2)
        c.put(c.rect(0, 0, 16, 3), 'wood', 2, SOUTH, 0)
        c.shade(c.rect(0, 0, 16, 1), 1)
        for x in (0, 8):
            c.shade(c.rect(x, 0, 1, 3), -2)
        for x in (2,):
            c.put(c.rect(x, 0, 4, 11), 'wood', 2, SOUTH, 0)
            c.put(c.rect(x, 0, 1, 11) | c.rect(x + 3, 0, 1, 11), 'wood', 1, SOUTH, 0)
            c.put(c.rect(x, 9, 4, 2), 'leaf', 1, SOUTH, 0)
            c.put(c.rect(x - 1, 11, 6, 1), wr, wi + 2, UP, 0, 2)
    m = np.zeros((T, T), bool)
    if mask & W:
        m |= c.X < 2
    if mask & E:
        m |= c.X > 13
    if mask & S_:
        m |= c.Y > 14
    c.put(m & ~c.on, wr, 0, UP, 0, 2)
    return c


def slag_wall(mask):
    c = tile()
    top, _, _, d, gx, gy = edge_field(mask, 0, 0)
    c.put(top & (d < 3.5), 'ink', 3, UP, 0, .3)
    c.shade(top & (d < 1.5), 2)
    c.put(top & (d >= 3.5) & (d < 4.5), 'red', 3, UP, 0, 0, (255, 90, 30), False)
    if mask & N:
        c.put(c.rect(0, 0, 16, 6), 'brick', 2, SOUTH, 0, .1)
        c.shade(c.rect(0, 0, 16, 1), 1)
        c.shade(c.rect(0, 3, 16, 1) | c.rect(4, 0, 1, 3) | c.rect(12, 3, 1, 3), -1)
        c.put(c.rect(0, 5, 16, 1), 'red', 3, SOUTH, 0, 0, (255, 90, 30), False)
    return c


# --- rails ------------------------------------------------------------------------------------------------------------

def rail(reg, width, base):
    """A strip of track, width tiles across, running east. Returns a Can 64 long."""
    c = Can(SW, width * 16, 0, 0)
    embedded = reg in ('old', 'neon', 'beach', 'downtown', 'garden')
    src = base
    rep = np.s_[:width * 16, :]
    for k in ('r', 'i', 'n', 'gloss'):
        a = getattr(src, k)
        a = np.concatenate([a, a], 0) if width * 16 > 64 else a
        getattr(c, k)[:] = a[rep]
    tracks = [width * 8] if width < 4 else [width * 4, width * 12]
    for cy in tracks:
        g = 5 if width == 1 else 8
        if not embedded:
            for x in range(1, SW, 8):
                m = c.rect(x, cy - g - 4, 5, g * 2 + 8)
                c.put(m, 'wood', 1 if reg != 'desert' else 2, UP, 0)
                c.shade(c.rect(x, cy - g - 4, 1, g * 2 + 8), 1)
                c.tilt(c.rect(x, cy - g - 4, 1, g * 2 + 8), -.4, 0)
                c.tilt(c.rect(x + 4, cy - g - 4, 1, g * 2 + 8), .4, 0)
        for y in (cy - g, cy + g - 1):
            if embedded:
                c.put(c.rect(0, y - 1, SW, 4), 'ink', 2, UP, 0, .1)
                c.put(c.rect(0, y, SW, 2), 'concrete', 4, UP, 0, .6)
                c.put(c.rect(0, y + 1, SW, 1), 'concrete', 3, (0, .4, 1), 0, .6)
            else:
                c.put(c.rect(0, y + 2, SW, 1), 'ink', 1, UP, 0)
                c.put(c.rect(0, y - 1, SW, 1), 'rust', 3, (0, -.6, 1), 0, .2)
                c.put(c.rect(0, y, SW, 1), 'concrete', 5, UP, 0, .7)
                c.put(c.rect(0, y + 1, SW, 1), 'rust', 2, (0, .8, .6), 0, .2)
    return c


def turned(c):
    """The same picture with x and y swapped."""
    o = Can(c.h, c.w, 0, 0)
    for k in ('r', 'i', 'gloss', 'z', 'mains'):
        getattr(o, k)[:] = getattr(c, k).T
    o.n = np.transpose(c.n, (1, 0, 2))[..., [1, 0, 2]].copy()
    o.glow = np.transpose(c.glow, (1, 0, 2)).copy()
    return o


# --- road paint --------------------------------------------------------------------------------------------------------

PAINT = {'old': ('stone', 5), 'docks': ('concrete', 5), 'frost': ('stone', 5), 'foundry': ('gold', 2), 'neon': ('ink', 7),
         'beach': ('stone', 6), 'desert': ('sand', 4), 'garden': ('stone', 6), 'downtown': ('concrete', 6)}


def mark(reg, code, k=0):
    c = tile()
    ramp, i = PAINT[reg]
    road = ROADCOL[reg]['road']
    p = lambda m, r=ramp, q=i: c.put(m, r, q, UP, 0, .15)
    x = c.rect
    if code == 1:
        p(x(3, 7, 10, 2))
    elif code == 2:
        p(x(7, 3, 2, 10))
    elif code == 3:
        p(x(3, 0, 10, 1))
    elif code == 4:
        p(x(15, 3, 1, 10))
    elif code == 5:
        p(x(3, 15, 10, 1))
    elif code == 6:
        p(x(0, 3, 1, 10))
    elif code == 7:
        p(x(0, 1, 16, 1))
    elif code == 8:
        p(x(14, 0, 1, 16))
    elif code == 9:
        p(x(0, 14, 16, 1))
    elif code == 10:
        p(x(1, 0, 1, 16))
    elif 11 <= code <= 14:
        side = code - 11
        gm = [N, E, S_, W][side]
        merge(c, gutter(reg, gm, 'road'))
        p([x(0, 4, 16, 1), x(11, 0, 1, 16), x(0, 11, 16, 1), x(4, 0, 1, 16)][side])
        c.shade([x(0, 4, 16, 1), x(11, 0, 1, 16), x(0, 11, 16, 1), x(4, 0, 1, 16)][side], -1)
    elif code == 15:
        p(x(0, 1, 16, 5) | x(0, 9, 16, 5))
    elif code == 16:
        p(x(1, 0, 5, 16) | x(9, 0, 5, 16))
    elif 17 <= code <= 20:
        p([x(0, 1, 16, 4), x(11, 0, 4, 16), x(0, 11, 16, 4), x(1, 0, 4, 16)][code - 17])
    elif 21 <= code <= 24:
        m = x(7, 6, 3, 10) | c.poly([(8, 0), (3, 6), (13, 6)])
        m = np.rot90(m, -(code - 21))
        p(m)
    elif 25 <= code <= 32:
        s = [N, E, S_, W, N | E, S_ | E, S_ | W, N | W][code - 25]
        m = np.zeros((T, T), bool)
        if s & N:
            m |= c.Y < 1
        if s & E:
            m |= c.X > 14
        if s & S_:
            m |= c.Y > 14
        if s & W:
            m |= c.X < 1
        p(m)
    elif code == 33:
        p(((c.X + c.Y) % 16 < 3), 'gold', 2)
    # wear: a few bites out of the paint, different per copy
    rng = np.random.default_rng(code * 31 + k)
    keep = c.on.copy()
    worn = 0 if k == 0 else 2
    if reg == 'desert':
        worn += 2
    for _ in range(worn):
        bx, by = rng.integers(0, 14), rng.integers(0, 14)
        m = (x(bx, by, 3, 2) | x(bx + 1, by + 1, 3, 1))
        keep &= ~m
    if code < 11 or code > 14:
        c.r[~keep] = -1
    # a hair of thickness so headlights catch the paint
    on = c.on
    if code != 33 and code > 14:
        up = on & ~np.roll(on, 1, 0)
        c.tilt(up & (c.Y > 0), 0, -.15)
    del road
    return c


# --- decals -----------------------------------------------------------------------------------------------------------

def d_manhole(reg):
    c = tile()
    m = c.ell(8, 8, 6.6, 6.6)
    c.put(m, 'ink', 3, UP, 0, .5)
    c.shade(m & ~c.ell(8, 8, 5.4, 5.4), -2)
    in_ = c.ell(8, 8, 4.8, 4.8)
    c.put(in_, 'ink', 4, UP, 0, .5)
    for y in (4, 7, 10):
        for x in (4, 7, 10):
            q = c.rect(x, y, 2, 2) & in_
            c.shade(q, 1)
            c.tilt(c.rect(x, y, 2, 1) & in_, 0, -.4)
            c.tilt(c.rect(x, y + 1, 2, 1) & in_, 0, .4)
    return c


def d_grate(reg):
    c = tile()
    c.put(c.rect(1, 4, 14, 8), 'ink', 4, UP, 0, .4)
    c.seam(c.rect(1, 4, 14, 8), 1)
    for x in range(3, 13, 3):
        c.put(c.rect(x, 5, 2, 6), 'ink', 0, UP, 0)
    return c


def d_leaves(reg, v=0):
    c = tile()
    rng = np.random.default_rng(40 + v)
    cols = {'garden': [('leaf', 4), ('leaf', 5)], 'desert': [('olive', 3), ('sand', 4)], 'neon': [('pink', 4), ('cyan', 4)],
            'downtown': [('gold', 2), ('concrete', 5)], 'beach': [('pink', 5), ('sand', 5)], 'frost': [('ice', 5), ('ice', 6)],
            'foundry': [('rust', 2), ('concrete', 3)], 'docks': [('concrete', 5), ('gold', 1)]}.get(reg, [('gold', 2), ('rust', 3)])
    for q in range(4 if v else 3):
        x, y = int(rng.integers(1, 12)), int(rng.integers(1, 12))
        r, i = cols[q % 2]
        c.put(c.rect(x, y, 3, 1) | c.rect(x + 1, y + 1, 2, 1), r, i, (-.2, -.2, 1), 0)
        c.put(c.rect(x + 1, y + 1, 1, 1), r, i - 1, (.2, .3, 1), 0)
    return c


def puddle(reg, size, seed):
    n = 16 * size
    c = Can(n, n, 0, 0)
    rng = np.random.default_rng(seed)
    m = np.zeros((n, n), bool)
    r = n * .22
    for _ in range(5):
        m |= c.ell(n / 2 + rng.uniform(-r, r), n / 2 + rng.uniform(-r, r) * .8, r * rng.uniform(.7, 1.1), r * rng.uniform(.45, .7))
    ramp, i = {'neon': ('navy', 1), 'foundry': ('ink', 1), 'old': ('navy', 1), 'docks': ('cyan', 0), 'garden': ('teal', 1)}.get(reg, ('navy', 1))
    c.put(m, ramp, i, UP, 0, .9)
    far = m & ~np.roll(m, 1, 0)
    c.put(far, ramp, i + 1, (0, .3, 1), 0, .5)
    if size > 1:
        x, y = n / 2 - 4, n / 2
        c.put(c.rect(x, y, 7, 1) & m, ramp, i + 2, UP, 0, .9)
        c.put(c.rect(x + 5, y + 2, 4, 1) & m, ramp, i + 1, UP, 0, .9)
    return c


def d_tyre(reg, vertical):
    c = tile()
    rr, ri, rg = ROADCOL[reg]['road']
    m = c.rect(0, 3, 16, 2) | c.rect(0, 11, 16, 2)
    c.put(m, rr, max(0, ri - 1), UP, 0, rg + .1)
    return turned(c) if vertical else c


def d_crack(reg, v, col):
    c = tile()
    rng = np.random.default_rng(70 + v)
    x, y, a = 3 + v * 3, 1, 1.2 + v * .3
    pts = [(x, y)]
    for _ in range(4):
        a += rng.uniform(-.7, .7)
        x, y = np.clip(x + np.cos(a) * 4, 1, 14), np.clip(y + abs(np.sin(a)) * 4, 1, 14)
        pts.append((x, y))
    m = c.line(pts) | c.line([pts[2], (np.clip(pts[2][0] + 5, 0, 14), pts[2][1] + 2)])
    c.put(m, col[0], max(0, col[1] - 2), (0, .4, 1), 0)
    return c


def blob(w, h, seed, fat=.8):
    """One lumpy patch that fills most of w x h pixels."""
    c = Can(w, h, 0, 0)
    rng = np.random.default_rng(seed)
    m = np.zeros((h, w), bool)
    for _ in range(6):
        rx, ry = w * rng.uniform(.18, .3), h * rng.uniform(.16, .3)
        m |= c.ell(rng.uniform(rx + 1, w - rx - 1), rng.uniform(ry + 1, h - ry - 1), rx, ry * fat)
    m |= c.ell(w / 2, h / 2, w * .3, h * .22)
    return c, m


def spots(reg, name, base):
    """Quiet variety for a plain surface, scattered by the game so nothing lines up: {suffix: Can}."""
    out = {}
    ramp, i, gloss = base
    kind = LOOSE.get((reg, name))
    if kind is None:
        return out
    for v, (w, h) in enumerate(((48, 32), (32, 16), (32, 32), (16, 16))):
        c, m = blob(w, h, 300 + v * 7 + len(name))
        rng = np.random.default_rng(v + 5)
        if kind == 'asphalt':
            if v in (0, 1):
                c.put(m, ramp, i + 1, UP, 0, gloss)
            else:
                m = c.rrect(1, 2, w - 3, h - 5, 1)
                c.put(m, ramp, max(1, i - 1), UP, 0, gloss)
                c.seam(m, -1)
                for _ in range(w // 8):
                    c.shade(c.rect(rng.integers(3, w - 5), rng.integers(4, h - 5), 2, 1), 1)
        elif kind == 'grass':
            c.put(m, ramp, i + (1 if v % 2 else -1), UP, 0)
            for _ in range(w * h // 90):
                x, y = rng.integers(1, w - 4), rng.integers(1, h - 4)
                q = c.rect(x, y, 1, 2) | c.rect(x + 2, y, 1, 2) | c.rect(x + 1, y + 1, 1, 1)
                c.put(q & m, ramp, i + (2 if v % 2 else 0), (0, -.3, 1), 0)
            low = m & ~np.roll(m, -1, 0)
            c.shade(low, -1)
            if v == 3:
                for x, y in ((3, 4), (9, 3), (6, 9), (12, 9)):
                    f = ('pink', 5) if reg in ('beach', 'neon') else ('sand', 5) if reg != 'garden' else ('purple', 5)
                    c.put(c.rect(x, y, 2, 2), *f, UP, 0)
                    c.put(c.rect(x, y + 2, 2, 1), ramp, max(0, i - 1), UP, 0)
        elif kind == 'sand':
            c.put(m, ramp, i + 1, UP, 0)
            up = m & ~np.roll(m, 1, 0)
            low = m & ~np.roll(m, -1, 0)
            c.tilt(up, 0, -.35)
            c.put(low, ramp, i - 1, (0, .4, 1), 0)
        elif kind == 'snow':
            c.put(m, 'ice', i + 1, UP, 0, .1)
            c.tilt(m & ~np.roll(m, 1, 0), 0, -.4)
            c.put(m & ~np.roll(m, -1, 0), 'ice', i - 1, (0, .5, 1), 0)
        elif kind == 'water':
            c.put(m, ramp, max(0, i - 1) if i else 1, UP, 0, 2)
        out[f'{name}_spot{v}'] = c
    return out


def stain(reg, v):
    """Oil or rust on a yard."""
    w, h = ((32, 16), (16, 16), (32, 32))[v]
    c, m = blob(w, h, 900 + v)
    if reg == 'docks' or v == 1:
        c.put(m, 'rust', 1, UP, 0, .1)
        ring = m & ~(np.roll(m, 2, 0) & np.roll(m, -2, 0) & np.roll(m, 2, 1) & np.roll(m, -2, 1))
        c.put(ring, 'rust', 2, UP, 0, .1)
    else:
        c.put(m, 'ink', 1, UP, 0, .85)
        c.put(m & ~np.roll(m, 1, 0), 'ink', 2, (0, -.3, 1), 0, .6)
        c.put(c.rect(w // 2 - 3, h // 2, 5, 1) & m, 'purple', 3, UP, 0, .85)
        c.put(c.rect(w // 2 - 1, h // 2 + 1, 5, 1) & m, 'teal', 3, UP, 0, .85)
    return c


LOOSE = {}
for _r in ('old', 'docks', 'foundry', 'neon', 'beach', 'desert', 'garden', 'downtown', 'frost'):
    LOOSE[_r, 'road'] = 'asphalt'
    LOOSE[_r, 'grass'] = 'grass' if _r != 'frost' else 'snow'
    LOOSE[_r, 'sand'] = 'sand' if _r != 'frost' else 'snow'
    LOOSE[_r, 'path'] = 'sand'
    if _r not in ('frost', 'garden', 'desert'):
        LOOSE[_r, 'parking'] = 'asphalt'
LOOSE.update({('neon', 'street'): 'asphalt', ('downtown', 'street'): 'asphalt', ('beach', 'street'): 'asphalt', ('desert', 'street'): 'sand', ('garden', 'street'): 'sand',
              ('neon', 'lot'): 'asphalt', ('frost', 'lot'): 'snow', ('beach', 'lot'): 'sand', ('desert', 'lot'): 'sand', ('garden', 'lot'): 'grass',
              ('frost', 'path'): 'snow', ('garden', 'grass'): None, ('downtown', 'grass'): None, ('neon', 'path'): None, ('downtown', 'path'): None})


def paint_text(c, x, y, s, ramp, i, scale=1):
    c.text(x, y, s, ramp, i, UP, None, True, FONT3, 1, scale)


def d_painted(reg):
    """Bigger painted things, one per region: {name: Can}, cut into tiles by the caller."""
    out = {}
    if reg == 'old':        # hopscotch
        c = Can(16, 64, 0, 0)
        for k, (x, w) in enumerate(((5, 7), (1, 14), (5, 7), (1, 14), (5, 7), (5, 7))):
            y = 3 + k * 10
            m = c.rect(x, y, w, 10)
            c.put(m & ~c.rect(x + 1, y + 1, w - 2, 8), 'coral' if k % 2 else 'sand', 5, UP, 0)
            if w > 8:
                c.put(c.rect(8, y, 1, 10), 'coral', 5, UP, 0)
            else:
                paint_text(c, x + 2, y + 3, '1?3?56'[k], 'sand', 5)
        out['hopscotch'] = c
    if reg == 'docks':
        for n in ('4', '7', '9'):
            c = Can(32, 32, 0, 0)
            paint_text(c, 8, 2, n, 'gold', 2, 5)
            c.r[c.rect(9, 11, 5, 2) | c.rect(17, 20, 6, 2)] = -1
            out['bay' + n] = c
    if reg in ('docks', 'foundry'):
        c = Can(64, 16, 0, 0)
        m = c.rect(0, 5, 64, 7)
        c.put(m, 'gold', 2, UP, 0)
        c.put(m & (((c.X + c.Y) // 5) % 2 == 0), 'ink', 2, UP, 0)
        c.r[c.rect(12, 5, 4, 2) | c.rect(40, 9, 7, 3)] = -1
        out['hazard'] = c
    if reg == 'neon':       # a carpet rolled out to nowhere, stars and a gold hem
        c = Can(32, 64, 0, 0)
        c.put(c.rect(2, 0, 28, 64), 'red', 2, UP, 0)
        for x in (4, 27):
            c.put(c.rect(x, 0, 1, 64), 'gold', 3, UP, 0, .2)
        for y in range(8, 64, 16):
            d = np.abs(c.cx - 16) + np.abs(c.cy - y) < 6
            c.put(d, 'red', 3, UP, 0)
            c.put(np.abs(c.cx - 16) + np.abs(c.cy - y) < 2.6, 'gold', 3, UP, 0)
        out['carpet'] = c
    if reg == 'downtown':
        c = Can(64, 16, 0, 0)
        paint_text(c, 3, 3, 'VOSS', 'concrete', 6, 2)
        paint_text(c, 38, 3, 'ONLY', 'concrete', 6, 2)
        out['vossonly'] = c
    if reg == 'beach':      # a bicycle lane sun
        c = Can(32, 32, 0, 0)
        m = c.ell(16, 16, 7, 7)
        c.put(m & ~c.ell(16, 16, 5, 5), 'coral', 4, UP, 0)
        for k in range(8):
            a = k * np.pi / 4
            c.put(c.line([(16 + np.cos(a) * 9, 16 + np.sin(a) * 9), (16 + np.cos(a) * 13, 16 + np.sin(a) * 13)], 2), 'coral', 4, UP, 0)
        out['sun'] = c
    if reg == 'garden':     # a compass rose of white pebbles
        c = Can(32, 32, 0, 0)
        c.put(c.ell(16, 16, 13, 13) & ~c.ell(16, 16, 11.4, 11.4), 'stone', 5, UP, 0)
        c.put(c.poly([(16, 4), (18, 14), (28, 16), (18, 18), (16, 28), (14, 18), (4, 16), (14, 14)]), 'teal', 4, UP, 0)
        c.put(c.ell(16, 16, 2.5, 2.5), 'stone', 6, UP, 0)
        out['rose'] = c
    if reg == 'desert':     # route shield
        c = Can(32, 32, 0, 0)
        m = c.poly([(6, 4), (16, 7), (26, 4), (28, 16), (16, 28), (4, 16)])
        c.put(m, 'sand', 4, UP, 0)
        c.r[c.poly([(8, 7), (16, 9), (24, 7), (25, 16), (16, 25), (7, 16)])] = -1
        paint_text(c, 9, 11, '66', 'sand', 4, 2)
        c.r[c.rect(20, 2, 4, 4) | c.rect(8, 20, 5, 3)] = -1
        out['route'] = c
    if reg == 'frost':      # sledge tracks
        c = Can(64, 16, 0, 0)
        for y in (4, 11):
            m = c.rect(0, y, 64, 2)
            c.put(m, 'ice', 3, (0, .3, 1), 0, .3)
            c.put(c.rect(0, y + 2, 64, 1), 'ice', 5, (0, -.3, 1), 0)
        out['sledge'] = c
    return out


# --- put it all together -----------------------------------------------------------------------------------------------

WATERCOL = {'old': ('navy', 1), 'docks': ('cyan', 0), 'frost': ('navy', 1), 'foundry': ('olive', 0), 'neon': ('cyan', 1),
            'beach': ('cyan', 2), 'desert': ('cyan', 1), 'garden': ('teal', 1), 'downtown': ('navy', 1)}
SOFT = {     # surfaces that creep over their neighbours, and their colour at the edge
    'old': {'grass': ('leaf', 2), 'path': ('sand', 1), 'sand': ('sand', 2)},
    'docks': {'grass': ('olive', 2), 'path': ('concrete', 2), 'sand': ('sand', 1)},
    'frost': {'grass': ('ice', 4), 'lot': ('ice', 4), 'path': ('ice', 3), 'sand': ('ice', 4)},
    'foundry': {'grass': ('olive', 1), 'path': ('rust', 1), 'sand': ('rust', 1)},
    'neon': {'grass': ('teal', 2), 'sand': ('sand', 2)},
    'beach': {'grass': ('leaf', 3), 'lot': ('sand', 3), 'sand': ('sand', 4), 'path': ('sand', 2)},
    'desert': {'grass': ('olive', 3), 'lot': ('rust', 3), 'sand': ('rust', 4), 'path': ('sand', 2)},
    'garden': {'grass': ('leaf', 3), 'lot': ('leaf', 3), 'path': ('sand', 3), 'sand': ('sand', 3)},
    'downtown': {'grass': ('leaf', 2), 'sand': ('sand', 2)},
}
SHORE = ('beach', 'desert', 'frost', 'garden')


def cut(c, x, y, w=T, h=T):
    s = Sprite(w, h, 0, 0)
    k = np.s_[y:y + h, x:x + w]
    s.color = c.color()[k]
    s.normal, s.z, s.glow, s.mains, s.gloss = c.n[k].copy(), c.z[k].copy(), c.glow[k].copy(), c.mains[k].copy(), c.gloss[k].copy()
    return s


def build(only=None):
    out = {}

    def add(name, c):
        out[name] = cut(c, 0, 0)

    def chop(name, c):
        for y in range(c.h // T):
            for x in range(c.w // T):
                s = cut(c, x * T, y * T)
                if (s.color[..., 3] > 0).any():
                    out[f'{name}_{x}{y}'] = s

    for ri, (reg, table) in enumerate(surfaces().items()):
        if only and reg not in only:
            continue
        sw = {}
        for si, (name, fn) in enumerate(table.items()):
            for v in range(VARIANTS):
                c = fn(np.random.default_rng(ri * 100 + si), np.random.default_rng(ri * 1000 + si * 10 + v))
                sw.setdefault(name, c)
                chop(f'{reg}_{name}_{v}', c)
        ROADCOL[reg] = {}
        for name, c in sw.items():
            k, n = np.unique(c.r.astype(int) * 100 + c.i, return_counts=True)
            k = int(k[n.argmax()])
            ROADCOL[reg][name] = (NAMES[k // 100], k % 100, float(np.median(c.gloss)))
        for name in sw:
            for suffix, c in spots(reg, name, ROADCOL[reg][name]).items():
                chop(f'{reg}_d_{suffix}', c)
        bed = sw['street'] if reg in ('old', 'garden') else sw['road'] if reg in ('neon', 'downtown', 'beach') else \
            gravel(np.random.default_rng(ri), np.random.default_rng(5), {'frost': 'ice', 'desert': 'rust'}.get(reg, 'ink'),
                   {'frost': 3, 'desert': 1}.get(reg, 3), 60, ('stone', 2 if reg != 'frost' else 4))
        for w in (1, 2, 3, 4):
            c = rail(reg, w, bed)
            for n in range(w):
                for k in range(4):
                    out[f'{reg}_rail_h{w}_{n}_{k}'] = cut(c, k * T, n * T)
                    out[f'{reg}_rail_v{w}_{n}_{k}'] = cut(turned(c), n * T, k * T)
        for mask in MASKS:
            for road in ('road', 'street'):
                add(f'{reg}_kerb_{road}_{mask}', kerb(reg, mask, road))
                add(f'{reg}_gutter_{road}_{mask}', gutter(reg, mask, road))
                if mask in (N, E, S_, W):
                    add(f'{reg}_gutter_{road}_{mask}_1', gutter(reg, mask, road, 1))
                    add(f'{reg}_gutter_{road}_{mask}_2', gutter(reg, mask, road, 2))
                rr, rn, rg = ROADCOL[reg][road]
                for k in range(3 if mask in (N, E, S_, W) else 1):
                    add(f'{reg}_{road}_edge_{mask}' + (f'_{k}' if k else ''), creep(mask, (rr, rn), 2.6, 11, 0, rg, (1.6, 1.4), None, k))
            for name, col in SOFT[reg].items():
                leafy = col[0] in ('leaf', 'olive', 'teal')
                for k in range(3 if mask in (N, E, S_, W) else 1):
                    add(f'{reg}_{name}_edge_{mask}' + (f'_{k}' if k else ''), creep(mask, col, 4 if not leafy else 3, 3, -1, 0, (2.2, 1.4), 2 if leafy else None, k))
            if reg in SHORE:
                add(f'{reg}_shore_{mask}', shore(reg, mask))
            add(f'{reg}_quay_{mask}', quay(reg, mask))
            add(f'{reg}_wall_{mask}', quay_wall(reg, mask))
            add(f'{reg}_jetty_{mask}', jetty(reg, mask))
            if reg == 'foundry':
                add(f'{reg}_slagwall_{mask}', slag_wall(mask))
        for k in (1, 2, 3):
            add(f'{reg}_wall_1_{k}', quay_wall(reg, N, k))
        for code in range(1, 34):
            for k in (0, 1, 2):
                add(f'{reg}_mark_{code}_{k}', mark(reg, code, k))
        add(f'{reg}_d_manhole', d_manhole(reg))
        add(f'{reg}_d_grate', d_grate(reg))
        for v in range(3):
            add(f'{reg}_d_leaves{v}', d_leaves(reg, v))
            add(f'{reg}_d_puddle{v}', puddle(reg, 1, 11 + v))
            chop(f'{reg}_d_pool{v}', puddle(reg, 2, 21 + v))
            add(f'{reg}_d_crack{v}', d_crack(reg, v, ROADCOL[reg]['road']))
        if reg in ('docks', 'foundry'):
            for v in range(3):
                chop(f'{reg}_d_stain{v}', stain(reg, v))
        add(f'{reg}_d_tyreh', d_tyre(reg, False))
        add(f'{reg}_d_tyrev', d_tyre(reg, True))
        for name, c in d_painted(reg).items():
            chop(f'{reg}_d_{name}', c)
    return out


if __name__ == '__main__':
    tiles = build()
    save_atlas('ground', tiles, width=2048)
    print(len(tiles), 'tiles')

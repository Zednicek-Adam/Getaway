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


def flat(ramp, i, pattern=None, alt=None, gloss=0.):
    """One flat colour and at most one quiet pattern on it. What stands on the ground is the picture, the ground is not."""
    def draw(rng, vr):
        c = swatch(ramp, i, gloss)
        r, k = alt or (ramp, i - 1)
        put = lambda m, dy=0: c.put(m, r, k, UP, 0)
        if pattern == 'slabs':          # joints, every other row shifted
            put((c.Y % 16 == 0) | (((c.X + 8 * ((c.Y // 16) % 2)) % 16 == 0)))
        elif pattern == 'big':
            put((c.Y % 32 == 0) | (c.X % 32 == 0))
        elif pattern == 'check':
            put((c.X // 16 + c.Y // 16) % 2 == 0)
        elif pattern == 'small':
            put((c.X // 8 + c.Y // 8) % 2 == 0)
        elif pattern == 'mown':
            put((c.X // 16) % 2 == 0)
        elif pattern == 'planks':
            put((c.Y % 8 == 0) | ((c.X == 20) & (c.Y // 8 % 2 == 0)) | ((c.X == 52) & (c.Y // 8 % 2 == 1)))
        elif pattern == 'posts':
            put((c.X % 8 == 0) | ((c.Y == 20) & (c.X // 8 % 2 == 0)) | ((c.Y == 52) & (c.X // 8 % 2 == 1)))
        elif pattern == 'plate':
            put((c.X % 32 == 0) | (c.Y % 32 == 0))
            put(((c.X % 32 == 3) | (c.X % 32 == 29)) & ((c.Y % 32 == 3) | (c.Y % 32 == 29)))
        elif pattern == 'waves':
            put((c.Y + np.round(np.sin(c.X / 32 * np.pi) * 4)) % 32 < 14)
        elif pattern == 'tufts':        # a few little v's, never two close together
            for q in range(5):
                x, y = (q * 27 + vr.integers(9)) % 58 + 2, q * 12 + vr.integers(7) + 2
                put(c.rect(x, y, 1, 2) | c.rect(x + 3, y, 1, 2) | c.rect(x + 1, y + 2, 2, 1))
        elif pattern == 'dots':
            for q in range(5):
                put(c.rect((q * 23 + vr.integers(11)) % 60 + 1, q * 12 + vr.integers(8) + 1, 2, 1))
        return c
    return draw


def bevel(c, x, y, w, h, t=.28):
    """Round the edge of one stone so a passing light picks it out."""
    c.tilt(c.rect(x, y, w, 1), 0, -t)
    c.tilt(c.rect(x, y + h - 1, w, 1), 0, t)
    c.tilt(c.rect(x, y, 1, h), -t, 0)
    c.tilt(c.rect(x + w - 1, y, 1, h), t, 0)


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


# What each region's ground is made of. Roads are nearly black everywhere, so the streets read as one dark maze;
# pavements are pale; what lies inside a block is the region's own colour.
def surfaces():
    deck = flat('wood', 3, 'planks')
    s = {
        'old': dict(road=flat('ink', 2), street=flat('ink', 2), sidewalk=flat('stone', 5, 'slabs', ('stone', 4)), lot=flat('stone', 4, 'big'),
                    plaza=flat('stone', 4, 'check', ('stone', 3)), parking=flat('ink', 3), water=flat('navy', 2, gloss=2), grass=flat('leaf', 3, 'tufts', ('leaf', 4)),
                    path=flat('sand', 2, 'dots'), sand=flat('sand', 2, 'dots'), bridge=flat('stone', 3, 'slabs')),
        'docks': dict(road=flat('ink', 2), street=flat('ink', 2), sidewalk=flat('concrete', 4, 'big', ('concrete', 3)), lot=flat('concrete', 3, 'big'),
                      plaza=flat('concrete', 3, 'check', ('teal', 3)), parking=flat('ink', 3), water=flat('cyan', 1, gloss=2), grass=flat('olive', 3, 'tufts', ('olive', 4)),
                      path=flat('concrete', 2, 'dots'), sand=flat('sand', 1, 'dots'), wood=flat('wood', 2, 'planks'), bridge=flat('navy', 2, 'plate')),
        'frost': dict(road=flat('navy', 1), street=flat('navy', 1), sidewalk=flat('ice', 4, 'slabs', ('ice', 3)), lot=flat('ice', 5),
                      plaza=flat('ice', 4, 'check', ('ice', 3)), parking=flat('navy', 2), water=flat('navy', 3, gloss=2), grass=flat('ice', 5, 'dots', ('ice', 4)),
                      path=flat('ice', 3), sand=flat('ice', 5), wood=deck, ice=flat('ice', 3, 'dots', ('ice', 5)), bridge=flat('wood', 2, 'posts')),
        'foundry': dict(road=flat('ink', 1), street=flat('ink', 1), sidewalk=flat('concrete', 4, 'big', ('concrete', 3)), lot=flat('stone', 3, 'big'),
                        plaza=flat('rust', 2, 'plate', ('rust', 1)), parking=flat('stone', 1), water=flat('olive', 0, gloss=2), grass=flat('olive', 1, 'tufts', ('olive', 2)),
                        path=flat('rust', 1, 'dots'), sand=flat('rust', 1, 'dots'), wood=flat('wood', 1, 'planks'), bridge=flat('rust', 2, 'plate')),
        'neon': dict(road=flat('ink', 1), street=flat('ink', 1), sidewalk=flat('purple', 3, 'slabs', ('purple', 2)), lot=flat('purple', 1, 'big', ('purple', 2)),
                     plaza=flat('purple', 2, 'check', ('pink', 1)), parking=flat('ink', 2), water=flat('cyan', 2, gloss=2), grass=flat('teal', 2, 'tufts', ('teal', 3)),
                     path=flat('navy', 2, 'slabs'), sand=flat('sand', 2, 'dots'), wood=deck, bridge=flat('purple', 2, 'plate')),
        'beach': dict(road=flat('navy', 1), street=flat('navy', 1), sidewalk=flat('sand', 5, 'slabs', ('sand', 4)), lot=flat('sand', 4, 'dots', ('sand', 3)),
                      plaza=flat('sand', 5, 'waves', ('coral', 4)), parking=flat('navy', 2), water=flat('cyan', 3, gloss=2), grass=flat('leaf', 4, 'tufts', ('leaf', 5)),
                      path=flat('sand', 3, 'dots'), sand=flat('sand', 5, 'dots', ('sand', 4)), wood=flat('wood', 4, 'planks'), bridge=flat('wood', 3, 'planks')),
        'desert': dict(road=flat('ink', 1), street=flat('ink', 1), sidewalk=flat('sand', 3, 'slabs', ('sand', 2)), lot=flat('rust', 4, 'dots', ('rust', 3)),
                       plaza=flat('brick', 4, 'check', ('brick', 3)), parking=flat('stone', 1), water=flat('cyan', 2, gloss=2), grass=flat('olive', 4, 'tufts', ('olive', 2)),
                       path=flat('sand', 2, 'dots'), sand=flat('rust', 5, 'dots', ('rust', 4)), wood=deck, bridge=flat('wood', 2, 'posts')),
        'garden': dict(road=flat('ink', 2), street=flat('ink', 2), sidewalk=flat('stone', 5, 'slabs', ('stone', 4)), lot=flat('leaf', 3, 'tufts', ('leaf', 4)),
                       plaza=flat('stone', 5, 'check', ('leaf', 4)), parking=flat('ink', 3), water=flat('teal', 2, gloss=2), grass=flat('leaf', 4, 'mown', ('leaf', 3)),
                       path=flat('sand', 4, 'dots'), sand=flat('sand', 4, 'dots'), wood=deck, bridge=flat('wood', 4, 'planks')),
        'downtown': dict(road=flat('ink', 1), street=flat('ink', 2), sidewalk=flat('concrete', 4, 'big', ('concrete', 3)), lot=flat('concrete', 2, 'big'),
                         plaza=flat('navy', 3, 'check', ('navy', 2)), parking=flat('ink', 2), water=flat('navy', 2, gloss=2), grass=flat('leaf', 3, 'mown', ('leaf', 2)),
                         path=flat('stone', 3, 'slabs'), sand=flat('sand', 2, 'dots'), wood=deck, bridge=flat('concrete', 2, 'plate')),
    }
    for d in s.values():
        d.setdefault('wood', deck)
        d.setdefault('ice', flat('ice', 3, 'dots', ('ice', 5)))
        d['slag'] = slag
    return s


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

WATERCOL = {'old': ('navy', 2), 'docks': ('cyan', 1), 'frost': ('navy', 3), 'foundry': ('olive', 0), 'neon': ('cyan', 2),
            'beach': ('cyan', 3), 'desert': ('cyan', 2), 'garden': ('teal', 2), 'downtown': ('navy', 2)}
SOFT = {     # surfaces that creep over their neighbours, and their colour at the edge
    'old': {'grass': ('leaf', 3), 'path': ('sand', 2), 'sand': ('sand', 2)},
    'docks': {'grass': ('olive', 3), 'path': ('concrete', 2), 'sand': ('sand', 1)},
    'frost': {'grass': ('ice', 5), 'lot': ('ice', 5), 'path': ('ice', 3), 'sand': ('ice', 5)},
    'foundry': {'grass': ('olive', 1), 'path': ('rust', 1), 'sand': ('rust', 1)},
    'neon': {'grass': ('teal', 2), 'sand': ('sand', 2)},
    'beach': {'grass': ('leaf', 4), 'lot': ('sand', 4), 'sand': ('sand', 5), 'path': ('sand', 3)},
    'desert': {'grass': ('olive', 4), 'lot': ('rust', 4), 'sand': ('rust', 5), 'path': ('sand', 2)},
    'garden': {'grass': ('leaf', 4), 'lot': ('leaf', 3), 'path': ('sand', 4), 'sand': ('sand', 4)},
    'downtown': {'grass': ('leaf', 3), 'sand': ('sand', 2)},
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
        for name, c in d_painted(reg).items():
            chop(f'{reg}_d_{name}', c)
    return out


if __name__ == '__main__':
    tiles = build()
    save_atlas('ground', tiles, width=2048)
    print(len(tiles), 'tiles')

"""Rooms: python tools/art/inside.py [--sheet path] [name ...]

Floors are 32 x 32 patterns that tile, cut into four 16 px pieces f_<name>_<0..3> (0 = even x, even y; 1 = odd x; 2 = odd y).
Walls are w_<style>_<mask>: one tile, lifted 6 px so little behind it is hidden, with a 14 px face to the south. mask bits: 1 north, 2 east, 4 south, 8 west = more wall there.
Doors d_<kind>_<h|v>_<0..3> run from shut to open. Everything else is a thing that stands on a tile, its foot in the middle of it.
"""
import os
import sys

import numpy as np

from atlas import Sprite, preview, save_atlas
from props_draw import SOUTH, UP, Can, norm

OUT = {}
H, LIFT = 14, 6        # how tall the face of a wall is drawn, and how far its top reaches over the tile behind


def frame(*names):
    def wrap(fn):
        for v, name in enumerate(names):
            OUT[name] = (fn, v)
        return fn
    return wrap


# ------------------------------------------------------------------ floors
def floor(name):
    def wrap(fn):
        c = Can(32, 32, 0, 0, wrap=True)
        c.put(np.ones((32, 32), bool), 'ink', 4, UP, 0)
        fn(c, np.random.default_rng(len(name) * 7 + ord(name[0])))
        for k in range(4):
            s = Sprite(16, 16, 0, 0)
            x, y = (k & 1) * 16, (k >> 1) * 16
            q = np.s_[y:y + 16, x:x + 16]
            s.color, s.normal, s.glow, s.gloss = c.color()[q], c.n[q].copy(), c.glow[q].copy(), c.gloss[q].copy()
            OUT[f'f_{name}_{k}'] = s
        return fn
    return wrap


def grid(c, size, ramp, i, line=-1, tilt=.18):
    """square tiles with a bevel"""
    c.tint(c.on, ramp, i)
    c.shade(c.X % size == 0, line)
    c.shade(c.Y % size == 0, line)
    c.tilt(c.X % size == 1, -tilt)
    c.tilt(c.Y % size == 1, 0, -tilt)


def speck(c, rng, n, k, ln=1):
    for _ in range(n):
        x, y = rng.integers(0, 32, 2)
        c.shade(c.rect(x, y, rng.integers(1, ln + 1), 1), k)


@floor('marble')
def _(c, r):
    grid(c, 16, 'stone', 5)
    m = ((c.X // 16) + (c.Y // 16)) % 2 == 0
    c.tint(m & c.on, 'navy', 3)
    c.shade((c.X % 16 == 0) | (c.Y % 16 == 0), -1)
    for _ in range(7):
        x, y = r.integers(0, 32, 2)
        c.shade(c.line([(x, y), (x + r.integers(2, 7), y + r.integers(-4, 5))], 1), 1)
    c.gloss[:] = .55


@floor('marble2')
def _(c, r):
    grid(c, 16, 'stone', 4)
    m = ((c.X // 16) + (c.Y // 16)) % 2 == 0
    c.tint(m & c.on, 'teal', 1)
    c.shade((c.X % 16 == 0) | (c.Y % 16 == 0), -1)
    c.put(c.ell(16, 16, 2.6) | c.ell(0, 0, 2.6), 'gold', 3, UP, 0, .6)
    c.gloss[:] = .55


@floor('carpet')
def _(c, r):
    c.tint(c.on, 'red', 2)
    c.shade((c.X + c.Y) % 2 == 0, 0)
    for x, y in ((8, 8), (24, 24)):
        d = np.abs((c.X - x + 16) % 32 - 16) + np.abs((c.Y - y + 16) % 32 - 16)
        c.tint(d == 5, 'gold', 2)
        c.shade(d < 3, 1)
    speck(c, r, 40, -1)


@floor('carpet2')
def _(c, r):
    c.tint(c.on, 'navy', 2)
    for x, y in ((8, 8), (24, 24)):
        d = np.abs((c.X - x + 16) % 32 - 16) + np.abs((c.Y - y + 16) % 32 - 16)
        c.tint((d == 4) | (d == 1), 'navy', 4)
    speck(c, r, 40, -1)
    speck(c, r, 20, 1)


@floor('casino')
def _(c, r):
    c.tint(c.on, 'purple', 2)
    for x, y, col in ((8, 8, 'pink'), (24, 24, 'gold'), (24, 8, 'cyan'), (8, 24, 'purple')):
        d = np.hypot((c.X - x + 16) % 32 - 16, (c.Y - y + 16) % 32 - 16)
        c.tint((d > 5) & (d < 6.4), col, 3)
        c.tint(d < 1.6, col, 4)
    speck(c, r, 50, -1)


@floor('lino')
def _(c, r):
    grid(c, 16, 'concrete', 4, -1, .1)
    m = ((c.X // 16) + (c.Y // 16)) % 2 == 0
    c.shade(m, 1)
    speck(c, r, 34, -1, 2)
    c.gloss[:] = .22


@floor('tile')
def _(c, r):
    grid(c, 8, 'ice', 4, -1, .14)
    for _ in range(3):
        x, y = r.integers(0, 4, 2) * 8
        c.shade(c.rect(x + 1, y + 1, 7, 7), -1)
    c.gloss[:] = .45


@floor('steel')
def _(c, r):
    c.tint(c.on, 'ink', 5)
    c.shade((c.X % 16 == 0) | (c.Y % 16 == 0), -2)
    c.tilt(c.X % 16 == 1, -.2)
    c.tilt(c.Y % 16 == 1, 0, -.2)
    for x in range(0, 32, 4):
        for y in range(0, 32, 4):
            m = c.rect(x + 1 + (y // 4 % 2) * 1, y + 1, 2, 1)
            c.shade(m, 1)
    for x in (2, 13, 18, 29):
        for y in (2, 13, 18, 29):
            c.shade(c.rect(x, y, 1, 1), 2)
    c.gloss[:] = .4


@floor('wood')
def _(c, r):
    c.tint(c.on, 'wood', 4)
    for k in range(8):
        y = k * 4
        c.shade(c.rect(0, y, 32, 1), -1)
        c.shade(c.rect(0, y, 32, 4), int(r.integers(-1, 1)))
        x = int(r.integers(0, 32))
        c.shade(c.rect(x, y, 1, 4), -1)
        for _ in range(3):
            c.shade(c.rect(int(r.integers(0, 32)), y + 1 + int(r.integers(0, 3)), int(r.integers(3, 8)), 1), -1 if r.random() < .5 else 1)
    c.gloss[:] = .3


@floor('parquet')
def _(c, r):
    c.tint(c.on, 'wood', 3)
    for i in range(4):
        for j in range(4):
            m = c.rect(i * 8, j * 8, 8, 8)
            c.shade(m, (i + j) % 2)
            if (i + j) % 2:
                c.shade(m & (c.X % 3 == 0), -1)
            else:
                c.shade(m & (c.Y % 3 == 0), -1)
    c.gloss[:] = .4


@floor('concrete')
def _(c, r):
    c.tint(c.on, 'concrete', 2)
    c.shade((c.X == 0) | (c.Y == 0), -1)
    c.tilt((c.X == 1), -.15)
    speck(c, r, 60, 1, 2)
    speck(c, r, 40, -1, 3)
    for _ in range(2):
        x, y = r.integers(0, 32, 2)
        p = [(x, y)]
        for _ in range(4):
            p.append((p[-1][0] + int(r.integers(1, 5)), p[-1][1] + int(r.integers(-2, 4))))
        c.shade(c.line(p, 1), -1)


@floor('pave')
def _(c, r):
    c.tint(c.on, 'asphalt', 3)
    for j in range(4):
        c.shade(c.rect(0, j * 8, 32, 1), -1)
        for i in range(3):
            c.shade(c.rect(i * 12 + (j % 2) * 6, j * 8, 1, 8), -1)
    speck(c, r, 30, 1)


@floor('yard')
def _(c, r):
    c.tint(c.on, 'sand', 1)
    speck(c, r, 70, 1, 3)
    speck(c, r, 50, -1, 2)


@floor('grass')
def _(c, r):
    c.tint(c.on, 'leaf', 2)
    for _ in range(46):
        x, y = r.integers(0, 32, 2)
        c.shade(c.rect(int(x), int(y), 1, 2), 1 if r.random() < .6 else -1)


@floor('dirt')
def _(c, r):
    c.tint(c.on, 'wood', 1)
    speck(c, r, 60, 1, 3)
    speck(c, r, 40, -1, 3)


@floor('train')
def _(c, r):
    c.tint(c.on, 'rust', 2)
    c.shade(c.Y % 8 == 0, -1)
    c.tint(c.rect(0, 12, 32, 8), 'red', 2)
    c.tint(c.rect(0, 12, 32, 1) | c.rect(0, 19, 32, 1), 'gold', 2)
    speck(c, r, 30, -1, 2)


@floor('sandf')
def _(c, r):
    c.tint(c.on, 'sand', 4)
    speck(c, r, 50, 1, 3)
    speck(c, r, 40, -1, 3)


@floor('water')
def _(c, r):
    c.tint(c.on, 'cyan', 2)
    for _ in range(9):
        x, y = r.integers(0, 32, 2)
        c.shade(c.rect(int(x), int(y), int(r.integers(3, 9)), 1), 1)
    c.gloss[:] = 2


# ------------------------------------------------------------------ walls
STYLES = {
    # face ramp, step, top ramp, top step, trim ramp, trim step, skirting ramp, step
    'plaster': dict(face=('sand', 4), top=('wood', 1), trim=('gold', 2), skirt=('wood', 2), pattern='panel'),
    'marblew': dict(face=('stone', 5), top=('ink', 2), trim=('gold', 3), skirt=('teal', 2), pattern='pillar'),
    'office': dict(face=('navy', 5), top=('ink', 2), trim=('ink', 7), skirt=('ink', 3), pattern='plain'),
    'brickw': dict(face=('brick', 3), top=('ink', 2), trim=('brick', 5), skirt=('brick', 1), pattern='brick'),
    'steelw': dict(face=('ink', 5), top=('ink', 1), trim=('ink', 7), skirt=('ink', 3), pattern='plate'),
    'log': dict(face=('wood', 4), top=('wood', 1), trim=('wood', 6), skirt=('wood', 2), pattern='log'),
    'velvet': dict(face=('purple', 3), top=('ink', 1), trim=('pink', 4), skirt=('gold', 2), pattern='stripe'),
    'prison': dict(face=('concrete', 3), top=('ink', 2), trim=('concrete', 5), skirt=('teal', 2), pattern='half'),
    'wagon': dict(face=('teal', 3), top=('ink', 2), trim=('gold', 3), skirt=('wood', 2), pattern='panel'),
    'villa': dict(face=('ink', 9), top=('coral', 2), trim=('coral', 4), skirt=('cyan', 3), pattern='plain'),
    'mansion': dict(face=('leaf', 3), top=('wood', 1), trim=('gold', 4), skirt=('wood', 3), pattern='damask'),
    'voss': dict(face=('ink', 8), top=('ink', 3), trim=('cyan', 4), skirt=('ink', 5), pattern='light'),
}


def wall(style, mask, glass=False):
    st = STYLES[style]
    c = Can(64, 64, 24, 40)
    n, e, s, w = (mask & 1, mask & 2, mask & 4, mask & 8)
    tr, ti = st['top']
    y0 = -16 - LIFT
    top = c.rect(0, y0, 16, 16 if s else 16 + LIFT - H)
    c.put(top, tr, ti, UP, H)
    c.shade(c.rect(4, y0 + 3, 1, 1) | c.rect(11, y0 + 5, 1, 1), 1)
    # a rim where the wall ends, bright to the north and west where the light tends to be
    if not n:
        c.put(c.rect(0, y0, 16, 2), st['trim'][0], st['trim'][1] - 1, (0, -.4, .9), H)
    if not w:
        c.put(c.rect(0, y0, 2, 16) & top, st['trim'][0], st['trim'][1] - 1, (-.4, 0, .9), H)
    if not e:
        c.put(c.rect(14, y0, 2, 16) & top, st['trim'][0], st['trim'][1] - 1, (.4, 0, .9), H)
    if not s:
        c.put(c.rect(0, -1 - H, 16, 1), st['trim'][0], st['trim'][1], (0, .4, .9), H)
        f = c.rect(0, -H, 16, H)
        fr, fi = st['face']
        c.put(f, fr, fi, SOUTH, ('up', 0))
        p = st['pattern']
        if p == 'panel':
            c.shade(c.rect(0, -H, 16, 1), -2)
            c.put(c.rect(0, -7, 16, 7), st['skirt'][0], st['skirt'][1] + 1, SOUTH, ('up', 0))
            c.shade(c.rect(0, -7, 16, 1), 1)
            for x in (1, 9):
                c.shade(c.rect(x, -5, 6, 4), -1)
                c.shade(c.rect(x, -1, 6, 1), 1)
        elif p == 'pillar':
            c.shade(c.rect(0, -H, 16, 2), -1)
            c.put(c.rect(0, -H + 2, 16, 1), 'gold', 3, SOUTH, ('up', 0), .5)
            for x in (0, 8):
                c.shade(c.rect(x, -13, 1, 11), -1)
                c.shade(c.rect(x + 1, -13, 1, 11), 1)
            c.put(c.rect(0, -3, 16, 3), st['skirt'][0], st['skirt'][1], SOUTH, ('up', 0), .3)
        elif p == 'plain':
            c.shade(c.rect(0, -H, 16, 1), -1)
            c.put(c.rect(0, -2, 16, 2), st['skirt'][0], st['skirt'][1], SOUTH, ('up', 0))
        elif p == 'brick':
            for k, y in enumerate(range(-H, 0, 4)):
                c.shade(c.rect(0, y + 3, 16, 1), -1)
                for x in range((k % 2) * 4, 17, 8):
                    c.shade(c.rect(x, y, 1, 4), -1)
                c.shade(c.rect(2 + (k * 5) % 9, y + 1, 4, 1), 1)
        elif p == 'plate':
            c.shade(c.rect(0, -H, 16, 1), -1)
            c.shade(c.rect(0, -9, 16, 1), -2)
            c.shade(c.rect(15, -H, 1, H), -2)
            for x in (2, 12):
                for y in (-13, -4):
                    c.shade(c.rect(x, y, 2, 1), 2)
            c.gloss[f] = .35
        elif p == 'log':
            for y in range(-H, 0, 4):
                c.shade(c.rect(0, y + 3, 16, 1), -2)
                c.shade(c.rect(0, y, 16, 1), 1)
                c.tilt(c.rect(0, y, 16, 1), 0, -.3)
        elif p == 'stripe':
            for x in range(0, 16, 4):
                c.shade(c.rect(x, -H, 2, H), -1)
            c.put(c.rect(0, -3, 16, 1), 'pink', 4, SOUTH, ('up', 0), 0, (150, 40, 90), False)
            c.put(c.rect(0, -2, 16, 2), st['skirt'][0], st['skirt'][1], SOUTH, ('up', 0))
        elif p == 'half':
            c.shade(c.rect(0, -H, 16, 1), -1)
            c.put(c.rect(0, -8, 16, 8), st['skirt'][0], st['skirt'][1], SOUTH, ('up', 0))
            c.put(c.rect(0, -9, 16, 1), 'ink', 7, SOUTH, ('up', 0))
            c.shade(c.rect(5, -13, 4, 1) | c.rect(11, -5, 3, 1), -1)
        elif p == 'damask':
            c.shade(c.rect(0, -H, 16, 1), -2)
            for x, y in ((3, -13), (11, -13), (7, -10)):
                c.shade(c.rect(x, y, 1, 3) | c.rect(x - 1, y + 1, 3, 1), 1)
            c.put(c.rect(0, -6, 16, 6), st['skirt'][0], st['skirt'][1], SOUTH, ('up', 0))
            c.put(c.rect(0, -7, 16, 1), 'gold', 3, SOUTH, ('up', 0), .5)
            c.shade(c.rect(1, -4, 6, 3) | c.rect(9, -4, 6, 3), -1)
        elif p == 'light':
            c.shade(c.rect(0, -H, 16, 1), -1)
            c.put(c.rect(0, -5, 16, 1), 'cyan', 5, SOUTH, ('up', 0), 0, (90, 190, 220), True)
            c.shade(c.rect(15, -H, 1, H), -1)
            c.put(c.rect(0, -2, 16, 2), st['skirt'][0], st['skirt'][1], SOUTH, ('up', 0))
        if not w:
            c.shade(c.rect(0, -H, 1, H), -1)
        if not e:
            c.shade(c.rect(15, -H, 1, H), -1)
        c.shade(c.rect(0, -1, 16, 1), -1)
        if glass:
            g = c.rect(1, -12, 14, 10)
            c.put(g, 'navy', 2, SOUTH, ('up', 0), .9)
            c.shade(c.poly([(3, -3), (9, -12), (12, -12), (6, -3)]) & g, 2)
            c.put(c.rect(7, -12, 1, 10), st['trim'][0], st['trim'][1], SOUTH, ('up', 0))
            c.put(c.rect(0, -13, 16, 1) | c.rect(0, -3, 16, 1), st['trim'][0], st['trim'][1], SOUTH, ('up', 0))
    if glass:
        c.put(c.rect(0 if w or e else 4, y0 + (0 if n or s else 3), 16 if w or e else 8, 16 if n or s else 3) & top, 'cyan', 2, UP, H, .8)
    a = Sprite(16, 16 + LIFT, 0, 15 + LIFT)
    q = np.s_[40 - 16 - LIFT:40, 24:40]
    a.color, a.normal, a.glow, a.gloss, a.z, a.mains = c.color()[q], c.n[q].copy(), c.glow[q].copy(), c.gloss[q].copy(), np.clip(c.z[q], 0, 255), c.mains[q].copy()
    return a


for _st in STYLES:
    for _m in range(16):
        OUT[f'w_{_st}_{_m}'] = wall(_st, _m)
        OUT[f'g_{_st}_{_m}'] = wall(_st, _m, True)


# ------------------------------------------------------------------ counters
@frame(*[f'counter_{k}' for k in range(16)])
def counter(mask):
    c = Can(64, 64, 24, 40)
    e, w, s, n = mask & 2, mask & 8, mask & 4, mask & 1
    x0, x1, y0 = (0 if w else 1), (16 if e else 15), (-20 if n else -17)
    m = c.rect(x0, y0, x1 - x0, (-4 if s else -8) - y0)
    c.put(m, 'wood', 5, UP, 9, .4)
    if not n:
        c.shade(c.rect(x0, y0, x1 - x0, 1), 1)
    if not s:
        c.put(c.rect(x0, -8, x1 - x0, 8), 'wood', 3, SOUTH, ('up', 0))
        c.put(c.rect(x0, -9, x1 - x0, 1), 'gold', 3, SOUTH, 8, .5)
        for x in (2, 9):
            c.shade(c.rect(x, -6, 5, 4), -1)
        c.shade(c.rect(x0, -1, x1 - x0, 1), -2)
    out = Sprite(16, 20, 0, 19)
    q = np.s_[20:40, 24:40]
    out.color, out.normal, out.glow, out.gloss, out.z = c.color()[q], c.n[q].copy(), c.glow[q].copy(), c.gloss[q].copy(), np.clip(c.z[q], 0, 255)
    return out


# ------------------------------------------------------------------ doors: foot of the sprite = middle of the tile's south edge
def leaf(c, kind, x, w):
    """a door leaf standing at x, w wide (it slides away as it opens)"""
    m = c.rect(x, -13, w, 13)
    ramp, i = {'door': ('wood', 4), 'locked': ('ink', 5), 'gate': ('ink', 6), 'voss': ('ink', 8), 'cell': ('teal', 3)}[kind]
    if kind == 'gate':
        for q in range(x, x + w, 3):
            c.put(c.rect(q, -13, 1, 13), 'ink', 7, SOUTH, ('up', 0), .5)
        for yy in (-13, -7, -1):
            c.put(c.rect(x, yy, w, 1), 'ink', 6, SOUTH, ('up', 0), .5)
        return
    c.put(m, ramp, i, SOUTH, ('up', 0), .2)
    c.shade(c.rect(x, -13, 1, 13) | c.rect(x, -1, w, 1), -1)
    c.shade(c.rect(x, -13, w, 1), 1)
    if w > 7:
        if kind == 'door':
            c.shade(c.rect(x + 2, -11, w - 4, 4) | c.rect(x + 2, -5, w - 4, 3), -1)
            c.put(c.rect(x + w - 3, -7, 1, 2), 'gold', 5, SOUTH, 7, .7)
        elif kind == 'voss':
            c.put(c.rect(x + w // 2, -11, 1, 8), 'cyan', 5, SOUTH, ('up', 0), .4, (90, 190, 220), True)
        elif kind == 'cell':
            c.put(c.rect(x + 4, -11, w - 8, 3), 'ink', 1, SOUTH, ('up', 0), .4)
            c.shade(c.rect(x + 2, -6, w - 4, 4), -1)
        else:
            c.shade(c.rect(x + 2, -11, w - 4, 1) | c.rect(x + 2, -3, w - 4, 1), -2)
            c.put(c.rect(x + w - 5, -8, 3, 4), 'ink', 2, SOUTH, 7, .4)


def door(kind, side, k):
    c = Can(64, 64, 32, 40)
    lamp = {'locked': (255, 70, 60), 'gate': (255, 70, 60), 'voss': (110, 220, 255)}.get(kind)
    if side == 'h':
        for x in (-8, 6):
            c.put(c.rect(x, -H, 2, H), 'ink', 4, SOUTH, ('up', 0), .2)
            c.put(c.rect(x, -16 - LIFT, 2, 16 + LIFT - H), 'ink', 6, UP, H)
        leaf(c, kind, -6, (12, 8, 4, 2)[k])
        if k == 0:    # the lintel only while it is shut, so you see who stands in the doorway
            c.put(c.rect(-8, -16 - LIFT, 16, 16 + LIFT - H), 'ink', 4, UP, H)
            c.shade(c.rect(-8, -16 - LIFT, 16, 1) | c.rect(-8, -H - 1, 16, 1), 2)
        if lamp:
            c.put(c.rect(6, -11, 2, 2), 'red' if kind != 'voss' else 'cyan', 5, SOUTH, 12, .5, lamp if k == 0 else (90, 255, 120), False)
    else:
        ln = (16, 10, 5, 2)[k]
        r = {'door': 'wood', 'cell': 'teal'}.get(kind, 'ink')
        i = 8 if kind == 'voss' else 5
        y = -16 - LIFT
        c.put(c.rect(-3, y, 6, ln), r, i, UP, H, .3)
        c.shade(c.rect(-3, y, 1, ln), 1)
        c.shade(c.rect(2, y, 1, ln), -1)
        c.put(c.rect(-3, y + ln, 6, H if k else LIFT), r, i - 2, SOUTH, ('up', y + ln + H), .3)
        if lamp:
            c.put(c.rect(-1, y + 1, 2, 2), 'red' if kind != 'voss' else 'cyan', 5, UP, H, .5, lamp if k == 0 else (90, 255, 120), False)
    c.outline(0)
    return c


for _kd in ('door', 'locked', 'gate', 'voss', 'cell'):
    for _s in 'hv':
        for _k in range(4):
            OUT[f'd_{_kd}_{_s}_{_k}'] = (lambda v, a=_kd, b=_s, k=_k: door(a, b, k), 0)


@frame('d_vault_h_0', 'd_vault_h_1', 'd_vault_h_2', 'd_vault_h_3')
def vault_h(v):
    c = Can(96, 80, 48, 60)
    c.put(c.rect(-14, -25, 28, 25), 'ink', 4, SOUTH, ('up', 0), .3)
    c.put(c.rect(-14, -30, 28, 5), 'ink', 6, UP, 25, .3)
    hole = c.ell(0, -12, 11, 11.5)
    c.put(hole, 'ink', 1, SOUTH, 4)
    if v == 3:
        c.r[c.rect(-8, -22, 16, 22)] = -1
    x = (0, 4, 10, 16)[v]
    sq = (11, 9, 5, 3)[v]
    m = c.ell(x, -12, sq, 11)
    c.put(m, 'ink', 7, SOUTH, ('up', 2), .7)
    c.shade(m & ~c.ell(x, -12, sq * .82, 9.2), -1)
    c.shade(c.ell(x, -12, sq * .82, 9.2) & (c.cy < -15), 1)
    if v < 2:
        for a in range(0, 360, 60):
            t = np.radians(a + 15)
            c.put(c.line([(x, -12), (x + np.cos(t) * sq * .62, -12 + np.sin(t) * 7)], 1), 'gold', 4, SOUTH, 14, .8)
        c.put(c.ell(x, -12, 2.2), 'gold', 5, SOUTH, 14, .8)
        for a in range(0, 360, 45):
            t = np.radians(a)
            c.shade(c.ell(x + np.cos(t) * sq * .9, -12 + np.sin(t) * 10, 1), 2)
    c.outline(0)
    return c


@frame('d_vault_v_0', 'd_vault_v_1', 'd_vault_v_2', 'd_vault_v_3')
def vault_v(v):
    c = Can(96, 96, 48, 60)
    for y in (-46, -8):
        c.put(c.rect(-8, y, 16, 8), 'ink', 6, UP, 20, .4)
    c.put(c.rect(-8, 0, 16, 12) & c.rect(-8, 0, 16, 8), 'ink', 4, SOUTH, ('up', 8), .3)
    ln = (30, 20, 10, 4)[v]
    m = c.rect(-5, -38, 10, ln)
    c.put(m, 'ink', 8, UP, 20, .7)
    c.shade(c.rect(-5, -38, 2, ln), 1)
    c.shade(c.rect(3, -38, 2, ln), -2)
    c.put(c.rect(-5, -38 + ln, 10, 8), 'ink', 6, SOUTH, ('up', -30 + ln), .6)
    if v < 2:
        c.put(c.rect(-7, -28, 3, 10), 'gold', 4, UP, 20, .8)
    c.outline(0)
    return c


# ------------------------------------------------------------------ things. (0, 0) is the middle of the tile
def box(c, w, d, h, ramp, top, face, y=None, **k):
    y = 6 if y is None else y
    return c.box(-w // 2, y, w, h, d, ramp, top, face, **k)


@frame('safe', 'safe_open')
def safe(v):
    c = Can()
    box(c, 15, 9, 13, 'ink', 6, 4, gloss=.4)
    c.shade(c.rect(-6, -5, 13, 10), 1 if not v else -3)
    if v:
        c.put(c.rect(-6, -5, 11, 10), 'ink', 0, SOUTH, 4)
        c.put(c.rect(-6, 0, 11, 1), 'ink', 5, SOUTH, 6)
        c.put(c.rect(6, -6, 4, 12), 'ink', 7, (.5, .8, 0), ('up', 6), .5)
    else:
        c.put(c.ell(-2, 0, 3.2), 'ink', 8, SOUTH, 7, .8)
        c.put(c.ell(-2, 0, 1), 'ink', 2, SOUTH, 7)
        c.put(c.rect(3, -2, 1, 5), 'gold', 5, SOUTH, 7, .8)
        c.put(c.rect(4, -5, 2, 1), 'red', 4, SOUTH, 11, .5, (255, 60, 50), False)
    c.outline(0)
    return c


@frame('cash')
def cash(v):
    c = Can()
    c.box(-6, 4, 7, 2, 4, 'leaf', 5, 3)
    c.box(-1, 5, 8, 2, 4, 'leaf', 5, 3)
    c.box(-4, 2, 8, 2, 4, 'leaf', 6, 4, z0=2)
    for x, y in ((-3, 0), (2, 1), (-1, -4)):
        c.put(c.rect(x, y - 1, 2, 4), 'sand', 6, UP, 3)
    c.outline(0)
    return c


@frame('bag', 'gold')
def bag(v):
    c = Can()
    if v == 0:
        m = c.ell(0, -1, 7.5, 6)
        c.put(m, 'sand', 3, c.round_n(0, -1, 7.5, 6), ('up', 6))
        c.shade(m & (c.cy > 2), -1)
        c.put(c.rect(-3, -9, 6, 3) | c.rect(-4, -10, 8, 1), 'sand', 4, SOUTH, ('up', 6))
        c.put(c.rect(-3, -7, 6, 1), 'red', 3, SOUTH, 13)
        c.put(c.rect(-1, -4, 3, 1) | c.rect(-1, -2, 3, 1) | c.rect(-1, 0, 3, 1) | c.rect(-1, -3, 1, 1) | c.rect(1, -1, 1, 1) | c.rect(0, -5, 1, 7), 'leaf', 2, SOUTH, 6)
    else:
        for x, y, z in ((-8, 6, 0), (0, 6, 0), (-4, 6, 4), (-8, 2, 0), (0, 2, 0)):
            pass
        for x, y, z in ((-8, 2, 0), (1, 2, 0), (-8, 6, 0), (1, 6, 0), (-4, 4, 4)):
            c.box(x, y - z, 8, 3, 3, 'gold', 5, 3, z0=z, gloss=.8)
            c.light(c.rect(x + 1, y - z - 6, 6, 1), (70, 46, 12), False)
    c.outline(0)
    return c


@frame('carry_bag', 'carry_gold')
def carry(v):
    c = Can()
    if v == 0:
        c.put(c.ell(0, -8, 5, 5), 'sand', 3, c.round_n(0, -8, 5, 5), ('up', 0))
        c.put(c.rect(-2, -14, 4, 2), 'red', 3, SOUTH, 13)
    else:
        c.box(-5, -4, 10, 6, 3, 'gold', 5, 3, gloss=.8, z0=4)
        c.shade(c.rect(-5, -7, 10, 1), -1)
    c.outline(0)
    return c


@frame('keycard', 'bluecard', 'note', 'key')
def card(v):
    c = Can()
    if v == 3:
        c.put(c.ell(-3, -2, 3) & ~c.ell(-3, -2, 1.2), 'gold', 5, (0, .6, .8), 3, .8, (70, 50, 10), False)
        c.put(c.rect(0, -3, 7, 2) | c.rect(4, -1, 1, 2) | c.rect(6, -1, 1, 2), 'gold', 4, (0, .6, .8), 3, .8, (70, 50, 10), False)
    else:
        r = ('red', 'cyan', 'sand')[v]
        c.put(c.rrect(-6, -6, 12, 8, 1), r, 4 if v < 2 else 6, (0, .6, .8), 3, .4, ((90, 20, 18), (16, 70, 80), (20, 18, 12))[v], False)
        if v < 2:
            c.put(c.rect(-6, -4, 12, 1), 'ink', 1, (0, .6, .8), 3)
            c.put(c.rect(-4, -2, 3, 2), 'gold', 5, (0, .6, .8), 3)
            c.put(c.rect(1, -1, 4, 1), 'ink', 9, (0, .6, .8), 3)
        else:
            for y in (-4, -2, 0):
                c.put(c.rect(-4, y, 7, 1), 'ink', 4, (0, .6, .8), 3)
    c.outline(0)
    return c


@frame('console', 'console_off')
def console(v):
    c = Can()
    box(c, 15, 7, 8, 'ink', 5, 3)
    for x in (-7, 0):
        c.put(c.rect(x, -13, 7, 7), 'ink', 2, SOUTH, ('up', 6))
        c.put(c.rect(x + 1, -12, 5, 5), 'cyan' if not v else 'ink', 4 if not v else 1, SOUTH, ('up', 6), .5, (40, 150, 150) if not v else (0, 0, 0), False)
        if not v:
            c.shade(c.rect(x + 1, -10, 5, 1), 2)
    c.put(c.rect(-5, -4, 9, 1), 'ink', 8, UP, 9)
    c.outline(0)
    return c


@frame('fuse', 'fuse_off')
def fuse(v):
    c = Can()
    # hangs on the wall behind the tile
    c.put(c.rrect(-6, -21, 12, 13, 1), 'ink', 6, SOUTH, ('up', -8), .3)
    c.shade(c.rect(-5, -20, 10, 1), 1)
    c.put(c.rect(-4, -18, 8, 8), 'ink', 2, SOUTH, 6)
    for k, x in enumerate((-3, -1, 1, 3)):
        c.put(c.rect(x, -17 + (0 if not v else 3), 1, 3), 'gold', 4, SOUTH, 6)
    c.put(c.rect(2, -20, 2, 1), 'leaf' if not v else 'red', 5, SOUTH, 12, 0, (80, 255, 110) if not v else (255, 60, 50), False)
    c.put(c.poly([(0, -16), (-2, -13), (0, -13), (-1, -11), (2, -14), (0, -14)]), 'gold', 5, SOUTH, 6, 0, (120, 90, 20), False)
    c.put(c.rect(-1, -8, 2, 8), 'ink', 4, SOUTH, 1)
    c.outline(0)
    return c


@frame('locker', 'wardrobe')
def locker(v):
    c = Can()
    r = ('teal', 'wood')[v]
    box(c, 14, 8, 20, r, 5, 3, gloss=.2)
    c.shade(c.rect(0, -14, 1, 20), -2)
    for x in (-5, 2):
        if v == 0:
            for y in (-11, -9, -7):
                c.shade(c.rect(x, y, 4, 1), -2)
        else:
            c.shade(c.rect(x - 1, -12, 5, 16), -1)
        c.put(c.rect(x + (3 if x < 0 else 0), -4, 1, 3), 'ink', 8, SOUTH, 10, .5)
    c.outline(0)
    return c


@frame('medkit')
def medkit(v):
    c = Can()
    box(c, 11, 5, 5, 'ink', 9, 7, 4)
    c.put(c.rect(-1, -5, 3, 1) | c.rect(0, -6, 1, 3), 'red', 4, UP, 6, 0, (120, 20, 20), False)
    c.put(c.rect(-1, -1, 3, 3), 'red', 4, SOUTH, 3)
    c.outline(0)
    return c


@frame('ammo')
def ammo(v):
    c = Can()
    box(c, 11, 5, 5, 'olive', 4, 2, 4)
    for x in (-3, -1, 1, 3):
        c.put(c.rect(x, -4, 1, 2), 'gold', 5, UP, 6, .7)
    c.outline(0)
    return c


@frame('till', 'till_open')
def till(v):
    c = Can(oy=165)
    # sits on a counter: z 9
    b = -9
    c.box(-6, b + 4, 12, 6, 5, 'ink', 6, 4, z0=9)
    c.put(c.rect(-5, b - 9, 8, 4), 'ink', 2, SOUTH, 18)
    c.put(c.rect(-4, b - 8, 6, 2), 'leaf', 5, SOUTH, 18, 0, (60, 200, 90), False)
    if v:
        c.put(c.rect(-6, b + 2, 12, 4), 'ink', 7, UP, 11)
        c.put(c.rect(-5, b + 3, 10, 2), 'ink', 1, UP, 10)
    else:
        for x in range(-4, 4, 2):
            c.put(c.rect(x, b - 4, 1, 1), 'ink', 9, UP, 15)
    c.outline(0)
    return c


@frame('desk', 'desk_v1')
def desk(v):
    c = Can()
    box(c, 16, 10, 8, 'wood', 5, 3)
    c.shade(c.rect(-6, -1, 5, 6) | c.rect(1, -1, 5, 6), -1)
    c.put(c.rect(-4, 1, 1, 1) | c.rect(3, 1, 1, 1), 'gold', 5, SOUTH, 4)
    if v == 0:
        c.put(c.rect(-5, -15, 9, 7), 'ink', 3, SOUTH, ('up', 0))
        c.put(c.rect(-4, -14, 7, 5), 'navy', 4, SOUTH, 14, .5, (30, 60, 110), False)
        c.put(c.rect(-5, -5, 7, 2), 'ink', 7, UP, 9)
        c.put(c.rect(5, -10, 2, 2), 'red', 4, UP, 10)
    else:
        c.put(c.rect(-6, -9, 6, 4), 'ink', 9, UP, 9)
        c.shade(c.rect(-5, -8, 4, 1) | c.rect(-5, -6, 3, 1), -3)
        c.put(c.rect(4, -14, 1, 6), 'gold', 3, SOUTH, 10)
        c.put(c.rect(2, -16, 5, 3), 'leaf', 4, SOUTH, 14, 0, (120, 220, 130), True)
    c.outline(0)
    return c


@frame('cabinet', 'cabinet_open')
def cabinet(v):
    c = Can()
    box(c, 12, 7, 13, 'ink', 7, 5, gloss=.3)
    for k, y in enumerate((-6, -2, 2)):
        c.shade(c.rect(-5, y, 10, 3), 1)
        c.shade(c.rect(-5, y + 3, 10, 1), -2)
        c.put(c.rect(-1, y + 1, 3, 1), 'ink', 2, SOUTH, 6)
    if v:
        c.put(c.rect(-5, 1, 10, 3), 'ink', 8, UP, 5)
        c.put(c.rect(-4, 0, 8, 2), 'sand', 5, SOUTH, 6)
    c.outline(0)
    return c


@frame('plant')
def plant(v):
    c = Can()
    c.cyl(0, 6, 4.5, 6, 'rust', 3, 4, .5)
    c.put(c.ell(0, -.5, 3.4, 1.6), 'wood', 1, UP, 6)
    c.leaves([(-4, -7, 4.5), (4, -7, 4.5), (0, -11, 5), (0, -5, 4.5)], 'leaf', 4, base=6, seed=4)
    c.outline(0)
    return c


@frame('shelf', 'shelf_v1', 'books')
def shelf(v):
    c = Can()
    box(c, 16, 7, 20, 'wood' if v != 1 else 'ink', 4 if v != 1 else 6, 2 if v != 1 else 4)
    r = np.random.default_rng(5 + v)
    for y in (-12, -6, 0):
        c.put(c.rect(-7, y, 14, 5), 'ink', 1, SOUTH, ('up', 6))
        x = -7
        while x < 6:
            w = int(r.integers(1, 3)) if v == 2 else int(r.integers(2, 5))
            hh = int(r.integers(3, 5))
            c.put(c.rect(x, y + 5 - hh, min(w, 7 - x), hh), ['red', 'leaf', 'navy', 'gold', 'sand', 'cyan'][int(r.integers(6))], 3, SOUTH, ('up', 6))
            x += w + (0 if r.random() < .8 else 1)
    c.outline(0)
    return c


@frame('lamp')
def lamp(v):
    c = Can()
    c.put(c.ell(0, 4, 4, 2), 'ink', 4, UP, 1)
    c.put(c.rect(0, -14, 1, 18), 'gold', 3, SOUTH, ('up', 4), .5)
    c.put(c.poly([(-4, -20), (4, -20), (6, -13), (-6, -13)]), 'sand', 6, SOUTH, 20, 0, (200, 150, 70), True)
    c.outline(0)
    return c


@frame('vending', 'vending_v1')
def vending(v):
    c = Can()
    r = ('red', 'cyan')[v]
    box(c, 15, 8, 22, r, 4, 3, gloss=.4)
    c.put(c.rect(-6, -13, 8, 13), 'ink', 1, SOUTH, ('up', 6), .8, (70, 70, 90), True)
    cols = ['gold', 'pink', 'leaf', 'navy', 'coral']
    for j, y in enumerate((-12, -8, -4)):
        for i, x in enumerate((-5, -3, -1, 1)):
            c.put(c.rect(x, y, 1, 3), cols[(i + j * 2) % 5], 4, SOUTH, ('up', 6), .5, (120, 100, 70), True)
    c.put(c.rect(3, -11, 3, 5), 'ink', 7, SOUTH, ('up', 6))
    c.put(c.rect(-5, 2, 6, 2), 'ink', 0, SOUTH, 3)
    c.outline(0)
    return c


@frame('cooler')
def cooler(v):
    c = Can()
    box(c, 8, 6, 10, 'ink', 8, 7)
    c.cyl(0, -8, 3.6, 7, 'ice', 4, 5, .5, z0=10, gloss=.8)
    c.put(c.rect(-1, -2, 2, 2), 'navy', 4, SOUTH, 6)
    c.outline(0)
    return c


@frame('chair')
def chair(v):
    c = Can()
    c.box(-4, 4, 8, 4, 6, 'ink', 4, 2)
    c.put(c.rrect(-4, -8, 8, 6, 1), 'ink', 5, (0, -.4, .9), 8)
    c.outline(0)
    return c


@frame('sofa', 'sofa_v1')
def sofa(v):
    c = Can()
    r = ('teal', 'red')[v]
    c.box(-8, 6, 16, 5, 8, r, 4, 3)
    c.box(-8, -1, 16, 9, 4, r, 5, 3)
    c.shade(c.rect(0, -7, 1, 13), -1)
    c.outline(0)
    return c


@frame('column')
def column(v):
    c = Can()
    c.box(-8, 8, 16, 3, 13, 'stone', 5, 3)
    c.cyl(0, 3, 6, 27, 'stone', 5, 6, .5, gloss=.4)
    c.box(-7, -23, 14, 3, 9, 'stone', 6, 4, z0=26)
    c.put(c.rect(-6, -21, 12, 1), 'gold', 4, SOUTH, 26, .6)
    c.outline(0)
    return c


@frame('crate', 'boxes')
def crate(v):
    c = Can()
    if v == 0:
        box(c, 14, 9, 9, 'wood', 5, 3)
        c.shade(c.rect(-7, 0, 14, 1) | c.rect(-7, 4, 14, 1), -1)
        c.shade(c.line([(-6, 5), (5, -2)], 1), 1)
    else:
        box(c, 15, 8, 11, 'sand', 4, 3)
        c.box(-6, -8 + 3, 11, 9, 6, 'sand', 5, 3, z0=11)
        c.put(c.rect(-1, -20, 2, 15), 'sand', 6, SOUTH, 14)
        c.put(c.rect(3, -1, 3, 2), 'red', 3, SOUTH, 6)
    c.outline(0)
    return c


@frame('deposit', 'deposit_open')
def deposit(v):
    c = Can()
    box(c, 16, 6, 18, 'ink', 7, 5, gloss=.5)
    for y in range(-11, 5, 4):
        for x in range(-7, 6, 5):
            c.shade(c.rect(x, y, 4, 3), 1)
            c.put(c.rect(x + 1, y + 1, 1, 1), 'gold', 4, SOUTH, 8, .7)
    if v:
        for x, y in ((-7, -11), (3, -7), (-2, -3), (-7, 1), (3, 1)):
            c.put(c.rect(x, y, 4, 3), 'ink', 0, SOUTH, 8)
    c.outline(0)
    return c


@frame('rope')
def rope(v):
    c = Can()
    c.put(c.ell(0, 3, 3, 1.6), 'gold', 3, UP, 1, .7)
    c.put(c.rect(0, -7, 1, 10), 'gold', 4, SOUTH, ('up', 3), .7)
    c.put(c.ell(.5, -7.5, 1.6), 'gold', 5, SOUTH, 11, .8)
    for s in (-1, 1):
        c.put(c.curve(lambda t: (s * t * 8, -6 + 4 * np.sin(t * np.pi / 2) * 1), 0, 1, 2), 'red', 3, SOUTH, 6)
    c.outline(0)
    return c


@frame('camera_s', 'camera_n', 'camera_e', 'camera_s_off', 'camera_n_off', 'camera_e_off')
def camera(v):
    c = Can()
    off, v = v > 2, v % 3
    if off:
        # nobody is looking: the head hangs and the light is out
        if v == 0:
            c.put(c.rect(-1, -27, 2, 5), 'ink', 4, SOUTH, 22)
            c.put(c.rrect(-4, -22, 8, 6, 1), 'ink', 5, SOUTH, 20, .2)
            c.put(c.rect(-3, -17, 6, 2), 'ink', 1, SOUTH, 18)
        elif v == 1:
            c.put(c.rrect(-4, -4, 8, 8, 1), 'ink', 5, UP, 16, .2)
            c.put(c.rect(-3, -6, 6, 2), 'ink', 1, UP, 15)
        else:
            c.put(c.poly([(-8, -20), (0, -20), (3, -14), (-3, -12), (-8, -15)]), 'ink', 5, SOUTH, 17, .2)
            c.put(c.rect(0, -15, 3, 3), 'ink', 1, SOUTH, 17)
        c.outline(0)
        return c
    # on the wall above: 14 px up
    if v == 0:
        c.put(c.rect(-1, -27, 2, 4), 'ink', 5, SOUTH, 22)
        c.put(c.rrect(-4, -24, 8, 7, 1), 'ink', 8, SOUTH, 20, .4)
        c.put(c.ell(0, -19, 2), 'ink', 1, SOUTH, 18, .8)
        c.put(c.rect(2, -23, 1, 1), 'red', 5, SOUTH, 20, 0, (255, 60, 50), False)
    elif v == 1:
        c.put(c.rrect(-4, -4, 8, 8, 1), 'ink', 8, UP, 16, .4)
        c.put(c.rect(-2, -7, 4, 3), 'ink', 3, UP, 15, .6)
        c.put(c.rect(2, 1, 1, 1), 'red', 5, UP, 17, 0, (255, 60, 50), False)
    else:
        c.put(c.rrect(-8, -20, 9, 6, 1), 'ink', 8, SOUTH, 17, .4)
        c.put(c.rect(1, -19, 3, 4), 'ink', 2, SOUTH, 17, .7)
        c.put(c.rect(-7, -19, 1, 1), 'red', 5, SOUTH, 18, 0, (255, 60, 50), False)
    c.outline(0)
    return c


@frame('beam_h', 'beam_v', 'emit_h', 'emit_v')
def beam(v):
    c = Can()
    if v == 0:
        c.put(c.rect(-8, -6, 16, 1), 'red', 6, UP, 6, 0, (255, 90, 80), False)
    elif v == 1:
        c.put(c.rect(0, -14, 1, 16), 'red', 6, UP, 6, 0, (255, 90, 80), False)
    elif v == 2:
        c.put(c.rect(-2, -8, 4, 5), 'ink', 7, SOUTH, 6)
        c.put(c.rect(-1, -7, 2, 2), 'red', 5, SOUTH, 6, 0, (255, 70, 60), False)
        c.outline(0)
    else:
        c.put(c.rect(-2, -7, 5, 4), 'ink', 7, SOUTH, 6)
        c.put(c.rect(0, -6, 1, 2), 'red', 5, SOUTH, 6, 0, (255, 70, 60), False)
        c.outline(0)
    return c


@frame('drill_0', 'drill_1', 'drill_jam')
def drill(v):
    c = Can()
    x = (0, 1, 0)[v]
    c.put(c.rect(-6 + x, -10, 9, 6), 'red' if v < 2 else 'ink', 4, SOUTH, 8, .3)
    c.shade(c.rect(-6 + x, -10, 9, 1), 1)
    c.put(c.rect(3 + x, -8, 5, 2), 'ink', 8, SOUTH, 8, .7)
    c.put(c.rect(-4, -4, 2, 6) | c.rect(1, -4, 2, 6), 'ink', 5, SOUTH, 3)
    c.put(c.rect(-5 + x, -8, 2, 2), 'leaf' if v < 2 else 'red', 5, SOUTH, 9, 0, (90, 255, 120) if v < 2 else (255, 60, 50), False)
    c.outline(0)
    return c


# marks over people's heads; no light falls on them, they are their own
@frame(*[f'see_{k}' for k in range(9)])
def see(v):
    c = Can()
    hot = v >= 8
    m = c.ell(0, -6, 7, 5)
    c.put(m, 'ink', 1, UP, 200, 0, (10, 10, 16), False)
    # fills from the bottom
    level = c.rect(-7, -1 - round(v * 10 / 8), 14, 12)
    c.put(m & level & ~c.ell(0, -6, 2.2, 2.6), 'gold' if not hot else 'red', 4, UP, 200, 0, (255, 196, 70) if not hot else (255, 70, 60), False)
    c.put(c.ell(0, -6, 2, 2.4), 'ink', 9, UP, 200, 0, (240, 240, 250), False)
    c.put(c.ell(0, -6, 1), 'ink', 0, UP, 200, 0, (0, 0, 0), False)
    c.outline(0)
    return c


@frame('mark_huh', 'mark_spot', 'mark_z0', 'mark_z1', 'mark_radio')
def mark(v):
    c = Can()
    w = (255, 206, 90) if v == 0 else (255, 80, 66) if v in (1, 4) else (150, 190, 255)
    r = 'gold' if v == 0 else 'red' if v in (1, 4) else 'ice'
    if v == 0:
        m = c.rect(-3, -13, 6, 2) | c.rect(2, -12, 2, 4) | c.rect(-1, -9, 4, 2) | c.rect(-1, -8, 2, 3) | c.rect(-1, -4, 2, 2)
    elif v == 1:
        m = c.rect(-1, -14, 3, 8) | c.rect(-1, -4, 3, 3)
    elif v in (2, 3):
        o = v - 2
        m = c.rect(-1 + o, -8 - o * 2, 5, 1) | c.rect(-1 + o, -4 - o * 2, 5, 1) | c.rect(2 + o, -7 - o * 2, 1, 1) | c.rect(1 + o, -6 - o * 2, 1, 1) | c.rect(0 + o, -5 - o * 2, 1, 1) | c.rect(-5 + o, -3, 3, 1) | c.rect(-5 + o, 0, 3, 1) | c.rect(-4 + o, -2, 1, 1)
    else:
        m = c.rect(-2, -9, 4, 8) | c.rect(1, -14, 1, 5)
        for a in (4, 7):
            m |= c.rect(a, -13, 1, 5) if a == 4 else c.rect(a, -15, 1, 9)
    c.put(m, r, 5, UP, 200, 0, w, False)
    c.outline(0)
    return c


@frame('stars_0', 'stars_1')
def dizzy(v):
    c = Can()
    for k in range(3):
        a = k * 2.09 + v * 1.05
        x, y = np.cos(a) * 6, np.sin(a) * 2.4 - 4
        c.put(c.rect(round(x) - 1, round(y), 3, 1) | c.rect(round(x), round(y) - 1, 1, 3), 'gold', 5, UP, 60, 0, (255, 210, 90), False)
    c.outline(0)
    return c


@frame('blood_0', 'blood_1')
def blood(v):
    c = Can()
    for x, y, r in (((0, 0, 5), (4, 2, 3), (-5, 1, 2.4), (-2, -3, 2)) if v == 0 else ((0, 1, 6), (-5, -1, 3), (5, 3, 3), (7, -1, 1.4))):
        c.put(c.ell(x, y, r, r * .6), 'red', 1, UP, 0, .7)
    return c


# more rooms: prison, train, mansion, casino, villa
@frame('bed', 'bed_v1')
def bed(v):
    c = Can()
    c.box(-6, 10, 13, 5, 24, 'ink', 6, 4)
    c.put(c.rect(-5, -18, 11, 22), 'navy' if v == 0 else 'red', 4 if v == 0 else 3, UP, 7)
    c.put(c.rect(-4, -18, 9, 6), 'ink', 9, UP, 8)
    c.shade(c.rect(-5, -11, 11, 1), 1)
    c.shade(c.rect(-5, -4, 11, 1) | c.rect(-5, 1, 11, 1), -1)
    c.outline(0)
    return c


@frame('toilet')
def toilet(v):
    c = Can()
    c.box(-4, -2, 8, 7, 3, 'ink', 9, 7, gloss=.6)
    c.put(c.ell(0, 1, 4.4, 4), 'ink', 9, UP, 5, .6)
    c.put(c.ell(0, 1, 2.6, 2.2), 'cyan', 3, UP, 4, .8)
    c.outline(0)
    return c


@frame('sink')
def sink(v):
    c = Can()
    c.box(-6, 2, 12, 5, 7, 'ink', 9, 7, gloss=.6)
    c.put(c.ell(0, -6, 4, 2.4), 'ink', 6, UP, 5, .6)
    c.put(c.rect(0, -12, 1, 4), 'ink', 7, SOUTH, 9, .8)
    c.outline(0)
    return c


@frame('table', 'table_v1')
def table(v):
    c = Can()
    box(c, 16, 10, 7, 'wood' if v == 0 else 'ink', 5 if v == 0 else 7, 2 if v == 0 else 4)
    c.put(c.rect(-6, 1, 12, 5), 'ink', 1, SOUTH, 2)
    if v == 1:
        c.put(c.rrect(-5, -8, 9, 6, 1), 'gold', 3, UP, 8)
        c.put(c.ell(-2, -5, 1.6), 'ink', 9, UP, 9)
        c.put(c.rect(1, -7, 2, 3), 'leaf', 4, UP, 9)
    c.outline(0)
    return c


@frame('bench_in')
def bench(v):
    c = Can()
    box(c, 16, 5, 5, 'wood', 5, 3, 3)
    c.put(c.rect(-5, 0, 10, 3), 'ink', 1, SOUTH, 1)
    c.outline(0)
    return c


@frame('washer', 'washer_on')
def washer(v):
    c = Can()
    box(c, 14, 9, 12, 'ink', 9, 7, gloss=.4)
    c.put(c.ell(0, 0, 4.4), 'ink', 4, SOUTH, 6, .6)
    c.put(c.ell(0, 0, 3.2), 'cyan' if v else 'ink', 3 if v else 1, SOUTH, 6, .8, (20, 60, 70) if v else (0, 0, 0), False)
    c.put(c.rect(-5, -5, 3, 1), 'red', 4, SOUTH, 11)
    c.outline(0)
    return c


@frame('stove')
def stove(v):
    c = Can()
    box(c, 15, 10, 9, 'ink', 6, 4, gloss=.4)
    for x, y in ((-4, -10), (3, -10), (-4, -6), (3, -6)):
        c.put(c.ell(x, y + 1, 2.4, 1.6), 'ink', 1, UP, 9)
    c.put(c.ell(-4, -9, 2, 1.2), 'red', 4, UP, 9, 0, (200, 70, 30), False)
    c.box(1, -9, 6, 4, 3, 'ink', 8, 6, z0=9)
    c.put(c.rect(-5, 0, 10, 3), 'ink', 1, SOUTH, 4)
    c.outline(0)
    return c


@frame('poster_wall', 'hole')
def poster(v):
    c = Can()
    if v == 0:
        c.put(c.rect(-5, -21, 10, 13), 'sand', 5, SOUTH, 8)
        c.put(c.ell(0, -13, 3, 3), 'coral', 4, SOUTH, 8)
        c.put(c.poly([(-4, -10), (0, -14), (4, -10)]), 'cyan', 3, SOUTH, 8)
        c.put(c.rect(-3, -20, 6, 1), 'red', 3, SOUTH, 8)
    else:
        c.put(c.ell(0, -13, 6, 5.4), 'ink', 0, SOUTH, 8)
        c.put(c.ell(0, -12, 5, 4) & (c.cy > -11), 'wood', 1, SOUTH, 8)
    c.outline(0)
    return c


@frame('weights', 'hoop')
def weights(v):
    c = Can()
    if v == 0:
        box(c, 14, 5, 4, 'red', 3, 2, 4)
        c.put(c.rect(-9, -9, 18, 1), 'ink', 7, SOUTH, 12, .6)
        for x in (-9, 6):
            c.put(c.rect(x, -12, 3, 7), 'ink', 3, SOUTH, 14, .4)
        c.put(c.rect(-5, -8, 1, 8) | c.rect(4, -8, 1, 8), 'ink', 5, SOUTH, 8)
    else:
        c.put(c.rect(0, -30, 2, 34), 'ink', 6, SOUTH, ('up', 4))
        c.put(c.rrect(-7, -38, 16, 11, 1), 'ink', 9, SOUTH, 38)
        c.put(c.rect(-3, -33, 7, 5) & ~c.rect(-2, -32, 5, 3), 'red', 4, SOUTH, 38)
        c.put(c.rect(-3, -27, 7, 1), 'rust', 4, SOUTH, 32)
    c.outline(0)
    return c


@frame('laundry_pile', 'uniform', 'spoon', 'sheet', 'hook', 'cake', 'file', 'poster_roll', 'duck', 'ledger', 'deeds')
def item(v):
    c = Can()
    gl = (40, 36, 24)
    if v == 0:
        c.leaves([(-4, 1, 5), (4, 1, 5), (0, -3, 5)], 'ink', 8, base=6, seed=2, marks=.5)
    elif v == 1:
        c.box(-7, 4, 14, 3, 7, 'navy', 4, 2)
        c.put(c.rect(-2, -5, 4, 5), 'ink', 8, UP, 4)
        c.put(c.rect(2, -4, 2, 2), 'gold', 5, UP, 4, .7, gl, False)
        c.box(-4, -5, 8, 3, 3, 'navy', 3, 1, z0=3)
    elif v == 2:
        c.put(c.ell(-4, -4, 2.6, 2), 'ink', 8, (0, .5, .8), 3, .8, gl, False)
        c.put(c.line([(-2, -3), (6, 1)], 2), 'ink', 7, (0, .5, .8), 3, .8, gl, False)
    elif v == 3:
        c.box(-6, 4, 12, 4, 6, 'ink', 9, 7)
        c.shade(c.rect(-6, 1, 12, 1) | c.rect(-1, -6, 1, 6), -1)
        c.light(c.rect(-6, -6, 12, 6), gl, False)
    elif v == 4:
        c.put(c.curve(lambda t: (4 * np.cos(t), -4 + 4 * np.sin(t)), -.4, 3.6, 2), 'ink', 7, (0, .5, .8), 4, .8, gl, False)
        c.put(c.line([(4, -5), (4, -11)], 2) | c.ell(4.5, -12, 1.8), 'ink', 7, (0, .5, .8), 6, .8, gl, False)
    elif v == 5:
        c.cyl(0, 4, 6, 6, 'coral', 5, 6, .6)
        c.put(c.ell(0, -2, 1.6), 'red', 4, UP, 8, .4, (90, 20, 20), False)
        for x in (-4, -1, 2, 4):
            c.put(c.rect(x, 0, 1, 2), 'ink', 9, SOUTH, 4)
    elif v == 6:
        c.put(c.line([(-6, 1), (3, -5)], 2), 'ink', 7, (0, .5, .8), 3, .6, gl, False)
        c.put(c.line([(3, -5), (6, -7)], 3), 'wood', 5, (0, .5, .8), 3, 0, gl, False)
    elif v == 7:
        c.put(c.line([(-6, 1), (5, -4)], 4), 'sand', 6, (0, .5, .8), 3, 0, gl, False)
        c.put(c.line([(-1, -1), (0, -2)], 4), 'red', 4, (0, .5, .8), 3)
    elif v == 8:
        c.ball(0, -2, 5, 'gold', 4, 4, 4)
        c.ball(3, -7, 3.4, 'gold', 5, base=4)
        c.put(c.rect(6, -7, 3, 1), 'red', 4, SOUTH, 9)
        c.put(c.rect(4, -8, 1, 1), 'ink', 0, SOUTH, 10)
    elif v == 9:
        c.box(-6, 4, 12, 4, 7, 'red', 3, 2)
        c.put(c.rect(-3, -4, 6, 1) | c.rect(-3, -2, 6, 1), 'gold', 5, UP, 5, .6, (90, 60, 10), False)
    else:
        c.box(-6, 4, 12, 3, 8, 'sand', 6, 4)
        c.put(c.rect(-4, -5, 8, 1) | c.rect(-4, -3, 6, 1), 'ink', 4, UP, 4)
        c.put(c.ell(3, 0, 1.6), 'red', 4, UP, 4, 0, (110, 20, 20), False)
    c.outline(0)
    return c


@frame('coil')
def coil(v):
    c = Can()
    for k, r in enumerate((6, 4)):
        c.put(c.curve(lambda t: (r * np.cos(t), -1 + r * .7 * np.sin(t)), 0, 6.28, 2), 'sand', 6 + k, UP, 3 + k, .2)
    c.put(c.line([(4, 1), (8, 3)], 2), 'sand', 5, UP, 2)
    c.put(c.line([(-1, -6), (-1, -10), (2, -11)], 2), 'ink', 7, (0, .5, .8), 6, .8, (40, 36, 24), False)
    c.outline(0)
    return c


@frame('slots_0', 'slots_1')
def slots(v):
    c = Can()
    box(c, 13, 7, 18, 'red', 4, 3, gloss=.4)
    c.put(c.rect(-5, -11, 10, 5), 'ink', 9, SOUTH, 14, .3, (120, 110, 100), True)
    for k, x in enumerate((-4, -1, 2)):
        c.put(c.rect(x, -10, 2, 3), ('red', 'gold', 'leaf')[(k + v) % 3], 4, SOUTH, 14, 0, (150, 90, 40), True)
    c.put(c.rect(-5, -17, 10, 3), 'gold', 5, SOUTH, 20, 0, (255, 190, 80) if v == 0 else (255, 90, 160), True)
    c.put(c.rect(-5, -3, 10, 2), 'ink', 2, UP, 8)
    c.put(c.rect(6, -8, 1, 5) | c.rect(6, -10, 2, 2), 'gold', 5, SOUTH, 12, .7)
    c.outline(0)
    return c


@frame('roulette', 'cards')
def roulette(v):
    c = Can()
    c.box(-8, 7, 16, 7, 14, 'leaf', 4, 2)
    c.shade(c.rect(-8, -14, 16, 1), -1)
    c.put(c.rect(-8, 0, 16, 1), 'wood', 4, SOUTH, 7)
    if v == 0:
        c.put(c.ell(0, -7, 6, 5), 'wood', 3, UP, 9, .6)
        for a in range(0, 360, 30):
            t = np.radians(a)
            c.put(c.ell(np.cos(t) * 4.4, -7 + np.sin(t) * 3.6, 1.1), 'red' if a % 60 else 'ink', 3 if a % 60 else 1, UP, 9, .5)
        c.put(c.ell(0, -7, 1.6), 'gold', 5, UP, 10, .8)
    else:
        for x, y in ((-5, -10), (-1, -9), (3, -11)):
            c.put(c.rect(x, y, 3, 4), 'ink', 9, UP, 8)
            c.put(c.rect(x + 1, y + 1, 1, 1), 'red', 4, UP, 8)
        for x, col in ((-5, 'red'), (-2, 'navy'), (2, 'gold')):
            c.put(c.ell(x, -3, 1.4, 1), col, 4, UP, 9)
    c.outline(0)
    return c


@frame('statue_in', 'vase')
def statue(v):
    c = Can()
    if v == 0:
        c.box(-6, 6, 12, 7, 8, 'stone', 5, 3)
        c.cyl(0, -4, 3.4, 9, 'ink', 8, None, .5, z0=8, gloss=.4)
        c.ball(0, -16, 3.6, 'ink', 8, base=4, gloss=.4)
        c.put(c.line([(3, -11), (7, -15)], 2), 'ink', 8, SOUTH, 18)
    else:
        c.cyl(0, 4, 4, 9, 'navy', 5, None, .5, r2=2.4, gloss=.7)
        c.put(c.ell(0, -5, 3, 1.4), 'navy', 6, UP, 10, .7)
        c.shade(c.rect(-3, -1, 7, 1), 1)
        c.put(c.ell(0, -9, 3.4, 3), 'pink', 4, SOUTH, 14)
        c.put(c.ell(-2, -11, 1.8) | c.ell(2, -11, 1.6), 'coral', 5, SOUTH, 16)
    c.outline(0)
    return c


@frame('piano', 'tv', 'bath', 'pool_chair', 'fire_in_0', 'fire_in_1')
def rich(v):
    c = Can()
    if v == 0:
        box(c, 16, 9, 10, 'ink', 3, 1, gloss=.8)
        c.put(c.rect(-7, -4, 14, 2), 'ink', 9, UP, 9)
        for x in range(-6, 7, 2):
            c.put(c.rect(x, -4, 1, 1), 'ink', 0, UP, 9)
    elif v == 1:
        box(c, 15, 5, 5, 'wood', 4, 2)
        c.put(c.rect(-7, -13, 14, 9), 'ink', 1, SOUTH, 14)
        c.put(c.rect(-6, -12, 12, 7), 'cyan', 4, SOUTH, 14, .6, (50, 130, 150), True)
        c.shade(c.rect(-6, -9, 12, 1), 1)
    elif v == 2:
        box(c, 16, 9, 7, 'ink', 9, 7, gloss=.6)
        c.put(c.rrect(-6, -9, 12, 6, 2), 'cyan', 4, UP, 6, .8)
        c.put(c.ell(3, -7, 2, 1.4), 'gold', 4, UP, 8)
    elif v == 3:
        c.box(-5, 8, 10, 3, 18, 'coral', 5, 3)
        c.shade(c.rect(-5, -4, 10, 1) | c.rect(-5, 0, 10, 1), -1)
        c.put(c.rect(-4, -12, 8, 4), 'ink', 9, UP, 5)
    else:
        box(c, 16, 6, 14, 'stone', 4, 2)
        c.put(c.rect(-5, -6, 10, 10), 'ink', 0, SOUTH, 6)
        k = v - 4
        c.put(c.poly([(-4, 4), (-3 + k, -2), (-1, 0), (1 - k, -5), (2, -1), (4, 4)]), 'rust', 5, SOUTH, 5, 0, (255, 130, 40), False)
        c.put(c.poly([(-2, 4), (0, -1 + k), (2, 4)]), 'gold', 5, SOUTH, 5, 0, (255, 220, 120), False)
    c.outline(0)
    return c


@frame('trunk', 'seat_l', 'seat_r', 'lantern_in')
def wagon(v):
    c = Can()
    if v == 0:
        box(c, 15, 8, 9, 'rust', 4, 3)
        c.put(c.rect(-5, -11, 2, 17) | c.rect(4, -11, 2, 17), 'gold', 3, SOUTH, 9, .5)
        c.put(c.rect(-1, -3, 3, 3), 'gold', 5, SOUTH, 7, .7)
    elif v in (1, 2):
        c.box(-6, 6, 12, 5, 9, 'red', 3, 2)
        c.box(-7 if v == 1 else 4, 6, 3, 12, 9, 'red', 4, 2)
    else:
        c.put(c.rect(-3, -3, 6, 7), 'gold', 5, SOUTH, 6, 0, (255, 190, 80), False)
        c.put(c.rect(-4, -5, 8, 2) | c.rect(-4, 4, 8, 1), 'ink', 4, SOUTH, 9)
    c.outline(0)
    return c


@frame('bullet', 'bullet_hot')
def bullet(v):
    c = Can()
    c.put(c.rect(-1, -1, 3, 2), 'gold' if v == 0 else 'red', 6, UP, 9, 0, (255, 230, 150) if v == 0 else (255, 120, 90), False)
    return c


@frame('mat', 'arrow_out')
def mat(v):
    c = Can()
    if v == 0:
        c.put(c.rect(-8, -8, 16, 16), 'olive', 2, UP, 0)
        c.shade(c.rect(-7, -7, 14, 14), 1)
    else:
        c.put(c.poly([(-6, -4), (0, 4), (6, -4), (0, 0)]), 'gold', 5, UP, 0, 0, (255, 196, 70), False)
    return c


def build(only=None):
    out = {}
    for name, v in OUT.items():
        if only and not any(name.startswith(o) for o in only):
            continue
        s = v if isinstance(v, Sprite) else v[0](v[1])
        out[name] = s.sprite() if hasattr(s, 'sprite') else s
    return out


if __name__ == '__main__':
    args = sys.argv[1:]
    sheet = None
    if '--sheet' in args:
        k = args.index('--sheet')
        sheet = args[k + 1]
        del args[k:k + 2]
    sprites = build(args or None)
    if sheet:
        preview(sprites, sheet, 3, max(1, min(16, 1900 // (3 * (4 + max(s.w for s in sprites.values()))))))
    if not args:
        save_atlas('inside', sprites, width=1024)
        print(len(sprites), 'sprites')

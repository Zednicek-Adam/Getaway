"""Pictures for the illustrated scenes: public/art/scenes/*.png and index.json.

    python tools/art/scenes.py [skyline drive call blueprint office dawn]
"""
import json
import os
import sys

import numpy as np

from cin_city import BODY, BUILD, DAWN, DEEP, EDGE, LAMPS, NIGHT, SNOW, Strip, b_docks, bush, palm, pine
from cin_kit import FULL, ROOT, Paint, c, over, pack, ramp, save, unpack

OUT = os.path.join(ROOT, 'public', 'art', 'scenes')
INDEX = os.path.join(OUT, 'index.json')
META = {}
SIZE = [0]
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32


def out(name, a, **meta):
    """Save, cropped to what is drawn. x, y in the index say where the crop sat."""
    a = a if a.ndim == 2 else a
    m = a > 0
    if meta.pop('crop', True) and m.any():
        ys, xs = np.nonzero(m)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    else:
        x0, x1, y0, y1 = 0, a.shape[1], 0, a.shape[0]
    SIZE[0] += save(os.path.join(OUT, name + '.png'), a[y0:y1, x0:x1], colors=min(256, len(np.unique(a)) + 1))
    META[name] = dict(x=int(x0), y=int(y0), w=int(x1 - x0), h=int(y1 - y0), **meta)


def lights(name, z, **meta):
    """Three groups of lights under one another."""
    m = (z.l > 0).any(0)
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    a = np.concatenate([z.l[g, y0:y1, x0:x1] for g in range(3)])
    SIZE[0] += save(os.path.join(OUT, name + '.png'), a, colors=min(256, len(np.unique(a)) + 1))
    META[name] = dict(x=int(x0), y=int(y0), w=int(x1 - x0), h=int(y1 - y0), groups=3, **meta)


def bands(w, h, stops, wob=0.0, seed=1):
    """A sky: palette colours at given heights, melted together with an ordered dither."""
    ys = np.arange(h)[:, None] / h
    pos = np.array([s[0] for s in stops])
    v = np.interp(ys, pos, np.arange(len(stops)))
    v = np.repeat(v, w, 1)
    if wob:
        r = np.random.RandomState(seed)
        xs = np.arange(w)
        for k in range(1, 5):
            v = v + wob / k * np.sin(xs[None] * k * 2 * np.pi / w + r.rand() * 6)
    th = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]
    # flat bands with a narrow dithered seam read as painted, a full dither as noise
    f = np.clip((v % 1 - .5) * 2.6 + .5, 0, 1)
    i = np.clip(np.floor(v) + (f > th), 0, len(stops) - 1).astype(int)
    lut = np.array([pack(s[1]) for s in stops])
    return lut[i].astype(np.int32)


# ---- the city across the water ----------------------------------------------------------------------

def region(name, w, h, seed, plan):
    z = Strip(w, h, seed)
    plan(z, h, LAMPS[name])
    out('city_' + name, z.print(NIGHT), base=h)
    m = META['city_' + name]
    day = z.print(DAWN)[m['y']:m['y'] + m['h'], m['x']:m['x'] + m['w']]
    SIZE[0] += save(os.path.join(OUT, 'dawn_' + name + '.png'), day, colors=16)
    META['dawn_' + name] = dict(m)
    lights('lit_' + name, z, base=h)


def row(z, name, L, xs, b, s=1, d=1):
    for x in xs:
        BUILD[name](z, x, b, s, d, L)


def fill(z, name, L, x0, x1, b, s=1, d=1, gap=0):
    x = x0
    while x < x1:
        x += BUILD[name](z, x, b, s, d, L) + gap * s


def skyline():
    def old(z, b, L):
        fill(z, 'old', L, 2, 128, b - 5, 1, 0, 0)
        BUILD['old'](z, 64, b - 2, 1, 1, L, 'church')
        fill(z, 'old', L, 0, 60, b, 1, 1, 1)
        fill(z, 'old', L, 78, 126, b, 1, 1, 1)

    def docks(z, b, L):
        fill(z, 'docks', L, 34, 118, b, 1, 1, 1)
        BUILD['docks'](z, 2, b, 1, 1, L, 'crane')
        BUILD['docks'](z, 42, b, 1.2, 1, L, 'crane')
        BUILD['docks'](z, 76, b + 1, .9, 2, L, 'ship')

    def frost(z, b, L):
        # the mountain, with snow on it
        z.mask(lambda p: p.blob([(0, 130, 's'), (24, 96), (52, 74), (76, 40), (92, 18), (104, 8, 's'), (120, 28), (140, 44), (162, 74), (190, 92), (230, 130, 's')]), 0, b - 130, 230, 130, 0)
        z.mask(lambda p: p.blob([(82, 34, 's'), (92, 18), (104, 8, 's'), (120, 28), (138, 43, 's'), (128, 42), (122, 50, 's'), (114, 38), (106, 52, 's'), (100, 38), (90, 46, 's')]), 0, b - 130, 230, 130, 0, SNOW)
        for x, y in ((40, 40), (66, 58), (120, 66), (92, 34), (150, 42), (22, 22), (176, 26), (128, 28), (60, 20)):
            BUILD['frost'](z, x, b - y, .8, 0, L)
        for x, y in ((56, 46), (84, 52), (112, 40), (142, 54), (166, 34), (34, 30), (108, 78), (80, 76)):
            pine(z, x, b - y, .8, 0, 13)
        for i in range(9):          # the lift
            z.lamp(30 + i * 9, b - 34 - i * 8.4, 1, 1, L[1], i % 3)

    def foundry(z, b, L):
        for x, s in ((8, 1.35), (26, 1.6), (44, 1.2), (98, 1.3)):
            BUILD['foundry'](z, x, b - 4, s, 0, L, 'stack')
        BUILD['foundry'](z, 62, b, 1.4, 1, L, 'furnace')
        fill(z, 'foundry', L, 2, 58, b, 1, 1, 1)
        fill(z, 'foundry', L, 92, 108, b, 1, 1, 1)

    def downtown(z, b, L):
        for x in (4, 34, 62, 88, 124, 150, 176):
            BUILD['downtown'](z, x, b - 3, 1.12, 0, L)
        for x in (18, 48, 132, 162):
            BUILD['downtown'](z, x, b, .86, 1, L)

    def garden(z, b, L):
        fill(z, 'garden', L, 0, 34, b, 1, 1, 0)
        BUILD['garden'](z, 32, b, 1, 1, L, 'dome')
        fill(z, 'garden', L, 84, 118, b, 1, 1, 0)

    def neon(z, b, L):
        fill(z, 'neon', L, 4, 118, b - 3, 1.05, 0, 2)
        BUILD['neon'](z, 46, b, 1.25, 1, L, 'flamingo')
        for x in (0, 26, 84, 108):
            BUILD['neon'](z, x, b, .8, 1, L)

    def beach(z, b, L):
        BUILD['beach'](z, 60, b - 2, 1.05, 0, L, 'wheel')
        fill(z, 'beach', L, 0, 70, b, 1, 1, 3)
        fill(z, 'beach', L, 92, 130, b, .9, 1, 3)
        for x in (30, 78, 90, 126):
            palm(z, x, b, 1, 1, 20)
        z.rect(100, b - 5, 60, 2, 1)        # the pier
        for x in range(102, 160, 7):
            z.rect(x, b - 4, 1, 4, 1)
            z.lamp(x, b - 8, 1, 1, L[1], x % 3)

    def desert(z, b, L):
        z.mask(lambda p: p.blob([(0, 60, 's'), (10, 44), (18, 14, 's'), (52, 11, 's'), (58, 36), (66, 42, 's'), (72, 26, 's'), (98, 24, 's'), (106, 48), (130, 60, 's')]), 20, b - 62, 130, 62, 0)
        for x, y, w in ((40, 48, 30), (94, 35, 22)):
            z.rect(x, b - y, w, 1, 0, EDGE)
        BUILD['desert'](z, 30, b, 1.1, 1, L, 'tower')
        BUILD['desert'](z, 62, b, 1, 1, L, 'sign')
        fill(z, 'desert', L, 0, 26, b, 1, 1, 3)
        fill(z, 'desert', L, 84, 130, b, 1, 1, 3)

    region('old', 140, 100, 4, old)
    region('docks', 140, 80, 7, docks)
    region('frost', 232, 150, 3, frost)
    region('foundry', 124, 120, 5, foundry)
    region('downtown', 210, 150, 12, downtown)
    region('garden', 124, 60, 6, garden)
    region('neon', 136, 110, 9, neon)
    region('beach', 162, 90, 8, beach)
    region('desert', 150, 80, 2, desert)

    # ground that never lights up, wide enough for any screen
    z = Strip(1024, 26, 3, wrap=True)
    r = z.r
    x = 0
    while x < 1024:
        k = r.randint(4)
        if k == 0:
            bush(z, x, 24, 1, 0, r.randint(8, 16), r.randint(5, 11))
            x += 8
        elif k == 1:
            pine(z, x, 24, .8, 0, r.randint(9, 15))
            x += 7
        else:
            w = r.randint(8, 18)
            z.rect(x, 24 - r.randint(5, 12), w, 14, 0)
            x += w + r.randint(0, 5)
    z.rect(0, 22, 1024, 4, 1)
    z.rect(0, 25, 1024, 1, 2)
    out('shore', z.print(NIGHT), base=26)
    SIZE[0] += save(os.path.join(OUT, 'shore_dawn.png'), z.print(DAWN)[META['shore']['y']:], colors=16)
    META['shore_dawn'] = dict(META['shore'])

    tower_small()

    # skies: the bottom row is the horizon
    out('sky', bands(960, 420, [(0, c('ink', 0)), (.20, c('ink', 0)), (.42, c('navy', 0)), (.62, c('ink', 1)), (.76, c('purple', 1)), (.87, c('ink', 3)), (.95, c('purple', 3)), (1, c('purple', 3))], .07), crop=False)
    out('sky_dawn', bands(960, 420, [(0, c('navy', 3)), (.18, c('purple', 3)), (.36, c('purple', 4)), (.52, c('pink', 5)), (.66, c('coral', 4)), (.78, c('coral', 5)), (.88, c('gold', 5)), (.96, c('gold', 6)), (1, c('sand', 6))], .07), crop=False)

    p = Paint(32, 32)               # a thin moon: the only other round light up there must not rival the eye
    p.flat(p.oval(16, 16, 12), c('ink', 2))
    p.flat(p.oval(16, 16, 12) & ~p.oval(20.4, 13, 11.4), c('sand', 6))
    p.flat(p.oval(16, 16, 12) & ~p.oval(19, 14, 11.6) & p.oval(20.4, 13, 11.4), c('stone', 4))
    out('moon', p.down())

    for name, cols, seed in (('cloud', (c('ink', 1), c('ink', 2), c('navy', 1)), 4), ('cloud_dawn', (c('purple', 4), c('coral', 4), c('coral', 6)), 4)):
        r = np.random.RandomState(seed)
        p = Paint(420, 60, pad=8)
        for k in range(9):          # long flat banks with a lit belly
            x, y, w = r.randint(90, 330), r.randint(12, 48), r.randint(50, 120)
            m = np.zeros_like(p.a, bool)
            for q in range(6):
                m |= p.oval(x + (q - 2.5) * w / 6, y - abs(np.sin(q * 1.7 + k)) * 3, w / 5, 3.2 + (q % 3))
            m &= p.rect(-8, -8, 430, y + 2)
            p.flat(m, cols[0])
            p.flat(m & ~p.shift(m, 0, -1.5), cols[1])
            p.flat(m & ~p.shift(m, 0, 1.2) & p.rect(x - w * .3, 0, x + w * .3, 60), cols[2])
        out(name, p.down(), crop=False)


def tower_small():
    """Voss Tower at skyline size: 60 x 214, standing on its bottom row."""
    w, h = 60, 214
    a = np.zeros((h, w), np.int32)
    def r(x, y, ww, hh, col):
        a[max(0, y):y + hh, max(0, x):x + ww] = pack(col)
    body, edge, seam, deep = c('ink', 2), c('ink', 4), c('ink', 1), c('ink', 0)
    r(12, 60, 36, 154, body)
    r(6, 118, 48, 96, body)
    r(2, 170, 56, 44, body)
    for x, y, hh in ((12, 60, 58), (6, 118, 52), (2, 170, 44)):
        r(x, y, 2, hh, edge)
    r(12, 60, 36, 1, edge); r(6, 118, 6, 1, edge); r(48, 118, 6, 1, edge); r(2, 170, 4, 1, edge); r(54, 170, 4, 1, edge)
    for y in range(66, 214, 6):
        r(14 if y < 118 else 8 if y < 170 else 4, y, 32 if y < 118 else 44 if y < 170 else 52, 1, seam)
    for x in (22, 37):
        r(x, 62, 1, 152, seam)
    r(46, 61, 2, 57, deep); r(52, 119, 2, 51, deep); r(56, 171, 2, 43, deep)
    # head: a collar and a ring that holds the eye
    p = Paint(60, 70, pad=4)
    p.shade(p.oval(30, 30, 25), ramp('ink', 1, 3, 5), R=9)
    p.flat(p.oval(30, 30, 19), c('ink', 0))
    p.shade(p.blob([(14, 52, 's'), (46, 52, 's'), (49, 62, 's'), (11, 62, 's')]), ramp('ink', 1, 2, 4), R=5)
    p.flat(p.line([(30, 6), (30, -4)], 1.6), c('ink', 4))
    a[:70] = over(a[:70], p.down())
    r(18, 55, 24, 4, c('ink', 0))
    out('tower', a, crop=False)
    # what shines: its own power
    g = np.zeros((h, w), np.int32)
    p = Paint(60, 70, pad=4)
    p.flat(p.oval(30, 30, 20.4) & ~p.oval(30, 30, 18.6), c('cyan', 5))
    g[:70] = p.down()
    p = Paint(26, 26, pad=4)
    p.flat(p.oval(13, 13, 11), c('cyan', 5))
    p.flat(p.oval(13, 13, 12.4) & ~p.oval(13, 13, 11), c('cyan', 3))
    p.flat(p.oval(13, 13, 5), c('ink', 0))
    p.flat(p.oval(16.4, 9.6, 1.6), c('ink', 9))
    out('tower_iris', p.down(), crop=False)
    g[62:214, 29:31] = pack(c('cyan', 5))
    g[62:214, 28] = pack(c('cyan', 2))
    g[62:214, 31] = pack(c('cyan', 2))
    out('tower_glow', g, crop=False)


# ---- driving, seen from the side --------------------------------------------------------------------

def car_side(cols, glass, chrome, heads=0, dark=False, stripe=None, police=False):
    """The Wren, 132 x 50, facing right, wheels apart. The same shape in two lights."""
    p = Paint(132, 50, pad=8)
    if heads:           # two people, seen through the glass
        p.flat(p.poly([(30, 21), (41, 9), (69, 8.5), (84, 21)]), glass[1])
        for x, y, k in ((48, 15, 0), (67, 15, 1)):
            p.flat(p.oval(x, y - 1, 4.0, 4.6), glass[0])
            p.flat(p.blob([(x - 6.5, 24, 's'), (x - 5, 19.4), (x, 18), (x + 5, 19.4), (x + 6.5, 24, 's')]), glass[0])
            if k == 0:  # June's hair, moving about in the wind
                p.flat(p.blob([(x + 3, y - 5), (x - 2, y - 6.6), (x - 6.4, y - 3), (x - 8, y + 1.4, 's'), (x - 3, y + 2.4)]), glass[0])
        hole = p.a > 0
    body = p.blob([(4, 36, 's'), (4.6, 26), (8, 22), (24, 20.4), (31, 12), (39, 6.6), (54, 5.2), (70, 6.2), (79, 12), (88, 20), (108, 21.4), (121, 24), (126, 29), (127, 36, 's'),
                   (124, 40.6, 's'), (8, 40.6, 's')])
    arch = p.oval(28.5, 39, 11.6) | p.oval(103, 39, 11.6)
    win = p.poly([(31, 20), (42, 9.6), (54.4, 8.8), (54.4, 20)]) | p.poly([(57.4, 20), (57.4, 8.8), (69, 9.4), (83, 20)])
    keep = p.a.copy() if heads else None
    p.shade(body & ~arch, cols, R=13, cuts=[.05, .34, .66, .95], light=np.array([.25, -.75, .6]), soft=1.4)
    p.flat(body & ~arch & p.rect(0, 33.6, 132, 42), cols[1])                       # sill, turned to the road
    p.flat(body & ~arch & p.rect(0, 38.6, 132, 42), cols[0])
    p.flat(p.line([(6, 25.4), (60, 24.2), (122, 26.4)], 1.1) & body & ~arch, cols[4])      # the crease along the side
    if stripe:
        p.flat(p.line([(6, 29.6), (60, 28.8), (124, 30.4)], 2.6) & body & ~arch, stripe)
    if police:          # white doors and a light bar
        p.flat(p.poly([(33, 21), (86, 21), (86, 38), (33, 38)]) & body & ~arch & ~win, police)
        p.shade(p.rect(48, 1.4, 66, 6.4), ramp('navy', 2, 4, 5), R=3)
    p.flat(p.line([(5, 33.2), (126, 33.2)], 1.3) & body & ~arch, chrome)
    p.flat(p.line([(56, 20), (56.6, 33), (55, 38)], .9), cols[0])
    p.flat(p.line([(86, 21), (87, 32), (85, 38)], .9), cols[0])
    p.flat(p.rect(59, 25.6, 65, 27), chrome)
    if heads:
        p.a[win] = keep[win]
    else:
        p.shade(win, glass, R=9, cuts=[.3, .72][:len(glass) - 1])
        p.flat(win & (p.line([(38, 21), (47, 6)], 2.4) | p.line([(64, 21), (71, 6)], 3)), glass[-1])
    p.flat(p.grow(win, .9) & ~win & body, cols[1])
    p.flat(p.line([(41, 6.3), (55, 4.9), (70, 6.0)], 1.3), cols[4])
    p.flat(p.rect(2, 34, 9, 37.4) | p.rect(122, 34, 129, 37.4), chrome)             # bumpers
    p.flat(arch & p.rect(0, 28, 132, 41) & body, c('ink', 0))
    p.flat(p.rect(121.6, 25.6, 126.4, 31), c('gold', 6) if not dark else c('gold', 5))
    p.flat(p.rect(4, 25.4, 7.4, 31), c('red', 4) if not dark else c('red', 3))
    p.flat(p.line([(84, 20), (86, 15.6)], 2.6, 2), cols[2])                         # mirror
    return p.down()


def drive():
    night = [c('ink', 0), c('ink', 1), c('ink', 2), c('ink', 3), c('ink', 5)]
    day = [c('brick', 1), c('red', 2), c('red', 3), c('red', 4), c('red', 6)]
    out('car_dark', car_side(night, [c('ink', 0), c('ink', 1), c('ink', 2)], c('ink', 4), dark=True, stripe=c('ink', 4)), crop=False)
    out('car_lit', car_side(day, [c('navy', 1), c('navy', 3), c('navy', 5)], c('ink', 9), stripe=c('sand', 6)), crop=False)
    out('rook_dark', car_side(night, [c('ink', 0), c('ink', 1), c('ink', 2)], c('ink', 4), dark=True, police=c('ink', 4)), crop=False)
    out('rook_lit', car_side([c('ink', 0), c('ink', 1), c('ink', 2), c('ink', 3), c('ink', 6)], [c('navy', 1), c('navy', 3), c('navy', 5)], c('ink', 8), police=c('ink', 8)), crop=False)
    p = Paint(20, 14, pad=4)        # a folder with an eye on it, under a wiper
    p.shade(p.poly([(2, 11), (12, 1), (18, 3), (9, 13)]), ramp('ink', 7, 9), R=2)
    p.flat(p.oval(10.4, 7, 2), c('cyan', 3))
    out('folder', p.down(), crop=False)
    dawnc = [c('purple', 1), c('red', 2), c('red', 3), c('red', 5), c('coral', 6)]
    out('car_two', car_side(dawnc, [c('purple', 0), c('coral', 5)], c('coral', 6), heads=2, stripe=c('sand', 6)), crop=False)
    ws = []
    for k in range(4):
        p = Paint(22, 22, pad=2)
        p.flat(p.oval(11, 11, 10), c('ink', 0))
        p.flat(p.oval(11, 11, 10) & ~p.oval(11, 12, 9.4), c('ink', 2))
        p.flat(p.oval(11, 11, 6), c('ink', 5))
        for q in range(5):
            t = q * 2 * np.pi / 5 + k * np.pi / 10
            p.flat(p.line([(11, 11), (11 + np.cos(t) * 6, 11 + np.sin(t) * 6)], 1.7), c('ink', 1))
        p.flat(p.oval(11, 11, 1.7), c('ink', 8))
        ws.append(p.down(False))
    out('wheels', np.concatenate(ws, 1), crop=False)

    # one lamp post for all; the bulb is lit by code in the region's colour
    p = Paint(40, 150, pad=4)
    p.flat(p.rect(17, 20, 20.4, 150), c('ink', 1))
    p.flat(p.rect(17, 20, 18.2, 150), c('ink', 3))
    p.flat(p.rect(14.6, 138, 23, 150), c('ink', 1))
    p.flat(p.line([(18.6, 24), (20, 12), (30, 9)], 2.4), c('ink', 1))
    p.flat(p.blob([(25, 9, 's'), (31, 5.6), (38, 9, 's'), (37, 12.4, 's'), (26, 12.4, 's')]), c('ink', 2))
    out('pole', p.down(), crop=False)

    plans = dict(
        old=(['church'], .0), docks=(['crane'], .3), frost=([], .4), foundry=(['stack', 'furnace', 'stack'], .1), neon=(['flamingo'], .1), beach=([], .5),
        desert=(['sign', 'tower'], .9), garden=(['dome'], .2), downtown=([], .1))
    for i, (name, (special, gap)) in enumerate(plans.items()):
        L = LAMPS[name]
        hs = {'frost': 190, 'downtown': 190}.get(name, 150)
        z = Strip(640, hs, 20 + i, wrap=True)
        r = z.r
        if name == 'frost':
            for x, hh, w in ((40, 120, 260), (250, 150, 320), (470, 110, 280)):
                z.tri(x, hs - hh, w, hh, 0, edge=False)
                z.tri(x + w * .37, hs - hh, w * .26, hh * .26, 0, SNOW, edge=False)
        if name == 'desert':
            for x, hh, w in ((20, 52, 90), (180, 74, 60), (250, 40, 120), (440, 66, 84), (560, 38, 70)):
                z.rect(x, hs - hh, w, hh, 0)
                z.rect(x, hs - hh, w, 2, 0, EDGE)
                z.rect(x - 8, hs - hh * .5, w + 16, hh * .5, 0)
        x = 0
        lim = 640
        while x < lim - 20:
            if special and r.rand() < .22:
                x += BUILD[name](z, x, hs, 1.1, 0, L, special[r.randint(len(special))]) + 4
            else:
                x += BUILD[name](z, x, hs, 1.1 if name != 'downtown' else 1.4, 0, L) + r.rand() * gap * 60
            if name in ('beach',) and r.rand() < .6:
                palm(z, x, hs, 1.1, 0)
        out('far_' + name, z.print(NIGHT), crop=False)
        lights('farl_' + name, z)

        hm = 210
        z = Strip(900, hm, 40 + i, wrap=True)
        r = z.r
        x = 0
        n = 0
        while x < 860:
            sc = {'downtown': 1.7, 'neon': 2.1, 'garden': 2.6, 'desert': 2.6}.get(name, 2.6)
            n += 1
            if special and n % 4 == 2:
                x += BUILD[name](z, x, hm, sc * (.8 if name != 'desert' else 1), 1, L, special[(n // 4) % len(special)]) + 10
            elif gap > .25 and r.rand() < .5:
                if name == 'beach':
                    palm(z, x + 16, hm, 3.4, 1, 24)
                    x += 34
                elif name == 'frost':
                    pine(z, x + 14, hm, 3.6, 1, r.randint(15, 24))
                    x += 28
                else:
                    x += 60 * gap + 20
            else:
                x += BUILD[name](z, x, hm, sc, 1, L) + r.randint(4, 16) + gap * 30
        z.rect(0, hm - 5, 900, 5, 1, DEEP)
        out('mid_' + name, z.print({1: NIGHT[1]}), crop=False)
        lights('midl_' + name, z)

        near(name, 60 + i)
    roads()


def near(name, seed):
    """Big black shapes that rush past in front of everything."""
    z = Strip(1200, 130, seed, wrap=True)
    r = z.r
    b = 130
    for x in range(80, 1200, 400):
        x += r.randint(0, 120)
        if name == 'frost':
            pine(z, x, b, 7, 2, 17); pine(z, x + 60, b, 5, 2, 16)
        elif name == 'beach':
            palm(z, x, b, 5, 2, 22); bush(z, x + 46, b, 5, 2, 12, 5)
        elif name == 'garden':
            bush(z, x, b, 5, 2, 24, 12); bush(z, x + 80, b, 5, 2, 12, 18)
        elif name == 'docks':
            for q in range(4):
                z.rect(x + q * 44, b - 26, 10, 26, 2); z.rect(x + q * 44 - 3, b - 30, 16, 6, 2)
                for w in range(22):
                    z.rect(x + q * 44 + 10 + w * 1.6, b - 20 + 9 * np.sin(w / 21 * np.pi), 3, 3, 2)
        elif name == 'desert':
            for q, hh in ((0, 60), (90, 40)):
                z.rect(x + q, b - hh, 12, hh, 2); z.rect(x + q - 16, b - hh * .75, 8, hh * .4, 2); z.rect(x + q - 16, b - hh * .42, 18, 8, 2)
                z.rect(x + q + 20, b - hh * .9, 8, hh * .4, 2); z.rect(x + q + 10, b - hh * .56, 18, 8, 2)
        elif name == 'foundry':
            z.rect(x, b - 44, 150, 13, 2); z.rect(x + 20, b - 47, 8, 19, 2); z.rect(x + 110, b - 47, 8, 19, 2); z.rect(x + 50, b - 44, 13, 44, 2)
        elif name == 'old':
            z.rect(x, b - 26, 130, 26, 2)
            for q in range(5):
                z.rect(x + q * 28, b - 36, 9, 36, 2); z.rect(x + q * 28 - 2, b - 38, 13, 4, 2)
        else:
            z.rect(x, b - 30, 160, 5, 2); z.rect(x, b - 18, 160, 5, 2)
            for q in range(4):
                z.rect(x + 6 + q * 46, b - 34, 7, 34, 2)
    out('near_' + name, z.print(NIGHT), crop=False)


def roads():
    """Pavement, kerb and road, 256 x 120, one per kind of ground."""
    kinds = dict(city=(c('ink', 2), c('ink', 3), c('ink', 1), c('ink', 2), c('stone', 4)), snow=(c('ice', 0), c('ice', 1), c('navy', 1), c('navy', 2), c('ice', 1)),
                 sand=(c('rust', 1), c('rust', 2), c('brick', 0), c('purple', 1), c('gold', 1)), old=(c('purple', 1), c('stone', 1), c('ink', 1), c('ink', 3), c('ink', 2)))
    for name, (walk, kerb, tar, mark, dash) in kinds.items():
        a = np.zeros((120, 256), np.int32)
        r = np.random.RandomState(5)
        a[:] = pack(tar)
        a[:16] = pack(walk)
        for x in range(0, 256, 32):
            a[2:15, x] = pack(tar)
        a[15:18] = pack(kerb)
        a[18:20] = pack(c('ink', 0))
        if name == 'old':
            for y in range(24, 118, 7):
                for x in range((y // 7 % 2) * 8, 256, 16):
                    a[y, x + 1:x + 14] = pack(mark)
                    if r.rand() < .18:
                        a[y:y + 5, x + 1:x + 14] = pack(c('ink', 2))
        else:
            for _ in range(20):
                x, y, w = r.randint(0, 220), r.randint(26, 116), r.randint(8, 32)
                a[y, x:x + w] = pack(mark)
        if name != 'old':
            for x in range(8, 256, 64):
                a[56:59, x:x + 34] = pack(dash)
        out('road_' + name, a, crop=False)


# ---- June's window ----------------------------------------------------------------------------------

def call():
    import portraits as P2
    # June herself, cut out, warm light on her
    for who, reg in (('june', 'old'), ('voss', 'downtown')):
        fn = P2.PEOPLE[who][0]
        keyc = P2.PEOPLE[who][2]
        sheet = np.zeros((192, 384), np.int32)
        empty = np.zeros((96, 96), np.int32)
        for row_ in range(2):
            for m in range(4):
                a = P2.finish(fn(m, bool(row_)), P2.key(reg), keyc, empty)
                sheet[row_ * 96:row_ * 96 + 96, m * 96:m * 96 + 96] = a
        out(who + '_cut', sheet, crop=False)

    W, H = 196, 150
    p = Paint(W, H)
    # the room: warm near the lamp, cold in the corners
    p.flat(p.rect(-20, -20, W + 20, H + 20), c('purple', 0))
    for r_, col in ((104, c('purple', 1)), (80, c('brick', 0)), (58, c('brick', 1)), (36, c('rust', 1))):
        p.flat(p.oval(66, 60, r_ * 1.15, r_), col)
    for x in (8, 60, 112, 164):
        p.flat(p.line([(x, -10), (x, 160)], 1), c('purple', 0))
    # the door
    p.shade(p.blob([(126, 160, 's'), (126, 12, 's'), (130, 8, 's'), (184, 8, 's'), (188, 12, 's'), (188, 160, 's')]), ramp('ink', 1, 2, 3, 4), R=5)
    p.flat(p.rect(131, 14, 183, 160), c('ink', 2))
    p.flat(p.rect(133, 16, 181, 160), c('ink', 3))
    for i in range(8):
        x, y = 146 + (i % 2) * 22, 26 + (i // 2) * 17
        p.shade(p.blob([(x - 8, y - 6, 's'), (x + 8, y - 6, 's'), (x + 8, y + 6, 's'), (x - 8, y + 6, 's')]), ramp('ink', 2, 5, 7), R=3)
        p.flat(p.oval(x, y, 3.8), c('ink', 0))
    a = p.down(False)
    out('room', a, crop=False)

    # the radio she built, on the sill
    p = Paint(72, 74)
    p.flat(p.line([(52, 26), (60, 2)], 1.6), c('ink', 6))
    p.flat(p.line([(60, 2), (68, 8), (71, 20)], 1), c('rust', 4))
    p.shade(p.blob([(8, 28, 's'), (58, 26, 's'), (60, 62, 's'), (8, 64, 's')]), ramp('wood', 1, 2, 3, 4), R=5)
    p.flat(p.oval(22, 45, 11), c('wood', 0))
    p.shade(p.oval(22, 45, 9), ramp('ink', 1, 2, 4), R=6)
    for y in (39, 43, 47, 51):
        p.flat(p.line([(15, y), (29, y)], 1.1), c('ink', 0))
    p.flat(p.rect(36, 32, 56, 41), c('brick', 0))
    p.flat(p.rect(37, 33, 55, 40), c('gold', 4))
    p.flat(p.rect(47, 33, 48.4, 40), c('red', 3))
    for x in (39, 43, 51):
        p.flat(p.rect(x, 33, x + .8, 36), c('rust', 2))
    for x in (41, 52):
        p.shade(p.oval(x, 51, 4.4), ramp('ink', 1, 5, 7), R=4)
    for k in range(7):          # a coil wound on a jam jar
        p.flat(p.line([(30 + k * 2.4, 20 - k * .15), (31 + k * 2.4, 27)], 1.5), c('rust', 4 if k % 2 else 5))
    p.flat(p.line([(47, 23), (54, 20), (56, 26)], 1.2), c('leaf', 4))
    p.flat(p.line([(30, 24), (20, 19), (12, 28)], 1.2), c('red', 3))
    p.flat(p.rect(12, 56, 34, 60), c('ink', 8))        # masking tape with a name on it
    p.flat(p.line([(14, 58), (20, 57), (25, 59), (31, 57.4)], .9), c('ink', 2))
    out('radio', p.down(), crop=False)

    # outside: panels of the tower, tiled around the window
    a = np.zeros((96, 96), np.int32)
    a[:] = pack(c('ink', 2))
    a[0], a[:, 0] = pack(c('ink', 1)), pack(c('ink', 1))
    a[1], a[1:, 1] = pack(c('ink', 3)), pack(c('ink', 3))
    a[95], a[:, 95] = pack(c('ink', 0)), pack(c('ink', 0))
    for x, y in ((6, 6), (89, 6), (6, 89), (89, 89)):
        a[y:y + 2, x:x + 2] = pack(c('ink', 4))
    a[60:62, 14:40] = pack(c('ink', 1))
    out('panel', a, crop=False)
    tower_top()


def tower_top():
    """The head of the tower from close by, 300 x 460. The window is at 138..162, 300."""
    W, H = 300, 460
    p = Paint(W, H, s=3)
    ramp_ = ramp('ink', 1, 2, 3, 5)
    p.flat(p.rect(60, 200, 240, 480), c('ink', 2))
    p.flat(p.rect(60, 200, 66, 480), c('ink', 4))
    p.flat(p.rect(226, 200, 240, 480), c('ink', 1))
    for y in range(228, 480, 34):
        p.flat(p.rect(60, y, 240, y + 1.4), c('ink', 1))
        p.flat(p.rect(60, y + 1.4, 240, y + 2.4), c('ink', 3))
    for x in (106, 194):
        p.flat(p.rect(x, 200, x + 1.4, 480), c('ink', 1))
    p.shade(p.blob([(84, 196, 's'), (216, 196, 's'), (252, 222, 's'), (252, 236, 's'), (48, 236, 's'), (48, 222, 's')]), ramp_, R=9)
    p.shade(p.oval(150, 112, 98), ramp_, R=30, cuts=[.10, .42, .84])
    p.flat(p.oval(150, 112, 76), c('ink', 1))
    p.flat(p.oval(150, 112, 73), c('ink', 0))
    for k in range(24):
        t = k * np.pi / 12
        p.flat(p.oval(150 + np.cos(t) * 87, 112 + np.sin(t) * 87, 2), c('ink', 1))
    p.flat(p.line([(150, 16), (150, -16)], 5, 3), c('ink', 3))
    out('top', p.down(), crop=False)
    p = Paint(W, H, s=3)
    p.flat(p.oval(150, 112, 74.6) & ~p.oval(150, 112, 71.6), c('cyan', 5))
    p.flat(p.rect(148.4, 236, 151.6, 288), c('cyan', 5))
    p.flat(p.rect(148.4, 326, 151.6, 480), c('cyan', 5))
    out('top_glow', p.down(), crop=False)
    p = Paint(100, 100, s=3)
    p.flat(p.oval(50, 50, 46) & ~p.oval(50, 50, 43.6), c('cyan', 2))
    p.shade(p.oval(50, 50, 38), [c('cyan', 3), c('cyan', 4), c('cyan', 5)], R=22, cuts=[.3, .6], light=np.array([0, 0, 1.0]))
    p.flat(p.oval(50, 50, 16), c('ink', 0))
    p.flat(p.oval(62, 38, 6), c('ink', 9))
    out('iris', p.down(), crop=False)


# ---- the plan of the Long Night ---------------------------------------------------------------------

FONT = {
    'L': ['X..', 'X..', 'X..', 'X..', 'XXX'], 'O': ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'], 'N': ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'], 'G': ['XXX', 'X..', 'X.X', 'X.X', 'XXX'],
    'I': ['X', 'X', 'X', 'X', 'X'], 'H': ['X.X', 'X.X', 'XXX', 'X.X', 'X.X'], 'T': ['XXX', '.X.', '.X.', '.X.', '.X.'], ' ': ['..'] * 5, 'E': ['XXX', 'X..', 'XX.', 'X..', 'XXX'],
}


def write(a, x, y, text, col, k=1):
    for ch in text:
        g = FONT[ch]
        for j, line in enumerate(g):
            for i, q in enumerate(line):
                if q == 'X':
                    a[y + j * k:y + j * k + k, x + i * k:x + i * k + k] = pack(col)
        x += (len(g[0]) + 1) * k


def blueprint():
    W, H = 420, 280
    p = Paint(W, H, s=3, pad=8)
    bg, line, soft, pale = c('navy', 3), c('ice', 6), c('navy', 4), c('navy', 5)
    paper = p.blob([(6, 10, 's'), (210, 7), (412, 9, 's'), (415, 140), (413, 270, 's'), (210, 273), (8, 271, 's'), (5, 140)])
    p.flat(p.shift(paper, 4, 5), c('brick', 0))
    p.flat(paper, bg)
    for x in range(20, 412, 20):
        p.flat(p.line([(x, 0), (x, 280)], .5) & paper, soft)
    for y in range(20, 280, 20):
        p.flat(p.line([(0, y), (420, y)], .5) & paper, soft)
    p.flat(paper & ~p.grow(paper, -2), pale)
    # left: the nine regions and every wire going to the middle one
    cx, cy, s = 104, 150, 44
    for j in range(3):
        for i in range(3):
            x, y = cx + (i - 1) * (s + 8), cy + (j - 1) * (s + 8)
            m = p.rect(x - s / 2, y - s / 2, x + s / 2, y + s / 2)
            p.flat(m & ~p.grow(m, -1.4), line)
            if (i, j) != (1, 1):
                for q in ((-9, -9), (3, -9), (-9, 3), (3, 3)):
                    p.flat(p.rect(x + q[0], y + q[1], x + q[0] + 6, y + q[1] + 6), pale)
                dx, dy = cx - x, cy - y
                n = np.hypot(dx, dy)
                p.flat(p.line([(x + dx / n * 14, y + dy / n * 14), (cx - dx / n * 15, cy - dy / n * 15)], 1.6), c('gold', 4))
                ex, ey = cx - dx / n * 13, cy - dy / n * 13
                p.flat(p.poly([(ex, ey), (ex - dx / n * 6 - dy / n * 3.6, ey - dy / n * 6 + dx / n * 3.6), (ex - dx / n * 6 + dy / n * 3.6, ey - dy / n * 6 - dx / n * 3.6)]), c('gold', 4))
    p.flat(p.oval(cx, cy, 11) & ~p.oval(cx, cy, 9.4), line)
    p.flat(p.oval(cx, cy, 5), c('cyan', 5))
    # right, top: the hour. A half sun on the horizon and a clock beside it
    sx, sy = 268, 116
    p.flat(p.line([(212, sy), (324, sy)], 1.6), line)
    sun = p.oval(sx, sy, 24) & p.rect(0, 0, 420, sy)
    p.flat(sun & ~p.oval(sx, sy, 22), line)
    for k in range(7):
        t = np.pi + (k + .5) * np.pi / 7
        p.flat(p.line([(sx + np.cos(t) * 30, sy + np.sin(t) * 30), (sx + np.cos(t) * 40, sy + np.sin(t) * 40)], 1.6), line)
    kx, ky = 366, 92
    p.flat(p.oval(kx, ky, 25) & ~p.oval(kx, ky, 23), line)
    for k in range(12):
        t = k * np.pi / 6
        p.flat(p.line([(kx + np.cos(t) * 19, ky + np.sin(t) * 19), (kx + np.cos(t) * 22, ky + np.sin(t) * 22)], 1.4), line)
    p.flat(p.line([(kx, ky), (kx, ky + 12)], 2.2), line)
    p.flat(p.line([(kx, ky), (kx, ky - 17)], 1.6), line)
    p.flat((p.oval(kx, ky + 1, 32, 31) & ~p.oval(kx, ky, 29.4, 28.6)), c('red', 4))        # ringed in red pencil
    # right, bottom: afterwards
    for j in range(3):
        for i in range(3):
            x, y = 228 + i * 22, 162 + j * 22
            m = p.rect(x, y, x + 18, y + 18)
            p.flat(m, c('navy', 0))
            p.flat(m & ~p.grow(m, -1.2), pale)
    p.flat(p.line([(220, 152), (300, 234)], 3.4, 2.2), c('red', 4))
    p.flat(p.line([(300, 154), (220, 232)], 3.0, 2.4), c('red', 4))
    # and forever
    p.flat(p.line([(312, 193), (330, 193)], 1.8), line)
    p.flat(p.poly([(334, 193), (327, 188.6), (327, 197.4)]), line)
    for dx in (-13, 13):
        p.flat(p.oval(368 + dx, 193, 14, 11) & ~p.oval(368 + dx, 193, 10.6, 7.6), line)
    # his mark
    p.flat(p.oval(386, 248, 11) & ~p.oval(386, 248, 9.4), line)
    p.flat(p.oval(386, 248, 4.4), c('cyan', 5))
    a = p.down()
    write(a, 24, 28, 'THE LONG NIGHT', c('ice', 6), 4)
    out('plan', a, crop=False)

    # things left on the table
    p = Paint(80, 80)
    p.shade(p.oval(34, 40, 24), ramp('ink', 5, 7, 9), R=8)
    p.flat(p.oval(34, 40, 18.6), c('wood', 0))
    p.flat(p.oval(33, 41, 17), c('wood', 1))
    p.flat(p.line([(24, 34), (30, 30), (38, 31)], 1.6), c('wood', 3))
    p.shade(p.oval(62, 40, 9, 8) & ~p.oval(61, 40, 5, 4), ramp('ink', 5, 7, 9), R=3)
    out('mug', p.down())
    p = Paint(40, 40)
    p.shade(p.oval(20, 20, 13), [c('pink', 1), c('pink', 2), c('pink', 3)], R=4)
    for k in range(8):
        t = k * np.pi / 4
        p.flat(p.line([(20 + np.cos(t) * 9.6, 20 + np.sin(t) * 9.6), (20 + np.cos(t) * 13, 20 + np.sin(t) * 13)], 3), c('ink', 9))
    p.flat(p.oval(20, 20, 7) & ~p.oval(20, 20, 5.6), c('pink', 5))
    out('chip', p.down())
    p = Paint(150, 30)
    p.shade(p.rect(4, 12, 128, 19), ramp('red', 1, 3, 4), R=3)
    p.flat(p.poly([(128, 12), (144, 15.5), (128, 19)]), c('sand', 5))
    p.flat(p.poly([(139, 14.4), (144, 15.5), (139, 16.6)]), c('red', 3))
    p.flat(p.rect(2, 12, 9, 19), c('ink', 7))
    out('pencil', p.down())
    a = np.zeros((128, 256), np.int32)         # table top
    r = np.random.RandomState(2)
    for j in range(4):
        a[j * 32:j * 32 + 32] = pack(c('wood', 2))
        a[j * 32] = pack(c('wood', 0))
        a[j * 32 + 1] = pack(c('wood', 3))
        for _ in range(9):
            x, y, w = r.randint(0, 200), r.randint(5, 30), r.randint(16, 60)
            a[j * 32 + y, x:x + w] = pack(c('wood', 1))
        x = r.randint(20, 230)
        a[j * 32:j * 32 + 32, x] = pack(c('wood', 0))
    out('table', a, crop=False)


# ---- Voss at home ------------------------------------------------------------------------------------

def office():
    # his back, 150 x 190
    p = Paint(150, 190, s=4)
    suit = [c('ink', 2), c('ink', 3), c('ink', 5), c('ink', 8)]
    Lt = np.array([.75, -.35, .5])
    m = p.shade(p.blob([(22, 210, 's'), (20, 150), (14, 108), (20, 88), (44, 76), (62, 70), (90, 70), (108, 76), (130, 88), (137, 108), (131, 150), (130, 210, 's')]), suit, R=26, cuts=[.16, .5, .82], light=Lt)
    p.flat(p.line([(76, 86), (77, 140), (76, 200)], 1.4), suit[0])
    for pts in ([(34, 96), (40, 124), (36, 150)], [(118, 96), (112, 124), (118, 152)], [(50, 82), (60, 92), (74, 96)], [(102, 82), (92, 92), (78, 96)]):
        p.flat(p.line(pts, 1.8, .7), suit[1])
    # hands folded behind him
    p.shade(p.blob([(40, 160), (58, 150), (84, 152), (110, 160), (112, 172), (92, 168), (74, 172), (54, 168), (40, 172)]), suit, R=7, light=Lt)
    p.shade(p.blob([(64, 156), (76, 151), (88, 157), (86, 169), (74, 173), (64, 167)]), [c('purple', 2), c('purple', 4), c('stone', 5)], R=6, light=Lt)
    p.flat(p.line([(68, 160), (84, 162)], 1), c('purple', 3))
    p.flat(p.line([(67, 164), (83, 166)], 1), c('purple', 3))
    p.shade(p.rect(63, 54, 89, 80), [c('ink', 2), c('purple', 3), c('stone', 5)], R=9, light=Lt)
    p.shade(p.blob([(54, 76, 's'), (58, 68), (76, 72), (94, 68), (98, 76, 's'), (76, 82)]), ramp('ink', 4, 7), R=5, light=Lt)
    for x, k in ((51, -1), (100, 1)):
        p.shade(p.oval(x, 40, 4.0, 7), [c('purple', 2), c('purple', 4), c('stone', 5)], R=4, light=Lt)
    hd = p.blob([(53, 34), (55, 17), (66, 8), (84, 7), (96, 15), (99, 32), (97, 48), (91, 58, 's'), (86, 63), (76, 61), (67, 64), (60, 59, 's'), (55, 48)])
    p.shade(hd, [c('ink', 2), c('ink', 4), c('ink', 6), c('ice', 6)], R=20, cuts=[.12, .52, .84], light=Lt)
    for pts in ([(70, 10), (60, 28), (60, 54)], [(78, 9), (73, 30), (72, 60)], [(86, 10), (87, 30), (84, 60)], [(93, 16), (96, 32), (93, 54)]):
        p.flat(p.line(pts, 1.1, .8), c('ink', 3))
    p.flat(p.line([(47, 38), (53, 38)], 1.6), c('ink', 1))
    p.flat(p.line([(99, 38), (106, 38)], 1.6), c('ink', 1))
    out('voss_back', p.down(), crop=False)

    # the switch: up, and down
    for k, name in enumerate(('switch_up', 'switch_down')):
        p = Paint(80, 130, s=4)
        p.shade(p.blob([(18, 140, 's'), (22, 74, 's'), (58, 74, 's'), (62, 140, 's')]), ramp('ink', 1, 2, 3, 5), R=8, light=np.array([.75, -.35, .5]))
        p.shade(p.blob([(12, 66, 's'), (68, 66, 's'), (70, 76, 's'), (10, 76, 's')]), ramp('ink', 2, 4, 7), R=4)
        for x in (28, 52):
            p.shade(p.rect(x - 4, 58, x + 4, 67), ramp('rust', 1, 3, 5), R=3)
        y = -44 if k == 0 else -10
        dx = 0 if k == 0 else 0
        for x in (28, 52):
            p.shade(p.line([(x, 62), (x + dx, 62 + y)], 4.4), ramp('rust', 2, 4, 5), R=3)
        if k == 0:
            p.shade(p.line([(20, 18), (60, 18)], 10), [c('red', 1), c('red', 3), c('red', 4)], R=5)
            p.shade(p.line([(40, 18), (40, 4)], 7), [c('red', 1), c('red', 3), c('red', 4)], R=4)
            p.shade(p.oval(40, 4, 6), [c('red', 1), c('red', 3), c('red', 5)], R=5)
        else:
            p.shade(p.line([(20, 54), (60, 54)], 10), [c('red', 1), c('red', 3), c('red', 4)], R=5)
            p.shade(p.oval(40, 62, 9, 11), [c('red', 1), c('red', 3), c('red', 5)], R=6)
        p.flat(p.oval(40, 96, 7), c('ink', 0))
        p.flat(p.oval(40, 96, 4), c('cyan', 5) if k == 0 else c('red', 4))
        out(name, p.down(), crop=False)


# ---- morning ----------------------------------------------------------------------------------------------

def dawn():
    # the bridge, 640 long: two spans, repeats
    W, H = 640, 190
    p = Paint(W, H, s=3, pad=4)
    body = [c('purple', 1), c('purple', 2), c('coral', 2), c('coral', 4)]
    deck = 150
    for x in (0, 320, 640):
        p.flat(p.rect(x - 8, 12, x + 8, H + 4), body[1])
        p.flat(p.rect(x + 5, 12, x + 8, H + 4), body[3])
        p.flat(p.rect(x - 8, 12, x - 5, H + 4), body[0])
        for y in (24, 64, 104):
            p.flat(p.rect(x - 4, y, x + 4, y + 26), None)
        p.flat(p.rect(x - 10, 8, x + 10, 13), body[2])
        p.flat(p.oval(x, 6, 2.6), c('red', 4))
    for x0 in (0, 320):
        xs = np.linspace(0, 1, 40)
        pts = [(x0 + 320 * u, 14 + 118 * (1 - (2 * u - 1) ** 2)) for u in xs]
        for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
            p.flat(p.line([(xa, ya), (xb, yb)], 2.6), body[1])
            p.flat(p.line([(xa, ya - .8), (xb, yb - .8)], .9), body[3])
        for k in range(1, 20):
            u = k / 20
            y = 14 + 118 * (1 - (2 * u - 1) ** 2)
            p.flat(p.rect(x0 + 320 * u - .5, y, x0 + 320 * u + .5, deck), body[1])
    p.flat(p.rect(-4, deck, W + 4, deck + 9), body[1])
    p.flat(p.rect(-4, deck, W + 4, deck + 1.6), body[3])
    p.flat(p.rect(-4, deck + 9, W + 4, deck + 12), body[0])
    for x in range(0, W, 16):
        p.flat(p.line([(x, deck + 12), (x + 8, deck + 20), (x + 16, deck + 12)], 1.2, smooth=False), body[0])
        p.flat(p.rect(x + 7, deck - 5, x + 8, deck), body[1])
    p.flat(p.rect(-4, deck - 5, W + 4, deck - 4), body[2])
    p.flat(p.rect(-4, deck + 19, W + 4, deck + 21), body[0])
    out('bridge', p.down(False), crop=False)
    # a small car for the long shot
    p = Paint(34, 16, pad=4)
    p.shade(p.blob([(1, 12, 's'), (1.4, 8), (6, 6.4), (10, 2.4), (18, 1.8), (23, 6), (31, 7.4), (32.6, 12, 's')]), [c('red', 1), c('red', 3), c('red', 5)], R=5)
    p.flat(p.poly([(8, 6.6), (11, 3.4), (17.6, 3), (21, 6.6)]), c('coral', 6))
    for x in (12, 17):
        p.flat(p.oval(x, 5.4, 1.4, 1.7), c('purple', 0))
    for x in (8, 25.6):
        p.flat(p.oval(x, 12, 3), c('purple', 0))
        p.flat(p.oval(x, 12, 1.1), c('coral', 5))
    out('car_small', p.down(False), crop=False)
    p = Paint(110, 110)
    p.flat(p.oval(55, 55, 50), c('gold', 6))
    p.flat(p.oval(55, 55, 50) & ~p.oval(55, 51, 47), c('gold', 5))
    out('sun', p.down(), crop=False)
    # close shot: cables and rail of the same bridge, 480 long
    W, H = 480, 260
    p = Paint(W, H, s=3, pad=4)
    for k in range(12):
        x = k * 40 + 20
        p.flat(p.rect(x - .9, 0, x + .9, 232), c('coral', 1))
    p.flat(p.rect(-4, 218, W + 4, 221), c('coral', 2))
    p.flat(p.rect(-4, 228, W + 4, 230), c('coral', 1))
    for k in range(24):
        p.flat(p.rect(k * 20 + 9, 219, k * 20 + 11.4, 244), c('coral', 1))
    p.flat(p.rect(-4, 242, W + 4, 262), c('purple', 2))
    p.flat(p.rect(-4, 242, W + 4, 244), c('coral', 3))
    out('rail', p.down(False), crop=False)
    a = np.zeros((90, 256), np.int32)
    a[:] = pack(c('purple', 2))
    a[0:2] = pack(c('coral', 3))
    r = np.random.RandomState(3)
    for _ in range(16):
        x, y, w = r.randint(0, 210), r.randint(8, 88), r.randint(10, 44)
        a[y, x:x + w] = pack(c('purple', 3) if r.rand() < .7 else c('coral', 2))
    for x in range(8, 256, 64):
        a[40:43, x:x + 34] = pack(c('coral', 5))
    out('road_dawn', a, crop=False)


JOBS = dict(skyline=skyline, drive=drive, call=call, blueprint=blueprint, office=office, dawn=dawn)

if __name__ == '__main__':
    if os.path.exists(INDEX):
        META.update(json.load(open(INDEX, encoding='utf-8')))
    for job in sys.argv[1:] or JOBS:
        JOBS[job]()
    os.makedirs(OUT, exist_ok=True)
    json.dump(META, open(INDEX, 'w', encoding='utf-8'), separators=(',', ':'), sort_keys=True)
    print('scenes', SIZE[0] // 1024, 'KB')

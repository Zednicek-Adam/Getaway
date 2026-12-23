"""The Gardens: pale stone, white iron, and things in pots that make their own light."""
import numpy as np

from bld_kit import C, RGB, block, brick, clap, glass, h2, hedge, panel, plain, plank, plaster, seam, slate, st, straw, stripes, tar, tile
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_
from bld_old import arch_mask, cornice, quoins
from bld_grid import ball, lightup, nround, parasol, roofeye

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


# --------------------------------------------------------------------- helpers
def under_glass(b, f, bar, paint, pad=16):
    """run paint(), then put the glazing bars and the glass surface back on top of what it drew"""
    y0, x0 = max(0, f.row - pad), max(0, b.X + f.x - pad)
    sl = (slice(y0, f.row + f.h + pad), slice(x0, b.X + f.x + f.w + pad))
    bufs = (b.col, b.gl, b.own, b.n, b.z, b.gloss)
    keep = [a[sl].copy() for a in bufs]
    inside = np.zeros(keep[0].shape, bool)
    iy, ix = f.row - y0, b.X + f.x - x0
    inside[iy:iy + f.h, ix:ix + f.w] = f.m
    paint()
    back = ~inside | (keep[0] == C(bar))
    for i, a in enumerate(bufs):
        q = back if i < 3 else np.ones_like(back)
        a[sl][q] = keep[i][q]


def glowplant(T, x, y, kind, s=1.0, own=True):
    """Dr. Fern's plants. x, y: the foot, on face T"""
    if kind == 'fern':
        T.r(x, y - int(6 * s), 1, int(6 * s), 'leaf2', 'leaf2', own=own)
        for k in range(5):
            a = np.pi * (k + .5) / 5
            for j in range(int(8 * s)):
                xx, yy = x + np.cos(a) * j, y - 5 * s - np.sin(a) * j * .8 + j * j * .05
                T.r(round(xx), round(yy), 2, 1, 'leaf3', 'leaf5' if j > 4 * s else 'leaf4', own=own)
    elif kind == 'bell':
        for dx, h, c_ in ((-3, 8, 'purple'), (1, 12, 'purple'), (4, 7, 'pink')):
            h = int(h * s)
            T.r(x + dx, y - h, 1, h, 'leaf2', 'leaf1', own=own)
            T.ell(x + dx + .5, y - h, 2.6 * s, 2.2 * s, f'{c_}3', f'{c_}4', own=own)
            T.r(x + dx, y - h + 1, 1, 1, f'{c_}5', f'{c_}6', own=own)
    elif kind == 'shroom':
        for dx, h, r in ((-4, 4, 2.4), (0, 9, 4), (5, 6, 3)):
            h = int(h * s)
            T.r(x + dx, y - h, 2, h, 'cyan5', 'cyan3', own=own)
            T.ell(x + dx + 1, y - h, r * s, r * .7 * s, 'cyan3', 'cyan4', own=own)
            T.ell(x + dx + .4, y - h - 1, r * .5 * s, r * .3 * s, 'cyan5', 'cyan6', own=own)
    elif kind == 'palm':
        h = int(16 * s)
        T.r(x, y - h, 2, h, 'wood3', 'wood2', own=own)
        for dx, dy in ((-1, -.3), (1, -.3), (-.7, -.8), (.7, -.8), (-.9, .4), (.9, .4), (0, -1)):
            for j in range(int(9 * s)):
                a = j / (9 * s)
                T.r(round(x + dx * j), round(y - h + dy * j + a * a * 4), 2, 2, 'leaf3', 'leaf4' if a < .5 else 'leaf5', own=own)
    elif kind == 'lily':
        T.ell(x, y - 1, 5 * s, 2.4 * s, 'leaf3', 'leaf3', own=own)
        T.ell(x, y - 3, 2.6 * s, 2 * s, 'pink4', 'pink4', own=own)
        T.ell(x, y - 3.4, 1.2, 1, 'pink6', 'pink6', own=own)
    elif kind == 'orange':
        T.r(x, y - int(8 * s), 2, int(8 * s), 'wood3')
        T.ell(x + 1, y - 13 * s, 6.5 * s, 6 * s, 'leaf2', 'leaf0', own=own)
        T.ell(x, y - 14 * s, 4.5 * s, 4 * s, 'leaf3', 'leaf1', own=own, n=(0, .6, .8))
        for dx, dy in ((-3, -11), (2, -10), (4, -14), (-1, -15), (1, -18), (-4, -15)):
            T.r(x + round(dx * s), y + round(dy * s), 2, 2, 'gold4', 'gold4', own=own)


def urn(b, x, y, col='stone6', bloom='pink4', z=0):
    f = b.face(x - 4, y, 9, z, 14)
    f.r(2, 12, 5, 2, st(col, -1))
    f.r(3, 10, 3, 2, st(col, -2))
    f.r(1, 6, 7, 4, col, n=(0, .9, .3))
    f.r(0, 5, 9, 1, col, n=(0, .4, .9))
    f.ell(4.5, 3, 4.6, 3, 'leaf3', n=(0, .6, .7))
    for dx, dy in ((1, 2), (4, 0), (7, 2), (3, 4)):
        f.r(dx, dy, 2, 2, bloom, n=(0, .5, .8))


def statue(b, x, y, z, col='stone6', arm=1):
    f = b.face(x - 5, y, 11, z, 20)
    f.r(2, 16, 7, 4, st(col, -1))
    f.r(2, 16, 7, 1, col, n=(0, .5, .8))
    f.poly([(3, 16), (4, 7), (7, 7), (8, 16)], col, n=(0, .95, .2))
    f.ell(5.5, 4, 2.2, 2.4, col, n=(0, .9, .4))
    f.line(7 if arm > 0 else 4, 8, 10 if arm > 0 else 0, 3, col)
    f.r(5, 9, 1, 6, st(col, -1))


def lamppost(b, x, y, col='gold', own=False, h=26):
    f = b.face(x - 3, y, 7, 0, h)
    f.r(3, 8, 1, h - 8, 'teal1')
    f.r(2, h - 3, 3, 3, 'teal1')
    f.r(1, 1, 5, 6, f'{col}5', f'{col}5', own=own)
    f.r(0, 0, 7, 1, 'teal2')
    f.r(1, 7, 5, 1, 'teal2')


# ------------------------------------------------------------------ glasshouses
@bld('garden_glass_a', 3)
def glass_a(b, v):
    """Half the city's light at the moment, by weight, is mushrooms."""
    D, W = b.D, b.W
    kinds = [('bell', 'fern'), ('shroom', 'lily'), ('fern', 'orange')][v]
    ramp = ['purple', 'cyan', 'leaf'][v]
    f = b.wall(0, D, W, 0, 24, block('stone5', 4, 12, 6), foot=1)
    # glazed front above a low wall
    g = b.face(0, D, W, 7, 17)
    g.fill(glass('teal1', 10, 17, 'stone6', 3))
    lightup(g, {'teal0': f'{ramp}0', 'teal1': f'{ramp}1', 'teal2': f'{ramp}1'}, own=True)
    g.m = np.ones((g.h, g.w), bool)

    def inside():
        for i, x in enumerate((8, 20, 62, 73)):
            glowplant(g, x, 17, kinds[i % 2], .9)
    under_glass(b, g, 'stone6', inside)
    # roof: the beds below it, seen from above
    r = b.gable_ew(0, 0, W, D - 4, 24, 40, glass('teal1', 10, 9, 'stone6', 6 + v), over=5, side=2, cap='stone6', eave='stone6')
    lightup(r, {'teal0': f'{ramp}0', 'teal1': f'{ramp}1', 'teal2': f'{ramp}1'}, own=True)

    def beds():
        for y0 in (16, 34, 54):
            for x in range(8, W, 1):
                r.r(x, y0 + 2, 1, 3, 'wood2', 'wood0', own=True)
            for i, x in enumerate(range(12, W - 4, 13)):
                k = kinds[(i + y0) % 2]
                glowplant(r, x + (y0 % 5), y0 + 3, k, .8 + .3 * h2(i, y0))
    under_glass(b, r, 'stone6', beds)
    # iron door and a lantern (that one is on the grid)
    x = 33
    f.r(x - 1, 0, 16, 24, 'stone6')
    f.r(x, 2, 14, 22, 'teal2', 'leaf1', gloss=.7)
    f.r(x + 6, 2, 2, 22, 'stone6')
    f.r(x, 12, 14, 2, 'stone6')
    f.r(x + 4, 13, 1, 3, 'gold4')
    f.r(x + 9, 13, 1, 3, 'gold4')
    g2 = b.gable_wall(x - 4, D + 2, 22, 22, 24, 34, plain('stone6'), foot=0)
    b.gable_ns(x - 4, D - 12, 22, 14, 24, 34, glass('teal1', 5, 6, 'stone6', 3), over=1, side=1, barge='stone6', bt=2)
    g2.ell(11, 7, 3, 3, f'{ramp}3', f'{ramp}5')
    b.level(x - 3, D, 20, 4, 1).r(0, 0, 20, 4, 'stone5')
    for x_ in (6, 66):
        for i in range(3 - (x_ > 9)):
            q = b.face(x_ + i * 5, D + 3, 5, 0, 6)
            q.r(0, 2, 5, 4, 'rust4', n=(0, .9, .3))
            q.r(0, 2, 5, 1, 'rust5')
            q.r(1, 0, 3, 2, 'leaf4')
    b.light(20, 16, f'{ramp}4', 80, 1, own=True)
    b.light(62, 16, f'{ramp}4', 80, 1, own=True)
    b.light(40, 44, f'{ramp}4', 90, .8, own=True)


@bld('garden_glass_b')
def glass_b(b, v):
    """The palm house. In here it is always the same hot afternoon."""
    D, W = b.D, b.W
    cx, cy, R = W // 2, 42, 37
    # wings
    for x in (0, W - 42):
        f = b.wall(x, D - 6, 42, 0, 9, block('stone5', 5, 12, 5), foot=1)
        g = b.face(x, D - 6, 42, 8, 16)
        g.fill(glass('teal1', 8, 16, 'stone6', 3))
        lightup(g, {'teal0': 'leaf0', 'teal1': 'leaf1', 'teal2': 'leaf2'}, own=True)
        g.m = np.ones((g.h, g.w), bool)
        under_glass(b, g, 'stone6', lambda g=g: [glowplant(g, q, 16, k, 1) for q, k in ((6, 'fern'), (17, 'bell'), (29, 'fern'), (37, 'lily'))])
        r = b.barrel(x, 10, 42, D - 16, 23, 40, glass('teal1', 8, 9, 'stone6', x), 'ew')
        lightup(r, {'teal0': 'leaf0', 'teal1': 'leaf1', 'teal2': 'leaf1'}, own=True)

        def beds(r=r):
            for y0 in (18, 36, 54):
                for i, q in enumerate((7, 18, 29, 38)):
                    glowplant(r, q, y0, ['fern', 'bell', 'shroom', 'lily'][(i + y0) % 4], .9)
        under_glass(b, r, 'stone6', beds)
    # drum and dome
    f = b.cyl(cx, cy, R, 0, 12, block('stone5', 5, 12, 6), None, foot=1)
    F = b.cyl(cx, cy, R - 1, 12, 14, glass('teal1', 8, 14, 'stone6', 5), None, foot=0)
    q_ = b.face(cx - R, cy + R, 2 * R, 11, 14 + R)
    lightup(q_, {'teal0': 'leaf1', 'teal1': 'leaf1', 'teal2': 'leaf2'})
    d = b.dome(cx, cy, R, 25, 44, glass('teal1', 11, 11, 'stone6', 7), rib=35.1)
    lightup(d, {'teal0': 'leaf0', 'teal1': 'leaf0', 'teal2': 'leaf1'})
    H = d.h

    def palms():
        d.ell(R, H - 17, R - 6, 13, 'wood2', 'wood1')
        d.ell(R, H - 15, R - 14, 7, 'wood3', 'wood2')
        d.ell(R + 2, H - 13, 9, 4, 'cyan2', 'cyan2', gloss=.8)
        for (x, y, s) in ((R - 17, H - 22, 1.3), (R + 18, H - 20, 1.25), (R - 1, H - 26, 1.9), (R - 9, H - 9, 1.0), (R + 10, H - 7, 1.05)):
            glowplant(d, x, y, 'palm', s, own=False)
        for (x, y, k) in ((R - 24, H - 18, 'bell'), (R + 25, H - 16, 'bell'), (R + 1, H - 6, 'lily'), (R - 16, H - 9, 'fern'), (R + 18, H - 8, 'fern')):
            glowplant(d, x, y, k, 1)
        # a parrot who has seen five head gardeners come and go
        d.r(R + 6, H - 40, 3, 4, 'red4', 'red4')
        d.r(R + 7, H - 36, 2, 3, 'navy4', 'cyan4')
        d.r(R + 9, H - 40, 1, 1, 'gold4', 'gold4')
    under_glass(b, d, 'stone6', palms)
    b.cyl(cx, cy, 9, 66, 7, glass('teal2', 4, 7, 'stone6', 2), None, foot=0)
    lightup(b.face(cx - 9, cy + 9, 18, 65, 18), {'teal1': 'gold3', 'teal2': 'gold3', 'teal3': 'gold4'})
    b.dome(cx, cy, 10, 73, 9, seam('teal4', 5), rib=10)
    b.face(cx - 1, cy + 1, 3, 81, 11).r(1, 0, 1, 11, 'gold4')
    # porch
    X = b.face(cx - 15, D + 2, 30, 0, 30)
    b.box(cx - 15, D - 6, 30, 8, 0, 26, plain('stone6'), plain('stone6'))
    X.put(arch_mask(22, 23, .8), 4, 7, 'teal2')
    X.put(arch_mask(20, 22, .8), 5, 8, 'teal1', 'gold3', gloss=.8)
    for q in (9, 14, 19):
        X.r(q, 8, 2, 22, 'teal2')
    X.r(5, 17, 20, 1, 'teal2')
    X.r(0, 4, 30, 2, 'stone6', n=(0, .5, .8))
    b.gable_ns(cx - 15, D - 6, 30, 8, 27, 38, seam('teal4', 5), over=1, side=2, barge='stone6', bt=3)
    g = b.gable_wall(cx - 14, D + 2, 28, 27, 27, 36, plain('teal2'), foot=0)
    g.ell(14, 6, 2.6, 2.6, 'gold4', 'gold5')
    b.level(cx - 18, D + 2, 36, 5, 1).r(0, 0, 36, 5, 'stone5')
    for x in (cx - 24, cx + 24):
        urn(b, x, D + 3, 'stone6', 'purple5')
    b.light(cx, 14, 'gold4', 90, 1.1)
    b.light(cx, 70, 'leaf5', 150, 1.1)
    b.light(18, 20, 'leaf5', 80, .9, own=True)
    b.light(W - 18, 20, 'purple4', 80, .9, own=True)


@bld('garden_orangery')
def orangery(b, v):
    """A hundred and twenty-eight feet of oranges that were never told about winter."""
    D, W = b.D, b.W
    H = 34
    f, dk = b.box(0, 0, W, D, 0, H, block('sand6', 5, 14, 8, .15), panel('stone5', 3, 14, 14), par=4, cop='stone6')
    cornice(f, 0, W, 'stone5')
    f.r(0, H - 5, W, 5, 'stone4')
    n = 7
    for i in range(n):
        x = 5 + i * 17
        if i == 3:
            f.put(arch_mask(17, 27, .9), x - 1, 7, 'stone6', n=(0, .9, .4))
            f.put(arch_mask(15, 26, .9), x, 8, 'teal2')
            f.put(arch_mask(13, 25, .9), x + 1, 9, 'gold4', e=.95)
            f.r(x + 7, 9, 1, 25, 'teal2')
            f.r(x + 1, 18, 13, 1, 'teal2')
            continue
        f.put(arch_mask(16, 25, .9), x - 1, 6, 'stone6', n=(0, .9, .4))
        m = arch_mask(14, 22, .9)
        f.put(m, x, 7, 'navy1', 'gold2', gloss=.8)
        f.put(m & (np.arange(22)[:, None] < 12), x, 7, 'navy1', 'gold3', gloss=.8)
        glowplant(f, x + 6, 28, 'orange', .85, own=False)
        f.put(~m & (np.arange(22)[:, None] < 8), x, 7, 'stone6')
        for q in (4, 9):
            f.r(x + q, 7, 1, 22, 'teal3')
        f.r(x, 14, 14, 1, 'teal3')
        f.r(x - 1, 29, 16, 2, 'stone6', n=(0, .4, .9))
        f.r(x - 3, 9, 1, 18, 'stone4')
    f.r(52, H, 24, 3, 'stone6', n=UP_)
    # glass lantern along the roof, trees under it
    r = b.gable_ew(12, 12, W - 24, 32, H, H + 14, glass('teal1', 9, 8, 'stone6', 9), over=1, side=0, cap='stone6', eave='stone6')
    lightup(r, {'teal0': 'leaf0', 'teal1': 'leaf0', 'teal2': 'leaf1'})

    def trees():
        for y0, k0 in ((15, 0), (31, 7)):
            for x in range(8 + k0, W - 28, 16):
                r.ell(x, y0 - 4, 7, 6, 'leaf2', 'leaf1')
                r.ell(x - 1, y0 - 6, 5, 4, 'leaf3', 'leaf2')
                r.ell(x - 2, y0 - 7, 2.6, 2, 'leaf4', 'leaf4')
                for dx, dy in ((-4, -4), (3, -3), (0, -8), (5, -7), (-1, -1)):
                    r.r(x + dx, y0 + dy, 2, 2, 'gold4', 'gold5')
    under_glass(b, r, 'stone6', trees)
    e = b.face(12, 45, W - 24, H - 4, 4)
    e.r(0, 0, W - 24, 4, 'stone5')
    # balustrade figures and tubs
    for i, x in enumerate((8, 44, 84, 120)):
        statue(b, x, D - 1, H, 'stone6', 1 if i % 2 else -1)
    for x in (47, 81):
        q = b.face(x - 5, D + 5, 11, 0, 24)
        q.r(1, 17, 9, 7, 'wood4')
        q.r(1, 17, 9, 1, 'wood5')
        q.r(1, 20, 9, 1, 'ink4')
        glowplant(q, 5, 18, 'orange', .9, own=False)
    walllamp(f, 52, 14)
    walllamp(f, 76, 14, light=False)
    b.light(64, 14, 'gold4', 90, 1.1)
    b.light(24, 14, 'gold4', 90, .9)
    b.light(104, 14, 'gold4', 90, .9)
    b.light(64, 48, 'gold4', 120, .7)


# ---------------------------------------------------------------------- villas
@bld('garden_villa_a', 2)
def villa_a(b, v):
    D, W = b.D, b.W
    H = 42
    rc = ['teal3', 'purple3'][v]
    f = b.wall(0, D - 4, W, 0, H, plaster('sand6', 4, .06), foot=1)
    f.fill(block('stone5', 3, 12, 6), 0, H - 7, W, 7)
    quoins(f, 0, 5, 'stone5', H - 7)
    quoins(f, W - 5, 5, 'stone5', H - 7)
    f.r(0, 20, W, 2, 'stone6', n=(0, .5, .8))
    f.r(0, 22, W, 1, 'stone4')
    up, dn = [('w.', 'pc'), ('cl', '.w')][v], [('q', 'l'), ('f', 'q')][v]
    for s in (0, 1):
        for i in range(2):
            win(f, (10 + i * 14) if s == 0 else (78 + i * 14), 6, 9, 12, up[s][i], 'stone6', mul='cross', shut=None)
        x = 9 if s == 0 else 77
        f.put(arch_mask(28, 17, .5), x - 1, 23, 'stone6')
        win(f, x, 24, 26, 15, dn[s], 'stone6', arch=.5, mul='three', sill=False)
    if v == 1:
        # somebody practises, whatever the hour
        g = b.face(78, D - 4, 24, 4, 12)
        g.poly([(3, 6), (17, 6), (20, 3), (20, 9), (3, 9)], None, 'ink1')
        g.r(5, 9, 1, 3, None, 'ink1')
        g.r(18, 9, 1, 3, None, 'ink1')
    r = b.hip(0, 0, W, D - 4, H, H + 24, slate(rc, 5 + v), over=4, cap=st(rc, 1))
    f.r(-4, -1, W + 8, 3, 'stone6', n=(0, .7, .6))
    f.r(-3, 2, W + 6, 1, 'stone4')
    for x in (16, 88):
        chimney(b, x, 22, H + 4, 20, 9, 7, block('stone5', 4, 5, 4), 'stone6', 2)
    # portico, two storeys
    b.level(35, D - 4, 42, 8, 38).r(0, 0, 42, 8, 'stone6')
    P_ = b.face(36, D - 4, 40, 0, 38)
    P_.r(2, 0, 36, 38, 'sand5')
    P_.put(arch_mask(16, 24, .7), 12, 14, 'stone5')
    P_.put(arch_mask(14, 23, .7), 13, 15, ['navy3', 'red3'][v])
    P_.put(arch_mask(14, 7, 1), 13, 15, 'navy1', 'gold4')
    P_.r(19, 22, 2, 16, st(['navy3', 'red3'][v], -1))
    P_.r(17, 30, 1, 2, 'gold5')
    P_.r(22, 30, 1, 2, 'gold5')
    P_.r(20, 2, 1, 5, 'gold3')
    P_.r(17, 7, 7, 4, 'gold5', 'gold5')
    P_.r(18, 6, 5, 1, 'gold3')
    for x in (37, 47, 61, 71):
        c_ = b.cyl(x + 2, D + 2, 2.5, 2, 34, plain('stone6'), None, foot=0)
        c_.r(-1, 0, 7, 2, 'stone6', n=(0, .7, .6))
        c_.r(-1, 32, 7, 2, 'stone5')
    E = b.face(34, D + 5, 44, 36, 5)
    E.r(0, 0, 44, 5, 'stone6', n=(0, .95, .2))
    E.r(0, 4, 44, 1, 'stone4')
    b.gable_ns(34, D - 22, 44, 26, 41, 56, slate(rc, 9), over=1, side=2, barge='stone6', bt=3)
    g = b.gable_wall(36, D + 5, 40, 41, 41, 54, plain('stone5'), foot=0)
    g.ell(20, 8, 3.6, 3.6, 'stone6')
    g.ell(20, 8, 2.4, 2.4, 'navy1', 'gold4')
    for k in range(2):
        b.level(34 - k * 2, D + 4 + k * 3, 44 + 4 * k, 4, 2 - k).r(0, 0, 44 + 4 * k, 4, 'stone6' if k == 0 else 'stone5')
        b.face(34 - k * 2, D + 8 + k * 3, 44 + 4 * k, 0, 2 - k).r(0, 0, 44 + 4 * k, 2 - k, 'stone4')
    # beds under the windows
    for x in (4, 82):
        q = b.level(x, D - 3, 27, 6, 3)
        for i in range(0, 26, 4):
            q.r(i, (i // 4) % 2, 5, 5, 'leaf3', n=(0, .5, .8))
            q.r(i + 1, (i // 4) % 2, 3, 2, 'leaf4', n=(0, .2, 1))
            q.r(i + 2, 1 + (i // 4) % 2, 2, 2, ['cyan5', 'pink5'][v], ['cyan3', 'pink2'][v], own=True, n=(0, .3, 1))
    # topiary hare / swan, because the neighbours have one
    for x, d_ in ((6, 1), (106, -1)):
        q = b.face(x - 7, D + 7, 15, 0, 22)
        ball(q, 7, 15, 6, 'leaf')
        ball(q, 7 + d_ * 1, 8, 4, 'leaf')
        for s in ((-1, 2) if v == 0 else ()):
            q.r(7 + d_ + s, 0, 2, 6, 'leaf3', n=(0, .9, .3))
            q.r(7 + d_ + s, 0, 1, 5, 'leaf4', n=(0, .7, .5))
        if v == 1:
            q.line(7 + d_ * 3, 8, 7 + d_ * 7, 9, 'leaf3', t=2)
            q.ell(7, 4, 2.6, 2.6, 'leaf4', n=(0, .6, .7))
    b.light(56, 26, 'gold4', 90, 1.1)
    b.light(22, 14, 'gold4', 80, .8)
    b.light(90, 14, 'gold4', 80, .8)


@bld('garden_villa_b', 2)
def villa_b(b, v):
    """Three trays of light, slid out from under each other. Water runs over the edge of the middle one."""
    D, W = b.D, b.W
    m_ = (lambda x, w: x) if v == 0 else (lambda x, w: W - x - w)
    wd = ['wood4', 'brick4'][v]
    # ground tray
    f, t = b.box(0, 14, W, D - 14, 0, 20, panel('concrete5', 4, 24, 20, .1), panel('concrete5', 6, 16, 16, .2), par=0)
    f.r(m_(4, 62), 4, 62, 14, 'ink3')
    f.r(m_(5, 60), 5, 60, 13, 'gold4', e=.92)
    f.r(m_(5, 60), 15, 60, 3, 'wood4', e=.8)
    f.r(m_(10, 20), 11, 20, 5, 'coral4', e=.9)
    f.r(m_(10, 20), 10, 20, 1, 'coral5', e=.9)
    guest(f, m_(16, 4), 11, 'navy4', 'gold3')
    f.r(m_(44, 9), 7, 9, 6, ['purple4', 'teal4'][v], e=1)
    f.r(m_(46, 4), 8, 4, 3, 'gold5', e=1)
    guest(f, m_(36, 4), 17, 'red4', 'wood1')
    for q in range(5, 66, 15):
        f.r(m_(q, 1), 5, 1, 13, 'ink3')
    f.fill(plank(wd, 4, 5), m_(70, 26), 0, 26, 20)
    q = m_(76, 12)
    f.r(q - 1, 2, 14, 18, 'ink3')
    f.r(q, 3, 12, 17, st(wd, 1), n=(0, 1, .05))
    f.r(q + (9 if v == 0 else 2), 6, 1, 11, 'ink7')
    f.r(q - 3, 5, 1, 12, 'gold5', 'gold5')
    # water: a pool on the first roof and a curtain down the wall
    px, pw = m_(4, 40), 40
    p = b.level(px, D - 24, pw, 20, 21)
    p.r(0, 0, pw, 20, 'concrete6')
    p.r(2, 2, pw - 4, 18, 'cyan3', 'cyan1', gloss=.9)
    for i in range(5):
        p.r(5 + (i * 11) % 28, 4 + i * 3, 6, 1, 'cyan5', 'cyan3', gloss=.9)
    fx = m_(10, 26)
    e = b.level(fx, D - 5, 26, 5, 21)
    e.r(0, 0, 26, 5, 'cyan4', 'cyan1', gloss=.9)
    c_ = b.face(fx, D + 1, 26, 0, 21)
    for i in range(26):
        h = h2(i, 1, 5)
        c_.r(i, 0, 1, 21, 'cyan5' if h > .6 else 'cyan4', 'cyan2' if h > .6 else 'cyan1', n=(.3 if i % 2 else -.3, .9, .2), gloss=.9)
        if h < .25:
            c_.r(i, int(h * 60), 1, 6, 'ice6', 'cyan5')
    b.level(fx - 2, D, 30, 6, 1).r(0, 0, 30, 6, 'cyan3', 'cyan1', gloss=.9)
    # upper tray, sticking out the other way
    ux, uw = m_(38, 58), 58
    f, t = b.box(ux, 8, uw, D - 22, 20, 20, panel('sand6', 4, 20, 20, .1), panel('concrete5', 3, 14, 14, .2), par=2, cop='sand6')
    f.r(3, 4, uw - 6, 12, 'ink3')
    for i, s in enumerate(['wp.', 'a.q'][v]):
        panes(f, 4 + i * 17, 5, 16, 10, s, 'gold')
    f.r(0, 18, uw, 2, 'ink4')
    f.r(1, 19, uw - 2, 1, 'gold5', 'gold4')
    # third: a study in a glass box, with a garden around it
    gx = m_(60, 26)
    for x in range(m_(42, 50), m_(42, 50) + 48, 6):
        q = b.level(x, 12, 7, 6, 40)
        q.r(0, 0, 7, 6, 'leaf3', n=(0, .4, .9))
        q.r(1, 0, 4, 3, 'leaf4', n=(0, .1, 1))
        q.r(2 + x % 3, 2, 2, 2, ['purple5', 'cyan5'][v], ['purple4', 'cyan4'][v], own=True)
    g, t = b.box(gx, 22, 26, 20, 38, 14, plain('ink4'), panel('ink6', 2, 13, 10), par=0)
    panes(g, 1, 2, 24, 11, 'l')
    for q in (8, 16):
        g.r(q, 2, 1, 11, 'ink4')
    g.r(-2, 0, 30, 2, 'sand6', n=(0, .6, .7))
    # olive tree growing through the house
    tx = m_(20, 1)
    b.face(tx - 1, 40, 4, 18, 14).r(0, 0, 3, 14, 'wood3')
    o = b.face(tx - 13, 41, 28, 28, 26)
    ball(o, 9, 15, 8, 'olive')
    ball(o, 19, 14, 8, 'olive')
    ball(o, 14, 8, 8, 'olive')
    b.light(m_(34, 0), 12, 'gold4', 100, 1.1)
    b.light(fx + 13, 14, 'cyan4', 80, 1)
    b.light(ux + 29, 30, 'gold4', 80, .7)


@bld('garden_mansion')
def mansion(b, v):
    """Every window lit, every window empty. He lives in the tower; this is where he keeps the quiet."""
    D, W = b.D, b.W
    H = 48
    wm = block('ink8', 4, 20, 10, .12)
    # main range at the back, two wings coming forward, a white court between them
    f, dk = b.box(20, 0, W - 40, D - 40, 0, H, wm, panel('ink6', 4, 18, 18, .25), par=4, cop='ink9')

    def bay(f, x, y, w, h, s='e', arch=.5):
        f.put(arch_mask(w + 4, h + 3, arch), x - 2, y - 2, 'ink9', n=(0, .9, .4))
        m = arch_mask(w, h, arch)
        f.put(m, x, y, 'navy2', 'cyan3', own=True, gloss=.8)
        Y, X = np.mgrid[0:h, 0:w]
        f.put(m & (Y < h * .55), x, y, 'navy2', 'cyan4', own=True, gloss=.8)
        f.put(m & (Y < h * .25) & (abs(X - w / 2) < w * .3), x, y, 'navy2', 'ice5', own=True, gloss=.8)
        if s == 'p':
            f.put(m & person_mask(w, h, w // 2), x, y, None, 'navy1', own=True)
        f.r(x + w // 2, y, 1, h, 'ink9')
        f.r(x, y + h // 2, w, 1, 'ink9')
        f.r(x - 3, y + h, w + 6, 2, 'ink9', n=(0, .5, .8))
        f.r(x - 3, y + h + 2, w + 6, 1, 'ink6')
    for i in range(9):
        if 3 <= i <= 5:
            continue
        x = 14 + i * 15
        bay(f, x, 8, 8, 13)
        bay(f, x, 28, 8, 13)
    cornice(f, 0, W - 40, 'ink8', step=10)
    # roof of the range: skylights in a cold row
    for x in (12, 42, 92, 122):
        q = dk
        q.r(x, 14, 16, 26, 'ink9')
        q.r(x + 2, 16, 12, 22, 'navy2', 'cyan2', own=True, gloss=.8)
        q.r(x + 2, 16, 12, 9, 'navy2', 'cyan3', own=True, gloss=.8)
        q.r(x + 7, 16, 2, 22, 'ink9')
        q.r(x + 2, 26, 12, 1, 'ink9')
    # court
    ct = b.level(36, D - 40, W - 72, 40, 6)
    ct.fill(panel('ink8', 5, 12, 12, .2))
    # wings
    for s, x in ((0, 0), (1, W - 40)):
        g, t = b.box(x, 26, 40, D - 26, 0, H - 4, wm, panel('ink6', 7 + s, 18, 18, .25), par=4, cop='ink9')
        cornice(g, 0, 40, 'ink8', step=8)
        bay(g, 7, 9, 10, 12, 'e')
        bay(g, 23, 9, 10, 12, 'p' if s else 'e')
        bay(g, 7, 27, 10, 13)
        bay(g, 23, 27, 10, 13)
        for q in (0, 37):
            g.r(q, 0, 3, H - 4, 'ink9', n=(0, 1, 0))
        # sunk light well shaped like the thing he likes best
        roofeye(t, 18, 34, 13)
        for (sx, sy) in ((5, D - 3), (35, D - 3)):
            statue(b, x + sx, sy, H - 4, 'ink9', 1 if sx < 9 else -1)
        for y in (8, 62):
            q = b.box(x + 14, 26 + y, 12, 8, H - 7, 9, plain('ink8'), plain('ink9'))
            q[0].r(2, 3, 8, 2, 'cyan5', 'cyan4', own=True)
    # centre: tall portico with knife columns and the eye where a coat of arms should be
    cx = W // 2
    pw = 76
    px = cx - pw // 2
    P_ = b.face(px, D - 36, pw, 6, 50)
    P_.r(0, 0, pw, 50, 'ink7')
    for i, x in enumerate((6, 21, 45, 60)):
        bay(P_, x, 10, 9, 34, 'e', .5)
    P_.put(arch_mask(16, 40, .5), 30, 10, 'ink9')
    P_.put(arch_mask(12, 38, .5), 32, 12, 'cyan5', 'ice5', own=True)
    P_.put(arch_mask(12, 38, .5) & (np.arange(38)[:, None] > 16), 32, 12, 'ink3', 'cyan2', own=True)
    P_.r(37, 28, 2, 22, 'cyan5', 'ice5', own=True)
    b.level(px - 2, D - 36, pw + 4, 14, 58).r(0, 0, pw + 4, 14, 'ink8')
    for i in range(8):
        x = px + 1 + i * 10 + (0 if i < 4 else 2)
        q = b.face(x, D - 23, 5, 6, 52)
        q.poly([(0, 0), (5, 0), (4, 52), (1, 52)], 'ink9', n=(0, 1, 0), gloss=.3)
        q.r(1, 0, 1, 52, 'ink9', n=(-.7, .7, 0), gloss=.3)
        q.r(3, 0, 1, 52, 'ink7', n=(.7, .7, 0), gloss=.3)
        q.r(-1, 50, 7, 2, 'ink8', n=(0, .5, .8))
    E = b.face(px - 3, D - 22, pw + 6, 56, 9)
    E.r(0, 0, pw + 6, 9, 'ink9', n=(0, .95, .2))
    E.r(0, 5, pw + 6, 1, 'ice5', 'cyan5', own=True)
    E.r(0, 8, pw + 6, 1, 'ink6')
    r = b.gable_ns(px - 3, 24, pw + 6, D - 46, 65, 88, seam('ink6', 9), over=1, side=1, cap='ink9', barge='ink9', bt=4)
    g = b.gable_wall(px, D - 22, pw, 65, 65, 86, plain('ink7'), foot=0)
    g.r(0, 20, pw, 1, 'ink9')
    Ey = b.face(cx - 14, D - 20, 28, 62, 28)
    eye(Ey, 14, 14, 12)
    # steps, wide as a street, cold at every edge
    for k in range(6):
        w = 80 + k * 5
        z = 6 - k
        y = D - 18 + k * 4
        b.level(cx - w // 2, y, w, 5, z).r(0, 0, w, 5, 'ink9' if k % 2 else 'ink8')
        q = b.face(cx - w // 2, y + 5, w, z - 1, 1)
        q.r(0, 0, w, 1, 'cyan4', 'cyan4', own=True, n=(0, .7, .6))
    for x in (cx - 48, cx + 48):
        # clipped into cubes; he does not hold with leaves
        for z in (0, 9):
            s = 14 - z // 2
            b.box(x - s // 2, D - 16 + z // 3, s, 11 - z // 4, z, 9, hedge('teal3', x), hedge('teal4', x + 1))
    for x in (46, W - 46):
        q = b.face(x - 2, D + 4, 5, 0, 22)
        q.poly([(1, 22), (2, 3), (3, 3), (4, 22)], 'ink9')
        q.r(1, 0, 3, 5, 'ice6', 'ice6', own=True)
    b.light(cx, 30, 'cyan5', 150, 1.5, own=True)
    b.light(cx, 78, 'cyan5', 80, 1, own=True)
    b.light(20, 26, 'cyan4', 100, 1, own=True)
    b.light(W - 20, 26, 'cyan4', 100, 1, own=True)


# ------------------------------------------------------------------ in the park
@bld('garden_museum')
def museum(b, v):
    """Natural history. The beetle on the roof is a model, says the sign. The beetle has not been told."""
    D, W = b.D, b.W
    H = 46
    f, dk = b.box(0, 0, W, D - 8, 0, H, block('stone5', 7, 15, 8, .2), hedge('leaf2', 9) if 0 else panel('stone4', 5, 18, 18), par=4, cop='stone6')
    cornice(f, 0, W, 'stone5')
    f.r(0, H - 6, W, 6, 'stone4')
    # banners, tall as the wall
    for i, (x, c_, k) in enumerate(((8, 'purple', 'moth'), (28, 'teal', 'leaf'), (104, 'teal', 'shell'), (124, 'purple', 'fish'))):
        f.r(x - 1, 8, 14, 2, 'gold3', n=(0, .6, .7))
        f.r(x, 10, 12, 30, f'{c_}3', f'{c_}1', n=(0, .95, .15))
        f.poly([(x, 40), (x + 12, 40), (x + 6, 35)], 'stone4') if 0 else None
        f.r(x, 10, 1, 30, f'{c_}4')
        f.r(x + 11, 10, 1, 30, f'{c_}2')
        if k == 'moth':
            f.art(x + 1, 15, ['##.....##.'[:10], '###...###.'[:10], '.###.###..', '..#####...', '.###.###..', '.##...##..', '..#...#...'], {'#': ('gold5', 'gold4')})
        elif k == 'leaf':
            f.ell(x + 6, 19, 3.4, 6, 'leaf5', 'leaf5')
            f.r(x + 6, 12, 1, 18, 'leaf2', 'leaf2')
        elif k == 'shell':
            for q, r in ((0, 5), (1, 3.4), (2, 1.8)):
                f.ell(x + 6 + q * .5, 19 - q, r, r, ['coral3', 'coral5', 'coral3'][q], ['coral3', 'coral5', 'coral3'][q])
        else:
            f.ell(x + 5, 19, 4, 2.6, 'cyan5', 'cyan5')
            f.poly([(x + 8, 19), (x + 11, 16), (x + 11, 22)], 'cyan5', 'cyan5')
            f.r(x + 3, 18, 1, 1, 'ink1', 'ink1')
        for q in range(3):
            f.r(x + 3, 30 + q * 2, 6, 1, 'sand6', 'sand4')
    # portico
    cx = W // 2
    b.level(cx - 30, D - 8, 60, 12, 40).r(0, 0, 60, 12, 'stone5')
    P_ = b.face(cx - 28, D - 8, 56, 0, 40)
    P_.r(0, 0, 56, 40, 'stone4')
    P_.r(4, 6, 48, 34, 'gold2', e=.8)
    P_.r(6, 8, 13, 24, 'gold4', e=.9)
    P_.r(37, 8, 13, 24, 'gold4', e=.9)
    # skeletons in the hall
    P_.r(8, 22, 9, 1, 'wood2', e=1)
    P_.line(9, 22, 13, 13, 'sand6', e=1)
    P_.ell(14.5, 12, 2, 1.6, 'sand6', e=1)
    for q in range(3):
        P_.r(39 + q * 3, 14 + q, 2, 12 - q * 2, 'sand6', e=1)
    P_.r(20, 10, 16, 30, 'gold1')
    P_.r(22, 12, 12, 28, 'gold5', e=.95)
    P_.r(27, 12, 2, 28, 'gold1')
    for i in range(4):
        x = cx - 26 + i * 15 + (1 if i > 1 else 0)
        c_ = b.cyl(x + 3, D + 1, 3.5, 3, 35, plain('stone6'), None, foot=0)
        c_.r(3, 0, 1, 35, 'stone5')
        c_.r(-1, 0, 9, 3, 'stone6', n=(0, .7, .6))
        c_.r(-1, 32, 9, 3, 'stone5')
    E = b.face(cx - 32, D + 4, 64, 38, 9)
    E.r(0, 0, 64, 9, 'stone6', n=(0, .95, .2))
    E.r(0, 8, 64, 1, 'stone4')
    E.r(5, 0, 54, 8, 'teal1')
    E.ctext(32, 1, 'MUSEUM', 'gold5', 'gold4', bold=True, gap=2)
    b.gable_ns(cx - 32, D - 24, 64, 28, 47, 64, slate('teal3', 6), over=1, side=2, barge='stone6', bt=3)
    g = b.gable_wall(cx - 30, D + 4, 60, 47, 47, 62, plain('stone4'), foot=0)
    # fossil in the pediment
    for i in range(16):
        a = i * .7
        r = 1 + i * .36
        g.ell(30 + np.cos(a) * r, 9.5 + np.sin(a) * r * .8, 1.3, 1.1, 'gold4', 'gold3')
    for k in range(3):
        b.level(cx - 34 - k * 2, D + 1 + k * 3, 68 + 4 * k, 4, 3 - k).r(0, 0, 68 + 4 * k, 4, 'stone6' if k % 2 == 0 else 'stone5')
    # beetle
    z = H + 2
    bx, by = 38, 40
    B_ = b.level(bx - 34, by - 32, 74, 60, z + 6)
    L = b.level(bx - 34, by - 32, 74, 60, z)
    for (x0, y0, x1, y1, x2, y2) in ((20, 22, 8, 16, 2, 6), (24, 34, 8, 36, 0, 44), (30, 42, 22, 52, 12, 58), (50, 20, 58, 10, 56, 2), (52, 34, 66, 38, 72, 48), (46, 42, 54, 52, 62, 58)):
        L.line(x0, y0, x1, y1, 'ink2', t=4)
        L.line(x1, y1, x2, y2, 'ink2', t=3)
        L.line(x0, y0, x1, y1, 'ink5', t=2)
        L.line(x1, y1, x2, y2, 'ink5')
    # wing cases as a real dome, so light runs over them

    def zf(X, Y):
        q = 1 - ((X - 26) / 20) ** 2 - ((Y - 26) / 24) ** 2
        return np.where(q >= 0, z + 4 + 15 * np.sqrt(np.maximum(0, q)), np.nan)

    def shell(u, w):
        d = np.abs(u - 26)
        i = np.where((w // 5 + d // 4) % 5 == 0, 5, np.where(d < 9, 4, 3))
        code = RID['teal'] * 16 + i
        code = np.where((w > 38), RID['purple'] * 16 + np.clip(i, 0, 4), code)
        code = np.where(d < 1, C('teal1'), code)
        code = np.where((w < 9), C('purple3'), code)
        code = np.where((w == 9), C('teal1'), code).astype(np.int16)
        zz = np.zeros(u.shape, np.float32)
        return code, zz, zz, zz + .8
    s = b.field(bx - 24, by - 22, 52, 52, zf, shell, uv=lambda X, Y, Z: (X, Y), ss=8)
    lightup(s, {'teal5': 'leaf4', 'teal4': 'teal1', 'purple4': 'purple1'})
    hd = b.face(bx - 10, by - 18, 24, z + 4, 20)
    ball(hd, 12, 10, 8, 'purple')
    for x in (6, 18):
        hd.ell(x, 8, 2.6, 2.6, 'ink1')
        hd.ell(x - .4, 7.6, 1.6, 1.6, 'leaf5', 'leaf6')
    hd.line(9, 3, 3, -7, 'ink3', t=2)
    hd.line(15, 3, 21, -7, 'ink3', t=2)
    hd.ell(2.5, -7, 2, 2, 'gold4', 'gold5')
    hd.ell(22, -7, 2, 2, 'gold4', 'gold5')
    # glazed court on the other half
    r = b.hip(84, 14, 48, 34, H - 2, H + 10, glass('teal1', 8, 8, 'stone6', 5), over=0)
    lightup(r, {'teal0': 'gold2', 'teal1': 'gold3', 'teal2': 'gold4'})
    b.light(cx, 18, 'gold4', 110, 1.2)
    b.light(20, 30, 'purple4', 80, .8)
    b.light(124, 30, 'purple4', 80, .8)
    b.light(bx, 66, 'leaf5', 80, .8)


@bld('garden_pavilion')
def pavilion(b, v):
    """Four players, no audience, any weather."""
    cx, cy, r = 32, 32, 29
    b.cyl(cx, cy, r + 2, 0, 5, block('stone5', 5, 9, 5), plain('stone5'), rim='stone6')
    t = b.level(cx - r, cy - r, 2 * r, 2 * r, 6)
    t.ell(r, r, r - 2, r - 2, 'wood4', 'gold0')
    for i in range(6, 2 * r - 4, 6):
        q = int(np.sqrt(max(0, (r - 3) ** 2 - (i - r) ** 2)))
        t.r(i, r - q, 1, 2 * q, 'wood3', 'gold0')
    # far columns
    for a in (.25, .5, .75):
        x, y = cx + np.cos(-np.pi * a) * (r - 3), cy + np.sin(-np.pi * a) * (r - 3)
        b.face(x - 1, y, 3, 5, 30).r(0, 0, 3, 30, 'stone4')
    # the quartet
    for i, (x, y, s, h) in enumerate(((16, 40, 'ink3', 'stone6'), (26, 46, 'red4', 'wood1'), (37, 46, 'ink3', 'gold3'), (47, 40, 'purple4', 'ink1'))):
        g = b.face(x - 4, y, 10, 6, 20)
        g.r(2, 2, 4, 5, 'skin4', 'skin2')
        g.r(2, 1, 4, 2, h, st(h, -2))
        g.r(1, 7, 6, 8, s, st(s, -2))
        g.r(1, 15, 2, 5, 'ink2')
        g.r(5, 15, 2, 5, 'ink2')
        g.ell(7 if i < 3 else 2, 12, 2.6, 4 if i in (1, 2) else 2.6, 'rust4', 'rust3')
        g.line(4, 8, 9, 13, 'sand6', 'sand4')
    q = b.face(cx - 14, cy + 20, 28, 6, 9)
    for x in (4, 14, 22):
        q.r(x, 0, 4, 3, 'sand6', 'gold4')
        q.r(x + 1, 3, 1, 6, 'ink4')
    # near columns
    for a in (0, .12, .33, .67, .88, 1):
        x, y = cx + np.cos(np.pi * a) * (r - 1), cy + np.sin(np.pi * a) * (r - 1)
        f = b.face(round(x) - 2, y, 4, 5, 31)
        f.r(0, 0, 4, 31, 'stone6', n=(0, 1, 0))
        f.r(3, 0, 1, 31, 'stone4', n=(.7, .7, 0))
        f.r(-1, 0, 6, 2, 'stone6', n=(0, .6, .7))
        f.r(-1, 29, 6, 2, 'stone5')
    # roof: ring, bulbs, a bell of copper
    F = b.cyl(cx, cy, r + 2, 35, 5, plain('stone6'), None, foot=1)
    for i in range(0, 2 * (r + 2), 4):
        u = (i + 1.5 - r - 2) / (r + 2)
        dy = int(np.sqrt(max(0, 1 - u * u)) * (r + 2)) - (r + 2)
        F.r(i, 4 + dy, 2, 2, 'gold5', 'gold5' if (i // 4) % 3 else 'gold3')
    X = b.dome(cx, cy, r + 1, 40, 24, stripes(['teal4', 'teal4', 'teal3'], 6), rib=r + 1)
    b.cyl(cx, cy, 7, 62, 4, plain('stone6'), plain('gold3'))
    b.dome(cx, cy, 7, 66, 8, plain('gold4', .5))
    g = b.face(cx - 7, cy + 2, 14, 73, 16)
    g.art(1, 0, ['#.........#', '##.......##', '.#.#.#.#.#.', '.#.#.#.#.#.', '.#.#.#.#.#.', '.##.#.#.##.', '..#.#.#.#..', '..########.', '...#####...', '.....#.....', '....###....'], {'#': ('gold5', 'gold3')}, gloss=.6)
    ivy(b.face(1, 60, 14, 0, 18), 0, 0, 12, 18, 4, 'leaf3', 'pink5')
    b.light(32, 24, 'gold4', 110, 1.4)
    b.light(32, 46, 'gold5', 70, .8)


@bld('garden_gatehouse', 2)
def gatehouse(b, v):
    D, W = b.D, b.W
    H = 32
    wm = block('stone4', 5, 12, 7, .35)
    f, dk = b.box(0, 0, W, D, 0, H, wm, panel('stone3', 5, 12, 12), par=3, cop='stone5')
    # battlements
    for x in range(1, W - 4, 11):
        b.box(x, D - 5, 7, 5, H, 5, plain('stone5'), plain('stone6'))
        b.box(x, 0, 7, 4, H, 4, plain('stone5'), plain('stone6'))
    # arch and iron gate, park light beyond
    f.put(arch_mask(28, 27, .9), 18, 5, 'stone6', n=(0, .9, .4))
    for i in range(7):
        a = np.pi * (i + .5) / 7
        f.line(32 - np.cos(a) * 11, 18 - np.sin(a) * 10, 32 - np.cos(a) * 14, 18 - np.sin(a) * 13, 'stone4')
    m = arch_mask(22, 24, .9)
    f.put(m, 21, 8, 'leaf0', 'leaf1')
    f.put(m & (np.mgrid[0:24, 0:22][0] > 15), 21, 8, 'leaf1', 'leaf2')
    f.ell(28, 23, 4, 3, 'leaf2', 'leaf3')
    f.ell(37, 24, 5, 3, 'leaf2', 'leaf4')
    for i in range(22, 43, 3):
        f.r(i, 10, 1, 22, 'ink2')
        f.r(i, 9 + abs(i - 32) // 4, 1, 1, 'gold4')
    f.r(21, 19, 22, 1, 'ink2')
    f.r(21, 27, 22, 1, 'ink2')
    f.ell(32, 19.5, 4, 4, 'gold4', hole=1, gloss=.5)
    f.r(16, H, 32, 3, 'stone5', n=UP_)
    # turrets
    for x, s in ((7, 'w'), (W - 7, '.p'[v])):
        F = b.cyl(x, D - 3, 9, 0, 46, block('stone4', x, 8, 6, .35), plain('stone4'))
        win(F, 5, 14, 8, 11, s, 'stone6', arch=1, mul='two')
        F.r(-1, 0, 20, 2, 'stone6', n=(0, .5, .8))
        b.cone(x, D - 3, 11, 46, 20, slate(['teal3', 'purple3'][v], 4, 4, 6))
        q = b.face(x - 1, D - 2, 9, 65, 9)
        q.r(1, 0, 1, 9, 'gold4')
        q.poly([(2, 0), (8, 2), (2, 5)], ['leaf4', 'purple4'][v])
    lan = b.face(29, D + 3, 7, 33 - 6, 9)
    lan.r(3, -3, 1, 3, 'ink3')
    lan.r(1, 0, 5, 7, 'gold5', 'gold5')
    lan.r(0, 0, 7, 1, 'ink3')
    lan.r(1, 7, 5, 1, 'ink3')
    ivy(f, 44, 0, 14, 30, 7 + v, 'leaf3', 'purple5', hang=True)
    ivy(b.face(0, D + 7, 18, 0, 34), 0, 0, 17, 34, 3 + v, 'leaf3', None)
    q = b.level(6, 8, 50, 22, H - 2)
    for i in range(9):
        q.r(2 + (i * 13) % 42, 2 + (i * 7) % 16, 6, 4, 'leaf3', n=(0, .3, 1))
        q.r(3 + (i * 13) % 42, 2 + (i * 7) % 16, 3, 2, 'leaf4')
    b.light(32, 26, 'gold4', 90, 1.1)
    b.light(32, 10, 'leaf4', 50, .6)


@bld('garden_cottage', 2)
def cottage(b, v):
    """There is a house in there. Smoke comes out of it, and on Sundays a trombone."""
    D, W = b.D, b.W
    bloom = ['pink', 'cyan'][v]
    f = b.wall(3, D - 3, W - 6, 0, 22, block('stone4', 5, 10, 6, .4), foot=0)
    door(f, 24, 12, 17, ['cyan3', 'gold3'][v], 'wood4', style='round', step=True)
    win(f, 5, 6, 13, 10, 'c', 'wood5', mul='cross')
    win(f, 41, 6, 13, 10, 'pk'[v], 'wood5', mul='cross')

    # a roof that is mostly plant: thatch lost under a rolling green quilt
    def zf(X, Y):
        X_, Y_ = X - W / 2 - 4, Y - D / 2 - 3
        q = 1 - (np.abs(X_) / (W / 2 + 4)) ** 2.6 - (np.abs(Y_) / (D / 2 + 3)) ** 2.6
        bump = 1.6 * np.sin(X * .52) * np.sin(Y * .47)
        return np.where(q >= 0, 17 + 27 * np.maximum(q, 0) ** .42 + bump, np.nan)
    r = b.field(-4, -2, W + 8, D + 6, zf, hedge('leaf3', 3 + v), uv=lambda X, Y, Z: (X, Y - Z + 100), ss=8)
    # eaves of leaves over the wall
    e = b.face(-3, D + 3, W + 6, 12, 14)
    for i in range(0, W + 6, 5):
        h = 3 + int(h2(i, 3, v) * 8)
        if 20 < i < 42:
            h = min(h, 4)
        e.r(i, 0, 5, h, 'leaf3', n=(0, .9, .3))
        e.r(i + 1, 0, 3, max(1, h - 3), 'leaf4', n=(0, .7, .6))
        e.r(i + 1, h, 2, 2, 'leaf2')
    # eyebrow dormers: it has a face, everybody says so
    for x in (18, 46):
        q = b.face(x - 9, D - 8, 19, 24, 16)
        q.put(arch_mask(19, 13, 1), 0, 0, 'leaf2')
        q.put(arch_mask(17, 12, 1), 1, 0, 'leaf4', n=(0, .5, .8))
        q.put(arch_mask(13, 9, 1), 3, 4, 'wood4')
        m = arch_mask(11, 8, 1)
        q.put(m, 4, 5, 'navy1', 'gold4', gloss=.8)
        q.put(m & (np.mgrid[0:8, 0:11][0] > 4), 4, 5, 'navy1', 'gold3', gloss=.8)
        q.r(9, 5, 1, 8, 'wood4')
        q.r(3, 13, 13, 1, 'wood5')
    # flowers that light up by themselves
    for i in range(26):
        x, y = 4 + int(h2(i, 1, 7 + v) * (W - 4)), 4 + int(h2(i, 2, 7 + v) * (D - 14))
        z = float(zf(np.array(x + 4.), np.array(y + 2.)))
        if z != z:
            continue
        q = b.face(x - 2, y, 5, z - 1, 5)
        c_ = bloom if i % 4 else 'purple'
        q.r(1, 0, 3, 5, f'{c_}4', f'{c_}3', own=True, n=(0, .6, .8))
        q.r(0, 1, 5, 3, f'{c_}4', f'{c_}3', own=True, n=(0, .6, .8))
        q.r(2, 1, 1, 2, 'gold5', f'{c_}6', own=True)
    chimney(b, 46, 12, 34, 20, 9, 7, block('stone4', 4, 5, 4), 'stone5', 1)
    ivy(b.face(45, 20, 12, 36, 16), 0, 0, 11, 14, 5, 'leaf3', f'{bloom}5')
    # barrow and cans by the door
    q = b.face(46, D + 4, 16, 0, 9)
    q.poly([(0, 1), (13, 1), (10, 6), (3, 6)], 'rust4', n=(0, .9, .4))
    q.r(1, 0, 11, 2, 'wood2')
    q.ell(3, 7, 2, 2, 'ink2')
    q.line(12, 2, 16, 4, 'wood5')
    for dx in (3, 7):
        q.r(dx, -2, 2, 2, f'{bloom}4', f'{bloom}3', own=True)
    walllamp(f, 21, 11)
    b.light(32, 14, 'gold4', 80, 1)
    b.light(32, 34, f'{bloom}4', 80, .6, own=True)


@bld('garden_shed', 2)
def shed(b, v):
    D, W = b.D, b.W
    f = b.wall(2, D - 3, W - 4, 0, 20, plank(['wood3', 'teal3'][v], 5, 5), foot=1)
    f.r(5, 5, 13, 9, 'wood5')
    panes(f, 6, 6, 11, 7, 'f' if v == 0 else 'l')
    f.r(11, 6, 1, 7, 'wood5')
    door(f, 24, 12, 17, ['teal3', 'wood4'][v], 'wood5', style='plank')
    b.gable_ew(0, 0, W, D - 4, 18, 32, [tile('rust3', 5, 5, 6), seam('ink6', 8)][v], over=4, side=1, cap=['rust4', 'ink7'][v], eave='wood3')
    # moss creeping down from the ridge
    for i in range(26):
        x, y = 1 + int(h2(i, 4, v) * 40), 22 + int(h2(i, 5, v) ** 1.8 * 18)
        if abs(x - 12 - 18 * (i % 2)) > 9:
            continue
        g = b.level(x, y, 6, 3, 32 - (y - 22) * 14 / 22)
        g.r(0, 0, 5, 3, 'leaf3', n=(0, .5, .8))
        g.r(1, 0, 3, 1, 'leaf4', n=(0, .4, .9))
    # glowing mushrooms on the shady side, pots in a tower, a fork nobody put away
    q = b.face(-2, D + 3, 14, 0, 13)
    glowplant(q, 5, 13, 'shroom', .9)
    for i, (x, z) in enumerate(((40, 0), (34, 0), (37, 5))):
        g = b.face(x, D + 3, 6, z, 6)
        g.r(0, 0, 6, 2, 'rust4', n=(0, .7, .6))
        g.r(1, 2, 4, 4, 'rust3')
        if i:
            g.r(1, -3, 4, 3, 'leaf4')
            g.r(2, -4, 2, 2, ['pink4', 'gold4'][v])
    g = b.face(20, D - 1, 4, 0, 18)
    g.r(1, 0, 1, 12, 'wood5')
    g.r(0, 12, 4, 1, 'ink5')
    g.r(0, 13, 1, 4, 'ink6')
    g.r(3, 13, 1, 4, 'ink6')
    pipe(b.face(42, 14, 5, 24, 20), 0, 0, 18, 'ink5', 4)
    walllamp(f, 21, 6)
    b.light(24, 14, 'gold4', 60, .8)
    b.light(4, 8, 'cyan4', 45, .8, own=True)


@bld('garden_teahouse', 2)
def teahouse(b, v):
    """Shoes off. The lamps are paper, the walls are paper, the tea is not."""
    D, W = b.D, b.W
    rc = ['teal3', 'purple3'][v]
    # veranda on stones
    b.level(-2, D - 14, W + 4, 18, 5).fill(plank('wood5', 4, 6))
    q = b.face(-2, D + 4, W + 4, 0, 5)
    q.r(0, 0, W + 4, 2, 'wood4', n=(0, .9, .3))
    for x in range(2, W + 2, 13):
        q.r(x, 2, 5, 3, 'stone4')
    f = b.wall(4, D - 8, W - 8, 5, 22, plaster('sand5', 3), foot=0)
    # paper screens with what goes on behind them
    f.r(2, 3, 68, 19, 'wood2')
    for i, s in enumerate('papwap'):
        x = 3 + i * 11 + (i > 2)
        f.r(x, 4, 10, 17, 'sand6', 'gold4')
        f.r(x, 14, 10, 7, 'sand6', 'gold3')
        if s == 'p':
            m = person_mask(10, 16, 5)
            f.put(m, x, 5, 'sand5', 'gold1')
        for k in (7, 11, 15):
            f.r(x, k, 10, 1, 'wood3')
        f.r(x + 5, 4, 1, 17, 'wood3')
    f.r(35, 4, 11, 18, 'gold3', e=.95) if 0 else None
    # two roofs, corners turned up

    def turned(x, y, w, d, ze, zr, seed):
        def zf(X, Y):
            ex, ey = np.minimum(X, w - X), np.minimum(Y, d - Y)
            q = np.minimum(ex, ey)
            m = min(w, d) / 2
            z = ze + (zr - ze) * (np.clip(q / m, 0, 1)) ** 1.25
            corner = np.exp(-(ex ** 2 + ey ** 2) / 90.0)
            return np.where(q >= 0, z + corner * 8, np.nan)

        def uv(X, Y, Z):
            ex, ey = np.minimum(X, w - X), np.minimum(Y, d - Y)
            s = ex < ey
            return np.where(s, Y, X), np.where(s, ex, ey) * 1.3
        r = b.field(x, y, w, d, zf, tile(rc, seed, 5, 5), uv=uv, ss=6)
        last = np.where(r.m, np.arange(r.h)[:, None], -1).max(0)
        for i in range(w):
            if last[i] > 0:
                r.r(i, last[i] - 1, 1, 2, 'gold3' if i % 6 < 2 else 'red3', n=(0, .9, .4))
        return r
    turned(-7, -5, W + 14, D + 7, 27, 44, 3)
    g = b.wall(20, 40, W - 40, 38, 9, plaster('sand6', 3), foot=0)
    for i in range(4):
        g.r(2 + i * 9, 2, 8, 6, 'sand6', 'gold4')
        g.r(6 + i * 9, 2, 1, 6, 'wood3')
    g.frame(0, 0, W - 40, 9, 'wood3')
    turned(12, 4, W - 24, 42, 46, 60, 5)
    t = b.face(W // 2 - 8, 28, 16, 58, 9)
    t.r(0, 5, 16, 3, st(rc, 1), n=(0, .5, .8))
    for x in (0, 13):
        t.r(x, 2, 3, 4, 'gold4', gloss=.5)
    # paper lamps, each a different size
    for (x, z, r, c_) in ((2, 15, 5, 'coral'), (16, 13, 4, 'gold'), (64, 13, 4, 'gold'), (77, 15, 5, 'coral')):
        l_ = b.face(x - r, D + 5, 2 * r + 1, z - r, 2 * r + 8)
        l_.r(r, 0, 1, 7, 'ink3')
        l_.ell(r + .5, r + 7, r, r, f'{c_}4', f'{c_}3', n=(0, .9, .2))
        l_.ell(r, r + 6, r * .55, r * .55, f'{c_}5', f'{c_}4')
        for k in (-2, 1):
            l_.r(1 + abs(k), r + 7 + k, 2 * r - 1 - 2 * abs(k), 1, None, f'{c_}2')
        l_.r(r - 1, 7, 3, 1, 'ink2')
    # door curtain, sandals, a stone lantern with a moth
    n = b.face(33, D - 7, 14, 5, 22)
    n.r(0, 3, 14, 19, 'wood1', 'wood0')
    for i in range(2):
        n.r(i * 7 + 0, 3, 6, 10, ['navy3', 'red3'][v], n=(0, .95, .2))
        n.ell(i * 7 + 3, 8, 1.6, 1.6, 'sand6')
    s = b.level(35, D + 5, 12, 5, 1)
    s.ell(5, 2, 7, 3, 'stone5')
    for i in (0, 3, 7):
        b.level(35 + i, D + 1, 2, 3, 6).r(0, 0, 2, 3, ['red4', 'wood2', 'navy4'][i % 3])
    b.light(3, 15, 'coral4', 70, 1)
    b.light(77, 15, 'coral4', 70, 1)
    b.light(40, 18, 'gold4', 90, 1)

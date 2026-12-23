"""The Foundry: sooty brick, rivets, chimneys, and metal that glows by itself."""
import numpy as np

from bld_kit import B, C, RID, block, brick, clap, corr, h2, panel, plain, plank, plaster, seam, st, stripes, tar
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_
from bld_docks import conelamp, roller

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


def hazard(f, x, y, w, h=4, a='gold3', c_='ink1'):
    f.r(x, y, w, h, a)
    Y, X = np.mgrid[0:h, 0:w]
    f.put((X + Y) % 8 < 4, x, y, c_)


def molten(f, x, y, w, h, seed=0):
    """own-power metal: bright heart, darker rim"""
    f.r(x, y, w, h, 'rust2', 'red3', own=True)
    f.r(x + 1, y, w - 2, h, 'gold3', 'rust4', own=True)
    if w > 4:
        f.r(x + 2, y, w - 4, h, 'gold5', 'gold4', own=True)
    if w > 7:
        f.r(x + 3, y, w - 6, h, 'gold6', 'gold5', own=True)


def hot(f, x, y, w, h, s='h', bar='ink2', arch=True, seed=0):
    """tall works window with fire behind it. h hot (own light), w lamps, . dark"""
    Y, X = np.mgrid[0:h, 0:w]
    r = w / 2
    m = (Y + .5 >= r) | (((X + .5 - r) / r) ** 2 + ((Y + .5 - r) / r) ** 2 <= 1) if arch else np.ones((h, w), bool)
    big = np.pad(m, 2)
    for _ in range(2):
        big[:-1] |= big[1:]
        big[:, :-1] |= big[:, 1:]
        big[:, 1:] |= big[:, :-1]
    f.put(big[:h + 2], x - 2, y - 2, 'stone3')
    f.shade(x - 2, y - 2, w + 4, 2, 1, big[:2])
    f.put(m, x, y, 'navy1', gloss=.7)
    k = h2(X // 4, Y // 5, seed)
    if s == 'h':
        f.put(m, x, y, None, 'red3', own=True)
        f.put(m & (Y > h * .3), x, y, None, 'rust4', own=True)
        f.put(m & (Y > h * .62), x, y, None, 'gold3', own=True)
        f.put(m & (Y > h * .84), x, y, None, 'gold4', own=True)
    elif s == 'w':
        f.put(m, x, y, None, 'gold3')
        f.put(m & (Y > h * .6), x, y, None, 'gold2')
    f.put(m & (k < .16), x, y, 'navy2' if s != 'h' else 'ink1', None if s == '.' else 'red1')
    b_ = m & ((X % 4 == 3) | (Y % 5 == 4))
    f.put(b_, x, y, bar)
    f.r(x - 2, y + h, w + 4, 2, 'stone4', n=(0, .5, .8))


def gang(b, x, y, w, z, d=7, col='gold2'):
    """grated walkway with railing; y is its south edge"""
    g = b.level(x, y - d, w, d, z)
    g.r(0, 0, w, d, 'ink5')
    for i in range(0, w, 3):
        g.r(i, 0, 1, d, 'ink3')
    r = b.face(x, y, w, z - 2, 10)
    r.r(0, 8, w, 2, 'ink3')
    rail(r, 0, 0, w, 9, st(col, 0), 5, top=st(col, 2))


def bigpipe(b, x, y, z0, h, r=5, col='rust3'):
    return b.cyl(x, y, r, z0, h, seam(col, 99), plain(st(col, 1)))


@bld('foundry_mill_a', 2)
def mill_a(b, v):
    H = 36
    f = b.wall(0, b.D, b.W, 0, H, brick(['brick2', 'brick3'][v], 5, amt=.26))
    b.saw(0, 0, b.W, b.D, H, 58, 3, seam('rust2', 10), bar='ink3', pw=11, lit=['wada.dad', 'a.dwad.a'][v], cap='rust4')
    for x in range(0, b.W + 1, 25):
        xx = min(x, b.W - 5)
        f.r(xx, 0, 5, H, 'brick3', n=(0, 1, 0))
        f.r(xx, 0, 1, H, 'brick4', n=(-.6, .8, 0))
        f.r(xx + 4, 0, 1, H, 'brick1', n=(.6, .8, 0))
        f.r(xx - 1, 0, 7, 3, 'stone4', n=(0, .5, .8))
        f.r(xx - 1, H - 5, 7, 5, 'stone3')
    for i, s in enumerate(['hw h.', 'whh w'][v]):
        if s != ' ':
            hot(f, 9 + i * 25, 6, 13, 23, s, seed=i)
    # the big door stands open on the heat
    i = [2, 3][v]
    x = 7 + i * 25
    f.r(x - 1, 5, 19, 31, 'ink2')
    f.r(x + 1, 8, 15, 28, 'rust2', 'red2', own=True)
    f.r(x + 1, 18, 15, 18, 'rust3', 'red3', own=True)
    f.r(x + 3, 24, 11, 12, 'gold3', 'rust4', own=True)
    f.r(x + 5, 28, 7, 8, 'gold5', 'gold4', own=True)
    f.r(x + 1, 27, 4, 9, 'ink1')
    f.r(x + 2, 23, 3, 4, 'ink1')
    f.r(x + 12, 14, 4, 22, 'ink2')
    hazard(f, x - 1, 4, 19, 3)
    pipe(f, 0, 3, b.W, 'ink4') if 0 else None
    b.light(x + 8, 10, 'rust4', 100, 1.3, own=True)
    b.light(15, 16, 'rust4', 60, .8, own=True)
    b.light(110, 16, 'rust4', 60, .6, own=(v == 0))


def fan(f, cx, cy, r):
    f.ell(cx, cy, r + 3, r + 3, 'rust2')
    f.ell(cx, cy, r + 2, r + 2, 'rust4', n=(0, .8, .5))
    f.ell(cx, cy, r, r, 'ink1', 'rust0', own=True)
    for i in range(6):
        a = i * np.pi / 3 + .35
        a2 = a + .62
        f.poly([(cx, cy), (cx + np.cos(a) * r, cy + np.sin(a) * r), (cx + np.cos(a2) * r * .96, cy + np.sin(a2) * r * .96)], 'ink5', n=(np.cos(a) * .4, .8, .2), gloss=.4)
        f.line(cx, cy, cx + np.cos(a) * r * .95, cy + np.sin(a) * r * .95, 'ink6')
    f.ell(cx, cy, 3.4, 3.4, 'rust4', n=(0, .8, .5))
    f.ell(cx - .5, cy - .5, 1.6, 1.6, 'rust5')
    for i in range(8):
        a = i * np.pi / 4
        f.r(round(cx + np.cos(a) * (r + 1.2) - .5), round(cy + np.sin(a) * (r + 1.2) - .5), 1, 1, 'rust1')


@bld('foundry_mill_b')
def mill_b(b, v):
    H = 48
    f = b.wall(0, b.D, b.W, 0, H, corr('rust3', 4, 6, 'rust2', .16))
    b.barrel(0, 0, b.W, b.D, H, 68, seam('ink4', 12, 3), axis='ew')
    f.r(0, 0, b.W, 3, 'ink4', n=(0, .5, .8))
    f.r(0, H - 6, b.W, 6, 'concrete2')
    f.r(0, H - 6, b.W, 1, 'concrete4', n=(0, .5, .8))
    fan(f, 24, 20, 13)
    fan(f, 62, 20, 13)
    # rolls push a hot bar out through the slot
    f.r(10, H - 12, 66, 9, 'ink2')
    f.r(12, H - 10, 62, 6, 'rust2', 'red2', own=True)
    for x in range(14, 72, 8):
        f.ell(x + 2, H - 7, 3, 3, 'ink5', gloss=.4)
        f.r(x + 1, H - 8, 2, 1, 'ink7')
    f.r(12, H - 11, 62, 2, 'gold5', 'gold4', own=True)
    hazard(f, 10, H - 3, 66, 3)
    f.r(82, 6, 11, 42, 'ink3')
    for j in range(8, 46, 4):
        f.r(84, j, 7, 2, 'ink5', n=UP_)
    win(f, 82, 24, 11, 9, 'p', 'gold3', mul='two')
    for x, y in ((18, 40), (48, 52), (78, 40)):
        vent(b, x, y, 66, 7, 5, 'rust3')
    b.light(42, 8, 'gold3', 90, 1.1, own=True)
    b.light(88, 20, 'gold4', 45, .6)


@bld('foundry_furnace')
def furnace(b, v):
    # yard slab
    b.level(0, 6, b.W, b.D - 6, 1).fill(panel('concrete3', 4, 16, 16))
    # three hot-blast stoves in the back row
    for i, x in enumerate((16, 40)):
        def mat(u, w):
            code, a, bb, g = panel('rust3', i, 14, 12, .3)(u, w)
            return code, a, bb, g
        f = b.cyl(x, 22, 11, 0, 60, mat)
        b.dome(x, 22, 11, 60, 11, panel('rust4', 2, 9, 7))
        bigpipe(b, x, 22, 70, 7, 3, 'ink5')
        f.r(6, 30, 10, 3, 'gold3')
    # fat pipe from the stoves across to the furnace
    p = b.face(8, 36, 66, 44, 11)
    p.r(0, 0, 66, 11, 'ink4', n=(0, 1, 0), gloss=.3)
    p.r(0, 0, 66, 3, 'ink6', n=(0, .3, 1), gloss=.3)
    p.r(0, 8, 66, 3, 'ink3', n=(0, .7, -.6), gloss=.3)
    for i in range(4, 66, 14):
        p.r(i, -1, 3, 13, 'ink5', n=(0, .8, .5))
    # the furnace: belly, stack, throat
    cx, cy = 76, 50
    rk = RID['rust'] * 16

    def shell(u, w, dx):
        a = np.full(u.shape, rk + 3)
        a = np.where((u % 11 == 0) & (w % 10 > 1), rk + 2, a)
        a = np.where(w % 10 == 0, rk + 4, a)
        a = np.where(w % 10 == 9, rk + 2, a)
        a = np.where((h2(u // 11, w // 10, 4) < .2), a - 1, a)
        return a.astype(np.int16)
    b.taper(cx, cy, 25, 27, 0, 22, shell)
    b.taper(cx, cy, 27, 16, 22, 48, shell)
    b.cyl(cx, cy, 17, 70, 4, plain('ink4'), plain('ink5'))
    b.taper(cx, cy, 13, 9, 74, 14, shell)
    t = b.level(cx - 9, cy - 9, 18, 18, 88)
    t.ell(9, 9, 9, 9, 'ink4')
    t.ell(9, 9, 7, 7, 'rust2', 'red3', own=True)
    t.ell(9, 10, 5, 4.5, 'gold4', 'gold3', own=True)
    F = b.face(cx - 28, cy + 27, 56, 0, 90)
    # glowing seams where the heat shows through
    for i in range(6, 50):
        q = (i - 28) / 27
        if abs(q) < .9:
            dy = int(np.sqrt(1 - q * q) * 27) - 27
            if h2(i // 5, 3) > .25:
                F.r(i, 66 + dy, 1, 2, 'rust4', 'red3' if abs(q) > .6 else 'rust4', own=True)
    # gas main bending down from the throat
    for i in range(30):
        a = i / 29
        xx = 88 + int(20 * np.sin(a * np.pi / 2))
        zz = 84 - int(26 * (1 - np.cos(a * np.pi / 2)))
        f = b.face(xx - 4, cy + 4 + int(a * 14), 9, zz - 4, 9)
        f.ell(4.5, 4.5, 4.6, 4.6, 'ink4', n=(.3, .7, .5), gloss=.3)
        f.r(2, 1, 3, 2, 'ink6', n=(-.2, .3, 1), gloss=.3)
    f = bigpipe(b, 106, cy + 22, 0, 60, 5, 'ink4')
    f.r(-1, 18, 12, 2, 'ink6')
    f.r(-1, 40, 12, 2, 'ink6')
    gang(b, 44, cy + 33, 66, 30)
    gang(b, 56, cy + 25, 44, 52)
    # ladder between them
    L = b.face(60, cy + 33, 6, 30, 26)
    for j in range(0, 26, 3):
        L.r(0, j, 6, 1, 'gold3')
    L.r(0, 0, 1, 26, 'gold2')
    L.r(5, 0, 1, 26, 'gold2')
    # tap hole and runner
    G = b.face(58, b.D, 36, 0, 26)
    G.r(4, 4, 28, 22, 'concrete2')
    G.r(4, 4, 28, 2, 'concrete4', n=(0, .5, .8))
    G.ell(18, 16, 9, 9, 'ink1')
    G.r(9, 16, 18, 10, 'ink1')
    G.ell(18, 17, 7, 7, 'rust3', 'red3', own=True)
    G.r(11, 17, 14, 9, 'rust3', 'red3', own=True)
    G.ell(18, 18, 5, 5, 'gold3', 'rust4', own=True)
    molten(G, 13, 17, 10, 9)
    b.level(66, b.D, 20, 10, 0).r(3, 0, 14, 8, 'ink3')
    molten(b.level(66, b.D, 20, 10, 0), 5, 0, 10, 7)
    # control cabin on the left
    f, t = b.box(2, b.D - 26, 40, 24, 0, 20, brick('brick2', 3), tar('ink4'), par=2, cop='rust3')
    win(f, 4, 4, 16, 9, 'p', 'gold3', mul='two')
    door(f, 26, 10, 17, 'red3', 'gold3', step=False)
    hazard(f, 0, 17, 24, 3)
    r = b.face(8, b.D - 10, 8, 20, 6)
    r.r(1, 1, 5, 5, 'red4', 'red5')
    r.r(2, 1, 2, 2, 'red6', 'red6')
    b.light(76, 8, 'rust5', 110, 1.6, own=True)
    b.light(76, 40, 'rust4', 90, .8, own=True)
    b.light(12, 12, 'gold4', 50, .7)


@bld('foundry_stacks')
def stacks(b, v):
    rk = RID['brick'] * 16
    f, dk = b.box(0, 14, b.W, b.D - 14, 0, 18, brick('brick2', 7), tar('ink4', 3), par=2, cop='stone3')
    hot(f, 6, 5, 9, 11, 'h', seed=2)
    hot(f, 49, 5, 9, 11, '.', seed=4)
    door(f, 26, 12, 16, 'rust3', 'stone3', style='plank', step=False)
    for i, (cx, cy, h) in enumerate(((19, 28, 118), (45, 38, 112))):
        def mat(u, w, dx, h=h):
            r = w // 4
            uu = u + (r % 2) * 4
            hh = h2(uu // 8, r, i)
            a = np.where(hh < .14, rk + 2, np.where(hh > .9, rk + 4, rk + 3))
            a = np.where((w % 4 == 3) & (hh < .3), rk + 2, a)
            for q in (22, 52, 84):
                a = np.where((w >= q) & (w < q + 3), RID['ink'] * 16 + 4, a)
            a = np.where(w < 7, RID['brick'] * 16 + 1 + (w < 5), a)
            wh = (w > 9) & (w < 19)
            a = np.where(wh, RID['sand'] * 16 + 5, a)
            a = np.where((w > 9) & (w < 14), RID['red'] * 16 + 3, a)
            return a.astype(np.int16)
        b.taper(cx, cy, 13, 9.5, 16, h, mat)
        z = 16 + h
        b.cyl(cx, cy, 11, z, 4, plain('brick4'), plain('brick3'))
        t = b.level(cx - 11, cy - 11, 22, 22, z + 4)
        t.ell(11, 11, 11, 11, 'brick4')
        t.ell(11, 11, 7.5, 7.5, 'ink0', None)
        t.ell(11, 13, 5, 4, 'ink0', 'gold0', own=True)
        F = b.face(cx - 12, cy + 12, 24, 0, z)
        for (dx, dz) in ((2, 4), (18, 4), (10, 3)):
            q = b.face(cx - 12 + dx, cy + 8, 4, z - 2, 6)
            q.r(0, 0, 4, 4, 'red4', 'red4')
            q.r(1, 0, 2, 2, 'red6', 'red6')
        L = b.face(cx + 1, cy + 11, 5, 18, h - 6)
        for j in range(0, h - 6, 4):
            L.r(0, j, 4, 1, 'ink5')
    b.light(12, 10, 'rust4', 60, .9, own=True)
    b.light(32, 120, 'red4', 90, .8)


@bld('foundry_office')
def office(b, v):
    H = 44
    f, dk = b.box(0, 0, b.W, b.D, 0, H, brick('brick3', 14, amt=.24), tar('ink4', 5), par=3, cop='stone4')
    f.fill(block('stone3', 4, 12, 6), 0, H - 7, b.W, 7)
    win(f, 5, 7, 12, 12, 'b', 'sand4', lintel='stone4')
    win(f, 47, 7, 12, 12, 'l', 'sand4', lintel='stone4')
    f.r(24, 2, 16, 18, 'stone3')
    g = b.face(20, b.D, 24, H - 1, 12)
    g.poly([(0, 12), (12, 2), (24, 12)], 'brick3')
    g.line(0, 11, 11, 2, 'stone5', t=2)
    g.line(12, 2, 23, 11, 'stone5', t=2)
    clock(f, 32, 9, 8, 5, 55)
    door(f, 26, 12, 20, 'rust3', 'stone4', style='panel')
    win(f, 5, H - 22, 13, 13, 'p', 'sand4', lintel='stone4')
    # notice board nobody reads
    f.r(45, H - 23, 16, 14, 'wood2')
    f.r(46, H - 22, 14, 12, 'wood4')
    for (x, y, w, h, c_) in ((47, 1, 5, 6, 'sand6'), (53, 2, 5, 4, 'red4'), (48, 8, 4, 3, 'gold5'), (53, 7, 6, 4, 'sand6')):
        f.r(x, H - 22 + y, w, h, c_)
    f.r(44, H - 25, 18, 2, 'rust3', n=(0, .5, .8))
    walllamp(f, 41, H - 18, rad=65)
    walllamp(f, 22, H - 18, light=False)
    chimney(b, 8, 14, 41, 16, 9, 8, pots=2)
    vent(b, 48, 18, 41, 7, 3.5)
    skylight(b, 24, 24, 41, 18, 11, 4, 'w')
    b.light(32, 36, 'gold5', 60, .7)
    b.light(11, 14, 'gold4', 45, .6)


@bld('foundry_shed_a', 2)
def shed_a(b, v):
    H = 24
    col = ['rust3', 'teal3'][v]
    f = b.wall(0, b.D, 56, 0, H, corr(col, 3, 6, 'rust2', .16))
    roller(f, 8, 30, 19, 'ink5', [10, 0][v], None, 'rust4')
    if v == 0:
        f.r(16, H - 9, 10, 9, 'ink3', e=.5)
        f.r(18, H - 6, 6, 3, 'gold5', e=1)
    win(f, 43, 6, 9, 10, 'aw'[v], 'rust4', mul='sash')
    b.gable_ew(0, 0, 56, b.D, H, 33, seam(['ink4', 'rust2'][v], 9, 2), over=3, side=2, cap='ink6', eave='ink5')
    vent(b, 14, 30, 32, 6, 4, 'rust3')
    vent(b, 40, 30, 32, 6, 4, 'rust3')
    # crane rail runs out of the shed over the yard
    b.level(56, 10, 24, b.D - 10, 1).fill(panel('concrete3', 1, 12, 12))
    for y in (22, b.D - 1):
        p = b.face(73, y, 5, 0, 27)
        p.r(0, 0, 5, 27, 'gold3', n=(0, 1, 0))
        p.r(0, 0, 1, 27, 'gold4', n=(-.6, .8, 0))
        p.r(4, 0, 1, 27, 'gold2', n=(.6, .8, 0))
        hazard(p, 0, 21, 5, 6)
        g = b.face(52, y, 28, 27, 6)
        b.level(52, y - 4, 28, 4, 33).r(0, 0, 28, 4, 'gold4')
        g.r(0, 0, 28, 6, 'gold3')
        g.r(0, 0, 28, 1, 'gold5', n=(0, .5, .8))
        g.r(0, 2, 28, 2, 'gold2')
        g.r(0, 5, 28, 1, 'gold2')
    t = b.level(60, 18, 9, b.D - 20, 36)
    t.r(0, 0, 9, t.h, 'ink4')
    t.r(1, 12, 7, 12, 'red3')
    k = b.face(60, b.D - 2, 9, 30, 6)
    k.r(0, 0, 9, 6, 'ink4')
    h = b.face(62, b.D - 4, 6, 8, 24)
    h.r(2, 0, 1, 16, 'ink6')
    h.ell(3, 19, 3, 3, 'gold4', hole=1.4)
    h.r(3, 14, 3, 4, None)
    for i, c_ in enumerate(('rust3', 'rust4', 'ink5')):
        q = b.face(57 + i * 5, b.D, 5, 0, 5)
        q.ell(2.5, 2.5, 2.5, 2.5, c_)
        q.ell(2.5, 2.5, 1, 1, 'ink1')
    conelamp(b, f, 23, 0 + 1, rad=75)
    b.light(66, 24, 'gold4', 55, .6)


@bld('foundry_shed_b', 2)
def shed_b(b, v):
    H = 24
    f = b.wall(0, b.D, b.W, 0, H, plank(['wood2', 'wood3'][v], 2, 7))
    f.r(0, H - 4, b.W, 4, 'concrete2')
    # long bench window: somebody is welding
    f.r(4, 4, 36, 14, 'rust3')
    f.r(5, 5, 34, 12, 'ink2', 'navy1')
    f.r(5, 13, 34, 4, 'ink3', 'ink2')
    f.r(16, 7, 8, 8, 'ink1', 'ink1')
    f.r(17, 5, 5, 4, 'ink1', 'ink1')
    f.r(26, 10, 4, 3, 'ice6', 'ice6', own=True)
    f.r(25, 9, 1, 5, 'ice4', 'ice4', own=True)
    f.r(30, 9, 1, 5, 'ice4', 'ice4', own=True)
    f.r(27, 8, 2, 1, 'ice4', 'ice4', own=True)
    f.r(22, 7, 2, 7, 'navy4', 'navy5', own=True)
    for (x, y) in ((31, 7), (33, 9), (32, 12), (35, 14), (24, 6), (29, 6), (36, 10), (34, 15)):
        f.r(x, y, 1, 1, 'gold5', 'gold5', own=True)
    for x in (13, 21, 31):
        f.r(x, 5, 1, 12, 'rust3')
    f.r(5, 17, 34, 1, 'rust4', n=(0, .5, .8))
    door(f, 47, 12, 19, 'rust3', 'wood4', style='plank', step=False)
    r = b.gable_ew(0, 0, b.W, b.D, H, 32, corr('rust3' if v == 0 else 'ink4', 5, 9, 'rust2' if v == 0 else 'rust3', .14), over=3, side=2, cap='rust5', eave='rust2')
    # a spanner taller than a man nailed to the roof edge
    s = b.face(8, b.D + 3, 46, H - 2, 14)
    s.r(9, 5, 28, 4, 'ink7', n=(0, .8, .6), gloss=.4)
    s.r(9, 8, 28, 1, 'ink5')
    for cx, d in ((6, -1), (40, 1)):
        s.ell(cx, 7, 6, 6, 'ink7', n=(0, .8, .6), gloss=.4)
        s.r(cx + (d * 3 if d > 0 else -6), 5, 4, 4, 'ink2')
    chimney(b, 48, 10, 26, 16, 8, 7, plain('ink4'), cap='ink5', pots=0)
    b.light(28, 12, 'ice5', 80, 1.1, own=True)
    walllamp(f, 44, 6, rad=50)


@bld('foundry_canteen')
def canteen(b, v):
    H = 30
    f, dk = b.box(0, 0, b.W, b.D, 0, H, brick('brick3', 19), tar('ink4', 4), par=3, cop='sand4')
    f.r(0, H - 5, b.W, 5, 'stone3')
    X, Y, W, Hh = shopfront(f, 3, 9, 52, 21, 'red3', 'gold4', plinth=4)
    f.r(X, Y + 11, W, 4, 'wood3', e=.8)
    for q in (5, 23, 41):
        pendant(f, X + q, Y, 2)
    guest(f, X + 2, Y + 12, 'navy4', 'wood1', hat='gold4')
    guest(f, X + 12, Y + 12, 'rust4', 'ink2')
    guest(f, X + 27, Y + 12, 'sand6', 'stone6')
    guest(f, X + 38, Y + 12, 'red4', 'brick2')
    for q in (9, 19, 34):
        f.r(X + q, Y + 9, 4, 2, 'sand6', e=1)
    shopbars(f, X, Y, W, Hh, 4, 'red3')
    door(f, 62, 12, 19, 'red3', 'sand5', style='glass')
    f.r(2, 1, 76, 7, 'red2')
    f.text(5, 1, 'CANTEEN', 'sand6', 'gold4', gap=2)
    # soup, steaming, on the roof
    s = b.face(22, 34, 40, H - 2, 34)
    s.r(8, 26, 2, 8, 'ink4')
    s.r(28, 26, 2, 8, 'ink4')
    s.ell(19, 15, 18, 13, 'red4', 'red2', n=(0, .9, .3))
    s.r(0, 0, 40, 15, None)
    Yc, Xc = np.mgrid[0:16, 0:40]
    b.col[s.row:s.row + 15, b.X + s.x:b.X + s.x + 40] = np.where(np.ones((15, 40), bool) & (b.col[s.row:s.row + 15, b.X + s.x:b.X + s.x + 40] == C('red4')), C('asphalt5'), b.col[s.row:s.row + 15, b.X + s.x:b.X + s.x + 40])
    b.gl[s.row:s.row + 15, b.X + s.x:b.X + s.x + 40] = 0
    s.ell(19, 15, 19, 4.5, 'sand6', 'gold3', n=(0, .5, .8))
    s.ell(19, 15, 16, 3, 'rust4', 'gold3', n=(0, .2, 1))
    s.r(12, 26, 14, 3, 'red3', n=(0, 1, 0))
    s.ctext(19, 19, 'SOUP', 'sand6', 'gold5', bold=False)
    neon(s, linemask(40, 11, [[(10, 10), (8, 6), (12, 3), (10, 0)], [(19, 10), (17, 6), (21, 3), (19, 0)], [(28, 10), (26, 6), (30, 3), (28, 0)]], 2), 0, 0, 'gold', hal=False)
    vent(b, 10, 16, H - 3, 12, 4, 'ink5')
    ac(b, 62, 8, H - 3, 12, 9)
    b.light(18, 14, 'gold4', 85, 1.1)
    b.light(44, 14, 'gold4', 85, 1)
    b.light(40, 40, 'gold3', 70, .6)


@bld('foundry_flats', 3)
def flats(b, v):
    H = 60
    f, dk = b.box(0, 0, b.W, b.D, 0, H, brick(['brick2', 'brick3', 'rust3'][v], 29 + v, amt=.26), tar('ink4', v), par=3, cop='stone4')
    f.fill(block('stone3', 4, 12, 6), 0, H - 8, b.W, 8)
    rows = [['wc.p', 'a.tw'], ['.wbc', 'wl.a'], ['twc.', '.awk']][v]
    # two stair towers, flats between
    for x in (0, 52):
        for j in range(2):
            win(f, x + 4, 6 + j * 19, 12, 12, rows[j][(x > 0) * 2], 'sand4', lintel='stone4')
            win(f, x + 29, 6 + j * 19, 12, 12, rows[j][(x > 0) * 2 + 1], 'sand4', lintel='stone4')
        f.r(x + 19, 3, 7, H - 24, 'brick1')
        for j in range(5, H - 24, 6):
            f.r(x + 20, j, 5, 4, 'navy1', 'gold2' if (j // 6 + v) % 3 else None, gloss=.7)
        door(f, x + 17, 11, 18, ['rust3', 'teal3', 'navy3'][v], 'stone4', style='panel')
        win(f, x + 32, H - 19, 11, 10, 'k.wl.p'[v * 2 + (x > 0)], 'sand4')
        win(f, x + 3, H - 19, 11, 10, '.awcp,'[v * 2 + (x > 0)], 'sand4')
        # washing under the first-floor sill
        f.r(x + 2, 22, 40, 1, 'stone5')
        f.r(x + 20, 22, 5, 1, None)
        washing(f, x + 3, 23 - 1, 14, [[('shirt', 'sand5')], [('pants', 'navy4'), ('sock', 'red4')], [('sheet', 'ice5')]][(v + (x > 0)) % 3])
        walllamp(f, x + 22, H - 22, rad=55)
    pipe(f, 47, 3, H - 3, 'rust3')
    for x in (12, 60):
        chimney(b, x, 14, H - 3, 15, 16, 8, pots=4)
    if v == 0:
        pigeons(b, 34, 34, H - 3)
    elif v == 1:
        laundry(b, 30, 38, H - 3, 32, [('sheet', 'sand6'), ('shirt', 'rust4')])
    else:
        hut(b, 38, 26, H - 3, 16, 12, 13)
    aerial(b, 84, 40, H - 3, 15)


@bld('foundry_tanks')
def tanks(b, v):
    b.level(0, 8, b.W, b.D - 8, 1).fill(panel('concrete3', 7, 16, 14))
    # a gasholder and a ball
    f = b.cyl(24, 32, 22, 0, 30, panel('teal3', 3, 13, 10, .4), None)
    b.dome(24, 32, 22, 30, 8, panel('teal4', 3, 11, 9, .3))
    for i in range(0, 44, 11):
        q = (i + .5 - 22) / 22
        yy = 32 + np.sqrt(max(0, 1 - q * q)) * 23
        g = b.face(2 + i - 1, yy, 3, 0, 40)
        g.r(0, 0, 3, 40, 'rust3', n=(q, .8, 0))
        g.r(0, 0, 1, 40, 'rust4', n=(-.6, .7, 0))
    F = b.face(2, 54, 44, 0, 30)
    hazard(F, 13, 12, 18, 4)
    # gauge, needle in the red
    F.ell(22, 21, 5.5, 5.5, 'gold3')
    F.ell(22, 21, 4.2, 4.2, 'sand6', 'gold5')
    F.r(24, 18, 2, 3, 'red4', 'red4')
    F.line(22, 21, 24, 18, 'ink1')
    for (lx, ly) in ((50, 36), (72, 36), (54, 54), (69, 54)):
        b.face(lx, ly, 3, 0, 16).r(0, 0, 3, 16, 'ink5')
    bx = b.face(46, 56, 32, 8, 32)
    X, Y = np.mgrid[0:32, 0:32][1], np.mgrid[0:32, 0:32][0]
    m = (X - 15.5) ** 2 + (Y - 15.5) ** 2 <= 15.6 ** 2
    for y in range(32):
        for x in range(32):
            if m[y, x]:
                nx, nz = (x - 15.5) / 15.6, -(y - 15.5) / 15.6
                bx.r(x, y, 1, 1, 'rust5' if y < 9 and x < 20 else 'rust4' if y < 24 else 'rust3', n=(nx, np.sqrt(max(0, 1 - nx * nx - nz * nz)), nz), gloss=.3)
    for i in range(32):
        q = (i - 15.5) / 15.6
        bx.r(i, 16 + int(3 * np.sqrt(max(0, 1 - q * q))), 1, 2, 'rust2', n=(q, .9, 0))
    bx.r(11, 6, 9, 1, 'rust2')
    bx.ctext(16, 9, 'H2', 'sand6')
    gang(b, 20, 62, 58, 32, 6)
    L = b.face(40, 62, 6, 0, 32)
    for j in range(1, 32, 3):
        L.r(0, j, 6, 1, 'gold3')
    L.r(0, 0, 1, 32, 'gold2')
    L.r(5, 0, 1, 32, 'gold2')
    r = b.face(23, 62, 5, 40, 7)
    r.r(0, 1, 5, 5, 'red4', 'red5')
    r.r(1, 1, 2, 2, 'red6', 'red6')
    b.light(25, 38, 'red4', 70, .8)
    b.light(24, 14, 'gold4', 50, .7)


@bld('foundry_hammer')
def hammer(b, v):
    H = 58
    f = b.wall(0, b.D, b.W, 0, H, brick('brick2', 37, amt=.26))
    b.gable_ew(0, 0, b.W, b.D, H, 70, seam('rust2', 10, 5), over=2, side=2, cap='rust4', eave='ink5')
    # open front with fire in it
    x, w, y = 14, 68, 6
    f.r(x - 3, y - 4, w + 6, H - y + 4, 'ink4')
    for j in range(y, H, 6):
        f.r(x - 2, j, 1, 1, 'ink6')
        f.r(x + w + 1, j, 1, 1, 'ink6')
    hazard(f, x - 3, y - 4, w + 6, 4)
    f.r(x, y, w, H - y, 'ink1', 'brick0', own=True)
    f.r(x, y + 24, w, H - y - 24, 'ink1', 'gold0', own=True)
    f.r(x, H - 14, w, 14, 'rust1', 'gold1', own=True)
    for q in range(x + 6, x + w, 13):
        f.r(q, y, 2, H - y - 6, 'ink2', None)
    f.r(x, H - 6, w, 6, 'concrete1', 'rust2', own=True)
    # the hammer: two bowed legs, a cylinder, a ram as big as a car
    for s in (0, 1):
        for j in range(38):
            q = j / 37
            ww = 9 + int(4 * q)
            xx = 32 - int(14 * q ** 2) if s == 0 else 96 - 32 - 9 + int(14 * q ** 2) - int(4 * q)
            f.r(xx, 16 + j, ww, 1, 'rust4', n=(-.2 if s == 0 else .2, 1, 0), gloss=.3)
            f.r(xx, 16 + j, 1, 1, 'rust5', n=(-.7, .7, 0))
            f.r(xx + ww - 1, 16 + j, 1, 1, 'rust2', n=(.7, .7, 0))
            if s == 0:
                f.r(xx + ww - 2, 16 + j, 1, 1, 'rust3', 'rust3' if j > 14 else None, own=True)
            else:
                f.r(xx + 1, 16 + j, 1, 1, 'rust3', 'rust3' if j > 14 else None, own=True)
    f.r(28, 8, 40, 12, 'rust3', n=(0, 1, 0))
    f.r(28, 8, 40, 2, 'rust5', n=(0, .5, .8))
    f.r(28, 18, 40, 2, 'rust2')
    for i in range(31, 66, 6):
        f.r(i, 13, 2, 2, 'rust5')
    f.r(40, 2, 16, 12, 'ink5', gloss=.4)
    f.r(40, 2, 4, 12, 'ink7', gloss=.4, n=(-.5, .8, 0))
    f.r(46, 20, 4, 8, 'ink8', gloss=.6)
    f.r(37, 27, 22, 13, 'ink5', n=(0, 1, 0), gloss=.4)
    f.r(37, 27, 22, 2, 'ink7', n=(0, .5, .8), gloss=.4)
    f.r(37, 27, 2, 13, 'ink6', n=(-.6, .8, 0), gloss=.4)
    f.r(37, 38, 22, 2, 'ink4', 'rust3', own=True)
    f.ctext(48, 30, '80', 'gold4', bold=True)
    # white-hot billet on the anvil
    f.r(39, 44, 19, 4, 'gold5', 'gold5', own=True)
    f.r(41, 44, 15, 2, 'gold6', 'gold6', own=True)
    f.r(36, 48, 25, 4, 'ink5', gloss=.4)
    f.r(36, 48, 25, 1, 'ink7', 'gold3', own=True)
    f.r(41, 52, 15, 6, 'ink3')
    for (i, j) in ((32, 42), (28, 39), (63, 43), (67, 38), (61, 47), (30, 46), (71, 44), (25, 45)):
        f.r(i, j, 2, 1, 'gold5', 'gold5', own=True)
    # smith
    f.r(20, 45, 5, 11, 'ink1')
    f.r(20, 40, 4, 5, 'ink1')
    f.r(25, 47, 12, 1, 'ink2')
    f.r(24, 41, 1, 12, 'rust3', 'rust3', own=True)
    win(f, 2, 12, 8, 14, 'a', 'stone4', mul='sash')
    win(f, 86, 12, 8, 14, '.', 'stone4', mul='sash')
    for q in (16, 72):
        vent(b, q, 34, 66, 10, 5, 'rust3')
    # steam pipe
    bigpipe(b, 48, 40, 66, 16, 4, 'ink5')
    b.light(48, 12, 'gold4', 110, 1.6, own=True)
    b.light(48, 40, 'rust4', 80, .8, own=True)


@bld('foundry_crusher')
def crusher(b, v):
    # steel tub, open to the sky, seen from above
    H = 34
    f, _ = b.box(0, 8, b.W, b.D - 8, 0, H, panel('concrete3', 5, 24, 11), plain('ink4'))
    t = b.level(0, 8, b.W, b.D - 8, H)
    hazard(t, 0, 0, b.W, 5)
    hazard(t, 0, b.D - 8 - 5, b.W, 5)
    for x in (0, b.W - 5):
        t.r(x, 0, 5, b.D - 8, 'gold3')
        for j in range(0, b.D - 8, 8):
            t.poly([(x, j + 4), (x + 5, j), (x + 5, j + 4), (x, j + 8)], 'ink1')
    # inside
    n = b.face(5, 13, b.W - 10, H - 12, 12)
    n.r(0, 0, b.W - 10, 12, 'ink3')
    for i in range(2, b.W - 14, 9):
        n.r(i, 1, 2, 11, 'ink4')
    fl = b.level(5, 13, b.W - 10, b.D - 26, H - 12)
    fl.r(0, 0, b.W - 10, b.D - 26 - 12 + 2, 'ink2')
    # a car that has seen better days
    fl.r(28, 10, 32, 16, 'ink1')
    fl.r(29, 9, 30, 15, 'cyan3', n=(0, .1, 1))
    fl.r(36, 11, 14, 11, 'cyan4')
    fl.r(37, 12, 4, 9, 'navy2', gloss=.8)
    fl.r(46, 12, 3, 9, 'navy2', gloss=.8)
    fl.r(29, 16, 6, 2, 'rust3')
    fl.r(53, 11, 5, 5, 'rust3')
    # jaws from both sides
    j = b.level(5, 13, b.W - 10, b.D - 26, H - 3)
    hh = b.D - 26 - 6
    for s in (0, 1):
        x = 0 if s == 0 else b.W - 10 - 18
        j.r(x, -2, 18, hh, 'rust4', n=(0, 0, 1))
        j.r(x, -2, 18, 2, 'rust5')
        j.r(x + (14 if s == 0 else 0), -2, 4, hh, 'rust3')
        j.r(x + 5, 6, 7, hh - 16, 'ink5', gloss=.4)
        j.r(x + 6, 7, 2, hh - 18, 'ink8', gloss=.5)
        for q in range(-1, hh - 4, 8):
            px = 18 if s == 0 else b.W - 10 - 18
            d = 1 if s == 0 else -1
            j.poly([(px, q), (px + d * 9, q + 4), (px, q + 8)], 'ink7', n=(0, .1, 1), gloss=.4)
            j.poly([(px, q + 4), (px + d * 9, q + 4), (px, q + 8)], 'ink5', n=(0, .6, .8), gloss=.4)
        F = b.face(5 + x, 13 + hh - 2, 18, H - 12, 9)
        F.r(0, 0, 18, 9, 'rust2')
    # redraw the south rim over the tub
    hazard(t, 0, b.D - 8 - 5, b.W, 5)
    t.r(0, b.D - 9, b.W, 1, 'gold4', n=(0, .5, .8))
    # front: big cog and the operator's box
    gear(f, 20, 17, 11, 'rust3')
    gear(f, 37, 22, 6, 'rust4')
    f.r(48, 5, 40, 13, 'ink2')
    f.ctext(68, 8, 'CRUSH', 'gold4', 'gold4', bold=True)
    f.frame(48, 5, 40, 13, 'gold2')
    for x in range(50, 88, 6):
        f.r(x, 22, 4, 12, 'ink3')
        f.r(x, 22, 4, 1, 'ink5')
    c_, tt = b.box(70, 2, 24, 18, H, 20, corr('gold3', 2, 6), seam('ink4'))
    c_.r(2, 3, 20, 10, 'ink2')
    panes(c_, 3, 4, 18, 8, 'p')
    m = b.face(80, 14, 6, H + 20, 7)
    m.r(0, 1, 6, 5, 'red4', 'red5')
    m.r(1, 1, 2, 2, 'red6', 'red6')
    b.light(68, 20, 'gold4', 75, .9)
    b.light(82, 50, 'red4', 70, .7)


@bld('foundry_police')
def fpolice(b, v):
    from bld_old import policelamp
    H = 44
    f, dk = b.box(0, 0, b.W, b.D, 0, H, brick('brick2', 43, amt=.24), tar('ink4', 2), par=3, cop='rust4')
    f.r(0, H - 8, b.W, 8, 'concrete2')
    f.r(0, H - 8, b.W, 1, 'concrete4', n=(0, .5, .8))
    f.r(0, 2, b.W, 12, 'navy2')
    f.frame(0, 2, b.W, 12, 'rust3')
    f.ctext(48, 5, 'POLICE', 'sand6', 'navy6', bold=True, gap=3)
    for i, s in enumerate('ap'):
        x = [6, 73][i]
        win(f, x, 19, 17, 14, s, 'rust4', mul='grid')
    # iron cage porch
    f.r(32, 17, 32, 27, 'ink2')
    f.r(32, 17, 32, 2, 'rust4', n=(0, .5, .8))
    door(f, 41, 14, 21, 'navy3', 'rust4', style='double')
    for x in range(33, 64, 4):
        if not 39 < x < 56:
            f.r(x, 19, 1, 25, 'rust3')
    policelamp(b, 30, b.D + 4, 13)
    policelamp(b, 66, b.D + 4, 13)
    # searchlight and siren on the roof
    vent(b, 20, 22, H - 3, 9, 5, 'rust3')
    s = b.cyl(76, 28, 5, H - 3, 8, plain('ink4'), plain('ink5'))
    q = b.face(66, 32, 20, H + 3, 16)
    q.ell(10, 8, 8, 8, 'ink3')
    q.ell(10, 8, 6.5, 6.5, 'navy6', 'ice5', gloss=.8)
    q.ell(8, 6, 2.5, 2.5, 'ice6', 'ice6', gloss=.8)
    skylight(b, 36, 18, H - 3, 20, 12, 4, 'a')
    b.light(30, 18, 'navy5', 80, 1.2)
    b.light(66, 18, 'navy5', 80, 1.2)

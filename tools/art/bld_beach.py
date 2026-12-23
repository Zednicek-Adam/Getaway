"""Sunset Beach: ice-cream colours, round corners, and signs that glow like the end of a good day."""
import numpy as np

from bld_kit import C, RGB, clap, corr, glass, h2, panel, plain, plank, plaster, seam, st, straw, stripes, tar, tile
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_
from bld_old import arch_mask
from bld_grid import ball, lightup, nround, parasol

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


def deck(c1='coral4', c2=None, q=9, seed=0):
    """terrace tiles, two quiet pastels in a chessboard"""
    c2 = c2 or st(c1, 1)

    def m(u, v):
        h = h2(u // q, v // q, seed)
        a = ((u // q) + (v // q)) % 2 == 0 if seed < 5 else h > .3
        code = np.where(a, C(c1), C(c2))
        code = np.where((h < .1) & a, C(st(c1, -1)), code)
        e = (u % q == q - 1) | (v % q == q - 1)
        z = np.zeros(u.shape, np.float32)
        return code.astype(np.int16), z + np.where(u % q == q - 1, .22, 0), z + np.where(v % q == q - 1, .22, 0), z + np.where(e, 0, .15)
    return m


def pool(b, x, y, w, d, z, rim='sand6', float_=None):
    q = b.level(x, y, w, d, z)
    q.r(0, 0, w, d, rim)
    q.r(0, d - 1, w, 1, st(rim, -1))
    q.r(2, 2, w - 4, d - 4, 'cyan3', 'cyan2', gloss=.9)
    q.r(2, 2, w - 4, 1, 'cyan1', 'cyan1', gloss=.9)
    for i in range(3 + w * d // 300):
        a, c_ = h2(i, x, y), h2(i, y, x + 3)
        ww = 4 + int(a * 5)
        q.r(3 + int(a * (w - 8 - ww)), 4 + int(c_ * (d - 8)), ww, 1, 'cyan5', 'cyan4', gloss=.9)
    if float_:
        q.ell(w * .68, d * .5, 3.4, 2.8, float_, 'coral1')
        q.ell(w * .68, d * .5, 1.5, 1.1, 'cyan3', 'cyan2')
    return q


def lounger(b, x, y, z, col='coral4'):
    q = b.level(x, y, 6, 12, z + 2)
    q.r(0, 0, 6, 12, col)
    q.r(0, 0, 6, 3, 'sand6')
    q.r(0, 7, 6, 1, st(col, -1))


def palm(b, x, y, z, h=16, r=9):
    f = b.face(x - 2, y, 5, z, h)
    for j in range(h):
        f.r(1 + (j // 6) % 2, h - 1 - j, 2, 1, 'wood4' if j % 3 else 'wood3')
    t = b.face(x - r - 1, y + 1, 2 * r + 4, z + h - r, 2 * r + 2)
    for i, (dx, dy) in enumerate(((-1, -.2), (1, -.2), (-.8, -.75), (.8, -.75), (0, -1), (-.75, .35), (.75, .35), (0, .4))):
        for k in range(r + 1):
            a = k / r
            xx, yy = r + 1 + dx * k, r + dy * k + a * a * 4
            w = 3 if .2 < a < .7 else 2
            t.r(round(xx), round(yy), w, 2, 'leaf4' if i in (2, 3, 4) else 'leaf3', n=(dx * .6, .4, .7))
            if k % 2:
                t.r(round(xx), round(yy) + 2, 1, 1, 'leaf2')
    t.r(r, r, 3, 2, 'wood3')


def eyebrow(f, x, y, w, col='sand6'):
    f.r(x, y, w, 2, col, n=UP_)
    f.r(x, y + 2, w, 1, st(col, -2), n=(0, 1, 0))
    f.shade(x + 1, y + 3, w - 2, 1, -1)


# ------------------------------------------------------------------- art deco
@bld('beach_deco_a', 3)
def deco_a(b, v):
    D, H = b.D, 48
    body, trim, r1, name = [('coral5', 'cyan4', 'cyan', 'OCEAN'), ('teal5', 'coral4', 'coral', 'CORAL'), ('gold5', 'purple4', 'pink', 'PALMS')][v]
    f = b.rbox(0, 0, b.W, D, 0, H, 18, plaster(body, 3 + v, .06), deck(['coral3', 'teal4', 'sand4'][v], None, 9, v), 'sand6')
    f.band(0, 2, 'sand6', nz=.8)
    for yy in (4, 7):
        f.band(yy, 1, trim, f'{r1}3')
    f.band(H - 4, 4, st(trim, -1))
    side = 0 if v != 1 else 1
    X = (lambda x, w: b.W - x - w) if side else (lambda x, w: x)
    # two floors of windows that wrap round the corner
    for j, pat in enumerate((['wa.w', 'c.wp'], ['aw.c', '.wpw'], ['w.cw', 'pa.w'])[v]):
        y = 11 + j * 13
        for i, x in enumerate((4, 17, 30)):
            win(f, X(x, 11), y, 11, 9, pat[i], 'sand6', mul='two', sill=False)
        f.band(y - 2, 1, 'sand6', None, *((0, 44) if not side else (36, 80)), nz=.7)
        f.band(y + 10, 1, st(body, -2), None, *((0, 44) if not side else (36, 80)))
    # portholes climb beside the fin
    for j in range(2):
        port(f, X(69, 0), 15 + j * 13, 5, 'wt'[(j + v) % 2], 'sand6', bolts=False)
    # fin with the name
    fx = X(47, 14)
    g, t = b.box(fx, D - 10, 14, 13, 0, 72, plaster('sand6', 3, .05), plain('sand6'))
    g.r(2, 3, 10, 48, ['navy1', 'purple1', 'purple1'][v])
    g.r(0, 0, 14, 2, st(trim, 1), n=(0, .5, .8))
    g.r(1, 3, 1, 48, trim, f'{r1}4')
    g.r(12, 3, 1, 48, trim, f'{r1}4')
    for i, ch in enumerate(name):
        m = glyph_(ch)
        neon(g, m, 7 - m.shape[1] // 2, 6 + i * 9, r1)
    g.r(0, 51, 14, 2, st(trim, 0), n=(0, .5, .8))
    # ground floor: door in the fin, terrace with a parasol
    door(g, 1, 12, 18, trim, 'sand5', style='round', step=True, ramp='gold')
    f.band(H - 11, 1, 'sand6', nz=.7) if 0 else None
    x = X(4, 38)
    pool(b, X(8, 30), 12, 30, 20, H + 1, float_='pink4') if v != 2 else None
    if v == 2:
        dk = b.level(8, 10, 34, 24, H + 1)
        for i in range(0, 34, 5):
            dk.r(i, 0, 5, 24, 'wood5' if (i // 5) % 2 else 'wood4')
        parasol(b, 18, 22, H + 1, 9, ('coral4', 'sand6'), 13)
        lounger(b, 28, 14, H + 1, 'cyan4')
        lounger(b, 36, 14, H + 1, 'pink4')
    else:
        lounger(b, X(42, 6), 14, H, trim)
        lounger(b, X(51, 6), 14, H, trim)
    ac(b, X(62, 12), 8, H, 12, 9, col='concrete5')
    b.light(fx + 7, 44, f'{r1}4', 90, 1.1)
    b.light(X(20, 0), 14, 'gold4', 70, .7)


def glyph_(ch):
    from bld_kit import glyph
    return glyph(ch)


@bld('beach_deco_b', 2)
def deco_b(b, v):
    D, H = b.D, 54
    body, trim, r1, name = [('cyan5', 'coral4', 'coral', 'MIRAMAR'), ('coral5', 'teal4', 'cyan', 'SEABIRD')][v]
    f = b.rbox(0, 0, b.W, D, 0, H, 14, plaster(body, 5 + v, .06), deck(['cyan3', 'coral3'][v], None, 10, v + 8), 'sand6')
    f.band(0, 3, 'sand6', nz=.8)
    pat = [['wa.', 'c.w', 'pw.'], ['.aw', 'wt.', 'w.c']][v]
    for j in range(3):
        y = 7 + j * 14
        f.band(y - 1, 11, 'sand6')
        f.band(y + 10, 2, trim, f'{r1}2')
        for s in (0, 1):
            for i in range(2):
                x = (5 + i * 14) if s == 0 else (64 + i * 14)
                win(f, x, y, 13, 9, (pat[j] + pat[(j + 1) % 3])[i + s * 2], st(trim, 0), mul='two', sill=False)
    f.band(H - 5, 5, st(trim, -1))
    # stepped middle
    for i, (x, w, h, y) in enumerate(((32, 32, 62, D + 1), (38, 20, 74, D + 3), (44, 8, 88, D + 5))):
        g, t = b.box(x, y - 12, w, 12, 0, h, plaster('sand6', 4 + i, .05), plain('sand6'))
        g.r(0, 0, w, 2, st(trim, 1), n=(0, .5, .8))
        for q in (1, w - 2):
            g.r(q, 3, 1, h - 26 if i < 2 else 60, trim, f'{r1}4')
    g.r(3, 4, 2, 58, st(trim, 1), f'{r1}5')
    for k, yy in enumerate(range(8, 62, 6)):
        g.r(1, yy, 6, 1, trim, f'{r1}3')
    # name on a curved canopy over the doors
    X = b.face(26, D + 5, 44, 0, 21)
    X.put(arch_mask(28, 19, .5), 8, 2, trim)
    X.put(arch_mask(24, 17, .5), 10, 4, 'gold4', e=.95)
    X.r(21, 4, 2, 17, trim)
    X.r(10, 11, 24, 1, trim)
    guest(X, 13, 20, 'navy4', 'wood1')
    X.r(4, 20, 36, 2, 'sand6', n=UP_)
    C_ = b.face(20, D + 8, 56, 20, 13)
    b.level(20, D + 2, 56, 6, 33).r(0, 0, 56, 6, 'sand6')
    C_.r(0, 0, 56, 12, st(trim, -2))
    C_.r(0, 0, 56, 2, 'sand6', n=(0, .6, .7))
    neontext(C_, 28 - tw_(name) // 2, 4, name, r1, gap=1)
    # roof: a kidney pool, loungers, a flamingo
    q = b.level(8, 10, 34, 26, H + 1)
    for (cx, cy, rx, ry, c_, g_) in ((13, 11, 13, 10, 'sand6', None), (22, 16, 11, 9, 'sand6', None), (13, 11, 11, 8, 'cyan3', 'cyan2'), (22, 16, 9, 7, 'cyan3', 'cyan2')):
        q.ell(cx, cy, rx, ry, c_, g_, gloss=.9 if g_ else 0)
    for (x, y, w) in ((6, 7, 7), (14, 13, 9), (9, 15, 5)):
        q.r(x, y, w, 1, 'cyan5', 'cyan4', gloss=.9)
    q.ell(20, 17, 3, 2.4, 'pink4', 'pink1')
    q.r(21, 11, 1, 5, 'pink4', 'pink1')
    q.r(19, 11, 2, 1, 'pink4', 'pink1')
    for i in range(3):
        lounger(b, 58 + i * 10, 12, H, ['coral4', 'cyan4', 'gold4'][i])
    parasol(b, 84, 34, H, 10, (trim, 'sand6'), 13)
    b.light(48, 14, 'gold4', 80, 1)
    b.light(48, 26, f'{r1}4', 100, 1.1)
    b.light(48, 64, f'{r1}4', 90, .8)


def tw_(s, font=5):
    from bld_kit import tw
    return tw(s, font)


@bld('beach_deco_c', 3)
def deco_c(b, v):
    D, H = b.D, 42
    body, trim, r1 = [('pink5', 'cyan4', 'cyan'), ('sand5', 'coral4', 'coral'), ('cyan5', 'pink4', 'pink')][v]
    f = b.rbox(0, 0, b.W, D, 0, H, 10, plaster(body, 9 + v, .08), deck(['purple4', 'sand4', 'cyan3'][v], None, 8, v + 5), 'sand6', rl=v != 1, rr=v != 2)
    f.band(0, 2, 'sand6', nz=.8)
    f.band(H - 4, 4, st(trim, -1))
    rows = [['w.', 'cp'], ['at', '.w'], ['pw', 'a.']][v]
    for j in range(2):
        for i in range(2):
            x, y = 5 + i * 30, 6 + j * 18
            if j == 1 and i == (v % 2):
                continue
            win(f, x + 2, y + 2, 18, 11, rows[j][i], 'sand6', mul='three', sill=False)
            eyebrow(f, x - 1, y - 2, 24)
    dx = 10 if v % 2 == 0 else 40
    door(f, dx, 12, 18, trim, 'sand6', style='round')
    eyebrow(f, dx - 5, H - 23, 22, 'sand6')
    walllamp(f, dx - 5 if v % 2 else dx + 17, H - 13)
    # three little stripes and a sun, as they all have
    f.band(22, 1, trim, f'{r1}3')
    g = b.face(22, D, 20, H - 3, 16)
    g.put(arch_mask(20, 10, 1), 0, 6, 'sand6')
    g.put(arch_mask(14, 7, 1), 3, 9, 'coral4', 'coral4')
    g.put(arch_mask(8, 4, 1), 6, 12, 'gold5', 'gold5')
    if v == 0:
        laundry(b, 8, 26, H, 46, [('shirt', 'coral4'), ('sheet', 'sand6'), ('pants', 'cyan3'), ('sock', 'gold4')], 'wood4')
        lounger(b, 46, 34, H, 'gold4')
    elif v == 1:
        pool(b, 34, 10, 22, 18, H + 1, float_='coral4')
        palm(b, 14, 30, H, 14, 8)
    else:
        parasol(b, 20, 28, H, 11, ('coral4', 'sand6'), 13)
        lounger(b, 34, 20, H, 'cyan4')
        lounger(b, 44, 20, H, 'gold4')
    b.light(dx + 6, 14, 'gold4', 65, .9)
    b.light(32, 46, 'coral4', 50, .6)


# ---------------------------------------------------------------- on the sand
def onehut(b, x, y, w, d, cols, z=3, H=20, zr=30, trim='sand6', num='1', lit=True, open_=False):
    b.face(x + 2, y + d, w - 4, 0, z).r(0, 0, w - 4, z, 'wood1')
    for q in (x + 1, x + w - 4):
        b.face(q, y + d, 3, 0, z).r(0, 0, 3, z, 'wood4')
    g = b.gable_wall(x, y + d, w, z, H, zr, stripes(cols, 4), foot=1)
    b.gable_ns(x, y, w, d, H, zr, stripes([cols[0], cols[0], cols[1]], 5), over=2, side=2, barge=trim, bt=2)
    h = g.h
    X = w // 2 - 5
    g.r(X - 1, h - 17, 12, 17, trim)
    if open_:
        g.r(X, h - 16, 10, 16, 'gold3', e=.85)
        g.r(X, h - 3, 10, 3, 'wood4', e=.8)
        guest(g, X + 3, h - 3, 'coral4', 'wood1')
    else:
        g.r(X, h - 16, 10, 16, st(cols[0], -1), n=(0, 1, .1))
        g.r(X + 5, h - 16, 1, 16, st(cols[0], -2))
        g.r(X + 7, h - 9, 1, 2, 'gold5')
        g.ell(X + 5, h - 12, 2.4, 2.4, 'gold2', 'gold4')
    g.r(w // 2 - 3, h - 24, 7, 6, trim) if zr - z > 26 else None
    g.ctext(w / 2 + .5, h - 23, num, 'navy2', 'gold2', font=3) if zr - z > 26 else None
    b.level(x + 3, y + d, w - 6, 4, z - 1).r(0, 0, w - 6, 4, 'wood5')
    b.face(x + 3, y + d + 4, w - 6, 0, z - 1).r(0, 0, w - 6, 2, 'wood3')
    return g


@bld('beach_hut_a', 4)
def hut_a(b, v):
    cols = [('red4', 'sand6'), ('cyan4', 'sand6'), ('gold4', 'sand6'), ('pink4', 'sand6')][v]
    g = onehut(b, 3, 2, 26, 28, cols, num=str(v * 3 + 2), open_=v == 2)
    if v == 0:
        ringbuoy(b.face(24, 32, 10, 3, 12), 5, 6, 5)
    if v == 3:
        board_(b, 29, 33, 26, 'cyan4', 'gold4')
    b.light(16, 12, 'gold4', 50, .8)


def ringbuoy(f, cx, cy, r):
    f.ell(cx, cy, r, r, 'red1')
    f.ell(cx, cy, r, r, 'sand6', hole=r * .5, n=(0, .8, .5))
    for a in range(4):
        f.ell(cx + np.cos(a * np.pi / 2 + .78) * r * .74, cy + np.sin(a * np.pi / 2 + .78) * r * .74, r * .28, r * .28, 'red4')
    f.ell(cx, cy, r * .42, r * .42, 'wood2')


def board_(b, x, y, h, c1, c2, z=0):
    """a surfboard on its tail"""
    f = b.face(x - 4, y, 8, z, h)
    f.ell(4, h * .5, 3.8, h * .5, st(c1, -2))
    f.ell(4, h * .5, 3.1, h * .48, c1, n=(0, .95, .2), gloss=.4)
    f.r(3, 2, 1, h - 4, 'sand6')
    f.r(1, int(h * .3), 6, 3, c2)
    f.r(1, int(h * .3) + 4, 6, 1, 'sand6')


@bld('beach_hut_b', 2)
def hut_b(b, v):
    c1, c2 = [(('teal4', 'sand6'), ('coral4', 'sand6')), (('navy4', 'sand6'), ('gold4', 'coral4'))][v]
    onehut(b, 0, 3, 23, 27, c1, num='4', zr=29, open_=v == 1)
    onehut(b, 25, 3, 23, 27, c2, num='5', zr=29)
    # a string of bulbs from one to the other
    f = b.face(0, 33, 48, 20, 14)
    for i in range(0, 48, 1):
        y = 2 + int(6 * abs(np.sin(i / 24 * np.pi)))
        f.r(i, y, 1, 1, 'ink3')
        if i % 6 == 3:
            f.r(i, y + 1, 2, 2, ['gold5', 'coral4', 'cyan5'][i // 6 % 3], ['gold5', 'coral4', 'cyan5'][i // 6 % 3])
    b.light(24, 18, 'gold4', 60, .9)


@bld('beach_tower', 2)
def lifeguard(b, v):
    c1 = ['red4', 'cyan4'][v]
    z = 16
    for (x, y) in ((4, 8), (25, 8), (4, 26), (25, 26)):
        b.face(x, y, 3, 0, z).r(0, 0, 3, z, 'wood4', n=(0, 1, 0))
    f = b.face(4, 26, 24, 0, z)
    f.line(0, 15, 22, 2, 'wood3', t=2)
    f.line(22, 15, 0, 2, 'wood2', t=2)
    # deck and rail
    dk = b.level(-1, 2, 34, 28, z)
    dk.fill(plank('wood5', 3, 5))
    e = b.face(-1, 30, 34, z - 3, 3)
    e.r(0, 0, 34, 3, 'wood4', n=(0, .9, .3))
    g = b.wall(4, 23, 24, z, 18, stripes([c1, 'sand6'], 6, False), foot=0)
    g.r(3, 3, 18, 9, 'wood5')
    g.r(4, 4, 16, 8, 'gold4', e=.9)
    guest(g, 10, 12, 'red4', 'gold3')
    g.r(3, 12, 18, 2, 'sand6', n=UP_)
    b.hip(4, 2, 24, 21, z + 18, z + 28, seam(st(c1, 0), 5, gl=.2), over=4, cap=st(c1, 1))
    rail(b.face(-1, 30, 34, z, 7), 0, 0, 34, 7, 'sand6', 5, top='sand6')
    ringbuoy(b.face(22, 32, 10, z - 1, 10), 5, 5, 4.6)
    # ramp down to the sand
    r = b.face(2, 36, 12, 0, z)
    for j in range(z):
        r.r(j // 4, j, 8, 1, 'wood5' if j % 3 else 'wood3', n=(0, .6, .7))
    flag(b, 16, 12, z + 27, 18, ['gold4', 'leaf4'][v], c1, 11)
    q = b.face(13, 14, 7, z + 26, 5)
    q.r(1, 0, 5, 4, 'gold5', 'gold5')
    q.r(0, 4, 7, 1, 'ink4')
    b.light(16, 30, 'gold4', 80, 1)


@bld('beach_house', 2)
def house(b, v):
    """White villa: half of it is terrace, and the terrace is mostly pool."""
    D = b.D
    x0 = 0 if v == 0 else 40
    lx = 36 if v == 0 else 0
    tr = ['cyan', 'coral'][v]
    # low wing with the pool on it
    f, t = b.box(lx, 6, 44, D - 6, 0, 20, plaster('sand6', 3, .06), panel('sand5', 4, 11, 11), par=0)
    f.r(0, 0, 44, 2, 'sand6', n=(0, .5, .8))
    f.r(0, 2, 44, 1, 'sand4')
    f.r(3, 5, 38, 13, 'wood3')
    f.r(4, 6, 36, 12, 'gold4', e=.9)
    f.r(4, 15, 36, 3, 'wood4', e=.8)
    f.r(8, 11, 13, 5, f'{tr}4', e=.9)
    guest(f, 27, 16, 'pink4', 'wood1')
    f.r(33, 8, 5, 5, 'navy4', e=1)
    for q in (3, 16, 29, 40):
        f.r(q, 5, 1, 13, 'wood3')
    pool(b, lx + 5, 14, 34, 24, 21, float_='coral4')
    for i in range(6):
        q = b.level(lx + 6 + i * 6, 39, 2, 2, 21)
        q.r(0, 0, 2, 2, 'gold5', 'gold5')
    parasol(b, lx + 34, 50, 20, 9, (f'{tr}4', 'sand6'), 13)
    lounger(b, lx + 8, 44, 20, f'{tr}4')
    lounger(b, lx + 17, 44, 20, f'{tr}4')
    rail(b.face(lx, D, 44, 20, 7), 0, 0, 44, 7, 'ink6', 4, top='sand6')
    # tall part
    f, t = b.box(x0, 0, 40, D, 0, 38, plaster('sand6', 6, .06), deck('sand4', None, 10, 2), par=2, cop='sand6')
    f.r(3, 4, 34, 12, 'wood3')
    panes(f, 4, 5, 15, 10, 'wc'[v])
    panes(f, 21, 5, 15, 10, 'pf'[v])
    f.r(-1, 17, 42, 2, 'sand6', n=UP_)
    f.r(-1, 19, 42, 1, 'sand4')
    f.fill(block_('stone4'), 0, 20, 14, 18) if v == 0 else f.fill(block_('stone4'), 26, 20, 14, 18)
    door(f, 20 if v == 0 else 8, 12, 17, f'{tr}3', 'wood4', style='round')
    walllamp(f, 16 if v == 0 else 23, 27)
    planter(b, x0 + 4, D - 1, 0, 10, 4, 'sand4', 'pink4') if v == 1 else planter(b, x0 + 2, D - 1, 0, 11, 4, 'sand4', 'pink4')
    # solar panels
    for i in range(2):
        q = b.level(x0 + 5 + i * 15, 12, 13, 18, 39)
        q.r(0, 0, 13, 18, 'ink7')
        q.r(1, 1, 11, 16, 'navy2', gloss=.8, n=(0, .3, 1))
        q.r(6, 1, 1, 16, 'navy4')
        for k in (5, 10, 15):
            q.r(1, k, 11, 1, 'navy4')
    palm(b, x0 + 10, 50, 36, 14, 9)
    b.light(lx + 22, 26, 'cyan4', 90, 1)
    b.light(lx + 22, 10, 'gold4', 70, .9)


def block_(c_):
    from bld_kit import block
    return block(c_, 5, 7, 5)


# ---------------------------------------------------------------------- shops
@bld('beach_surf')
def surf(b, v):
    """Something has bitten the sign."""
    D, H = b.D, 28
    f, dk = b.box(0, 0, b.W, D, 0, H, clap('cyan4', 4, 5, 20), plank('wood4', 5, 7), par=2, cop='sand6')
    X, Y, W, Hh = shopfront(f, 3, 9, 36, 19, 'sand5', 'gold4', plinth=3)
    for i, c_ in enumerate(('red4', 'gold5', 'teal4')):
        f.ell(X + 5 + i * 7, Y + 7, 2.3, 7, c_, e=1)
        f.r(X + 4 + i * 7, Y + 1, 1, 12, 'sand6', e=1)
    guest(f, X + 25, Y + 13, 'pink4', 'gold4')
    shopbars(f, X, Y, W, Hh, 2, 'sand5')
    door(f, 46, 12, 18, 'coral4', 'sand6', style='glass')
    awning(f, 0, 2, 64, 8, ('coral4', 'sand6'), 6)
    for i, (x, h, c1, c2) in enumerate(((3, 30, 'gold4', 'red4'), (61, 32, 'pink4', 'cyan4'), (52 - 11, 27, 'teal4', 'gold4'))):
        board_(b, x, D + 3, h, c1, c2)
    # the board across the roof, bite and all
    z = H + 4
    for x in (14, 46):
        b.face(x, 24, 3, H - 2, 8).r(0, 0, 3, 8, 'wood3')
    S = b.face(0, 28, 64, H + 2, 30)
    S.ell(32, 15, 32, 13, 'sand3')
    S.ell(32, 15, 31, 12, 'sand6', n=(0, .95, .3), gloss=.4)
    S.ell(32, 15, 31, 12, 'cyan4', hole=2, n=(0, .95, .3), gloss=.4)
    m = textmask_('SURF', 2)
    S.put(np.pad(m, 1) | np.pad(m, ((2, 0), (2, 0))), 31 - m.shape[1] // 2 - 4, 7, 'red2')
    S.put(m, 32 - m.shape[1] // 2 - 4, 8, 'red4', 'red5')
    # bite taken out of the end, and who took it
    for (x, y, r) in ((62, 5, 6), (60, 12, 5), (64, 18, 6)):
        yy, xx = np.mgrid[0:14, 0:14]
        mm = (xx + .5 - 7) ** 2 + (yy + .5 - 7) ** 2 <= r * r
        r0, c0 = S.row + y - 7, b.X + S.x + x - 7
        q = b.col[r0:r0 + 14, c0:c0 + 14]
        q[mm] = np.broadcast_to(np.where((r0 + np.arange(14)[:, None] < b.Y - H + 3) | (c0 + np.arange(14)[None] >= b.X + b.W), -1, C('wood3')), mm.shape)[mm]
        b.gl[r0:r0 + 14, c0:c0 + 14][mm] = 0
    K = b.face(38, 34, 34, H - 2, 34)
    K.poly([(6, 34), (9, 15), (17, 3), (24, 0), (30, 9), (32, 22), (33, 34)], 'navy3', n=(0, .9, .4), gloss=.5)
    K.poly([(9, 34), (12, 18), (18, 8), (22, 14), (22, 34)], 'ink8', n=(-.3, .9, .3), gloss=.5)
    K.poly([(10, 24), (13, 14), (21, 10), (25, 15), (24, 25), (17, 28)], 'red2')
    K.poly([(12, 22), (14, 16), (20, 13), (23, 17), (22, 23), (17, 25)], 'red0', 'red1')
    for i in range(5):
        K.poly([(12 + i * 2.6, 15 - i * 1), (15 + i * 2.6, 14 - i * 1), (14 + i * 2.6, 18 - i)], 'sand6')
        K.poly([(11 + i * 2.6, 26), (14 + i * 2.6, 26), (12.5 + i * 2.6, 22)], 'sand6')
    K.r(26, 9, 3, 3, 'ink0')
    K.r(27, 9, 1, 1, 'sand6', 'sand6')
    for q in (17, 20, 23):
        K.r(28, q, 1, 2, 'navy1')
    b.light(22, 12, 'gold4', 80, 1)
    b.light(30, 40, 'coral4', 70, .8)


def textmask_(s, sc=1, bold=False):
    from bld_kit import textmask
    return textmask(s, 5, bold, sc, sc)


@bld('beach_icecream')
def icecream(b, v):
    """Three scoops, two storeys high, and it is dripping on the roof."""
    D, H = b.D, 27
    f, dk = b.box(0, 0, b.W, D, 0, H, stripes(['pink5', 'sand6'], 5), plain('sand6'), par=0)
    t = b.level(0, 0, b.W, D, H)
    t.r(0, 0, b.W, D, 'sand6', gloss=.5)
    t.r(3, 3, b.W - 6, D - 6, 'pink5', gloss=.5)
    t.r(0, D - 2, b.W, 2, 'pink6', n=(0, .5, .8))
    for i in range(26):
        x, y = 3 + int(h2(i, 1, 9) * 57), 3 + int(h2(i, 2, 9) * 40)
        t.r(x, y, 3 if i % 2 else 1, 1 if i % 2 else 3, ['gold5', 'cyan5', 'red4', 'leaf5', 'sand6'][i % 5], n=(0, .3, 1))
    t.r(0, 0, b.W, 2, 'pink4')
    t.r(0, 0, 2, D, 'pink4')
    t.r(b.W - 2, 0, 2, D, 'pink4')
    for (x, y, w) in ((6, 6, 14), (44, 14, 12), (8, 32, 9)):
        t.r(x, y, w, 2, 'pink6', gloss=.6)
    # icing that ran over the edge
    for i in range(0, 64, 1):
        q = int(4 + 2.4 * np.sin(i * .62) + 2.2 * np.sin(i * .29 + 1))
        f.r(i, 0, 1, q, 'pink4', n=(0, .9, .4), gloss=.5)
        f.r(i, q, 1, 1, 'pink2')
    f.r(3, 1, 9, 1, 'pink6', gloss=.6)
    f.r(31, 1, 6, 1, 'pink6', gloss=.6)
    X, Y, W, Hh = shopfront(f, 3, 9, 40, 18, 'teal3', 'sand6', plinth=5)
    f.r(X, Y, W, Hh, 'pink5', e=.8)
    f.r(X, Y + 9, W, 2, 'sand6', e=1)
    for i, c_ in enumerate(('pink4', 'teal4', 'gold4', 'coral4', 'purple4', 'cyan4', 'wood3')):
        f.ell(X + 3 + i * 5, Y + 9.5, 2.2, 1.6, c_, e=1)
    guest(f, X + 8, Y + 8, 'sand6', 'wood1', hat='sand6')
    guest(f, X + 24, Y + 8, 'sand6', 'gold3', hat='sand6')
    shopbars(f, X, Y, W, Hh, 2, 'teal3')
    door(f, 48, 12, 17, 'teal3', 'sand6', style='round')
    # the cone
    z = H
    G = b.face(10, 32, 44, z, 64)
    Yy, Xx = np.mgrid[0:30, 0:34]
    hw = (30 - Yy) / 30 * 13
    m = np.abs(Xx + .5 - 17) < hw
    c_ = np.where(((Xx + Yy) % 7 < 2) | ((Xx - Yy) % 7 < 2), C('wood3'), C('wood5')).astype(np.int16)
    G.put(m, 5, 34, c_)
    nn = np.stack([(Xx + .5 - 17) / np.maximum(1, hw), np.ones_like(hw), -np.ones_like(hw) * .3], -1)
    b.n[G.row + 34:G.row + 64, b.X + G.x + 5:b.X + G.x + 39][m] = nn[m]
    for x in (12, 28):
        G.line(x, 62, 22 + (x - 20) // 2, 44, 'ink5', t=2)
    ball(G, 14, 26, 12, 'teal', 'teal0')
    ball(G, 29, 26, 12, 'coral', 'coral0')
    for (x, y, h, c_) in ((8, 35, 5, 'teal4'), (14, 36, 8, 'teal3'), (24, 36, 6, 'coral3'), (31, 35, 9, 'coral4'), (36, 34, 4, 'coral3')):
        G.r(x, y, 3, h, c_, n=(0, .9, .2), gloss=.5)
        G.r(x, y + h, 2, 1, st(c_, -1))
    ball(G, 22, 14, 13, 'pink', 'pink0')
    for i in range(14):
        a, d = i * 2.4, 3 + (i * 37 % 8)
        G.r(22 + np.cos(a) * d, 11 + np.sin(a) * d * .8, 2 if i % 2 else 1, 1 if i % 2 else 2, ['gold5', 'cyan5', 'leaf5', 'red5'][i % 4], ['gold5', 'cyan5', 'leaf5', 'red5'][i % 4])
    G.ell(22, 0, 3.6, 3.6, 'red3', 'red4', gloss=.7)
    G.ell(21, -1, 1.2, 1.2, 'red6', 'red6')
    G.line(23, -3, 26, -7, 'leaf3')
    # puddle
    p = b.level(30, 30, 24, 11, H + 1)
    p.ell(12, 6, 11, 4.4, 'coral4', gloss=.6)
    p.ell(10, 5, 6, 2, 'coral5', gloss=.6)
    b.light(24, 12, 'pink5', 90, 1.1)
    b.light(32, 60, 'pink4', 70, .9)


@bld('beach_bar')
def tiki(b, v):
    """The mask has been here longer than the town. The torches need nobody's permission."""
    D, H = b.D, 24
    f = b.wall(3, D - 2, b.W - 6, 0, H, plank('wood3', 6, 4), foot=1)
    f.r(3, 5, 68, 13, 'wood1')
    f.r(4, 6, 66, 12, 'gold3', e=.9)
    shelf(f, 5, 11, 20, ['teal4', 'red4', 'gold5', 'purple4', 'leaf4'], 3)
    shelf(f, 49, 11, 20, ['cyan4', 'coral4', 'sand6', 'leaf4'], 7)
    guest(f, 10, 18, 'coral4', 'wood1')
    guest(f, 58, 18, 'cyan4', 'gold3')
    f.r(2, 17, 70, 3, 'wood5', n=(0, .5, .8))
    f.r(2, 19, 70, 1, 'wood3')
    for q in range(3, 71, 5):
        f.r(q, 20, 4, 4, 'olive4', n=(.2, .9, 0))
        f.r(q, 21, 4, 1, 'olive2')
    # straw in two layers
    b.hip(0, 0, b.W, D, H - 5, H + 17, straw('sand3', 3), over=5, cap='sand5')
    b.hip(16, 6, b.W - 32, D - 16, H + 8, H + 28, straw('sand4', 6), over=4, cap='sand6')
    # string of coloured bulbs under the eave
    e = b.face(-5, D + 5, b.W + 10, H - 12, 9)
    for i in range(0, b.W + 10):
        y = 1 + int(3 * abs(np.sin(i / 18 * np.pi)))
        e.r(i, y, 1, 1, 'wood1')
        if i % 6 == 2:
            c_ = ['gold5', 'coral4', 'cyan5', 'leaf5'][(i // 6) % 4]
            e.r(i, y + 1, 2, 3, c_, c_)
    # stools and drinkers outside
    for q, c_, hr in ((16, 'red4', 'gold4'), (24, 'navy4', 'ink1'), (54, 'pink4', 'wood1')):
        g = b.face(q, D + 4, 8, 0, 21)
        g.r(3, 15, 2, 6, 'wood2')
        g.r(1, 12, 6, 3, 'wood4')
        g.r(2, 1, 4, 5, 'skin4')
        g.r(1, 1, 6, 3, hr)
        g.r(1, 6, 6, 7, c_)
    # the mask
    M = b.face(25, D + 6, 30, 1, 50)
    M.poly([(5, 8), (25, 8), (28, 20), (26, 42), (20, 49), (10, 49), (4, 42), (2, 20)], 'wood1')
    M.poly([(6, 9), (24, 9), (27, 20), (25, 41), (19, 48), (11, 48), (5, 41), (3, 20)], 'wood4', n=(0, .95, .2))
    for i, (x, h, c_) in enumerate(((4, 9, 'red4'), (8, 13, 'gold4'), (12, 16, 'teal4'), (16, 13, 'gold4'), (20, 9, 'red4'))):
        M.poly([(x, 10), (x + 1, 10 - h), (x + 4, 10 - h), (x + 6, 10)], st(c_, -2))
        M.poly([(x + 1, 10), (x + 1.6, 11 - h), (x + 4, 11 - h), (x + 5, 10)], c_, n=(0, .9, .3))
    M.r(4, 12, 22, 3, 'wood5')
    M.r(4, 15, 22, 1, 'wood2')
    for x in (5, 17):
        M.poly([(x, 18), (x + 8, 18), (x + 8, 22), (x + 5, 25), (x + 1, 25)], 'wood1')
        M.r(x + 2, 19, 4, 4, 'gold4', 'coral4')
        M.r(x + 3, 20, 2, 2, 'gold6', 'gold6')
    M.poly([(13, 20), (17, 20), (20, 32), (10, 32)], 'wood5', n=(0, .9, .4))
    M.r(11, 32, 8, 1, 'wood2')
    M.r(6, 35, 18, 8, 'red1', 'red2')
    for x in range(7, 23, 4):
        M.r(x, 35, 3, 3, 'sand6')
        M.r(x, 40, 3, 3, 'sand6')
    for (x, y) in ((4, 28), (23, 28), (4, 32), (23, 32)):
        M.r(x, y, 3, 2, 'teal4')
    # torches: fire is nobody's grid
    for x in (3, 76):
        g = b.face(x - 4, D + 6, 9, 0, 40)
        g.r(3, 14, 3, 26, 'olive3')
        for j in range(17, 40, 6):
            g.r(3, j, 3, 1, 'olive1')
        g.r(2, 10, 5, 4, 'wood2')
        g.poly([(1, 10), (2, 5), (4, 0), (6, 4), (8, 10)], 'rust4', 'rust4', own=True)
        g.poly([(2, 10), (3, 6), (4.5, 3), (6, 6), (7, 10)], 'gold4', 'gold4', own=True)
        g.r(4, 7, 2, 3, 'gold6', 'gold6', own=True)
        b.light(x, 32, 'rust4', 80, 1.1, own=True)
    b.light(40, 14, 'gold4', 90, 1)


# ------------------------------------------------------------------ landmarks
@bld('beach_grand')
def grand(b, v):
    """THE GRAND. Every mayor got married here."""
    D, W = b.D, b.W
    H = 62
    f, dk = b.box(4, 0, W - 8, D - 6, 0, H, plaster('sand6', 4, .07), deck('coral3', 'coral4', 12, 5), par=3, cop='sand6')
    # ballroom skylight and roof gardens
    A = b.level(46, 10, 68, 34, H - 2)
    A.r(0, 0, 68, 34, 'sand6')
    A.r(2, 2, 64, 30, 'navy1', 'gold2', gloss=.8)
    A.ell(34, 17, 26, 12, 'navy2', 'gold3', gloss=.8)
    A.ell(34, 17, 16, 7, 'navy3', 'gold4', gloss=.8)
    for i, (x, y, c_) in enumerate(((22, 14, 'red4'), (26, 15, 'ink1'), (42, 18, 'pink4'), (46, 17, 'ink1'), (33, 23, 'cyan4'), (36, 24, 'ink1'), (32, 9, 'sand6'), (35, 9, 'ink1'))):
        A.ell(x, y, 1.8, 1.8, c_, c_ if c_ != 'ink1' else 'wood0')
    for i in range(2, 66, 9):
        A.r(i, 2, 1, 30, 'sand5')
    for j in (12, 22):
        A.r(2, j, 64, 1, 'sand5')
    for x in (24, 122):
        for y in (12, 30):
            planter(b, x, y, H - 3, 16, 7, 'sand4', 'coral4')
    # long front: rows and rows of windows
    F = b.face(4, D - 6, W - 8, 0, H)
    pats = ['wa.wcw.pw.aw.w', '.wwc.aw.wtw.wa', 'cw.aww.w.pwaw.', 'w.wpa.cww.a.wt']
    for j in range(4):
        y = 5 + j * 11
        k = 0
        for i in range(17):
            x = 5 + i * 8 + (2 if i > 5 else 0) + (2 if i > 10 else 0)
            if 54 < x < 92 or x > 136 or x < 14:
                continue
            F.r(x - 1, y - 1, 7, 9, 'coral4' if j != 3 else 'sand4')
            panes(F, x, y, 5, 7, 'wa.wd.w'[(i * 3 + j * 5) % 7] if pats[j][k % 14] in '.wa' else 'w')
            F.r(x - 1, y + 7, 7, 1, 'sand5', n=(0, .4, .9))
            k += 1
        F.r(0, y + 9, W - 8, 1, 'sand4')
    F.r(0, H - 14, W - 8, 14, 'coral3')
    F.r(0, H - 15, W - 8, 2, 'sand6', n=(0, .5, .8))
    for i in range(6):
        x = 27 + i * 12 if i < 3 else 88 + (i - 3) * 12
        x = [16, 30, 44, 96, 110, 124][i]
        F.put(arch_mask(11, 12, .9), x, H - 13, 'sand6')
        F.put(arch_mask(9, 11, .9), x + 1, H - 12, 'gold4', e=.95)
        guest(F, x + 3, H - 1, ['navy4', 'red4', 'teal4', 'ink3', 'pink4', 'gold4'][i], ['wood1', 'gold3', 'ink1'][i % 3])
        awning(F, x - 1, H - 16, 13, 5, ('coral4', 'sand6'), 3, 2)
    # corner pavilions with onion caps
    for x in (0, W - 32):
        g, t = b.box(x, D - 34, 32, 34, 0, 72, plaster('sand6', 8, .07), plain('sand5'))
        for j in range(4):
            y = 7 + j * 14
            g.r(6, y - 1, 20, 11, 'coral4')
            panes(g, 7, y, 8, 9, 'wcap'[(j + (x > 0) * 2) % 4])
            panes(g, 17, y, 8, 9, 'pw.t'[(j + (x > 0)) % 4])
            balcony(b, g, 4, y + 9, 24, 'coral3', 'sand6', 6, 4, 3)
        for q in (0, 29):
            g.r(q, 0, 3, 72, 'coral5', n=(0, 1, 0))
        g.r(-1, 0, 34, 3, 'sand6', n=(0, .6, .7))
        g.r(-1, 3, 34, 1, 'sand4')
        g.put(arch_mask(12, 12, .8), 10, 60, 'sand4')
        g.put(arch_mask(10, 11, .8), 11, 61, 'gold4', e=.9)
        cx = x + 16
        b.cyl(cx, D - 17, 13, 72, 6, plain('sand6'), None)
        b.dome(cx, D - 17, 14, 78, 20, stripes(['coral4', 'coral4', 'coral3'], 5), rib=14)
        q = b.face(cx - 4, D - 12, 9, 95, 13)
        q.r(4, 0, 1, 13, 'gold4')
        q.ell(4.5, 8, 2.6, 2.6, 'gold4', 'gold4', gloss=.6)
        flag(b, cx, D - 14, 104, 16, ['red4', 'cyan4'][x > 0], 'sand6', 12)
    # centre
    g, t = b.box(56, D - 22, 48, 24, 0, 74, plaster('sand6', 9, .07), plain('sand5'))
    b.hip(56, D - 22, 48, 24, 74, 90, tile('coral2', 5, 4, 5), over=2, cap='coral4')
    g.r(-1, 0, 50, 3, 'sand6', n=(0, .6, .7))
    g.r(-1, 3, 50, 1, 'sand4')
    for q in (0, 45):
        g.r(q, 0, 3, 74, 'coral5', n=(0, 1, 0))
    g.put(arch_mask(26, 34, .7), 11, 9, 'coral4')
    g.put(arch_mask(24, 33, .7), 12, 10, 'gold4', e=.95)
    for q in (19, 27):
        g.r(q, 10, 2, 33, 'coral4')
    for q in (20, 30):
        g.r(12, q, 24, 2, 'coral4')
    for x in (4, 38):
        for j in range(3):
            panes(g, x, 10 + j * 12, 6, 9, 'wa.cw.'[(j * 2 + (x > 9)) % 6])
    # entrance under a glass fan
    X = b.face(58, D + 2, 44, 0, 26)
    X.r(4, 4, 36, 22, 'gold2')
    X.r(6, 6, 32, 20, 'gold5', e=.95)
    X.r(6, 22, 32, 4, 'red3', e=.8)
    for q in (14, 21, 28):
        X.r(q, 6, 1, 20, 'gold2')
    guest(X, 9, 25, 'red4', 'red3', hat='red4')
    fan_ = b.face(50, D + 9, 60, 22, 14)
    b.level(50, D + 1, 60, 8, 27).r(0, 0, 60, 8, 'coral4')
    fan_.r(0, 9, 60, 5, 'sand6', n=(0, .9, .3))
    for i in range(1, 60, 4):
        fan_.r(i, 12, 2, 2, 'gold5', 'gold5' if (i // 4) % 3 else 'gold2')
    X.r(12, 26, 20, 7, 'red3', n=UP_)
    X.r(12, 26, 1, 7, 'gold4')
    X.r(31, 26, 1, 7, 'gold4')
    for x in (52, 106):
        q = b.face(x, D + 9, 3, 0, 23)
        q.r(0, 0, 2, 23, 'gold4', gloss=.5)
    # name in bulbs along the roof
    S = b.face(28, D - 26, 104, 82, 28)
    for q in (6, 30, 54, 76, 98):
        S.r(q, 14, 2, 18, 'ink4')
    m = textmask_('THE GRAND', 2)
    S.r(-3, -3, 110, 22, 'purple1', n=(0, .95, .2))
    bulbs(S, -3, -3, 110, 22, 5, 'gold')
    S.put(m, 52 - m.shape[1] // 2, 1, 'sand6', 'gold5')
    r_ = m & (np.arange(m.shape[0])[:, None] % 2 == 1) & (np.arange(m.shape[1])[None] % 2 == 0)
    S.put(m & ~r_, 52 - m.shape[1] // 2, 1, None, 'gold4')
    b.light(80, 16, 'gold4', 130, 1.3)
    b.light(38, 12, 'gold4', 90, .8)
    b.light(124, 12, 'gold4', 90, .8)
    b.light(80, 88, 'gold4', 120, .9)


@bld('beach_aquarium')
def aquarium(b, v):
    """A wall of sea water facing the street, and one resident who prefers the roof."""
    D, W, H = b.D, b.W, 40
    f, dk = b.box(0, 0, W, D, 0, H, plaster('cyan5', 4, .05), None if 0 else plain('cyan3'), par=0)
    b.field(-3, 0, W + 6, D + 4, lambda X, Y: H + 6 + 6 * np.sin(X / (W + 6) * 2 * np.pi * 2.5 + Y * .035), wave_mat(), ss=5)
    # crest: white edge on the wave
    for x in range(-3, W + 3):
        zz = H + 6 + 6 * np.sin((x + 3.5) / (W + 6) * 2 * np.pi * 2.5 + (D + 4) * .035)
        q = b.face(x, D + 4, 1, int(zz) - 4, 5)
        q.r(0, 0, 1, 3, 'sand6', n=(0, .8, .5))
        q.r(0, 3, 1, 2, 'cyan2', n=(0, 1, -.2))
    # tank
    T = b.face(0, D, W, 0, H)
    T.r(6, 4, 88, 32, 'sand6', n=(0, .9, .3))
    x0, y0, w, h = 8, 6, 84, 28
    Y, X = np.mgrid[0:h, 0:w]
    T.r(x0, y0, w, h, 'navy1', 'cyan2', gloss=.9)
    T.r(x0, y0, w, 9, 'navy2', 'cyan3', gloss=.9)
    T.put((X + Y // 2) % 23 < 4 - Y // 9, x0, y0, 'navy2', 'cyan4', gloss=.9)
    T.r(x0, y0, w, 1, 'cyan5', 'cyan6', gloss=.9)
    T.put(Y > 23 + np.sin(X * .2) * 1.6, x0, y0, 'navy0', 'teal1', gloss=.9)

    def fish(x, y, s, c_, d=1):
        T.ell(x0 + x, y0 + y, s * 1.5, s, 'navy3', c_, gloss=.9)
        T.poly([(x0 + x - d * s * 1.2, y0 + y), (x0 + x - d * s * 2.4, y0 + y - s), (x0 + x - d * s * 2.4, y0 + y + s)], 'navy3', c_, gloss=.9)
        T.r(x0 + x + d * s * .8, y0 + y - 1, 1, 1, 'ink0', 'ink0')
    # whale shark, slow and enormous
    T.ell(x0 + 40, y0 + 10, 21, 5.6, 'navy3', 'navy3', gloss=.9)
    T.poly([(x0 + 22, y0 + 10), (x0 + 9, y0 + 3), (x0 + 12, y0 + 10), (x0 + 9, y0 + 17)], 'navy3', 'navy3', gloss=.9)
    T.poly([(x0 + 38, y0 + 5), (x0 + 33, y0 + 0), (x0 + 44, y0 + 5)], 'navy3', 'navy3', gloss=.9)
    T.poly([(x0 + 46, y0 + 13), (x0 + 38, y0 + 21), (x0 + 50, y0 + 14)], 'navy3', 'navy2', gloss=.9)
    T.ell(x0 + 41, y0 + 12.5, 18, 2.6, 'navy4', 'navy5', gloss=.9)
    for i in range(14):
        T.r(x0 + 24 + i * 2.6, y0 + 6 + (i * 5) % 5, 1, 1, 'navy5', 'navy6')
    T.r(x0 + 55, y0 + 8, 2, 2, 'ink0', 'ink0')
    for (x, y, s, c_, d) in ((14, 20, 2.2, 'gold4', 1), (22, 22, 1.8, 'gold5', 1), (70, 7, 2.6, 'coral4', -1), (76, 13, 2, 'coral5', -1), (64, 20, 2.2, 'pink4', 1), (30, 19, 1.5, 'gold4', 1)):
        fish(x, y, s, c_, d)
    for (x, hh, c_) in ((4, 13, 'leaf4'), (8, 9, 'leaf5'), (52, 8, 'leaf4'), (56, 12, 'teal4'), (80, 15, 'leaf4')):
        for j in range(hh):
            T.r(x0 + x + round(np.sin(j * .7) * 1.2), y0 + h - 1 - j, 2, 1, 'navy1', c_, gloss=.9)
    for (x, y, c_) in ((36, 26, 'coral4'), (41, 25, 'pink4'), (72, 26, 'coral5'), (18, 26, 'purple4')):
        T.ell(x0 + x, y0 + y, 3, 2.6, 'navy1', c_, gloss=.9)
    for q in (28, 56):
        T.r(x0 + q, y0, 1, h, 'sand6')
    T.r(4, 35, 92, 2, 'sand6', n=(0, .4, .9))
    # child with a nose on the glass
    for q, c_, hh in ((20, 'red4', 11), (27, 'gold4', 9), (60, 'navy4', 17)):
        g = b.face(q, D + 3, 7, 0, hh)
        g.r(1, 0, 5, 4, 'wood1' if q != 27 else 'gold3')
        g.r(1, 3, 5, hh - 6, c_)
        g.r(1, hh - 3, 2, 3, 'ink2')
        g.r(4, hh - 3, 2, 3, 'ink2')
    # way in: a shell
    X = b.face(96, D + 3, 32, 0, 38)
    for i in range(9):
        a = np.pi * (i / 8)
        X.ell(16 - np.cos(a) * 10, 20 - np.sin(a) * 12, 5.4, 5.4, ['coral4', 'coral5'][i % 2], n=(-np.cos(a) * .5, .8, np.sin(a) * .5))
    X.r(1, 20, 30, 18, 'coral4')
    X.ell(16, 20, 11, 11, 'coral3')
    X.put(arch_mask(18, 24, 1), 7, 14, 'coral2')
    X.put(arch_mask(16, 23, 1), 8, 15, 'cyan4', e=1)
    X.r(15, 16, 2, 22, 'coral2')
    X.r(4, 37, 24, 2, 'sand6', n=UP_)
    S = b.face(8, D + 3, 84, 34, 12) if 0 else None
    # the octopus
    ox, oy = 92, 44
    z = H + 8

    def arm(ps, c_='coral3', r0=4.5, r1=1.6):
        f_ = b.face(0, 0, W, 0, 1)
        P_ = []
        for (a0, a1) in zip(ps, ps[1:]):
            for k in range(10):
                P_.append((a0[0] + (a1[0] - a0[0]) * k / 10, a0[1] + (a1[1] - a0[1]) * k / 10))
        P_ = [(sum(p[0] for p in P_[max(0, i - 6):i + 7]) / len(P_[max(0, i - 6):i + 7]), sum(p[1] for p in P_[max(0, i - 6):i + 7]) / len(P_[max(0, i - 6):i + 7])) for i in range(len(P_))]
        n = len(P_)
        f_.zt = z
        for i, (x, y) in enumerate(P_):
            r = r0 + (r1 - r0) * i / n
            f_.ell(x, y, r + .8, r + .8, 'coral1', n=(0, .7, .6))
        for i, (x, y) in enumerate(P_):
            r = r0 + (r1 - r0) * i / n
            f_.ell(x, y, r, r, c_, 'coral0', n=(0, .7, .6), gloss=.4)
        for i, (x, y) in enumerate(P_):
            r = r0 + (r1 - r0) * i / n
            f_.ell(x - r * .2, y - r * .35, r * .5, r * .45, st(c_, 1), 'coral0', n=(0, .5, .8), gloss=.4)
            if i % 5 == 2 and r > 1.8:
                f_.ell(x, y + r * .6, 1.2, 1, 'coral5', 'coral2')
    R0 = oy - z
    arm([(ox - 8, R0 - 4), (ox - 30, R0 - 14), (ox - 44, R0 - 4), (ox - 52, R0 - 12)])
    arm([(ox + 8, R0 - 4), (ox + 22, R0 - 14), (ox + 30, R0 - 6), (ox + 26, R0 + 2)])
    arm([(ox - 8, R0 + 2), (ox - 28, R0 + 10), (ox - 40, R0 + 26), (ox - 52, R0 + 22), (ox - 50, R0 + 14)])
    arm([(ox + 6, R0 + 4), (ox + 22, R0 + 14), (ox + 26, R0 + 34), (ox + 20, R0 + 42)])
    arm([(ox - 4, R0 + 4), (ox - 10, R0 + 24), (ox - 4, R0 + 44), (ox - 10, R0 + 62), (ox - 16, R0 + 60)])
    arm([(ox + 2, R0 + 5), (ox + 10, R0 + 22), (ox + 8, R0 + 34)])
    O = b.face(ox - 19, oy + 6, 38, z, 38)
    ball(O, 19, 17, 17, 'coral', 'coral0')
    O.ell(19, 28, 14, 8, 'coral3', 'coral0', n=(0, .9, .2), gloss=.4)
    for x in (11, 27):
        O.ell(x, 25, 4.6, 4.6, 'coral2')
        O.ell(x, 25, 3.8, 3.8, 'sand6', 'gold5')
        O.r(x - 2, 24, 4, 2, 'ink1', 'ink0')
    for (x, y, r) in ((26, 9, 2.4), (13, 5, 1.8), (29, 15, 1.5)):
        O.ell(x, y, r, r, 'coral2', 'coral0')
    b.light(50, 20, 'cyan4', 170, 1.6)
    b.light(112, 18, 'cyan4', 80, 1)
    b.light(ox, z + 14, 'coral4', 70, .6)


def wave_mat():
    def m(u, v):
        a = v % 9
        h = h2(u // 16, v // 9, 4)
        idx = np.where(h < .25, 3, np.where(h > .8, 5, 4))
        idx = np.where(a == 0, idx - 1, idx)
        code = (RID['cyan'] * 16 + np.clip(idx, 0, 6)).astype(np.int16)
        z = np.zeros(u.shape, np.float32)
        return code, z, np.where(a == 0, .3, 0) + z, z + .5
    return m

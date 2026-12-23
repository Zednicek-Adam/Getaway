"""Dustbowl: one long road and everything people put beside it to make you stop."""
import numpy as np

from bld_kit import B, C, RGB, block, brick, clap, corr, glass, h2, panel, plain, plank, plaster, seam, st, stripes, tar, textmask, tile
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_
from bld_old import arch_mask
from bld_grid import ball, lightup, nround, star5

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


def gravel(col='sand3', seed=0):
    k, i = split(col)

    def m(u, v):
        kx = (u + (v // 7) * 5) // 13
        h = h2(kx, v // 7, seed)
        idx = np.where(h < .16, i - 1, np.where(h > .86, i + 1, i))
        z = np.zeros(u.shape, np.float32)
        return (RID[k] * 16 + np.clip(idx, 0, len(P[k]) - 1)).astype(np.int16), z, z + np.where(h < .16, .12, 0), z
    return m


def drift(b, x, y, w, h, col='sand3'):
    """sand the wind left"""
    g = b.face(x, y, w, 0, h)
    for i in range(w):
        q = int(round(np.sin((i + .5) / w * np.pi) ** .8 * h))
        g.r(i, h - q, 1, q, col, n=(0, .5, .8))
        g.r(i, h - q, 1, 1, st(col, 1), n=(0, .2, 1))


def cactus(b, x, y, z=0, h=18, col='leaf3'):
    f = b.face(x - 7, y, 15, z, h)
    for (cx, y0, w, hh) in ((7, 0, 5, h), (2, h * .35, 3, h * .3), (12, h * .22, 3, h * .36)):
        f.r(int(cx - w // 2), int(y0) + 1, w, int(hh) - 1, col, n=(0, 1, .1))
        f.r(int(cx - w // 2) + (w > 3), int(y0), w - 2 * (w > 3), 1, st(col, 1), n=(0, .3, 1))
        f.r(int(cx - w // 2), int(y0) + 1, 1, int(hh) - 2, st(col, 1), n=(-.6, .8, 0))
        if w > 3:
            f.r(int(cx), int(y0) + 2, 1, int(hh) - 3, st(col, -1))
    f.r(2, int(h * .62), 4, 2, col)
    f.r(9, int(h * .55), 4, 2, col)
    f.r(6, -1, 3, 2, 'pink4', 'pink1')


def tubeball(b, ps, z0, ramp, glow=None, idx=3):
    """a fat bent tube through (x, row, radius) points, rows measured as y - z"""
    f = b.face(0, 0, b.W, 0, 1)
    out = []
    for (x0, y0, r0), (x1, y1, r1) in zip(ps, ps[1:]):
        n = max(2, int(np.hypot(x1 - x0, y1 - y0)))
        out += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r0 + (r1 - r0) * i / n) for i in range(n)]
    out.append(ps[-1])
    k = 4
    sm = []
    for i in range(len(out)):
        q = out[max(0, i - k):i + k + 1]
        sm.append(tuple(sum(p[j] for p in q) / len(q) for j in range(3)))
    for x, y, r in sm:
        f.zt = max(0, z0)
        f.ell(x, y, r + 1, r + 1, f'{ramp}1', n=(0, .7, .4))
    for dx, dy, q, d, nn in ((0, 0, 1, 0, (0, .9, .1)), (-.12, -.22, .72, 1, (-.1, .7, .6)), (-.2, -.42, .34, 2, (-.2, .4, .9))):
        for x, y, r in sm:
            f.zt = z0
            f.ell(x + dx * r, y + dy * r, r * q, r * q, f'{ramp}{min(5, idx + d)}', glow, n=nn, gloss=.2)
    return sm


# --------------------------------------------------------------------- motels
@bld('desert_motel_a', 2)
def motel_a(b, v):
    D, H = b.D, 26
    f, dk = b.box(0, 0, b.W, D - 3, 0, H, plaster(['sand5', 'coral5'][v], 4, .15), gravel(['sand2', 'rust3'][v], 3 + v), par=2, cop=['teal4', 'sand6'][v])
    # rooms: every door another colour, every guest another reason
    F = b.face(0, D - 3, b.W, 0, 21)
    doors = [['teal3', 'red3', 'gold3', 'navy3', 'coral3'], ['navy3', 'teal3', 'pink3', 'gold3', 'red3']][v]
    pat = ['wtc.p', 'c.awt'][v]
    for i in range(5):
        x = 40 + i * 21
        F.r(x, 3, 9, 18, doors[i], n=(0, 1, .1))
        F.r(x, 3, 9, 1, st(doors[i], -1))
        F.r(x + 7, 12, 1, 2, 'gold5')
        F.ctext(x + 5, 6, str(i + 2), 'sand6', None, font=3)
        win(F, x + 10, 5, 10, 9, pat[i], 'sand6', mul='two', sill=False)
        F.r(x + 3, 1, 3, 1, 'gold5', 'gold5')
    # office
    F.r(2, 2, 34, 19, 'wood3')
    F.r(4, 4, 20, 14, 'gold4', e=.9)
    F.r(4, 14, 20, 4, 'wood4', e=.9)
    guest(F, 11, 14, 'teal4', 'stone5')
    F.r(18, 6, 4, 6, 'red4', e=1)
    door(F, 26, 9, 18, 'teal2', 'sand6', style='glass', step=False)
    # porch roof with rafters
    P_ = b.level(-2, D - 7, b.W + 4, 9, 27)
    P_.fill(corr(['rust4', 'teal4'][v], 3, 7, 'rust3', .1))
    q = b.face(-2, D + 2, b.W + 4, 24, 3)
    q.r(0, 0, b.W + 4, 3, 'sand6', n=(0, .9, .3))
    q.r(0, 2, b.W + 4, 1, 'sand3')
    for x in (0, 36, 78, 120, b.W - 3):
        p = b.face(x, D + 2, 2, 0, 24)
        p.r(0, 0, 2, 24, 'sand6', n=(0, 1, 0))
        p.r(1, 0, 1, 24, 'sand4')
    for x in (62, 104):
        g = b.face(x, D + 1, 9, 0, 9)
        g.r(0, 2, 9, 3, ['red4', 'cyan4'][v], n=UP_)
        g.r(0, 0, 2, 9, ['red3', 'cyan3'][v])
        g.r(7, 4, 2, 5, 'ink4')
    # roof junk
    for i, x in enumerate((52, 74, 96, 122)):
        ac(b, x, 8 + (i % 2) * 3, H - 2, 12, 9)
    drift(b, 124, D + 2, 24, 4)
    # the sign
    S = b.face(4, 40, 86, H - 2, 66)
    for q in (14, 44):
        S.r(q, 42, 4, 24, 'ink4', n=(0, 1, 0))
        S.r(q, 42, 1, 24, 'ink6')
    S.r(0, 24, 62, 20, ['red3', 'navy3'][v], n=(0, .95, .2))
    S.frame(0, 24, 62, 20, 'sand6')
    neontext(S, 6, 30, 'MOTEL', 'gold', bold=True, gap=5)
    # bulbs in an arrow, bending down to the office
    A = [(62, 28), (74, 28), (74, 50), (80, 50), (70, 62), (60, 50), (66, 50), (66, 36), (62, 36)]
    S.poly(A, 'gold2')
    S.poly([(62, 29), (73, 29), (73, 51), (78, 51), (70, 60.5), (62, 51), (67, 51), (67, 35), (62, 35)], 'gold4', 'gold2')
    for i, (x, y) in enumerate(((63, 31), (67, 31), (69, 35), (69, 40), (69, 45), (69, 50), (65, 52), (73, 52), (69, 56))):
        S.r(x, y, 2, 2, 'gold5', 'gold6' if i % 3 else 'gold3')
    if v == 0:
        # coyote and moon
        S.ell(33, 8, 18, 18, 'gold2')
        S.ell(33, 8, 17, 17, 'gold5', 'gold4')
        for (x, y, r) in ((44, 8, 3), (24, 1, 2), (42, -3, 2)):
            S.ell(x, y, r, r, 'gold4', 'gold3')
        coy = ['............##....', '...........###....', '..........####....', '.....#...####.....', '.....##.#####.....', '......#######.....', '......######......',
               '.....######.......', '.....#######......', '....########......', '....########......', '...#########......', '...##########.....', '..###########.....',
               '..####.######.....', '#.####..#####.....', '##.###...####.....', '.#######.#####....', '..####...#####....']
        S.art(24, 5, coy, {'#': ('ink1', 'purple0')})
    else:
        S.ell(30, 12, 10, 10, 'gold5', 'gold4')
        S.ell(35, 9, 9, 9, None) if 0 else None
        S.ell(34, 10, 8, 8, 'navy2', 'navy2')
        for (x, y, sc) in ((44, 12, 1), (50, 5, 1), (57, -4, 2)):
            neontext(S, x, y, 'Z', 'cyan', sc=sc, hal=False)
    b.light(14, 12, 'gold4', 75, 1)
    b.light(74, 14, 'gold4', 80, .8)
    b.light(120, 14, 'gold4', 80, .8)
    b.light(40, 60, 'gold4', 120, 1.2)


@bld('desert_motel_b', 2)
def motel_b(b, v):
    D, H = b.D, 44
    c1, c2, r1 = [('teal4', 'coral4', 'cyan'), ('gold4', 'teal3', 'coral')][v]
    f, dk = b.box(0, 0, b.W, D - 2, 0, H, plaster(['sand5', 'coral5'][v], 9, .15), gravel(['sand3', 'rust3'][v], 7), par=2, cop=c1)
    F = b.face(0, D - 2, b.W, 0, H)
    pat = [['cw.p', 't.ac'], ['.wtc', 'aw.w']][v]
    for j in range(2):
        for i in range(4):
            x, y = 3 + i * 22 + (22 if j == 1 and i == 3 else 0) * 0, 3 + j * 23
            F.r(x, y, 9, 18, c1 if (i + j) % 2 else c2, n=(0, 1, .1))
            F.r(x + 7, y + 8, 1, 2, 'gold5')
            F.r(x + 3, y - 2, 3, 1, 'gold5', 'gold5')
            win(F, x + 10, y + 2, 9, 9, pat[j][i], 'sand6', mul='two', sill=False)
    # gallery
    b.level(-1, D - 2, b.W + 2, 5, 24).fill(plank('wood4', 3, 6))
    q = b.face(-1, D + 3, b.W + 2, 21, 3)
    q.r(0, 0, b.W + 2, 3, c1, n=(0, .9, .3))
    q.r(0, 0, b.W + 2, 1, st(c1, 1), n=(0, .5, .8))
    F2 = b.face(-1, D + 3, b.W + 2, 24, 7)
    rail(F2, 0, 0, b.W + 2, 7, 'sand6', 6, top='sand6')
    # canopy over it, and posts all the way down
    t = b.level(-3, D - 6, b.W + 6, 10, 48)
    t.fill(corr(c1, 4, 8, 'rust3', .06))
    q = b.face(-3, D + 4, b.W + 6, 45, 3)
    q.r(0, 0, b.W + 6, 3, 'sand6', n=(0, .9, .3))
    neon(q, linemask(b.W + 6, 3, [[(0, 2), (b.W + 5, 2)]]), 0, 0, r1, hal=False)
    for x in (0, 36, 73, b.W - 3):
        p = b.face(x, D + 3, 2, 0, 45)
        p.r(0, 0, 2, 21, 'sand6', n=(0, 1, 0))
        p.r(0, 24, 2, 21, 'sand6', n=(0, 1, 0))
        p.r(1, 0, 1, 45, 'sand4')
    # stairs
    S = b.face(88, D + 4, 26, 0, 22)
    for i in range(11):
        S.r(24 - i * 2, i * 2, 4, 2, 'wood5' if i % 2 else 'wood4', n=UP_)
        S.r(24 - i * 2, i * 2 + 1, 4, 1, 'wood2')
    S.line(25, -7, 3, 15, 'sand6')
    # ice machine that hums all night
    g, t = b.box(76, D - 6, 11, 8, 0, 14, plain('ink8'), plain('ink9'))
    g.r(1, 2, 9, 5, 'cyan5', 'cyan5')
    g.ctext(5.5, 2, 'ICE', 'navy3', 'navy3', font=3) if 0 else None
    g.r(2, 9, 7, 3, 'ink3')
    # star on the roof
    s = b.face(26, 36, 60, H - 2, 48)
    for q in (18, 38):
        s.r(q, 26, 3, 22, 'ink4')
    s.r(0, 18, 60, 16, 'purple1', n=(0, .95, .2))
    s.frame(0, 18, 60, 16, c1)
    neontext(s, 6, 23, ['STARLITE', 'SUNDOWN'][v], r1, gap=1)
    if v == 0:
        s.poly(star5(30, 11, 14, 6), 'gold2')
        s.poly(star5(30, 11, 12, 5), 'gold5', 'gold5')
    else:
        s.put(arch_mask(30, 15, 1), 15, 3, 'coral2')
        for i, c_ in enumerate(('gold5', 'gold4', 'coral4')):
            s.put(arch_mask(26 - i * 0, 13, 1) & ((np.arange(13)[:, None] // 4) == i), 17, 5, c_, c_)
    for x in (8, 92):
        ac(b, x, 10, H - 2, 13, 10)
    cactus(b, 106, D + 4, 0, 16)
    b.light(30, 12, 'gold4', 80, .8)
    b.light(82, 10, 'cyan4', 60, .7)
    b.light(56, 33, 'gold4', 80, .7)
    b.light(56, 74, f'{r1}4', 90, .9)


# ------------------------------------------------------------------- fuel
def pump(b, x, y, col='red4', globe='gold', z=0):
    f, t = b.box(x, y - 5, 9, 5, z, 15, plain(col), plain(st(col, 1)))
    f.r(1, 2, 7, 4, 'sand6', 'gold5')
    f.r(2, 3, 3, 1, 'ink2')
    f.r(1, 8, 7, 1, st(col, -1))
    f.r(0, 13, 9, 2, 'ink4')
    f.line(9, 4, 11, 11, 'ink2')
    q = b.face(x, y - 2, 9, z + 15, 9)
    q.ell(4.5, 4.5, 4, 4, f'{globe}5', f'{globe}5')
    q.ell(4, 4, 1.8, 1.8, f'{globe}6', f'{globe}6')


@bld('desert_gas', 2)
def gas(b, v):
    D = b.D
    c1 = ['red', 'cyan'][v]
    # shop
    f, dk = b.box(0, 8, 42, D - 8, 0, 28, clap('sand5', 4, 5, 22), gravel('sand2', 5), par=2, cop=f'{c1}4')
    X, Y, W, Hh = shopfront(f, 3, 9, 23, 19, f'{c1}3', 'gold4', plinth=3)
    shelf(f, X, Y + 5, W, ['red4', 'gold5', 'leaf4'], 3)
    shelf(f, X, Y + 10, W, ['cyan4', 'sand6', 'coral4', 'red4'], 5)
    guest(f, X + 11, Y + 13, 'navy4', 'stone5')
    shopbars(f, X, Y, W, Hh, 2, f'{c1}3')
    door(f, 29, 11, 18, f'{c1}3', 'sand6', style='glass')
    f.r(0, 3, 42, 5, f'{c1}3', n=(0, 1, .1))
    f.ctext(15, 3, 'SHOP', 'sand6', 'gold5', font=3, gap=2)
    ac(b, 8, 18, 26, 13, 10)
    for (x, y) in ((26, 34), (34, 38), (30, 26)):
        q = b.level(x - 5, y - 4, 11, 8, 28)
        q.ell(5, 4, 5, 3.4, 'ink3')
        q.ell(5, 4, 2, 1.4, 'sand2')
    # apron under the canopy, lit from above
    p = b.level(44, 40, 68, 42, 1)
    p.r(0, 0, 68, 42, 'concrete2')
    p.r(3, 0, 62, 38, 'concrete3', 'gold0')
    p.ell(48, 30, 8, 4, 'concrete1')
    for x in (52, 96):
        q = b.face(x, 72, 5, 0, 30)
        q.r(0, 0, 5, 30, 'sand6', n=(0, 1, 0))
        q.r(4, 0, 1, 30, 'sand4')
        q.r(0, 20, 5, 4, f'{c1}4')
    i_ = b.level(62, 70, 30, 6, 2)
    i_.r(0, 0, 30, 6, 'concrete6')
    b.face(62, 76, 30, 0, 2).r(0, 0, 30, 2, 'gold3')
    pump(b, 64, 75, f'{c1}4', 'gold', 2)
    pump(b, 80, 75, f'{c1}4', 'gold', 2)
    # canopy
    x0, w, d0 = 40, 74, 18
    t = b.level(x0, d0, w, 54, 36)
    t.r(0, 0, w, 54, 'sand6')
    t.r(3, 3, w - 6, 48, 'sand5')
    for k in range(3):
        t.r(3, 10 + k * 12, w - 6, 5, [f'{c1}4', f'{c1}3', f'{c1}4'][k])
    F = b.face(x0, 72, w, 28, 8)
    F.r(0, 0, w, 8, 'sand6', n=(0, 1, 0))
    F.r(0, 1, w, 3, f'{c1}4', f'{c1}3')
    F.r(0, 6, w, 2, 'gold5', 'gold5')
    for i in range(3, w - 4, 10):
        F.r(i, 6, 5, 2, 'gold6', 'gold6')
    # rocket on a pole: ROCKET FUEL, says everybody
    S = b.face(56, 50, 46, 36, 56)
    S.r(21, 38, 4, 18, 'ink4')
    S.poly([(8, 30), (14, 18), (16, 34)], f'{c1}3')
    S.poly([(38, 30), (32, 18), (30, 34)], f'{c1}3')
    for i in range(35):
        r = 9 * np.sqrt(max(0, 1 - ((i - 20) / 21.5) ** 2)) if i < 20 else 9 - (i - 20) * .16
        q = int(round(r))
        for x in range(-q, q):
            u = (x + .5) / max(1, q)
            S.r(23 + x, i, 1, 1, f'{c1}4' if i < 9 else 'ink9' if u < -.5 else 'ink8' if u < .5 else 'ink7', n=(u, np.sqrt(max(.05, 1 - u * u)), .1), gloss=.4)
    S.ell(23, 17, 4.4, 4.4, f'{c1}3')
    S.ell(23, 17, 3.2, 3.2, 'cyan4', 'cyan5')
    S.r(15, 27, 16, 2, f'{c1}4')
    S.poly([(16, 35), (30, 35), (27, 44), (23, 50), (19, 44)], 'coral4', 'coral4')
    S.poly([(19, 35), (27, 35), (25, 41), (23, 46), (21, 41)], 'gold5', 'gold5')
    s = b.face(48, 74, 58, 30, 15)
    s.r(4, 0, 50, 13, 'navy1')
    s.frame(4, 0, 50, 13, f'{c1}4')
    neontext(s, 11, 3, 'GAS', 'gold', bold=True, gap=2)
    s.text(37, 4, '99', 'sand6', f'{c1}5', font=3)
    b.light(76, 22, 'gold4', 110, 1.4)
    b.light(16, 12, 'gold4', 70, .9)
    b.light(79, 70, f'{c1}4', 80, .8)


@bld('desert_dino')
def dino(b, v):
    """She has been digesting the same gas station since 1961."""
    D, W = b.D, b.W
    p = b.level(4, 52, 120, 30, 1)
    p.r(2, 0, 116, 30, 'concrete3')
    p.r(0, 3, 120, 24, 'concrete3')
    p.r(6, 4, 108, 22, 'concrete4', 'gold0')
    # tail, behind the body and round to the front
    tubeball(b, [(98, 30, 13), (112, 38, 9), (122, 50, 6.5), (124, 62, 4.5), (116, 70, 3), (106, 71, 1.6)], 6, 'leaf')
    # far legs
    for x in (40, 84):
        b.cyl(x, 40, 9, 0, 20, plain('leaf2'), None)
    # body
    cx, cy, rx, ry, h = 64, 42, 45, 29, 58

    def zf(X, Y):
        q = 1 - ((X - rx) / rx) ** 2 - ((Y - ry) / ry) ** 2
        return np.where(q >= 0, 12 + (h - 12) * np.sqrt(np.maximum(q, 0)), np.nan)

    def hide(u, v_):
        X, Y = u, v_
        k = h2(X // 11, (Y + (X // 11) * 5) // 10, 6)
        a, c_ = X % 11, (Y + (X // 11) * 5) % 10
        spot = (k < .4) & ((a - 5) ** 2 + (c_ - 5) ** 2 < 14)
        code = np.where(spot, C('leaf3'), C('leaf4'))
        z = np.zeros(X.shape, np.float32)
        return code.astype(np.int16), z, z, z + .15
    F = b.field(cx - rx, cy - ry, 2 * rx, 2 * ry, zf, hide, uv=lambda X, Y, Z: (X, Y - Z + 100), ss=10)
    # belly wall below the widest line
    w = 2 * rx
    q, nz = nround(w)
    for i in range(w):
        yy = cy + nz[i] * ry
        g = b.face(cx - rx + i, 0, 1, 0, 1)
        for z in range(1, 13):
            g.zt = z
            g.r(0, int(yy) - z, 1, 1, 'leaf5' if z < 9 else 'leaf4', n=(q[i], nz[i], -.2))
    # plates down the back
    for i, x in enumerate(range(30, 104, 12)):
        u = (x - cx) / rx
        z = 12 + (h - 12) * np.sqrt(max(0, 1 - u * u))
        s = 7 + int(4 * (1 - abs(u)))
        g = b.face(x - s, cy, 2 * s, z - 3, 2 * s)
        g.poly([(0, 2 * s), (s - 1, 2), (s + 1, 2), (2 * s, 2 * s)], 'coral2')
        g.poly([(2, 2 * s), (s, 4), (2 * s - 2, 2 * s)], 'coral4', n=(0, .8, .5))
        g.poly([(s - 1, 2 * s), (s, 6), (s + 2, 2 * s)], 'coral5', n=(0, .8, .5))
    # near legs, toes and all
    for x in (28, 100):
        b.cyl(x, 62, 10, 0, 26, plain('leaf4'), None)
        g = b.face(x - 10, 73, 20, 0, 5)
        for t in range(3):
            g.ell(4 + t * 6, 3, 2.4, 2.4, 'sand6', n=(0, .9, .4))
    # the shop between the legs
    X = b.face(40, 72, 48, 0, 34)
    X.put(arch_mask(48, 34, .5), 0, 0, 'leaf2')
    X.put(arch_mask(44, 32, .5), 2, 2, 'gold2')
    m = arch_mask(42, 31, .5)
    X.put(m, 3, 3, 'gold4', e=.9)
    X.put(m & (np.arange(31)[:, None] < 6), 3, 3, 'gold3', e=.9)
    shelf(X, 5, 17, 13, ['red4', 'cyan4', 'leaf5'], 2)
    shelf(X, 5, 24, 13, ['gold5', 'coral4', 'navy4'], 4)
    X.r(3, 27, 42, 7, 'wood3', e=.9)
    guest(X, 10, 33, 'sand6', 'red3', hat='leaf4')
    X.r(20, 9, 12, 25, 'red3')
    panes(X, 22, 11, 8, 12, 'w')
    X.r(29, 22, 1, 3, 'gold5')
    X.r(35, 12, 8, 10, 'cyan4', e=1)
    X.r(37, 14, 4, 5, 'red4', e=1)
    X.r(18, 34, 16, 2, 'concrete6', n=UP_)
    # neck and head
    ps = [(30, 6, 15), (20, -10, 12), (17, -26, 10), (20, -40, 9), (24, -48, 9)]
    tubeball(b, ps, 60, 'leaf', idx=3)
    Hd = b.face(8, 74, 40, 104, 30)
    Hd.ell(17, 13, 13, 10, 'leaf1')
    Hd.ell(26, 17, 13, 8, 'leaf1')
    Hd.ell(17, 13, 12, 9, 'leaf4', n=(-.1, .8, .5))
    Hd.ell(26, 17, 12, 7, 'leaf4', n=(.1, .8, .4))
    Hd.ell(16, 9, 8, 4, 'leaf5', n=(0, .4, .9))
    Hd.ell(27, 13, 7, 2.6, 'leaf5', n=(0, .4, .9))
    Hd.line(14, 20, 24, 22, 'leaf1')
    Hd.line(24, 22, 37, 19, 'leaf1')
    for i in range(3):
        Hd.r(27 + i * 3, 21 - i // 2, 2, 2, 'sand6')
    Hd.ell(16, 10, 4, 4, 'sand6', 'gold5')
    Hd.ell(17, 10.5, 2, 2, 'ink1', 'ink0')
    Hd.r(15, 8, 1, 1, 'sand6', 'gold6')
    Hd.r(34, 13, 2, 1, 'leaf1')
    # a lantern in her teeth, so that trucks can see her coming
    L = b.face(28, 76, 14, 82, 26)
    L.r(6, 0, 1, 9, 'ink3')
    L.r(3, 9, 7, 2, 'ink4')
    L.r(2, 11, 9, 9, 'gold5', 'gold5')
    L.r(4, 12, 4, 7, 'gold6', 'gold6')
    L.r(3, 20, 7, 2, 'ink4')
    # pumps and the board
    pump(b, 14, D + 1, 'red4', 'gold', 1)
    pump(b, 106, D + 1, 'red4', 'gold', 1)
    s = b.face(42, 76, 46, 36, 13)
    s.r(0, 0, 46, 13, 'red2')
    s.frame(0, 0, 46, 13, 'sand6')
    neontext(s, 6, 3, 'DINO GAS', 'gold', gap=0)
    b.light(64, 16, 'gold4', 110, 1.3)
    b.light(35, 90, 'gold4', 90, 1.1)
    b.light(18, 20, 'gold4', 60, .8)
    b.light(110, 20, 'gold4', 60, .8)


# ------------------------------------------------------------------- trailers
@bld('desert_trailer_a', 3)
def trailer_a(b, v):
    D = b.D
    stripe = ['cyan', 'coral', 'gold'][v]
    for x in (18, 28):
        b.face(x, D - 1, 9, 0, 6).ell(4.5, 2, 4.4, 4.4, 'ink1')
    b.face(-3, D - 6, 6, 3, 3).r(0, 0, 6, 2, 'ink4')
    f = b.rbox(0, 2, b.W, D - 4, 4, 17, 11, silver(), None)
    r = b.field(0, 2, b.W, D - 4, lambda X, Y: np.where(np.minimum(X, b.W - X) >= 0, 21 + 5 * np.sqrt(np.maximum(0, 1 - ((Y - 14) / 14) ** 2)) * np.minimum(1, np.sqrt(np.minimum(X, b.W - X) / 9)), np.nan), silver(True), ss=6)
    f.band(10, 3, f'{stripe}4', gloss=.5)
    f.band(9, 1, 'ink9', gloss=.6)
    for i, x in enumerate((8, 22)):
        f.r(x, 2, 11, 8, 'ink5')
        panes(f, x + 1, 3, 9, 6, ['wp', 'ct', 'aw'][v][i])
    f.r(40, 1, 10, 16, 'ink5')
    f.r(41, 2, 8, 15, f'{stripe}3', n=(0, 1, .1))
    panes(f, 42, 3, 6, 5, 'w')
    f.r(47, 10, 1, 2, 'gold5')
    b.level(39, D - 2, 12, 6, 3).r(0, 0, 12, 6, 'wood5')
    b.face(39, D + 4, 12, 0, 3).r(0, 0, 12, 2, 'wood3')
    walllamp(f, 37, 5)
    # roof things
    t = b.level(12, 9, 12, 8, 27)
    t.r(0, 0, 12, 8, 'ink8')
    t.r(1, 1, 10, 6, 'navy2', 'gold1' if v else None, gloss=.8)
    if v == 1:
        dish(b, 44, 16, 26, 5, 'ink8')
    else:
        aerial(b, 46, 14, 26, 14, 'ink7')
    if v == 2:
        laundry(b, 2, D + 2, 0, 34, [('shirt', 'red4'), ('pants', 'navy4'), ('sock', 'sand6')], 'wood4', 14)
    if v == 0:
        q = b.face(54, D + 1, 8, 0, 14)
        q.r(3, 6, 1, 8, 'ink5')
        q.ell(4, 6, 3, 2.4, 'pink4')
        q.r(5, 1, 1, 4, 'pink4')
        q.r(5, 1, 3, 1, 'pink5')
    b.light(38, 14, 'gold4', 60, .9)


def silver(roof=False):
    def m(u, v):
        a = u % 13
        h = h2(u // 13, v // 9, 3)
        idx = np.where(h < .3, 6, np.where(h > .75, 8, 7))
        idx = np.where(a == 12, 5, idx)
        rv = (a == 11) & (v % 3 == 0)
        code = np.where(rv, C('ink9'), RID['ink'] * 16 + idx).astype(np.int16)
        z = np.zeros(u.shape, np.float32)
        return code, np.where(a == 12, .25, 0) + z, z, z + .7
    return m


@bld('desert_trailer_b', 3)
def trailer_b(b, v):
    """Nobody has towed it since the wheels went."""
    D, W = b.D, b.W
    c1, c2 = [('teal4', 'sand6'), ('coral4', 'sand6'), ('olive4', 'sand5')][v]
    for x in (4, 50):
        q = b.face(x, D - 3, 12, 0, 4)
        q.fill(brick('stone4', 3, 6, 2))
    f, _ = b.box(0, 0, 66, D - 5, 4, 17, plain(c2), None if 0 else plain(c2), par=0)
    r = b.field(-1, 0, 68, D - 4, lambda X, Y: 21 + 4 * np.sqrt(np.maximum(0, 1 - ((Y - 13.5) / 13.5) ** 2)), seam(st(c2, -1), 11, gl=.2), ss=6)
    f.r(0, 9, 66, 8, c1, n=(0, 1, 0))
    t = b.level(30, 7, 13, 9, 26)
    t.r(0, 0, 13, 9, 'ink6')
    t.r(1, 1, 11, 7, 'navy2', ['gold2', None, 'gold2'][v], gloss=.8)
    t.r(6, 1, 1, 7, 'ink6')
    dish(b, 54, 14, 25, 4, 'ink7') if v == 1 else aerial(b, 12, 12, 25, 13, 'ink6')
    f.poly([(0, 9), (18, 9), (30, 5), (66, 5), (66, 9)], c1)
    f.line(18, 9, 30, 5, 'ink7')
    f.r(30, 5, 36, 1, 'ink7')
    f.r(0, 9, 18, 1, 'ink7')
    for i, x in enumerate((3, 48)):
        win(f, x, 1 if x < 20 else 1, 13, 8, ['cw', 'pt', 'w.'][v][i], 'ink7', mul='two', sill=False)
    f.r(28, 1, 10, 16, 'ink6')
    f.r(29, 2, 8, 15, st(c1, -1))
    panes(f, 30, 3, 6, 5, 'w')
    if v == 2:
        f.fill(corr('rust3', 3, 6), 18, 10, 9, 7)
    # awning on two poles, with bulbs
    A = b.level(20, D - 6, 44, 12, 21)
    for i in range(0, 44, 6):
        A.r(i, 0, min(6, 44 - i), 12, ['coral4', 'teal4', 'gold4'][v] if (i // 6) % 2 else 'sand6', n=(0, .3, 1))
    e = b.face(20, D + 6, 44, 15, 6)
    for i in range(0, 44, 6):
        e.r(i, 0, min(6, 44 - i), 3, ['coral3', 'teal3', 'gold3'][v] if (i // 6) % 2 else 'sand5', n=(0, 1, .1))
    for i in range(1, 43, 5):
        e.r(i, 3, 2, 2, ['gold5', 'coral4', 'cyan5', 'gold5'][i % 4], ['gold5', 'coral4', 'cyan5', 'gold5'][i % 4])
    for x in (20, 62):
        b.face(x, D + 6, 2, 0, 15).r(0, 0, 2, 15, 'ink7')
    # folding chair, crate, radio
    g = b.face(46, D + 5, 12, 0, 10)
    g.r(0, 4, 8, 2, 'red4', n=UP_)
    g.r(0, 0, 2, 6, 'red3')
    g.r(1, 6, 1, 4, 'ink5')
    g.r(6, 6, 1, 4, 'ink5')
    # gas bottles and an old tyre with a cactus in it
    for x in (68, 74):
        b.cyl(x, D - 8, 3, 0, 11, plain(['red4', 'cyan4'][x > 70]), plain('ink6'))
    cactus(b, 73, D + 3, 3, 13)
    q = b.face(66, D + 4, 14, 0, 5)
    q.ell(7, 2.5, 7, 2.8, 'ink2')
    drift(b, 0, D + 2, 18, 3)
    b.light(42, 14, 'gold4', 80, 1)


# ----------------------------------------------------------------- main street
@bld('desert_saloon')
def saloon(b, v):
    D, W, H = b.D, b.W, 34
    b.box(3, 0, W - 6, D - 3, 0, H - 4, clap('wood3', 3), plain('wood3'), par=0)
    b.gable_ew(3, 0, W - 6, D - 8, H - 4, H + 12, corr('rust3', 5, 8, 'rust4', .14), over=2, side=0, cap='rust4')
    chimney(b, 76, 16, H, 20, 8, 7, brick('brick3', 4, 5, 3))
    F = b.face(0, D - 2, W, 0, 66)
    F.fill(clap('wood4', 12, 5, 28), 0, 16, W, 50)
    F.fill(clap('wood4', 12, 5, 28), 14, 6, W - 28, 12)
    F.fill(clap('wood4', 12, 5, 28), 28, 0, W - 56, 8)
    for (x, y, w) in ((-2, 14, 18), (W - 16, 14, 18), (12, 4, 18), (W - 30, 4, 18), (26, -2, W - 52)):
        F.r(x, y, w, 3, 'wood5', n=(0, .5, .8))
        F.r(x, y + 3, w, 1, 'wood1')
    F.r(14, 6, 2, 10, 'wood2')
    F.r(W - 16, 6, 2, 10, 'wood2')
    # name
    F.r(8, 9, W - 16, 15, 'red2', n=(0, .95, .2))
    F.frame(8, 9, W - 16, 15, 'gold3')
    F.ctext(48, 13, 'SALOON', 'gold5', 'gold5', bold=True, gap=4)
    # upstairs
    for i, x in enumerate((8, 27, 58, 77)):
        win(F, x, 26, 11, 11, 'cp.w'[i], 'wood5', mul='sash')
    # horns over the lot
    K = b.face(20, D - 1, 56, 58, 26)
    for s in (-1, 1):
        for t in range(20):
            a = t / 19
            x = 28 + s * (7 + a * 19)
            y = 13 + np.sin(a * np.pi) * 5 - a * a * 13
            K.ell(x, y, 2.8 - a * 2, 2.8 - a * 2, 'sand6' if a < .8 else 'ink3', n=(0, .8, .5))
    K.poly([(20, 9), (36, 9), (34, 18), (31, 26), (25, 26), (22, 18)], 'wood1')
    K.poly([(21, 10), (35, 10), (33, 18), (30, 25), (26, 25), (23, 18)], 'sand6', n=(0, .95, .2))
    for x in (23, 30):
        K.ell(x + 1.5, 15, 2.2, 2.4, 'ink1', 'red4')
    K.r(26, 22, 1, 2, 'ink2')
    K.r(29, 22, 1, 2, 'ink2')
    # porch
    X = b.face(4, D - 2, W - 8, 0, 24)
    X.r(2, 4, 84, 20, 'wood2')
    X.r(4, 6, 24, 14, 'gold4', e=.85)
    X.r(60, 6, 24, 14, 'gold4', e=.85)
    shelf(X, 5, 12, 22, ['red4', 'leaf4', 'gold5', 'cyan4'], 4)
    guest(X, 9, 20, 'sand6', 'wood1')
    guest(X, 20, 20, 'red4', 'wood3', hat='wood4')
    X.r(66, 13, 14, 7, 'wood2', e=1)
    X.r(66, 15, 14, 1, 'sand6', e=1)
    guest(X, 70, 14, 'navy4', 'ink1', hat='ink4')
    X.r(33, 4, 22, 20, 'gold4', e=.95)
    X.r(33, 4, 22, 5, 'gold3', e=.9)
    for s in (0, 1):
        x = 33 + s * 11
        X.put(np.arange(11)[:, None] >= (np.abs(np.arange(11) - (10 if s else 0)) // 3)[None] * 1, x, 9, 'wood4', n=(0, 1, .1))
        for q in range(12, 19, 2):
            X.r(x + 2, q, 7, 1, 'wood2')
    P_ = b.level(-2, D - 2, W + 4, 5, 26)
    P_.fill(plank('wood4', 5, 7))
    q = b.face(-2, D + 3, W + 4, 23, 3)
    q.r(0, 0, W + 4, 3, 'wood5', n=(0, .9, .3))
    rail(b.face(-1, D + 3, W + 2, 26, 7), 0, 0, W + 2, 7, 'wood5', 6, top='wood5')
    for x in (0, 30, 63, W - 3):
        p = b.face(x, D + 3, 3, 0, 23)
        p.r(0, 0, 3, 23, 'wood5', n=(0, 1, 0))
        p.r(2, 0, 1, 23, 'wood3')
    # lamps, trough, barrel
    for x in (24, 72):
        g = b.face(x - 3, D + 5, 7, 11, 12)
        g.r(3, 0, 1, 3, 'ink3')
        g.r(0, 3, 7, 1, 'ink3')
        g.r(1, 4, 5, 5, 'gold5', 'gold5')
        g.r(2, 9, 3, 1, 'ink3')
    b.cyl(88, D + 1, 5, 0, 11, plank('wood3', 4, 3), plain('wood2'))
    b.light(24, 16, 'gold4', 75, 1)
    b.light(72, 16, 'gold4', 75, 1)
    b.light(48, 12, 'gold4', 80, .9)
    b.light(48, 70, 'red4', 60, .7)


@bld('desert_diner')
def diner(b, v):
    """EAT, it says. Below that it has nothing to add."""
    D, H = b.D, 25
    f = b.rbox(0, 0, b.W, D, 0, H, 10, plain('red4', .4), corr('ink7', 5, 9), 'ink9')
    for y, c_ in ((0, 'ink9'), (2, 'ink6'), (18, 'ink9'), (20, 'red2'), (22, 'ink8')):
        f.band(y, 1, c_, None, gloss=.6, nz=.4)
    f.band(5, 12, 'gold4', 'gold4', gloss=.6)
    f.band(5, 3, 'gold3', 'gold3', gloss=.6)
    f.band(14, 3, 'cyan3', 'cyan3')
    for q in (3, 14, 25, 52, 63, 74):
        f.band(5, 12, 'ink8', None, q, q + 2)
    for q, s, h in ((8, 'navy4', 'wood3'), (18, 'sand6', 'red3'), (57, 'olive4', 'ink2'), (67, 'red4', 'gold3')):
        guest(f, q, 16, s, h)
    f.r(33, 4, 14, 21, 'ink8', gloss=.5)
    f.r(35, 6, 10, 13, 'gold4', e=1)
    f.r(39, 6, 2, 19, 'ink6')
    f.r(31, H, 18, 2, 'concrete6', n=UP_)
    # burger
    cx, cy, z = 21, 26, H
    b.cyl(cx, cy, 19, z, 6, plain('sand4'), plain('sand3'))
    b.cyl(cx, cy, 20.5, z + 5, 4, plain('leaf4'), plain('leaf4'), foot=0)
    b.cyl(cx, cy, 19.5, z + 8, 3, plain('gold4', .3), plain('gold4'), foot=0)
    b.cyl(cx, cy, 20, z + 11, 6, plain('wood2'), plain('wood2'), foot=0)
    b.cyl(cx, cy, 20.5, z + 16, 3, plain('red4', .4), plain('red4'), foot=0)
    g = b.face(cx - 21, cy + 21, 42, z + 3, 10)
    for i in range(2, 40, 5):
        q = (i + 1.5 - 21) / 21
        dy = int(np.sqrt(max(0, 1 - q * q)) * 20) - 20
        g.r(i, 3 + dy, 4, 2 + i % 3, 'gold4', n=(q, .8, .2), gloss=.3)
        g.r(i, 6 + dy, 3, 2, 'leaf5' if i % 2 else 'leaf4', n=(q, .8, .2))
    t = b.dome(cx, cy, 20.5, z + 19, 17, plain('wood5', .3), rib=20)
    for i in range(22):
        a, d = i * 2.4, 3 + (i * 29 % 14)
        x, y = np.cos(a) * d, np.sin(a) * d
        zz = z + 19 + 17 * np.sqrt(max(0, 1 - (d / 20.5) ** 2))
        q = b.level(cx + x, cy + y, 2, 1, zz)
        q.r(0, 0, 2, 1, 'sand6')
    fl = b.face(cx - 1, cy, 14, z + 34, 16)
    fl.r(0, 0, 1, 16, 'wood4')
    fl.r(1, 1, 10, 6, 'red4', 'red3')
    fl.r(11, 2, 2, 4, 'red4', 'red3')
    # EAT
    S = b.face(41, 38, 42, H, 36)
    for q in (8, 32):
        S.r(q, 22, 2, 14, 'ink4')
    S.r(0, 0, 42, 24, 'navy1', n=(0, .95, .2))
    bulbs(S, 0, 0, 42, 24, 4, 'gold')
    m = textmask('EAT', sc=2, gap=1)
    neon(S, m, 21 - m.shape[1] // 2, 5, 'red')
    b.light(18, 12, 'gold4', 80, 1)
    b.light(62, 12, 'gold4', 80, 1)
    b.light(63, 42, 'red4', 80, .9)


@bld('desert_barn')
def barn(b, v):
    D, W = b.D, b.W
    wm = plank('red3', 5, 6)
    ze, zk, zr = 24, 44, 56

    def zf(X, Y):
        a = np.abs(X - W / 2 - 3) / (W / 2 + 3)
        return np.where(a > .58, ze - 2 + (1 - a) / .42 * (zk - ze + 2), zk + (.58 - a) / .58 * (zr - zk))
    r = b.field(-3, 0, W + 6, D + 4, zf, corr('ink6', 6, 9, 'rust3', .12), mode='col', ss=2)
    # wall under the bent roof
    X = np.arange(W) + .5
    top = zf(X + 3, 0) - 3
    h = zr
    f = b.face(0, D, W, 0, h)
    m = (h - np.arange(h) - .5)[:, None] < top[None]
    f.fill(wm, mask=m)
    f.shade(0, h - 2, W, 2, -1)
    # barge boards
    for i in range(-3, W + 3):
        z = zf(np.array([i + 3.5]), 0)[0]
        q = b.face(i, D + 4, 1, z - 4, 4)
        q.r(0, 0, 1, 3, 'sand6', n=(0, 1, .2))
        q.r(0, 3, 1, 1, 'sand3')
    # big doors, one ajar
    f.r(24, h - 28, 48, 28, 'sand6')
    f.r(26, h - 26, 44, 26, 'gold2')
    f.r(26, h - 26, 44, 26, 'gold3', e=.9)
    f.r(26, h - 7, 44, 7, 'gold2', e=.8)
    f.ell(40, h - 3, 9, 6, 'gold4', e=.9)
    f.r(43, h - 17, 14, 10, 'leaf3', e=1)
    f.r(45, h - 21, 8, 5, 'navy4', e=1)
    f.ell(45, h - 5, 4, 4, 'ink2', e=1)
    f.ell(56, h - 6, 5, 5, 'ink2', e=1)
    for s, x in ((0, 14), (1, 62)):
        f.r(x, h - 27, 20, 27, 'red4', n=(0, 1, .05))
        for q in range(x + 5, x + 20, 5):
            f.r(q, h - 27, 1, 27, 'red3')
        f.frame(x, h - 27, 20, 27, 'sand6', 2)
        f.line(x + 2, h - 25, x + 17, h - 3, 'sand6', t=2)
        f.line(x + 17, h - 25, x + 2, h - 3, 'sand6', t=2)
    f.r(10, h - 30, 76, 2, 'ink4', n=(0, .5, .8))
    # hay loft with its owl
    f.r(36, 9, 24, 18, 'sand6')
    f.r(38, 11, 20, 15, 'gold2', 'gold2')
    f.r(38, 11, 20, 15, 'gold3', e=.8)
    f.ell(44, 26, 6, 5, 'gold4', e=1)
    f.ell(53, 26, 6, 4, 'gold4', e=1)
    f.r(38, 24, 20, 2, 'gold4', 'gold2')
    f.r(46, 15, 5, 7, 'wood2', e=1)
    f.r(46, 14, 1, 1, 'wood2', e=1)
    f.r(50, 14, 1, 1, 'wood2', e=1)
    f.r(47, 16, 1, 1, 'gold6', e=1)
    f.r(49, 16, 1, 1, 'gold6', e=1)
    for i in range(38, 58, 3):
        f.r(i, 25, 2, 3 + i % 3, 'gold4', n=(0, .8, .4))
    # hoist and quilt star
    b.level(46, D, 3, 9, 53).r(0, 0, 3, 9, 'wood3')
    q = b.face(46, D + 9, 3, 40, 14)
    q.r(0, 0, 3, 3, 'wood4')
    q.r(1, 3, 1, 8, 'sand4')
    for x in (12, 84):
        f.r(x - 6, 24, 12, 1, 'sand6') if 0 else None
    walllamp(f, 20, h - 34, 'gold')
    walllamp(f, 76, h - 34, 'gold', light=False)
    # weather vane and roof vents
    for y in (18, 48):
        t, _ = b.box(43, y, 10, 10, zr - 2, 8, clap('sand6', 2, 3), None if 0 else plain('ink5'))
        b.hip(43, y, 10, 10, zr + 6, zr + 13, seam('ink5', 5), over=1)
    g = b.face(40, 55, 17, zr + 12, 18)
    g.r(8, 4, 1, 14, 'ink3')
    g.r(3, 9, 11, 1, 'ink3')
    g.art(4, 0, ['.....##.', '....###.', '#..###..', '#######.', '.#####..', '..###...'], {'#': 'gold4'}, gloss=.5)
    # big quilt star painted on the roof slope for the crop dusters
    S = b.face(4, 56, 30, 24, 10) if 0 else None
    for x in (2, W - 14):
        bl = b.cyl(x + 6, D + 1, 6, 0, 10, straw_(), plain('gold3'))
        t = b.level(x, D - 5, 12, 12, 10)
        t.ell(6, 6, 4, 4, 'gold4', hole=1)
        t.ell(6, 6, 1.6, 1.6, 'gold4')
    b.light(48, 12, 'gold4', 100, 1.2)
    b.light(48, 40, 'gold4', 80, .8)


def straw_():
    from bld_kit import straw
    return straw('gold3', 4)


# ----------------------------------------------------------------- the big ones
@bld('desert_hangar')
def hangar(b, v):
    """The town wrote its name on the roof so that pilots would know which nowhere this was."""
    D, W = b.D, b.W
    ze, zr = 14, 54
    r = b.barrel(0, 0, W, D - 4, ze, zr, corr('ink6', 4, 9, 'rust3', .1), 'ns', over=4)
    # letters laid on the curve
    w2 = W / 2

    def zat(X):
        return ze + (zr - ze) * np.sqrt(np.clip(1 - ((X - w2) / w2) ** 2, 0, 1))
    m = textmask('DUST', sc=4, bold=False, gap=4)
    m2 = textmask('BOWL', sc=4, bold=False, gap=4)
    for mm, y0 in ((m, 10), (m2, 48)):
        x0 = W // 2 - mm.shape[1] // 2
        for (j, i) in zip(*np.nonzero(mm)):
            x = x0 + i
            z = zat(x + .5)
            u = (x + .5 - w2) / w2
            q = b.level(x, y0 + j, 1, 1, z)
            q.r(0, 0, 1, 1, 'sand6' if h2(i // 5, j // 4, 3) > .12 else 'ink7', n=(u * .8, .05, 1))
    # front
    f = b.face(0, D, W, 0, zr)
    X = np.arange(W) + .5
    top = zat(X)
    Rr = np.arange(zr)[:, None]
    mk = (zr - Rr - .5) < top[None]
    f.fill(corr('ink5', 7, 8), mask=mk)
    f.put(mk & ((zr - Rr - .5) > top[None] - 4), 0, 0, 'red4', n=(0, .9, .4))
    f.put(mk & ((zr - Rr - .5) > top[None] - 1.4), 0, 0, 'red5', n=(0, .5, .8))
    f.put(mk & ((zr - Rr - .5) < top[None] - 4) & ((zr - Rr - .5) > top[None] - 5), 0, 0, 'ink2')
    # inside, all lit up
    h = 34
    x0, w = 28, 88
    y0 = zr - h
    f.r(x0 - 2, y0 - 2, w + 4, h + 2, 'ink3')
    f.r(x0, y0, w, h, 'gold3', e=.8)
    f.r(x0, y0, w, 8, 'gold1', e=.9)
    f.r(x0, zr - 7, w, 7, 'concrete3', e=.7)
    for q in range(6, w, 19):
        f.r(x0 + q, y0 + 3, 7, 2, 'gold6', e=1)
        for k in range(5):
            f.r(x0 + q - k, y0 + 5 + k, 7 + 2 * k, 1, None, 'gold4')
    # the plane
    cx, py = 72, zr - 17
    f.r(cx - 36, py - 3, 72, 4, 'red4', e=1)
    f.r(cx - 36, py - 3, 72, 1, 'red5', e=1)
    f.r(cx - 30, py + 7, 60, 3, 'red4', e=1)
    for q in (-26, -14, 13, 25):
        f.r(cx + q, py + 1, 1, 6, 'sand5', e=1)
    f.ell(cx, py + 4, 7.4, 7.4, 'red3', e=1)
    f.ell(cx, py + 4, 5.4, 5.4, 'sand6', e=1)
    f.ell(cx, py + 4, 2.4, 2.4, 'gold4', e=1)
    f.line(cx - 10, py - 4, cx + 10, py + 12, 'wood2', e=1, t=2)
    for q in (-7, 6):
        f.line(cx, py + 11, cx + q, py + 15, 'ink3', e=1)
        f.ell(cx + q, py + 15.5, 2.6, 2.6, 'ink1', e=1)
    guest(f, 38, zr - 3, 'cyan4', 'wood1', hat='red4')
    # sliding doors standing at the sides
    for x in (8, 116):
        f.r(x, y0 + 2, 20, h - 2, 'ink7', n=(0, 1, 0))
        f.fill(corr('ink7', 3, 7), x, y0 + 2, 20, h - 2)
        f.frame(x, y0 + 2, 20, h - 2, 'ink4')
        f.r(x + 4, y0 + 6, 12, 7, 'navy2', 'gold2', gloss=.8)
        hz = b.face(x, D, 20, 0, 4)
        for i in range(0, 20, 6):
            hz.r(i, 0, 3, 4, 'gold4')
            hz.r(i + 3, 0, 3, 4, 'ink1')
    f.r(56, 6, 32, 11, 'navy2') if 0 else None
    f.ctext(72, 10, 'HANGAR 7', 'sand6', 'gold5', gap=1)
    # wind sock and beacon
    s = b.face(120, 20, 26, 40, 40)
    s.r(2, 0, 2, 40, 'ink6')
    for i in range(5):
        s.r(4 + i * 4, 1 + i // 2, 4, 8 - i, ['rust4', 'sand6'][i % 2], n=(0, .8, .5))
    g = b.face(20, 14, 9, 44, 16)
    g.r(3, 6, 3, 10, 'ink4')
    g.ell(4.5, 4, 3.8, 3.8, 'leaf5', 'leaf6')
    b.light(72, 20, 'gold4', 150, 1.4)
    b.light(24, 56, 'leaf5', 70, .7)


@bld('desert_refinery')
def refinery(b, v):
    """Small for a refinery, large for a fire hazard. The flare burns whatever the grid does."""
    D, W = b.D, b.W
    p = b.level(0, 0, W, D, 3)
    p.fill(panel('concrete3', 4, 16, 16, .3))
    b.face(0, D, W, 0, 3).r(0, 0, W, 3, 'concrete5')
    st_ = corr('ink6', 3, 6, 'rust4', .14)

    def lamps(x, y, z0, z1, step=14, c_='gold'):
        for k, z in enumerate(range(z0, z1, step)):
            q = b.face(x + (k % 2) * 3, y, 3, z, 3)
            q.r(0, 0, 3, 2, f'{c_}5', f'{c_}5')

    def ring(cx, cy, r, z, col='gold3'):
        t = b.level(cx - r - 3, cy - r - 3, 2 * r + 6, 2 * r + 6, z)
        Y, X = np.mgrid[0:2 * r + 6, 0:2 * r + 6]
        dd = np.hypot(X + .5 - r - 3, Y + .5 - r - 3)
        t.put((dd <= r + 3) & (dd > r - 1) & (Y > r), 0, 0, st(col, -1))
        for i in range(2 * r + 6):
            u = (i + .5 - r - 3) / (r + 3)
            y = cy + np.sqrt(max(0, 1 - u * u)) * (r + 3)
            q = b.face(cx - r - 3 + i, int(y), 1, z - 1, 5)
            q.r(0, 0, 1, 1, st(col, 1), n=(u, .5, .8))
            q.r(0, 4, 1, 1, col)
            if i % 4 == 0:
                q.r(0, 1, 1, 3, col)
    # flare stack at the back
    fx, fy = 98, 16
    for (dx, s) in ((-9, 1), (9, -1)):
        q = b.face(fx - 12, fy, 24, 3, 70)
        q.line(12 + dx, 69, 12, 10, 'ink4')
    b.cyl(fx, fy, 3, 3, 88, stripes(['red4', 'red4', 'sand6', 'sand6'], 8, False), None)
    g = b.face(fx - 11, fy + 3, 22, 91, 38)
    g.r(8, 34, 6, 4, 'ink3')
    for (ps, c_, gg) in (([(5, 34), (3, 25), (6, 15), (4, 8), (9, 0), (12, 8), (17, 12), (19, 23), (16, 34)], 'rust4', 'rust4'),
                         ([(7, 34), (6, 26), (9, 17), (9, 9), (13, 17), (16, 25), (14, 34)], 'gold3', 'gold3'), ([(8, 34), (9, 26), (11, 19), (14, 27), (13, 34)], 'gold5', 'gold6')):
        g.poly(ps, c_, gg, own=True, n=(0, .6, .7))
    # spheres
    for (cx, cy, r) in ((20, 20, 15), (54, 17, 13)):
        for q in (-r + 3, 0, r - 5):
            b.face(cx + q, cy + 6, 3, 3, 14).r(0, 0, 3, 14, 'ink4')
        o = b.face(cx - r, cy + 4, 2 * r, 9, 2 * r)
        ball(o, r, r, r, 'sand')
        o.r(1, r - 1, 2 * r - 2, 1, 'sand2')
        lamps(cx - 1, cy + r - 6, 14, 15)
    # tall columns
    b.cyl(74, 40, 9, 3, 74, st_, plain('ink5'))
    b.dome(74, 40, 9, 77, 6, plain('ink7', .4))
    b.cyl(54, 46, 7, 3, 54, st_, plain('ink5'))
    b.dome(54, 46, 7, 57, 5, plain('ink7', .4))
    for (cx, cy, r, zs) in ((74, 40, 9, (28, 52, 70)), (54, 46, 7, (24, 46))):
        for z in zs:
            ring(cx, cy, r, z)
            b.face(cx - 3, cy + r + 4, 6, z + 9, 3).r(1, 0, 3, 2, 'gold5', 'gold5')
    lad = b.face(80, 50, 5, 3, 68)
    lad.r(0, 0, 1, 68, 'gold3')
    lad.r(4, 0, 1, 68, 'gold3')
    for j in range(1, 68, 3):
        lad.r(1, j, 3, 1, 'gold2')
    # pipe rack in front
    for k, (z, c_) in enumerate(((22, 'rust4'), (18, 'teal4'), (14, 'sand5'))):
        q = b.face(2, 62, 92, z, 3)
        q.r(0, 0, 92, 3, c_, n=(0, .9, .3), gloss=.3)
        q.r(0, 0, 92, 1, st(c_, 1), n=(0, .4, .9), gloss=.3)
        q.r(0, 2, 92, 1, st(c_, -2))
        for x in range(12, 92, 22):
            q.r(x, -1, 2, 5, st(c_, 0))
    for x in (4, 34, 64, 92):
        b.face(x, 63, 3, 3, 24).r(0, 0, 3, 24, 'ink4', n=(0, 1, 0))
    for (x, z0, h, c_) in ((44, 22, 30, 'rust4'), (64, 18, 40, 'teal4'), (88, 14, 34, 'sand5')):
        pipe(b.face(x, 60, 4, z0, h), 0, 0, h, c_, 4)
    # pump house
    f, t = b.box(6, D - 16, 40, 16, 3, 20, corr('rust3', 4, 7, 'sand3', .12), corr('rust2', 3, 8), par=0)
    door(f, 5, 11, 17, 'teal3', 'sand5', style='plank', step=False)
    win(f, 21, 4, 14, 9, 'p', 'sand5', mul='two')
    walllamp(f, 19, 7)
    # valve wheels and a gauge that has seen worse
    for (x, y, c_) in ((58, D - 4, 'red'), (74, D - 4, 'gold')):
        q = b.face(x - 6, y, 12, 3, 18)
        q.r(5, 8, 2, 10, 'ink5')
        q.ell(6, 6, 5.6, 5.6, f'{c_}2')
        q.ell(6, 6, 5, 5, f'{c_}4', hole=1.6, n=(0, .8, .5))
        q.r(1, 5, 10, 1, f'{c_}4')
        q.r(5, 1, 1, 10, f'{c_}4')
    q = b.face(86, D - 3, 18, 3, 24)
    q.r(8, 14, 2, 10, 'ink5')
    clock(q, 9, 8, 6, 2, 0, glow='gold4', rim='red3')
    b.light(fx, 100, 'rust4', 200, 1.8, own=True)
    b.light(26, 16, 'gold4', 70, .9)
    b.light(74, 40, 'gold4', 90, .8)
    b.light(54, 60, 'gold4', 70, .7)


@bld('desert_watertower')
def watertower(b, v):
    D, W = b.D, b.W
    cx, cy = 24, 24
    z = 34
    # legs: far pair, near pair, bracing
    q = b.face(0, 12, W, 0, z)
    for x in (9, 36):
        q.r(x, 0, 3, z, 'wood2', n=(0, 1, 0))
    q = b.face(0, 40, W, 0, z + 6)
    q.line(5, z + 5, 42, 8, 'wood2', t=2)
    q.line(42, z + 5, 5, 8, 'wood2', t=2)
    for x in (3, 41):
        q.r(x, 0, 4, z + 6, 'wood4', n=(0, 1, 0))
        q.r(x + 3, 0, 1, z + 6, 'wood2')
    q.r(3, 22, 42, 3, 'wood4', n=(0, .8, .5))
    # pipe down the middle
    pipe(b.face(21, 38, 5, 0, z), 0, 0, z, 'rust4', 5)
    # deck
    t = b.level(-1, -1, W + 2, W - 1, z)
    t.ell(25, 24, 25, 23, 'wood3')
    t.ell(25, 24, 25, 23, 'wood5', hole=2)
    # tank
    r = 22
    F = b.cyl(cx, cy, r, z + 1, 36, plank('rust4', 6, 6), None, foot=2)
    for yy in (3, 31):
        for i in range(2 * r):
            u = (i + .5 - r) / r
            dy = int(np.sqrt(max(0, 1 - u * u)) * r) - r
            F.r(i, yy + dy, 1, 2, 'ink4', n=(u, .8, .4), gloss=.4)
    # the name, bent round the barrel
    for word, y0 in (('DUST', 8), ('BOWL', 19)):
        m = textmask(word, bold=True, gap=2)
        for (j, i) in zip(*np.nonzero(m)):
            x = r - m.shape[1] / 2 + i
            u = (x + .5 - r) / r
            dy = int(np.sqrt(max(0, 1 - u * u)) * r) - r
            F.r(int(x), y0 + j + dy, 1, 1, 'sand6', 'gold5', n=(u, .9, 0))
            if j + 1 < m.shape[0] and not m[j + 1, i]:
                F.r(int(x), y0 + j + dy + 1, 1, 1, 'rust2')
    for (x, y) in ((8, 28), (33, 24)):
        F.r(x, y, 2, 6, 'rust2')
    # hat
    b.cone(cx, cy, r + 3, z + 37, 17, seam('teal4', 9, gl=.3))
    g = b.face(cx - 4, cy + 1, 8, z + 52, 12)
    g.r(3, 5, 2, 7, 'ink5')
    g.ell(4, 3, 3, 3, 'red4', 'red5')
    g.ell(3.4, 2.4, 1.2, 1.2, 'red6', 'red6')
    # lamps under the deck pointing at the letters
    for x in (10, 24, 38):
        u = (x - cx) / (r + 3)
        y = cy + np.sqrt(max(0, 1 - u * u)) * (r + 3)
        q = b.face(x - 2, int(y), 5, z - 2, 6)
        q.r(1, 3, 3, 3, 'ink3')
        q.r(1, 1, 3, 2, 'gold5', 'gold6')
    # railing
    for i in range(2 * r + 6):
        u = (i + .5 - r - 3) / (r + 3)
        y = cy + np.sqrt(max(0, 1 - u * u)) * (r + 2)
        q = b.face(cx - r - 3 + i, int(y), 1, z, 5)
        q.r(0, 0, 1, 1, 'wood5', n=(u, .5, .8))
        if i % 5 == 0:
            q.r(0, 1, 1, 4, 'wood3')
    drift(b, 2, D + 1, 18, 4)
    cactus(b, 38, D + 2, 0, 15)
    b.light(24, 46, 'gold4', 90, 1.1)
    b.light(24, 88, 'red4', 60, .8)


@bld('desert_drivein')
def drivein(b, v):
    """The picture is always the same one: two people, a car, a sunset."""
    D, W = b.D, b.W
    # timber behind and at the sides
    q = b.face(0, 8, W, 0, 66)
    for x in range(4, W - 4, 21):
        q.r(x, 0, 4, 66, 'wood3', n=(0, 1, 0))
    t = b.level(0, 8, W, 8, 70)
    t.fill(plank('wood4', 3, 8))
    for x in (6, 40, 78, 116, 148):
        t.r(x, -8, 4, 9, 'wood3')
    # base wall with posters
    f = b.wall(4, 18, W - 8, 0, 16, clap('teal3', 5, 4, 24), foot=1)
    # frame
    F = b.face(0, 18, W, 14, 58)
    F.r(0, 0, W, 58, 'wood2', n=(0, 1, 0))
    F.frame(0, 0, W, 58, 'wood5', 2, n=(0, .8, .5))
    F.frame(3, 3, W - 6, 52, 'ink1', 1)
    x0, y0, w, h = 4, 4, W - 8, 50
    Y, X = np.mgrid[0:h, 0:w]
    # the film, in clean flat shapes
    lay = np.select([Y < 10, Y < 18, Y < 25, Y < 31], [C('purple3'), C('pink3'), C('coral4'), C('gold4')], C('purple1'))
    sun = (X - 98) ** 2 + (Y - 27) ** 2 < 130
    lay = np.where(sun & (Y < 31), C('gold6'), lay)
    lay = np.where(sun & (Y < 31) & (Y % 5 == 4), C('coral4'), lay)
    for (cx, hh, ww) in ((20, 14, 16), (44, 9, 12), (134, 16, 20), (118, 8, 10)):
        lay = np.where((Y < 31) & (Y > 31 - hh) & (np.abs(X - cx) < ww * .5 + (Y - 31 + hh) * .35), C('purple2'), lay)
    road = (Y >= 31) & (np.abs(X - 98 + (Y - 31) * 1.2) < (Y - 30) * 2.2)
    lay = np.where(road, C('purple2'), lay)
    lay = np.where((Y >= 31) & (np.abs(X - 98 + (Y - 31) * 1.2) < (Y - 28) * .12) & (Y % 6 < 4), C('gold5'), lay)
    F.r(x0, y0, w, h, 'ink5')
    b_ = F.b
    r0, c0 = F.row + y0, b_.X + F.x + x0
    from bld_kit import TABLE
    b_.gl[r0:r0 + h, c0:c0 + w] = np.clip(TABLE[lay >> 4, lay & 15] * .92, 0, 255).astype(np.uint8)

    def film(x, y, ww, hh, c_):
        F.r(x0 + x, y0 + y, ww, hh, None, c_)
    # the car, seen from behind, and two heads close together
    film(44, 32, 44, 12, 'red4')
    film(46, 30, 40, 3, 'red5')
    film(50, 24, 32, 7, 'purple1')
    film(48, 29, 36, 1, 'ink8')
    film(46, 36, 5, 3, 'gold6')
    film(81, 36, 5, 3, 'gold6')
    film(56, 38, 20, 3, 'ink7')
    film(48, 44, 7, 4, 'ink0')
    film(77, 44, 7, 4, 'ink0')
    F.ell(x0 + 62, y0 + 21, 4.4, 5, None, 'wood1')
    F.ell(x0 + 69, y0 + 22, 4, 4.6, None, 'gold4')
    film(57, 26, 9, 5, 'navy4')
    film(66, 26, 8, 5, 'coral4')
    # joints of the boards, one missing
    for x in range(19, w, 19):
        F.r(x0 + x, y0, 1, h, 'ink4', keep=True)
    for y in (16, 33):
        F.r(x0, y0 + y, w, 1, 'ink4', keep=True)
    F.r(x0 + 134, y0 + 34, 18, 16, 'wood3')
    F.r(x0 + 134, y0 + 34, 18, 1, 'wood1')
    F.r(x0 + 141, y0 + 34, 3, 16, 'wood2')
    F.line(x0 + 134, y0 + 48, x0 + 150, y0 + 36, 'wood5', t=2)
    # name in bulbs under it
    s = b.face(38, 21, 84, 1, 15)
    s.r(0, 0, 84, 15, 'purple1', n=(0, .95, .2))
    bulbs(s, 0, 0, 84, 15, 4, 'gold')
    from bld_kit import textmask
    neontext(s, (84 - textmask('STARLITE', 5, True, 1, 2).shape[1]) // 2, 5, 'STARLITE', 'pink', bold=True, gap=2)
    for x, c_ in ((10, 'red3'), (22, 'cyan3'), (128, 'coral3'), (140, 'leaf3')):
        poster(b.face(x, 18, 9, 3, 12), 0, 0, 9, 12, 'sand6', c_)
    # props of timber that lean on the front
    for x in (0, W - 6):
        q = b.face(x, 30, 6, 0, 50)
        q.line(2, 49, 3, 0, 'wood2', t=3)
        q.line(1, 49, 2, 0, 'wood5', t=2)
    drift(b, 60, 31, 40, 3)
    b.light(80, 40, 'coral4', 220, 1.5)
    b.light(80, 9, 'gold4', 80, .9)

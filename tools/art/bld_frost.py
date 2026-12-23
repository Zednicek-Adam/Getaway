"""Frosthill: dark timber under a foot of snow, small warm windows."""
import numpy as np

from bld_kit import B, C, block, brick, clap, corr, h2, logs, panel, plain, plank, plaster, seam, slate, snow, st, stripes, tar
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


def snow_ns(b, x, y, w, d, ze, zr, barge='wood2', over=5, side=5, seed=0, th=4, ice=True, trim=None):
    """gable to the south with a thick quilt of snow on it"""
    r = b.gable_ns(x, y, w, d, ze, zr, plank('wood3', seed), over=over, side=side, barge=barge, bt=4)
    H = np.arange(r.h)[:, None]
    last = np.where(r.m, H, -1).max(0)
    if trim:
        for i in range(2, r.w - 2, 5):
            r.r(i, last[i] - 1, 3, 3, trim, n=(0, 1, 0))
    if ice:
        for i in range(3, r.w - 2, 4):
            q = h2(i, seed, 4)
            if q > .35:
                ln = 2 + int(q * 5)
                r.r(i, last[i] + 1, 1, ln, 'ice5', gloss=.7)
                r.r(i, last[i] + ln - 1, 1, 2, 'ice6', gloss=.7)
    s = b.gable_ns(x, y, w, d, ze + th, zr + th, snow(5, seed), over=over - 1, side=side + 1, barge='ice6', bt=th + 1)
    lst = np.where(s.m, np.arange(s.h)[:, None], -1).max(0)
    zt = int(round(zr + th))
    k_ = b.level(x + w // 2 - 3, y, 6, d + over - 1, zt)
    k_.r(1, 0, 4, k_.h, 'ice6', n=(0, 0, 1))
    k_.r(0, 0, 1, k_.h, 'ice4', n=(-.6, 0, .8))
    k_.r(5, 0, 1, k_.h, 'ice4', n=(.6, 0, .8))
    # slates show through down one side
    sx = 7 if seed % 2 else s.w - 23
    top = np.where(s.m, np.arange(s.h)[:, None], 9999).min(0)
    for j, (a, z) in enumerate(((3, 13), (0, 15), (2, 16), (4, 12))):
        for i in range(a, z):
            yy = top[sx + i] + int(d * .45) + j * 4
            s.r(sx + i, yy, 1, 4, 'wood3' if (i + j * 3) % 6 else 'wood2')
            s.r(sx + i, yy + 3, 1, 1, 'wood2')
            if j == 0:
                s.r(sx + i, yy - 1, 1, 1, 'ice4', n=(0, .8, .6))
    # a soft uneven lower edge
    for i in range(0, s.w, 6):
        q = int(h2(i, seed, 9) * 3)
        for j in range(5):
            if i + j < s.w:
                s.r(i + j, lst[i + j] + 1, 1, q, 'ice6' if j < 4 else 'ice5', n=(0, .9, .3))
    return s


def snow_ew(b, x, y, w, d, ze, zr, over=5, side=4, seed=0, th=4, hi=6, eave='wood2'):
    b.gable_ew(x, y, w, d, ze, zr, plank('wood3', seed), over=over, side=side, eave=eave)
    s = b.gable_ew(x, y, w, d, ze + th, zr + th, snow(5, seed), over=over, side=side)
    s.r(0, s.ridge - 1, s.w, 3, 'ice6', n=(0, 0, 1))
    s.r(0, s.ridge + 2, s.w, 1, 'ice4', n=(0, .6, .8))
    # bare shingles where the wind or a warm room got through
    for i in range(1 + s.w // 60):
        q = h2(i, seed, 21)
        bare(s, int(8 + (i + q * .7) * (s.w - 40) / (1 + s.w // 60)), s.ridge + 5 + int(h2(i, seed, 22) * max(2, s.h - s.ridge - 24)), 20 + int(q * 12), seed + i)
    if s.w > 60:
        prints(s, int(s.w * (.55 + .3 * h2(1, seed, 9))), s.ridge + 6, max(8, s.h - s.ridge - 14), seed)
    drip(s, 0, s.h - 3, s.w, seed, 4, hi + 1)
    return s


def bare(s, x, y, w, seed=0, col='wood3'):
    """a melted patch: shingles with a crisp snow edge"""
    rows = [(3, w - 9), (0, w - 2), (2, w), (5, w - 4)]
    for j, (a, z) in enumerate(rows):
        s.r(x + a, y + j * 3, z - a, 3, col)
        s.r(x + a, y + j * 3 + 2, z - a, 1, st(col, -1), n=(0, .8, .5))
        for i in range(x + a + 3 + (j % 2) * 3, x + z - 1, 6):
            s.r(i, y + j * 3, 1, 3, st(col, -1))
        s.r(x + a - 1, y + j * 3, 1, 3, 'ice4', n=(.6, 0, .8))
    a, z = rows[0]
    s.r(x + a, y - 1, z - a, 1, 'ice4', n=(0, .8, .6))


def prints(s, x, y, h, seed=0):
    """a cat went this way"""
    for j in range(0, h, 5):
        dx = int(np.sin(j / 7 + seed) * 5)
        s.r(x + dx + (j % 2) * 3, y + j, 2, 1, 'ice3', n=(0, -.4, .9))
        s.r(x + dx + (j % 2) * 3, y + j + 1, 2, 1, 'ice4')


def snowtop(b, x, y, w, d, z, seed=0):
    """snow lying on something flat"""
    t = b.level(x, y, w, d, z)
    t.fill(snow(5, seed))
    t.r(0, d - 1, w, 1, 'ice6', n=(0, .6, .7))
    f = b.face(x, y + d, w, z - 2, 2)
    f.r(0, 0, w, 2, 'ice5')
    return t


def snowchim(b, x, y, z0, h, w=9, d=7, smoke=True):
    f = chimney(b, x, y, z0, h, w, d, block('stone3', 4, 5, 4), pots=0)
    t = b.level(x - 1, y - 1, w + 2, d + 2, z0 + h + 2)
    t.r(0, 0, w + 2, d + 2, 'ice6')
    t.r(3, 2, w - 4, d - 3, 'ink1', 'gold1')
    b.face(x - 1, y + d + 1, w + 2, z0 + h, 2).r(0, 0, w + 2, 2, 'ice5')


def heart(f, x, y, col='red4'):
    f.art(x, y, ['##.##', '#####', '.###.', '..#..'], {'#': col})


def woodpile(f, x, w, n=3):
    for j in range(n):
        for i in range(x + (j % 2) * 2, x + w - 3, 4):
            y = f.h - 4 - j * 4
            f.r(i, y, 4, 4, 'wood3')
            f.r(i + 1, y + 1, 2, 2, 'wood5')
    f.r(x - 1, f.h - n * 4 - 2, w + 1, 2, 'ice6', n=(0, .4, .9))


def skis(f, x, y, cols=('red4', 'cyan4'), h=22):
    for i, q in enumerate(cols):
        f.r(x + i * 5, y, 2, h, q, n=(0, 1, .1))
        f.r(x + i * 5 + 1, y - 2, 2, 3, q)
        f.r(x + i * 5, y + h // 2, 2, 3, 'ink2')


@bld('frost_chalet_a', 3)
def chalet_a(b, v):
    wd = ['wood3', 'wood2', 'red3'][v]
    f = b.gable_wall(0, b.D, b.W, 0, 22, 44, clap(wd, v, 5))
    H = 44
    f.fill(block('stone4', v, 9, 5), 1, H - 11, 62, 11)
    f.r(1, H - 12, 62, 1, 'wood5', n=(0, .5, .8))
    sh = ['red3', 'teal3', 'leaf3'][v]
    dx = [26, 7, 43][v]
    door(f, dx, 12, 20, ['teal3', 'red3', 'navy4'][v], 'wood5', style='round')
    for i, wx in enumerate([(7, 45), (28, 46), (7, 25)][v]):
        win(f, wx, H - 20, 12, 11, ['wk', 'cw', 'pl'][v][i], 'sand6', shut=None, box='red4' if i == 0 else None)
    # balcony across the gable
    win(f, 19, 11, 10, 12, 'wal'[v], 'sand6', mul='two', sill=False)
    win(f, 35, 11, 10, 12, 'cw.'[v], 'sand6', mul='two', sill=False)
    f.r(13, 11, 5, 12, sh)
    f.r(46, 11, 5, 12, sh)
    f.r(5, 23, 54, 2, 'wood4', n=UP_)
    f.r(5, 25, 54, 1, 'wood1')
    f.shade(6, 26, 52, 2, -1)
    f.r(5, 15, 54, 2, 'wood5', n=(0, .5, .8))
    for i in range(5, 58, 5):
        f.r(i, 17, 3, 6, 'wood4', n=(0, 1, 0))
        f.r(i + 3, 17, 2, 6, 'wood1')
    f.r(5, 14, 54, 1, 'ice6', n=(0, 0, 1))
    if v != 2:
        heart(f, 30, 18)
    snow_ns(b, 0, 0, b.W, b.D, 22, 44, seed=v, trim='sand5' if v == 2 else None)
    snowchim(b, [42, 14, 44][v], 20, 34, 20)
    if v == 1:
        woodpile(f, 47, 14, 2)
    walllamp(f, dx + (17 if v == 1 else -5), H - 17, rad=60)


@bld('frost_chalet_b', 2)
def chalet_b(b, v):
    H, ze = 49, 25
    f = b.gable_wall(0, b.D, b.W, 0, ze, H, clap(['wood2', 'wood4'][v], 5, 5))
    f.fill(plaster('sand6', 2), 1, H - 22, b.W - 2, 22)
    f.fill(block('stone4', 2, 9, 5), 1, H - 6, b.W - 2, 6)
    f.r(1, H - 23, b.W - 2, 2, 'wood5', n=(0, .5, .8))
    f.r(1, H - 21, b.W - 2, 1, 'wood1')
    sh = ['red3', 'navy4'][v]
    door(f, 34, 13, 20, ['red3', 'teal3'][v], 'wood3', style='round')
    win(f, 11, H - 19, 13, 12, 'wp'[v], 'wood3', shut=sh, box='red4')
    win(f, 57, H - 19, 13, 12, 'cl'[v], 'wood3', shut=sh, box='pink4')
    # upstairs
    win(f, 22, 14, 11, 12, 'aw'[v], 'sand6', shut=sh, sill=True)
    win(f, 48, 14, 11, 12, 'kc'[v], 'sand6', shut=sh, sill=True)
    f.ell(40.5, 12, 5, 5, 'sand6')
    f.ell(40.5, 12, 3.6, 3.6, 'navy1', 'gold4', gloss=.8)
    f.r(40, 8, 1, 8, 'sand6')
    f.r(36, 11, 9, 1, 'sand6')
    snow_ns(b, 0, 0, b.W, b.D, ze, H, seed=4 + v, trim='sand6', barge='wood4')
    # carved deer on the point
    g = b.face(33, b.D + 4, 15, H - 1, 11)
    g.art(1, 0, ['#...#', '.#.#.', '.###.', '..###', '..###', '...##'], {'#': 'wood4'})
    snowchim(b, [58, 12][v], 18, 36, 18, 10)
    walllamp(f, 31, H - 16)
    walllamp(f, 50, H - 16, light=False)
    b.light(40, 14, 'gold4', 80, 1)


@bld('frost_chalet_c', 2)
def cabin(b, v):
    ze = 21
    f = b.wall(0, b.D, b.W, 0, ze, logs(['wood3', 'wood4'][v], 3, 7))
    for q in (0, b.W - 6):
        for j in range(0, ze, 7):
            f.ell(q + 3, j + 3.5, 3, 3, 'wood5')
            f.ell(q + 3, j + 3.5, 1.2, 1.2, 'wood3')
    dx = [9, 28][v]
    door(f, dx, 11, 18, ['leaf3', 'red3'][v], 'wood2', style='plank')
    win(f, 27 if v == 0 else 9, 5, 13, 11, 'wl'[v], 'red3' if v == 0 else 'sand6')
    snow_ew(b, 0, 0, b.W, b.D, ze, 34, seed=7 + v)
    # antlers over the door
    a = b.face(dx - 1, b.D + 5, 14, ze - 3, 8)
    a.art(1, 0, ['#.#....#.#', '#.#....#.#', '.##.##.##.', '..######..', '....##....'], {'#': 'sand5'})
    snowchim(b, 34 if v == 0 else 6, 12, 26, 22, 9)
    if v == 0:
        woodpile(f, 38, 9, 3)
    b.light(dx + 6, 14, 'gold4', 55, .9)


@bld('frost_chalet_d', 2)
def chalet_d(b, v):
    H, ze = 46, 24
    for i in range(2):
        x = i * 48
        wd = [('wood3', 'red3'), ('teal3', 'wood3')][v][i]
        f = b.gable_wall(x, b.D, 48, 0, ze, H, clap(wd, i + v, 5))
        f.fill(block('stone4', i, 9, 5), 1, H - 9, 46, 9)
        dx = 30 if i == 0 else 6
        door(f, dx, 12, 20, ['gold2', 'teal3'][i ^ v], 'sand6', style='round')
        win(f, 8 if i == 0 else 27, H - 21, 13, 12, ['wc', 'pk'][v][i], 'sand6', box='red4')
        win(f, 18, 10, 12, 11, ['aw', '.h'][v][i], 'sand6', mul='two')
        snow_ns(b, x, 0, 48, b.D, ze, H, seed=10 + i + v * 3, side=1 if 0 else 2, trim='sand5' if i == 1 else None)
        walllamp(f, dx - 4 if i == 0 else dx + 16, H - 17, rad=60)
    F = b.face(0, b.D, b.W, 0, H)
    skis(F, 45, H - 25, ('red4', 'cyan4', 'gold4')[:2], 23)
    f = b.face(40, b.D + 3, 18, 0, 4)
    f.r(0, 0, 18, 3, 'ice6', n=(0, .5, .8))
    f.r(1, 2, 16, 2, 'ice5')
    snowchim(b, 43, 12, 26, 26, 11, 8)


def redcross(f, cx, cy, r=11):
    f.ell(cx, cy, r + 2, r + 2, 'red2')
    f.ell(cx, cy, r, r, 'ice6', 'sand1', n=(0, 1, .1))
    a = int(r * .36)
    k = int(r * .72)
    f.r(cx - a, cy - k, 2 * a, 2 * k, 'red4', 'red4')
    f.r(cx - k, cy - a, 2 * k, 2 * a, 'red4', 'red4')


@bld('frost_lodge')
def lodge(b, v):
    ze = 32
    f = b.wall(0, b.D - 8, b.W, 0, ze, clap('wood3', 8, 5))
    f.fill(block('stone4', 5, 12, 6), 0, ze - 8, b.W, 8)
    f.r(0, ze - 9, b.W, 1, 'wood5', n=(0, .5, .8))
    for side in (0, 1):
        for i in range(3):
            x = (6 + i * 14) if side == 0 else (98 + i * 14)
            win(f, x, 3, 11, 9, ['wca', 'w.p'][side][i], 'sand6', mul='two')
            win(f, x, 16, 11, 11, ['pwl', 'awc'][side][i], 'sand6', box='red4' if i == 1 else None)
    r = snow_ew(b, 0, 0, b.W, b.D - 8, ze, 50, seed=21, side=3)
    for x in (24, 120):
        d = b.dormer(r, x, 74, 17, 40, 7, 6, clap('wood3', 2, 5), snow(6, 2), barge='ice6')
        win(d, 3, 4, 11, 8, 'wa'[x > 60], 'sand6', mul='two', sill=False)
    # central gable
    x0, w = 44, 56
    H = 66
    g = b.gable_wall(x0, b.D, w, 0, 38, H, clap('red3', 5, 5))
    g.fill(block('stone4', 7, 12, 6), 1, H - 24, w - 2, 24)
    redcross(g, 28, 21, 12)
    g.r(1, H - 26, w - 2, 2, 'sand6', n=(0, .5, .8))
    # way in, wide enough for a stretcher
    g.r(12, H - 21, 32, 21, 'sand6')
    for q in (14, 29):
        g.r(q, H - 19, 13, 19, 'gold4', e=.9)
        g.r(q, H - 19, 13, 5, 'gold3', e=.8)
        g.r(q, H - 3, 13, 3, 'stone4', e=.7)
    guest(g, 19, H - 1, 'sand6', 'wood1', hat='sand6')
    g.r(18, H - 4, 6, 1, 'red4', e=1)
    g.r(27, H - 19, 2, 19, 'red3')
    snow_ns(b, x0, 40, w, b.D - 40, 38, H, seed=31, barge='wood4', trim='sand6')
    # porch lamp and red beacon
    for q in (49, 95):
        walllamp(b.face(q - 3, b.D, 7, 0, 24), 3, 7, light=False)
    p = b.face(x0 + 24, b.D + 4, 8, H + 2, 8)
    p.r(1, 3, 6, 5, 'red4', 'red5', own=True)
    p.r(2, 3, 2, 3, 'red6', 'red6', own=True)
    p.r(0, 7, 8, 2, 'ink3')
    snowchim(b, 8, 24, 44, 22, 11, 8)
    snowchim(b, 124, 24, 44, 22, 11, 8)
    b.light(72, 16, 'gold4', 100, 1.2)
    b.light(72, 44, 'red4', 80, .7)
    b.light(20, 14, 'gold4', 60, .7)
    b.light(124, 14, 'gold4', 60, .7)


@bld('frost_hotel')
def hotel(b, v):
    ze = 48
    f = b.wall(0, b.D, b.W, 0, ze, plaster('sand5', 6))
    f.fill(clap('wood3', 3, 5), 0, 0, b.W, 13)
    f.fill(block('stone4', 3, 12, 6), 0, ze - 8, b.W, 8)
    f.r(0, 13, b.W, 2, 'wood5', n=(0, .5, .8))
    rows = ['wc.waw.c', '.wpaw,wt']
    for j, row in enumerate(rows):
        for i, s in enumerate(row):
            x = 5 + i * 13 + (0 if i < 4 else 2)
            win(f, x, 3 + j * 15 - (j == 0), 9, 10, s, 'sand6', mul='two', box='red4' if j == 1 and i % 3 == 0 else None)
    # entrance under a snowy canopy
    door(f, 48, 16, 17, 'red3', 'gold3', style='double')
    for x in (6, 24, 74, 92):
        win(f, x, ze - 17, 14, 11, {6: 'q', 24: 'w', 74: 'l', 92: 'f'}[x], 'sand6', mul='two')
    c_ = b.face(42, b.D + 7, 28, 17, 5)
    b.level(42, b.D, 28, 7, 22).r(0, 0, 28, 7, 'ice6')
    c_.r(0, 0, 28, 5, 'red3')
    c_.r(0, 0, 28, 2, 'ice6', n=(0, .5, .8))
    for q in (43, 67):
        b.face(q, b.D + 7, 2, 0, 17).r(0, 0, 2, 17, 'gold3')
    r = snow_ew(b, 0, 0, b.W, b.D, ze, 70, seed=41)
    for i, x in enumerate((18, 94)):
        d = b.dormer(r, x, 74, 18, 51, 8, 7, clap('wood3', i, 5), snow(6, i), barge='ice6')
        win(d, 4, 5, 10, 10, 'wc'[i], 'sand6', mul='two', sill=False)
    # clock gable
    d = b.dormer(r, 56, b.D + 3, 34, ze - 1, 14, 17, clap('wood2', 6, 5), snow(6, 7), barge='ice6', side=4)
    clock(d, 17, 17, 8, 9, 0, glow='ice5')
    d.r(2, 27, 30, 5, 'red3') if 0 else None
    s = b.face(30, b.D + 5, 52, ze - 5, 11)
    s.r(0, 0, 52, 11, 'wood1')
    s.frame(0, 0, 52, 11, 'gold2')
    neontext(s, 7, 2, 'HOTEL', 'ice', bold=True, gap=2)
    snowchim(b, 32, 22, 60, 18, 10, 8)
    snowchim(b, 72, 22, 60, 18, 10, 8)
    b.light(56, 12, 'gold4', 80, 1.1)
    b.light(18, 14, 'gold4', 60, .7)
    b.light(96, 14, 'gold4', 60, .7)
    b.light(56, 44, 'ice5', 80, .7)


@bld('frost_shop_a', 2)
def skishop(b, v):
    ze = 25
    f = b.wall(0, b.D, b.W, 0, ze, clap(['navy4', 'red3'][v], 2, 5))
    X, Y, W, Hh = shopfront(f, 2, 3, 40, 22, 'sand6', 'gold4', plinth=4)
    for i, c_ in enumerate(('red4', 'cyan4', 'gold5', 'leaf4', 'pink4')):
        f.r(X + 2 + i * 3, Y + 2, 2, 12, c_, e=1)
        f.r(X + 2 + i * 3, Y + 1, 2, 1, st(c_, 1), e=1)
    f.r(X + 19, Y + 4, 7, 8, 'red4', e=.9)
    f.r(X + 17, Y + 5, 2, 6, 'red3', e=.9)
    f.r(X + 26, Y + 5, 2, 6, 'red3', e=.9)
    f.r(X + 21, Y + 1, 3, 3, 'skin4', e=.9)
    f.r(X + 20, Y - 0, 5, 2, 'cyan4', e=.9)
    f.r(X + 31, Y + 6, 4, 8, 'purple4', e=.9)
    shopbars(f, X, Y, W, Hh, 2, 'sand6')
    door(f, 47, 12, 19, 'gold2', 'sand6', style='glass')
    snow_ew(b, 0, 0, b.W, b.D, ze, 36, seed=51)
    # crossed skis as tall as the shop
    s = b.face(11, b.D + 6, 42, ze - 2, 32)
    for t_, a, c_ in ((0, 1, 'red4'), (1, -1, 'cyan4')):
        x0, x1 = (4, 36) if a > 0 else (36, 4)
        s.line(x0, 30, x1, 4, 'ink2', t=5)
        s.line(x0, 29, x1, 3, c_, t=4, n=(0, .9, .4))
        s.line(x0, 29, x1, 3, st(c_, 1), t=1, n=(0, .5, .8))
        s.r(x1 + (1 if a > 0 else -1), 0, 4, 4, c_)
    s.r(5, 13, 32, 10, 'wood1')
    s.frame(5, 13, 32, 10, 'sand5')
    s.ctext(21, 15, 'SKI', 'sand6', 'ice5', bold=True, gap=3)
    b.light(20, 14, 'gold4', 80, 1)
    b.light(32, 32, 'ice4', 70, .6)


@bld('frost_shop_b')
def cocoa(b, v):
    H = 30
    f = b.wall(0, b.D, b.W, 0, H, clap('wood2', 5, 5))
    X, Y, W, Hh = shopfront(f, 2, 8, 38, 22, 'red3', 'gold4', plinth=4)
    f.r(X, Y + 11, W, 5, 'wood3', e=.8)
    pendant(f, X + 7, Y)
    pendant(f, X + 26, Y)
    guest(f, X + 5, Y + 12, 'teal4', 'gold3')
    guest(f, X + 24, Y + 12, 'red4', 'wood1')
    for q in (12, 19):
        f.r(X + q, Y + 8, 4, 3, 'sand6', e=1)
        f.r(X + q + 1, Y + 7, 2, 1, 'wood3', e=1)
    shopbars(f, X, Y, W, Hh, 2, 'red3')
    door(f, 46, 12, 19, 'red3', 'sand6', style='round')
    f.r(0, 0, b.W, 9, 'wood1')
    f.ctext(24, 1, 'COCOA', 'sand6', 'gold4', bold=True)
    t = snowtop(b, 0, 0, b.W, b.D, H + 2, 3)
    drip(f, 0, -2, b.W, 9, 3, 3, ice=False)
    f.r(3, 1, 43, 9, 'wood1')
    f.frame(3, 1, 43, 9, 'wood3')
    f.ctext(24, 2, 'COCOA', 'sand6', 'gold4', bold=True)
    # the mug
    cx, cy = 33, 26
    m = b.cyl(cx, cy, 16, H + 2, 21, stripes(['red4'], 6), None, foot=0)
    F = b.face(cx - 16, cy + 16, 32, H + 2, 21)
    for i in range(32):
        dy = int(np.sqrt(max(0, 1 - ((i + .5 - 16) / 16) ** 2)) * 16) - 16
        n = ((i - 15.5) / 16, .7, 0)
        F.r(i, 12 + dy, 1, 4, 'sand6', n=n)
        if i % 6 < 3:
            F.r(i, 13 + dy, 1, 2, 'red3', n=n)
        F.r(i, 19 + dy, 1, 2, 'red3', n=n)
    F.r(3, 2, 3, 6, 'red5', n=(-.5, .8, 0))
    t = b.level(cx - 16, cy - 16, 32, 32, H + 23)
    t.ell(16, 16, 16, 16, 'red5')
    t.ell(16, 16, 14, 14, 'wood1')
    t.ell(16, 16.5, 13, 12.6, 'wood3', 'gold1')
    t.ell(13, 12, 6, 4, 'wood4', 'gold2')
    for (mx, my) in ((8, 14), (17, 9), (17, 19)):
        t.r(mx, my, 7, 5, 'ice6', 'gold2')
        t.r(mx, my + 5, 7, 2, 'ice5', 'gold1')
    # handle
    h = b.face(cx + 14, cy + 4, 14, H + 6, 16)
    h.ell(3, 8, 8, 8, 'red4', hole=4, n=(.3, .9, .2))
    m2 = b.face(cx - 16, cy + 16, 32, H + 2, 21)
    # neon steam
    s = b.face(cx - 14, cy, 30, H + 28, 22)
    sm = linemask(30, 22, [[(5, 20), (3, 15), (7, 10), (5, 4)], [(14, 21), (12, 15), (16, 9), (14, 1)], [(23, 20), (21, 15), (25, 10), (23, 4)]], 2)
    neon(s, sm, 0, 0, 'ice', hal=False)
    b.light(20, 14, 'gold4', 85, 1.1)
    b.light(33, 44, 'gold3', 70, .7)


@bld('frost_church')
def church(b, v):
    ze, zr = 26, 48
    wm = clap('ice5', 4, 5, 40)
    f = b.gable_wall(0, b.D - 6, b.W, 0, ze, zr, wm)
    H = zr
    f.fill(block('stone3', 3, 10, 5), 1, H - 5, b.W - 2, 5)
    win(f, 5, H - 24, 9, 17, 'w', 'wood3', arch=1, mul='rail')
    win(f, 50, H - 24, 9, 17, 'w', 'wood3', arch=1, mul='rail')
    snow_ns(b, 0, 0, b.W, b.D - 6, ze, zr, seed=61, barge='wood3')
    # tower and needle
    T = 28
    x0 = 18
    f, _ = b.box(x0, b.D - T, T, T, 0, 54, wm, plain('ice4'))
    f.fill(block('stone3', 6, 10, 5), 0, 49, T, 5)
    f.r(0, 0, 2, 54, 'wood3')
    f.r(T - 2, 0, 2, 54, 'wood3')
    f.r(-1, 23, T + 2, 2, 'wood3', n=(0, .5, .8))
    f.r(-1, 21, T + 2, 2, 'ice6', n=(0, .4, .9))
    f.put(np.array([[(j >= 5) or ((i - 4.5) / 5) ** 2 + ((j - 5) / 5) ** 2 <= 1 for i in range(10)] for j in range(15)]), 9, 5, 'ink1', 'gold1')
    f.ell(14, 13, 3.4, 4, 'gold4', gloss=.5)
    f.r(10, 16, 8, 2, 'gold5', gloss=.5)
    door(f, 8, 12, 20, 'red3', 'wood3', style='double')
    f.ell(14, 29, 3.4, 3.4, 'wood3')
    f.ell(14, 29, 2.4, 2.4, 'navy1', 'gold5', gloss=.8)
    b.hip(x0, b.D - T, T, T, 54, 108, slate('teal3', 5, 6, 7), over=3, cap='ice6')
    # snow caught on the lower edge of the spire
    e = b.face(x0 - 3, b.D + 3, T + 6, 52, 8)
    drip(e, 0, 0, T + 6, 3, 4, 7)
    g = b.face(x0 + T // 2 - 3, b.D - T // 2, 7, 107, 13)
    g.r(3, 0, 1, 13, 'gold4')
    g.r(1, 3, 5, 1, 'gold4')
    walllamp(f, 4, 38, rad=60)
    walllamp(f, 24, 38, light=False)
    b.light(32, 30, 'gold4', 70, .7)


@bld('frost_station')
def station(b, v):
    H = 46
    f, dk = b.box(0, 0, b.W, b.D, 0, H - 6, panel('concrete4', 3, 24, 12), tar('ink4'), par=0)
    # open front, wheel inside
    f.r(6, 7, 84, 33, 'ink2')
    f.r(8, 9, 80, 31, 'gold3', e=.55)
    f.r(8, 9, 80, 8, 'gold2', e=.5)
    f.r(8, 35, 80, 5, 'concrete3', e=.7)
    for x in range(16, 88, 12):
        f.r(x, 9, 1, 26, 'gold2', e=.6)
    f.ell(48, 21, 13, 11, 'rust4', e=.9)
    f.ell(48, 21, 10, 8, 'gold2', e=.6)
    for a in range(6):
        t_ = a * np.pi / 3 + .3
        f.line(48, 21, 48 + np.cos(t_) * 11, 21 + np.sin(t_) * 9, 'rust4', t=2, e=.9)
    f.ell(48, 21, 3, 3, 'ink7', e=.9)
    guest(f, 14, 38, 'red4', 'wood1', hat='red4')
    f.r(74, 24, 10, 12, 'teal4', e=.8)
    f.pts([(76, 26), (79, 26), (82, 26)], 'gold6', e=1)
    f.r(75, 29, 8, 3, 'cyan5', e=1)
    for x in (4, 88):
        c_ = b.face(x, b.D + 1, 5, 0, 40)
        c_.fill(plain('concrete5'))
        c_.r(0, 0, 1, 40, 'concrete6', n=(-.6, .8, 0))
        for j in range(30, 40, 4):
            c_.poly([(0, j + 4), (0, j + 2), (5, j - 1), (5, j + 1)], 'gold4')
    r = snow_ew(b, 0, 0, b.W, b.D, H - 6, 50, seed=71, th=4)
    # mast, cables, cabin
    for x in (30, 66):
        m = b.face(x, 30, 4, 50, 20)
        m.r(0, 0, 4, 20, 'rust3')
        m.r(0, 0, 1, 20, 'rust4')
        for j in range(2, 20, 5):
            m.r(-1, j, 6, 1, 'rust2')
    m = b.face(26, 30, 48, 68, 4)
    m.r(0, 0, 48, 3, 'rust4', n=(0, .5, .8))
    F = b.face(0, b.D + 10, b.W, 0, 80)
    q = b.face(-12, b.D + 8, 120, 46, 28)
    q.line(0, 4, 119, 16, 'ink6', t=1)
    q.line(0, 7, 119, 19, 'ink5', t=1)
    for x in (32, 68):
        b.face(x - 2, b.D + 3, 5, 57 - (x > 50) * 4, 6).ell(2.5, 3, 2.8, 2.8, 'gold3')
    c_ = b.face(50, b.D + 9, 30, 15, 44)
    c_.r(13, 0, 3, 17, 'ink4')
    c_.r(8, 1, 13, 3, 'ink5')
    c_.r(1, 16, 28, 24, 'red4', n=(0, 1, .1))
    c_.r(2, 14, 26, 3, 'red3', n=(0, .5, .8))
    c_.r(1, 13, 28, 3, 'ice6', n=(0, .3, 1))
    c_.r(0, 18, 1, 20, 'red3')
    c_.r(29, 18, 1, 20, 'red3')
    c_.r(3, 19, 24, 10, 'navy1', 'gold4', gloss=.8)
    c_.r(3, 25, 24, 4, None, 'gold3')
    c_.r(10, 19, 1, 10, 'red4')
    c_.r(19, 19, 1, 10, 'red4')
    guest(c_, 13, 29, 'navy4', 'gold3')
    c_.r(1, 32, 28, 3, 'sand6')
    c_.ctext(15, 34 - 3, '7', 'red3', font=3) if 0 else None
    c_.r(2, 40, 26, 2, 'ink3')
    b.light(48, 20, 'gold4', 100, 1.1)
    b.light(65, 24, 'gold4', 60, .8)


@bld('frost_observatory')
def observatory(b, v):
    cx, cy = b.W / 2, b.D / 2 + 4
    # wings and terrace
    f, _ = b.box(4, 40, b.W - 8, b.D - 48, 0, 15, block('stone4', 3, 12, 7), plain('ice5'))
    snowtop(b, 4, 40, b.W - 8, b.D - 48, 17, 2)
    R = 45
    d = b.cyl(cx, cy, R, 0, 28, block('stone4', 8, 13, 7), None, foot=2)
    F = b.face(cx - R, cy + R, 2 * R, 0, 28)
    for i in range(2 * R):
        q = (i + .5 - R) / R
        dy = int(np.sqrt(max(0, 1 - q * q)) * R) - R
        n = (q, np.sqrt(1 - q * q), .4)
        F.r(i, dy, 1, 3, 'ice6', n=n)
        F.r(i, dy + 3, 1, 1, 'stone2')
        F.r(i, dy + 22, 1, 1, 'stone5', n=n)
    for x, s in ((8, 'w'), (24, 'a'), (58, 'p'), (74, 'w')):
        q = (x + 5 - R) / R
        dy = int(np.sqrt(max(0, 1 - q * q)) * R) - R
        win(F, x, 7 + dy, 9 if 10 < x < 70 else 7, 13, s, 'sand6', arch=1, mul='sash')
    door(F, 38, 14, 20, 'navy3', 'sand6', style='double')
    f2 = b.face(cx - 12, cy + R + 3, 24, 20, 4)
    f2.r(0, 0, 24, 4, 'ice6', n=(0, .5, .8))
    f2.r(0, 3, 24, 1, 'navy3')
    # dome
    def shell(u, w):
        code, a, bb, g = panel('ink7', 5, 13, 11, .3)(u, w)
        return code, a, bb, g * 0 + .45
    D = b.dome(cx, cy, R - 1, 28, 31, shell)
    top = D.row
    # snow slipping off the crown
    Y, X = np.mgrid[0:D.h, 0:D.w]
    apex = b.Y + int(cy) - 59 - D.row
    edge = apex + 14 + (np.sin(X / 5.0) * 3 + np.sin(X / 2.3) * 1.5) + ((X - 44) / 44.0) ** 2 * 30
    m = D.m & (Y < edge)
    D.put(m, 0, 0, 'ice6', keep=True)
    D.put(m & (Y > edge - 2), 0, 0, 'ice5', keep=True)
    # the slit, light spilling out, telescope looking at the sky
    S = b.face(cx - 10, cy + 20, 20, 0, 1)
    sl = Face(b, cx - 9, D.row + max(0, apex), 18, 54, 'k', 60)
    sl.r(-3, 2, 3, 50, 'ink8', n=(-.5, .5, .7), gloss=.4)
    sl.r(18, 2, 3, 50, 'ink8', n=(.5, .5, .7), gloss=.4)
    sl.r(-3, 50, 24, 3, 'ink8', n=(0, 1, .3), gloss=.4)
    sl.r(0, 2, 18, 48, 'ink1', 'navy2')
    sl.r(0, 30, 18, 20, 'ink2', 'navy3')
    sl.r(2, 42, 14, 8, 'ink2', 'gold2')
    # tube
    T = b.face(cx - 14, cy + 26, 50, 28, 66)
    T.poly([(10, 62), (20, 66), (41, 20), (29, 14)], 'ink2')
    T.poly([(12, 61), (19, 64), (39, 20), (30, 15)], 'ink8', n=(-.2, .8, .6), gloss=.4)
    T.poly([(12, 61), (15, 62), (33, 17), (30, 15)], 'ink9', n=(-.6, .5, .6), gloss=.4)
    T.poly([(15, 53), (23, 56), (25, 51), (17, 48)], 'gold3', n=(0, .8, .6), gloss=.5)
    T.poly([(25, 30), (34, 34), (36, 29), (27, 25)], 'gold3', n=(0, .8, .6), gloss=.5)
    T.ell(35.5, 16, 7.5, 4.6, 'gold3', n=(0, .2, 1))
    T.ell(35.5, 15.6, 5.8, 3.2, 'navy2', 'ice4', gloss=.9)
    T.ell(34, 15, 2.4, 1.2, 'ice5', 'ice6', gloss=.9)
    b.light(cx, 12, 'gold4', 75, 1)
    b.light(cx - 34, 12, 'gold4', 55, .6)
    b.light(cx + 34, 12, 'gold4', 55, .6)
    b.light(cx, 60, 'ice4', 90, .6)


def icebear(b, x, y, z):
    """the sculptor's best work, standing on the roof edge"""
    f = b.face(x, y, 34, z, 38)
    n = (0, .85, .5)
    for (cx, cy, rx, ry, c_) in ((17, 25, 12, 12, 'ice3'), (17, 25, 11, 11, 'ice5'), (17, 11, 9, 8, 'ice3'), (17, 11, 8, 7, 'ice5'), (10, 5, 3, 3, 'ice4'),
                                 (24, 5, 3, 3, 'ice4'), (6, 19, 4, 7, 'ice4'), (28, 17, 4, 7, 'ice4'), (10, 35, 5, 3.4, 'ice4'), (24, 35, 5, 3.4, 'ice4')):
        f.ell(cx, cy, rx, ry, 'ice2' if c_ == 'ice3' else c_, None, n=((cx - 17) * .03, .85, .5), gloss=.7)
    f.ell(17, 26, 7, 8, 'ice6', None, n=n, gloss=.8)
    f.ell(17, 13.5, 4.5, 3.2, 'ice6', None, n=n, gloss=.8)
    f.r(15, 11, 4, 2, 'ink2')
    f.r(12, 8, 2, 2, 'ink2')
    f.r(20, 8, 2, 2, 'ink2')
    f.r(16, 13, 2, 3, 'ice1')
    f.line(10, 22, 13, 17, 'ice6', gloss=.8)
    f.line(24, 28, 27, 23, 'ice6', gloss=.8)


@bld('frost_icehouse')
def icehouse(b, v):
    H = 30

    def ice(u, w):
        code, a, bb, g = block('ice4', 3, 16, 9, .5)(u, w)
        return code, a, bb, g * 0 + .7
    f, dk = b.box(0, 0, b.W, b.D, 0, H, ice, plain('ice5'))
    # light trapped in the walls
    U, V = np.meshgrid(np.arange(b.W), np.arange(H))
    q = h2(U // 16, V // 9, 5)
    f.put(q < .35, 0, 0, None, 'cyan1')
    f.put(q > .75, 0, 0, None, 'navy2')
    t = snowtop(b, 0, 0, b.W, b.D, H + 2, 8)
    drip(f, 0, -2, b.W, 13, 3, 6)
    # big door of the hall
    f.r(27, 8, 30, 22, 'wood2')
    f.r(29, 10, 26, 20, 'cyan4', e=.6)
    f.r(29, 25, 26, 5, 'ice4', e=.6)
    f.r(33, 14, 7, 12, 'ice5', e=.8)
    f.r(34, 12, 4, 3, 'ice6', e=.9)
    guest(f, 46, 27, 'red4', 'sand4', hat='red4')
    f.r(52, 17, 1, 8, 'ink7', e=.9)
    win(f, 7, 9, 13, 13, 'w', 'wood3')
    f.r(63, 8, 12, 9, 'wood2')
    f.r(63, 8, 12, 1, 'ice6')
    f.text(65, 10, 'ICE', 'ice6', 'ice5', font=3)
    # clear blocks waiting outside
    for (x, y, w, h, z) in ((60, b.D + 4, 10, 9, 0), (70, b.D + 4, 9, 8, 0), (63, b.D + 3, 11, 8, 9)):
        c_, tt = b.box(x, y - 7, w, 7, z, h, plain('ice4', .8), plain('ice6', .8))
        c_.r(1, 1, 2, h - 2, 'ice5', 'cyan1', gloss=.8)
        c_.r(w - 3, 2, 1, h - 4, 'ice6', gloss=.8)
    icebear(b, 4, 44, H + 2)
    # ice saw blade sign
    s = b.face(48, 40, 26, H + 2, 26)
    s.r(12, 18, 2, 8, 'wood2')
    gear(s, 13, 10, 9, 'ink7', 'ice5')
    b.light(42, 14, 'cyan5', 90, 1)
    b.light(14, 14, 'gold4', 55, .8)
    b.light(20, 44, 'ice4', 60, .5)


@bld('frost_police')
def fpolice(b, v):
    from bld_old import policelamp
    H, ze = 40, 32
    f = b.wall(0, b.D, b.W, 0, ze, logs('wood3', 5, 7))
    f.fill(block('stone4', 3, 12, 6), 0, ze - 8, b.W, 8)
    win(f, 7, 6, 14, 12, 'b', 'sand6', mul='two')
    win(f, 75, 6, 14, 12, 'p', 'sand6', mul='two')
    r = snow_ew(b, 0, 0, b.W, b.D, ze, 47, seed=81)
    g = b.gable_wall(27, b.D + 2, 42, 0, 27, 42, clap('navy3', 4, 5))
    g.fill(block('stone4', 3, 12, 6), 1, 36, 40, 6)
    door(g, 14, 14, 19, 'navy4', 'sand6', style='double')
    g.r(4, 14, 34, 8, 'navy2')
    g.ctext(21, 15, 'POLICE', 'ice6', 'navy6', font=3, gap=1)
    snow_ns(b, 27, b.D - 22, 42, 24, 27, 42, seed=82, barge='wood4')
    policelamp(b, 23, b.D + 4, 13)
    policelamp(b, 73, b.D + 4, 13)
    snowchim(b, 12, 18, 40, 18)
    aerial(b, 78, 26, 44, 18, 'ink7')
    b.light(23, 18, 'navy5', 80, 1.2)
    b.light(73, 18, 'navy5', 80, 1.2)
    b.light(48, 14, 'gold4', 50, .6)

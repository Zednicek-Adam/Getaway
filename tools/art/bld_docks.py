"""The Docks: corrugated steel, tarred brick, portholes, rust and rope."""
import numpy as np

from bld_kit import B, C, RID, block, brick, clap, corr, h2, panel, plain, plank, plaster, seam, st, stripes, tar, tile
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


def container(b, x, y, z, col='teal3', w=64, d=32, tag=None, seed=0, logo=0, rust=True):
    """side on: ribbed box with heavy corner posts"""
    f, t = b.box(x, y, w, d, z, 16, corr(col, seed, 6, rust='rust3' if rust and not col.startswith('rust') else None, amt=.07), corr(st(col, 1), seed + 1, 8), foot=0)
    f.r(0, 0, w, 2, st(col, 1), n=(0, .5, .8), gloss=.3)
    f.r(0, 14, w, 2, st(col, -1), gloss=.3)
    for q in (0, w - 3):
        f.r(q, 0, 3, 16, st(col, 0), n=(0, 1, 0), gloss=.3)
        f.r(q, 0, 3, 2, st(col, 2))
        f.r(q, 14, 3, 2, st(col, 2))
    t.frame(0, 0, w, d, st(col, 1), 2)
    t.r(0, d - 1, w, 1, st(col, 2), n=(0, .5, .8))
    for (i, j) in ((0, 0), (w - 3, 0), (0, d - 3), (w - 3, d - 3)):
        t.r(i, j, 3, 3, st(col, 2))
    if tag:
        f.text(8, 5, tag, 'sand6', font=5, bold=len(tag) < 6)
    if logo == 1:
        f.r(w - 17, 4, 11, 8, 'sand5')
        f.r(w - 17, 7, 11, 2, 'red3')
    elif logo == 2:
        f.ell(w - 12, 8, 5, 5, 'gold4')
        f.ell(w - 12, 8, 3, 3, st(col, -1))
    elif logo == 3:
        for i in range(3):
            f.r(w - 20 + i * 5, 4, 3, 8, 'sand6')
    return f, t


def cont_end(b, x, y, z, col, w=32, d=64, seed=0):
    f, t = b.box(x, y, w, d, z, 16, plain(col, .3), corr(st(col, 1), seed, 8), foot=0)
    # ribs run across a long container's roof
    t.fill(lambda u, v: corr(st(col, 1), seed, 8)(v, u), n=(0, 0, 1), tu=(0, 1, 0), tv=(1, 0, 0))
    t.frame(0, 0, w, d, st(col, 1), 2)
    f.frame(0, 0, w, 16, st(col, 1), 2)
    f.r(w // 2 - 1, 2, 2, 12, st(col, -2))
    for i in (6, 11, w - 12, w - 7):
        f.r(i, 1, 1, 14, 'ink7', gloss=.4)
        f.r(i - 1, 5, 3, 2, st(col, -1))
        f.r(i - 1, 10, 3, 2, 'ink6')
    f.r(4, 12, 4, 2, 'sand5')
    return f, t


@bld('docks_container_a', 3)
def cont_a(b, v):
    col = ['teal3', 'rust4', 'navy4'][v]
    f, t = container(b, 0, 0, 0, col, tag=['PEARL', 'NORDIC', 'B-77'][v], seed=v, logo=[2, 0, 3][v])
    if v == 1:
        tt = b.level(36, 6, 20, 16, 17)
        tt.r(0, 0, 20, 14, 'navy3', n=(0, .1, 1))
        tt.r(2, 2, 6, 3, 'navy4')
        b.face(36, 21, 20, 14, 3).r(0, 0, 20, 3, 'navy2')
        tt.r(4, 0, 1, 15, 'sand4')
        tt.r(15, 0, 1, 15, 'sand4')
    if v == 0:
        gull(b, 44, 18, 16)


def gull(b, x, y, z):
    f = b.face(x, y, 9, z, 7)
    f.art(0, 0, ['.....##..', '.....##o.', '..####...', 'gg####...', '..####...', '...o.o...'], {'#': 'ice6', 'g': 'ink6', 'o': 'gold3'})


@bld('docks_container_b', 3)
def cont_b(b, v):
    a, c_ = [('rust3', 'teal4'), ('navy3', 'gold3'), ('teal3', 'red4')][v]
    container(b, 0, 0, 0, a, tag=[None, 'NORDIC', None][v], seed=v + 3, logo=[1, 0, 3][v])
    o = [2, 0, -2][v]
    container(b, max(0, o), 0, 16, c_, 64 - abs(o), tag=['OCEAN', None, 'VOLTA'][v], seed=v + 5, logo=[0, 2, 0][v])
    b.face(0, b.D, 64, 15, 3).shade(0, 1, 64, 2, -1)
    if v == 1:
        gull(b, 12, 14, 32)


@bld('docks_container_c', 2)
def cont_c(b, v):
    q = [('gold3', 'navy4', 'rust3', 'teal4'), ('teal3', 'red3', 'navy3', 'rust4')][v]
    container(b, 0, 0, 0, q[0], seed=1)
    container(b, 0, 0, 16, q[1], seed=2)
    container(b, 0, 32, 0, q[2], tag=['PEARL', 'KRAKEN'][v], seed=3, logo=[1, 0][v])
    container(b, 0, 32, 16, q[3], tag=[None, 'OCEAN'][v], seed=4, logo=[3, 0][v])
    if v == 0:
        # somebody lives up here
        f, t = b.box(36, 6, 20, 14, 32, 11, plank('wood3', 3), corr('ink5', 2, 8))
        f.r(3, 2, 7, 6, 'navy1', 'gold4', gloss=.8)
        f.r(13, 2, 5, 9, 'red3')
        planter(b, 10, 10, 32, 14, 7)
        laundry(b, 6, 44, 32, 26, [('shirt', 'red4'), ('pants', 'navy4')])
        b.light(46, 38, 'gold4', 45, .5)
    else:
        f = b.face(6, b.D, 36, 1, 14)
        tag_(f, 24, 3)
        gull(b, 20, 40, 32)


def tag_(f, x, y, a='pink4', b_='cyan4'):
    """spray paint: a fish"""
    f.ell(x + 5, y + 4, 5, 3, a)
    f.poly([(x + 9, y + 4), (x + 13, y + 1), (x + 13, y + 8)], a)
    f.r(x + 2, y + 3, 1, 1, 'ink1')
    f.r(x + 4, y + 5, 4, 1, b_)


@bld('docks_container_d', 3)
def cont_d(b, v):
    cont_end(b, 0, 0, 0, ['red3', 'navy4', 'teal4'][v], seed=v)
    if v == 2:
        gull(b, 10, 30, 16)
    if v == 1:
        t = b.level(5, 34, 22, 20, 17)
        t.r(0, 0, 22, 16, 'rust4', n=(0, .1, 1))
        t.r(3, 3, 8, 3, 'rust5')
        t.r(6, 0, 1, 16, 'sand5')
        t.r(16, 0, 1, 16, 'sand5')


def roller(f, x, w, h, col='ink5', opened=0, num=None, frame='gold3', inside='gold3'):
    """roller door, opened px from the floor"""
    y = f.h - h
    f.r(x - 2, y - 2, w + 4, h + 2, st(frame, -1))
    f.r(x - 2, y - 2, w + 4, 1, frame, n=(0, .5, .8))
    f.r(x, y, w, h, col, gloss=.3)
    for j in range(y, y + h - opened, 4):
        f.r(x, j, w, 1, st(col, 1), n=(0, .5, .8), gloss=.3)
        f.r(x, j + 3, w, 1, st(col, -1), n=(0, .8, -.5), gloss=.3)
    if opened:
        f.r(x, y + h - opened, w, opened, inside, e=.75)
        f.r(x, y + h - 3, w, 3, 'concrete3', e=.7)
        f.r(x, y + h - opened - 1, w, 2, 'gold3')
    if num:
        f.ctext(x + w / 2, y + 3, num, 'sand6', None, bold=True, sc=1)


def conelamp(b, f, x, y, ramp='gold', rad=75):
    """enamel shade on a swan neck"""
    f.r(x, y - 3, 1, 3, 'ink3')
    f.r(x - 1, y, 3, 1, 'teal4')
    f.r(x - 3, y + 1, 7, 2, 'teal4', n=(0, .5, .8))
    f.r(x - 2, y + 3, 5, 1, f'{ramp}6', f'{ramp}5')
    b.light(f.x + x, f.zt - y - 4, f'{ramp}4', rad, 1)


def crates(b, x, y, z, n=1, col='wood4'):
    for (dx, dz) in [(0, 0), (11, 0), (5, 9)][:n]:
        f, t = b.box(x + dx, y - 9, 10, 9, z + dz, 9, plain(col), plank(st(col, 1), 2, 4))
        f.frame(0, 0, 10, 9, st(col, 1))
        f.line(1, 7, 8, 1, st(col, -1))


@bld('docks_warehouse_a', 2)
def ware_a(b, v):
    col = ['teal3', 'navy4'][v]
    H = 28
    f = b.wall(0, b.D, b.W, 0, H, corr(col, v, 6, 'rust3', .1))
    b.saw(0, 0, b.W, b.D, H, 44, 3, seam(['teal2', 'navy2'][v], 10, gl=.3), bar='ink4', pw=13, lit=['wawd.wa', '.awwda.'][v])
    f.r(0, 0, b.W, 3, 'rust3', n=(0, .8, .4))
    f.r(0, 2, b.W, 1, 'rust2')
    f.r(0, H - 5, b.W, 5, 'concrete3')
    f.r(0, H - 5, b.W, 1, 'concrete4', n=(0, .5, .8))
    roller(f, 10, 34, 21, 'ink6', 9, 'A' if v == 0 else 'C')
    roller(f, 54, 34, 21, 'ink6', 0, 'B' if v == 0 else 'D')
    f.r(16, H - 7, 9, 5, 'wood4', e=.8)
    f.r(27, H - 9, 7, 7, 'wood3', e=.8)
    door(f, 102, 12, 19, 'rust3', 'gold3', step=False)
    f.r(92, H - 14, 8, 6, 'gold3')
    f.r(94, H - 13, 1, 3, 'ink1')
    f.r(94, H - 9, 1, 1, 'ink1')
    pipe(f, 120, 3, H - 3, 'rust3')
    conelamp(b, f, 27, 5)
    conelamp(b, f, 71, 5)
    walllamp(f, 98, 8, rad=50)
    for x in (47, 49):
        f.r(x - 1, H - 12, 3, 12, 'gold3' if x == 47 else 'ink2', n=(0, 1, 0))


@bld('docks_warehouse_b', 2)
def ware_b(b, v):
    wm = [brick('rust3', 4, amt=.26), brick('brick2', 9, amt=.26)][v]
    ze, zr = 34, 56
    f = b.gable_wall(0, b.D, b.W, 0, ze, zr, wm)
    H = zr
    f.r(1, H - 8, b.W - 2, 8, 'stone3')
    f.fill(block('stone3', 3, 13, 7), 1, H - 8, b.W - 2, 8)
    # ghost of an old painted sign
    f.r(8, 24, 80, 11, st('sand3', 0) if v == 0 else 'sand3')
    for i in (14, 35, 61, 80):
        f.r(i, 24 + (i % 4), 5, 3, ['rust3', 'brick2'][v])
        f.r(i + 6, 31, 6, 4, ['rust3', 'brick2'][v])
    f.ctext(48, 26, ['WHALE OIL', 'ROPE + CO'][v], 'red2' if v == 0 else 'navy2', bold=True)
    # hoist beam and loading hatch under the point
    f.r(38, 9, 20, 14, 'wood1')
    f.r(39, 10, 18, 13, 'navy1', 'gold3' if v == 0 else None, gloss=.3)
    f.r(39, 10, 4, 13, 'teal3')
    f.r(53, 10, 4, 13, 'teal3')
    f.r(38, 22, 20, 2, 'stone5', n=UP_)
    h = b.face(44, b.D + 8, 8, zr - 10, 5)
    b.level(46, b.D - 2, 4, 10, zr - 6).r(0, 0, 4, 10, 'wood3')
    h.r(2, 0, 4, 4, 'wood2')
    h.r(3, 4, 2, 2, 'ink5')
    f.r(47, 8, 1, 22, 'sand5')
    f.ell(47.5, 32, 2.4, 2.4, 'gold3', hole=1)
    roller(f, 32, 32, 19, 'teal4', [8, 0][v], None, 'sand3')
    if v == 0:
        guest(f, 44, H - 1, 'gold4', 'red3')
    win(f, 8, H - 20, 14, 11, 'ab'[v], 'sand4', mul='grid')
    win(f, 74, H - 20, 14, 11, '.w'[v], 'sand4', mul='grid')
    r = b.gable_ns(0, 0, b.W, b.D, ze, zr, [tile('rust2', 3), seam('ink4', 8)][v], over=2, side=3, cap='rust4' if v == 0 else 'ink6', barge='sand4', bt=3)
    vent(b, 26, 40, 45, 6, 4, 'rust3')
    crates(b, 68, b.D + 3, 0, 2)
    conelamp(b, f, 26, H - 22)
    conelamp(b, f, 69, H - 22)


@bld('docks_warehouse_c', 2)
def ware_c(b, v):
    H = 30
    col = ['rust3', 'teal3'][v]
    f = b.wall(0, b.D, b.W, 0, H, corr(col, 2, 6, None if v == 0 else 'rust3', .1))
    f.r(0, H - 4, b.W, 4, 'concrete3')
    for i in range(3):
        x = 10 + i * 40
        roller(f, x, 30, 22, 'ink6', [11, 0, 5][(i + v) % 3], None, 'gold3')
        # the numbers are taller than you are
        f.r(x + 4, H - 41 + 11 + 1, 1, 1, 'ink3')
        n = b.face(x + 5, b.D, 20, H - 1, 18)
        n.r(0, 0, 20, 17, 'sand5')
        n.r(0, 0, 20, 17, None, 'gold1')
        n.frame(0, 0, 20, 17, 'ink3')
        n.ctext(10, 2, str(i + 1), 'navy2', None, sc=2, bold=False)
    r = b.gable_ew(0, 0, b.W, b.D, H, 42, seam(['ink4', 'rust2'][v], 10, 3), over=3, side=2, cap='ink6', eave='ink5')
    for i in range(3):
        x = 10 + i * 40
        n = b.face(x + 4, b.D + 3, 22, H - 1, 19)
        n.r(0, 0, 22, 18, 'ink3')
        n.r(1, 1, 20, 16, 'gold3', n=(0, 1, .1))
        n.r(1, 1, 20, 1, 'gold5', n=(0, .5, .8))
        n.ctext(11, 3, str(i + 1), 'ink1', None, sc=2)
        conelamp(b, b.face(x, b.D + 4, 30, H - 8, 10), 15, 8, rad=85)
    door(f, 132, 12, 19, 'gold3', 'ink3', step=False)
    win(f, 147, H - 18, 10, 10, 'p', 'gold3')
    for x in (30, 70, 110):
        b.box(x, 34, 18, 9, 38, 7, corr('ink5', 1, 6), plain('ink6', .3))
    walllamp(f, 128, 12, rad=50)


@bld('docks_office')
def office(b, v):
    # legs and what is kept under them
    b.level(4, 6, 56, 40, 1).r(0, 0, 56, 38, 'ink2')
    bk = b.wall(6, 30, 52, 0, 15, plain('ink2'))
    crates(b, 34, 42, 0, 3)
    for i, c_ in ((8, 'navy4'), (17, 'rust4')):
        b.cyl(i + 4, 36, 4, 0, 11, plain(c_), plain(st(c_, 1)))
    for x in (3, 29, 57):
        f = b.face(x, 46, 4, 0, 16)
        f.r(0, 0, 4, 16, 'wood3', n=(0, 1, 0))
        f.r(0, 0, 1, 16, 'wood4', n=(-.6, .8, 0))
        f.r(0, 12, 4, 3, 'teal2')
    b.face(4, 46, 56, 0, 16).line(3, 14, 25, 2, 'wood2', t=2)
    # deck and cabin
    t = b.level(0, 2, 64, 46, 17)
    t.fill(plank('wood4', 2, 6))
    b.face(0, 48, 64, 14, 3).r(0, 0, 64, 3, 'wood2', n=(0, 1, 0))
    f, dk = b.box(4, 4, 48, 36, 17, 19, clap('teal4', 3, 5), tar('ink4'))
    # wide lookout window
    X, Y, W, Hh = 4, 3, 28, 9
    f.r(X - 2, Y - 2, W + 4, Hh + 4, 'sand6')
    f.r(X, Y, W, Hh, 'gold4', e=.9)
    f.r(X, Y + 6, W, 3, 'wood3', e=.8)
    guest(f, X + 8, Y + 9, 'navy4', 'ink8', hat='navy3')
    f.r(X + 18, Y + 3, 6, 4, 'cyan4', e=1)
    f.r(X + 19, Y + 4, 2, 1, 'cyan6', e=1)
    f.r(X + 14, Y, 1, Hh, 'sand6')
    door(f, 36, 10, 16, 'rust4', 'sand6', step=False)
    r = b.gable_ew(4, 2, 48, 38, 35, 43, seam('rust3', 8), over=3, side=3, cap='rust5', eave='sand5')
    # railing and lifebuoy
    R = b.face(0, 48, 64, 17, 9)
    R.r(0, 0, 45, 2, 'sand5', n=(0, .5, .8))
    for i in range(0, 45, 6):
        R.r(i, 2, 1, 7, 'sand4')
    R.ell(18, 5.5, 4.6, 4.6, 'red4')
    R.ell(18, 5.5, 4.6, 4.6, 'sand6', hole=0) if 0 else None
    for (dx, dy) in ((-4, -1), (3, -1), (-1, -4), (-1, 3)):
        R.r(18 + dx, 5 + dy, 2, 3 if dx in (-4, 3) else 2, 'sand6')
    R.ell(18, 5.5, 2.2, 2.2, 'teal2')
    # stair coming down to the quay
    for i in range(9):
        s = b.level(46 + i * 2 - 1, 44 + i // 3, 18 - i * 0, 3, 17 - i * 2)
        s = b.face(47 + i * 0, 48 + i, 15, 17 - (i + 1) * 2 + 0, 2)
        s.r(0, 0, 15, 1, 'wood5', n=UP_)
        s.r(0, 1, 15, 1, 'wood2')
    for i in range(18):
        b.face(46, 48 + i // 2, 1, 17 - i + 6, 1).r(0, 0, 1, 1, 'sand5')
        b.face(62, 48 + i // 2, 1, 17 - i + 6, 1).r(0, 0, 1, 1, 'sand5')
    aerial(b, 12, 18, 42, 20, 'ink7')
    m = b.face(38, 20, 14, 42, 13)
    m.r(6, 3, 2, 10, 'ink6')
    m.r(0, 0, 14, 4, 'ink8', n=(0, .9, .4))
    m.r(0, 3, 14, 1, 'ink5')
    walllamp(f, 33, 6, rad=65)
    b.light(20, 24, 'gold4', 80, .8)


FISH = ['...................#..',
        '......#######.....##..',
        '...####.....####..#...',
        '..#............###....',
        '.#..o...........#.....',
        '..#............###....',
        '...####.....####..#...',
        '......#######.....##..',
        '...................#..']


def m_of(rows):
    w = max(len(r) for r in rows)
    return np.array([[c_ != '.' and c_ != ' ' for c_ in r.ljust(w)] for r in rows])


@bld('docks_fish')
def fish(b, v):
    H = 28
    f, dk = b.box(0, 0, b.W, b.D, 0, H, clap('ice3', 2, 5), corr('teal3', 3, 8), par=2, cop='ice5')
    # one long open counter
    f.r(3, 8, 74, 20, 'navy2')
    f.r(4, 9, 72, 12, 'cyan5', e=.7)
    f.r(4, 14, 72, 6, 'cyan3', e=.7)
    for i in range(4, 76, 9):
        f.r(i, 9, 1, 11, 'cyan4', e=.7)
    guest(f, 18, 20, 'sand6', 'sand6', hat='sand6')
    guest(f, 56, 20, 'gold4', 'red3')
    for x in (30, 40):
        f.r(x, 9, 1, 3, 'ink5', e=.8)
        f.ell(x + .5, 14, 2, 3.5, ['ice4', 'coral4'][x == 40], e=1)
        f.r(x - 1, 17, 4, 2, ['ice4', 'coral4'][x == 40], e=1)
    # ice and fish, tilted to the street
    c_ = b.face(2, b.D + 3, 76, 0, 11)
    c_.r(0, 0, 76, 6, 'ice5', n=(0, .5, .8), gloss=.7)
    c_.r(0, 0, 76, 1, 'ice6', n=(0, .2, 1))
    for i, col in enumerate(['navy5', 'coral4', 'ink7', 'navy5', 'red4', 'ink7', 'coral4', 'navy5', 'ink7']):
        x = 3 + i * 8
        c_.r(x, 2, 6, 3, col, n=(0, .6, .8), gloss=.6)
        c_.r(x + 1, 1, 3, 1, col, n=(0, .4, .9), gloss=.6)
        c_.r(x + 6, 1, 1, 1, col)
        c_.r(x + 6, 4, 1, 1, col)
        c_.r(x + 1, 2, 1, 1, 'ink0')
    c_.r(0, 6, 76, 5, 'teal2')
    c_.r(0, 6, 76, 1, 'teal4')
    for i in range(6, 76, 12):
        c_.r(i, 7, 1, 4, 'teal1')
    for x in (22, 46):
        c_.r(x, -1, 8, 4, 'sand6')
        c_.r(x + 1, 0, 6, 1, 'red3')
    awning(f, 0, 3, b.W, 9, ('navy5', 'ice6'), 8)
    # neon fish on the roof
    s = b.face(17, 38, 48, 28, 26)
    s.r(6, 18, 2, 8, 'ink4')
    s.r(38, 18, 2, 8, 'ink4')
    s.r(0, 0, 46, 21, 'ink2')
    s.frame(0, 0, 46, 21, 'ink4')
    m = np.kron(m_of(FISH), np.ones((2, 2), bool))
    neon(s, m, 1, 1, 'cyan')
    s.r(9, 8, 3, 3, 'gold5', 'gold5')
    ac(b, 4, 6, 26, 12, 9)
    b.light(20, 14, 'cyan5', 80, 1)
    b.light(60, 14, 'cyan5', 80, 1)
    b.light(40, 36, 'cyan4', 80, .8)


@bld('docks_bar')
def bar(b, v):
    ze = 24
    f = b.wall(0, b.D, b.W, 0, ze, clap('navy3', 4, 5))
    f.r(0, ze - 4, b.W, 4, 'wood2')
    port(f, 11, 11, 7, 'q', 'gold3')
    port(f, 53, 11, 7, 'l', 'gold3')
    door(f, 26, 12, 20, 'wood3', 'gold2', style='round')
    f.r(23, 1, 18, 3, 'gold2')
    # an upturned hull for a roof
    D = b.D

    def hull(X, Y):
        q = 1 - (abs(X - 37) / 37) ** 2.6
        half = D / 2 * np.maximum(0, q) ** .5 + 2
        k = 1 - ((Y - D / 2) / half) ** 2
        return np.where((k >= 0) & (q > 0), ze + 14 * np.sqrt(np.maximum(0, k)), np.nan)
    h = b.field(-5, 0, 74, D + 4, hull, clap('red3', 3, 5, 30), ss=12)
    R, X = np.mgrid[0:h.h, 0:h.w]
    last = np.where(h.m, R, -1).max(0)
    h.put(h.m & (R > last[None] - 4), 0, 0, 'sand5', n=(0, .9, .4))
    h.put(h.m & (R == last[None]), 0, 0, 'sand3', n=(0, 1, 0))
    k = b.level(0, D // 2 - 2, 66, 4, ze + 15)
    k.r(0, 0, 64, 3, 'wood3', n=(0, 0, 1))
    k.r(0, 2, 64, 1, 'wood1', n=(0, 1, 0))
    k.r(0, 0, 64, 1, 'wood4')
    # anchor
    a = b.face(20, D + 4, 24, ze - 1, 24)
    a.r(0, 0, 24, 22, 'ink2')
    a.frame(0, 0, 24, 22, 'wood3')
    a.r(0, 0, 24, 1, 'wood4', n=(0, .5, .8))
    A = m_of(['.....##.....', '....#..#....', '.....##.....', '..########..', '.....##.....', '.....##.....', '.....##.....', '#....##....#', '##...##...##', '.#...##...#.', '.##..##..##.', '..########..', '....####....', '.....##.....'])
    neon(a, A, 6, 4, 'cyan')
    # figurehead lamp and nets
    f.r(2, 20, 3, 4, 'gold2')
    for i in range(5):
        f.r(44 + i, ze - 5 + i % 2, 6, 1, 'sand3')
    b.cyl(46, b.D + 1, 4, 0, 9, plank('wood3', 1, 4), plain('wood4'))
    walllamp(f, 21, 9)
    walllamp(f, 42, 9, light=False)
    b.light(32, 34, 'cyan4', 75, .9)
    b.light(32, 12, 'gold4', 60, .9)


@bld('docks_silo', 2)
def silo(b, v):
    c_ = ['ink7', 'rust4'][v]
    b.level(0, 6, 64, 56, 1).fill(panel('concrete3', 2, 16, 16))
    for i, (cx, cy) in enumerate(((17, 24), (47, 34))):
        def ring(u, w, k=c_):
            code, tu, tv, g = corr(k, i, 7)(u, w)
            r = w % 13
            code = np.where(r == 0, C(st(k, 1)), np.where(r == 12, C(st(k, -1)), code))
            return code, tu, np.where(r == 12, .4, np.where(r == 0, -.3, 0)), g
        f = b.cyl(cx, cy, 15, 0, 54, ring, foot=3)
        b.cone(cx, cy, 16, 54, 13, seam(st(c_, 1), 8))
        b.cyl(cx, cy, 3, 66, 4, plain('ink5'), plain('ink6'))
        f.ctext(15, 16, str(i + 1), 'navy2' if v == 0 else 'sand6', None, sc=2)
        f.r(6, 34, 18, 5, 'gold3')
        for k in range(6, 24, 6):
            f.poly([(k, 39), (k + 3, 34), (k + 6, 34), (k + 3, 39)], 'ink1')
    # ladder and gangway
    F = b.face(0, 49, 64, 0, 64)
    for j in range(2, 58, 3):
        F.r(58, j, 4, 1, 'ink5')
    F.r(57, 0, 1, 64, 'ink4')
    F.r(62, 0, 1, 64, 'ink4')
    g = b.level(14, 44, 36, 7, 46)
    g.r(0, 0, 36, 7, 'ink5')
    for i in range(0, 36, 3):
        g.r(i, 0, 1, 7, 'ink3')
    r = b.face(14, 51, 36, 43, 12)
    r.r(0, 9, 36, 3, 'ink3')
    rail(r, 0, 1, 36, 9, 'gold2', 5, top='gold4')
    walllamp(r, 5, 13, 'red', rad=50)
    walllamp(r, 31, 13, 'red', light=False)
    # hopper with a light over it
    f, t = b.box(22, 44, 20, 16, 0, 16, corr('teal3', 2, 5), seam('teal2'))
    f.r(4, 5, 12, 11, 'ink2')
    f.r(5, 6, 10, 10, 'gold3', e=.7)
    conelamp(b, f, 10, 1, rad=70)


@bld('docks_lighthouse')
def lighthouse(b, v):
    # keeper's cottage at the foot
    cx, cy = 36, 30
    rk = RID['red'] * 16
    ik = RID['sand'] * 16

    def band(u, w, dx):
        k = (w // 17) % 2 == 0
        a = np.where(k, rk + 3, ik + 6)
        edge = (w % 17 == 16)
        a = np.where(edge, a - 1, a)
        j = ((u + (w // 6 % 2) * 6) % 12 == 0) & (w % 6 < 4) & (h2(u // 12, w // 6, 3) < .4)
        return np.where(j, a - 1, a).astype(np.int16)
    b.cyl(cx, cy, 25, 0, 7, block('stone4', 2, 12, 7), plain('stone5'))
    b.taper(cx, cy, 20, 13, 7, 82, band)
    F = b.face(cx - 20, cy + 16, 40, 0, 96)
    for i, y in enumerate((30, 52)):
        win(F, 15, y, 10, 12, 'wa'[i], 'sand5' if i == 0 else 'red3', arch=1, mul='sash')
    # gallery
    b.cyl(cx, cy, 18, 88, 4, plain('stone4'), plain('stone5'))
    R = b.face(cx - 18, cy + 18, 36, 92, 8)
    for i in range(36):
        dy = int(np.sqrt(max(0, 1 - ((i + .5 - 18) / 18) ** 2)) * 18) - 18
        R.r(i, dy, 1, 2, 'red3', n=(0, .5, .8))
        if i % 4 == 0:
            R.r(i, dy + 2, 1, 6, 'red2')
    # lantern room: the brightest thing in the harbour
    L = b.cyl(cx, cy, 11, 92, 17, plain('cyan5', .8), plain('red2'), foot=0)
    for i in range(22):
        dy = int(np.sqrt(max(0, 1 - ((i + .5 - 11) / 11) ** 2)) * 11) - 11
        edge = i in (0, 1, 7, 14, 20, 21)
        L.r(i, dy, 1, 17, 'red2' if edge else 'cyan2', None if edge else 'gold5' if 7 < i < 14 else 'gold4', n=((i - 10.5) / 11, .7, 0), gloss=0 if edge else .8)
        L.r(i, dy + 8, 1, 1, 'red2' if edge or i % 2 else 'red2')
    L.ell(11, 7, 3.5, 5, None, 'gold6')
    b.cone(cx, cy, 14, 109, 15, seam('red3', 6))
    g = b.face(cx - 2, cy, 5, 122, 12)
    g.r(2, 0, 1, 12, 'gold3')
    g.ell(2.5, 7, 2.2, 2.2, 'gold4', gloss=.5)
    # cottage
    f = b.wall(0, b.D, 38, 0, 19, plaster('sand6', 2))
    f.r(0, 15, 38, 4, 'stone4')
    door(f, 6, 11, 17, 'teal3', 'red3')
    win(f, 22, 4, 11, 10, 'k', 'red3', box='red4')
    b.gable_ew(0, b.D - 22, 38, 22, 19, 27, tile('red3', 3), over=3, side=2, cap='red5', eave='sand5')
    # boat stuff
    for x, c_ in ((44, 'gold4'), (52, 'cyan4'), (58, 'red4')):
        q = b.face(x, b.D, 6, 0, 7)
        q.ell(3, 3.5, 3, 3, c_)
        q.r(2, 0, 2, 1, 'ink5')
    walllamp(f, 20, 6, rad=50)
    b.light(cx, 100, 'gold5', 110, 1.5)
    b.light(12, 12, 'gold4', 55, .8)


@bld('docks_museum')
def museum(b, v):
    H = 34
    f, dk = b.box(0, 0, b.W, b.D, 0, H, block('teal3', 7, 14, 8), tar('ink4', 3), par=3, cop='sand5')
    f.r(0, 0, b.W, 9, 'sand4')
    f.r(0, 0, b.W, 2, 'sand6', n=(0, .5, .8))
    f.r(0, 8, b.W, 2, 'sand2')
    f.ctext(72, 1 + 1, 'WHALING MUSEUM', 'navy2', 'cyan4', gap=2)
    f.r(0, H - 4, b.W, 4, 'stone4')
    f.r(0, H - 4, b.W, 1, 'stone5', n=(0, .5, .8))
    for x in (6, 28, 102, 124):
        win(f, x, 11, 14, 18, 'wapw'[(x // 20) % 4], 'sand5', arch=.9, mul='grid')
    for x, c_ in ((21, 'cyan3'), (118, 'cyan3')):
        f.r(x, 10, 6, 17, c_)
        f.r(x + 1, 13, 4, 2, 'sand6')
        f.r(x + 2, 15, 2, 5, 'sand6')
        f.r(x, 26, 3, 2, c_)
        f.r(x + 3, 26, 3, 1, c_)
    # portico
    f.r(46, 10, 52, 24, 'teal2')
    f.r(50, 12, 44, 22, 'cyan5', e=.55)
    f.r(50, 12, 44, 6, 'cyan3', e=.6)
    f.r(62, 14, 20, 20, 'gold4', e=.8)
    f.r(71, 14, 2, 20, 'wood2', e=.6)
    guest(f, 54, 33, 'red4', 'wood1')
    guest(f, 86, 33, 'navy4', 'gold2')
    for x in (46, 58, 81, 93):
        c_ = b.face(x, b.D + 3, 6, 0, 27)
        c_.r(0, 0, 6, 27, 'sand5', n=(0, 1, 0))
        c_.r(0, 0, 2, 27, 'sand6', n=(-.6, .8, 0))
        c_.r(5, 0, 1, 27, 'sand3', n=(.7, .7, 0))
        c_.r(-1, 0, 8, 2, 'sand6', n=(0, .5, .8))
        c_.r(-1, 25, 8, 2, 'sand4')
    f.r(42, H, 60, 2, 'stone5', n=UP_)
    f.r(42, H + 2, 60, 1, 'stone3')
    # the whale: her bones cross the whole roof on iron stands
    z = 46
    for x in (22, 58, 92, 120):
        b.face(x, 52, 2, H - 3, 16).r(0, 0, 2, 16, 'ink3')
    w = b.level(0, 0, b.W, b.D, z)
    bone, dk_, lt = 'sand5', 'sand3', 'sand6'
    # shadowed ribs behind, bright ribs in front
    for i in range(11):
        x = 46 + i * 6
        ln = [13, 17, 19, 20, 20, 19, 17, 14, 11, 8, 5][i]
        for k in range(ln):
            q = k / ln
            dx = int(q * q * 6)
            w.r(x + dx, 44 - k, 3, 1, dk_, n=(-.5, -.3, .8))
        for k in range(ln):
            q = k / ln
            dx = int(q * q * 7)
            w.r(x + dx, 48 + k, 3, 1, bone if k % 5 else lt, n=(-.4, .5, .8))
            w.r(x + dx + 2, 48 + k, 1, 1, dk_, n=(.6, .5, .5))
    # spine
    for i in range(24):
        x = 40 + i * 4
        y = 44 + int(3 * np.sin(i / 6))
        hh = max(2, 7 - i // 5)
        w.r(x, y, 3, hh, lt, n=(0, .3, 1))
        w.r(x, y + hh - 1, 3, 1, dk_, n=(0, .9, .3))
        w.r(x + 1, y - 2, 2, 2, bone, n=(0, -.3, 1))
    # flukes
    for s in (-1, 1):
        for k in range(14):
            w.r(131 + k // 3, 46 + s * k - (0 if s > 0 else 1), 6 - k // 4, 2, bone, n=(0, s * .4, .9))
    # skull: long jaw to the west
    w.poly([(6, 44), (22, 34), (42, 36), (46, 46), (42, 56), (22, 58), (6, 50)], bone, n=(0, .1, 1))
    w.poly([(8, 45), (22, 38), (36, 40), (36, 45), (22, 46)], lt, n=(0, -.2, 1))
    w.line(6, 47, 38, 47, dk_, t=2, n=(0, .6, .8))
    w.ell(36, 51, 3.4, 2.8, 'ink2')
    w.poly([(4, 52), (22, 62), (44, 58), (44, 61), (22, 66), (2, 54)], bone, n=(0, .5, .8))
    for i in range(12, 40, 4):
        w.r(i, 58 + (1 if i < 24 else 0), 1, 3, lt)
    ac(b, 122, 8, H - 3, 12, 9)
    skylight(b, 8, 8, H - 3, 26, 11, 4, 'w')
    # floodlights at its belly
    for x in (30, 76, 112):
        w2 = b.level(x, 78, 6, 4, H + 2)
        w2.r(0, 0, 6, 4, 'ink4')
        w2.r(1, 0, 4, 2, 'cyan5', 'cyan5')
    b.light(72, 14, 'gold4', 90, 1)
    b.light(20, 16, 'cyan5', 65, .7)
    b.light(124, 16, 'cyan5', 65, .7)


@bld('docks_police')
def dpolice(b, v):
    from bld_old import policelamp
    H = 44
    f, dk = b.box(0, 0, b.W, b.D, 0, H, corr('teal3', 5, 6), tar('ink4', 2), par=3, cop='ink6')
    f.r(0, 0, b.W, 11, 'navy3')
    f.r(0, 0, b.W, 1, 'navy5', n=(0, .5, .8))
    f.r(0, 11, b.W, 1, 'navy1')
    f.ctext(48, 2, 'POLICE', 'sand6', 'navy6', bold=True, gap=2)
    f.r(0, H - 5, b.W, 5, 'concrete3')
    f.r(0, H - 5, b.W, 1, 'concrete5', n=(0, .5, .8))
    # patrol bay
    roller(f, 6, 34, 26, 'navy4', 7, None, 'ink6', 'navy6')
    f.r(12, H - 5, 22, 3, 'ink2', e=.6)
    door(f, 51, 12, 20, 'navy3', 'ink7', style='glass')
    win(f, 70, 17, 20, 13, 'p', 'ink7', mul='three')
    port(f, 73, 38 - 1, 3.4, '.', 'ink7')
    port(f, 84, 38 - 1, 3.4, '.', 'ink7')
    policelamp(b, 45, b.D + 3, 13)
    # watch cabin on the roof
    c_, t = b.box(56, 14, 30, 24, H - 3, 18, corr('teal4', 1, 6), seam('ink4'), par=0)
    c_.r(2, 3, 26, 9, 'sand5')
    panes(c_, 3, 4, 24, 7, 'q')
    c_.r(11, 4, 1, 7, 'sand5')
    c_.r(19, 4, 1, 7, 'sand5')
    m = b.face(62, 28, 16, 59, 15)
    m.r(7, 4, 2, 11, 'ink6')
    m.r(0, 0, 16, 4, 'ink8')
    skylight(b, 12, 16, H - 3, 24, 12, 4, 'a')
    b.light(23, 14, 'navy6', 75, .9)
    b.light(45, 18, 'navy5', 80, 1.2)

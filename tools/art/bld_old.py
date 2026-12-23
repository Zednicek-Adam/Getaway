"""Old Town: brick, tiles, timber and stone. Everything steep, close together and lived in."""
import numpy as np

from bld_kit import B, block, brick, clap, glass, plain, plank, plaster, seam, slate, st, stripes, tar, tile
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


def quoins(f, x, w=4, col='sand4', h=None, y0=0):
    """corner stones, long and short"""
    for j in range(y0, (h or f.h), 5):
        ww = w if (j // 5) % 2 else w + 2
        f.r(x if x < f.w / 2 else x + w - ww, j, ww, 4, col, n=(0, 1, .1))
        f.r(x if x < f.w / 2 else x + w - ww, j + 4, ww, 1, st(col, -1), n=(0, 1, -.3))


@bld('old_house_a', 3)
def house_a(b, v):
    wm = [brick('brick3', 1), plaster('sand4', 2), brick('brick4', 5)][v]
    rm = [slate('purple3', 1), tile('brick3', 2), tile('rust3', 3)][v]
    sh = ['teal3', 'navy4', 'leaf3'][v]
    tr = ['sand5', 'sand6', 'stone5'][v]
    f = b.gable_wall(0, b.D, b.W, 0, 26, 45, wm)
    if v != 1:
        f.r(1, f.h - 5, 46, 5, 'stone3')
        f.r(1, f.h - 5, 46, 1, 'stone4', n=(0, .5, .8))
    else:
        f.r(1, f.h - 6, 46, 6, 'brick3')
        f.r(1, f.h - 6, 46, 1, 'brick4', n=(0, .5, .8))
    dx = 5 if v != 1 else 31
    door(f, dx, 12, 20, ['red3', 'navy3', 'gold2'][v], tr, num=None, lamp='side' if v == 1 else None)
    if v != 1:
        walllamp(f, dx + 17, f.h - 19)
    wx = 28 if v != 1 else 9
    win(f, wx, f.h - 22, 12, 13, 'cwh'[v], tr, shut=sh if v != 1 else None, box=['red4', 'pink4', 'gold4'][v])
    if v == 1:
        f.r(wx - 5, f.h - 21, 4, 12, sh)
        f.r(wx + 13, f.h - 21, 4, 12, sh)
    win(f, 18, 9, 12, 12, 'lkw'[v], tr, arch=1 if v != 1 else 0, mul='two')
    r = b.gable_ns(0, 0, b.W, b.D, 26, 45, rm, over=3, side=3, cap=['purple4', 'brick4', 'rust4'][v], barge=tr)
    chimney(b, 34 if v != 1 else 6, 22, 30, 24, 8, 7, brick('brick3', 2, 6, 3), pots=2)
    if v == 2:
        ivy(f, 40, f.h - 26, 8, 26, 4)
        pigeons_on(b, 24, 6, 45)
    b.light(dx + 14, 16, 'gold4', 60, .9)


def pigeons_on(b, x, y, z):
    f = b.face(x - 2, y, 5, z, 5)
    f.r(0, 2, 4, 3, 'ink6')
    f.r(3, 0, 2, 3, 'ink7')


@bld('old_house_b', 3)
def house_b(b, v):
    wall = ['sand5', 'sand4', 'coral5'][v]
    beam = ['wood1', 'wood2', 'wood1'][v]
    rm = [tile('brick3', 7), slate('purple3', 4), tile('rust3', 8)][v]
    ze = 32
    f = b.wall(0, b.D, b.W, 0, ze, plaster(wall, v))
    f.r(0, ze - 8, b.W, 8, 'stone3')
    f.fill(block('stone3', v, 9, 4), 0, ze - 8, b.W, 8)
    # timber frame: fat posts, one rail, braces
    for x in (0, 21, 40, b.W - 4):
        f.r(x, 0, 4, ze - 8, beam, n=(0, 1, 0))
        f.r(x, 0, 1, ze - 8, st(beam, 1), n=(-.4, .9, 0))
    f.r(0, 5, b.W, 3, beam)
    f.r(0, 5, b.W, 1, st(beam, 1), n=(0, .6, .8))
    f.line(4, 22, 9, 9, beam, t=2)
    f.line(b.W - 6, 22, b.W - 11, 9, beam, t=2)
    win(f, 6, 10, 14, 12, 'wct'[v], 'sand6', mul='lat' if v != 1 else 'cross', box='pink4' if v != 1 else 'red4')
    win(f, 45, 10, 14, 12, 'pal'[v], 'sand6', mul='lat' if v != 1 else 'cross', box='pink4' if v != 1 else 'red4')
    door(f, 26, 12, 21, ['teal2', 'red2', 'leaf2'][v], 'wood3', style='round')
    r = b.gable_ew(0, 0, b.W, b.D, ze, 49, rm, over=4, side=3, cap=['brick5', 'purple4', 'rust4'][v], eave='wood2')
    b.under(0, b.D, b.W, ze - 1)
    d = b.dormer(r, 32 if v != 2 else 20, 62, 20, 33, 9, 7, plaster(wall, v), rm, barge=beam)
    win(d, 4, 5, 12, 10, 'kwp'[v], 'wood2' if v != 1 else 'sand6', mul='two', sill=False)
    if v == 2:
        skylightslope(b, r, 44, 44)
    chimney(b, [50, 6, 52][v], 16, 38, 22, 9, 7, brick('brick3', 2, 6, 3), pots=2)
    walllamp(f, 23, 12)
    b.light(32, 14, 'gold4', 60, .9)


def skylightslope(b, r, x, y, s='gold3'):
    """a tilted roof window on a pitched roof; x building, y depth"""
    z = float(r.zat(np.array([[x + .5]]), np.array([[y + .5]]))[0, 0])
    f = b.level(x, y, 12, 14, int(z))
    n = b.n[b.Y + y - int(z) + 3, b.X + x + 5].copy()
    f.r(0, 0, 12, 13, 'ink4', n=n)
    f.r(1, 1, 10, 11, 'navy2', s, n=n, gloss=.8)
    f.r(1, 1, 10, 4, 'navy3', st(s, -1), n=n, gloss=.8)
    f.r(6, 1, 1, 11, 'ink4', n=n)


@bld('old_house_c', 3)
def house_c(b, v):
    wm = [block('stone3', 1, 10, 6), block('sand3', 4, 10, 6), block('stone4', 7, 9, 5)][v]
    rm = [tile('rust2', 5), slate('purple3', 6), tile('brick3', 9)][v]
    ze = 23
    f = b.wall(0, b.D, b.W, 0, ze, wm)
    dx = [18, 5, 31][v]
    door(f, dx, 12, 19, ['leaf3', 'red3', 'navy3'][v], 'wood2', style='plank')
    f.r(dx - 2, f.h - 22, 16, 3, 'stone5' if v == 0 else 'wood2', n=(0, .9, .4))
    for i, wx in enumerate([(4, 34), (23, 35), (4, 17)][v]):
        win(f, wx, 6, 10, 10, ['wk', 'ca', 'lw'][v][i], 'sand5', mul='cross', box='red4' if (i + v) % 2 == 0 else None)
    r = b.gable_ew(0, 0, b.W, b.D, ze, 40, rm, over=4, side=3, cap=['rust4', 'purple5', 'brick5'][v], eave='wood3')
    b.under(0, b.D, b.W, ze - 1)
    # the crooked chimney leans a little more with every course
    x0 = [35, 4, 34][v]
    dr = -1 if v == 1 else 1
    for i in range(5):
        c_ = b.wall(x0 + dr * [0, 0, 1, 3, 4][i], 24, 9, 30 + i * 6, 6, block('stone3', i, 5, 3), foot=0)
    t = b.level(x0 + dr * 4 - 1, 17, 11, 8, 60)
    t.r(0, 0, 11, 8, 'stone4')
    t.r(3, 2, 5, 4, 'ink1')
    b.face(x0 + dr * 4 - 1, 25, 11, 58, 2).r(0, 0, 11, 2, 'stone5')
    if v == 0:
        ivy(f, 0, 0, 7, 23, 2, bloom='pink5')
    b.light(dx + 6, 14, 'gold4', 50, .8)


@bld('old_house_d', 2)
def house_d(b, v):
    ze = 37
    w2 = 40
    cols = [(brick('brick3', 3), plaster('sand4', 2)), (plaster('coral4', 5), brick('brick4', 1))][v]
    f = b.wall(0, b.D, w2, 0, ze, cols[0])
    g = b.wall(w2, b.D, w2, 0, ze, cols[1])
    F = b.face(0, b.D, b.W, 0, ze)
    F.r(0, ze - 4, b.W, 4, 'stone3')
    F.r(0, ze - 4, b.W, 1, 'stone4', n=(0, .5, .8))
    door(f, 23, 12, 19, ['navy3', 'leaf3'][v], 'sand5')
    door(g, 5, 12, 19, ['red3', 'gold2'][v], 'sand5')
    win(f, 5, ze - 19, 13, 12, 'hw'[v], 'sand5', box='red4')
    win(g, 22, ze - 19, 13, 12, 'wp'[v], 'sand6', shut=None, box='gold4')
    win(f, 5, 4, 12, 11, 'l.'[v], 'sand5')
    win(g, 23, 4, 12, 11, '.t'[v], 'sand6')
    # shared balcony with the week's washing
    F.r(26, 3, 28, 13, 'wood1')
    panes(F, 27, 4, 12, 12, 'w')
    panes(F, 41, 4, 12, 12, 'c')
    F.r(39, 3, 2, 13, 'sand5')
    F.r(22, 16, 36, 3, 'wood4', n=UP_)
    F.r(22, 18, 36, 2, 'wood2')
    F.shade(23, 20, 34, 2, -1)
    r = b.gable_ew(0, 0, b.W, b.D, ze, 47, [tile('brick3', 4), slate('purple3', 8)][v], over=3, side=3, cap=['brick5', 'purple5'][v], eave='wood2')
    b.under(0, b.D, b.W, ze - 1, 2)
    F.r(22, 4, 1, 12, 'wood2')
    F.r(57, 4, 1, 12, 'wood2')
    F.r(23, 5, 34, 1, 'stone6')
    washing(F, 25, 6, 30, [[('shirt', 'sand6'), ('pants', 'navy4'), ('shirt', 'red4')], [('sheet', 'ice5'), ('sock', 'red4'), ('shirt', 'teal4')]][v])
    rail(F, 22, 11, 36, 6, 'ink3', 4)
    b.wall(b.W // 2 - 1, 34, 3, 42, 7, brick('brick3'), foot=0)
    chimney(b, 34, 26, 40, 18, 12, 7, brick('brick3', 5, 6, 3), pots=3)
    walllamp(F, 40, ze - 18)
    b.light(20, 14, 'gold4', 60, .8)
    b.light(62, 14, 'gold4', 60, .8)


def cornice(f, y, w, col='sand4', x=0, step=8):
    f.r(x - 1, y, w + 2, 2, st(col, 1), n=(0, .4, .9))
    f.r(x - 1, y + 2, w + 2, 2, col, n=(0, 1, 0))
    f.r(x, y + 4, w, 1, st(col, -2))
    for i in range(x + 2, x + w - 2, step):
        f.r(i, y + 4, 3, 3, col, n=(0, 1, 0))
        f.r(i, y + 6, 3, 1, st(col, -1))


def fire_escape(b, f, x, w, ys, col='ink3'):
    """iron landings with ladders zigzagging between them; ys: floor lines from the top"""
    for i, y in enumerate(ys):
        f.r(x, y, w, 2, 'ink5', n=UP_)
        f.r(x, y + 2, w, 1, 'ink2')
        f.shade(x + 1, y + 3, w - 2, 2, -1)
        if i + 1 < len(ys):
            y1 = ys[i + 1]
            x0, x1 = (x + 3, x + w - 6) if i % 2 == 0 else (x + w - 6, x + 3)
            n = y1 - y
            for k in range(n):
                xx = round(x0 + (x1 - x0) * k / n)
                f.r(xx, y + 2 + k, 4, 1, 'ink5' if k % 3 == 0 else 'ink3', n=UP_ if k % 3 == 0 else None)
        rail(f, x, y - 7, w, 8, col, 4, top='ink5')


@bld('old_flats_a', 2)
def flats_a(b, v):
    wm = [brick('brick3', 11, amt=.24), brick('brick4', 21, amt=.24)][v]
    H = 63
    f, dk = b.box(0, 0, b.W, b.D, 0, H, wm, tar('ink4', v), par=4, cop='sand4')
    f.fill(block('stone3', 3, 12, 6), 0, H - 9, b.W, 9)
    f.r(0, H - 9, b.W, 1, 'stone5', n=(0, .5, .8))
    f.r(0, 42 - 1, b.W, 2, 'sand3')
    quoins(f, 0, 4, 'sand4', H - 10, 8)
    quoins(f, b.W - 4, 4, 'sand4', H - 10, 8)
    rows = [['wc,', 'p.a'], ['.wb', 'tcw']][v]
    wins(f, 9, 10, 12, 13, 19, 19, rows, fr='sand5', lintel='sand4')
    # tall stair windows in the last bay, fire escape over them
    win(f, 70, 10, 12, 13, 'h', 'sand5', lintel='sand4')
    win(f, 70, 29, 12, 13, 'wd'[v], 'sand5', lintel='sand4')
    cornice(f, 0, b.W, 'sand4')
    # ground floor
    f.r(38, H - 27, 20, 4, 'sand4', n=(0, .8, .5))
    f.r(38, H - 24, 20, 1, 'sand2')
    door(f, 42, 12, 20, 'red2', 'sand5', num=None)
    f.text(44, H - 27 - 1, '1' + '27'[v], 'brick1', font=3)
    win(f, 10, H - 20, 20, 12, 'wq'[v], 'sand5', mul='three')
    win(f, 70, H - 20, 14, 12, 'k,'[v], 'sand5', mul='two')
    fire_escape(b, f, 63, 28, (24, 43))
    f.r(66, 46, 3, 8, 'ink4')
    tank(b, 74, 24, 59, 12, 16, 8)
    hut(b, 40, 12, 59, 18, 13, 15, brick('brick3', 2))
    skylight(b, 38, 38, 59, 18, 10, 4, 'w')
    if v == 0:
        laundry(b, 5, 40, 59, 30, [('shirt', 'gold4'), ('sheet', 'ice5')])
        chimney(b, 6, 8, 59, 14, 9, 7, pots=2)
    else:
        pigeons(b, 6, 30, 59)
        aerial(b, 10, 12, 59, 17)
    walllamp(f, 36, H - 19)
    walllamp(f, 60, H - 19, light=False)
    b.light(48, 16, 'gold4', 75, 1)
    b.light(18, 14, 'gold3', 50, .6)


@bld('old_flats_b', 2)
def flats_b(b, v):
    wm = [plaster('sand4', 3), brick('brick3', 31)][v]
    tr = ['brick3', 'sand4'][v]
    H = 50
    f = b.wall(0, b.D - 4, b.W - 10, 0, H, wm)
    f.fill(block(['stone3', 'stone3'][v], 5, 12, 6), 0, H - 8, f.w, 8)
    f.r(0, H - 8, f.w, 1, 'stone5', n=(0, .5, .8))
    f.r(0, 24, f.w, 2, tr, n=(0, .7, .6))
    wins(f, 5, 7, 12, 14, 17, 22, [['cw.', 'hap'], ['w,t', '.wc']][v][0:1], fr='sand6', arch=.6, shut=None)
    win(f, 5, 29, 14, 13, 'wq'[v], 'sand6')
    door(f, 26, 12, 21, ['teal2', 'red3'][v], 'sand6')
    # mansard roof with dormers
    rm = [slate('purple3', 2), slate('ink4', 3)][v]
    r = b.gable_ew(0, 0, b.W - 6, b.D - 4, H, 67, rm, over=3, side=2, ns=.8, cap='purple5' if v == 0 else 'ink6', eave='sand5')
    for i, x in enumerate((13, 36)):
        d = b.dormer(r, x, 66, 15, 51, 8, 6, plaster('sand5'), rm, barge='sand6')
        win(d, 3, 5, 9, 9, ['wa', '.w'][v][i], 'sand6', mul='two', sill=False)
    chimney(b, 8, 14, 56, 22, 9, 8, pots=2)
    # the round tower on the corner
    cx, cy, R = b.W - 16, b.D - 16, 16
    t = b.cyl(cx, cy, R, 0, 62, wm)
    c_ = b.face(cx - R, b.D, 32, 0, 62)
    for yy, col in ((0, 'sand5'), (24, tr), (42, tr)):
        for i in range(32):
            dy = int(np.sqrt(max(0, 1 - ((i + .5 - R) / R) ** 2)) * R) - R
            c_.r(i, yy + dy, 1, 2, col, n=((i + .5 - R) / R, .8, .4))
    for j, s in enumerate(['wp', 'tc'][v]):
        win(c_, 9, 6 + j * 18 + j, 14, 14, s, 'sand6', mul='two', arch=.6)
        c_.r(2, 5 + j * 19, 3, 10, 'navy1', ['gold3', None][j ^ v], gloss=.8, n=(-.8, .6, 0))
        c_.r(27, 5 + j * 19, 3, 10, 'navy1', ['gold3', None][j ^ v], gloss=.8, n=(.8, .6, 0))
    win(c_, 8, 45, 16, 12, 'w', 'sand6', mul='three')
    cn = b.cone(cx, cy, R + 3, 62, 24, tile('brick3', 3) if v == 0 else tile('rust3', 3))
    g = b.face(cx - 1, cy, 3, 84, 9)
    g.r(1, 0, 1, 9, 'gold3')
    g.r(0, 3, 3, 3, 'gold4', gloss=.5)
    walllamp(f, 22, 32)
    b.light(32, 16, 'gold4', 65, .9)
    b.light(cx, 14, 'gold3', 55, .7)


@bld('old_shop_a', 2)
def bakery(b, v):
    H = 33
    wc = ['sand5', 'coral5'][v]
    f, dk = b.box(0, 0, b.W, b.D, 0, H, plaster(wc, 3), tile('brick3', 2) if 0 else tar('stone3', 2), par=3, cop='sand5')
    # curved gable over the sign
    g = b.face(12, b.D, 40, H - 1, 8)
    g.ell(20, 8, 20, 7.5, wc, n=(0, 1, 0))
    g.ell(20, 8, 20, 7.5, 'sand6', hole=1.6, n=(0, .5, .8))
    # the loaf: a big golden bread over the door
    g.ell(20, 7, 11, 5, 'gold1', n=(0, .8, .5))
    g.ell(20, 6.4, 10, 4.2, 'rust4', 'gold2', n=(0, .7, .7))
    g.ell(20, 5.6, 8, 2.6, 'rust5', 'gold3', n=(0, .5, .8))
    for i in (13, 18, 23):
        g.line(i + 3, 3, i, 8, 'rust2', t=1)
        g.line(i + 4, 3, i + 1, 8, 'sand5', 'gold4', t=1)
    sign(f, 7, 1, 50, 11, 'BAKERY', 'sand6', ['brick2', 'teal2'][v], 'gold3', 'gold4', bold=True)
    X, Y, W, Hh = shopfront(f, 3, 13, 38, H - 13, 'wood3', 'gold4', plinth=4)
    shelf(f, X, Y + 8, W, ['gold2', 'rust4', 'gold3', 'rust3'], 3)
    shelf(f, X, Y + 14, W, ['rust4', 'gold3', 'sand5', 'rust3', 'pink4'], 7, tall=4)
    guest(f, X + 25, Y + 14, 'sand6', 'sand6', hat='sand6')
    shopbars(f, X, Y, W, Hh, 3, 'wood3')
    door(f, 46, 12, 20, ['teal3', 'red3'][v], 'wood3', style='glass')
    awning(f, 1, 12, 62, 9, [('red4', 'sand6'), ('teal4', 'sand6')][v], 6)
    # oven flue and flour sacks up top
    chimney(b, 44, 10, 30, 17, 11, 9, pots=1)
    skylight(b, 8, 12, 30, 22, 12, 4, 'w')
    for x, y in ((10, 33), (17, 34), (13, 29)):
        t = b.level(x, y, 8, 6, 34)
        t.ell(4, 3, 4, 3, 'sand5')
        t.r(3, 0, 2, 2, 'sand3')
    b.light(22, 14, 'gold4', 90, 1.1)
    b.light(52, 14, 'gold4', 55, .8)


@bld('old_shop_b', 2)
def cafe(b, v):
    H = 33
    base = ['teal2', 'red2'][v]
    f, dk = b.box(0, 0, b.W, b.D, 0, H, plank(base, 1, 8), plank('wood4', 3, 6), par=3, cop='wood3')
    f.r(0, 0, b.W, 12, st(base, -1))
    f.frame(0, 0, b.W, 12, 'gold2')
    f.ctext(33, 3, 'CAFE', 'gold5', 'gold4', bold=True, gap=3)
    # steaming cup
    f.r(60, 4, 9, 5, 'sand6', 'gold5')
    f.r(61, 9, 7, 1, 'sand5', 'gold4')
    f.r(69, 5, 2, 3, 'sand5', 'gold4')
    for i in (62, 66):
        f.pts([(i, 2), (i + 1, 1), (i, 0)], 'sand5', 'gold3')
    X, Y, W, Hh = shopfront(f, 3, 14, 30, H - 14, base, 'gold4', plinth=4)
    f.r(X, Y + 11, W, 3, 'wood3', e=.8)
    pendant(f, X + 6, Y)
    pendant(f, X + 19, Y)
    guest(f, X + 3, Y + 12, 'red3', 'wood1')
    guest(f, X + 11, Y + 12, 'navy4', 'gold2')
    shopbars(f, X, Y, W, Hh, 2, base)
    X2, Y2, W2, H2 = shopfront(f, 50, 14, 27, H - 14, base, 'gold4', plinth=4)
    shelf(f, X2, Y2 + 7, W2, ['sand6', 'teal4', 'red4', 'sand5'], 2)
    f.r(X2, Y2 + 11, W2, 3, 'wood2', e=.8)
    guest(f, X2 + 9, Y2 + 12, 'sand6', 'brick2')
    f.r(X2 + 17, Y2 + 7, 5, 5, 'ink8', e=.7)
    shopbars(f, X2, Y2, W2, H2, 2, base)
    door(f, 35, 12, 19, 'wood2', 'gold2', style='glass')
    awning(f, 1, 12, 34, 8, [('teal4', 'sand6'), ('red4', 'gold5')][v], 6)
    awning(f, 48, 12, 31, 8, [('teal4', 'sand6'), ('red4', 'gold5')][v], 6)
    # roof terrace
    planter(b, 6, 8, 30, 22, 7, bloom='red4')
    for x, y, c_ in ((20, 26, 'red4'), (56, 22, 'gold4')):
        b.face(x - 1, y, 2, 30, 10).r(0, 0, 2, 10, 'wood2')
        b.cone(x, y, 11, 39, 5, stripes([c_, 'sand6'], 6))
    b.face(4, 12, 1, 30, 18).r(0, 0, 1, 18, 'wood2')
    b.face(75, 12, 1, 30, 18).r(0, 0, 1, 18, 'wood2')
    s = b.face(4, 12, 72, 38, 10)
    for i in range(72):
        y = int(1 + 7 * (1 - ((i - 36) / 36) ** 2))
        s.r(i, y, 1, 1, 'ink3')
        if i % 9 == 5:
            s.r(i - 1, y + 1, 2, 3, 'gold5', 'gold5')
    for x in (36, 48):
        walllamp(f, x, 14, light=False)
    b.light(18, 14, 'gold4', 90, 1)
    b.light(62, 14, 'gold4', 90, 1)
    b.light(41, 18, 'gold3', 50, .6)


@bld('old_shop_c')
def clockmaker(b, v):
    ze = 24
    f = b.wall(0, b.D, b.W, 0, ze, plank('navy2', 2, 8))
    X, Y, W, Hh = shopfront(f, 2, 3, 24, ze - 3, 'wood2', 'gold3', plinth=4)
    for (cx, cy, r) in ((5, 5, 3.5), (13, 4, 2.6), (18, 8, 2.6)):
        f.ell(X + cx, Y + cy, r, r, 'sand6', e=1)
        f.ell(X + cx, Y + cy, r, r, 'gold2', hole=1, e=.8)
        f.r(X + int(cx), Y + int(cy) - 1, 1, 2, 'wood0', e=.5)
        f.r(X + int(cx), Y + int(cy), 2, 1, 'wood0', e=.5)
    guest(f, X + 8, Y + 15, 'navy4', 'stone6')
    shopbars(f, X, Y, W, Hh, 2, 'wood2')
    door(f, 28, 11, 20, 'red2', 'wood3', style='glass')
    X, Y, W, Hh = shopfront(f, 42, 3, 20, ze - 3, 'wood2', 'gold3', plinth=4)
    f.r(X + 5, Y + 1, 6, 14, 'wood3', e=.8)
    f.ell(X + 8, Y + 4, 2.5, 2.5, 'sand6', e=1)
    f.r(X + 7, Y + 8, 2, 4, 'gold4', e=1)
    f.r(X + 13, Y + 9, 3, 5, 'wood3', e=.8)
    r = b.gable_ew(0, 0, b.W, b.D, ze, 37, slate('purple3', 11), over=3, side=3, cap='purple5', eave='gold2')
    # the clock gable
    d = b.dormer(r, 32, b.D + 1, 32, ze - 2, 13, 13, plaster('sand4'), slate('purple3', 12), barge='gold3', side=3)
    clock(d, 16, 15, 9, 10, 8)
    d.r(13, 1, 6, 3, 'gold3')
    gear(d, 3.5, 21, 3, 'gold3')
    gear(d, 28.5, 21, 3, 'gold3')
    chimney(b, 4, 14, 28, 20, 8, 7, pots=1)
    f = b.face(0, b.D, b.W, 0, ze)
    f.r(41, 0, 1, 1, 'ink3')
    b.light(32, 30, 'gold5', 80, .9)
    b.light(14, 12, 'gold4', 60, .8)
    b.light(52, 12, 'gold4', 60, .7)


def arch_mask(w, h, k=1.0):
    Y, X = np.mgrid[0:h, 0:w]
    r = w / 2
    a = r * k
    return (Y + .5 >= a) | (((X + .5 - r) / r) ** 2 + ((Y + .5 - a) / a) ** 2 <= 1)


@bld('old_chapel')
def chapel(b, v):
    wm = block('stone3', 5, 13, 7)
    x0 = 14
    w = b.W - x0
    ze, zr = 27, 53
    f = b.gable_wall(x0, b.D - 6, w, 0, ze, zr, wm)
    cx = w / 2 + 3
    # rose window
    f.ell(cx, 23, 11, 11, 'stone5', n=(0, .8, .5))
    f.ell(cx, 23, 9, 9, 'stone2')
    cols = ['red4', 'gold4', 'cyan4', 'purple5', 'gold4', 'red4', 'cyan4', 'purple5']
    for i in range(8):
        a = i * np.pi / 4 + np.pi / 8
        f.ell(cx + np.cos(a) * 5.7, 23 + np.sin(a) * 5.7, 2.3, 2.3, 'navy2', cols[i], gloss=.8)
    f.ell(cx, 23, 2.6, 2.6, 'navy3', 'gold5', gloss=.8)
    # west door, deep in its arch
    for i, c_ in enumerate(('stone5', 'stone2', 'stone4', 'wood1')):
        m = arch_mask(26 - i * 3, 23 - i * 2 + (0), 1.0)
        f.put(m[:, :], cx - 13 + i * 1.5, f.h - 23 + i * 2, c_)
    m = arch_mask(14, 16)
    f.put(m, cx - 7, f.h - 16, 'wood3')
    for i in (3, 6, 9):
        f.r(cx - 7 + i, f.h - 14, 1, 14, 'wood2')
    f.put(m & (np.mgrid[0:16, 0:14][0] < 6), cx - 7, f.h - 16, 'navy1', 'gold3', gloss=.7)
    f.r(cx - 1, f.h - 10, 1, 10, 'wood1')
    f.r(cx - 10, f.h - 1, 20, 3, 'stone5', n=UP_)
    f.r(cx - 12, f.h + 1, 24, 2, 'stone4', n=UP_)
    # buttress on the right
    q = b.wall(b.W - 7, b.D, 7, 0, 22, block('stone4', 2, 7, 6))
    b.level(b.W - 7, b.D - 6, 7, 6, 22).r(0, 0, 7, 6, 'stone5', n=(0, .6, .8))
    r = b.gable_ns(x0, 0, w, b.D - 6, ze, zr, slate('purple3', 3, 5, 8), over=2, side=3, cap='stone5', barge='stone5', bt=3)
    g = b.face(int(x0 + w / 2) - 3, b.D - 4, 7, zr, 11)
    g.r(3, 0, 2, 11, 'stone5')
    g.r(0, 3, 8, 2, 'stone5')
    # bell tower
    T = 26
    f, _ = b.box(0, b.D - T, T, T, 0, 62, block('stone3', 9, 11, 7))
    quoins(f, 0, 4, 'stone5')
    quoins(f, T - 4, 4, 'stone5')
    f.r(-1, 28, T + 2, 3, 'stone5', n=(0, .5, .8))
    f.r(-1, 30, T + 2, 1, 'stone2')
    f.r(-1, 0, T + 2, 3, 'stone5', n=(0, .5, .8))
    f.r(-1, 3, T + 2, 1, 'stone2')
    m = arch_mask(14, 19)
    f.put(m, 6, 7, 'stone5')
    f.put(arch_mask(10, 17), 8, 9, 'ink1', 'gold1')
    f.ell(13, 17, 4, 4.5, 'gold3', n=(0, .8, .4), gloss=.5)
    f.r(8, 20, 10, 2, 'gold4', gloss=.5)
    f.r(12, 22, 2, 2, 'gold2')
    win(f, 8, 36, 10, 17, 'a', 'stone5', arch=1, mul='rail')
    b.hip(0, b.D - T, T, T, 62, 90, slate('teal3', 3, 5, 7), over=2, cap='teal5')
    g = b.face(T // 2 - 3, b.D - T / 2, 7, 90, 12)
    g.r(3, 0, 1, 12, 'gold4')
    g.r(1, 3, 5, 1, 'gold4')
    g.r(2, 7, 3, 3, 'gold3')
    walllamp(b.face(x0, b.D - 6, w, 0, 30), cx - 16, 12)
    walllamp(b.face(x0, b.D - 6, w, 0, 30), cx + 16, 12, light=False)
    b.light(x0 + cx, 12, 'gold4', 75, .9)
    b.light(x0 + cx, 34, 'coral4', 70, .5)


@bld('old_market')
def market(b, v):
    H = 28
    f = b.wall(0, b.D, b.W, 0, H, brick('brick3', 17))
    n = 5
    aw = 21
    good = [('red4', 'gold4', 'leaf4'), ('cyan4', 'ice4', 'sand6'), ('gold3', 'rust4', 'gold5'), ('leaf4', 'leaf5', 'red4'), ('pink4', 'coral4', 'gold4')]
    for i in range(n):
        x = 6 + i * 24 - 1
        m = arch_mask(aw, 24, .8)
        f.put(arch_mask(aw + 2, 26, .8), x - 1, H - 25, 'sand5', n=(0, .9, .4))
        f.put(m, x, H - 23, 'gold3', e=.75)
        q = m & (np.mgrid[0:24, 0:aw][0] < 7)
        f.put(q, x, H - 23, 'gold2', e=.7)
        f.r(x, H - 23 + 7, aw, 1, 'teal2')
        for k in range(4, aw, 6):
            f.r(x + k, H - 23 + 1, 1, 7, 'teal2')
        # stall: little roof, crates of goods
        c1, c2 = [('red4', 'sand6'), ('navy4', 'sand6'), ('gold4', 'sand6'), ('leaf4', 'sand6'), ('pink4', 'sand6')][i]
        for k in range(0, aw - 4, 4):
            f.r(x + 2 + k, H - 14, 4, 3, c1 if (k // 4) % 2 == 0 else c2, e=.95)
        if i != 2:
            guest(f, x + (6 if i % 2 else 11), H - 4, ['navy4', 'red4', 'sand5', 'purple4', 'teal4'][i], ['wood1', 'gold2', 'ink2', 'brick2', 'stone5'][i])
            shelf(f, x + 1, H - 1, aw - 2, good[i], i, 'wood2', tall=4)
        else:
            f.r(x + 1, H - 12, aw - 2, 12, 'wood2', e=.5)
            for k in (0, 1):
                f.r(x + 1 + k * 10, H - 11, 9, 11, 'gold4', e=.9)
                guest(f, x + 3, H - 1, 'red3', 'wood1')
        f.r(x - 3, H - 14, 3, 14, 'sand4')
        f.r(x - 4, H - 15, 5, 2, 'sand5', n=(0, .5, .8))
    f.r(b.W - 4, H - 14, 3, 14, 'sand4')
    f.r(b.W - 5, H - 15, 5, 2, 'sand5', n=(0, .5, .8))
    # iron and glass roof: low side aisles, high vault in the middle
    r = b.gable_ew(0, 0, b.W, b.D, H, 34, seam('teal3', 8, gl=.3), over=3, side=2, eave='teal4')
    cl = b.wall(8, 60, b.W - 16, 32, 7, plain('teal2'))
    for i in range(2, b.W - 20, 8):
        cl.r(i, 1, 6, 5, 'navy1', 'gold3' if (i // 8) % 4 != 1 else 'gold2', gloss=.8)
    v_ = b.barrel(8, 18, b.W - 16, 42, 39, 49, glass('navy3', 8, 9, 'teal4', 3))
    m = v_.m
    # light from inside leaks up through the glass
    R, X = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    gl = m & (b.gloss[v_.row:v_.row + m.shape[0], b.X + v_.x:b.X + v_.x + v_.w] > .5) & (((X // 8) * 5 + (R // 9) * 3) % 7 > 1)
    v_.put(gl, 0, 0, None, 'gold1')
    v_.put(gl & (((X // 8) + (R // 9) * 2) % 5 == 0), 0, 0, None, 'gold2')
    # front gable sign
    s = b.face(40, b.D + 2, 48, H - 2, 16)
    s.ell(24, 15, 24, 14, 'teal2')
    s.r(0, 13, 48, 3, 'teal2')
    s.ell(24, 15, 24, 14, 'gold3', hole=1.6, n=(0, .5, .8))
    s.ctext(24, 6, 'MARKET', 'gold5', 'gold4', bold=True)
    s.r(0, 14, 48, 2, 'gold3', n=(0, .5, .8))
    for i in range(5):
        b.light(16 + i * 24, 12, ['gold4', 'gold4', 'gold4', 'gold4', 'coral4'][i], 70, .8) if i != 2 else None


@bld('old_cinema')
def cinema(b, v):
    H = 52
    # auditorium behind, foyer in front
    f0, d0 = b.box(4, 0, b.W - 8, 62, 0, 56, brick('brick3', 8), tar('ink4', 5), par=3, cop='sand4')
    vent(b, 20, 20, 53)
    ac(b, 34, 12, 53, 16, 11, 8)
    ac(b, 86, 14, 53, 16, 11, 8)
    vent(b, 112, 40, 53)
    ss = 'sand5'
    f, dk = b.box(0, 58, b.W, b.D - 58, 0, 44, plaster(ss, 1), tar('stone3', 1), par=2, cop='sand6')
    # stepped centre
    for (x, w, h) in ((22, 84, 52), (32, 64, 60), (42, 44, 66)):
        c_ = b.wall(x, b.D, w, 40, h - 40, plaster(ss, 2), foot=0)
        c_.r(0, 0, w, 2, 'sand6', n=(0, .5, .8))
        c_.r(0, 2, w, 1, 'sand3')
        b.level(x, b.D - 5, w, 5, h).r(0, 0, w, 5, 'sand6')
        b.level(x, b.D - 5, w, 5, h).r(0, 4, w, 1, 'sand6', n=(0, .5, .8))
    F = b.face(0, b.D, b.W, 0, 66)
    # flutes with light inside them
    for x in (47, 52, 57, 68, 73, 78):
        F.r(x, 6, 3, 20, 'red2')
        F.r(x + 1, 6, 1, 20, 'coral5', 'coral4')
    for x in (8, 104):
        F.r(x, 24, 16, 14, 'red2')
        F.frame(x, 24, 16, 14, 'gold3')
        for i in range(3):
            F.ell(x + 8, 38, 7 - i * 2, 11 - i * 3, ['gold2', 'gold4', 'red2'][i], ['gold2', 'gold4', None][i])
        F.r(x, 38, 16, 3, ss)
    for x in (0, b.W - 4):
        F.r(x, 22, 4, 44, 'red3')
        F.r(x, 22, 1, 44, 'red4', n=(-.5, .8, 0))
    # foyer
    X, Y, W, Hh = shopfront(F, 28, 42, 72, 24, 'gold2', 'red3', floor='red2', plinth=2)
    F.r(X, Y, W, 8, 'red2', e=.8)
    for i in range(4):
        pendant(F, X + 8 + i * 18, Y + 4, 3)
    F.r(X + 24, Y + 13, 20, 7, 'gold3', e=.9)
    F.r(X + 26, Y + 9, 6, 4, 'sand6', e=1)
    guest(F, X + 36, Y + 14, 'red4', 'wood0', hat='red4')
    guest(F, X + 8, Y + 19, 'navy4', 'gold2')
    guest(F, X + 56, Y + 19, 'teal4', 'wood1')
    for i in range(1, 6):
        F.r(X + i * W // 6, Y, 1 + (i == 3), Hh, 'gold3')
    for i in range(6):
        F.r(X + i * W // 6 + 7, Y + 12, 1, 3, 'gold4')
    for x, c_ in ((8, 'cyan3'), (105, 'pink3')):
        F.frame(x, 43, 15, 19, 'gold3')
        F.r(x + 1, 44, 13, 17, 'sand5', 'gold3')
        F.r(x + 2, 45, 11, 10, c_, st(c_, 0))
        F.ell(x + 7.5, 50, 3, 3, 'sand6', 'gold5')
        F.r(x + 3, 57, 9, 1, 'red2', 'red2')
        F.r(x + 4, 59, 7, 1, 'red2', 'red2')
    # marquee
    mx, mw = 14, 100
    M = b.face(mx, b.D + 6, mw, 27, 16)
    t = b.level(mx, b.D, mw, 6, 43)
    t.r(0, 0, mw, 6, 'red3')
    t.r(0, 0, mw, 1, 'red2')
    M.r(0, 0, mw, 16, 'red3')
    M.r(3, 3, mw - 6, 10, 'sand6', 'gold5')
    M.r(3, 3, mw - 6, 1, 'sand5', 'gold4')
    M.r(3, 12, mw - 6, 1, 'sand5', 'gold4')
    M.ctext(mw / 2, 5, 'THE LONG NIGHT', 'ink1', 'red1', gap=1)
    bulbs(M, 0, 0, mw, 15, 4, 'gold')
    b.face(mx, b.D + 6, mw, 25, 2).r(1, 0, mw - 2, 2, 'gold3', 'gold4')
    # the vertical sign: the thing you see from three streets away
    vx = 55
    V = b.face(vx, b.D + 7, 18, 43, 58)
    V.r(1, 0, 16, 58, 'red2')
    V.r(3, -3, 12, 3, 'red2')
    V.r(6, -6, 6, 3, 'red2')
    V.frame(1, 0, 16, 58, 'gold3')
    V.r(1, 0, 1, 58, 'gold4', n=(-.6, .8, 0))
    V.vtext(9, 3, 'CINEMA', 'sand6', 'gold5', 9, bold=True)
    for j in range(2, 56, 4):
        on = (j // 4) % 3 != 0
        V.r(-1, j, 2, 2, 'gold5', 'gold5' if on else 'gold2')
        V.r(17, j, 2, 2, 'gold5', 'gold5' if not (j // 4) % 3 == 1 else 'gold2')
    V.r(8, -9, 2, 4, 'gold4', 'gold5')
    b.light(64, 30, 'gold4', 110, 1.3)
    b.light(24, 30, 'gold4', 80, .9)
    b.light(104, 30, 'gold4', 80, .9)
    b.light(64, 70, 'coral4', 100, .6)


@bld('old_garage')
def garage(b, v):
    H = 36
    f, dk = b.box(0, 0, b.W, b.D, 0, H, brick('brick3', 23, amt=.26), tar('ink3', 7), par=3, cop='stone4')
    f.fill(block('stone3', 1, 12, 6), 0, H - 6, b.W, 6)
    # the open bay
    x, w, h = 8, 62, 28
    y = H - h
    f.r(x - 3, y - 3, w + 6, h + 3, 'ink4')
    f.r(x - 3, y - 3, w + 6, 1, 'ink6', n=(0, .5, .8))
    f.r(x, y, w, h, 'gold3', e=.7)
    f.r(x, y + 3, w, 13, 'gold4', e=.72)
    f.r(x, y + 3, w, 1, 'ink5', e=.5)
    f.r(x, y + h - 5, w, 5, 'stone4', e=.75)
    f.r(x, y + h - 5, w, 1, 'stone2', e=.7)
    # rolled-up door
    f.r(x, y, w, 3, 'ink6', n=(0, .8, .3))
    f.r(x, y + 2, w, 1, 'ink3')
    # tool wall
    f.r(x + 3, y + 6, 17, 8, 'wood3', e=.7)
    for i, c_ in enumerate(('red4', 'ink7', 'gold2', 'ink8', 'navy4')):
        f.r(x + 4 + i * 3, y + 7, 1, 5 - i % 2, c_, e=.9)
        f.r(x + 4 + i * 3 - (i % 2), y + 7, 2, 1, c_, e=.9)
    f.r(x + 2, y + 18, 19, 5, 'red3', e=.8)
    f.r(x + 2, y + 18, 19, 1, 'red5', e=.9)
    for i in (5, 11, 17):
        f.r(x + i, y + 20, 3, 1, 'gold4', e=.8)
    # car on the lift, its nose toward us
    f.r(x + 27, y + 21, 2, 6, 'ink4', e=.5)
    f.r(x + 48, y + 21, 2, 6, 'ink4', e=.5)
    f.r(x + 25, y + 20, 27, 2, 'gold2', e=.8)
    f.r(x + 28, y + 12, 21, 7, 'teal4', e=.85)
    f.r(x + 31, y + 8, 15, 5, 'teal3', e=.85)
    f.r(x + 32, y + 9, 13, 3, 'navy2', e=.7)
    f.r(x + 29, y + 13, 4, 2, 'gold6', e=1)
    f.r(x + 44, y + 13, 4, 2, 'gold6', e=1)
    f.r(x + 34, y + 15, 9, 2, 'ink3', e=.6)
    f.r(x + 28, y + 18, 5, 3, 'ink1', e=.5)
    f.r(x + 44, y + 18, 5, 3, 'ink1', e=.5)
    # Moss, spanner in hand
    guest(f, x + 55, y + 21, 'navy4', 'stone6', 'skin3')
    f.r(x + 54, y + 21, 6, 5, 'navy3', e=.8)
    f.r(x + 53, y + 15, 1, 5, 'ink8', e=.9)
    for i in (14, 38):
        pendant(f, x + i, y + 3, 2)
    # office side
    door(f, 78, 12, 21, 'teal3', 'sand4', style='panel')
    X, Y, W, Hh = shopfront(f, 96, H - 25, 26, 20, 'sand4', 'gold4', plinth=2)
    shelf(f, X, Y + 7, W, ['red4', 'cyan4', 'gold3', 'ink8'], 5)
    f.r(X + 3, Y + 11, 12, 6, 'wood3', e=.8)
    f.r(X + 5, Y + 8, 6, 4, 'cyan4', e=.8)
    shopbars(f, X, Y, W, Hh, 2, 'sand4')
    # tyres
    for i, (tx, n) in enumerate(((73, 3), (123, 2))):
        for k in range(n):
            f.r(tx - 4, H - 5 - k * 5 + 2, 9, 5, 'ink2', n=(0, .9, .3))
            f.r(tx - 3, H - 5 - k * 5 + 2, 7, 1, 'ink4', n=(0, .5, .8))
        f.r(tx - 3, H - 8 - (n - 1) * 5 + 2 + 2, 7, 1, 'ink1')
    # MOSS on the roof edge
    S = b.face(66, b.D, 60, H - 1, 19)
    for i in (4, 29, 54):
        S.r(i, 14, 2, 6, 'ink3')
    S.r(0, 0, 60, 16, 'ink2')
    S.frame(0, 0, 60, 16, 'rust3')
    S.r(0, 0, 60, 1, 'rust4', n=(0, .5, .8))
    neontext(S, 5, 4, 'MOSS', 'gold', bold=True, gap=2)
    # spanner
    S.r(42, 7, 12, 2, 'ink8', 'coral4')
    S.r(52, 5, 4, 2, 'ink8', 'coral4')
    S.r(52, 9, 4, 2, 'ink8', 'coral4')
    S.r(40, 6, 3, 4, 'ink8', 'coral4')
    # roof
    skylight(b, 14, 14, 33, 38, 16, 5, 'w')
    tank(b, 100, 26, 33, 11, 14, 7, 'wood3')
    ac(b, 68, 14, 33, 14, 10)
    for x_, y_ in ((66, 44), (78, 48)):
        t = b.level(x_, y_, 12, 10, 36)
        t.ell(6, 5, 6, 5, 'ink2')
        t.ell(6, 5, 5, 4, 'ink4')
        t.ell(6, 5, 2.5, 2, 'ink1')
    walllamp(f, 76, 8)
    b.light(22, 18, 'gold4', 110, 1.3)
    b.light(54, 18, 'gold4', 110, 1.2)
    b.light(108, 16, 'gold4', 60, .8)
    b.light(98, 44, 'gold3', 70, .6)


@bld('old_belltower')
def belltower(b, v):
    # low stone base
    f, dk = b.box(0, 0, b.W, b.D, 0, 22, block('stone3', 3, 14, 7), tar('stone4', 1), par=2, cop='stone5')
    m = arch_mask(20, 19, .9)
    f.put(arch_mask(26, 21, .9), 19, 1, 'stone5', n=(0, .9, .4))
    f.put(m, 22, 3, 'wood2')
    for i in range(3, 20, 4):
        f.r(22 + i, 6, 1, 16, 'wood1')
    f.put(m & (np.mgrid[0:19, 0:20][0] < 8), 22, 3, 'navy1', 'gold3', gloss=.7)
    f.r(31, 5, 2, 17, 'wood1')
    win(f, 5, 7, 9, 10, 'a', 'stone5', arch=1, mul='two')
    win(f, 50, 7, 9, 10, 'a', 'stone5', arch=1, mul='two')
    walllamp(f, 17, 9)
    walllamp(f, 47, 9, light=False)
    # shaft
    x, w = 10, 44
    y0 = 8
    f, _ = b.box(x, y0, w, w, 20, 72, brick('brick3', 41, 9, 4, .22), tar('stone3'))
    H = 72
    for q in (0, w - 7):
        f.fill(brick('brick4', 3, 8, 4), q, 0, 7, H)
        f.shade(q + (6 if q == 0 else 0), 0, 1, H, -1)
    for q in (0, w - 7):
        for j in range(10, H, 26):
            f.r(q - 1, j, 9, 3, 'stone5', n=(0, .6, .7))
            f.r(q - 1, j + 3, 9, 1, 'stone2')
    f.r(7, 38, 30, 2, 'stone4', n=(0, .6, .7))
    win(f, 17, 46, 10, 16, 'w', 'stone5', arch=1, mul='rail')
    # clock
    f.r(5, 1, 34, 35, 'stone4')
    f.frame(5, 1, 34, 35, 'stone5', 2, n=(0, .7, .6))
    f.r(5, 35, 34, 1, 'stone2')
    for (cx, cy) in ((9, 5), (35, 5), (9, 32), (35, 32)):
        f.ell(cx, cy, 2, 2, 'gold3', gloss=.4)
    clock(f, 22, 18.5, 14, 11, 7)
    # belfry
    z = 92
    f.r(-2, -3, w + 4, 4, 'stone5', n=(0, .6, .7))
    f.r(-2, 1, w + 4, 1, 'stone2')
    b.level(x - 2, y0 - 2, w + 4, w + 2, z + 3).r(0, 0, w + 4, w + 2, 'stone5')
    f, _ = b.box(x + 3, y0 + 3, w - 6, w - 6, z + 3, 18, brick('brick4', 5), tar('stone3'))
    for i in range(3):
        a = arch_mask(9, 15)
        f.put(a, 3 + i * 12, 2, 'ink1', 'gold1')
        if i == 1:
            f.ell(3 + i * 12 + 4.5, 9, 3.4, 4, 'gold4', 'gold2', gloss=.5)
            f.r(3 + i * 12 + 1, 12, 7, 2, 'gold4', 'gold2', gloss=.5)
        f.r(3 + i * 12, 14, 9, 1, 'stone5')
        f.r(3 + i * 12, 16, 9, 1, 'stone4')
    b.hip(x + 3, y0 + 3, w - 6, w - 6, z + 21, z + 60, slate('teal3', 6, 5, 8), over=3, cap='teal5')
    g = b.face(x + w // 2 - 3, y0 + w // 2, 7, z + 59, 15)
    g.r(3, 0, 1, 15, 'gold4')
    g.ell(3.5, 10, 2.5, 2.5, 'gold4', gloss=.6)
    g.r(1, 3, 6, 1, 'gold4')
    g.r(5, 2, 2, 3, 'gold4')
    b.light(32, 12, 'gold4', 70, .9)
    b.light(32, 74, 'gold5', 110, .9)


@bld('old_police')
def police(b, v):
    H = 44
    f, dk = b.box(0, 0, b.W, b.D, 0, H, brick('brick3', 13, amt=.22), tar('ink4', 2), par=3, cop='stone5')
    f.fill(block('stone4', 3, 12, 6), 0, H - 7, b.W, 7)
    quoins(f, 0, 4, 'stone5', H - 8)
    quoins(f, b.W - 4, 4, 'stone5', H - 8)
    wins(f, 9, 5, 12, 13, 66, 0, ['wb'], fr='stone6', lintel='stone5')
    win(f, 9, 24, 14, 13, 'a', 'stone6', mul='three', lintel='stone5')
    win(f, 73, 24, 14, 13, 'p', 'stone6', mul='three', lintel='stone5')
    # stone porch
    p, pt = b.box(31, b.D - 2, 34, 6, 0, 26, block('stone4', 8, 10, 6), plain('stone5'))
    p.r(0, 0, 34, 2, 'stone6', n=(0, .5, .8))
    p.r(8, 5, 18, 21, 'stone2')
    door(p, 10, 14, 19, 'navy3', 'stone5', style='double')
    g = b.gable_wall(29, b.D + 4, 38, 26, 27, 37, block('stone4', 3, 12, 6), foot=0)
    b.gable_ns(29, b.D - 6, 38, 10, 27, 37, slate('ink4'), over=1, side=2, barge='stone6', bt=2)
    g.ctext(19, 6, 'POLICE', 'navy1', None, font=3)
    f.r(30, 1, 36, 5, 'stone5')
    policelamp(b, 28, b.D + 4, 14)
    policelamp(b, 67, b.D + 4, 14)
    hut(b, 10, 14, 41, 18, 13, 14)
    aerial(b, 80, 20, 41, 24, 'ink6')
    dish(b, 66, 26, 41)
    skylight(b, 40, 18, 41, 16, 12, 4, 'a')
    b.light(28, 18, 'navy5', 80, 1.2)
    b.light(67, 18, 'navy5', 80, 1.2)


def policelamp(b, x, y, z=14, own=False):
    """the blue lamp on a post"""
    f = b.face(x - 4, y, 9, 0, z + 12)
    f.r(3, 9, 3, z + 3, 'ink3')
    f.r(1, z + 10, 7, 2, 'ink3')
    f.r(1, 1, 7, 8, 'navy5', 'navy4', own=own, gloss=.6)
    f.r(2, 2, 3, 6, 'navy6', 'navy6', own=own, gloss=.6)
    f.r(0, 0, 9, 1, 'ink3')
    f.r(3, -2, 3, 2, 'ink3')
    f.r(1, 9, 7, 1, 'ink3')

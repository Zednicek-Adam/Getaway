"""The houses the story is about: a branch of Voss Bank in every district, the respray shops, the station, Stonegate and the tunnels."""
import numpy as np

from bld_kit import block, brick, clap, corr, logs, panel, plain, plaster, seam, slate, snow, tar, tile
from bld_parts import *  # noqa: F401,F403

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


# ---------------------------------------------------------------- Voss Bank
# Always the same bank: four white columns, a gold door, an eye that never closes. Only the walls behind it change.
LOOK = {
    'old': dict(wall=lambda: brick('brick3', 3), roof=lambda: tar('ink3', 2), cop='stone4', trim='sand5'),
    'docks': dict(wall=lambda: brick('navy3', 5), roof=lambda: tar('ink3', 6), cop='stone4', trim='stone5'),
    'frost': dict(wall=lambda: logs('wood3', 4), roof=lambda: snow(5, 3), cop='ice6', trim='wood5'),
    'foundry': dict(wall=lambda: corr('rust3', 7), roof=lambda: seam('ink4', 9, 2), cop='rust4', trim='concrete5'),
    'neon': dict(wall=lambda: panel('purple2', 3, 14, 12, gl=.4), roof=lambda: tar('purple1', 4), cop='purple4', trim='pink4'),
    'beach': dict(wall=lambda: plaster('coral5', 5), roof=lambda: tile('teal4', 3), cop='sand6', trim='sand6'),
    'desert': dict(wall=lambda: plaster('sand3', 8, .2), roof=lambda: plaster('sand4', 9), cop='sand5', trim='wood3'),
    'garden': dict(wall=lambda: block('stone5', 9), roof=lambda: slate('teal3', 6), cop='stone6', trim='gold4'),
}


def branch(b, region):
    k = LOOK[region]
    W, D, H = b.W, b.D, b.H - 8
    f, deck = b.box(0, 0, W, D - 8, 0, H, k['wall'](), k['roof'](), par=3, cop=k['cop'])
    for x, s in ((6, 'w'), (W - 21, 'a')):
        win(f, x, 14, 15, 18, s, k['trim'], arch=.4, mul='grid')
    # what the bank is for, under glass
    skylight(b, 14, 14, H - 3, 30, 16, 5, 'w')
    vent(b, W - 18, 16, H - 3)
    ac(b, W - 40, 12, H - 3)
    # porch
    x0, w = 26, W - 52
    p = b.face(x0, D - 7, w, 0, H - 2)
    p.r(0, 0, w, H - 2, 'stone3')
    p.r(3, 5, w - 6, H - 10, 'gold2', 'gold1', e=.6)
    p.r(3, 5, w - 6, 8, 'gold3', 'gold2', e=.7)
    mid = w // 2
    p.r(mid - 11, 9, 22, H - 11, 'gold1')
    p.r(mid - 9, 11, 18, H - 13, 'gold4', 'gold3', e=1)
    p.r(mid - 1, 11, 2, H - 13, 'gold2')
    p.ell(mid - 4, 25, 1.6, 1.6, 'gold6', 'gold6')
    p.ell(mid + 4, 25, 1.6, 1.6, 'gold6', 'gold6')
    for x in (8, w - 20):
        p.r(x, 13, 12, 16, 'navy1', 'navy1', e=.8)
        p.r(x + 1, 14, 10, 6, 'gold5', 'gold4', e=.9)
    for s in range(3):
        q = b.level(x0 - 4 + s, D - 7 + s * 2, w + 8 - 2 * s, 5, 4 - s * 1.5)
        q.r(0, 0, w + 8 - 2 * s, 5, 'stone6' if s % 2 == 0 else 'stone5')
    for i in range(4):
        x = x0 + 3 + i * (w - 6) / 3
        c = b.cyl(x, D - 3, 4, 3, H - 9, plain('stone6'), None, foot=0)
        for u in (2, 5):
            c.r(u, 0, 1, H - 5, 'stone5', n=(.3, .9, 0))
        c.r(-1, -1, 10, 3, 'stone6', n=(0, .7, .6))
        c.r(-1, H - 8, 10, 3, 'stone6', n=(0, .7, .6))
    e = b.face(x0 - 6, D + 1, w + 12, H - 7, 12)
    e.r(0, 0, w + 12, 12, 'stone5')
    e.r(0, 0, w + 12, 2, 'stone6', n=(0, .5, .8))
    e.r(0, 11, w + 12, 1, 'stone3')
    e.ctext((w + 12) / 2, 3, 'VOSS BANK', 'ice6', 'ice5', bold=True, gap=1, own=True)
    b.gable_ns(x0 - 6, D - 12, w + 12, 12, H + 4, H + 20, k['roof'](), over=1, side=2, barge='stone6', bt=3)
    b.gable_wall(x0 - 3, D + 1, w + 6, H + 4, H + 5, H + 18, plain('stone4'), foot=0)
    o = b.face(W // 2 - 12, D + 3, 24, H + 3, 24)
    eye(o, 12, 13, 8)
    b.light(W // 2, 20, 'gold4', 90, 1.0)
    b.light(W // 2, H + 12, 'ice4', 60, .8, own=True)
    # a little of the district
    g = b.face(0, D - 8, W, 0, H)
    if region == 'neon':
        neon(b.face(0, D - 7, W, H - 12, 10), np.ones((1, 22), bool), 2, 4, 'pink')
        neon(b.face(0, D - 7, W, H - 12, 10), np.ones((1, 22), bool), W - 24, 4, 'cyan')
        b.light(10, H - 6, 'pink4', 50, .7)
    elif region == 'garden':
        ivy(g, 1, 4, 6, 30, 3)
        ivy(g, W - 7, 2, 6, 34, 5)
    elif region == 'frost':
        drip(g, 0, 0, 24, 4)
        drip(g, W - 24, 0, 24, 6)
    elif region == 'foundry':
        pipe(g, 2, 2, H - 4, 'rust2')
        gear(b.face(W - 30, D - 7, 22, 2, 22), 14, 14, 6)
    elif region in ('beach', 'old', 'docks', 'desert'):
        for x in (3, W - 17):
            planter(b, x, D - 6, 0, 14, 5, 'wood3', {'beach': 'pink4', 'old': 'red4', 'docks': 'teal4', 'desert': 'olive4'}[region])
    if region == 'beach':
        flag(b, 6, 20, H, 20, 'coral4', 'sand6')


for _r in LOOK:
    REG[f'bank_{_r}'] = ((lambda r: lambda b, v: branch(b, r))(_r), 1)


# ---------------------------------------------------------------- respray
@bld('spray')
def spray(b, v):
    """One big open door with every colour in it"""
    W, D, H = b.W, b.D, 32
    f, deck = b.box(0, 0, W, D - 2, 0, H, brick('concrete3', 4), tar('ink3', 5), par=3, cop='concrete5')
    # the wall has been used to test nozzles
    for x, y, r, c in ((9, 20, 6, 'pink4'), (17, 12, 4, 'cyan4'), (6, 9, 4, 'gold4'), (W - 11, 18, 6, 'teal4'), (W - 18, 10, 4, 'coral4'), (W - 6, 9, 3, 'purple4')):
        f.ell(x, y, r, r * .8, c)
        f.r(x, y, 1, r + 3, c)
        f.r(x + 2, y, 1, r, c)
    w = 58
    x0 = (W - w) // 2
    d = b.face(x0, D - 1, w, 0, 27)
    d.r(0, 0, w, 27, 'ink1')
    for i, c in enumerate(('red', 'coral', 'gold', 'leaf', 'teal', 'cyan', 'purple', 'pink')):
        d.r(2 + i * 7, 3, 7, 22, f'{c}3', f'{c}3', e=.9)
        d.r(2 + i * 7, 3, 7, 6, f'{c}5', f'{c}4', e=1)
    d.r(16, 15, 26, 8, 'ink3')          # somebody's car, half done
    d.r(20, 11, 17, 5, 'ink4')
    d.r(16, 15, 12, 8, 'pink4', 'pink2')
    d.r(22, 12, 6, 3, 'ice5')
    d.r(30, 12, 5, 3, 'ice4')
    for x in (19, 35):
        d.ell(x + 1, 23, 3, 3, 'ink1')
    d.frame(0, 0, w, 27, 'gold4', 2)
    for i in range(0, w, 8):
        d.r(i, 0, 4, 2, 'ink2')
    s = b.face(x0 - 2, D + 1, w + 4, H - 6, 15)
    s.r(0, 0, w + 4, 15, 'ink1')
    s.frame(0, 0, w + 4, 15, 'ink4', 1)
    x = 5
    for ch, c in zip('SPRAY', ('pink', 'gold', 'cyan', 'coral', 'leaf')):
        x += neontext(s, x, 4, ch, c, bold=True, sc=1) + 4
    b.light(W // 2, 12, 'pink4', 80, 1)
    b.light(W // 2 - 26, 14, 'cyan4', 60, .8)
    vent(b, 16, 14, H - 3, 12, 5)
    vent(b, W - 20, 12, H - 3, 9, 4)
    for i, c in enumerate(('red4', 'gold4', 'cyan4')):
        b.cyl(W - 12 + (i % 2) * 7, D - 2 - i * 3, 3, 0, 7, plain(c), None)


# ---------------------------------------------------------------- station
@bld('station')
def station(b, v):
    W, D, H = b.W, b.D, 34
    wall = brick('brick3', 8)
    f, _ = b.box(0, 0, W, D - 12, 0, H, wall, slate('teal2', 3), par=0)
    b.gable_ew(0, 0, W, D - 12, H, H + 16, slate('teal3', 4), over=3, side=2, cap='gold3')
    for i in range(7):
        x = 8 + i * 27
        if 60 < x < 116:
            continue
        win(f, x, 7, 16, 22, 'wawdaw.'[i], 'sand5', arch=.5, mul='grid')
    # the middle: a hall with a clock
    c = b.wall(62, D - 10, 68, 0, H + 14, wall)
    b.gable_ns(62, D - 26, 68, 16, H + 14, H + 32, slate('teal3', 6), over=2, side=3, barge='sand6', bt=3)
    b.gable_wall(65, D - 9, 62, H + 14, H + 15, H + 29, plain('brick4'), foot=0)
    for x in (6, 26, 46):
        c.r(x, 20, 16, H - 7, 'sand5')
        c.r(x + 2, 22, 12, H - 9, 'gold3', 'gold3', e=1)
        c.r(x + 2, 22, 12, 7, 'gold5', 'gold5', e=1)
        c.r(x + 7, 22, 2, H - 9, 'wood2')
    k = b.face(82, D - 7, 28, H + 4, 28)
    clock(k, 14, 13, 10, 11, 50, own=True)
    # canopy
    g = b.level(14, D - 9, W - 28, 10, 22)
    g.r(0, 0, W - 28, 10, 'teal2', gloss=.5)
    for x in range(0, W - 28, 9):
        g.r(x, 0, 1, 10, 'teal4')
    e = b.face(14, D + 1, W - 28, 18, 4)
    e.r(0, 0, W - 28, 4, 'teal4')
    for x in range(1, W - 28, 6):
        e.r(x, 3, 3, 1, 'gold4', 'gold4')
    for x in (18, 54, W - 58, W - 22):
        b.face(x, D, 3, 0, 18).r(0, 0, 3, 18, 'teal2')
    s = b.face(58, D + 2, 76, 20, 11)
    sign(s, 0, 0, 76, 11, 'CENTRAL', 'sand6', 'navy1', 'gold4', 'gold5', bold=True, gap=2)
    b.light(W // 2, 16, 'gold4', 110, 1.1)
    b.light(28, 14, 'gold4', 60, .7)
    b.light(W - 28, 14, 'gold4', 60, .7)


# ---------------------------------------------------------------- Stonegate
@bld('prison')
def prison(b, v):
    W, D, H = b.W, b.D, 34
    stone = block('concrete3', 5, 16, 8, .3)
    # the yard goes all the way round
    y = b.level(4, 4, W - 8, D - 16, 0)
    y.fill(plaster('sand3', 4, .3))
    # the block itself, far back
    f, dk = b.box(48, 8, W - 96, 62, 0, 48, block('stone3', 7, 14, 8, .3), tar('ink3', 8), par=4, cop='concrete5')
    for j in range(2):
        for i in range(15):
            x = 8 + i * 14
            f.r(x, 9 + j * 17, 9, 10, 'ink1')
            f.r(x + 1, 10 + j * 17, 7, 8, 'gold3' if (i * 7 + j * 5) % 4 == 0 else 'navy1', 'gold2' if (i * 7 + j * 5) % 4 == 0 else None, e=.7)
            for q in (2, 4, 6):
                f.r(x + q, 10 + j * 17, 1, 8, 'ink3')
    for x in (90, 150, 210):
        ac(b, x, 26, 44)
    aerial(b, 72, 24, 44, 18)
    # the wall round it
    for x0, y0, w, h in ((0, 0, W, 7), (0, 0, 7, D - 7), (W - 7, 0, 7, D - 7)):
        t = b.level(x0, y0, w, h, H) if y0 or h > 7 else b.level(x0, y0, w, h, H)
        t.fill(plain('concrete5'))
    t = b.level(0, D - 14, W, 8, H)
    t.fill(plain('concrete5'))
    w = b.wall(0, D - 6, W, 0, H, stone)
    for x in range(0, W, 8):
        w.r(x, 0, 4, 2, 'concrete6')
    wire = b.face(0, D - 9, W, H, 8)
    for x in range(0, W - 6, 6):
        wire.ell(x + 4, 4, 3.4, 3.4, 'ink7', hole=1)
    # gate
    g = b.face(W // 2 - 26, D - 4, 52, 0, 44)
    g.fill(block('concrete4', 3, 12, 8, .25))
    g.r(0, 0, 52, 3, 'concrete6', n=(0, .5, .8))
    g.r(8, 14, 36, 30, 'ink1')
    for x in range(10, 44, 5):
        g.r(x, 14, 2, 30, 'ink6', gloss=.6)
    for yy in (20, 32):
        g.r(8, yy, 36, 2, 'ink5')
    g.ctext(26, 5, 'STONEGATE', 'sand6', 'gold4', font=3)
    for x in (4, 47):
        g.ell(x, 18, 2, 2, 'red5', 'red5', own=True)
    # towers
    for x in (4, W - 36):
        tw, _ = b.box(x, D - 36, 32, 32, 0, 62, block('concrete4', x, 10, 8, .3), tar('ink3', 1), par=0)
        tw.r(4, 8, 24, 13, 'ink1')
        tw.r(5, 9, 22, 11, 'gold4', 'gold4', e=1, own=True)
        tw.r(15, 9, 2, 11, 'ink2')
        tw.r(8, 13, 5, 7, 'ink2', e=1)
        for yy in (30, 42):
            tw.r(13, yy, 6, 8, 'ink1')
        b.hip(x - 3, D - 39, 38, 38, 62, 76, slate('navy2', 3), over=2)
        l_ = b.face(x + 10, D - 2, 12, 56, 9)
        l_.ell(6, 4, 4, 4, 'ice6', 'ice6', own=True)
        b.light(x + 16, 60, 'ice4', 150, 1.3, own=True)
    b.light(W // 2, 26, 'gold4', 90, .9, own=True)


# ---------------------------------------------------------------- tunnels
def hill(b, x, y, w, d, h, seed=0, col='olive2'):
    b.hip(x, y, w, d, 4, h, plaster(col, seed, .5), over=0)


@bld('tunnel_n')
def tunnel_n(b, v):
    W, D, H = b.W, b.D, 34
    f, t = b.box(0, 0, W, D - 4, 0, H, block('stone3', 4, 12, 8, .35), plaster('olive2', 3, .5), par=0)
    f.r(0, 0, W, 4, 'stone5', n=(0, .5, .8))
    f.ell(W / 2, 26, 25, 21, 'stone5')
    f.r(7, 26, 50, H, 'stone5')
    f.ell(W / 2, 26, 22, 18, 'ink0')
    f.r(10, 26, 44, H, 'ink0')
    for k, c in enumerate(('ink1', 'gold0', 'gold1')):
        f.ell(W / 2, 28 + k * 2, 14 - k * 4, 10 - k * 3, c, c if k else None, e=.6)
    for i in range(3):
        f.r(W // 2 - 8 + i * 7, 14, 3, 2, 'gold5', 'gold5', own=True)
    b.light(W // 2, 20, 'gold4', 70, .8, own=True)


def lid(b, side):
    """Seen from behind: a mound, a parapet and a lamp"""
    W, D, H = b.W, b.D, 22
    f, t = b.box(2, 2, W - 4, D - 4, 0, H, block('stone3', 6, 12, 8, .35), plaster('olive2', 5, .5), par=3, cop='stone5')
    f.r(0, 0, f.w, 3, 'stone5', n=(0, .5, .8))
    for x in (8, f.w - 14):
        f.r(x, 8, 6, 5, 'gold4', 'gold4', own=True)
    b.light(W // 2, 14, 'gold4', 60, .7, own=True)


REG['tunnel_s'] = (lambda b, v: lid(b, False), 1)
REG['tunnel_side'] = (lambda b, v: lid(b, True), 1)

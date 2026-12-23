"""Downtown: height, glass and money. And over all of it a white tower with one eye open."""
import numpy as np

from bld_kit import C, RGB, block, brick, corr, glass, h2, hedge, panel, plain, plank, seam, slate, st, stripes, tar, tile
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_
from bld_old import arch_mask, cornice, quoins
from bld_grid import arc, ball, lightup, nround, parasol, roofeye

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


# --------------------------------------------------------------------- helpers
def curtain(col='navy2', fh=9, pw=6, bar='navy4', slab='navy3', seed=0, gl=.8):
    """curtain wall: a slab edge under every floor, thin mullions, panes of slightly different glass"""
    k, i = split(col)

    def m(u, v):
        a, b = u % pw, v % fh
        h = h2(u // pw, v // fh, seed)
        idx = np.where(h < .3, i - 1, np.where(h > .8, i + 1, i))
        big = (u + v) % 46
        idx = np.where((big > 38) & (h2(u // 46, v // 60, seed + 1) < .6), idx + 1, idx)
        code = RID[k] * 16 + np.clip(idx, 0, len(P[k]) - 1)
        s_ = b >= fh - 2
        code = np.where(a == 0, C(st(bar, -1)), code)
        code = np.where(s_, C(slab), code)
        code = np.where(b == fh - 2, C(st(slab, 1)), code).astype(np.int16)
        z = np.zeros(u.shape, np.float32)
        return code, np.where(a == 0, .25, 0) - np.where(a == pw - 1, .2, 0), np.where(b == fh - 1, .3, 0) - np.where(b == fh - 2, .3, 0), np.where(s_ | (a == 0), .3, gl).astype(np.float32)
    return m


def offices(f, x, y, cols, rows, ww, wh, dx, dy, seed=0, dens=.55, ramp='gold', alt='cyan', glass_=None, own=False, hot=()):
    """lit windows the way an office block really looks at night: whole floors, runs of three, one person late.
    With glass_ the panes are painted too, otherwise only light is added."""
    for j in range(rows):
        q = h2(j, 5, seed)
        mode = 'full' if q < .13 or j in hot else 'dark' if q > .86 else 'mix'
        i = 0
        while i < cols:
            r, r2 = h2(i, j, seed), h2(i + 31, j, seed + 7)
            n = 1 + int(r2 * 4) if mode != 'dark' else 1
            on = mode == 'full' or r < (dens if mode == 'mix' else .1)
            rr = alt if h2(j, i, seed + 2) < .12 else ramp
            for k in range(i, min(cols, i + n)):
                xx, yy = round(x + k * dx), round(y + j * dy)
                if glass_:
                    f.r(xx, yy, ww, wh, glass_, gloss=.8)
                    f.r(xx, yy, ww, 1, st(glass_, -1), gloss=.8)
                    f.pts([(xx + ww - 2, yy + 1), (xx + ww - 3, yy + 2)], st(glass_, 1), gloss=.8)
                if on:
                    t = h2(k, j, seed + 3)
                    hi = 4 if t > .3 else 3
                    f.r(xx, yy, ww, wh, None, f'{rr}{hi}', own=own)
                    f.r(xx, yy + wh - max(1, wh // 3), ww, max(1, wh // 3), None, f'{rr}{hi - 1}', own=own)
                    if t > .9:
                        f.r(xx + ww // 2, yy + wh - 4, 2, 4, None, f'{rr}0', own=own)
                    elif t < .12:
                        for yy2 in range(yy + 1, yy + wh, 2):
                            f.r(xx, yy2, ww, 1, None, f'{rr}2', own=own)
                    elif t < .2:
                        f.r(xx, yy, ww, wh // 2, None, f'{rr}1', own=own)
            i += n


def uplight(f, xs, yb, h, ramp='gold', spread=.32, hi=1):
    """lamps at the foot of a wall: light only, painted on what is there"""
    b = f.b
    for cx in xs:
        for j in range(h):
            w = 1.5 + j * spread
            g = hi if j < h * .3 else hi - 1 if j < h * .65 else hi - 2
            for s, dg in ((w, 0), (w * .5, 1 if j < h * .5 else 0)):
                x0, x1 = int(round(cx - s)), int(round(cx + s))
                r_ = f.row + int(yb) - 1 - j
                a, z = max(0, b.X + f.x + max(0, x0)), b.X + f.x + min(f.w, x1)
                if 0 <= r_ < b.fh and z > a:
                    new = np.array(RGB(f'{ramp}{max(0, g + dg)}'), np.uint8)
                    q = b.gl[r_, a:z]
                    ok = (b.col[r_, a:z] >= 0) & (q.astype(int).sum(-1) < int(new.astype(int).sum()))
                    q[ok] = new
                    b.own[r_, a:z][ok] = False


def beacon(b, x, y, z, h=20, col='ink6', lamp='red'):
    f = b.face(x - 2, y, 5, z, h)
    f.r(1, 4, 3, h - 4, st(col, -2))
    f.r(2, 4, 1, h - 4, col)
    for j in range(8, h - 2, 6):
        f.r(0, j, 5, 1, st(col, -1))
    f.r(1, 0, 3, 4, f'{lamp}4', f'{lamp}5')
    f.r(1, 0, 1, 1, f'{lamp}6', f'{lamp}6')


def tree(b, x, y, z, r=7, col='leaf3', h=8):
    b.face(x - 1, y, 2, z, h).r(0, 0, 2, h, 'wood2')
    f = b.face(x - r, y + 1, 2 * r, z + h - 2, 2 * r)
    ramp, i = split(col)
    ball(f, r, r, r, ramp)
    f.ell(r - 1, r - 2, r * .6, r * .5, f'{ramp}4', n=(0, .3, .9))
    f.ell(r - 2, r - 3, r * .28, r * .24, f'{ramp}5', n=(0, .2, 1))


def revolving(f, x, w=16, h=20, fr='gold3', ramp='gold'):
    """glass drum door"""
    y = f.h - h
    f.r(x - 1, y - 3, w + 2, 3, fr, n=(0, .8, .5), gloss=.4)
    q, nz = nround(w)
    for i in range(w):
        f.r(x + i, y, 1, h, 'navy2', f'{ramp}{3 if abs(q[i]) < .7 else 2}', n=(q[i], nz[i], 0), gloss=.8)
    for i in (0, w // 3, w // 2, w - 1 - w // 3 + 1, w - 1):
        f.r(x + i, y, 1, h, fr, gloss=.4)
    f.r(x + 1, y, w - 2, 1, None, f'{ramp}5')


# ------------------------------------------------------------------ the towers
@bld('voss_tower')
def voss(b, v):
    """White knives round one eye. Everything on it has its own power except the woman at the top."""
    W, D = b.W, b.D
    cx = W // 2
    # podium: polished, rounded, nothing to hold on to
    f = b.rbox(0, 0, W, D, 0, 30, 26, plain('ink8', .5), panel('ink7', 5, 24, 24, .25, .3), 'ink9')
    f.band(0, 2, 'ink9', nz=.8, gloss=.5)
    f.band(5, 1, 'cyan5', 'cyan5', own=True)
    f.band(6, 1, 'ink6')
    f.band(10, 15, 'navy0', 'cyan0', gloss=.9, own=True)
    f.band(10, 2, 'navy1', 'cyan2', gloss=.9, own=True)
    f.band(27, 3, 'ink4')
    f.band(27, 1, 'ice5', 'cyan4', own=True)
    for i in range(4, W, 8):
        f.band(8, 18, 'ink9' if (i // 8) % 3 else 'ink7', None, i, i + 2, gloss=.4)
    # deck: the stolen light of nine districts runs in along these lines
    dk = b.level(0, 0, W, D, 30)
    ty = 112
    for (x0, y0, x1, y1) in ((8, 150, 60, 116), (184, 150, 132, 116), (40, 156, 78, 118), (152, 156, 114, 118), (6, 96, 34, 92), (186, 96, 158, 92), (6, 50, 36, 66), (186, 50, 156, 66), (20, 10, 60, 44), (172, 10, 132, 44), (4, 122, 46, 104), (188, 122, 146, 104)):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n):
            a = i / (n - 1)
            xx, yy = round(x0 + (x1 - x0) * a), round(y0 + (y1 - y0) * a)
            dk.r(xx - 1, yy - 1, 4, 4, 'ink5')
        for i in range(n):
            a = i / (n - 1)
            xx, yy = round(x0 + (x1 - x0) * a), round(y0 + (y1 - y0) * a)
            dk.r(xx, yy, 2, 2, 'cyan4', 'cyan5' if (i // 7) % 3 else 'ice6', own=True)
    for (x, y) in ((8, 150), (184, 150), (40, 156), (152, 156), (6, 96), (186, 96), (6, 50), (186, 50), (20, 10), (172, 10), (4, 122), (188, 122)):
        dk.ell(x + 1, y + 1, 4, 4, 'ink3')
        dk.ell(x + 1, y + 1, 2.4, 2.4, 'cyan5', 'cyan6', own=True)
    # outer blades, middle blades, core: each tier cut at a slant
    tiers = [(28, 18, 60, 100, 62, 128, 7), (46, 20, 52, 106, 132, 206, 6)]
    for (x, w, y0, y1, za, zb, p) in tiers:
        for s in (0, 1):
            xx = x if s == 0 else W - x - w
            top = (lambda X: za + (zb - za) * X / w) if s == 0 else (lambda X: zb - (zb - za) * X / w)
            b.field(xx, y0, w, y1 - y0, lambda X, Y: top(X) + 0 * Y, plain('ink8', .4), ss=2)
            zmax = int(max(za, zb))
            g = b.face(xx, y1, w, 28, zmax - 28)
            X = np.arange(w) + .5
            m = (zmax - np.arange(zmax - 28) - .5)[:, None] <= top(X)[None]
            g.fill(fins(p, s), mask=m, uo=0)
            edge = m & ~np.pad(m, ((3, 0), (0, 0)))[:-3]
            g.put(edge, 0, 0, 'ink9', n=(-.4 if s == 0 else .4, .5, .7), gloss=.4)
            line = 10 if s == 0 else w - 11
            g.put(m[:, line:line + 1] & (np.arange(zmax - 28)[:, None] % 40 > 6), line, 0, 'ice5', 'cyan4', own=True)
            for k in range(7 if w > 18 else 3):
                yy = 40 + int(h2(k, s, x) * (zmax - 90))
                xw = p * int(h2(k, s, x + 1) * (w // p)) + 3
                if m[min(yy, zmax - 29), min(xw, w - 1)]:
                    g.r(xw, yy, p - 3, 4, 'navy2', 'cyan3', own=True, gloss=.8)
    cw, cy0, H = 60, 44, 235
    x0 = cx - cw // 2
    rf = b.level(x0, cy0, cw, ty - cy0, H)
    rf.fill(panel('ink7', 2, 15, 17, .3, .3))
    rf.frame(0, 0, cw, ty - cy0, 'ink9', 2, n=(0, .1, 1))
    g = b.face(x0, ty, cw, 28, H - 28)
    g.fill(fins(6, 0, 3))
    g.r(0, 0, cw, 2, 'ink9', n=(0, .5, .8), gloss=.4)
    # floors that work at night are cold, few and all the same
    for k in range(26):
        yy, i = 66 + int(h2(k, 1, 77) * 20) * 6, int(h2(k, 2, 78) * 10)
        g.r(i * 6 + 3, yy + 1, 3, 4, 'navy2', 'cyan3' if k % 4 else 'ice4', own=True, gloss=.8)
    # the spine: light falling from the eye to the door
    for q, c_, gl in ((-4, 'ink9', None), (3, 'ink9', None), (-3, 'ink3', 'cyan1'), (2, 'ink3', 'cyan1'), (-2, 'cyan4', 'cyan4'), (1, 'cyan4', 'cyan4'), (-1, 'ice6', 'ice6'), (0, 'ice6', 'ice6')):
        g.r(cw // 2 + q, 60, 1, g.h - 60, c_, gl, own=True)
    # last floor: plain white wall, one window
    g.r(6, 4, cw - 12, 20, 'ink8', n=(0, 1, 0))
    g.r(6, 4, cw - 12, 1, 'ink9')
    g.r(6, 23, cw - 12, 1, 'ink6')
    for q in (12, 47):
        g.r(q, 9, 2, 10, 'ink5')
        g.r(q, 9, 1, 10, 'cyan4', 'cyan3', own=True)
    jx = cw // 2 - 6
    g.r(jx - 2, 5, 16, 17, 'ink6')
    g.r(jx - 1, 6, 14, 15, 'wood3')
    g.r(jx, 7, 12, 13, 'gold2', 'gold4', own=True, gloss=.5)
    g.r(jx, 7, 12, 3, 'gold2', 'gold5', own=True, gloss=.5)
    g.r(jx, 16, 12, 4, 'gold2', 'gold3', own=True, gloss=.5)
    g.put(person_mask(12, 13, 7), jx, 7, 'wood1', 'brick0', own=True)
    g.r(jx + 1, 14, 2, 2, 'red4', 'gold6', own=True)
    g.r(jx + 6 - 1, 7, 1, 13, 'wood3')
    g.r(jx - 2, 21, 16, 2, 'wood5', n=(0, .5, .8))
    # blades that stand over the roof
    for (dx, z1, y) in ((0, 252, 60), (cw - 5, 252, 60), (0, 246, ty - 1), (cw - 5, 246, ty - 1)):
        hh = z1 - H + 2
        q = b.face(x0 + dx, y, 5, H - 2, hh)
        q.poly([(0, 0 if dx == 0 else 6), (5, 6 if dx == 0 else 0), (5, hh), (0, hh)], 'ink9', n=(0, 1, .1), gloss=.4)
        q.r(2, 7, 1, hh - 8, 'ice5', 'cyan4', own=True)
    # roof: a hatch, dishes, her aerial made from a coat hanger
    b.box(cx - 13, 58, 26, 20, H, 7, panel('ink8', 1, 13, 7), panel('ink9', 1, 13, 10))
    q = b.face(cx - 9, 78, 18, H, 7)
    q.r(1, 2, 16, 1, 'ice5', 'cyan4', own=True)
    q = b.face(cx + 10, 104, 12, H, 15)
    q.line(5, 14, 5, 2, 'rust4')
    q.line(1, 5, 10, 3, 'rust4')
    q.line(2, 8, 9, 7, 'rust4')
    q.r(5, 1, 1, 1, 'gold5', 'gold5', own=True)
    # THE EYE
    R = 36
    zc = 168
    E = b.face(cx - R - 6, ty + 9, 2 * R + 12, zc - R - 6, 2 * R + 12)
    e = R + 6
    # it stands off the wall: a rim you see from above
    b.level(cx - R - 6, ty + 1, 2 * R + 12, 1, zc)
    for k in range(8, 0, -1):
        E.ell(e, e - k, R + 3, R + 3, 'ink6' if k > 1 else 'ink7', n=(0, 0, 1))
    E.ell(e, e, R + 3, R + 3, 'ink4')
    E.ell(e, e, R + 2, R + 2, 'ink9', n=(0, .9, .35), gloss=.5)
    E.ell(e, e, R + 2, R + 2, 'ink8', hole=1, n=(0, .6, .7), gloss=.5)
    E.ell(e, e, R - 4, R - 4, 'ink6')
    E.ell(e, e, R - 5, R - 5, 'ink1', 'cyan0', own=True, gloss=.9)
    E.ell(e, e, R - 5, R - 5, 'cyan5', 'cyan5', hole=2, own=True)
    for i in range(48):
        a = i * np.pi / 24
        r0, r1 = (R - 14, R - 9) if i % 4 else (R - 17, R - 9)
        E.line(e - .5 + np.cos(a) * r0, e - .5 + np.sin(a) * r0, e - .5 + np.cos(a) * r1, e - .5 + np.sin(a) * r1, 'cyan3', 'cyan3' if i % 4 else 'cyan5', own=True)
    E.ell(e, e, R - 18, R - 18, 'cyan2', 'cyan2', own=True, gloss=.9)
    E.ell(e, e, R - 18, R - 18, 'cyan5', 'ice4', hole=1.6, own=True)
    E.ell(e, e, R - 21, R - 21, 'cyan3', 'cyan4', hole=2, own=True, gloss=.9)
    E.ell(e, e, 9.5, 9.5, 'ink1', 'navy1', own=True, gloss=.9)
    E.ell(e, e, 7.5, 7.5, 'ice6', 'ice6', own=True)
    E.ell(e, e, 7.5, 7.5, 'ice5', 'cyan6', hole=1.5, own=True)
    E.poly([(e - 25, e - 13), (e - 13, e - 25), (e - 9, e - 23), (e - 23, e - 9)], 'cyan5', 'cyan2', own=True, gloss=.9)
    # entrance: a white blade over a black mouth
    X = b.face(cx - 34, D + 3, 68, 0, 33)
    b.level(cx - 34, D - 4, 68, 8, 33).r(0, 0, 68, 8, 'ink9', gloss=.4)
    X.r(0, 0, 68, 4, 'ink9', n=(0, .9, .4), gloss=.4)
    X.r(0, 4, 68, 1, 'cyan5', 'cyan5', own=True)
    X.r(4, 5, 60, 28, 'ink1', 'cyan0', own=True, gloss=.8)
    for q in (4, 18, 48, 62):
        X.r(q, 5, 2, 28, 'ink9')
    X.r(26, 7, 16, 26, 'cyan2', 'cyan3', own=True)
    X.r(28, 9, 12, 24, 'ice5', 'ice5', own=True)
    X.r(33, 9, 2, 24, 'ink8', 'cyan3', own=True)
    X.ctext(12, 9, 'V', 'ice6', 'ice5', own=True)
    X.ctext(57, 9, 'P', 'ice6', 'ice5', own=True)
    for k, (wd, c_) in enumerate(((76, 'ink9'), (84, 'ink8'))):
        X.r(34 - wd // 2, 33 + k * 3, wd, 2, c_, n=UP_)
        X.r(34 - wd // 2, 35 + k * 3, wd, 1, 'ink6')
    b.light(cx, 18, 'cyan5', 130, 1.3, own=True)
    b.light(cx, zc, 'cyan5', 220, 1.8, own=True)
    b.light(cx, 222, 'gold4', 60, 1.2, own=True)
    b.light(30, 24, 'cyan4', 90, .8, own=True)
    b.light(W - 30, 24, 'cyan4', 90, .8, own=True)


def fins(p=6, flip=0, blade=3):
    """white blades with black glass between them"""
    def m(u, v):
        a = u % p
        fl = v % 6
        code = np.where(a == 0, C('ink9'), np.where(a < blade - 1, C('ink8'), np.where(a == blade - 1, C('ink5'), np.where(fl == 5, C('navy2'), C('navy0')))))
        code = np.where((a >= blade) & (fl != 5) & (h2(u // p, v // 6, 4) > .78), C('navy1'), code)
        joint = (v % 36 == 35) & (a < blade)
        code = np.where(joint, C('ink6'), code).astype(np.int16)
        tu = np.where(a == 0, -.6, np.where(a == blade - 1, .8, 0)).astype(np.float32)
        return code, tu, np.zeros(u.shape, np.float32), np.where(a < blade, .3, .85).astype(np.float32)
    return m


@bld('dt_tower_a')
def tower_a(b, v):
    """Glass, blue bands, and halfway up somebody planted a wood."""
    D = b.D
    # base
    f, dk = b.box(0, 0, b.W, D, 0, 28, panel('concrete4', 3, 16, 28, .2), panel('concrete3', 3, 16, 16), par=2, cop='concrete6')
    X, Y, W, Hh = shopfront(f, 5, 6, 86, 22, 'navy4', 'gold4', floor='concrete4', plinth=1)
    f.r(X, Y, W, 4, 'cyan4', e=.7)
    f.r(X + 6, Y + 11, 20, 6, 'navy4', e=.9)
    guest(f, X + 13, Y + 11, 'red4', 'wood1')
    guest(f, X + 58, Y + 17, 'ink3', 'gold3')
    guest(f, X + 66, Y + 17, 'teal4', 'ink1')
    shopbars(f, X, Y, W, Hh, 7, 'navy4')
    revolving(f, 40, 16, 20, 'ink8')
    f.r(0, 1, b.W, 3, 'cyan4', 'cyan3', n=(0, .9, .4))
    for x in (6, 78):
        tree(b, x + 6, D - 8, 26, 6)
    # shaft
    x0, y0, w, d, H = 10, 10, 76, 70, 124
    s = b.wall(x0, y0 + d, w, 26, H, curtain('navy2', 9, 6, seed=3), foot=1)
    offices(s, 1, 0, 12, 13, 5, 7, 6.3, 9, 11, .5)
    # corner fold: lighter glass where the wall turns
    s.r(0, 0, 3, H, 'navy5', n=(-.7, .7, 0), gloss=.8)
    s.r(w - 3, 0, 3, H, 'navy3', n=(.7, .7, 0), gloss=.8)
    # blue bands
    for yy in (18, 90):
        s.r(0, yy, w, 5, 'cyan3', 'cyan3', n=(0, .9, .4))
        s.r(0, yy, w, 1, 'cyan5', 'cyan5', n=(0, .5, .8))
        s.r(0, yy + 5, w, 1, 'navy0', 'cyan1')
    # the hanging wood, three floors high
    gy, gh = 44, 30
    s.r(4, gy, w - 8, gh, 'navy1', 'gold0')
    s.r(4, gy, w - 8, 2, 'navy0', 'gold1')
    s.r(4, gy + gh - 14, w - 8, 9, 'navy2', 'gold1')
    for k in range(6):
        s.r(9 + k * 11, gy + 2, 3, 1, 'gold5', 'gold6')
        for j in range(8):
            s.r(9 + k * 11 - j // 2, gy + 3 + j, 3 + (j // 2) * 2, 1, None, 'gold2' if j < 4 else 'gold1')
    for (x, r, c_) in ((12, 8, 'leaf'), (28, 10, 'teal'), (47, 9, 'leaf'), (63, 8, 'olive')):
        s.r(x - 1, gy + gh - 12, 2, 9, 'wood2', 'wood1')
        s.ell(x, gy + gh - 14, r, r * .85, f'{c_}2', f'{c_}1')
        s.ell(x - 1, gy + gh - 16, r * .75, r * .6, f'{c_}3', f'{c_}3', n=(0, .7, .7))
        s.ell(x - 2, gy + gh - 18, r * .4, r * .3, f'{c_}4', f'{c_}4', n=(0, .4, .9))
    s.r(2, gy + gh - 4, w - 4, 4, 'concrete5', n=(0, .9, .3))
    s.r(2, gy + gh - 4, w - 4, 1, 'concrete6', n=(0, .4, .9))
    for k in range(4, w - 6, 5):
        s.r(k, gy + gh, 4, 3 + (k * 7 % 4), 'leaf3', n=(0, .8, .4))
        s.r(k + 1, gy + gh, 2, 2, 'leaf4')
    # slanted glass head
    zt = 26 + H
    b.field(x0, y0, w, d, lambda X, Y: zt + 26 - Y * 26 / d, glass('navy2', 12, 12, 'navy4', 5), ss=6)
    top = b.face(x0, y0 + d, w, zt - 2, 100)
    # some of the sloping panes look into the penthouse
    F = b.face(x0, y0 + d, w, zt, 100)
    pal = {C('navy1'): 1, C('navy2'): 1, C('navy3'): 1}
    for (i, j, g_) in ((1, 5, 'gold3'), (2, 5, 'gold4'), (3, 5, 'gold4'), (3, 6, 'gold3'), (4, 6, 'gold3'), (1, 6, 'gold2'), (5, 2, 'cyan2'), (2, 1, 'navy2'), (4, 3, 'navy2')):
        r0, c0 = b.Y + y0 - zt - 26 + j * 12 + 1, b.X + x0 + i * 12 + 1
        q = np.isin(b.col[r0:r0 + 11, c0:c0 + 11], list(pal))
        b.gl[r0:r0 + 11, c0:c0 + 11][q] = RGB(g_)
    # window cleaners' cradle, left where the power left it
    k = b.level(x0 + 42, 0, 22, 1, zt + 14)
    q = b.face(x0 + 40, y0 + 34, 26, zt + 13, 12)
    q.r(2, 0, 1, 12, 'ink8')
    q.r(23, 0, 1, 12, 'ink8')
    q.r(0, 7, 26, 5, 'gold3', n=(0, .9, .4))
    q.r(0, 7, 26, 1, 'gold5', n=(0, .5, .8))
    for i in range(0, 26, 6):
        q.r(i, 9, 3, 2, 'ink2')
    # lit rim round the slope
    n = d + 26
    for i in range(n):
        yy = y0 + i * d / n
        zz = zt + 26 - (yy - y0) * 26 / d
        for xx in (x0, x0 + w - 2):
            q = b.level(xx, 0, 2, 1, zz)
            q.r(0, round(yy), 2, 1, 'cyan5', 'cyan4', n=(0, .3, 1))
    b.level(x0, y0, w, 2, zt + 26).r(0, 0, w, 2, 'cyan5', 'cyan4')
    s.r(0, 0, w, 2, 'cyan5', 'cyan4', n=(0, .5, .8))
    beacon(b, x0 + 14, y0 + 10, zt + 22, 40)
    beacon(b, x0 + 22, y0 + 10, zt + 22, 26, lamp='gold')
    b.light(48, 14, 'gold4', 100, 1.1)
    b.light(48, 86, 'gold4', 90, .8)
    b.light(48, 128, 'cyan4', 120, .8)


@bld('dt_tower_b')
def tower_b(b, v):
    """The old queen of downtown: stone, four steps, a crown of light."""
    st_ = lambda s, c_='sand4': panel(c_, s, 10, 9, .22)  # noqa: E731
    tiers = [(0, 0, 80, 80, 0, 44), (9, 8, 62, 62, 44, 36), (18, 14, 44, 46, 80, 28), (26, 20, 28, 30, 108, 18)]
    for k, (x, y, w, d, z, h) in enumerate(tiers):
        f, t = b.box(x, y, w, d, z, h, st_(k + 3), panel('sand3', k, 12, 12), par=2 if k < 3 else 0, cop='sand5')
        # piers, with dark slots of windows between them
        n = {80: 7, 62: 5, 44: 4, 28: 2}[w]
        p = (w - 8) / n
        for i in range(n):
            xx = round(5 + i * p)
            ww = int(p) - 4
            f.r(xx, 5, ww, h - 6, 'brick1')
            for j in range(0, (h - 8) // 9 + (k > 0)):
                yy = 6 + j * 9
                if yy + 6 > h:
                    continue
                c_ = '.wa.wpwd,aw.bw..wl'[(i * 5 + j * 7 + k * 3) % 18]
                panes(f, xx, yy, ww, 6, c_ if c_ != 'p' or ww > 7 else 'w')
                f.r(xx, yy + 6, ww, 3, 'sand3')
                f.r(xx + 1, yy + 7, ww - 2, 1, 'sand5')
        for i in range(n + 1):
            xx = round(1 + i * p) if i else 0
            f.r(xx, 0, 4, h, 'sand5', n=(0, 1, 0))
            f.r(xx, 0, 1, h, 'sand6', n=(-.6, .8, 0))
            f.r(xx + 3, 0, 1, h, 'sand3', n=(.6, .8, 0))
            q = b.face(x + xx, y + d, 4, z + h - 2, 6)
            q.r(0, 0, 4, 5, 'sand6', n=(0, .8, .5))
            q.r(1, -2, 2, 2, 'gold4', gloss=.5)
        uplight(f, [round(2 + i * p) for i in range(n + 1)], h, 18 if k else 10, 'gold', .28)
    # street level
    f = b.face(0, 80, 80, 0, 24)
    f.fill(block('stone3', 4, 14, 8), 0, 0, 80, 24)
    f.r(0, 0, 80, 3, 'sand5', n=(0, .5, .8))
    f.put(arch_mask(26, 22, 1), 27, 2, 'gold3', n=(0, .9, .4), gloss=.5)
    f.put(arch_mask(20, 19, 1), 30, 5, 'wood1')
    f.put(arch_mask(18, 18, 1), 31, 6, 'gold4', e=.9)
    for a in range(5):
        an = np.pi * (a + .5) / 5
        f.line(40, 15, 40 - np.cos(an) * 9, 15 - np.sin(an) * 9, 'gold2')
    f.r(31, 14, 18, 1, 'gold2')
    revolving(f, 34, 12, 9 + 1, 'gold3')
    f.r(24, 24, 32, 3, 'stone5', n=UP_)
    for x, s in ((6, 'a'), (61, 'q')):
        win(f, x, 7, 13, 13, s, 'gold3', mul='two')
    walllamp(f, 25, 12)
    walllamp(f, 56, 12, light=False)
    # eagles on the first step
    for x in (3, 67):
        q = b.face(x, 80, 11, 42, 12)
        q.art(0, 0, ['....###....', '...####....', '#..####..##', '##.####.###', '###########', '.#########.', '..#######..', '...#####...', '...##.##...'], {'#': 'ink7'}, n=(0, .9, .4), gloss=.4)
        q.r(5, 1, 1, 1, 'gold5', 'gold5')
    # crown: stepped gold petals round a lantern
    z = 126
    cxx, cyy = 40, 36
    for (r, h, c_) in ((13, 6, 'gold2'), (10, 6, 'gold3')):
        b.box(cxx - r, cyy - r, 2 * r, 2 * r, z, h, plain(c_, .4), plain(st(c_, 1), .4))
        z += h
    q = b.face(cxx - 15, cyy + 13, 30, 124, 24)
    for (x, h) in ((0, 12), (5, 17), (21, 17), (26, 12)):
        q.poly([(x, 24), (x, 24 - h + 3), (x + 2, 24 - h), (x + 4, 24 - h + 3), (x + 4, 24)], 'gold4', 'gold3', n=(0, .9, .3), gloss=.5)
        q.r(x + 1, 24 - h + 5, 2, h - 6, 'gold6', 'gold5')
    q.r(10, 4, 10, 20, 'gold2')
    q.r(11, 5, 8, 18, 'gold5', 'gold5')
    q.r(13, 6, 4, 16, 'gold6', 'gold6')
    q.r(10, 13, 10, 1, 'gold2')
    b.cone(cxx, cyy + 4, 8, 144, 22, seam('teal4', 4, gl=.4))
    beacon(b, cxx, cyy + 5, 163, 22, 'gold4', 'gold')
    b.light(40, 14, 'gold4', 90, 1.1)
    b.light(40, 136, 'gold5', 150, 1.4)
    b.light(40, 60, 'gold4', 90, .6)


@bld('dt_tower_c')
def tower_c(b, v):
    """Two slabs that did not want to part: one teal, one copper, a bridge full of light between them."""
    D = b.D
    # garden court between and behind
    f, dk = b.box(0, 0, b.W, D, 0, 14, panel('concrete4', 2, 14, 14), panel('concrete4', 6, 14, 14, .2), par=0)
    for (x, y, r) in ((50, 20, 8), (62, 34, 9), (54, 52, 8)):
        tree(b, x, y, 14, r, h=6)
    g = b.level(46, 58, 20, 10, 15)
    g.r(0, 0, 20, 10, 'cyan3', 'cyan2', gloss=.9)
    g.r(3, 3, 8, 1, 'cyan5', 'cyan5')
    b.face(46, D, 20, 0, 14).r(0, 0, 20, 14, 'gold3', e=.9)
    X = b.face(44, D, 24, 0, 14)
    for q in (0, 7, 15, 22):
        X.r(q, 0, 2, 14, 'concrete5')
    X.r(0, 0, 24, 2, 'concrete6', n=(0, .5, .8))
    guest(X, 11, 14, 'pink4', 'wood1')

    def slab(x, w, d, H, col, bar, sl, seed, ramp):
        y0 = D - d
        s = b.wall(x, D, w, 0, H, curtain(col, 8, 7, bar, sl, seed), foot=2)
        s.r(0, H - 18, w, 18, st(sl, -1))
        offices(s, 1, 0, (w - 1) // 7, (H - 18) // 8, 6, 6, 7, 8, seed, .52, 'gold', ramp)
        for q in (0, w - 3):
            s.r(q, 0, 3, H, st(sl, 1), n=(-.3 if q == 0 else .3, 1, 0), gloss=.3)
        t = b.flat(x, y0, w, d, H, panel('concrete3', seed, 13, 15), 3, st(sl, 1))
        return s, t
    # bridge anchors: right slab, left slab, then the bridge in front of the court
    r_, rt = slab(68, 44, 58, 102, 'brick1', 'rust4', 'rust3', 5, 'coral')
    l_, lt = slab(0, 44, 66, 120, 'teal1', 'teal4', 'teal3', 8, 'cyan')
    bx, bt = b.box(42, D - 34, 28, 16, 62, 15, plain('ink4'), panel('ink5', 2, 14, 8), par=0)
    bx.r(0, 0, 28, 2, 'ink7', n=(0, .5, .8))
    bx.r(1, 3, 26, 9, 'gold4', 'gold4', gloss=.8)
    bx.r(1, 8, 26, 4, 'gold4', 'gold3', gloss=.8)
    for q in range(1, 27, 6):
        bx.r(q, 3, 1, 9, 'ink4')
    bx.put(person_mask(26, 9, 9), 1, 3, 'ink2', 'brick0')
    bx.put(person_mask(26, 9, 17), 1, 3, 'ink2', 'wood1')
    bx.r(0, 12, 28, 1, 'cyan5', 'cyan5')
    bx.r(0, 13, 28, 2, 'ink3')
    # shops at the feet
    for f_, col, t, rr in ((l_, 'teal2', 'BOOKS', 'cyan'), (r_, 'rust2', 'SUSHI', 'red')):
        X_, Y, W, Hh = shopfront(f_, 3, f_.h - 17, 38, 17, col, 'gold4', plinth=2)
        if t == 'BOOKS':
            shelf(f_, X_ + 1, Y + 7, 14, ['red4', 'cyan4', 'gold5', 'leaf4'], 2)
            shelf(f_, X_ + 1, Y + 12, 14, ['purple4', 'sand6', 'red4'], 5)
            guest(f_, X_ + 20, Y + 13, 'purple4', 'gold3')
        else:
            for q in (3, 13, 23):
                f_.r(X_ + q, Y + 1, 5, 4, 'red4', e=1)
            guest(f_, X_ + 8, Y + 13, 'sand6', 'ink1')
            guest(f_, X_ + 22, Y + 13, 'navy4', 'wood1')
        shopbars(f_, X_, Y, W, Hh, 3, col)
    for x, t, rr in ((4, 'BOOKS', 'cyan'), (72, 'SUSHI', 'red')):
        q = b.face(x, D + 3, 36, 17, 11)
        q.r(0, 0, 36, 11, 'ink1')
        q.frame(0, 0, 36, 11, f'{rr}3')
        neontext(q, 4, 2, t, rr, gap=1, hal=False)
    # roofs: a pool on one, a painted court on the other
    lt.r(5, 8, 24, 30, 'sand6')
    lt.r(7, 10, 20, 26, 'cyan3', 'cyan2', gloss=.9)
    for (x, y, w) in ((9, 14, 8), (15, 22, 9), (9, 30, 7)):
        lt.r(x, y, w, 1, 'cyan5', 'cyan4', gloss=.9)
    for i in range(3):
        lt.r(31, 9 + i * 9, 6, 7, ['pink4', 'sand6', 'gold4'][i])
        lt.r(31, 11 + i * 9, 6, 1, 'ink4')
    parasol(b, 34, D - 20, 117, 8, ('coral4', 'sand6'), 12)
    rt.r(4, 5, 32, 34, 'rust4')
    rt.frame(4, 5, 32, 34, 'sand6')
    rt.r(4, 21, 32, 1, 'sand6')
    rt.ell(20, 21.5, 6, 6, 'sand6', hole=1)
    for y in (5, 32):
        rt.frame(14, y, 12, 7, 'sand6')
    for x in (71, 107):
        p = b.face(x, D - 6, 3, 99, 20)
        p.r(1, 0, 1, 20, 'ink6')
        p.r(-1, 0, 5, 2, 'gold5', 'gold5')
    beacon(b, 6, 20, 120, 34)
    b.light(22, 12, 'gold4', 80, 1)
    b.light(90, 12, 'gold4', 80, 1)
    b.light(56, 69, 'gold4', 110, 1.1)
    b.light(22, 118, 'cyan4', 80, .6)


@bld('dt_tower_d')
def tower_d(b, v):
    """A black stone with one crack of light in it. Nobody knows who has the office."""
    D, H = b.D, 140
    f = b.wall(4, D - 4, 72, 0, H, mono(3), foot=0)
    # crack: narrow above, a door below; it leans a little, on purpose
    for j in range(H):
        a = j / H
        x = 36 + int(np.sin(a * 3.2) * 5) + (3 if j > 52 else 0) + (-5 if j > 94 else 0)
        w = 2 if j < 60 else 3 if j < 110 else 4 + (j - 110) // 5
        f.r(x - w // 2 - 2, j, w + 4, 1, None, 'gold0')
        f.r(x - w // 2 - 1, j, w + 2, 1, 'ink1', 'gold2')
        f.r(x - w // 2, j, w, 1, 'gold5', 'gold5')
        if w > 2:
            f.r(x - w // 2 + 1, j, w - 2, 1, 'gold6', 'gold6')
    f.put(person_mask(8, 12, 4), 31, H - 12, 'ink0', 'wood0')
    # two people working late, small and far apart
    for (x, y, s) in ((10, 24, 'p'), (56, 78, 'l'), (14, 104, 'a')):
        panes(f, x, y, 7, 7, s, 'gold', 'ink1')
    f.r(0, 0, 72, 1, 'ink6', n=(0, .5, .8), gloss=.8)
    # sloped head, split by the same crack
    b.field(4, 6, 72, D - 10, lambda X, Y: H + 22 - Y * 22 / (D - 10) - np.where(X < 38, 0, 8 * (1 - Y / (D - 10))), mono(7, True), ss=6)
    r0 = b.Y + 6 - H - 22
    r1 = b.Y + D - 4 - H
    for r in range(r0, r1):
        x = b.X + 4 + 36 + int(round(1.5 * np.sin((r - r0) * .08)))
        for dx, g in ((-3, 'gold0'), (-2, 'gold2'), (-1, 'gold5'), (0, 'gold6'), (1, 'gold5'), (2, 'gold2'), (3, 'gold0')):
            if b.col[r, x + dx] >= 0:
                if abs(dx) < 2:
                    b.col[r, x + dx] = C('gold5')
                b.gl[r, x + dx] = RGB(g)
    # step and basin of still water
    for x in (4, 50):
        p = b.level(x, D - 3, 26, 12, 3)
        p.r(0, 0, 26, 12, 'ink4')
        p.r(2, 2, 22, 8, 'navy1', 'gold0', gloss=.95)
        p.r(15 if x == 4 else 4, 5, 6, 1, 'navy3', 'gold2', gloss=.95)
        b.face(x, D + 9, 26, 0, 3).r(0, 0, 26, 3, 'ink3')
    b.level(30, D - 4, 20, 14, 1).r(0, 0, 20, 14, 'ink5', 'gold0')
    b.light(40, 8, 'gold5', 110, 1.4)
    b.light(40, 90, 'gold5', 90, .9)


def mono(seed=0, roof=False):
    def m(u, v):
        h = h2(u // 18, v // 26, seed)
        k = (u + (v if not roof else v // 2)) % 90
        code = np.where(h < .35, C('ink2'), C('ink3'))
        code = np.where((k > 60) & (k < 74), np.where(h < .35, C('ink3'), C('ink4')), code)
        a, b_ = u % 18, v % 26
        code = np.where((a == 17) | (b_ == 25), C('ink1'), code).astype(np.int16)
        return code, np.where(a == 17, .2, 0) - np.where(a == 0, .2, 0), np.where(b_ == 25, .2, 0) - np.where(b_ == 0, .2, 0), np.full(u.shape, .85, np.float32)
    return m


# ------------------------------------------------------------------ the offices
@bld('dt_office_a', 3)
def office_a(b, v):
    D, H = b.D, 70
    wm = [brick('brick3', 4, amt=.2), panel('concrete4', 5, 16, 11, .2), brick('navy3', 8, amt=.2)][v]
    trim = ['sand5', 'concrete6', 'concrete5'][v]
    f, dk = b.box(0, 0, b.W, D, 0, H, wm, tar('ink4', 3 + v), par=4, cop=trim)
    cornice(f, 0, b.W, trim)
    f.r(0, 47, b.W, 2, trim, n=(0, .5, .8))
    rows = [['wa.w.c', 'p.waat', '.wb.wd'], ['.wwaw.', 'cw.dpw', 'wt.w.a'], ['a.wpw.', 'ww.ca.', 'l.aw.w']][v]
    if v == 0:
        wins(f, 6, 9, 11, 11, 15, 13, rows, fr=trim, mul='sash', lintel='stone4')
    elif v == 1:
        for j in range(3):
            f.r(3, 8 + j * 13, 90, 10, 'concrete2')
            for i in range(6):
                panes(f, 4 + i * 15, 9 + j * 13, 13, 8, rows[j][i], 'gold')
    else:
        for i in range(6):
            f.r(4 + i * 15, 8, 13, 38, trim, n=(0, 1, 0))
            f.r(5 + i * 15, 9, 11, 37, 'navy1')
            for j in range(3):
                panes(f, 5 + i * 15, 9 + j * 13, 11, 9, rows[j][i], 'gold')
                f.r(5 + i * 15, 18 + j * 13, 11, 3, 'teal3')
                f.r(7 + i * 15, 19 + j * 13, 7, 1, 'teal5')
    # ground floor
    f.fill(block('stone4' if v != 1 else 'concrete3', 3, 14, 7), 0, 50, b.W, 20)
    X, Y, W, Hh = shopfront(f, 4, 51, 34, 19, ['teal2', 'red2', 'wood2'][v], ['cyan5', 'gold4', 'gold4'][v], plinth=3)
    if v == 0:
        for q in (2, 12, 21):
            f.r(X + q, Y + 2, 7, 8, 'sand6', e=.9)
            f.r(X + q + 1, Y + 3, 5, 4, ['pink4', 'leaf4', 'navy4'][q % 3], e=1)
        guest(f, X + 14, Y + 14, 'sand6', 'wood1')
    elif v == 1:
        shelf(f, X, Y + 6, W, ['red4', 'leaf4', 'gold5', 'purple4'], 3)
        shelf(f, X, Y + 12, W, ['sand6', 'coral4', 'cyan4'], 6)
    else:
        guest(f, X + 6, Y + 13, 'navy4', 'ink1')
        guest(f, X + 20, Y + 13, 'coral4', 'gold4')
        pendant(f, X + 9, Y, 2)
        pendant(f, X + 21, Y, 2)
    shopbars(f, X, Y, W, Hh, 3, ['teal2', 'red2', 'wood2'][v])
    awning(f, 3, 48, 36, 8, [('teal4', 'sand6'), ('red4', 'sand6'), ('gold4', 'wood3')][v], 6)
    door(f, 47, 14, 18, ['navy3', 'ink4', 'red3'][v], trim, style='double')
    walllamp(f, 43, 58)
    win(f, 70, 53, 18, 12, ['q', 'b', 'p'][v], trim, mul='two')
    # roofs
    z = H - 4
    if v == 0:
        tank(b, 72, 28, z, 12, 18, 10)
        skylight(b, 10, 14, z, 32, 12, 4, 'w')
        ac(b, 12, 44, z, 16, 11)
        ac(b, 34, 46, z, 12, 9)
    elif v == 1:
        hut(b, 66, 10, z, 20, 14, 16, panel('concrete4', 3))
        # basketball after five
        dk.r(8, 8, 44, 30, 'teal3')
        dk.frame(8, 8, 44, 30, 'sand6')
        dk.r(29, 8, 1, 30, 'sand6')
        dk.ell(29.5, 23, 6, 6, 'sand6', hole=1)
        for x in (10, 52):
            q = b.face(x, 30, 4, z, 16)
            q.r(1, 3, 1, 13, 'ink6')
            q.r(0, 0, 4, 5, 'sand6')
            q.r(1, 4, 3, 2, 'rust4')
        ac(b, 68, 46, z, 14, 10)
    else:
        s = b.face(12, 34, 72, z, 30)
        for q in (8, 34, 60):
            s.r(q, 18, 2, 12, 'ink4')
        s.r(0, 0, 72, 20, 'ink1')
        s.frame(0, 0, 72, 20, 'ink5')
        neontext(s, 8, 4, 'NOVA', 'gold', bold=True, gap=7, sc=1)
        neon(s, linemask(72, 20, [[(6, 15), (65, 15)]]), 0, 0, 'cyan', hal=False)
        vent(b, 20, 46, z, 8, 4)
        ac(b, 60, 46, z, 16, 11)
        dish(b, 42, 56, z, 6)
    b.light(21, 12, 'gold4', 80, 1)
    b.light(54, 14, 'gold4', 60, .8)


@bld('dt_office_b', 2)
def office_b(b, v):
    """The corner everybody arranges to meet at."""
    D, H = b.D, 62
    c1, c2, tr = [('sand5', 'sand6', 'teal'), ('concrete5', 'concrete6', 'navy')][v]
    f = b.rbox(0, 0, b.W, D, 0, H, 34, plain(c1), tar('ink4', 6 + v), c2, rl=v == 0, rr=v == 1)
    f.band(0, 3, c2, nz=.6)
    f.band(3, 1, st(c1, -2))
    for j in range(3):
        y = 6 + j * 13
        f.band(y, 9, 'navy1', gloss=.85)
        f.band(y + 9, 1, c2, nz=.7)
        for i in range(0, b.W, 9):
            s = ['ww.aw.wad', '.aw.ww.a.', 'd.wwa.w.w'][j][(i // 9 + v * 3) % 9]
            if s != '.':
                g = {'w': 'gold4', 'a': 'gold3', 'd': 'gold1'}[s]
                f.band(y, 9, 'navy2', g, i + 1, i + 9, gloss=.85)
                f.band(y + 6, 3, 'navy1', st(g, -1), i + 1, i + 9, gloss=.85)
            f.band(y, 9, f'{tr}3', None, i, i + 1)
    # ground floor: clock over the corner door
    f.band(44, 18, f'{tr}2')
    f.band(45, 13, 'gold4', 'gold4', gloss=.8)
    f.band(45, 3, 'gold3', 'gold3', gloss=.8)
    f.band(54, 4, 'gold2', 'gold2', gloss=.8)
    f.band(43, 2, f'{tr}5', f'{tr}4', nz=.5)
    for i in range(0, b.W, 13):
        f.band(45, 13, f'{tr}2', None, i, i + 2)
    for i, (x, s, h) in enumerate(((20, 'red4', 'wood1'), (46, 'sand6', 'ink1'), (59, 'teal4', 'gold3')) if v == 0 else ((8, 'pink4', 'ink1'), (20, 'gold4', 'wood1'), (47, 'navy4', 'sand5'))):
        guest(f, x, 58, s, h)
    dx = 28 if v == 0 else 38
    f.r(dx, 42, 14, 20, 'gold2')
    f.r(dx + 1, 43, 12, 19, 'gold5', e=.95)
    f.r(dx + 6, 43, 2, 19, 'gold2')
    f.r(dx - 2, H, 18, 2, 'stone5', n=UP_)
    # roof
    if v == 0:
        g = b.level(10, 10, 60, 34, H + 1)
        g.r(20, 0, 40, 30, 'wood4')
        for i in range(20, 60, 5):
            g.r(i, 0, 1, 30, 'wood3')
        parasol(b, 44, 26, H, 9, ('teal4', 'sand6'), 13)
        parasol(b, 62, 32, H, 8, ('gold4', 'sand6'), 13)
        for x in (30, 48, 60):
            planter(b, x, 10, H, 14, 6, bloom='coral4')
        for i in range(12):
            q = b.face(30 + i * 3 + (i > 5), 42, 2, H + 12 - int(3 * np.sin((i + .5) / 12 * np.pi)), 2)
            q.r(0, 0, 2, 2, 'gold5', 'gold5')
        tank(b, 16, 24, H, 9, 13, 7)
    else:
        q = b.cyl(50, 26, 15, H, 10, glass('navy2', 6, 10, 'concrete5'), None)
        lightup(b.face(35, 41, 30, H, 26), {'navy1': 'cyan3', 'navy2': 'cyan3', 'navy3': 'cyan4'})
        b.dome(50, 26, 16, H + 10, 12, seam('navy4', 7), rib=16)
        beacon(b, 50, 27, H + 21, 18, lamp='cyan')
        ac(b, 8, 10, H, 14, 10)
        ac(b, 8, 30, H, 14, 10)
    k = b.face(dx - 6, D + 2, 26, H - 24, 26)
    clock(k, 13, 13, 10, [10, 8][v], [9, 20][v], rim='gold3')
    b.light(dx + 7, 14, 'gold4', 100, 1.1)
    b.light(dx + 7, 50, 'gold5', 70, .8)


@bld('dt_office_c')
def office_c(b, v):
    """A lobby like a stage: chandelier, stairs, people being important."""
    D, H = b.D, 58
    f, dk = b.box(0, 0, b.W, D, 0, H, panel('concrete4', 3, 16, 12, .2), panel('concrete3', 5, 20, 18), par=3, cop='concrete6')
    for j in range(2):
        f.r(0, 5 + j * 12, b.W, 8, 'navy1', gloss=.8)
        f.r(0, 13 + j * 12, b.W, 2, 'concrete6', n=(0, .5, .8))
        offices(f, 2, 5 + j * 12, 14, 1, 7, 8, 9, 0, 21 + j * 4, .6, glass_='navy1')
    X0, Y0, W, Hh = 6, 29, 116, 29
    f.r(X0 - 2, Y0 - 2, W + 4, Hh + 2, 'gold3', n=(0, .9, .4), gloss=.5)
    f.r(X0, Y0, W, Hh, 'gold4', e=.85)
    f.r(X0, Y0, W, 5, 'gold2', e=.8)
    f.r(X0, Y0 + 24, W, 5, 'red3', e=.75)
    f.r(X0, Y0 + 21, W, 3, 'wood4', e=.7)
    # pillars of marble, two stairs meeting at a painting
    for q in (14, 36, 80, 102):
        f.r(X0 + q - 1, Y0 + 5, 5, 19, 'sand6', e=.8)
        f.r(X0 + q + 3, Y0 + 5, 1, 19, 'sand4', e=.8)
        f.r(X0 + q - 2, Y0 + 5, 7, 2, 'gold3', e=1)
    f.r(X0 + 46, Y0 + 7, 25, 9, 'navy3', e=1)
    f.frame(X0 + 45, Y0 + 6, 27, 11, 'gold3', e=1)
    f.poly([(X0 + 48, Y0 + 16), (X0 + 55, Y0 + 9), (X0 + 61, Y0 + 16)], 'purple4', e=1)
    f.poly([(X0 + 56, Y0 + 16), (X0 + 64, Y0 + 10), (X0 + 70, Y0 + 16)], 'teal4', e=1)
    f.ell(X0 + 66, Y0 + 9.5, 2, 2, 'gold5', e=1)
    for i in range(7):
        for s in (0, 1):
            x = X0 + 40 + i * 2 if s == 0 else X0 + 76 - i * 2
            f.r(x, Y0 + 24 - i, 3, 1 + i, 'red4', e=.9)
            f.r(x, Y0 + 24 - i, 3, 1, 'red5', e=1)
    # chandelier
    f.r(X0 + 58, Y0, 1, 4, 'gold2', e=1)
    f.r(X0 + 51, Y0 + 4, 15, 1, 'gold5', e=1)
    for q in range(51, 66, 2):
        f.r(X0 + q, Y0 + 3, 1, 1, 'gold6', e=1)
        f.r(X0 + q, Y0 + 5, 1, 1 + (q % 4 == 1), 'cyan6', e=1)
    guest(f, X0 + 22, Y0 + 22, 'navy4', 'wood1')
    f.r(X0 + 18, Y0 + 19, 13, 5, 'wood3', e=1)
    for x, s, h in ((6, 'ink3', 'ink1'), (72, 'red4', 'gold4'), (90, 'ink3', 'stone6'), (96, 'purple4', 'wood1')):
        guest(f, X0 + x, Y0 + 27, s, h)
    f.r(X0 + 107, Y0 + 14, 3, 12, 'leaf3', e=1)
    f.ell(X0 + 108, Y0 + 13, 4, 4, 'leaf4', e=1)
    for q in range(0, W, 19):
        f.r(X0 + q, Y0, 1, Hh, 'gold2')
    revolving(f, 56, 16, 20, 'gold3')
    f.r(48, H, 32, 3, 'red3', n=UP_)
    # canopy
    b.level(44, D, 40, 7, 26).r(0, 0, 40, 7, 'gold3', gloss=.4)
    q = b.face(44, D + 7, 40, 23, 4)
    q.r(0, 0, 40, 4, 'gold4', n=(0, .9, .3), gloss=.5)
    for i in range(1, 39, 4):
        q.r(i, 3, 2, 1, 'gold6', 'gold6')
    # atrium: you look down into it
    A = b.level(36, 12, 56, 36, H - 2)
    A.r(0, 0, 56, 36, 'concrete6')
    A.r(2, 2, 52, 32, 'navy1', 'gold1', gloss=.8)
    for k, g in ((5, 'gold2'), (9, 'gold3')):
        A.frame(2 + k, 2 + k * 3 // 4, 52 - 2 * k, 32 - 3 * k // 2, 'navy2', 2, glow=g, gloss=.8)
    A.r(16, 13, 24, 11, 'navy3', 'gold4', gloss=.8)
    A.ell(28, 18, 5, 4, 'navy3', 'cyan5', gloss=.8)
    for (x, y) in ((8, 6), (45, 6), (8, 26), (45, 26)):
        A.ell(x + 1, y + 1, 4, 3.4, 'leaf2', 'leaf3', gloss=.5)
        A.ell(x, y, 2, 1.6, 'leaf3', 'leaf5', gloss=.5)
    for i in range(2, 54, 9):
        A.r(i, 2, 1, 32, 'concrete5')
    for j in (12, 23):
        A.r(2, j, 52, 1, 'concrete5')
    for (x, y) in ((8, 10), (8, 26), (104, 10), (104, 28)):
        ac(b, x, y, H - 3, 16, 11)
    b.light(30, 16, 'gold4', 90, 1.1)
    b.light(64, 16, 'gold4', 100, 1.2)
    b.light(98, 16, 'gold4', 90, 1.1)
    b.light(64, 80, 'gold4', 90, .7)


# --------------------------------------------------------------------- landmarks
@bld('dt_bank')
def bank(b, v):
    """Columns, a pediment, and a skylight over the vault, because it wants to be seen."""
    D, H = b.D, 46
    wm = block('stone5', 6, 15, 8, .22)
    f, dk = b.box(0, 0, b.W, D - 14, 0, H, wm, panel('stone4', 5, 16, 16), par=3, cop='stone6')
    for x, s in ((5, 'b'), (111, 'a')):
        win(f, x, 12, 12, 22, s, 'gold3', arch=.5, mul='grid')
    # vault under glass: the whole roof is a jewel box
    A = b.level(22, 8, 84, 46, H - 2)
    A.r(0, 0, 84, 46, 'stone6')
    A.r(3, 3, 78, 40, 'navy1', 'gold0', gloss=.8)
    for j in range(4):
        for i in range(9 - j % 2):
            x, y = 7 + i * 8 + (j % 2) * 4, 7 + j * 9
            A.r(x, y, 7, 6, 'gold2', 'gold2', gloss=.6)
            A.r(x + 1, y + 1, 5, 3, 'gold3', 'gold4', gloss=.6)
            A.r(x + 1, y + 1, 5, 1, 'gold5', 'gold5' if (i + j) % 3 else 'gold6', gloss=.6)
    A.ell(42, 23, 12, 12, 'ink3', 'ink2')
    A.ell(42, 23, 11, 11, 'ink6', 'ink4', gloss=.6)
    A.ell(42, 23, 11, 11, 'ink8', 'ink6', hole=2, gloss=.6)
    for i in range(3):
        a = i * np.pi / 3 + .3
        A.line(42 + np.cos(a) * 8, 23 + np.sin(a) * 8, 42 - np.cos(a) * 8, 23 - np.sin(a) * 8, 'ink3', 'ink1', t=2)
    A.ell(42, 23, 3, 3, 'gold4', 'gold4', gloss=.6)
    for i in range(0, 84, 13):
        A.r(3 + i, 3, 1, 40, 'stone5')
    for j in (3, 16, 29, 42):
        A.r(3, j, 78, 1, 'stone5')
    # porch: steps, six columns, light behind them
    P_ = b.face(16, D - 13, 96, 0, H - 4)
    P_.r(0, 0, 96, H - 4, 'stone3')
    P_.r(2, 4, 92, H - 10, 'gold3', e=.7)
    P_.r(2, 4, 92, 6, 'gold2', e=.6)
    for x in (8, 24, 62, 78):
        P_.r(x, 12, 11, 20, 'navy2', e=.8)
        P_.r(x + 1, 13, 9, 9, 'gold5', e=.9)
    P_.r(39, 8, 18, 30, 'gold1')
    P_.r(41, 10, 14, 28, 'gold4', e=1)
    P_.r(47, 10, 2, 28, 'gold2')
    for y in (14, 20, 26):
        P_.r(42, y, 4, 4, 'gold3', e=1)
        P_.r(50, y, 4, 4, 'gold3', e=1)
    for k in range(4):
        q = b.level(12 - k, D - 13 + k * 3 + 0, 104 + 2 * k, 4, 6 - k * 1.5)
        q.r(0, 0, 104 + 2 * k, 4, 'stone6' if k % 2 == 0 else 'stone5')
        b.face(12 - k, D - 10 + k * 3 + 1, 104 + 2 * k, 4 - k * 1.5, 2).r(0, 0, 104 + 2 * k, 2, 'stone4')
    for i in range(6):
        x = 18 + i * 17 + (i > 2) * 1
        c_ = b.cyl(x + 3, D - 4, 4.5, 4, H - 10, plain('stone6'), None, foot=0)
        for q in (2, 6):
            c_.r(q, 0, 1, H - 6, 'stone5', n=(.3, .9, 0))
        c_.r(-1, -1, 11, 3, 'stone6', n=(0, .7, .6))
        c_.r(-1, 2, 11, 1, 'stone4')
        c_.r(-1, H - 9, 11, 3, 'stone6', n=(0, .7, .6))
    E = b.face(12, D + 1, 104, H - 8, 10)
    E.r(0, 0, 104, 10, 'stone5')
    E.r(0, 0, 104, 2, 'stone6', n=(0, .5, .8))
    E.r(0, 9, 104, 1, 'stone3')
    E.ctext(52, 1, 'CITY BANK', 'gold4', 'gold5', bold=True, gap=2)
    b.gable_ns(12, D - 18, 104, 18, H + 1, H + 23, slate('teal3', 4), over=1, side=2, barge='stone6', bt=4)
    g = b.gable_wall(16, D + 1, 96, H + 1, H + 2, H + 19, plain('stone4'), foot=0)
    # a coin where a goddess should be
    ball_ = b.face(48, D + 3, 32, H - 0, 32)
    ball_.ell(16, 15, 13, 13, 'gold1')
    ball_.ell(16, 15, 12, 12, 'gold3', 'gold2', n=(0, .9, .4), gloss=.6)
    ball_.ell(16, 15, 12, 12, 'gold5', 'gold4', hole=1.5, n=(0, .6, .8), gloss=.6)
    ball_.ctext(16.5, 8, '$', 'gold6', 'gold6', sc=2)
    for x in (22, 94):
        g.r(x - 4, 9, 10, 5, 'gold3', n=(0, .8, .5), gloss=.5) if 0 else None
    # lions
    for x, d_ in ((3, 1), (115, -1)):
        q = b.face(x, D + 3, 11, 0, 18)
        q.r(0, 11, 11, 7, 'stone4')
        q.r(0, 11, 11, 1, 'stone6', n=(0, .5, .8))
        q.ell(5.5 + d_, 5, 4.4, 4.6, 'gold2', gloss=.4)
        q.ell(5.5 + d_, 5, 2.6, 2.8, 'gold4', gloss=.4)
        q.r(2, 8, 7, 4, 'gold3', gloss=.4)
        q.r(4 + d_, 4, 1, 1, 'ink1')
        q.r(6 + d_, 4, 1, 1, 'ink1')
    b.light(64, 18, 'gold4', 130, 1.3)
    b.light(30, 20, 'gold4', 80, .8)
    b.light(98, 20, 'gold4', 80, .8)
    b.light(64, 60, 'gold5', 100, 1)


@bld('dt_parking')
def parking(b, v):
    from bld_neon import carpark, topcar
    H = 48
    f, dk = carpark(b, H, 'concrete3', 'concrete5', 3, ('navy2', 'navy1', 'cyan5'), 6)
    # entrance
    f.r(48, H - 19, 30, 19, 'gold3')
    f.r(50, H - 17, 26, 17, 'gold3', e=.75)
    f.r(50, H - 5, 26, 5, 'concrete3', e=.8)
    f.ctext(63, H - 16, 'IN', 'ink1', 'ink0')
    f.r(50, H - 9, 18, 2, 'red4', e=1)
    for q in (54, 61):
        f.r(q, H - 9, 3, 2, 'sand6', e=1)
    # bays with cars, an oil stain, one lonely dinghy
    for i in range(6):
        dk.r(3 + i * 16, 3, 1, 28, 'concrete6')
        dk.r(3 + i * 16, 58, 1, 28, 'concrete6')
    for (x, y, c_) in ((6, 7, 'red4'), (38, 8, 'navy4'), (54, 6, 'gold4'), (22, 62, 'teal4'), (70, 60, 'ink7')):
        topcar(b, x, y, H - 3, c_)
    for x in (14, 40, 66):
        dk.poly([(x, 42), (x + 10, 42), (x + 10, 39), (x + 16, 44.5), (x + 10, 50), (x + 10, 47), (x, 47)], 'gold4')
    dk.ell(80, 20, 5, 3, 'concrete1')
    # the spiral
    cx, cy, R = 116, 58, 27
    F = b.cyl(cx, cy, R, 0, H + 8, plain('concrete4'), None)
    for j in range(4):
        for i in range(2 * R):
            q = (i + .5 - R) / R
            dy = int(np.sqrt(max(0, 1 - q * q)) * R) - R
            yy = int(5 + j * 14 + (i * 5) / R - 2) + dy
            n = (q, np.sqrt(max(0.02, 1 - q * q)), 0)
            if 0 <= yy - dy and yy - dy + 7 < H + 8:
                F.r(i, yy, 1, 6, 'ink2', 'gold2' if (i // 6) % 4 else 'gold4', n=n)
                F.r(i, yy, 1, 2, 'ink1', 'gold3', n=n)
                F.r(i, yy + 6, 1, 1, 'concrete6', n=(q, .5, .8))
    t = b.level(cx - R, cy - R, 2 * R, 2 * R, H + 8)
    t.ell(R, R, R, R, 'concrete6')
    t.ell(R, R, R - 2, R - 2, 'concrete3')
    for a in range(40):
        an = a / 40 * 2 * np.pi
        t.ell(R + np.cos(an) * 16, R + np.sin(an) * 16, 7.5, 7.5, f'concrete{2 + a // 14}', n=(np.sin(an) * .3, -np.cos(an) * .3, 1))
    t.ell(R, R, 9, 9, 'concrete5')
    t.ell(R, R, 7.5, 7.5, 'ink1', 'gold1')
    for a in range(0, 24, 2):
        an = a / 24 * 2 * np.pi
        t.r(R + np.cos(an) * 16.5 - 1, R + np.sin(an) * 16.5 - 1, 2, 2, 'gold4')
    # P, two storeys tall
    s = b.face(4, b.D + 3, 26, 14, 48)
    s.r(0, 0, 26, 34, 'navy1')
    s.r(1, 1, 24, 32, 'navy3', 'navy3', n=(0, .95, .2))
    s.frame(1, 1, 24, 32, 'ice5', 2, glow='cyan5')
    s.ctext(13, 7, 'P', 'sand6', 'ice6', sc=3) if 0 else s.text(6, 7, 'P', 'sand6', 'ice6', sc=3)
    b.light(17, 40, 'cyan4', 90, 1)
    b.light(63, 12, 'gold4', 80, 1)
    b.light(116, 30, 'gold4', 90, .9)


@bld('dt_metro')
def metro(b, v):
    """A glass whale back over the stairs, and an M you can steer by."""
    D, H = b.D, 24
    f, dk = b.box(0, 0, b.W, D, 0, 12, block('concrete4', 4, 14, 6), panel('concrete3', 2, 16, 12), par=0)
    r = b.barrel(4, 2, b.W - 8, D - 6, 12, 40, glass('navy2', 11, 7, 'concrete6', 6), 'ew')
    lightup(r, {'navy1': 'gold1', 'navy2': 'gold2', 'navy3': 'gold3'})
    # front: the mouth
    f.r(6, 0, 84, 12, 'ink2')
    F = b.face(0, D, b.W, 0, 30)
    F.r(0, 0, b.W, 30, 'concrete5', n=(0, 1, 0))
    F.r(0, 0, b.W, 2, 'concrete6', n=(0, .5, .8))
    F.r(0, 3, b.W, 4, 'red3', 'red3')
    F.r(0, 3, b.W, 1, 'red5', 'red5')
    x, w = 24, 48
    F.r(x - 2, 8, w + 4, 22, 'concrete2')
    F.r(x, 9, w, 21, 'gold4', e=.9)
    F.r(x, 9, w, 3, 'gold2', e=.8)
    # stairs going down, tiles on the far wall
    for i in range(3):
        for j in range(2):
            F.r(x + 2 + i * 15, 13 + j * 4, 13, 3, ['teal4', 'sand6'][(i + j) % 2], e=.8)
    for k in range(4):
        F.r(x + 4, 22 + k * 2, w - 8, 1, 'ink6', e=.9)
        F.r(x + 4, 23 + k * 2, w - 8, 1, 'ink3', e=.9)
    F.line(x + 4, 20, x + 4, 29, 'red4', 'red4')
    F.line(x + w - 5, 20, x + w - 5, 29, 'red4', 'red4')
    F.r(x + w // 2, 19, 1, 11, 'red4', 'red4')
    guest(F, x + 11, 24, 'navy4', 'wood1')
    guest(F, x + 32, 27, 'gold4', 'ink1')
    # map and ticket machine
    F.r(5, 11, 15, 12, 'sand6', 'gold4')
    for ps, c_ in (([(6, 14), (11, 14), (15, 19), (19, 19)], 'red4'), ([(8, 21), (8, 16), (13, 12), (18, 12)], 'navy4'), ([(6, 18), (18, 16)], 'leaf4')):
        F.put(linemask(b.W, 30, [ps]), 0, 0, c_, c_)
    F.r(78, 12, 12, 18, 'red3')
    F.r(80, 14, 8, 5, 'cyan4', 'cyan4', gloss=.7)
    F.r(80, 21, 5, 1, 'ink1')
    F.r(80, 24, 8, 3, 'ink2')
    F.r(86, 21, 2, 2, 'leaf4', 'leaf5')
    F.r(x - 4, 30, w + 8, 3, 'concrete6', n=UP_)
    # the M
    p = b.face(76, D + 3, 5, 0, 0)
    M = b.face(30, D + 2, 36, 26, 40)
    M.ell(18, 18, 18, 18, 'red1')
    M.ell(18, 18, 17, 17, 'red4', 'red3', n=(0, .9, .3))
    M.ell(18, 18, 17, 17, 'sand6', 'red6', hole=2)
    m = np.zeros((18, 20), bool)
    m[:, :4] = m[:, -4:] = True
    for i in range(10):
        m[i:i + 6, i] = True
        m[i:i + 6, 19 - i] = True
    M.put(m, 8, 9, 'sand6', 'gold6')
    b.light(48, 14, 'gold4', 100, 1.2)
    b.light(48, 46, 'red4', 120, 1.3)
    b.light(12, 12, 'gold4', 40, .6)


@bld('dt_shop_a', 2)
def coffee(b, v):
    """Coffee downstairs. On the roof, for the pigeons and the helicopters: a doughnut."""
    D, H = b.D, 30
    c_ = ['teal', 'brick'][v]
    f, dk = b.box(0, 0, b.W, D, 0, H, brick(f'{c_}3', 5) if v else panel(f'{c_}3', 5, 20, 30, 0), tar('ink4', 4 + v), par=3, cop='sand6')
    f.r(0, 2, b.W, 10, f'{c_}1')
    f.r(0, 1, b.W, 1, 'gold4', n=(0, .5, .8))
    f.ctext(40, 4, ['COFFEE', 'ESPRESSO'][v], 'sand6', 'gold5', bold=v == 0, gap=[3, 1][v])
    X, Y, W, Hh = shopfront(f, 3, 12, 54, 18, f'{c_}2', 'gold4', plinth=3)
    f.r(X, Y + 8, 20, 6, 'wood3', e=.9)
    f.r(X + 3, Y + 3, 8, 5, 'ink7', e=.9)
    f.r(X + 4, Y + 5, 2, 1, 'red5', e=1)
    guest(f, X + 13, Y + 8, 'leaf4', 'wood1')
    shelf(f, X + 24, Y + 5, 24, ['wood3', 'red4', 'sand6'], 4)
    for q, s, h in ((26, 'red4', 'gold3'), (36, 'navy4', 'ink1'), (44, 'pink4', 'wood1')):
        guest(f, X + q, Y + 13, s, h)
    pendant(f, X + 7, Y, 1)
    pendant(f, X + 30, Y, 1)
    pendant(f, X + 41, Y, 1)
    shopbars(f, X, Y, W, Hh, 3, f'{c_}2')
    door(f, 62, 12, 18, ['red3', 'teal3'][v], 'sand5', style='glass')
    # tables on the pavement
    for x in (8, 26):
        q = b.face(x, D + 5, 12, 0, 9)
        q.r(5, 3, 2, 6, 'ink4')
        q.ell(6, 2.5, 5, 2.4, 'sand5', n=UP_)
        q.r(5, 0, 3, 2, 'sand6')
    # doughnut on a frame
    z = H + 3
    for (x, y) in ((24, 34), (54, 34)):
        b.face(x, y, 2, H - 3, 12).r(0, 0, 2, 12, 'ink4')
    donut(b, 40, 22, z, 23, 10, ['pink', 'wood'][v])
    ac(b, 66, 6, H - 3, 11, 9) if v else vent(b, 72, 12, H - 3, 6, 3)
    b.light(30, 12, 'gold4', 90, 1.1)
    b.light(40, 40, ['pink4', 'gold4'][v], 80, .9)


def donut(b, cx, cy, z, R, r, ice='pink'):
    k = .86

    def zf(X, Y):
        d = np.hypot(X + int(cx - R) - cx, (Y + int(cy - R * k) - cy) / k)
        q = (d - (R - r)) / r
        return np.where(np.abs(q) <= 1, z + 9 * np.sqrt(np.maximum(0, 1 - q * q)), np.nan)

    def mat(u, v):
        d = np.hypot(u + .5 - R, (v - R * k) / k)
        a = np.arctan2(v - R * k, u + .5 - R)
        wave = R - 3 + np.sin(a * 7) * 1.4
        code = np.where((d < wave) & (d > R - 2 * r + 2.5 + np.sin(a * 5) * .8), C(f'{ice}4' if ice != 'wood' else 'wood2'), C('sand3'))
        code = np.where((d < R - r + 1) & (d > R - r - 2) & (np.sin(a * 2 + 1) < -.2), C(f'{ice}5' if ice != 'wood' else 'wood3'), code).astype(np.int16)
        zz = np.zeros(u.shape, np.float32)
        return code, zz, zz, zz + .4
    f = b.field(int(cx - R), int(cy - R * k), int(2 * R), int(2 * R * k), zf, mat, uv=lambda X, Y, Z: (X, Y), ss=10)
    # sprinkles that are little lamps
    for i in range(22):
        a = i * 2.399
        d = R - r + (h2(i, 1, 3) - .5) * (r * 1.1)
        x, y = R + np.cos(a) * d, R * k + np.sin(a) * d * k
        zz = 9 * np.sqrt(max(0, 1 - ((d - (R - r)) / r) ** 2))
        row = int(b.Y + int(cy - R * k) + y - z - zz) - f.row
        c_ = ['cyan', 'gold', 'leaf', 'coral', 'purple'][i % 5]
        f.r(int(x), row, 2 + (i % 2), 1 + (i % 2 == 0), f'{c_}5', f'{c_}4')
    return f


@bld('dt_shop_b', 2)
def screens(b, v):
    """Forty televisions in the window and one on the roof that watches back."""
    D, H = b.D, 32
    f, dk = b.box(0, 0, b.W, D, 0, H, panel(['ink3', 'purple2'][v], 4, 20, 32, 0), tar('ink4', 2 + v), par=3, cop=['cyan4', 'pink4'][v])
    f.r(2, 3, 60, 28, 'ink0')
    # one picture spread over the wall of screens: a sunrise, or a fish
    cols, rows, pw, ph = 5, 3, 12, 9
    pic = np.zeros((28, 60), int)
    Y, X = np.mgrid[0:28, 0:60]
    if v == 0:
        lay = np.where(Y < 7, C('purple3'), np.where(Y < 12, C('pink4'), np.where(Y < 17, C('coral4'), C('navy3'))))
        lay = np.where((X - 30) ** 2 + (Y - 15) ** 2 < 74, C('gold5'), lay)
        lay = np.where(Y >= 17, np.where((Y % 3 == 0) & (abs(X - 30) < 14 - (Y - 17)), C('gold4'), C('navy3')), lay)
        lay = np.where((Y >= 13) & (Y < 17) & (X < 16 - (16 - Y) * 2), C('teal2'), lay)
        lay = np.where((Y >= 11) & (Y < 17) & (X > 44 + (16 - Y) * 2), C('teal2'), lay)
    else:
        lay = np.where((X + Y) % 11 < 2, C('cyan3'), C('cyan2'))
        lay = np.where(((X - 27) / 15) ** 2 + ((Y - 14) / 8) ** 2 < 1, C('coral4'), lay)
        lay = np.where((X > 38) & (X < 52) & (abs(Y - 14) < (X - 38) * .7), C('coral3'), lay)
        lay = np.where((abs(X - 27) < 2) & (abs(Y - 14) < 8), C('sand6'), lay)
        lay = np.where((X - 18) ** 2 + (Y - 11) ** 2 < 6, C('sand6'), lay)
        lay = np.where((X - 18) ** 2 + (Y - 11) ** 2 < 2, C('ink1'), lay)
    m = np.ones((28, 60), bool)
    m &= (X % pw > 0) & (X % pw < pw - 1) & (Y % ph > 0) & (Y % ph < ph - 1) & (Y < 27)
    f.put(m, 2, 3, lay.astype(np.int16), e=1)
    dead = m & (X // pw == 3) & (Y // ph == 2)
    f.put(dead, 2, 3, 'ink2', 'ink3')
    f.put(dead & ((Y * 7 + X * 3) % 5 == 0), 2, 3, 'ink3', 'ink6')
    door(f, 65, 12, 20, ['cyan3', 'pink3'][v], 'ink6', style='glass', ramp='cyan')
    f.r(63, 2, 15, 7, 'ink1')
    f.ctext(71, 3, 'HI-FI' if 0 else 'TV', ['cyan5', 'pink5'][v], ['cyan5', 'pink5'][v], font=3, gap=2)
    # the big set
    T = b.face(12, 34, 52, H - 1, 42)
    bx = b.level(12, 12, 52, 22, H + 35)
    bx.r(0, 0, 52, 22, 'wood4')
    bx.frame(0, 0, 52, 22, 'wood5')
    for q in (6, 42):
        T.r(q, 36, 4, 6, 'wood2')
    T.r(0, 6, 52, 32, 'wood3', n=(0, 1, 0))
    T.r(0, 6, 52, 1, 'wood5', n=(0, .5, .8))
    T.r(0, 36, 52, 2, 'wood2')
    sm = arch_mask(36, 26, .2)
    T.put(np.ones((28, 38), bool), 3, 8, 'ink2')
    bars = np.array([C(q) for q in ('sand6', 'gold4', 'cyan4', 'leaf4', 'pink4', 'red4', 'navy4')])
    X, Y = np.meshgrid(np.arange(36), np.arange(26))
    T.put(np.ones((26, 36), bool), 4, 9, 'navy2', 'navy2', gloss=.8)
    if v == 0:
        T.put(Y < 19, 4, 9, bars[np.minimum(6, X * 7 // 36)].astype(np.int16), e=.95)
        T.put(Y >= 19, 4, 9, np.where((X // 6) % 2, C('ink2'), C('sand5')).astype(np.int16), e=.9)
    else:
        T.put(np.ones((26, 36), bool), 4, 9, 'pink3', 'pink3', gloss=.8)
        T.ell(14, 19, 3, 4, 'sand6', 'pink6')
        T.ell(30, 19, 3, 4, 'sand6', 'pink6')
        T.r(14, 18, 2, 4, 'ink1', 'ink1')
        T.r(29, 18, 2, 4, 'ink1', 'ink1')
        T.put(linemask(36, 26, [[(9, 15), (12, 19), (18, 21), (23, 19), (26, 15)]], 2), 4, 9, 'sand6', 'pink6')
    T.ell(46, 14, 2.6, 2.6, 'gold4', gloss=.5)
    T.ell(46, 22, 2.6, 2.6, 'gold4', gloss=.5)
    for y in range(27, 34, 2):
        T.r(43, y, 6, 1, 'wood1')
    A = b.face(18, 24, 44, H + 35, 24)
    A.line(20, 23, 6, 3, 'ink7')
    A.line(21, 23, 36, 1, 'ink7')
    A.ell(20.5, 23, 5, 3, 'ink4')
    A.ell(6, 3, 1.6, 1.6, 'red4', 'red5')
    A.ell(36, 1.6, 1.6, 1.6, 'red4', 'red5')
    ac(b, 67, 8, H - 3, 11, 9)
    b.light(32, 14, ['coral4', 'cyan4'][v], 100, 1.2)
    b.light(38, 52, ['gold4', 'pink4'][v], 90, .9)


@bld('dt_museum')
def concert(b, v):
    """A score somebody folded into a bird and set down by the park."""
    W, D = b.W, b.D
    f, dk = b.box(0, 0, W, D - 8, 0, 16, block('concrete4', 4, 16, 8), panel('concrete3', 6, 18, 18), par=0)
    # five folded sheets, back to front, each with its own pitch
    sheets = [(4, 4, 60, 48, 22, 66, .32, 0), (70, 0, 70, 54, 20, 74, .62, 1), (10, 30, 74, 50, 18, 58, .7, 2), (62, 40, 74, 56, 16, 70, .3, 3), (26, 62, 64, 42, 14, 46, .45, 4)]
    for (x, y, w, d, ze, zr, pk, k) in sheets:
        def zf(X, Y, w=w, d=d, ze=ze, zr=zr, pk=pk):
            # a sheet creased from its back corners to one high point at the front edge
            u = X / w
            t = np.where(u < pk, u / pk, (1 - u) / (1 - pk))
            q = Y / d
            z = ze + (zr - ze) * np.minimum(t, 1) * (.25 + .75 * q) - (1 - q) * 6
            return z
        F = b.field(x, y, w, d, zf, paper(k), ss=8)
        # the open front of the fold: warm wood and light inside
        zmax = zr
        g = b.face(x, y + d, w, 0, zmax)
        X = np.arange(w) + .5
        top = zf(X, np.full(w, float(d)))
        m = (zmax - np.arange(zmax) - .5)[:, None] <= top[None]
        R_ = np.arange(zmax)[:, None]
        depth = top[None] - (zmax - R_ - .5)
        base = m & (zmax - R_ > 13)
        g.put(base, 0, 0, 'wood2', 'gold1')
        for i in range(2, w, 5):
            g.put(base[:, i:i + 3], i, 0, 'wood4', 'gold3' if (i // 5 + k) % 4 else 'gold4', n=(0, 1, 0))
        g.put(base & (depth < 8), 0, 0, None, 'gold1')
        g.put(base & (R_ % 9 == 0), 0, 0, 'wood2', 'gold0')
        edge = m & (depth < 4)
        g.put(edge, 0, 0, 'ink9', n=(0, .9, .4), gloss=.4)
        g.put(m & (depth < 1), 0, 0, 'sand6', n=(0, .4, .9), gloss=.4)
        g.put(m & (depth >= 4) & (depth < 5), 0, 0, 'ink5', 'gold0')
        # crease line
        px = int(pk * w)
        for j in range(F.h):
            if 0 <= px < w and F.m[j, px]:
                F.r(px, j, 1, 1, 'ink9', n=(-.4, 0, .9), gloss=.4)
                F.r(px + 1, j, 1, 1, 'ink6', n=(.4, 0, .9), gloss=.4)
    # foyer along the street
    y = D - 6
    b.level(6, y - 14, W - 12, 14, 24).r(0, 0, W - 12, 14, 'ink8', n=(0, .1, 1), gloss=.3)
    g = b.face(6, y, W - 12, 0, 24)
    w = W - 12
    g.r(0, 0, w, 24, 'ink7')
    g.r(0, 0, w, 2, 'ink9', n=(0, .5, .8))
    g.r(2, 4, w - 4, 19, 'gold4', e=.85)
    g.r(2, 4, w - 4, 5, 'gold3', e=.8)
    g.r(2, 19, w - 4, 4, 'red3', e=.8)
    for i, (x, s, h) in enumerate(((10, 'ink2', 'wood1'), (18, 'red4', 'gold4'), (38, 'purple4', 'ink1'), (80, 'ink2', 'stone6'), (88, 'teal4', 'wood1'), (110, 'pink4', 'ink1'))):
        guest(g, x, 21, s, h)
    for q in (28, 60, 100):
        pendant(g, q, 4, 2)
    for q in range(2, w, 11):
        g.r(q, 4, 1, 19, 'ink6')
    g.r(54, 4, 24, 20, 'ink6')
    g.r(56, 6, 20, 18, 'gold5', e=1)
    g.r(61, 6, 1, 18, 'gold2')
    g.r(66, 6, 1, 18, 'gold2')
    g.r(71, 6, 1, 18, 'gold2')
    for k in range(2):
        b.face(48 - k * 4, D - 2 + k * 3, 48 + k * 8, 0, 3 - k).r(0, 0, 48 + k * 8, 3 - k, 'concrete6', n=UP_)
    # a clef of light by the door
    s = b.face(104, D + 1, 26, 10, 44)
    s.r(11, 36, 3, 8, 'ink5')
    clef = linemask(26, 40, [[(13, 38), (9, 38), (8, 35), (11, 33)], [(13, 38), (14, 34), (12, 6), (14, 2), (17, 5), (16, 11), (9, 18), (6, 24), (9, 30), (14, 31), (19, 28), (18, 22), (13, 20), (10, 24), (13, 27)]], 2)
    neon(s, clef, 0, 0, 'gold')
    b.light(72, 14, 'gold4', 130, 1.2)
    b.light(28, 14, 'gold4', 80, .9)
    b.light(116, 30, 'gold5', 80, .9)
    b.light(92, 50, 'gold4', 110, .8)


def paper(k=0):
    c_ = [('ink', 8), ('ink', 8), ('ink', 9), ('ink', 9), ('ink', 9)][k]

    def m(u, v):
        a, b_ = u % 14, v % 18
        h = h2(u // 14, v // 18, k)
        idx = np.where(h < .25, c_[1] - 1, c_[1])
        idx = np.where((a == 13) | (b_ == 17), c_[1] - 1, idx)
        # five lines and a few notes: it really is a score
        line = (v % 64 > 40) & (v % 5 == 0) & (k in (0, 1, 3))
        idx = np.where(line, c_[1] - 2, idx)
        note = (h2(u // 9, v // 64, k + 5) < .4) & (u % 9 < 4) & (abs(v % 64 - 46 - (u // 9 * 7) % 13) < 2) & (k in (0, 1, 3))
        idx = np.where(note, 3, idx)
        code = RID[c_[0]] * 16 + np.clip(idx, 0, 9)
        z = np.zeros(u.shape, np.float32)
        return code.astype(np.int16), np.where(a == 13, .2, 0) + z, np.where(b_ == 17, .2, 0) + z, z + .35
    return m

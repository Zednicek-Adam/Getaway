"""The power grid: a substation for every region, police where it was missing, and Voss's depots.

A substation is what a whole region is played for, so each is a small machine-cathedral in its own
materials. They share a language: copper coils that burn between their windings, a round sign with
a bolt, a red breaker lever you could not lift with one hand. In a blackout they are cold copper and
black glass; arcs and cable light exist in the glow layer only, so they appear with the current.
"""
import numpy as np

from bld_kit import C, RGB, block, brick, clap, corr, glass, h2, hedge, logs, panel, plain, plank, plaster, seam, slate, snow, st, straw, stripes, tar, tile
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_
from bld_old import arch_mask, cornice, policelamp, quoins

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


# ------------------------------------------------------------- electrical parts
def lightup(f, pairs, own=False, m=None):
    """give every pixel of these colours on this face a glow: {'navy2': 'gold3'}"""
    b = f.b
    r0, c0 = max(0, f.row), max(0, b.X + f.x)
    sl = (slice(r0, min(b.fh, f.row + f.h)), slice(c0, min(b.fw, b.X + f.x + f.w)))
    col = b.col[sl].copy()
    for k, g in pairs.items():
        q = col == C(k)
        if m is not None:
            q &= np.asarray(m, bool)[:q.shape[0], :q.shape[1]]
        b.gl[sl][q] = RGB(g)
        b.own[sl][q] = own


def nround(w):
    q = (np.arange(w) + .5 - w / 2) / (w / 2)
    return q, np.sqrt(np.maximum(.03, 1 - q * q))


def winding(f, cx, y, w, h, ramp='gold', cop='rust', p=4, hi=5, dome=0):
    """a copper coil seen from the side; the light comes out between the turns"""
    x = int(round(cx - w / 2))
    q, nz = nround(w)
    for i in range(w):
        e = abs(q[i])
        n = (q[i], nz[i], 0)
        dy = int((1 - nz[i]) * dome)
        for j in range(h):
            k = (j + dy) % p
            if k == p - 1:
                f.r(x + i, y + j, 1, 1, f'{cop}1', f'{ramp}{hi if e < .6 else hi - 1 if e < .85 else hi - 2}', n=n)
            else:
                i_ = 4 if k == 0 else 3
                i_ -= (e > .8)
                g = hi - 2 if e < .55 else hi - 3
                f.r(x + i, y + j, 1, 1, f'{cop}{i_ + (1 if -.5 < q[i] < -.2 and k == 0 else 0)}', f'{ramp}{max(0, g - (k == 1))}',
                    n=(q[i], nz[i], .5 - k * .5), gloss=.4)


def toroid(f, cx, cy, rx, ry, ramp='gold', metal='ink', hi=5):
    """the fat metal ring on top of a coil"""
    f.ell(cx, cy, rx + 1, ry + 1, f'{metal}2')
    W, H = int(2 * rx) + 1, int(2 * ry) + 1
    for i in range(W):
        for j in range(H):
            u, v = (i + .5 - W / 2) / rx, (j + .5 - H / 2) / ry
            if u * u + v * v <= 1:
                k = 8 if v < -.55 else 7 if v < -.1 else 6 if v < .45 else 4
                f.r(int(cx - rx) + i, int(cy - ry) + j, 1, 1, f'{metal}{k}', n=(u * .7, .6, -v), gloss=.5)
    f.r(cx - rx + 2, cy - (1 if ry > 3 else 0), 2 * rx - 4, 2 if ry > 3 else 1, f'{ramp}{hi}', f'{ramp}{hi}')


def tesla(b, x, y, z, h=20, r=6, ramp='gold', base='ink4', cop='rust', top=None, hi=5, ball=True):
    """a coil that stands on a roof"""
    b.cyl(x, y, r + 3, z, 3, plain(base), plain(st(base, 1)), rim=st(base, 2))
    f = b.face(x - r - 8, y + r // 2, 2 * r + 16, z + 3, h + 14)
    winding(f, r + 8, 14, 2 * r, h, ramp, cop, hi=hi, dome=3)
    R = top or r + 4
    toroid(f, r + 8, 12, R, max(3, R * .42), ramp, hi=hi)
    if ball:
        f.r(r + 7, 3, 2, 5, 'ink6')
        f.ell(r + 8, 3.5, 3, 3, 'ink8', f'{ramp}{hi + 1}', gloss=.6)
    f.top = (x, z + h + 13, y + r // 2)
    return f


def bushing(b, x, y, z, n=4, col='sand5', r=4, ramp='gold', cap=True):
    """stack of porcelain discs with a conductor on top"""
    h = n * 4 + 4
    f = b.face(x - r - 1, y, 2 * r + 2, z, h)
    for j in range(n):
        yy = 4 + j * 4
        rr = r if j else r - 1
        q, nz = nround(2 * rr)
        for i in range(2 * rr):
            f.r(r + 1 - rr + i, yy, 1, 2, st(col, 1 if q[i] < .1 else 0), n=(q[i], nz[i], .5), gloss=.5)
            f.r(r + 1 - rr + i, yy + 2, 1, 1, st(col, -1), n=(q[i], nz[i], -.4), gloss=.5)
        f.r(r - rr + 3, yy + 3, 2 * rr - 4, 1, st(col, -3))
    if cap:
        f.r(r - 1, 1, 4, 3, 'gold3', f'{ramp}3', gloss=.5)
        f.r(r, 0, 2, 2, 'gold5', f'{ramp}5')
    return f


def cable(b, x0, y0, z0, x1, y1, z1, sag=5, col='ink3', glow=None, t=1):
    """hanging line between two points"""
    n = int(max(abs(x1 - x0), abs(y1 - y0 - z1 + z0))) * 2 + 1
    f = b.face(0, 0, b.W, 0, 1)
    for i in range(n + 1):
        a = i / n
        x = x0 + (x1 - x0) * a
        y = y0 + (y1 - y0) * a
        z = z0 + (z1 - z0) * a - np.sin(a * np.pi) * sag
        f.zt = z
        f.r(round(x), round(y - z), 1, t, col, glow)


def arc(b, x0, r0, x1, r1, ramp='gold', seed=0, amp=5, seg=6, own=False, hi=6):
    """lightning, glow only. Rows are r = y - z. Shows wherever there is something behind it."""
    n = max(3, int(np.hypot(x1 - x0, r1 - r0) / seg))
    ps = []
    for i in range(n + 1):
        a = i / n
        k = 0 if i in (0, n) else (h2(i, seed, 3) - .5) * 2 * amp
        ps.append((x0 + (x1 - x0) * a + k * (abs(r1 - r0) > abs(x1 - x0)), r0 + (r1 - r0) * a + k * (abs(r1 - r0) <= abs(x1 - x0))))
    f = b.face(0, 0, b.W, 0, 1)
    pts = []
    for (ax, ay), (bx, by) in zip(ps, ps[1:]):
        k = int(max(abs(bx - ax), abs(by - ay))) + 1
        pts += [(round(ax + (bx - ax) * i / k), round(ay + (by - ay) * i / k)) for i in range(k + 1)]
    for dx, dy, g in ((-1, 0, hi - 3), (1, 0, hi - 3), (0, -1, hi - 3), (0, 1, hi - 3), (0, 0, hi)):
        for x, y in pts:
            r_, c_ = b.Y + y + dy, b.X + x + dx
            if 0 <= r_ < b.fh and 0 <= c_ < b.fw and b.col[r_, c_] >= 0:
                b.gl[r_, c_] = RGB(f'{ramp}{g}')
                b.own[r_, c_] = own


BOLT = [(.22, -.86), (-.56, .14), (-.06, .14), (-.26, .86), (.56, -.2), (.06, -.2), (.42, -.86)]


def bolt(f, cx, cy, r, col='gold5', glow='gold6', edge=None):
    if edge:
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            f.poly([(cx + a * r + dx, cy + c_ * r + dy) for a, c_ in BOLT], edge, edge)
    f.poly([(cx + a * r, cy + c_ * r) for a, c_ in BOLT], col, glow)


def boltsign(f, cx, cy, r, ramp='gold', rim='ink6', back='navy1', dots=True, inner=None):
    """the round sign every substation wears"""
    f.ell(cx, cy, r + 2, r + 2, st(rim, -3))
    f.ell(cx, cy, r + 1, r + 1, rim, n=(0, .8, .5), gloss=.4)
    f.ell(cx, cy, r + 1, r + 1, st(rim, 1), hole=1, n=(0, .6, .8), gloss=.4)
    f.ell(cx, cy, r - 1, r - 1, back, inner or f'{ramp}1')
    f.ell(cx, cy, r - 2, r - 2, f'{ramp}5', f'{ramp}4', hole=1.6)
    bolt(f, cx, cy, r * .82, 'sand6', f'{ramp}6', edge=f'{ramp}2')
    if dots and r > 11:
        for i in range(12):
            a = i * np.pi / 6
            f.r(np.floor(cx + np.cos(a) * (r + .5)), np.floor(cy + np.sin(a) * (r + .5)), 1, 1, f'{ramp}5', f'{ramp}6')


def breaker(f, x, y, h=32, ramp='gold', plate='ink3', rim='ink6', on=True, w=19):
    """knife switch on a wall plate: the arm stands out over the wall"""
    f.shade(x - 1, y + h, w + 2, 2, -1)
    f.r(x, y, w, h, plate, n=(0, 1, 0), gloss=.3)
    f.frame(x, y, w, h, rim, n=(0, .9, .4))
    for (a, c_) in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)):
        f.r(x + a, y + c_, 1, 1, st(rim, 2))
    cx = x + w // 2
    # slate slot, contacts, pivot
    f.r(cx - 3, y + 4, 7, h - 8, 'ink1')
    for yy in (y + 4, y + h - 9):
        f.r(cx - 4, yy, 3, 5, 'gold3', f'{ramp}4' if yy == y + 4 else None, gloss=.5)
        f.r(cx + 2, yy, 3, 5, 'gold3', f'{ramp}4' if yy == y + 4 else None, gloss=.5)
    # lamps: green side burns when there is current
    f.r(x + 2, y + 5, 2, 2, 'leaf4', 'leaf6')
    f.r(x + 2, y + h - 7, 2, 2, 'red3')
    # arm
    ay = y + h - 11
    f.r(cx - 1, y + 2, 3, h - 12, 'ink7', n=(0, 1, .2), gloss=.5)
    f.r(cx - 1, y + 2, 1, h - 12, 'ink9', n=(-.6, .8, 0), gloss=.5)
    f.ell(cx + .5, ay + 1, 3, 3, 'ink5', gloss=.5)
    f.ell(cx + .5, ay + 1, 1.4, 1.4, 'ink8', gloss=.5)
    f.ell(cx + .5, y + .5, 5.4, 5.4, 'red1')
    f.ell(cx + .5, y + .5, 4.5, 4.5, 'red4', n=(0, .8, .5), gloss=.6)
    f.ell(cx - .6, y - .8, 1.7, 1.7, 'red6', gloss=.6)


def coilglass(f, x, y, w, h, ramp='gold', bar='ink4', arch=0, cop='rust', twin=False, hi=5):
    """a window with a transformer coil behind it"""
    m = arch_mask(w, h, arch) if arch else np.ones((h, w), bool)
    Y, X = np.mgrid[0:h, 0:w]
    f.put(m, x, y, 'navy0', f'{ramp}0', gloss=.8)
    cx = w / 2
    d = np.hypot((X + .5 - cx) / (w * .5), (Y - h * .35) / (h * .62))
    f.put(m & (d < 1), x, y, None, f'{ramp}1')
    f.put(m & (d < .72), x, y, None, f'{ramp}2')
    f.put(m & (Y >= h - 4), x, y, 'ink2', f'{ramp}0')
    ws = max(5, int(w * (.24 if twin else .4)))
    for c_ in ((w * .28, w * .72) if twin else (cx,)):
        t = int(h * .34)
        winding(f, x + c_, y + t, ws, h - t - 3, ramp, cop, hi=hi)
        toroid(f, x + c_, y + t - 2, ws * .5 + 2.4, 2.6, ramp, hi=hi)
        f.ell(x + c_, y + t - 6, 1.7, 1.7, 'ink7', f'{ramp}6')
    if twin:
        for i in range(int(w * .28), int(w * .72)):
            f.r(x + i, y + int(h * .34) - 7 + (i * 5 % 3), 1, 1, None, f'{ramp}6')
    refl = m & ((X + Y > w * .5) & (X + Y < w * .5 + 3)) & (Y < h * .6)
    f.b.gloss[f.row + y:f.row + y + h, f.b.X + f.x + x:f.b.X + f.x + x + w][refl] = .9
    # bars
    f.put(m & (X == w // 2) & (Y < h * .1), x, y, bar)
    f.put(m & ((X == 0) | (X == w - 1) | (Y == h - 1)), x, y, bar)


# ------------------------------------------------------------------ substations
@bld('old_substation')
def s_old(b, v):
    """A power station that thinks it is a cathedral."""
    D = b.D
    for s, x in ((0, 0), (1, 100)):
        f, dk = b.box(x, 6, 44, D - 6, 0, 32, brick('brick3', 5 + s, amt=.24), tar('ink4', 3 + s), par=3, cop='stone5')
        f.fill(block('stone4', 3, 12, 6), 0, 25, 44, 7)
        cornice(f, 1, 44, 'stone4')
        quoins(f, 0 if not s else 40, 4, 'stone5', 25, 8)
        for q in (24, 58):
            dk.r(8, q - 6, 24, 18, 'stone4')
            dk.frame(8, q - 6, 24, 18, 'stone5')
        if s == 0:
            win(f, 8, 9, 12, 14, 'a', 'stone5', arch=1, mul='cross')
            win(f, 26, 9, 12, 14, 'p', 'stone5', arch=1, mul='cross')
        else:
            breaker(f, 13, 3, 28, 'gold', 'stone2', 'gold3')
    # nave
    x, w = 34, 76
    ze, zr = 34, 74
    r = b.gable_ns(x, 0, w, D, ze, zr, nave_mat(), over=3, side=4, cap='teal5', barge='stone6', bt=3)
    g = b.gable_wall(x, D, w, 0, ze, zr, brick('brick4', 9, amt=.26))
    lightup(r, {'navy1': 'gold2', 'navy2': 'gold3', 'navy3': 'gold4'})
    b.gable_ns(x, D - 3, w, 3, ze, zr, plain('stone4'), over=3, side=4, barge='stone6', bt=4)
    h = g.h
    g.fill(block('stone4', 7, 12, 6), 0, h - 7, w, 7)
    for q in (0, w - 7):
        g.fill(block('stone5', 3, 7, 6), q, h - ze - 2, 7, ze + 2)
        g.r(q - 1, h - ze - 5, 9, 3, 'stone6', n=(0, .5, .8))
    # great arch: two coils and the light between them
    g.put(arch_mask(50, 41, .8), 13, h - 41, 'stone5', n=(0, .9, .4))
    for i in range(9):
        a = np.pi * (i + .5) / 9
        g.line(38 - np.cos(a) * 21, h - 21 - np.sin(a) * 17, 38 - np.cos(a) * 25, h - 21 - np.sin(a) * 20, 'stone3')
    coilglass(g, 17, h - 37, 42, 36, 'gold', 'stone5', .8, twin=True)
    for q in (17 + 13, 17 + 28):
        g.r(q, h - 34, 1, 33, 'stone4')
    g.r(17, h - 13, 42, 1, 'stone4')
    g.r(12, h - 2, 52, 2, 'stone6', n=(0, .3, 1))
    g.r(10, h, 56, 3, 'stone5', n=(0, .2, 1))
    boltsign(g, 38, 19, 12, 'gold', 'gold3', 'red1')
    # lamps at the door
    walllamp(g, 9, h - 24)
    walllamp(g, 67, h - 24, light=False)
    # coils on the wings, their cables go into the nave
    for (cx, cy) in ((20, 28), (20, 62), (124, 28), (124, 62)):
        tesla(b, cx, cy, 30, 18, 6, 'gold', 'stone3')
    for cy in (28, 62):
        cable(b, 26, cy + 3, 42, 44, cy + 3, 42, 3, 'ink2', 'gold2')
        cable(b, 118, cy + 3, 42, 100, cy + 3, 42, 3, 'ink2', 'gold2')
    arc(b, 20, 28 - 60, 20, 62 - 50, 'gold', 4, 6)
    arc(b, 124, 28 - 60, 124, 62 - 50, 'gold', 8, 6)
    f_ = b.face(x + w // 2 - 6, D - 3, 13, zr + 1, 16)
    f_.r(6, 0, 1, 16, 'gold4')
    f_.poly([(8, 1), (2, 8), (6, 8), (4, 14), (11, 6), (7, 6), (9, 1)], 'gold4', 'gold5', gloss=.5)
    b.light(72, 20, 'gold4', 130, 1.5)
    b.light(72, 58, 'gold5', 110, 1.1)
    b.light(20, 62, 'gold4', 100, 1)
    b.light(124, 62, 'gold4', 100, 1)


def nave_mat():
    sl, gl = slate('purple3', 12), glass('navy2', 8, 7, 'teal4', 3)

    def m(u, v):
        a, b_ = sl(u, v), gl(u, v)
        q = (v > 5) & (v < 28) & (u % 40 > 5) & (u % 40 < 38)
        e = (v > 4) & (v < 29) & (u % 40 > 4) & (u % 40 < 39) & ~q
        out = [np.where(q, x1, x0) for x0, x1 in zip(a, b_)]
        out[0] = np.where(e, C('teal4'), out[0]).astype(np.int16)
        return tuple(out)
    return m


@bld('docks_substation')
def s_docks(b, v):
    """Half engine room, half ship: brass portholes, a drum of sea cable, a telegraph for a lever."""
    D, H = b.D, 40
    f, dk = b.box(0, 0, b.W, D, 0, H, corr('teal3', 5, 8, 'rust3', .06), panel('concrete2', 2, 24, 24, .3), par=2, cop='gold3')
    f.r(0, H - 6, b.W, 6, 'navy2')
    f.r(0, H - 6, b.W, 1, 'gold3', n=(0, .5, .8))
    f.r(0, 1, b.W, 3, 'red3')
    # hull of the machine hall
    r = b.barrel(2, 2, 140, 52, H - 2, H + 18, hull_mat(), 'ew')
    lightup(r, {'navy1': 'cyan1', 'navy2': 'cyan2', 'navy3': 'cyan3'})
    for i in range(3):
        x = 18 + i * 40
        q = b.face(x, 52, 30, H - 2, 9)
        q.r(0, 0, 30, 9, 'ink2')
        for k in range(3):
            panes(q, 1 + k * 10, 1, 8, 7, 'waw'[k], 'cyan', hi=4)
    # portholes with coils
    for i, cx in enumerate((26, 62)):
        port_(f, cx, 20, 16, 'cyan')
    # door like a bulkhead
    f.r(82, H - 26, 18, 26, 'rust2')
    f.r(83, H - 25, 16, 25, 'red3', n=(0, 1, .1))
    f.frame(84, H - 24, 14, 22, 'red2')
    port(f, 91, H - 17, 5, 'w', 'gold3', 'cyan')
    f.ell(91, H - 7, 3, 3, 'ink5', hole=1.2)
    f.r(80, H, 22, 3, 'concrete4', n=UP_)
    # telegraph: the lever of a ship, two metres across
    T = b.face(104, D + 2, 38, 0, 58)
    T.r(14, 32, 10, 26, 'gold2', n=(0, 1, 0), gloss=.5)
    T.r(15, 32, 3, 26, 'gold4', n=(-.5, .8, 0), gloss=.5)
    T.r(9, 54, 20, 4, 'gold3', n=(0, .7, .6), gloss=.5)
    T.ell(19, 20, 17.5, 17.5, 'gold1')
    T.ell(19, 20, 16.5, 16.5, 'gold3', n=(0, .8, .5), gloss=.5)
    T.ell(19, 20, 13.5, 13.5, 'sand6', 'cyan5')
    T.poly([(19, 20), (7, 13), (7, 27)], 'red4', 'red3')
    T.poly([(19, 20), (31, 11), (32.6, 20), (31, 29)], 'cyan4', 'cyan3')
    T.ctext(19, 9, 'ON', 'ink1', 'navy1', font=3)
    T.line(19, 20, 33, 7, 'ink6', t=3)
    T.line(19, 20, 33, 7, 'ink8')
    T.ell(35, 5, 4.6, 4.6, 'red1')
    T.ell(35, 5, 3.8, 3.8, 'red4', n=(0, .8, .5), gloss=.6)
    T.r(33, 3, 2, 2, 'red6')
    T.ell(19, 20, 3, 3, 'gold4', gloss=.5)
    # drum of sea cable
    G = b.face(2, D - 6, 40, H - 2, 40)
    G.ell(20, 20, 20, 20, 'wood1')
    G.ell(20, 20, 19, 19, 'wood3', n=(0, .95, .2))
    G.ell(20, 20, 19, 19, 'wood5', hole=2)
    for i, r_ in enumerate((14, 11, 8)):
        G.ell(20, 20, r_, r_, 'ink2')
        G.ell(20, 20, r_ - .5, r_ - .5, 'teal4', ['cyan4', 'cyan5', 'cyan4'][i], hole=1.8)
    G.ell(20, 20, 5, 5, 'gold3', gloss=.5)
    G.ell(20, 20, 2, 2, 'ink1')
    for a in range(6):
        G.r(20 + np.cos(a * np.pi / 3 + .3) * 16.4 - 1, 20 + np.sin(a * np.pi / 3 + .3) * 16.4 - 1, 2, 2, 'ink4')
    # sign on a mast
    S = b.face(48, D - 10, 40, H - 2, 52)
    S.r(18, 34, 4, 18, 'ink4')
    S.line(6, 50, 18, 34, 'ink4', t=2)
    S.line(33, 50, 21, 34, 'ink4', t=2)
    boltsign(S, 20, 19, 17, 'cyan', 'gold3', 'navy1')
    for (cx, cy) in ((98, 72), (120, 76)):
        tesla(b, cx, cy, H - 2, 15, 6, 'cyan', 'ink4')
    cable(b, 98, 75, H + 16, 120, 79, H + 16, 5, 'ink2', 'cyan3')
    cable(b, 80, 86, H + 24, 98, 75, H + 18, 4, 'ink2', 'cyan3')
    # funnel
    b.cyl(24, 24, 9, H + 10, 24, stripes(['red3', 'red3', 'sand6', 'ink3'], 7, False), plain('ink1'), rim='ink5')
    arc(b, 98, 72 - H - 28, 120, 76 - H - 28, 'cyan', 2, 4)
    b.light(26, 20, 'cyan4', 100, 1.2)
    b.light(62, 20, 'cyan4', 100, 1.2)
    b.light(68, 66, 'cyan5', 120, 1.1)
    b.light(123, 36, 'cyan4', 90, 1)


def hull_mat():
    a_, g_ = corr('rust3', 3, 10, 'rust4', .08), glass('navy2', 9, 8, 'ink5', 5)

    def m(u, v):
        a, g = a_(u, v), g_(u - 6, v)
        k = (u - 5) % 45
        q = (k > 5) & (k < 33) & (v > 186) & (v < 203) & (u > 44)
        e = (k > 3) & (k < 35) & (v > 184) & (v < 205) & (u > 44) & ~q
        rib = ((u - 1) % 45 < 4)
        out = [np.where(q, y, x) for x, y in zip(a, g)]
        out[0] = np.where(e, C('ink5'), np.where(rib, C('rust2') + ((u - 1) % 45 < 1) * 2, out[0])).astype(np.int16)
        return tuple(out)
    return m


def port_(f, cx, cy, r, ramp):
    f.ell(cx, cy, r + 2, r + 2, 'gold1')
    f.ell(cx, cy, r + 1, r + 1, 'gold3', n=(0, .8, .5), gloss=.5)
    f.ell(cx, cy, r + 1, r + 1, 'gold4', hole=1, n=(0, .6, .7), gloss=.5)
    f.ell(cx, cy, r - 1.5, r - 1.5, 'navy0', f'{ramp}1', gloss=.8)
    f.ell(cx, cy, r - 4, r - 5, None, f'{ramp}2')
    winding(f, cx, int(cy - r * .3), 13, int(r * 1.02), ramp)
    toroid(f, cx, cy - r * .3 - 1, 9.5, 3.4, ramp)
    for i in range(8):
        a = i * np.pi / 4 + .4
        f.r(np.floor(cx + np.cos(a) * (r + .2)), np.floor(cy + np.sin(a) * (r + .2)), 2, 2, 'gold5')


@bld('frost_substation')
def s_frost(b, v):
    """Timber halls under snow around a glass tower; the snow has melted where the coils stand."""
    from bld_frost import snow_ew, snow_ns, snowchim, snowtop
    D = b.D
    # yard behind, with the tower and the coils
    b.wall(80, 46, 64, 0, 18, block('stone3', 4, 12, 7), foot=0)
    snowtop(b, 80, 0, 64, 46, 18, 3)
    cx, cy, r = 96, 32, 22
    t = b.level(cx - r - 4, cy - r - 2, 2 * r + 8, 2 * r + 8, 18)
    t.ell(r + 4, r + 4, r + 4, r + 2, 'ice4', n=(0, .2, 1))
    t.ell(r + 4, r + 4, r + 3, r + 1, 'stone3', 'cyan0')
    b.cyl(cx, cy, r, 18, 60, glass('navy2', 9, 60, 'ice4', 2), None, foot=0)
    W = 2 * r
    lightup(b.face(cx - r, cy + r, W, 18, 60 + r), {'navy1': 'cyan1', 'navy2': 'cyan1', 'navy3': 'cyan2'})
    F2 = b.face(cx - r, cy + r, W, 18, 60)
    winding(F2, r, 17, 20, 40, 'cyan', dome=4)
    toroid(F2, r, 15, 15, 5, 'cyan')
    F2.r(r - 1, 3, 2, 7, 'ink6')
    F2.ell(r, 4, 3.4, 3.4, 'ink8', 'cyan6')
    for q in (7, 15, 29, 37):
        F2.r(q, 1, 1, 56, 'ice4')
    b.dome(cx, cy, r + 1.5, 77, 11, snow(5, 3))
    b.cyl(cx, cy, 7, 86, 5, plain('wood4'), plain('ice5'))
    t = b.face(cx - 6, cy + 4, 13, 91, 18)
    t.r(6, 6, 1, 12, 'ink5')
    t.ell(6.5, 5, 4.5, 4.5, 'ice5', 'cyan6', gloss=.7)
    m = b.level(122, 12, 22, 17, 19)
    m.ell(11, 8, 10.5, 7.5, 'ice4', n=(0, .2, 1))
    m.ell(11, 8, 9, 6, 'wood2', 'cyan0')
    tesla(b, 133, 20, 19, 18, 6, 'cyan', 'ink4')
    arc(b, 98, 32 - 100, 133, 20 - 48, 'ice', 5, 5)
    cable(b, 112, 40, 70, 133, 23, 38, 6, 'ink2', 'cyan3')
    # right hall, low
    f = b.wall(84, D - 6, 60, 0, 26, logs('wood3', 4), foot=0)
    f.fill(block('stone3', 5, 11, 6), 0, 19, 60, 7)
    win(f, 6, 4, 11, 12, 'p', 'wood5', mul='cross')
    snow_ew(b, 82, 44, 62, D - 50, 26, 44, seed=5)
    X = b.face(118, D - 1, 24, 0, 40)
    X.r(3, 36, 17, 4, 'stone4', n=(0, .3, 1))
    breaker(X, 2, 7, 30, 'cyan', 'wood2', 'ink6')
    X.r(1, 4, 6, 3, 'ice6', n=(0, .6, .8))
    X.r(15, 4, 6, 3, 'ice6', n=(0, .6, .8))
    # left hall with the sign in its gable
    w, ze, zr = 72, 28, 66
    g = b.gable_wall(2, D, w, 0, ze, zr, logs('wood4', 2), foot=0)
    h = g.h
    g.fill(block('stone4', 3, 12, 7), 0, h - 8, w, 8)
    snow_ns(b, 2, 4, w, D - 4, ze, zr, seed=3, trim='cyan4')
    g.r(1, h - 28, w - 2, 3, 'wood2')
    g.r(1, h - 28, w - 2, 1, 'wood5', n=(0, .5, .8))
    coilglass(g, 5, h - 24, 18, 22, 'cyan', 'wood5')
    coilglass(g, w - 23, h - 24, 18, 22, 'cyan', 'wood5')
    door(g, 29, 14, 21, 'cyan2', 'wood5', style='double', ramp='cyan')
    boltsign(g, w / 2, 26, 13, 'cyan', 'wood5', 'navy1')
    drip(g, w // 2 - 11, 9, 22, 7, 2, 4)
    b.light(38, 14, 'cyan4', 110, 1.2)
    b.light(38, 46, 'cyan5', 100, 1)
    b.light(96, 60, 'cyan5', 150, 1.5)
    b.light(133, 40, 'cyan4', 80, .8)


@bld('foundry_substation')
def s_foundry(b, v):
    """An iron drum full of burning copper rings, bolted into a brick works."""
    from bld_foundry import gang, hazard
    D, H = b.D, 36
    f, dk = b.box(0, 0, b.W, D, 0, H, brick('brick2', 7, amt=.26), panel('concrete2', 4, 24, 24), par=3, cop='rust4')
    f.r(0, H - 6, b.W, 6, 'concrete2')
    hazard(f, 0, H - 4, b.W, 4)
    for x in (0, 34, 104, 137):
        f.r(x, 0, 7, H - 6, 'rust2', n=(0, 1, 0))
        f.r(x, 0, 1, H - 6, 'rust4')
        for j in range(3, H - 8, 6):
            f.r(x + 3, j, 2, 2, 'rust4')
    coilglass(f, 9, 5, 23, 25, 'rust', 'ink3', .7, hi=5)
    f.frame(8, 4, 25, 27, 'rust4') if 0 else None
    breaker(f, 113, 0, 31, 'gold', 'ink2', 'rust4', w=21)
    # drum
    cx, cy, r = 72, 56, 37
    F = b.cyl(cx, cy, r, 0, 62, corr('rust3', 5, 12, 'rust4', .2), plain('ink2'))
    for yy, hh in ((0, 4), (18, 3), (44, 3)):
        for i in range(2 * r):
            q = (i + .5 - r) / r
            dy = int(np.sqrt(max(0, 1 - q * q)) * r) - r
            F.r(i, yy + dy, 1, hh, 'ink5', n=(q, .7, .5), gloss=.4)
            F.r(i, yy + dy + hh, 1, 1, 'rust1')
            if i % 6 == 2:
                F.r(i, yy + dy + 1, 2, 2, 'ink7', gloss=.4)
    t = b.level(cx - r, cy - r, 2 * r, 2 * r, 62)
    t.ell(r, r, r, r, 'ink5', hole=4, gloss=.4)
    t.ell(r, r, r, r, 'ink7', hole=1, gloss=.4)
    t.ell(r, r, r - 4, r - 4, 'ink1', 'rust1')
    for i, q in enumerate((30, 25, 20, 15, 10)):
        t.ell(r, r, q, q, 'rust4', ['red3', 'red4', 'rust5', 'gold4', 'gold5'][i], hole=2.6, gloss=.4)
        t.ell(r, r, q, q, 'rust5', ['red4', 'red5', 'gold4', 'gold5', 'gold6'][i], hole=1, gloss=.4)
    t.ell(r, r, 5, 5, 'gold3', 'gold6')
    for a in range(4):
        t.line(r + np.cos(a * np.pi / 2 + .8) * 31, r + np.sin(a * np.pi / 2 + .8) * 31, r + np.cos(a * np.pi / 2 + .8) * 7, r + np.sin(a * np.pi / 2 + .8) * 7, 'ink3', t=2)
    # gear and sign on the front of the drum
    G = b.face(cx - 27, D + 1, 54, 12, 54)
    for i in range(12):
        a = i * np.pi / 6
        G.poly([(27 + np.cos(a + d) * q, 27 + np.sin(a + d) * q) for d, q in ((-.16, 20), (-.11, 26), (.11, 26), (.16, 20))], 'ink4', gloss=.4)
        G.poly([(27 + np.cos(a + d) * q, 27 + np.sin(a + d) * q) for d, q in ((-.12, 20), (-.08, 25), (.08, 25), (.12, 20))], 'rust4', gloss=.4)
    G.ell(27, 27, 22, 22, 'ink2')
    G.ell(27, 27, 21, 21, 'rust4', n=(0, .9, .4), gloss=.4)
    G.ell(27, 27, 21, 21, 'rust5', hole=1, n=(0, .7, .6), gloss=.4)
    boltsign(G, 27, 27, 15, 'gold', 'ink6', 'red0', inner='red2')
    # doors under the wheel
    X = b.face(56, D, 32, 0, 13)
    X.r(0, 0, 32, 13, 'ink2')
    X.r(2, 1, 28, 12, 'red3', 'red3')
    X.r(2, 6, 28, 7, 'rust4', 'rust4')
    X.r(2, 10, 28, 3, 'gold4', 'gold4')
    for q in (8, 15, 22):
        X.r(q, 0, 2, 13, 'ink2')
    # porcelain towers with fire on top
    for x, y in ((16, 30), (16, 66), (126, 30), (126, 66)):
        b.cyl(x, y, 9, H - 3, 5, plain('ink4'), plain('ink3'), rim='ink5')
        bushing(b, x, y + 4, H + 2, 6, 'red3', 7, 'gold')
        e = b.face(x - 5, y + 4, 10, H + 27, 9)
        e.ell(5, 5, 4.6, 4.6, 'rust3', 'red4')
        e.ell(5, 5, 3.2, 3.2, 'gold4', 'gold5')
    for y in (30, 66):
        cable(b, 20, y + 4, H + 30, 42, y + 2, 60, 3, 'rust3', 'red4', 2)
        cable(b, 122, y + 4, H + 30, 102, y + 2, 60, 3, 'rust3', 'red4', 2)
    b.light(20, 18, 'rust4', 85, 1.1)
    b.light(72, 40, 'gold4', 120, 1.2)
    b.light(72, 84, 'rust4', 170, 1.4)
    b.light(72, 8, 'rust4', 90, 1)


@bld('neon_substation')
def s_neon(b, v):
    """A slot machine for electricity: three reels of coil, an arm to pull, a storm in a glass ball."""
    D, H = b.D, 42
    f, dk = b.box(0, 0, b.W, D, 0, H, panel('ink3', 5, 18, 14, .25), tar('ink4', 4), par=3, cop='purple4')
    f.r(0, H - 4, b.W, 4, 'purple2')
    # reels
    f.r(14, 4, 80, 32, 'ink6', n=(0, .9, .3), gloss=.5)
    f.r(14, 4, 80, 1, 'ink8', n=(0, .5, .8), gloss=.5)
    f.r(16, 6, 76, 28, 'ink1')
    for i, r in enumerate(('pink', 'cyan', 'pink')):
        coilglass(f, 17 + i * 25, 6, 24, 28, r, 'ink5')
    neon(f, linemask(88, 40, [[(3, 0), (84, 0), (87, 3), (87, 35), (84, 38), (3, 38), (0, 35), (0, 3), (3, 0)]]), 10, 1, 'pink')
    # way in
    f.r(100, H - 25, 18, 25, 'ink1')
    f.r(102, H - 23, 14, 23, 'pink3', e=.8)
    f.r(102, H - 23, 14, 6, 'pink4', e=.9)
    f.r(108, H - 23, 2, 23, 'ink1')
    neon(f, linemask(20, 26, [[(0, 25), (0, 0), (19, 0), (19, 25)]]), 99, H - 26, 'cyan')
    f.text(101, 5, 'GRID', 'pink5', 'pink4', font=3)
    # the arm
    A = b.face(120, D + 3, 24, 4, 66)
    A.r(1, 30, 20, 26, 'ink2')
    A.r(2, 31, 18, 24, 'ink6', n=(0, 1, .1), gloss=.5)
    A.frame(2, 31, 18, 24, 'ink8', gloss=.5)
    A.r(9, 34, 4, 18, 'ink1', 'pink2')
    A.r(9, 14, 5, 30, 'ink4', gloss=.6)
    A.r(9, 14, 2, 30, 'ink9', n=(-.6, .8, 0), gloss=.6)
    A.r(11, 14, 2, 30, 'ink7', gloss=.6)
    A.ell(11.5, 44, 5, 5, 'ink3')
    A.ell(11.5, 44, 4, 4, 'ink7', n=(0, .9, .4), gloss=.6)
    ball(A, 11.5, 9, 8.5, 'red', 'red2')
    # globe on a plinth
    cx, cy, R = 72, 44, 30
    p = b.cyl(cx, cy, 26, H - 3, 9, panel('purple2', 3, 9, 9, 0), plain('ink3'), rim='purple4')
    for i in range(52):
        q = (i + .5 - 26) / 26
        dy = int(np.sqrt(max(0, 1 - q * q)) * 26) - 26
        p.r(i, 3 + dy, 1, 2, 'pink5', 'pink4', n=(q, .8, .2))
    G = b.face(cx - R, cy + 12, 2 * R, H + 4, 2 * R)
    Y, X = np.mgrid[0:2 * R, 0:2 * R]
    u, w = (X + .5 - R) / R, (Y + .5 - R) / R
    d = np.hypot(u, w)
    m = d <= 1
    for lo, hi, c_, g_ in ((0, .45, 'purple3', 'purple3'), (.45, .75, 'purple2', 'purple2'), (.75, .92, 'purple1', 'purple1'), (.92, 1.01, 'purple4', 'pink3')):
        G.put(m & (d >= lo) & (d < hi), 0, 0, c_, g_, gloss=.9)
    G.r(R - 3, R + 8, 6, R - 8, 'ink5', 'purple1')
    G.r(R - 3, R + 8, 2, R - 8, 'ink7', 'purple2')
    G.ell(R, R + 4, 7.5, 7.5, 'ink3', 'pink3')
    G.ell(R, R + 4, 6, 6, 'ink7', 'pink6', n=(0, .8, .5), gloss=.5)
    nn = np.stack([u, np.sqrt(np.maximum(0, 1 - np.minimum(1, d) ** 2)), -w], -1)
    b.n[G.row:G.row + 2 * R, b.X + G.x:b.X + G.x + 2 * R][m] = nn[m]
    b.z[G.row:G.row + 2 * R, b.X + G.x:b.X + G.x + 2 * R][m] = (H + 4 + 2 * R - Y)[m]
    row = cy + 12 - H - 4 - 2 * R
    for i in range(11):
        a = i * 2 * np.pi / 11 + .3
        e = R * .93
        arc(b, cx + np.cos(a) * 7, row + R + 4 + np.sin(a) * 7, cx + np.cos(a) * e, row + R + np.sin(a) * e, ['pink', 'cyan', 'purple'][i % 3], i + 3, 5, 5)
        G.ell(R + np.cos(a) * e, R + np.sin(a) * e, 1.8, 1.8, None, 'pink6')
    G.put(m & (d > .7) & (d < .86) & (u < -.15) & (w < -.25), 0, 0, 'purple6', 'pink5', gloss=.9)
    # sign, hung off the front like a coin
    S = b.face(37, D + 2, 34, H - 6, 34)
    boltsign(S, 17, 17, 15, 'pink', 'ink7', 'purple1')
    neon(S, ring_(34, 17, 17, 13.4), 0, 0, 'cyan', hal=False)
    for x, y, r in ((18, 24, 'cyan'), (18, 66, 'pink'), (126, 24, 'pink'), (126, 62, 'cyan')):
        tesla(b, x, y, H - 3, 14, 6, r, 'ink3')
        cable(b, x, y + 3, H + 12, 48 if x < 72 else 96, 52, H + 4, 4, 'ink2', f'{r}3')
    b.light(54, 20, 'pink4', 120, 1.4)
    b.light(72, 78, 'pink4', 170, 1.6)
    b.light(110, 16, 'cyan4', 80, 1)
    b.light(18, 58, 'cyan4', 90, .9)


def ball(f, cx, cy, r, ramp='red', glow=None):
    for j in range(int(2 * r) + 1):
        for i in range(int(2 * r) + 1):
            u, w = (i + .5 - r) / r, (j + .5 - r) / r
            if u * u + w * w <= 1:
                k = u * .5 + w
                f.r(int(cx - r) + i, int(cy - r) + j, 1, 1, f'{ramp}{5 if k < -.6 else 4 if k < .3 else 3 if k < .8 else 2}', glow,
                    n=(u, np.sqrt(max(0, 1 - u * u - w * w)), -w), gloss=.6)
    f.ell(cx - r * .3, cy - r * .4, r * .22, r * .18, f'{ramp}6', gloss=.6)


def ring_(n, cx, cy, r, t=1.1):
    Y, X = np.mgrid[0:n, 0:n]
    d = np.hypot(X + .5 - cx, Y + .5 - cy)
    return (d < r) & (d > r - t)


def scoops(b, x, y, z, cols, ramp='coral'):
    """an insulator, or an ice cream; nobody in this town could say"""
    r = 6
    h = 12 + len(cols) * 6 + 6
    f = b.face(x - r - 2, y, 2 * r + 4, z, h)
    for j in range(12):
        w = 5 + j // 2
        q, nz = nround(w)
        for i in range(w):
            c_ = 'sand2' if (i + j) % 4 == 0 or (i - j) % 4 == 0 else 'sand4'
            f.r(r + 2 - w // 2 + i, h - 1 - j, 1, 1, c_, n=(q[i], nz[i], 0))
    for k, c_ in enumerate(cols):
        ramp_, i_ = split(c_)
        ball(f, r + 2, h - 13 - k * 6, 6.4 - k * .6, ramp_)
    f.ell(r + 2, h - 14 - len(cols) * 6 + 1, 2.6, 2.6, 'red3', f'{ramp}6', gloss=.6)
    f.ell(r + 2, h - 14 - len(cols) * 6 + 1, 1.4, 1.4, 'red5', f'{ramp}6', gloss=.6)
    return h


@bld('beach_substation')
def s_beach(b, v):
    """Deco pavilion with a sun that switches on, and insulators that look like ice cream."""
    D, H = b.D, 34
    f = b.rbox(0, 0, b.W, D, 0, H, 20, plaster('coral5', 5), tar('sand4', 3), 'sand6')
    f.band(0, 2, 'sand6', nz=.8)
    for yy in (4, 7):
        f.band(yy, 1, 'cyan4', 'cyan3')
    f.band(H - 5, 5, 'cyan3')
    f.band(H - 6, 1, 'cyan5', nz=.6)
    for i, x in enumerate((20, 100)):
        coilglass(f, x, 10, 24, 18, 'cyan', 'sand6', .5)
        f.frame(x - 1, 27, 26, 2, 'sand6')
    # glass brick
    for x in (3, 134):
        for j in range(3):
            f.r(x, 11 + j * 6, 7, 5, 'cyan4', 'cyan2', gloss=.7)
            f.r(x, 11 + j * 6, 7, 1, 'cyan6', 'cyan4', gloss=.7)
    # stepped front
    for i, (x, w, h, y) in enumerate(((44, 56, 44, D + 2), (50, 44, 54, D + 4))):
        g, t = b.box(x, y - 12, w, 12, 0, h, plaster(['coral4', 'sand6'][i], 4 + i), plain(['coral5', 'sand6'][i]))
        g.r(0, 0, w, 2, 'sand6', n=(0, .5, .8))
    for q in (4, 8, 35, 39):
        g.r(q, 4, 1, 46, 'coral4')
    # rays of the sun, then the sun
    S = b.face(28, D + 5, 88, 18, 72)
    for i in range(13):
        a = np.pi * (i / 12)
        r0, r1 = 19, 36 if i % 2 == 0 else 29
        dx, dy = -np.cos(a), -np.sin(a)
        px, py = -dy, dx
        cx_, cy_ = 44, 42
        w0, w1 = 1.4, 3.2
        S.poly([(cx_ + dx * r0 - px * w0, cy_ + dy * r0 - py * w0), (cx_ + dx * r1 - px * w1, cy_ + dy * r1 - py * w1),
                (cx_ + dx * r1 + px * w1, cy_ + dy * r1 + py * w1), (cx_ + dx * r0 + px * w0, cy_ + dy * r0 + py * w0)],
               'gold4' if i % 2 == 0 else 'coral4', 'gold4' if i % 2 == 0 else 'coral4', n=(0, .9, .4))
    boltsign(S, 44, 42, 17, 'coral', 'sand6', 'coral1')
    # door under the waves
    X = b.face(56, D + 4, 32, 0, 22)
    X.put(arch_mask(20, 20, .5), 6, 2, 'sand5')
    X.put(arch_mask(16, 18, .5), 8, 4, 'cyan2')
    panes(X, 9, 7, 6, 8, 'w', 'coral')
    panes(X, 17, 7, 6, 8, 'w', 'coral')
    X.r(15, 5, 2, 17, 'sand6')
    X.r(2, 20, 28, 2, 'sand6', n=(0, .3, 1))
    breaker(b.face(0, D + 1, 40, 0, 32), 46 + 62 - 108 + 126 - 126, 0, 1) if 0 else None
    B_ = b.face(118, D + 3, 26, 0, 38)
    breaker(B_, 3, 7, 29, 'cyan', 'cyan2', 'sand6')
    # wave along the roof
    W = b.level(6, 26, 132, 30, H + 1)
    for i in range(0, 132):
        yy = 12 + int(round(np.sin(i / 132 * np.pi * 6) * 5))
        W.r(i, yy, 1, 3, 'cyan3', 'cyan2')
        W.r(i, yy, 1, 1, 'cyan5', 'cyan4')
    for i, (x, y, cols) in enumerate(((22, 24, ('pink4', 'sand5')), (50, 20, ('teal4', 'coral4', 'sand5')), (94, 20, ('coral4', 'sand5', 'pink4')), (122, 24, ('sand5', 'teal4')),
                                      (22, 66, ('teal4', 'pink4')), (122, 66, ('pink4', 'teal4')))):
        b.cyl(x, y, 8, H, 3, plain('sand5'), plain('cyan3'), rim='sand6')
        h = scoops(b, x, y + 2, H + 3, cols)
    for (x0, x1, dz) in ((22, 50, 6), (50, 94, 0), (94, 122, -6)):
        cable(b, x0, 24, H + 30 + (3 if x0 == 22 else 6), x1, 24, H + 30 + (6 if x1 != 122 else 3), 6, 'ink3', 'coral4')
    arc(b, 50, 20 - H - 32, 94, 20 - H - 32, 'coral', 7, 5)
    arc(b, 22, 66 - H - 28, 22, 24 - H - 12, 'cyan', 7, 5)
    arc(b, 122, 66 - H - 28, 122, 24 - H - 12, 'cyan', 3, 5)
    b.light(32, 14, 'cyan4', 90, 1)
    b.light(112, 14, 'cyan4', 90, 1)
    b.light(72, 48, 'coral4', 160, 1.6)
    b.light(72, 12, 'gold4', 80, .9)


def star5(cx, cy, r, r2):
    return [(cx + (r if i % 2 == 0 else r2) * np.sin(i * np.pi / 5), cy - (r if i % 2 == 0 else r2) * np.cos(i * np.pi / 5)) for i in range(10)]


@bld('desert_substation')
def s_desert(b, v):
    """Adobe and tin. The big coil was wound by somebody who missed the garden: it is a cactus."""
    D, H = b.D, 34
    f, dk = b.box(0, 6, b.W, D - 6, 0, H, plaster('sand4', 6, .2), corr('rust3', 4, 8, 'sand3', .1), par=4, cop='sand5', edge=1)
    for i in range(6, b.W - 4, 17):
        f.ell(i + 2, 6, 2.6, 2.6, 'wood2')
        f.ell(i + 2, 5.6, 1.8, 1.8, 'wood4', n=(0, 1, 0))
    f.fill(plaster('sand3', 3, .3), 0, H - 7, b.W, 7)
    for (x, y, w) in ((44, 22, 9), (92, 13, 7), (4, 12, 6)):
        f.fill(brick('rust4', 3, 6, 3), x, y, w, 7)
    coilglass(f, 8, 9, 22, 19, 'gold', 'wood3')
    coilglass(f, 34, 9, 22, 19, 'gold', 'wood3')
    door(f, 66, 14, 21, 'cyan2', 'wood3', style='plank')
    walllamp(f, 60, 12)
    breaker(f, 116, 2, 29, 'gold', 'rust2', 'sand5')
    # sand blown up against the wall
    for (x, w, h) in ((84, 28, 6), (0, 26, 4)):
        g = b.face(x, D + 2, w, 0, h)
        for i in range(w):
            q = int(round(np.sin((i + .5) / w * np.pi) * h))
            g.r(i, h - q, 1, q, 'sand3', n=(0, .5, .8))
            g.r(i, h - q, 1, 1, 'sand4', n=(0, .2, 1))
    # tin sheet and sky lights
    skylight(b, 60, 22, H - 4, 26, 14, 4, 'w', 'rust4')
    # the cactus
    cx, cy = 34, 62
    b.cyl(cx, cy, 15, H - 4, 5, plain('ink4'), plain('sand3'), rim='ink5')
    z0 = H + 1
    c_ = b.face(cx - 34, cy + 6, 68, z0, 70)
    for (x, y, w, h) in ((14, 26, 9, 18), (54, 18, 9, 18)):
        winding(c_, x, y, w, h, 'gold', dome=2)
        c_.ell(x, y, w / 2, 3.4, 'rust4', 'gold4', n=(0, .5, .8), gloss=.4)
    for (x0, x1, y) in ((10, 28, 40), (40, 58, 32)):
        for i in range(x0, x1):
            k = i % 4
            for j in range(8):
                q = (j - 3.5) / 4
                c_.r(i, y + j, 1, 1, ('rust1' if k == 3 else f'rust{4 if j < 3 else 3}'), 'gold5' if k == 3 else 'gold2', n=(0, .8, -q), gloss=.4)
    winding(c_, 34, 14, 17, 56, 'gold', dome=3)
    c_.ell(34, 14, 8.5, 6.5, 'rust3', 'gold3', n=(0, .5, .8), gloss=.4)
    c_.ell(34, 12.6, 6.5, 4.6, 'rust4', 'gold4', n=(0, .3, .9), gloss=.4)
    for (x, y, r) in ((34, 6, 5), (14, 21, 3.4), (54, 13, 3.4)):
        for a in range(6):
            c_.ell(x + np.cos(a * np.pi / 3) * r * .6, y + np.sin(a * np.pi / 3) * r * .5, r * .46, r * .46, 'red4', 'red4')
        c_.ell(x, y, r * .4, r * .4, 'gold5', 'gold6')
    # wind pump
    wx, wy = 116, 40
    T = b.face(wx - 14, wy, 28, H - 4, 46)
    T.line(4, 45, 12, 0, 'wood3', t=2)
    T.line(23, 45, 15, 0, 'wood3', t=2)
    for i, y in enumerate((38, 26, 14)):
        T.r(5 + i * 2, y, 18 - i * 4, 2, 'wood4', n=UP_)
        T.line(6 + i * 2, y, 20 - i * 2, y - 11, 'wood2')
    F = b.face(wx - 22, wy + 3, 44, H + 26, 44)
    F.poly([(30, 19), (43, 14), (43, 27), (30, 23)], 'red3', n=(0, .9, .3))
    for i in range(12):
        a = i * np.pi / 6 + .1
        F.poly([(22 + np.cos(a - .05) * 6, 22 + np.sin(a - .05) * 6), (22 + np.cos(a - .19) * 19, 22 + np.sin(a - .19) * 19),
                (22 + np.cos(a + .16) * 19, 22 + np.sin(a + .16) * 19), (22 + np.cos(a + .05) * 6, 22 + np.sin(a + .05) * 6)],
               ['ink7', 'sand6'][i % 2], n=(np.cos(a) * .4, .8, .3), gloss=.4)
    F.ell(22, 22, 19.6, 19.6, 'ink4', hole=1)
    F.ell(22, 22, 5, 5, 'rust2')
    F.ell(22, 22, 4, 4, 'gold4', 'gold5')
    # sign: arrow of bulbs that ends at the lever
    S = b.face(56, D - 10, 60, H - 4, 58)
    for q in (14, 40):
        S.r(q, 40, 3, 18, 'wood3', n=(0, 1, 0))
    S.poly([(0, 14), (54, 14), (54, 2), (62, 2), (62, 14), (62, 42), (0, 42)], 'red1') if 0 else None
    boltsign(S, 28, 24, 18, 'gold', 'rust4', 'red1')
    A = b.face(116, D + 2, 26, 38, 38)
    A.poly([(6, 0), (16, 0), (16, 18), (23, 18), (11, 32), (-1, 18), (6, 18)], 'red2')
    A.poly([(7, 1), (15, 1), (15, 19), (21, 19), (11, 30.5), (1, 19), (7, 19)], 'red4', 'red3')
    for i, (x, y) in enumerate(((10, 2), (10, 7), (10, 12), (10, 17), (10, 22), (5, 20), (15, 20), (10, 27))):
        A.r(x, y, 2, 2, 'gold5', 'gold5' if i % 3 else 'gold3')
    cable(b, 34, 68, H + 56, 90, 82, H + 24, 8, 'ink2', 'gold3')
    cable(b, 34, 68, H + 60, 106, 42, H + 40, 10, 'ink2', 'gold3')
    arc(b, 14, 68 - H - 52, 34, 68 - H - 68, 'gold', 3, 4)
    arc(b, 34, 68 - H - 68, 54, 68 - H - 58, 'gold', 5, 4)
    b.light(32, 16, 'gold4', 100, 1.2)
    b.light(34, 66, 'gold4', 170, 1.6)
    b.light(84, 58, 'gold4', 110, 1.1)
    b.light(126, 34, 'red4', 60, .8)


@bld('garden_substation')
def s_garden(b, v):
    """Under the dome stands a copper tree, and when the current comes it has leaves."""
    D, H = b.D, 30
    f, dk = b.box(0, 0, b.W, D, 0, H, block('stone5', 3, 14, 7, .25), hedge('leaf3', 4), par=2, cop='stone6')
    cornice(f, 0, b.W, 'stone5')
    for x in (8, 32, 118):
        f.put(arch_mask(20, 23, .8), x - 1, 7, 'stone6', n=(0, .9, .4))
        if x != 118:
            coilglass(f, x, 8, 18, 21, 'leaf', 'teal4', .8)
        else:
            f.put(arch_mask(18, 21, .8), x, 8, 'stone3')
            breaker(f, x, 3, 26, 'leaf', 'teal1', 'stone6', w=19)
    coilglass(f, 94, 8, 18, 21, 'leaf', 'teal4', .8)
    # paved ring and the dome
    cx, cy, R = 72, 50, 41
    dk.ell(cx - 2, cy - 2, R + 5, R + 4, 'stone4')
    dk.ell(cx - 2, cy - 2, R + 5, R + 4, 'stone5', hole=2)
    b.cyl(cx, cy, R, H - 2, 9, block('stone5', 5, 12, 5), None, foot=1)
    q_ = b.dome(cx, cy, R, H + 7, 46, glass('teal1', 12, 11, 'stone6', 3), rib=38.2)
    lightup(q_, {'teal0': 'leaf0', 'teal1': 'leaf1', 'teal2': 'leaf1', 'teal3': 'leaf2'})
    # the tree inside, painted over the glass but under the ribs
    fr, h_ = q_.row, q_.h
    ribs = b.col[fr:fr + h_, b.X + q_.x:b.X + q_.x + q_.w] == C('stone6')
    keep = [a[fr:fr + h_, b.X + q_.x:b.X + q_.x + q_.w].copy() for a in (b.col, b.gl, b.n, b.z, b.gloss)]
    T = b.face(cx - R, cy + 18, 2 * R, H - 2, 78)
    winding(T, R, 36, 10, 36, 'leaf', dome=2)
    for (x1, y1, x2, y2) in ((R, 44, R - 20, 28), (R, 40, R + 21, 26), (R, 36, R - 9, 14), (R, 36, R + 10, 13), (R - 10, 36, R - 26, 38), (R + 10, 34, R + 27, 37)):
        T.line(x1, y1, x2, y2, 'rust3', 'leaf4', t=2)
        T.line(x1, y1, x2, y2, 'rust4', 'leaf5')
    for i, (x, y, r) in enumerate(((R - 20, 26, 9), (R + 21, 24, 9), (R - 9, 13, 9), (R + 10, 12, 9), (R, 24, 8), (R - 28, 38, 6), (R + 28, 37, 6))):
        c_ = 'purple' if i in (2, 5, 6) else 'leaf'
        T.ell(x, y, r, r * .85, f'{c_}2', f'{c_}3')
        T.ell(x - 1, y - 1, r * .7, r * .6, f'{c_}3', f'{c_}4')
        T.ell(x - 2, y - 2, r * .34, r * .3, f'{c_}4', f'{c_}6')
        for k in range(4):
            a = k * 1.7 + i
            T.r(x + np.cos(a) * r * .75, y + np.sin(a) * r * .6, 2, 2, f'{c_}4', f'{c_}5')
    sl = (slice(fr, fr + h_), slice(b.X + q_.x, b.X + q_.x + q_.w))
    outside = ~q_.m
    for a, k in zip((b.col, b.gl, b.n, b.z, b.gloss), keep):
        a[sl][ribs | outside] = k[ribs | outside]
        if a is b.n or a is b.z or a is b.gloss:
            a[sl][q_.m] = k[q_.m]
    b.cyl(cx, cy, 6, H + 51, 4, plain('stone6'), plain('teal4'))
    t = b.face(cx - 5, cy + 3, 10, H + 55, 13)
    t.ell(5, 5, 4, 4, 'leaf4', 'leaf6', gloss=.7)
    t.r(4, 9, 2, 4, 'stone6')
    # topiary insulators
    for (x, y) in ((14, 26), (130, 26), (14, 70), (130, 70)):
        b.cyl(x, y, 8, H - 2, 6, plain('stone5'), plain('leaf1'), rim='stone6')
        b.cone(x, y, 8, H + 4, 24, hedge('leaf4', x + y))
        e = b.face(x - 4, y + 2, 8, H + 26, 8)
        e.ell(4, 4, 3.6, 3.6, 'purple5', 'leaf6', gloss=.6)
        cable(b, x, y + 2, H + 28, cx + (-30 if x < 72 else 30), cy + 14, H + 22, 4, 'teal1', 'leaf4')
    # porch with the sign in a wreath
    X = b.face(56, D + 3, 32, 0, 28)
    b.box(54, D - 3, 36, 6, 0, 28, block('stone6', 3, 12, 7, .2), plain('stone6'))
    X.put(arch_mask(20, 22, .6), 6, 6, 'teal2')
    X.put(arch_mask(16, 20, .6), 8, 8, 'teal1', 'leaf2')
    panes(X, 9, 13, 6, 9, 'w', 'leaf', 'teal1')
    panes(X, 17, 13, 6, 9, 'w', 'leaf', 'teal1')
    X.r(15, 8, 2, 20, 'teal3')
    X.r(-2, 28, 36, 3, 'stone6', n=(0, .2, 1))
    S = b.face(50, D + 4, 44, 24, 46)
    S.r(20, 40, 4, 6, 'teal3')
    for i in range(18):
        a = i * np.pi / 9
        S.ell(22 + np.cos(a) * 17.5, 22 + np.sin(a) * 17.5, 4.2, 4.2, ['leaf2', 'leaf3', 'leaf3'][i % 3], n=(np.cos(a) * .5, .8, -np.sin(a) * .5))
        S.ell(22 + np.cos(a) * 18 - .5, 22 + np.sin(a) * 18 - 1, 2, 2, 'leaf4', n=(np.cos(a) * .5, .6, .5))
    boltsign(S, 22, 22, 13, 'leaf', 'stone6', 'teal0')
    for i in range(6):
        a = i * np.pi / 3 + .4
        S.ell(22 + np.cos(a) * 18.5, 22 + np.sin(a) * 18.5, 2, 2, 'purple5', 'purple5')
    ivy(f, 0, 6, 30, 24, 3, 'leaf3', 'purple5')
    ivy(f, 112, 2, 32, 28, 5, 'leaf3', 'purple5') if 0 else None
    b.light(32, 14, 'leaf5', 100, 1)
    b.light(110, 14, 'leaf5', 90, 1)
    b.light(72, 84, 'leaf5', 180, 1.6)
    b.light(72, 46, 'leaf5', 90, 1)


# ------------------------------------------------------------------------- Voss
def roofeye(t, cx, cy, r):
    """his mark, laid out on a roof for whoever looks down"""
    t.ell(cx, cy, r + 3, r + 3, 'ink7')
    t.ell(cx, cy, r + 1, r + 1, 'ink2')
    t.ell(cx, cy, r, r, 'cyan5', 'cyan5', hole=1.6, own=True)
    t.ell(cx, cy, r * .55, r * .55, 'ink4', 'cyan1', own=True)
    t.ell(cx, cy, r * .3, r * .3, 'ice6', 'ice6', own=True)
    for a in range(12):
        x, y = cx + np.cos(a * np.pi / 6) * r * .78, cy + np.sin(a * np.pi / 6) * r * .78
        t.r(np.floor(x), np.floor(y), 1, 1, 'cyan4', 'cyan3', own=True)


def battery(b, x, y, z, w=14, d=10, h=11):
    f, t = b.box(x, y, w, d, z, h, plain('ink8', .3), plain('ink9', .3))
    f.r(0, h - 3, w, 3, 'ink4')
    f.r(2, 3, w - 4, 2, 'cyan5', 'cyan5', own=True)
    t.frame(0, 0, w, d, 'ink7')
    t.r(w // 2 - 2, d // 2 - 1, 4, 2, 'ink3')


def depot(b, v):
    H, D, reg = 32, b.D, b.reg
    f, dk = b.box(0, 0, b.W, D, 0, H, panel('ink8', 3, 20, 40, 0, .3), panel('ink7', 5, 19, 19, .3, .2), par=3, cop='ink9')
    f.r(0, H - 4, b.W, 4, 'ink3')
    f.r(0, 0, b.W, 1, 'ink9', n=(0, .5, .8))
    # one thin cold line, all the way across, dipping round the eye
    f.r(0, 7, b.W, 2, 'ice5', 'cyan5', own=True)
    f.r(0, 9, b.W, 1, 'ink6')
    # loading door
    f.r(23, 12, 34, 20, 'ink5')
    f.r(25, 14, 30, 18, 'ink2')
    for j in range(15, 27, 3):
        f.r(25, j, 30, 1, 'ink3', n=(0, .6, .7))
    f.r(25, 27, 30, 5, 'ink4', 'cyan2', own=True)
    f.r(25, 30, 30, 2, 'ink5', 'cyan4', own=True)
    for i, q in enumerate((28, 37, 46)):
        f.r(q, 28, 6, 4, 'ink2', 'cyan1', own=True)
    # windows that show nothing
    for x in (5, 64):
        f.r(x, 14, 11, 9, 'ink4')
        f.r(x + 1, 15, 9, 7, 'navy1', 'cyan1', own=True, gloss=.8)
        f.r(x + 1, 15, 9, 1, 'navy2', 'cyan3', own=True, gloss=.8)
    # knife fins on the roof edge
    for x in (6, 14, 62, 70):
        q = b.face(x, D - 1, 3, H - 2, 12)
        q.poly([(0, 12), (0, 4), (3, 0), (3, 12)], 'ink9', n=(0, 1, .1), gloss=.3)
    E = b.face(28, D + 2, 24, H - 18, 24)
    eye(E, 12, 11, 9)
    roofeye(dk, 38, 26, 17)
    battery(b, 6, 8, H - 3)
    battery(b, 6, 26, H - 3)
    battery(b, 60, 8, H - 3)
    g = b.face(66, 44, 3, H - 3, 24)
    g.r(1, 0, 1, 24, 'ink7')
    g.r(0, 0, 3, 3, 'ice6', 'cyan6', own=True)
    # what the place does to it
    if reg == 'frost':
        for i in range(b.W - 4):
            a, c_ = int(5 + 3 * np.sin(i * .21) + 2 * np.sin(i * .47)), int(6 + 4 * np.sin(i * .13 + 2) + 2 * np.sin(i * .39))
            dk.r(i, 0, 1, a, 'ice6', n=(0, .2, 1))
            dk.r(i, a, 1, 1, 'ice4', n=(0, .8, .6))
            dk.r(i, dk.h - c_ - 2, 1, c_ + 2, 'ice6', n=(0, .1, 1))
            dk.r(i, dk.h - c_ - 2, 1, 1, 'ice5', n=(0, -.5, .8))
        for (x, y) in ((6, 8), (6, 26), (60, 8)):
            b.level(x, y, 14, 10, H + 9).r(0, 0, 14, 10, 'ice6')
            b.face(x, y + 10, 14, H + 6, 3).r(1, 0, 11, 2, 'ice5')
        drip(f, 0, -1, 22, 4, 2, 4)
        drip(f, 58, -1, 22, 9, 2, 4)
    elif reg == 'desert':
        for (x, w, h) in ((-3, 26, 7), (60, 23, 5)):
            g = b.face(x, D + 2, w, 0, h)
            for i in range(w):
                q = int(round(np.sin((i + .5) / w * np.pi) * h))
                g.r(i, h - q, 1, q, 'sand3', n=(0, .5, .8))
                g.r(i, h - q, 1, 1, 'sand4', n=(0, .2, 1))
        dk.ell(64, 44, 14, 6, 'sand3')
        dk.ell(66, 43, 9, 3.4, 'sand4')
    elif reg == 'garden':
        for x in (0, 66):
            g, t = b.box(x, D - 1, 14, 6, 0, 12, hedge('leaf3', x), hedge('leaf4', x + 1))
    elif reg == 'docks':
        for x in (2, 60):
            battery(b, x, D + 4 - 8, 0, 17, 9, 11)
    elif reg == 'foundry':
        for x in (20, 60):
            pipe(f, x, 0, H, 'ink6')
        for (x, y) in ((58, 38), (24, 44)):
            dk.ell(x, y, 9, 4, 'ink5')
    elif reg == 'old':
        f.r(4, 25, 15, 6, 'ink7')
        f.r(4, 25, 15, 1, 'ink8')
        pigeon_row(b, 40, D - 1, H)
    elif reg == 'beach':
        dk.ell(66, 42, 7, 7, 'sand5')
        dk.ell(66, 42, 5, 5, 'sand4')
    elif reg == 'neon':
        f.r(0, H - 6, b.W, 1, 'ice5', 'cyan4', own=True)
    elif reg == 'downtown':
        dish(b, 60, 46, H - 3, 7, 'ink8')
    b.light(40, 26, 'cyan5', 100, 1.2, own=True)
    b.light(40, 8, 'cyan4', 70, .8, own=True)


def pigeon_row(b, x, y, z):
    f = b.face(x, y, 40, z, 6)
    for q in (16, 25, 31):
        f.r(q, 2, 4, 3, 'stone3', n=(0, .7, .6))
        f.r(q + 3, 1, 2, 2, 'stone4', n=(0, .7, .6))
        f.r(q + 5, 2, 1, 1, 'gold3')


for _r in ('old', 'docks', 'frost', 'foundry', 'neon', 'beach', 'desert', 'garden', 'downtown'):
    REG[f'{_r}_vossdepot'] = (depot, 1)


# ----------------------------------------------------------------------- police
@bld('beach_police')
def p_beach(b, v):
    """The nicest posting in the city, and they know it."""
    D, H = b.D, 40
    f = b.rbox(0, 0, b.W, D, 0, H, 16, plaster('cyan5', 5), tar('sand4', 6), 'sand6')
    f.band(0, 2, 'sand6', nz=.8)
    f.band(4, 2, 'navy4', 'navy4')
    f.band(H - 6, 6, 'navy3')
    f.band(H - 7, 1, 'sand6', nz=.7)
    for x, s in ((8, 'p'), (70, 'b')):
        win(f, x, 14, 18, 14, s, 'sand6', mul='two')
        f.r(x - 3, 10, 24, 3, 'sand6', n=(0, .4, .9))
        f.r(x - 3, 12, 24, 1, 'cyan3')
    g, t = b.box(32, D - 8, 32, 11, 0, 52, plaster('sand6', 3, .05), plain('sand6'))
    g.r(0, 0, 32, 2, 'coral4', n=(0, .5, .8))
    for q in (3, 28):
        g.r(q, 4, 1, 24, 'coral4')
    g.r(1, 27, 30, 3, 'navy4', n=(0, .5, .8))
    door(g, 9, 14, 20, 'navy3', 'sand5', style='double')
    # badge
    g.ell(16, 14.5, 10, 10, 'navy2', 'navy2')
    g.ell(16, 14.5, 10, 10, 'gold3', hole=1.2, gloss=.5)
    g.poly(star5(16, 15, 8, 3.6), 'gold4', 'gold4', gloss=.5)
    b.level(26, D + 1, 44, 1, 1)
    f.text(6, 7, 'POL', 'navy2', None, font=3) if 0 else None
    s = b.face(20, D - 9, 56, 50, 15)
    s.r(8, 11, 2, 4, 'ink4')
    s.r(46, 11, 2, 4, 'ink4')
    s.r(0, 0, 56, 12, 'navy1')
    s.frame(0, 0, 56, 12, 'sand6')
    neontext(s, 8, 3, 'POLICE', 'navy', bold=True, gap=1, hal=False)
    policelamp(b, 27, D + 5, 13)
    policelamp(b, 68, D + 5, 13)
    # off duty corner on the roof: parasol, chairs, a board with a siren
    parasol(b, 20, 34, H, 14, ('navy4', 'sand6'))
    for x in (30, 40):
        l_ = b.level(x, 36, 7, 15, H + 2)
        l_.r(0, 0, 7, 15, 'sand6')
        l_.r(0, 3, 7, 2, 'navy4')
        l_.r(0, 9, 7, 2, 'navy4')
    q = b.level(62, 14, 14, 46, H + 1)
    q.ell(6, 21, 6, 21, 'navy2')
    q.ell(6, 20, 5, 20, 'sand6')
    q.r(5, 1, 2, 39, 'navy4')
    q.r(3, 8, 3, 3, 'red4', 'red4')
    q.r(6, 8, 3, 3, 'navy5', 'navy5')
    ac(b, 76, 26, H, 13, 10)
    b.light(27, 18, 'navy5', 80, 1.2)
    b.light(68, 18, 'navy5', 80, 1.2)


def parasol(b, x, y, z, r=12, cols=('red4', 'sand6'), h=16, lit=None):
    b.face(x - 1, y, 2, z, h).r(0, 0, 2, h, 'wood5')
    x0, y0 = int(x - r), int(y - r * .8)
    n = int(2 * r)
    f = b.level(x0, y0, n, n, z + h)
    Y, X = np.mgrid[0:n, 0:n]
    u, w = (X + .5 - n / 2) / r, (Y + .5 - n * .42) / (r * .8)
    m = u * u + w * w <= 1
    a = ((np.arctan2(w, u) + np.pi) / (np.pi / 5) + .5).astype(int)
    for i, c_ in enumerate(cols):
        f.put(m & (a % 2 == i), 0, 0, c_, lit)
    edge = m & (u * u + w * w > .78) & (w > 0)
    f.shade(0, 0, n, n, -1, edge)
    sl = (slice(f.row, f.row + n), slice(b.X + x0, b.X + x0 + n))
    nn = np.stack([u * .7, w * .8 + .15, np.ones_like(u) * .8], -1)
    b.n[sl][m] = nn[m]
    f.r(n // 2 - 1, int(n * .42) - 1, 2, 2, 'gold4')


@bld('desert_police')
def p_desert(b, v):
    """SHERIFF, says the front. Behind the front is one desk and one cell."""
    D, H = b.D, 34
    f, dk = b.box(2, 0, b.W - 4, D - 4, 0, H, clap('wood3', 5), corr('rust3', 6, 8, 'rust4', .12), par=0)
    b.gable_ew(2, 0, b.W - 4, D - 10, H - 4, H + 14, corr('rust3', 6, 8, 'rust4', .12), over=2, side=1, cap='rust4')
    # false front
    F = b.face(0, D - 4, b.W, 0, 60)
    F.fill(clap('wood4', 8, 5, 30), 0, 14, b.W, 46)
    F.poly([(22, 14), (22, 4), (30, 4), (30, 0), (66, 0), (66, 4), (74, 4), (74, 14)], 'wood4')
    F.fill(clap('wood4', 8, 5, 30), 30, 0, 36, 14)
    F.fill(clap('wood4', 8, 5, 30), 22, 4, 52, 10)
    for (x, y, w) in ((0, 12, 22), (22, 2, 8), (30, -2, 36), (66, 2, 8), (74, 12, 22)):
        F.r(x - 1, y, w + 2, 3, 'sand5', n=(0, .5, .8))
        F.r(x - 1, y + 3, w + 2, 1, 'wood2')
    for x in (0, b.W - 3):
        F.r(x, 15, 3, 45, 'wood5')
    F.r(6, 19, 84, 13, 'navy2')
    F.frame(6, 19, 84, 13, 'sand5')
    F.ctext(48, 23, 'SHERIFF', 'sand6', 'gold5', bold=True, gap=3)
    F.poly(star5(48, 4, 18, 7.6), 'wood1')
    F.poly(star5(48, 4, 16, 6.8), 'gold4', 'gold3', n=(0, .8, .5), gloss=.5)
    F.poly(star5(48, 4, 11, 4.6), 'gold5', 'gold5', n=(0, .8, .5), gloss=.5)
    for i in range(5):
        a = i * 2 * np.pi / 5
        F.ell(48 + np.sin(a) * 16, 4 - np.cos(a) * 16, 1.8, 1.8, 'gold5', 'gold5')
    # veranda roof on posts, then the ground floor under it
    X = b.face(3, D - 4, b.W - 6, 0, 25)
    win(X, 6, 7, 16, 12, 'p', 'sand5', mul='two')
    # the cell: bars, and somebody waiting for morning
    X.r(65, 6, 18, 14, 'ink3')
    panes(X, 66, 7, 16, 12, 'p', 'gold')
    for q in range(67, 82, 3):
        X.r(q, 7, 1, 12, 'ink6')
    door(X, 38, 14, 20, 'navy3', 'sand5', style='panel', step=False)
    P_ = b.level(0, D - 4, b.W, 6, 28)
    P_.fill(plank('wood4', 3, 7))
    P_.r(0, 5, b.W, 1, 'wood5')
    p2 = b.face(0, D + 2, b.W, 0, 28)
    p2.r(0, 0, b.W, 3, 'wood5')
    p2.r(0, 3, b.W, 1, 'wood2')
    for x in (0, 93):
        p2.r(x, 3, 3, 24, 'wood5', n=(0, 1, 0))
        p2.r(x + 2, 3, 1, 24, 'wood3')
        p2.line(x - 3, 3, x, 7, 'wood4', t=2)
    p2.r(0, 25, b.W, 2, 'wood3', n=(0, .3, 1))
    policelamp(b, 32, D + 4, 11)
    policelamp(b, 63, D + 4, 11)
    b.cyl(80, 18, 4, H + 6, 14, plain('ink4'), plain('ink1'))
    b.light(29, 16, 'navy5', 80, 1.2)
    b.light(68, 16, 'navy5', 80, 1.2)
    b.light(48, 40, 'gold4', 70, .9)


@bld('garden_police')
def p_garden(b, v):
    """Park wardens' house; the blue lamp is a glass turret you can see over the hedges."""
    D, H = b.D, 34
    f = b.wall(0, D, b.W, 0, H, block('stone5', 7, 13, 7, .25))
    f.fill(block('stone4', 7, 13, 7), 0, H - 7, b.W, 7)
    quoins(f, 0, 5, 'stone6', H - 7)
    quoins(f, b.W - 5, 5, 'stone6', H - 7)
    win(f, 10, 8, 13, 17, 'p', 'stone6', mul='cross', arch=.4)
    win(f, 73, 8, 13, 17, 'a', 'stone6', mul='cross', arch=.4)
    b.hip(0, 0, b.W, D, H, H + 26, slate('teal3', 7), over=3, cap='teal4')
    f.r(-3, -1, b.W + 6, 3, 'stone6', n=(0, .6, .7))
    f.r(-2, 2, b.W + 4, 1, 'stone3')
    g = b.gable_wall(30, D + 4, 36, 0, 34, 48, block('stone6', 9, 12, 7, .2))
    b.gable_ns(30, D - 26, 36, 30, 34, 48, slate('teal3', 9), over=2, side=3, barge='stone6', bt=3)
    door(g, 11, 14, 22, 'navy3', 'stone5', style='double')
    g.r(2, 14, 32, 9, 'navy2')
    g.frame(2, 14, 32, 9, 'stone4')
    g.ctext(18, 16, 'POLICE', 'sand6', 'navy6', font=3)
    ivy(f, 0, 0, 30, H, 5, 'leaf3', 'purple5', hang=True)
    ivy(f, 68, 8, 28, H - 8, 9, 'leaf3', None)
    win(f, 10, 8, 13, 17, 'p', 'stone6', mul='cross', arch=.4)
    # the turret
    cx, cy = 48, 40
    b.cyl(cx, cy, 13, H + 14, 8, block('stone6', 3, 8, 5), plain('stone5'), rim='stone6')
    F = b.cyl(cx, cy, 10, H + 22, 16, plain('navy5', .7), None, foot=0)
    ff = b.face(cx - 10, cy + 10, 20, H + 22, 26)
    lightup(ff, {'navy5': 'navy4', 'navy4': 'navy3'})
    ff.r(6, 11, 8, 13, 'navy6', 'navy6', gloss=.7)
    ff.r(8, 12, 4, 11, 'ice6', 'ice6', gloss=.7)
    for q in (3, 9, 16):
        ff.r(q, 9, 1, 16, 'ink4')
    b.cone(cx, cy, 13, H + 38, 14, seam('teal3', 6))
    b.face(cx - 1, cy + 1, 3, H + 51, 6).r(1, 0, 1, 6, 'gold4')
    chimney(b, 78, 24, H + 6, 18, 8, 7, block('stone4', 3, 5, 4))
    for x in (4, 78):
        g_, t = b.box(x, D + 1, 14, 5, 0, 8, hedge('leaf3', x), hedge('leaf4', x + 1))
    policelamp(b, 27, D + 7, 11)
    policelamp(b, 69, D + 7, 11)
    b.light(27, 16, 'navy5', 75, 1.1)
    b.light(69, 16, 'navy5', 75, 1.1)
    b.light(48, 62, 'navy5', 110, 1.2)


@bld('downtown_police')
def p_down(b, v):
    """Headquarters: a slab with one blue line, a garage that never sleeps, ears on the roof."""
    D, H = b.D, 46
    f, dk = b.box(0, 0, b.W, D, 0, H, panel('concrete3', 5, 24, 11, .3), panel('concrete2', 3, 22, 22), par=3, cop='concrete5')
    f.r(0, 3, b.W, 2, 'navy5', 'navy5')
    f.r(0, 5, b.W, 1, 'concrete1')
    for i in range(8):
        x = 3 + i * 11 + (2 if i > 3 else 0)
        s = 'wb.pbwd.'[i]
        f.r(x, 9, 9, 11, 'concrete5', n=(0, .9, .3))
        panes(f, x + 1, 10, 7, 9, s, 'gold' if i % 3 else 'cyan')
    f.r(0, 22, b.W, 2, 'concrete5', n=(0, .5, .8))
    f.r(0, 24, b.W, 1, 'concrete1')
    # garage with a car waiting
    f.r(4, 27, 32, 19, 'ink3')
    f.r(6, 29, 28, 17, 'navy3', e=.7)
    f.r(6, 29, 28, 2, 'cyan5', e=.9)
    f.r(6, 42, 28, 4, 'concrete3', e=.6)
    f.r(10, 36, 20, 7, 'ink8', e=.9)
    f.r(13, 32, 14, 5, 'navy4', e=.9)
    f.r(10, 38, 20, 2, 'navy4', e=.9)
    f.r(15, 31, 4, 1, 'red5', e=1)
    f.r(21, 31, 4, 1, 'navy6', e=1)
    f.r(11, 40, 3, 2, 'gold6', e=1)
    f.r(26, 40, 3, 2, 'gold6', e=1)
    for q in range(4, 36, 6):
        f.r(q, 25, 3, 2, 'gold4')
        f.r(q + 3, 25, 3, 2, 'ink1')
    # entrance
    p, pt = b.box(42, D - 2, 50, 7, 26, 5, plain('navy3'), plain('navy4'))
    p.ctext(25, 0, 'POLICE', 'sand6', 'navy6', font=3, gap=3) if 0 else None
    f.r(44, 29, 46, 17, 'ink2')
    f.r(46, 30, 42, 16, 'gold4', e=.85)
    f.r(46, 42, 42, 4, 'concrete4', e=.7)
    f.r(48, 37, 14, 5, 'navy3', e=.8)
    guest(f, 53, 37, 'navy4', 'ink1', hat='navy3')
    guest(f, 78, 42, 'red4', 'wood3')
    for q in (54, 65, 69, 80):
        f.r(q, 30, 1, 16, 'ink4')
    s = b.face(42, D + 6, 50, 26, 13)
    s.r(0, 0, 50, 12, 'navy1')
    s.frame(0, 0, 50, 12, 'concrete6')
    s.ctext(25, 3, 'POLICE', 'sand6', 'navy6', bold=True, gap=1)
    policelamp(b, 40, D + 6, 12)
    policelamp(b, 93, D + 6, 12)
    # roof: dishes, mast, an armoured skylight
    for (x, y, r) in ((18, 30, 9), (38, 22, 6), (16, 58, 6)):
        dish(b, x, y, H - 3, r, 'concrete6')
    m = b.face(62, 30, 20, H - 3, 58)
    m.line(2, 57, 9, 4, 'red3')
    m.line(17, 57, 10, 4, 'red3')
    for i, y in enumerate((48, 38, 28, 18, 9)):
        m.r(4 + i, y, 12 - 2 * i, 1, 'sand6')
        m.line(4 + i, y, 15 - i, y - 8, 'red3')
    m.r(8, 0, 4, 4, 'red4', 'red5')
    skylight(b, 40, 46, H - 3, 42, 14, 4, 'w', 'concrete5', 'cyan')
    b.light(40, 18, 'navy5', 80, 1.2)
    b.light(93, 18, 'navy5', 80, 1.2)
    b.light(66, 14, 'gold4', 70, .9)

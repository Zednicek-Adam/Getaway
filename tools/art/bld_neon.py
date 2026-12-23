"""Neon Strip: dark plain walls that exist to carry signs. Dead by day, a fever at night."""
import numpy as np

from bld_kit import B, C, RID, block, brick, clap, corr, h2, panel, plain, plank, plaster, seam, st, stripes, tar, textmask
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_

REG = {}


def bld(name, n=1):
    def deco(fn):
        REG[name] = (fn, n)
        return fn
    return deco


def grid(f, x, y, cols, rows, w, h, dx, dy, pat, v=0, glass='navy1', frame=None, ramps=('gold',)):
    """plain hotel glazing: pat rows of letters, optional second ramp for digits 1, 2"""
    for j in range(rows):
        for i in range(cols):
            s = pat[(j + v) % len(pat)][(i + v * 2) % len(pat[0])]
            r = 'gold'
            if s.isdigit():
                r, s = ramps[int(s) % len(ramps)], 'w'
            if frame:
                f.r(x + i * dx - 1, y + j * dy - 1, w + 2, h + 2, frame)
            panes(f, x + i * dx, y + j * dy, w, h, s, r, glass)


def die(b, x, y, z, s, n1=5, n2=3, col='sand6', dot='red3'):
    f, t = b.box(x, y, s, s, z, s, plain(col), plain(col))
    f.frame(0, 0, s, s, st(col, -1))
    t.frame(0, 0, s, s, st(col, -1))
    spots = {3: [(0, 0), (1, 1), (2, 2)], 5: [(0, 0), (2, 0), (1, 1), (0, 2), (2, 2)], 6: [(0, 0), (0, 1), (0, 2), (2, 0), (2, 1), (2, 2)], 4: [(0, 0), (2, 0), (0, 2), (2, 2)]}
    q = (s - 4) / 3
    for face, n in ((f, n1), (t, n2)):
        face.r(2, 2, s - 4, s - 4, None, 'gold1')
        for (i, j) in spots[n]:
            face.ell(2 + q * (i + .5), 2 + q * (j + .5), q * .42, q * .42, dot, 'red2')


@bld('neon_casino_a')
def casino_a(b, v):
    H = 46
    # hall behind, front with a deep curved porch
    f0, dk = b.box(0, 0, b.W, b.D - 16, 0, H, panel('purple2', 3, 20, 12), tar('ink4', 5), par=3, cop='gold3')
    # wings
    for x in (0, 112):
        w = b.rbox(x, b.D - 34, 48, 34, 0, 40, 14, panel('purple3', 2, 16, 40, 0), plain('purple2'), 'gold3', rl=x == 0, rr=x > 0)
        for j in range(3):
            w.band(5 + j * 9, 3, 'pink5', 'pink4')
            w.band(8 + j * 9, 1, 'purple1', 'pink1')
        w.band(31, 9, 'purple1')
        w.band(0, 2, 'gold4', None, nz=.8)
        for i in range(6, 44, 5):
            w.band(1, 2, 'gold5', 'gold5' if (i // 5) % 3 else 'gold2', i, i + 2)
        for i in range(3):
            q = 9 + i * 12 if x == 0 else 4 + i * 12
            w.r(q, 31, 8, 7, 'gold3', 'gold3' if i != 1 else 'gold4', gloss=.6)
            w.r(q, 31, 8, 2, 'gold2', 'gold2')
    # centre
    cx = 80
    c_, t = b.box(44, b.D - 26, 72, 16, 0, 58, panel('purple2', 5, 18, 58, 0), plain('purple2'), par=0)
    c_.r(0, 0, 72, 2, 'gold4', n=(0, .5, .8))
    # sunburst behind the name
    for i in range(17):
        a = np.pi * (i + .5) / 17
        r2 = 34 if i % 2 else 28
        m = linemask(72, 36, [[(36 + np.cos(a) * 12, 34 - np.sin(a) * 9), (36 + np.cos(a) * r2, 34 - np.sin(a) * r2)]], 1)
        c_.put(m, 0, 0, 'gold4' if i % 2 else 'pink4', 'gold3' if i % 2 else 'pink3')
    # name board
    n = b.face(38, b.D - 2, 84, 26, 20)
    b.level(38, b.D - 10, 84, 8, 46).r(0, 0, 84, 8, 'purple1')
    n.r(0, 0, 84, 20, 'purple0', 'purple0')
    neontext(n, 7, 3, 'LUCKY7', 'pink', sc=2, gap=2)
    bulbs(n, 0, 0, 84, 20, 4, 'gold')
    # doors
    X = b.face(46, b.D - 10, 68, 0, 26)
    X.r(0, 0, 68, 26, 'red2')
    X.r(2, 1, 64, 25, 'gold3', e=.85)
    X.r(2, 1, 64, 6, 'gold2', e=.8)
    X.r(2, 21, 64, 5, 'red3', e=.8)
    for i, q in enumerate((8, 19, 44, 55)):
        X.r(q - 1, 10, 6, 11, 'purple3', e=.7)
        X.r(q, 11, 4, 4, ['cyan5', 'pink4', 'gold6', 'cyan5'][i], e=1)
        X.r(q, 16, 4, 1, 'red4', e=1)
    guest(X, 30, 22, 'ink2', 'wood1')
    guest(X, 37, 22, 'red4', 'gold4')
    for q in (17, 34, 50):
        X.r(q, 1, 1, 25, 'gold4')
    X.r(26, 25, 16, 6, 'red3', n=UP_)
    X.r(26, 31, 16, 4, 'red3', n=UP_)
    # columns of bulbs
    for q in (40, 114):
        p = b.face(q, b.D - 2, 6, 0, 26)
        p.r(0, 0, 6, 26, 'gold3', n=(0, 1, 0))
        for j in range(1, 25, 4):
            p.r(2, j, 2, 2, 'gold5', 'gold5' if (j // 4) % 3 else 'gold2')
    # fountains either side of the carpet
    for q in (18, 116):
        bs = b.level(q + 0, b.D - 8, 26, 12, 3) if 0 else None
    for q in (52, 90):
        g = b.level(q, b.D - 1, 18, 9, 3)
        g.ell(9, 4.5, 9, 4.5, 'stone5')
        g.ell(9, 4.3, 7.4, 3.2, 'cyan3', 'cyan3', gloss=.9)
        s = b.face(q, b.D + 4, 18, 3, 13)
        s.pts([(9, 1), (8, 2), (10, 2), (7, 4), (11, 4), (6, 7), (12, 7), (5, 10), (13, 10)], 'cyan6', 'cyan5')
        s.r(8, 2, 2, 9, 'cyan5', 'cyan5')
    # dome
    b.cyl(cx, 50, 24, H - 3, 11, panel('purple3', 4, 8, 11, 0), None)
    F = b.face(cx - 24, 74, 48, H - 3, 11)
    for i in range(0, 48, 6):
        q = (i + 2 - 24) / 24
        dy = int(np.sqrt(max(0, 1 - q * q)) * 24) - 24
        F.r(i, 2 + dy, 4, 6, 'gold3', 'gold4', n=(q, .8, 0))
    d = b.dome(cx, 50, 25, H + 8, 26, stripes(['gold3', 'gold3', 'gold4', 'pink3'], 4), rib=25)
    g = b.face(cx - 4, 51, 9, H + 32, 16)
    g.art(0, 0, ['....#....', '...###...', '..#####..', '.#######.', '#########', '#########', '.##.#.##.', '...###...'], {'#': ('pink5', 'pink4')})
    g.r(4, 8, 1, 8, 'gold4')
    # dice thrown on the roof
    die(b, 10, 22, H - 3, 24, 5, 3)
    die(b, 124, 32, H - 3, 20, 3, 6)
    b.light(80, 16, 'gold4', 110, 1.3)
    b.light(80, 40, 'pink4', 110, 1)
    b.light(18, 22, 'pink4', 90, 1)
    b.light(142, 22, 'pink4', 90, 1)


SUITS = {'h': ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], 's': ['...#...', '..###..', '.#####.', '#######', '##.#.##', '..###..'],
         'd': ['...#...', '..###..', '.#####.', '.#####.', '..###..', '...#...'], 'c': ['..###..', '..###..', '###.###', '###.###', '...#...', '..###..']}


@bld('neon_casino_b')
def casino_b(b, v):
    H = 48
    f, dk = b.box(0, 0, b.W, b.D, 0, H, panel('navy2', 3, 16, 12), tar('ink4', 2), par=3, cop='pink3')
    # a hand of cards, taller than the building
    for i, (rank, suit) in enumerate((('10', 'h'), ('J', 's'), ('Q', 'h'), ('K', 'c'), ('A', 'd'))):
        x = 5 + i * 24
        dz = [0, 4, 7, 4, 0][i]
        red = suit in 'hd'
        c_ = b.face(x, b.D + 1, 23, 24 + dz, 38)
        c_.r(1, 0, 21, 38, 'sand6', 'gold1')
        c_.r(0, 1, 23, 36, 'sand6', 'gold1')
        c_.frame(0, 1, 23, 36, 'sand4') if 0 else None
        c_.r(0, 1, 1, 36, 'sand4')
        c_.r(22, 1, 1, 36, 'sand4')
        c_.r(1, 0, 21, 1, 'sand6', n=(0, .5, .8))
        c_.r(1, 37, 21, 1, 'sand3')
        ink = ('red4', 'red4') if red else ('ink2', 'purple3')
        c_.text(3, 3, rank, ink[0], ink[1], bold=len(rank) == 1)
        big = np.kron(m_(SUITS[suit]), np.ones((2, 2), bool))
        if red:
            c_.put(big, 5, 15, 'red4', 'pink4')
        else:
            c_.put(big, 5, 15, 'ink2', 'cyan3')
        c_.put(m_(SUITS[suit]), 14, 30, ink[0], ink[1])
    # tubes round the bottom of the hand and the name
    s = b.face(20, b.D + 4, 88, 15, 13)
    b.level(20, b.D, 88, 4, 28).r(0, 0, 88, 4, 'ink3')
    s.r(0, 0, 88, 13, 'ink1')
    s.frame(0, 0, 88, 13, 'pink3', glow='pink3')
    neontext(s, 11, 3, 'ROYAL FLUSH', 'pink', gap=1)
    X = b.face(26, b.D, 76, 0, 15)
    X.r(0, 0, 76, 15, 'ink2')
    X.r(2, 1, 72, 14, 'red3', e=.8)
    X.r(2, 11, 72, 4, 'red2', e=.8)
    for q, sh, hr in ((8, 'leaf4', 'wood1'), (22, 'ink3', 'gold3'), (50, 'gold4', 'ink2'), (62, 'purple4', 'red3')):
        guest(X, q, 13, sh, hr)
    X.r(30, 7, 16, 6, 'leaf3', e=.9)
    for q in (19, 37, 55):
        X.r(q, 0, 2, 15, 'pink3')
    for x in (4, 108):
        win(f, x, H - 15, 16, 12, 'w', 'pink3', mul='two', ramp='pink', sill=False)
    # chips stacked on the roof
    for (cx, cy, n, c_) in ((24, 26, 4, 'pink4'), (46, 20, 2, 'cyan4'), (104, 28, 3, 'gold4')):
        for k in range(n):
            q = b.cyl(cx, cy, 10, H - 3 + k * 5, 5, stripes([c_, c_, 'sand6'], 4), plain(st(c_, 0)), foot=0)
        t = b.level(cx - 10, cy - 10, 20, 20, H - 3 + n * 5)
        t.ell(10, 10, 7, 7, 'sand6')
        t.ell(10, 10, 5.4, 5.4, c_)
    ac(b, 70, 14, H - 3, 16, 11)
    b.light(64, 12, 'pink4', 110, 1.3)
    b.light(18, 34, 'pink4', 80, .7)
    b.light(110, 34, 'pink4', 80, .7)


def m_(rows):
    w = max(len(r) for r in rows)
    return np.array([[c_ == '#' for c_ in r.ljust(w)] for r in rows])


@bld('neon_hotel_a', 2)
def hotel_a(b, v):
    # podium
    f, _ = b.box(0, 0, b.W, b.D, 0, 26, panel('ink3', 2, 16, 13), tar('ink4'), par=2, cop='pink3')
    X, Y, W, Hh = shopfront(f, 22, 6, 52, 20, 'ink5', 'gold4', floor='red3', plinth=1)
    f.r(X, Y, W, 5, 'gold3', e=.8)
    f.r(X + 6, Y + 10, 18, 7, 'wood3', e=.8)
    guest(f, X + 12, Y + 11, 'red3', 'wood1')
    for q in (30, 40):
        f.r(X + q, Y + 13, 8, 4, 'purple4', e=.9)
    pendant(f, X + 24, Y, 2)
    shopbars(f, X, Y, W, Hh, 4, 'ink5')
    f.r(16, 3, 64, 4, ['pink3', 'cyan3'][v], ['pink4', 'cyan4'][v], n=(0, 1, 0))
    f.r(16, 2, 64, 1, 'ink6', n=(0, .5, .8))
    win(f, 3, 10, 12, 11, 'a', 'ink5', mul='two')
    win(f, 81, 10, 12, 11, '.', 'ink5', mul='two')
    # tower
    x0, w, H = 8, 80, 78
    t_, dk = b.box(x0, 6, w, b.D - 14, 24, H, plain(['purple2', 'navy2'][v]), tar('ink4', 3), par=3, cop=['purple4', 'navy4'][v])
    r1 = ['pink', 'cyan'][v]
    pat = ['w.awcw', 'aw.w.c', '.wtw.w', 'w.cawp', 'pw.w.a', 'cw.wtw']
    for j in range(5):
        y = 6 + j * 14
        # a stripe of light under every floor
        t_.r(0, y + 10, w, 2, f'{r1}3', f'{r1}4', n=(0, .9, .4))
        t_.r(0, y + 12, w, 1, 'ink2', f'{r1}0')
        for i in range(6):
            xx = 3 + i * 9 + (22 if i > 2 else 0)
            panes(t_, xx, y, 7, 9, pat[j][i] if v == 0 else pat[4 - j][5 - i], 'gold')
    # the sign that gives the street its name
    s = b.face(x0 + 28, b.D - 2, 24, 28, 86)
    b.level(x0 + 28, b.D - 8, 24, 6, 114).r(0, 0, 24, 6, 'ink3')
    s.r(0, 0, 24, 86, 'ink1')
    s.r(0, 0, 2, 86, 'ink4', n=(-.6, .8, 0))
    g2 = ['cyan', 'pink'][v]
    s.frame(2, 2, 20, 82, f'{g2}4', 1, glow=f'{g2}4')
    for i, ch in enumerate('HOTEL'):
        m = textmask(ch, sc=2)
        neon(s, m, 12 - m.shape[1] // 2, 6 + i * 16, r1, hal=True)
    s.r(8, -6, 8, 6, 'ink3')
    s.ell(12, -7, 5, 5, f'{g2}4', f'{g2}4')
    s.ell(12, -7, 3, 3, f'{g2}6', f'{g2}6')
    # roof: a pool nobody expects
    z = 24 + H - 3
    q = b.level(16, 14, 34, 20, z + 1)
    q.r(0, 0, 34, 20, 'sand5')
    q.r(2, 2, 30, 16, 'cyan3', 'cyan3', gloss=.9)
    q.r(4, 5, 10, 1, 'cyan5', 'cyan5', gloss=.9)
    q.r(16, 10, 12, 1, 'cyan5', 'cyan5', gloss=.9)
    q.ell(24, 6, 3, 2.4, 'pink4', 'pink2')
    for i in range(3):
        l_ = b.level(56 + i * 9, 18, 6, 11, z + 2)
        l_.r(0, 0, 6, 11, ['pink4', 'sand6', 'cyan4'][i])
        l_.r(0, 3, 6, 1, 'ink4')
    ac(b, 64, 36, z, 14, 10)
    b.light(48, 16, 'gold4', 90, 1.1)
    b.light(48, 50, f'{r1}4', 110, 1)
    b.light(8, 14, f'{r1}4', 60, .6)


@bld('neon_hotel_b')
def hotel_b(b, v):
    f = b.rbox(0, 0, b.W, b.D, 0, 22, 20, panel('ink3', 4, 14, 22, 0), tar('ink4'), 'cyan3')
    f.band(0, 2, 'cyan4', 'cyan4')
    f.band(5, 14, 'navy1', 'gold3', gloss=.8)
    f.band(5, 4, 'navy2', 'gold2', gloss=.8)
    f.band(16, 3, 'navy1', 'gold2', gloss=.8)
    for i in range(6, 76, 8):
        f.band(5, 14, 'ink4', None, i, i + 1)
    f.r(32, 4, 16, 18, 'ink5')
    f.r(34, 6, 12, 16, 'gold4', e=1)
    f.r(39, 6, 2, 16, 'ink5')
    f.r(28, 1, 24, 3, 'ink7', n=(0, .5, .8))
    cx, cy, R = 40, 38, 32
    H = 76

    def mat(u, w):
        z = np.zeros(u.shape, np.float32)
        code = np.full(u.shape, C('navy2'), np.int16)
        k = w % 12
        code = np.where((k >= 3) & (k < 10), C('navy1'), code)
        code = np.where(((u // 7) % 2 == 0) & (k >= 3) & (k < 10) & (u % 7 == 0), C('ink4'), code)
        gl = np.where((k >= 3) & (k < 10), .8, .1)
        return code, z, np.where(k == 2, .3, 0), gl
    F = b.cyl(cx, cy, R, 20, H, mat, tar('ink4'))
    off = [int(np.sqrt(max(0, 1 - ((i + .5 - R) / R) ** 2)) * R) - R for i in range(2 * R)]
    for j in range(7):
        y = j * 12
        lit = ['wwa.wwd.', '.wwaa.ww', 'w.dwww.a', 'aww.w.ww'][j % 4]
        for i in range(2 * R):
            q = (i + .5 - R) / R
            n = (q, np.sqrt(max(0, 1 - q * q)), 0)
            if y + 1 < H - 1:
                F.r(i, y + off[i], 1, 2, 'cyan5', 'cyan4', n=(q, .7, .4))
                F.r(i, y + 2 + off[i], 1, 1, 'navy1', 'cyan1', n=n)
            u = int(np.arcsin(q) * R + 50)
            if u % 7 and y + 10 < H:
                s = lit[(u // 7) % 8]
                g = {'w': 'gold4', 'a': 'gold3', 'd': 'gold1'}.get(s)
                if g:
                    F.r(i, y + 4 + off[i], 1, 6, None, g)
                    F.r(i, y + 8 + off[i], 1, 2, None, st(g, -1))
    # crown: a halo standing over the roof
    b.cyl(cx, cy, 20, 20 + H, 7, plain('navy3'), tar('ink4'))
    for p in range(6):
        a = p * np.pi / 3 + .5
        b.face(cx + np.cos(a) * 25 - 1, cy + np.sin(a) * 25, 2, 20 + H, 12).r(0, 0, 2, 12, 'ink4')
    t = b.level(cx - 30, cy - 30, 60, 60, 20 + H + 12)
    t.ell(30, 30, 29, 29, 'cyan5', 'cyan4', hole=3)
    t.ell(30, 30, 27, 27, 'pink5', 'pink4', hole=2)
    t.r(27, 28, 1, 1, None)
    b.light(40, 12, 'gold4', 80, 1)
    b.light(12, 40, 'cyan4', 90, .9)
    b.light(68, 40, 'cyan4', 90, .9)


@bld('neon_club')
def club(b, v):
    H = 42
    f, dk = b.box(0, 0, b.W, b.D, 0, H, panel('ink2', 6, 20, 14, .2), tar('ink3', 5), par=3, cop='ink4')
    # the eye
    cx, cy = 40, 15
    m = np.zeros((24, 64), bool)
    Y, X = np.mgrid[0:24, 0:64]
    lid = 10.5 * (1 - ((X + .5 - 32) / 31) ** 2)
    inside = (abs(Y + .5 - 12) < lid)
    edge = inside & ~(abs(Y + .5 - 12) < lid - 2)
    f.put(inside, 8, 3, 'ink1', 'purple0')
    neon(f, edge, 8, 3, 'pink')
    f.ell(cx, cy, 8, 8, 'cyan3', 'cyan3')
    f.ell(cx, cy, 8, 8, 'cyan5', 'cyan5', hole=1.6)
    f.ell(cx, cy, 5, 5, 'cyan2', 'navy3')
    f.ell(cx, cy, 3, 3, 'ink0', 'ink0')
    f.r(41, 11, 2, 2, 'ice6', 'ice6')
    for i, (dx, h) in enumerate(((-26, 4), (-17, 6), (-7, 7), (6, 7), (16, 6), (25, 4))):
        f.r(cx + dx, 0 + (6 - h) // 2 - 1, 2, 3, 'pink5', 'pink4')
    # lasers out of the pupil across the wall
    # door, queue, man in black
    f.r(30, H - 16, 20, 16, 'ink1')
    f.r(32, H - 14, 16, 14, 'purple3', e=.9)
    f.r(32, H - 14, 16, 4, 'pink4', e=.9)
    f.r(39, H - 14, 1, 14, 'ink1')
    neon(f, linemask(20, 16, [[(0, 15), (0, 0), (19, 0), (19, 15)]]), 30, H - 16, 'cyan')
    for q, c_ in ((23, 'ink3'), (8, 'red4'), (14, 'gold4')):
        g = b.face(q, b.D + 3, 6, 0, 17)
        g.r(1, 0, 4, 5, 'skin3' if q != 14 else 'skin5')
        g.r(1, 0, 4, 1, 'ink1' if q != 8 else 'pink4')
        g.r(0, 5, 6, 7, c_)
        g.r(1, 12, 4, 5, 'ink2')
    r = b.face(4, b.D + 5, 18, 0, 8)
    for q in (0, 17):
        r.r(q, 0, 1, 8, 'gold4')
    r.r(1, 1, 16, 1, 'red3')
    r.r(3, 2, 12, 1, 'red3')
    for q in (54, 67):
        f.r(q, H - 20, 10, 20, 'ink3')
        f.ell(q + 5, H - 14, 4, 4, 'ink5')
        f.ell(q + 5, H - 14, 2.4, 2.4, 'ink1', 'pink2')
        f.ell(q + 5, H - 5, 4, 4, 'ink5')
        f.ell(q + 5, H - 5, 2.4, 2.4, 'ink1', 'pink2')
    # beams from the roof
    for i, (x, c_) in enumerate(((12, 'pink'), (34, 'cyan'), (56, 'pink'))):
        l_, t = b.box(x, 22, 10, 8, H - 3, 6, plain('ink3'), plain('ink2'))
        t.ell(5, 4, 3.6, 3, f'{c_}5', f'{c_}5')
    ac(b, 60, 8, H - 3, 14, 10)
    skylight(b, 8, 38 - 0, H - 3, 40, 10, 4, 'w', 'ink4', 'purple')
    b.light(40, 26, 'pink4', 100, 1.1)
    b.light(40, 10, 'cyan4', 70, 1)


INVADER = ['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...']


@bld('neon_arcade')
def arcade(b, v):
    H = 38
    f, dk = b.box(0, 0, b.W, b.D, 0, H, panel('navy2', 4, 16, 10, .2), tar('ink4', 6), par=3, cop='cyan3')
    f.r(0, 2, b.W, 14, 'ink1')
    f.r(0, 2, b.W, 1, 'pink4', 'pink4')
    f.r(0, 15, b.W, 1, 'cyan4', 'cyan4')
    for i, ch in enumerate('ARCADE'):
        neontext(f, 7 + i * 11, 5, ch, ['pink', 'cyan', 'gold'][i % 3], bold=True, hal=False)
    X, Y, W, Hh = shopfront(f, 2, 17, 56, 21, 'purple3', 'purple3', floor='purple2', plinth=3)
    f.r(X, Y, W, Hh, 'purple2', e=.8)
    for i, c_ in enumerate(('cyan', 'pink', 'gold', 'leaf', 'cyan')):
        x = X + 1 + i * 10
        f.r(x, Y + 3, 8, 13, 'ink4', e=.8)
        f.r(x, Y + 3, 8, 2, f'{c_}4', e=1)
        f.r(x + 1, Y + 6, 6, 5, f'{c_}3', e=1)
        f.r(x + 2 + i % 2, Y + 7, 2, 2, f'{c_}6', e=1)
        f.r(x + 1, Y + 12, 6, 1, 'red4', e=1)
    guest(f, X + 13, Y + 17, 'red4', 'wood1')
    guest(f, X + 34, Y + 17, 'gold4', 'ink1')
    shopbars(f, X, Y, W, Hh, 2, 'purple3')
    door(f, 63, 12, 19, 'pink3', 'cyan4', style='glass', ramp='pink')
    # the stick: ball as big as a car
    z = H - 3
    bs, t = b.box(14, 14, 52, 32, z, 7, plain('ink4'), plain('ink3'), par=0)
    bs.r(0, 0, 52, 2, 'ink6', n=(0, .5, .8))
    bs.r(2, 3, 48, 2, 'pink4', 'pink4')
    for (i, j, c_) in ((36, 8, 'cyan'), (43, 14, 'pink'), (34, 18, 'gold')):
        t.ell(i + 3, j + 3, 4.4, 4.4, 'ink1')
        t.ell(i + 3, j + 2.4, 3.6, 3.6, f'{c_}4', f'{c_}4')
        t.ell(i + 2.4, j + 1.6, 1.6, 1.6, f'{c_}6', f'{c_}6')
    t.ell(16, 16, 10, 8, 'ink1')
    t.ell(16, 16, 7, 5.6, 'ink5')
    s = b.face(26, 32, 9, z + 8, 20)
    s.r(2, 0, 4, 20, 'ink7', gloss=.5)
    s.r(2, 0, 1, 20, 'ink9', gloss=.5)
    s.r(5, 0, 1, 20, 'ink5', gloss=.5)
    bl = b.face(17, 33, 26, z + 24, 26)
    for y in range(26):
        for x in range(26):
            q, r = (x + .5 - 13) / 12.5, (y + .5 - 13) / 12.5
            if q * q + r * r <= 1:
                k = q * .5 + r
                bl.r(x, y, 1, 1, 'red5' if k < -.55 else 'red4' if k < .3 else 'red3', 'red2', n=(q, np.sqrt(max(0, 1 - q * q - r * r)), -r), gloss=.6)
    bl.r(8, 5, 5, 3, 'red6', 'red5')
    bl.r(7, 7, 3, 3, 'red6', 'red5')
    # an invader guards the corner
    iv = b.face(60, 60, 16, H, 11)
    b.light(28, 14, 'pink4', 85, 1.1)
    b.light(68, 14, 'cyan4', 60, .9)
    b.light(30, 50, 'red4', 80, .7)


@bld('neon_noodles', 2)
def noodles(b, v):
    H = 30
    r1, r2 = [('red', 'cyan'), ('gold', 'pink')][v]
    f, dk = b.box(0, 0, b.W, b.D, 0, H, plank('wood2', 4, 7), corr('ink4', 3, 8), par=2, cop='wood3')
    # open counter with stools, half curtains, steam
    f.r(3, 9, 58, 21, 'wood1')
    f.r(5, 10, 54, 13, 'gold4', e=.9)
    f.r(5, 10, 54, 3, 'gold3', e=.8)
    shelf(f, 6, 16, 14, ['red4', 'sand6', 'teal4'], 2)
    guest(f, 26, 22, 'sand6', 'sand6', hat='sand6')
    f.r(35, 16, 9, 6, 'ink6', e=.8)
    f.r(34, 15, 11, 1, 'ink8', e=.9)
    f.pts([(37, 13), (38, 12), (41, 14), (41, 13), (42, 12)], 'sand6', e=1)
    f.r(3, 22, 58, 3, 'wood4', n=(0, .5, .8))
    f.r(3, 24, 58, 1, 'wood2')
    f.r(4, 25, 56, 5, 'red2')
    for q in (9, 23, 47):
        g = b.face(q, b.D + 3, 8, 0, 21)
        g.r(3, 15, 2, 6, 'ink5')
        g.r(1, 12, 6, 3, 'red3')
        if q != 23:
            g.r(2, 0, 4, 5, 'skin4')
            g.r(1, 0, 6, 3, ['ink1', 'brick2'][q > 20])
            g.r(1, 5, 6, 8, ['cyan3', 'gold3'][q > 20])
    for i in range(6):
        c_ = ['red3', 'red4'][i % 2]
        f.r(5 + i * 9, 9, 8, 6, c_, 'red2' if 1 else None, n=(0, .9, .3))
        f.r(8 + i * 9, 11, 2, 2, 'sand6', 'sand4')
    # roof of tiles with a turned-up edge
    e = b.gable_ew(0, b.D - 18, b.W, 18, H - 4, H + 5, tile_(), over=5, side=4, eave='red3', cap='red4')
    # lantern row
    for i in range(5):
        x = 2 + i * 13
        l_ = b.face(x, b.D + 6, 9, H - 16, 11)
        l_.r(4, -2, 1, 2, 'ink2')
        l_.ell(4.5, 5, 4.4, 4.6, f'{r1}4', f'{r1}4', n=(0, .9, .2))
        l_.ell(3.8, 4.4, 2.2, 2.8, f'{r1}5', f'{r1}5')
        l_.r(2, 0, 5, 1, 'ink2')
        l_.r(2, 9, 5, 1, 'ink2')
        l_.r(4, 10, 1, 2, 'gold4')
    # bowl of light on the roof
    s = b.face(10, 26, 44, H + 2, 32)
    s.r(9, 24, 2, 8, 'ink4')
    s.r(32, 24, 2, 8, 'ink4')
    s.r(0, 0, 44, 26, 'ink1')
    s.frame(0, 0, 44, 26, 'ink4')
    bowl = linemask(44, 26, [[(6, 13), (37, 13)], [(7, 14), (10, 20), (15, 23), (28, 23), (33, 20), (36, 14)]], 1)
    neon(s, bowl, 0, 0, r2)
    neon(s, linemask(44, 26, [[(9, 11), (12, 9), (15, 11), (18, 9), (21, 11), (24, 9), (27, 11)]], 1), 0, 0, 'gold', hal=False)
    neon(s, linemask(44, 26, [[(24, 11), (37, 3)], [(28, 11), (40, 5)]], 1), 0, 0, r1, hal=False)
    s.ctext(21, 15, '24H', f'{r1}5', f'{r1}5')
    b.light(18, 14, 'gold4', 80, 1)
    b.light(46, 14, f'{r1}4', 80, 1)
    b.light(32, 44, f'{r2}4', 70, .7)


def tile_():
    from bld_kit import tile
    return tile('teal2', 3, 4, 5)


@bld('neon_diner')
def diner(b, v):
    H = 27
    f = b.rbox(0, 0, b.W, b.D, 0, H, 11, plain('ink7', .5), seam('ink6', 10), 'ink8')
    for y, c_ in ((0, 'ink9'), (2, 'ink5'), (20, 'ink8'), (22, 'ink5'), (25, 'ink8')):
        f.band(y, 1, c_, None, gloss=.6, nz=.4)
    f.band(3, 2, 'pink5', 'pink4')
    f.band(6, 12, 'gold4', 'gold4', gloss=.6)
    f.band(6, 3, 'gold3', 'gold3', gloss=.6)
    f.band(15, 3, 'red3', 'red3')
    f.band(18, 2, 'cyan5', 'cyan4')
    for q in (4, 13, 27, 47, 60, 72):
        f.band(6, 12, 'ink8', None, q, q + 2)
    for q, sh, hr in ((16, 'cyan4', 'gold3'), (22, 'red4', 'wood1'), (51, 'purple4', 'pink4'), (64, 'navy4', 'ink2')):
        guest(f, q, 17, sh, hr)
    f.r(31, 5, 14, 22, 'ink8', gloss=.5)
    f.r(33, 7, 10, 14, 'gold4', e=1)
    f.r(37, 7, 2, 20, 'ink6')
    f.r(29, H, 18, 2, 'stone5', n=UP_)
    # roof sign with an arrow
    s = b.face(6, 34, 68, H - 1, 26)
    for q in (14, 46):
        s.r(q, 18, 2, 8, 'ink4')
    s.r(0, 0, 56, 19, 'red3')
    s.frame(0, 0, 56, 19, 'ink8')
    neontext(s, 5, 6, 'DINER', 'gold', bold=True, gap=3)
    arrow = [(56, 2), (66, 2), (66, 18), (69, 18), (64, 25), (59, 18), (62, 18), (62, 7), (56, 7)]
    s.poly(arrow, 'cyan3', 'cyan3')
    for q in ((57, 3), (61, 3), (63, 8), (63, 12), (63, 16), (63, 21)):
        s.r(q[0], q[1], 2, 2, 'gold5', 'gold5')
    vent(b, 14, 12, H, 6, 4, 'ink6')
    ac(b, 56, 6, H, 14, 9)
    b.light(20, 12, 'gold4', 80, 1)
    b.light(60, 12, 'gold4', 80, 1)
    b.light(40, 22, 'pink4', 90, .9)


@bld('neon_karaoke')
def karaoke(b, v):
    H = 50
    f, dk = b.box(0, 0, b.W, b.D, 0, H, brick('purple2', 5, amt=.18), tar('ink4', 5), par=3, cop='purple4')
    # each room sings in its own colour
    cols = ['cyan', 'pink', 'gold', 'purple', 'leaf', 'coral', 'pink', 'cyan']
    k = 0
    for j in range(3):
        for i in range(2):
            x = 5 + i * 14
            y = 5 + j * 12
            r = cols[k]
            f.r(x, y, 12, 10, 'ink3')
            panes(f, x + 1, y + 1, 10, 8, 'pwq.pw'[k], r, 'navy1', hi=4)
            k += 1
    door(f, 9, 14, 11 + 0, 'pink3', 'cyan4', style='glass') if 0 else None
    f.r(5, H - 9, 26, 9, 'ink1')
    f.r(7, H - 8, 22, 8, 'pink4', e=.8)
    f.r(17, H - 8, 2, 8, 'ink1')
    # the microphone, head at roof height
    m = b.face(30, b.D + 3, 34, 4, 66)
    m.poly([(14, 26), (24, 26), (21, 62), (17, 62)], 'ink3')
    m.poly([(15, 26), (23, 26), (20.5, 61), (17.5, 61)], 'ink6', 'purple1', n=(0, 1, 0), gloss=.4)
    m.poly([(15, 26), (17.5, 26), (18.6, 61), (17.5, 61)], 'ink8', 'purple2', n=(-.6, .8, 0), gloss=.4)
    m.r(12, 22, 14, 5, 'gold4', 'gold4', n=(0, .8, .5), gloss=.5)
    m.ell(19, 12, 12.5, 12.5, 'ink2')
    m.ell(19, 12, 11.5, 11.5, 'ink6', 'pink2', gloss=.4)
    Y, X = np.mgrid[0:24, 0:24]
    mm = ((X - 11.5) ** 2 + (Y - 11.5) ** 2 <= 11.2 ** 2) & (((X + Y) % 5 == 0) | ((X - Y) % 5 == 0))
    m.put(mm, 7, 0, 'pink5', 'pink4')
    m.r(18, 34, 3, 5, 'red4', 'red5')
    # vertical sign
    s = b.face(1, b.D + 1, 0, 0, 1)
    v_ = b.face(12, 34, 44, H - 2, 15)
    v_.r(6, 11, 2, 4, 'ink4')
    v_.r(36, 11, 2, 4, 'ink4')
    v_.r(0, 0, 44, 12, 'ink1')
    v_.frame(0, 0, 44, 12, 'cyan4', glow='cyan3')
    neontext(v_, 4, 3, 'SING!', 'pink', bold=True, gap=2)
    # speakers
    for q in (6, 46):
        bx, t = b.box(q, 12, 12, 10, H - 3, 14, plain('ink3'), plain('ink4'))
        bx.ell(6, 9, 4, 4, 'ink5')
        bx.ell(6, 9, 2, 2, 'ink1')
        bx.ell(6, 3, 2, 2, 'ink5')
    b.light(18, 10, 'pink4', 70, 1)
    b.light(49, 44, 'pink4', 90, .9)


@bld('neon_flats', 3)
def flats(b, v):
    H = 62
    f, dk = b.box(0, 0, b.W, b.D, 0, H, [brick('purple3', 3), panel('navy3', 3, 16, 10), brick('ink4', 5)][v], tar('ink4', 2 + v), par=3, cop='purple4')
    # little windows wherever a sign left room
    pat = [['w.c', 'at.', '.wp', 'k.w'], ['.wa', 'cw.', 'w.t', '.pw'], ['aw.', '.cw', 't.w', 'w.a']][v]
    for j in range(3):
        for i in range(3):
            win(f, 4 + i * 26, 4 + j * 15, 11, 10, pat[j][i], 'purple5', mul='two')
            f.r(3 + i * 26 + 13, 8 + j * 15, 6, 4, 'ink6')
            f.r(4 + i * 26 + 13, 9 + j * 15, 4, 2, 'ink3')
    X, Y, W, Hh = shopfront(f, 3, H - 16, 44, 16, 'ink4', ['cyan5', 'pink5', 'gold4'][v], plinth=2)
    shelf(f, X, Y + 5, W, ['pink4', 'gold4', 'cyan3', 'red4'], v)
    shelf(f, X, Y + 11, W, ['leaf4', 'red4', 'sand6', 'purple4'], v + 4)
    shopbars(f, X, Y, W, Hh, 3, 'ink4')
    door(f, 57, 11, 16, 'pink3', 'ink6', style='glass', step=False)
    q = [0, 1, 2][v]

    def bill(x, z, w, h, dep=4):
        b.level(x, b.D, w, dep, z + h).r(0, 0, w, dep, 'ink4')
        p = b.face(x, b.D + dep, w, z, h)
        p.r(0, 0, w, h, 'ink1')
        p.frame(0, 0, w, h, 'ink5')
        return p
    if v == 0:
        p = bill(18, 30, 40, 24)
        p.r(1, 1, 38, 22, 'pink3', 'pink2')
        # lips
        p.art(7, 5, ['....###...###....', '..#####.#####..', '#################', '.####=======####.', '..###=======###..', '...###########...', '.....#######.....'], {'#': ('red4', 'red5'), '=': ('sand6', 'sand6')})
        p.ctext(20, 14, 'KISS', 'sand6', 'gold6', bold=True)
        p2 = bill(52, 18, 26, 13)
        neontext(p2, 3, 3, 'SODA', 'cyan', gap=0)
    elif v == 1:
        p = bill(4, 28, 34, 28)
        p.r(1, 1, 32, 26, 'gold3', 'gold2')
        p.art(6, 4, ['#...............#', '##...........##', '###.........###', '#################'[:15], '###############', '##oo#######oo##', '##oo#######oo##', '######.#.######', '.######.######.', '..###########..'], {'#': ('ink1', 'ink0'), 'o': ('cyan5', 'cyan5'), '.': ('gold3', 'gold2')})
        p.ctext(17, 18, 'MEOW', 'ink1', 'red2')
        p2 = bill(44, 40, 32, 13)
        neontext(p2, 4, 3, 'OPEN', 'pink', gap=1)
        p3 = bill(48, 20, 30, 12)
        p3.r(1, 1, 28, 10, 'cyan2', 'cyan2')
        p3.ctext(15, 3, 'TV 9', 'sand6', 'cyan6', gap=1)
    else:
        p = bill(22, 22, 36, 36)
        p.r(1, 1, 34, 34, 'navy2', 'navy2')
        p.ell(18, 14, 11, 11, 'gold4', 'gold4')
        p.ell(22, 11, 9, 9, 'navy2', 'navy2')
        p.ctext(18, 26, 'MOON', 'sand6', 'gold6', bold=False)
        p2 = bill(56, 18, 22, 12)
        neontext(p2, 3, 3, 'BAR', 'pink', gap=0)
    # a billboard on stilts over the roof as well
    s = b.face(8, 30, 60, H - 3, 26)
    for i in (8, 28, 48):
        s.r(i, 16, 2, 10, 'ink4')
    s.r(0, 0, 60, 17, 'ink1')
    s.frame(0, 0, 60, 17, 'ink5')
    neontext(s, *[(5, 5, 'NIGHTS', 'cyan'), (6, 5, 'ELECTRO', 'pink'), (4, 5, 'VELVET', 'purple')][v], bold=v != 1, gap=2 if v != 1 else 1)
    ac(b, 58, 40, H - 3, 14, 10)
    ac(b, 8, 42, H - 3, 12, 9)
    b.light(24, 12, ['cyan4', 'pink4', 'gold4'][v], 75, 1)
    b.light(40, 40, ['pink4', 'gold4', 'cyan4'][v], 90, .9)


@bld('neon_theatre')
def theatre(b, v):
    H = 54
    f, dk = b.box(0, 0, b.W, b.D, 0, H, panel('purple2', 3, 16, 14, .2), tar('ink4', 3), par=3, cop='gold3')
    # curtain made of light: swags of tube, brighter in the folds
    for i in range(26):
        x = 5 + i * 4.6
        q = abs(x + 1 - 64) / 60
        top = 3
        ln = int(20 + 17 * q ** 1.6)
        c_ = ['red', 'pink', 'red', 'coral'][i % 4]
        f.r(x, top, 3, ln, 'red2', 'red1')
        f.r(x + 1, top, 2, ln, f'{c_}4', f'{c_}3' if i % 2 else f'{c_}4', n=(-.4 if i % 2 else .4, .9, 0))
        f.r(x, top + ln, 4, 2, 'gold4', 'gold4')
    f.r(3, 1, 122, 3, 'gold4', 'gold3', n=(0, .8, .5))
    # stage door hall
    X = b.face(18, b.D, 92, 0, 22)
    X.r(0, 0, 92, 22, 'gold2')
    X.r(2, 1, 88, 21, 'coral4', e=.8)
    X.r(2, 1, 88, 5, 'red3', e=.8)
    X.r(2, 17, 88, 5, 'red2', e=.8)
    for q in (10, 28, 46, 64, 80):
        pendant(X, q, 1, 3)
    for q, sh, hr in ((16, 'ink2', 'wood1'), (36, 'pink4', 'gold4'), (56, 'cyan4', 'ink1'), (70, 'ink2', 'stone6')):
        guest(X, q, 19, sh, hr)
    for q in range(14, 90, 15):
        X.r(q, 0, 2, 22, 'gold3')
    # marquee, a shallow V
    M = b.face(12, b.D + 7, 104, 20, 13)
    b.level(12, b.D, 104, 7, 33).r(0, 0, 104, 7, 'purple1')
    M.r(0, 0, 104, 13, 'gold2')
    M.r(3, 2, 98, 9, 'sand6', 'gold5')
    M.ctext(52, 3, 'TONIGHT: VIVI', 'purple1', 'red1', gap=1)
    bulbs(M, 0, 0, 104, 13, 4, 'gold')
    # star
    S = b.face(38, b.D + 2, 52, H - 15, 52)

    def star(r, r2, cx=26, cy=26):
        return [(cx + (r if i % 2 == 0 else r2) * np.sin(i * np.pi / 5), cy - (r if i % 2 == 0 else r2) * np.cos(i * np.pi / 5)) for i in range(10)]
    S.poly(star(26, 11.5), 'gold2', 'gold1')
    S.poly(star(23.5, 10), 'gold4', 'gold4', n=(0, .9, .4))
    S.poly(star(17, 7), 'gold2', 'red1')
    S.poly(star(14, 5.6), 'gold5', 'gold5', n=(0, .9, .4))
    for i in range(5):
        a = i * 2 * np.pi / 5
        for r in (10, 15, 20):
            S.r(26 + np.sin(a) * r - 1, 26 - np.cos(a) * r - 1, 2, 2, 'gold6', 'gold6')
    # searchlights
    for x in (22, 104):
        b.cyl(x, 26, 8, H - 3, 8, plain('ink5'), plain('ink3'))
        t = b.level(x - 8, 18, 16, 16, H + 5)
        t.ell(8, 8, 6.4, 6.4, 'cyan5', 'cyan5')
        t.ell(7, 7, 3, 3, 'ice6', 'ice6')
    hut(b, 56, 8, H - 3, 18, 12, 14, panel('purple3', 2))
    b.light(64, 16, 'gold4', 110, 1.3)
    b.light(24, 26, 'coral4', 90, .9)
    b.light(104, 26, 'coral4', 90, .9)
    b.light(64, 66, 'gold4', 90, .6)


@bld('neon_flamingo')
def flamingo(b, v):
    H = 38
    f, dk = b.box(0, 0, b.W, b.D, 0, H, plaster('purple4', 3), tar('ink4', 2), par=2, cop='pink4')
    for j in range(2):
        y = 4 + j * 18
        for i in range(3):
            x = 4 + i * 26
            win(f, x, y + 1, 10, 10, ['wc.', 'atp'][j][i], 'sand6', mul='two')
            f.r(x + 13, y, 8, 14, ['pink3', 'cyan3', 'gold3'][(i + j) % 3])
            f.r(x + 13, y, 8, 1, 'purple2')
            f.r(x + 19, y + 7, 1, 2, 'gold5')
            f.r(x + 22, y + 1, 2, 2, 'gold5', 'gold5')
        if j == 0:
            f.r(0, y + 14, b.W, 2, 'sand5', n=UP_)
            f.r(0, y + 16, b.W, 1, 'purple1')
            rail(f, 0, y + 7, b.W, 8, 'pink3', 4, top='pink5')
    # the bird stands on the roof edge and does not care
    B_ = b.face(6, b.D - 4, 70, H - 2, 92)
    P_, D_, L_ = 'pink4', 'pink3', 'pink5'

    def tube(ps, t=1, ramp='pink', hal=True):
        neon(B_, linemask(70, 92, [ps], t), 0, 0, ramp, hal=hal)
    # legs first
    B_.r(32, 52, 3, 40, 'pink2')
    B_.r(33, 52, 1, 40, 'pink5', 'pink4')
    B_.line(43, 50, 52, 64, 'pink2', t=3)
    B_.line(52, 64, 36, 72, 'pink2', t=3)
    B_.line(44, 51, 53, 65, 'pink5', 'pink4')
    B_.line(53, 65, 37, 73, 'pink5', 'pink4')
    B_.r(28, 90, 12, 2, 'pink3', 'pink3')
    # body
    B_.ell(40, 42, 22, 13, D_, 'pink1')
    B_.poly([(54, 34), (69, 44), (58, 52), (44, 54)], D_, 'pink1')
    B_.ell(40, 41, 20.5, 11.5, P_, 'pink2', n=(0, .9, .4))
    for i, (x0, y0, x1, y1) in enumerate(((34, 36, 56, 40), (36, 41, 60, 45), (36, 46, 56, 50))):
        B_.line(x0, y0, x1, y1, L_, 'pink4', t=2)
    # neck: a fat S
    pts = [(24, 42), (17, 37), (14, 30), (17, 23), (22, 17), (24, 11), (21, 6), (15, 4)]
    for t, c_, g in ((8, 'pink2', 'pink1'), (6, P_, 'pink2')):
        for (a, bb) in zip(pts, pts[1:]):
            n = 12
            for k in range(n + 1):
                x = a[0] + (bb[0] - a[0]) * k / n
                y = a[1] + (bb[1] - a[1]) * k / n
                B_.ell(x + 4, y + 3, t / 2, t / 2, c_, g, n=(0, .9, .4))
    B_.ell(17, 7, 7, 6, 'pink2', 'pink1')
    B_.ell(17, 7, 6, 5, P_, 'pink2', n=(0, .9, .4))
    tube([(27, 44), (20, 39), (18, 32), (21, 25), (26, 19), (28, 12), (24, 6), (17, 3), (12, 6)])
    tube([(21, 42), (30, 53), (44, 54), (58, 51), (67, 44), (55, 33), (40, 29), (27, 33)])
    B_.poly([(12, 5), (12, 11), (4, 17), (3, 13)], 'sand6', 'gold5')
    B_.poly([(8, 11), (9, 14), (4, 18), (2, 15)], 'ink1', 'ink0')
    B_.r(16, 5, 3, 3, 'sand6', 'gold6')
    B_.r(17, 6, 1, 1, 'ink0')
    # palm shadow tubes and the name
    s = b.face(38, b.D + 4, 42, H - 3, 13)
    s.r(0, 0, 42, 12, 'ink1')
    s.frame(0, 0, 42, 12, 'cyan4', glow='cyan4')
    neontext(s, 5, 3, 'MOTEL', 'cyan', gap=1)
    ac(b, 56, 10, H - 2, 14, 10)
    b.light(40, 80, 'pink4', 110, 1.1)
    b.light(24, 30, 'pink4', 100, 1.2)
    b.light(60, 14, 'cyan4', 65, .8)


def toycar(f, x, y, col, e=0):
    """tiny parked car, nose to the street"""
    k = dict(e=e) if e else {}
    f.r(x + 1, y, 10, 4, st(col, -1), **k)
    f.r(x + 2, y + 1, 8, 2, 'navy2', **k)
    f.r(x, y + 3, 12, 4, col, **k)
    f.r(x + 1, y + 4, 2, 1, 'gold5', **k)
    f.r(x + 9, y + 4, 2, 1, 'gold5', **k)
    f.r(x + 1, y + 7, 2, 1, 'ink0', **k)
    f.r(x + 9, y + 7, 2, 1, 'ink0', **k)


def topcar(b, x, y, z, col):
    """parked car seen from above"""
    f, _ = b.box(x, y, 14, 24, z, 5, plain(st(col, -1)), plain(col, .5))
    t = b.level(x, y, 14, 24, z + 5)
    t.r(0, 0, 14, 24, col, gloss=.5)
    t.r(1, 5, 12, 14, st(col, 1), gloss=.5)
    t.r(2, 6, 10, 3, 'navy2', gloss=.8)
    t.r(2, 15, 10, 3, 'navy2', gloss=.8)
    f.r(1, 1, 3, 2, 'gold5')
    f.r(10, 1, 3, 2, 'gold5')


def carpark(b, H, wall, trim, floors, glow, seed=0, bays=None):
    """open decks with cars in them; returns front face and roof z"""
    W, D = b.W, b.D
    f, dk = b.box(0, 0, W, D, 0, H, panel(wall, seed, 28, H), panel('concrete3', seed, 28, 28, .2), par=3, cop=trim)
    n = floors
    fh = (H - 4) // n
    cols = ['red4', 'cyan4', 'gold4', 'pink4', 'teal4', 'navy4', 'sand5', 'purple4']
    k = seed
    for j in range(n):
        y = 4 + j * fh
        f.r(3, y, W - 6, fh - 5, 'ink1', glow[0])
        f.r(3, y, W - 6, 2, 'ink0', glow[1])
        for i in range(8, W - 16, 26):
            f.r(i + 6, y + 1, 9, 1, 'gold6', glow[2])
        for i in range(6, W - 16, 15):
            if h2(i, j, seed) > .3:
                toycar(f, i, y + fh - 13, cols[k % len(cols)], e=.7)
                k += 1
        for i in range(0, W, 28):
            f.r(i, y, 4, fh - 5, wall)
            f.r(i, y, 1, fh - 5, st(wall, 1))
        f.r(W - 4, y, 4, fh - 5, wall)
        f.r(0, y + fh - 5, W, 5, st(wall, 1), n=(0, 1, 0))
        f.r(0, y + fh - 5, W, 1, st(wall, 2), n=(0, .5, .8))
        f.r(0, y + fh - 1, W, 1, st(wall, -1))
    return f, dk


@bld('neon_parking')
def parking(b, v):
    H = 45
    f, dk = carpark(b, H, 'ink4', 'pink3', 3, ('navy2', 'navy1', 'cyan5'), 1)
    # way in
    f.r(78, H - 18, 26, 18, 'ink3')
    f.r(80, H - 16, 22, 16, 'gold3', e=.8)
    f.r(80, H - 5, 22, 5, 'concrete3', e=.8)
    f.r(80, H - 12, 14, 2, 'red4', e=1)
    f.r(84, H - 12, 3, 2, 'sand6', e=1)
    # the arrow, all bulbs, pointing down at the entrance
    A = b.face(74, b.D + 4, 34, 18, 44)
    A.poly([(11, 0), (23, 0), (23, 22), (34, 22), (17, 42), (0, 22), (11, 22)], 'pink2', 'pink1')
    A.poly([(12.5, 1.5), (21.5, 1.5), (21.5, 23.5), (30, 23.5), (17, 39.5), (4, 23.5), (12.5, 23.5)], 'ink1')
    for i, (x, y) in enumerate(((13, 3), (13, 8), (13, 13), (13, 18), (10, 24), (5, 24), (9, 29), (13, 34), (16, 37), (19, 34), (23, 29), (27, 24), (22, 24), (19, 18), (19, 13), (19, 8), (19, 3))):
        A.r(x, y, 2, 2, 'gold5', 'gold5' if i % 3 else 'gold2')
    neontext(A, 14, 24, 'P', 'cyan', bold=True)
    # cars on the roof, painted bays
    for i in range(6):
        dk.r(4 + i * 17, 4, 1, 26, 'sand5')
    topcar(b, 8, 8, H - 3, 'pink4')
    topcar(b, 42, 7, H - 3, 'cyan3')
    topcar(b, 59, 9, H - 3, 'gold3')
    # ramp going down
    dk.r(50, 38, 50, 26, 'ink3')
    for i in range(6):
        dk.r(52 + i * 8, 40, 7, 22, ['asphalt4', 'asphalt3', 'asphalt3', 'asphalt2', 'asphalt1', 'asphalt0'][i], n=(.3, 0, 1))
    dk.r(50, 38, 50, 2, 'gold3')
    for i in (56, 68, 80):
        dk.poly([(i, 48), (i + 6, 51), (i, 54)], 'sand5')
    for x in (14, 40):
        p = b.face(x, 54, 3, H - 3, 22)
        p.r(1, 0, 1, 22, 'ink5')
        p.r(-2, 0, 7, 2, 'cyan5', 'cyan5')
    b.light(91, 12, 'gold4', 80, 1)
    b.light(91, 40, 'pink4', 90, 1)
    b.light(28, 14, 'cyan4', 70, .7)


@bld('neon_police')
def npolice(b, v):
    from bld_old import policelamp
    H = 44
    f, dk = b.box(0, 0, b.W, b.D, 0, H, panel('ink3', 3, 16, 14), tar('ink4', 2), par=3, cop='navy4')
    f.r(6, 3, 84, 15, 'ink1')
    f.frame(6, 3, 84, 15, 'navy4', glow='navy4')
    neontext(f, 12, 7, 'POLICE', 'navy', bold=True, gap=4)
    for x in (4, 72):
        f.r(x, 21, 20, 14, 'ink5')
        panes(f, x + 1, 22, 18, 12, 'bp'[x > 9])
        f.r(x + 9, 22, 1, 12, 'ink5')
    f.r(29, 21, 38, 23, 'ink1')
    door(f, 40, 16, 20, 'navy3', 'navy5', style='double')
    neon(f, linemask(38, 23, [[(0, 22), (0, 0), (37, 0), (37, 22)]]), 29, 21, 'pink', hal=True)
    policelamp(b, 27, b.D + 4, 13)
    policelamp(b, 69, b.D + 4, 13)
    # helipad: they have one, of course
    dk.r(8, 6, 46, 46, 'ink3') if 0 else None
    dk.ell(36, 32, 24, 22, 'navy3')
    dk.ell(36, 32, 24, 22, 'sand5', hole=2)
    dk.r(27, 21, 4, 22, 'sand5')
    dk.r(41, 21, 4, 22, 'sand5')
    dk.r(31, 30, 10, 4, 'sand5')
    for a in range(8):
        dk.r(36 + np.cos(a * np.pi / 4) * 26 - 1, 32 + np.sin(a * np.pi / 4) * 24 - 1, 2, 2, 'navy6', 'navy6')
    hut(b, 72, 12, H - 3, 18, 14, 14, panel('ink4', 2))
    b.light(27, 18, 'navy5', 80, 1.2)
    b.light(69, 18, 'navy5', 80, 1.2)
    b.light(48, 14, 'pink4', 60, .6)

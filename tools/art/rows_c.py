"""Houses that need more than a wall, a roof and a door: towers, neon fronts, seaside hotels, wooden false fronts, villas."""
import numpy as np

from bld_kit import h2, panel, plain, st, tar, textmask, tw
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_
from bld_rows import GOODS, MAT, clutter, cornice, course, gatefloor, homefloor, house, mat, pick, shopfloor, tone


# ------------------------------------------------------------------ downtown
def office(f, x, y, w, h, S, k=0):
    """a wall of windows after hours: here and there a floor that is still working, here and there one person"""
    p = S.get('face', 'grid')
    ramp, gl = S.get('ramp', 'gold'), S.get('glass', 'navy2')
    seed = S['seed'] + k * 7

    def lit(i, j, busy=.12, late=.14):
        a = h2(j, 5, seed)
        if a < late:
            return h2(i, j, seed + 1) < .75
        return h2(i, j, seed + 2) < busy

    def cell(cx, cy, cw, ch, i, j):
        on = lit(i, j)
        f.r(cx, cy, cw, ch, gl, None, gloss=.8)
        if on:
            f.r(cx, cy, cw, ch, None, f'{ramp}{3 + (h2(i, j, seed + 3) > .4)}')
            if h2(i, j, seed + 4) < .3 and ch > 4:
                f.r(cx + 1, cy + ch - 3, 2, 3, None, f'{ramp}0')
        elif h2(i, j, seed + 5) < .2:
            f.r(cx, cy, cw, ch, st(gl, 1), gloss=.8)
    if p == 'grid':
        px, py = S.get('px', 8), S.get('py', 9)
        n, m = int((w - 3) // px), int((h - 2) // py)
        ox = x + (w - n * px + px - 5) // 2
        for j in range(m):
            for i in range(n):
                cell(ox + i * px, y + 3 + j * py, px - 3, py - 4, i, j)
    elif p == 'ribbon':
        py = S.get('py', 9)
        for j in range(int((h - 2) // py)):
            yy = y + 3 + j * py
            f.r(x + 2, yy, w - 4, 5, gl, gloss=.8)
            for i in range(int((w - 4) // 7)):
                if lit(i, j):
                    f.r(x + 2 + i * 7, yy, 6, 5, None, f'{ramp}{3 + (i % 2)}')
            f.r(x + 1, yy + 5, w - 2, 1, st(tone(S['wall']), 1), n=(0, .4, .9))
    elif p == 'fins':
        for i in range(int((w - 3) // 6)):
            xx = x + 2 + i * 6
            f.r(xx, y + 2, 4, h - 3, gl, gloss=.8)
            for j in range(int((h - 4) // 8)):
                if lit(i, j, .1):
                    f.r(xx, y + 3 + j * 8, 4, 6, None, f'{ramp}{3 + (j % 2)}')
                f.r(xx, y + 9 + j * 8, 4, 1, st(gl, -1))
            f.r(xx + 4, y + 1, 1, h - 1, st(tone(S['wall']), 1), n=(-.6, .8, 0))
    elif p == 'curtain':
        f.r(x + 1, y + 1, w - 2, h - 1, gl, gloss=.9)
        for d in range(0, w + h, 26):           # clouds and street lights slide over it
            for q in range(7):
                for r in range(h - 2):
                    xx = d + q - r
                    if 1 <= xx < w - 1:
                        f.r(x + xx, y + 1 + r, 1, 1, st(gl, 1), gloss=.9)
        for j in range(int((h - 2) // 9)):
            for i in range(int((w - 2) // 9)):
                if lit(i, j):
                    f.r(x + 2 + i * 9, y + 2 + j * 9, 8, 8, None, f'{ramp}{3 + (h2(i, j, seed + 6) > .5)}')
        for i in range(1, w, 9):
            f.r(x + i, y + 1, 1, h - 1, S.get('bar', 'ink5'))
        for j in range(1, h, 9):
            f.r(x + 1, y + j, w - 2, 1, S.get('bar', 'ink5'), n=(0, .4, .9))
    elif p == 'piers':
        px = S.get('px', 11)
        n = int((w - 2) // px)
        ox = x + (w - n * px) // 2
        for i in range(n):
            f.r(ox + i * px + 2, y + 2, px - 4, h - 2, st(tone(S['wall']), -1))
            for j in range(int((h - 3) // 10)):
                cell(ox + i * px + 3, y + 4 + j * 10, px - 6, 6, i, j)
        for i in range(n + 1):
            f.r(ox + i * px - 1, y, 3, h, st(tone(S['wall']), 1), n=(0, 1, .1))


def tower(b, S):
    """tiers: (inset, height) from the ground up"""
    w, D, seed = b.W, b.D, S['seed']
    wall = mat(S['wall'], seed)
    trim = S.get('trim', st(tone(S['wall']), 2))
    g = S.get('g', 22)
    z = 0
    for k, (inset, h) in enumerate(S['tiers']):
        x, ww, d = inset, w - 2 * inset, D - inset * S.get('back', 1)
        y1 = D - (inset // 2 if k else 0)
        f, dk = b.box(x, y1 - d + (inset // 2 if k else 0), ww, d - (inset // 2 if k else 0), z, h, wall, mat(S.get('roof', 'tar ink3'), seed), par=3, cop=trim)
        if k == 0:
            office(f, 0, 0, ww, h - g - (8 if S.get('sign') else 2), S, k)
            T = dict(S, fl=1, g=g)
            if S.get('sign'):
                shopfloor(b, f, T, ww)
            else:
                lobby(b, f, T, ww, g)
            if S.get('corn'):
                cornice(f, 0, ww, trim)
        else:
            office(f, 0, 0, ww, h - 1, S, k)
        for r, rh in S.get('rings', []):
            if z <= r < z + h:
                f.r(0, h - (r - z), ww, rh, trim, S.get('ringglow'), n=(0, .7, .7))
        last = (x, y1 - d, ww, d)
        z += h
    x, y, ww, d = last
    c_ = S.get('crown')
    if c_ == 'spire':
        b.hip(x + 4, y + 4, ww - 8, d - 8, z, z + 22, mat(S.get('hat', 'seam teal3'), 1), over=0, cap='teal5')
        q = b.face(x + ww // 2 - 1, y + d // 2, 3, z + 20, 22)
        q.r(1, 0, 1, 22, 'ink7')
        q.r(0, 0, 3, 2, 'red5', 'red5', own=True)
    elif c_ == 'pad':
        t = b.level(x + 4, y + 4, ww - 8, d - 10, z + 1)
        r = min(ww, d) / 2 - 7
        t.ell(ww / 2 - 4, d / 2 - 4, r, r, 'concrete3')
        t.ell(ww / 2 - 4, d / 2 - 4, r, r, 'gold4', 'gold2', hole=1.5)
        t.text(int(ww / 2 - 7), int(d / 2 - 8), 'H', 'sand6', sc=1, bold=True)
    elif c_ == 'sign':
        t = S['logo']
        tm = textmask(t, 5, True, 1, 2)
        q = b.face(x + (ww - tm.shape[1]) // 2 - 2, y + d - 6, tm.shape[1] + 4, z, 15)
        for i in range(2, q.w, 8):
            q.r(i, 9, 1, 6, 'ink4')
        neon(q, tm, 2, 1, S.get('sramp', 'cyan'))
    elif c_ == 'glass':
        f2, t2 = b.box(x + 6, y + 6, ww - 12, d - 14, z - 3, 13, mat('glass navy2', 2), mat('glass navy2', 3))
        for i in range(0, ww - 14, 8):
            f2.r(1 + i, 1, 7, 7, None, 'gold3' if i % 16 else 'gold2')
        planter(b, x + 6, y + d - 9, z - 3, ww - 12, 5, bloom=None)
    elif c_ == 'crest':
        for i, hh in enumerate((6, 10, 14, 10, 6)):
            q = b.face(x + ww // 2 - 15 + i * 6, y + d - 3, 6, z, hh)
            q.r(0, 0, 6, hh, trim)
            q.r(0, 0, 6, 1, st(trim, 1), n=UP_)
            q.r(2, 3, 2, hh - 4, 'gold2', 'gold4')
    b.top_ = D + z - y + (10 if c_ == 'spire' else 0)
    tb = B_(b, x, y)
    clutter(tb, S, z - 3, ww, d)
    if S.get('mast'):
        q = b.face(x + ww - 14, y + 12, 5, z, 26)
        q.r(2, 2, 1, 24, 'ink6')
        for i in (6, 11, 16):
            q.r(0, i, 5, 1, 'ink5')
        q.r(1, 0, 3, 3, 'red5', 'red5', own=True)


class B_:
    """the same building with its corner moved: lets the roof things stand on an upper tier"""

    def __init__(s, b, x, y):
        s.b, s.x, s.y = b, x, y

    def __getattr__(s, k):
        fn = getattr(s.b, k)
        if k in ('box', 'face', 'level', 'cyl', 'cone', 'dome', 'wall', 'field', 'flat', 'hip'):
            return lambda x, y, *a, **q: fn(x + s.x, y + s.y, *a, **q)
        return fn


def lobby(b, f, S, w, g):
    """glass, a desk with a night porter, a revolving door"""
    y = f.h - g
    c_ = S.get('lob', 'gold')
    f.r(0, y - 2, w, 2, st(tone(S['wall']), 2), n=(0, .5, .8))
    f.r(2, y, w - 4, g - 2, 'navy1', gloss=.8)
    m = w // 2
    f.r(4, y + 1, w - 8, g - 4, f'{c_}3', e=.8)
    f.r(4, y + 1, w - 8, 2, f'{c_}5', e=.9)
    f.r(4, y + g - 7, w - 8, 4, f'{c_}2', e=.8)
    for x in (7, w - 11):
        f.r(x, y + g - 9, 4, 6, 'wood2', e=.8)
        f.r(x - 1, y + g - 13, 6, 5, 'leaf3', e=.9)
    if w > 60:
        f.r(m + 12, y + g - 8, 12, 5, 'wood3', e=.8)
        guest(f, m + 16, y + g - 8, 'navy4', 'ink2')
    for x in range(4, w - 4, 10):
        f.r(x, y, 1, g - 2, st(tone(S['wall']), -1))
    f.r(m - 8, y - 1, 16, g - 1, st(tone(S['wall']), 1))
    f.r(m - 6, y + 2, 12, g - 4, f'{c_}4', f'{c_}3')
    f.r(m, y + 2, 1, g - 4, 'ink3')
    f.r(m - 10, y - 4, 20, 3, S.get('canopy', 'ink3'), n=UP_)


def office_shop(b, S):
    """a low house from before the towers, with a shop in it"""
    return house(b, S)


# ----------------------------------------------------------------- the strip
ICON = {
    'heart': (16, 14, [[(8, 13), (1, 6), (1, 3), (4, 1), (8, 4), (12, 1), (15, 3), (15, 6), (8, 13)]]),
    'star': (17, 16, [[(8, 0), (10, 6), (16, 6), (11, 10), (13, 15), (8, 12), (3, 15), (5, 10), (0, 6), (6, 6), (8, 0)]]),
    'dice': (15, 15, [[(0, 0), (14, 0), (14, 14), (0, 14), (0, 0)], [(4, 4), (4, 4)], [(10, 4), (10, 4)], [(7, 7), (7, 7)], [(4, 10), (4, 10)], [(10, 10), (10, 10)]]),
    'glass': (15, 16, [[(0, 0), (14, 0), (7, 7), (0, 0)], [(7, 7), (7, 14)], [(3, 15), (11, 15)]]),
    'note': (13, 16, [[(4, 13), (4, 1), (12, 0), (12, 11)], [(1, 12), (4, 12), (4, 15), (1, 15), (1, 12)], [(9, 10), (12, 10), (12, 13), (9, 13), (9, 10)]]),
    'bolt': (11, 16, [[(7, 0), (1, 8), (5, 8), (3, 15), (10, 6), (6, 6), (7, 0)]]),
    'moon': (13, 15, [[(9, 0), (4, 1), (1, 5), (1, 9), (4, 13), (9, 14), (6, 11), (5, 7), (6, 3), (9, 0)]]),
    'fish': (20, 11, [[(1, 5), (5, 1), (10, 1), (14, 5), (19, 1), (19, 9), (14, 5), (10, 9), (5, 9), (1, 5)], [(5, 4), (5, 4)]]),
    'crown': (17, 12, [[(0, 2), (4, 6), (8, 0), (12, 6), (16, 2), (14, 11), (2, 11), (0, 2)]]),
    'lips': (20, 10, [[(0, 4), (5, 0), (10, 2), (15, 0), (19, 4), (14, 9), (6, 9), (0, 4)], [(1, 4), (18, 4)]]),
    'cup': (17, 14, [[(1, 4), (12, 4), (11, 13), (3, 13), (1, 4)], [(12, 6), (16, 6), (15, 10), (12, 10)], [(4, 0), (5, 2)], [(8, 0), (9, 2)]]),
    'slice': (15, 15, [[(0, 2), (7, 0), (14, 2), (7, 14), (0, 2)], [(5, 5), (5, 5)], [(9, 6), (9, 6)], [(7, 9), (7, 9)]]),
    'eye': (21, 12, [[(0, 6), (5, 1), (10, 0), (15, 1), (20, 6), (15, 11), (10, 11), (5, 11), (0, 6)], [(8, 4), (12, 4), (12, 8), (8, 8), (8, 4)]]),
    'arrow': (12, 18, [[(6, 0), (6, 17)], [(1, 11), (6, 17), (11, 11)], [(3, 0), (9, 0)]]),
}


def strip(b, S):
    """a house on the Neon Strip: what it is does not matter, what it says does"""
    w, D, seed = b.W, b.D, S['seed']
    H = S['ze']
    r1, r2 = S.get('ramp', 'pink'), S.get('ramp2', 'cyan')
    f, dk = b.box(0, 0, w, D, 0, H, mat(S['wall'], seed), tar('ink3', seed), par=3, cop=S.get('cop', 'purple3'))
    g = S['g'] + S['over']
    fl = S['fl']
    # rooms: curtains drawn, a television, somebody awake
    up = H - g
    side = 13 if S.get('blade') else 0
    x0 = side if S.get('blade') == 'l' else 0
    ww = w - side
    busy = S.get('icon')
    for j in range(fl - 1):
        y = up - S['fh'] * (j + 1) + 3
        if busy and j == fl - 2 and fl > 2:
            continue
        n = max(1, (ww - 4) // 15)
        dx = ww / n
        for i in range(n):
            s = pick('.,.c.t,h.d', seed, i, j)
            win(f, round(x0 + dx * (i + .5) - 5), y, 10, 11, s, st(S.get('cop', 'purple3'), 1), mul=pick(['two', 'sash', 'cross'], seed, 4), ramp=pick([r1, 'gold', r2], seed, i, j + 3), hi=3)
        if S.get('steps') and j < fl - 2:
            f.r(x0 + 3, y + 13, ww - 6, 1, 'ink5', n=UP_)
            rail(f, x0 + 3, y + 7, ww - 6, 7, 'ink3', 4)
    if busy:
        iw, ih, segs = ICON[busy]
        m = linemask(iw, ih, segs)
        iy = max(4, up - S['fh'] * (fl - 1) + 2)
        cx = x0 + ww // 2
        if S.get('disc'):
            f.ell(cx, iy + ih / 2, 14, 12, 'ink1')
            f.ell(cx, iy + ih / 2, 14, 12, f'{r2}3', f'{r2}2', hole=1)
        neon(f, m, cx - iw // 2, iy, r1)
    if S.get('ground') == 'gate':
        gatefloor(b, f, S, w)
    else:
        T = dict(S, sfr=S.get('sfr', 'ink2'), sback=S.get('sback', f'{r1}3'), sbg='ink1', scol=f'{r2}5', glow=f'{r2}4', awn=S.get('awn'))
        shopfloor(b, f, T, w)
    f.r(0, H - g - 1, w, 1, f'{r1}4', f'{r1}3')                       # a tube along the front ties the row together
    if S.get('blade'):                                                # letters one under the other
        t = S['word']
        step = 9
        bh = len(t) * step + 5
        x = 1 if S['blade'] == 'l' else w - 12
        z1 = min(H + 12, g + bh + 4)
        q = b.face(x, D + 1, 11, z1 - bh, bh)
        q.r(0, 0, 11, bh, 'ink1')
        q.frame(0, 0, 11, bh, f'{r2}4', glow=f'{r2}3')
        for i, ch in enumerate(t):
            m = textmask(ch)
            neon(q, m, (11 - m.shape[1]) // 2, 3 + i * step, r1, hal=False)
    if S.get('board'):                                                # letters on a frame on the roof
        t = S['board']
        m = textmask(t, 5, True, 1, 1)
        m = np.kron(m, np.ones((2 if m.shape[1] * 2 < w - 6 else 1,) * 2, bool))
        bw = min(w - 4, m.shape[1] + 8)
        q = b.face((w - bw) // 2, D - 5, bw, H, m.shape[0] + 12)
        for i in range(4, bw - 2, 10):
            q.r(i, m.shape[0] + 5, 1, 7, 'ink4')
        q.r(0, 0, bw, m.shape[0] + 6, 'ink1')
        bulbs(q, 0, 0, bw, m.shape[0] + 6, 4, r2)
        neon(q, m, (bw - m.shape[1]) // 2, 3, r1, hal=False)
    clutter(b, S, H - 3, w, D - (10 if S.get('board') else 0))
    return f


# -------------------------------------------------------------- the sea front
def deco(b, S):
    """pastel, three stripes, eyebrows over the windows, a fin with the name on it"""
    w, D, seed = b.W, b.D, S['seed']
    H = S['ze']
    wall, trim, line = S['wall'], S.get('fr', 'sand6'), S.get('line', 'cyan4')
    r = S.get('round', 0)
    if r:
        f = b.rbox(0, 0, w, D, 0, H, r, mat(wall, seed), mat(S['roof'], seed), rim=trim, rl=S.get('rl', True), rr=S.get('rr', True))
    else:
        f, _ = b.box(0, 0, w, D, 0, H, mat(wall, seed), mat(S['roof'], seed), par=3, cop=trim)
    g, fh, fl = S['g'], S['fh'], S['fl']
    fin = 16 if S.get('fin') else 0
    band = getattr(f, 'band', None)

    def belt(y, h, col, glow=None):
        if band:
            band(y, h, col, glow)
        else:
            f.r(0, y, w, h, col, glow, n=(0, .8, .5))
    belt(2, 2, line)
    for j in range(fl - 1):
        y = H - g - fh * (j + 1) + 5
        belt(y - 3, 2, trim)
        belt(y + 12, 1, st(tone(wall), -1))
        half = (w - fin - 2 * max(3, r - 3)) / 2
        for a in (max(3, r - 3), w / 2 + fin / 2):
            n = max(1, int(half // 15))
            for i in range(n):
                s = pick('.w,.a.c.', seed, int(a) + i, j)
                x = round(a + half / n * (i + .5))
                if S.get('ports') and j == fl - 2:
                    port(f, x, y + 5, 6, s, trim, bolts=False)
                else:
                    win(f, x - 6, y - 1, 12, 11, s, trim, mul=S.get('mul', 'two'), sill=False)
    # ground floor: a terrace door, wide windows, a canopy
    y = H - g
    belt(y - 1, 2, trim)
    if S.get('ground') == 'shop':
        shopfloor(b, f, dict(S, over=7), w - 2 * (r // 2), r // 2)
    else:
        m = w // 2
        door(f, m - 7, 14, g - 3, S.get('dcol', 'cyan3'), trim, style='double')
        for a, z in ((max(4, r // 2 + 2), m - 11), (m + 11, w - max(4, r // 2 + 2))):
            if z - a > 9:
                win(f, a, y + 5, z - a, g - 11, pick('w.aq', seed, a), trim, mul='three' if z - a > 14 else 'two')
        f.r(m - 13, y - 1, 26, 3, line, f'{split_(line)}3', n=UP_)
    if fin:
        x = w // 2 - 8
        q = b.face(x, D + 1, 16, g + 6, H - g + 10)
        dk = S.get('findark', 'navy2')
        q.r(0, 0, 16, q.h, trim)
        q.r(3, 2, 10, q.h - 2, dk)
        q.r(0, 0, 1, q.h, st(trim, -2))
        q.r(15, 0, 1, q.h, st(trim, -2))
        t = S.get('word', '')
        for i, ch in enumerate(t):
            mk = textmask(ch)
            neon(q, mk, 8 - mk.shape[1] // 2, 5 + i * 9, S.get('ramp', 'coral'), hal=False)
    clutter(b, S, H - (0 if r else 3), w, D)


def split_(c_):
    return c_.rstrip('0123456789')


def bungalow(b, S):
    """one floor under a low tiled roof, a porch, a hammock"""
    f = house(b, S)
    return f


# ----------------------------------------------------------- the main street
def falsefront(b, S):
    """a front twice as tall as the house, and a porch to stand under when it does not rain"""
    f = house(b, S)
    w, D = b.W, b.D
    g = S['g'] + S['over'] + 1
    q = b.face(0, D + 2, w, 0, g + 3)
    q.r(0, 0, w, 3, S.get('porch', 'wood4'), n=UP_)
    q.r(0, 3, w, 1, 'wood1')
    for x in (1, w // 2 - 1, w - 3) if w > 50 else (1, w - 3):
        q.r(x, 4, 2, g - 1, 'wood4', n=(0, 1, 0))
        q.r(x, 4, 1, g - 1, 'wood5', n=(-.6, .8, 0))
    # the name, painted on the boards above
    gap = S['zr'] - S['ze']
    y = {'false': gap // 2 - 5, 'tri': gap - 7, 'arch': gap - 10, 'step': gap - 7}[S['cover']]
    t = S['name_']
    bold = len(t) * 7 < w * (1 if S['cover'] != 'step' else .7) - 8
    bw = tw(t, bold=bold) + 6
    f.r(w // 2 - bw // 2, y - 2, bw, 11, S.get('nback', 'sand6'))
    f.frame(w // 2 - bw // 2, y - 2, bw, 11, 'wood1')
    f.ctext(w / 2, y, t, S.get('ncol', 'red2'), S.get('nglow'), bold=bold)


def adobe(b, S):
    """thick walls with round corners, beam ends sticking out, a ladder to the roof"""
    w, D = b.W, b.D
    H = S['ze']
    f = b.rbox(0, 0, w, D, 0, H, 5, mat(S['wall'], S['seed']), mat(st_(S['wall'], 1), S['seed'] + 2), rim=st(tone(S['wall']), 1))
    homefloor(b, f, S, w)
    for x in range(6, w - 5, 9):
        f.r(x, 5, 3, 3, 'wood2', n=(0, 1, .2))
        f.r(x, 5, 3, 1, 'wood4')
        f.shade(x, 8, 3, 3, -1)
    clutter(b, S, H, w, D)


def st_(m, d):
    k, c_ = m.split(' ')
    return f'{k} {st(c_, d)}'


# ------------------------------------------------------------- the good houses
def villa(b, S):
    """a hipped roof, a porch on columns, a wing with a glass front"""
    f = house(b, S)
    w, D = b.W, b.D
    m = w // 2 + S.get('off', 0)
    pw = S.get('pw', 30)
    top = S['g'] + (S['fh'] if S.get('tall') else 0) + 2
    tr = S.get('fr', 'stone6')
    q = b.face(m - pw // 2, D + 3, pw, 0, top + (10 if S.get('pediment') else 4))
    n = q.h - top
    if S.get('pediment'):
        for i in range(n - 2):
            hw = int((pw / 2) * (i + 1) / (n - 2))
            q.r(pw // 2 - hw, i, hw * 2, 1, tr if i < 2 or True else tr, n=(0, .8, .5))
        q.ell(pw / 2, n - 4, 2.5, 2.5, st(tr, -2))
        q.r(0, n - 2, pw, 2, st(tr, -1), n=(0, .8, .5))
    else:
        q.r(0, 0, pw, 2, tr, n=UP_)
        q.r(0, 2, pw, 2, st(tr, -1))
    k = S.get('cols', 4)
    for i in range(k):
        x = 1 + round(i * (pw - 5) / (k - 1))
        q.r(x, n, 3, top - 1, tr, n=(0, 1, 0))
        q.r(x, n, 1, top - 1, st(tr, 1), n=(-.7, .7, 0))
        q.r(x + 2, n, 1, top - 1, st(tr, -2), n=(.7, .7, 0))
        q.r(x - 1, q.h - 2, 5, 2, tr)
    walllamp(f, m, f.h - S['g'] - 1, S.get('ramp', 'gold'))


def thatch(b, S):
    f = house(b, S)
    return f


EXTRA = dict(tower=tower, strip=strip, deco=deco, false=falsefront, adobe=adobe, villa=villa)

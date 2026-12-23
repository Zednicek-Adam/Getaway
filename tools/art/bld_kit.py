"""The building toolkit: a small oblique renderer plus materials.

A building is painted back to front into one set of buffers. Coordinates:
  x  0..W   west to east, px
  y  0..D   north to south, px (the south wall stands at y = D)
  z  0..    up, px
A point lands on buffer row  Y + y - z.  Colours are palette codes ('brick3'),
so shading is always a step along a ramp, never a blend.
"""
import numpy as np

from atlas import Sprite
from palette import P, REGIONS

NAMES = list(P)
RID = {k: i for i, k in enumerate(NAMES)}
LEN = np.array([len(P[k]) for k in NAMES])
TABLE = np.zeros((len(NAMES), 16, 3), np.uint8)
for _k, _r in P.items():
    for _i in range(16):
        TABLE[RID[_k], _i] = _r[min(_i, len(_r) - 1)]
_cache = {}


def C(s):
    """'brick3' -> code"""
    if isinstance(s, (int, np.integer)):
        return int(s)
    if s not in _cache:
        k = s.rstrip('0123456789')
        i = int(s[len(k):])
        _cache[s] = RID[k] * 16 + max(0, min(len(P[k]) - 1, i))
    return _cache[s]


def split(s):
    k = s.rstrip('0123456789')
    return k, int(s[len(k):])


def st(s, d):
    """'brick3', -1 -> 'brick2'"""
    k, i = split(s)
    return f'{k}{max(0, min(len(P[k]) - 1, i + d))}'


def RGB(s):
    if isinstance(s, str):
        code = C(s)
        return tuple(int(v) for v in TABLE[code >> 4, code & 15])
    if isinstance(s, (int, np.integer)):
        return tuple(int(v) for v in TABLE[s >> 4, s & 15])
    return tuple(s)


def h2(a, b, s=0):
    """Stable hash of two ints to 0..1"""
    a = np.asarray(a).astype(np.int64)
    b = np.asarray(b).astype(np.int64)
    n = (a * 374761393 + b * 668265263 + s * 2147483647 + 1013904223) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 16)) * 1946822519) & 0xffffffff
    return ((n ^ (n >> 13)) & 0xffff) / 65536.0


# ------------------------------------------------------------------ materials
# mat(u, v) -> code, tilt u, tilt v (positive v leans down the screen), gloss

def _out(ramp, idx, tu, tv, gl=0.0):
    r = RID[ramp]
    idx = np.clip(idx, 0, LEN[r] - 1)
    return (r * 16 + idx).astype(np.int16), tu, tv, np.zeros(idx.shape, np.float32) + gl


def _f(m, v=.3):
    return m.astype(np.float32) * v


def plain(col, gl=0.0):
    k, i = split(col)

    def m(u, v):
        z = np.zeros(u.shape, np.float32)
        return _out(k, np.full(u.shape, i), z, z, gl)
    return m


def brick(col='brick3', seed=0, bw=8, bh=4, amt=.2):
    k, i = split(col)

    def m(u, v):
        r = v // bh
        uu = u + (r % 2) * (bw // 2)
        kx = uu // bw
        a, b = uu % bw, v % bh
        h = h2(kx, r, seed)
        patch = h2((kx + r // 5) // 3, r // 3, seed + 5) < .3
        idx = np.full(u.shape, i)
        idx = np.where(h < amt * .6, i - 1, np.where(h > 1 - amt * .45, i + 1, idx))
        joint = (b == bh - 1) | (a == bw - 1)
        idx = np.where(joint & (patch | (h < amt * .6) | (h > 1 - amt * .45)), i - 1, idx)
        return _out(k, idx, _f(a == bw - 1) - _f(a == 0), _f(b == bh - 1, .32) - _f(b == 0, .32))
    return m


def block(col='stone3', seed=0, bw=12, bh=7, amt=.4):
    """cut stone"""
    k, i = split(col)

    def m(u, v):
        r = v // bh
        uu = u + (h2(r, 3, seed) * bw).astype(int)
        kx = uu // bw
        a, b = uu % bw, v % bh
        h = h2(kx, r, seed)
        idx = np.where(h < amt * .45, i - 1, np.where(h > 1 - amt * .45, i + 1, i))
        idx = np.where((b == bh - 1) | (a == bw - 1), i - 1, idx)
        idx = np.where((b == 0) & (a > 1) & (a < bw - 3) & (h > .6), idx + 1, idx)
        return _out(k, idx, _f(a == bw - 1, .35) - _f(a == 0, .35), _f(b == bh - 1, .35) - _f(b == 0, .35))
    return m


def plaster(col='sand4', seed=0, amt=.12):
    k, i = split(col)

    def m(u, v):
        # a few worn patches made of 6 x 3 lozenges
        r = v // 3
        kx = (u + (r % 3) * 2) // 9
        h = h2(kx // 2, r // 2, seed + 11)
        idx = np.where(h < amt, i - 1, i)
        z = np.zeros(u.shape, np.float32)
        return _out(k, idx, z, _f(h2(kx, r, seed) < .1, .12))
    return m


def clap(col='wood3', seed=0, ph=5, bl=26):
    """horizontal boards"""
    k, i = split(col)

    def m(u, v):
        r = v // ph
        b = v % ph
        uu = u + (h2(r, 1, seed) * bl).astype(int)
        h = h2(uu // bl, r, seed)
        idx = np.where(h < .22, i - 1, np.where(h > .86, i + 1, i))
        idx = np.where(b == ph - 1, i - 1, idx)
        idx = np.where((uu % bl == 0), i - 1, idx)
        return _out(k, idx, _f(uu % bl == 0, .2), _f(b == ph - 1, .4) - _f(b == 0, .3))
    return m


def plank(col='wood3', seed=0, pw=6):
    """upright boards"""
    k, i = split(col)

    def m(u, v):
        r = u // pw
        a = u % pw
        h = h2(r, 7, seed)
        idx = np.where(h < .25, i - 1, np.where(h > .82, i + 1, i))
        idx = np.where(a == pw - 1, i - 1, idx)
        knot = (h2(r, v // 9, seed + 3) < .1) & (v % 9 > 5) & (a > 1) & (a < pw - 2)
        idx = np.where(knot, idx - 1, idx)
        return _out(k, idx, _f(a == pw - 1, .35) - _f(a == 0, .35), np.zeros(u.shape, np.float32))
    return m


def logs(col='wood3', seed=0, ph=7):
    k, i = split(col)

    def m(u, v):
        r = v // ph
        b = v % ph
        h = h2((u + r * 11) // 17, r, seed)
        idx = np.where(b == 0, i, np.where(b == ph - 1, i - 2, np.where(b >= ph - 2, i - 1, np.where(b == 1, i + 1, i))))
        idx = np.where((h < .3) & (b == 3), i - 1, idx)
        return _out(k, idx, np.zeros(u.shape, np.float32), (b - (ph - 2) / 2) * .28)
    return m


def corr(col='teal3', seed=0, p=6, rust=None, amt=.1):
    """corrugated steel, ribs up and down"""
    k, i = split(col)

    def m(u, v):
        a = u % p
        idx = np.where(a < 2, i - 1, i)
        idx = np.where(a == 3, i + 1, idx) if p > 6 else idx
        code, tu, tv, g = _out(k, idx, _f(a == 0, .55) - _f(a == 2, .55), np.zeros(u.shape, np.float32), .3)
        if rust:
            rk, ri = split(rust)
            m2 = h2(u // p, (v + (u // p) * 3) // 7, seed) < amt
            code = np.where(m2, _out(rk, np.where(a < 2, ri - 1, ri), tu, tv)[0], code)
        return code, tu, tv, g
    return m


def panel(col='concrete3', seed=0, pw=24, ph=16, amt=.3, gl=0.0, off=0):
    k, i = split(col)

    def m(u, v):
        r = v // ph
        uu = u + (r % 2) * off
        a, b = uu % pw, v % ph
        h = h2(uu // pw, r, seed)
        idx = np.where(h < amt * .5, i - 1, np.where(h > 1 - amt * .4, i + 1, i))
        idx = np.where((a == pw - 1) | (b == ph - 1), i - 1, idx)
        idx = np.where((b == 0) & (a < pw - 1), np.maximum(idx, i) + (0 if amt == 0 else 1) * (h > .5), idx)
        return _out(k, idx, _f(a == pw - 1, .35) - _f(a == 0, .35), _f(b == ph - 1, .35) - _f(b == 0, .35), gl)
    return m


def tile(col='brick3', seed=0, th=5, tw=6, amt=.24):
    """clay roof tiles in courses, rounded ends"""
    k, i = split(col)

    def m(u, v):
        r = v // th
        b = v % th
        uu = u + (r % 2) * (tw // 2)
        a = uu % tw
        h = h2(uu // tw, r, seed)
        idx = np.where(h < amt * .5, i - 1, np.where(h > 1 - amt * .5, i + 1, i))
        idx = np.where((b == th - 1) | ((b == th - 2) & (a == 0)), i - 1, idx)
        idx = np.where((a == 0) & (b >= 1), i - 1, idx)
        return _out(k, idx, _f(a == tw - 1, .35) - _f(a == 1, .3), _f(b == th - 1, .4) + _f(b == th - 2, .2) - _f(b == 0, .2))
    return m


def slate(col='purple3', seed=0, th=5, tw=9, amt=.3):
    k, i = split(col)

    def m(u, v):
        r = v // th
        b = v % th
        uu = u + (h2(r, 2, seed) * tw).astype(int)
        a = uu % tw
        h = h2(uu // tw, r, seed)
        idx = np.where(h < amt * .5, i - 1, np.where(h > 1 - amt * .4, i + 1, i))
        idx = np.where(b == th - 1, i - 1, idx)
        idx = np.where((a == 0) & (b > 0), i - 1, idx)
        return _out(k, idx, _f(a == 0, .25) - _f(a == 1, .2), _f(b == th - 1, .4) - _f(b == 0, .22), .12)
    return m


def seam(col='ink4', p=8, seed=0, gl=.35):
    """standing seam metal roof"""
    k, i = split(col)

    def m(u, v):
        a = u % p
        idx = np.where(a == 0, i + 1, np.where(a == 1, i - 1, i))
        idx = np.where((h2(u // p, v // 13, seed) < .16) & (a > 1), i - 1, idx)
        return _out(k, idx, _f(a == 1, .5) - _f(a == p - 1, .4), np.zeros(u.shape, np.float32), gl)
    return m


def snow(i=5, seed=0):
    def m(u, v):
        r = v // 4
        kx = (u + (r % 2) * 7) // 14
        h = h2(kx, r, seed)
        a, b = (u + (r % 2) * 7) % 14, v % 4
        idx = np.where((h < .22) & (b < 2) & (a > 2) & (a < 11), i - 1, i)
        idx = np.where((h > .8) & (b < 2) & (a > 1) & (a < 10), i + 1, idx)
        return _out('ice', idx, _f(h < .22, .12) - _f(h > .8, .12), _f((h > .8) & (b == 1), .2), .1)
    return m


def tar(col='ink3', seed=0, amt=.22):
    """flat roof: felt strips and a few patches"""
    k, i = split(col)
    if k == 'ink':  # ink steps are too far apart for a quiet roof
        k, i = 'asphalt', min(5, i + 1)

    def m(u, v):
        r = u // 16
        h = h2(r, v // 22, seed)
        idx = np.where(h < amt, i - 1, np.where(h > 1 - amt * .6, i + 1, i))
        idx = np.where(u % 16 == 15, i - 1, idx)
        return _out(k, idx, _f(u % 16 == 15, .3) - _f(u % 16 == 0, .25), _f(v % 22 == 21, .15))
    return m


def straw(col='sand2', seed=0):
    k, i = split(col)

    def m(u, v):
        r = v // 6
        b = v % 6
        w = h2(u // 2, r, seed)
        edge = b >= 4 + (w > .5)
        idx = np.where(edge, i - 1, np.where(w > .72, i + 1, i))
        idx = np.where((w < .14) & (b > 1), i - 1, idx)
        return _out(k, idx, (h2(u // 2, 5, seed) - .5).astype(np.float32) * .6, _f(edge, .45) - _f(b == 0, .2))
    return m


def hedge(col='leaf3', seed=0):
    k, i = split(col)

    def m(u, v):
        r = v // 4
        kx = (u + (r % 2) * 3) // 6
        a, b = (u + (r % 2) * 3) % 6, v % 4
        h = h2(kx, r, seed)
        idx = np.where(b == 3, i - 1, np.where((h > .6) & (b == 0) & (a > 0) & (a < 4), i + 1, i))
        idx = np.where((h < .25), i - 1, idx)
        return _out(k, idx, (a - 2.5).astype(np.float32) * .16, (b - 1.5).astype(np.float32) * .22)
    return m


def glass(col='navy2', pw=8, ph=8, bar='stone5', seed=0, gl=.8):
    """glazing bars over glass"""
    k, i = split(col)
    bk, bi = split(bar)

    def m(u, v):
        a, b = u % pw, v % ph
        h = h2(u // pw, v // ph, seed)
        idx = np.where(h < .3, i - 1, np.where(h > .75, i + 1, i))
        idx = np.where((a + b == pw - 2) | (a + b == pw - 1), idx + 1, idx)
        code = _out(k, idx, 0, 0)[0]
        barm = (a == 0) | (b == 0)
        code = np.where(barm, C(bar), code).astype(np.int16)
        z = np.zeros(u.shape, np.float32)
        return code, z - _f(a == 0, .2), z - _f(b == 0, .2), np.where(barm, .2, gl).astype(np.float32)
    return m


def stripes(cols, w=6, vert=True, gl=0.0):
    codes = np.array([C(x) for x in cols], np.int16)

    def m(u, v):
        q = (u if vert else v) // w % len(codes)
        z = np.zeros(u.shape, np.float32)
        return codes[q], z, z, z + gl
    return m


# ---------------------------------------------------------------------- fonts
_F5 = {'A': '7C1211127C', 'B': '7F49494936', 'C': '3E41414122', 'D': '7F4141413E', 'E': '7F49494941', 'F': '7F09090901',
       'G': '3E41415172', 'H': '7F0808087F', 'I': '417F41', 'J': '2040413F01', 'K': '7F08142241', 'L': '7F40404040',
       'M': '7F020C027F', 'N': '7F0408107F', 'O': '3E4141413E', 'P': '7F09090906', 'Q': '3E4151215E', 'R': '7F09192946',
       'S': '4649494931', 'T': '01017F0101', 'U': '3F4040403F', 'V': '1F2040201F', 'W': '3F4038403F', 'X': '6314081463',
       'Y': '0708700807', 'Z': '6151494543', '0': '3E5149453E', '1': '427F40', '2': '4261514946', '3': '2141454B31',
       '4': '1814127F10', '5': '2745454539', '6': '3C4A494930', '7': '0171090503', '8': '3649494936', '9': '064949291E',
       '.': '6060', "'": '0503', '-': '080808', '!': '5F', '&': '3649552250', '$': '242A7F2A12', '+': '08083E0808',
       '*': '2A1C1C2A', '?': '0201510906', ':': '3636', '/': '6010080403', ' ': '0000'}
_F3 = {'A': '757', 'B': '', }
_S3 = ("A.#.#.#####.##.# B##.#.###.#.###. C.###..#..#...## D##.#.##.##.###. E####..##.#..### F####..##.#..#.. G.###..#.##.#.## "
       "H#.##.#####.##.# I###.#..#..#.### J..#..#..##.#.#. K#.##.###.#.##.# L#..#..#..#..### M#.########.##.# N##.#.##.##.##.# "
       "O.#.#.##.##.#.#. P##.#.###.#..#.. Q.#.#.##.#.#...# R##.#.###.#.##.# S.###...#...###. T###.#..#..#..#. U#.##.##.##.#### "
       "V#.##.##.##.#.#. W#.##.#######.## X#.##.#.#.#.##.# Y#.##.#.#..#..#. Z###..#.#.#..### 0####.##.##.#### 1.#.##..#..#.### "
       "2##...#.#.#..### 3##...#.#...###. 4#.##.####..#..# 5####..##...###. 6.###..####.#### 7###..#.#..#..#. 8####.#####.#### "
       "9####.####..###.")
S3 = {t[0]: np.array([[ch == '#' for ch in t[1 + r * 3:4 + r * 3]] for r in range(5)]) for t in _S3.split(' ')}
S3[' '] = np.zeros((5, 1), bool)
S3['.'] = np.array([[0], [0], [0], [0], [1]], bool)


def glyph(ch, font=5, bold=False, sc=1):
    if font == 3:
        g = S3.get(ch, S3['0'])
    else:
        hx = _F5.get(ch, _F5['?'])
        cols = [int(hx[i:i + 2], 16) for i in range(0, len(hx), 2)]
        g = np.array([[(q >> r) & 1 for q in cols] for r in range(7)], bool)
    if bold and ch != ' ':
        g2 = np.zeros((g.shape[0], g.shape[1] + 1), bool)
        g2[:, :-1] |= g
        g2[:, 1:] |= g
        g = g2
    if sc > 1:
        g = np.kron(g, np.ones((sc, sc), bool))
    return g


def textmask(s, font=5, bold=False, sc=1, gap=1, slant=0):
    gs = [glyph(ch, font, bold, sc) for ch in s.upper()]
    w = sum(g.shape[1] for g in gs) + gap * (len(gs) - 1)
    h = gs[0].shape[0]
    out = np.zeros((h, w), bool)
    x = 0
    for g in gs:
        out[:, x:x + g.shape[1]] |= g
        x += g.shape[1] + gap
    if slant:
        e = h // slant + 1
        o2 = np.zeros((h, w + e), bool)
        for r in range(h):
            q = (h - 1 - r) // slant
            o2[r, q:q + w] = out[r]
        out = o2
    return out


def tw(s, font=5, bold=False, sc=1, gap=1):
    return textmask(s, font, bold, sc, gap).shape[1]


# ---------------------------------------------------------------------- faces
UP = (0, 0, 1)
SOUTH = (0, 1, 0)


class Face:
    """A flat piece of building to draw on. Local x right, y down from its top
    left corner. plane: 'w' a south wall, 'f' something level, 'k' keep what is there."""

    def __init__(s, b, x, row, w, h, plane, zt, bx=0, by=0, bz=0):
        s.b, s.x, s.row, s.w, s.h, s.plane, s.zt = b, int(x), int(row), int(w), int(h), plane, zt
        s.bx, s.by, s.bz = bx, by, bz

    def put(s, m, x, y, col=None, glow=None, gloss=0.0, n=None, own=False, e=0, keep=False):
        b = s.b
        m = np.asarray(m, bool)
        H, W = m.shape
        r0, c0 = s.row + int(y), b.X + s.x + int(x)
        a, z = max(0, -r0), max(0, -c0)
        r1, c1 = min(b.fh, r0 + H), min(b.fw, c0 + W)
        if r1 <= r0 + a or c1 <= c0 + z:
            return s
        mm = m[a:r1 - r0, z:c1 - c0]
        sl = (slice(r0 + a, r1), slice(c0 + z, c1))
        code = col
        if code is not None and isinstance(code, np.ndarray):
            code = code[a:r1 - r0, z:c1 - c0]
        elif code is not None:
            code = C(code)
        if e:
            # interior seen through glass: dark blue shapes by day, lit colours at night
            cc = np.broadcast_to(np.asarray(code), mm.shape)
            glow_a = np.clip(TABLE[cc >> 4, cc & 15] * float(e), 0, 255).astype(np.uint8)
            b.gl[sl][mm] = glow_a[mm]
            b.own[sl][mm] = own
            lum = TABLE[cc >> 4, cc & 15].astype(int).sum(-1)
            code = RID['ink'] * 16 + 1 + (lum > 230) + (lum > 520)
            gloss = max(gloss, .6)
            glow = 'done'
        if code is not None:
            tr = b.col[sl] < 0
            b.col[sl][mm] = code if np.isscalar(code) else code[mm]
            if s.plane == 'w':
                zz = np.broadcast_to((s.zt - (y + a + np.arange(mm.shape[0])))[:, None], mm.shape)
                b.z[sl][mm] = zz[mm]
            elif s.plane == 'f':
                b.z[sl][mm] = s.zt
            else:
                q = mm & tr
                b.z[sl][q] = s.zt
            if n is not None:
                b.n[sl][mm] = n
            elif s.plane == 'w':
                b.n[sl][mm] = SOUTH
            elif s.plane == 'f':
                b.n[sl][mm] = UP
            b.gloss[sl][mm] = gloss
            if glow is None and not keep:
                b.gl[sl][mm] = 0
        if glow is not None and not isinstance(glow, str) or isinstance(glow, str) and glow != 'done':
            b.gl[sl][mm] = RGB(glow)
            b.own[sl][mm] = own
        return s

    def r(s, x, y, w, h, col=None, glow=None, **k):
        if w > 0 and h > 0:
            s.put(np.ones((int(h), int(w)), bool), x, y, col, glow, **k)
        return s

    def pts(s, ps, col, glow=None, **k):
        for x, y in ps:
            s.r(x, y, 1, 1, col, glow, **k)
        return s

    def fill(s, mat, x=0, y=0, w=None, h=None, mask=None, uo=0, vo=0, n=None, tu=None, tv=None):
        """lay a material on the face"""
        w = s.w - x if w is None else int(w)
        h = s.h - y if h is None else int(h)
        if w <= 0 or h <= 0:
            return s
        U, V = np.meshgrid(np.arange(w) + x + uo, np.arange(h) + y + vo)
        code, a, b, g = mat(U, V)
        m = np.ones((h, w), bool) if mask is None else np.asarray(mask, bool)
        bn = np.array(n if n is not None else (SOUTH if s.plane == 'w' else UP), np.float32)
        Tu = np.array(tu or (1, 0, 0), np.float32)
        Tv = np.array(tv or ((0, 0, -1) if s.plane == 'w' else (0, 1, 0)), np.float32)
        N = bn + np.asarray(a)[..., None] * Tu + np.asarray(b)[..., None] * Tv
        s.put(m, x, y, code)
        B_ = s.b
        r0, c0 = s.row + int(y), B_.X + s.x + int(x)
        aa, zz = max(0, -r0), max(0, -c0)
        r1, c1 = min(B_.fh, r0 + h), min(B_.fw, c0 + w)
        if r1 > r0 + aa and c1 > c0 + zz:
            sl = (slice(r0 + aa, r1), slice(c0 + zz, c1))
            q = m[aa:r1 - r0, zz:c1 - c0]
            B_.n[sl][q] = N[aa:r1 - r0, zz:c1 - c0][q]
            B_.gloss[sl][q] = np.asarray(g)[aa:r1 - r0, zz:c1 - c0][q]
        return s

    def shade(s, x, y, w, h, d=-1, mask=None):
        """step existing colours along their ramps"""
        b = s.b
        r0, c0 = s.row + int(y), b.X + s.x + int(x)
        r1, c1 = min(b.fh, r0 + int(h)), min(b.fw, c0 + int(w))
        a, z = max(0, r0), max(0, c0)
        if r1 <= a or c1 <= z:
            return s
        q = b.col[a:r1, z:c1]
        ok = q >= 0
        if mask is not None:
            ok &= np.asarray(mask, bool)[a - r0:r1 - r0, z - c0:c1 - c0]
        cc = q[ok]
        q[ok] = (cc >> 4) * 16 + np.clip((cc & 15) + d, 0, LEN[cc >> 4] - 1)
        return s

    def tilt(s, x, y, w, h, n):
        b = s.b
        r0, c0 = s.row + int(y), b.X + s.x + int(x)
        b.n[max(0, r0):r0 + int(h), max(0, c0):c0 + int(w)] = n
        return s

    def art(s, x, y, rows, key, **k):
        """hand-drawn pixels. key: char -> 'col' or ('col', 'glow')"""
        h, w = len(rows), max(len(r) for r in rows)
        g = np.array([list(r.ljust(w)) for r in rows])
        for ch, val in key.items():
            m = g == ch
            if m.any():
                if isinstance(val, tuple):
                    s.put(m, x, y, val[0], val[1], **k)
                else:
                    s.put(m, x, y, val, **k)
        return s

    def text(s, x, y, t, col, glow=None, font=5, bold=False, sc=1, gap=1, slant=0, sh=None, **k):
        m = textmask(t, font, bold, sc, gap, slant)
        if sh:
            s.put(m, x, y + sc, sh)
        s.put(m, x, y, col, glow, **k)
        return m.shape[1]

    def ctext(s, cx, y, t, col, glow=None, **k):
        q = {a: k[a] for a in ('font', 'bold', 'sc', 'gap') if a in k}
        w = tw(t, **q)
        s.text(round(cx - w / 2), y, t, col, glow, **k)
        return w

    def vtext(s, x, y, t, col, glow=None, step=9, **k):
        for i, ch in enumerate(t):
            g = glyph(ch, k.get('font', 5), k.get('bold', False), k.get('sc', 1))
            s.put(g, x - g.shape[1] // 2, y + i * step, col, glow)
        return s

    def ell(s, cx, cy, rx, ry, col, glow=None, hole=0, round_=False, **k):
        """filled ellipse, or a ring when hole > 0 (hole = ring thickness)"""
        x0, y0 = int(np.floor(cx - rx)), int(np.floor(cy - ry))
        W, H = int(np.ceil(2 * rx)) + 1, int(np.ceil(2 * ry)) + 1
        X, Y = np.meshgrid(np.arange(W) + x0 + .5, np.arange(H) + y0 + .5)
        d = ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2
        m = d <= 1
        if hole:
            m &= ((X - cx) / max(.1, rx - hole)) ** 2 + ((Y - cy) / max(.1, ry - hole)) ** 2 > 1
        s.put(m, x0, y0, col, glow, **k)
        return s

    def poly(s, ps, col, glow=None, **k):
        xs = [p[0] for p in ps]
        ys = [p[1] for p in ps]
        x0, y0 = int(np.floor(min(xs))), int(np.floor(min(ys)))
        W, H = int(np.ceil(max(xs))) - x0 + 1, int(np.ceil(max(ys))) - y0 + 1
        X, Y = np.meshgrid(np.arange(W) + x0 + .5, np.arange(H) + y0 + .5)
        m = np.zeros((H, W), bool)
        j = len(ps) - 1
        for i in range(len(ps)):
            xi, yi, xj, yj = xs[i], ys[i], xs[j], ys[j]
            with np.errstate(divide='ignore', invalid='ignore'):
                m ^= ((yi > Y) != (yj > Y)) & (X < (xj - xi) * (Y - yi) / ((yj - yi) or 1e-9) + xi)
            j = i
        if k.pop('mask', False):
            return m, x0, y0
        s.put(m, x0, y0, col, glow, **k)
        return s

    def line(s, x0, y0, x1, y1, col, glow=None, t=1, **k):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n):
            f = i / max(1, n - 1)
            s.r(round(x0 + (x1 - x0) * f), round(y0 + (y1 - y0) * f), t, t, col, glow, **k)
        return s

    def frame(s, x, y, w, h, col, t=1, glow=None, **k):
        s.r(x, y, w, t, col, glow, **k)
        s.r(x, y + h - t, w, t, col, glow, **k)
        s.r(x, y, t, h, col, glow, **k)
        s.r(x + w - t, y, t, h, col, glow, **k)
        return s


# ------------------------------------------------------------------- building
class B:
    def __init__(s, name, w, d, h, reg, mt=72, ms=40, mb=14):
        s.name, s.reg, s.R = name, reg, REGIONS[reg]
        s.W, s.D, s.H = w * 16, d * 16, h
        s.X, s.Y = ms, mt + h
        s.fw, s.fh = s.W + 2 * ms, mt + h + s.D + mb
        q = (s.fh, s.fw)
        s.col = np.full(q, -1, np.int16)
        s.n = np.zeros(q + (3,), np.float32)
        s.n[..., 2] = 1
        s.z = np.zeros(q, np.float32)
        s.gl = np.zeros(q + (3,), np.uint8)
        s.own = np.zeros(q, bool)
        s.gloss = np.zeros(q, np.float32)
        s.lights = []
        s.key, s.g2 = s.R['key'], s.R['glow2']

    # -- pieces ------------------------------------------------------------
    def face(s, x, y, w, z0, h):
        """a south-facing plane to draw on, nothing painted yet"""
        return Face(s, x, s.Y + y - z0 - h, w, h, 'w', z0 + h - 1)

    def level(s, x, y, w, d, z):
        return Face(s, x, s.Y + y - z, w, d, 'f', z, x, y, z)

    def wall(s, x, y, w, z0, h, mat, foot=2, edge=1, uo=0):
        f = s.face(x, y, w, z0, h)
        f.fill(mat, uo=uo)
        if edge:
            f.shade(0, 0, 1, h, -1)
            f.shade(w - 1, 0, 1, h, -1)
        if foot:
            f.shade(0, h - foot, w, foot, -1)
        return f

    def flat(s, x, y, w, d, z, mat, par=3, cop='stone4', rim=2):
        """flat roof, optionally sunk behind a parapet. Returns the deck."""
        if not par:
            f = s.level(x, y, w, d, z)
            f.fill(mat)
            f.shade(0, d - 1, w, 1, 1)
            return f
        dk = s.level(x + rim, y + rim, w - 2 * rim, d - 2 * rim, z - par)
        dk.fill(mat)
        dk.shade(0, 0, 2, dk.h, -1)
        dk.shade(dk.w - 1, 0, 1, dk.h, -1)
        nf = s.face(x + rim, y + rim, w - 2 * rim, z - par, par)
        nf.r(0, 0, nf.w, par, st(cop, -2))
        dk.shade(0, 0, dk.w, 2, -1)
        t = s.level(x, y, w, d, z)
        t.r(0, 0, w, rim, cop, n=(0, -.25, 1))
        t.r(0, 0, rim, d, cop, n=(-.25, 0, 1))
        t.r(w - rim, 0, rim, d, cop, n=(.25, 0, 1))
        t.r(0, d - rim, w, rim, cop, n=(0, .3, 1))
        t.r(0, d - 1, w, 1, st(cop, 1), n=(0, .5, 1))
        t.r(rim, rim - 1, w - 2 * rim, 1, st(cop, -1))
        dk.vis = d - 2 * rim - par
        return dk

    def box(s, x, y, w, d, z0, h, wm, rm=None, par=0, cop='stone4', foot=1, edge=1):
        """returns (south wall, top)"""
        f = s.wall(x, y + d, w, z0, h, wm, foot, edge)
        t = s.flat(x, y, w, d, z0 + h, rm or wm, par, cop)
        return f, t

    def field(s, x, y, w, d, zf, mat, mode='row', ss=8, uv=None, vref=None, zg=None):
        """Any roof given as a height function zf(x, y) over the footprint rectangle
        (nan = nothing there), textured and with true normals."""
        x, y, w = int(x), int(y), int(w)
        xs = np.arange(w) + .5
        ys = (np.arange(int(d * ss)) + .5) / ss
        Xg, Yg = np.meshgrid(xs, ys)
        with np.errstate(all='ignore'):
            Z = zf(Xg, Yg).astype(np.float64)
            e = .5
            zq = zg or zf
            gx = zq(Xg + e, Yg) - zq(Xg - e, Yg)
            gy = zq(Xg, Yg + e) - zq(Xg, Yg - e)
            fx = np.where(Xg > w / 2, -8.0, 8.0)
            fy = np.where(Yg > d / 2, -8.0, 8.0)
            gx = np.clip(np.where(np.isfinite(gx), gx, fx * (abs(Xg - w / 2) > abs(Yg - d / 2))), -8, 8)
            gy = np.clip(np.where(np.isfinite(gy), gy, fy * (abs(Yg - d / 2) >= abs(Xg - w / 2))), -8, 8)
        ok = np.isfinite(Z)
        Rw = np.where(ok, np.floor(Yg - np.where(ok, Z, 0)), 0).astype(int)
        r0, r1 = Rw[ok].min(), Rw[ok].max()
        nr = r1 - r0 + 1
        Yb = np.full((nr, w), -1.0)
        Zb, gxb, gyb = np.zeros((nr, w)), np.zeros((nr, w)), np.zeros((nr, w))
        ci = np.arange(w)
        for j in range(len(ys)):
            c = ci[ok[j]]
            rr = Rw[j, c] - r0
            Yb[rr, c], Zb[rr, c], gxb[rr, c], gyb[rr, c] = ys[j], Z[j, c], gx[j, c], gy[j, c]
        last = np.where(Yb >= 0, np.arange(nr)[:, None], -1).max(0)
        for r in range(1, nr):
            hole = (Yb[r] < 0) & (r < last) & (Yb[r - 1] >= 0)
            for a in (Yb, Zb, gxb, gyb):
                a[r, hole] = a[r - 1, hole]
            Zb[r, hole] -= 1
        m = Yb >= 0
        n = np.stack([-gxb, -gyb, np.ones_like(gxb)], -1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        U, V = np.meshgrid(ci, np.arange(nr))
        X_ = U + .5
        ln = np.sqrt(1 + gyb ** 2)
        Tu = np.stack([np.ones_like(gxb), 0 * gxb, gxb], -1) / np.sqrt(1 + gxb ** 2)[..., None]
        Tv = np.stack([0 * gxb, np.ones_like(gxb), gyb], -1) / ln[..., None]
        if uv:
            U, V = uv(X_, Yb, Zb)
            U, V = np.floor(U).astype(int), np.floor(V).astype(int)
        elif mode == 'row':
            V = V + r0 - (vref if vref is not None else r0)
        elif mode == 'col':
            sg = np.where(X_ < w / 2, -1.0, 1.0)
            U = np.floor(Yb).astype(int)
            V = np.floor(abs(X_ - w / 2)).astype(int)
            Tv = np.stack([sg, 0 * sg, gxb * sg], -1) / np.sqrt(1 + gxb ** 2)[..., None]
            Tu = np.zeros_like(Tv)
            Tu[..., 1] = 1
        code, a, b, g = mat(U, V)
        N = n + (np.zeros_like(gxb) + a)[..., None] * Tu + (np.zeros_like(gxb) + b)[..., None] * Tv
        row = s.Y + y + r0
        f = Face(s, x, row, w, nr, 'k', 0, x, y, 0)
        f.put(m, 0, 0, code)
        ra, ca = max(0, row), max(0, s.X + x)
        rb, cb = min(s.fh, row + nr), min(s.fw, s.X + x + w)
        sl = (slice(ra, rb), slice(ca, cb))
        q = (slice(ra - row, rb - row), slice(ca - s.X - x, cb - s.X - x))
        mm = m[q]
        s.n[sl][mm] = N[q][mm]
        s.z[sl][mm] = Zb[q][mm]
        s.gloss[sl][mm] = np.broadcast_to(g, m.shape)[q][mm]
        f.m = m
        return f

    def gable_ew(s, x, y, w, d, ze, zr, mat, over=3, side=2, cap=None, eave=None, ns=1.0, hip=0):
        """pitched roof, ridge running east-west; ze eaves, zr ridge height. ns: share of depth north of the ridge*2"""
        dn = d / 2 * ns
        ds = d - dn
        k1, k2 = (zr - ze) / dn, (zr - ze) / ds
        x0, w0 = x - side, w + 2 * side

        def zf(X, Y):
            Y = Y - 0.0
            z = np.where(Y < dn, zr - (dn - Y) * k1, zr - (Y - dn) * k2)
            if hip:
                z = np.minimum(z, ze + np.minimum(X, w0 - X) * hip)
            return z
        rid = int(np.floor(dn - zr))
        f = s.field(x0, y, w0, d + over, zf, mat, vref=rid)
        f.ridge = rid - int(np.floor(min(-zr + dn, 0 - ze)))
        ry = s.Y + y + rid - f.row
        f.ridge = ry
        f.zat = lambda X, Y: np.where(Y - y < dn, 999, zf(X - x0, Y - y))
        if not hip:
            if cap:
                f.r(0, ry - 1, w0, 3, cap, n=(0, .1, 1))
                f.r(0, ry - 1, w0, 1, st(cap, 1), n=(0, -.6, .8))
                f.r(0, ry + 1, w0, 1, st(cap, -1), n=(0, .6, .8))
                for i in range(5, w0, 8):
                    f.r(i, ry - 1, 1, 3, st(cap, -1), n=(0, .1, 1))
            f.shade(0, ry + 2, 1, f.h, -1)
            f.shade(w0 - 1, ry + 2, 1, f.h, -1)
        if eave:
            f.r(0, f.h - 2, w0, 2, eave, n=(0, .8, .5))
            f.r(0, f.h - 1, w0, 1, st(eave, -1), n=(0, .9, .1))
        return f

    def under(s, x, y, w, z, n=3):
        """soft dark band on the wall under an eave whose underside is at z"""
        s.face(x, y, w, z - n, n).shade(0, 0, w, n, -1)

    def gable_wall(s, x, y, w, z0, ze, zr, mat, foot=2):
        """south wall that ends in a gable point"""
        h = zr - z0
        f = s.face(x, y, w, z0, h)
        cx = np.abs(np.arange(w) + .5 - w / 2) / (w / 2)
        top = (zr - (zr - ze) * cx - z0)
        m = (h - np.arange(h) - .5)[:, None] < top[None]
        f.fill(mat, mask=m)
        f.shade(0, h - foot, w, foot, -1)
        f.shade(0, zr - ze, 1, h, -1)
        f.shade(w - 1, zr - ze, 1, h, -1)
        # shadow line under the slope
        m2 = m & ((h - np.arange(h) - .5)[:, None] > top[None] - 3)
        f.shade(0, 0, w, h, -1, m2)
        return f

    def dormer(s, roof, cx, y, w, z0, h, rise, wm, rm, barge='sand5', side=2):
        """small gabled window house on a pitched roof; returns its south wall (w wide, h + rise high).
        y: where its front stands"""
        x = int(cx - w / 2)
        f = s.gable_wall(x, y, w, z0, z0 + h, z0 + h + rise, wm, foot=1)
        s.gable_ns(x, 0, w, y, z0 + h, z0 + h + rise, rm, over=2, side=side, barge=barge, bt=2, on=roof.zat)
        return f

    def gable_ns(s, x, y, w, d, ze, zr, mat, over=3, side=3, cap=None, barge=None, bt=3, on=None):
        """pitched roof, ridge running north-south; the gable looks south"""
        k = (zr - ze) / (w / 2)
        x0, w0 = x - side, w + 2 * side

        def zf(X, Y):
            z = zr - np.abs(X - w0 / 2) * k
            if on is not None:
                z = np.where(z >= on(X + x0, Y + y) - .2, z, np.nan)
            return z

        def flatn(X, Y):
            return zr - np.abs(X - w0 / 2) * k
        f = s.field(x0, y, w0, d + over, zf, mat, mode='col', ss=2, zg=flatn)
        f.zat = lambda X, Y: flatn(X - x0, Y - y)
        if cap:
            c0 = w0 // 2
            zz = int(round(zr))
            t = s.level(c0 + x0 - 2, y, 4, d + over, zz)
            t.r(0, 0, 4, t.h, cap, n=(0, 0, 1))
            t.r(0, 0, 1, t.h, st(cap, -1), n=(-.6, 0, .8))
            t.r(3, 0, 1, t.h, st(cap, -1), n=(.6, 0, .8))
            for i in range(3, t.h, 7):
                t.r(1, i, 2, 1, st(cap, -1))
        if barge:
            m = f.m
            H = f.h
            last = np.where(m, np.arange(H)[:, None], -1).max(0)
            R = np.arange(H)[:, None]
            e = m & (R > last[None] - bt)
            f.put(e, 0, 0, barge, n=(0, 1, .25))
            f.put(m & (R == last[None] - bt + 1), 0, 0, st(barge, 1), n=(0, .4, .9))
            f.put(m & (R == last[None]), 0, 0, st(barge, -1), n=(0, 1, -.2))
        return f

    def hip(s, x, y, w, d, ze, zr, mat, over=2, slope=None, cap=None):
        """four-sided roof, to a point or a short ridge"""
        x0, w0, d0 = x - over, w + 2 * over, d + 2 * over
        m = min(w0, d0) / 2
        k = (zr - ze) / m

        def zf(X, Y):
            q = np.minimum(np.minimum(X, w0 - X), np.minimum(Y, d0 - Y))
            return np.where(q >= 0, ze + np.minimum(q, m) * k, np.nan)

        def uv(X, Y, Z):
            ex = np.minimum(X, w0 - X)
            ey = np.minimum(Y, d0 - Y)
            side = ex < ey
            return np.where(side, Y, X), np.where(side, ex, ey) * 1.3
        f = s.field(x0, y - over, w0, d0, zf, mat, uv=uv, ss=6)
        cap = cap or None
        if cap:
            # hips: a lighter line where two slopes meet
            for i in range(int(m)):
                z = ze + i * k
                for (px, py) in ((i, d0 - 1 - i), (w0 - 1 - i, d0 - 1 - i)):
                    row = s.Y + y - over + py - int(z) - f.row
                    f.r(px, row, 1, 2 + (k > .8), cap)
        return f

    def barrel(s, x, y, w, d, ze, zr, mat, axis='ew', over=2):
        """half-round roof. axis: which way the ridge runs"""
        if axis == 'ew':
            d2 = d / 2

            def zf(X, Y):
                q = np.clip(1 - ((Y - d2) / d2) ** 2, 0, 1)
                return ze + (zr - ze) * np.sqrt(q)

            def uv(X, Y, Z):
                return X, np.arcsin(np.clip((Y - d2) / d2, -1, 1)) * d2 * 1.2 + 200
            return s.field(x, y, w, d, zf, mat, uv=uv, ss=12)
        w2 = w / 2

        def zg(X, Y):
            q = np.clip(1 - ((X - w2) / w2) ** 2, 0, 1)
            return ze + (zr - ze) * np.sqrt(q)

        def uv2(X, Y, Z):
            return Y, np.arcsin(np.clip((X - w2) / w2, -1, 1)) * w2 * 1.1 + 200
        return s.field(x, y, w, d + over, zg, mat, uv=uv2, ss=2)

    def dome(s, cx, cy, r, z0, h, mat, rib=0):
        x, y = int(cx - r), int(cy - r)

        def zf(X, Y):
            q = 1 - ((X + x - cx) / r) ** 2 - ((Y + y - cy) / r) ** 2
            return np.where(q >= 0, z0 + h * np.sqrt(np.maximum(q, 0)), np.nan)

        def uv(X, Y, Z):
            a = np.arctan2(X + x - cx, Y + y - cy)
            rr = np.hypot(X + x - cx, Y + y - cy) / r
            return a * (rib or r) + 1000, np.arcsin(np.clip(rr, 0, 1)) * r
        return s.field(x, y, int(2 * r), int(2 * r), zf, mat, uv=uv, ss=12)

    def cone(s, cx, cy, r, z0, h, mat):
        x, y = int(cx - r), int(cy - r)

        def zf(X, Y):
            q = np.hypot(X + x - cx, Y + y - cy) / r
            return np.where(q <= 1, z0 + h * (1 - q), np.nan)

        def uv(X, Y, Z):
            a = np.arctan2(X + x - cx, Y + y - cy)
            return a * r + 1000, np.hypot(X + x - cx, Y + y - cy) * np.sqrt(1 + (h / r) ** 2)
        return s.field(x, y, int(2 * r), int(2 * r), zf, mat, uv=uv, ss=10)

    def cyl(s, cx, cy, r, z0, h, mat, top=None, foot=1, rim=None):
        """upright drum. Returns a face on its front, centred on cx, 2r wide"""
        W = int(2 * r)
        x0 = int(cx - r)
        dx = (np.arange(W) + .5 + x0 - cx) / r
        yy = np.sqrt(np.maximum(0, 1 - dx ** 2)) * r
        off = np.floor(yy).astype(int)
        H = h + int(np.ceil(r)) + 1
        R = np.arange(H)[:, None]
        m = (R >= off[None]) & (R < off[None] + h)
        U = np.broadcast_to((np.arcsin(np.clip(dx, -1, 1)) * r * 1.0 + 100).astype(int)[None], m.shape)
        V = R - off[None]
        code, a, b, g = mat(U, np.maximum(0, V))
        f = Face(s, x0, s.Y + int(cy) - z0 - h, W, H, 'k', 0)
        f.put(m, 0, 0, code)
        n = np.zeros(m.shape + (3,), np.float32)
        n[..., 0] = dx[None] + a
        n[..., 1] = np.sqrt(np.maximum(0, 1 - dx ** 2))[None]
        n[..., 2] = -(np.zeros(m.shape) + b)
        row, c0 = f.row, s.X + x0
        sl = (slice(row, row + H), slice(c0, c0 + W))
        s.n[sl][m] = n[m]
        s.z[sl][m] = np.broadcast_to(z0 + h - 1 - V, m.shape)[m]
        s.gloss[sl][m] = np.broadcast_to(g, m.shape)[m]
        if foot:
            f.shade(0, 0, W, H, -1, m & (V >= h - foot))
        f.shade(0, 0, 1, H, -1)
        f.shade(W - 1, 0, 1, H, -1)
        if top is not None:
            t = s.level(x0, int(cy) - int(r), W, W, z0 + h)
            X, Y = np.meshgrid(np.arange(W) + .5 + x0 - cx, np.arange(W) + .5 - int(r))
            mm = np.hypot(X, Y) <= r
            t.fill(top, mask=mm)
            if rim:
                t.put(mm & (np.hypot(X, Y) > r - 2), 0, 0, rim)
        return Face(s, x0, s.Y + int(cy) + int(r) - z0 - h, W, h, 'w', z0 + h - 1)

    def saw(s, x, y, w, d, ze, zr, n, mat, bar='ink4', pw=10, ramp='gold', lit='wawd.wa', cap='ink5', hi=3):
        """north-light roof: slopes running back, upright glass facing the street"""
        t = d / n
        for i in range(n):
            y0, y1 = int(round(y + i * t)), int(round(y + (i + 1) * t))
            k = (zr - ze) / (y1 - y0)
            s.field(x, y0, w, y1 - y0, lambda X, Y: ze + Y * k, mat, ss=2)
            g = s.face(x, y1, w, ze, zr - ze)
            g.r(0, 0, w, g.h, bar)
            j = 0
            for q in range(2, w - pw + 2, pw):
                c_ = lit[(j + i * 3) % len(lit)]
                ww = min(pw - 1, w - 2 - q)
                g.r(q, 3, ww, g.h - 5, 'navy2', {'w': f'{ramp}{hi}', 'a': f'{ramp}{hi - 1}', 'd': f'{ramp}{hi - 2}'}.get(c_), gloss=.8)
                g.r(q, 3 + (g.h - 5) // 2, ww, 1, bar)
                for m in range(min(5, g.h - 6)):
                    g.shade(q + 5 - m, 3 + m, 1, 1, 1)
                j += 1
            g.r(0, 0, w, 2, cap, n=(0, .5, .8))
            g.r(0, g.h - 2, w, 1, st(cap, -1), n=(0, .6, .7))

    def taper(s, cx, cy, r0, r1, z0, h, matf):
        """a round tower that narrows; matf(u, v from top, dx -1..1) -> code"""
        W = int(2 * max(r0, r1)) + 2
        x0 = int(cx - W / 2)
        xs = np.arange(W) + .5 + x0 - cx
        for i in range(h * 2):
            z = i / 2
            r = r0 + (r1 - r0) * z / h
            ok = np.abs(xs) < r
            dx = xs[ok] / r
            yy = cy + np.sqrt(1 - dx ** 2) * r
            row = np.floor(s.Y + yy - z0 - z - 1).astype(int)
            col = np.nonzero(ok)[0] + s.X + x0
            v = int(h - 1 - z)
            s.col[row, col] = matf((np.arcsin(dx) * r + 100).astype(int), np.full(dx.shape, v), dx)
            s.n[row, col] = np.stack([dx, np.sqrt(1 - dx ** 2), 0 * dx], -1)
            s.z[row, col] = z0 + z
            s.gl[row, col] = 0
            s.gloss[row, col] = 0

    def rbox(s, x, y, w, d, z0, h, r, mat, top=None, rim=None, foot=1, rl=True, rr=True):
        """box with rounded street corners. Returns its front face; face.band(y, h, col, glow) runs a stripe round it"""
        xs = np.arange(w) + .5
        q = np.zeros(w)
        if rl:
            q = np.where(xs < r, (r - xs) / r, q)
        if rr:
            q = np.where(xs > w - r, (xs - (w - r)) / r, q)
        back = np.floor(r - np.sqrt(np.maximum(0, 1 - q ** 2)) * r).astype(int)
        sg = np.where(xs < w / 2, -1, 1)
        nx, ny = q * sg, np.sqrt(np.maximum(.02, 1 - q ** 2))
        bk = int(back.max())
        f = Face(s, x, s.Y + y + d - z0 - h, w, h, 'w', z0 + h - 1)
        g = Face(s, x, f.row - bk, w, h + bk, 'k', 0)
        R = np.arange(h + bk)[:, None]
        V = R - (bk - back)[None]
        m = (V >= 0) & (V < h)
        U = np.broadcast_to(np.arange(w)[None], m.shape)
        code, a, b_, gl = mat(U, np.clip(V, 0, h - 1))
        if top is not None:
            t = s.level(x, y, w, d, z0 + h)
            tm = np.arange(d)[:, None] < (d - back)[None]
            t.fill(top, mask=tm)
            if rim:
                e = tm & ~(np.pad(tm, 1)[2:, 1:-1] & np.pad(tm, 2)[4:, 2:-2])
                e[:2] = tm[:2]
                e[:, :2] |= tm[:, :2]
                e[:, -2:] |= tm[:, -2:]
                e |= tm & (np.arange(d)[:, None] >= (d - back - 2)[None])
                t.put(e, 0, 0, rim)
        else:
            t = None

        def paint(mask, yy, col, glow=None, gloss=0.0, own=False, nz=0.0):
            H = mask.shape[0]
            g.put(mask, 0, yy, col, glow, own=own, gloss=gloss, n=(0, 1, 0))
            r0, c0 = g.row + yy, s.X + x
            sl = (slice(r0, r0 + H), slice(c0, c0 + w))
            N = np.stack([np.broadcast_to(nx, mask.shape), np.broadcast_to(ny, mask.shape), np.full(mask.shape, nz)], -1)
            s.n[sl][mask] = N[mask]
            s.z[sl][mask] = (z0 + h - 1 - (V[yy:yy + H]))[mask]
        paint(m, 0, code)
        N = s.n[g.row:g.row + h + bk, s.X + x:s.X + x + w]
        N[m] += (np.stack([np.zeros(m.shape) + a, np.zeros(m.shape), -(np.zeros(m.shape) + b_)], -1))[m]
        s.gloss[g.row:g.row + h + bk, s.X + x:s.X + x + w][m] = np.broadcast_to(gl, m.shape)[m]
        if foot:
            g.shade(0, 0, w, h + bk, -1, m & (V >= h - 2))

        def band(yy, hh, col, glow=None, x0=0, x1=None, gloss=0.0, own=False, nz=0.0):
            mm = (V >= yy) & (V < yy + hh)
            c_ = np.arange(w)[None]
            mm = mm & (c_ >= x0) & (c_ < (w if x1 is None else x1))
            paint(mm, 0, col, glow, gloss, own, nz)
        f.band, f.back, f.top = band, back, t
        return f

    def light(s, x, z, col='key', rad=70, inten=1.0, own=False):
        rgb = s.key if col == 'key' else s.g2 if col == 'g2' else RGB(col)
        s.lights.append([round(float(x), 1), round(float(z), 1)] + [round(v / 255, 3) for v in rgb] + [rad, inten, not own])

    # -- finish --------------------------------------------------------------
    def outline(s):
        a = s.col >= 0
        p = np.pad(a, 1)
        inner = p[:-2, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:] & p[2:, 1:-1]
        e = a & ~inner & (s.gl.max(-1) == 0)
        # feet on the ground stay soft
        foot = e & (s.z < 3) & ~p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        e &= ~foot
        q = s.col[e]
        s.col[e] = (q >> 4) * 16 + np.where((q & 15) > 4, 1, 0)

    def sprite(s):
        s.outline()
        a = s.col >= 0
        rows = np.nonzero(a.any(1))[0]
        cols = np.nonzero(a.any(0))[0]
        base = s.Y + s.D
        r0, r1 = rows[0], max(rows[-1] + 1, base + 1)
        c0, c1 = min(cols[0], s.X), max(cols[-1] + 1, s.X + s.W)
        sp = Sprite(c1 - c0, r1 - r0, s.X - c0, base - r0)
        sl = (slice(r0, r1), slice(c0, c1))
        q = np.maximum(s.col[sl], 0)
        sp.color[..., :3] = TABLE[q >> 4, q & 15]
        sp.color[..., 3] = np.where(a[sl], 255, 0)
        sp.normal[...] = np.where(a[sl][..., None], s.n[sl], (0, 0, 1))
        sp.z[...] = np.clip(np.where(a[sl], s.z[sl], 0), 0, 255)
        sp.glow[...] = np.where(a[sl][..., None], s.gl[sl], 0)
        sp.mains[...] = ~s.own[sl]
        sp.gloss[...] = np.where(a[sl], s.gloss[sl], 0)
        return sp

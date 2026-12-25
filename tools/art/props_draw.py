"""Brushes for the ground and the props.

A Can is a drawing surface that remembers, for every pixel, which ramp it came
from and which step of it, so shading a shape is just moving along its ramp.
Coordinates are art pixels with (0, 0) at the point that stands on the ground;
y grows down the screen, so things that stand up have negative y.
"""
import numpy as np
from PIL import Image, ImageDraw

from atlas import Sprite
from palette import P

NAMES = list(P)
RID = {n: i for i, n in enumerate(NAMES)}
RLEN = np.array([len(P[n]) for n in NAMES])
LUT = np.zeros((len(NAMES), 10, 3), np.uint8)
for _i, _n in enumerate(NAMES):
    for _j in range(10):
        LUT[_i, _j] = P[_n][min(_j, len(P[_n]) - 1)]

UP = (0, 0, 1)
SOUTH = (0, 1, 0)


def norm(n):
    n = np.asarray(n, np.float32)
    return n / np.maximum(1e-6, np.linalg.norm(n, axis=-1, keepdims=True))


class Can:
    def __init__(s, w=180, h=200, ox=90, oy=165, wrap=False):
        s.w, s.h, s.ox, s.oy, s.wrap = w, h, ox, oy, wrap
        s.r = np.full((h, w), -1, np.int16)
        s.i = np.zeros((h, w), np.int16)
        s.n = np.zeros((h, w, 3), np.float32)
        s.n[..., 2] = 1
        s.z = np.zeros((h, w), np.float32)
        s.glow = np.zeros((h, w, 3), np.uint8)
        s.mains = np.ones((h, w), bool)
        s.gloss = np.zeros((h, w), np.float32)
        yy, xx = np.mgrid[0:h, 0:w]
        s.X, s.Y = xx - ox, yy - oy
        s.cx, s.cy = s.X + 0.5, s.Y + 0.5

    # masks -----------------------------------------------------------------
    @property
    def on(s):
        return s.r >= 0

    def rect(s, x, y, w, h):
        if s.wrap:
            return ((s.X - x) % s.w < w) & ((s.Y - y) % s.h < h)
        return (s.X >= x) & (s.X < x + w) & (s.Y >= y) & (s.Y < y + h)

    def ell(s, cx, cy, rx, ry=None):
        ry = rx if ry is None else ry
        dx, dy = s.cx - cx, s.cy - cy
        if s.wrap:
            dx = (dx + s.w / 2) % s.w - s.w / 2
            dy = (dy + s.h / 2) % s.h - s.h / 2
        return (dx / max(rx, .1)) ** 2 + (dy / max(ry, .1)) ** 2 <= 1

    def rrect(s, x, y, w, h, r=2):
        """A rectangle with its corners cut round."""
        dx = np.maximum(np.maximum(x + r - s.cx, s.cx - (x + w - r)), 0)
        dy = np.maximum(np.maximum(y + r - s.cy, s.cy - (y + h - r)), 0)
        return (dx * dx + dy * dy <= r * r + .1) & s.rect(x, y, w, h)

    def poly(s, pts):
        im = Image.new('1', (s.w, s.h))
        ImageDraw.Draw(im).polygon([(round(x + s.ox), round(y + s.oy)) for x, y in pts], fill=1, outline=1)
        return np.array(im)

    def line(s, pts, width=1):
        """A stroke of whole pixels; when the surface wraps, so does the line."""
        im = Image.new('1', (s.w * 3, s.h * 3) if s.wrap else (s.w, s.h))
        ox, oy = (s.ox + s.w, s.oy + s.h) if s.wrap else (s.ox, s.oy)
        d = ImageDraw.Draw(im)
        p = [(round(x + ox), round(y + oy)) for x, y in pts]
        d.line(p, fill=1, width=int(width))
        a = np.array(im)
        if s.wrap:
            a = a.reshape(3, s.h, 3, s.w).any(axis=(0, 2))
        return a

    def curve(s, fn, t0=0, t1=1, width=1, steps=24):
        return s.line([fn(t0 + (t1 - t0) * k / steps) for k in range(steps + 1)], width)

    # paint -----------------------------------------------------------------
    def put(s, m, ramp, i, n=None, z=None, gloss=None, glow=None, mains=True):
        """n: a vector, an array, or None to keep. z: number, array, or ('up', base) for things that stand up."""
        s.r[m] = RID[ramp]
        s.i[m] = i[m] if isinstance(i, np.ndarray) else i
        if n is not None:
            n = np.asarray(n, np.float32)
            s.n[m] = n[m] if n.ndim == 3 else n
        if z is not None:
            if isinstance(z, tuple):
                z = z[1] - 1 - s.Y + (z[2] if len(z) > 2 else 0)
            s.z[m] = z[m] if isinstance(z, np.ndarray) else z
        s.gloss[m] = 0 if gloss is None else gloss
        if glow is not None:
            s.glow[m] = glow
            s.mains[m] = mains
        else:
            s.glow[m] = 0
            s.mains[m] = True
        return m

    def shade(s, m, k):
        """Move along the ramp; never falls off either end."""
        m = m & s.on
        s.i[m] = np.clip(s.i[m] + k, 0, RLEN[s.r[m]] - 1)

    def tint(s, m, ramp, i=None):
        m = m & s.on
        s.r[m] = RID[ramp]
        if i is not None:
            s.i[m] = i

    def tilt(s, m, x=0., y=0.):
        """Lean the surface a little: how relief is made."""
        s.n[m] = norm(s.n[m] + np.array([x, y, 0], np.float32))

    def light(s, m, rgb, mains=True):
        s.glow[m] = rgb
        s.mains[m] = mains

    def squat(s, y, k):
        """Take k rows out of a post, from row y down, and let everything above them sink."""
        top = y + s.oy
        for name in ('r', 'i', 'n', 'z', 'glow', 'mains', 'gloss'):
            m = getattr(s, name)
            m[k:top + k] = m[:top].copy()
        s.r[:k] = -1
        s.z[:top + k] -= k

    # solid shapes ------------------------------------------------------------
    def box(s, x, base, w, h, d, ramp, top=4, face=3, z0=0, gloss=None, edge=True, topramp=None):
        """A block: roof (w x d) with its south face (w x h) under it. base = first row below the face."""
        t = s.rect(x, base - h - d, w, d)
        f = s.rect(x, base - h, w, h)
        s.put(t, topramp or ramp, top, UP, z0 + h, gloss)
        s.put(f, ramp, face, SOUTH, ('up', base, z0), gloss)
        if edge and d:
            m = s.rect(x, base - h - 1, w, 1)
            s.shade(m, 1)
            s.tilt(m, 0, .35)
            s.shade(s.rect(x, base - h, w, 1), 0)
        if h > 4:
            s.shade(s.rect(x, base - 1, w, 1), -1)
        return t, f

    def cyl(s, cx, base, r, h, ramp, i=3, top=None, sq=.55, z0=0, gloss=None, r2=None, sheen=True):
        """Upright round thing. sq squashes its lid; r2 is the radius at the top if it tapers."""
        r2 = r if r2 is None else r2
        t = np.clip((base - s.cy) / max(h, 1), 0, 1)
        rr = r + (r2 - r) * t
        u = (s.cx - cx) / np.maximum(rr, .5)
        drop = np.sqrt(np.clip(1 - u * u, 0, 1)) * r * sq
        body = (np.abs(u) < 1) & (s.cy >= base - h) & (s.cy < base - r * sq + drop)
        n = np.stack([u, np.sqrt(np.clip(1 - u * u, 0, 1)), np.full_like(u, .08)], -1)
        s.put(body, ramp, i, norm(n), np.maximum(0, base - s.cy) + z0, gloss)
        if r >= 2.5:
            s.shade(body & (np.abs(u) > .72), -1)
            if sheen:
                s.shade(body & (np.abs(u + .3) < .5 / max(r * .5, 1)), 1)
        if top is not None:
            lid = s.ell(cx, base - h, r2, max(r2 * sq, .6))
            s.put(lid, ramp, top, UP, h + z0, gloss)
            return body, lid
        return body, body

    def ball(s, cx, cy, r, ramp, i=3, ry=None, base=0, gloss=None, hi=True, lo=True, m=None):
        ry = r if ry is None else ry
        m = s.ell(cx, cy, r, ry) if m is None else m
        n = s.round_n(cx, cy, r, ry)
        s.put(m, ramp, i, n, np.maximum(0, base - s.cy), gloss)
        v = (s.cy - cy) / ry
        u = (s.cx - cx) / r
        if lo:
            s.shade(m & (v * .9 + u * u * .35 > .62), -1)
        if hi:
            s.shade(m & (((u + .22) / .5) ** 2 + ((v + .48) / .3) ** 2 < 1), 1)
        return m

    def round_n(s, cx, cy, rx, ry):
        """Which way a ball faces at each pixel, seen from above at 45 degrees."""
        u = (s.cx - cx) / rx
        v = (s.cy - cy) / ry
        q = u * u + v * v
        k = 1 / np.sqrt(np.maximum(q, 1))
        u, v = u * k, v * k
        w = np.sqrt(np.clip(1 - u * u - v * v, 0, 1))
        return norm(np.stack([u, (v + w) * .7071, np.maximum(.06, (w - v) * .7071)], -1))

    # leaves ------------------------------------------------------------------
    def leaves(s, blobs, ramp, i=3, base=0, seed=1, crown=None, bump=.13, marks=1., accent=None):
        """Chunky foliage. blobs: (cx, cy, r) from back to front. Every clump gets a scalloped rim, a
        dark underside where it covers the one behind, and a few leaf-shaped marks; its normals mix
        the clump's own roundness with that of the whole crown, so a lamp lights one side of the tree."""
        rng = np.random.default_rng(seed)
        if crown is None:
            x0 = min(b[0] - b[2] for b in blobs)
            x1 = max(b[0] + b[2] for b in blobs)
            y0 = min(b[1] - b[2] for b in blobs)
            y1 = max(b[1] + b[2] for b in blobs)
            crown = ((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2)
        cn = s.round_n(*crown)
        for cx, cy, r in blobs:
            dx, dy = s.cx - cx, s.cy - cy
            a = np.arctan2(dy, dx)
            k = max(5, round(r * .9))
            lob = 1 + bump * np.abs(np.cos(a * k / 2 + rng.uniform(0, 6))) - bump * .6
            d = np.hypot(dx, dy) / (r * lob)
            under = (np.hypot(dx, dy - 1.6) / (r * lob) <= 1.0) & (d > 1)
            s.shade(under & s.on, -1)
            m = d <= 1
            n = norm(s.round_n(cx, cy, r, r) * .6 + cn * .7)
            s.put(m, ramp, i, n, np.maximum(0, base - s.cy), .04)
            v = dy / r
            u = dx / r
            s.shade(m & (v > .42 + .25 * np.abs(u) * 0) & (d > .55), -1)
            s.shade(m & (v < -.2) & (d > .5) & (d < .92), 1)
            q = int(r * r * .10 * marks)
            for _ in range(q):
                t, rr = rng.uniform(0, 6.283), r * np.sqrt(rng.uniform(0, .7))
                px, py = round(cx + np.cos(t) * rr), round(cy + np.sin(t) * rr)
                up = py < cy + r * .05
                shape = LEAF[rng.integers(len(LEAF))]
                mm = np.zeros_like(m)
                for ax, ay in shape:
                    yy, xx = py + ay + s.oy, px + ax + s.ox
                    if 0 <= yy < s.h and 0 <= xx < s.w:
                        mm[yy, xx] = True
                mm &= m
                if accent and rng.random() < .3 and up:
                    s.tint(mm, *accent)
                else:
                    s.i[mm] = np.clip(i + (1 if up else -1), 1, 6)
                s.tilt(mm, 0, -.2 if up else .25)

    # finishing ---------------------------------------------------------------
    def outline(s, i=0, skip=None):
        """Wrap the silhouette in the darkest step of whatever colour it touches."""
        on = s.on if skip is None else s.on & ~skip
        full = s.on
        for dy, dx in ((0, 1), (0, -1), (-1, 0), (1, 0)):
            src = np.roll(on, (dy, dx), (0, 1))
            m = src & ~full & ~s.on
            if not m.any():
                continue
            for a in (s.r, s.n, s.z):
                a[m] = np.roll(a, (dy, dx), (0, 1))[m]
            s.i[m] = i
            s.gloss[m] = 0

    def seam(s, m, k=-1):
        """Darken the pixels of a mask that touch its own rim."""
        inner = m.copy()
        for dy, dx in ((0, 1), (0, -1), (-1, 0), (1, 0)):
            inner &= np.roll(m, (dy, dx), (0, 1))
        s.shade(m & ~inner, k)

    def text(s, x, y, str_, ramp, i, n=None, glow=None, mains=True, font=None, gap=1, scale=1):
        """Pixel letters; keeps the surface's own height. Returns the width written."""
        font = font or FONT3
        x0 = x
        m = np.zeros((s.h, s.w), bool)
        for ch in str_:
            g = font.get(ch, font.get(' '))
            for yy, row in enumerate(g):
                for xx, b in enumerate(row):
                    if b == '#':
                        m |= s.rect(x + xx * scale, y + yy * scale, scale, scale)
            x += (len(g[0]) + gap) * scale
        z = s.z.copy()
        nn = s.n.copy()
        gl = s.gloss.copy()
        s.put(m, ramp, i, n if n is not None else nn, z, None, glow, mains)
        s.gloss[m] = gl[m]
        return x - x0 - gap * scale

    def color(s):
        out = np.zeros((s.h, s.w, 4), np.uint8)
        m = s.on
        out[m, :3] = LUT[s.r[m], s.i[m]]
        out[m, 3] = 255
        return out

    def sprite(s, x0=None, x1=None, y0=None, y1=None):
        """Trim to what was drawn (or to fixed columns, for pieces that join up)."""
        ys, xs = np.nonzero(s.on)
        a = xs.min() if x0 is None else x0 + s.ox
        b = xs.max() + 1 if x1 is None else x1 + s.ox
        c = ys.min() if y0 is None else y0 + s.oy
        d = ys.max() + 1 if y1 is None else y1 + s.oy
        out = Sprite(b - a, d - c, s.ox - a, s.oy - c)
        k = np.s_[c:d, a:b]
        out.color = s.color()[k]
        out.normal = s.n[k].copy()
        out.z = np.clip(s.z[k], 0, 255)
        out.glow = s.glow[k].copy()
        out.mains = s.mains[k].copy()
        out.gloss = s.gloss[k].copy()
        return out


LEAF = [
    [(0, 0), (1, 0), (0, 1)],
    [(0, 0), (1, 0), (1, 1)],
    [(0, 0), (1, 0), (2, 0), (1, 1)],
    [(0, 0), (1, 0), (2, 1), (1, 1)],
    [(0, 1), (1, 0), (1, 1), (2, 0)],
]


def _font(src, h):
    out = {}
    for block in src.strip('\n').split('\n\n'):
        lines = block.split('\n')
        keys, rows = lines[0].split(), lines[1:1 + h]
        cols = [r.split(' ') for r in rows]
        for j, k in enumerate(keys):
            out[' ' if k == '_' else k] = [c[j].replace('.', ' ') for c in cols]
    return out


FONT3 = _font("""
A B C D E F G H I J
.#. ##. .## ##. ### ### .## #.# # ..#
#.# #.# #.. #.# #.. #.. #.. #.# # ..#
### ##. #.. #.# ##. ##. #.# ### # ..#
#.# #.# #.. #.# #.. #.. #.# #.# # #.#
#.# ##. .## ##. ### #.. .## #.# # .#.

K L M N O P Q R S T
#.# #.. #...# #..# .#. ##. .#. ##. .## ###
#.# #.. ##.## ##.# #.# #.# #.# #.# #.. .#.
##. #.. #.#.# #.## #.# ##. #.# ##. .#. .#.
#.# #.. #...# #..# #.# #.. ##. #.# ..# .#.
#.# ### #...# #..# .#. #.. .## #.# ##. .#.

U V W X Y Z 0 1 2 3
#.# #.# #...# #.# #.# ### ### .# ### ###
#.# #.# #...# #.# #.# ..# #.# ## ..# ..#
#.# #.# #.#.# .#. .#. .#. #.# .# ### .##
#.# #.# ##.## #.# .#. #.. #.# .# #.. ..#
### .#. #...# #.# .#. ### ### .# ### ###

4 5 6 7 8 9 ! ? . , - ' _ & /
#.# ### ### ### ### ### # ### . .. ... # .. .#. ..#
#.# #.. #.. ..# #.# #.# # ..# . .. ... # .. #.. ..#
### ### ### .#. ### ### # .#. . .. ### . .. .## .#.
..# ..# #.# .#. #.# ..# . ... . .# ... . .. #.# #..
..# ### ### .#. ### ### # .#. # #. ... . .. .## #..
""", 5)

BIG = _font("""
B A R M O T E L P C F
####. .###. ####. ##.## .###. ##### ##### ##... ####. .#### #####
##.## ##.## ##.## ##### ##.## ..#.. ##... ##... ##.## ##... ##...
##.## ##.## ##.## ##### ##.## ..#.. ##... ##... ##.## ##... ##...
####. ##### ####. ##.## ##.## ..#.. ####. ##... ####. ##... ####.
##.## ##.## ##.## ##.## ##.## ..#.. ##... ##... ##... ##... ##...
##.## ##.## ##.## ##.## ##.## ..#.. ##... ##... ##... ##... ##...
####. ##.## ##.## ##.## .###. ..#.. ##### ##### ##... .#### ##...

G D S I N U H V W K
.#### ####. .#### ## ##.## ##.## ##.## ##.## ##.## ##.##
##... ##.## ##... ## ###.# ##.## ##.## ##.## ##.## ##.##
##... ##.## ##... ## ##### ##.## ##.## ##.## ##.## ####.
##.## ##.## .###. ## ##.## ##.## ##### ##.## ##.## ###..
##.## ##.## ...## ## ##.## ##.## ##.## ##.## ##### ####.
##.## ##.## ...## ## ##.## ##.## ##.## .###. ##### ##.##
.#### ####. ####. ## ##.## .###. ##.## ..#.. ##.## ##.##
""", 7)


def bend(a, b, sag):
    """A hanging line from a to b."""
    return lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t))

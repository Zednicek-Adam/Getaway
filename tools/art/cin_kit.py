"""Drawing tools for the cinematic art: portraits and illustrated scenes.

Shapes are drawn four times too big with smooth curves and no anti-aliasing, in
palette colours only. Shrinking takes the most common colour of each 4 x 4 cell,
so the result is made of clean clusters, never of blends. Small features (eyes,
mouths, glints) are then placed by hand at final size.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(__file__))
from palette import P, c, rgb  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FULL = 1 << 24
LIGHT = np.array([0.60, -0.52, 0.60])


def pack(col):
    return FULL | (int(col[0]) << 16) | (int(col[1]) << 8) | int(col[2])


def unpack(a):
    out = np.zeros(a.shape + (4,), np.uint8)
    out[..., 0] = (a >> 16) & 255
    out[..., 1] = (a >> 8) & 255
    out[..., 2] = a & 255
    out[..., 3] = np.where(a > 0, 255, 0)
    return out


def ramp(name, *idx):
    return [c(name, i) for i in idx]


def curve(pts, closed=True, step=0.06):
    """Smooth line through the points; a point (x, y, 's') stays a sharp corner."""
    n = len(pts)
    p = [np.array(q[:2], float) for q in pts]
    sharp = [len(q) > 2 for q in pts]
    out = []
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        a, b = p[i], p[j]
        if closed or i > 0:
            ta = (b - p[i - 1]) * 0.5
        else:
            ta = b - a
        if closed or j < n - 1:
            tb = (p[(j + 1) % n] - a) * 0.5
        else:
            tb = b - a
        if sharp[i]:
            ta = (b - a) * 0.9
        if sharp[j]:
            tb = (b - a) * 0.9
        for t in np.arange(0, 1, step):
            t2, t3 = t * t, t * t * t
            out.append(tuple((2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * ta + (-2 * t3 + 3 * t2) * b + (t3 - t2) * tb))
    if not closed:
        out.append(tuple(p[-1]))
    return out


class Paint:
    """A big canvas. Coordinates are final art pixels; `pad` art pixels hang over every edge."""

    def __init__(self, w, h, s=4, pad=16):
        self.w, self.h, self.s, self.pad = w, h, s, pad
        self.W, self.H = (w + 2 * pad) * s, (h + 2 * pad) * s
        self.a = np.zeros((self.H, self.W), np.int32)

    # masks
    def _xy(self, pts):
        return [((x + self.pad) * self.s, (y + self.pad) * self.s) for x, y in pts]

    def poly(self, pts):
        im = Image.new('1', (self.W, self.H))
        ImageDraw.Draw(im).polygon(self._xy([q[:2] for q in pts]), fill=1)
        return np.array(im)

    def blob(self, pts):
        return self.poly(curve(pts))

    def oval(self, cx, cy, rx, ry=None, rot=0):
        ry = rx if ry is None else ry
        yy, xx = np.mgrid[0:self.H, 0:self.W]
        x = (xx + .5) / self.s - self.pad - cx
        y = (yy + .5) / self.s - self.pad - cy
        ca, sa = np.cos(rot), np.sin(rot)
        return ((x * ca + y * sa) / rx) ** 2 + ((-x * sa + y * ca) / ry) ** 2 <= 1

    def rect(self, x0, y0, x1, y1):
        return self.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

    def line(self, pts, w0, w1=None, smooth=True):
        """A ribbon whose width runs from w0 to w1 (a third value in the middle is allowed)."""
        ws = [w0, w0 if w1 is None else w1] if not isinstance(w0, (list, tuple)) else list(w0)
        q = np.array(curve(pts, closed=False) if smooth and len(pts) > 2 else [r[:2] for r in pts], float)
        if len(q) == 2:
            q = np.linspace(q[0], q[1], 12)
        d = np.gradient(q, axis=0)
        d /= np.maximum(1e-6, np.linalg.norm(d, axis=1, keepdims=True))
        nrm = np.stack([-d[:, 1], d[:, 0]], 1)
        wid = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(ws)), ws)[:, None] / 2
        return self.poly([tuple(v) for v in np.concatenate([q + nrm * wid, (q - nrm * wid)[::-1]])])

    def shift(self, m, dx, dy):
        return ndi.shift(m.astype(np.uint8), (round(dy * self.s), round(dx * self.s)), order=0).astype(bool)

    def grow(self, m, r):
        if r >= 0:
            return ndi.distance_transform_edt(~m) <= r * self.s
        return ndi.distance_transform_edt(m) > -r * self.s

    # painting
    def flat(self, m, col):
        self.a[m] = pack(col) if col is not None else 0
        return m

    def tone(self, m, R=10, light=LIGHT, soft=1.0, cut=None):
        """How much light each pixel of a puffed-up shape gets, -1..1."""
        ys, xs = np.nonzero(m)
        val = np.zeros(m.shape, np.float32)
        if not len(ys):
            return val
        g = 6
        y0, y1, x0, x1 = max(0, ys.min() - g), ys.max() + g + 1, max(0, xs.min() - g), xs.max() + g + 1
        sub = m[y0:y1, x0:x1]
        d = ndi.distance_transform_edt(np.pad(sub, 1))[1:-1, 1:-1] / self.s
        t = np.clip(d / R, 0, 1)
        hgt = R * np.sqrt(np.maximum(0, 1 - (1 - t) ** 2))
        hgt = ndi.gaussian_filter(hgt, soft * self.s)
        gy, gx = np.gradient(hgt * self.s)
        gx, gy = gx / self.s, gy / self.s
        L = np.array(light, float)
        L /= np.linalg.norm(L)
        val[y0:y1, x0:x1] = (-gx * self.s * L[0] - gy * self.s * L[1] + L[2]) / np.sqrt(1 + (gx * self.s) ** 2 + (gy * self.s) ** 2)
        return val

    def shade(self, m, cols, R=10, cuts=None, light=LIGHT, soft=1.0, bias=0.0):
        """Cel shading: cols runs dark to light, one hard step per entry of cuts."""
        n = len(cols)
        if cuts is None:
            cuts = {1: [], 2: [0.42], 3: [0.22, 0.62], 4: [0.12, 0.45, 0.86], 5: [0.0, 0.3, 0.62, 0.9]}[n]
        v = np.digitize(self.tone(m, R, light, soft) + bias, cuts)
        lut = np.array([pack(q) for q in cols], np.int32)
        self.a[m] = lut[v][m]
        return m

    def down(self, clean=True):
        """Shrink by majority vote."""
        s, p = self.s, self.pad * self.s
        a = self.a[p:p + self.h * s, p:p + self.w * s]
        cells = a.reshape(self.h, s, self.w, s).transpose(0, 2, 1, 3).reshape(self.h, self.w, s * s)
        out = np.zeros((self.h, self.w), np.int32)
        srt = np.sort(cells, axis=2)
        best = np.zeros((self.h, self.w), np.int32)
        run = np.zeros((self.h, self.w), np.int32)
        prev = np.full((self.h, self.w), -1, np.int32)
        for k in range(s * s):
            v = srt[..., k]
            run = np.where(v == prev, run + 1, 1)
            prev = v
            better = (run > best) & (v > 0)
            best = np.where(better, run, best)
            out = np.where(better, v, out)
        out[(cells > 0).sum(2) < s * s / 2] = 0
        return tidy(out) if clean else out


def tidy(a, passes=2):
    """Swallow single stray pixels into their surroundings."""
    a = a.copy()
    h, w = a.shape
    for _ in range(passes):
        b = np.pad(a, 1, mode='edge')
        nb = np.stack([b[1 + dy:1 + dy + h, 1 + dx:1 + dx + w] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dx or dy])
        same = (nb == a).sum(0)
        side = (b[:-2, 1:-1] == a).astype(int) + (b[2:, 1:-1] == a) + (b[1:-1, :-2] == a) + (b[1:-1, 2:] == a)
        for y, x in zip(*np.nonzero((same <= 1) & (side == 0) & (a > 0))):
            vals, cnt = np.unique(nb[:, y, x], return_counts=True)
            a[y, x] = vals[np.argmax(cnt)]
    return a


def over(base, top):
    return np.where(top > 0, top, base)


ALL = np.array([rgbv for name in P for rgbv in P[name]], float)


def snap(cols, only=None):
    """Nearest palette colour for an (n, 3) array."""
    pal = ALL if only is None else np.array([q for name in only for q in P[name]], float)
    w = np.array([0.6, 1.0, 0.5])
    d = ((cols[:, None, :] - pal[None]) * w) ** 2
    return pal[np.argmin(d.sum(2), axis=1)]


def save(path, a, colors=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = Image.fromarray(a if a.ndim == 3 else unpack(a))
    if colors:
        im = im.quantize(colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    im.save(path, optimize=True)
    return os.path.getsize(path)

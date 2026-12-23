"""The city in silhouette: nine ways of building, at any size and distance.

A Strip holds tones (which shape stands how far away) apart from lights (three
groups of windows that come on and go off one after another), so the same drawing
can be printed at night, at dawn, switched on or switched off.
"""
import numpy as np

from cin_kit import FULL, Paint, c, pack

# tones per distance: body, lit edge, recess. 0 = far, 1 = middle, 2 = near
BODY, EDGE, DEEP, SNOW = 1, 2, 3, 4
NIGHT = {
    0: [c('navy', 1), c('navy', 2), c('navy', 0), c('navy', 3)],
    1: [c('navy', 0), c('navy', 1), c('ink', 0), c('navy', 2)],
    2: [c('ink', 0), c('ink', 2), c('purple', 0), c('ink', 3)],
}
DAWN = {
    0: [c('purple', 4), c('coral', 4), c('purple', 3), c('coral', 5)],
    1: [c('purple', 3), c('coral', 3), c('purple', 2), c('coral', 4)],
    2: [c('purple', 2), c('coral', 2), c('purple', 1), c('coral', 3)],
}
LAMPS = {
    'old': [c('gold', 4), c('gold', 3), c('rust', 5), c('gold', 5)],
    'docks': [c('cyan', 5), c('cyan', 4), c('gold', 4), c('cyan', 5)],
    'frost': [c('gold', 4), c('gold', 5), c('ice', 4), c('gold', 4)],
    'foundry': [c('red', 4), c('rust', 4), c('gold', 4), c('red', 5)],
    'neon': [c('pink', 4), c('cyan', 5), c('pink', 5), c('purple', 5)],
    'beach': [c('coral', 4), c('coral', 5), c('cyan', 5), c('gold', 5)],
    'desert': [c('gold', 4), c('gold', 5), c('red', 4), c('gold', 4)],
    'garden': [c('leaf', 5), c('leaf', 6), c('purple', 5), c('leaf', 6)],
    'downtown': [c('ink', 9), c('ice', 4), c('gold', 5), c('ice', 5)],
}


class Strip:
    def __init__(self, w, h, seed=1, wrap=False):
        self.w, self.h, self.wrap = w, h, wrap
        self.t = np.zeros((h, w), np.uint8)
        self.l = np.zeros((3, h, w), np.int32)
        self.r = np.random.RandomState(seed)

    def _cols(self, x0, x1):
        xs = np.arange(int(np.floor(x0)), int(np.floor(x1)))
        return xs % self.w if self.wrap else xs[(xs >= 0) & (xs < self.w)]

    def rect(self, x, y, w, h, d, k=BODY):
        """y is the top, counted from the top of the strip; clears any lights it covers."""
        y0, y1 = max(0, int(np.floor(y))), min(self.h, int(np.floor(y + h)))
        xs = self._cols(np.floor(x), np.floor(x) + max(1, round(w)))
        if y1 > y0 and len(xs):
            self.t[y0:y1, xs] = d * 4 + k
            self.l[:, y0:y1, xs] = 0

    def lamp(self, x, y, w, h, col, g=None):
        g = self.r.randint(3) if g is None else g
        y0, y1 = max(0, int(np.floor(y))), min(self.h, int(np.floor(y)) + max(1, round(h)))
        xs = self._cols(np.floor(x), np.floor(x) + max(1, round(w)))
        if y1 > y0 and len(xs):
            self.l[g, y0:y1, xs] = pack(col)

    def mask(self, fn, x, y, w, h, d, k=BODY, col=None, g=0):
        """Draw a curved shape on a big sheet, then stamp it here with its corner at x, y."""
        p = Paint(int(w), int(h), pad=0)
        p.a[fn(p)] = FULL
        m = p.down(False) > 0
        ys, xs = np.nonzero(m)
        xs2 = xs + int(np.floor(x))
        ys2 = ys + int(np.floor(y))
        ok = (ys2 >= 0) & (ys2 < self.h)
        if self.wrap:
            xs2 = xs2 % self.w
        else:
            ok &= (xs2 >= 0) & (xs2 < self.w)
        xs2, ys2 = xs2[ok], ys2[ok]
        if col is not None:
            self.l[g, ys2, xs2] = pack(col)
        else:
            self.t[ys2, xs2] = d * 4 + k
            self.l[:, ys2, xs2] = 0

    def tri(self, x, y, w, h, d, k=BODY, edge=True):
        """A gable: point up, base w wide at y + h."""
        for i in range(int(h)):
            hw = (i + 1) / h * w / 2
            self.rect(x + w / 2 - hw, y + i, max(1, hw * 2), 1, d, k)
            if edge:
                self.rect(x + w / 2 - hw, y + i, max(1, w / h / 2), 1, d, EDGE)

    def windows(self, x, y, w, h, s, cols, dens=.6, ww=2, wh=3, gx=2, gy=3, d=1):
        ww, wh, gx, gy = ww * s, wh * s, gx * s, gy * s
        n = int((w - gx) // (ww + gx))
        m = int((h - gy) // (wh + gy))
        if n < 1 or m < 1:
            return
        ox = (w - (n * (ww + gx) - gx)) / 2
        for j in range(m):
            for i in range(n):
                X, Y = x + ox + i * (ww + gx), y + gy + j * (wh + gy)
                self.rect(X, Y, ww, wh, d, DEEP)
                if self.r.rand() < dens:
                    self.lamp(X, Y, ww, wh, cols[self.r.randint(len(cols))])

    def box(self, x, y, w, h, d):
        self.rect(x, y, w, h, d)
        self.rect(x, y, w, 1, d, EDGE)
        self.rect(x, y, 1, h, d, EDGE)

    def print(self, lut, base=None):
        out = np.zeros((self.h, self.w), np.int32)
        for d, cols in lut.items():
            for k, col in enumerate(cols):
                out[self.t == d * 4 + k + 1] = pack(col)
        return out


# ---- one building of each kind. b = y of the ground, s = size of a window pixel -----------------------

def pine(z, x, b, s, d, h=16):
    for k in range(4):
        w = (3 + k * 2.4) * s
        y = b - h * s + k * h * s * .22
        z.tri(x - w / 2, y, w, h * s * .34, d, edge=False)
        z.rect(x - w * .22, y + h * s * .12, w * .2, max(1, s * .7), d, SNOW)
    z.rect(x - s * .5, b - 2 * s, s, 2 * s, d)


def palm(z, x, b, s, d, h=20):
    def fn(p):
        H = h * s
        q = p.line([(12 * s, H + 8 * s), (11 * s, H * .6 + 6 * s), (13 * s, 8 * s)], 2.0 * s, 1.1 * s)
        for ex, ey in ((2, 11), (4, 4), (10, 0.5), (17, 1), (23, 5), (24, 12)):
            q |= p.line([(13 * s, 8 * s), ((13 + ex) / 2 * s, (ey - 1.0 + 4) / 1.6 * s), (ex * s, ey * s)], 2.2 * s, .5 * s)
        return q
    z.mask(fn, x - 12 * s, b - h * s - 8 * s, 26 * s, h * s + 8 * s, d)


def bush(z, x, b, s, d, w=10, h=7):
    z.mask(lambda p: p.oval(w * s / 2, h * s * .62, w * s / 2, h * s * .6) | p.rect(0, h * s * .6, w * s, h * s), x - w * s / 2, b - h * s, w * s, h * s, d)


def b_old(z, x, b, s, d, L, k=None):
    r = z.r
    w, h = (r.randint(13, 20)) * s, r.randint(12, 24) * s
    if k == 'church':
        w, h = 12 * s, 40 * s
        z.box(x, b - h, w, h, d)
        z.tri(x - s, b - h - 24 * s, w + 2 * s, 24 * s, d)
        z.rect(x + w / 2 - .5 * s, b - h - 29 * s, max(1, s * .7), 6 * s, d)
        z.mask(lambda p: p.oval(4 * s, 4 * s, 3.6 * s), x + w / 2 - 4 * s, b - h + 5 * s, 8 * s, 8 * s, d, col=L[0], g=1)
        z.lamp(x + w / 2, b - h + 6 * s, max(1, s * .7), 3 * s, c('brick', 1), 1)
        z.windows(x, b - h + 16 * s, w, h - 18 * s, s, L, .5, d=d)
        return w
    z.box(x, b - h, w, h, d)
    rh = w * .62
    z.tri(x - s, b - h - rh, w + 2 * s, rh, d)
    z.rect(x + w * .68, b - h - rh * .85, 2.4 * s, rh * .6, d)
    z.windows(x, b - h - s, w, h - 1 * s, s, L, .62, d=d)
    if r.rand() < .7:
        z.lamp(x + w / 2 - s, b - h - rh * .42, 2 * s, 2 * s, L[0])
    return w


def b_docks(z, x, b, s, d, L, k=None):
    r = z.r
    if k == 'crane':
        w, h = 34 * s, 52 * s
        for lx in (10, 22):
            z.rect(x + lx * s, b - h * .72, 2 * s, h * .72, d)
        z.rect(x + 10 * s, b - h * .4, 14 * s, 1.4 * s, d)
        z.rect(x, b - h * .74, w, 2.6 * s, d)
        z.rect(x, b - h * .74, w, 1, d, EDGE)
        z.mask(lambda p: p.line([(16 * s, 2 * s), (16 * s, 16 * s)], 2 * s) | p.line([(16 * s, 2 * s), (1 * s, 14 * s)], .9 * s) | p.line([(16 * s, 2 * s), (33 * s, 14 * s)], .9 * s),
               x, b - h, w, 16 * s, d)
        z.rect(x + 3 * s, b - h * .72, max(1, .6 * s), 16 * s, d)
        z.rect(x + 1 * s, b - h * .72 + 15 * s, 5 * s, 3 * s, d)
        z.lamp(x + 15 * s, b - h, 2 * s, 2 * s, c('red', 4), 0)
        for i in range(5):
            z.lamp(x + (3 + i * 7) * s, b - h * .74 + 3 * s, 1.6 * s, max(1, s), L[0], i % 3)
        return w
    if k == 'ship':
        w = 62 * s
        z.mask(lambda p: p.poly([(0, 4 * s), (60 * s, 4 * s), (54 * s, 14 * s), (6 * s, 14 * s)]), x, b - 14 * s, w, 14 * s, d)
        z.rect(x, b - 10 * s, 60 * s, 1, d, EDGE)
        z.box(x + 40 * s, b - 26 * s, 13 * s, 16 * s, d)
        z.windows(x + 40 * s, b - 26 * s, 13 * s, 12 * s, s, L, .9, 2, 2, 1, 2, d)
        z.box(x + 44 * s, b - 34 * s, 5 * s, 8 * s, d)
        for i in range(4):
            z.box(x + (4 + i * 8.5) * s, b - (16 + (i % 2) * 5) * s, 8 * s, 6 * s + (i % 2) * 5 * s, d)
        z.rect(x + 6 * s, b - 28 * s, max(1, .8 * s), 14 * s, d)
        z.lamp(x + 5.6 * s, b - 29 * s, 1.6 * s, 1.6 * s, L[2], 1)
        for i in range(7):
            z.lamp(x + (5 + i * 7) * s, b - 8 * s, s, s, L[0], i % 3)
        return w
    if r.rand() < .5:
        n, w = r.randint(2, 5), 18 * s
        for i in range(n):
            o = r.randint(-2, 3) * s
            z.box(x + o, b - (i + 1) * 7 * s, w, 7 * s, d)
            for q in range(1, 5):
                z.rect(x + o + q * 3.6 * s, b - (i + 1) * 7 * s + 2 * s, max(1, .6 * s), 4 * s, d, DEEP)
        z.lamp(x + w - 2 * s, b - n * 7 * s - 2 * s, 2 * s, 2 * s, L[0])
        return w + 2 * s
    w, h = r.randint(26, 36) * s, r.randint(13, 18) * s
    z.box(x, b - h, w, h, d)
    z.tri(x - s, b - h - 6 * s, w + 2 * s, 6 * s, d)
    z.windows(x, b - h, w, h * .7, s, L, .6, 4, 3, 2, 3, d)
    return w


def b_frost(z, x, b, s, d, L, k=None):
    r = z.r
    w, h = r.randint(17, 25) * s, r.randint(8, 15) * s
    z.box(x, b - h, w, h, d)
    rh = w * .44
    z.tri(x - 3 * s, b - h - rh, w + 6 * s, rh + s, d)
    for i in range(int(rh)):                        # snow lies on the roof
        hw = (i + 1) / rh * (w + 6 * s) / 2
        z.rect(x + w / 2 - hw, b - h - rh + i, max(1, 2.6 * s), 1, d, SNOW)
        z.rect(x + w / 2 + hw - 2.6 * s, b - h - rh + i, max(1, 2.6 * s), 1, d, SNOW)
    z.windows(x, b - h - s, w, h, s, L[:2], .8, 3, 3, 2, 2, d)
    z.lamp(x + w / 2 - 1.5 * s, b - h - rh * .4, 3 * s, 2 * s, L[0])
    return w + 5 * s


def b_foundry(z, x, b, s, d, L, k=None):
    r = z.r
    if k == 'stack':
        h = r.randint(44, 62) * s
        for i in range(int(h)):
            q = i / h
            w = (4 + 3.4 * q) * s
            z.rect(x + 4 * s - w / 2, b - h + i, w, 1, d)
        z.rect(x + 1.6 * s, b - h, 4.8 * s, 2 * s, d, EDGE)
        z.rect(x + 1.6 * s, b - h + 7 * s, 5 * s, 1.4 * s, d, DEEP)
        z.lamp(x + 1.6 * s, b - h + 3 * s, s, s, L[0], 0)
        z.lamp(x + 5.6 * s, b - h + 3 * s, s, s, L[0], 0)
        return 9 * s
    if k == 'furnace':
        z.mask(lambda p: p.poly([(6 * s, 0), (16 * s, 0), (21 * s, 30 * s), (24 * s, 34 * s), (24 * s, 44 * s), (0, 44 * s), (0, 34 * s), (2 * s, 30 * s)]), x, b - 44 * s, 24 * s, 44 * s, d)
        z.rect(x + 6 * s, b - 44 * s, 10 * s, 1, d, EDGE)
        for y in (12, 22):
            z.rect(x + 1 * s, b - y * s - 12 * s, 21 * s, s, d, EDGE)
        z.lamp(x + 7 * s, b - 12 * s, 10 * s, 7 * s, L[2], 0)
        z.lamp(x + 8 * s, b - 14 * s, 8 * s, 2 * s, L[1], 0)
        z.lamp(x + 7 * s, b - 46 * s, 8 * s, 2 * s, L[1], 1)
        return 26 * s
    n = r.randint(3, 5)
    w, h = n * 10 * s, r.randint(13, 20) * s
    z.box(x, b - h, w, h, d)
    for i in range(n):                              # saw-tooth roof
        for j in range(int(6 * s)):
            z.rect(x + i * 10 * s, b - h - 6 * s + j, (j + 1) / (6 * s) * 10 * s, 1, d)
        z.rect(x + i * 10 * s, b - h - 6 * s, max(1, .8 * s), 6 * s, d, EDGE)
    z.windows(x, b - h, w, h, s, L, .6, 3, 4, 2, 3, d)
    return w


def b_neon(z, x, b, s, d, L, k=None):
    r = z.r
    if k == 'flamingo':
        w, h = 30 * s, 58 * s
        def body(p):
            q = p.line([(17 * s, 34 * s), (24 * s, 28 * s), (22 * s, 19 * s), (14 * s, 15 * s), (13 * s, 7 * s), (18 * s, 4 * s)], 2.4 * s)
            q |= p.oval(10 * s, 35 * s, 8.6 * s, 5.4 * s, -.2) | p.oval(18.6 * s, 4.4 * s, 2.8 * s, 2.2 * s)
            return q
        z.rect(x + 9 * s, b - 20 * s, max(1, .8 * s), 20 * s, d)
        z.mask(body, x, b - h, w, 42 * s, d, col=L[0], g=1)
        z.mask(lambda p: p.line([(20 * s, 4 * s), (23.6 * s, 6 * s), (22.6 * s, 8.4 * s)], 1.6 * s, .8 * s), x, b - h, w, 42 * s, d, col=L[1], g=1)
        z.mask(lambda p: p.line([(9.6 * s, 40 * s), (9.6 * s, 57 * s)], 1.1 * s) | p.line([(12 * s, 40 * s), (13 * s, 47 * s), (10 * s, 50 * s)], 1.1 * s), x, b - h, w, h, d, col=L[2], g=1)
        z.mask(lambda p: p.line([(4 * s, 34 * s), (9 * s, 37 * s), (14 * s, 35 * s)], 1 * s), x, b - h, w, h, d, col=c('pink', 2), g=1)
        return 26 * s
    w, h = r.randint(16, 26) * s, r.randint(30, 62) * s
    z.box(x, b - h, w, h, d)
    if r.rand() < .6:
        z.box(x + 3 * s, b - h - 5 * s, w - 6 * s, 5 * s, d)
    z.windows(x + 4 * s, b - h + 3 * s, w - 5 * s, h - 12 * s, s, L, .55, 2, 2, 2, 3, d)
    a = L[r.randint(3)]
    z.lamp(x + s, b - h + 5 * s, 2.4 * s, h * .55, a, 1)               # the sign down the side
    for j in range(int(h * .55 / (5 * s))):
        z.lamp(x + s, b - h + (8 + j * 5) * s, 2.4 * s, max(1, .8 * s), c('purple', 1), 1)
    z.lamp(x, b - h, w, max(1, .8 * s), L[(r.randint(3))], 0)
    z.lamp(x, b - 7 * s, w, 1.6 * s, L[1], 2)
    return w


def b_beach(z, x, b, s, d, L, k=None):
    r = z.r
    if k == 'wheel':
        R = 25 * s
        z.mask(lambda p: (p.oval(R + 2, R + 2, R) & ~p.oval(R + 2, R + 2, R - 1.2 * s)) | p.oval(R + 2, R + 2, 2.4 * s)
               | sum_or([p.line([(R + 2, R + 2), (R + 2 + np.cos(t) * R, R + 2 + np.sin(t) * R)], .7 * s) for t in np.arange(0, 6.28, .628)])
               | p.line([(R + 2, R + 2), (R - 12 * s, 2 * R + 12 * s)], 1.6 * s) | p.line([(R + 2, R + 2), (R + 16 * s, 2 * R + 12 * s)], 1.6 * s),
               x, b - 2 * R - 10 * s, 2 * R + 4, 2 * R + 10 * s, d)
        for i, t in enumerate(np.arange(0, 6.28, .314)):
            z.lamp(x + R + 2 + np.cos(t) * R - s * .8, b - R - 10 * s + 2 + np.sin(t) * R - s * .8, 1.8 * s, 1.8 * s, L[i % 3], i % 3)
        return 2 * R + 4
    w, h = r.randint(20, 32) * s, r.randint(15, 30) * s
    z.mask(lambda p: p.blob([(0, h, 's'), (0, 5 * s), (5 * s, 0), (w - 5 * s, 0), (w, 5 * s), (w, h, 's')]), x, b - h, w, h, d)
    z.rect(x + 4 * s, b - h, w - 8 * s, 1, d, EDGE)
    cw = 6 * s
    z.box(x + w / 2 - cw / 2, b - h - 8 * s, cw, h + 8 * s, d)
    z.lamp(x + w / 2 - s, b - h - 6 * s, 2 * s, h * .7, L[0], 1)
    y = b - h + 5 * s
    while y < b - 6 * s:                             # ribbon windows
        z.rect(x + 2 * s, y, w - 4 * s, 2.4 * s, d, DEEP)
        for xx in np.arange(x + 2 * s, x + w - 5 * s, 4 * s):
            if r.rand() < .66 and not (x + w / 2 - cw / 2 - 3 * s < xx < x + w / 2 + cw / 2):
                z.lamp(xx, y, 3 * s, 2.4 * s, L[r.randint(4)])
        y += 6 * s
    return w


def b_desert(z, x, b, s, d, L, k=None):
    r = z.r
    if k == 'tower':
        z.mask(lambda p: p.blob([(2 * s, 14 * s, 's'), (2 * s, 5 * s, 's'), (9 * s, 0), (16 * s, 5 * s, 's'), (16 * s, 14 * s, 's')]) | p.line([(4 * s, 14 * s), (1 * s, 40 * s)], 1.2 * s)
               | p.line([(14 * s, 14 * s), (17 * s, 40 * s)], 1.2 * s) | p.line([(3 * s, 24 * s), (15 * s, 24 * s)], s) | p.line([(9 * s, 14 * s), (9 * s, 40 * s)], s), x, b - 40 * s, 18 * s, 40 * s, d)
        z.lamp(x + 8 * s, b - 41 * s, 2 * s, 2 * s, L[2], 0)
        return 20 * s
    if k == 'sign':
        z.rect(x + 8 * s, b - 34 * s, 1.6 * s, 34 * s, d)
        z.box(x, b - 42 * s, 18 * s, 11 * s, d)
        z.lamp(x + 1 * s, b - 41 * s, 16 * s, s, L[0], 1)
        z.lamp(x + 1 * s, b - 33 * s, 16 * s, s, L[0], 1)
        z.lamp(x + 3 * s, b - 38.6 * s, 12 * s, 3.6 * s, L[2], 1)
        z.lamp(x + 16 * s, b - 28 * s, 4 * s, 1.4 * s, L[1], 2)
        return 20 * s
    w, h = r.randint(26, 40) * s, r.randint(8, 11) * s
    z.box(x, b - h, w, h, d)
    z.rect(x - 2 * s, b - h - 1.4 * s, w + 4 * s, 1.6 * s, d, EDGE)
    z.windows(x, b - h, w, h, s, L[:2], .7, 3, 3, 3, 3, d)
    return w + 3 * s


def b_garden(z, x, b, s, d, L, k=None):
    r = z.r
    if k == 'dome':
        R = 26 * s
        z.mask(lambda p: p.oval(R, R, R) & p.rect(0, 0, 2 * R, R + 1), x, b - R - 5 * s, 2 * R, R + 1, d)
        z.box(x - s, b - 5 * s, 2 * R + 2 * s, 5 * s, d)
        for t in np.linspace(-.9, .9, 9):            # panes, lit from within
            for q in np.linspace(.18, .92, 6):
                px = R + np.sin(t * 1.5) * R * q
                py = R - np.cos(t * 1.5) * R * q
                if r.rand() < .8:
                    z.lamp(x + px - 1.5 * s, b - 5 * s - R + py - 1.2 * s, 2.6 * s, 2.6 * s, L[r.randint(3)])
        z.rect(x + R - .6 * s, b - R - 10 * s, max(1, s), 6 * s, d)
        for q in np.linspace(-.8, .8, 9):
            z.lamp(x + R + q * R, b - 3 * s, s, s, L[1])
        return 2 * R + 2 * s
    if r.rand() < .45:
        w, h = r.randint(26, 34) * s, 16 * s
        z.box(x, b - h, w, h, d)
        z.tri(x - s, b - h - 7 * s, w + 2 * s, 7 * s, d)
        for xx in np.arange(x + 2 * s, x + w - 2 * s, 6 * s):
            z.rect(xx, b - h + 2 * s, 2 * s, h - 2 * s, d, EDGE)
            z.lamp(xx + 3 * s, b - h + 5 * s, 2 * s, 6 * s, L[r.randint(3)])
        return w + 2 * s
    w = r.randint(9, 15)
    bush(z, x + w * s / 2, b, s, d, w, r.randint(8, 17))
    if r.rand() < .7:
        for _ in range(4):
            z.lamp(x + r.randint(2, w - 1) * s, b - r.randint(3, 9) * s, s, s, L[r.randint(3)])
    return w * s


def b_downtown(z, x, b, s, d, L, k=None):
    r = z.r
    w, h = r.randint(16, 26) * s, r.randint(48, 100) * s
    z.box(x, b - h, w, h, d)
    y = b - h
    if r.rand() < .6:
        q = r.randint(3, 6) * s
        z.box(x + q, y - 10 * s, w - 2 * q, 10 * s, d)
        z.windows(x + q, y - 10 * s, w - 2 * q, 10 * s, s, L, .5, 2, 2, 1, 2, d)
        y -= 10 * s
    if r.rand() < .7:
        z.rect(x + w / 2, y - 14 * s, max(1, .7 * s), 14 * s, d)
        z.lamp(x + w / 2 - .4 * s, y - 15 * s, 1.6 * s, 1.6 * s, c('red', 4), 0)
    if r.rand() < .5:
        z.windows(x, b - h, w, h - 4 * s, s, L, .5, 2, 2, 2, 2, d)
    else:
        z.windows(x, b - h, w, h - 4 * s, s, L, .55, 4, 2, 1, 3, d)
    return w


def sum_or(ms):
    q = ms[0]
    for m in ms[1:]:
        q = q | m
    return q


BUILD = dict(old=b_old, docks=b_docks, frost=b_frost, foundry=b_foundry, neon=b_neon, beach=b_beach, desert=b_desert, garden=b_garden, downtown=b_downtown)
SPECIAL = dict(old=['church'], docks=['crane', 'ship'], frost=[], foundry=['stack', 'stack', 'furnace'], neon=['flamingo'], beach=['wheel'], desert=['tower', 'sign'], garden=['dome'], downtown=[])

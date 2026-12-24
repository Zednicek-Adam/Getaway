"""The faces of the game: public/art/portraits/<id>.png, 384 x 192.

Four moods side by side (calm, happy, worried, angry), mouth closed on the top
row and open on the bottom one, 96 x 96 each. Everybody faces right, towards
their words, lit from the front and rimmed by the colour of their region.

    python tools/art/portraits.py [id ...]
"""
import os
import sys

import numpy as np

from cin_kit import FULL, LIGHT, P, ROOT, Paint, c, over, pack, ramp, save, snap, tidy, unpack
from palette import REGIONS

OUT = os.path.join(ROOT, 'public', 'art', 'portraits')
N = 96
CALM, HAPPY, WORRIED, ANGRY = range(4)
DARK = c('ink', 0)


# ---- small things placed at final size ----------------------------------------------------------

def dot(a, x, y, col):
    x, y = int(np.floor(x + .5)), int(np.floor(y + .5))
    if 0 <= x < N and 0 <= y < N and col is not None:
        a[y, x] = pack(col)


def dots(a, x, y, rows, key):
    """A tiny picture from text; '.' leaves the pixel alone."""
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.':
                dot(a, x + i, y + j, key[ch])


def eye(a, cx, cy, mood, w=9, h=6, near=True, iris=c('wood', 2), lash=c('ink', 0), white=c('ink', 8), lid=None, lower=None,
        fem=False, heavy=0.0, look=1.0, size=4, squint=0.0):
    """One eye. `near` is the one on the left of the picture; its inner corner is on the right."""
    s = 1 if near else -1               # +1: inner corner at the right end
    up, dn, tilt = h * .56, h * .44, 0.0
    if mood == HAPPY:
        up, dn = h * .56, -h * .02
    elif mood == WORRIED:
        up, dn, tilt = h * .66, h * .46, -.9
    elif mood == ANGRY:
        up, dn, tilt = h * .36, h * .36, 1.5
    up -= heavy
    dn -= squint
    x0 = int(round(cx - w / 2))
    ix = cx + look - (0 if near else .3)
    tops = []
    for i in range(w):
        u = (i + .5) / w * 2 - 1
        k = max(0.0, 1 - u * u)
        t = cy - up * k ** .55 + tilt * u * s * (1 if u * s > -.2 else .5)
        b = cy + dn * k ** .7
        t, b = int(round(t)), int(round(b))
        x = x0 + i
        tops.append((x, t))
        for y in range(t, b + 1):
            inside = abs(x + .5 - ix) <= size / 2
            col = white if y > t + 1 else c('ink', 6)
            if inside:
                col = iris
            dot(a, x, y, col)
        if lower and 0 < i < w - 1:
            dot(a, x, b + 1, lower)
    # pupil and glint
    r = size / 2
    py = cy + (0 if mood != HAPPY else -1.2)
    for y in range(int(round(cy - up)), int(round(cy + dn)) + 1):
        for x in range(int(np.ceil(ix - r - .5)), int(np.floor(ix + r - .5)) + 1):
            if abs(x + .5 - ix) <= max(.6, r - .9) and abs(y - py) <= max(1, size / 2 - .5) and a_in(a, x, y, iris):
                dot(a, x, y, c('ink', 0))
    for i, (x, t) in enumerate(tops):   # upper lid
        dot(a, x, t, lash)
        if fem and .15 < (i + .5) / w < .85:
            dot(a, x, t - 1, lash)
        elif lid:
            dot(a, x, t - 1, lid)
    ox, oy = tops[0] if near else tops[-1]
    if fem:
        dot(a, ox - s, oy - (0 if mood == WORRIED else 1), lash)
        dot(a, ox - 2 * s, oy - (0 if mood == WORRIED else 2), lash)
    gy = int(round(cy - up * .45)) + (1 if mood != WORRIED else 0)
    dot(a, ix + .6, gy, c('ink', 9))
    if size >= 4 and mood != ANGRY:
        dot(a, ix + .6, gy - 1 if mood == WORRIED else gy, c('ink', 9))
        dot(a, ix - 1.4, gy + 2, c('ink', 6))


def a_in(a, x, y, col):
    return 0 <= x < N and 0 <= y < N and a[y, x] == pack(col)


def brow(a, cx, cy, mood, w=10, near=True, col=c('wood', 1), thick=2, arch=1.6, k=1.0, light=None):
    s = 1 if near else -1
    inner, outer, lift = [(0.6, 0.8, 0), (-.6, .8, -1.6), (-3.2, 1.6, -1), (3.2, -1.6, .9)][mood]
    for i in range(w):
        u = ((i + .5) / w * 2 - 1) * s      # +1 = inner end
        q = (u + 1) / 2
        y = cy + (inner * q + outer * (1 - q)) * k + lift - arch * (1 - u * u) * (1 if mood != ANGRY else .5)
        n = thick if u > -.55 else max(1, thick - 1)
        for j in range(n):
            dot(a, cx - w / 2 + i, round(y) + j, light if light and j == 0 and u > -.3 else col)


def mouth(a, mx, my, mood, opened, w=13, lip=c('red', 1), low=None, line=c('ink', 0), teeth=c('ink', 9), tongue=c('red', 3), skew=0.0, k=1.0,
          wide=1.0, clench=None):
    """Seen a little from the side, so the far half is shorter. low = light on the lower lip."""
    curl = [.6, 2.6, -1.2, -1.8][mood] * k
    if mood == WORRIED:
        w = int(w * .8)
    if not opened:
        for i in range(w):
            u = (i + .5) / w * 2 - 1
            y = my - curl * abs(u) ** 1.8 + skew * -u
            y = int(round(y))
            dot(a, mx - w / 2 + i, y, line if abs(u) < .86 else lip)
            if low and abs(u) < .45:
                dot(a, mx - w / 2 + i, y + 2, low)
        if mood == HAPPY:
            dot(a, mx - w / 2 - 1, my - curl - 1, lip)
            dot(a, mx + w / 2, my - curl - 1, lip)
        return
    drop = [4.6, 6.4, 5.0, 6.0][mood] * wide
    ww = [w * .78, w * .95, w * .62, w * .86][mood]
    ww = max(5, int(round(ww)))
    tcurl = [.3, 2.0, -.8, -1.6][mood] * k
    for i in range(ww):
        u = (i + .5) / ww * 2 - 1
        t = my - 1 - tcurl * abs(u) ** 1.8 + skew * -u
        flat = .5 if mood != ANGRY else .32
        b = t + drop * max(0, 1 - u * u) ** flat + (tcurl * abs(u) ** 1.8 if mood == HAPPY else 0)
        t, b = int(round(t)), int(round(b))
        x = mx - ww / 2 + i
        for y in range(t, b + 1):
            col = c('red', 0)
            if y == t:
                col = line
            elif y == t + 1 and abs(u) < .8:
                col = teeth
            elif y == t + 2 and abs(u) < .62 and mood in (HAPPY, ANGRY):
                col = c('ink', 8) if mood == HAPPY else col
            elif y >= b - 1 and abs(u) < .55:
                col = tongue
            if y == b:
                col = c('ink', 8) if mood == ANGRY and abs(u) < .6 else lip
            dot(a, x, y, col)
        if low and abs(u) < .5:
            dot(a, x, b + 1, low)


# ---- people ----------------------------------------------------------------------------------------

SKINS = {   # shadow, half shadow, base, light, highlight
    'pale':  [c('purple', 3), c('brick', 4), c('skin', 5), c('skin', 6), c('sand', 6)],
    'cold':  [c('navy', 3), c('ink', 6), c('ink', 7), c('ink', 8), c('ink', 9)],
    'light': [c('brick', 2), c('skin', 3), c('skin', 4), c('skin', 5), c('skin', 6)],
    'ruddy': [c('brick', 1), c('brick', 3), c('brick', 5), c('brick', 6), c('skin', 6)],
    'tan':   [c('brick', 1), c('skin', 2), c('skin', 3), c('skin', 4), c('skin', 5)],
    'brown': [c('skin', 0), c('skin', 1), c('skin', 2), c('skin', 3), c('skin', 4)],
    'dark':  [c('brick', 0), c('skin', 0), c('skin', 1), c('skin', 2), c('skin', 3)],
}


class Face:
    """One frame of one person. Subclass-free: each person is a function that calls these in order."""

    def __init__(self, mood, opened, skin, cx=46, top=20, chin=67, w=1.0, jaw=1.0, light=LIGHT):
        self.mood, self.open = mood, opened
        self.skin = SKINS[skin]
        self.cx, self.top, self.w, self.jaw = cx, top, w, jaw
        self.chin = chin + (1 if opened else 0)
        self.light = light
        self.out = np.zeros((N, N), np.int32)
        self.new()

    def new(self):
        self.p = Paint(N, N)
        return self.p

    def put(self, clean=True):
        self.out = over(self.out, self.p.down(clean))
        self.new()

    def y(self, q):
        return self.top + (self.chin - self.top) * q

    def head_mask(self, grow=0.0):
        cx, w, j, y = self.cx, self.w, self.jaw, self.y
        m = self.p.blob([
            (cx - 2, y(0)), (cx + 12 * w, y(.08)), (cx + 18 * w, y(.27)), (cx + 17.4 * w, y(.43)), (cx + 19 * w, y(.58)),
            (cx + 16 * w * j, y(.80)), (cx + 10 * w * j, y(.965)), (cx + 3, y(1)), (cx - 6 * w * j, y(.95)),
            (cx - 14.5 * w * j, y(.80)), (cx - 19 * w, y(.58)), (cx - 21 * w, y(.33)), (cx - 15 * w, y(.09))])
        return self.p.grow(m, grow) if grow else m

    def neck(self, w=9, x=-6, dark=True):
        cx = self.cx + x
        m = self.p.poly([(cx - w, 52), (cx + w, 52), (cx + w + 2, 84), (cx - w - 3, 84)])
        self.p.shade(m, self.skin[:4], R=w)
        if dark:    # the chin throws a shadow on it
            sh = self.p.shift(self.head_mask(), -2, 6) & m
            self.p.flat(sh, self.skin[0])
        return m

    def ear(self, x=-19.5, y=.52, r=4.6):
        m = self.p.oval(self.cx + x * self.w, self.y(y), r * .8, r * 1.35, -.15)
        self.p.shade(m, self.skin[1:4], R=4)
        self.p.flat(self.p.oval(self.cx + x * self.w + .8, self.y(y), r * .32, r * .72, -.15), self.skin[0])

    def head(self, R=17, bias=0.0, cuts=None):
        m = self.head_mask()
        self.p.shade(m, self.skin[1:5], R=R, light=self.light, bias=bias, soft=2.2, cuts=cuts or [.20, .50, .93])
        return m

    def nose(self, x=8, y=.60, size=1.0, light=True, round_=1.0):
        """Shadow under and behind it, light on the ridge and the tip."""
        p, cx, s = self.p, self.cx + x, self.skin
        y = self.y(y)
        p.flat(p.blob([(cx - 2.4, y - 9 * size, 's'), (cx - 2.6 * size, y - 3), (cx - 5 * size * round_, y + 1), (cx - 3.4 * size, y + 3.2),
                       (cx + 1, y + 3.4 * size), (cx + 3.4 * size, y + 2.4), (cx - .4, y + 1.6), (cx - 1.4, y - 2)]), s[1])
        if light:
            p.flat(p.blob([(cx - .6, y - 8 * size), (cx + 1.4, y - 7 * size), (cx + 3.6 * size * round_, y - .6), (cx + 2.4, y + 1.4), (cx - .6, y + .6)]), s[4])
        self.nx, self.ny = cx, y

    def nostril(self):
        dot(self.out, self.nx - 2, self.ny + 3, self.skin[0])
        dot(self.out, self.nx - 1, self.ny + 3, self.skin[0])
        dot(self.out, self.nx + 2, self.ny + 3, self.skin[0])

    def sockets(self, y=.44, dark=1):
        p = self.p
        e = self.y(y)
        for x, r in ((self.cx - 4.5, 6.5), (self.cx + 12.3, 4.6)):
            p.flat(p.oval(x, e - .5, r, 4.6) & self.head_mask(), self.skin[2 if dark == 1 else 1])

    def cheek(self, col, y=.63, r=3.6):
        for x, k in ((self.cx - 8.5, 1), (self.cx + 14.5, .7)):
            self.p.flat(self.p.oval(x, self.y(y), r * 1.25 * k, r * .72) & self.head_mask(), col)

    def shadow_of(self, m, on, dx=-1.5, dy=2.5, level=1):
        """The hair or the hat m throws a hard shadow on the skin."""
        sh = self.p.shift(m, dx, dy) & on & ~m
        self.p.flat(sh, self.skin[level])

    def eyes(self, y=.445, near=-4.5, far=12, w=9, fw=7, **kw):
        e = self.y(y)
        kw.setdefault('lid', self.skin[1])
        kw.setdefault('lower', self.skin[1])
        eye(self.out, self.cx + near, e, self.mood, w=w, near=True, **kw)
        eye(self.out, self.cx + far, e, self.mood, w=fw, near=False, **kw)

    def brows(self, y=.31, near=-5, far=12.5, w=11, fw=8, **kw):
        b = self.y(y)
        brow(self.out, self.cx + near, b, self.mood, w=w, near=True, **kw)
        brow(self.out, self.cx + far, b, self.mood, w=fw, near=False, **kw)

    def mouth(self, x=6.5, y=.795, **kw):
        kw.setdefault('lip', self.skin[0])
        mouth(self.out, self.cx + x, self.y(y), self.mood, self.open, **kw)

    def body(self, cols, pts=None, R=12, bias=0.0):
        pts = pts or [(-14, 120), (-8, 92), (6, 82), (28, 74), (44, 73), (62, 76), (84, 84), (96, 96), (104, 120)]
        m = self.p.blob([(x, y) for x, y in pts])
        self.p.shade(m, cols, R=R, bias=bias, light=self.light)
        return m


# ---- light round the edge and what is behind --------------------------------------------------------

def finish(a, key, keycols, back, reach=62, inner=True, edge=None):
    """Rim light from behind on the left, a dark line all round, then the backdrop."""
    s = a > 0
    b = np.pad(s, 2, mode='edge')
    g = lambda dx, dy: b[2 + dy:2 + dy + N, 2 + dx:2 + dx + N]
    xx = np.arange(N)[None, :].repeat(N, 0)
    left = s & (~g(-1, 0) | ~g(-1, -1))
    top = s & ~g(0, -1)
    one = (left & (xx < reach)) | (top & (xx < reach - 10))
    two = s & ~one & ((~g(-2, 0) & (xx < reach - 6)) | (~g(0, -2) & (xx < reach - 22)))
    rgbs = unpack(a)[..., :3].astype(float)
    k = np.array(key, float)
    out = a.copy()
    for m, amt in ((two, .42 if inner else 0), (one, .80)):
        if amt and m.any():
            lum = rgbs[m].mean(1, keepdims=True) / 255
            col = rgbs[m] * (1 - amt) + k * amt * (0.72 + .5 * lum)
            q = snap(np.clip(col, 0, 255), keycols).astype(int)
            out[m] = FULL | (q[:, 0] << 16) | (q[:, 1] << 8) | q[:, 2]
    ring = ~s & (g(-1, 0) | g(1, 0) | g(0, -1) | g(0, 1))
    bg = back.copy()
    bg[ring] = pack(edge or DARK)
    return over(bg, out)


def backdrop(dark, mid, light, draw=None):
    """Two quiet tones: a big disc of light behind the head, and a hint of the place."""
    p = Paint(N, N)
    p.flat(np.ones_like(p.a, bool), dark)
    p.flat(p.oval(50, 44, 42), mid)
    if draw:
        draw(p, dark, mid, light)
    return p.down(clean=False)


def key(region):
    return REGIONS[region]['key']


PEOPLE = {}


def person(region, keycols, back):
    def wrap(fn):
        PEOPLE[fn.__name__] = (fn, region, keycols, back)
        return fn
    return wrap


# --- June: city windows behind her, one warm light on her forehead

def _windows(p, d, m, l):
    for x, y in ((6, 12), (6, 28), (6, 44), (18, 12), (80, 16), (80, 32), (90, 16), (90, 48), (18, 60)):
        p.flat(p.rect(x, y, x + 7, y + 10), l if (x + y) % 3 else c('gold', 1))


@person('old', ['gold', 'rust', 'sand'], (c('ink', 1), c('purple', 1), c('purple', 2), _windows))
def june(m, o):
    f = Face(m, o, 'light', cx=45, top=21, chin=67, w=.96, jaw=.90)
    p = f.p
    hair = ramp('wood', 0, 1, 2, 3)
    # hair behind: short, flicks out at the nape
    p.shade(p.blob([(24, 26), (20, 40), (17, 54), (13, 62, 's'), (24, 63), (28, 67, 's'), (36, 62), (50, 40), (40, 20)]), hair[:3], R=10)
    f.neck(w=7.5, x=-4)
    f.put()
    # orange jacket with a tall collar
    p = f.p
    org = [c('rust', 1), c('rust', 2), c('rust', 3), c('rust', 4), c('gold', 3)]
    f.body(org, [(-14, 120), (-6, 94), (8, 84), (26, 78), (44, 80), (60, 78), (78, 85), (90, 96), (100, 120)], bias=.05)
    p.flat(p.blob([(36, 74, 's'), (46, 86), (52, 98), (58, 86), (60, 76, 's'), (50, 80)]), c('ink', 1))
    p.shade(p.blob([(22, 82), (24, 71, 's'), (33, 71, 's'), (44, 84), (51, 97, 's'), (42, 97)]), org[1:], R=5)
    p.shade(p.blob([(56, 97, 's'), (58, 84), (62, 74, 's'), (68, 75, 's'), (70, 84), (66, 97)]), org[1:], R=4)
    p.flat(p.line([(13, 90), (24, 92), (36, 97)], 1.6), org[0])
    p.flat(p.rect(72, 88, 82, 92), c('ink', 8))         # reflective strip
    p.flat(p.rect(4, 91, 16, 95), c('ink', 8))
    f.put()
    p = f.p
    f.ear(y=.53)
    h = f.head()
    f.cheek(c('brick', 5))
    f.nose(size=.86)
    fr = p.blob([(44, 13), (62, 16), (68, 29), (66, 36, 's'), (61, 30), (57, 34, 's'), (52, 30), (44, 37, 's'), (39, 33), (31, 41, 's'),
                 (29, 40), (28, 52, 's'), (22, 46), (20, 32), (28, 17)])
    f.shadow_of(fr, h)
    f.put()
    f.nostril()
    f.eyes(h=8, w=10, fw=8, fem=True, iris=c('cyan', 3), size=5)
    f.mouth(w=13, low=c('brick', 5), skew=.4 if m == CALM else 0)
    for x, y in ((37, 51), (40, 53), (35, 54), (60, 51)):
        dot(f.out, x, y, c('skin', 3))
    # hair on top
    p = f.p
    fr = p.blob([(44, 13), (62, 16), (68, 29), (66, 36, 's'), (61, 30), (57, 34, 's'), (52, 30), (44, 37, 's'), (39, 33), (31, 41, 's'),
                 (29, 40), (28, 52, 's'), (22, 46), (20, 32), (28, 17)])
    p.shade(fr, hair, R=13, cuts=[.18, .52, .84])
    for pts in ([(50, 18), (40, 24), (33, 35)], [(56, 20), (52, 25), (47, 33)], [(34, 19), (26, 28), (24, 40)]):
        p.flat(p.line(pts, 1.3, .4) & fr, hair[0])
    for pts in ([(54, 17), (45, 23), (39, 31)], [(60, 20), (60, 24), (62, 29)]):
        p.flat(p.line(pts, 1.4, .4) & fr, c('rust', 4))
    tuft = p.blob([(40, 15), (36, 8, 's'), (47, 12), (51, 9, 's'), (54, 16)])
    p.shade(tuft, hair[1:], R=5)
    # strap and lamp
    p.flat(p.line([(20, 34), (32, 25), (48, 22), (66, 26)], 3.4), c('ink', 2))
    p.flat(p.line([(20, 33), (32, 24), (48, 21), (66, 25)], 1.1), c('ink', 4))
    p.shade(p.oval(54, 22.5, 7.5, 6.8), ramp('ink', 2, 3, 5), R=5)
    p.flat(p.oval(55, 22.5, 5.2, 5), c('gold', 4))
    p.flat(p.oval(55.6, 22, 3.6, 3.5), c('gold', 6))
    f.put()
    f.brows(y=.325, col=c('wood', 1), thick=2, w=10, fw=7)
    return f.out


# --- Moss: a garage, amber lamp, tools on the wall

def _garage(p, d, m, l):
    p.flat(p.rect(0, 66, 96, 70), d)
    for x, y, h in ((8, 10, 26), (16, 8, 18), (80, 8, 22), (88, 12, 28)):     # spanners on hooks
        p.flat(p.line([(x, y), (x, y + h)], 2.4), l)
        p.flat(p.oval(x, y + h, 3.4) & ~p.oval(x, y + h + 1.6, 1.6), l)


@person('old', ['gold', 'rust', 'sand', 'stone'], (c('ink', 1), c('brick', 0), c('brick', 1), _garage))
def moss(m, o):
    f = Face(m, o, 'light', cx=46, top=24, chin=70, w=1.02, jaw=1.04)
    p = f.p
    hair = [c('ink', 3), c('ink', 5), c('ink', 7), c('ink', 8)]
    p.shade(p.oval(20, 22, 10.5, 9.5), hair, R=8)       # the bun
    p.flat(p.line([(13, 26), (19, 20), (27, 19)], 1.3, .5), hair[0])
    p.flat(p.line([(14, 18), (20, 15), (27, 17)], 1.2, .5), hair[3])
    p.shade(p.blob([(46, 15), (30, 16), (22, 27), (20, 44), (26, 58), (36, 60), (50, 40)]), hair, R=12)
    f.neck(w=8, x=-4)
    f.put()
    p = f.p
    suit = [c('navy', 0), c('navy', 1), c('navy', 2), c('navy', 3), c('navy', 4)]
    f.body(suit, bias=.02)
    p.flat(p.blob([(36, 76, 's'), (44, 86), (52, 98), (60, 86), (62, 77, 's'), (50, 80)]), c('stone', 5))
    p.flat(p.line([(38, 80), (46, 86), (53, 93)], 2), c('stone', 3))
    p.shade(p.blob([(20, 84), (28, 74, 's'), (36, 74, 's'), (45, 86), (50, 98, 's'), (38, 97)]), suit[1:], R=5)
    p.shade(p.blob([(56, 98, 's'), (60, 86), (64, 76, 's'), (70, 77, 's'), (74, 84), (68, 97)]), suit[1:], R=4)
    p.flat(p.rect(72, 87, 85, 93), c('sand', 5))
    p.flat(p.rect(74, 89, 83, 91), c('red', 3))
    p.flat(p.line([(6, 90), (18, 92), (30, 98)], 1.4), suit[0])
    f.put()
    p = f.p
    f.ear(y=.52, r=5)
    h = f.head()
    f.cheek(c('brick', 5), y=.62)
    f.nose(size=1.05, round_=1.1)
    s = f.skin
    # a life of squinting at engines
    p.flat(p.line([(51, 58), (47, 61), (45.5, 66)], 1.4, .8), s[1])
    p.flat(p.line([(62, 58), (64, 61), (63.5, 65)], 1.2, .8), s[1])
    p.flat(p.line([(36, 50), (41, 52.4), (47, 51)], 1.2, .8), s[1])
    p.flat(p.line([(54, 51), (58, 52), (61, 50.5)], 1.0, .7), s[1])
    p.flat(p.line([(33, 44), (29, 42)], 1.1), s[1])
    p.flat(p.line([(33, 46.5), (29, 47)], 1.1), s[1])
    p.flat(p.blob([(30, 57), (36, 55), (37, 58), (33, 60), (31, 62)]) & h, c('stone', 2))     # grease
    hl = p.blob([(48, 14), (62, 18), (67, 30), (66, 36, 's'), (60, 31), (50, 30), (40, 32), (33, 40), (29, 52, 's'), (24, 46), (22, 30), (30, 17)])
    f.shadow_of(hl, h, dy=2)
    f.put()
    f.nostril()
    f.eyes(h=6.4, w=9, fw=7, iris=c('leaf', 3), size=4, heavy=.7 if m == CALM else 0, y=.47)
    f.mouth(w=15, low=c('brick', 5), skew=1.5 if m in (CALM, HAPPY) else 0, k=.9, y=.80, x=7)
    p = f.p
    p.shade(hl, hair, R=11, cuts=[.16, .48, .80])
    for pts in ([(52, 17), (40, 24), (30, 38)], [(42, 16), (31, 23), (25, 38)]):
        p.flat(p.line(pts, 1.3, .5) & hl, hair[0])
    p.flat(p.line([(58, 20), (47, 25), (36, 35)], 1.4, .5) & hl, hair[3])
    # welding goggles pushed up
    p.flat(p.line([(19, 35), (32, 25), (50, 22), (68, 27)], 4.6), c('brick', 0))
    p.flat(p.line([(19, 33.8), (32, 23.8), (50, 20.8), (68, 25.8)], 1.3), c('brick', 2))
    for x, r in ((44, 8.6), (62, 7.2)):
        p.shade(p.oval(x, 24, r, 8.6), ramp('rust', 1, 3, 5), R=5)
        p.flat(p.oval(x + .4, 24, r - 2.6, 6), c('leaf', 0))
        p.flat(p.oval(x + .4, 24, r - 2.6, 6) & p.oval(x + 2, 28, r - 1.5, 6), c('gold', 1))
        p.flat(p.oval(x + .4, 24, r - 2.6, 6) & p.oval(x + 3, 30.5, r - 2, 5), c('gold', 3))
        p.flat(p.line([(x - 3, 23), (x + 1, 19.5)], 1.5), c('gold', 6))
    f.put()
    f.brows(y=.345, col=c('ink', 6), light=c('ink', 7), thick=3, w=11, fw=8, arch=1.8)
    return f.out


# --- Ray: nobody in particular, two months behind on the rent

def _street(p, d, m, l):
    p.flat(p.rect(0, 0, 96, 96), m)
    p.flat(p.rect(0, 0, 30, 96), d)
    p.flat(p.rect(64, 0, 96, 96), d)
    for y in (16, 34, 52):
        for x in (6, 18, 70, 83):
            p.flat(p.rect(x, y, x + 6, y + 9), l if (x * 7 + y) % 5 else c('gold', 2))


@person('old', ['gold', 'rust', 'sand'], (c('ink', 1), c('navy', 0), c('navy', 1), _street))
def ray(m, o):
    f = Face(m, o, 'light', cx=46, top=21, chin=69, w=.99, jaw=1.03)
    s = f.skin
    p = f.p
    hair = [c('wood', 0), c('wood', 1), c('wood', 2), c('wood', 4)]
    p.shade(p.blob([(40, 14), (27, 18), (21, 32), (23, 48), (30, 52), (40, 38)]), hair, R=9)
    f.neck(w=10, x=-4)
    f.put()
    p = f.p
    red = [c('red', 0), c('red', 1), c('red', 2), c('red', 3), c('red', 4)]
    f.body(red, bias=.02)
    p.flat(p.blob([(34, 77, 's'), (42, 86), (52, 100), (61, 87), (63, 77, 's'), (50, 81)]), c('ink', 7))
    p.flat(p.line([(37, 80), (46, 86.5), (57, 84)], 1.6), c('ink', 5))
    # the collar of a jacket somebody else wore first
    for pts in ([(17, 86), (24, 70, 's'), (34, 71), (40, 82), (49, 100, 's'), (36, 98)], [(56, 100, 's'), (62, 87), (66, 74, 's'), (75, 73, 's'), (79, 86), (69, 100)]):
        p.shade(p.blob(pts), red[1:], R=6)
    p.flat(p.line([(24, 73), (33, 76), (41, 88)], 1.1), red[0])
    p.flat(p.line([(12, 92), (17, 95)], 1.2), c('stone', 5))
    p.flat(p.line([(13, 95.5), (17, 91.5)], 1.2), c('stone', 5))       # a darn
    f.put()
    p = f.p
    f.ear(y=.51, r=4.8)
    h = f.head()
    f.nose(size=1.05, round_=1.05)
    f.cheek(s[3], y=.63, r=3)
    p.flat(p.line([(37, 51.6), (41.5, 53.2), (47, 51.8)], 1.2, .8), s[1])       # has not slept
    p.flat(p.line([(55, 51.8), (58, 52.8), (61, 51.4)], 1.0, .7), s[1])
    st = p.blob([(29, 55), (35, 60), (44, 62), (51, 58.5), (60, 58.5), (65, 57), (62, 67), (54, 72), (44, 71.5), (34, 66)]) & h
    p.flat(st & (p.tone(h, 16, soft=2.2) + .06 < .56), c('wood', 3))            # stubble
    p.flat(p.line([(50, 68.6 + o), (56, 68.6 + o)], 1.1), s[1])
    hl = p.blob([(29, 37), (25, 44, 's'), (22, 33), (24, 21), (33, 12), (46, 9), (60, 11), (68, 18), (68, 29, 's'), (63, 25), (58, 30, 's'), (54, 24), (46, 29, 's'), (43, 24), (36, 29)])
    f.shadow_of(hl, h, dy=2)
    f.put()
    f.nostril()
    f.eyes(h=7, w=9, fw=7, iris=c('teal', 3), size=5, heavy=.5 if m == CALM else 0, y=.455)
    f.mouth(w=14, k=.95, y=.80, x=7, low=c('brick', 5), skew=1.6 if m in (CALM, HAPPY) else 0)
    p = f.p
    p.shade(hl, hair, R=10, cuts=[.16, .5, .82])
    for pts in ([(56, 12), (44, 15), (36, 25)], [(46, 10), (34, 15), (27, 28)], [(64, 15), (56, 18), (52, 23)]):
        p.flat(p.line(pts, 1.2, .5) & hl, hair[0])
    p.flat(p.line([(60, 14), (50, 15), (42, 20)], 1.3, .5) & hl, hair[3])
    p.shade(p.blob([(36, 13), (33, 6), (38, 8), (41, 4), (43, 11)]), hair, R=4)             # the bit that never lies down
    f.put()
    f.brows(y=.325, col=c('wood', 1), light=c('wood', 2), thick=3, w=11, fw=8, arch=1.5)
    return f.out


# --- Voss: he is lit from below, by his own cold light

def _voss(p, d, m, l):
    p.flat(p.rect(0, 0, 96, 96), d)
    p.flat(p.rect(14, 0, 82, 96), m)
    for x in (22, 38, 54, 70):
        p.flat(p.rect(x, 0, x + 1.5, 96), l)
    p.flat(p.rect(14, 0, 16, 96), c('cyan', 3))


@person('downtown', ['cyan', 'ink', 'ice'], (c('ink', 0), c('ink', 1), c('ink', 2), _voss))
def voss(m, o):
    up = np.array([.45, .62, .62])
    f = Face(m, o, 'cold', cx=46, top=16, chin=69, w=.95, jaw=1.0, light=up)
    f.skin = [c('purple', 2), c('purple', 4), c('stone', 5), c('stone', 6), c('ink', 9)]
    p = f.p
    hair = [c('ink', 4), c('ink', 6), c('ice', 4), c('ice', 6)]
    p.shade(p.blob([(44, 11), (30, 14), (23, 26), (22, 42), (25, 54), (34, 56), (50, 40)]), hair[:3], R=12)
    f.neck(w=7.5, x=-4, dark=False)
    f.put()
    p = f.p
    suit = [c('ink', 5), c('ink', 7), c('ink', 8), c('ink', 9)]
    f.body(suit, [(-10, 120), (-4, 94), (8, 84), (28, 78), (44, 77), (60, 78), (78, 83), (92, 94), (102, 120)], bias=-.05)
    p.flat(p.blob([(36, 74, 's'), (44, 86), (52, 100), (60, 86), (62, 75, 's'), (50, 78)]), c('ink', 7))
    p.shade(p.blob([(36, 74, 's'), (39, 71, 's'), (47, 80), (52, 84, 's'), (48, 90, 's'), (40, 82)]), ramp('ink', 7, 9), R=4)
    p.shade(p.blob([(62, 75, 's'), (60, 71, 's'), (56, 79), (52, 84, 's'), (56, 90, 's'), (61, 82)]), ramp('ink', 7, 9), R=4)
    p.flat(p.poly([(50, 83), (54.5, 83), (56, 87), (55, 100), (49.5, 100), (48.8, 87)]), c('cyan', 1))
    p.flat(p.poly([(52.5, 87), (54.5, 87), (54, 100), (52.5, 100)]), c('cyan', 3))
    for pts in ([(20, 82, 's'), (34, 75, 's'), (44, 88), (49, 104, 's'), (34, 98), (28, 91, 's'), (32, 88, 's')],
                [(56, 104, 's'), (59, 88), (64, 76, 's'), (76, 82, 's'), (68, 88, 's'), (72, 91, 's'), (66, 98)]):
        p.shade(p.blob(pts), suit[1:], R=5, light=up)
        p.flat(p.line(pts[2:5], 1.0), suit[0])
    p.flat(p.oval(80, 91, 3.4), c('ink', 1))            # the eye on his lapel
    p.flat(p.oval(80, 91, 1.6), c('cyan', 5))
    f.put()
    p = f.p
    f.ear(y=.50, r=4.6, x=-19)
    h = f.head(cuts=[.14, .42, 2])
    p.flat(h & ~p.shift(h, -.6, -1.9) & p.rect(30, 56, 70, 80), c('cyan', 5))        # his own light, from below
    s = f.skin
    f.nose(size=1.1, round_=.8, y=.59)
    p.flat(p.line([(50.5, 57), (48, 60), (47.5, 64)], 1.2, .7), s[1])
    p.flat(p.blob([(30, 49, 's'), (36, 54), (40, 62, 's'), (35, 59)]) & h, s[1])     # hollow cheeks
    hl = p.blob([(48, 9), (60, 12), (66, 22), (65, 28, 's'), (60, 23), (50, 21), (40, 24), (34, 31), (30, 46, 's'), (25, 40), (23, 26), (31, 13)])
    f.put()
    f.nostril()
    f.mouth(w=14, k=.65, y=.80, x=7, skew=.9 if m == CALM else 0, line=c('ink', 1), lip=c('purple', 3), low=None)
    p = f.p
    p.shade(hl, [c('ink', 5), c('ink', 7), c('ice', 5), c('ice', 6)], R=10, cuts=[.1, .42, .78], light=np.array([.5, -.3, .7]))
    for pts in ([(62, 15), (46, 14), (30, 26)], [(64, 21), (48, 17.5), (33, 28)], [(54, 11), (38, 13), (27, 26)]):
        p.flat(p.line(pts, .5, 1.5) & hl, c('ink', 6))
    f.put()
    # round black glasses with one light in them
    p = f.p
    gy = 41
    for x, r in ((40, 8.2), (58.5, 6.6)):
        p.flat(p.oval(x, gy, r + .4, 8.4), c('ink', 5))
        p.flat(p.oval(x, gy, r - .9, 7), c('ink', 0))
        shift = [0, 0, 1.5, -1][m]
        p.flat(p.oval(x, gy, r - .9, 7) & p.oval(x + 1.5, gy + 5.5 + shift, r, 6.4), c('ink', 2))
        w = [2.2, 2.2, 1.4, 3.2][m]
        p.flat(p.oval(x, gy, r - 1.6, 6.2) & p.line([(x + r * .5 - 3, gy + 6), (x + r * .5 + 1, gy - 7)], w), c('cyan', 5))
        p.flat(p.oval(x, gy, r - 1.6, 6.2) & p.line([(x + r * .5 - 3 + w, gy + 6), (x + r * .5 + 1 + w, gy - 7)], .9), c('cyan', 3))
    p.flat(p.line([(48, 40), (50, 38.6), (52.4, 40)], 1.5), c('ink', 5))
    p.flat(p.line([(32, 40), (27, 41)], 1.4), c('ink', 4))
    f.put()
    f.brows(y=.285, col=c('ink', 6), light=c('ink', 7), thick=2, w=10, fw=7, arch=1.0, near=-5.5, far=12.5, k=.8)
    return f.out


# --- Rook: a wall of a man in the blue of his own lights

def _rook(p, d, m, l):
    p.flat(p.poly([(0, 0), (30, 0), (96, 70), (96, 96), (70, 96)]) & p.oval(50, 44, 42), l)


@person('downtown', ['navy', 'ink', 'ice'], (c('navy', 0), c('navy', 1), c('ink', 3), _rook))
def rook(m, o):
    f = Face(m, o, 'dark', cx=46, top=19, chin=70, w=1.04, jaw=1.12)
    p = f.p
    f.neck(w=12, x=-4)
    f.put()
    p = f.p
    coat = [c('ink', 0), c('ink', 1), c('ink', 2), c('ink', 3), c('ink', 5)]
    f.body(coat, [(-20, 120), (-14, 90), (0, 80), (24, 74), (44, 76), (64, 75), (84, 79), (100, 90), (110, 120)], bias=.05)
    p.flat(p.blob([(36, 80, 's'), (45, 88), (53, 100), (62, 88), (64, 79, 's'), (52, 82)]), c('navy', 4))
    p.flat(p.poly([(50, 86), (56, 86), (57, 100), (49, 100)]), c('ink', 1))
    for pts in ([(14, 84), (20, 66, 's'), (31, 69), (38, 80), (50, 100, 's'), (34, 99)], [(56, 100, 's'), (63, 86), (68, 74, 's'), (78, 72, 's'), (82, 84), (70, 100)]):
        p.shade(p.blob(pts), coat[1:], R=6)
    # badge
    p.flat(p.poly([(76, 85), (80, 87), (84, 85), (85, 91), (80, 96), (75, 91)]), c('gold', 4))
    p.flat(p.poly([(78, 88), (82, 88), (82, 91), (80, 93), (78, 91)]), c('gold', 2))
    f.put()
    p = f.p
    s = f.skin
    f.ear(y=.50, r=5, x=-20)
    # the jaw: a box
    h = f.head_mask() | p.blob([(28, 50), (30, 62), (36, 69), (46, 71.5 + o), (56, 71.5 + o), (62, 67), (65, 56), (60, 48)])
    p.shade(h, s[1:5], R=16, bias=.03, soft=2.2, cuts=[.20, .50, .90])
    f.nose(size=1.2, round_=1.25, y=.585)
    p.flat(p.line([(49.5, 57), (46, 60.5), (45, 65)], 1.5, .8), s[1])
    p.flat(p.line([(63, 57), (65, 61)], 1.2, .8), s[1])
    p.flat(p.line([(53, 34), (54, 40)], 1.3), s[1])             # the crease of a man who frowns for a living
    p.flat(p.line([(36, 51.4), (41, 53), (47, 51.6)], 1.2, .8), s[1])
    st = p.blob([(29, 56), (36, 60), (44, 61), (52, 57), (60, 57), (65, 58), (62, 68), (54, 72.5), (44, 72), (34, 67)]) & h
    p.flat(st & (p.tone(h, 16, soft=2.2) + .03 < .5), c('ink', 2))       # stubble, on the dark side only
    p.flat(p.line([(50, 69.5 + o), (56, 69.5 + o)], 1.1), s[1])
    hr = p.blob([(28, 33), (24, 40, 's'), (22, 30), (26, 18, 's'), (36, 11, 's'), (58, 10, 's'), (66, 17, 's'), (67, 27, 's'), (61, 25), (48, 24), (38, 26), (33, 34, 's')])
    f.shadow_of(hr, h, dy=1.6)
    f.put()
    f.nostril()
    f.eyes(h=6, w=9, fw=7, iris=c('wood', 3), size=4, heavy=1.0 if m != WORRIED else 0, y=.455, white=c('ink', 8))
    f.mouth(w=15, k=.75, y=.80, x=7, low=s[3])
    p = f.p
    p.shade(hr, [c('ink', 3), c('ink', 5), c('ink', 7), c('ink', 8)], R=9, cuts=[.15, .5, .80])
    for x in (34, 41, 48, 55, 61):
        p.flat(p.line([(x, 12.5), (x - 2, 17)], 1.2, .6) & hr, c('ink', 5))
    f.put()
    f.brows(y=.325, col=c('ink', 4), light=c('ink', 6), thick=3, w=12, fw=9, arch=.6, k=1.1)
    return f.out


# --- Pearl: rain on yellow oilskin, a pipe that never goes out

def _sea(p, d, m, l):
    for y, o in ((66, 0), (76, 6), (86, 2)):
        for x in range(-8, 100, 16):
            p.flat(p.line([(x + o, y), (x + 4 + o, y - 2.6), (x + 9 + o, y)], 1.6), l)
    for x, y in ((8, 8), (20, 20), (84, 6), (92, 26), (76, 14), (6, 36), (90, 50)):
        p.flat(p.line([(x, y), (x - 3, y + 9)], 1.1), l)


@person('docks', ['cyan', 'teal', 'gold'], (c('cyan', 0), c('teal', 1), c('teal', 2), _sea))
def pearl(m, o):
    f = Face(m, o, 'tan', cx=46, top=22, chin=69, w=1.0, jaw=1.02)
    f.skin = [c('brick', 1), c('brick', 3), c('brick', 4), c('brick', 5), c('brick', 6)]
    p = f.p
    coat = [c('gold', 1), c('gold', 2), c('gold', 3), c('gold', 4), c('gold', 5)]
    # the hood behind the head
    p.shade(p.blob([(30, 20), (18, 34), (16, 54), (22, 74), (40, 82), (62, 80), (70, 66), (60, 40)]), coat[:3], R=8)
    f.neck(w=8, x=-4)
    f.put()
    p = f.p
    f.body(coat, [(-16, 120), (-8, 92), (6, 82), (24, 74), (44, 78), (62, 76), (80, 82), (92, 93), (104, 120)], bias=.0)
    p.shade(p.blob([(18, 80), (24, 70, 's'), (34, 72), (46, 81), (58, 80), (68, 72, 's'), (74, 80), (62, 88), (46, 91), (30, 88)]), coat[1:], R=5)
    p.flat(p.line([(50, 90), (51, 104)], 1.6), coat[0])
    for y in (93,):
        p.shade(p.oval(57, y, 2.6), ramp('ink', 1, 4), R=3)
    f.put()
    p = f.p
    h = f.head()
    s = f.skin
    f.cheek(c('red', 4), y=.62)
    f.nose(size=1.1, round_=1.15)
    p.flat(p.line([(50, 57), (46.5, 60), (45, 64)], 1.4, .8), s[1])
    p.flat(p.line([(63, 57), (65, 60)], 1.1, .8), s[1])
    p.flat(p.line([(36, 50.6), (41, 52.4), (47, 51)], 1.2, .8), s[1])
    for y in (43, 46, 49):
        p.flat(p.line([(34, 45.5), (29, y)], 1.0), s[1])
    # grey hair blown out from under the brim
    for pts in ([(30, 34), (25, 44), (27, 56), (22, 63)], [(33, 34), (30, 42), (32, 50)]):
        p.flat(p.line(pts, 4, .8), c('ink', 6))
        p.flat(p.line([(x + 1, y) for x, y in pts], 1.5, .5), c('ink', 8))
    brim = p.blob([(8, 47, 's'), (15, 36), (30, 29), (48, 27), (64, 28), (78, 34, 's'), (70, 35), (56, 33.5), (40, 35), (24, 42)])
    f.shadow_of(brim, h, dy=3.4, dx=-1)
    f.put()
    f.nostril()
    f.eyes(h=6, w=9, fw=7, iris=c('teal', 4), size=4, y=.475, heavy=.4, squint=.4)
    f.mouth(w=13, k=.8, y=.795, x=5.5, low=s[4])
    f.brows(y=.365, col=c('ink', 6), light=c('ink', 7), thick=2, w=10, fw=7, arch=1.2)
    p = f.p
    # sou'wester
    crown = p.blob([(26, 32), (24, 20), (32, 9), (47, 5), (62, 9), (70, 20), (70, 31), (48, 30)])
    p.shade(crown, coat[:4], R=14, cuts=[.14, .46, .84])
    for pts in ([(44, 6), (38, 16), (37, 29)], [(58, 8), (59, 18), (60, 28)]):
        p.flat(p.line(pts, 1.2), coat[0])
    p.shade(brim, coat[1:], R=5)
    p.flat(p.line([(10, 45.5), (24, 41), (40, 34.5), (56, 33), (70, 34.4), (77, 34)], 1.2), coat[0])
    # pipe, clamped in the far corner of her mouth
    py = f.y(.80) + (1 if o else 0) + [0, -1, 1, 0][m]
    p.flat(p.line([(57, py), (66, py + 2), (73, py + 5)], 2.0, 2.4), c('wood', 1))
    p.shade(p.blob([(70, py + 1, 's'), (80, py, 's'), (79.5, py + 8), (76, py + 11), (71, py + 8)]), ramp('wood', 1, 2, 4), R=5)
    p.flat(p.rect(71, py, 79.4, py + 1.6), c('red', 4))
    for x, y, r in ((77, py - 6, 2.4), (80, py - 13, 3.2), (76, py - 21, 2.6), (81, py - 28, 1.8)):
        p.flat(p.oval(x + (1 if o else 0), y, r), c('teal', 3))
    f.put()
    return f.out


# --- Otto: mostly beard

def _snow(p, d, m, l):
    for x, h in ((4, 40), (18, 30), (82, 34), (95, 46)):
        for k in range(3):
            y = 96 - h + k * h / 4
            w = 6 + k * 3
            p.flat(p.poly([(x, y - 12), (x + w, y + 6), (x - w, y + 6)]), l)
    for x, y in ((12, 10), (24, 26), (84, 12), (74, 6), (90, 34), (6, 30)):
        p.flat(p.oval(x, y, 1.5), c('ice', 3))


@person('frost', ['ice', 'navy', 'ink'], (c('navy', 0), c('navy', 1), c('navy', 2), _snow))
def otto(m, o):
    f = Face(m, o, 'ruddy', cx=47, top=20, chin=66, w=1.06, jaw=1.1)
    p = f.p
    coat = [c('wood', 0), c('brick', 1), c('red', 2), c('red', 3), c('red', 4)]
    f.body(coat, [(-22, 120), (-16, 90), (-2, 80), (20, 72), (46, 72), (68, 73), (88, 79), (102, 90), (112, 120)])
    fur = ramp('wood', 1, 2, 3, 4)
    f.put()
    p = f.p
    # ear flaps
    for pts in ([(26, 30), (16, 38), (13, 54), (18, 66), (27, 66), (32, 50)], [(66, 32), (73, 38), (74, 52), (70, 60), (65, 56)]):
        p.shade(p.blob(pts), fur, R=8)
    h = f.head()
    s = f.skin
    f.cheek(c('red', 4), y=.60, r=4)
    p.flat(p.line([(36, 47.6), (42, 49.4), (47, 48)], 1.3, .8), s[1])
    for y in (39, 42, 45):
        p.flat(p.line([(35, 42), (31, y)], 1.0), s[1])
    hat = p.blob([(20, 36), (22, 24), (30, 22), (48, 20), (66, 22), (74, 27), (74, 36), (62, 33), (46, 31.5), (32, 34)])
    f.shadow_of(hat, h, dy=2.6)
    f.put()
    f.eyes(h=5.6, w=8, fw=6, iris=c('navy', 4), size=4, y=.46, near=-4, far=12, heavy=.3)
    dy = 1 if o else 0
    p = f.p
    # the beard
    bd = [c('brick', 1), c('rust', 1), c('rust', 2), c('rust', 3), c('rust', 5)]
    b = p.blob([(25, 44, 's'), (31, 50), (36, 56), (46, 54), (56, 53), (64, 54), (67, 49), (70, 47, 's'), (74, 60), (73, 74), (68, 86 + dy), (63, 84, 's'), (58, 96 + dy),
                (52, 92, 's'), (45, 99 + dy), (38, 92, 's'), (31, 92 + dy), (28, 83, 's'), (20, 78), (20, 60)])
    p.shade(b, bd[:4], R=16, cuts=[.10, .40, .78], soft=1.6)
    for pts in ([(34, 62), (31, 74), (33, 86)], [(42, 72), (41, 82), (44, 93)], [(58, 74), (59, 82), (57, 92)], [(66, 58), (68, 68), (65, 80)], [(26, 56), (25, 66), (28, 78)]):
        p.flat(p.line(pts, 1.8, .6) & b, bd[0])
    for pts in ([(38, 66), (36, 77), (39, 89)], [(62, 64), (63, 74), (61, 85)], [(50, 76), (50, 86), (50, 95)]):
        p.flat(p.line(pts, 1.7, .6) & b, bd[4])
    # frost on the tips
    edge = b & ~p.shift(b, 0, -5)
    p.flat(edge & ~p.oval(50, 62, 22, 18), c('ice', 4))
    p.flat((b & ~p.shift(b, 0, -2.4)) & ~p.oval(50, 62, 22, 18), c('ice', 6))
    f.put()
    f.mouth(x=6, y=.905, w=12, k=.7, line=c('ink', 0), lip=c('brick', 1))
    p = f.p
    # moustache over the mouth
    my = 58.5 - (1 if m == HAPPY else 0)
    for pts in ([(53, my - 3), (46, my - 1.6), (38, my + 1), (31, my + 6, 's'), (40, my + 6), (49, my + 3.4), (54, my + 1)],
                [(53, my - 3), (59, my - 2), (65, my + 1), (71, my + 5, 's'), (64, my + 5), (57, my + 3), (53, my + 1)]):
        p.shade(p.blob(pts), bd[1:], R=5, cuts=[.12, .48, .88])
        p.flat(p.line(pts[3:7], 1.1, .5), bd[0])
    p.flat(p.oval(33.5, my + 5.2, 2.2, 1.3), c('ice', 5))
    p.flat(p.oval(69, my + 4.4, 1.6, 1.1), c('ice', 5))
    # nose: red, round, frozen
    p.shade(p.blob([(51, 44), (55, 43), (60, 49), (60.5, 54), (56, 56.5), (50, 55.5), (48.5, 52)]), [c('red', 2), c('red', 4), c('red', 5)], R=6, cuts=[.3, .72])
    p.flat(p.oval(57.6, 49.6, 1.5, 1.2), c('red', 6))
    # fur hat
    top = p.blob([(26, 28), (26, 12), (36, 5), (50, 3), (64, 6), (71, 14), (70, 28), (48, 26)])
    p.shade(top, ramp('brick', 0, 1, 2, 3), R=12, cuts=[.14, .5, .85])
    p.shade(hat, fur, R=7, cuts=[.12, .48, .84])
    for x, y in ((25, 32), (32, 29), (40, 28), (48, 26), (56, 27), (64, 28), (70, 31)):
        p.flat(p.line([(x + 1.6, y - 3), (x, y), (x - .6, y + 3.4)], 1.4, .6), fur[0])
        p.flat(p.line([(x + 4, y - 3), (x + 2.8, y)], 1.2, .6), c('wood', 5))
    p.flat(hat & ~p.shift(hat, 0, 1.6), c('ice', 5))
    p.flat(p.oval(49, 13.6, 3.6), c('gold', 3))
    p.flat(p.oval(49.6, 13, 1.8), c('gold', 5))
    f.put()
    f.brows(y=.345, col=c('ice', 3), light=c('ice', 5), thick=4, w=12, fw=9, arch=1.0, near=-4.5, far=12)
    return f.out


# --- Ida: red cloth, black iron, sparks

def _works(p, d, m, l):
    for x, w, h in ((2, 9, 70), (15, 7, 54), (80, 8, 62), (90, 8, 78)):
        p.flat(p.rect(x, 96 - h, x + w, 96), l)
        p.flat(p.rect(x - 1, 96 - h, x + w + 1, 99 - h), d)
    for x, y in ((10, 12), (30, 8), (86, 10), (72, 20), (92, 30), (76, 6), (20, 30)):
        p.flat(p.oval(x, y, 1.3), c('red', 4))


@person('foundry', ['red', 'rust', 'gold'], (c('brick', 0), c('red', 0), c('red', 1), _works))
def ida(m, o):
    f = Face(m, o, 'brown', cx=46, top=24, chin=69, w=.99, jaw=1.0)
    f.skin = [c('brick', 0), c('skin', 1), c('skin', 2), c('skin', 3), c('skin', 4)]
    p = f.p
    # black braid over the shoulder, tail of the bandana
    p.shade(p.blob([(24, 40), (18, 52), (20, 64), (15, 76), (20, 86), (29, 80), (30, 66), (34, 54)]), ramp('ink', 1, 2, 3), R=6)
    for y in (58, 66, 74):
        p.flat(p.line([(17, y - 2), (23, y + 2), (30, y - 2)], 1.2), c('ink', 0))
    red = [c('red', 0), c('red', 1), c('red', 2), c('red', 3), c('red', 4)]
    p.shade(p.blob([(24, 32), (12, 34), (4, 44, 's'), (13, 42), (9, 52, 's'), (20, 46), (28, 40)]), red[1:], R=5)
    f.neck(w=8.5, x=-4)
    f.put()
    p = f.p
    top = [c('ink', 1), c('stone', 1), c('stone', 2), c('stone', 3), c('stone', 4)]
    f.body(top, [(-16, 120), (-10, 92), (4, 82), (26, 76), (44, 80), (62, 77), (82, 83), (94, 94), (104, 120)])
    p.flat(p.blob([(36, 76, 's'), (44, 86), (52, 91), (59, 86), (62, 77, 's'), (50, 81)]), f.skin[2])
    p.flat(p.blob([(36, 76, 's'), (40, 82), (48, 84), (56, 80), (50, 78)]), f.skin[0])
    ap = [c('wood', 0), c('wood', 1), c('wood', 2), c('wood', 3)]                 # leather apron
    p.shade(p.blob([(20, 100, 's'), (26, 92), (38, 91), (52, 95), (66, 91), (74, 93), (80, 100, 's')]), ap, R=6)
    p.shade(p.line([(24, 77), (27, 94)], 6), ap[1:], R=4)
    p.shade(p.line([(68, 78), (71, 94)], 5), ap[1:], R=4)
    p.flat(p.oval(27, 91, 1.8), c('gold', 4))
    p.flat(p.oval(71, 92, 1.6), c('gold', 4))
    f.put()
    p = f.p
    f.ear(y=.53)
    s = f.skin
    h = f.head()
    f.cheek(c('brick', 4), y=.63)
    f.nose(size=1.0, round_=1.2)
    p.flat(p.line([(50, 58), (47, 61), (46, 64)], 1.2, .7), s[1])
    p.flat(p.blob([(32, 55), (38, 54), (42, 58), (37, 60), (33, 60)]) & h, c('ink', 1))       # soot
    p.flat(p.blob([(56, 36), (62, 35), (63, 38), (58, 39)]) & h, c('ink', 1))
    band = p.blob([(22, 42, 's'), (22, 30), (28, 20), (44, 16), (60, 18), (67, 28), (66, 36, 's'), (54, 31.5), (40, 32), (30, 36)])
    f.shadow_of(band, h, dy=2)
    f.put()
    f.nostril()
    f.eyes(h=6.6, w=9, fw=7, iris=c('wood', 3), size=4, fem=True, y=.46, heavy=.3)
    f.mouth(w=15, k=.9, y=.80, low=c('brick', 4), skew=1.0 if m == CALM else 0)
    p = f.p
    p.shade(band, red, R=10, cuts=[.08, .30, .56, .86])
    for pts in ([(48, 17), (36, 24), (27, 36)], [(58, 19), (48, 24), (38, 31)]):
        p.flat(p.line(pts, 1.3, .5) & band, red[1])
    for x, y in ((34, 27), (43, 28), (52, 26), (60, 29), (28, 33)):
        p.flat(p.oval(x, y, 1.2), c('red', 6))
    # the mask, tipped up like a visor
    iron = [c('ink', 0), c('ink', 2), c('ink', 3), c('ink', 4), c('ink', 6)]
    mk = p.blob([(26, 22, 's'), (24, 12), (30, 3), (46, -2), (64, 0), (75, 6), (78, 16), (74, 23, 's'), (62, 20), (44, 19)])
    p.shade(mk, iron, R=11, cuts=[.05, .32, .66, .90])
    p.flat(p.blob([(40, 6, 's'), (66, 6, 's'), (68, 14, 's'), (40, 13.4, 's')]), c('ink', 0))
    p.flat(p.poly([(42, 7.6), (64, 7.6), (65.4, 12.4), (42, 12)]), c('red', 2))
    p.flat(p.poly([(56, 7.6), (61, 7.6), (57, 12.3), (52, 12.2)]), c('red', 4))
    p.shade(p.oval(27, 24, 4), ramp('ink', 1, 4, 6), R=4)
    f.put()
    f.brows(y=.325, col=c('ink', 1), thick=3, w=11, fw=8, arch=1.4)
    return f.out


# --- Vivi: loud

def _neon(p, d, m, l):
    for k, col in enumerate((c('pink', 2), c('purple', 3), c('cyan', 2))):
        x = 4 + k * 5
        p.flat(p.line([(x, -4), (x, 40), (x + 40, 100)], 2, smooth=False), col)
        p.flat(p.line([(92 - k * 5, -4), (92 - k * 5, 50), (70 - k * 5, 100)], 2, smooth=False), col)


@person('neon', ['pink', 'purple', 'cyan'], (c('purple', 0), c('purple', 1), c('purple', 2), _neon))
def vivi(m, o):
    f = Face(m, o, 'pale', cx=46, top=21, chin=66, w=.95, jaw=.86)
    p = f.p
    hair = [c('pink', 1), c('pink', 2), c('pink', 3), c('pink', 4), c('pink', 5)]
    p.shade(p.blob([(44, 14), (26, 18), (17, 34), (15, 52), (17, 68, 's'), (28, 66), (40, 68, 's'), (52, 40)]), hair[:3], R=10)
    p.shade(p.blob([(60, 34), (68, 44), (68, 58), (63, 66, 's'), (58, 60)]), hair[:3], R=8)
    f.neck(w=7, x=-3)
    f.put()
    p = f.p
    jk = [c('ink', 3), c('ink', 6), c('ink', 7), c('ink', 8), c('ink', 9)]
    f.body(jk, [(-12, 120), (-4, 94), (8, 84), (26, 78), (44, 80), (60, 78), (78, 84), (90, 95), (100, 120)])
    for off, col in ((0, c('cyan', 3)), (5, c('pink', 3))):
        p.flat(p.line([(-2, 100 + off), (10, 90 + off), (26, 83 + off), (34, 81 + off)], 3) & (p.a > 0), col)
        p.flat(p.line([(90, 100 + off), (82, 90 + off), (70, 82 + off)], 3) & (p.a > 0), col)
    p.shade(p.blob([(28, 80), (30, 69, 's'), (38, 72), (47, 79), (58, 76), (64, 71, 's'), (68, 80), (58, 88), (46, 90), (34, 88)]), [c('ink', 1), c('ink', 2), c('ink', 3)], R=5)
    p.flat(p.line([(31, 74), (40, 80), (50, 82), (62, 77)], 1.4), c('pink', 4))
    p.flat(p.line([(50, 84), (51, 104)], 1.6), c('ink', 3))
    p.flat(p.rect(49, 88, 52.5, 92), c('gold', 4))
    f.put()
    p = f.p
    h = f.head()
    f.cheek(c('pink', 5), y=.62)
    f.nose(size=.78)
    fr = p.blob([(46, 12), (62, 15), (69, 28), (69, 42), (66.5, 50, 's'), (64, 40), (64, 35, 's'), (54, 36.5), (40, 36, 's'), (36, 44), (34, 58), (29, 69, 's'), (17, 66, 's'), (16, 46), (20, 28), (30, 15)])
    f.shadow_of(fr, h, dy=2)
    f.put()
    f.nostril()
    f.eyes(h=7.6, w=10, fw=8, fem=True, iris=c('purple', 4), size=5, y=.475, lash=c('ink', 0), lid=c('purple', 3))
    f.mouth(w=13, k=1.0, y=.79, lip=c('pink', 2), low=c('pink', 4), skew=1.4 if m in (CALM, HAPPY) else 0)
    if o:       # gum
        dots(f.out, f.cx + 3, f.y(.79) + 1, ['gg', 'gg'], {'g': c('pink', 4)})
    p = f.p
    p.shade(fr, hair, R=10, cuts=[.06, .30, .58, .90])
    for pts in ([(48, 13), (32, 22), (24, 40), (22, 62)], [(54, 14), (44, 22), (41, 34)], [(60, 16), (58, 26), (58, 35)]):
        p.flat(p.line(pts, 1.4, .5) & fr, hair[0])
    p.flat(p.blob([(24, 32), (30, 24), (42, 20), (42, 23), (33, 27), (27, 35)]) & fr, c('pink', 6))
    p.flat(p.line([(50, 21), (58, 21.5), (64, 25)], 2.2, 1) & fr, c('pink', 6))
    # star clip
    p.flat(p.poly([(58, 25), (60, 29), (64, 29.4), (61, 32), (62, 36), (58, 34), (54.6, 36), (55.4, 32), (52.4, 29.4), (56.4, 29)]), c('cyan', 5))
    f.put()
    f.brows(y=.34, col=c('pink', 1), thick=2, w=9, fw=6, arch=1.4)
    for x, y in ((25, 60), (25, 61), (25, 62)):
        dot(f.out, x, y, c('gold', 5))
    return f.out


# --- Sol: it is always five o'clock

def _sun(p, d, m, l):
    s = p.oval(50, 46, 40)
    p.flat(s, l)
    for y, t in ((44, 1.6), (52, 2.4), (60, 3.2), (69, 4), (79, 5)):
        p.flat(p.rect(0, y, 96, y + t), d)


@person('beach', ['coral', 'gold', 'cyan'], (c('purple', 1), c('purple', 1), c('coral', 0), _sun))
def sol(m, o):
    f = Face(m, o, 'tan', cx=46, top=21, chin=69, w=.98, jaw=.98)
    f.skin = [c('brick', 1), c('brick', 2), c('rust', 3), c('rust', 4), c('rust', 5)]
    p = f.p
    hair = [c('rust', 2), c('gold', 2), c('sand', 3), c('sand', 4), c('sand', 5)]
    p.shade(p.blob([(44, 14), (27, 17), (17, 32), (17, 46), (12, 58), (16, 70), (11, 80, 's'), (24, 80), (34, 76), (48, 50)]), hair[:4], R=9)
    p.shade(p.blob([(62, 40), (68, 52), (67, 64), (71, 74, 's'), (62, 73), (56, 60)]), hair[:4], R=8)
    f.neck(w=8.5, x=-3)
    f.put()
    p = f.p
    sh = [c('cyan', 1), c('cyan', 2), c('cyan', 3), c('cyan', 4)]
    f.body(sh, [(-16, 120), (-8, 93), (6, 83), (26, 77), (44, 80), (62, 77), (80, 83), (92, 94), (102, 120)])
    b = p.a > 0
    for x, y, r in ((8, 90, 5), (24, 93, 4.4), (72, 87, 4.6), (86, 95, 5)):         # hibiscus
        for k in range(5):
            t = k * 2 * np.pi / 5 + x
            p.flat(p.oval(x + np.cos(t) * r * .62, y + np.sin(t) * r * .62, r * .52) & b, c('coral', 4))
        p.flat(p.oval(x, y, r * .34) & b, c('gold', 4))
    p.flat(p.blob([(35, 76, 's'), (42, 88), (50, 100, 's'), (56, 100, 's'), (61, 88), (63, 77, 's'), (50, 81)]), f.skin[2])
    p.flat(p.blob([(35, 76, 's'), (39, 83), (48, 86), (56, 82), (50, 78)]), f.skin[0])
    p.shade(p.blob([(22, 82), (27, 74, 's'), (36, 74, 's'), (42, 86), (48, 100, 's'), (36, 94, 's')]), sh[1:], R=5)
    p.shade(p.blob([(58, 100, 's'), (61, 87), (64, 75, 's'), (71, 77, 's'), (74, 84), (68, 94, 's')]), sh[1:], R=5)
    p.flat(p.line([(40, 82), (48, 91), (58, 84)], 1.2), c('sand', 5))
    p.flat(p.poly([(47, 90), (51, 90), (49.4, 96)]), c('ink', 9))                    # shark tooth
    f.put()
    p = f.p
    h = f.head()
    s = f.skin
    f.cheek(c('brick', 4), y=.65, r=3)
    f.nose(size=1.0)
    p.flat(p.line([(50, 58), (47, 61), (46, 65)], 1.2, .7), s[1])
    p.flat((p.blob([(33, 60), (40, 63), (48, 66.5), (54, 65.5), (60, 62), (62, 63), (58, 72), (48, 73), (38, 69)]) & h) & ~p.oval(52.5, 60, 9, 4.4), c('rust', 2))   # stubble
    fr = p.blob([(46, 12), (60, 14), (68, 25), (68, 38), (71, 48, 's'), (64, 42), (61, 32), (54, 25, 's'), (44, 32), (36, 38), (33, 50), (28, 62), (30, 74, 's'), (18, 70), (20, 56), (16, 44), (19, 26), (30, 14)])
    f.shadow_of(fr, h, dy=2)
    f.put()
    f.nostril()
    low = 4.5 if m == WORRIED else 0
    if m == WORRIED:
        f.eyes(h=7, w=9, fw=7, iris=c('cyan', 3), size=4, y=.42)
    f.mouth(w=16, k=1.05, y=.80, x=6.5, low=c('brick', 5), skew=1.3 if m == CALM else 0)
    p = f.p
    p.shade(fr, hair, R=9, cuts=[.06, .32, .60, .88])
    for pts in ([(48, 13), (32, 24), (25, 42), (24, 66)], [(54, 14), (42, 22), (33, 36), (27, 56)], [(58, 15), (64, 26), (66, 38)]):
        p.flat(p.line(pts, 1.5, .5) & fr, hair[0])
    p.flat(p.line([(44, 16), (29, 27), (22, 44)], 1.8, .6) & fr, c('sand', 6))
    if m == ANGRY:      # shades up, for once
        gy, tilt = 25, -1
    else:
        gy, tilt = f.y(.45) + low, 0
    f.put()
    if m == ANGRY:
        f.eyes(h=6.4, w=9, fw=7, iris=c('cyan', 3), size=4, y=.455)
    p = f.p
    for x, r in ((41, 7.6), (58, 6.2)):
        g = p.blob([(x - r, gy - 4.6, 's'), (x, gy - 5.4), (x + r, gy - 4.6, 's'), (x + r * .86, gy + 2), (x + 1, gy + 5.6), (x - r * .8, gy + 3)])
        p.flat(p.grow(g, .9), c('ink', 1))
        p.flat(g, c('purple', 1))
        p.flat(g & p.rect(0, gy - 1.6, 96, gy + 9), c('coral', 1))
        p.flat(g & p.rect(0, gy + 1.0, 96, gy + 9), c('coral', 3))
        p.flat(g & p.rect(0, gy + 3.2, 96, gy + 9), c('gold', 4))
        p.flat(g & p.line([(x - r * .5, gy + 1), (x + r * .1, gy - 5)], 1.7), c('coral', 6))
    p.flat(p.line([(47, gy - 3.6), (53, gy - 3.6)], 1.8), c('ink', 1))
    if m != ANGRY:
        p.flat(p.line([(34, gy - 3), (27, gy - 1.6)], 1.8), c('ink', 1))
    f.put()
    f.brows(y=.30 if m != ANGRY else .33, col=c('gold', 1), light=c('gold', 2), thick=2, w=11, fw=8, arch=1.6)
    return f.out


# --- Hank: a cap, a moustache, and very little else to say

def _mesa(p, d, m, l):
    p.flat(p.blob([(-6, 100, 's'), (-6, 52, 's'), (12, 50, 's'), (16, 64), (26, 72, 's'), (26, 100, 's')]), l)
    p.flat(p.blob([(74, 100, 's'), (76, 60, 's'), (80, 44, 's'), (100, 42, 's'), (102, 100, 's')]), l)
    p.flat(p.rect(0, 84, 96, 97), l)
    for x, y in ((10, 12), (22, 26), (86, 10), (74, 22), (92, 28)):
        p.flat(p.rect(x, y, x + 1.6, y + 1.6), c('gold', 3))


@person('desert', ['gold', 'sand', 'rust'], (c('brick', 0), c('rust', 0), c('brick', 1), _mesa))
def hank(m, o):
    f = Face(m, o, 'ruddy', cx=45, top=21, chin=70, w=1.03, jaw=1.10)
    p = f.p
    s = f.skin
    hair = [c('rust', 1), c('rust', 2), c('rust', 3)]
    p.shade(p.blob([(30, 28), (23, 36), (21, 50), (22, 60, 's'), (30, 62), (36, 54), (40, 36)]), hair, R=8)
    f.neck(w=11, x=-4)
    f.put()
    p = f.p
    dn = [c('navy', 0), c('navy', 1), c('navy', 2), c('navy', 3), c('navy', 4)]
    f.body(dn, [(-20, 120), (-14, 91), (0, 81), (24, 75), (44, 78), (64, 76), (84, 81), (98, 92), (108, 120)])
    p.flat(p.blob([(33, 74, 's'), (42, 88), (50, 102), (58, 102), (62, 88), (65, 76, 's'), (50, 80)]), c('ink', 8))
    p.flat(p.blob([(36, 78), (44, 84), (52, 86), (60, 80), (50, 80)]), c('ink', 5))
    wool = ramp('sand', 1, 3, 5)                                                    # sheepskin collar
    p.shade(p.blob([(16, 86), (22, 72, 's'), (32, 71), (40, 82), (49, 102, 's'), (32, 98)]), wool, R=6)
    p.shade(p.blob([(58, 102, 's'), (62, 86), (66, 74, 's'), (76, 75), (80, 86), (70, 99)]), wool, R=6)
    for x, y in ((24, 80), (30, 86), (34, 93), (27, 90), (70, 82), (72, 90), (66, 94)):
        p.flat(p.oval(x, y, 1.6, 1.0), wool[0])
    f.put()
    p = f.p
    f.ear(y=.53, r=5)
    h = f.head()
    f.cheek(c('red', 4), y=.61, r=3.4)
    f.nose(size=1.18, round_=1.3)
    p.flat(p.line([(35, 50.6), (40, 52.6), (46, 51)], 1.3, .8), s[1])
    for y in (43, 46, 49):
        p.flat(p.line([(33, 45.6), (28, y)], 1.1), s[1])
    bill = p.blob([(36, 30, 's'), (50, 26), (66, 25), (80, 28), (87, 34, 's'), (78, 34), (64, 32), (50, 32)])
    f.shadow_of(p.blob([(24, 32, 's'), (50, 26), (66, 26), (74, 32), (66, 34), (40, 34)]) | bill, h, dy=3.4, dx=-1)
    f.put()
    f.nostril()
    f.eyes(h=5.0, w=9, fw=7, iris=c('navy', 5), size=4, y=.475, heavy=.4)
    f.mouth(w=13, k=.6, y=.845, x=6, low=s[3])
    f.brows(y=.37, col=c('rust', 2), light=c('rust', 3), thick=3, w=11, fw=8, arch=.8, k=.9)
    p = f.p
    my = f.y(.695) - (1.4 if m == HAPPY else 0)
    tash = [c('rust', 1), c('rust', 2), c('rust', 3), c('rust', 5)]
    # the moustache: goes all the way down
    for pts in ([(52, my - 1), (45, my), (38, my + 3), (34, my + 9), (34, my + 17, 's'), (39, my + 16, 's'), (40, my + 9), (46, my + 6), (52, my + 5)],
                [(52, my - 1), (58, my), (62, my + 3), (64.5, my + 9), (64, my + 17, 's'), (60, my + 16, 's'), (59.6, my + 9), (56, my + 6), (52, my + 5)]):
        t = p.blob(pts)
        p.shade(t, tash, R=4.4, cuts=[.08, .44, .86])
        p.flat(p.line(pts[1:5], 1.0, .5) & t, tash[0] if pts[4][0] < 50 else tash[2])
    # trucker cap
    cr = p.blob([(22, 32, 's'), (22, 20), (29, 10), (44, 6), (58, 9), (66, 18), (67, 29, 's'), (50, 28), (36, 31)])
    p.shade(cr, [c('red', 0), c('red', 1), c('red', 2), c('red', 3)], R=12, cuts=[.12, .44, .84])
    fr = p.blob([(42, 6.4, 's'), (58, 9), (66, 18), (67, 29, 's'), (54, 28), (42, 29.6, 's'), (39, 18)])
    p.shade(fr, [c('sand', 2), c('sand', 4), c('sand', 5), c('sand', 6)], R=11, cuts=[.12, .5, .88])
    for y in (13, 18, 23, 28):                                                      # mesh
        p.flat(p.line([(22, y + 2), (39, y - 1)], .9) & cr & ~fr, c('red', 0))
    p.flat(p.oval(54.5, 19, 6.2, 5.4), c('red', 2))
    p.flat(p.poly([(50, 21.6), (54.5, 14.6), (59, 21.6)]), c('gold', 5))
    p.shade(bill, [c('red', 1), c('red', 2), c('red', 3), c('red', 4)], R=4, cuts=[.1, .5, .9])
    p.flat(p.line([(37, 31), (50, 28.6), (66, 28), (80, 31)], .9), c('red', 5))
    f.put()
    return f.out


# --- Dr. Fern: plants, and the leaf that lights his chin

def _leaves(p, d, m, l):
    for x, y, a_, r in ((8, 20, .6, 15), (4, 48, -.4, 13), (88, 18, 2.4, 15), (92, 46, 2.9, 13), (16, 4, 1.2, 12), (80, 4, 1.9, 11)):
        p.flat(p.oval(x, y, r, r * .36, a_), l)
        p.flat(p.line([(x - np.cos(a_) * r, y - np.sin(a_) * r), (x + np.cos(a_) * r, y + np.sin(a_) * r)], 1.1), d)


@person('garden', ['leaf', 'teal', 'olive'], (c('leaf', 0), c('teal', 0), c('leaf', 1), _leaves))
def fern(m, o):
    f = Face(m, o, 'brown', cx=45, top=22, chin=67, w=.95, jaw=.90)
    p = f.p
    s = f.skin
    hair = [c('ink', 1), c('ink', 2), c('purple', 1), c('purple', 3)]
    p.shade(p.blob([(42, 12), (26, 12), (18, 22), (12, 30, 's'), (17, 34), (12, 44, 's'), (19, 46), (17, 56, 's'), (28, 58), (44, 44)]), hair, R=9)
    f.neck(w=7, x=-3)
    f.put()
    p = f.p
    coat = [c('ink', 3), c('ink', 5), c('stone', 5), c('stone', 6), c('ink', 9)]
    f.body(coat, [(-8, 120), (0, 96), (10, 88), (26, 82), (44, 82), (60, 82), (76, 87), (88, 97), (96, 120)], bias=-.02)
    p.flat(p.line([(22, 88), (30, 100)], 1.4), coat[0])
    sc = [c('leaf', 1), c('leaf', 2), c('leaf', 3), c('leaf', 4)]
    p.shade(p.blob([(24, 78), (27, 69), (38, 72), (50, 76), (62, 71), (68, 76), (67, 84), (52, 90), (34, 88)]), sc, R=6)
    p.shade(p.blob([(30, 84, 's'), (42, 88), (41, 104, 's'), (28, 104, 's')]), sc, R=5)
    for pts in ([(28, 75), (40, 81), (54, 82), (66, 76)], [(30, 80), (42, 86), (56, 86)]):
        p.flat(p.line(pts, 1.2, .8), sc[0])
    f.put()
    p = f.p
    f.ear(y=.53)
    h = f.head()
    f.cheek(c('brick', 4), y=.65)
    f.nose(size=.95)
    fr = p.blob([(46, 10), (60, 12), (67, 20), (72, 24, 's'), (67, 28), (67, 36, 's'), (61, 30), (56, 34, 's'), (50, 28), (44, 35, 's'), (39, 31), (34, 40, 's'), (30, 40), (27, 50, 's'), (21, 42), (19, 26), (28, 13)])
    f.shadow_of(fr, h, dy=2)
    f.put()
    f.nostril()
    f.eyes(h=7, w=8, fw=6, iris=c('wood', 2), size=4, y=.475, near=-4, far=12)
    f.mouth(w=11, k=.9, y=.80, x=6.5, low=c('brick', 4), skew=.4)
    p = f.p
    gy = f.y(.475) + .5
    for x, r in ((41.4, 7.8), (57.6, 6.6)):     # round glasses
        ring = p.oval(x, gy, r + .5, 8.2) & ~p.oval(x, gy, r - .8, 6.9)
        p.flat(ring, c('gold', 2))
        p.flat(ring & p.rect(x, gy - 9, x + 9, gy), c('gold', 5))
    p.flat(p.line([(48.8, gy - 1), (51.4, gy - 1.6)], 1.4), c('gold', 3))
    p.flat(p.line([(34, gy - 1), (27, gy + 1)], 1.4), c('gold', 2))
    p.shade(fr, hair, R=9, cuts=[.12, .5, .84])
    for pts in ([(48, 12), (38, 20), (34, 34)], [(56, 13), (52, 20), (50, 27)], [(36, 13), (26, 24), (24, 38)]):
        p.flat(p.line(pts, 1.4, .5) & fr, hair[0])
    for pts in ([(28, 14), (22, 8, 's'), (33, 11)], [(44, 12), (43, 4, 's'), (50, 10)], [(56, 12), (62, 6, 's'), (61, 14)]):
        p.shade(p.blob([(*q[:2], 's') if len(q) > 2 else q for q in pts]), hair[1:], R=4)
    f.put()
    f.brows(y=.30, col=c('ink', 1), thick=2, w=9, fw=7, arch=1.6, near=-4)
    # his leaf, held up by a stem
    p = f.p
    ly = [0, -3, 2, 0][m]
    p.flat(p.line([(76, 100), (77, 88 + ly), (80, 80 + ly)], 1.6), c('leaf', 4))
    lf = p.blob([(79, 83 + ly, 's'), (74, 76 + ly), (76, 66 + ly), (84, 57 + ly, 's'), (89, 67 + ly), (87, 77 + ly)])
    p.flat(p.grow(lf, 2.2), c('leaf', 3))
    p.flat(lf, c('leaf', 5))
    p.flat(p.blob([(80, 81 + ly, 's'), (78, 75 + ly), (79.6, 67 + ly), (84, 61 + ly, 's'), (86, 68 + ly), (84, 76 + ly)]), c('leaf', 6))
    p.flat(p.line([(79.5, 82 + ly), (81.5, 72 + ly), (83.6, 60 + ly)], 1.0), c('leaf', 4))
    f.put()
    a = f.out       # its light catches the far edge of the scarf and the coat
    for y in range(70, 96):
        xs = np.nonzero(a[y, :72])[0]
        if len(xs):
            for x in range(xs[-1] - 1, xs[-1] + 1):
                dot(a, x, y, c('leaf', 5))
    return a


# --- Nino: bread

def _oven(p, d, m, l):
    p.flat(p.blob([(8, 100, 's'), (8, 44), (22, 14), (50, 4), (78, 14), (92, 44), (92, 100, 's')]), l)
    p.flat(p.blob([(16, 100, 's'), (16, 48), (28, 22), (50, 13), (72, 22), (84, 48), (84, 100, 's')]), m)
    for x in (4, 22, 50, 74, 92):
        p.flat(p.line([(x, 0), (50 + (x - 50) * .8, 16 + abs(x - 50) * .5)], 1.2), d)


@person('old', ['gold', 'rust', 'sand'], (c('brick', 0), c('rust', 1), c('brick', 1), _oven))
def nino(m, o):
    f = Face(m, o, 'light', cx=46, top=25, chin=71, w=1.10, jaw=1.16)
    f.skin = [c('brick', 1), c('brick', 3), c('skin', 3), c('skin', 4), c('skin', 5)]
    s = f.skin
    p = f.p
    hair = ramp('ink', 0, 1, 2)
    p.shade(p.blob([(32, 28), (24, 36), (22, 48), (24, 56, 's'), (32, 56), (40, 40)]), hair, R=7)
    f.neck(w=12, x=-4)
    f.put()
    p = f.p
    wt = [c('stone', 3), c('stone', 5), c('stone', 6), c('sand', 6)]
    f.body(wt, [(-18, 120), (-12, 92), (2, 83), (24, 77), (44, 80), (64, 78), (84, 83), (98, 94), (108, 120)])
    p.shade(p.blob([(26, 82), (30, 73), (42, 80), (54, 81), (64, 75), (70, 82), (58, 90), (50, 100, 's'), (40, 90)]), ramp('red', 1, 2, 3, 4), R=5)      # neckerchief
    p.flat(p.line([(34, 80), (44, 85), (56, 85)], 1.2), c('red', 1))
    for x, y in ((66, 94), (18, 93)):
        p.shade(p.oval(x, y, 2), ramp('stone', 2, 4), R=3)
    f.put()
    p = f.p
    f.ear(y=.51, r=5, x=-19)
    h = f.head_mask() | p.blob([(26, 54), (30, 66), (40, 73 + o), (54, 73 + o), (63, 67), (66, 56), (50, 48)])
    p.shade(h, s[1:5], R=17, soft=2.2, cuts=[.20, .50, .93])
    f.cheek(c('red', 4), y=.63, r=4.4)
    f.nose(size=1.05, round_=1.5)
    p.flat(p.line([(38, 69), (46, 71.4), (56, 70)], 1.2, .6), s[1])                   # second chin
    hat = p.blob([(22, 34, 's'), (23, 26), (44, 22), (66, 25), (67, 34, 's'), (54, 31), (38, 31)])
    f.shadow_of(hat, h, dy=2.4)
    p.flat(p.blob([(33, 58), (40, 57), (41, 61), (34, 63)]) & h, c('sand', 6))         # flour
    p.flat(p.oval(61.6, 49, 2.4, 1.4), c('sand', 6))
    f.put()
    f.nostril()
    f.eyes(h=7, w=9, fw=7, iris=c('wood', 1), size=5, y=.45)
    f.mouth(w=15, k=1.1, y=.80, x=7, low=c('brick', 5))
    p = f.p
    puff = [c('stone', 3), c('stone', 5), c('stone', 6), c('sand', 6)]
    t = p.blob([(24, 28), (15, 21), (14, 11), (23, 4), (32, 5), (40, -1), (54, -1), (61, 4), (71, 5), (78, 13), (74, 22), (66, 28), (44, 25)])
    p.shade(t, puff, R=9, cuts=[.12, .5, .84])
    for pts in ([(30, 25), (27, 15), (31, 7)], [(43, 23), (41, 12), (44, 3)], [(56, 24), (58, 12), (61, 6)]):
        p.flat(p.line(pts, 1.5, .5), puff[0])
    p.shade(hat, puff, R=6, cuts=[.12, .5, .9])
    p.flat(p.line([(23, 27), (44, 23.6), (66, 26.4)], 1.2), puff[0])
    f.put()
    f.brows(y=.325, col=c('ink', 1), thick=3, w=11, fw=8, arch=2.0)
    p = f.p
    return f.out


# --- the police radio: a set on a dashboard, all needle and crackle

def _none(p, d, m, l):
    pass


@person('downtown', ['navy', 'ink', 'ice'], (c('navy', 0), c('navy', 1), c('navy', 2), _none))
def dispatch(m, o):
    p = Paint(N, N)
    body = [c('ink', 1), c('ink', 2), c('ink', 3), c('ink', 4), c('ink', 6)]
    p.shade(p.line([(74, 26), (80, 2)], 2.6, 1.8), ramp('ink', 3, 6), R=2)
    p.shade(p.oval(80, 3, 2.4), ramp('red', 2, 4), R=2)
    b = p.blob([(12, 26, 's'), (16, 22, 's'), (80, 22, 's'), (84, 26, 's'), (84, 78, 's'), (80, 82, 's'), (16, 82, 's'), (12, 78, 's')])
    p.shade(b, body, R=5, cuts=[.1, .35, .66, .92])
    p.flat(p.rect(18, 82, 28, 86) | p.rect(68, 82, 78, 86), c('ink', 1))
    # the window it draws its voice in
    p.flat(p.rect(18, 28, 78, 50), c('ink', 0))
    p.flat(p.rect(20, 30, 76, 48), c('navy', 1))
    for x in range(26, 76, 8):
        p.flat(p.rect(x, 30, x + 1, 48), c('navy', 2))
    p.flat(p.rect(20, 38.5, 76, 39.5), c('navy', 2))
    a = p.down()
    amp = [3, 4, 5, 7][m] if o else [1, 1, 1.6, 2][m]
    col = [c('ice', 3), c('cyan', 5), c('gold', 4), c('red', 4)][m]
    last = None
    for x in range(20, 76):
        u = (x - 48) / 28
        env = (1 - u * u) ** .5
        f_ = [.55, .42, .9, 1.3][m]
        y = 39 + env * amp * (np.sin(x * f_) * .7 + np.sin(x * f_ * 2.7 + 1) * .45)
        y = int(round(np.clip(y, 31, 47)))
        for yy in range(min(y, last if last is not None else y), max(y, last if last is not None else y) + 1):
            dot(a, x, yy, col)
        last = y
    p = Paint(N, N)
    for j in range(4):                      # grille
        p.flat(p.rect(18, 56 + j * 5.6, 50, 58.6 + j * 5.6), c('ink', 0))
        p.flat(p.rect(18, 58.6 + j * 5.6, 50, 59.5 + j * 5.6), c('ink', 5))
    p.shade(p.oval(66, 66, 9), [c('ink', 1), c('ink', 4), c('ink', 6)], R=6)      # knob
    p.flat(p.oval(66, 66, 5.6), c('ink', 3))
    t = [-.9, -.4, .3, 1.0][m]
    p.flat(p.line([(66, 66), (66 + np.sin(t) * 7, 66 - np.cos(t) * 7)], 1.8), c('ink', 9))
    led = c('red', 4) if o else c('red', 1)
    p.flat(p.oval(56, 56, 2.2), c('ink', 0))
    p.flat(p.oval(56, 56, 1.5), led)
    p.flat(p.oval(78, 56, 1.5), c('navy', 5) if o and m == ANGRY else c('navy', 3))
    a = over(a, p.down())
    if o:
        p = Paint(N, N)                     # crackle
        for x, y, r in ((80, 3, 7), (80, 3, 11)):
            ring = p.oval(x, y, r) & ~p.oval(x, y, r - 1.2) & (p.rect(0, 0, 76, 12) | p.rect(84, -10, 100, 12))
            p.flat(ring, c('navy', 5))
        a = over(a, p.down())
    return a


# --- Voss Power: an eye that wants to help

def _rays(p, d, m, l):
    for k in range(12):
        t = k * np.pi / 6 + .13
        p.flat(p.poly([(48, 48), (48 + 90 * np.cos(t), 48 + 90 * np.sin(t)), (48 + 90 * np.cos(t + .22), 48 + 90 * np.sin(t + .22))]) & ~p.oval(50, 44, 42), l)


@person('downtown', ['cyan', 'ink', 'ice'], (c('ink', 0), c('ink', 1), c('ink', 1), _rays))
def voice(m, o):
    p = Paint(N, N)
    wh = [c('ink', 5), c('ink', 7), c('ink', 8), c('ink', 9)]
    p.shade(p.blob([(34, 74, 's'), (62, 74, 's'), (68, 104, 's'), (28, 104, 's')]), wh, R=6)
    p.flat(p.rect(30, 88, 66, 90), c('cyan', 4))
    p.shade(p.oval(48, 44, 37), wh, R=16, cuts=[.12, .5, .86])
    p.flat(p.oval(48, 44, 30.5), c('ink', 5))
    p.flat(p.oval(48, 44, 29), c('ink', 0))
    # the eye
    glow = [c('cyan', 5), c('cyan', 6), c('ice', 4), c('red', 5)][m]
    soft = [c('cyan', 3), c('cyan', 4), c('ice', 2), c('red', 3)][m]
    r = 13 if o else 11.5
    if m == HAPPY:
        eye_ = p.oval(48, 50, 20, 19) & ~p.oval(48, 56, 20, 17) & p.rect(20, 20, 76, 54)
        p.flat(p.grow(eye_, 1.6), soft)
        p.flat(eye_, glow)
        if o:
            for x in (28, 68):
                p.flat(p.oval(x, 56, 3, 2), c('pink', 4))
    else:
        cut = p.rect(0, 0, 96, 96)
        if m == ANGRY:
            cut = p.poly([(0, 28), (48, 41), (96, 28), (96, 96), (0, 96)])
        rr = r * (.72 if m == WORRIED else 1)
        dy = 2 if m == WORRIED else 0
        p.flat(p.oval(48, 44 + dy, r + 8, r + 8) & ~p.oval(48, 44 + dy, r + 6.4, r + 6.4) & cut, soft)
        p.flat(p.oval(48, 44 + dy, rr + 2, rr + 2) & cut, soft)
        p.flat(p.oval(48, 44 + dy, rr, rr) & cut, glow)
        p.flat(p.oval(48, 44 + dy, rr * .42, rr * .42) & cut, c('ink', 0))
        p.flat(p.oval(52, 40 + dy, 2.4, 2.4) & cut, c('ink', 9))
    # speaker slots light up when it talks
    n = 7
    for k in range(n):
        x = 30 + k * 6
        tall = (2.6 - abs(k - 3) * .5) if o else .8
        p.flat(p.rect(x - 1.1, 66 - tall, x + 1.1, 66 + tall), glow if o else soft)
    a = p.down()
    return a


def sheet(name):
    fn, region, keycols, (d, mid, l, draw) = PEOPLE[name]
    out = np.zeros((N * 2, N * 4), np.int32)
    bg = backdrop(d, mid, l, draw)
    for row in range(2):
        for m in range(4):
            a = fn(m, bool(row))
            out[row * N:row * N + N, m * N:m * N + N] = a if getattr(fn, 'raw', False) else finish(a, key(region), keycols, bg)
    return out


if __name__ == '__main__':
    total = 0
    for who in sys.argv[1:] or PEOPLE:
        total += save(os.path.join(OUT, who + '.png'), sheet(who))
    print('portraits', total // 1024, 'KB')

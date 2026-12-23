"""Small solid models and the camera that turns them into pixel art.

A Model is a block of voxels in car space: x forward, y to the right, z up, all in
final art pixels (R voxels per pixel). Vehicles are built by adding rounded solids
and painting materials onto them. render() looks at the model with the game's
projection, screen = (x, y - z), and clean() turns the samples into pixels: each
pixel takes the material that wins a weighted vote, never an average, so windows,
lamps and door lines stay crisp shapes at any heading.
"""
import math

import numpy as np
from scipy.ndimage import gaussian_filter

from atlas import Sprite
from palette import c, paint1, paint2

HEADINGS = list(range(36, 48)) + list(range(0, 13))

# ---------------------------------------------------------------- materials
# five colours each: outline, dark, side, top, highlight
MATS = {}
ORDER = []


def mat(name, cols, gloss=0.3, glow=None, weight=1.0, mains=False, flat=False):
    MATS[name] = dict(cols=[tuple(int(v) for v in k) for k in cols], gloss=gloss, glow=glow, weight=weight,
                      mains=mains, flat=flat)
    if name not in ORDER:
        ORDER.append(name)


def ramp(name, base, gloss=0.3, weight=1.0, as_=None, **kw):
    """A material from a palette ramp whose side faces sit at step `base`."""
    mat(as_ or f'{name}{base}', [c(name, 0), c(name, base - 1), c(name, base), c(name, base + 1), c(name, base + 2)],
        gloss, weight=weight, **kw)


mat('empty', [(0, 0, 0)] * 5, 0)
# the engine's paint() is at full colour near 188 and leans to white above that
PK = [56, 108, 150, 188, 222]
mat('p1', [paint1(v) for v in PK], 0.5)
mat('p2', [paint2(v) for v in PK], 0.5)
mat('p1line', [paint1(v) for v in (56, 84, 100, 130, 156)], 0.4, weight=1.9)
mat('p2line', [paint2(v) for v in (56, 84, 100, 130, 156)], 0.4, weight=1.9)
mat('p2hot', [paint2(v) for v in PK], 0.5, weight=1.7)
mat('p1hot', [paint1(v) for v in PK], 0.5, weight=1.7)
mat('p1hi', [paint1(v) for v in (56, 160, 222, 230, 240)], 0.5, weight=1.3)
mat('glass', [c('navy', 0), c('navy', 0), c('navy', 1), c('navy', 1), c('navy', 2)], 0.8, weight=1.35)
mat('glasshi', [c('navy', 0), c('navy', 3), c('navy', 4), c('navy', 4), c('navy', 5)], 0.8, weight=1.5)
mat('glassblk', [c('ink', 0), c('ink', 0), c('ink', 1), c('ink', 1), c('ink', 2)], 0.8, weight=1.35)
mat('glassblkhi', [c('ink', 0), c('ink', 3), c('ink', 4), c('ink', 4), c('ink', 5)], 0.8, weight=1.5)
mat('chrome', [c('ink', 1), c('ink', 4), c('ink', 6), c('ink', 7), c('ink', 9)], 0.8, weight=1.5)
mat('steel', [c('ink', 1), c('ink', 4), c('ink', 6), c('ink', 7), c('ink', 8)], 0.6)
mat('steelline', [c('ink', 1), c('ink', 3), c('ink', 4), c('ink', 5), c('ink', 6)], 0.5, weight=1.8)
mat('black', [c('ink', 0), c('ink', 0), c('ink', 1), c('ink', 2), c('ink', 3)], 0.3)
mat('trim', [c('ink', 0), c('ink', 1), c('ink', 2), c('ink', 3), c('ink', 4)], 0.3, weight=1.3)
mat('dark', [c('ink', 0), c('ink', 2), c('ink', 3), c('ink', 4), c('ink', 5)], 0.4)
mat('tyre', [c('ink', 0), c('ink', 1), c('ink', 1), c('ink', 2), c('ink', 3)], 0.1, weight=1.1)
mat('hub', [c('ink', 1), c('ink', 5), c('ink', 7), c('ink', 8), c('ink', 8)], 0.6, weight=1.7)
mat('hubdark', [c('ink', 0), c('ink', 3), c('ink', 4), c('ink', 5), c('ink', 6)], 0.5, weight=1.5)
mat('hubgold', [c('gold', 0), c('gold', 1), c('gold', 3), c('gold', 4), c('gold', 5)], 0.6, weight=1.7)
mat('whitewall', [c('ink', 3), c('ink', 7), c('ink', 8), c('ink', 9), c('ink', 9)], 0.2, weight=1.6)
mat('white', [c('ink', 2), c('ink', 6), c('ink', 7), c('ink', 8), c('ink', 9)], 0.5)
mat('voss', [c('ink', 2), c('ink', 7), c('ink', 8), c('ink', 9), c('ink', 9)], 0.5)
mat('vossline', [c('ink', 2), c('ink', 5), c('ink', 6), c('ink', 7), c('ink', 7)], 0.4, weight=1.8)
mat('whiteline', [c('ink', 2), c('ink', 5), c('ink', 6), c('ink', 7), c('ink', 7)], 0.4, weight=1.8)
mat('cold', [c('cyan', 1), c('cyan', 3), c('cyan', 4), c('cyan', 4), c('cyan', 5)], 0.5, glow=(84, 205, 235), weight=2.4)
mat('goldline', [c('gold', 1), c('gold', 3), c('gold', 4), c('gold', 4), c('gold', 5)], 0.5, glow=(235, 150, 36), weight=2.4)
mat('head', [c('gold', 2), c('gold', 5), c('gold', 6), c('gold', 6), c('gold', 6)], 0.6, glow=(255, 232, 178), weight=3.2)
mat('headcold', [c('ice', 1), c('ice', 5), c('ice', 6), c('ice', 6), c('ice', 6)], 0.6, glow=(205, 240, 255), weight=3.2)
mat('amber', [c('gold', 0), c('gold', 2), c('gold', 3), c('gold', 4), c('gold', 4)], 0.5, glow=(200, 110, 20), weight=2.6)
mat('tail', [c('red', 0), c('red', 3), c('red', 4), c('red', 4), c('red', 5)], 0.5, glow=(190, 30, 28), weight=3.0)
mat('bared', [c('red', 0), c('red', 1), c('red', 2), c('red', 3), c('red', 4)], 0.6, weight=2.2)
mat('bablue', [c('navy', 0), c('navy', 2), c('navy', 3), c('navy', 4), c('navy', 5)], 0.6, weight=2.2)
mat('beam', [c('gold', 1), c('gold', 4), c('gold', 5), c('gold', 5), c('gold', 6)], 0.3, glow=(255, 190, 100), weight=1.4, mains=False)
mat('warmwin', [c('gold', 0), c('gold', 3), c('gold', 4), c('gold', 4), c('gold', 5)], 0.6, glow=(235, 160, 74), weight=1.4)
mat('coolwin', [c('ice', 0), c('ice', 3), c('ice', 4), c('ice', 5), c('ice', 6)], 0.6, glow=(150, 190, 210), weight=1.4)
mat('fire', [c('rust', 2), c('gold', 3), c('gold', 4), c('gold', 4), c('gold', 5)], 0.2, glow=(255, 110, 30), weight=2.4)
mat('snow', [c('ice', 1), c('ice', 3), c('ice', 5), c('ice', 6), c('ice', 6)], 0.2, weight=1.1)
mat('neonpink', [c('pink', 1), c('pink', 3), c('pink', 4), c('pink', 4), c('pink', 5)], 0.3, glow=(255, 70, 190), weight=1.3)
mat('blood', [c('red', 0), c('red', 1), c('red', 2), c('red', 3), c('red', 4)], 0.3)
for _r, _b in (('red', 3), ('red', 2), ('gold', 3), ('gold', 2), ('rust', 2), ('rust', 3), ('rust', 4), ('wood', 3), ('wood', 4), ('leaf', 3),
               ('leaf', 4), ('teal', 3), ('teal', 4), ('navy', 2), ('navy', 3), ('navy', 4), ('cyan', 3), ('cyan', 4), ('coral', 3), ('coral', 4), ('pink', 3), ('pink', 4), ('sand', 4), ('sand', 3), ('sand', 5),
               ('ink', 3), ('ink', 4), ('ink', 5), ('ink', 2), ('stone', 3), ('stone', 4), ('concrete', 3), ('concrete', 4), ('skin', 4), ('skin', 5), ('purple', 3), ('ice', 4), ('olive', 3), ('brick', 3)):
    ramp(_r, _b, 0.35)
mat('redhot', MATS['red3']['cols'], 0.4, weight=1.8)
mat('ropes', [c('sand', 0), c('sand', 2), c('sand', 4), c('sand', 5), c('sand', 6)], 0.1, weight=1.8)
mat('goldhot', MATS['gold3']['cols'], 0.4, weight=1.8)
mat('taxisign', [c('gold', 1), c('gold', 4), c('gold', 5), c('gold', 5), c('gold', 6)], 0.3, glow=(255, 205, 110), weight=2.0)
mat('inkhot', [c('ink', 0), c('ink', 0), c('ink', 1), c('ink', 1), c('ink', 2)], 0.3, weight=1.9)


def ids():
    return {n: i for i, n in enumerate(ORDER)}


BIG = {'R': None}       # set by veh_portrait: voxels per pixel for the garage pictures


class Model:
    def __init__(self, kind, L, W, H, R=None, pad=3.0):
        self.kind, self.L, self.W, self.H, self.big = kind, L, W, H, bool(BIG['R'])
        if self.big:
            R = BIG['R'](L)
        if R is None:
            R = 4 if max(L, W) <= 46 else 3 if max(L, W) <= 90 else 2
        self.R = R
        nx, ny, nz = (int(round((v) * R)) for v in (L + 2 * pad, W + 2 * pad, H + (7 if self.big else 2)))
        self.x0, self.y0 = -nx / 2 / R, -ny / 2 / R
        self.X = ((np.arange(nx) + .5) / R + self.x0).astype(np.float32)[:, None, None]
        self.Y = ((np.arange(ny) + .5) / R + self.y0).astype(np.float32)[None, :, None]
        self.Z = ((np.arange(nz) + .5) / R).astype(np.float32)[None, None, :]
        self.A = np.abs(self.Y)
        self.m = np.zeros((nx, ny, nz), np.uint8)
        self.id = ids()
        self.lights = {'head': [], 'tail': [], 'beacon': []}
        self.wheel = []
        self.ztop = 99.0       # top line of the hull, so that wheel arches stay on the flanks
        self.soft = 0.75       # how round the edges look to the light, in px

    # -- building
    def add(self, mask, name):
        self.m[np.broadcast_to(mask, self.m.shape)] = self.id[name]

    def cut(self, mask):
        self.m[np.broadcast_to(mask, self.m.shape)] = 0

    def paint(self, mask, name, only=None):
        k = np.broadcast_to(mask, self.m.shape) & (self.m > 0)
        if only:
            k &= np.isin(self.m, [self.id[o] for o in ([only] if isinstance(only, str) else only)])
        self.m[k] = self.id[name]

    # -- shapes (all return masks)
    def box(self, x0, x1, y0, y1, z0, z1):
        X, Y, Z = self.X, self.Y, self.Z
        return (X >= x0) & (X <= x1) & (Y >= y0) & (Y <= y1) & (Z >= z0) & (Z <= z1)

    def sbox(self, x0, x1, y0, y1, z0, z1):
        """Box on both sides: y0..y1 measured outward from the middle line."""
        X, A, Z = self.X, self.A, self.Z
        return (X >= x0) & (X <= x1) & (A >= y0) & (A <= y1) & (Z >= z0) & (Z <= z1)

    def rbox(self, x0, x1, y0, y1, z0, z1, r=1.0):
        qx = np.abs(self.X - (x0 + x1) / 2) - ((x1 - x0) / 2 - r)
        qy = np.abs(self.Y - (y0 + y1) / 2) - ((y1 - y0) / 2 - r)
        qz = np.abs(self.Z - (z0 + z1) / 2) - ((z1 - z0) / 2 - r)
        return np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2 <= r * r

    def ell(self, x, y, z, rx, ry, rz, sym=False):
        Y = self.A if sym else self.Y
        return ((self.X - x) / rx) ** 2 + ((Y - y) / ry) ** 2 + ((self.Z - z) / rz) ** 2 <= 1

    def cyly(self, x, z, r, y0, y1, sym=False):
        Y = self.A if sym else self.Y
        return ((self.X - x) ** 2 + (self.Z - z) ** 2 <= r * r) & (Y >= y0) & (Y <= y1)

    def cylx(self, y, z, r, x0, x1, sym=False):
        Y = self.A if sym else self.Y
        return ((Y - y) ** 2 + (self.Z - z) ** 2 <= r * r) & (self.X >= x0) & (self.X <= x1)

    def cylz(self, x, y, r, z0, z1, sym=False):
        Y = self.A if sym else self.Y
        return ((self.X - x) ** 2 + (Y - y) ** 2 <= r * r) & (self.Z >= z0) & (self.Z <= z1)

    def rod(self, p, q, r, sym=False):
        Y = self.A if sym else self.Y
        p, q = np.array(p, float), np.array(q, float)
        d = q - p
        t = ((self.X - p[0]) * d[0] + (Y - p[1]) * d[1] + (self.Z - p[2]) * d[2]) / (d @ d)
        t = np.clip(t, 0, 1)
        return (self.X - p[0] - t * d[0]) ** 2 + (Y - p[1] - t * d[1]) ** 2 + (self.Z - p[2] - t * d[2]) ** 2 <= r * r

    # -- curves along the car
    def along(self, pts, smooth=0.6):
        xs, vs = zip(*sorted(pts))
        f = np.interp(self.X[:, 0, 0], xs, vs)
        if smooth:
            f = gaussian_filter(f, smooth * self.R, mode='nearest')
        return f.astype(np.float32)[:, None, None]

    def plan(self, W=None, L0=None, L1=None, nr=7, nf=6):
        """Half width along x: a rounded box seen from above, nr / nf = squareness of tail / nose."""
        W, L0, L1 = W or self.W, -self.L / 2 if L0 is None else L0, self.L / 2 if L1 is None else L1
        mid, half = (L0 + L1) / 2, (L1 - L0) / 2
        u = np.clip((self.X - mid) / half, -1, 1)
        n = np.where(u > 0, nf, nr)
        return (W / 2 * np.maximum(1 - np.abs(u) ** n, 0) ** (1 / n)).astype(np.float32)

    def hull(self, top, name='p1', zb=2.0, hw=None, n=4.5, smooth=0.6, L0=None, L1=None, nr=7, nf=6, W=None):
        """The lower body: a rounded section swept along the car under a top line."""
        zt = self.along(top, smooth)
        zb = self.along(zb, smooth) if isinstance(zb, (list, tuple)) else zb
        hw = self.plan(W, L0, L1, nr, nf) if hw is None else hw
        self.ztop = zt
        hz = np.maximum((zt - zb) / 2, .05)
        k = (hw > .3) & ((self.A / np.maximum(hw, .3)) ** n + np.abs((self.Z - (zt + zb) / 2) / hz) ** n <= 1)
        k = k & (self.X >= (-self.L / 2 if L0 is None else L0)) & (self.X <= (self.L / 2 if L1 is None else L1))
        self.add(k, name)
        return k

    def cabin(self, r0, r1, f1, f0, z0, z1, w0, w1, name='p1', roof=None, glass='glass', hi='glasshi', pillars=(), top=0.8, low=0.05,
              pil=0.9, crown=0.5, edge=3.5, rear=True, sides=True, front=True, side_x=None):
        """The greenhouse. Rear base/top x, front top/base x, belt and roof height, half widths at belt and roof."""
        X, A, Z = self.X, self.A, self.Z
        t = (Z - z0) / (z1 - z0)
        xr, xf = r0 + (r1 - r0) * t, f0 + (f1 - f0) * t
        w = w0 + (w1 - w0) * t
        # plan corners of the glasshouse are rounded a little, the roof is crowned
        mid, half = (xr + xf) / 2, np.maximum((xf - xr) / 2, .1)
        u = np.clip(np.abs(X - mid) / half, 0, 1.2)
        ww = w - 0.9 * np.maximum(u - 0.75, 0) / 0.25 * 0.9
        zr = z1 - crown * (A / max(w1, .1)) ** edge - crown * np.clip(np.abs(X - (r1 + f1) / 2) / max((f1 - r1) / 2, .5), 0, 1) ** edge * .6
        body = (X >= xr) & (X <= xf) & (A <= ww) & (Z >= z0 - 3) & (Z <= zr)
        self.add(body, name)
        if roof:
            self.add(body & (t >= top), roof)
        df, dr, ds = xf - X, X - xr, ww - A
        g = body & (t > low) & (t < top)
        fg = g & (df < 1.6) & (ds > pil)
        rg = g & (dr < 1.6) & (ds > pil)
        sg = g & (ds < 1.0) & (df > pil) & (dr > pil)
        if side_x:
            sg = sg & (X > side_x[0]) & (X < side_x[1])
        for p in pillars:
            sg = sg & (np.abs(X - p) > .42)
        if front:
            self.add(fg, glass)
            s = self.Y * .9 + t * 2.4
            self.add(fg & (s > -w0 * .55) & (s < -w0 * .55 + 2.3), hi)
        if rear:
            self.add(rg, glass)
            s = self.Y * .9 - t * 2
            self.add(rg & (s > w0 * .25) & (s < w0 * .25 + 1.5), hi)
        if sides and self.big:
            # rubber round the panes, and two slanted streaks across the glass
            rim = body & (t > low - .05) & (t < top + .07) & (ds < 1.0) & (df > pil - .3) & (dr > pil - .3)
            if side_x:
                rim = rim & (X > side_x[0] - .3) & (X < side_x[1] + .3)
            self.add(rim, 'trim')
            for p in pillars:
                sg = sg & (np.abs(X - p) > .5)
            self.add(sg, glass)
            u = X - Z * .75 - (f1 + r1) / 2 + (z0 + z1) * .375
            for k in (0, (f1 - r1) * .62):
                self.add(sg & (((u - 1.6 + k > 0) & (u - 1.6 + k < 1.3)) | ((u - 3.4 + k > 0) & (u - 3.4 + k < .45))), hi)
        elif sides:
            self.add(sg, glass)
            self.add(sg & (t > top - .28) & (X > (r1 + f1) / 2), hi)
        return body

    # -- standard parts
    def wheels(self, xs, r=3.2, w=2.6, track=None, hub='hub', hubr=.52, arch=.8, tyre='tyre', out=.25, wall=False, archmat='black'):
        track = self.W / 2 if track is None else track
        for x in xs:
            if arch:
                self.paint(((self.X - x) ** 2 + (self.Z - r) ** 2 <= (r + arch) ** 2) & (self.A > track - 1.5) & (self.Z < self.ztop - 1.5), archmat)
            self.add(self.cyly(x, r, r, track - w, track + out, True), tyre)
            if wall:
                self.add(self.cyly(x, r, r * .82, track - .4, track + out + .25, True), 'whitewall')
            if hub:
                self.add(self.cyly(x, r, r * hubr, track - .4, track + out + .3, True), hub)
                if self.big and hub in ('hub', 'hubgold', 'hubdark', 'white'):
                    self.big_rim(x, r, hubr, track + out + .3, hub)
            self.wheel += [[round(x, 1), -round(track - w / 2, 1)], [round(x, 1), round(track - w / 2, 1)]]

    def big_rim(self, x, r, hubr, y, hub):
        """Spokes for the garage portrait, where a wheel is 25 px across."""
        an = np.arctan2(self.Z - r, self.X - x)
        d2 = (self.X - x) ** 2 + (self.Z - r) ** 2
        gap = (np.cos(an * 5 + 1.57) < -.1) & (d2 < (r * hubr * .84) ** 2) & (d2 > (r * hubr * .34) ** 2) & (self.A > y - 1.2)
        self.paint(gap, 'black', hub)
        self.paint((d2 < (r * hubr * .16) ** 2) & (self.A > y - 1.2), 'trim', hub)
        self.paint((np.abs(np.sqrt(d2) - r * .8) < .12) & (self.A > y - 1.2), 'ink3', 'tyre')

    def head(self, x, y, z, r=1.25, name='head', rx=None, ry=None, rz=None):
        self.add(self.ell(x, y, z, rx or r, ry or r, rz or r, True), name)
        self.lights['head'] += [[round(x, 1), -round(y, 1), round(z, 1)], [round(x, 1), round(y, 1), round(z, 1)]]

    def tail(self, x, y, z, ry=1.4, rz=.8, rx=.8, name='tail'):
        self.add(self.rbox2(x, y, z, rx, ry, rz), name)
        self.lights['tail'] += [[round(x, 1), -round(y, 1), round(z, 1)], [round(x, 1), round(y, 1), round(z, 1)]]

    def rbox2(self, x, y, z, rx, ry, rz):
        return (np.abs(self.X - x) <= rx) & (np.abs(self.A - y) <= ry) & (np.abs(self.Z - z) <= rz)

    def bumper(self, x, z, name='chrome', t=.8, h=.8, w=None, r=.6):
        w = (w or self.W) / 2 - .4
        self.add(self.rbox(x - t, x + t, -w, w, z - h, z + h, r), name)

    def lightbar(self, x, z, w=5.0, l=1.4, h=1.1, base='trim'):
        self.add(self.rbox(x - l, x + l, -w, w, z, z + .9, .4), base)
        self.add(self.rbox(x - l, x + l, -w, -.5, z + .5, z + .5 + 2 * h, .6), 'bared')
        self.add(self.rbox(x - l, x + l, .5, w, z + .5, z + .5 + 2 * h, .6), 'bablue')
        self.lights['beacon'] += [[round(x, 1), -round(w * .55, 1), round(z + 1, 1)], [round(x, 1), round(w * .55, 1), round(z + 1, 1)]]

    # -- done building
    def finish(self):
        self.soft_occ = gaussian_filter((self.m > 0).astype(np.float32), self.soft * self.R, truncate=2.5, mode='constant')
        return self


# ---------------------------------------------------------------- camera
def samples(model, a):
    """First solid voxel along every view ray. Returns ids, z, world normals on a fine grid."""
    R, L, W, H = model.R, *(s / model.R for s in model.m.shape)
    ca, sa = math.cos(a), math.sin(a)
    if abs(ca) < 1e-9: ca = 0.
    if abs(sa) < 1e-9: sa = 0.
    L, W = L - 4, W - 4
    ex, ey = abs(ca) * L / 2 + abs(sa) * W / 2, abs(sa) * L / 2 + abs(ca) * W / 2
    ax = int(math.ceil(ex)) + 1
    up, down = int(math.ceil(ey + H)) + 1, int(math.ceil(ey)) + 1
    w, h = 2 * ax + 1, up + down + 1
    sx = (np.arange(w * R) + .5) / R - ax - .5
    sy = (np.arange(h * R) + .5) / R - up - .5
    SX, SY = np.meshgrid(sx, sy)
    u0 = ((SX * ca + SY * sa - model.x0) * R).ravel().astype(np.float32)
    v0 = ((-SX * sa + SY * ca - model.y0) * R).ravel().astype(np.float32)
    nx, ny, nz = model.m.shape
    flat = model.m.ravel()
    out = np.zeros(u0.size, np.int64) - 1
    act = np.arange(u0.size)
    filled = np.nonzero(model.m.any((0, 1)))[0]
    for k in range(filled.max(), -1, -1):
        z = k + .5
        fi = np.floor(u0[act] + z * sa).astype(np.int32)
        si = np.floor(v0[act] + z * ca).astype(np.int32)
        ok = (fi >= 0) & (fi < nx) & (si >= 0) & (si < ny)
        j = (fi.astype(np.int64) * ny + si) * nz + k
        hit = np.zeros(act.size, bool)
        hit[ok] = flat[j[ok]] > 0
        out[act[hit]] = j[hit]
        act = act[~hit]
    good = out >= 0
    idx = out[good]
    mid = np.zeros(u0.size, np.uint8)
    mid[good] = flat[idx]
    occ = model.soft_occ
    i, j, k = idx // (ny * nz), idx // nz % ny, idx % nz
    d = max(1, R // 3)
    g = lambda ii, jj, kk: occ[np.clip(ii, 0, nx - 1), np.clip(jj, 0, ny - 1), np.clip(kk, 0, nz - 1)]
    nf = g(i - d, j, k) - g(i + d, j, k)
    ns = g(i, j - d, k) - g(i, j + d, k)
    nu = g(i, j, k - d) - g(i, j, k + d)
    ln = np.sqrt(nf * nf + ns * ns + nu * nu) + 1e-6
    N = np.zeros((u0.size, 3), np.float32)
    N[good] = np.stack([(nf * ca - ns * sa) / ln, (nf * sa + ns * ca) / ln, nu / ln], 1)
    zz = np.zeros(u0.size, np.float32)
    zz[good] = (k + .5) / R
    return dict(w=w, h=h, ax=ax, ay=up, R=R, mid=mid, N=N, z=zz)


def clean(s, swap=None, outline=True):
    """Samples to one pixel-art sprite."""
    w, h, R = s['w'], s['h'], s['R']
    nm = len(ORDER)
    weight = np.array([MATS[n]['weight'] for n in ORDER], np.float32)
    weight[0] = 1
    py, px = np.meshgrid(np.arange(h * R) // R, np.arange(w * R) // R, indexing='ij')
    cell = (py * w + px).ravel()
    key = cell * nm + s['mid']
    cnt = np.bincount(key, minlength=w * h * nm).reshape(-1, nm).astype(np.float32)
    solid = cnt[:, 1:].sum(1)
    score = cnt * weight
    score[:, 0] = 0
    win = score.argmax(1)
    # thin bright parts may claim a pixel with a third of it, everything else needs half
    need = np.where(weight[win] >= 1.8, .38, .5) * R * R
    alpha = solid >= need
    # normals and height of the winning material only
    mine = s['mid'] == win[cell]
    mine &= s['mid'] > 0
    tot = np.bincount(cell[mine], minlength=w * h).astype(np.float32)
    N = np.stack([np.bincount(cell[mine], s['N'][mine, q], minlength=w * h) for q in range(3)], 1) / np.maximum(tot, 1)[:, None]
    z = np.bincount(cell[mine], s['z'][mine], minlength=w * h) / np.maximum(tot, 1)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)
    N = np.round(N * 9) / 9          # stepped light suits the pixels, and packs smaller
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)
    alpha, win, z = alpha.reshape(h, w), win.reshape(h, w), z.reshape(h, w)
    N = N.reshape(h, w, 3)
    win = np.where(alpha, win, 0)

    # shade by how much a surface faces up, not by where a sun would be
    nz = N[..., 2]
    step = np.where(nz > .86, 3, np.where(nz > .42, 4, 2))
    # the crowned middle of a bonnet should not flicker between steps
    flat = np.array([MATS[n]['flat'] for n in ORDER])[win]
    step = np.where(flat, 3, step)
    # one step darker where something taller stands next to it, and along the sill
    zp = np.pad(np.where(alpha, z, 0), 1)
    tall = np.maximum.reduce([zp[1:-1, :-2], zp[1:-1, 2:], zp[2:, 1:-1] , zp[:-2, 1:-1] - 1.2])
    step = np.where((tall - z > 2.2) & (step >= 2), np.maximum(step - 1, 1), step)
    step = np.where((z < 3.0) & (nz < .5), np.minimum(step, 1), step)
    step = drop_orphans(step, win, alpha)

    names = [swap.get(n, n) if swap else n for n in ORDER]
    cols = np.array([MATS[n]['cols'] for n in names], np.uint8)
    gloss = np.array([MATS[n]['gloss'] for n in names], np.float32)
    glow = np.array([MATS[n]['glow'] or (0, 0, 0) for n in names], np.uint8)
    mains = np.array([MATS[n]['mains'] for n in names])

    sp = Sprite(w, h, s['ax'], s['ay'])
    sp.color[..., :3] = np.where(alpha[..., None], cols[win, step], 0)
    sp.color[..., 3] = alpha * 255
    sp.normal[...] = np.where(alpha[..., None], N, (0, 0, 1))
    sp.z[...] = np.where(alpha, z, 0)
    sp.gloss[...] = np.where(alpha, gloss[win], 0)
    sp.glow[...] = np.where(alpha[..., None], glow[win], 0)
    sp.mains[...] = np.where(alpha, mains[win], False)

    if outline:
        a = np.pad(alpha, 1)
        lit = np.pad(win, 1)
        hz = np.pad(np.where(alpha, z, 0), 1)
        hn = np.pad(N, ((1, 1), (1, 1), (0, 0)))
        best = np.full((h, w), -1.0)
        for dy, dx in ((-1, 0), (0, -1), (0, 1), (1, 0)):
            q = (slice(1 + dy, 1 + dy + h), slice(1 + dx, 1 + dx + w))
            k = ~alpha & a[q] & (hz[q] > best)
            sp.color[k, :3] = cols[lit[q][k], 0]
            sp.color[k, 3] = 255
            sp.normal[k] = hn[q][k]
            sp.z[k] = hz[q][k]
            best[k] = hz[q][k]
    return sp


def drop_orphans(step, win, alpha):
    """A shade step that sits alone among pixels of its own material takes their step."""
    s, m = np.pad(step, 1, constant_values=-1), np.pad(np.where(alpha, win, -2), 1, constant_values=-2)
    same = np.zeros(step.shape, int)
    other = np.zeros(step.shape, int)
    vote = np.zeros(step.shape + (5,), int)
    h, w = step.shape
    for dy, dx in ((-1, 0), (0, -1), (0, 1), (1, 0)):
        q = (slice(1 + dy, 1 + dy + h), slice(1 + dx, 1 + dx + w))
        k = m[q] == m[1:-1, 1:-1]
        same += k & (s[q] == step)
        other += k & (s[q] != step)
        for v in range(5):
            vote[..., v] += k & (s[q] == v)
    lone = (same == 0) & (other >= 2)
    return np.where(lone, vote.argmax(-1), step)


def trim(sp):
    """Cut empty borders off, keeping the anchor right."""
    ys, xs = np.nonzero(sp.color[..., 3])
    if not len(ys):
        return sp
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    out = Sprite(x1 - x0, y1 - y0, sp.ax - x0, sp.ay - y0)
    for f in ('color', 'normal', 'z', 'glow', 'mains', 'gloss'):
        setattr(out, f, getattr(sp, f)[y0:y1, x0:x1].copy())
    return out


BEACONS = {'b0': {'bared': 'beared_on'}, 'b1': {'bablue': 'beblue_on'}}
mat('beared_on', [c('red', 2), c('red', 5), c('red', 5), c('red', 6), c('red', 6)], 0.6, glow=(255, 50, 44), weight=2.2)
mat('beblue_on', [c('navy', 2), c('navy', 5), c('navy', 6), c('navy', 6), c('navy', 6)], 0.6, glow=(60, 120, 255), weight=2.2)


def turntable(model, beacon=False, headings=HEADINGS):
    out = {}
    for i in headings:
        s = samples(model, i / 48 * 2 * math.pi)
        out[f'{model.kind}_{i}'] = trim(clean(s))
        if beacon:
            for b, sw in BEACONS.items():
                out[f'{model.kind}_{b}_{i}'] = trim(clean(s, sw))
    return out

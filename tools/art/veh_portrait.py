"""Side-on pictures of the player's cars for the garage, about 150 x 70 px.

Same models as in the street, built four times finer and seen from the kerb with
the camera a little above the roof. These are looked at closely and are not lit by
the engine, so here the body carries the sky and road it reflects, as bands of the
paint ramp. Paint keys work as everywhere else.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np  # noqa: E402

import veh_core  # noqa: E402
from atlas import Sprite  # noqa: E402
from palette import paint1, paint2  # noqa: E402
from veh_core import MATS, ORDER, trim  # noqa: E402

KINDS = ['wren', 'barge', 'husky', 'anvil', 'flamingo', 'sundae', 'coyote', 'orchid', 'blackout', 'hotrod', 'kei', 'scoops', 'limo', 'hearse',
         'monster', 'racer', 'delta', 'bathtub', 'tuktuk', 'interceptor']
TILT = math.radians(13)
SS = 2
BANDS = [96, 122, 146, 166, 186, 206, 234]


def scale(L):
    return min(4.6, max(152 / L, 2.9))


def portrait(kind):
    from veh_cars import CARS
    veh_core.BIG['R'] = lambda L: scale(L) * SS
    try:
        m = CARS[kind]()
    finally:
        veh_core.BIG['R'] = None
    m.soft = .55
    m.finish()
    R = m.R
    nx, ny, nz = m.m.shape
    ct, st = math.cos(TILT), math.sin(TILT)
    ground = m.W / 2 * st                       # how far the near sill sits below the middle line
    H = int((m.H + 7) * ct * R / SS + m.W * st * R / SS) + 8
    H, W = H * SS, (nx // SS) * SS
    up = (np.arange(H)[::-1] + .5) / R - ground - 2 / R * SS
    ix = np.arange(W)
    hit = np.full((H, W), -1, np.int64)
    for j in range(ny - 1, -1, -1):
        y = m.y0 + (j + .5) / R
        k = np.floor((up + y * st) / ct * R).astype(int)
        ok = (k >= 0) & (k < nz)
        col = np.zeros((H, W), bool)
        col[ok] = m.m[:W, j, :][:, k[ok]].T > 0
        col &= hit < 0
        rows, cols = np.nonzero(col)
        hit[rows, cols] = (cols.astype(np.int64) * ny + j) * nz + k[rows]
    good = hit >= 0
    q = hit[good]
    i, j, k = q // (ny * nz), q // nz % ny, q % nz
    occ = m.soft_occ
    d = 2
    g = lambda a, b, e: occ[np.clip(a, 0, nx - 1), np.clip(b, 0, ny - 1), np.clip(e, 0, nz - 1)]
    n = np.stack([g(i - d, j, k) - g(i + d, j, k), g(i, j - d, k) - g(i, j + d, k), g(i, j, k - d) - g(i, j, k + d)], 1)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-6
    N = np.zeros((H, W, 3), np.float32); N[good] = n
    mid = np.zeros((H, W), np.uint8); mid[good] = m.m.ravel()[q]
    z = np.zeros((H, W), np.float32); z[good] = (k + .5) / R
    dep = np.full((H, W), -99, np.float32); dep[good] = m.y0 + (j + .5) / R

    # vote, 2 x 2 samples a pixel
    h, w = H // SS, W // SS
    cell = (np.arange(H)[:, None] // SS * w + np.arange(W)[None] // SS).ravel()
    nm = len(ORDER)
    cnt = np.bincount(cell * nm + mid.ravel(), minlength=h * w * nm).reshape(-1, nm).astype(float)
    alpha = cnt[:, 1:].sum(1) >= SS * SS / 2
    weight = np.array([MATS[o]['weight'] for o in ORDER]) ** .25
    cnt[:, 0] = 0
    win = (cnt * weight).argmax(1)
    same = (mid.ravel() == win[cell]) & (win[cell] > 0)
    tot = np.maximum(np.bincount(cell[same], minlength=h * w), 1)
    avg = lambda v: np.bincount(cell[same], v.ravel()[same], minlength=h * w) / tot
    NN = np.stack([avg(N[..., c]) for c in range(3)], 1).reshape(h, w, 3)
    NN /= np.linalg.norm(NN, axis=2, keepdims=True) + 1e-6
    zz, dd = avg(z).reshape(h, w), avg(dep).reshape(h, w)
    alpha, win = alpha.reshape(h, w), win.reshape(h, w)
    win = np.where(alpha, win, 0)

    # what the paint mirrors: road below, a light horizon, sky above
    nz_ = NN[..., 2]
    band = np.digitize(nz_, [-.45, -.16, .03, .2, .62, .93])
    band = np.where(nz_ > .93, 4, band)                     # flat tops see plain night sky
    band = np.where((nz_ > .3) & (nz_ <= .93), 6, band)
    band = np.where((nz_ > .12) & (nz_ <= .3), 4, band)
    # shade under arches, bumpers and mirrors, and along the sill
    near = np.pad(np.where(alpha, dd, -99), ((3, 0), (0, 0)), constant_values=-99)[:h]
    band = np.where((near > dd + 1.0) & alpha, np.maximum(band - 2, 0), band)
    band = np.where(zz < 2.6, np.minimum(band, 1), band)
    band = np.where((zz < 3.6) & (nz_ < .3), np.minimum(band, 2), band)

    five = np.array([1, 1, 2, 2, 3, 3, 4])
    s = Sprite(w, h, w // 2, h - 1)
    table = np.zeros((nm, 7, 3), np.uint8)
    for a, o in enumerate(ORDER):
        for b in range(7):
            v = BANDS[b]
            if o in ('p1', 'p1hot'):
                table[a, b] = paint1(v)
            elif o in ('p2', 'p2hot'):
                table[a, b] = paint2(v)
            elif o in ('p1line', 'p2line'):
                table[a, b] = (paint1 if o == 'p1line' else paint2)(v * .62)
            else:
                table[a, b] = MATS[o]['cols'][five[b]]
    s.color[..., :3] = np.where(alpha[..., None], table[win, band], 0)
    s.color[..., 3] = alpha * 255
    s.normal[...] = np.where(alpha[..., None], np.stack([NN[..., 0], NN[..., 1], NN[..., 2]], 2), (0, 0, 1))
    s.z[...] = np.where(alpha, zz * R / SS, 0)
    glow = np.array([MATS[o]['glow'] or (0, 0, 0) for o in ORDER], np.uint8)
    s.glow[...] = glow[win] * alpha[..., None]
    s.gloss[...] = np.array([MATS[o]['gloss'] for o in ORDER])[win] * alpha
    s.mains[...] = False
    # outline
    a = np.pad(alpha, 1)
    out = ~alpha & (a[:-2, 1:-1] | a[2:, 1:-1] | a[1:-1, :-2] | a[1:-1, 2:])
    ww = np.pad(win, 1)
    dark = np.array([MATS[o]['cols'][0] for o in ORDER], np.uint8)
    for sl in ((slice(2, None), slice(1, -1)), (slice(1, -1), slice(2, None)), (slice(1, -1), slice(0, -2)), (slice(0, -2), slice(1, -1))):
        k = out & (ww[sl] > 0) & (s.color[..., 3] == 0)
        s.color[k, :3] = dark[ww[sl][k]]
        s.color[k, 3] = 255
    return trim(s)


def build(kinds=KINDS):
    return {k: portrait(k) for k in kinds}

"""Trees, rocks, snow and everything that grows."""
import numpy as np

from props_draw import Can, SOUTH, UP, norm
from props_kit import prop


def trunk(c, pts, w0, w1, ramp='wood', i=3, base=2):
    """A tapering limb through pts, widest at the first."""
    n = 40
    seg = np.linspace(0, len(pts) - 1, n)
    for s in seg:
        k = min(int(s), len(pts) - 2)
        f = s - k
        x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f
        y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f
        w = w0 + (w1 - w0) * s / (len(pts) - 1)
        for q in np.arange(-w / 2, w / 2, 1):
            u = (q + .5) / (w / 2 + .01)
            m = c.rect(round(x + q), round(y) - 1, 1, 2)
            c.put(m, ramp, i - (1 if u > .4 and w > 2.5 else 0) + (1 if -.6 < u < 0 and w > 3 else 0), norm((u * .9, .8, .15)), max(0, base - y))


def roots(c, ramp='wood', i=2, w=4):
    for s in (-1, 1):
        c.put(c.poly([(s * 1, -3), (s * (w + 1), 2), (s * 1, 2)]), ramp, i, norm((s * .5, .8, .3)), 1)
    c.put(c.poly([(-2, 0), (0, 4), (2, 0)]), ramp, i, SOUTH, 1)


@prop('tree_old', 'tree_old~1', 'tree_old~2')
def tree_old(v):
    c = Can()
    roots(c, 'wood', 2)
    trunk(c, [(0, 1), (0, -14), (1, -24)], 6, 4, 'wood', 3)
    trunk(c, [(0, -13), (-7, -23)], 3, 2)
    trunk(c, [(1, -15), (8, -24)], 3, 2)
    for y in (-4, -9, -13):
        c.shade(c.rect(-1 + (y % 2), y, 2, 2), -1)
    sets = [
        [(-3, -45, 9), (7, -43, 9), (-11, -35, 9), (13, -33, 8), (1, -36, 11), (-7, -27, 8), (8, -26, 8), (0, -28, 8)],
        [(2, -47, 9), (-8, -42, 9), (11, -38, 9), (-13, -31, 8), (0, -36, 12), (9, -27, 9), (-6, -26, 8)],
        [(-5, -44, 10), (6, -46, 8), (13, -37, 7), (-13, -34, 8), (3, -35, 12), (-8, -26, 7), (11, -27, 8), (1, -26, 7)],
    ][v]
    c.leaves(sets, 'leaf', 3, 2, 10 + v, accent=('leaf', 5) if v < 2 else ('olive', 5))
    c.outline(0)
    return c


@prop('tree_old_b', 'tree_old_b~1', 'tree_old_b~2')
def tree_small(v):
    c = Can()
    roots(c, 'wood', 2, 2)
    trunk(c, [(0, 1), (0, -10), (0, -20)], 4, 3, 'wood', 3)
    sets = [
        [(0, -37, 8), (-7, -30, 8), (7, -29, 8), (0, -27, 9), (-3, -20, 7), (5, -20, 6)],
        [(-2, -36, 8), (6, -32, 8), (-7, -26, 8), (3, -25, 10), (-1, -18, 6)],
        [(0, -39, 6), (-3, -33, 8), (4, -31, 8), (-5, -24, 8), (5, -23, 8), (0, -19, 7)],
    ][v]
    ramp, i, acc = [('leaf', 4, ('leaf', 6)), ('leaf', 3, ('olive', 5)), ('gold', 2, ('gold', 4))][v]
    c.leaves(sets, ramp, i, 2, 20 + v, accent=acc)
    c.outline(0 if ramp == 'leaf' else 0)
    return c


@prop('tree_bare', 'tree_bare~1')
def tree_bare(v):
    c = Can()
    roots(c, 'wood', 1)
    s = -1 if v else 1
    f = lambda pts: [(x * s, y) for x, y in pts]
    trunk(c, f([(0, 1), (-1, -12), (1, -24), (3, -34)]), 6, 2, 'wood', 2)
    for pts, a, b in (([(0, -14), (-7, -22), (-10, -32), (-14, -38)], 4, 1.5), ([(-9, -29), (-7, -38), (-8, -44)], 2, 1),
                      ([(1, -21), (8, -27), (12, -35), (15, -38)], 3.5, 1.5), ([(9, -29), (9, -38), (11, -43)], 2, 1),
                      ([(3, -33), (0, -41), (1, -47)], 2, 1), ([(3, -32), (6, -40)], 2, 1), ([(-8, -25), (-14, -28)], 2, 1), ([(12, -34), (16, -32)], 1.5, 1)):
        trunk(c, f(pts), a, b, 'wood', 2)
    c.put(c.ell(1 * s, -10, 1.6, 2.2), 'wood', 0, SOUTH, 10)
    for x, y in ((-13, -39), (11, -44), (6, -41)):      # the last leaves
        c.put(c.rect(x * s, y, 2, 2), 'rust', 4, SOUTH, -y)
    c.outline(0)
    return c


def pine(c, tiers, seed=1, snow=True):
    """Skirts of branches, each with a ragged hem and a cap of snow."""
    rng = np.random.default_rng(seed)
    for cx, y0, y1, w in tiers:      # top, hem, half width; drawn bottom tier first
        t = np.clip((c.cy - y0) / (y1 - y0), 0, 1.4)
        hem = y1 + 1.6 * np.abs(((c.cx - cx) / 5 + 50.25) % 1 - .5) * 2 - np.abs(c.cx - cx) * .16
        half = w * (t ** .8)
        m = (c.cy >= y0) & (c.cy < hem) & (np.abs(c.cx - cx) < half + .5)
        under = np.roll(m, 2, 0) & ~m
        c.shade(under, -1)
        u = np.clip((c.cx - cx) / (w + 1), -1, 1)
        n = norm(np.stack([u * 1.1, np.full_like(u, .75), np.full_like(u, .55)], -1))
        c.put(m, 'leaf', 2, n, np.maximum(0, 2 - c.cy))
        c.shade(m & (c.cy > hem - 2.4), -1)
        for _ in range(int(w * 1.1)):
            x, y = cx + rng.uniform(-w * .7, w * .7), rng.uniform(y0 + (y1 - y0) * .45, y1 - 2)
            q = (c.rect(round(x), round(y), 1, 2) | c.rect(round(x) + (1 if x > cx else -1), round(y) + 1, 1, 2)) & m
            c.shade(q, 1)
        if snow:
            cap = m & (c.cy < y0 + (y1 - y0) * (.5 + .12 * np.sin(c.cx * 1.3 + cx)) + np.abs(c.cx - cx) * .55 - .5) & (np.abs(c.cx - cx) < w)
            c.put(cap, 'ice', 5, norm(np.stack([u * .9, np.full_like(u, .35), np.full_like(u, .9)], -1)), np.maximum(0, 2 - c.cy), .1)
            c.shade(cap & ~np.roll(cap, -1, 0), -1)
            for s in (-1, 1):
                x = cx + s * w * .72
                y = y1 - 3 - w * .1
                b = c.ell(x, y, w * .26 + 1, 1.7) & m
                c.put(b, 'ice', 5, norm((s * .4, .2, 1)), 2 - y, .1)
                c.shade(b & ~np.roll(b, -1, 0), -1)


@prop('pine_a', 'pine_a~1')
def pine_a(v):
    c = Can()
    c.put(c.ell(0, 1, 8, 3), 'ice', 4, UP, 0)
    trunk(c, [(0, 1), (0, -10)], 5, 5, 'wood', 2)
    if v:
        pine(c, [(0, -30, -6, 13), (0, -40, -16, 11), (0, -49, -27, 8), (0, -57, -38, 6)], 3)
    else:
        pine(c, [(0, -28, -5, 14), (0, -38, -16, 12), (0, -47, -27, 9), (1, -56, -37, 6)], 4)
    c.outline(0)
    return c


@prop('pine_b', 'pine_b~1')
def pine_b(v):
    c = Can()
    c.put(c.ell(0, 1, 6, 2.4), 'ice', 4, UP, 0)
    trunk(c, [(0, 1), (0, -7)], 4, 4, 'wood', 2)
    pine(c, [(0, -21, -4, 10), (0, -30, -13, 8), (0, -39, -22, 5)] if not v else [(0, -19, -3, 11), (0, -29, -13, 8)], 6 + v)
    c.outline(0)
    return c


def frond(c, x, y, dx, dy, droop, i=3):
    """One palm leaf: a bent rib with a fringe hanging off it."""
    n = 18
    for k in range(n + 1):
        t = k / n
        px = x + dx * t
        py = y + dy * t + droop * t * t
        w = (1 - (2 * t - .85) ** 2 * .75) * 4.2
        w = max(1, w)
        h = max(1, round(w))
        s = 1 if dx >= 0 else -1
        m = c.rect(round(px), round(py) - 1, 2, h + (k % 3 == 0))
        nn = norm((s * .35, .25 + t * .6, .8 - t * .3))
        c.put(m, 'leaf', i, nn, max(0, 2 - py), .1)
    for k in range(n + 1):
        t = k / n
        px, py = x + dx * t, y + dy * t + droop * t * t
        c.shade(c.rect(round(px), round(py) - 1, 2, 1), 1)
        if k % 3 == 2:
            c.shade(c.rect(round(px), round(py), 1, 4) & c.on, -1)


def palm(c, h, lean, r, seed=0, coco=True):
    c.put(c.ell(0, 1, 5, 2.4), 'wood', 2, UP, 0)
    n = h
    for k in range(n + 1):
        t = k / n
        x = lean * t * t
        w = 5.4 - 2 * t if t > .12 else 6.4 - 6 * t
        for q in range(int(round(w))):
            u = (q + .5) / w * 2 - 1
            m = c.rect(round(x - w / 2) + q, 1 - k, 1, 1)
            c.put(m, 'wood', 4 - (1 if u > .4 else 0) - (1 if k % 5 == 0 else 0), norm((u, .8, .3 if k % 5 else -.2)), k)
    tx, ty = lean, -h
    back = [(-r * .55, -7, 8), (r * .55, -7, 8), (0, -9, 4)]
    front = [(-r, -3, 14), (r, -3, 14), (-r * .75, 2, 17), (r * .75, 2, 17), (-r * .25, 1, 14), (r * .3, 1, 15)]
    for dx, dy, dr in back:
        frond(c, tx, ty, dx, dy, dr, 2)
    if coco:
        for ox, oy in ((-2, 2), (2, 3), (0, 1)):
            c.ball(tx + ox, ty + oy, 2.1, 'wood', 2, base=2)
    for dx, dy, dr in front:
        frond(c, tx, ty - 1, dx, dy, dr, 3)
    c.put(c.ell(tx + .5, ty - 1, 2, 1.6), 'leaf', 4, UP, h)


@prop('palm_a', 'palm_a~1')
def palm_a(v):
    c = Can()
    palm(c, 50, -5 if v else 6, 19)
    c.outline(0)
    return c


@prop('palm_b', 'palm_b~1')
def palm_b(v):
    c = Can()
    palm(c, 32, 4 if v else -4, 16)
    c.outline(0)
    return c


def limb(c, x, y0, y1, w, ramp='leaf', i=3, cap=True):
    """A ribbed cactus arm standing up."""
    m = c.rect(x - w // 2, y1, w, y0 - y1)
    if cap:
        m = c.rrect(x - w // 2, y1, w, y0 - y1 + 4, w / 2) & (c.Y < y0)
    u = (c.cx - x) / (w / 2)
    n = norm(np.stack([u, np.sqrt(np.clip(1 - u * u, .05, 1)), np.where(c.cy < y1 + 2, .8, .1)], -1))
    c.put(m, ramp, i, n, np.maximum(0, 2 - c.cy))
    for q in range(x - w // 2 + 1, x + w // 2, 3):
        c.shade(m & (c.X == q), 1)
        c.shade(m & (c.X == q + 1) & (c.X < x + w // 2 - 1), -1)
    return m


@prop('cactus_a', 'cactus_a~1')
def cactus_a(v):
    c = Can()
    s = -1 if v else 1
    c.put(c.ell(0, 1, 5, 2), 'rust', 2, UP, 0)
    limb(c, 0, 2, -33, 7)
    for side, y0, y1, d in ((-s, -13, -24, 7), (s, -18, -29, 6)):
        c.put(c.rrect(min(0, side * d) - 1, y0 - 4, d + 3, 5, 2), 'leaf', 3, (0, .7, .7), -y0 + 3)
        limb(c, side * d, y0, y1, 5)
        c.shade(c.rect(min(0, side * d), y0, d, 1), -1)
    for x, y in ((-1, -34), (side * d - 1, y1 - 1)):
        c.put(c.rect(x, y, 3, 2), 'pink', 4, (0, 0, 1), -y)
    for x, y in ((-3, -8), (1, -26), (2, -12), (-2, -20)):
        c.put(c.rect(x, y, 1, 1), 'olive', 6, SOUTH, -y)
    c.outline(0)
    return c


@prop('cactus_b', 'cactus_b~1')
def cactus_b(v):
    c = Can()
    for x, y, r in (((0, -4, 6),) if not v else ((-3, -3, 5), (4, -2, 4))):
        c.ball(x, y, r, 'leaf', 3, base=3)
        for q in (-.55, 0, .55):
            f = lambda t: (x + r * q * np.sin(t * np.pi), y - r + 2 * r * t)
            c.shade(c.curve(f, .12, .9) & c.ell(x, y, r - .6, r - .6), -1)
        for dx, dy in ((-2, -2), (2, 0), (-3, 2), (3, -3)):
            c.put(c.rect(round(x + dx), y + dy, 1, 1), 'olive', 6, None, 3)
        c.put(c.rect(round(x) - 1, round(y - r) - 1, 3, 2), 'pink', 4, UP, r * 2)
        c.put(c.rect(round(x), round(y - r) - 1, 1, 1), 'gold', 5, UP, r * 2)
    c.outline(0)
    return c


@prop('joshua', 'joshua~1')
def joshua(v):
    c = Can()
    s = -1 if v else 1
    roots(c, 'wood', 2, 2)
    f = lambda pts: [(x * s, y) for x, y in pts]
    limbs = [[(0, 1), (0, -12), (-2, -20)], [(-1, -18), (-9, -25), (-10, -31)], [(-1, -17), (1, -28), (0, -34)], [(0, -11), (9, -17), (11, -25)]]
    for p, a, b in zip(limbs, (6, 4, 4, 4), (4, 3, 3, 3)):
        trunk(c, f(p), a, b, 'wood', 3)
        for x, y in f(p)[1:]:
            c.shade(c.rect(round(x) - 1, round(y) + 2, 3, 1), -1)
    for x, y, r in ((-10, -33, 7), (0, -37, 7), (11, -28, 7)):
        x *= s
        for k in range(11):
            a = np.pi * (1.08 + k * .84 / 10) if k < 11 else 0
            for q, w in ((r, 1), (r - 2, 2)):
                m = c.line([(x, y + 2), (x + np.cos(a) * q, y + 2 + np.sin(a) * q)], w)
                c.put(m, 'olive', 3 + (k % 3 == 0) + (q == r), norm((np.cos(a) * .7, .3 - np.sin(a) * -.6, .7)), 2 - y)
        c.put(c.ell(x, y + 3, 4, 2.4), 'olive', 2, SOUTH, -y)
        c.put(c.rect(round(x) - 2, y + 3, 2, 2) | c.rect(round(x) + 1, y + 4, 2, 1), 'olive', 3, SOUTH, -y)
    c.outline(0)
    return c


def rock(c, facets, ramp, base=5):
    """Boulders from flat facets: (points, step, normal)."""
    for pts, i, n in facets:
        c.put(c.poly(pts), ramp, i, norm(n), np.maximum(0, base - c.cy))


@prop('rock_a', 'rock_a~1', 'rock_a~2')
def rock_a(v):
    c = Can()
    ramp = ('rust', 'ice', 'stone')[v]
    k = 1 if v == 1 else 0
    if v == 1:
        ramp = 'stone'
    rock(c, [([(-11, 5), (-11, -2), (-6, -9), (3, -11), (9, -7), (11, 0), (10, 5)], 3, (0, .7, .6)),
             ([(-10, -2), (-6, -9), (3, -11), (4, -6), (-3, -3)], 4, (-.2, -.1, 1)),
             ([(4, -6), (3, -11), (9, -7), (11, 0), (7, -1)], 3, (.7, .2, .6)),
             ([(-11, 5), (-11, -2), (-3, -3), (-4, 5)], 3, (-.5, .8, .3)),
             ([(-3, -3), (4, -6), (7, -1), (6, 5), (-4, 5)], 2, (.1, 1, .2))], ramp)
    c.shade(c.line([(-3, -3), (4, -6)]) | c.line([(-10, -2), (-3, -3)]), 1)
    c.shade(c.line([(1, -1), (2, 2), (0, 4)]), -1)
    c.shade(c.rect(-11, 4, 22, 1), -1)
    if k:
        m = c.poly([(-9, -4), (-6, -9), (3, -11), (8, -8), (5, -6), (0, -5), (-4, -5)])
        c.put(m, 'ice', 5, UP, 12, .1)
        c.shade(m & ~np.roll(m, -1, 0), -1)
    if v == 2:
        c.put(c.rect(-8, 1, 4, 3) | c.rect(-9, 2, 2, 2), 'leaf', 2, SOUTH, 1)
        c.put(c.rect(6, 2, 3, 2), 'leaf', 2, SOUTH, 1)
    c.outline(0)
    return c


@prop('rock_b', 'rock_b~1')
def rock_b(v):
    c = Can()
    f = (lambda p: [(-x, y) for x, y in p]) if v else (lambda p: p)
    s = -1 if v else 1
    # three storeys of sandstone, each with bands
    for (x0, x1, y0, y1, d) in ((-21, 21, 10, -4, 10), (-15, 14, 0, -15, 8), (-9, 13, -13, -25, 7)):
        face = f([(x0, y0), (x0 + 2, y1), (x1 - 2, y1), (x1, y0)])
        top = f([(x0 + 2, y1), (x0 + 5, y1 - d), (x1 - 5, y1 - d), (x1 - 2, y1)])
        c.put(c.poly(face), 'rust', 3, SOUTH, np.maximum(0, 10 - c.cy))
        c.put(c.poly(top), 'rust', 4, UP, 10 - y1)
        fm = c.poly(face)
        c.shade(fm & (((c.Y - y1) % 7) == 4) & (np.sin(c.X * .7 + y0) > -.6), -1)
        c.tilt(fm & (((c.Y - y1) % 7) == 5), 0, -.4)
        c.shade(fm & (((c.Y - y1) % 7) == 5) & (np.sin(c.X * .5) > .2), 1)
        for gx in range(int(x0) + 6, int(x1) - 3, 9):
            g = c.line(f([(gx, y1 + 1), (gx + 1, y0 - 2)]))
            c.shade(g & fm, -1)
            c.tilt(np.roll(g, 1, 1) & fm, -.5, 0)
            c.tilt(np.roll(g, -1, 1) & fm, .5, 0)
        c.shade(c.poly(top) & (c.Y == int(y1)), 1)
        c.shade(fm & (c.Y >= y0 - 1), -1)
        for q in (-1, 1):
            e = fm & ((c.cx * q) > ((x1 if q == s else -x0) - 3))
            c.n[e] = norm((q * .8, .6, .1))
    c.put(c.rect(-12 * s, -8, 3, 2) | c.rect(-13 * s, -7, 2, 2), 'olive', 4, UP, 16)
    c.outline(0)
    return c


@prop('hedge_a', 'hedge_a~1', 'hedge_a~2')
def hedge_a(v):
    """One tile of hedge. Fills its columns edge to edge so a row reads as one wall; runs of them north to south join too."""
    c = Can()
    rng = np.random.default_rng(50 + v)
    h = 12
    top = c.rect(-8, 8 - h - 16, 16, 16)
    face = c.rect(-8, 8 - h, 16, h)
    c.put(top, 'leaf', 3, UP, h)
    c.put(face, 'leaf', 2, SOUTH, ('up', 8))
    c.shade(c.rect(-8, 6, 16, 2), -1)
    c.shade(c.rect(-8, 8 - h, 16, 1), 2)
    c.tilt(c.rect(-8, 7 - h, 16, 2), 0, .4)
    for reg, n in ((top, 7), (face, 6)):
        ys, xs = np.nonzero(reg)
        for _ in range(n):
            j = rng.integers(len(ys))
            x, y = xs[j] - c.ox, ys[j] - c.oy
            q = (c.rect(x, y, 2, 1) | c.rect(x + 1, y + 1, 2, 1)) & reg
            c.shade(q, 1)
            c.tilt(q, 0, -.4)
            c.shade((c.rect(x, y + 2, 2, 1)) & reg, -1)
            c.tilt(c.rect(x, y + 1, 1, 1) & reg, -.4, .3)
    if v == 1:
        for x, y in ((-4, -9), (3, -14), (1, 1)):
            c.put(c.rect(x, y, 2, 2), 'purple', 5, None, h)
    # only top and foot get a line: the sides must join
    c.put(c.rect(-8, 8, 16, 1), 'leaf', 0, SOUTH, 0)
    return c.sprite(-8, 8)


@prop('topiary_car')
def topiary_car(v):
    """A saloon car in box hedge. Somebody was very proud of this."""
    c = Can()
    c.box(-21, 10, 42, 4, 15, 'stone', 5, 4)
    # wheels, clipped round
    body = [(-14, -1, 6), (-7, -2, 6), (0, -2, 6), (7, -2, 6), (14, -1, 6), (18, 1, 4), (-18, 1, 4)]
    cabin = [(-6, -12, 6), (1, -13, 6), (6, -10, 5), (-8, -9, 5)]
    c.leaves(cabin, 'leaf', 3, 8, 5, crown=(0, -11, 13, 7), bump=.06)
    glass = c.poly([(-9, -7), (-7, -13), (-1, -13), (-1, -7)]) | c.poly([(1, -7), (1, -13), (6, -12), (9, -7)])
    c.shade(glass & c.on, -2)
    c.leaves(body, 'leaf', 3, 8, 6, crown=(0, -1, 22, 8), bump=.06)
    c.shade(c.rect(-20, 0, 40, 1), -1)
    c.shade(c.rect(-1, -5, 1, 7), -2)
    for x in (-12, 12):
        c.leaves([(x, 4, 5)], 'leaf', 2, 8, 7, bump=.05)
        c.put(c.ell(x, 4, 1.8, 1.8), 'leaf', 5, SOUTH, 4)
    c.put(c.rect(19, -2, 3, 3), 'gold', 4, (0.5, .7, .3), 6)
    c.put(c.rect(-22, -2, 2, 3), 'red', 3, (-.5, .7, .3), 6)
    c.outline(0)
    return c


@prop('topiary_ball', 'topiary_ball~1')
def topiary_ball(v):
    c = Can()
    c.cyl(0, 4, 5.4, 8, 'rust' if not v else 'stone', 4, None, .5, r2=6.4)
    c.put(c.rrect(-7, -6, 14, 3, 1), 'rust' if not v else 'stone', 5, SOUTH, 9)
    c.put(c.ell(0, -6, 5.4, 1.8), 'wood', 1, UP, 10)
    trunk(c, [(0, -6), (0, -10)], 2, 2, 'wood', 2)
    if v:
        c.leaves([(0, -11, 6), (0, -18, 4.6), (0, -23, 3)], 'leaf', 3, 4, 8, bump=.06, crown=(0, -15, 8, 11))
    else:
        c.leaves([(0, -15, 7.5)], 'leaf', 3, 4, 9, bump=.07, marks=1.6)
    c.outline(0)
    return c


GREEN_GLOW = (110, 240, 90)
VIOLET = (176, 110, 255)


@prop('glowflower_a', 'glowflower_a~1')
def glowflower_a(v):
    c = Can()
    ramp, col, hot = (('cyan', (70, 220, 210), (210, 255, 240)), ('pink', (255, 90, 190), (255, 215, 240)))[v]
    for s in (-1, 1):
        c.put(c.poly([(0, 2), (s * 4, -3), (s * 8, -3), (s * 5, 1)]), 'leaf', 3, norm((s * .4, .3, .8)), 2)
        c.shade(c.line([(0, 1), (s * 7, -3)]), 1)
    c.put(c.rect(-1, -9, 2, 11), 'leaf', 4, SOUTH, ('up', 2))
    # five fat petals round a hot middle
    for k in range(5):
        a = -np.pi / 2 + k * np.pi * 2 / 5
        x, y = np.cos(a) * 4, -12 + np.sin(a) * 3.6
        m = c.ell(x, y, 3.3, 3)
        c.put(m, ramp, 3, norm((np.cos(a) * .6, .4 + np.sin(a) * .4, .7)), 2 - y, .1, tuple(int(q * .72) for q in col), False)
        c.put(c.line([(np.cos(a) * 1.5, -12 + np.sin(a) * 1.5), (np.cos(a) * 5, -12 + np.sin(a) * 4.6)]), ramp, 5, None, 2 - y, .1, col, False)
    c.put(c.ell(0, -12, 2.2, 2.1), 'gold', 5, UP, 14, 0, hot, False)
    c.outline(1)
    return c


@prop('glowflower_b', 'glowflower_b~1')
def glowflower_b(v):
    c = Can()
    col, ramp = ((VIOLET, 'purple'), (GREEN_GLOW, 'teal'))[v]

    def shroom(x, y, h, r):
        for k in range(h):
            w = 5 - 2 * k / h if r > 7 else 3
            for q in range(int(w)):
                u = (q + .5) / w * 2 - 1
                c.put(c.rect(round(x - w / 2) + q, y - k, 1, 1), 'ice', 4 - (u > .3), norm((u, .8, .2)), k)
        cy = y - h
        under = c.ell(x, cy + 1, r - 1, 2.6)
        c.put(under, ramp, 5, SOUTH, h, 0, col, False)
        for g in range(int(-r) + 3, int(r) - 1, 3):
            c.put(c.rect(round(x + g), cy + 1, 1, 3) & under, ramp, 3, SOUTH, h, 0, tuple(q // 2 for q in col), False)
        cap = c.ell(x, cy, r, r * .8) & (c.cy < cy + 1.6)
        c.put(cap, ramp, 3, c.round_n(x, cy, r, r * .85), np.maximum(0, 2 - c.cy), .3)
        c.shade(cap & (c.cy > cy), -1)
        for dx, dy, q in ((-.45, -.3, 1.7), (.3, -.5, 1.3), (.55, -.05, 1.5), (-.05, -.1, 1.2)):
            d = c.ell(x + dx * r, cy + dy * r, max(1, q * r / 9), max(.9, q * r / 10))
            c.put(d, ramp, 6, None, h + 3, 0, tuple(min(255, int(k * .6 + 90)) for k in col), False)
    shroom(6, 3, 9, 5)
    shroom(-1, 2, 22, 10)
    shroom(-8, 4, 5, 3.6)
    c.outline(0)
    return c


@prop('bush', 'bush~1', 'bush~2')
def bush(v):
    c = Can()
    sets = [[(-4, -4, 5), (4, -4, 5), (0, -6, 5), (0, -1, 5)], [(-5, -3, 4.5), (1, -5, 6), (6, -2, 4)], [(0, -5, 6), (-5, -1, 4), (5, -1, 4)]][v]
    c.leaves(sets, 'leaf', 3 if v != 1 else 2, 3, 30 + v, accent=[('leaf', 5), ('pink', 5), ('leaf', 5)][v], marks=1.3)
    c.outline(0)
    return c


@prop('planter', 'planter~1', 'planter~2')
def planter(v):
    c = Can()
    c.box(-10, 5, 20, 7, 8, 'stone', 5, 4)
    c.put(c.rect(-8, -8, 16, 5), 'wood', 1, UP, 6)
    c.shade(c.rect(-10, -2, 20, 1), 1)
    c.shade(c.rect(-10, 0, 20, 1), -1)
    c.shade(c.rect(-1, 1, 1, 4), -1)
    c.leaves([(-6, -7, 4), (0, -8, 5), (6, -7, 4), (-3, -5, 3.4), (3, -5, 3.4)], 'leaf', 3, 5, 35 + v, marks=1)
    cols = (('red', 4), ('gold', 4), ('purple', 5))[v]
    for x, y in ((-7, -8), (-2, -11), (3, -9), (6, -6), (-4, -5), (1, -6)):
        c.put(c.rect(x, y, 2, 2), *cols, (0, .2, 1), 12)
        c.shade(c.rect(x, y + 1, 2, 1), -1)
    c.outline(0)
    return c


@prop('snowman', 'snowman~1', 'snowman~2')
def snowman(v):
    c = Can()
    c.put(c.ell(0, 3, 8, 3), 'ice', 4, UP, 0)
    c.ball(0, -2, 6.4, 'ice', 5, 5.6, 3)
    c.ball(0, -10, 4.6, 'ice', 5, 4.2, 3)
    c.shade(c.ell(0, -6.4, 4, 1.2), -1)
    # scarf, carrot, coal, twig arms, hat
    sc = ('red', 'teal', 'pink')[v]
    c.put(c.rect(-4, -8, 8, 2), sc, 3, SOUTH, 10)
    c.put(c.rect(2, -7, 2, 5), sc, 4, SOUTH, 8)
    c.put(c.rect(-2, -12, 1, 2) | c.rect(1, -12, 1, 2), 'ink', 1, SOUTH, 14)
    c.put(c.rect(0, -10, 3, 1), 'gold', 3, SOUTH, 13)
    c.put(c.rect(0, -3, 1, 1) | c.rect(0, 0, 1, 1), 'ink', 1, SOUTH, 5)
    for s in (-1, 1):
        c.put(c.line([(s * 6, -4), (s * 9, -8)]) | c.line([(s * 8, -7), (s * 10, -6)]), 'wood', 2, SOUTH, 8)
    if v == 1:
        c.put(c.rrect(-4, -17, 8, 4, 2), 'red', 3, (0, .5, .8), 17)
        c.put(c.rect(-4, -14, 8, 1), 'ice', 5, SOUTH, 16)
        c.ball(0, -18, 1.6, 'ice', 5, base=3)
    elif v == 2:
        c.put(c.poly([(-4, -13), (3, -13), (4, -18), (-5, -18)]), 'concrete', 4, SOUTH, 17, .4)
        c.shade(c.rect(-4, -17, 8, 1), 1)
    else:
        c.put(c.rect(-5, -14, 11, 2), 'ink', 3, (0, .5, .8), 17)
        c.put(c.rect(-3, -20, 7, 6), 'ink', 3, SOUTH, 18)
        c.put(c.rect(-3, -15, 7, 1), 'red', 3, SOUTH, 18)
        c.shade(c.rect(-3, -20, 7, 1), 2)
    c.outline(1)
    return c


@prop('snowpile', 'snowpile~1')
def snowpile(v):
    c = Can()
    sets = [[(-6, 0, 6, 4), (5, 0, 7, 5), (-1, -3, 7, 6)], [(-3, -1, 9, 6), (6, 1, 6, 4)]][v]
    for x, y, rx, ry in sets:
        m = c.ell(x, y, rx, ry)
        c.put(m, 'ice', 5, c.round_n(x, y, rx, ry), np.maximum(0, 5 - c.cy), .1)
        c.shade(m & (c.cy > y + ry * .45), -1)
        c.shade(m & c.ell(x - 1, y - ry * .5, rx * .4, ry * .25), 1)
    c.shade(c.rect(-3, 1, 3, 1) | c.rect(4, -1, 2, 1), -1)
    c.outline(2)
    return c

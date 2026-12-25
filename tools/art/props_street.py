"""Street furniture, crates and barrels, fences, and the things you pick up."""
import numpy as np

from props_draw import BIG, Can, SOUTH, UP, norm
from props_kit import prop
from props_light import AMBER, COLD, COLD2, bolt, eye, post, ring, strip, stripes, warm

WARM = (255, 200, 110)


@prop('bench', 'bench~1')
def bench(v):
    c = Can()
    r = 'wood' if not v else 'teal'
    for x in (-9, 6):
        c.put(c.rect(x, -4, 3, 7), 'ink', 4, SOUTH, ('up', 3), .3)
    c.put(c.rect(-11, -10, 22, 5), r, 3, SOUTH, ('up', 5), .1)       # back
    c.shade(c.rect(-11, -10, 22, 1), 1)
    c.shade(c.rect(-11, -8, 22, 1), -2)
    c.put(c.rect(-11, -4, 22, 4), r, 4, UP, 6, .1)                   # seat
    c.shade(c.rect(-11, -2, 22, 1), -2)
    c.put(c.rect(-11, 0, 22, 1), r, 2, SOUTH, 5)
    for x in (-11, 9):
        c.put(c.rect(x, -6, 2, 5), 'ink', 5, SOUTH, 8, .3)
    c.outline(0)
    return c


@prop('bin', 'bin~1', 'bin~2')
def bin_(v):
    c = Can()
    if v == 1:      # wheelie bin
        c.put(c.poly([(-4, 3), (-5, -8), (4, -8), (3, 3)]), 'navy', 3, SOUTH, ('up', 4), .2)
        c.put(c.rrect(-6, -12, 12, 5, 1), 'navy', 4, (0, -.1, 1), 12, .2)
        c.shade(c.rect(-5, -8, 10, 1), 1)
        c.shade(c.rect(-2, -6, 1, 7) | c.rect(1, -6, 1, 7), -1)
        c.put(c.rect(-5, 2, 2, 2) | c.rect(3, 2, 2, 2), 'ink', 2, SOUTH, 1)
    else:
        r = 'teal' if not v else 'ink'
        c.cyl(0, 4, 4.4, 11, r, 3 if not v else 5, None, .5, gloss=.2)
        for x in (-3, 0, 3):
            c.shade(c.rect(x - 1, -5, 1, 8), -1)
        c.put(c.ell(0, -7, 4.9, 2.7), r, 4 if not v else 6, UP, 11, .2)
        c.put(c.ell(0, -7, 3.2, 1.5), 'ink', 1, UP, 8)
        c.put(c.rect(-2, -9, 3, 2), 'sand', 5, UP, 12)              # full to the brim
        c.put(c.rect(1, -8, 2, 1), 'red', 4, UP, 12)
    c.outline(0)
    return c


@prop('hydrant', 'hydrant~1')
def hydrant(v):
    c = Can()
    r = 'red' if not v else 'gold'
    i = 3
    c.cyl(0, 3, 3.6, 3, r, i - 1, i, .5)
    c.cyl(0, 2, 2.8, 9, r, i, None, .4, gloss=.4)
    c.put(c.rect(-5, -4, 10, 3), r, i, SOUTH, 6, .4)
    c.put(c.rect(-5, -4, 1, 3) | c.rect(4, -4, 1, 3), 'concrete', 5, SOUTH, 6, .4)
    c.put(c.ell(0, -2.5, 1.7, 1.7), 'concrete', 5, SOUTH, 6, .4)
    c.put(c.rect(-4, -8, 8, 2), r, i + 1, (0, .6, .8), 11, .4)
    c.ball(0, -9, 2.6, r, i, 2, 3, .4)
    c.put(c.rect(-1, -12, 2, 2), 'concrete', 5, (0, .5, .8), 14, .4)
    c.outline(0)
    return c


@prop('mailbox', 'mailbox~1')
def mailbox(v):
    c = Can()
    r = 'red' if not v else 'navy'
    c.cyl(0, 3, 4.6, 3, 'ink', 3, None, .5)
    c.cyl(0, 1, 4, 13, r, 3, None, .4, gloss=.4)
    c.put(c.ell(0, -12, 5, 3), r, 4, c.round_n(0, -12, 5, 3), 15, .4)
    c.put(c.rect(-5, -11, 10, 1), r, 2, SOUTH, 13)
    c.put(c.rect(-3, -9, 6, 1), 'ink', 0, SOUTH, 11)
    c.put(c.rect(-2, -6, 4, 4), 'sand', 5, SOUTH, 7)
    c.put(c.rect(-1, -5, 2, 1), r, 2, SOUTH, 7)
    c.outline(0)
    return c


@prop('phonebox')
def phonebox(v):
    c = Can()
    c.box(-7, 5, 14, 3, 9, 'red', 2, 2, gloss=.3)
    c.box(-6, 4, 12, 24, 7, 'red', 3, 3, 1, .4)
    # dome and the sign over the door
    c.put(c.ell(0, -23.5, 6.6, 3.6), 'red', 4, c.round_n(0, -23.5, 7, 4.5), 28, .4)
    c.put(c.rect(-5, -19, 10, 3), 'gold', 5, SOUTH, 23, .2, (255, 214, 130), True)
    for x in (-3, -1, 1, 3):
        c.put(c.rect(x, -18, 1, 1), 'ink', 2, SOUTH, 23)
    g = c.rect(-5, -14, 10, 14)
    c.put(g, 'gold', 4, SOUTH, ('up', 4), .7, (214, 158, 74), True)
    c.put(c.rect(-1, -11, 3, 5), 'ink', 3, SOUTH, 12, .2, (40, 26, 14), True)    # the telephone inside
    c.put(c.rect(0, -10, 1, 2), 'ink', 6, SOUTH, 12)
    for x in (-2, 1):
        c.put(c.rect(x, -14, 1, 14), 'red', 3, SOUTH, ('up', 4), .3)
    for y in (-10, -5):
        c.put(c.rect(-5, y, 10, 1), 'red', 3, SOUTH, ('up', 4), .3)
    c.outline(0)
    return c


def chair(c, x, y, ramp, face):
    """face: -1 looks west, 1 east."""
    c.put(c.rect(x - 2, y - 1, 5, 3), ramp, 4, UP, 6)
    c.put(c.rect(x - 2, y + 2, 1, 3) | c.rect(x + 2, y + 2, 1, 3), 'ink', 4, SOUTH, 3, .3)
    bx = x - 2 if face > 0 else x + 1
    c.put(c.rect(bx, y - 6, 2, 7), ramp, 3, SOUTH, 9)
    c.shade(c.rect(bx, y - 6, 2, 1), 1)


@prop('cafe_table', 'cafe_table~1', 'cafe_table~2')
def cafe_table(v):
    c = Can()
    r = ('red', 'cyan', 'wood')[v]
    chair(c, -8, -1, r, 1)
    chair(c, 8, -1, r, -1)
    c.put(c.ell(0, 5, 3.4, 1.6), 'ink', 4, UP, 1, .3)
    c.put(c.rect(-1, -1, 2, 6), 'ink', 5, SOUTH, ('up', 5), .3)
    c.cyl(0, 0, 6.4, 2, 'sand', 4, 5, .55, 6, sheen=False)
    if v != 1:
        c.put(c.rect(-3, -3, 2, 2), 'ink', 8, UP, 10)
        c.put(c.rect(2, -2, 2, 1), 'ink', 8, UP, 10)
        c.put(c.rect(0, -5, 1, 3), 'teal', 4, SOUTH, 11)
    else:
        c.put(c.rect(-1, -6, 2, 4), 'pink', 5, SOUTH, 11, .5)
        c.put(c.rect(2, -3, 2, 1), 'gold', 5, UP, 10)
    c.outline(0)
    return c


@prop('parasol', 'parasol~1', 'parasol~2')
def parasol(v):
    c = Can()
    a, b = ((('red', 3), ('sand', 5)), (('cyan', 3), ('sand', 5)), (('gold', 3), ('coral', 3)))[v]
    c.put(c.ell(0, 2, 5, 2.2), 'stone', 4, UP, 1)
    c.put(c.rect(-1, -14, 2, 16), 'wood', 5, SOUTH, ('up', 2))
    m = c.ell(0, -16, 13, 8.6)
    c.put(m, *a, c.round_n(0, -15, 14, 10), np.maximum(18, 22 - np.abs(c.cx) * .3), .05)
    ang = np.arctan2((c.cy + 19) * 1.5, c.cx)
    k = np.floor((ang + np.pi) / (np.pi * 2) * 10).astype(int)
    c.tint(m & (k % 2 == 0), *b)
    for q in range(10):
        t = q / 10 * np.pi * 2 - np.pi
        rib = c.line([(0, -19), (np.cos(t) * 13, -19 + np.sin(t) * 13 / 1.5)]) & m
        c.tilt(rib, 0, -.15)
    hem = m & ~c.ell(0, -17.5, 13, 8.4)
    c.shade(hem, -1)
    c.put(c.rect(-1, -21, 2, 2), 'wood', 5, UP, 25)
    c.outline(0)
    return c


@prop('newsstand', 'newsstand~1')
def newsstand(v):
    c = Can()
    r = 'teal' if not v else 'red'
    c.box(-13, 7, 26, 18, 10, r, 3, 3, gloss=.1)
    # open front, papers in racks, one warm bulb
    c.put(c.rect(-11, -8, 22, 8), 'gold', 3, SOUTH, ('up', 7), 0, (200, 140, 66), True)
    c.put(c.rect(-11, -8, 22, 1), 'gold', 2, SOUTH, 14, 0, (120, 78, 34), True)
    for x, y, cl in ((-10, -6, ('red', 4)), (-6, -7, ('cyan', 4)), (-6, -4, ('sand', 5)), (6, -6, ('pink', 4)), (3, -4, ('sand', 5)), (8, -3, ('cyan', 4)), (-10, -3, ('sand', 5))):
        c.put(c.rect(x, y, 3, 3), *cl, SOUTH, 9, 0, (52, 38, 24), True)
    c.put(c.ell(0, -5, 2, 2), 'skin', 4, SOUTH, 11, 0, (60, 40, 22), True)
    c.put(c.rect(-2, -3, 5, 3), 'navy', 3, SOUTH, 8)
    c.put(c.rect(-2, -8, 4, 2), 'wood', 3, SOUTH, 12)
    c.box(-13, 2, 26, 2, 2, 'wood', 5, 4, 5)
    for k in range(6):
        c.put(c.rect(-12 + k * 4, 3, 3, 3), ('sand', 'ink')[k % 2], (5, 7)[k % 2], SOUTH, 3)
        c.put(c.rect(-12 + k * 4, 4, 2, 1), 'ink', 3, SOUTH, 3)
    # striped awning
    aw = c.poly([(-14, -13), (13, -13), (15, -7), (-16, -7)])
    c.put(aw, r, 4, norm((0, .6, .8)), 18)
    s = ((c.X + 16) // 4) % 2 == 0
    c.tint(aw & s, 'sand', 5)
    c.shade(aw & (c.Y == -7), -1)
    c.put(c.rect(-9, -20, 18, 6), 'ink', 3, SOUTH, 23)
    c.text(-7, -19, 'NEWS', 'gold', 5, SOUTH, (255, 206, 110), True)
    c.outline(0)
    return c


@prop('cone', 'cone~1')
def cone(v):
    c = Can()
    if v:       # knocked over
        c.put(c.poly([(-6, 1), (4, -3), (5, 3)]), 'gold', 2, (0, .5, .8), 3)
        c.put(c.poly([(-2, 0), (1, -2), (2, 2), (-1, 2)]), 'ink', 8, (0, .5, .8), 3)
        c.put(c.rrect(4, -5, 3, 10, 1), 'rust', 3, (.8, .4, .4), 3)
    else:
        c.put(c.rrect(-5, 0, 10, 4, 1), 'rust', 3, UP, 1)
        c.shade(c.rect(-5, 3, 10, 1), -1)
        c.cyl(0, 2, 3.4, 11, 'rust', 4, None, .4, r2=.8, sheen=False)
        c.tint(c.rect(-4, -5, 8, 3), 'ink', 8)
        c.put(c.rect(-1, -10, 2, 1), 'rust', 5, UP, 11)
    c.outline(0)
    return c


@prop('crate', 'crate~1', 'crate~2')
def crate(v):
    c = Can()
    s = ((14, 9, 7), (12, 8, 6), (16, 10, 8))[v]
    w, h, d = s
    x = -w // 2
    b = 5
    c.box(x, b, w, h, d, 'wood', 4, 3)
    for q in range(2, d, 3):
        c.shade(c.rect(x + 1, b - h - d + q, w - 2, 1), -1)
    f = c.rect(x + 2, b - h + 2, w - 4, h - 4)
    c.shade(f, -1)
    c.tilt(c.rect(x + 2, b - h + 2, w - 4, 1), 0, -.2)
    if v == 1:
        c.put(c.rect(-3, b - h + 2, 6, 4), 'sand', 5, SOUTH, 5)
        c.put(c.rect(-1, b - h + 3, 2, 2), 'red', 3, SOUTH, 5)
    else:
        m = c.line([(x + 2, b - 3), (x + w - 3, b - h + 2)], 2) & f
        c.shade(m, 2)
        c.tilt(m, 0, -.15)
    for q in (x, x + w - 2):
        c.shade(c.rect(q, b - h, 2, h), 0)
        c.put(c.rect(q, b - h + 1, 1, 1) | c.rect(q, b - 2, 1, 1), 'ink', 4, SOUTH, 5)
    c.outline(0)
    return c


@prop('vosscrate', 'vosscrate~1')
def vosscrate(v):
    c = Can()
    c.box(-8, 5, 16, 11, 8, 'ink', 9, 8, gloss=.4)
    c.put(c.rect(-8, 3, 16, 2), 'ink', 5, SOUTH, ('up', 5), .3)
    strip(c, c.rect(-8, -4, 16, 1), 5)
    c.shade(c.rect(-8, -3, 1, 6) | c.rect(7, -3, 1, 6), -1)
    c.put(c.rect(-2, -14, 4, 8), 'ink', 6, UP, 11, .3)
    eye(c, 0, 0, 2.6, 5)
    if v:
        c.box(-6, -4, 12, 8, 5, 'ink', 9, 8, 11, .4)
        strip(c, c.rect(-6, -11, 12, 1), 5)
    c.outline(1)
    return c


@prop('barrel', 'barrel~1', 'barrel~2')
def barrel(v):
    c = Can()
    r, i = (('navy', 4), ('rust', 3), ('red', 3))[v]
    c.cyl(0, 5, 4.8, 12, r, i, i + 1, .5, gloss=.3)
    for y in (-4, 0):
        m = c.on & c.rect(-5, y, 10, 1) & (c.z < 11.5)
        c.shade(m, 1)
        c.tilt(m, 0, 0)
        c.shade(c.on & c.rect(-5, y + 1, 10, 1) & (c.z < 11.5), -1)
    c.put(c.ell(0, -7, 3.4, 1.4), r, i, UP, 12, .3)
    c.put(c.rect(1, -8, 2, 1), 'ink', 1, UP, 12)
    if v == 1:
        c.put(c.rect(-3, -2, 2, 3) | c.rect(2, -1, 1, 4), 'rust', 1, SOUTH, 5)
    if v == 2:
        bolt(c, -2, -5, 'gold', 4)
    c.outline(0)
    return c


@prop('pallets', 'pallets~1')
def pallets(v):
    c = Can()
    n = 3 if not v else 4
    for k in range(n):
        dx = (0, 1, -1, 0)[k]
        b = 7 - k * 4
        c.put(c.rect(-10 + dx, b - 4, 20, 4), 'wood', 0, SOUTH, k * 4 + 1)
        c.put(c.rect(-10 + dx, b - 4 - 9, 20, 9), 'wood', 0, UP, k * 4 + 2)
        for q in range(0, 9, 3):
            c.put(c.rect(-10 + dx, b - 13 + q, 20, 2), 'wood', 4 - (k % 2), (0, -.05, 1), k * 4 + 4)
        c.put(c.rect(-10 + dx, b - 4, 20, 1), 'wood', 4, SOUTH, k * 4 + 3)
        c.put(c.rect(-10 + dx, b - 1, 20, 1), 'wood', 2, SOUTH, k * 4)
        for x in (-10, -2, 7):
            c.put(c.rect(x + dx, b - 3, 3, 2), 'wood', 3, SOUTH, k * 4 + 1)
    c.outline(0)
    return c


def tyre(c, x, y, r=6.4, z=0, sq=.6):
    b = c.ell(x, y + 3, r, r * sq) | c.ell(x, y, r, r * sq) | (c.rect(int(x - r), int(y), int(2 * r), 3) & (np.abs(c.cx - x) < r))
    u = np.clip((c.cx - x) / r, -1, 1)
    c.put(b, 'ink', 2, norm(np.stack([u, np.sqrt(np.clip(1 - u * u, .05, 1)), np.full_like(u, .1)], -1)), z)
    t = c.ell(x, y, r, r * sq)
    c.put(t, 'ink', 3, c.round_n(x, y, r, r * sq) * .4 + np.array([0, 0, .8], np.float32), z + 3, .1)
    c.shade(t & ~c.ell(x, y + .8, r - .8, r * sq - .8), 1)
    c.put(c.ell(x, y, r * .5, r * sq * .5), 'ink', 0, UP, z)
    c.shade(b & ~t & (c.X % 3 == 0), 1)


@prop('tyres', 'tyres~1')
def tyres(v):
    c = Can()
    if v:
        tyre(c, -5, 0, 5.6)
        tyre(c, 5, 1, 5.6)
        tyre(c, 0, -4, 5.6, 4)
    else:
        for k in range(3):
            tyre(c, (0, 1, -.5)[k], 1 - k * 4, 6.6, k * 4)
    c.outline(0)
    return c


@prop('bollard')
def bollard(v):
    c = Can()
    c.cyl(0, 2, 2.9, 3, 'ink', 3, 4, .5)
    c.cyl(0, 1, 2.2, 8, 'ink', 5, None, .5, gloss=.3)
    c.ball(0, -7.5, 2.6, 'ink', 5, 2, 2, .4)
    c.put(c.rect(-2, -5, 4, 1), 'gold', 3, SOUTH, 6)
    c.outline(0)
    return c


# --- signs ------------------------------------------------------------------------------------------------------------

@prop('roadsign', 'roadsign~1', 'roadsign~2')
def roadsign(v):
    c = Can()
    post(c, -1, 2, -16, 2, 'concrete', 3)
    z = ('up', 2)
    if v == 0:      # the yellow diamond with a bend in it
        c.put(c.poly([(0, -29), (8, -21), (0, -13), (-8, -21)]), 'gold', 3, SOUTH, z, .2)
        c.put(c.poly([(0, -27), (6, -21), (0, -15), (-6, -21)]), 'gold', 4, SOUTH, z, .2)
        c.put(c.line([(-1, -18), (-1, -21), (1, -23), (1, -25)], 2), 'ink', 1, SOUTH, z)
    elif v == 1:    # shield
        c.put(c.poly([(-7, -28), (0, -27), (7, -28), (7, -20), (0, -13), (-7, -20)]), 'ink', 8, SOUTH, z, .2)
        c.put(c.poly([(-5, -26), (5, -26), (5, -20), (0, -15), (-5, -20)]), 'navy', 3, SOUTH, z, .2)
        c.text(-3, -24, '66', 'ink', 9, SOUTH)
    else:           # finger post
        for y, s, r in ((-27, 1, 'teal'), (-20, -1, 'teal')):
            p = [(-6, y), (5, y), (8, y + 2), (5, y + 5), (-6, y + 5)]
            c.put(c.poly([(x * s, yy) for x, yy in p]), r, 3, SOUTH, z, .2)
            c.put(c.rect(-4, y + 2, 7, 1), 'ink', 8, SOUTH, z)
    c.outline(0)
    return c


@prop('metro_sign')
def metro_sign(v):
    c = Can()
    c.put(c.rect(-4, 0, 8, 2), 'ink', 5, SOUTH, 1, .3)
    post(c, -1, 1, -20, 3, 'ink', 6)
    c.put(c.rrect(-8, -35, 16, 16, 3), 'navy', 3, SOUTH, ('up', 1), .4, (24, 60, 130), True)
    c.put(c.rrect(-8, -35, 16, 16, 3) & ~c.rrect(-7, -34, 14, 14, 2.4), 'ink', 8, SOUTH, ('up', 1), .4, (120, 170, 230), True)
    m = c.rect(-5, -32, 2, 10) | c.rect(3, -32, 2, 10) | c.poly([(-4, -32), (-3, -32), (0, -28), (2, -32), (3, -32), (1, -26), (-1, -26)])
    c.put(m, 'ink', 9, SOUTH, ('up', 1), .4, (225, 240, 255), True)
    c.squat(-14, 9)
    c.outline(0)
    return c


@prop('signal', 'signal~1')
def signal(v):
    c = Can()
    c.box(-4, 3, 8, 3, 4, 'concrete', 4, 3)
    post(c, -1, 0, -24, 3, 'ink', 5)
    for y in (-6, -11, -16):
        c.put(c.rect(2, y, 2, 1), 'ink', 6, SOUTH, ('up', 0))
    c.put(c.rrect(-5, -37, 10, 15, 3), 'ink', 2, SOUTH, ('up', 1), .2)
    c.shade(c.rrect(-5, -37, 10, 15, 3) & ~c.rrect(-4, -36, 8, 13, 2), 2)
    lit = 1 if v else 0
    for k, (y, r, col) in enumerate(((-33, 'red', (255, 60, 44)), (-27, 'leaf', (110, 255, 120)))):
        on = k == lit
        c.put(c.ell(0, y, 2.6, 2.6), r, 3 if on else 1, SOUTH, ('up', 1), .6, col if on else None, False)
        if on:
            c.put(c.ell(0, y, 1.3, 1.3), r, 5, SOUTH, ('up', 1), .6, warm(col, .6), False)
        c.put(c.rect(-3, int(y) - 3, 6, 1), 'ink', 4, SOUTH, ('up', 1))
    c.squat(-15, 10)
    c.outline(0)
    return c


# --- fences: one tile each, edges left open so they join -------------------------------------------------------------

@prop('fence_h')
def fence_h(v):
    c = Can()
    for y in (-9, -1):
        c.put(c.rect(-8, y, 16, 2), 'ink', 5, SOUTH, ('up', 2), .3)
        c.shade(c.rect(-8, y + 1, 16, 1), -2)
    for x in (-6, -2, 2, 6):
        c.put(c.rect(x - 1, -11, 2, 13), 'ink', 5, SOUTH, ('up', 2), .3)
        c.shade(c.rect(x, -11, 1, 13), -2)
        c.put(c.rect(x - 1, -13, 2, 2), 'ink', 6, SOUTH, 14, .3)
    m = c.rect(-1, 0, 0, 0)
    del m
    c.outline(1)
    return c.sprite(-8, 8)


@prop('fence_v')
def fence_v(v):
    c = Can()
    c.put(c.rect(-1, -17, 2, 16), 'ink', 6, UP, 10, .3)
    for y in (-6, 2):
        c.put(c.rect(-1, y - 10, 2, 11), 'ink', 5, SOUTH, ('up', y + 1), .3)
        c.shade(c.rect(0, y - 10, 1, 11), -2)
        c.put(c.rect(-1, y - 13, 2, 2), 'ink', 6, (0, .4, .9), 14, .3)
    c.put(c.rect(-1, -9, 2, 1) | c.rect(-1, -1, 2, 1), 'ink', 5, UP, 10, .3)
    c.outline(1)
    return c


def mesh(c, m):
    k = ((c.X + c.Y) % 4 == 0) | ((c.X - c.Y) % 4 == 0)
    return m & k


@prop('chain_h')
def chain_h(v):
    c = Can()
    m = mesh(c, c.rect(-8, -13, 16, 14))
    c.put(m, 'concrete', 3, SOUTH, ('up', 2), .3)
    c.put(c.rect(-8, -15, 16, 2), 'concrete', 5, SOUTH, 16, .4)
    c.shade(c.rect(-8, -14, 16, 1), -2)
    c.put(c.rect(-8, 1, 16, 1), 'concrete', 2, SOUTH, 1, .3)
    c.put(c.rect(-1, -16, 3, 18), 'concrete', 4, SOUTH, ('up', 2), .4)
    c.shade(c.rect(1, -16, 1, 18), -2)
    c.put(c.rect(-2, -17, 5, 2), 'concrete', 5, (0, .4, .9), 18, .4)
    return c.sprite(-8, 8)


@prop('chain_v')
def chain_v(v):
    c = Can()
    c.put(c.rect(-1, -24, 2, 16), 'concrete', 5, UP, 16, .4)
    c.shade(c.rect(0, -24, 1, 16), -2)
    c.put(c.rect(-1, -9, 2, 11), 'concrete', 3, SOUTH, ('up', 2), .3)
    c.put(c.rect(-1, -10, 3, 12), 'concrete', 4, SOUTH, ('up', 2), .4)
    c.put(c.rect(-2, -12, 5, 2), 'concrete', 5, (0, .4, .9), 17, .4)
    c.outline(1)
    return c


@prop('wall_h', 'wall_h~1')
def wall_h(v):
    c = Can()
    c.box(-8, 4, 16, 8, 8, 'stone', 5, 3)
    f = c.rect(-8, -4, 16, 8)
    for y, o in ((-4, 0), (0, 5)):
        c.shade(c.rect(-8, y + 3, 16, 1), -1)
        c.tilt(c.rect(-8, y, 16, 1), 0, -.2)
        for x in (-8 + o, 1 + o):
            c.shade(c.rect(x, y, 1, 3) & f, -1)
            c.tilt(c.rect(x + 1, y, 1, 3) & f, -.3, 0)
    c.shade(c.rect(-5 + v * 6, -3, 4, 2), 1)
    # coping
    c.put(c.rect(-8, -14, 16, 9), 'stone', 5, UP, 10)
    c.put(c.rect(-8, -5, 16, 2), 'stone', 4, SOUTH, 9)
    c.shade(c.rect(-8, -6, 16, 1), 1)
    c.shade(c.rect(-8, -14, 1, 11), -1)
    c.shade(c.rect(-8, -14, 16, 1), -2)
    c.put(c.rect(-8, 4, 16, 1), 'stone', 0, SOUTH, 0)
    return c.sprite(-8, 8)


@prop('wall_v', 'wall_v~1')
def wall_v(v):
    c = Can()
    c.put(c.rect(-4, -18, 8, 16), 'stone', 5, UP, 10)
    c.shade(c.rect(-4, -10 + v * 3, 8, 1), -1)
    c.tilt(c.rect(-4, -9 + v * 3, 8, 1), 0, -.3)
    c.put(c.rect(-4, -2, 8, 10), 'stone', 3, SOUTH, ('up', 8))
    c.put(c.rect(-4, -2, 8, 2), 'stone', 4, SOUTH, 9)
    c.shade(c.rect(-4, 3, 8, 1), -1)
    c.shade(c.rect(-1, 0, 1, 3) | c.rect(1, 4, 1, 4), -1)
    c.shade(c.rect(-4, -18, 1, 26) | c.rect(3, -18, 1, 26), -2)
    c.put(c.rect(-4, 8, 8, 1), 'stone', 0, SOUTH, 0)
    return c


@prop('picket_h')
def picket_h(v):
    c = Can()
    for y in (-7, -1):
        c.put(c.rect(-8, y, 16, 2), 'sand', 3, SOUTH, ('up', 2))
        c.shade(c.rect(-8, y + 1, 16, 1), -1)
    for x in (-7, -3, 1, 5):
        c.put(c.rect(x, -10, 3, 12), 'sand', 5, SOUTH, ('up', 2))
        c.shade(c.rect(x + 2, -10, 1, 12), -1)
        c.put(c.rect(x + 1, -11, 1, 1), 'sand', 5, SOUTH, 12)
        c.shade(c.rect(x, 1, 3, 1), -2)
    c.outline(0)
    return c.sprite(-8, 8)


@prop('picket_v')
def picket_v(v):
    c = Can()
    for y in (-9, -5, -1, 3):
        c.put(c.rect(-1, y - 11, 3, 11), 'sand', 4, SOUTH, ('up', y))
        c.put(c.rect(-1, y - 12, 3, 1), 'sand', 6, (0, .3, 1), 12)
        c.shade(c.rect(-1, y - 8, 3, 1), -2)
    c.outline(0)
    return c


# --- pickups ----------------------------------------------------------------------------------------------------------

@prop('pickup_fuse')
def pickup_fuse(v):
    c = Can()
    # a glass tube with brass caps, tilted for charm
    c.put(c.rrect(-4, -13, 8, 4, 1), 'gold', 3, SOUTH, 13, .6)
    c.put(c.rrect(-4, 0, 8, 4, 1), 'gold', 3, SOUTH, 2, .6)
    c.shade(c.rect(-3, -13, 6, 1) | c.rect(-3, 0, 6, 1), 1)
    c.shade(c.rect(-3, -10, 7, 1) | c.rect(-3, 3, 7, 1), -1)
    g = c.rect(-3, -9, 6, 9)
    c.put(g, 'gold', 4, SOUTH, ('up', 3), .8, (255, 176, 60), False)
    c.put(c.line([(0, -9), (-2, -6), (1, -4), (-1, 0)], 1) & g, 'gold', 6, SOUTH, ('up', 3), .8, (255, 246, 210), False)
    c.put(c.rect(-3, -9, 1, 9), 'gold', 5, (-.7, .7, 0), ('up', 3), .8, (255, 206, 110), False)
    c.outline(0)
    return c


@prop('pickup_box', 'pickup_box~1')
def pickup_box(v):
    c = Can()
    c.box(-7, 4, 14, 8, 7, 'wood', 5, 4)
    c.put(c.rect(-1, -11, 3, 7), 'sand', 5, UP, 8)
    c.put(c.rect(-1, -4, 3, 4), 'sand', 4, SOUTH, 6)
    c.put(c.rect(-6, 0, 4, 2), 'ink', 8, SOUTH, 3)
    c.put(c.rect(3, 0, 3, 3), 'red', 3, SOUTH, 3)
    if v:
        c.put(c.rect(-3, -13, 3, 3) | c.rect(1, -13, 3, 3), 'red', 4, SOUTH, 10)
        c.tint(c.rect(-1, -11, 3, 11), 'red', 3)
    c.outline(0)
    return c


@prop('pickup_battery')
def pickup_battery(v):
    c = Can()
    c.box(-6, 4, 12, 11, 6, 'ink', 9, 8, gloss=.4)
    c.put(c.rect(-4, -14, 3, 3) | c.rect(1, -14, 3, 3), 'ink', 5, SOUTH, 13, .5)
    c.shade(c.rect(-4, -14, 3, 1) | c.rect(1, -14, 3, 1), 2)
    for k, y in enumerate((-5, -2, 1)):
        c.put(c.rect(-4, y, 8, 2), 'cyan', 5, SOUTH, 6, .5, COLD if k else COLD2, False)
    c.outline(1)
    return c


@prop('pickup_reel')
def pickup_reel(v):
    c = Can()
    c.cyl(0, 3, 8, 4, 'concrete', 3, None, .8, gloss=.5)
    m = c.ell(0, -3, 8, 6.4)
    c.put(m, 'concrete', 5, UP, 4, .5)
    c.shade(m & ~c.ell(0, -2.4, 7, 5.4), 1)
    for k in range(5):
        a = -np.pi / 2 + k * np.pi * 2 / 5
        c.put(c.ell(np.cos(a) * 4.4, -3 + np.sin(a) * 3.4, 1.8, 1.4), 'ink', 1, UP, 3)
    c.put(c.ell(0, -3, 1.2, 1), 'ink', 2, UP, 4)
    c.put(c.line([(6, 1), (9, 4), (12, 3)], 2), 'ink', 3, UP, 1, .5)
    c.put(c.rect(8, 4, 1, 1) | c.rect(10, 4, 1, 1), 'ink', 7, UP, 1)
    c.outline(0)
    return c


@prop('pickup_dog_0', 'pickup_dog_1')
def pickup_dog(v):
    c = Can()
    r = 'wood'
    # tail first: it is the part that moves
    t = [(-5, 1), (-8, -1), (-8, -5)] if v == 0 else [(-5, 1), (-9, 1), (-10, -2)]
    c.put(c.line(t, 2), r, 5, SOUTH, 4)
    c.put(c.ell(-1.5, -.5, 5, 4.8), r, 5, c.round_n(-1.5, -.5, 5, 4.8), 4)
    c.put(c.rect(1, -4, 4, 8), r, 5, SOUTH, ('up', 4))
    c.put(c.rect(2, -2, 3, 4), 'sand', 5, SOUTH, 4)
    c.put(c.rect(1, 3, 2, 1) | c.rect(4, 3, 2, 1) | c.rect(-5, 3, 4, 1), 'sand', 5, SOUTH, 0)
    y = -1 if v == 0 else 0
    c.put(c.rrect(0, -12 + y, 8, 7, 2), r, 5, c.round_n(4, -8 + y, 5, 5), 12)
    c.put(c.rect(5, -9 + y, 5, 3), 'sand', 5, (.4, .7, .5), 10)
    c.put(c.rect(9, -9 + y, 2, 2), 'ink', 1, SOUTH, 11)
    c.put(c.rect(5, -10 + y, 1, 2), 'ink', 0, SOUTH, 12)
    c.put(c.rrect(-1, -12 + y, 3, 6, 1), r, 3, (-.4, .8, .4), 11)
    c.put(c.rect(1, -5, 6, 1), 'red', 4, SOUTH, 7)
    c.put(c.rect(5, -4, 1, 1), 'gold', 5, SOUTH, 6)
    if v:
        c.put(c.rect(7, -6, 2, 2), 'pink', 4, SOUTH, 9)
    c.outline(0)
    return c


@prop('pickup_part')
def pickup_part(v):
    c = Can()
    c.box(-9, 5, 18, 2, 8, 'ink', 5, 4, gloss=.3)
    for x in (-5, 5):
        c.cyl(x, 2, 3.8, 11, 'rust', 4, 5, .5, 2, .6)
        for y in range(-8, 2, 2):
            c.shade(c.rect(x - 4, y, 8, 1) & c.on & (c.z < 12), -2)
        c.put(c.ell(x, -9, 1.6, .9), 'ink', 2, UP, 13)
    c.put(c.rect(-6, -13, 12, 3), 'ink', 6, SOUTH, 14, .4)
    c.shade(c.rect(-6, -13, 12, 1), 1)
    c.put(c.rect(-1, -10, 2, 10), 'gold', 5, SOUTH, 8, .3, (255, 190, 80), False)
    c.put(c.line([(0, -9), (-1, -6), (1, -4), (0, -1)]), 'gold', 6, SOUTH, 8, .3, (255, 244, 200), False)
    c.outline(0)
    return c


@prop('pickup_seed')
def pickup_seed(v):
    c = Can()
    c.put(c.poly([(0, 3), (-6, 1), (-7, -4), (-2, 0)]) | c.poly([(0, 3), (6, 1), (7, -4), (2, 0)]), 'leaf', 3, (0, .6, .8), 3)
    m = c.ell(0, -4.5, 4.4, 6)
    c.put(m, 'leaf', 5, c.round_n(0, -4.5, 4.4, 6), ('up', 3), .4, (100, 220, 80), False)
    c.put(c.ell(0, -3.5, 2.4, 3.6), 'leaf', 6, None, 7, .4, (226, 255, 180), False)
    c.put(c.line([(-3, -3), (-1, -10)]) | c.line([(3, -3), (1, -10)]), 'leaf', 4, None, 7, .2, (60, 150, 60), False)
    c.put(c.rect(-1, -12, 2, 2), 'leaf', 3, SOUTH, 13)
    c.outline(0)
    return c


@prop('pickup_plans')
def pickup_plans(v):
    c = Can()
    for (x, y, r, i) in ((-1, -4, 'navy', 4), (1, 0, 'navy', 4)):
        m = c.line([(x - 6, y + 3), (x + 5, y - 3)], 4)
        c.put(m, r, i, (0, .5, .8), 3)
        c.shade(m & ~np.roll(m, 1, 0), 1)
        c.shade(m & ~np.roll(m, -1, 0), -1)
        c.put(c.ell(x + 5.5, y - 3, 1.8, 2.4), 'ice', 5, (.7, .4, .5), 3)
        c.put(c.rect(x + 5, y - 3, 1, 1), 'navy', 2, UP, 3)
        for k in (-3, 0):
            c.put(c.rect(x + k, y - k // 2 - 1, 2, 1), 'ice', 5, (0, .4, .9), 4)
    c.put(c.line([(-1, -5), (1, 2)], 2), 'red', 3, (0, .5, .8), 5)
    c.outline(0)
    return c

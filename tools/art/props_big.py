"""The showpieces: cranes, statues, fountains, fires, signs, and the odd things each region is remembered for."""
import numpy as np

from props_draw import BIG, Can, SOUTH, UP, bend, norm
from props_kit import prop
from props_light import AMBER, COLD, COLD2, bulb, eye, post, ring, strip, stripes, warm
from props_nature import trunk

FIRE = (255, 120, 30)


def beam(c, a, b, w, ramp, i, base, n=SOUTH, z=None):
    """A straight girder with a lit top edge."""
    m = c.line([a, b], w)
    c.put(m, ramp, i, n, z if z is not None else ('up', base), .3)
    c.shade(m & ~np.roll(m, 1, 0), 1)
    return m


# --- the docks --------------------------------------------------------------------------------------------------------

@prop('crane')
def crane(v):
    c = Can(180, 220, 90, 170)
    g = 'gold'
    # far legs first, one step down so the near ones stand out
    for x in (-27, 21):
        c.put(c.rect(x + 3, -76, 5, 68), g, 1, SOUTH, ('up', -8), .3)
    c.put(c.rect(-24, -40, 50, 3), g, 1, SOUTH, 36, .3)
    # near legs on wheeled feet
    for x in (-30, 20):
        c.box(x - 4, 14, 16, 5, 6, 'ink', 4, 3, gloss=.3)
        for q in (-2, 4):
            c.put(c.ell(x + q + 2, 12, 2.4, 2.4), 'ink', 1, SOUTH, 2)
            c.put(c.rect(x + q + 1, 11, 2, 2), 'ink', 5, SOUTH, 3)
        c.put(c.rect(x, -66, 8, 75), g, 2, SOUTH, ('up', 12), .3)
        c.shade(c.rect(x, -66, 1, 75), 1)
        c.shade(c.rect(x + 7, -66, 1, 75), -1)
        for y in range(-60, 4, 12):
            c.shade(c.rect(x + 1, y, 6, 1), -1)
            c.shade(c.rect(x + 2, y + 3, 1, 1) | c.rect(x + 5, y + 3, 1, 1), 1)
        stripes(c, c.rect(x, 0, 8, 9), (g, 3), ('ink', 2), 3)
    # cross brace between them
    for a, b in (((-23, -32), (20, -62)), ((-23, -62), (20, -32))):
        beam(c, a, b, 3, g, 2, 12)
    c.put(c.rect(-22, -32, 42, 5), g, 2, SOUTH, 42, .3)
    c.shade(c.rect(-22, -32, 42, 1), 1)
    c.shade(c.rect(-22, -28, 42, 1), -1)
    # ladder up one leg
    for y in range(-62, 8, 3):
        c.put(c.rect(-28, y, 4, 1), 'ink', 6, SOUTH, 12 - y, .3)
    # the long girder
    c.put(c.rect(-45, -82, 90, 7), g, 3, UP, 90, .2)
    c.put(c.rect(-45, -75, 90, 9), g, 2, SOUTH, ('up', 12), .3)
    c.shade(c.rect(-45, -76, 90, 1), 1)
    c.shade(c.rect(-45, -67, 90, 1), -1)
    for x in range(-44, 40, 11):
        t1 = c.poly([(x + 1, -69), (x + 5, -73), (x + 9, -69)])
        c.put(t1, g, 0, SOUTH, ('up', 12))
    c.text(-9, -73, '07', 'ink', 9, SOUTH, None, True, None, 1, 1)
    # machine house
    c.box(16, -80, 22, 12, 7, 'teal', 4, 3, 90, .2)
    c.put(c.rect(19, -89, 5, 5) | c.rect(27, -89, 5, 5), 'gold', 4, SOUTH, 97, .6, (255, 190, 90), True)
    c.shade(c.rect(16, -82, 22, 1), -1)
    for x in (34, 36):
        c.shade(c.rect(x, -90, 1, 7), -1)
    # mast and stays
    for a, b in (((-6, -80), (-1, -116)), ((6, -80), (1, -116))):
        beam(c, a, b, 3, g, 2, 12)
    c.put(c.rect(-4, -98, 9, 2) | c.rect(-3, -108, 6, 2), g, 3, SOUTH, 105, .3)
    c.put(c.line([(0, -116), (-43, -80)]) | c.line([(0, -116), (40, -86)]) | c.line([(0, -112), (-24, -80)]), 'ink', 5, SOUTH, 110, .2)
    # cab with a view
    c.box(-41, -56, 13, 10, 5, 'red', 4, 3, 68, .3)
    c.put(c.rect(-40, -64, 11, 5), 'cyan', 3, SOUTH, 74, .8)
    c.put(c.rect(-39, -64, 3, 2), 'cyan', 5, SOUTH, 76, .8)
    c.put(c.rect(-35, -64, 1, 5), 'red', 2, SOUTH, 74)
    # hook block on its cables
    for x in (-13, -9):
        c.put(c.rect(x, -66, 1, 22), 'ink', 5, SOUTH, 70, .2)
    c.box(-16, -36, 11, 6, 3, 'red', 4, 3, 46, .3)
    stripes(c, c.rect(-16, -39, 11, 2), ('gold', 4), ('ink', 2), 2)
    c.put(c.rect(-11, -36, 2, 3), 'ink', 6, SOUTH, 46, .4)
    c.put((c.ell(-10, -30.5, 3.6, 3.6) & ~c.ell(-10.4, -31, 1.7, 1.7)) & ~c.rect(-14, -34, 3, 4), 'ink', 6, SOUTH, 42, .5)
    # the light on top keeps blinking whatever happens to the city
    c.put(c.rrect(-2, -121, 5, 5, 1.5), 'red', 4, SOUTH, 130, .5, (255, 44, 36), False)
    c.put(c.rect(-1, -120, 2, 2), 'red', 6, SOUTH, 131, .5, (255, 190, 170), False)
    c.put(c.rect(-45, -77, 2, 2) | c.rect(43, -77, 2, 2), 'red', 5, SOUTH, 90, .5, (255, 44, 36), False)
    c.outline(0)
    return c


@prop('anchor')
def anchor(v):
    c = Can()
    c.box(-10, 7, 20, 5, 9, 'stone', 5, 4)
    i = 4
    z = ('up', 2)
    c.put(c.rect(-2, -19, 4, 20), 'ink', i, SOUTH, z, .3)
    c.put(c.rect(-7, -17, 14, 3), 'ink', i, SOUTH, z, .3)
    c.put(c.ell(0, -21.5, 3.6, 3.6) & ~c.ell(0, -21.5, 1.6, 1.6), 'ink', i + 1, SOUTH, z, .3)
    arc = c.ell(0, -8, 11, 10.5) & ~c.ell(0, -10, 8.6, 8.6) & (c.Y > -7)
    c.put(arc, 'ink', i, SOUTH, z, .3)
    for s in (-1, 1):
        c.put(c.poly([(s * 7, -7), (s * 13, -7), (s * 11, -13)]), 'ink', i, SOUTH, z, .3)
    m = c.on & (c.r == c.r[-1 + c.oy, 0 + c.ox])
    c.shade(m & ~np.roll(m, 1, 0), 1)
    c.shade(c.rect(1, -19, 1, 19), -1)
    c.put(c.rect(-7, -17, 2, 3) | c.rect(5, -17, 2, 3), 'rust', 3, SOUTH, 18)
    c.put(c.rect(-1, -8, 1, 4) | c.rect(4, 0, 3, 1) | c.rect(-8, -3, 2, 2), 'rust', 3, SOUTH, 8)
    c.outline(0)
    return c


@prop('nets', 'nets~1')
def nets(v):
    c = Can()
    for x in (-12, 11):
        c.put(c.rect(x, -14, 2, 17), 'wood', 3, SOUTH, ('up', 3))
        c.put(c.rect(x - 1, -15, 4, 2), 'wood', 5, (0, .5, .8), 17)
    f = bend((-11, -12), (12, -12), 3)
    drape = np.zeros_like(c.on)
    for k in range(47):
        t = k / 46
        x, y = f(t)
        h = 11 + np.sin(t * 9) * 1.5
        drape |= c.rect(round(x), round(y), 1, round(h))
    m = drape
    c.put(m, 'teal', 1, norm((0, .9, .4)), ('up', 3))
    k = ((c.X + c.Y) % 4 == 0) | ((c.X - c.Y) % 4 == 0)
    c.shade(m & k, 2)
    c.put(c.curve(f, 0, 1, 1), 'sand', 4, SOUTH, 14)
    for x, y, r in ((-8, 2, 'red'), (-2, 4, 'gold'), (5, 3, 'red')) if not v else ((-6, 3, 'gold'), (7, 2, 'cyan')):
        c.ball(x, y - 1, 3, r, 3 if r != 'gold' else 4, base=5, gloss=.3)
        c.put(c.rect(x - 3, y - 1, 6, 1), 'sand', 5, None, 3)
    c.outline(0)
    return c


@prop('buoy')
def buoy(v):
    c = Can()
    c.put(c.ell(0, 1, 7, 3.4), 'cyan', 3, UP, 0, 2)
    c.put(c.ell(0, 0, 5.6, 2.8), 'red', 2, SOUTH, 1, .4)
    c.ball(0, -3, 5.4, 'red', 3, 4.6, 2, .4)
    c.tint(c.rect(-6, -4, 12, 2) & c.on, 'ink', 8)
    for x in (-3, 2):
        c.put(c.line([(x, -6), (0 if x > 0 else -1, -13)]), 'ink', 6, SOUTH, 9, .3)
    c.put(c.rect(-2, -10, 4, 1), 'ink', 5, SOUTH, 11)
    c.put(c.rrect(-2, -16, 4, 4, 1), 'gold', 4, SOUTH, 15, .5, AMBER, False)
    c.put(c.rect(-1, -15, 2, 2), 'gold', 6, SOUTH, 15, .5, (255, 236, 180), False)
    c.outline(0)
    return c


@prop('rowboat', 'rowboat~1')
def rowboat(v):
    c = Can()
    r = ('red', 'cyan')[v]
    hull = c.poly([(-15, -3), (-11, -7), (6, -7), (15, -2), (7, 4), (-10, 4)])
    c.put(np.roll(hull, 3, 0) | hull, r, 3, norm((0, .9, .3)), 2, .3)
    c.shade(np.roll(hull, 3, 0) & ~np.roll(hull, 1, 0), -1)
    c.put(hull, 'wood', 5, UP, 6)
    inn = c.poly([(-12, -3), (-9, -5), (5, -5), (11, -2), (6, 2), (-9, 2)])
    c.put(inn, 'wood', 2, UP, 3)
    c.shade(inn & ~np.roll(inn, 2, 0), -1)
    for x in (-6, 2):
        c.put(c.rect(x, -5, 3, 7), 'wood', 4, UP, 5)
        c.shade(c.rect(x + 2, -5, 1, 7), -1)
    c.put(c.line([(-9, -8), (7, 5)]), 'sand', 5, UP, 7)
    c.put(c.line([(6, 4), (9, 6)], 2), 'sand', 5, UP, 6)
    c.outline(0)
    return c


@prop('winch')
def winch(v):
    c = Can()
    c.box(-12, 7, 24, 3, 11, 'ink', 4, 3, gloss=.3)
    m = c.rect(-7, -11, 14, 14)
    t = (c.cy + 4) / 7
    c.put(m, 'gold', 2, norm(np.stack([np.zeros_like(t), np.clip(.7 + t * .6, 0, 1), np.clip(.75 - t * .8, 0, 1)], -1)), np.maximum(3, 4 - c.cy), .3)
    for x in range(-6, 7, 2):
        c.shade(c.rect(x, -11, 1, 14), -1)
        c.tilt(c.rect(x + 1, -11, 1, 14), .3, 0)
    for x in (-10, 7):
        c.put(c.rrect(x, -14, 4, 19, 2), 'red', 3, SOUTH, ('up', 6), .4)
        c.shade(c.rect(x, -13, 1, 17), 1)
    c.put(c.line([(11, -5), (14, -5), (14, -11)], 2), 'ink', 6, SOUTH, 10, .4)
    c.put(c.line([(-2, 3), (-5, 7), (-11, 9)], 1), 'gold', 3, UP, 2)
    c.outline(0)
    return c


@prop('valve')
def valve(v):
    c = Can()
    c.cyl(0, 6, 6, 6, 'ink', 4, 5, .5, gloss=.3)
    c.cyl(0, 2, 3, 8, 'teal', 3, None, .5, gloss=.3)
    c.put(c.rect(-9, -2, 18, 4), 'teal', 3, norm((0, .8, .5)), 7, .3)
    for x in (-10, 8):
        c.put(c.rect(x, -4, 2, 8), 'teal', 4, SOUTH, 7, .3)
    # the wheel: big, red, asking to be turned
    w = c.ell(0, -10, 9.4, 8)
    c.put(w & ~c.ell(0, -10, 6.8, 5.6), 'red', 3, c.round_n(0, -10, 9.4, 8), 16, .4)
    for a in range(3):
        t = a * np.pi / 3 + .3
        c.put(c.line([(np.cos(t) * 7, -10 + np.sin(t) * 6), (-np.cos(t) * 7, -10 - np.sin(t) * 6)], 2) & c.ell(0, -10, 7, 6), 'red', 3, (0, .5, .8), 15, .4)
    c.shade(w & ~np.roll(w, 1, 0), 1)
    c.ball(0, -10, 2.4, 'gold', 3, base=6, gloss=.4)
    c.outline(0)
    return c


# --- frosthill --------------------------------------------------------------------------------------------------------

@prop('sled')
def sled(v):
    c = Can()
    for y in (-4, 3):
        c.put(c.curve(lambda t: (-9 + 16 * t, y + 2 - (t > .85) * (t - .85) * 26), 0, 1, 1), 'ink', 6, SOUTH, 1, .5)
    c.put(c.rect(-8, -6, 14, 9), 'red', 2, SOUTH, 3)
    for y in (-7, -4, -1):
        c.put(c.rect(-9, y, 15, 2), 'red', 3, UP, 5)
        c.shade(c.rect(-9, y, 15, 1), 1)
    c.put(c.rect(-6, -7, 2, 8) | c.rect(2, -7, 2, 8), 'wood', 3, UP, 5)
    c.put(c.curve(bend((6, -5), (11, 1), 2), 0, 1, 1), 'sand', 5, UP, 4)
    c.outline(0)
    return c


@prop('logs', 'logs~1')
def logs(v):
    c = Can()
    rows = [(-7, 2), (0, 2), (7, 2), (-3.5, -3.5), (3.5, -3.5), (0, -9)]
    for k in range(0, len(rows)):
        x, y = rows[k]
        L = 7
        c.put(c.rect(round(x - 3), round(y) - L - 2, 7, L + 2), 'wood', 3, norm(np.stack([(c.cx - x) / 4, np.zeros_like(c.cx), np.full_like(c.cx, .8)], -1)), 9)
        c.shade(c.rect(round(x - 3), round(y) - L - 2, 1, L + 2), -1)
        e = c.ell(x + .5, y, 3.5, 3.5)
        c.put(e, 'wood', 5, SOUTH, 6 - y)
        c.shade(e & ~c.ell(x + .5, y, 2.6, 2.6), -2)
        c.put(c.ell(x + .5, y, 1.2, 1.2), 'wood', 4, SOUTH, 6 - y)
    if not v:       # the frosty version wears a cap
        for x, y, w in ((-7, -10, 4), (4, -10, 5), (-3, -20, 7)):
            m = c.rrect(x, y - 1, w, 4, 1)
            c.put(m, 'ice', 5, UP, 18, .1)
            c.shade(m & ~np.roll(m, -1, 0), -1)
    c.outline(0)
    return c


@prop('ice_bear')
def ice_bear(v):
    c = Can()
    # a block of packed snow, then a bear that is rather pleased with itself
    c.box(-15, 12, 30, 6, 13, 'ice', 5, 4, gloss=.2)
    c.shade(c.rect(-15, 10, 30, 2), -1)
    g = .85
    def lump(x, y, rx, ry, i=3, hi=True):
        m = c.ell(x, y, rx, ry)
        c.put(np.roll(m, 1, 0) & c.on & ~m, 'ice', 1, SOUTH, 12 - y, g)
        c.ball(x, y, rx, 'ice', i, ry, 8, g, hi)
        return m
    lump(-6, 3, 5, 3.4)                     # feet
    lump(6, 3, 5, 3.4)
    b = lump(0, -6, 10, 10.4, 3)            # belly
    c.shade(c.ell(0, -4, 6, 7), 1)
    c.shade(c.ell(-2.5, -8, 2.4, 2), 1)
    lump(-10, -6, 3.4, 6.6, 3)              # one paw down
    lump(11, -15, 3.4, 6.6, 3)              # one waving
    lump(12, -21, 3.6, 3.4, 4)
    lump(-6, -28, 2.8, 2.8, 3)              # ears
    lump(6, -28, 2.8, 2.8, 3)
    lump(0, -21, 8.4, 7.6, 3)               # head
    lump(0, -18.4, 4, 3, 4, False)          # snout
    c.put(c.rect(-1, -20, 3, 2), 'navy', 1, SOUTH, 30, .5)
    c.put(c.rect(-4, -23, 2, 2) | c.rect(3, -23, 2, 2), 'navy', 1, SOUTH, 32, .5)
    c.put(c.rect(-4, -23, 1, 1) | c.rect(3, -23, 1, 1), 'ice', 6, SOUTH, 32, .5)
    # cut facets that flash as you drive by
    for pts in ([(-6, -12), (-2, -14), (-5, -7)], [(4, -9), (7, -5), (4, -2)], [(-6, -25), (-2, -27), (-4, -22)]):
        m = c.poly(pts) & b if pts[0][1] > -20 else c.poly(pts)
        c.shade(m, 1)
        c.n[m] = norm((-.5, .5, .7))
    c.outline(0)
    return c


# --- fire -------------------------------------------------------------------------------------------------------------

def flame(c, x, base, w, h, phase, z0=0):
    """Three nested tongues, each hotter than the one around it."""
    for k, (sc, ramp, i, col) in enumerate(((1, 'red', 4, (232, 60, 20)), (.7, 'gold', 3, (255, 138, 30)), (.42, 'gold', 5, (255, 226, 130)))):
        hh, ww = h * sc, w * sc
        t = np.clip((base - c.cy) / hh, 0, 1)
        sway = np.sin(phase + t * 4.2) * t * w * .24 * (1 + k * .15)
        prof = np.sin(np.clip(t * .82 + .18, 0, 1) * np.pi) ** .8 * (1 - t * .25)
        m = (np.abs(c.cx - x - sway) < ww / 2 * prof + .2) & (c.cy < base) & (c.cy > base - hh)
        c.put(m, ramp, i, SOUTH, np.maximum(0, base - c.cy) + z0, 0, col, False)


@prop('fire_0', 'fire_1', 'fire_2', 'fire_3')
def fire(v):
    c = Can()
    p = v * np.pi / 2
    flame(c, -5, 3, 7, 11 + 3 * np.sin(p + 1), p + 2)
    flame(c, 5, 3, 7, 12 + 3 * np.sin(p + 3), p + 4)
    flame(c, 0, 4, 12, 20 + 3 * np.sin(p), p)
    for k in range(2):
        y = -14 - ((v * 3 + k * 6) % 10)
        x = (-4, 5)[k] + (v % 2)
        c.put(c.rect(x, y, 1 + k, 1), 'gold', 4, SOUTH, -y, 0, (255, 150, 40), False)
    return c


@prop('campfire_0', 'campfire_1', 'campfire_2')
def campfire(v):
    c = Can()
    for x, y in ((-8, 1), (-6, 4), (-1, 6), (5, 5), (8, 1), (6, -3), (-6, -3)):
        c.ball(x, y, 2.6, 'stone', 3, 2, 3, hi=False)
    c.put(c.ell(0, 1, 5.4, 3), 'red', 2, UP, 0, 0, (150, 36, 14), False)
    for a, b in (((-6, 4), (4, -1)), ((6, 4), (-4, -1))):
        m = c.line([a, b], 3)
        c.put(m, 'wood', 2, (0, .6, .8), 3)
        c.shade(m & ~np.roll(m, 1, 0), 1)
    c.outline(0)
    p = v * np.pi * 2 / 3
    flame(c, 0, 3, 10, 15 + 2.4 * np.sin(p), p)
    flame(c, 3, 3, 5, 9 + 2 * np.sin(p + 2), p + 2)
    y = -13 - v * 2
    c.put(c.rect(-3 + v * 2, y, 1, 1), 'gold', 4, SOUTH, -y, 0, (255, 150, 40), False)
    return c


# --- the foundry ------------------------------------------------------------------------------------------------------

@prop('ladle')
def ladle(v):
    c = Can()
    c.box(-11, 9, 22, 3, 8, 'ink', 4, 3)
    c.cyl(0, 7, 9, 13, 'ink', 4, None, .5, 2, .2, r2=10.4)
    for y in (-4, 2):
        m = c.rect(-12, y, 24, 2) & c.on & (c.z > 2)
        c.tint(m, 'rust', 3)
        c.shade(c.rect(-12, y + 1, 24, 1) & c.on & (c.z > 2), -1)
    top = c.ell(0, -7, 11, 5.6)
    c.put(top, 'ink', 6, UP, 16, .2)
    hot = c.ell(0, -6.6, 9, 4.2)
    c.put(hot, 'gold', 3, UP, 14, .2, (255, 128, 30), False)
    c.put(c.ell(-1, -6.2, 6, 2.4), 'gold', 5, UP, 14, .2, (255, 220, 110), False)
    c.put(c.rect(2, -8, 4, 1) | c.rect(-6, -5, 3, 1), 'red', 3, UP, 14, 0, (190, 50, 20), False)
    # a dribble over the lip
    c.put(c.rect(6, -4, 2, 6) | c.rect(7, 1, 1, 3), 'gold', 4, SOUTH, 9, 0, (255, 150, 40), False)
    for s in (-1, 1):
        c.put(c.rect(-14 if s < 0 else 11, -6, 3, 5), 'ink', 5, SOUTH, 12, .3)
        c.put(c.line([(s * 12, -6), (s * 9, -17)], 2), 'rust', 3, SOUTH, 20, .2)
    c.put(c.rect(-10, -19, 20, 3), 'rust', 4, SOUTH, 24, .2)
    c.shade(c.rect(-10, -17, 20, 1), -1)
    c.put(c.rect(-2, -21, 4, 2), 'ink', 6, SOUTH, 26, .3)
    c.outline(0)
    return c


@prop('pipes', 'pipes~1')
def pipes(v):
    c = Can()
    r, i = (('rust', 3), ('teal', 3))[v]
    rows = [(-13, 5), (-4, 5), (5, 5), (14, 5), (-8.5, -3), (.5, -3), (9.5, -3), (-4, -11), (5, -11)]
    c.put(c.rect(-20, 7, 40, 3), 'wood', 2, SOUTH, 1)
    for x, y in rows:
        L = 13
        b = c.rect(round(x - 4), round(y) - L, 9, L)
        u = (c.cx - x - .5) / 4.6
        c.put(b, r, i, norm(np.stack([u, np.full_like(u, .1), np.sqrt(np.clip(1 - u * u, .1, 1))], -1)), 13 - y, .3)
        c.shade(c.rect(round(x - 4), round(y) - L, 1, L), -1)
        e = c.ell(x + .5, y, 4.6, 4.4)
        c.put(e, r, i + 1, SOUTH, 10 - y, .3)
        c.put(c.ell(x + .5, y, 3, 2.9), 'ink', 1, SOUTH, 10 - y)
        c.put(c.ell(x + .5, y + 1.2, 2.4, 1.4) & c.ell(x + .5, y, 3, 2.9), r, i - 2, (0, .2, 1), 9 - y)
    c.outline(0)
    return c


@prop('coil', 'coil~1')
def coil(v):
    c = Can()
    r = ('concrete', 'rust')[v]
    m = c.rrect(-9, -11, 18, 17, 7)
    c.put(m, r, 3, c.round_n(0, -3, 10, 10), np.maximum(0, 6 - c.cy), .5)
    for q in range(-7, 9, 3):
        c.shade(m & (c.X == q), 1)
        c.shade(m & (c.X == q + 1), -1)
        c.tilt(m & (c.X == q), -.25, 0)
        c.tilt(m & (c.X == q + 1), .25, 0)
    c.put(c.ell(0, -8, 3.6, 2), 'ink', 1, UP, 12)
    for y in (-5, 2):
        c.put(c.rect(-9, y, 18, 1) & m, 'ink', 4, None, 6 - y, .3)
    c.put(c.rect(-11, 5, 4, 3) | c.rect(7, 5, 4, 3), 'wood', 3, SOUTH, 1)
    c.outline(0)
    return c


# --- neon strip ---------------------------------------------------------------------------------------------------------

@prop('neon_sign_a', 'neon_sign_a~1')
def neon_sign_a(v):
    c = Can()
    c.box(-5, 3, 10, 3, 4, 'ink', 5, 4)
    post(c, -2, 0, -24, 4, 'purple', 3)
    z = ('up', 1)
    body = c.poly([(-9, -56), (7, -56), (7, -32), (12, -32), (-1, -18), (-14, -32), (-9, -32)])
    c.put(body, 'purple', 1, SOUTH, z, .3)
    rim = body & ~(np.roll(body, 1, 0) & np.roll(body, -1, 0) & np.roll(body, 1, 1) & np.roll(body, -1, 1))
    c.put(rim, 'pink', 3, SOUTH, z, .4, (255, 50, 170) if not v else (60, 210, 255), True)
    pts = [(-7, y) for y in range(-54, -30, 4)] + [(4, y) for y in range(-54, -30, 4)] + [(-2, -54), (-10, -30), (7, -30), (-7, -26), (4, -26), (-4, -22), (1, -22)]
    for k, (x, y) in enumerate(pts):
        on = k % 3 != 0
        c.put(c.rect(x, y, 2, 2), 'gold', 4 if on else 2, SOUTH, z, .5, (255, 214, 120) if on else (120, 70, 20), True)
    for k, ch in enumerate('BAR' if not v else 'CLUB'):
        c.text(-3, -49 + k * (7 if not v else 6) - (1 if v else 0), ch, 'cyan', 5, SOUTH, (90, 230, 255) if not v else (255, 90, 190), True)
    c.squat(-14, 10)
    c.outline(0)
    return c


@prop('neon_sign_b')
def neon_sign_b(v):
    c = Can()
    c.box(-5, 3, 10, 3, 4, 'ink', 5, 4)
    post(c, -1, 0, -22, 3, 'purple', 3)
    z = ('up', 1)
    c.put(c.rrect(-13, -52, 26, 31, 4), 'navy', 1, SOUTH, z, .4)
    c.shade(c.rrect(-13, -52, 26, 31, 4) & ~c.rrect(-12, -51, 24, 29, 3), 2)
    tube = lambda m, ramp, col: c.put(m, ramp, 4, SOUTH, z, .5, col, True)
    # the drink, then the glass round it
    c.put(c.poly([(-6, -42), (6, -42), (0, -35)]), 'pink', 3, SOUTH, z, .4, (190, 30, 110), True)
    tube(c.line([(-10, -46), (0, -34), (9, -46)], 2) | c.rect(-10, -47, 20, 2), 'cyan', (60, 220, 255))
    tube(c.rect(-1, -34, 2, 8) | c.rect(-5, -26, 10, 2), 'cyan', (60, 220, 255))
    tube(c.line([(1, -40), (7, -50)], 1), 'gold', (255, 210, 90))
    c.put(c.ell(7, -48, 2.3, 2.3), 'leaf', 5, SOUTH, z, .4, (130, 255, 90), True)
    c.put(c.rect(7, -49, 1, 1), 'red', 4, SOUTH, z, .4, (255, 60, 60), True)
    for x, y in ((-3, -40), (1, -41), (-1, -38)):
        c.put(c.rect(x, y, 1, 1), 'pink', 6, SOUTH, z, .4, (255, 200, 230), True)
    c.squat(-16, 12)
    c.outline(0)
    return c


@prop('dice', 'dice~1')
def dice(v):
    c = Can()
    r, pip = (('red', 3), ('ink', 9)) if not v else (('ink', 8), ('red', 3))
    x, b, w, h, d = -11, 8, 22, 19, 15
    c.put(c.rrect(x, b - h - d, w, d + 6, 3), r[0], min(9, r[1] + 1), UP, h, .5)
    f = c.rrect(x, b - h, w, h, 3)
    c.put(f, r[0], r[1], SOUTH, ('up', b), .5)
    c.shade(c.rect(x + 2, b - h, w - 4, 1), 1)
    c.tilt(c.rect(x + 2, b - h - 1, w - 4, 2), 0, .4)
    for q in (x, x + w - 1):
        c.tilt(c.rect(q, b - h, 1, h) & f, .6 * (1 if q > 0 else -1), 0)
    for dx, dy in ((-6, -5), (6, 5), (0, 0), (-6, 5), (6, -5)):
        c.put(c.ell(dx, b - h / 2 + dy, 2.3, 2.3), *pip, SOUTH, 8, .3)
    for dx, dy in ((-5, -3.6), (5, 3.6), (0, 0)):
        c.put(c.ell(dx, b - h - d / 2 + dy, 2.4, 1.7), *pip, UP, h, .3)
    c.outline(0)
    return c


@prop('slot', 'slot~1')
def slot(v):
    c = Can()
    r = ('red', 'purple')[v]
    c.box(-7, 5, 14, 19, 7, r, 4, 3, gloss=.4)
    c.put(c.ell(0, -16, 6.4, 3.4), 'gold', 3, SOUTH, 24, .4, (255, 190, 60), True)
    c.put(c.rect(-5, -17, 10, 1), 'gold', 5, SOUTH, 24, .4, (255, 236, 170), True)
    c.put(c.rect(-6, -12, 12, 7), 'gold', 3, SOUTH, 13, .4)
    for k, (cl, i, g) in enumerate((('red', 4, (255, 90, 80)), ('gold', 4, (255, 210, 90)), ('red', 4, (255, 90, 80)))):
        x = -5 + k * 4
        c.put(c.rect(x, -11, 3, 5), 'ink', 8, SOUTH, 14, .6, (120, 116, 110), True)
        c.put(c.rect(x, -10, 2, 2) | c.rect(x + 1, -9, 2, 2), cl, i, SOUTH, 14, .6, g, True)
    c.box(-7, 0, 14, 2, 2, 'ink', 6, 5, 5, .4)
    c.put(c.rect(-4, 1, 8, 3), 'ink', 1, SOUTH, 3)
    c.put(c.rect(-2, 2, 2, 1) | c.rect(1, 3, 2, 1), 'gold', 4, UP, 1)
    c.put(c.rect(7, -10, 2, 7), 'concrete', 5, SOUTH, 14, .5)
    c.ball(8, -11, 2.2, 'red', 4, base=5, gloss=.5)
    c.outline(0)
    return c


# --- the beach ----------------------------------------------------------------------------------------------------------

@prop('deckchair', 'deckchair~1')
def deckchair(v):
    c = Can()
    a, b = ((('cyan', 4), ('sand', 5)), (('coral', 3), ('sand', 5)))[v]
    c.put(c.line([(-7, 4), (6, -8)], 2) | c.line([(7, 4), (-4, -1)], 2), 'wood', 4, SOUTH, 3)
    m = c.poly([(-8, 2), (-2, 2), (7, -8), (1, -9)])
    m |= c.poly([(-8, 2), (-8, -1), (-2, -4), (1, -9), (7, -8), (-1, 2)])
    c.put(m, *a, norm((-.4, .4, .8)), 6)
    s = ((c.X * 5 + c.Y * 6) // 14) % 2 == 0
    c.tint(m & s, *b)
    c.put(c.line([(1, -10), (7, -9)], 2), 'sand', 6, UP, 11)
    c.outline(0)
    return c


@prop('sandcastle')
def sandcastle(v):
    c = Can()
    # moat, walls, five towers and a flag: somebody's whole afternoon
    c.put(c.ell(0, 2, 16, 8), 'sand', 2, UP, 0)
    c.put(c.ell(0, 1.4, 13.6, 6.4), 'sand', 3, UP, 1)
    def tower(x, b, r, h, cone=False, i=4):
        c.cyl(x, b, r, h, 'sand', i, i + 1, .5)
        c.shade(c.rect(round(x - r), b - h + 3, round(2 * r), 1) & c.on, -1)
        if cone:
            c.put(c.poly([(x - r - 1, b - h), (x + r, b - h), (x, b - h - r * 2)]), 'sand', i, (0, .6, .8), h + 3)
            c.shade(c.line([(x - r, b - h), (x + r - 1, b - h)]), -1)
        else:
            for q in range(int(-r), int(r) + 1, 2):
                c.put(c.rect(round(x) + q, b - h - 2, 1, 3), 'sand', i + 1, SOUTH, h + 2)
    tower(0, -3, 5, 13, True)
    tower(-9, -2, 3, 8)
    tower(9, -2, 3, 8)
    c.box(-9, 4, 18, 6, 4, 'sand', 5, 4)
    for x in range(-8, 9, 3):
        c.put(c.rect(x, -4, 2, 2), 'sand', 5, SOUTH, 7)
    c.put(c.ell(0, 3, 2, 3) & (c.Y < 4), 'sand', 0, SOUTH, 1)
    tower(-10, 5, 3.4, 8)
    tower(10, 5, 3.4, 8)
    c.put(c.rect(-10, 0, 1, 2) | c.rect(10, 0, 1, 2) | c.rect(0, -10, 1, 3), 'sand', 1, SOUTH, 5)
    # shells, a spade, and the flag
    c.put(c.rect(-5, 1, 2, 2) | c.rect(4, 1, 2, 2), 'coral', 5, SOUTH, 3)
    c.put(c.rect(0, -32, 1, 7), 'wood', 3, SOUTH, 28)
    c.put(c.poly([(1, -32), (6, -30), (1, -28)]), 'red', 4, SOUTH, 30)
    c.outline(1)
    c.put(c.line([(15, 6), (18, 0)], 1), 'wood', 4, SOUTH, 4)
    c.put(c.rect(13, 5, 3, 3), 'cyan', 4, UP, 1)
    return c


@prop('surfboards')
def surfboards(v):
    c = Can()
    c.put(c.rect(-12, -9, 24, 2), 'wood', 4, SOUTH, 12)
    for x in (-12, 10):
        c.put(c.rect(x, -11, 2, 14), 'wood', 3, SOUTH, ('up', 3))
    for x, r, i, r2, h in ((-7, 'cyan', 4, 'sand', 27), (0, 'coral', 3, 'gold', 30), (7, 'sand', 5, 'pink', 26)):
        m = c.ell(x + .5, 3 - h / 2, 3.6, h / 2 + .5)
        u = (c.cx - x - .5) / 3.6
        c.put(m, r, i, norm(np.stack([u * .6, np.full_like(u, .9), np.full_like(u, .2)], -1)), ('up', 3), .5)
        c.shade(m & ~c.ell(x + .9, 3 - h / 2, 3.2, h / 2 - .5), 1)
        if x == 0:
            c.tint(m & (c.Y % 9 < 3), r2, 4)
        else:
            c.tint(m & (c.X == x), r2, 4 if r2 != 'sand' else 5)
        c.put(c.rect(x, -6, 1, 1), 'ink', 4, SOUTH, 9)
    c.put(c.rect(-12, -4, 24, 2), 'wood', 5, SOUTH, 6)
    c.shade(c.rect(-12, -3, 24, 1), -1)
    c.outline(0)
    return c


@prop('firework')
def firework(v):
    c = Can()
    for x, r, h in ((-5, 'red', 11), (-1, 'cyan', 14), (3, 'gold', 10)):
        c.put(c.rect(x, -h - 1, 3, 11), r, 3, SOUTH, h + 2)
        c.shade(c.rect(x, -h - 1, 1, 11), 1)
        c.put(c.rect(x, -h + 3, 3, 1), 'ink', 8, SOUTH, h)
        c.put(c.poly([(x - 1, -h - 1), (x + 3, -h - 1), (x + 1, -h - 5)]), r, 4, (0, .6, .8), h + 5)
    c.box(-7, 5, 14, 9, 7, 'wood', 1, 4)
    c.put(c.rect(-6, -10, 12, 6), 'wood', 1, UP, 4)
    for x, r, h in ((-5, 'red', 9), (-1, 'cyan', 12), (3, 'gold', 8)):
        c.put(c.rect(x, -h - 1, 3, 4 + h - 6), r, 3, SOUTH, h + 6)
        c.shade(c.rect(x, -h - 1, 1, 4 + h - 6), 1)
        c.put(c.poly([(x - 1, -h - 1), (x + 3, -h - 1), (x + 1, -h - 5)]), r, 4, (0, .6, .8), h + 8)
    c.put(c.poly([(0, -3), (1, -1), (3, 0), (1, 1), (0, 4), (-1, 1), (-3, 0), (-1, -1)]), 'gold', 4, SOUTH, 5)
    c.outline(0)
    return c


# --- the desert ---------------------------------------------------------------------------------------------------------

@prop('pumpjack_0', 'pumpjack_1', 'pumpjack_2', 'pumpjack_3')
def pumpjack(v):
    """A mechanical bird that never gets enough to drink."""
    c = Can()
    a = (0, .2, 0, -.2)[v]
    c.box(-24, 12, 48, 3, 12, 'concrete', 4, 3)
    # well head
    c.cyl(-21, 8, 3, 6, 'teal', 3, 4, .5, 3, .3)
    # motor housing and the crank with its counterweight
    c.box(13, 9, 11, 9, 7, 'teal', 4, 3, 3, .2)
    c.shade(c.rect(15, 2, 7, 1) | c.rect(15, 4, 7, 1), -1)
    px, py = 0, -26
    ca, sa = np.cos(a), np.sin(a)
    at = lambda x, y: (px + x * ca - y * sa, py + x * sa + y * ca)
    # far leg, near legs
    beam(c, (-3, 4), (0, -25), 3, 'red', 1, 8)
    for x in (-10, 8):
        beam(c, (x, 9), (0, -26), 3, 'red', 3, 10)
    c.put(c.rect(-7, -5, 13, 2), 'red', 2, SOUTH, 16, .3)
    # pitman arm down to the crank
    cr = v * np.pi / 2
    kx, ky = 13 + np.cos(cr) * 4, -3 + np.sin(cr) * 4
    beam(c, at(19, 1), (kx, ky), 2, 'ink', 5, 10)
    c.put(c.ell(13 - np.cos(cr) * 4, -3 - np.sin(cr) * 4, 4.6, 4.6), 'ink', 4, SOUTH, 14, .3)
    c.put(c.ell(13, -3, 2.4, 2.4), 'ink', 7, SOUTH, 14, .4)
    c.put(c.line([(13, -3), (kx, ky)], 2), 'ink', 6, SOUTH, 14, .4)
    # walking beam and the horse's head
    b = c.poly([at(-20, -2), at(20, -3), at(20, 2), at(-20, 3)])
    c.put(b, 'red', 3, SOUTH, np.full_like(c.z, 36), .3)
    c.shade(b & ~np.roll(b, 1, 0), 1)
    c.shade(b & ~np.roll(b, -1, 0), -1)
    h = c.poly([at(-18, -8), at(-23, -7), at(-27, -1), at(-26, 6), at(-21, 9), at(-18, 4)])
    c.put(h, 'red', 4, SOUTH, np.full_like(c.z, 36), .3)
    c.shade(h & ~np.roll(h, -1, 0), -2)
    ex, ey = at(-22, -3)
    c.put(c.rect(round(ex), round(ey), 2, 2), 'ink', 8, SOUTH, 37)
    c.put(c.rect(round(ex), round(ey), 1, 1), 'ink', 1, SOUTH, 37)
    c.put(c.ell(px + .5, py + .5, 3, 3), 'ink', 5, SOUTH, 36, .4)
    c.put(c.rect(px, py, 1, 1), 'ink', 8, SOUTH, 36)
    # polished rod
    hx, hy = at(-26, 5)
    c.put(c.rect(-22, round(hy), 1, max(1, 2 - round(hy))), 'concrete', 6, SOUTH, 14, .6)
    c.outline(0)
    return c


@prop('skull')
def skull(v):
    c = Can()
    for s in (-1, 1):
        c.put(c.curve(lambda t: (s * (4 + 6 * np.sin(t * 1.6)), -5 - 7 * t * t), 0, 1, 2), 'sand', 5, SOUTH, 8)
        c.put(c.rect(s * 10 - (s < 0), -13, 1, 2), 'wood', 2, SOUTH, 13)
    c.put(c.poly([(-6, -6), (-4, -8), (4, -8), (6, -6), (4, -1), (3, 5), (1, 7), (-2, 7), (-3, 5), (-4, -1)]), 'sand', 6, c.round_n(0, -1, 7, 9), 5)
    c.put(c.ell(-3, -3, 1.8, 2), 'wood', 0, SOUTH, 4)
    c.put(c.ell(3.4, -3, 1.8, 2), 'wood', 0, SOUTH, 4)
    c.put(c.rect(-2, 3, 1, 2) | c.rect(1, 3, 1, 2), 'wood', 0, SOUTH, 2)
    c.shade(c.line([(0, -7), (1, -4)]), -2)
    c.outline(1)
    return c


# --- everywhere -------------------------------------------------------------------------------------------------------

def board(c, ramp, i, glow=None):
    """Billboard frame: two legs, a catwalk, three lamps leaning over the top. The picture area is 52 x 30 from (-26, -52)."""
    for x in (-18, 14):
        c.put(c.rect(x, -22, 4, 25), 'ink', 4, SOUTH, ('up', 3), .3)
        c.shade(c.rect(x, -22, 1, 25), 1)
        c.put(c.rect(x - 1, 1, 6, 3), 'concrete', 3, SOUTH, 1)
    beam(c, (-15, -4), (14, -20), 2, 'ink', 3, 3)
    c.put(c.rect(-28, -54, 56, 34), 'ink', 4, SOUTH, ('up', 3), .2)
    c.shade(c.rect(-28, -54, 56, 1), 2)
    c.put(c.rect(-26, -52, 52, 30), ramp, i, SOUTH, ('up', 3), .1, glow, True)
    c.put(c.rect(-28, -20, 56, 2), 'ink', 5, UP, 24, .3)
    c.put(c.rect(-28, -18, 56, 1), 'ink', 3, SOUTH, 22)


def board_lamps(c):
    for x in (-18, -1, 16):
        c.put(c.rect(x, -58, 1, 4), 'ink', 5, SOUTH, 60)
        c.put(c.rect(x - 2, -59, 5, 2), 'ink', 5, SOUTH, 62, .3)
        c.put(c.rect(x - 1, -57, 3, 1), 'gold', 5, SOUTH, 60, .4, (255, 236, 190), True)


@prop('billboard')
def billboard(v):
    c = Can()
    g = (58, 64, 72)
    board(c, 'ink', 8, g)
    c.put(c.rect(-26, -52, 52, 30) & (c.Y > -26), 'ink', 3, SOUTH, 28, .1, (10, 14, 26), True)
    # his face is not on it, only the eye
    m = c.poly([(-23, -40), (-15, -47), (-7, -40), (-15, -33)])
    c.put(m, 'ink', 2, SOUTH, 40, .3, (6, 8, 16), True)
    c.put(c.ell(-15, -40, 4.4, 4.4), 'cyan', 4, SOUTH, 40, .4, (90, 200, 220), True)
    c.put(c.ell(-15, -40, 2.4, 2.4), 'ink', 1, SOUTH, 40, .4, (0, 0, 0), True)
    c.put(c.rect(-15, -41, 1, 1), 'ink', 9, SOUTH, 40, .4, (240, 250, 255), True)
    c.text(-5, -49, 'LIGHT', 'ink', 1, SOUTH, (0, 0, 0))
    c.text(-5, -42, 'IS A', 'ink', 1, SOUTH, (0, 0, 0))
    c.text(-5, -35, 'PRIVI', 'ink', 1, SOUTH, (0, 0, 0))
    c.put(c.rect(-5, -35, 30, 6), 'ink', 8, SOUTH, 36, .1, g, True)
    return billboard_text(c, g)


def billboard_text(c, g):
    c.put(c.rect(-5, -51, 30, 24), 'ink', 8, SOUTH, 44, .1, g, True)
    for k, w in enumerate(('LIGHT', 'IS A')):
        c.text(-4, -50 + k * 7, w, 'ink', 1, SOUTH, (0, 0, 0))
    c.text(-10, -34, 'PRIVILEGE', 'ink', 1, SOUTH, (0, 0, 0))
    c.put(c.rect(-26, -26, 52, 1), 'cyan', 5, SOUTH, 29, .3, COLD, True)
    c.text(-8, -24 - 1, '', 'ink', 9)
    board_lamps(c)
    c.outline(0)
    return c


@prop('billboard_b', 'billboard_b~1', 'billboard_b~2')
def billboard_b(v):
    c = Can()
    d = lambda m, r, i, g: c.put(m, r, i, SOUTH, 40, .1, g, True)
    if v == 0:
        board(c, 'gold', 4, (74, 54, 18))
        # a loaf
        m = c.ell(-13, -37, 10, 7) & (c.Y < -31)
        d(m, 'rust', 4, (60, 36, 16))
        c.shade(m & ~c.ell(-13, -36, 10, 7), 1)
        for x in (-19, -14, -9):
            d(c.line([(x, -39), (x + 3, -42)], 2), 'sand', 5, (80, 70, 50))
        for k, s in enumerate(('BREAD', 'NOW', 'ROUND')):
            c.text(1, -50 + k * 8, s, 'red', 2, SOUTH, (30, 6, 6))
    elif v == 1:
        board(c, 'cyan', 3, (16, 56, 60))
        d(c.rect(-26, -29, 52, 7), 'navy', 3, (12, 24, 50))
        d(c.ell(-13, -33, 9, 5.4), 'gold', 4, (84, 64, 20))
        d(c.ell(-6, -41, 4.6, 4.6), 'gold', 4, (84, 64, 20))
        d(c.rect(-2, -41, 4, 2), 'rust', 4, (70, 34, 14))
        d(c.rect(-6, -43, 2, 2), 'ink', 1, (0, 0, 0))
        d(c.poly([(-18, -36), (-10, -36), (-14, -31)]), 'gold', 3, (70, 50, 14))
        d(c.rect(-24, -29, 22, 1), 'cyan', 5, (50, 90, 90))
        c.text(5, -49, 'DUCK', 'ink', 9, SOUTH, (90, 96, 100))
        c.text(5, -41, 'TAXI', 'ink', 9, SOUTH, (90, 96, 100))
    else:
        board(c, 'pink', 2, (56, 16, 40))
        # a toothbrush the size of a car
        d(c.rect(-23, -32, 34, 4), 'cyan', 5, (40, 86, 84))
        d(c.rect(-22, -39, 13, 7), 'ink', 9, (90, 94, 100))
        for x in range(-20, -9, 3):
            d(c.rect(x, -39, 1, 7), 'ink', 7, (60, 64, 76))
        d(c.curve(lambda t: (-22 + 12 * t, -41 - np.abs(np.sin(t * 7)) * 2), 0, 1, 2), 'teal', 5, (44, 84, 60))
        c.text(-8, -49, 'SMILE', 'ink', 9, SOUTH, (96, 90, 96))
        c.text(-5, -41, 'ANYWAY', 'gold', 5, SOUTH, (90, 76, 40))
    c.seam(c.rect(-26, -52, 52, 30), -1)
    board_lamps(c)
    c.outline(0)
    return c


def person(c, ramp, i, y, coat=False):
    """A figure in one material, standing at y: legs, coat, shoulders, head."""
    n = lambda x, w: norm(np.stack([np.clip((c.cx - x) / w, -1, 1), np.full_like(c.cx, .8), np.full_like(c.cx, .25)], -1))
    b = 12
    c.put(c.rect(-4, y - 9, 3, 9) | c.rect(1, y - 9, 3, 9), ramp, i, n(0, 6), ('up', b), .3)
    c.put(c.rect(-5, y - 1, 4, 2) | c.rect(1, y - 1, 4, 2), ramp, i - 1, SOUTH, ('up', b), .3)
    c.shade(c.rect(-1, y - 9, 2, 9), -2)
    c.put(c.poly([(-5, y - 20), (4, y - 20), (5, y - 7), (-6, y - 7)]), ramp, i, n(0, 7), ('up', b), .3)
    c.shade(c.line([(0, y - 19), (0, y - 8)]), -1)
    c.shade(c.rect(-6, y - 7, 12, 1), -1)
    c.put(c.ell(0, y - 24, 3.4, 3.8), ramp, i + 1, c.round_n(0, y - 24, 3.4, 3.8), ('up', b), .3)


@prop('statue')
def statue(v):
    """The lamplighter who founded the city, in green bronze."""
    c = Can()
    c.box(-12, 10, 24, 4, 12, 'stone', 4, 3)
    c.box(-10, 7, 20, 13, 9, 'stone', 5, 4, 4)
    c.put(c.rect(-6, -3, 12, 6), 'gold', 2, SOUTH, 9, .4)
    c.shade(c.rect(-4, -2, 8, 1) | c.rect(-4, 0, 6, 1), -1)
    c.shade(c.rect(-10, -6, 20, 1), 1)
    y = -9
    person(c, 'teal', 4, y)
    # hat, one arm down with the pole, one up with the lamp
    c.put(c.rect(-5, y - 28, 10, 1), 'teal', 4, UP, 45, .3)
    c.put(c.rect(-3, y - 31, 6, 3), 'teal', 4, SOUTH, 46, .3)
    c.put(c.line([(-5, y - 18), (-8, y - 10)], 3), 'teal', 4, SOUTH, 30, .3)
    c.put(c.rect(-10, y - 24, 1, 25), 'teal', 5, SOUTH, 26, .3)
    c.put(c.line([(5, y - 18), (9, y - 27)], 3), 'teal', 4, SOUTH, 38, .3)
    c.shade(c.line([(5, y - 19), (8, y - 26)], 1), 1)
    c.put(c.rect(6, y - 38, 7, 1) | c.rect(8, y - 39, 3, 1), 'teal', 5, (0, .5, .8), 52, .3)
    bulb(c, c.rect(7, y - 37, 5, 7), (255, 176, 76), c.rect(8, y - 36, 3, 4), base=2)
    c.put(c.rect(7, y - 30, 5, 1), 'teal', 4, SOUTH, 42, .3)
    for x, yy in ((-3, y - 20), (3, y - 12), (-5, y - 5)):
        c.put(c.rect(x, yy, 1, 3), 'cyan', 5, SOUTH, 24, .3)
    c.outline(0)
    return c


@prop('statue_voss')
def statue_voss(v):
    c = Can()
    c.box(-13, 10, 26, 4, 12, 'ink', 5, 4, gloss=.4)
    c.box(-11, 7, 22, 16, 9, 'ink', 9, 8, 4, .4)
    strip(c, c.rect(-11, 2, 22, 1), 7)
    eye(c, 0, -3.5, 4, 7)
    y = -13
    person(c, 'ink', 8, y)
    # lapels, tie, a hand in the pocket, a hand holding the world's smallest light
    c.put(c.poly([(-2, y - 20), (1, y - 20), (0, y - 14)]), 'ink', 5, SOUTH, 34, .3)
    c.shade(c.line([(-3, y - 20), (-1, y - 13)]) | c.line([(3, y - 20), (1, y - 13)]), -2)
    c.put(c.line([(-6, y - 19), (-8, y - 13), (-5, y - 9)], 3), 'ink', 8, SOUTH, 30, .3)
    c.put(c.line([(5, y - 19), (9, y - 16), (9, y - 21)], 3), 'ink', 8, SOUTH, 34, .3)
    c.shade(c.line([(5, y - 17), (8, y - 14)]), -1)
    c.put(c.rrect(7, y - 26, 5, 5, 2), 'cyan', 5, SOUTH, 42, .5, COLD2, False)
    c.put(c.rect(8, y - 25, 2, 2), 'cyan', 6, SOUTH, 42, .5, (235, 250, 255), False)
    # swept-back hair and no expression at all
    c.put(c.rect(-3, y - 29, 7, 3) | c.rect(-4, y - 27, 2, 3), 'ink', 7, (0, .4, .9), 44, .3)
    c.put(c.rect(-2, y - 24, 1, 1) | c.rect(1, y - 24, 1, 1), 'ink', 4, SOUTH, 40)
    c.put(c.rect(-1, y - 21, 2, 1), 'ink', 6, SOUTH, 38)
    c.outline(1)
    return c


@prop('fountain_0', 'fountain_1', 'fountain_2')
def fountain(v):
    c = Can()
    R, Q = 29, 16
    # basin wall, rim, water
    low = c.ell(0, 5, R, Q) | (c.rect(-R, -1, 2 * R, 6))
    u = np.clip(c.cx / R, -1, 1)
    c.put(low & (c.cy > -3), 'stone', 3, norm(np.stack([u, np.sqrt(np.clip(1 - u * u, .02, 1)), np.full_like(u, .05)], -1)), np.clip(17 - c.cy, 0, 8), .1)
    for x in range(-28, 29, 8):
        c.shade(low & (c.X == x) & (c.cy > 3), -1)
    c.put(c.ell(0, -2, R, Q), 'stone', 5, UP, 8, .1)
    c.shade(c.ell(0, -2, R, Q) & ~c.ell(0, -2.8, R, Q), 1)
    c.put(c.ell(0, -2, R - 3.4, Q - 2.6), 'stone', 2, SOUTH, 6)
    w = c.ell(0, -.8, R - 3.6, Q - 3.6) & c.ell(0, -2, R - 3.4, Q - 2.6)
    c.put(w, 'cyan', 2, UP, 5, 2)
    # rings run outward, one step per frame
    for k in range(3):
        q = 7 + k * 6 + v * 2
        rg = c.ell(0, -1, q, q * .5) & ~c.ell(0, -1, q - 1, q * .5 - .7) & w
        c.put(rg, 'cyan', 4 if k < 2 else 3, (0, -.2, 1), 5, 2)
    # pedestal with a second bowl
    c.cyl(0, 3, 5, 8, 'stone', 4, None, .4, 5)
    c.cyl(0, -3, 3, 9, 'stone', 4, None, .4, 12)
    c.put(c.ell(0, -11.5, 12, 5.6), 'stone', 3, norm((0, .9, .4)), 20)
    c.put(c.ell(0, -13, 12, 5.2), 'stone', 5, UP, 22)
    c.put(c.ell(0, -12.6, 10, 3.8), 'cyan', 3, UP, 21, 2)
    c.put(c.ell(0, -12.6, 5 + v, 1.8 + v * .3) & ~c.ell(0, -12.6, 4 + v, 1.2 + v * .3), 'cyan', 5, UP, 21, 2)
    c.cyl(0, -12, 2, 7, 'stone', 4, None, .4, 22)
    c.ball(0, -20, 3, 'gold', 3, base=5, gloss=.5)
    c.outline(0)
    # water: a plume on top and ropes falling off the bowl
    j = lambda m, i=5: c.put(m, 'ice', i, norm((0, .5, .6)), np.maximum(8, 5 - c.cy), .8)
    top = -33 - (v == 1) * 2
    j(c.rect(-1, top, 2, 11), 5)
    for s in (-1, 1):
        f = lambda t: (s * 7 * t, top + 1 - 5 * t + 22 * t * t)
        j(c.curve(f, 0, 1, 1), 5)
        for k in range(3):
            t = (k + v / 3) / 3
            x, y = f(min(1, t))
            j(c.rect(round(x) - (s < 0), round(y), 2, 2), 6)
    for x, y in ((-10, -10), (-4, -8), (4, -8), (10, -10)):
        L = 11 if abs(x) < 6 else 9
        j(c.rect(x - 1, y, 2, L), 4)
        for k in range(0, L, 3):
            j(c.rect(x - 1, y + (k + v) % L, 2, 1), 6)
        j(c.rect(x - 2, y + L, 4, 1), 5)
    return c


@prop('laundry', 'laundry~1')
def laundry(v):
    c = Can()
    for x in (-32, 30):
        c.put(c.rect(x, -38, 2, 40), 'wood', 3, SOUTH, ('up', 2))
        c.put(c.rect(x - 2, -38, 6, 2), 'wood', 4, (0, .5, .8), 40)
    c.outline(0)
    f = bend((-30, -36), (30, -36), 4)
    line = c.curve(f, 0, 1, 1, 40)
    items = [(-26, 'shirt', 'ink', 8), (-13, 'sheet', 'cyan', 4), (4, 'sock', 'red', 3), (9, 'sock', 'red', 3), (15, 'shirt', 'coral', 4)] if not v else \
        [(-26, 'pants', 'navy', 3), (-14, 'shirt', 'gold', 4), (-1, 'dress', 'pink', 4), (12, 'sheet', 'sand', 5)]
    p = Can()
    for x, kind, r, i in items:
        y = round(f((x + 34) / 60)[1]) + 1
        z = 38
        if kind == 'shirt':
            p.put(p.rect(x + 2, y, 7, 11) | p.poly([(x + 2, y), (x - 1, y + 4), (x + 1, y + 6), (x + 3, y + 4)]) | p.poly([(x + 8, y), (x + 11, y + 4), (x + 9, y + 6), (x + 7, y + 4)]), r, i, SOUTH, z)
            p.shade(p.rect(x + 4, y, 3, 1), -2)
            p.shade(p.rect(x + 5, y + 2, 1, 8), -1)
        elif kind == 'sheet':
            p.put(p.rect(x, y, 15, 14), r, i, SOUTH, z)
            for q in (3, 9):
                p.shade(p.rect(x + q, y + 2, 2, 12), -1)
                p.tilt(p.rect(x + q, y, 2, 14), .4, 0)
                p.tilt(p.rect(x + q + 2, y, 2, 14), -.4, 0)
            p.shade(p.rect(x, y + 12, 15, 1), 1)
        elif kind == 'sock':
            p.put(p.rect(x, y, 3, 6) | p.rect(x, y + 5, 4, 2), r, i, SOUTH, z)
            p.put(p.rect(x, y, 3, 1) | p.rect(x, y + 3, 3, 1), 'ink', 8, SOUTH, z)
        elif kind == 'pants':
            p.put(p.rect(x, y, 9, 4) | p.rect(x, y + 3, 4, 10) | p.rect(x + 5, y + 3, 4, 10), r, i, SOUTH, z)
            p.shade(p.rect(x, y, 9, 1), 1)
        else:
            p.put(p.poly([(x + 2, y), (x + 7, y), (x + 7, y + 5), (x + 10, y + 13), (x - 1, y + 13), (x + 2, y + 5)]), r, i, SOUTH, z)
            p.shade(p.rect(x + 2, y + 5, 6, 1), -2)
            for q in (1, 5, 8):
                p.shade(p.rect(x + q, y + 8, 1, 5), -1)
        for q in (1, 7) if kind != 'sock' else (1,):
            p.put(p.rect(x + q + (kind == 'shirt'), y - 1, 1, 2), 'gold', 4, SOUTH, z)
    p.outline(0)
    m = p.on
    for k in ('r', 'i', 'n', 'z', 'gloss'):
        getattr(c, k)[m] = getattr(p, k)[m]
    c.put(line & ~c.on, 'sand', 4, SOUTH, 38)
    return c


@prop('skidlight')
def skidlight(v):
    c = Can()
    for a in ((-6, 3), (6, 3), (0, 5)):
        c.put(c.line([(0, -6), a], 1), 'ink', 6, SOUTH, 3, .3)
    c.put(c.rect(-1, -9, 2, 5), 'ink', 5, SOUTH, 9, .3)
    c.box(-6, -7, 12, 8, 3, 'gold', 3, 2, 10, .3)
    c.put(c.rect(-5, -14, 10, 6), 'gold', 5, SOUTH, 14, .6, (255, 226, 160), False)
    c.put(c.rect(-3, -13, 6, 4), 'gold', 6, SOUTH, 14, .6, (255, 250, 230), False)
    c.put(c.rect(0, -14, 1, 6), 'ink', 4, SOUTH, 14)
    c.outline(0)
    return c

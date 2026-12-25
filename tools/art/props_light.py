"""Lamps, the grid's boxes and levers, Voss's machines, barriers and ramps."""
import numpy as np

from palette import REGIONS
from props_draw import Can, SOUTH, UP, norm
from props_kit import prop

COLD = (190, 240, 255)
COLD2 = (90, 200, 230)
AMBER = (255, 170, 40)


def warm(rgb, k):
    """The lamp colour on its way to white."""
    return tuple(int(v + (255 - v) * k) for v in rgb)


def post(c, x, base, top, w, ramp, i):
    """A round pole w wide from the ground up."""
    for k in range(w):
        u = (k + .5) / w * 2 - 1
        m = c.rect(x + k, top, 1, base - top)
        c.put(m, ramp, i + (1 if (k == (w - 1) // 2 and w > 1) else 0) - (1 if k == w - 1 and w > 2 else 0),
              norm((u, np.sqrt(max(.05, 1 - u * u)), .1)), ('up', base), .3)


def ring(c, x, y, w, h, ramp, i, base=1):
    """A collar round a pole."""
    m = c.rect(x, y, w, h)
    c.put(m, ramp, i, SOUTH, ('up', base), .3)
    u = (c.cx - (x + w / 2)) / (w / 2)
    c.n[m] = norm(np.stack([u, np.sqrt(np.clip(1 - u * u, .05, 1)), np.full_like(u, .25)], -1))[m]
    c.shade(c.rect(x, y, w, 1), 1)
    return m


def bulb(c, m, col, core=None, z=None, mains=True, ramp='gold', i=3, base=1):
    """Glass that lights up: strong colour at the rim, nearly white in the middle."""
    c.put(m, ramp, i, SOUTH, ('up', base), .6, col, mains)
    if core is not None:
        c.put(core & m, ramp, i + 1, SOUTH, ('up', base), .6, warm(col, .65), mains)


def foot(c, x, w, h, ramp, i, base=2):
    c.box(x, base, w, h, 2, ramp, i + 1, i)


@prop('lamp_old')
def lamp_old(v):
    c = Can()
    foot(c, -3, 6, 2, 'ink', 4)
    post(c, -1, -2, -16, 2, 'ink', 4)
    ring(c, -2, -9, 4, 1, 'ink', 5)
    # lantern: glass that widens upward under a steep little roof
    ring(c, -2, -18, 4, 2, 'ink', 4)
    glass = c.poly([(-2, -19), (1, -19), (2, -24), (-3, -24)])
    bulb(c, glass, (255, 168, 66), c.rect(-1, -23, 2, 4))
    c.put(c.rect(-4, -26, 8, 2), 'ink', 5, (0, .7, .7), 25, .4)
    c.put(c.rect(-2, -28, 4, 2), 'ink', 4, (0, .6, .8), 27, .4)
    c.outline(1)
    return c


@prop('lamp_docks')
def lamp_docks(v):
    c = Can()
    foot(c, -3, 6, 2, 'gold', 2)
    post(c, -1, -2, -28, 2, 'teal', 3)
    ring(c, -2, -8, 4, 2, 'gold', 2)
    c.put(c.rect(-1, -30, 6, 2), 'teal', 4, (0, .7, .7), 29, .3)
    # a tin hood with the lamp showing under it
    c.put(c.ell(5, -28, 5, 3) & (c.Y < -27), 'teal', 4, c.round_n(5, -28, 5, 4), 28, .4)
    c.put(c.rect(0, -27, 10, 1), 'teal', 2, SOUTH, 27, .3)
    bulb(c, c.rrect(2, -26, 6, 3, 1), (70, 240, 200), c.rect(3, -26, 4, 1), ramp='cyan', i=3)
    c.outline(1)
    return c


@prop('lamp_frost')
def lamp_frost(v):
    c = Can()
    c.put(c.ell(0, .5, 4.4, 2), 'ice', 5, UP, 1)
    post(c, -2, 1, -23, 3, 'wood', 3)
    c.put(c.rect(1, -22, 5, 1), 'wood', 4, (0, .7, .7), ('up', 1))
    # lantern on a hook
    c.put(c.rect(2, -21, 5, 1), 'ink', 4, (0, .6, .8), 21, .3)
    bulb(c, c.rect(2, -20, 5, 5), (255, 168, 70), c.rect(3, -19, 3, 3))
    c.put(c.rect(2, -15, 5, 1), 'ink', 4, SOUTH, 15, .3)
    # snow on top
    c.put(c.rrect(-3, -26, 5, 3, 1), 'ice', 5, c.round_n(0, -24, 4, 3), 25)
    c.put(c.rrect(1, -24, 7, 2, 1), 'ice', 5, (0, -.2, 1), 23)
    c.outline(1)
    return c


@prop('lamp_foundry')
def lamp_foundry(v):
    c = Can()
    c.box(-3, 2, 7, 3, 2, 'concrete', 3, 2)
    post(c, -1, -1, -27, 3, 'rust', 3)
    for y in (-7, -13, -19):
        c.put(c.rect(-1, y, 3, 1), 'rust', 5, SOUTH, ('up', 1), .3)
    c.put(c.rect(-2, -29, 10, 2), 'rust', 4, (0, .7, .7), 28, .3)
    # caged bulb
    bulb(c, c.rrect(3, -27, 5, 6, 1.6), (255, 104, 44), c.rect(4, -26, 3, 3), ramp='red', i=3)
    c.put(c.rect(3, -24, 5, 1) & ~c.rect(5, -24, 1, 1), 'ink', 4, SOUTH, ('up', 1), .3)
    c.put(c.rect(3, -21, 5, 1), 'ink', 4, SOUTH, ('up', 1), .3)
    c.outline(0)
    return c


@prop('lamp_neon')
def lamp_neon(v):
    c = Can()
    foot(c, -3, 6, 2, 'purple', 3)
    post(c, -1, -2, -17, 2, 'purple', 3)
    c.put(c.rect(-1, -8, 2, 1), 'cyan', 5, SOUTH, ('up', 1), .5, (60, 220, 255), True)
    # a hoop of tube with a spark in the middle
    c.put(c.ell(0, -22.5, 5, 5) & ~c.ell(0, -22.5, 3.2, 3.2), 'pink', 4, SOUTH, ('up', 1), .5, (255, 70, 190), True)
    c.put(c.ell(0, -22.5, 1.6, 1.6), 'cyan', 5, SOUTH, ('up', 1), .5, (120, 235, 255), True)
    c.outline(0)
    return c


def globe(c, x, y, r, col, ramp='gold', base=1):
    m = c.ell(x, y, r, r)
    c.put(m, ramp, 3, c.round_n(x, y, r, r), base - 1 - y, .5, col, True)
    c.put(c.ell(x, y - .4, r * .55, r * .55), ramp, 4, None, base - 1 - y, .5, warm(col, .7), True)


@prop('lamp_beach')
def lamp_beach(v):
    c = Can()
    foot(c, -3, 6, 2, 'cyan', 4)
    post(c, -1, -2, -23, 2, 'sand', 5)
    ring(c, -2, -11, 4, 1, 'cyan', 4)
    # two short arms and a globe on each
    c.put(c.rect(-4, -19, 8, 1), 'sand', 5, SOUTH, ('up', 1), .2)
    globe(c, -4, -21.5, 2.6, (255, 150, 112), 'coral')
    globe(c, 4, -21.5, 2.6, (255, 150, 112), 'coral')
    c.put(c.rect(-1, -26, 2, 3), 'cyan', 5, SOUTH, ('up', 1), .4)
    c.outline(1)
    return c


@prop('lamp_desert')
def lamp_desert(v):
    c = Can()
    # a pole that has given up standing straight
    x = lambda y: round(-2 + (-y) * .06)
    for y in range(-27, 2):
        for k, i in enumerate((3, 2)):
            c.put(c.rect(x(y) + k, y, 1, 1), 'wood', i, norm(((k - .5) * .9, .7, .1)), 1 - y)
    c.put(c.rect(-4, -26, 9, 1), 'wood', 4, (0, .7, .7), 26)
    for q in (-4, 3):
        c.put(c.rect(q, -28, 1, 2), 'cyan', 4, SOUTH, 27, .6)
    # tin shade on a bent pipe
    c.put(c.rect(1, -23, 4, 1), 'ink', 5, SOUTH, 24, .3)
    c.put(c.poly([(4, -24), (6, -24), (8, -21), (2, -21)]), 'red', 3, (0, .75, .65), 23, .3)
    bulb(c, c.rect(3, -20, 5, 2), (255, 196, 84), c.rect(4, -20, 3, 1))
    c.outline(0)
    return c


@prop('lamp_garden')
def lamp_garden(v):
    c = Can()
    foot(c, -2, 5, 1, 'teal', 3)
    post(c, 0, 0, -13, 1, 'teal', 4)
    c.put(c.rect(-3, -8, 3, 1) | c.rect(-2, -7, 2, 1), 'leaf', 4, (-.4, .6, .5), ('up', 1))
    c.put(c.rect(1, -10, 3, 1) | c.rect(1, -9, 2, 1), 'leaf', 4, (.4, .6, .5), ('up', 1))
    # a closed bud holding the light
    c.put(c.ell(.5, -17, 3.4, 4.4), 'leaf', 5, c.round_n(.5, -17, 3.4, 4.4), ('up', 1), .5, (128, 236, 90), True)
    c.put(c.ell(.5, -16.5, 1.6, 2.6), 'leaf', 6, None, ('up', 1), .5, (228, 255, 190), True)
    c.put(c.rect(-2, -14, 5, 1), 'teal', 4, SOUTH, ('up', 1), .3)
    c.outline(0)
    return c


@prop('lamp_downtown')
def lamp_downtown(v):
    c = Can()
    foot(c, -3, 6, 2, 'ink', 5)
    post(c, -1, -2, -28, 2, 'ink', 6)
    c.put(c.rect(-1, -7, 2, 3), 'gold', 3, SOUTH, ('up', 1), .5)
    # a flat wing with a strip of light under each half
    c.put(c.rrect(-8, -31, 16, 2, 1), 'ink', 7, (0, -.1, 1), 30, .5)
    for x in (-7, 2):
        c.put(c.rect(x, -29, 5, 2), 'navy', 6, SOUTH, 28, .5, (200, 226, 255), True)
        c.put(c.rect(x + 1, -29, 3, 1), 'ink', 9, SOUTH, 28, .5, (246, 250, 255), True)
    c.outline(1)
    return c


@prop('lamp_plaza')
def lamp_plaza(v):
    c = Can()
    c.box(-5, 4, 10, 3, 6, 'stone', 5, 4)
    ring(c, -3, -5, 6, 3, 'ink', 4)
    post(c, -1, -5, -31, 2, 'ink', 4)
    ring(c, -2, -17, 4, 2, 'gold', 3)
    c.put(c.rect(-5, -28, 11, 1), 'ink', 5, SOUTH, ('up', 1), .3)
    for x, y in ((-5, -31), (5, -31), (0, -35)):
        c.put(c.rect(x - 1, y + 3, 3, 1), 'gold', 3, SOUTH, ('up', 1), .4)
        globe(c, x + .5, y, 2.8, (255, 214, 140))
    c.outline(1)
    return c


@prop('bollard_light')
def bollard_light(v):
    c = Can()
    c.cyl(0, 2, 2.6, 10, 'ink', 5, 6, .6, gloss=.3)
    c.put(c.rect(-2, -7, 4, 2), 'gold', 6, SOUTH, ('up', 2), .5, (255, 226, 170), True)
    c.outline(1)
    return c


@prop('boardwalk_lamp')
def boardwalk_lamp(v):
    c = Can()
    c.put(c.rect(-1, -12, 3, 13), 'wood', 4, SOUTH, ('up', 1))
    c.shade(c.rect(1, -12, 1, 13), -1)
    ring(c, -2, -13, 5, 1, 'cyan', 4)
    bulb(c, c.rect(-2, -18, 5, 5), (255, 170, 110), c.rect(-1, -17, 3, 3), ramp='coral')
    c.put(c.rect(-3, -20, 7, 2), 'cyan', 4, (0, .6, .8), 20)
    c.outline(0)
    return c


@prop('string_lights')
def string_lights(v):
    c = Can()
    for x in (-31, 29):
        c.put(c.ell(x + 1, 0, 3.4, 1.8), 'ink', 4, UP, 0)
        post(c, x, 1, -32, 2, 'wood', 3)
        c.put(c.rect(x - 1, -34, 4, 2), 'wood', 5, (0, .6, .8), 33)
    c.outline(0)
    f = lambda t: (-29 + 58 * t, -31 + 9 * 4 * t * (1 - t))
    c.put(c.curve(f, 0, 1, 1, 40) & ~c.on, 'ink', 3, SOUTH, ('up', 1))
    cols = [('gold', (255, 190, 90)), ('coral', (255, 120, 90)), ('gold', (255, 190, 90)), ('cyan', (90, 230, 215)), ('gold', (255, 190, 90)), ('pink', (255, 110, 180))]
    for k in range(9):
        x, y = f((k + .5) / 9)
        x, y = round(x), round(y)
        r, col = cols[k % 6]
        c.put(c.rect(x, y + 1, 1, 1), 'ink', 4, SOUTH, 1 - y)
        c.put(c.rect(x - 1, y + 2, 3, 2) | c.rect(x, y + 4, 1, 1), r, 4, SOUTH, 1 - y, .5, col, True)
        c.put(c.rect(x, y + 2, 1, 2), r, 6, SOUTH, 1 - y, .5, warm(col, .6), True)
    return c


@prop('traffic_light')
def traffic_light(v):
    c = Can()
    foot(c, -2, 4, 2, 'ink', 4)
    post(c, -1, -1, -13, 2, 'ink', 5)
    c.put(c.rrect(-3, -26, 6, 13, 1), 'ink', 4, SOUTH, ('up', 1), .3)
    c.shade(c.rect(-3, -26, 6, 1), 2)
    for y, r, i, g in ((-24, 'red', 2, None), (-20, 'gold', 4, AMBER), (-16, 'teal', 2, None)):
        c.put(c.rrect(-2, y - 1, 4, 3, 1), r, i, SOUTH, ('up', 1), .6, g, False)
        if g:
            c.put(c.rect(-1, y - 1, 2, 2), r, 5, SOUTH, ('up', 1), .6, warm(AMBER, .6), False)
    c.outline(0)
    return c


def bolt(c, x, y, ramp='gold', i=4, glow=None, mains=True):
    m = c.poly([(x + 3, y), (x, y + 4), (x + 2, y + 4), (x + 1, y + 8), (x + 5, y + 3), (x + 3, y + 3), (x + 5, y)])
    c.put(m, ramp, i, SOUTH, ('up', 4), .3, glow, mains)


@prop('breaker', 'breaker_on')
def breaker(on):
    c = Can()
    c.box(-9, 5, 16, 3, 9, 'concrete', 3, 2)
    c.box(-8, 3, 14, 19, 6, 'teal', 4, 3, 2, .2)
    door = c.rect(-7, -14, 12, 15)
    c.shade(door, 0)
    c.shade(c.rect(-7, -14, 12, 1) | c.rect(-7, 0, 12, 1) | c.rect(-7, -14, 1, 15) | c.rect(4, -14, 1, 15), -1)
    c.tilt(c.rect(-6, -13, 10, 1), 0, 0)
    for y in (-3, -1):
        c.shade(c.rect(-4, y, 6, 1), -2)
    bolt(c, -4, -12, 'gold', 4, (255, 196, 80) if on else None)
    # a little beacon on the roof that says which way it is
    c.put(c.rect(-6, -20, 4, 3), 'leaf' if on else 'red', 5 if on else 4, SOUTH, 21, .5, (150, 255, 120) if on else (255, 50, 40), False)
    c.put(c.rect(-5, -20, 2, 1), 'leaf' if on else 'red', 6, SOUTH, 22, .5, (220, 255, 200) if on else (255, 170, 150), False)
    # the lever: as big as it can be, on a round hub at the side
    c.put(c.rect(6, -12, 4, 8), 'ink', 4, SOUTH, ('up', 3), .4)
    c.shade(c.rect(6, -12, 4, 1), 2)
    end = (12, -20) if on else (12, 1)
    c.put(c.line([(8, -8), end], 3), 'red', 3, SOUTH, ('up', 3), .3)
    c.put(c.line([(7, -8), (end[0] - 1, end[1])], 1), 'red', 4, SOUTH, ('up', 3), .3)
    c.ball(end[0], end[1], 3.4, 'gold' if on else 'red', 4, base=3, gloss=.5)
    if on:
        m = c.ell(end[0], end[1], 3.4, 3.4)
        c.light(m, (255, 190, 70), True)
        c.light(c.ell(end[0], end[1] - .5, 1.8, 1.8), (255, 240, 190), True)
        for q in (-14, 0):
            c.light(c.rect(-7, q, 12, 1), (255, 180, 70), True)
        c.light(c.rect(-7, -14, 1, 15) | c.rect(4, -14, 1, 15), (255, 180, 70), True)
    c.outline(0)
    return c


def eye(c, x, y, r=3.4, base=4, n=SOUTH, on=True):
    """Voss's logo: a round eye that never closes."""
    g = lambda col: col if on else None
    z = ('up', base) if n == SOUTH else base
    if r < 3.2:     # too small for circles: placed by hand
        x0, y0 = round(x) - 3, round(y) - 3
        for yy, row in enumerate(('.####.', '#....#', '#.oo.#', '#.oo.#', '#....#', '.####.')):
            for xx, ch in enumerate(row):
                m = c.rect(x0 + xx, y0 + yy, 1, 1)
                if ch == '.':
                    if 0 < yy < 5 and 0 < xx < 5:
                        c.put(m, 'ink', 2, n, z, .5)
                elif ch == '#':
                    c.put(m, 'ink', 4, n, z, .5)
                else:
                    c.put(m, 'cyan' if on else 'ink', 5, n, z, .5, g(COLD), False)
        return
    c.put(c.ell(x, y, r + 1, r + 1), 'ink', 1, n, z, .5)
    c.put(c.ell(x, y, r, r) & ~c.ell(x, y, r - 1.1, r - 1.1), 'cyan' if on else 'ink', 6 if on else 6, n, z, .5, g(COLD2), False)
    c.put(c.ell(x, y, max(1.1, r - 2.2), max(1.1, r - 2.2)), 'ink', 9 if on else 5, n, z, .5, g(COLD), False)


def strip(c, m, base=4, n=SOUTH):
    c.put(m, 'cyan', 6, n, ('up', base) if isinstance(base, int) else base[0], .5, COLD, False)


@prop('vossbox')
def vossbox(v):
    c = Can()
    c.box(-10, 7, 20, 3, 11, 'ink', 4, 3)
    c.box(-9, 5, 18, 17, 8, 'ink', 9, 8, 2, .4)
    c.shade(c.rect(-9, -12, 18, 1), 1)
    c.put(c.rect(-6, -18, 12, 4), 'ink', 6, UP, 19, .3)      # vents on the lid
    for x in (-5, -2, 1, 4):
        c.put(c.rect(x, -17, 1, 2), 'ink', 2, UP, 19)
    c.put(c.rect(-9, 1, 18, 2), 'ink', 6, SOUTH, ('up', 5), .3)
    strip(c, c.rect(-9, 0, 18, 1), 5)
    c.shade(c.rect(-9, -12, 1, 12) | c.rect(8, -12, 1, 12), -1)
    eye(c, 0, -6, 4.2, 5)
    # a thin mast so it can be spotted over a car
    c.put(c.rect(6, -23, 1, 6), 'ink', 6, SOUTH, ('up', 2))
    c.put(c.rect(5, -25, 3, 2), 'cyan', 6, SOUTH, 26, .5, COLD, False)
    c.outline(1)
    return c


@prop('vossbox_broken')
def vossbox_broken(v):
    c = Can()
    c.put(c.ell(0, 1, 12, 6), 'ink', 1, UP, 0)
    c.box(-10, 7, 20, 3, 11, 'ink', 4, 3)
    m = c.poly([(-9, 3), (-9, -5), (-5, -8), (-2, -4), (2, -7), (5, -2), (8, -3), (8, 3)])
    c.put(m, 'ink', 7, SOUTH, ('up', 5), .3)
    c.put(c.poly([(-7, -1), (-7, -4), (-4, -6), (-2, -2), (2, -4), (5, 0), (6, 0)]), 'ink', 1, SOUTH, ('up', 5))
    c.put(c.rect(-3, 0, 3, 1) | c.rect(3, 1, 3, 1), 'cyan', 5, SOUTH, 3, .4, (60, 150, 190), False)
    # a panel thrown clear, and what fell out
    c.put(c.poly([(5, 7), (12, 4), (14, 8), (8, 11)]), 'ink', 8, (0, -.2, 1), 1, .4)
    eye(c, 10, 7.5, 1.8, 1, UP, False)
    c.put(c.line([(-6, -5), (-9, -10), (-7, -12)]), 'red', 3, SOUTH, ('up', 5))
    c.put(c.line([(1, -5), (3, -10)]), 'gold', 3, SOUTH, ('up', 5))
    c.put(c.rect(-14, 5, 3, 2) | c.rect(-12, 8, 2, 2), 'ink', 6, UP, 1)
    c.outline(0)
    return c


def stripes(c, m, a, b, w=5, slant=1):
    """Hazard stripes inside a mask."""
    s = ((c.X + slant * c.Y) // w) % 2 == 0
    c.tint(m & s, *a)
    c.tint(m & ~s, *b)


def flasher(c, x, y, z):
    c.put(c.rect(x - 1, y, 4, 1), 'ink', 4, SOUTH, z)
    c.put(c.rrect(x - 1, y - 4, 4, 4, 1), 'gold', 4, SOUTH, z + 2, .5, AMBER, False)
    c.put(c.rect(x, y - 3, 2, 2), 'gold', 6, SOUTH, z + 2, .5, (255, 232, 170), False)


@prop('barrier')
def barrier(v):
    c = Can()
    for x in (-14, 11):
        c.put(c.poly([(x, 1), (x + 1, -13), (x + 2, -13), (x + 3, 1)]), 'ink', 5, SOUTH, ('up', 2), .3)
        c.put(c.rect(x - 2, 1, 7, 2), 'ink', 4, SOUTH, 0, .3)
        c.shade(c.rect(x - 2, 1, 7, 1), 1)
    for y, h in ((-14, 7), (-5, 4)):
        t = c.rect(-17, y - 1, 34, 1)
        m = c.rect(-17, y, 34, h)
        c.put(m, 'ink', 8, SOUTH, ('up', 2), .25)
        stripes(c, m, ('red', 3), ('ink', 9), 6)
        c.put(t, 'ink', 9, UP, -y + 3)
        stripes(c, t, ('red', 4), ('ink', 9), 6)
        c.shade(c.rect(-17, y + h - 1, 34, 1), -1)
    flasher(c, -12, -15, 16)
    flasher(c, 11, -15, 16)
    c.outline(0)
    return c


@prop('barrier_side')
def barrier_side(v):
    c = Can()
    for y in (-15, 14):
        c.put(c.rect(-4, y, 9, 2), 'ink', 4, SOUTH, 0, .3)
        c.shade(c.rect(-4, y, 9, 1), 1)
    m = c.rect(-1, -32, 3, 34)
    c.put(m, 'ink', 9, UP, 15, .25)
    s = (c.Y // 6) % 2 == 0
    c.tint(m & s, 'red', 3)
    c.shade(c.rect(1, -32, 1, 34), -1)
    f = c.rect(-1, 2, 3, 7)
    c.put(f, 'red', 3, SOUTH, ('up', 17), .25)
    c.put(c.rect(-1, 5, 3, 2), 'ink', 8, SOUTH, 10, .25)
    c.put(c.rect(0, 9, 1, 6), 'ink', 5, SOUTH, ('up', 15), .3)
    flasher(c, 0, -28, 16)
    flasher(c, 0, 0, 16)
    c.outline(0)
    return c


@prop('voss_barrier')
def voss_barrier(v):
    c = Can()
    c.box(-17, 4, 34, 3, 7, 'ink', 4, 3)
    c.box(-16, 3, 32, 14, 4, 'ink', 9, 8, 2, .4)
    strip(c, c.rect(-16, -9, 32, 2), 3)
    c.put(c.rect(-16, 0, 32, 1), 'ink', 6, SOUTH, 4)
    for x in (-9, 8):
        c.shade(c.rect(x, -7, 1, 7), -2)
    eye(c, 0, -3.5, 3.6, 3)
    for x in (-16, 12):
        c.box(x, 4, 4, 18, 5, 'ink', 7, 5, 2, .3)
        c.put(c.rect(x + 1, -16, 2, 1), 'cyan', 6, SOUTH, 19, .5, COLD, False)
    c.outline(1)
    return c


@prop('voss_barrier_side')
def voss_barrier_side(v):
    c = Can()
    c.box(-4, 17, 8, 3, 34, 'ink', 4, 3)
    c.box(-3, 15, 6, 14, 30, 'ink', 9, 8, 2, .4)
    strip(c, c.rect(-1, -28, 2, 28), (16,), UP)
    strip(c, c.rect(-3, 4, 6, 2), 15)
    c.outline(1)
    return c


def arrow(c, m_of, ramp='gold', i=3):
    for m in m_of:
        m = m & c.on
        c.r[m] = [k for k in range(1)][0] * 0 + c.r[m]
        c.tint(m, ramp, i)


@prop('ramp_e')
def ramp_e(v):
    c = Can()
    w, d, h = 36, 18, 13
    x0, s = -18, 9
    zc = np.clip((c.cx - x0) / w, 0, 1) * h
    col = c.rect(x0, -60, w, 120)
    top = col & (c.cy < s - zc) & (c.cy >= s - zc - d)
    face = col & (c.cy >= s - zc) & (c.cy < s)
    c.put(top, 'wood', 4, norm((-.34, 0, 1)), zc)
    c.put(face, 'wood', 2, SOUTH, np.maximum(0, s - c.cy))
    c.shade(top & ((c.X - x0) % 5 == 0), -2)
    c.tilt(top & ((c.X - x0) % 5 == 1), -.25, 0)
    for q in range(0, w, 9):
        c.shade(face & (c.X == x0 + q + 8), -1)
    # steel rails along both sides and the lip
    for a, b in ((0, 2), (d - 2, d)):
        m = col & (c.cy >= s - zc - d + a) & (c.cy < s - zc - d + b)
        c.put(m, 'concrete', 4, norm((-.34, 0, 1)), zc, .4)
        c.shade(m & (c.cy < s - zc - d + a + 1), 1)
    c.put(top & (c.X >= x0 + w - 2), 'gold', 3, norm((-.34, 0, 1)), zc, .3)
    yc = s - zc - d / 2
    for q in (6, 15, 24):
        u = c.cx - x0 - q
        v_ = np.abs(c.cy - yc)
        m = top & (v_ < 6) & (u + v_ * .8 > 3) & (u + v_ * .8 < 7)
        c.tint(m, 'gold', 4)
    c.outline(0)
    return c


@prop('ramp_n')
def ramp_n(v):
    c = Can()
    w, d, h = 30, 28, 13
    s = 14
    t = np.clip((s - c.cy) / (d + h), 0, 1)
    top = c.rect(-w // 2, s - d - h, w, d + h)
    c.put(top, 'wood', 4, norm((0, .42, 1)), t * h)
    k = (s - c.Y) % 6
    c.shade(top & (k == 0), -2)
    c.tilt(top & (k == 1), 0, .25)
    for x in (-w // 2, w // 2 - 2):
        m = c.rect(x, s - d - h, 2, d + h)
        c.put(m, 'concrete', 4, norm((0, .42, 1)), t * h, .4)
        c.shade(c.rect(x, s - d - h, 1, d + h), 1)
    c.put(c.rect(-w // 2, s - d - h, w, 2), 'gold', 3, norm((0, .42, 1)), h, .3)
    for q in (10, 21, 32):
        u = s - c.cy - q
        a = np.abs(c.cx)
        c.tint(top & (a < 9) & (u + a * .8 > 3) & (u + a * .8 < 8), 'gold', 4)
    c.outline(0)
    return c


@prop('ramp_s')
def ramp_s(v):
    c = Can()
    w, d, h = 30, 32, 13
    s = 16
    ln = d - h
    t = np.clip((c.cy - (s - d)) / ln, 0, 1)
    top = c.rect(-w // 2, s - d, w, ln)
    c.put(top, 'wood', 4, norm((0, -.42, 1)), t * h)
    c.shade(top & ((c.Y - (s - d)) % 4 == 0), -2)
    for x in (-w // 2, w // 2 - 2):
        c.put(c.rect(x, s - d, 2, ln), 'concrete', 4, norm((0, -.42, 1)), t * h, .4)
    for q in (3, 9, 15):
        u = c.cy - (s - d) - q
        a = np.abs(c.cx)
        c.tint(top & (a < 9) & (u + a * .4 > 1) & (u + a * .4 < 4), 'gold', 4)
    face = c.rect(-w // 2, s - h, w, h)
    c.put(face, 'wood', 2, SOUTH, ('up', s))
    c.put(c.rect(-w // 2, s - h, w, 2), 'gold', 3, SOUTH, ('up', s), .3)
    stripes(c, c.rect(-w // 2, s - h, w, 2), ('gold', 4), ('ink', 2), 4)
    inner = c.rect(-w // 2 + 3, s - h + 4, w - 6, h - 4)
    c.put(inner, 'wood', 0, SOUTH, ('up', s))
    for p in ([(-12, s - 1), (0, s - h + 4)], [(11, s - 1), (0, s - h + 4)], [(-1, s - 1), (-1, s - h + 4)]):
        c.put(c.line(p, 2) & inner, 'wood', 3, SOUTH, ('up', s))
    c.outline(0)
    return c

"""What lies on the road: coins, pickups, and what the police put in your way."""
import numpy as np

from props_draw import SOUTH, UP, Can
from props_kit import prop

LAMP = (255, 206, 110)


@prop('coin_0', 'coin_1', 'coin_2', 'coin_3', 'coin_4', 'coin_5')
def coin(v):
    c = Can()
    # turning: the face narrows to an edge and comes back
    w = (4.6, 3.8, 2.0, .9, 2.0, 3.8)[v]
    m = c.ell(0, -5, w, 5)
    c.put(m, 'gold', 4, (0, .8, .5), ('up', 0), .7, (120, 78, 20), False)
    if w > 1.5:
        c.shade(m & ~c.ell(0, -5, w - 1.1, 3.9), 1)
        c.put(c.rect(-1 if w > 3 else 0, -7, 1 if w < 3 else 2, 5), 'gold', 2, (0, .8, .5), ('up', 0), .5, (60, 36, 8), False)
        c.shade(c.rect(-int(w) + (0 if w > 3 else 0), -7, 1, 3) & m, 2)
    else:
        c.shade(m, 1)
    c.outline(0)
    return c


@prop('loot_cash')
def cash(v):
    c = Can()
    c.box(-8, 3, 16, 5, 6, 'leaf', 5, 3)
    c.box(-6, -2, 13, 4, 5, 'leaf', 6, 4, z0=5)
    for x, y, w, h in ((-1, -13 + 2, 3, 5), (-1, -6, 3, 4), (-2, -3, 3, 1)):
        c.put(c.rect(x, y, w, h), 'sand', 6, UP, 9)
    c.put(c.rect(-1, -2, 3, 5), 'sand', 5, SOUTH, 3)
    c.put(c.ell(-4, -9, 1.4, 1.2) | c.ell(5, -9, 1.4, 1.2), 'leaf', 3, UP, 9)
    c.outline(0)
    return c


@prop('loot_bag')
def bag(v):
    c = Can()
    m = c.ell(0, -4, 8.5, 7)
    c.put(m, 'sand', 4, c.round_n(0, -4, 8.5, 7), ('up', 4))
    c.shade(m & (c.cy > 0), -1)
    c.put(c.rect(-3, -14, 6, 4) | c.rect(-4, -15, 8, 2), 'sand', 5, SOUTH, ('up', 4))
    c.put(c.rect(-3, -11, 6, 1), 'red', 3, SOUTH, 13)
    c.text(-1, -7, '6', 'leaf', 2)
    c.put(c.rect(0, -8, 1, 8), 'leaf', 2, SOUTH, 6)
    c.outline(0)
    return c


@prop('loot_heart')
def heart(v):
    c = Can()
    c.put(c.rrect(-8, -14, 16, 16, 3), 'ink', 8, (0, .7, .7), ('up', 2), .3)
    c.shade(c.rect(-8, -1, 16, 3), -2)
    m = c.ell(-2.4, -8, 3, 2.9) | c.ell(2.4, -8, 3, 2.9) | c.poly([(-5, -7), (4, -7), (0, -2)])
    c.put(m, 'red', 4, (0, .7, .7), 10, .5, (190, 40, 50), False)
    c.put(c.rect(-4, -10, 2, 1), 'red', 6, (0, .7, .7), 10, .5, (255, 150, 150), False)
    c.outline(0)
    return c


@prop('loot_bomb')
def bomb(v):
    c = Can()
    c.ball(0, -5, 6.5, 'ink', 3, base=2, gloss=.5)
    c.put(c.rect(-2, -14, 4, 3), 'ink', 5, SOUTH, 13)
    c.put(c.line([(0, -14), (2, -17), (5, -16)], 1), 'sand', 5, SOUTH, 16)
    c.put(c.ell(6, -16, 1.7), 'gold', 6, SOUTH, 17, 0, (255, 190, 80), False)
    c.outline(0)
    return c


@prop('loot_nitro')
def nitro(v):
    c = Can()
    c.cyl(0, 2, 4.6, 12, 'navy', 4, 5, .5, gloss=.6)
    c.put(c.rect(-4, -7, 8, 4), 'ink', 9, SOUTH, 6, .4)
    c.put(c.poly([(1, -8), (-2, -5), (0, -5), (-1, -2), (2, -5), (0, -5)]), 'cyan', 4, SOUTH, 6, .4, (60, 190, 230), False)
    c.put(c.rect(-1, -15, 3, 3), 'ink', 6, SOUTH, 14, .5)
    c.outline(0)
    return c


@prop('loot_bars')
def bars(v):
    c = Can()
    # a bull bar: steel tubes with a cold glint
    for y in (-10, -5):
        c.put(c.rrect(-10, y, 20, 3, 1), 'ink', 7, (0, .6, .8), ('up', 2), .7, (30, 70, 100), False)
        c.shade(c.rect(-9, y, 18, 1), 2)
    for x in (-8, -1, 6):
        c.put(c.rrect(x, -13, 3, 15, 1), 'ink', 6, (0, .8, .5), ('up', 2), .7, (30, 70, 100), False)
        c.shade(c.rect(x, -13, 1, 13), 2)
    c.outline(0)
    return c


@prop('ram_0', 'ram_1')
def ram(v):
    c = Can()
    rng = np.random.default_rng(3 + v)
    for k in range(7):
        a = rng.uniform(0, 6.283)
        p = [(0, 0)]
        for s in range(1, 4):
            p.append((np.cos(a + rng.uniform(-.7, .7)) * s * 3.4, np.sin(a + rng.uniform(-.7, .7)) * s * 2.8))
        c.put(c.line(p, 1), 'ice', 6, UP, 8, 0, (110, 210, 255), False)
    return c


@prop('block_h', 'block_v')
def block(v):
    c = Can()
    if v == 0:
        for x in (-8, 6):
            c.put(c.rect(x, -9, 2, 11), 'ink', 6, SOUTH, ('up', 2))
        c.put(c.rect(-10, -13, 20, 6), 'ink', 9, SOUTH, ('up', 2), .2, (40, 40, 46), False)
        for x in range(-10, 10, 8):
            m = c.poly([(x, -7), (x + 4, -13), (x + 7, -13), (x + 3, -7)]) & c.rect(-10, -13, 20, 6)
            c.put(m, 'navy', 3, SOUTH, ('up', 2), .2, (10, 20, 60), False)
    else:
        for y in (-8, 6):
            c.put(c.rect(-3, y - 6, 6, 2), 'ink', 6, SOUTH, 3)
        c.put(c.rect(-2, -20, 4, 20), 'ink', 9, UP, 12, .2, (40, 40, 46), False)
        for y in range(-20, 0, 8):
            c.put(c.rect(-2, y, 4, 4), 'navy', 3, UP, 12, .2, (10, 20, 60), False)
        c.put(c.rect(-2, 0, 4, 6), 'ink', 7, SOUTH, ('up', 6))
    for x in ((-9, 7) if v == 0 else (-1,)):
        c.put(c.rect(x, -16 if v == 0 else -23, 3, 3), 'red' if x < 0 else 'navy', 4, SOUTH, 14, .5, (255, 60, 60) if x < 0 else (70, 110, 255), False)
    c.outline(0)
    return c

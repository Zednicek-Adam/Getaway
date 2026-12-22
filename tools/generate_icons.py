#!/usr/bin/env python3
"""Draws the HUD's icon sheet, public/art/icons.png.

    python tools/generate_icons.py

The only image file the game loads; everything else is built in code. Icons
are authored at 16px and exported at 2x. Requires Pillow and numpy.
"""
from pathlib import Path

from PIL import Image

import math

from pixelkit import Art, hexc, shade, sheet, with_alpha

OUTLINE = hexc('#161821')
TIRE = hexc('#15161c')
TIRE_L = hexc('#3a3d47')
HEAD = hexc('#fff6c0')
TAIL = hexc('#ff3b3b')
TAIL_D = hexc('#a81c24')
GLASS = hexc('#28395a')
GLASS_M = hexc('#3d5a86')
GLASS_L = hexc('#8fc0ec')
CHROME = hexc('#aab1bc')
SHADOW = (12, 14, 26, 90)
WHITE = hexc('#f4f6f8')
GOLD = hexc('#ffc933')
GOLD_L = hexc('#fff09a')
GOLD_D = hexc('#d88a14')
GOLD_DD = hexc('#9c5a0c')


# --- Vehicles (drawn facing up in a 32x32 frame) -------------------------------------

def shape_from_fn(w, h, fn, base, light, dark, outline=OUTLINE):
    a = Art(w, h)
    for y in range(h):
        for x in range(w):
            if fn(x + 0.5, y + 0.5):
                a.set(x, y, base)
    a.bevel(base, light, dark)
    if outline:
        a.outline(outline)
    return a


def glyph(a, x, y, rows, c, shadow=None):
    if shadow:
        a.grid(x + 1, y + 1, rows, {'#': shadow})
    a.grid(x, y, rows, {'#': c})


DOLLAR = ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..']
CROSS = ['.##.', '.##.', '####', '####', '.##.', '.##.']
CROSS = ['..##..', '..##..', '######', '######', '..##..', '..##..']
BOLT = ['...##', '..##.', '.##..', '#####', '..##.', '.##..', '##...']
MISSILE = ['..#..', '.###.', '.###.', '.###.', '.###.', '#####', '#.#.#']


def coin_full():
    a = shape_from_fn(16, 16, lambda x, y: (x - 8) ** 2 + (y - 8) ** 2 <= 6.6 ** 2, GOLD, GOLD_L, GOLD_D)
    # inner rim ring
    for y in range(16):
        for x in range(16):
            d = math.hypot(x + 0.5 - 8, y + 0.5 - 8)
            if 4.6 < d <= 5.4:
                a.put(x, y, GOLD_D if x + y > 15 else hexc('#ffe070'))
    glyph(a, 6, 5, DOLLAR, GOLD_DD)
    a.set(4, 4, WHITE)
    return a


def coin_frames():
    full = coin_full()
    frames = [full]
    for w in (11, 6):
        f = Art(16, 16)
        squashed = full.im.crop((1, 0, 15, 16)).resize((w, 16), 0)
        f.blit(squashed, (16 - w) // 2, 0)
        frames.append(f)
    edge = Art(16, 16)
    edge.rect(7, 2, 2, 12, GOLD_D)
    edge.vline(7, 2, 13, GOLD)
    edge.outline(OUTLINE)
    frames.append(edge)
    frames.append(frames[2])
    frames.append(frames[1])
    return frames


def token(base, light, dark, icon):
    a = shape_from_fn(16, 16, lambda x, y: (x - 8) ** 2 + (y - 8) ** 2 <= 6.8 ** 2, base, light, dark)
    rows = icon
    gw = len(rows[0])
    gh = len(rows)
    glyph(a, 8 - gw // 2, 8 - gh // 2, rows, WHITE, shadow=shade(dark, 0.8))
    return a


def bomb(spark_phase=0, led=None):
    a = shape_from_fn(16, 16, lambda x, y: (x - 7.5) ** 2 + (y - 9.5) ** 2 <= 5.4 ** 2,
                      hexc('#2c303c'), hexc('#5a6278'), hexc('#171920'))
    a.set(5, 7, hexc('#9aa3bd'))
    a.set(6, 6, hexc('#9aa3bd'))
    # Fuse cap + fuse
    a.rect(9, 3, 3, 2, hexc('#8a8f99'))
    a.set(9, 3, hexc('#c0c5cd'))
    a.set(11, 4, hexc('#5a5f6b'))
    a.set(12, 2, hexc('#c8a878'))
    a.set(13, 1, hexc('#c8a878'))
    if spark_phase == 0:
        a.set(14, 0, hexc('#ffffff'))
        a.set(13, 0, GOLD)
        a.set(14, 1, hexc('#ff8a2a'))
    else:
        a.set(14, 0, GOLD)
        a.set(15, 1, hexc('#ff8a2a'))
        a.set(13, 0, hexc('#ff8a2a'))
    if led is not None:
        a.rect(6, 9, 3, 2, hexc('#101218'))
        a.set(7, 9, hexc('#ff3b3b') if led else hexc('#4a1a1e'))
    a.outline(OUTLINE)
    return a


def heart(base=hexc('#e8413f'), light=hexc('#ff8a80'), dark=hexc('#a8202a'), spec=True):
    def fn(x, y):
        return ((x - 4.9) ** 2 + (y - 5.6) ** 2 <= 3.3 ** 2 or (x - 11.1) ** 2 + (y - 5.6) ** 2 <= 3.3 ** 2
                or (y >= 5.6 and abs(x - 8) <= (13.8 - y) * 0.78))
    a = shape_from_fn(16, 16, fn, base, light, dark)
    if spec:
        a.set(4, 4, WHITE)
        a.set(5, 4, hexc('#ffd0cc'))
    return a


def star(base, light, dark):
    pts = []
    for i in range(10):
        r = 7.4 if i % 2 == 0 else 3.2
        ang = -math.pi / 2 + i * math.pi / 5
        pts.append((8 + r * math.cos(ang), 8.6 + r * math.sin(ang)))

    def inside(x, y):
        c = False
        j = len(pts) - 1
        for i in range(len(pts)):
            xi, yi = pts[i]
            xj, yj = pts[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
                c = not c
            j = i
        return c
    return shape_from_fn(16, 16, inside, base, light, dark)


def shield(base, light, dark):
    half = {2: 5, 3: 6, 4: 6, 5: 6, 6: 6, 7: 6, 8: 5, 9: 5, 10: 4, 11: 3, 12: 2, 13: 1}

    def fn(x, y):
        yi = int(y)
        return yi in half and abs(x - 8) <= half[yi]
    a = shape_from_fn(16, 16, fn, base, light, dark)
    a.vline(8, 4, 11, light)
    return a


def money_bag():
    tan, tan_l, tan_d = hexc('#c99a5b'), hexc('#ebc58c'), hexc('#8f6532')

    def fn(x, y):
        return ((x - 8) ** 2 + (y - 10.2) ** 2 <= 5.3 ** 2 or (5.5 <= x <= 10.5 and 3 <= y <= 6)
                or (4.5 <= x <= 11.5 and 1.5 <= y <= 3))
    a = shape_from_fn(16, 16, fn, tan, tan_l, tan_d)
    a.hline(6, 9, 5, hexc('#5a3a1e'))
    glyph(a, 6, 7, ['.##.', '#...', '.##.', '...#', '.##.'][:5], hexc('#3e8a3e'))
    a.vline(7, 6, 12, hexc('#3e8a3e'))
    return a


def fuel_can():
    red, red_l, red_d = hexc('#d83b3b'), hexc('#ff7a6a'), hexc('#8e1c24')

    def fn(x, y):
        return 3 <= x <= 13 and 4 <= y <= 14.5 or (10 <= x <= 13 and 1.5 <= y <= 4)
    a = shape_from_fn(16, 16, fn, red, red_l, red_d)
    a.rect(4, 5, 4, 2, hexc('#1a1c26'))  # handle hole
    a.line(5, 9, 10, 13, red_d)
    a.line(10, 9, 5, 13, red_d)
    a.rect(11, 1, 2, 1, hexc('#c0c5cd'))
    return a


def rocket_icon():
    a = Art(16, 16)
    a.rect(7, 3, 3, 9, hexc('#e8ecf2'))
    a.vline(7, 3, 11, WHITE)
    a.vline(9, 3, 11, hexc('#a8b0bc'))
    a.rect(7, 1, 3, 2, hexc('#e8413f'))
    a.set(8, 0, hexc('#e8413f'))
    for dx, c in ((5, hexc('#b82830')), (6, hexc('#e8413f')), (10, hexc('#e8413f')), (11, hexc('#b82830'))):
        a.vline(dx, 10 if dx in (6, 10) else 11, 12, c)
    a.outline(OUTLINE)
    a.set(8, 13, GOLD)
    a.set(8, 14, hexc('#ff8a2a'))
    a.set(7, 13, hexc('#ff8a2a'))
    a.set(9, 13, hexc('#ff8a2a'))
    return a


def arrow_up():
    def fn(x, y):
        return (6 <= x <= 10 and 7 <= y <= 14) or (y >= 1.5 and y < 8 and abs(x - 8) <= (y - 1.5) + 0.6)
    return shape_from_fn(16, 16, fn, hexc('#e8ecf2'), WHITE, hexc('#9aa3b3'))


def gauge():
    a = shape_from_fn(16, 16, lambda x, y: (x - 8) ** 2 + (y - 8.5) ** 2 <= 6.6 ** 2,
                      hexc('#e8ecf2'), WHITE, hexc('#8f97a6'))
    for ang in range(180, 361, 45):
        r = math.radians(ang)
        a.set(int(8 + 4.8 * math.cos(r)), int(8.5 + 4.8 * math.sin(r)), hexc('#3a3f4e'))
    a.line(8, 8, 11, 5, hexc('#e8413f'))
    a.set(8, 8, hexc('#2a2e3a'))
    a.hline(6, 10, 12, hexc('#8f97a6'))
    return a


def wrench():
    a = Art(16, 16)
    steel, steel_l, steel_d = hexc('#b8c0cc'), hexc('#eef2f6'), hexc('#6f7888')
    for i in range(8):
        a.rect(3 + i, 11 - i, 2, 2, steel)
    a.disc(11.5, 4.5, 3.4, steel)
    for y in range(1, 5):
        for x in range(11, 13):
            a.put(x, y, (0, 0, 0, 0))  # jaw opening
    a.bevel(steel, steel_l, steel_d)
    a.outline(OUTLINE)
    return a


def bolt_icon():
    a = Art(16, 16)
    a.grid(4, 2, ['....###', '...###.', '..###..', '.######', '...###.', '..###..', '.###...',
                  '.##....', '##.....', '#......'][:10],
           {'#': hexc('#5fe0ff')})
    a.bevel(hexc('#5fe0ff'), hexc('#d8fbff'), hexc('#2a8fcf'))
    a.outline(OUTLINE)
    return a


def icon_frames():
    frames = []
    idx = {}

    def add(name, art):
        idx[name] = len(frames)
        frames.append(art)
    add('coin', coin_full())
    add('bag', money_bag())
    add('heart', heart())
    add('heartEmpty', heart(hexc('#3a3f52'), hexc('#50566e'), hexc('#272a38'), spec=False))
    add('fuel', fuel_can())
    add('bomb', bomb(0))
    add('rocket', rocket_icon())
    add('shield', shield(hexc('#3fbf5f'), hexc('#9af0aa'), hexc('#237a3b')))
    add('shieldEmpty', shield(hexc('#3a3f52'), hexc('#50566e'), hexc('#272a38')))
    add('star', star(GOLD, GOLD_L, GOLD_D))
    add('starEmpty', star(hexc('#343849'), hexc('#4a4f66'), hexc('#24273a')))
    add('arrow', arrow_up())
    add('gauge', gauge())
    add('wrench', wrench())
    add('bolt', bolt_icon())
    return frames, idx


# --- Props -------------------------------------------------------------------------

if __name__ == '__main__':
    frames, _ = icon_frames()
    im = sheet(frames, None)
    im = getattr(im, 'im', im)
    im = im.resize((im.width * 2, im.height * 2), Image.Resampling.NEAREST)
    im.save(Path(__file__).resolve().parent.parent / 'public' / 'art' / 'icons.png', optimize=True)

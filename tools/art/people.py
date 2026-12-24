"""Everybody on foot: python tools/art/people.py

One small figure is drawn from a wardrobe entry (hair, hat, coat, trousers, things
carried) in three directions and five frames, then outlined. Big heads, few pixels.
Frames: <who>_<dir><frame>, dir s n e, frame 0 stands, 1..4 walk.
Some also have <who>_aim_<dir><frame> (gun out), <who>_hit_<dir>0 (a punch), <who>_down_0 (out cold)
and <who>_cower_<dir>0 (on the floor, hands on the head).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np  # noqa: E402

from atlas import Sprite, save_atlas  # noqa: E402
from palette import c  # noqa: E402
from veh_core import trim  # noqa: E402

W, H, CX, FOOT = 27, 34, 13, 31     # canvas; CX is the middle column, FOOT the row of the soles


class Fig:
    def __init__(self):
        self.ramp = np.full((H, W), '', object)
        self.idx = np.zeros((H, W), int)
        self.glow = np.zeros((H, W, 3), np.uint8)
        self.gloss = np.zeros((H, W), np.float32)

    def px(self, x, y, col, glow=None, gloss=0.05):
        """x from the middle, y rows above the ground (0 = soles)."""
        X, Y = CX + int(x), FOOT - int(y)
        if 0 <= X < W and 0 <= Y < H:
            self.ramp[Y, X], self.idx[Y, X] = col
            self.glow[Y, X] = glow or (0, 0, 0)
            self.gloss[Y, X] = gloss

    def row(self, x0, x1, y, col, **k):
        for x in range(int(x0), int(x1) + 1):
            self.px(x, y, col, **k)

    def rect(self, x0, x1, y0, y1, col, **k):
        for y in range(int(y0), int(y1) + 1):
            self.row(x0, x1, y, col, **k)

    def sprite(self):
        s = Sprite(W, H, CX, FOOT)
        s.mains[...] = False
        solid = self.ramp != ''
        for y, x in zip(*np.nonzero(solid)):
            s.color[y, x] = (*c(self.ramp[y, x], self.idx[y, x]), 255)
        s.glow[...], s.gloss[...] = self.glow, self.gloss
        ys, xs = np.mgrid[0:H, 0:W]
        # each run of pixels in a row is treated as a round body
        for y in range(H):
            k = np.nonzero(solid[y])[0]
            if not len(k):
                continue
            mid, half = (k[0] + k[-1]) / 2, max((k[-1] - k[0]) / 2, 1)
            top = not solid[y - 1, k].all() if y else True
            for x in k:
                nx = (x - mid) / half * .75
                up = .75 if (y == 0 or not solid[y - 1, x]) else .25
                s.normal[y, x] = (nx, .8, up)
        s.z[...] = np.where(solid, FOOT - ys, 0)
        # outline outside the figure, in the darkest step of what it touches
        for y in range(H):
            for x in range(W):
                if solid[y, x]:
                    continue
                for dy, dx in ((1, 0), (0, 1), (0, -1), (-1, 0)):
                    v, u = y + dy, x + dx
                    if 0 <= v < H and 0 <= u < W and solid[v, u]:
                        s.color[y, x] = (*c(self.ramp[v, u], 0), 255)
                        s.normal[y, x] = s.normal[v, u]
                        s.z[y, x] = s.z[v, u]
                        break
        return trim(s)


def dk(col, n=1):
    return (col[0], max(0, col[1] - n))


def lt(col, n=1):
    return (col[0], col[1] + n)


INK = ('ink', 1)

# Wardrobe defaults
BASE = dict(skin=('skin', 5), hair=('wood', 2), style='short', hat=None, hatc=('red', 3), top=('navy', 3), kind='jacket', shirt=('ink', 8),
            legs=('ink', 3), shoes=('ink', 2), tall=0, wide=0, extra=(), sleeve=None)


def person(d, f, **over):
    o = {**BASE, **over}
    g = Fig()
    top, legs, skin, hair, shoes = o['top'], o['legs'], o['skin'], o['hair'], o['shoes']
    sleeve = o['sleeve'] or top
    ex, kind = o['extra'], o['kind']
    pose = o.get('pose')
    leg = 3 + o['tall'] if pose != 'cower' else 0
    step = {0: 0, 1: 1, 2: 0, 3: -1, 4: 0}[f]
    bob = 1 if f in (2, 4) else 0
    wide = o['wide']
    b = leg + bob                    # row of the hem of the jacket
    t = b + 5                        # first row of the head
    robe = kind in ('long', 'dress', 'gown', 'rain')
    bare = kind == 'swim'

    # ------------------------------------------------ legs
    if d in 'sn':
        for side, x in ((1, -2), (-1, 1)):
            lift = 1 if step == side else 0
            hem = leg + bob
            for y in range(lift, hem + 1):
                g.row(x, x + 1, y, shoes if y <= lift else legs)
            if kind in ('shorts', 'swim', 'dress', 'gown'):
                for y in range(lift + 1, hem):
                    if kind != 'gown':
                        g.row(x, x + 1, y, skin)
        if not robe:
            g.px(0 - 0, leg + bob, dk(legs))
    else:
        fr = {0: (-1, 0), 1: (-3, 2), 2: (-1, 1), 3: (-3, 2), 4: (-1, 1)}[f]
        far, near = (fr[0], fr[1]) if f in (1, 2) else (fr[1], fr[0])
        for x, col, lifted in ((far, dk(legs), f == 2), (near, legs, f == 4)):
            for y in range(0, leg + bob + 1):
                k = y / max(leg + bob, 1)
                xx = round(x * (1 - k) + -.6 * k) if f else (-1 if x < 0 else 0)
                yy = y + (1 if lifted and y == 0 else 0)
                cc = col
                if y > 0 and y < leg and kind in ('shorts', 'swim', 'dress'):
                    cc = dk(skin) if col != legs else skin
                g.row(xx, xx + 1, yy, dk(shoes, 0) if y == 0 else cc)
            foot = round(x) if f else (-1 if x < 0 else 0)
            g.px(foot + 2, 1 if lifted else 0, shoes)

    # ------------------------------------------------ body
    r = 2 + wide
    if d == 'e':
        r = 2 + (1 if wide else 0)
    x0, x1 = (-r, r) if d in 'sn' else (-r, r - 1)
    body = skin if bare else top
    for y in range(b, t):
        g.row(x0, x1, y, body)
    g.row(x0, x1, b, dk(body))
    if bare:
        g.row(x0, x1, b, legs)
        if 'bikini' in ex or 'onepiece' in ex:
            g.row(x0, x1, t - 2, top)
            if 'onepiece' in ex:
                g.rect(x0, x1, b, t - 2, top)
    if robe:
        low = {'long': 1, 'rain': 1, 'dress': leg - 1, 'gown': 1}[kind] + bob
        for y in range(low, b + 1):
            fl = 1 if y <= b - 1 and kind in ('dress', 'gown', 'rain', 'long') else 0
            sway = step if y < b - 1 and d == 'e' else 0
            g.row(x0 - (fl if d != 'e' else 0) + min(sway, 0), x1 + fl * (1 if d != 'e' else 0) + max(sway, 0), y, top if y > low else dk(top))
        if kind in ('long', 'rain') and d == 's':
            for y in range(low, t - 1):
                g.px(0, y, dk(top, 2) if kind == 'long' else dk(top))
    # front details
    if d == 's':
        if kind in ('jacket', 'suit', 'long') and 'closed' not in ex:
            g.px(0, t - 1, o['shirt']); g.px(0, t - 2, o['shirt'])
            if kind == 'suit':
                g.px(-1, t - 1, o['shirt']); g.px(1, t - 1, o['shirt']); g.px(0, t - 2, o.get('tie', ('red', 3))); g.px(0, t - 3, o.get('tie', ('red', 3)))
        if kind == 'boiler':
            g.px(0, t - 1, o['shirt']); g.px(0, t - 2, dk(top, 2)); g.px(0, t - 3, dk(top, 2)); g.px(1, t - 3, lt(top))
        if kind == 'dungaree':
            g.rect(-1, 1, b, t - 2, legs); g.px(-1, t - 1, legs); g.px(1, t - 1, legs)
        if 'apron' in ex:
            g.rect(-1, 1, max(b - 1, 1), t - 2, ('ink', 8))
    if d == 'n':
        if kind == 'dungaree':
            g.px(-1, t - 1, legs); g.px(1, t - 1, legs); g.row(-1, 1, b + 1, legs)
        if 'apron' in ex:
            g.row(-1, 1, b + 1, ('ink', 8))
        if 'pack' in ex:
            g.rect(-1, 1, b + 1, t - 1, ('red', 3)); g.row(-1, 1, b + 1, ('red', 2))
    if 'hivis' in ex:
        g.row(x0, x1, b + 2, ('gold', 5))
    if 'belt' in ex:
        g.row(x0, x1, b + (0 if not robe else 1), INK)
    if 'flowers' in ex:
        for x, y in ((-2, t - 1), (1, t - 2), (-1, b + 1), (2, b + 1)):
            if x0 <= x <= x1:
                g.px(x, y, ('gold', 5))
    if 'stripes' in ex:
        g.row(x0, x1, t - 2, ('ink', 8)); g.row(x0, x1, t - 4, ('ink', 8))
    if 'number' in ex and d == 'n':
        g.px(0, t - 2, ('ink', 9)); g.px(0, t - 3, ('ink', 9))
    if 'badge' in ex and d == 's':
        g.px(1, t - 2, ('gold', 4))
    if 'eye' in ex and d != 'e':
        g.px(0, t - 2, ('cyan', 5), glow=(60, 150, 170)); g.px(-1, t - 2, INK); g.px(1, t - 2, INK)

    # ------------------------------------------------ arms
    hand = o.get('glove') or skin
    if pose == 'cower':
        pass
    elif pose and d == 'e':
        g.row(-1, 1, t - 2, dk(sleeve))
        g.row(2, 4, t - 2, sleeve); g.px(5, t - 2, hand)
    elif d in 'sn':
        for side, x in ((-1, x0 - 1), (1, x1 + 1)):
            up = 1 if step == side else 0
            for y in range(b + up + 1, t):
                g.px(x, y, dk(sleeve) if sleeve != skin else sleeve)
            if kind in ('shorts', 'shirt', 'dungaree') and 'sleeves' not in ex:
                for y in range(b + up + 1, t - 2):
                    g.px(x, y, skin)
            g.px(x, b + up, hand)
    else:
        sw = {0: 0, 1: -1, 2: 0, 3: 1, 4: 0}[f]
        for i, y in enumerate(range(t - 2, b - 1, -1)):
            xx = -1 + round(sw * i * .7)
            col = dk(sleeve) if sleeve != skin else dk(sleeve)
            if kind in ('shorts', 'shirt', 'dungaree') and 'sleeves' not in ex and i > 0:
                col = dk(skin)
            g.row(xx, xx + (1 if i < 2 else 0), y, col)
        g.row(-1 + round(sw * 2.4), 0 + round(sw * 2.4), b, hand)

    # ------------------------------------------------ head: 7 wide, 7 high
    h = t
    face = d == 's'
    if d == 'n':
        g.rect(-3, 3, h + 1, h + 5, hair); g.row(-2, 2, h + 6, lt(hair)); g.row(-2, 2, h, hair if o['style'] in ('long', 'bob', 'curly') else skin)
        if o['style'] == 'bald':
            g.rect(-3, 3, h + 1, h + 5, skin); g.row(-2, 2, h + 6, skin); g.row(-3, 3, h + 2, hair); g.row(-3, 3, h + 1, hair)
        if o['style'] in ('short', 'crew'):
            g.row(-2, 2, h + 1, skin); g.px(-3, h + 1, skin); g.px(3, h + 1, skin)
    else:
        g.rect(-3, 3, h + 1, h + 5, skin); g.row(-2, 2, h, dk(skin)); g.row(-2, 2, h + 6, lt(hair))
        st = o['style']
        if st == 'bald':
            g.row(-2, 2, h + 6, lt(skin))
        if d == 's':
            if st != 'bald':
                g.row(-3, 3, h + 5, hair)
                if st != 'crew':
                    g.px(-3, h + 4, hair); g.px(3, h + 4, hair)
                if st in ('fringe', 'bob', 'long', 'curly'):
                    g.row(-3, 0, h + 4, hair)
            else:
                g.px(-3, h + 3, hair); g.px(3, h + 3, hair)
            if st in ('bob', 'long', 'curly'):
                for y in range(h + 1, h + 5):
                    g.px(-3, y, hair); g.px(3, y, hair)
            g.px(-1, h + 3, INK); g.px(1, h + 3, INK)
            g.px(-1, h + 2, INK) if 'bigeyes' in ex else None
            g.px(1, h + 2, INK) if 'bigeyes' in ex else None
            g.px(-2, h + 2, ('coral', 4) if skin[1] > 3 else ('skin', skin[1])); g.px(2, h + 2, ('coral', 4) if skin[1] > 3 else ('skin', skin[1]))
        else:
            if st != 'bald':
                g.row(-3, 2, h + 5, hair); g.rect(-3, -1, h + 2, h + 4, hair); g.px(-3, h + 1, hair)
                if st in ('fringe', 'bob', 'curly'):
                    g.px(1, h + 5, hair); g.px(2, h + 4, hair)
                if st in ('bob', 'long', 'curly'):
                    g.rect(-3, -1, h, h + 2, hair)
                if st == 'crew':
                    g.rect(-1, -1, h + 2, h + 4, skin)
            else:
                g.rect(-3, -2, h + 2, h + 3, hair)
            g.px(2, h + 3, INK)
            g.px(4, h + 2, skin)     # nose
            g.px(1, h + 2, ('coral', 4) if skin[1] > 3 else skin)
    st = o['style']
    back = d != 's'
    if st == 'long':
        if d == 's':
            g.px(-3, h, hair); g.px(3, h, hair); g.px(-3, h - 1, dk(hair)); g.px(3, h - 1, dk(hair))
        elif d == 'n':
            g.rect(-2, 2, h - 2, h, hair)
        else:
            g.rect(-3, -2, h - 2, h, hair)
    if st == 'curly':
        for x in ((-4, 4) if d != 'e' else (-4,)):
            g.px(x, h + 4, hair); g.px(x, h + 2, hair)
        g.row(-1, 1, h + 7, lt(hair))
    if st == 'pony':
        if d == 'e':
            g.px(-4, h + 4, hair); g.px(-5, h + 3, hair); g.px(-5, h + 2, hair); g.px(-4 - (1 if step else 0), h + 1, dk(hair))
        if d == 'n':
            g.rect(-1, 1, h - 1, h + 3, dk(hair)); g.px(0, h - 2, dk(hair))
    if st == 'bun':
        y = h + 7
        if d == 'e':
            g.rect(-4, -2, h + 6, h + 7, hair); g.px(-3, h + 8, lt(hair))
        else:
            g.row(-1, 1, y, hair); g.row(-1, 1, y + 1, lt(hair))
    if st == 'mohawk':
        g.row(-1 if d == 'e' else 0, 1 if d == 'e' else 0, h + 7, lt(hair)); g.row(-2 if d == 'e' else 0, 0, h + 8, hair)

    # beards, moustaches
    if 'beard' in ex or 'bigbeard' in ex:
        bc = o.get('beardc', hair); big = 'bigbeard' in ex
        if d == 's':
            g.row(-3 if big else -2, 3 if big else 2, h + 1, bc); g.row(-3 if big else -2, 3 if big else 2, h, bc)
            g.px(0, h + 1, dk(bc, 2)); g.px(-3, h + 2, bc); g.px(3, h + 2, bc)
            if big:
                g.row(-3, 3, h - 1, bc); g.row(-2, 2, h - 2, bc); g.row(-1, 1, h - 3, dk(bc)); g.row(-1, 1, h + 2, lt(bc)); g.px(0, h + 1, ('red', 3))
        elif d == 'e':
            g.row(0, 3, h + 1, bc); g.row(0, 3, h, bc)
            if big:
                g.row(-1, 4, h, bc); g.row(0, 4, h - 1, bc); g.row(1, 4, h - 2, dk(bc)); g.px(4, h + 1, bc)
        elif big:
            g.px(-3, h, bc); g.px(3, h, bc)
    if 'tache' in ex:
        bc = o.get('beardc', hair)
        if d == 's':
            g.row(-1, 1, h + 1, bc); g.px(-2, h + 1, bc); g.px(2, h + 1, bc); g.px(-2, h, bc); g.px(2, h, bc)
        elif d == 'e':
            g.row(2, 4, h + 1, bc); g.px(2, h, bc)

    # glasses and goggles
    if d != 'n':
        ey = h + 3
        if 'shades' in ex:
            g.row(-3, 3, ey, INK, gloss=.6) if d == 's' else g.row(0, 3, ey, INK, gloss=.6)
            g.px(-1 if d == 's' else 3, ey, ('ink', 5), gloss=.7)
            if d == 's':
                g.px(-2, ey - 1, INK); g.px(2, ey - 1, INK); g.px(-1, ey - 1, INK); g.px(1, ey - 1, INK)
        if 'glasses' in ex:
            col = o.get('glassc', ('gold', 4))
            if d == 's':
                for x in (-2, 2):
                    g.px(x, ey, col); g.px(x, ey - 1, col)
                g.px(0, ey, col); g.row(-2, -1, ey + 1, col); g.row(1, 2, ey + 1, col); g.px(-1, ey - 1, ('ice', 5)); g.px(1, ey - 1, ('ice', 5))
            else:
                g.row(1, 3, ey + 1, col); g.px(1, ey, col); g.px(3, ey, col); g.px(3, ey - 1, ('ice', 5)); g.px(0, ey, col)
    if 'goggles' in ex:
        gc = o.get('gogglec', ('cyan', 4))
        y = h + 5
        g.row(-3, 3, y, ('wood', 1))
        if d == 's':
            g.row(-2, -1, y, gc, gloss=.8); g.row(1, 2, y, gc, gloss=.8); g.px(-2, y + 1, gc, gloss=.8); g.px(2, y + 1, gc, gloss=.8); g.px(-1, y + 1, lt(gc, 1), gloss=.8); g.px(1, y + 1, lt(gc, 1), gloss=.8)
        elif d == 'e':
            g.rect(1, 3, y, y + 1, gc, gloss=.8); g.px(3, y + 1, lt(gc), gloss=.8)

    # hats
    hat, hc = o['hat'], o['hatc']
    if hat == 'cap':
        g.rect(-3, 3, h + 5, h + 6, hc); g.row(-2, 2, h + 7, lt(hc))
        if d == 's':
            g.row(-3, 3, h + 4, dk(hc))
        elif d == 'e':
            g.row(2, 5, h + 5, dk(hc))
    if hat == 'peaked':
        g.rect(-3, 3, h + 6, h + 7, hc); g.row(-4, 4, h + 7, hc); g.row(-3, 3, h + 8, lt(hc)); g.row(-3, 3, h + 5, INK)
        if d == 's':
            g.row(-2, 2, h + 4, INK); g.px(0, h + 6, ('gold', 4)); g.px(0, h + 7, ('gold', 4))
        elif d == 'e':
            g.row(2, 5, h + 5, INK); g.px(3, h + 6, ('gold', 4))
    if hat == 'beanie':
        g.rect(-3, 3, h + 5, h + 6, hc); g.row(-3, 3, h + 4 if d != 's' else h + 5, dk(hc)); g.row(-2, 2, h + 7, hc); g.row(-1, 1, h + 8, o.get('pom', lt(hc)))
        if d == 'e':
            g.row(-3, 3, h + 5, dk(hc)); g.row(1, 3, h + 4, skin)
    if hat == 'fur':
        g.rect(-4, 4, h + 5, h + 7, hc); g.row(-3, 3, h + 8, lt(hc)); g.row(-3, 3, h + 6, lt(hc))
        for x in ((-4, 4) if d != 'e' else (-3, -2)):
            g.rect(x, x, h + 2, h + 4, hc)
        if d == 'n':
            g.rect(-4, 4, h + 3, h + 5, hc)
    if hat == 'helmet':
        g.rect(-3, 3, h + 5, h + 6, hc, gloss=.4); g.row(-2, 2, h + 7, lt(hc), gloss=.4); g.row(-4, 4, h + 5 if d == 'e' else h + 5, dk(hc), gloss=.4)
        if d == 'n':
            g.row(-3, 3, h + 4, dk(hc), gloss=.4)
        if 'lamp' in ex and d != 'n':
            x = 0 if d == 's' else 3
            g.px(x, h + 6, ('gold', 6), glow=(230, 210, 150)); g.px(x + (1 if d == 's' else 1), h + 6, ('gold', 6), glow=(230, 210, 150))
    if hat == 'cowboy':
        g.row(-5, 5, h + 5, hc); g.px(-6, h + 6, hc); g.px(6, h + 6, hc); g.row(-3, 3, h + 6, dk(hc, 2)); g.rect(-3, 3, h + 7, h + 8, hc); g.row(-2, 2, h + 9, lt(hc)); g.px(0, h + 9, dk(hc)) if d == 's' else None
        if d == 'n':
            g.row(-5, 5, h + 5, dk(hc))
    if hat == 'sun':
        g.row(-5, 5, h + 5, hc); g.row(-6, 6, h + 4, dk(hc)) if d != 's' else g.row(-5, 5, h + 5, dk(hc)); g.row(-3, 3, h + 6, o.get('band', ('red', 3))); g.row(-3, 3, h + 7, hc); g.row(-2, 2, h + 8, lt(hc))
        if d == 'e':
            g.row(1, 3, h + 4, skin)
    if hat == 'bala':        # a ski mask: all you see is the eyes
        g.rect(-3, 3, h, h + 5, hc); g.row(-2, 2, h + 6, hc); g.row(-1, 1, h + 7, lt(hc))
        if d == 's':
            g.row(-2, 2, h + 3, skin); g.px(-1, h + 3, ('ink', 9)); g.px(1, h + 3, ('ink', 9)); g.px(0, h + 1, dk(hc))
        elif d == 'e':
            g.row(0, 3, h + 3, skin); g.px(2, h + 3, ('ink', 9)); g.px(4, h + 2, hc)
    if hat == 'visor':       # riot helmet
        g.rect(-4, 4, h + 4, h + 7, hc, gloss=.5); g.row(-3, 3, h + 8, lt(hc), gloss=.5)
        if d == 's':
            g.rect(-3, 3, h + 1, h + 4, ('navy', 4), gloss=.9); g.row(-2, 0, h + 3, ('ice', 5), gloss=.9)
        elif d == 'e':
            g.rect(0, 4, h + 1, h + 4, ('navy', 4), gloss=.9); g.px(3, h + 3, ('ice', 5), gloss=.9)
        else:
            g.rect(-3, 3, h + 1, h + 4, hc, gloss=.4)
    if hat == 'baker':
        g.rect(-3, 3, h + 5, h + 6, ('ink', 7)); g.rect(-4, 4, h + 7, h + 9, ('ink', 8)); g.row(-3, 3, h + 10, ('ink', 9)); g.px(-1, h + 8, ('ink', 7)); g.px(2, h + 8, ('ink', 7))
    if hat == 'top':
        g.row(-5, 5, h + 5, hc); g.row(-3, 3, h + 6, ('red', 3)); g.rect(-3, 3, h + 7, h + 10, hc); g.row(-3, 3, h + 11, lt(hc))
    if hat == 'bandana':
        g.rect(-3, 3, h + 5, h + 6, hc); g.row(-2, 2, h + 7, lt(hc)); g.px(-1, h + 6, ('ink', 8)); g.px(2, h + 5, ('ink', 8))
        if d == 'n':
            g.row(-3, 3, h + 4, hc); g.px(-1, h + 3, hc); g.px(1, h + 2, hc)
        if d == 'e':
            g.px(-4, h + 4, hc); g.px(-5, h + 3, dk(hc))
    if hat == 'hood':
        g.row(-3, 3, h + 6, hc); g.row(-2, 2, h + 7, lt(hc)); g.row(-3, 3, h + 5, hc)
        if d == 's':
            g.rect(-4, -3, h, h + 5, hc); g.rect(3, 4, h, h + 5, hc); g.row(-2, 2, h + 4, hair)
        elif d == 'n':
            g.rect(-4, 4, h, h + 5, hc); g.row(-3, 3, h + 6, hc)
        else:
            g.rect(-4, 0, h, h + 5, hc); g.row(1, 2, h + 4, hair)
    if hat == 'scarfhead':
        g.rect(-3, 3, h + 5, h + 6, hc); g.row(-2, 2, h + 7, lt(hc))
        if d == 'n':
            g.rect(-3, 3, h, h + 5, hc)
        elif d == 's':
            g.rect(-3, -3, h, h + 5, hc); g.rect(3, 3, h, h + 5, hc); g.row(-1, 1, h - 1, hc)
        else:
            g.rect(-3, -1, h, h + 5, hc)
    if hat == 'mask':        # welding mask pushed up over a bandana
        g.rect(-3, 3, h + 5, h + 6, hc)
        if d == 'n':
            g.rect(-3, 3, h + 4, h + 6, hc); g.px(-1, h + 3, hc); g.px(1, h + 2, dk(hc)); g.row(-3, 3, h + 7, ('ink', 4)); g.row(-2, 2, h + 8, ('ink', 5))
        elif d == 's':
            g.rect(-3, 3, h + 7, h + 9, ('ink', 4), gloss=.5); g.row(-2, 2, h + 10, ('ink', 5), gloss=.5); g.row(-2, 2, h + 8, ('teal', 4), gloss=.8); g.px(-1, h + 8, ('teal', 6), gloss=.8)
        else:
            g.rect(-1, 5, h + 7, h + 9, ('ink', 4), gloss=.5); g.row(0, 4, h + 10, ('ink', 5), gloss=.5); g.rect(4, 5, h + 7, h + 8, ('teal', 4), gloss=.8); g.px(-4, h + 4, hc); g.px(-5, h + 3, dk(hc))
    if 'headlamp' in ex:
        g.row(-3, 3, h + 5, ('ink', 3))
        if d != 'n':
            x = 0 if d == 's' else 3
            g.rect(x, x + (0 if d == 's' else 1), h + 5, h + 6, ('gold', 6), glow=(255, 236, 170)); g.px(x - 1 if d == 's' else x - 1, h + 5, ('ink', 4)); g.px(x + 1, h + 5, ('ink', 4)) if d == 's' else None
    if 'flower' in ex:
        x = 3 if d == 's' else (-3 if d == 'n' else -1)
        g.px(x, h + 5, ('pink', 5)); g.px(x, h + 6, ('pink', 4)); g.px(x - 1, h + 5, ('gold', 5))

    # scarf
    if 'scarf' in ex:
        sc = o.get('scarfc', ('red', 3))
        g.row(-3, 3 if d != 'e' else 2, h - 1, sc); g.row(-2, 2, h, sc) if d != 's' else g.row(-3, 3, h, sc)
        if d == 's':
            g.rect(1, 2, h - 4, h - 1, dk(sc)); g.row(1, 2, h - 3, lt(sc))
        elif d == 'e':
            g.px(-4, h - 1, sc); g.px(-5, h - 1 - (1 if step else 0), sc); g.px(-4, h - 2, dk(sc))
        else:
            g.rect(-2, -1, h - 4, h - 1, dk(sc))

    # things in the hand
    hx = (x1 + 1) if d == 's' else (x0 - 1 if d == 'n' else 2)
    if pose == 'cower':
        if d == 'e':
            g.rect(-3, 0, h + 5, h + 6, sleeve); g.px(1, h + 6, hand)
        else:
            g.rect(-4, -3, h + 3, h + 6, sleeve); g.rect(3, 4, h + 3, h + 6, sleeve); g.row(-2, -1, h + 6, hand); g.row(1, 2, h + 6, hand)
        return g.sprite()
    if pose in ('aim', 'hit'):
        gun = pose == 'aim'
        if d == 's':
            g.rect(-1, 1, t - 4, t - 3, hand)
            if gun:
                g.rect(0, 0, t - 6, t - 4, ('ink', 6), gloss=.7); g.px(0, t - 6, ('ink', 8), gloss=.7)
            else:
                g.rect(-1, 1, t - 6, t - 4, hand)
        elif d == 'e':
            if gun:
                g.row(6, 9, t - 1, ('ink', 6), gloss=.7); g.px(6, t - 2, ('ink', 4)); g.px(9, t - 1, ('ink', 8), gloss=.7)
            else:
                g.rect(5, 6, t - 2, t - 1, hand)
        elif gun:
            g.px(3, t, ('ink', 6), gloss=.7); g.px(3, t + 1, ('ink', 7), gloss=.7)
        ex = tuple(q for q in ex if q != 'torch')
    if 'torch' in ex:
        if d == 's':
            g.px(hx, b + 1, INK); g.px(hx, b, ('ice', 6), glow=(220, 245, 255)); g.px(hx, b - 1, ('ice', 6), glow=(190, 225, 240))
        elif d == 'e':
            g.row(1, 2, b + 2, dk(sleeve)); g.px(3, b + 2, hand); g.px(4, b + 2, INK); g.px(5, b + 2, ('ice', 6), glow=(220, 245, 255)); g.px(5, b + 1, ('ice', 6), glow=(190, 225, 240))
    if 'bag' in ex:
        bg = o.get('bagc', ('wood', 3)); x = hx if d != 'e' else 0
        g.rect(x - (1 if d == 'n' else 0), x + (1 if d != 'n' else 0), b - 2, b - 1, bg); g.px(x, b, dk(bg))
    if 'case' in ex:
        x = hx if d != 'e' else -1
        g.rect(x if d == 's' else x - 2 if d == 'n' else x, x + 2 if d != 'n' else x, b - 3, b - 1, ('wood', 2)); g.px(x + (1 if d != 'n' else -1), b - 2, ('gold', 4))
    if 'flask' in ex and d != 'n':
        g.px(hx, b + 1, ('gold', 5)); g.px(hx, b + 2, ('gold', 5))
    if 'spanner' in ex:
        x = hx if d != 'e' else 1
        g.rect(x, x, b - 2, b, ('ink', 7), gloss=.5); g.px(x, b - 3, ('ink', 8), gloss=.5)
    if 'stick' in ex:
        x = hx + (1 if d == 's' else -1 if d == 'n' else 2)
        g.rect(x, x, 0, b, ('wood', 4))
    if 'board' in ex:
        x = hx if d != 'e' else -2
        col = o.get('boardc', ('cyan', 4))
        if d == 'e':
            g.row(-7, 6, b + 1, col); g.row(-6, 5, b + 2, lt(col)); g.row(-3, 2, b + 1, ('ink', 8))
        else:
            g.rect(x, x + (1 if d == 's' else 0), 2, h + 3, col); g.px(x, h + 4, lt(col)); g.rect(x, x, 5, 8, ('ink', 8))
    if 'skis' in ex:
        x = hx + 1 if d == 's' else hx - 1 if d == 'n' else -3
        g.rect(x, x, 1, h + 6, ('red', 4)); g.px(x + (1 if d != 'n' else -1), h + 7, ('red', 4)); g.px(x, h, ('ink', 8)); g.px(x, 5, ('ink', 8))
    if 'umbrella' in ex:
        uc = o.get('umbc', ('red', 3))
        x = 1 if d == 's' else -1 if d == 'n' else 1
        y = h + 8
        for i, hw in enumerate((6, 6, 5, 3)):
            g.row(x - hw, x + hw, y + i, uc if i else dk(uc))
        for q in (-3, 3):
            g.px(x + q, y + 1, dk(uc)); g.px(x + q, y + 2, dk(uc))
        g.row(x - 2, x + 1, y + 3, lt(uc)); g.px(x, y + 4, ('ink', 6))
        for q in (-6, -2, 2, 6):
            g.px(x + q, y - 1, dk(uc))
        if d != 'n':
            g.rect(x + 3 if d == 's' else x + 3, x + 3, b + 2, y - 1, ('ink', 6))
    if 'cane' in ex and d != 'n':
        g.rect(hx + 1, hx + 1, 0, b, ('ink', 2)); g.px(hx + 1, b + 1, ('gold', 4))
    if 'tank' in ex:
        if d == 'n':
            g.rect(-1, 1, b, t - 1, ('gold', 3), gloss=.4); g.row(-1, 1, t, ('ink', 5))
        elif d == 'e':
            g.rect(-5, -4, b, t - 1, ('gold', 3), gloss=.4); g.px(-4, t, ('ink', 5))
    return g.sprite()


def who(**k):
    return k


SK = [('skin', 5), ('skin', 4), ('skin', 3), ('skin', 2), ('skin', 6), ('skin', 5)]

PEOPLE = {
    # Old Town: coats, scarves, umbrellas
    'old_0': who(kind='long', top=('rust', 3), legs=('ink', 3), hair=('wood', 2), extra=('umbrella',), umbc=('red', 3)),
    'old_1': who(kind='long', top=('purple', 3), style='bun', hair=('stone', 5), extra=('scarf', 'bag'), scarfc=('gold', 3), skin=('skin', 5)),
    'old_2': who(kind='long', top=('stone', 3), hat='cap', hatc=('wood', 3), extra=('scarf',), scarfc=('teal', 4), skin=('skin', 4), hair=('ink', 2)),
    'old_3': who(kind='dress', top=('teal', 3), style='long', hair=('rust', 3), extra=('umbrella',), umbc=('gold', 3), legs=('ink', 3)),
    'old_4': who(kind='jacket', top=('brick', 3), legs=('navy', 2), style='curly', hair=('ink', 2), skin=('skin', 3), extra=('bag',), bagc=('sand', 4)),
    'old_5': who(kind='jacket', top=('gold', 3), legs=('navy', 3), tall=-1, hat='beanie', hatc=('red', 3), hair=('gold', 2), extra=('scarf',), scarfc=('ink', 8)),
    # The Docks: oilskins, jumpers, hard hats
    'docks_0': who(kind='rain', top=('gold', 3), hat='hood', hatc=('gold', 3), legs=('teal', 2), shoes=('teal', 3)),
    'docks_1': who(kind='jacket', top=('navy', 3), hat='beanie', hatc=('teal', 3), extra=('beard', 'closed'), hair=('stone', 4), wide=1, legs=('ink', 3)),
    'docks_2': who(kind='dungaree', top=('ink', 7), legs=('teal', 3), extra=('stripes', 'sleeves'), hair=('rust', 3), style='pony', skin=('skin', 5)),
    'docks_3': who(kind='jacket', top=('rust', 4), hat='helmet', hatc=('gold', 3), extra=('hivis', 'closed'), skin=('skin', 3), hair=('ink', 1), legs=('navy', 2)),
    'docks_4': who(kind='shirt', top=('ink', 7), legs=('navy', 2), extra=('stripes', 'tache', 'sleeves'), hat='cap', hatc=('navy', 2), hair=('wood', 1), wide=1, skin=('skin', 4)),
    'docks_5': who(kind='rain', top=('teal', 4), style='bob', hair=('ink', 2), legs=('ink', 3), shoes=('gold', 3), extra=('bag',), bagc=('rust', 3), skin=('skin', 2)),
    # Frosthill: skiers, bobble hats
    'frost_0': who(kind='jacket', top=('red', 4), hat='beanie', hatc=('navy', 3), pom=('ink', 9), extra=('skis', 'closed'), legs=('navy', 3), glove=('ink', 2)),
    'frost_1': who(kind='jacket', top=('cyan', 4), hat='beanie', hatc=('pink', 4), pom=('ink', 9), style='long', hair=('gold', 3), extra=('scarf', 'closed'), scarfc=('pink', 4), legs=('ink', 7), glove=('pink', 3)),
    'frost_2': who(kind='long', top=('wood', 3), hat='fur', hatc=('stone', 3), extra=('beard',), hair=('wood', 2), glove=('red', 3), wide=1),
    'frost_3': who(kind='jacket', top=('gold', 3), hat='helmet', hatc=('ink', 8), extra=('goggles', 'closed'), gogglec=('pink', 4), legs=('ink', 3), skin=('skin', 3), glove=('ink', 2)),
    'frost_4': who(kind='long', top=('purple', 4), hat='scarfhead', hatc=('red', 3), style='bun', hair=('stone', 5), extra=('stick',), glove=('ink', 8)),
    'frost_5': who(kind='jacket', top=('leaf', 4), tall=-1, hat='beanie', hatc=('red', 4), pom=('ink', 9), extra=('scarf', 'closed'), scarfc=('ink', 8), legs=('red', 2), glove=('gold', 3)),
    # The Foundry: helmets, soot, leather
    'foundry_0': who(kind='boiler', top=('navy', 3), legs=('navy', 3), hat='helmet', hatc=('gold', 3), extra=('lamp',), wide=1, skin=('skin', 4)),
    'foundry_1': who(kind='jacket', top=('rust', 3), legs=('ink', 3), hat='helmet', hatc=('ink', 8), extra=('lamp', 'closed'), glove=('sand', 3), skin=('skin', 5), hair=('rust', 3), style='pony'),
    'foundry_2': who(kind='dungaree', top=('red', 3), legs=('ink', 4), hat='cap', hatc=('ink', 3), extra=('beard', 'sleeves'), hair=('ink', 2), wide=1, skin=('skin', 3)),
    'foundry_3': who(kind='boiler', top=('rust', 4), legs=('rust', 4), hat='helmet', hatc=('red', 4), extra=('hivis',), skin=('skin', 2)),
    'foundry_4': who(kind='shirt', top=('ink', 7), legs=('ink', 3), hat='bandana', hatc=('navy', 4), extra=('apron', 'spanner'), glove=('wood', 3), skin=('skin', 4), hair=('ink', 1)),
    'foundry_5': who(kind='jacket', top=('concrete', 3), legs=('navy', 2), hat='cap', hatc=('wood', 2), extra=('tache', 'scarf', 'flask'), scarfc=('red', 3), hair=('stone', 4)),
    # Neon Strip: the casino crowd
    'neon_0': who(kind='suit', top=('ink', 2), legs=('ink', 2), tie=('pink', 4), hair=('ink', 1), extra=('shades',), skin=('skin', 4)),
    'neon_1': who(kind='gown', top=('red', 4), style='long', hair=('gold', 3), shoes=('red', 3), sleeve=('skin', 5)),
    'neon_2': who(kind='jacket', top=('purple', 4), legs=('ink', 2), style='mohawk', hair=('cyan', 4), shirt=('ink', 2), extra=('belt',), skin=('skin', 5)),
    'neon_3': who(kind='gown', top=('cyan', 4), style='curly', hair=('ink', 2), skin=('skin', 2), sleeve=('skin', 2), shoes=('gold', 4)),
    'neon_4': who(kind='suit', top=('pink', 4), legs=('pink', 4), tie=('ink', 2), hat='cowboy', hatc=('ink', 8), hair=('stone', 4), extra=('tache',), wide=1),
    'neon_5': who(kind='dress', top=('gold', 4), style='bob', hair=('pink', 3), skin=('skin', 6), legs=('ink', 2), shoes=('ink', 2)),
    # Sunset Beach
    'beach_0': who(kind='swim', legs=('red', 4), shoes=('skin', 4), skin=('skin', 4), hair=('gold', 3), extra=('board',), boardc=('coral', 4)),
    'beach_1': who(kind='swim', top=('cyan', 4), legs=('cyan', 4), shoes=('skin', 4), extra=('onepiece',), hat='sun', hatc=('sand', 4), band=('coral', 3), style='long', hair=('wood', 2)),
    'beach_2': who(kind='shorts', top=('coral', 4), legs=('sand', 5), shoes=('sand', 3), extra=('flowers', 'shades'), hair=('stone', 5), wide=1),
    'beach_3': who(kind='dress', top=('gold', 4), hat='sun', hatc=('ink', 8), band=('pink', 4), style='bob', hair=('ink', 2), skin=('skin', 2), shoes=('gold', 3), extra=('bag',), bagc=('cyan', 4)),
    'beach_4': who(kind='swim', top=('pink', 4), legs=('pink', 4), shoes=('skin', 3), skin=('skin', 3), extra=('bikini',), style='pony', hair=('ink', 2)),
    'beach_5': who(kind='shorts', top=('cyan', 5), legs=('navy', 3), shoes=('red', 3), tall=-1, hat='cap', hatc=('red', 4), hair=('rust', 4)),
    # Dustbowl
    'desert_0': who(kind='shirt', top=('red', 3), legs=('navy', 3), hat='cowboy', hatc=('wood', 3), extra=('sleeves', 'belt'), shoes=('wood', 2), hair=('wood', 2)),
    'desert_1': who(kind='jacket', top=('rust', 4), legs=('navy', 4), hat='cowboy', hatc=('sand', 4), style='long', hair=('gold', 2), shoes=('red', 3), extra=('scarf',), scarfc=('red', 4)),
    'desert_2': who(kind='long', top=('sand', 3), hat='cowboy', hatc=('ink', 2), extra=('beard',), hair=('stone', 5), shoes=('wood', 2)),
    'desert_3': who(kind='dungaree', top=('sand', 5), legs=('navy', 3), hat='cap', hatc=('leaf', 4), extra=('beard', 'sleeves'), hair=('stone', 6), wide=1, shoes=('wood', 2)),
    'desert_4': who(kind='dress', top=('coral', 4), extra=('apron',), style='bun', hair=('red', 3), shoes=('ink', 8), sleeve=('skin', 5)),
    'desert_5': who(kind='jacket', top=('ink', 2), legs=('ink', 3), hat='bandana', hatc=('red', 3), extra=('shades', 'tache'), hair=('ink', 1), skin=('skin', 4), wide=1),
    # The Gardens: gardeners and the party
    'garden_0': who(kind='dungaree', top=('gold', 4), legs=('leaf', 3), hat='sun', hatc=('sand', 4), band=('leaf', 3), extra=('sleeves',), shoes=('leaf', 2), style='bun', hair=('stone', 5), glove=('ink', 7)),
    'garden_1': who(kind='dungaree', top=('ink', 7), legs=('teal', 3), hat='cap', hatc=('leaf', 4), extra=('beard',), hair=('rust', 3), shoes=('wood', 2), skin=('skin', 3)),
    'garden_2': who(kind='suit', top=('ink', 2), legs=('ink', 2), tie=('ink', 1), hat='top', hatc=('ink', 2), extra=('cane', 'tache'), hair=('stone', 5)),
    'garden_3': who(kind='gown', top=('purple', 5), style='bun', hair=('ink', 2), sleeve=('ink', 8), glove=('ink', 8), skin=('skin', 3), extra=('flower',)),
    'garden_4': who(kind='gown', top=('leaf', 4), style='long', hair=('rust', 4), sleeve=('skin', 6), skin=('skin', 6), extra=('flower',)),
    'garden_5': who(kind='suit', top=('ink', 8), legs=('ink', 2), tie=('red', 3), hair=('wood', 1), skin=('skin', 2)),
    # Downtown: the office
    'downtown_0': who(kind='suit', top=('navy', 3), legs=('navy', 3), tie=('gold', 3), extra=('case',), hair=('wood', 2)),
    'downtown_1': who(kind='long', top=('sand', 4), style='bob', hair=('ink', 2), extra=('case', 'glasses'), glassc=('ink', 2), shoes=('red', 3), skin=('skin', 4)),
    'downtown_2': who(kind='suit', top=('concrete', 4), legs=('concrete', 3), tie=('red', 4), style='bald', hair=('stone', 4), extra=('glasses', 'case'), glassc=('ink', 2), wide=1),
    'downtown_3': who(kind='dress', top=('navy', 4), style='pony', hair=('wood', 3), legs=('ink', 2), shoes=('ink', 2), extra=('bag',), bagc=('red', 3), skin=('skin', 2)),
    'downtown_4': who(kind='jacket', top=('teal', 4), legs=('navy', 2), style='short', hair=('gold', 2), extra=('pack', 'closed'), hat='helmet', hatc=('cyan', 4)),
    'downtown_5': who(kind='suit', top=('purple', 3), legs=('purple', 3), tie=('cyan', 4), style='curly', hair=('ink', 1), skin=('skin', 3)),
    # working people
    'cop': who(kind='jacket', top=('navy', 3), legs=('navy', 2), hat='peaked', hatc=('navy', 3), extra=('badge', 'belt', 'closed'), hair=('wood', 1), shoes=('ink', 1)),
    'guard': who(kind='jacket', top=('ink', 8), legs=('ink', 7), hat='helmet', hatc=('ink', 8), extra=('torch', 'eye', 'closed', 'belt'), shoes=('ink', 2), glove=('ink', 2), hair=('ink', 2)),
    'worker': who(kind='boiler', top=('rust', 4), legs=('rust', 4), hat='helmet', hatc=('gold', 3), extra=('hivis', 'lamp'), skin=('skin', 4)),
    'diver': who(kind='jacket', top=('ink', 3), legs=('ink', 3), hat='hood', hatc=('ink', 3), hair=('ink', 3), extra=('tank', 'closed', 'hivis', 'divemask'), shoes=('gold', 3), glove=('ink', 2)),
    # the cast
    'moss': who(kind='boiler', top=('teal', 3), legs=('teal', 3), style='bun', hair=('stone', 5), extra=('goggles', 'spanner'), gogglec=('gold', 4), shoes=('wood', 2), shirt=('sand', 5)),
    'june': who(kind='jacket', top=('rust', 5), legs=('navy', 2), style='fringe', hair=('ink', 2), extra=('headlamp',), shoes=('ink', 3), shirt=('ink', 8)),
    'voss': who(kind='suit', top=('ink', 8), legs=('ink', 8), tall=2, hair=('stone', 6), tie=('cyan', 3), shirt=('ink', 9), shoes=('ink', 7), skin=('skin', 6)),
    'watch': who(kind='shirt', top=('navy', 4), legs=('ink', 2), hat='peaked', hatc=('navy', 3), extra=('badge', 'belt', 'torch', 'sleeves'), hair=('wood', 2), shoes=('ink', 1)),
    'heavy': who(kind='jacket', top=('ink', 3), legs=('ink', 2), hat='visor', hatc=('ink', 4), extra=('closed', 'belt', 'eye'), wide=1, tall=1, glove=('ink', 1), shoes=('ink', 1)),
    'warden': who(kind='shirt', top=('sand', 4), legs=('olive', 2), hat='peaked', hatc=('olive', 2), extra=('badge', 'belt', 'torch', 'sleeves'), hair=('ink', 2), shoes=('ink', 1)),
    # Ray, four ways
    'ray': who(kind='jacket', top=('red', 3), legs=('navy', 3), hair=('wood', 2), style='short', shirt=('ink', 8), extra=('beard',), beardc=('skin', 3), shoes=('ink', 2)),
    'ray_mask': who(kind='jacket', top=('red', 3), legs=('navy', 3), hat='bala', hatc=('ink', 2), glove=('ink', 2), shirt=('ink', 8), shoes=('ink', 1)),
    'ray_prison': who(kind='boiler', top=('coral', 4), legs=('coral', 3), hair=('wood', 2), shirt=('ink', 9), extra=('beard', 'number', 'sleeves'), beardc=('skin', 3), shoes=('ink', 7)),
    'ray_guard': who(kind='shirt', top=('sand', 4), legs=('olive', 2), hat='peaked', hatc=('olive', 2), extra=('badge', 'belt', 'sleeves', 'beard'), beardc=('skin', 3), hair=('wood', 2), shoes=('ink', 1)),
    'inmate_0': who(kind='boiler', top=('coral', 4), legs=('coral', 3), style='bald', hair=('ink', 2), shirt=('ink', 9), extra=('number', 'bigbeard', 'sleeves'), beardc=('ink', 2), wide=1, shoes=('ink', 7), skin=('skin', 4)),
    'inmate_1': who(kind='boiler', top=('coral', 4), legs=('coral', 3), style='curly', hair=('ink', 2), shirt=('ink', 9), extra=('number', 'sleeves'), shoes=('ink', 7), skin=('skin', 2)),
    'inmate_2': who(kind='boiler', top=('coral', 4), legs=('coral', 3), style='mohawk', hair=('leaf', 3), shirt=('ink', 9), extra=('number', 'sleeves'), shoes=('ink', 7)),
    'inmate_3': who(kind='boiler', top=('coral', 4), legs=('coral', 3), hat='beanie', hatc=('ink', 4), hair=('stone', 5), shirt=('ink', 9), extra=('number', 'glasses', 'sleeves'), tall=-1, shoes=('ink', 7), skin=('skin', 4)),
    'teller_0': who(kind='suit', top=('ink', 4), legs=('ink', 3), hair=('wood', 1), style='short', tie=('teal', 4), extra=('glasses',)),
    'teller_1': who(kind='jacket', top=('teal', 3), legs=('ink', 3), style='bun', hair=('rust', 3), shirt=('ink', 9), skin=('skin', 4)),
    'teller_2': who(kind='suit', top=('stone', 3), legs=('ink', 3), style='bald', hair=('stone', 5), tie=('red', 3), extra=('tache',), skin=('skin', 5)),
    'rook': who(kind='long', top=('ink', 3), legs=('ink', 2), style='crew', hair=('stone', 5), tall=1, wide=1, extra=('badge', 'belt'), shirt=('navy', 5), skin=('skin', 4)),
    'pearl': who(kind='rain', top=('gold', 4), hat='hood', hatc=('gold', 4), legs=('ink', 3), shoes=('teal', 3), hair=('stone', 6), style='fringe', skin=('skin', 3)),
    'otto': who(kind='long', top=('red', 3), hat='fur', hatc=('wood', 3), extra=('bigbeard',), hair=('stone', 6), beardc=('stone', 6), wide=1, legs=('wood', 2), glove=('wood', 2)),
    'ida': who(kind='jacket', top=('wood', 3), legs=('navy', 3), hat='mask', hatc=('red', 4), extra=('closed',), skin=('skin', 2), hair=('ink', 1), glove=('sand', 4), wide=0),
    'vivi': who(kind='jacket', top=('ink', 8), sleeve=('pink', 4), legs=('ink', 2), style='bob', hair=('pink', 4), shirt=('pink', 4), extra=('number',), shoes=('pink', 4), skin=('skin', 6)),
    'sol': who(kind='shorts', top=('cyan', 4), legs=('sand', 4), extra=('flowers', 'shades'), style='curly', hair=('gold', 2), shoes=('sand', 3), skin=('skin', 3)),
    'hank': who(kind='jacket', top=('navy', 4), legs=('ink', 3), hat='cap', hatc=('red', 3), extra=('tache',), hair=('wood', 2), beardc=('wood', 2), shirt=('ink', 8), shoes=('wood', 2), wide=1),
    'fern': who(kind='jacket', top=('ink', 8), legs=('wood', 3), extra=('glasses', 'scarf', 'closed'), glassc=('ink', 2), scarfc=('leaf', 4), hair=('ink', 2), style='curly', skin=('skin', 3), shoes=('wood', 2)),
    'nino': who(kind='shirt', top=('ink', 8), legs=('ink', 5), hat='baker', extra=('apron', 'tache', 'scarf', 'sleeves'), scarfc=('red', 3), hair=('ink', 1), wide=1, skin=('skin', 4)),
}


# ------------------------------------------------------------------ animals
def dog(d, f):
    g = Fig(); a, b, w = ('rust', 4), ('rust', 3), ('sand', 6)
    if d == 'e':
        up = 1 if f in (1, 3) else 0
        g.rect(-5, 3, 4 + up, 6 + up, a); g.row(-4, 2, 7 + up, lt(a)); g.row(-4, 1, 3 + up, w)
        legs = {0: ((-5, 0), (-3, 0), (1, 0), (3, 0)), 1: ((-6, 1), (-3, 0), (0, 0), (4, 1)), 2: ((-4, 0), (-4, 1), (2, 0), (2, 1)), 3: ((-3, 0), (-6, 0), (4, 0), (0, 1))}[f]
        for i, (x, y) in enumerate(legs):
            g.rect(x, x, y, 4 + up, a if i % 2 else b); g.px(x + 1, y, w)
        g.rect(3, 7, 7 + up, 11 + up, a); g.row(4, 6, 12 + up, lt(a)); g.rect(8, 9, 7 + up, 8 + up, w); g.px(9, 9 + up, INK); g.px(7, 10 + up, INK); g.rect(3, 4, 7 + up, 11 + up, ('wood', 2)); g.row(3, 5, 6 + up, ('cyan', 4))
        t = (0, 1, 2, 1)[f]
        g.px(-6, 7 + up, a); g.px(-7, 8 + up, a); g.px(-7 - (t == 1), 9 + up, a); g.px(-7 + (t == 2), 10 + up, w)
    else:
        g.rect(-2, 2, 3, 8, a); g.rect(-1, 1, 3, 6, w)
        g.rect(-2, -1, 1 if f else 0, 3, a); g.rect(1, 2, 0 if f else 1, 3, a)
        g.rect(-3, 3, 8, 12, a); g.row(-2, 2, 13, lt(a)); g.rect(-4, -4, 8, 11, ('wood', 2)); g.rect(4, 4, 8, 11, ('wood', 2)); g.rect(-1, 1, 7, 9, w); g.px(0, 9, INK); g.px(-2, 11, INK); g.px(2, 11, INK); g.row(-2, 2, 6, ('cyan', 4)); g.px(0, 7, ('coral', 3))
        g.px(4 if f else -4, 5, a); g.px(5 if f else -5, 6, w)
    return g.sprite()


def cat(f):
    g = Fig(); a, b = ('ink', 3), ('ink', 2)
    up = f % 2
    g.rect(-4, 2, 3 + up, 5 + up, a); g.row(-3, 1, 6 + up, lt(a))
    for i, (x, y) in enumerate({0: ((-4, 0), (-2, 0), (1, 0), (2, 0)), 1: ((-5, 0), (-2, 1), (0, 0), (3, 0)), 2: ((-3, 0), (-3, 1), (2, 0), (1, 1)), 3: ((-2, 0), (-5, 1), (3, 0), (0, 0))}[f]):
        g.rect(x, x, y, 3 + up, a if i % 2 else b); g.px(x, y, ('ink', 8))
    g.rect(2, 6, 5 + up, 8 + up, a); g.px(2, 9 + up, a); g.px(3, 9 + up, a); g.px(6, 9 + up, a); g.px(2, 10 + up, a); g.px(6, 10 + up, a)
    g.px(4, 7 + up, ('gold', 5), glow=(150, 120, 30)); g.px(6, 7 + up, ('gold', 5), glow=(150, 120, 30)); g.px(5, 5 + up, ('ink', 8)); g.px(6, 5 + up, ('ink', 8)); g.px(6, 6 + up, ('pink', 4))
    tx = (-5, -5, -6, -5)[f]
    g.rect(tx, tx, 5 + up, 10 + up, a); g.px(tx - 1, 11 + up, a); g.px(tx - 2, 11 + up, ('ink', 8))
    return g.sprite()


def gull(f):
    g = Fig(); w, s = ('ink', 9), ('ink', 7)
    g.rect(-2, 2, 6, 8, w); g.row(-4, -3, 7, s); g.px(-5, 7, INK); g.rect(3, 5, 7, 9, w); g.px(4, 9, INK); g.row(6, 7, 8, ('gold', 3))
    if f == 0:
        for i in range(6):
            g.rect(-2 - i // 2, 1 - i // 2, 9 + i, 9 + i, s if i < 4 else INK)
    else:
        for i in range(5):
            g.rect(-2 - i // 2, 1 - i // 2, 5 - i, 5 - i, s if i < 3 else INK)
    return g.sprite()


def sheep(f):
    g = Fig(); w, s, k = ('sand', 6), ('sand', 5), ('ink', 2)
    up = f % 2
    for x, y in {0: ((-4, 0), (-2, 0), (2, 0), (3, 0)), 1: ((-5, 0), (-2, 1), (1, 0), (4, 0)), 2: ((-3, 0), (-3, 1), (3, 0), (2, 1)), 3: ((-2, 0), (-5, 1), (4, 0), (1, 0))}[f]:
        g.rect(x, x, y, 3 + up, k)
    g.rect(-6, 4, 4 + up, 9 + up, w); g.row(-5, 3, 10 + up, w); g.row(-5, 3, 3 + up, s)
    for x, y in ((-7, 6), (-7, 8), (-3, 11), (0, 11), (2, 11), (5, 6)):
        g.px(x, y + up, w)
    for x, y in ((-4, 7), (-1, 8), (2, 6), (-2, 5), (-5, 5)):
        g.row(x, x + 1, y + up, s)
    g.rect(5, 8, 6 + up, 10 + up, k); g.px(4, 9 + up, k); g.rect(4, 6, 10 + up, 11 + up, w); g.px(7, 9 + up, ('ink', 9)); g.px(9, 7 + up, k); g.px(9, 8 + up, k)
    return g.sprite()


AIM = ('guard', 'watch', 'heavy', 'warden', 'cop', 'rook', 'ray', 'ray_mask', 'ray_prison', 'ray_guard')
COWER = ('teller_', 'frost_', 'old_', 'neon_', 'ray', 'inmate_')


def lying(s):
    """the same person on their back"""
    h, w = s.w, s.h
    o = Sprite(w, h, w // 2, h - 2)
    for k in ('color', 'gloss', 'glow', 'mains'):
        getattr(o, k)[...] = np.rot90(getattr(s, k), 1)
    n = np.rot90(s.normal, 1)
    o.normal[..., 0], o.normal[..., 1], o.normal[..., 2] = n[..., 1] * -.3, n[..., 0] * .6, .8
    o.z[...] = 4
    return trim(o)


def build():
    out = {}
    for name in PEOPLE:
        if name in AIM or name.startswith(('guard',)):
            for d in 'sne':
                for f in range(5):
                    out[f'{name}_aim_{d}{f}'] = person(d, f, **{**PEOPLE[name], 'pose': 'aim'})
                out[f'{name}_hit_{d}0'] = person(d, 1, **{**PEOPLE[name], 'pose': 'hit'})
            quiet = {**PEOPLE[name], 'extra': tuple(q for q in PEOPLE[name].get('extra', ()) if q != 'torch')}
            out[f'{name}_down_0'] = lying(person('s', 0, **quiet))
        if name.startswith(COWER):
            for d in 'se':
                out[f'{name}_cower_{d}0'] = person(d, 0, **{**PEOPLE[name], 'pose': 'cower'})
            if name not in AIM:
                out[f'{name}_down_0'] = lying(person('s', 0, **PEOPLE[name]))
    for name, spec in PEOPLE.items():
        for d in 'sne':
            for f in range(5):
                out[f'{name}_{d}{f}'] = person(d, f, **spec)
    for f in range(4):
        out[f'dog_e{f}'], out[f'cat_e{f}'], out[f'sheep_e{f}'] = dog('e', f), cat(f), sheep(f)
    for f in range(2):
        out[f'dog_s{f}'], out[f'gull_{f}'] = dog('s', f), gull(f)
    return out


if __name__ == '__main__':
    frames = build()
    save_atlas('people', frames, width=1024)
    print(len(frames), 'frames')

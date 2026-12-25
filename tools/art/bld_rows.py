"""The ordinary houses: the ones that stand wall to wall and make a street out of a block.

The landmarks have a drawing each (bld_old.py and so on). Everything between them is put
together here from the same parts, one line of a table per house, so that no two in a
district are alike. A line says how wide and deep the house is, how many floors it has,
what it is built of, what covers it and who has the ground floor.

  use  front  has its door on the street, stands in a row
       back   the rear of a house: small windows, pipes, galleries, looks into the yard
       side   stands along a side street, roof ridge north to south, stacked one behind the other
       lone   stands by itself with ground round it

buildings.py writes the size of each into src/content/houses.json.
"""
import numpy as np

from bld_kit import UP, block, brick, clap, corr, glass, h2, logs, panel, plain, plank, plaster, seam, slate, snow, split, st, straw, stripes, tar, tile
from bld_parts import *  # noqa: F401,F403
from bld_parts import UP_

SPECS = {}
MAT = dict(brick=brick, block=block, plaster=plaster, clap=clap, plank=plank, logs=logs, corr=corr, panel=panel, tile=tile, slate=slate,
           seam=seam, tar=tar, straw=straw, plain=plain, glass=glass)


def mat(m, seed=0):
    """'plaster sand5' -> material"""
    if not isinstance(m, str):
        return m
    if m == 'snow':
        return snow(5, seed)
    k, col = m.split(' ')
    if k == 'plain':
        return plain(col)
    return MAT[k](col, seed)


def tone(m):
    return m.split(' ')[1] if ' ' in m else 'ice5'


def pick(s, seed, *k):
    return s[int(h2(k[0] if k else 0, k[1] if len(k) > 1 else 0, seed) * len(s)) % len(s)]


# what can be seen in a window at this hour: most people are asleep
NIGHT = '..,.w.a,.c.d,.h.l,.p.t.b,f.k'


def letters(n, seed, j, lit=1.0):
    out = ''
    for i in range(n):
        c_ = pick(NIGHT, seed * 7 + 3, i * 5 + 1, j)
        if c_ not in '.,' and h2(i, j, seed + 40) > lit:
            c_ = '.'
        out += c_
    return out


# ------------------------------------------------------------------- facades
def shape(kind, w, ze, zt):
    """height of the top of a front wall, column by column"""
    x = np.abs(np.arange(w) + .5 - w / 2) / (w / 2)
    r = zt - ze
    if kind == 'tri':
        return ze + r * (1 - x)
    if kind == 'step':
        n = max(3, min(5, w // 16 + 1))
        return ze + r * np.floor((1 - x) * n + 1e-6) / (n - 1) * .999
    if kind == 'bell':
        return ze + r * np.where(x < .3, 1, np.where(x < .62, .42 + .58 * np.sqrt(np.maximum(0, 1 - ((x - .3) / .32) ** 2)), .42 * (1 - (x - .62) / .38) ** 1.6))
    if kind == 'neck':
        return ze + r * np.where(x < .46, 1 - (x / .46) * .18, np.maximum(0, .5 - .5 * np.sqrt(np.maximum(0, 1 - ((1 - x) / .54) ** 2))))
    if kind == 'arch':
        return ze + r * np.sqrt(np.maximum(0, 1 - x ** 2))
    if kind == 'false':
        return ze + r * np.where(x < .5, 1, np.where(x < .78, .55, .15))
    return np.full(w, float(zt))


def front(b, x, y, w, ze, zt, wall, kind, trim, foot=2):
    """a wall whose top edge is a silhouette, with a coping along it"""
    h = int(zt)
    f = b.face(x, y, w, 0, h)
    top = shape(kind, w, ze, zt)
    z = (h - np.arange(h) - .5)[:, None]
    m = z < top[None]
    f.fill(wall, mask=m)
    f.shade(0, h - foot, w, foot, -1)
    f.shade(0, 0, 1, h, -1)
    f.shade(w - 1, 0, 1, h, -1)
    if trim:
        c_ = m & ~(z < top[None] - 2.2)
        f.put(c_, 0, 0, trim, n=(0, .5, .8))
        f.put(m & (z < top[None] - 2.2) & ~(z < top[None] - 3.3), 0, 0, st(trim, -2))
    return f


def course(f, y, w, col, h=2):
    """a band of stone across the front"""
    f.r(0, y, w, h, col, n=(0, .8, .5))
    f.r(0, y + h, w, 1, st(col, -2))


def cornice(f, y, w, col, step=6):
    f.r(-1, y, w + 2, 2, st(col, 1), n=(0, .4, .9))
    f.r(-1, y + 2, w + 2, 2, col)
    f.r(0, y + 4, w, 1, st(col, -2))
    for i in range(2, w - 2, step):
        f.r(i, y + 4, 2, 2, col)


WIN = {'sash': (10, 13, 'cross', 0), 'tall': (9, 14, 'two', 0), 'arch': (10, 14, 'two', .6), 'wide': (17, 12, 'three', 0), 'small': (8, 9, 'cross', 0),
       'lat': (11, 11, 'lat', 0), 'slit': (6, 12, 'none', 0), 'loft': (20, 12, 'grid', 0), 'low': (14, 9, 'two', 0)}


def floor(f, S, j, y, w, x0=0):
    """one row of windows; j counts floors from the top"""
    ww, wh, mul, arch = WIN[S.get('win', 'sash')]
    n = S.get('n') or max(1, int((w - 4) // (ww + S.get('gap', 8))))
    while n > 1 and n * (ww + 3) > w - 2:
        n -= 1
    dx = w / n
    row = letters(n, S['seed'], j, S.get('lit', 1))
    if S.get('lift'):       # a bay with a hoist and doors on every floor, windows left and right
        row = ''.join(' ' if i == n // 2 else c_ for i, c_ in enumerate(row))
    shut, box = S.get('shut'), S.get('box')
    for i, c_ in enumerate(row):
        if c_ == ' ':
            continue
        x = round(x0 + dx * (i + .5) - ww / 2)
        win(f, x, y, ww, wh, c_, S.get('fr', 'sand5'), mul=mul, arch=arch, ramp=S.get('ramp', 'gold'), lintel=S.get('lintel'),
            shut=shut if shut and dx > ww * 2 - 3 else None, box=box if box and (i + j) % 2 == 0 else None)
    return n, dx


def homefloor(b, f, S, w, x0=0):
    """a front door, and windows where there is room"""
    y = f.h
    dw, dh = 12, min(19, S['g'] - 2)
    at = {'l': 4, 'm': (w - dw) // 2, 'r': w - dw - 4}[S.get('door', 'l')]
    dc = S.get('dcol', 'red3')
    if S.get('base'):
        f.fill(mat(S['base'], 3), x0, y - S['g'] + 2, w, S['g'] - 2)
        f.r(x0, y - S['g'] + 1, w, 1, st(tone(S['base']), 1), n=(0, .4, .9))
        f.shade(x0, y - 2, w, 2, -1)
    ww, wh, mul, arch = WIN[S.get('gwin', S.get('win', 'sash'))]
    wh = min(wh, S['g'] - 9)
    spans = [(2, at - 3), (at + dw + 3, w - 2)]
    k = 0
    for a, z in spans:
        n = int((z - a) // (ww + 4))
        for i in range(n):
            x = round(a + (z - a) / n * (i + .5) - ww / 2)
            win(f, x0 + x, y - S['g'] + 4, ww, wh, pick(NIGHT, S['seed'] + 9, x, 3), S.get('fr', 'sand5'), mul=mul, arch=arch, ramp=S.get('ramp', 'gold'),
                box=S.get('box') if k % 2 == 0 else None)
            k += 1
    door(f, x0 + at, dw, dh, dc, S.get('fr', 'sand5'), style=S.get('dstyle', 'panel'), s=pick('w.a.', S['seed'], 5), lamp=None)
    if S.get('lamp', S['seed'] % 3 == 0):
        walllamp(f, x0 + (at + dw + 4 if at < w / 2 else at - 4), y - dh + 3, S.get('ramp', 'gold'))


GOODS = {'books': ['red3', 'navy4', 'gold3', 'leaf3', 'brick4', 'sand5'], 'meat': ['red4', 'coral4', 'red3', 'pink5'], 'fruit': ['red4', 'gold4', 'leaf4', 'rust5'],
         'wine': ['leaf3', 'red2', 'purple3', 'gold3'], 'toys': ['pink4', 'cyan4', 'gold4', 'leaf5', 'red4'], 'hats': ['ink5', 'wood3', 'sand4', 'red2'],
         'bread': ['gold2', 'rust4', 'gold3', 'sand5'], 'glass': ['cyan4', 'cyan5', 'ice4', 'teal4'], 'tins': ['cyan3', 'red4', 'gold4', 'leaf4', 'sand5'],
         'flowers': ['pink4', 'red4', 'gold4', 'purple5', 'leaf4'], 'tools': ['rust4', 'ink6', 'red3', 'gold3'], 'fish': ['ice4', 'ice5', 'coral4', 'cyan4'], 'none': []}


def shopfloor(b, f, S, w, x0=0):
    """a lit window full of whatever is sold here, a sign over it, an awning if the owner could afford one"""
    y, g = f.h, S['g']
    fr = S.get('sfr', 'wood2')
    back = S.get('sback', 'gold4')
    sh = 9 if S.get('sign') else 2
    top = y - g - (sh - 2)
    f.r(x0, top, w, g + sh - 2, fr)
    dw = 11
    left = S.get('door', 'r') == 'l'
    dx = x0 + 3 if left else x0 + w - dw - 3
    sx, sw = (x0 + dw + 6, w - dw - 9) if left else (x0 + 3, w - dw - 9)
    X, Y, W, H = shopfront(f, sx, y - g + 2, sw, g - 2, fr, back, plinth=3)
    goods = GOODS[S.get('goods', 'books')]
    if goods:
        shelf(f, X, Y + H - 4, W, goods, S['seed'], tall=5)
        if H > 13:
            shelf(f, X, Y + H - 10, W, goods[::-1], S['seed'] + 5, tall=4)
    if S.get('guest', S['seed'] % 2 == 0) and W > 14:
        guest(f, X + W - 9 - (S['seed'] % 3) * 3, Y + H - 2, pick(['red3', 'navy4', 'leaf3', 'sand5', 'purple4'], S['seed'], 1), pick(['wood1', 'gold2', 'ink2', 'stone5'], S['seed'], 2))
    shopbars(f, X, Y, W, H, max(2, W // 14), fr)
    door(f, dx, dw, min(19, g - 1), S.get('dcol', st(fr, 1)), fr, style='glass', s='w')
    if S.get('sign'):
        glow = S.get('glow', 'gold4')
        f.r(x0, top, w, sh, S.get('sbg', st(fr, -1)))
        f.r(x0, top, w, 1, st(S.get('sbg', fr), 1), n=(0, .5, .8))
        f.ctext(x0 + w / 2, top + 1, S['sign'], S.get('scol', 'sand6'), glow, bold=len(S['sign']) * 7 < w - 6)
    if S.get('awn'):
        awning(f, x0 + 1, y - g + 1, w - 2, 8, S['awn'], 5, 3)


def gatefloor(b, f, S, w, x0=0):
    """a way through to the yard, with its doors open a crack"""
    y, g = f.h, S['g']
    if S.get('base'):
        f.fill(mat(S['base'], 3), x0, y - g + 2, w, g - 2)
    gw = 20
    x = x0 + (w - gw) // 2
    m = np.ones((g - 3, gw), bool)
    Y, X = np.mgrid[0:g - 3, 0:gw]
    m = (Y > 7) | (((X + .5 - gw / 2) / (gw / 2)) ** 2 + ((Y + .5 - 8) / 8) ** 2 <= 1)
    f.shade(x - 2, y - g + 1, gw + 4, g - 1, -1)
    f.put(m, x, y - g + 3, 'ink1')
    f.put(m & (X > 6) & (X < gw - 6) & (Y > 9), x, y - g + 3, 'ink2', 'gold0')
    for a in (0, gw - 5):
        f.put(m & (X >= a) & (X < a + 5), x, y - g + 3, 'wood2')
        f.put(m & (X == a + (0 if a else 4)), x, y - g + 3, 'wood4')
    if w > 46:
        for a in (x0 + 4, x0 + w - 14):
            win(f, a, y - g + 5, 10, 10, pick('.w.a', S['seed'], a), S.get('fr', 'sand5'))
    walllamp(f, x + gw // 2, y - g + 1)


def garagefloor(b, f, S, w, x0=0):
    """a roller door, half up if somebody is still working"""
    y, g = f.h, S['g']
    gw = min(w - 10, 34)
    x = x0 + 4
    f.shade(x - 2, y - g + 2, gw + 4, g - 2, -1)
    col = S.get('dcol', 'teal3')
    f.fill(corr(col, S['seed'], 4), x, y - g + 4, gw, g - 4)
    for q in range(y - g + 6, y - 1, 3):
        f.r(x, q, gw, 1, st(col, -1))
    if S.get('open'):
        f.r(x, y - 12, gw, 12, 'gold3', e=.8)
        f.r(x + 3, y - 7, gw - 8, 5, 'rust3', e=.8)
        f.r(x, y - 3, gw, 3, 'wood2', e=.8)
    if w - gw > 20:
        door(f, x + gw + 4, 11, min(18, g - 2), 'wood3', S.get('fr', 'stone4'), style='plank')
    if S.get('sign'):
        f.ctext(x0 + w / 2, y - g - 6, S['sign'], S.get('scol', 'sand6'), S.get('glow'), bold=True)


GROUND = {'home': homefloor, 'shop': shopfloor, 'gate': gatefloor, 'garage': garagefloor}


def dress(b, f, S, w, ze):
    """floors, bands, pipes and plants on a front that is already standing"""
    fl, g, fh = S['fl'], S['g'] + S['over'], S['fh']
    H = f.h
    if S.get('quoin'):
        for j in range(H - ze, H - 2, 5):
            q = 5 if (j // 5) % 2 else 3
            for x in (0, w - q):
                f.r(x, j, q, 4, S['quoin'], n=(0, 1, .1))
                f.r(x, j + 4, q, 1, st(S['quoin'], -1))
    for j in range(fl - 1):
        y = H - g - fh * (j + 1)
        floor(f, S, fl - 1 - j, y + (fh - WIN[S.get('win', 'sash')][1]) // 2 + 1, w)
        if S.get('band') and j == 0:
            course(f, H - g - 1, w, S['band'])
    if S.get('beams'):
        c_ = S['beams']
        y0, y1 = H - ze, H - g
        for x in np.linspace(0, w - 3, max(3, w // 16 + 1)).astype(int):
            f.r(int(x), y0, 3, y1 - y0, c_)
        for y in range(y0, y1 + 1, fh):
            f.r(0, min(y, y1 - 2), w, 2, c_)
    # a tower on the corner takes its share of the ground floor
    off = 2 * 12 if S.get('turret') else 0
    GROUND[S.get('ground', 'home')](b, f, S, w - off, off if S.get('turret') == 'l' else 0)
    if S.get('pipe'):
        x = 1 if S['pipe'] == 'l' else w - 4
        pipe(f, x, H - ze + 2, ze - 4, S.get('pcol', 'stone3'))
    if S.get('ivy'):
        ivy(f, 0 if S['ivy'] == 'l' else w - 12, H - ze + 6, 12, ze - 6, S['seed'], bloom=S.get('bloom'))
    if S.get('balc'):
        for j in range(fl - 1):
            y = H - g - fh * j - 3
            bw = min(26, w - 10)
            balcony(b, f, (w - bw) // 2, y - 1, bw, S.get('bcol', 'ink3'))
    if S.get('hang'):       # a sign on a bracket, over the pavement
        x = 3 if S.get('door', 'r') == 'r' else w - 12
        f.r(x, H - g - 15, 10, 1, 'ink2')
        f.r(x, H - g - 13, 10, 9, S['hang'], n=(0, 1, .1))
        f.frame(x, H - g - 13, 10, 9, 'gold3')


# --------------------------------------------------------------------- roofs
def clutter(b, S, z, w, d):
    """what people keep on a flat roof"""
    items = S.get('top', [])
    x = 6
    for i, it in enumerate(items):
        y = 6 + (i * 7) % max(1, d - 26)
        if it == 'tank':
            tank(b, w - 17, 18, z, 10, 13, 7)
        elif it == 'hut':
            hut(b, x, y, z, 16, 11, 13, mat(S['wall'], 2))
            x += 21
        elif it == 'sky':
            skylight(b, x, d - 20, z, 18, 10, 4, pick('w.', S['seed'], i), ramp=S.get('ramp', 'gold'))
            x += 22
        elif it == 'ac':
            ac(b, x, y + 4, z)
            x += 15
        elif it == 'vent':
            vent(b, x + 3, y + 8, z)
            x += 9
        elif it == 'wash':
            laundry(b, x, d - 12, z, min(34, w - 12), [('shirt', 'gold4'), ('sheet', 'ice5'), ('sock', 'red4')][:max(1, (w - 12) // 13)])
            x += 12
        elif it == 'dove':
            pigeons(b, x, d - 18, z)
            x += 25
        elif it == 'dish':
            dish(b, w - 10, d - 8, z)
        elif it == 'aerial':
            aerial(b, w - 9, 12, z)
        elif it == 'garden':
            for q in range(0, max(1, (w - 14) // 15)):
                planter(b, 6 + q * 15, d - 14, z, 13, 6, bloom=pick(['red4', 'pink4', 'gold4'], S['seed'], q))
        elif it == 'pool':
            t = b.level(6, d - 22, w - 12, 14, z)
            t.r(0, 0, w - 12, 14, 'sand6')
            t.r(2, 2, w - 16, 10, 'cyan3', 'cyan2', gloss=1)
            t.r(2, 2, w - 16, 2, 'cyan2', 'cyan1')
            for q in range(5, w - 20, 9):
                t.r(q, 6, 4, 1, 'cyan5', 'cyan4')
        elif it == 'shade':
            for q, c_ in ((13, 'red4'), (w - 14, 'gold4')):
                if q < w - 8:
                    t = b.level(q - 7, d - 21, 14, 12, z + 9)
                    t.ell(7, 6, 7, 6, c_)
                    t.ell(7, 6, 7, 6, 'sand6', hole=2)
                    t.r(6, 5, 2, 2, 'sand6')


def flues(b, S, zr, w, y=None):
    y = y if y is not None else b.D // 2 - 6
    for x in S.get('chim', []):
        chimney(b, x if x >= 0 else w + x - 8, y, max(0, zr - 12), 20, 8, 7, mat(S.get('cmat', 'brick brick3'), 2), pots=1 + (S['seed'] + abs(x)) % 2)


def house(b, S):
    """one house out of its line in the table"""
    w, D = b.W, b.D
    seed = S['seed']
    ze = S['ze']
    wall, roof = mat(S['wall'], seed), mat(S['roof'], seed + 1)
    rc = tone(S['roof'])
    kind = S['cover']
    trim = S.get('fr', 'sand5')
    ice = S['roof'] == 'snow'
    if kind == 'ew':
        zr = S['zr']
        f = b.wall(0, D, w, 0, ze, wall)
        dress(b, f, S, w, ze)
        r = b.gable_ew(0, 0, w, D, ze, zr, roof, over=3, side=S.get('eaves', 0), ns=S.get('ns', 1.0), cap=st(rc, 1), eave=S.get('gutter', trim))
        b.under(0, D, w, ze - 1)
        for i, x in enumerate(S.get('dorm', [])):
            y = int(D * .5 + (D * .5) * .62)
            z0 = int(r.zat(np.array([[x + .5]]), np.array([[y + .5]]))[0, 0]) - 1
            q = b.dormer(r, x, y, 15, z0, 9, 6, wall, roof, barge=trim)
            win(q, 3, 5, 9, 9, pick('w.a.p.', seed, i), trim, mul='two', sill=False)
        for x in S.get('panes', []):
            slope(b, r, x, int(D * .72), pick(['gold3', None, 'gold2'], seed, x))
        flues(b, S, zr, w)
        if ice:
            drip(b.face(-S.get('eaves', 0), D + 3, w + 2 * S.get('eaves', 0), ze - 6, 10), 0, 3, w + 2 * S.get('eaves', 0), seed)
        b.top_ = max(D + ze, D - D * .5 * S.get('ns', 1.0) + zr)
    elif kind == 'ns':
        zr = S['zr']
        s_ = S.get('eaves', 1)
        f = b.gable_wall(0, D, w, 0, ze, zr, wall)
        S2 = dict(S)
        dress(b, f, S2, w, ze)
        n = WIN['small']
        if zr - ze > 14:
            win(f, w // 2 - 5, zr - ze - 6, 10, 10, pick('w.a,.', seed, 2), trim, mul='two', arch=S.get('garch', 0))
        r = b.gable_ns(0, 0, w, D, ze, zr, roof, over=3, side=s_, cap=st(rc, 1), barge=S.get('barge', trim))
        for y in S.get('panes', []):
            side = 1 if (y + seed) % 2 else -1
            nslope(b, r, w / 2 + side * w * .27, y, side, pick(['gold3', None, 'gold2'], seed, y))
        flues(b, S, zr - 6, w, S.get('chy', 10))
        b.top_ = D + zr
    elif kind in ('step', 'bell', 'neck', 'arch', 'false', 'tri'):
        # the front is taller than the roof behind it
        zt = S['zr']
        if S.get('behind') == 'flat':
            b.box(0, 0, w, D, 0, ze, wall, roof, par=2, cop=trim)
        else:
            b.wall(0, D - 2, w, 0, ze, wall)
            r = b.gable_ns(0, 0, w, D - 2, ze - 2, zt - 5, roof, over=0, side=0, cap=st(rc, 1))
        f = front(b, 0, D, w, ze, zt, wall, kind, trim)
        dress(b, f, S, w, ze)
        if zt - ze > 13:
            if not S.get('blind'):
                win(f, w // 2 - 5, max(4, zt - ze - 9), 10, 11, pick('w.a,.', seed, 2), trim, mul='two', arch=.6)
        flues(b, S, zt - 8, w, S.get('chy', 8))
        b.top_ = D + zt - 5
    elif kind == 'hip':
        zr = S['zr']
        f = b.wall(0, D, w, 0, ze, wall)
        dress(b, f, S, w, ze)
        b.hip(0, 0, w, D, ze, zr, roof, over=2, cap=st(rc, 1))
        b.under(0, D, w, ze - 1, 2)
        flues(b, S, zr, w, D // 2 - 8)
        b.top_ = max(D + ze + 2, D / 2 + zr)
    elif kind == 'flat':
        f, dk = b.box(0, 0, w, D, 0, ze, wall, roof, par=3, cop=trim)
        dress(b, f, S, w, ze)
        if S.get('corn'):
            cornice(f, 0, w, S['corn'])
        clutter(b, S, ze - 3, w, D)
        b.top_ = D + ze
    elif kind == 'saw':
        f = b.wall(0, D, w, 0, ze, wall)
        dress(b, f, S, w, ze)
        b.saw(0, 0, w, D, ze, S['zr'], max(1, D // 24), roof, ramp=S.get('ramp', 'gold'))
        b.top_ = D + S['zr']
    if S.get('turret'):
        turret(b, S, wall, trim)
    if S.get('lift'):
        hoist(b, f, S, w, ze)
    return f


def slope(b, r, x, y, s):
    """a window lying in a roof that falls to the south"""
    z = float(r.zat(np.array([[x + .5]]), np.array([[y + .5]]))[0, 0])
    f = b.level(x, y, 10, 11, int(z))
    n = b.n[b.Y + y - int(z) + 3, b.X + x + 5].copy()
    f.r(0, 0, 10, 11, 'ink4', n=n)
    f.r(1, 1, 8, 9, 'navy2', s, n=n, gloss=.8)
    f.r(1, 1, 8, 3, 'navy3', st(s, -1) if s else None, n=n, gloss=.8)


def nslope(b, r, x, y, side, s):
    """the same in a roof that falls to the east or west"""
    x = int(x) - 4
    z = float(r.zat(np.array([[x + 4.5]]), np.array([[y + .5]]))[0, 0])
    f = b.level(x, y, 8, 11, int(z))
    n = b.n[b.Y + y - int(z) + 3, b.X + x + 4].copy()
    f.r(0, 0, 8, 11, 'ink4', n=n)
    f.r(1, 1, 6, 9, 'navy2', s, n=n, gloss=.8)


def turret(b, S, wall, trim):
    """a round tower on the street corner"""
    R = 12
    H = S['ze'] + 8
    cx = R + 1 if S['turret'] == 'l' else b.W - R - 1
    cy = b.D - R + 2
    b.cyl(cx, cy, R, 0, H, wall)
    c_ = b.face(cx - R, cy + R, 2 * R, 0, H)
    for j in range(S['fl']):
        y = H - S['g'] - S['fh'] * j + (3 if j == 0 else 2)
        win(c_, 7, y, 11, 12, pick('w.ap.', S['seed'], j, 7), trim, mul='two', arch=.6 if j else 0)
    rc = mat(S.get('hat', S['roof']), 3)
    if S.get('onion'):
        b.dome(cx, cy, R + 2, H, 14, rc)
        b.cone(cx, cy, 4, H + 11, 13, rc)
        top = H + 24
    else:
        b.cone(cx, cy, R + 3, H, 24, rc)
        top = H + 23
    g = b.face(cx - 1, cy, 3, top, 8)
    g.r(1, 0, 1, 8, 'gold3')
    g.r(0, 3, 3, 3, 'gold4', gloss=.5)


def hoist(b, f, S, w, ze):
    """loading doors one over the other and a beam to haul things up by"""
    H = f.h
    x = w // 2 - 8
    for j in range(1, S['fl']):
        y = H - S['g'] - S['fh'] * j + 2
        f.r(x - 1, y - 1, 18, S['fh'] - 2, 'wood1')
        f.fill(plank(S.get('dcol', 'teal3'), j, 4), x, y, 16, S['fh'] - 4)
        f.r(x + 7, y, 2, S['fh'] - 4, 'wood1')
        f.r(x, y + S['fh'] - 4, 16, 2, 'stone4', n=UP_)
    y = max(1, H - ze - 3)
    f.r(x + 6, y - 2, 4, 3, 'wood3', n=UP_)
    f.r(x + 7, y + 1, 1, 7, 'sand4')
    f.r(x + 6, y + 8, 3, 3, 'rust3')


# ---------------------------------------------------------------- the register
def add(reg, use, w, d, fl, wall, cover, roof, tags=(), **k):
    """one more house"""
    n = sum(1 for s in SPECS.values() if s['reg'] == reg) + 1
    S = dict(reg=reg, use=use, w=w, d=d, fl=fl, wall=wall, cover=cover, roof=roof, seed=n * 3 + len(reg) * 11, tags=list(tags), **k)
    S.setdefault('g', 21)
    S.setdefault('fh', 17)
    # the sign over a shop stands between it and the floor above
    S['over'] = 7 if S.get('sign') and S.get('ground') in ('shop', 'garage') else 0
    S['ze'] = S.get('ze') or S['g'] + S['over'] + (fl - 1) * S['fh'] + S.get('attic', 3)
    pitch = S.pop('pitch', None)
    if cover == 'ew':
        S['zr'] = S['ze'] + (pitch or 18)
    elif cover in ('ns', 'step', 'bell', 'neck', 'arch', 'tri', 'false'):
        S['zr'] = S['ze'] + (pitch or 20)
    elif cover == 'hip':
        S['zr'] = S['ze'] + (pitch or 16)
    elif cover == 'saw':
        S['zr'] = S['ze'] + (pitch or 12)
    else:
        S['zr'] = S['ze']
    name = f'{reg}_r{n:02d}'
    S['name'] = name
    if S.get('turret'):         # the tower has to stand on the corner it was drawn for
        S['tags'].append({'l': 'left', 'r': 'right'}[S['turret']])
    S['h'] = int(S['zr'])
    SPECS[name] = S
    return S


REG = {}


def register():
    """name -> (drawing, variants), the way the other modules do it"""
    import rows_a  # noqa: F401
    import rows_b  # noqa: F401
    from rows_c import EXTRA
    for name, S in SPECS.items():
        REG[name] = ((lambda b, v, S=S: EXTRA.get(S.get('fn'), house)(b, S)), 1)
    return REG


def entries():
    """the size of each house. buildings.py adds t, how far its roof reaches up the screen, and writes src/content/houses.json"""
    return {name: {'region': S['reg'], 'w': S['w'], 'd': S['d'], 'h': S['h'], 'use': S['use'], 'tags': S['tags'], 'wall': S['wall'], 'roof': S['roof'],
                   'door': {'l': .6, 'm': S['w'] / 2, 'r': S['w'] - .6}[S.get('door', 'r' if S.get('ground') == 'shop' else 'l')]} for name, S in SPECS.items()}

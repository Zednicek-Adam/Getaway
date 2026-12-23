"""Windows, doors, awnings, signs, people behind glass and things on roofs."""
import numpy as np

from bld_kit import C, P, RGB, Face, RID, st, split, tw, h2, plain, brick, block, corr, plank, tar, seam, stripes, snow

# ------------------------------------------------------------------- windows
# One letter per window says what is going on behind it. Facades are written as
# rows of letters, by hand, so that no two look stamped.
#   w warm   a amber, further inside   d dim   c curtains   h half-drawn curtain
#   p person   q two people   t television   b blinds   l table lamp   k cat
#   f plant   s stairs   . dark   , dark with curtains


def mulmask(w, h, mul):
    m = np.zeros((h, w), bool)
    if mul in ('cross', 'sash', 'grid') and h > 5:
        m[h // 2 - (h % 2 == 0), :] = True
    if mul in ('cross', 'two') and w > 4:
        m[:, w // 2 - (0 if w % 2 else 1)] = True
        if w % 2 == 0 and w > 9:
            m[:, w // 2] = True
    if mul == 'three':
        m[:, w // 3] = m[:, w - 1 - w // 3] = True
    if mul == 'grid':
        for i in range(1, max(2, w // 6 + 1)):
            m[:, i * w // (w // 6 + 1)] = True
    if mul == 'lat':
        Y, X = np.mgrid[0:h, 0:w]
        m |= ((X + Y) % 5 == 0) | ((X - Y) % 5 == 0)
    if mul == 'rail' and h > 6:
        m[h // 3, :] = True
    return m


HEAD = ['.##.', '####', '####', '.##.']


def person_mask(w, h, x, big=False):
    m = np.zeros((h, w), bool)
    for r, row in enumerate(HEAD):
        for c_, ch in enumerate(row):
            yy, xx = h - 9 + r, x - 2 + c_
            if ch == '#' and 0 <= yy < h and 0 <= xx < w:
                m[yy, xx] = True
    y0 = h - 5
    m[max(0, y0):, max(0, x - 3):x + 3] = True
    m[max(0, y0 + 1):, max(0, x - 4):x + 4] = True
    return m


def panes(f, x, y, w, h, s='w', ramp='gold', glass='navy1', mask=None, own=False, hi=4):
    """glass plus whatever can be seen in it"""
    M = np.ones((h, w), bool) if mask is None else mask
    f.put(M, x, y, glass, gloss=.8)
    gk, gi = split(glass)
    # one slanted reflection
    Y, X = np.mgrid[0:h, 0:w]
    d = X + Y
    refl = ((d >= w * .55) & (d < w * .55 + max(2, w // 4)) & (Y < h * .8)) & M
    f.put(refl, x, y, f'{gk}{gi + 1}', gloss=.8)
    if s in ',ch':
        cw = max(2, w // 4)
        q = ((X < cw) | ((X >= w - cw) & (s != 'h'))) & M
        f.put(q, x, y, f'{gk}{gi + 2}', gloss=.2)
    if s in '.,':
        return
    a, b, dk, vd = (f'{ramp}{hi}', f'{ramp}{hi - 1}', f'{ramp}{hi - 2}', f'{ramp}{max(0, hi - 3)}')

    def g(m, col):
        f.put(m & M, x, y, None, col, own=own)
    if s == 't':
        g(M, 'navy2')
        g((Y > h * .35) & (X > w * .2), 'navy4')
        g((Y > h * .5) & (Y < h * .85) & (X > w * .3) & (X < w * .8), 'cyan5')
        return
    if s == 'd':
        g(M, vd)
        g((Y < h * .45) & (X > w * .3), dk)
        return
    if s == 'a':
        g(M, b)
        g(Y >= h * .66, dk)
        g((Y < 2) | (X < 1), dk)
        return
    if s == 'b':
        g(M, a)
        g(Y % 3 == 2, dk)
        g((Y % 3 != 2) & (Y > h * .6), b)
        return
    if s == 'l':
        g(M, dk)
        cx = w // 3
        g((abs(X - cx) <= w * .34) & (Y > h * .25) & (Y < h * .85), b)
        g((abs(X - cx) <= 2) & (Y >= h // 2 - 1) & (Y <= h // 2 + 1), f'{ramp}{hi + 1}')
        g((X == cx) & (Y > h // 2 + 1), vd)
        return
    g(M, a)
    g(Y >= h * .7, b)
    lw = max(2, w // 4)
    lx = (w - lw) // 2
    g((X >= lx) & (X < lx + lw) & (Y >= 1) & (Y < 3), f'{ramp}{hi + 1}')
    if s in 'ch':
        cw = max(2, w // 4)
        cur = {'gold': 'coral', 'coral': 'gold', 'cyan': 'navy', 'pink': 'purple'}.get(ramp, ramp)
        q = (X < cw) | ((X >= w - cw) & (s == 'c'))
        g(q, f'{cur}3' if cur != ramp else dk)
        g(q & (Y >= h * .7), f'{cur}2' if cur != ramp else vd)
    elif s == 'p':
        g(person_mask(w, h, int(w * .6)), 'gold0' if ramp == 'gold' else vd)
    elif s == 'q':
        g(person_mask(w, h, int(w * .25)), 'gold0')
        g(np.vstack([np.zeros((1, w), bool), person_mask(w, h - 1, int(w * .75))]), 'brick1')
    elif s == 'k':
        cat = ['#.#..', '###..', '###.#', '.####', '.###.'] if w < 9 else ['#..#....', '####....', '####...#', '.#####.#', '.######.', '.######.']
        m = np.zeros((h, w), bool)
        ch, cw = len(cat), max(len(r) for r in cat)
        for r, row in enumerate(cat):
            for c_, t in enumerate(row):
                if t == '#' and h - ch + r >= 0 and 1 + c_ < w:
                    m[h - ch + r, 1 + c_] = True
        g(m, 'gold0')
    elif s == 'f':
        m = (abs(X - w * .6) < 1.2) & (Y > h * .55)
        m |= (abs(X - w * .6) <= (h * .75 - Y) * .6) & (Y > h * .3) & (Y < h * .75)
        m |= ((X < w * .25) & (Y > h * .5))
        g(m, 'leaf2')
    elif s == 's':
        g((X + Y) % 6 < 2, dk)


def win(f, x, y, w, h, s='w', fr='sand5', mul='cross', sill=True, arch=0, ramp='gold', glass='navy1', shut=None,
        box=None, t=1, own=False, lintel=None, hi=4):
    """x, y, w, h: outside of the frame"""
    m = np.ones((h, w), bool)
    if arch:
        Y, X = np.mgrid[0:h, 0:w]
        r = w / 2
        ah = r * arch
        m = (Y + .5 >= ah) | (((X + .5 - r) / r) ** 2 + ((Y + .5 - ah) / ah) ** 2 <= 1)
    if shut:
        sw = max(4, w // 2 - 1)
        for sx in (x - sw, x + w):
            f.r(sx, y + (2 if arch else 0), sw, h - (2 if arch else 0), shut, n=(0, 1, .1))
            f.frame(sx, y + (2 if arch else 0), sw, h - (2 if arch else 0), st(shut, -1))
            for q in range(y + 4, y + h - 2, 3):
                f.r(sx + 1, q, sw - 2, 1, st(shut, -1), n=(0, 1, -.5))
                f.r(sx + 1, q + 1, sw - 2, 1, st(shut, 0), n=(0, .8, .6))
    # reveal: the wall steps one darker round the opening
    big = np.pad(m, 1)
    big[:-1] |= big[1:]
    big[:, :-1] |= big[:, 1:]
    big[:, 1:] |= big[:, :-1]
    f.shade(x - 1, y - 1, w + 2, h + 2, -1, big)
    if lintel:
        f.r(x - 1, y - 3, w + 2, 3, lintel)
        f.r(x - 1, y - 3, w + 2, 1, st(lintel, 1), n=(0, .5, .8))
    f.put(m, x, y, fr)
    im = np.zeros_like(m)
    im[t:h - t, t:w - t] = True
    if arch:
        er = m.copy()
        for _ in range(t):
            p = np.pad(er, 1)
            er = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        im &= er
    im2 = im[t:h - t, t:w - t] & ~mulmask(w - 2 * t, h - 2 * t, mul)
    panes(f, x + t, y + t, w - 2 * t, h - 2 * t, s, ramp, glass, im2, own, hi)
    f.shade(x + t, y + t, w - 2 * t, 1, -1, im2[:1])
    if sill:
        f.r(x - 1, y + h, w + 2, 2, fr, n=(0, .5, .8))
        f.r(x - 1, y + h + 1, w + 2, 1, st(fr, -2), n=(0, 1, -.3))
    if box:
        flowers(f, x - 1, y + h - 3, w + 2, box)


def flowers(f, x, y, w, col='red4', pot='wood2'):
    """window box: leaves and blossoms over a trough"""
    f.r(x, y + 3, w, 3, pot, n=(0, 1, .1))
    f.r(x, y + 3, w, 1, st(pot, 1), n=(0, .6, .7))
    f.r(x, y + 1, w, 2, 'leaf3', n=(0, .7, .7))
    for i in range(x, x + w, 3):
        k = (i * 7 + y) % 5
        f.r(i, y + (k % 2), 2, 2, col if k != 3 else 'leaf4', n=(0, .7, .7))
    for i in range(x + 1, x + w - 1, 5):
        f.r(i, y + 4, 1, 2, 'leaf2')


def wins(f, x, y, w, h, dx, dy, rows, v=0, **k):
    """a facade written as rows of letters; ' ' leaves the wall bare. v rolls the letters so variants differ"""
    for j, row in enumerate(rows):
        lit = [ch for ch in row if ch != ' ']
        if v and lit:
            q = (v * 2 + j) % len(lit)
            lit = lit[q:] + lit[:q]
        it = iter(lit)
        for i, ch in enumerate(row):
            if ch != ' ':
                win(f, round(x + i * dx), round(y + j * dy), w, h, next(it), **k)


def port(f, cx, cy, r, s='w', fr='gold3', ramp='gold', glass='navy1', bolts=True, **k):
    """porthole"""
    f.ell(cx, cy, r + 1, r + 1, st(fr, -2))
    f.ell(cx, cy, r, r, fr, n=(0, .9, .4))
    x0 = int(np.floor(cx - r + 2))
    w = int(np.ceil(2 * r - 4)) + 1
    y0 = int(np.floor(cy - r + 2))
    Y, X = np.mgrid[0:w, 0:w]
    m = ((X + x0 + .5 - cx) ** 2 + (Y + y0 + .5 - cy) ** 2) <= (r - 1.6) ** 2
    panes(f, x0, y0, w, w, s, ramp, glass, m, **k)


def door(f, x, w=12, h=20, col='red3', fr='sand5', style='panel', s='w', step=True, lamp=None, num=None, ramp='gold', y=None):
    """stands on the bottom of the face"""
    y = f.h - h if y is None else y
    f.shade(x - 2, y - 2, w + 4, h + 2, -1)
    f.r(x - 1, y - 1, w + 2, h + 1, fr)
    f.r(x, y, w, h, col, n=(0, 1, .05))
    if style == 'panel':
        panes(f, x + 1, y + 1, w - 2, 4, s, ramp)
        for i in (x + 2, x + w // 2 + 1):
            f.r(i, y + 7, w // 2 - 3, h - 10, st(col, -1), n=(0, 1, -.3))
            f.r(i, y + h - 4, w // 2 - 3, 1, st(col, 1), n=(0, .6, .7))
    elif style == 'glass':
        panes(f, x + 2, y + 2, w - 4, h - 8, s, ramp)
        f.r(x + 1, y + h - 4, w - 2, 3, st(col, -1))
    elif style == 'round':
        f.ell(x + w / 2, y + 5.5, 3, 3, fr)
        X = np.array([[0, 1, 1, 0], [1, 1, 1, 1], [1, 1, 1, 1], [0, 1, 1, 0]], bool)
        panes(f, x + w // 2 - 2, y + 4, 4, 4, s, ramp, mask=X)
        for i in range(x + 3, x + w - 1, 4):
            f.r(i, y + 10, 1, h - 11, st(col, -1), n=(.5, .8, 0))
    elif style == 'plank':
        for i in range(x + 3, x + w - 1, 4):
            f.r(i, y, 1, h, st(col, -1), n=(.5, .8, 0))
        f.r(x, y + 4, w, 2, st(col, -2))
        f.r(x, y + h - 6, w, 2, st(col, -2))
    elif style == 'double':
        f.r(x + w // 2, y, 1, h, st(col, -2))
        panes(f, x + 2, y + 2, w // 2 - 3, h - 9, s, ramp)
        panes(f, x + w // 2 + 2, y + 2, w - w // 2 - 4, h - 9, s, ramp)
    f.r(x + w - 3, y + h // 2 + 1, 2, 2, 'gold4', gloss=.5)
    f.r(x, y, w, 1, st(col, -1))
    if step:
        f.r(x - 2, f.h - 2, w + 4, 2, 'stone5', n=(0, .3, 1))
        f.r(x - 2, f.h - 1, w + 4, 1, 'stone3')
        f.r(x - 3, f.h, w + 6, 2, 'stone4', n=(0, .3, 1))
        f.r(x - 3, f.h + 2, w + 6, 1, 'stone2')
    if num:
        f.text(x + w + 3, y + 3, num, 'sand6', font=3)
    if lamp:
        walllamp(f, x + w / 2 if lamp == 'top' else x - 5, y - 4 if lamp == 'top' else y + 5)


def walllamp(f, x, y, col='gold', light=True, own=False, rad=55):
    x = int(x)
    f.r(x - 2, y - 2, 5, 1, 'ink3')
    f.r(x - 1, y - 3, 3, 1, 'ink3')
    f.r(x - 1, y - 1, 3, 3, f'{col}5', f'{col}5', own=own)
    f.r(x, y + 2, 1, 1, f'{col}3', f'{col}4', own=own)
    if light:
        f.b.light(f.x + x, max(4, f.zt - y), f'{col}4', rad, .9, own)


def awning(f, x, y, w, h=8, cols=('red4', 'sand6'), sw=6, val=3, flat=False):
    """striped cloth stuck out over the pavement, scalloped front"""
    x, y, w, h = int(x), int(y), int(w), int(h)
    n1, n2 = (0, .55, .83), (0, 1, .1)
    body = h - val
    for i in range(0, w, sw):
        q = cols[(i // sw) % len(cols)]
        ww = min(sw, w - i)
        f.r(x + i, y, ww, body, q, n=n1)
        f.r(x + i, y, ww, 1, st(q, 1), n=(0, .2, 1))
        f.r(x + i, y + body, ww, val - (0 if flat else 1), st(q, -1), n=n2)
        if not flat:
            f.r(x + i + 1, y + h - 1, max(1, ww - 2), 1, st(q, -1), n=n2)
    f.shade(x, y + 1, 1, h - 2, -1)
    f.shade(x + w - 1, y + 1, 1, h - 2, -1)
    f.shade(x + 1, y + h, w - 2, 2, -1)


def shopfront(f, x, y, w, h, fr='wood2', back='gold4', floor='wood3', plinth=4, bars=(), top=None):
    """big window with a lit room behind it; draw the goods on top with e=.."""
    f.shade(x - 1, y - 1, w + 2, h + 1, -1)
    f.r(x, y, w, h, fr)
    f.r(x, y, w, 1, st(fr, 1), n=(0, .5, .8))
    gx, gy, gw, gh = x + 2, y + 2, w - 4, h - 2 - plinth
    f.r(gx, gy, gw, gh, back, e=.85)
    f.r(gx, gy, gw, 2, st(back, -1), e=.8)
    f.r(gx, gy + gh - 3, gw, 3, floor, e=.8)
    f.r(x + 3, y + h - plinth + 1, w - 6, plinth - 2, st(fr, 1))
    f.r(x, y + h - plinth, w, 1, st(fr, 2), n=(0, .5, .8))
    f.bars = bars
    f.inn = (gx, gy, gw, gh)
    return gx, gy, gw, gh


def shopbars(f, x, y, w, h, n, fr='wood2', transom=0, refl=True):
    """glazing bars and a reflection, drawn last"""
    for i in range(1, n):
        f.r(x + round(i * w / n), y, 1, h, fr)
    if transom:
        f.r(x, y + transom, w, 1, fr)
    if refl:
        for i in range(n):
            x0 = x + round(i * w / n) + 2
            for q in range(min(h - 3, 7)):
                f.shade(x0 + 6 - q, y + 1 + q, 2, 1, 1)


def shelf(f, x, y, w, cols, seed=0, board='wood3', e=.8, tall=4):
    """a board with goods on it; y is the board"""
    i = x
    k = 0
    while i < x + w - 1:
        r = h2(i, y, seed)
        ww = 2 + int(r * 2.9)
        hh = max(2, tall - int(h2(i, 9, seed) * 3))
        ww = min(ww, x + w - i)
        q = cols[k % len(cols)]
        f.r(i, y - hh, ww, hh, q, e=e)
        f.r(i, y - hh, ww, 1, st(q, 1), e=e)
        i += ww + (1 if r > .4 else 0)
        k += 1
    f.r(x, y, w, 1, board, e=e)


def pendant(f, x, y, ln=3, col='gold', e=1):
    f.r(x, y, 1, ln, 'wood1', e=e)
    f.r(x - 2, y + ln, 5, 1, f'{col}3', e=e)
    f.r(x - 1, y + ln + 1, 3, 1, f'{col}6', e=1)
    f.r(x - 2, y + ln + 2, 5, 1, f'{col}5', e=1)


def guest(f, x, y, shirt='red3', hair='wood1', skin='skin4', e=.85, hat=None):
    """somebody inside, seen from the waist up; y is the counter line"""
    f.r(x, y - 9, 4, 5, skin, e=e)
    f.r(x, y - 10, 4, 2, hair, e=e)
    f.r(x - 1, y - 9, 1, 2, hair, e=e)
    f.r(x - 1, y - 5, 6, 5, shirt, e=e)
    if hat:
        f.r(x, y - 13, 4, 3, hat, e=e)
        f.r(x - 1, y - 11, 6, 1, hat, e=e)


# --------------------------------------------------------------------- signs
def board(f, x, y, w, h, col='wood2', rim=None, n=None):
    f.r(x, y, w, h, col, n=n)
    if rim:
        f.frame(x, y, w, h, rim)
        f.r(x, y, w, 1, st(rim, 1), n=(0, .5, .8))
    f.shade(x, y + h, w, 1, -1)


def sign(f, x, y, w, h, t, col='sand6', back='wood1', rim='wood3', glow='gold4', font=5, bold=False, sc=1, halo=None, **k):
    """painted board with lit letters"""
    board(f, x, y, w, h, back, rim)
    if halo:
        f.r(x + 1, y + 1, w - 2, h - 2, None, halo)
    hh = (5 if font == 3 else 7) * sc
    f.ctext(x + w / 2, y + (h - hh) // 2, t, col, glow, font=font, bold=bold, sc=sc, **k)


def neon(f, m, x, y, ramp='pink', hal=True, own=False):
    """glass tube following mask m: pale when dead, burning when on, with a soft edge on what is behind it"""
    m = np.asarray(m, bool)
    if hal:
        p = np.pad(m, 2)
        g = p.copy()
        for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            g |= np.roll(np.roll(p, a, 0), b, 1)
        b_ = f.b
        r0, c0 = f.row + int(y) - 2, b_.X + f.x + int(x) - 2
        sl = (slice(r0, r0 + g.shape[0]), slice(c0, c0 + g.shape[1]))
        q = g & ~p & (b_.col[sl] >= 0) & (b_.gl[sl].max(-1) < 60)
        b_.gl[sl][q] = RGB(f'{ramp}1')
        b_.own[sl][q] = own
    f.put(m, x, y, f'{ramp}5' if len(P[ramp]) > 5 else f'{ramp}3', f'{ramp}4', own=own, gloss=.4)
    # hot core on the upper edge of the tube
    up = m.copy()
    up[1:] &= ~m[:-1]


def neontext(f, x, y, t, ramp='pink', font=5, bold=False, sc=1, gap=1, slant=0, **k):
    from bld_kit import textmask
    m = textmask(t, font, bold, sc, gap, slant)
    neon(f, m, x, y, ramp, **k)
    return m.shape[1]


def linemask(w, h, segs, t=1):
    """tube drawing: list of polylines"""
    m = np.zeros((h, w), bool)
    for ps in segs:
        for (x0, y0), (x1, y1) in zip(ps, ps[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0))) * 2 + 1
            for i in range(n + 1):
                a = i / n
                xx, yy = int(round(x0 + (x1 - x0) * a)), int(round(y0 + (y1 - y0) * a))
                m[max(0, yy):yy + t, max(0, xx):xx + t] = True
    return m


def bulbs(f, x, y, w, h, step=4, ramp='gold', phase=0, size=2, own=False):
    """a running row of bulbs round a rectangle"""
    ps = [(i, y) for i in range(x, x + w - size + 1, step)]
    ps += [(x + w - size, j) for j in range(y + step, y + h - size, step)]
    if h > step:
        ps += [(i, y + h - size) for i in range(x + w - size, x - 1, -step)]
        ps += [(x, j) for j in range(y + h - size - step, y + 1, -step)]
    for i, (a, b) in enumerate(ps):
        on = (i + phase) % 3 != 0
        f.r(a, b, size, size, f'{ramp}5', f'{ramp}5' if on else f'{ramp}2', own=own)


def eye(f, cx, cy, r, own=True, back='ink9', light=True):
    """Voss's mark: a round cold eye"""
    f.ell(cx, cy, r + 1, r + 1, 'ink3')
    f.ell(cx, cy, r, r, back, n=(0, .9, .3))
    f.ell(cx, cy, r * .74, r * .74, 'ink2', 'cyan1', own=own)
    f.ell(cx, cy, r * .74, r * .74, 'ice5', 'ice4', hole=max(1, r * .16), own=own)
    f.ell(cx, cy, max(1, r * .3), max(1, r * .3), 'ice6', 'ice6', own=own)


# ---------------------------------------------------------------- on the roof
def chimney(b, x, y, z0, h, w=7, d=6, mat=None, cap='stone4', pots=1, smoke=False):
    f, t = b.box(x, y, w, d, z0, h, mat or brick('brick3', 3, 6, 3))
    t.r(0, 0, w, d, cap)
    t.frame(0, 0, w, d, st(cap, 1))
    f.r(-1, 0, w + 2, 2, cap, n=(0, .9, .3))
    f.r(-1, 2, w + 2, 1, st(cap, -2))
    for i in range(pots):
        px = (w - pots * 4) // 2 + i * 4 + 0
        t.r(px + 0, d // 2 - 4, 4, 5, 'brick4', n=(0, 1, .2))
        t.r(px + 0, d // 2 - 5, 4, 2, 'brick5')
        t.r(px + 1, d // 2 - 5, 2, 1, 'ink1')
    return f


def ac(b, x, y, z, w=12, d=9, h=6, col='concrete4'):
    f, t = b.box(x, y, w, d, z, h, plain(col))
    f.r(1, 1, w - 2, h - 3, st(col, -1))
    for i in range(2, w - 2, 3):
        f.r(i, 1, 1, h - 3, st(col, -3))
    r = min(w, d) / 2 - 1
    t.r(0, 0, w, 1, st(col, 1))
    t.ell(w / 2, d / 2, r, r, st(col, -3))
    t.ell(w / 2, d / 2, r - 1, r - 1, st(col, -2))
    t.r(w // 2 - int(r) + 1, d // 2, int(2 * r) - 2, 1, st(col, 0))
    t.r(w // 2, d // 2 - int(r) + 1, 1, int(2 * r) - 2, st(col, 0))
    t.r(w // 2 - 1, d // 2 - 1, 2, 2, st(col, 1))


def vent(b, x, y, z, h=7, r=3, col='concrete4', hood=True):
    b.cyl(x, y, r, z, h, seam(col, 99), plain(st(col, -1)))
    if hood:
        b.dome(x, y, r + 1.5, z + h, 4, plain(st(col, 1), .3))


def tank(b, x, y, z, r=11, h=17, legs=9, col='wood3', hoop='ink3', roof='ink4'):
    """rooftop water tank on legs"""
    for (lx, ly) in ((x - r + 1, y - 3), (x + r - 3, y - 3), (x - r + 4, y + r - 4), (x + r - 6, y + r - 4)):
        b.face(lx, ly + 2, 2, z, legs + 2).r(0, 0, 2, legs + 2, 'ink3')
    b.face(x - r + 4, y + r - 2, 2 * r - 8, z, legs).line(0, legs - 1, 2 * r - 9, 1, 'ink3')
    f = b.cyl(x, y, r, z + legs, h, plank(col, 4, 5))
    for q in (3, h // 2 + 1, h - 3):
        for i in range(int(2 * r)):
            dy = int(np.sqrt(max(0, 1 - ((i + .5 - r) / r) ** 2)) * r) - int(r)
            f.r(i, q + dy, 1, 1, hoop)
    b.cone(x, y, r + 1.5, z + legs + h, 9, seam(roof, 7, gl=.2))
    return f


def skylight(b, x, y, z, w=16, d=10, h=4, s='w', fr='concrete5', ramp='gold'):
    """low glazed box; its glow looks up at the sky"""
    f, t = b.box(x, y, w, d, z, h, plain(st(fr, -1)))
    t.r(0, 0, w, d, fr)
    n = max(1, w // 8)
    for i in range(n):
        x0 = 1 + round(i * (w - 1) / n)
        x1 = round((i + 1) * (w - 1) / n)
        t.r(x0, 1, x1 - x0, d - 2, 'navy2', f'{ramp}3' if s != '.' else None, gloss=.8)
        if s != '.':
            t.r(x0, 1, x1 - x0, (d - 2) // 2, None, f'{ramp}2')
        for q in range(min(4, d - 3)):
            t.r(x0 + 4 - q, 1 + q, 1, 1, 'navy4', f'{ramp}3' if s != '.' else None, gloss=.8)


def hut(b, x, y, z, w=16, d=12, h=14, mat=None, roof='ink4', dr='rust2', s='a'):
    """stair head with a door"""
    f, t = b.box(x, y, w, d, z, h, mat or brick('brick3', 9), tar(roof, 3))
    f.r(3, h - 12, 7, 12, dr)
    f.frame(3, h - 12, 7, 12, st(dr, 1))
    f.r(8, h - 6, 1, 1, 'gold4')
    if s != '.':
        f.r(12, h - 10, 2, 2, 'gold5', 'gold4')
    return f, t


def aerial(b, x, y, z, h=16, col='ink5'):
    f = b.face(x - 6, y, 13, z, h)
    f.r(6, 0, 1, h, col)
    f.r(2, 1, 9, 1, col)
    f.r(3, 4, 7, 1, col)
    f.r(4, 7, 5, 1, col)


def dish(b, x, y, z, r=5, col='concrete5'):
    b.face(x - 1, y, 2, z, r).r(0, 0, 2, r, 'ink4')
    f = b.face(x - r, y, 2 * r, z + r - 2, 2 * r)
    f.ell(r, r, r, r, col, n=(-.4, .7, .5))
    f.ell(r + .8, r + .8, r - 1.6, r - 1.6, st(col, -1), n=(-.1, .5, .8))
    f.line(r, r, r + 4, r + 2, 'ink4')


def laundry(b, x, y, z, w, items, pole='wood2', h=13):
    """washing on a line between two poles. items: list of (kind, colour)"""
    f = b.face(x, y, w, z, h)
    f.r(0, 0, 1, h, pole)
    f.r(w - 1, 0, 1, h, pole)
    f.r(-1, 1, 3, 1, pole)
    f.r(w - 2, 1, 3, 1, pole)
    f.r(1, 2, w - 2, 1, 'stone5')
    washing(f, 3, 2, w - 4, items)


def washing(f, x, y, w, items):
    for kind, col in items:
        n = (0, .95, .2)
        if kind == 'shirt':
            f.r(x, y, 8, 3, col, n=n)
            f.r(x + 2, y, 5, 8, col, n=n)
            f.r(x + 4, y, 1, 1, st(col, -2))
            f.r(x + 2, y + 7, 5, 1, st(col, -1), n=n)
            x += 10
        elif kind == 'sheet':
            f.r(x, y, 11, 9, col, n=n)
            f.r(x + 3, y + 1, 1, 8, st(col, -1), n=(.4, .9, 0))
            f.r(x + 7, y + 1, 1, 8, st(col, -1), n=(.4, .9, 0))
            f.r(x, y + 8, 11, 1, st(col, -1))
            x += 13
        elif kind == 'pants':
            f.r(x, y, 6, 3, col, n=n)
            f.r(x, y + 3, 2, 6, col, n=n)
            f.r(x + 4, y + 3, 2, 6, col, n=n)
            x += 8
        elif kind == 'sock':
            f.r(x, y, 2, 4, col, n=n)
            f.r(x, y + 4, 3, 1, st(col, -1), n=n)
            x += 5


def pigeons(b, x, y, z):
    """pigeon loft, birds on top"""
    f, t = b.box(x, y, 22, 10, z, 12, plank('wood4', 2, 4), plank('wood3', 2, 4))
    f.r(2, 3, 18, 6, 'wood1')
    for i in range(3, 20, 3):
        f.r(i, 3, 1, 6, 'wood5')
    f.r(1, 9, 20, 2, 'wood5', n=(0, .4, .9))
    for i, c_ in ((3, 'ink7'), (9, 'ink8'), (15, 'ink6')):
        t.r(i, 4, 4, 3, c_)
        t.r(i + 3, 2, 2, 3, st(c_, 1))
        t.r(i - 1, 4, 1, 1, st(c_, -1))
        t.r(i + 5, 3, 1, 1, 'gold3')


def planter(b, x, y, z, w=14, d=6, col='wood3', bloom='red4', tall=5):
    f, t = b.box(x, y, w, d, z, 4, plank(col, 1, 7))
    t.r(1, 1, w - 2, d - 2, 'leaf1')
    g = b.level(x, y - 1, w, d, z + 4 + tall // 2)
    for i in range(0, w - 1, 4):
        q = int(h2(i, x) * 3)
        g.r(i, q, 5, 4, 'leaf3', n=(0, .5, .8))
        g.r(i + 1, q - 1, 3, 2, 'leaf4', n=(0, 0, 1))
        if bloom:
            g.r(i + 1 + q % 2, q, 2, 2, bloom, n=(0, .3, .9))


def drip(f, x, y, w, seed=0, lo=3, hi=7, ice=True):
    """thick snow edge hanging over a wall, with icicles"""
    i = 0
    while i < w:
        r = h2(i, seed, 5)
        ww = min(4 + int(r * 5), w - i)
        hh = lo + int(h2(i, seed, 6) * (hi - lo + 1))
        f.r(x + i, y, ww, hh - 1, 'ice6', n=(0, .8, .6))
        f.r(x + i + 1, y + hh - 1, max(1, ww - 2), 1, 'ice5', n=(0, 1, -.1))
        f.r(x + i, y + hh - 2, 1, 1, 'ice5')
        if ice and r > .35 and ww > 3:
            q = 2 + int(r * 5)
            f.r(x + i + ww // 2, y + hh, 1, q, 'ice4', gloss=.7)
            f.r(x + i + ww // 2 - 1, y + hh, 1, max(1, q - 3), 'ice5', gloss=.7)
        i += ww


def pipe(f, x, y, h, col='ink4', w=3, joints=11):
    f.r(x, y, w, h, col, n=(0, 1, 0), gloss=.3)
    f.r(x, y, 1, h, st(col, 1), n=(-.6, .8, 0), gloss=.3)
    f.r(x + w - 1, y, 1, h, st(col, -1), n=(.6, .8, 0), gloss=.3)
    for j in range(y + 3, y + h - 2, joints):
        f.r(x - 1, j, w + 2, 2, col, n=(0, .8, .4), gloss=.3)
        f.r(x - 1, j + 1, w + 2, 1, st(col, -1))


def ivy(f, x, y, w, h, seed=0, col='leaf3', bloom=None, hang=False):
    """climbing leaves in clumps; thick at the bottom, or at the top when hang"""
    for j in range(0, h, 3):
        for i in range(0, w, 4):
            r = h2(i, j, seed)
            k = j / max(1, h) if not hang else 1 - j / max(1, h)
            side = abs(i - w / 2) / (w / 2 + .1)
            if r < .25 + k * .9 - side * .3:
                q = st(col, 1 if r < .15 else 0 if r < .45 else -1)
                dx = int(r * 9) % 3
                f.r(x + i + dx, y + j, 4, 2, q, n=(0, .8, .5))
                f.r(x + i + dx + 1, y + j + 2, 2, 1, st(q, -1), n=(0, .9, 0))
                if bloom and h2(i, j, seed + 3) < .16:
                    f.r(x + i + dx + 1, y + j, 2, 2, bloom, n=(0, .8, .5))


def rail(f, x, y, w, h=8, col='ink3', step=4, top=None):
    """railing in front of a wall"""
    f.r(x, y, w, 2, top or st(col, 1), n=(0, .5, .8))
    f.r(x, y + h - 1, w, 1, col)
    for i in range(x, x + w, step):
        f.r(i, y + 2, 1, h - 3, col)


def balcony(b, f, x, y, w, col='ink3', slab='stone4', h=8, dep=5, step=4):
    """slab and railing in front of the wall; y is the floor line on the face"""
    f.r(x, y, w, dep - 2, slab, n=UP_)
    f.r(x, y + dep - 2, w, 2, st(slab, -1), n=(0, 1, 0))
    f.shade(x + 1, y + dep, w - 2, 2, -1)
    rail(f, x, y - h + dep - 2, w, h, col, step)


UP_ = (0, .1, 1)


def poster(f, x, y, w=8, h=10, col='sand5', ink='red3'):
    f.r(x, y, w, h, col)
    f.r(x + 1, y + 1, w - 2, h // 2 - 1, ink)
    f.r(x + 1, y + h - 4, w - 2, 1, st(col, -2))
    f.r(x + 1, y + h - 2, w - 4, 1, st(col, -2))


def flag(b, x, y, z, h=20, col='red3', c2=None, w=13, dirn=1):
    f = b.face(x, y, 2, z, h)
    f.r(0, 0, 1, h, 'ink6')
    f.r(0, 0, 1, 1, 'gold4')
    for i in range(w):
        dy = [0, 0, 1, 1, 1, 0, 0, -1, -1, 0, 0, 1, 1, 1][i % 14]
        xx = 1 + i if dirn > 0 else -1 - i
        f.r(xx, 2 + dy, 1, 7, col, n=((.3 if dy else -.3), .9, .1))
        if c2:
            f.r(xx, 4 + dy, 1, 3, c2, n=((.3 if dy else -.3), .9, .1))


def gear(f, cx, cy, r, col='rust3', hole='ink2'):
    for i in range(8):
        a = i * np.pi / 4
        f.r(round(cx + np.cos(a) * r) - 1, round(cy + np.sin(a) * r) - 1, 3, 3, col)
    f.ell(cx, cy, r, r, col)
    f.ell(cx, cy, r, r, st(col, 1), hole=1)
    f.ell(cx, cy, r * .35, r * .35, hole)


def clock(f, cx, cy, r, h=10, m=2, face='sand6', rim='gold3', hand='ink1', glow='gold5', own=False):
    f.ell(cx, cy, r + 2, r + 2, st(rim, -2))
    f.ell(cx, cy, r + 1, r + 1, rim, n=(0, .8, .5))
    f.ell(cx, cy, r - .5, r - .5, face, glow, own=own)
    f.ell(cx, cy, r - .5, r - .5, face, 'gold4' if glow == 'gold5' else glow, hole=1.5, own=own)
    for i in range(12):
        a = i * np.pi / 6
        q = r - 2.5
        if r > 8 or i % 3 == 0:
            f.r(int(np.floor(cx + np.sin(a) * q)), int(np.floor(cy - np.cos(a) * q)), 1 + (r > 12 and i % 3 == 0), 1 + (r > 12 and i % 3 == 0), hand)
    a = (h + m / 60) * np.pi / 6
    t = 2 if r > 10 else 1
    f.line(cx - .5, cy - .5, cx - .5 + np.sin(a) * r * .5, cy - .5 - np.cos(a) * r * .5, hand, t=t)
    a = m * np.pi / 30
    f.line(cx - .5, cy - .5, cx - .5 + np.sin(a) * r * .72, cy - .5 - np.cos(a) * r * .72, hand, t=t)

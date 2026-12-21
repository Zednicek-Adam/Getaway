"""The six districts, drawn at one art pixel per two world pixels.

All districts implement the same map vocabulary. The map can change street
plans and art independently, without a second copy of the routing rules.
The facades face south. Lots with a frontage put their gate on that street.
"""
from functools import lru_cache
from math import hypot

from PIL import ImageDraw

from pixelkit import Art, hexc, rng_for

T = 32
U, R, D, L = 1, 2, 4, 8
REGIONS = ('neon', 'harbor', 'mesa', 'pines', 'frost', 'sun')
INK = '#0a0d26'
CREAM = '#fff6cc'
LIGHT = '#ffdb71'

# Asphalt / deep rut / lane paint / sidewalk / curb / lamp / terrain / shade
STREETS = {
    'neon':  '222446 141938 978b9f 393763 78659b 63edff 181831 12152b',
    'harbor': '24364a 192437 9ea6a2 5b5e66 9fb8a7 64f8db 144967 103654',
    'mesa':   '46323f 332434 e0a363 a5553b f39245 ffd56d c56e44 9e503d',
    'pines':  '283036 192628 a39876 3d5948 949555 fcf595 245442 15352f',
    'frost':  '354672 263757 8fb5ce a6cfe2 e5ffff a3f4ff 9cc5e7 6996c6',
    'sun':    '493451 342441 d7937a 985767 eca376 ff9f69 94506c 632e55',
}
# Accent colours favour signage, reflected light and the last ten minutes before daybreak.
LIGHTS = {
    'neon': ('#47f1f0', '#ff578d', '#a384f5', '#fc9b56'),
    'harbor': ('#53eed2', '#f1a964', '#8aa8eb', '#fa6971'),
    'mesa': ('#ffde72', '#61cdbe', '#f48f58', '#de5154'),
    'pines': ('#ffbf6a', '#b4dc84', '#69a99c', '#ffc089'),
    'frost': ('#e4faff', '#ffc767', '#93fbeb', '#bbadff'),
    'sun': ('#ffce87', '#66ffdd', '#ffa382', '#ff6f80'),
}


@lru_cache(maxsize=16384)
def blend(a, b, weight):
    if isinstance(a, str):
        a = hexc(a)
    if isinstance(b, str):
        b = hexc(b)
    return tuple(round(p + (q - p) * weight) for p, q in zip(a[:3], b[:3])) + (255,)


class Lot(Art):
    def __init__(self, district, w, h, key):
        self.region = district
        palette = ['#' + c for c in STREETS[district].split()]
        self.road, self.rut, self.paint, self.walk, self.curb, self.lamp, self.floor, self.shade = palette
        self.lights = LIGHTS[district]
        self.r = rng_for(district, key, w, h)
        super().__init__(w, h, hexc(self.floor))
        self.draw = ImageDraw.Draw(self.im)

    def box(self, x, y, w, h, color, outline=None):
        if w > 0 and h > 0:
            self.draw.rectangle((x, y, x + w - 1, y + h - 1), color, outline)

    def oval(self, x, y, rx, ry, color, outline=None):
        self.draw.ellipse((x - rx, y - ry, x + rx, y + ry), color, outline)

    def poly(self, points, color, outline=None):
        self.draw.polygon(points, color, outline)

    def line(self, points, color, width=1):
        self.draw.line(points, color, width)

    def halo(self, x, y, radius, color, strength=0.46):
        for q in range(max(0, y - radius), min(self.h, y + radius + 1)):
            for p in range(max(0, x - radius), min(self.w, x + radius + 1)):
                d = hypot(x - p, y - q) / radius
                if d < 1:
                    self.px[p, q] = blend(self.px[p, q], color, round(strength * (1 - d) ** 2, 2))

    def fleck(self, colors, n, length=3):
        for _ in range(n):
            x, y = self.r.randrange(self.w), self.r.randrange(self.h)
            self.box(x, y, self.r.randint(1, length), 1, self.r.choice(colors))

    def land(self):
        self.box(0, 0, self.w, self.h, self.floor)
        flecks = [blend(self.floor, self.shade, 0.41), blend(self.floor, self.curb, 0.3)]
        self.fleck(flecks, self.w * self.h // 50, 3)


def road_combos():
    """47 blob tiles. A corner is valid if both adjacent arms exist."""
    for mask in range(16):
        for corners in range(16):
            if all(not corners & bit or mask & pair == pair for bit, pair in
                   [(1, U | R), (2, R | D), (4, D | L), (8, L | U)]):
                yield mask, corners


def road_tile(region, mask, corners, v):
    a = Lot(region, T, T, (mask, corners, v))
    r = a.r
    a.box(0, 0, T, T, a.road)
    a.fleck([blend(a.road, a.rut, 0.43), blend(a.road, a.walk, 0.12)], 30)
    # Down the middle keep visual contrast low for the route arrows.
    for arm in (U, D, L, R):
        if not mask & arm:
            continue
        for n in range(4, 11):
            col = a.paint if n != 7 else blend(a.road, a.paint, .58)
            x, y = {U: (15, n), D: (15, 31 - n), L: (n, 15), R: (31 - n, 15)}[arm]
            a.box(x, y, 1, 1, col)
            a.box(x + int(arm in (U, D)), y + int(arm in (L, R)), 1, 1, blend(a.road, a.paint, .55))
    # Concrete lip, drain channel and the broken seam at the road edge.
    for y in range(T):
        for x in range(T):
            ds = [y, 31 - x, 31 - y, x]
            depth = min([d for i, d in enumerate(ds) if not mask & (1 << i)] +
                        [max(ds[i], ds[(i + 1) % 4]) for i in range(4) if corners & (1 << i)] + [99])
            if depth <= 4:
                edge = depth == 2
                if region in ('mesa', 'pines', 'frost') and depth > 1 and r.random() < .18:
                    depth += 1
                color = [a.walk, a.walk, a.curb, a.rut, blend(a.road, a.rut, .52), a.road][depth]
                if (x + y) % 8 == 3 and not edge:
                    color = blend(color, a.rut, 0.46)
                a.box(x, y, 1, 1, color)
    if mask in (5, 10):
        vertical = mask == 5

        def band(u, v0, w, h, c):
            if vertical:
                a.box(u, v0, w, h, c)
            else:
                a.box(v0, u, h, w, c)

        for u in (6, 25):
            band(u, 1, 1, 30, blend(a.road, a.rut, 0.34))
        if v == 1:
            a.oval(10, 21, 3, 3, a.rut, blend(a.paint, a.road, 0.63))
            for j in (20, 22):
                a.box(9, j, 3, 1, a.walk)
        if v == 2:
            for u, f, sign in ((1, 8, 1), (30, 24, -1)):
                band(u, f, 1, 5, INK)
                band(min(u, u + sign * 5), f, 6, 1, INK)
                xx, yy = (u + sign * 5, f) if vertical else (f, u + sign * 5)
                a.halo(xx, yy, 12, a.lamp, .58)
                a.box(xx - 1, yy, 3, 1, CREAM)
        if v == 3:
            for u in range(6, 26, 4):
                band(u, 14, 2, 5, blend(a.road, a.paint, .43))
            for f in (2, 30):
                for i in range(5):
                    band(f, 6 + i * 2, 1, 1, LIGHT)
    if region in ('neon', 'harbor', 'sun'):
        for i in range(2 + v % 2):
            col = r.choice(a.lights)
            cx = r.choice((5, 8, 24, 27))
            yy = r.randrange(6, 26)
            for _ in range(r.randint(5, 10)):
                x, y = cx + r.randint(-3, 2), yy + r.randint(-5, 5)
                a.box(x, y, r.randrange(1, 5), 1, blend(a.road, col, r.choice((.06, .08, .11, .13, .22))))
    return a


# Three by five letters on roof signs, safely below the brightness of pickups.
LETTERS = {
    'A': '25755', 'B': '65656', 'C': '34443', 'D': '65556', 'E': '74647', 'F': '74644',
    'G': '34553', 'H': '55755', 'I': '72227', 'J': '11152', 'K': '55655', 'L': '44447',
    'M': '57755', 'N': '57555', 'O': '25552', 'P': '65644', 'Q': '25573', 'R': '65655',
    'S': '34216', 'T': '72222', 'U': '55557', 'V': '55552', 'W': '55775', 'X': '55255',
    'Y': '55222', 'Z': '71247', '0': '75557', '8': '75757', '1': '26227', ' ': '00000',
}


def sign(a, x, y, text, col):
    w = 5 + len(text) * 4
    a.box(x - 1, y, w + 2, 12, INK)
    a.box(x, y, w, 9, INK, blend(INK, col, 0.63))
    for k, letter in enumerate(text):
        for i, row in enumerate(LETTERS[letter]):
            for j in range(3):
                if int(row) & (4 >> j):
                    a.box(x + k * 4 + j + 3, y + 2 + i, 1, 1, col)
    a.halo(x + w // 2, y + 5, w // 2 + 5, col, .18)


def vent(a, x, y, color):
    a.box(x + 2, y + 1, 8, 9, INK)
    a.box(x, y, 8, 8, color, INK)
    a.oval(x + 4, y + 4, 2, 2, INK)
    a.box(x + 3, y + 4, 3, 1, color)
    a.box(x + 4, y + 3, 1, 3, color)
    a.box(x + 1, y, 6, 1, blend(color, CREAM, .43))


def mast(a, x, y, h, light='#ff4466'):
    a.oval(x, y + 1, 5, 2, INK)
    for i in (-1, 1):
        a.line([(x + i * 4, y), (x, y - h)], INK, 2)
        a.line([(x + i * 4 - 1, y), (x - 1, y - h)], '#8295ac')
    for j in range(3, h - 1, 4):
        width = 4 - int(j / h * 4)
        a.box(x - width, y - j, width * 2, 1, '#e47e71')
    a.box(x - 1, y - h - 1, 3, 3, light)
    a.halo(x, y - h, 9, light)
    a.box(x, y - h, 1, 1, CREAM)


def block(a, v, shop=False):
    """Deep window bays, technical rooftops and a few independent signs."""
    w, h, r = a.w, a.h, a.r
    a.land()
    col = a.lights[v % 4]
    top = r.randrange(2, 6)
    x = r.randrange(2, 5)
    width = w - x - r.randrange(3, 6)
    bottom = h - 3
    rows = r.choice((2, 3)) if h < 40 else r.choice((4, 5))
    if shop:
        rows = 1 if h < 40 else 2
    roof = bottom - rows * 4 - (6 if shop else 2)
    if a.region == 'sun':
        base = ['#96456a', '#ab5064', '#694371', '#80548a'][v % 4]
        edge = '#ed986d'
    elif a.region == 'harbor':
        base = ['#394c65', '#476580', '#2f415f', '#3b555f'][v % 4]
        edge = '#779998'
    else:
        base = ['#303765', '#542951', '#3e326a', '#433054'][v % 4]
        edge = blend(base, col, .38)
    # The east wall sits in shadow. Window strips give the buildings height.
    a.box(x, top + 2, width + 3, bottom - top, INK)
    a.box(x, roof, width, bottom - roof, blend(base, INK, .52))
    for i in range(rows):
        y = roof + 2 + i * 4
        a.box(x + 1, y, width - 2, 3, INK)
        for k in range(x + 2, x + width - 3, 4):
            light = r.choice([col, col, LIGHT, '#93d3f0'])
            c = blend(base, light, r.choice((.075, .14, .2, .4, .75, .83)))
            a.box(k, y, 3, 1, c)
            a.box(k, y + 1, 3, 1, blend(c, INK, .3))
        a.box(x + width, y, 1, 2, blend(base, col, .4))
    if shop:
        a.box(x + 1, bottom - 5, width - 2, 5, INK)
        for k in range(x, x + width - 2, 4):
            a.box(k + 1, bottom - 6, 2, 3, col)
            a.box(k + 3, bottom - 6, 2, 3, blend(col, CREAM, .51))
            a.box(k + 1, bottom - 3, 3, 2, blend(col, INK, .45))
    a.box(x - 1, top, width + 2, roof - top + 2, base, INK)
    a.box(x, top + 1, width, roof - top, base, edge)
    a.box(x + 1, top + 2, width - 3, 1, blend(base, INK, .55))
    a.box(x + 1, top + 3, 1, roof - top - 4, blend(base, INK, .45))
    for _ in range(10):
        a.box(r.randint(x + 2, x + width - 6), r.randint(top + 3, roof - 2), 3, 1, blend(base, edge, .15))
    if w >= 48:
        a.box(x + 3, top + 4, 22, roof - top - 6, blend(base, INK, .3), INK)
        for k in range(4):
            a.box(x + 5 + 5 * k, top + 5, 4, roof - top - 8, blend(base, col, .16))
        vent(a, w - 17, top + 4, edge)
    if h >= 48 and v in (1, 3):
        mast(a, w - 11, roof - 5, max(14, roof - top - 19))
    elif h >= 48:
        vent(a, w - 16, roof - 13, edge)
    if shop or (w > 32 and v in (1, 3)):
        words = ['FM', 'JAZZ', '808', 'WAX', 'REC', 'PIE', 'TV', 'OIL'] if w == 32 else [
            'RADIO', 'CAFE', 'MOTEL', 'DONUTS', 'TAXI', 'TURBO', 'VINYL', 'DIAL', 'REWIND']
        word = r.choice(words)
        sign(a, (w - len(word) * 4 - 5) // 2, roof - 10, word, col)
    elif v == 0:
        vent(a, x + 3, top + 3, edge)
    elif v == 1:
        a.box(x + 4, top + 4, width - 8, 7, INK)
        for k in range(x + 5, x + width - 6, 3):
            a.box(k, top + 5, 2, 5, edge)
    elif v == 2:
        a.oval(x + 9, top + 8, 5, 4, blend(base, INK, .63), INK)
        a.oval(x + 9, top + 5, 5, 3, edge, INK)
        a.box(x + 7, top + 4, 3, 1, col)
    else:
        vent(a, x + width - 11, top + 3, edge)
    if v in (0, 2, 4):
        a.box(x - 1, top + 3, 1, roof - top - 1, col)
        a.box(x, roof + 1, width, 1, col)
        a.halo(x + 1, roof + 1, 13, col, .38)
    else:
        a.box(x, top + 1, width, 1, blend(col, edge, .66))



def water(a, x=0, y=0, width=None, height=None):
    """Broken reflected light with darker horizontal troughs."""
    w, h = width or a.w, height or a.h
    r = a.r
    sea = {
        'harbor': ('#105074', '#16798d', '#14395f', '#4ab3ae'),
        'frost': ('#78aad8', '#95d7ed', '#548bd0', '#edfffd'),
        'pines': ('#166263', '#36846b', '#164549', '#82bb82'),
        'sun': ('#514470', '#78608b', '#382e5e', '#f08284'),
    }.get(a.region, ('#194474', '#1d7297', '#182c5c', '#539fbd'))
    a.box(x, y, w, h, sea[0])
    for _ in range(w * h // 31):
        u, v = r.randint(x, x + w - 4), r.randint(y, y + h - 2)
        n = r.randrange(2, 8)
        col = r.choice((sea[1], sea[2], sea[1], sea[0]))
        a.box(u, v, min(x + w - u, n), 1, col)
        if r.random() < .28:
            a.box(u + 1, v + 1, 2, 1, sea[3])
    if a.region == 'frost':
        for _ in range(w // 13):
            u, v = r.randrange(w) + x, r.randrange(h) + y
            a.line([(u, v), (u + 3, v - 4), (u + 1, v - 6), (u + 9, v - 13)], sea[3])
        for i in range(-h, w, 9):
            for j in range(h):
                if 0 <= i + j < w - 2:
                    a.box(x + i + j, y + h - j - 1, 2, 1, blend(sea[3], sea[0], .7))


def palm(a, x, y, length=11):
    r = a.r
    edge = '#131431' if a.region != 'harbor' else '#0d2737'
    leaf = '#227069' if a.region != 'sun' else '#61385a'
    rim = '#4fbaa1' if a.region != 'sun' else '#e47363'
    a.oval(x + 2, y, 5, 2, a.shade)
    tilt = r.choice((-3, -1, 1, 3))
    a.line([(x, y), (x, y - 4), (x + tilt, y - length)], edge, 3)
    a.line([(x - 1, y - 1), (x - 1, y - 5), (x + tilt - 1, y - length)], '#bd815c')
    x += tilt
    y -= length
    for side in (-1, 1):
        for i, (span, rise) in enumerate([(6, -6), (10, -2), (9, 3), (4, 6)]):
            dx = x + span * side
            dy = y + rise
            col = edge if i > 1 else leaf
            a.poly([(x, y), (x + 4 * side, dy - 2), (dx - side, dy - 2), (dx, dy + 3),
                    (dx - side * 3, dy), (dx - side * 3, dy + 2), (x, y + 2)], col)
            a.line([(x, y), (x + 5 * side, dy - 2), (dx - side, dy - 2)], rim if i < 2 else leaf)
    a.box(x - 1, y - 1, 2, 2, LIGHT)


def dock(a, v):
    r, w, h = a.r, a.w, a.h
    water(a)
    w0 = (w // 2 if v % 2 == 0 else w - 5)
    h0 = h if v % 2 == 0 else h // 2
    a.box(0, 0, w0 + 1, h0 + 3, '#092642')
    for y in range(0, h0, 3):
        a.box(0, y, w0, 2, r.choice(('#806059', '#83545a', '#8e6760')))
    for x in range(3, w0, 10):
        for y in (2, h0 - 4):
            a.box(x, y, 3, 5, INK)
            a.box(x, y, 3, 2, '#c5986c')
    if v == 0:
        palm(a, 8, h - 6, 14)
    if v == 1 or w > 32:
        # Freight crane with a counterweight, diagonal brace and hanging hook.
        x = w0 // 2
        y = min(h - 12, h0 - 6)
        a.box(x - 5, y, 10, 7, '#13253e')
        a.box(x - 4, y - 3, 8, 6, '#d66036', INK)
        a.box(x - 2, y - 2, 4, 2, LIGHT)
        a.line([(x, y), (x + 11, 5)], INK, 5)
        a.line([(x, y), (x + 11, 5)], '#fc9343', 3)
        a.line([(x + 11, 5), (x + 11, y + 9)], INK)
        a.box(x + 9, y + 7, 5, 4, '#e8994f', INK)
    if v >= 2:
        for i in range(2, w0 - 6, 8):
            a.box(i, 3, 7, 8, '#a2673f', INK)
            a.box(i + 1, 4, 5, 5, '#855540', '#d6954b')
            a.line([(i + 2, 5), (i + 4, 7)], '#e2a861')


def boat(a, x, y, color):
    a.oval(x + 2, y + 2, 6, 11, '#0f3656')
    a.poly([(x, y - 12), (x + 4, y - 6), (x + 5, y + 9), (x - 5, y + 9),
            (x - 4, y - 6)], '#c1e1dc', '#0d263b')
    a.box(x - 3, y - 4, 7, 11, color)
    a.box(x - 3, y - 2, 7, 3, '#125378')
    a.box(x - 2, y - 1, 3, 1, '#78b3ce')
    a.box(x - 3, y + 3, 7, 3, '#593952')
    a.box(x - 2, y + 9, 5, 2, INK)
    a.box(x, y - 8, 1, 2, CREAM)


def harbor(a, zone, v):
    w, h, r = a.w, a.h, a.r
    if zone in ('forest', 'farm', 'park') or v == 0:
        water(a)
        if v == 1 or w > 32:
            boat(a, 15, 16, '#eb8d55')
        if w > 32:
            boat(a, w - 14, h - 15, '#3295ad')
        return
    if v in (1, 3, 5) or zone == 'residential':
        dock(a, v % 3)
        return
    if v in (6, 7):
        block(a, v, zone == 'commercial')
        return
    # Cargo stacks on a concrete breakwater
    water(a)
    a.box(0, 2, w, h - 6, '#324057')
    a.box(0, 1, w, 1, '#87969f')
    a.box(0, h - 5, w, 2, '#132542')
    for x in range(4, w, 8):
        a.box(x, h - 6, 4, 1, '#fcac58')
    for y in range(4, h - 13, 11):
        for x in range(3, w - 24, 28):
            color = r.choice(('#b3444e', '#db7341', '#1a9891', '#647a9b', '#8870aa'))
            a.box(x, y, 26, 11, INK)
            a.box(x + 1, y + 1, 23, 8, color)
            for k in range(2, 23, 3):
                a.box(x + k, y + 2, 1, 5, blend(color, INK, .28))
            a.box(x + 1, y + 1, 23, 1, blend(color, CREAM, .46))
            a.box(x + 1, y + 7, 23, 2, blend(color, INK, .43))
            a.box(x + 17, y + 3, 5, 2, '#adc4bb')


def cactus(a, x, y, height):
    a.oval(x + 2, y + 1, 4, 1, a.shade)
    green, hi, lo = '#467d60', '#b6b561', '#59453d'
    a.box(x - 2, y - height, 5, height, lo)
    a.box(x - 1, y - height, 3, height, green)
    a.box(x - 1, y - height, 1, height - 2, hi)
    for dx, level in ((-4, y - 5), (4, y - 8)):
        a.box(min(x, x + dx), level, 5, 3, lo)
        a.box(x + dx - 1, level - 4, 3, 6, lo)
        a.box(x + dx - 1, level - 3, 2, 4, green)
        a.box(min(x, x + dx), level, 5, 1, green)
        a.box(x + dx - 1, level - 4, 2, 1, hi)
    a.box(x, y - height - 1, 2, 2, '#ff7154')


def butte(a, cx, cy, width, height):
    r = a.r
    depth = max(6, height // 2)
    a.oval(cx + 2, cy + 2, width // 2 + 2, height // 3, '#9c4a3e')
    rim = []
    for side in (-1, 1):
        for i in range(-height // 3, height // 3 + 1):
            drift = 2 if abs(i) < height // 4 else 0
            x = cx + side * (width // 2 - 3 + drift + r.randrange(3))
            rim.append((x, cy + i * side))
    for j in range(depth, -1, -1):
        col = ['#faac5c', '#d86438', '#ab4531', '#943836', '#6b3036', '#783235', '#b84430', '#9c392e',
               '#65293b', '#75343d'][min(9, j)]
        a.poly([(x, y - depth + j) for x, y in rim], col)
    a.oval(cx - 1, cy - depth, max(2, width // 2 - 4), max(1, height // 3 - 1), '#e9873f')
    for _ in range(width // 3):
        x = r.randint(cx - width // 3, cx + width // 3)
        a.box(x, cy - depth + r.randint(-2, 1), 2, 1, '#cd6239')
        a.box(x, cy - 3, 1, r.randint(2, 5), '#853038')


def mesa(a, zone, v):
    r, w, h = a.r, a.w, a.h
    a.land()
    for _ in range(w * h // 160):
        x, y = r.randrange(w), r.randrange(h)
        a.line([(x - 3, y), (x, y - 1), (x + 4, y - 1)], '#df874f')
        a.box(x + 2, y + 1, 4, 1, '#ab5d3d')
    for _ in range(3 + w * h // 310):
        x, y = r.randrange(w), r.randrange(h)
        a.oval(x, y, 2, 1, '#7e3937')
        a.box(x - 1, y - 1, 2, 1, '#f4a855')
    if zone in ('industrial', 'commercial') and v % 5 == 4:
        # A solar farm set on the shoulders of the mesa.
        for x in range(4, w - 24, 28):
            for y in range(7, h - 9, 14):
                a.box(x + 2, y + 2, 23, 10, '#763737')
                a.box(x, y, 23, 10, '#485478', INK)
                for k in range(4):
                    a.box(x + 1 + k * 5, y + 1, 4, 7, '#263153')
                    a.box(x + 1 + k * 5, y + 2, 4, 1, '#54577c')
                a.box(x, y, 22, 1, LIGHT)
    elif v == 6 or (zone == 'industrial' and v == 2):
        a.box(3, h - 14, w - 6, 9, '#7a443d', '#633338')
        mast(a, w // 2, h - 9, h - 14)
    elif v in (0, 3, 5, 7):
        butte(a, w // 2, h // 2 + 6, w - 10, min(h - 11, 34))
        if w > 32:
            butte(a, 16, h - 6, 16, 11)
        if h > 32:
            butte(a, w - 10, 16, 14, 14)
    else:
        for i in range(w * h // 1024):
            cactus(a, r.randint(7, w - 7), r.randint(18, h - 3), r.randint(12, 16))
        if v == 1 and w > 32:
            # Bleached longhorn skull.
            x = w - 15
            a.line([(x - 7, 7), (x - 6, 10), (x, 11), (x + 6, 10), (x + 7, 7)], CREAM)
            a.poly([(x - 3, 9), (x + 3, 9), (x + 1, 15), (x - 1, 15)], '#f6cc92')
            a.box(x - 2, 11, 1, 2, '#743a3a')
            a.box(x + 2, 11, 1, 2, '#743a3a')
    if v in (2, 3, 6):
        cactus(a, 7, h - 3, 11)


def fir(a, x, y, height, v):
    snow = a.region == 'frost'
    r = a.r
    if snow:
        dark, low, mid, light, edge = '#243e69', '#355483', '#4b82b1', '#b7e1fb', '#f0f9ff'
    elif v == 0:
        dark, low, mid, light, edge = '#0e2830', '#0d3d3a', '#176152', '#2a8865', '#6fa35b'
    else:
        dark, low, mid, light, edge = '#0e2630', '#12383b', '#1d5346', '#3a7053', '#709553'
    radius = height // 3
    a.oval(x + 2, y - 1, radius - 1, 3, a.shade)
    a.box(x - 1, y - 7, 3, 8, dark)
    a.box(x - 1, y - 6, 1, 6, '#93583a')
    for k in (3, 2, 1):
        base = y - 3 - (3 - k) * height // 5
        span = int(radius * (0.25 + 0.25 * k))
        top = min(base - span - 3, y - height + (k - 1) * height // 4)
        a.poly([(x, top), (x + span, base), (x, base + 2), (x - span, base)], low, dark)
        a.poly([(x, top + 1), (x - span + 1, base - 1), (x - 1, base + 1), (x + 1, base - 1)], mid)
        a.line([(x, top + 1), (x - span + 1, base - 2)], light)
        a.line([(x, top + 2), (x - span + 2, base - 1)], light)
        if snow:
            a.poly([(x, top), (x + span - 1, base - 2), (x, base - 3), (x - span, base - 1)], light)
            a.line([(x, top), (x - span, base - 1)], edge)
        for _ in range(span // 2 + 1):
            dx = r.randint(-span, span - 1)
            a.box(x + dx, base + r.randrange(-1, 2), 2, 1, r.choice([mid, light, dark]))
        a.box(x - 1, top, 1, 2, edge)


def lodge(a):
    w, h = a.w, a.h
    x = w // 2
    y = h - 7
    wood = '#97523c'
    a.box(x - 12, y - 13, 26, 15, a.shade)
    a.box(x - 11, y - 10, 22, 12, wood, INK)
    for i in range(4):
        a.box(x - 10, y - 1 - i * 2, 20, 1, '#673834')
    a.box(x - 2, y - 6, 5, 7, '#462c35', INK)
    for dx in (-8, 4):
        a.box(x + dx, y - 6, 5, 5, LIGHT, INK)
        a.box(x + dx + 2, y - 5, 1, 3, wood)
        a.halo(x + dx + 2, y - 4, 8, '#ffa13f', .43)
    col = '#c46b37' if a.region != 'frost' else '#d5ecff'
    a.poly([(x - 13, y - 7), (x - 9, y - 19), (x + 8, y - 19), (x + 12, y - 7)], col, INK)
    a.box(x - 9, y - 17, 18, 1, blend(col, CREAM, .44))
    a.box(x - 11, y - 10, 22, 2, blend(col, INK, .28))
    a.box(x + 4, y - 22, 4, 8, '#763c39', INK)
    a.box(x + 3, y - 22, 6, 2, INK)
    a.box(x + 5, y - 25, 2, 2, blend(a.floor, CREAM, .62))


def woods(a, zone, v):
    r, w, h = a.r, a.w, a.h
    snow = a.region == 'frost'
    a.land()
    for _ in range(w * h // 56):
        x, y = r.randrange(w), r.randrange(h)
        a.box(x, y, 2, 1, '#c6e5f7' if snow else '#5e7d4d')
        a.box(x, y - 1, 1, 1, '#d6f1ff' if snow else '#759050')
    if snow:
        for _ in range(w // 8):
            x, y = r.randrange(w), r.randrange(h)
            a.line([(x - 6, y + 2), (x, y), (x + 5, y)], '#7aa8d8')
            a.line([(x - 5, y + 1), (x, y - 1), (x + 5, y - 1)], '#b7daec')
    if v in (4, 6) and zone in ('commercial', 'residential', 'downtown'):
        if w >= 48 or h >= 48:
            fir(a, 8, max(24, h // 2), 20, 0)
            fir(a, w - 8, max(26, h // 2), 24, 1)
        lodge(a)
        return
    if (v == 5 and w >= 48) or (snow and v == 3):
        water(a, 3, 3, w - 6, h - 6)
        for y in range(1, h - 3, 4):
            for x in (4, w - 4):
                a.oval(x, y + 2, r.randrange(2, 6), 3, a.floor)
        fir(a, w - 7, h - 2, 22, 0)
        return
    if v == 2 and zone not in ('forest', 'farm'):
        fir(a, 8, 22, 23, 0)
        # A warm fire and small canvas shelter.
        x, y = w // 2, h - 8
        a.poly([(x - 7, y), (x, y - 13), (x + 10, y - 12), (x + 15, y)], '#ad653e', INK)
        a.poly([(x - 6, y), (x, y - 12), (x + 6, y)], '#f5ae50')
        a.poly([(x - 3, y), (x, y - 7), (x + 3, y)], INK)
        a.oval(x - 7, y + 3, 4, 1, '#623b36')
        a.oval(x - 7, y + 1, 2, 2, '#e7522b')
        a.halo(x - 7, y + 1, 14, '#ffb338', .67)
        a.box(x - 7, y - 1, 1, 3, CREAM)
        return
    trees = []
    for x in range(6, w, 13):
        for y in range(17, h + 4, 14):
            if r.random() < .18 and len(trees) > 1:
                continue
            base = min(h - 2, y + r.randrange(4))
            height = min(base - 1, r.randint(15, 24))
            trees.append((base, x + r.randint(-3, 2), height))
    for y, x, height in sorted(trees):
        fir(a, x, y, height, r.randrange(2))


def boulevard(a, zone, v, facing):
    w, h = a.w, a.h
    dawn = a.region == 'sun'
    if zone in ('forest', 'farm', 'park') or v == 0:
        if dawn or zone == 'park' and v in (2, 4):
            water(a)
            if w > 32:
                boat(a, 16, 17, '#eb8d55')
        else:
            a.floor, a.shade = '#19364a', '#111e37'
            a.land()
        for i in range(w // 19 + 1):
            palm(a, a.r.randint(6, w - 6), a.r.randint(21, h - 1), a.r.randint(11, 18))
        return
    if zone == 'residential':
        a.floor = '#794464' if dawn else '#1b3544'
        a.land()
        if facing:
            paths = {'U': (13, 0, 6, 12), 'D': (13, h - 12, 6, 12),
                     'L': (0, 15, 13, 6), 'R': (w - 12, 15, 12, 6)}
            a.box(*paths[facing], a.walk)
        x, y = w // 2, h // 2 + 3
        a.box(x - 10, y - 10, 23, 18, INK)
        col = a.lights[v % 4]
        roof = blend(col, '#55284b' if dawn else '#242147', .56)
        a.box(x - 10, y - 11, 21, 17, roof, INK)
        a.box(x - 10, y, 21, 6, blend(roof, INK, .28))
        a.box(x - 8, y + 1, 15, 3, blend(col, LIGHT, .65))
        a.box(x - 2, y + 1, 4, 5, INK)
        a.box(x - 9, y - 10, 19, 1, col)
        a.box(x + 1, y - 9, 6, 4, INK)
        a.box(x + 2, y - 8, 4, 1, '#497492')
        if w > 32:
            water(a, 2, 6, 13, 22)
        palm(a, w - 6, h - 4, 13)
        return
    if v == 5 or (dawn and v == 1):
        a.land()
        # A rooftop mixing desk on the radio studio.
        a.box(3, 5, w - 6, h - 7, '#4b3351', INK)
        a.box(5, 6, w - 10, h - 11, '#372b50', a.lights[1])
        for i in range(7, w - 8, 4):
            hh = a.r.randint(2, 10)
            a.box(i, h - 8 - hh, 2, hh, '#48cdbb')
            a.box(i, h - 8 - hh, 2, 2, '#fcb664')
        mast(a, w - 10, min(h - 5, 18), 15)
        if w >= 48:
            sign(a, 9, 9, 'FM', '#ffa462')
        return
    if v == 6 or (dawn and v == 2):
        # Pool on a hotel roof. The border is continuous so players never
        # mistake it for a street through the block.
        a.box(2, 2, w - 4, h - 4, '#af5463' if dawn else '#374576', INK)
        a.box(5, 4, w - 10, h - 10, '#22a6b0', '#abe6dc')
        for y in range(6, h - 8, 4):
            a.box(7, y, 5, 1, '#68c8ca')
            a.box(w - 13, y + 1, 6, 1, '#1885aa')
        for i in range(6, w - 7, 7):
            a.box(i, h - 5, 5, 1, '#ffb670')
        palm(a, 7, h - 5, 14)
        return
    block(a, v, shop=zone == 'commercial')


def lot(region, name, zone, w, h, v, facing=None):
    a = Lot(region, w * T, h * T, name)
    if region in ('neon', 'sun'):
        boulevard(a, zone, v, facing)
    elif region == 'harbor':
        harbor(a, zone, v)
    elif region == 'mesa':
        mesa(a, zone, v)
    else:
        woods(a, zone, v)
    return a


def build_city_tiles(region):
    """Produce identical tile IDs across regions, including multi-tile lots."""
    tiles, pieces, roads = [], [], {}
    for mask, corners in road_combos():
        count = 4 if mask in (U | D, L | R) else 1
        roads[f'{mask},{corners}'] = list(range(len(tiles), len(tiles) + count))
        tiles.extend(road_tile(region, mask, corners, v) for v in range(count))

    def add(name, zone, w, h, v, **options):
        a = lot(region, name, zone, w, h, v, options.get('faces'))
        ids = []
        for y in range(0, a.h, T):
            for x in range(0, a.w, T):
                ids.append(len(tiles))
                tiles.append(Art.from_image(a.im.crop((x, y, x + T, y + T))))
        pieces.append(dict(name=name, zone=zone, w=w, h=h, tiles=ids, **options))

    for zone in ('downtown', 'commercial', 'industrial'):
        for w, h in ((1, 1), (2, 1), (1, 2), (2, 2)):
            for v in range(8):
                add(f'{zone}_{w}x{h}_{v}', zone, w, h, v)
    for facing in 'UDLR':
        for v in (1, 2, 4):
            add(f'house_{facing}_{v}', 'residential', 1, 1, v, faces=facing)
        add(f'villa_{facing}', 'residential', 2, 1, 5, faces=facing)
    for v in (0, 3, 6):
        add(f'garden_{v}', 'residential', 1, 1, v, back=True)
        for zone in ('farm', 'forest'):
            add(f'{zone}_{v}', zone, 1, 1, v)
    for w, h in ((1, 1), (1, 2), (2, 1)):
        add(f'grove_{w}x{h}', 'park', w, h, 0)
    add('playground', 'park', 1, 1, 2)
    add('pond', 'park', 2, 2, 5)
    add('fountain', 'park', 2, 2, 4)
    add('field', 'farm', 2, 2, 2)
    add('meadow', 'farm', 2, 1, 1)

    base = Lot(region, T, T, 'base')
    base.land()
    tiles.append(base)
    return tiles, {'roads': roads, 'pieces': pieces, 'ground': len(tiles) - 1}

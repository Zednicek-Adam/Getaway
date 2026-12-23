"""The nine hero cars, the reward cars and the everyday ones. Each function builds one Model."""
import numpy as np

from veh_core import Model

CARS = {}


def car(f):
    CARS[f.__name__] = f
    return f


def seam(m, x, z0, z1, name='p1line', y=None):
    """A door gap down the side."""
    y = m.W / 2 - 1.4 if y is None else y
    w = .13 if m.big else .34
    m.paint(m.sbox(x - w, x + w, y, 99, z0, z1), name, ['p1', 'p2', 'p1hot', 'p2hot', 'white', 'voss', 'steel'])
    if m.big and x < 2:        # the garage portrait shows the door handle too
        m.add(m.sbox(x + .9, x + 2.7, y, m.W / 2 + .1, z1 - 1.5, z1 - 1.05), 'chrome')


def grille(m, x, w, z0, z1, name='black'):
    m.paint(m.box(x, 99, -w, w, z0, z1), name)


def plate(m, z=4.2, x=None):
    m.paint(m.box(-99, (-m.L / 2 + 1.2) if x is None else x, -1.6, 1.6, z - .7, z + .7), 'white')


def bonnet_line(m, x0, x1, y0, y1, zmin, name='p1line'):
    """Two creases running along the bonnet."""
    t = (m.X - x0) / (x1 - x0)
    m.paint((m.X > x0) & (m.X < x1) & (np.abs(m.A - (y0 + (y1 - y0) * t)) < .36) & (m.Z > zmin), name, ['p1', 'p2'])


# ------------------------------------------------------------------ heroes
def wren_shape(m, body='p1', glass='glass', hi='glasshi', wide=0.0):
    """Late 70s coupe: long bonnet, short cabin set back, kicked-up tail."""
    L, W = m.L, m.W
    m.cabin(-12.4, -7.6, .6, 5.4, 6.6, m.H, W / 2 - 1.0, W / 2 - 2.9, body, pillars=(-6.1,), glass=glass, hi=hi, top=.82)
    m.hull([(-L / 2, 6.9), (-L / 2 + 1, 8.0), (-12, 7.9), (-4, 7.4), (4, 7.6), (12, 6.9), (L / 2 - 1.2, 6.3), (L / 2, 5.4)], body, zb=1.7, nr=9, nf=7)


@car
def wren():
    m = Model('wren', 34, 17, 12)
    wren_shape(m)
    # one broad stripe from nose to tail over the roof (everything on a car is
    # symmetrical: the west-facing half of the circle is a mirror image)
    m.paint((m.A < 1.9) & (m.Z > 5.6) & ((m.X > -14) | (m.X < -16)), 'p2hot', 'p1')
    m.wheels((-10.4, 10.6), 3.3, 2.8)
    seam(m, 4.4, 3, 7.2); seam(m, -5.6, 3, 7.4)
    grille(m, 15.6, 6.8, 3.6, 6.0)
    m.bumper(16.6, 2.9); m.bumper(-16.5, 3.4)
    m.head(16.3, 5.8, 5.4, 1.75, rx=1.3)
    m.tail(-16.6, 5.4, 6.0, 2.1, .9)
    plate(m)
    m.add(m.ell(5.2, 8.3, 8.6, .8, .9, .7, True), 'chrome')
    m.add(m.rbox(-17, -14.8, -7, 7, 8.0, 9.4, .4), 'p1')     # ducktail
    m.paint(m.sbox(-6, 5, 7.6, 99, 3.0, 3.8), 'p2hot', 'p1')
    return m


@car
def blackout():
    m = Model('blackout', 36, 18, 11)
    L, W = 36, 18
    m.cabin(-12.6, -7.6, 1.0, 6.4, 6.0, 11, W / 2 - 1.5, W / 2 - 3.5, 'p1', pillars=(-5.8,), glass='glassblk', hi='glassblkhi', top=.82)
    m.hull([(-18, 6.9), (-17, 7.8), (-12, 7.5), (-4, 6.8), (4, 7.0), (12, 6.6), (16.6, 5.9), (18, 4.8)], 'p1', zb=1.4, nr=9, nf=7, W=W - 1.6)
    # wide arches
    for x in (-10.8, 11):
        m.add((((m.X - x) / 5.6) ** 2 + ((m.Z - 2.6) / 4.7) ** 2 <= 1) & (m.A < W / 2) & (m.A > 5.5) & (m.Z > 1.4), 'p1')
    m.wheels((-10.8, 11), 3.5, 3.0, hub='hubgold')
    seam(m, 4.6, 3, 6.8); seam(m, -5.2, 3, 6.9)
    grille(m, 16.6, 7, 3.0, 5.4)
    # the gold line: along the shoulder, round the tail and across the nose
    m.paint((np.abs(m.Z - 5.2) < .42) & (m.A > W / 2 - 2.2) & (np.abs(m.X) < 5.6), 'goldline')
    m.paint((np.abs(m.Y) > .9) & (np.abs(m.Y) < 1.75) & (m.X > 6.8) & (m.Z > 5.6), 'goldline', 'p1')
    m.paint((m.X < -16.9) & (np.abs(m.Z - 6.3) < .5) & (m.A < 4.4), 'goldline')
    m.head(17.2, 6.0, 4.8, 1.7, rx=1.2)
    m.tail(-17.5, 6.3, 6.2, 1.6, .8)
    m.add(m.rbox(-18, -15.6, -8, 8, 8.2, 9.1, .4), 'p1')
    m.add(m.rbox(17, 18.2, -8, 8, 1.4, 2.4, .4), 'trim')
    m.paint((m.A < 1.75) & (m.A > .9) & (m.X < -12.4) & (m.X > -15.4) & (m.Z > 6), 'goldline', 'p1')
    return m


@car
def barge():
    m = Model('barge', 38, 19, 16)
    L, W = 38, 19
    # cab sits far forward, blunt nose
    m.cabin(-2.6, -1.8, 9.2, 12.6, 8.6, 16, W / 2 - 1.0, W / 2 - 2.4, 'p1', roof='p2', pillars=(3.2,), top=.8, crown=.8)
    m.hull([(-19, 8.6), (-3, 8.7), (12, 9.1), (17.4, 8.6), (19, 7.6)], 'p1', zb=2.4, nr=14, nf=9, n=6)
    # the bed
    m.cut(m.box(-17.4, -4.0, -7.4, 7.4, 5.2, 20))
    m.paint(m.box(-17.6, -3.8, -7.5, 7.5, 4, 5.3), 'wood3')
    for y in (-5, -2.5, 0, 2.5, 5):
        m.paint(m.box(-17.4, -4, y - .3, y + .3, 4, 5.3), 'wood4')
    m.paint(m.sbox(-19, 18.4, W / 2 - 1.4, 99, 0, 5.4), 'p2', 'p1')
    # buoy and coil of rope
    d = np.sqrt((m.X + 7.4) ** 2 + m.Y ** 2)
    m.add((d - 3.0) ** 2 + (m.Z - 8.4) ** 2 < 1.8 ** 2, 'red3')
    an = np.arctan2(m.Y, m.X + 7.4) + .78
    m.paint((np.abs(np.sin(an * 2)) < .42) & m.box(-13, -2, -8, 8, 6.6, 12), 'whitewall', 'red3')
    d = np.sqrt((m.X + 14.3) ** 2 + m.Y ** 2)
    m.add((d - 2.1) ** 2 + ((m.Z - 6.4) * .7) ** 2 < 1.05 ** 2, 'ropes')
    m.wheels((-11.6, 11.6), 3.7, 3.0)
    seam(m, 9.8, 3.6, 8.6); seam(m, 1.0, 3.6, 8.6)
    grille(m, 18, 5.2, 4.6, 7.4, 'chrome')
    for y in (-3.5, -1.2, 1.2, 3.5):
        m.paint(m.box(18, 99, y - .5, y + .5, 4.6, 7.4), 'black')
    m.bumper(18.7, 3.2, h=1.0); m.bumper(-18.8, 3.4)
    m.head(18.2, 7.0, 6.2, 1.8, rx=1.4)
    m.tail(-18.8, 8.0, 6.6, 1.0, 1.3)
    plate(m, 5.4)
    m.add(m.ell(11, 9.6, 10.2, .8, .9, 1.1, True), 'chrome')
    return m


@car
def husky():
    m = Model('husky', 32, 18, 14)
    L, W = 32, 18
    m.cabin(-14.6, -12.2, 2.0, 6.0, 7.8, 13, W / 2 - 1.4, W / 2 - 2.8, 'p1', pillars=(-3.4, -9.6), top=.8, crown=.4)
    m.hull([(-16, 7.4), (-15, 8.4), (-4, 8.4), (5, 8.4), (14.4, 7.5), (16, 6.2)], 'p1', zb=2.0, nr=12, nf=11, n=6, W=W - 1)
    for x in (-9.6, 10):
        m.add(m.rbox(x - 5, x + 5, -W / 2, W / 2, 2.4, 7.4, 1.2), 'p1')
    # livery: second colour below, blocks on the bonnet
    m.paint(m.sbox(-16, 16, 6, 99, 0, 4.6), 'p2')
    m.paint((m.X > 6.2) & (m.X < 14.4) & (m.Z > 6.2) & (m.A < 5.4 - (m.X - 6) * .22), 'p2hot', 'p1')
    m.wheels((-9.6, 10), 3.6, 3.0, hub='hubgold')
    seam(m, 5.0, 3, 8); seam(m, -3.4, 3, 8)
    # roof scoop
    m.add(m.rbox(-1.2, 1.6, -2.6, 2.6, 12.4, 14.4, .7), 'p1')
    m.paint(m.box(.9, 3, -2, 2, 12.8, 14), 'black')
    # skis along the left half of the roof
    for y, k in ((-4.4, 'redhot'), (4.4, 'redhot')):
        m.add(m.rbox(-15, 4.0, y - .72, y + .72, 13.6, 14.6, .3), k)
        m.add(m.ell(4.8, y, 14.6, 1.4, .62, .8), k)
    m.add(m.sbox(-10.8, -9.6, 3.4, 5.4, 12.6, 13.7), 'trim'); m.add(m.sbox(-2.6, -1.4, 3.4, 5.4, 12.6, 13.7), 'trim')
    # four spotlights across the nose
    m.add(m.rbox(14.8, 15.9, -6.6, 6.6, 7.0, 7.9, .4), 'trim')
    for y in (2.0, 5.2):
        m.add(m.ell(15.6, y, 8.6, 1.0, 1.65, 1.6, True), 'trim')
        m.head(16.1, y, 8.6, 1.3, rx=.9)
    grille(m, 14.8, 7, 4.4, 6.4)
    m.add(m.rbox2(15.6, 6.4, 5.4, .8, 1.3, .8), 'head')
    m.bumper(15.6, 3.0, 'trim', h=1.0)
    m.tail(-15.8, 6.8, 6.2, 1.3, 1.2)
    m.add(m.rbox(-16.4, -13.4, -7, 7, 12.6, 13.6, .4), 'p2')    # tailgate spoiler
    m.add(m.sbox(-14.2, -13.4, 5.8, 8.8, .5, 3.6), 'red3')      # mudflaps
    m.add(m.sbox(5.2, 6.0, 5.8, 8.8, .5, 3.2), 'red3')
    plate(m, 4.6)
    return m


@car
def anvil():
    m = Model('anvil', 37, 19, 12)
    L, W = 37, 19
    m.cabin(-13.4, -7.4, -.6, 4.0, 7.2, 12, W / 2 - 1.4, W / 2 - 3.4, 'p1', pillars=(-5.6,), top=.8)
    m.hull([(-18.5, 7.6), (-17.4, 8.6), (-12, 8.6), (-4, 7.9), (4, 8.1), (15, 7.9), (17.6, 7.4), (18.5, 6)], 'p1', zb=1.8, nr=10, nf=10, n=5)
    # orange: twin stripes and lower flanks
    m.paint((m.A < 3.3) & (m.Z > 6), 'p2hot', 'p1')
    m.paint(m.sbox(-16.5, 5, 8, 99, 5.2, 6.6) & (m.Z < 6.7 - (m.X + 16) * .03), 'p2hot', 'p1')
    # bonnet scoop
    m.add(m.rbox(5.0, 12.6, -3.0, 3.0, 7, 10.8, 1.0), 'black')
    m.paint(m.box(11.4, 13, -2.4, 2.4, 8.4, 10.2), 'black')
    m.add(m.rbox(6.4, 10.4, -1.7, 1.7, 9, 11.8, .6), 'steel')
    m.wheels((-11.2, 11.4), 3.6, 3.4, hub='hubdark')
    seam(m, 3.6, 3.6, 8); seam(m, -5.4, 3.6, 8)
    # side pipes, hot at the end
    m.add(m.cylx(W / 2 + .1, 2.4, .85, -6.6, 6.8, True), 'chrome')
    m.add(m.cylx(W / 2 + .2, 2.4, 1.0, -7.4, -4.6, True), 'fire')
    grille(m, 17.4, 8, 4.4, 7)
    m.head(18.0, 6.6, 5.8, 1.5, rx=1.1)
    # ram bumper
    m.add(m.rbox(18.2, 20.0, -8.6, 8.6, 1.8, 4.6, .8), 'steel')
    for y in (-5.6, 0, 5.6):
        m.paint(m.box(18, 22, y - .5, y + .5, 1, 5), 'steelline')
    m.tail(-18.2, 5.6, 6.4, 2.6, .8)
    m.bumper(-18.4, 3.4, 'trim')
    m.add(m.rbox(-18.4, -15.6, -8, 8, 8.8, 9.7, .4), 'p1')
    return m


@car
def flamingo():
    m = Model('flamingo', 35, 19, 10)
    L, W = 35, 19
    m.cabin(-10.5, -3.8, .4, 9.6, 5.2, 9.6, W / 2 - 2.6, W / 2 - 5.0, 'p1', top=.86, pillars=(-1.8,), pil=.7, rear=False)
    m.hull([(-17.5, 6.6), (-15, 7.4), (-8, 7.2), (0, 6.3), (8, 5.3), (15, 3.4), (17.5, 2.4)], 'p1', zb=1.2, nr=12, nf=5, n=5, W=W - .6)
    for x in (-10.6, 10.4):
        m.add((((m.X - x) / 5.4) ** 2 + ((m.Z - 2.4) / (5.2 if x < 0 else 4.9)) ** 2 <= 1) & (m.A < W / 2) & (m.A > 6) & (m.Z > 1.2), 'p1')
    # engine cover louvres
    m.paint((m.X < -5.5) & (m.X > -13.5) & (m.A < 3.6) & (m.Z > 6), 'trim')
    for x in (-7.4, -9.4, -11.4):
        m.paint((np.abs(m.X - x) < .55) & (m.A < 3.6) & (m.Z > 6), 'p1line')
    # intake behind the door, black sill
    m.paint(m.sbox(-6.6, -3.0, 7.4, 99, 3.2, 6.0), 'black')
    m.paint(m.sbox(-6, 6, 7, 99, 0, 2.2), 'trim')
    m.paint((m.X > 8.6) & (np.abs(m.A - 2.4 - (17 - m.X) * .16) < .4), 'p1line', 'p1')
    m.wheels((-10.6, 10.4), 3.2, 3.0, hub='hub', arch=.6)
    seam(m, 4.6, 2.6, 5.8)
    m.paint((m.X > 15.4) & (m.A < 6.4) & (m.Z < 2.6), 'black')
    m.head(15.0, 6.2, 3.7, 1.2, rx=1.1, ry=1.6, rz=.7)
    m.tail(-17.2, 5.2, 5.2, 3.0, .7)
    m.paint(m.box(-19, -16.6, -7.4, 7.4, 2.6, 4.2), 'black')
    # big wing on two posts
    m.add(m.sbox(-15.6, -14.0, 5.4, 6.2, 6, 10.4), 'trim')
    m.add(m.rbox(-17.6, -13.4, -9.3, 9.3, 9.8, 10.9, .45), 'p2')
    m.add(m.sbox(-17.8, -13.2, 8.7, 9.5, 8.8, 11.4), 'p1')
    # neon underneath: a thin tube along the sill
    m.add(m.cylx(W / 2 - 1.0, 1.0, .5, -6.2, 6.4, True), 'neonpink')
    return m


@car
def sundae():
    m = Model('sundae', 36, 18, 10)
    L, W = 36, 18
    m.hull([(-18, 7.4), (-17, 8.6), (-13, 8.1), (-6, 7.3), (4, 7.4), (12, 7.5), (16.4, 7.0), (18, 5.6)], 'p1', zb=1.8, nr=8, nf=7, n=4)
    # fins
    m.add((m.X < -8) & (m.X > -18) & (np.abs(m.A - 7.6) < .85) & (m.Z > 6) & (m.Z < 7.6 + (-8 - m.X) * .24), 'p1')
    # two-tone sweep on the side, cream
    m.paint((m.A > 6.6) & (m.Z < 6.0 - np.clip(m.X, -4, 8) * .16) & (m.X < 9) & (m.Z > 2.4), 'p2', 'p1')
    # cockpit
    cock = ((np.abs(m.X + 3.4) / 7.4) ** 5 + (m.A / 6.6) ** 5 <= 1)
    m.cut(cock & (m.Z > 4.6))
    m.paint(cock & (m.Z > 3.5), 'red2')
    for x in (-1.2, -8.2):
        m.add(m.rbox(x - 2.4, x + .4, -6, 6, 3.8, 6.0, .7), 'red3')
        m.add(m.rbox(x - 3.0, x - 1.4, -6, 6, 4.4, 8.4, .7), 'red3')
        m.paint(m.box(x - 4, x + 1, -.4, .4, 4, 9), 'red2')
    # screen
    t = (m.Z - 7) / 3.6
    xs = 5.2 - t * 1.9 - (m.A / 7) ** 2 * 1.4
    scr = (np.abs(m.X - xs) < .55) & (m.A < 7.0) & (m.Z > 6.4) & (m.Z < 10.6)
    m.add(scr, 'glasshi')
    m.paint(scr & ((m.Z > 9.9) | (m.A > 6.3)), 'chrome')
    # board sticking out over the back
    k = (m.X + 13) / 9.6
    bw = 2.7 * np.sqrt(np.clip(1 - np.abs(k) ** 2.6, 0, 1))
    zb = 8.9 + (-m.X - 13) * .10
    m.add((m.A < bw) & (np.abs(m.Z - zb) < .75), 'gold3')
    m.paint((m.A < .8) & (np.abs(m.Z - zb) < .9) & (m.X < 1) & (m.X > -24), 'redhot', 'gold3')
    m.add(m.rbox(-22.4, -20.4, -.5, .5, 6.6, 9.2, .3), 'redhot')
    m.wheels((-10.6, 10.8), 3.3, 2.6, wall=True, hub='hub', hubr=.42)
    seam(m, 4.4, 3, 7)
    m.paint(m.box(17, 99, -6, 6, 3.4, 5.2), 'chrome')
    m.bumper(17.6, 2.9, h=1.0); m.bumper(-17.6, 3.2, h=1.0)
    m.head(17.0, 6.6, 5.8, 1.6, rx=1.3)
    m.tail(-17.6, 7.4, 7.4, .9, 1.4)
    return m


@car
def coyote():
    m = Model('coyote', 31, 20, 15)
    L, W = 31, 20
    # tub
    m.hull([(-9, 6.6), (-4, 7.2), (4, 7.6), (10, 6.9), (14, 5.4), (15.2, 4.2)], 'p1', zb=2.8, L0=-9, L1=15.4, W=11.5, nr=9, nf=3.4, n=4)
    m.cut(m.rbox(-7.4, 3.2, -4.2, 4.2, 4.4, 12, .8))
    m.paint(m.box(-7.6, 3.4, -4.4, 4.4, 3, 4.6), 'ink3')
    for y in (-2.1, 2.1):
        m.add(m.rbox(-5.6, -2.0, y - 1.7, y + 1.7, 4, 6.2, .5), 'ink4')
        m.add(m.rbox(-6.8, -5.0, y - 1.7, y + 1.7, 4.2, 9.6, .6), 'ink4')
    m.paint((m.X > 5) & (m.A < 1.7) & (m.Z > 5), 'p2hot', 'p1')
    m.add(m.rbox(-9, 8, -9.4, 9.4, 2.8, 3.8, .4) & (m.A > 5.2) & (m.X > -4.6) & (m.X < 5.2), 'trim')
    # fat open wheels with arches
    m.wheels((-9.6, 10.2), 4.6, 4.2, hub='hubgold', arch=0, hubr=.45, out=0)
    for x in (-9.6, 10.2):

        m.add(m.box(x - .7, x + .7, -8, 8, 4, 5.2), 'steel')
    for x, r in ((10.2, 4.6),):
        d = np.sqrt((m.X - x) ** 2 + (m.Z - r) ** 2)
        m.add((d > r + .5) & (d < r + 1.6) & (m.A > 5.2) & (m.A < 7.9) & (m.Z > r + 1.0), 'p1')
    d = np.sqrt((m.X + 9.6) ** 2 + (m.Z - 4.6) ** 2)
    m.add((d > 5.1) & (d < 6.2) & (m.A > 5.2) & (m.A < 7.9) & (m.Z > 5.8), 'p1')
    # engine hanging out at the back
    m.add(m.rbox(-14.6, -8.6, -3.4, 3.4, 3.4, 8.2, .8), 'steel')
    for x in (-13.6,):
        m.paint(m.box(x - .4, x + .4, -4, 4, 3, 9), 'black')
    m.add(m.cylx(3.6, 7.4, .9, -16.4, -9, True), 'chrome')
    m.add(m.cylz(-11.4, 0, 2.1, 8, 10), 'redhot'); m.paint(m.cylz(-11.4, 0, .8, 9.6, 11), 'chrome')
    # cage
    r = .62
    for p, q in (((5.0, 5.0, 7), (1.4, 4.2, 14.2)), ((1.4, 4.2, 14.2), (-6.6, 4.2, 14.2)), ((-6.6, 4.2, 14.2), (-9.4, 4.6, 6.4)), ((-6.6, 4.2, 14.2), (-6.8, 4.8, 6))):
        m.add(m.rod(p, q, r, True), 'p2')
    for x in (1.4, -6.6):
        m.add(m.rod((x, -4.2, 14.2), (x, 4.2, 14.2), r), 'p2')
    # lamps: two on the nose, a bar on the cage
    m.add(m.ell(13.6, 3.6, 7.0, 1.2, 1.6, 1.6, True), 'chrome')
    m.head(14.2, 3.6, 7.1, 1.25, rx=1.0)
    m.add(m.ell(2.0, 2.6, 15.0, 1.0, 1.4, 1.2, True), 'head')
    m.tail(-9.6, 7.4, 9.9, 1.0, .7)
    m.add(m.rod((15.2, -4.4, 4), (15.2, 4.4, 4), .7), 'p2')
    # whip and flag
    m.add(m.rod((-13.6, 0, 8), (-14.6, 0, 18), .32), 'steelline')
    m.add(m.box(-17.8, -14.4, -.4, .4, 15.8, 18), 'redhot')
    return m


@car
def orchid():
    m = Model('orchid', 33, 17, 12)
    L, W = 33, 17
    m.hull([(-16.5, 5.6), (-14.6, 8.2), (-9, 9.2), (0, 8.6), (8, 7.6), (14, 6.0), (16.5, 4.2)], 'p1', zb=1.6, nr=4.4, nf=3.8, n=3.2, smooth=1.6)
    # the glass bubble runs from nose to tail
    hw = (W / 2 - 1.6) * np.maximum(1 - np.abs((m.X + 1.6) / 12.6) ** 2.6, 0) ** .5
    zt = m.along([(-14, 7), (-9, 10.6), (-3, 12), (2, 11.4), (7, 9.2), (11, 7)], 1.6)
    bub = (m.A / np.maximum(hw, .3)) ** 2.6 + (np.maximum(m.Z - 6, 0) / np.maximum(zt - 6, .3)) ** 2.4 <= 1
    bub = bub & (hw > .5) & (m.Z > 6)
    m.add(bub & (m.m == 0), 'glass')
    m.paint((np.abs(m.Y + 1.2 - (m.X) * .28) < .8) & (m.X > 1) & (m.Z > 7), 'glasshi', 'glass')
    m.paint((m.A < 4.2) & (m.X < .5) & (m.X > -9.5) & (m.Z > 10.0), 'p2', 'glass')
    m.paint((np.abs(m.X + 3.8) < .6) & (m.Z > 8), 'p1hot', ['glass', 'glasshi'])
    m.wheels((-9.4, 8.8), 3.1, 2.6, track=7.9, hub='white', hubr=.62)
    seam(m, 3.0, 3, 7.4)
    # one unbroken line of light round the belt
    zl = 6.0 - .02 * m.X
    m.paint((np.abs(m.Z - zl) < .42) & (m.X > 13.4), 'headcold', 'p1')
    m.paint((np.abs(m.Z - zl) < .42) & (m.X > -12) & (m.X <= 13.4), 'cold', 'p1')
    m.paint((np.abs(m.Z - zl) < .6) & (m.X <= -12), 'tail', 'p1')
    m.lights['head'] += [[15.6, -4.6, 5.4], [15.6, 4.6, 5.4]]
    m.lights['tail'] += [[-15.8, -4.6, 5.8], [-15.8, 4.6, 5.8]]
    m.add(m.ell(14.4, 5.2, 5.4, 1.5, 1.4, .8, True) & (m.m > 0), 'headcold')
    m.soft = 1.0
    return m


# ------------------------------------------------------------------ rewards
@car
def hotrod():
    m = Model('hotrod', 34, 18, 13)
    m.cabin(-12.0, -10.4, -1.6, -.4, 7.0, 13, 6.2, 5.2, 'p1', pillars=(-6.6,), top=.78, crown=.8)
    m.hull([(-17, 6.0), (-15, 8.2), (-11, 8.6), (0, 7.8), (4, 7.6)], 'p1', zb=2.2, L0=-17, L1=4.4, W=14.5, nr=3.6, nf=14, n=4)
    # narrow nose with the grille shell, open engine between
    m.add(m.rbox(3.5, 14, -2.6, 2.6, 2.4, 4.4, .5), 'dark')
    m.add(m.rbox(3.6, 11.8, -2.8, 2.8, 4, 8.2, .6), 'dark')
    for x in (5, 7.2, 9.4):
        m.add(m.rod((x, 2.6, 6.6), (x - .6, 6.6, 4.6), .7, True), 'chrome')
        pass
    m.add(m.cylx(6.8, 3.8, .95, -4.6, 9.6, True), 'chrome')
    m.add(m.cylz(7.2, 0, 2.3, 8, 10.4), 'chrome')
    m.paint(m.cylz(7.2, 0, 1.2, 10, 11), 'black')
    m.add(m.rbox(12.2, 14.4, -3.4, 3.4, 3, 9.4, .9), 'chrome')
    m.paint(m.box(13.9, 15, -2.4, 2.4, 3.8, 8.6), 'black')
    # flames licking back from the cowl
    f = np.abs(((m.A * .52) % 2.2) - 1.1)
    m.paint((m.X > -4.6 + f * 4.4) & (m.X < 5) & (m.m == m.id['p1']), 'p2hot', 'p1')
    m.wheels((-10.6,), 4.4, 4.2, hub='hub', arch=0, hubr=.5)
    m.wheels((11.6,), 3.3, 2.4, hub='hub', arch=0)
    m.add(m.box(11, 12.2, -7.5, 7.5, 2.8, 3.8), 'chrome')
    m.head(12.6, 5.0, 6.8, 1.5, rx=1.3)
    m.tail(-16.6, 4.4, 6.0, 1.1, 1.0)
    return m


def van_box(m, x0, xf_top, xf_bot, zroof, zb, body='p1', roof=None, r=1.8, w=None, z_belt=None):
    """A one-box body with a leaning front."""
    w = (w or m.W) / 2
    t = (m.Z - zb) / (zroof - zb)
    front = np.where(m.Z < (z_belt or 0), xf_bot, xf_bot + (xf_top - xf_bot) * np.clip((m.Z - (z_belt or zb)) / (zroof - (z_belt or zb)), 0, 1))
    qx = np.maximum(x0 - m.X, m.X - front) + r
    qy = m.A - w + r
    qz = np.maximum(zb - m.Z, m.Z - zroof) + r
    k = (np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2 <= r * r)
    m.add(k, body)
    if roof:
        m.paint(k & (m.Z > zroof - 1.6), roof)
    m.front = front
    return k


def glaze(m, z0, z1, side=(), pillar=1.5, rear=None, depth=1.2, glass='glass', hi='glasshi', w=None, windscreen=True):
    """Windows on a one-box body: windscreen, side panes [(x0, x1)], rear pane."""
    w = (w or m.W) / 2
    if windscreen:
        k = (m.X > m.front - depth - .4) & (m.A < w - pillar) & (m.Z > z0) & (m.Z < z1)
        m.paint(k, glass)
        s = m.Y + (m.Z - z0) * .8
        m.paint(k & (s > -w * .4) & (s < -w * .4 + 2.6), hi)
    for a, b in side:
        k = m.sbox(a, b, w - 1.0, 99, z0, z1)
        m.paint(k, glass)
        m.paint(m.sbox(b - 1.3, b, w - 1.0, 99, z0 + (z1 - z0) * .45, z1), hi)
    if rear is not None:
        m.paint(m.box(-99, -m.L / 2 + 1.2, -w + pillar + .4, w - pillar - .4, rear, z1), glass)


@car
def kei():
    m = Model('kei', 25, 14, 15)
    van_box(m, -12.5, 7.6, 12.2, 15, 1.8, 'p1', roof='p2', r=1.7, z_belt=7.6)
    glaze(m, 8.4, 13, [(-10.6, -5.4), (-4.4, .6), (1.6, 7.4)], rear=8.4)
    m.paint(m.sbox(-13, 13, 6, 99, 6.2, 7.2), 'p2hot', 'p1')
    m.wheels((-7.6, 7.8), 2.9, 2.2)
    m.head(12.0, 4.6, 5.6, 1.4, rx=1.0)
    m.paint(m.box(11, 99, -2.8, 2.8, 5.0, 6.0), 'black')
    m.paint(m.box(-99, 99, -99, 99, 0, 3.0), 'trim', ['p1'])
    m.tail(-12.2, 5.2, 6.0, .8, 1.3)
    plate(m, 5)
    return m


@car
def scoops():
    m = Model('scoops', 37, 19, 24)
    van_box(m, -18.5, 11.4, 17.6, 15.6, 2.2, 'p1', roof='p2', r=1.8, z_belt=8.8)
    glaze(m, 9.4, 13.8, [(6.6, 11.6)], rear=9.6)
    # hatch with a striped awning on both sides
    m.paint(m.sbox(-12, 3.6, 8.4, 99, 8.4, 13), 'warmwin')
    m.paint(m.sbox(-13, 4.6, 8.4, 99, 7.4, 8.4), 'chrome')
    aw = (m.X > -13.4) & (m.X < 5) & (m.A > 8.6) & (m.A < 12) & (np.abs(m.Z - (15.0 - (m.A - 8.6) * .75)) < .6)
    m.add(aw, 'whitewall')
    m.paint(aw & (np.floor((m.X + 40) / 2.1) % 2 == 0), 'pink4')
    m.paint(m.sbox(-19, 19, 8, 99, 4.6, 6.4), 'p2', 'p1')
    m.wheels((-11, 11), 3.5, 2.8, wall=True, hubr=.4)
    # the cone, lying back a little so that it reads from above
    ax0, az0, ax1, az1 = 1.6, 15.8, -8.6, 18.6
    d = np.array([ax1 - ax0, az1 - az0]); ln = np.hypot(*d); d = d / ln
    t = (m.X - ax0) * d[0] + (m.Z - az0) * d[1]
    q = np.sqrt((-(m.X - ax0) * d[1] + (m.Z - az0) * d[0]) ** 2 + m.Y ** 2)
    m.add((t > 0) & (t < ln) & (q < .5 + t / ln * 3.3), 'rust4')
    m.paint((t > 0) & (t < ln) & ((np.abs((t + m.Y * 1.0) % 2.7 - 1.35) < .42)), 'rust3', 'rust4')
    m.add(m.ell(-9.8, 0, 19.2, 3.9, 4.2, 3.8), 'pink4')
    m.add(m.ell(-13.4, 0, 19.8, 3.4, 3.6, 3.4), 'whitewall')
    m.add(m.ell(-16.2, 0, 21.6, 1.3, 1.3, 1.3), 'redhot')
    m.head(17.2, 6.6, 6.0, 1.7, rx=1.2)
    m.paint(m.box(16.4, 99, -4, 4, 5.2, 6.8), 'chrome')
    m.bumper(17.6, 3.2)
    m.tail(-18.3, 7.6, 7, .9, 1.4)
    return m


@car
def limo():
    m = Model('limo', 56, 18, 12, R=4)
    L, W = 56, 18
    m.cabin(-22, -18, 9.4, 13.6, 7.0, 12, W / 2 - 1.1, W / 2 - 2.8, 'p1', pillars=(-13, -5, 3), top=.8, glass='glassblk', hi='glassblkhi')
    m.hull([(-28, 6.8), (-27, 7.8), (0, 7.8), (14, 7.8), (25, 7.2), (28, 6)], 'p1', zb=1.8, nr=16, nf=14, n=5)
    m.paint(m.sbox(-28, 28, 8, 99, 4.6, 5.4), 'chrome')
    m.paint(m.box(-13, -7, -3, 3, 11, 99), 'glassblk')
    m.wheels((-18.6, 19), 3.3, 2.6)
    for x in (-13, -5, 3, 12):
        seam(m, x, 2.6, 7.4)
    grille(m, 27, 3.4, 3.4, 6.4, 'chrome')
    m.bumper(27.5, 2.8); m.bumper(-27.5, 3.2)
    m.head(27.2, 6.2, 5.4, 1.4, rx=1.1)
    m.tail(-27.6, 6.4, 5.8, 1.8, .8)
    m.add(m.rod((-23, -3, 8), (-23, -3, 12.4), .3), 'steelline')
    return m


@car
def hearse():
    m = Model('hearse', 42, 18, 15)
    L, W = 42, 18
    m.cabin(-20.4, -18.4, 3.6, 8.0, 7.4, 15, W / 2 - 1.0, W / 2 - 2.0, 'p1', pillars=(-1.0, -4.4), top=.76, crown=.9)
    # curtains and scrollwork in the long side pane
    m.paint(m.sbox(-18, -5, 6, 99, 8, 13.6) & (m.m == m.id['glass']) & (np.abs((m.X + 11.4) / 6.4) ** 2 + ((m.Z - 8) / 4.2) ** 2 > 1), 'purple3')
    m.hull([(-21, 7.4), (-20, 8.0), (0, 8.2), (8, 8.2), (18, 7.6), (21, 6.2)], 'p1', zb=1.9, nr=14, nf=8, n=5)
    m.paint(m.sbox(-21, 21, 8, 99, 5.4, 6.1), 'chrome')
    # roof: raised panel with chrome rails
    m.add(m.sbox(-17, 2, 5.0, 5.8, 14.6, 16), 'chrome')
    m.paint(m.box(-15.6, 1, -2.6, 2.6, 14, 99), 'p2')
    m.paint((np.abs(m.X + 7.4) < 3.4) & (m.A < .7) & (m.Z > 14), 'chrome')
    m.paint((np.abs(m.X + 6.2) < .7) & (m.A < 1.9) & (m.Z > 14), 'chrome')
    m.wheels((-12.6, 13), 3.4, 2.6, wall=True, hubr=.44)
    seam(m, 6.4, 3, 7.6); seam(m, -2.6, 3, 7.6)
    m.add(m.rbox(19.6, 21.4, -2.8, 2.8, 3, 8.2, .6), 'chrome')
    for y in (-1.3, 0, 1.3):
        m.paint(m.box(21, 22, y - .3, y + .3, 3.6, 7.6), 'black')
    m.head(20.0, 5.8, 6.6, 1.7, rx=1.4)
    m.bumper(20.6, 2.8); m.bumper(-20.6, 3)
    m.tail(-20.7, 7.4, 6.6, .9, 1.5)
    return m


@car
def monster():
    m = Model('monster', 36, 24, 24)
    m.cabin(-3.6, -2.4, 4.6, 7.6, 15.6, 21.6, 7.4, 6.2, 'p1', pillars=(1.2,), top=.8)
    m.hull([(-16.5, 15.2), (-3, 15.4), (8, 15.6), (14.6, 15), (16.5, 13.6)], 'p1', zb=9.4, W=16.5, L0=-16.5, L1=16.5, nr=14, nf=9, n=6)
    m.cut(m.box(-15.2, -4.4, -6.4, 6.4, 12, 40))
    m.paint(m.box(-15.4, -4.2, -6.5, 6.5, 11, 12.2), 'ink3')
    # flames in the second colour
    f = np.abs(((m.Z * .5) % 2.0) - 1.0)
    m.paint((m.X > 5.6 - f * 7) & (m.A > 7) & (m.Z < 14.6) & (m.Z > 10), 'p2hot', 'p1')
    m.paint((m.X > 11 - np.abs((m.A % 4) - 2) * 2.0) & (m.Z > 14), 'p2hot', 'p1')
    for x in (-10.4, 10.4):
        m.add(m.box(x - 1, x + 1, -8, 8, 5.6, 7.4), 'steel')
        for dx in (-2.4, 2.4):
            m.add(m.rod((x + dx, 4.4, 6.2), (x + dx * .4, 6.0, 10.4), .6, True), 'goldhot')
    m.wheels((-10.4, 10.4), 6.9, 6.0, arch=0, hub='p2hot', hubr=.46, out=0)
    # chunky tread
    for x in (-10.4, 10.4):
        an = np.arctan2(m.Z - 6.9, m.X - x)
        d = np.sqrt((m.X - x) ** 2 + (m.Z - 6.9) ** 2)
        m.paint((d > 6.0) & (np.sin(an * 11 + (m.A > 9) * 3.14) > .35) & (m.A > 5.8), 'ink4', 'tyre')
    # roll bar with lamps
    m.add(m.rod((-4.6, 6.0, 14), (-4.6, 6.0, 23), .7, True), 'chrome')
    m.add(m.rod((-4.6, -6.0, 23), (-4.6, 6.0, 23), .7), 'chrome')
    for y in (2, 5):
        m.add(m.ell(-3.6, y, 23.6, 1.0, 1.2, 1.1, True), 'head')
    grille(m, 15.6, 4.6, 10.6, 13.4)
    m.head(15.8, 6.2, 12.6, 1.6, rx=1.1)
    m.bumper(16.2, 9.8, w=16)
    m.tail(-16.3, 7.0, 13, .8, 1.2)
    return m


@car
def racer():
    m = Model('racer', 36, 18, 9)
    m.hull([(-16, 5.6), (-13.6, 7.8), (-6, 7.9), (2, 7.2), (10, 6.6), (16, 5.6), (17.6, 4.4)], 'p1', zb=1.6, W=9, L0=-16.4, L1=17.6, nr=3, nf=2.8, n=2.8, smooth=1.2)
    m.cut(m.ell(-3.4, 0, 8.4, 3.6, 2.7, 3.6))
    m.paint(m.ell(-3.4, 0, 8.4, 4.1, 3.2, 4.1), 'ink2')
    m.add(m.rbox(-7.2, -5.4, -2.4, 2.4, 5, 9.2, .7), 'red2')
    # driver's helmet
    m.add(m.ell(-3.8, 0, 8.6, 1.8, 1.8, 2.0), 'whitewall'); m.paint(m.box(-3.2, 0, -2, 2, 8.0, 9.2), 'black', 'whitewall')
    # stripe, roundel
    m.paint((m.A < .9) & (m.X > 2) & (m.Z > 4), 'p2hot', 'p1')
    m.paint(((m.X - 6.6) ** 2 + m.Y ** 2 < 3.1 ** 2) & (m.Z > 4), 'whitewall', ['p1', 'p2hot'])
    nine = m.box(5.6, 8.6, -1.2, 1.2, 5, 99) & ~m.box(7.0, 7.9, -.42, .42, 5, 99)
    m.paint(((nine & (m.X > 6.4)) | m.box(4.4, 8.4, .5, 1.25, 5, 99)), 'inkhot', 'whitewall')
    
    k = ((m.X + .4) ** 2 / 3 + m.Y ** 2 / 7 < 1) & (m.X > -.4) & (m.Z > 6) & (m.Z < 9.2)
    m.add(k, 'glasshi')
    m.add(m.cylx(4.6, 4.4, .8, -17, -4, True), 'chrome')
    for x, w in ((-11, 3.6), (11.4, 2.8)):
        m.add(m.box(x - .45, x + .45, -8, 8, 3.2, 4.1), 'steel')
        m.add(m.rod((x - 3, 3, 4), (x, 7, 3.6), .4, True), 'steel')
        m.wheels((x,), 3.8 if x < 0 else 3.4, w, arch=0, hub='hub', out=0)
    m.paint((m.X > 16.0) & (m.A < 1.8), 'black')
    m.head(15.2, 2.9, 5.2, .9)
    m.tail(-16.0, 1.4, 5.0, .8, .7)
    return m


@car
def delta():
    m = Model('delta', 35, 19, 11)
    L, W = 35, 19
    m.cabin(-14.0, -4.8, 1.0, 8.6, 6.0, 11, W / 2 - 1.8, W / 2 - 4.4, 'steel', pillars=(-3.8,), top=.84, pil=.8)
    m.hull([(-17.5, 7.2), (-14, 7.6), (0, 6.9), (8, 6.3), (15, 4.8), (17.5, 3.8)], 'steel', zb=1.7, nr=20, nf=12, n=7)
    # louvres on the back
    for x in (-13.6, -11.8, -10.0, -8.2, -6.6):
        m.paint((np.abs(m.X - x) < .5) & (m.A < 4.8) & (m.Z > 7), 'black')
    m.paint(m.sbox(-18, 18, 7, 99, 0, 3.0), 'trim')
    m.paint(m.sbox(-18, 18, 8, 99, 5.3, 5.9), 'black')
    for x in (4.8, -4.2):
        seam(m, x, 3, 6.4)
        m.paint(m.sbox(x - .34, x + .34, 7.8, 99, 3, 6.4), 'steelline')
    m.paint((np.abs(m.A - 4.4) < .36) & (m.X > 8.4), 'steelline', 'steel')
    m.wheels((-10.6, 10.8), 3.3, 2.8)
    # glowing coils round the car, two vents at the back
    m.paint(m.sbox(-6.6, 7, 8.4, 99, 3.2, 4.0), 'cold')
    m.paint(m.box(16.9, 99, -8, 8, 3.0, 3.7), 'cold')
    for y in (4.6,):
        m.add(m.rbox(-18.6, -14.6, y - 2.0, y + 2.0, 6.4, 9.6, .8) , 'dark')
        m.add(m.rbox(-18.6, -14.6, -y - 2.0, -y + 2.0, 6.4, 9.6, .8), 'dark')
        m.paint(m.sbox(-19, -18, y - 1.2, y + 1.2, 7, 9), 'cold')
        m.paint(m.sbox(-17.0, -16.1, y - 1.4, y + 1.4, 9, 12), 'cold')
    m.add(m.rod((-15, -1.4, 8), (-15, 1.4, 8), 1.0), 'goldhot')
    grille(m, 16.8, 6.4, 4.0, 5.0)
    m.head(16.9, 6.6, 4.6, 1, rx=.9, ry=1.7, rz=.8)
    m.tail(-17.3, 7.4, 5.0, 1.4, .8)
    return m


@car
def bathtub():
    m = Model('bathtub', 28, 16, 14)
    # tub: thick rolled rim, one sloping end
    def tub(gx, gy, zt, zb):
        t = np.clip((m.Z - zb) / (zt - zb), 0, 1)
        lx0, lx1 = -9 - 3.4 * t - gx, 10.4 + 1.4 * t + gx
        mid, half = (lx0 + lx1) / 2, (lx1 - lx0) / 2
        hy = 5.0 + 1.6 * t + gy
        return (np.abs((m.X - mid) / half) ** 3.4 + (m.A / hy) ** 3.4 <= 1) & (m.Z > zb) & (m.Z < zt)
    m.add(tub(0, 0, 9.4, 2.8), 'p1')
    rim = tub(.9, .9, 10.2, -8) & (m.Z > 8.8)
    m.add(rim, 'p1')
    m.cut(tub(-1.4, -1.4, 13, 3) & (m.Z > 7.2))
    m.paint(tub(-1.3, -1.3, 13, 3) & (m.Z > 6), 'cyan4')
    for x, y, r in ((-6, -2.4, 1.7), (-3.4, 1.8, 2.0), (-7.4, 1.6, 1.8), (5.6, -2.8, 1.7), (-.6, -2.8, 1.5), (7.6, 1.4, 1.5)):
        m.add(m.ell(x, y, 7.6, r, r, 1.5), 'whitewall')
    # duck
    m.add(m.ell(2.4, 0, 9.2, 2.5, 2.0, 1.7), 'gold3'); m.add(m.ell(4.0, 0, 11.6, 1.6, 1.5, 1.5), 'gold3')
    m.add(m.ell(5.8, 0, 11.2, 1.0, .9, .55), 'redhot')
    m.add(m.ell(4.9, 0, 12.1, .5, 1.6, .5), 'inkhot')
    # shower
    m.add(m.rod((-12.2, 0, 8), (-12.2, 0, 17), .62), 'chrome'); m.add(m.rod((-12.2, 0, 16.6), (-8.6, 0, 16.4), .62), 'chrome')
    m.add(m.cylz(-8.4, 0, 2.0, 14.9, 16.2), 'chrome')
    m.add(m.rod((-12, 2.2, 10.4), (-12, 2.2, 11.6), .8, True), 'goldhot')
    m.wheels((-7.6, 8.2), 3.2, 2.6, arch=0, hub='goldhot')
    m.add(m.box(-8, -7, -6, 6, 2.6, 3.6), 'goldhot'); m.add(m.box(7.6, 8.6, -6, 6, 2.6, 3.6), 'goldhot')
    m.head(12.2, 3.2, 6.8, 1.35)
    m.tail(-12.0, 3.4, 6.2, .9, .9)
    return m


@car
def tuktuk():
    m = Model('tuktuk', 28, 16, 19)
    # tub: narrow nose, wide back
    hw = m.along([(-13, 7.2), (0, 7.2), (6, 5.6), (11, 3.2), (13.4, 1.6)], 1.0)
    m.hull([(-13, 8.6), (-8, 8.8), (2, 7.4), (8, 9.0), (12, 7.6), (13.4, 5)], 'p1', zb=2.4, hw=hw, L0=-13.4, L1=13.4, n=5)
    m.cut(m.sbox(-6.4, 5.2, 0, 99, 5.4, 15))
    m.paint(m.sbox(-6.6, 5.4, 0, 99, 4, 5.5), 'ink3')
    m.add(m.rbox(-10.6, -5.2, -6, 6, 5, 8.4, .8), 'red3'); m.add(m.rbox(-11.4, -9.6, -6, 6, 6, 12, .6), 'red3')
    m.add(m.rbox(0, 3, -2.2, 2.2, 5, 7.6, .6), 'red3')
    # windscreen and poles
    m.add(m.box(6.4, 7.2, -4.6, 4.6, 8, 15.6), 'glass'); m.paint(m.box(6, 8, -3.4, -1.4, 8.6, 15), 'glasshi')
    for x in (-11.6, 6.6):
        m.add(m.rod((x, 5.8 if x < 0 else 4.8, 8), (x, 6.2, 16), .5, True), 'chrome')
    m.add(m.rbox(-13.6, 9.4, -7.9, 7.9, 15.4, 18.4, 1.4), 'p2')
    m.paint((np.abs((m.X + 40) % 4.6 - 2.3) < 1.1) & (m.Z > 16.8), 'p1', 'p2')
    # fringe with fairy lights
    sk = ((m.A > 7.2) & (m.A < 8.3) & (m.X > -13.6) & (m.X < 9.4)) | ((np.abs(m.X - 9.2) < .5) & (m.A < 7.6)) | ((np.abs(m.X + 13.4) < .5) & (m.A < 7.6))
    m.add(sk & (m.Z > 14.2) & (m.Z < 15.8), 'redhot')
    m.paint(sk & (m.Z > 13.4) & (m.Z < 15.4) & (np.abs((m.X + m.Y + 60) % 3.4 - 1.7) < .62), 'taxisign')
    m.wheels((-8.4,), 3.2, 2.2, arch=.6, hub='hub')
    m.add(m.cyly(10.6, 2.9, 2.9, -1.1, 1.1), 'tyre'); m.add(m.cyly(10.6, 2.9, 1.5, -1.3, 1.3), 'hub')
    m.wheel += [[10.6, 0]]
    m.add(m.ell(13.2, 0, 7.6, 1.2, 1.7, 1.6), 'chrome')
    m.add(m.ell(13.7, 0, 7.6, 1.0, 1.4, 1.35), 'head'); m.lights['head'] += [[13.7, 0, 7.6]]
    m.tail(-13.2, 5.6, 6.6, 1.0, 1.1)
    return m


# ------------------------------------------------------------------ everyday cars
def saloon(m, body='p1', glass='glass', hi='glasshi', roof=None, r0=-13.6, r1=-9.2, f1=1.6, f0=6.6, belt=7.4, hood=7.4, boot=7.9, pil=(-3.8,), wx=(-10.4, 10.6), wr=3.1,
           nose=5.8, hub='hub', nr=10, nf=9, seams=(5.4, -3.8), head='rect', headmat='head', tw=2.8, low=.05, n=5, seamname='p1line'):
    L, W, H = m.L, m.W, m.H
    m.cabin(r0, r1, f1, f0, belt - .6, H, W / 2 - 1.0, W / 2 - tw, body, roof=roof, pillars=pil, glass=glass, hi=hi, low=low)
    m.hull([(-L / 2, boot - 1.2), (-L / 2 + 1, boot), (r0, boot), (f0, belt + .2), (L / 2 - 2.6, hood - .4), (L / 2, nose)], body, zb=1.9, nr=nr, nf=nf, n=n)
    m.wheels(wx, wr, 2.6, hub=hub)
    for x in seams:
        seam(m, x, 2.8, belt - .2, seamname)
    grille(m, L / 2 - 1.0, W / 2 - 3.6, 4.0, 5.6)
    m.bumper(L / 2 - .5, 2.9, 'trim'); m.bumper(-L / 2 + .5, 3.2, 'trim')
    if head == 'rect':
        m.head(L / 2 - .9, W / 2 - 2.6, 5.2, 1.2, headmat, rx=1.2, ry=1.7, rz=1.1)
    else:
        m.head(L / 2 - .8, W / 2 - 2.7, 5.3, 1.6, headmat, rx=1.2)
    m.tail(-L / 2 + .5, W / 2 - 2.8, 5.8, 1.6, .9)
    plate(m)


@car
def sedan():
    m = Model('sedan', 34, 17, 13)
    saloon(m)
    bonnet_line(m, 7.4, 15, 5.0, 4.2, 6)
    return m


@car
def hatch():
    m = Model('hatch', 29, 16, 14)
    saloon(m, r0=-14, r1=-11.0, f1=1.6, f0=6.0, boot=8.4, belt=7.8, hood=7.6, wx=(-8.8, 9.0), pil=(-3.4, -8.4), seams=(5, -3.4), head='round', tw=2.4)
    return m


@car
def wagon():
    m = Model('wagon', 37, 17, 14)
    saloon(m, r0=-18, r1=-16.0, f1=3.0, f0=7.6, boot=7.8, belt=7.5, wx=(-11.4, 11.6), pil=(-2.6, -9.2), seams=(6.2, -2.6), tw=2.4)
    m.paint(m.sbox(-18, 18, 7.6, 99, 4.2, 6.4), 'p2', 'p1')
    m.add(m.sbox(-14.6, 1.6, 4.8, 5.4, 13.4, 15), 'trim')
    m.add(m.rbox(-13.8, -8.8, -4.6, 4.6, 13.6, 17, .7), 'wood3'); m.paint(m.sbox(-14, -8, 1.8, 2.7, 13, 18), 'ropes')
    m.add(m.rbox(-8.4, -5.0, -3.6, 3.6, 13.6, 16.0, .7), 'redhot')
    m.add(m.rbox(-4.4, .8, -4.2, 4.2, 13.6, 16.2, .7), 'teal4'); m.paint(m.box(-2.4, -1.4, -5, 5, 13, 18), 'ropes')
    return m


@car
def van():
    m = Model('van', 38, 19, 22)
    van_box(m, -19, 11.0, 17.6, 20.6, 2.4, 'p1', r=1.8, z_belt=9.6)
    m.add(m.rbox(12, 19, -8.6, 8.6, 2.4, 9.2, 1.6), 'p1')
    glaze(m, 10.6, 17.4, [(6.2, 11.6)])
    m.paint(m.sbox(-16.6, 3.6, 8, 99, 7.2, 17.2), 'p2', 'p1')
    m.paint(m.sbox(-13.0, 0, 8, 99, 10.6, 13.8), 'p1', 'p2')
    m.paint(m.box(-16, 5, -6, 6, 20, 99), 'p1line', 'p1'); m.paint(m.box(-15.2, 4.2, -5.2, 5.2, 20, 99), 'p1', 'p1line')
    m.wheels((-11.6, 12), 3.5, 2.8, archmat='black')
    seam(m, 4.6, 3, 19); seam(m, 12.4, 3, 9)
    m.paint(m.box(-99, -18, -.4, .4, 3, 19), 'p1line'); m.paint(m.box(-99, -18, 1.2, 6.4, 12, 16.6), 'glass'); m.paint(m.box(-99, -18, -6.4, -1.2, 12, 16.6), 'glass')
    grille(m, 18, 5, 5.0, 6.8)
    m.head(18.2, 7.0, 6.2, 1.5, rx=1.0, ry=1.6)
    m.bumper(18.6, 3.2, 'trim'); m.bumper(-18.6, 3.2, 'trim')
    m.tail(-18.7, 8.2, 8, .8, 1.8)
    return m


@car
def taxi():
    m = Model('taxi', 35, 17, 15)
    m.H = 13
    saloon(m, f0=6.8, r0=-14, wx=(-10.6, 10.8))
    m.H = 15
    k = (m.A > 7.4) & (m.Z > 4.0) & (m.Z < 5.8) & (np.abs(m.X) < 17)
    m.paint(k, 'p2', 'p1')
    m.paint(k & ((np.floor((m.X + 60) / 1.5) + (m.Z > 4.9)) % 2 == 0), 'p1hot', 'p2')
    m.add(m.rbox(-5.0, -2.0, -3.6, 3.6, 12.6, 15.8, .7), 'taxisign')
    m.paint(m.box(-5.4, -1.6, -2.0, 2.0, 13.6, 14.7), 'inkhot', 'taxisign')
    return m


@car
def oldtimer():
    m = Model('oldtimer', 34, 16, 15)
    L, W = 34, 16
    m.cabin(-12.8, -8.4, .8, 4.0, 8.0, 15, 6.4, 4.8, 'p1', pillars=(-3.8,), top=.72, crown=1.6, edge=2.4)
    m.hull([(-17, 5.0), (-14.6, 8.4), (-11, 9.6), (0, 9.4), (5, 9.6), (12, 8.8), (15.4, 7.4), (17, 5)], 'p1', zb=2.6, W=12.4, nr=3, nf=3, n=3, smooth=1.2)
    # separate wings
    for x in (-10.4, 10.6):
        m.add((((m.X - x + .6) / 6.4) ** 2 + ((m.Z - 2.6) / 5.4) ** 2 <= 1) & (m.A > 3.4) & (m.A < W / 2) & (m.Z > 2), 'p2')
    m.add(m.rbox(-6, 6, -W / 2 + .4, W / 2 - .4, 2.2, 3.4, .4), 'trim')
    m.ztop = 99
    m.wheels((-10.4, 10.6), 3.2, 2.2, wall=True, hubr=.42)
    seam(m, -3.8, 3.6, 9, y=5); seam(m, 3.6, 3.6, 9, y=5)
    m.add(m.rbox(15.4, 17, -2.0, 2.0, 3.4, 8.0, .6), 'chrome')
    m.head(14.6, 5.2, 7.2, 1.7, rx=1.5)
    m.bumper(16.8, 3); m.bumper(-16.8, 3.2)
    m.tail(-15.6, 6.0, 5.8, .9, .9)
    m.paint((m.A < .4) & (m.X > 4) & (m.Z > 7), 'chrome', 'p1')
    m.soft = 1.0
    return m


@car
def jeep():
    m = Model('jeep', 31, 18, 17)
    m.hull([(-15.5, 9.4), (0, 9.6), (13.6, 9.0), (15.5, 8.4)], 'p1', zb=3.6, W=15.5, nr=30, nf=20, n=9, smooth=.3)
    m.cut(m.box(-14.4, 2.4, -6.6, 6.6, 6.0, 30))
    m.paint(m.box(-14.6, 2.6, -6.8, 6.8, 4, 6.2), 'ink3')
    m.cut(m.sbox(-1.6, 2.0, 5, 99, 6.2, 12))
    for y in (-3.2, 3.2):
        m.add(m.rbox(-4.8, -1.0, y - 2.2, y + 2.2, 5.6, 8.4, .7), 'sand3'); m.add(m.rbox(-6.4, -4.4, y - 2.2, y + 2.2, 6, 12.6, .7), 'sand3')
    m.add(m.rbox(-13.6, -10.4, -5.6, 5.6, 5.6, 8.6, .7), 'sand3')
    for x in (-9.8, 9.8):
        m.add(m.rbox(x - 5, x + 5, -9, 9, 6.6, 8.0, .6) & (m.A > 6), 'p1')
    m.wheels((-9.8, 9.8), 4.0, 3.0, arch=0, hub='hub', hubr=.46)
    # screen, flat, and a roll bar
    m.add(m.rbox(3.2, 4.6, -7.2, 7.2, 9, 16, .4), 'p1'); m.paint(m.box(2, 6, -6.2, 6.2, 10.2, 15), 'glass'); m.paint(m.box(2, 6, -4.6, -2.4, 10.2, 15), 'glasshi')
    m.paint(m.box(2, 6, -.4, .4, 9, 16), 'p1hot')
    m.add(m.rod((-7.6, 6.4, 8), (-7.6, 6.0, 16.4), .7, True), 'trim'); m.add(m.rod((-7.6, -6, 16.4), (-7.6, 6, 16.4), .7), 'trim')
    # spare wheel on the tail
    m.add(m.cylx(0, 8.6, 3.5, -17.6, -15.4), 'tyre'); m.add(m.cylx(0, 8.6, 1.7, -18, -15.4), 'hub')
    for y in (-2.4, -.8, .8, 2.4):
        m.paint(m.box(14.6, 99, y - .42, y + .42, 5, 8), 'black')
    m.head(15.2, 5.4, 6.8, 1.6, rx=1.1)
    m.bumper(15.8, 4, 'trim', h=.9); m.bumper(-15.4, 4, 'trim')
    m.tail(-15.4, 7.0, 7, .8, 1.0)
    return m


@car
def minibus():
    m = Model('minibus', 42, 19, 23)
    van_box(m, -21, 15.6, 20.6, 21.6, 2.4, 'p2', r=2.6, z_belt=10.6)
    # two-tone with the V on the nose
    v = 11.0 - np.where(m.X > 17, np.clip(6.4 - m.A, 0, 7) * .85, 0)
    m.paint(m.Z < v, 'p1', 'p2')
    m.paint((np.abs(m.Z - v) < .45) & (m.A > 0), 'whitewall', ['p1', 'p2'])
    glaze(m, 12.4, 17.8, [(-18.4, -12.0), (-10.8, -4.4), (-3.2, 3.2), (4.4, 10.0), (11.2, 16)], rear=12.4)
    m.paint((m.X > 14) & (m.A < .5) & (m.Z > 12) & (m.Z < 18), 'p2hot')
    m.wheels((-12.8, 13), 3.7, 2.8, wall=True, hubr=.42)
    seam(m, 4.0, 3, 10.4); seam(m, -4.0, 3, 10.4); seam(m, 10.6, 3, 10.4)
    m.add(m.rbox(-13, 3, -5.8, 5.8, 21, 22.8, .8), 'p1')
    for x in (-10, -6, -2):
        m.paint(m.box(x - .4, x + .4, -5, 5, 22, 99), 'p1line')
    m.add(m.ell(20.0, 0, 9.6, 1.4, 2.0, 2.0), 'chrome')
    m.head(20.2, 6.6, 7.6, 1.9, rx=1.2)
    m.bumper(20.6, 3.6, 'whitewall', h=1.0); m.bumper(-20.6, 3.6, 'whitewall', h=1.0)
    m.tail(-20.7, 8.0, 7.4, .9, 1.6)
    plate(m, 7)
    return m


# ------------------------------------------------------------------ police and Voss
def doors_white(m, x0=-9.6, x1=5.0, z0=2.6, z1=7.0, name='p2'):
    m.paint(m.sbox(x0, x1, m.W / 2 - 2, 99, z0, z1), name, ['p1', 'p1line'])


@car
def patrol():
    m = Model('patrol', 35, 17, 15)
    m.H = 13
    saloon(m, roof='p2', f0=6.8, r0=-14, wx=(-10.6, 10.8), hub='hubdark', seams=())
    m.H = 15
    doors_white(m, -9.4, 5.4)
    for x in (5.4, -3.8):
        m.paint(m.sbox(x - .34, x + .34, 7.1, 99, 2.8, 7), 'p2line', 'p2')
    m.paint(m.box(8, 14, -2.6, 2.6, 6, 99), 'p2', 'p1')
    m.lightbar(-3.6, 12.8, 5.2, 1.5, 1.0)
    m.add(m.rbox(17.0, 18.0, -4.6, 4.6, 2.4, 6.2, .4), 'trim')
    return m


@car
def pursuit():
    m = Model('pursuit', 36, 18, 13)
    m.H = 11.6
    saloon(m, r0=-14, r1=-8.0, f1=.2, f0=6.4, belt=7.0, hood=6.9, boot=7.7, pil=(-5.0,), wx=(-10.8, 11), wr=3.4, nose=5.0, hub='hubdark', seams=(4.8, -5.2), tw=3.4)
    m.H = 13
    t = (m.X + 9) * .35
    m.paint(m.sbox(-14, 6, 7.4, 99, 3.6, 5.6), 'p2', ['p1', 'p1line'])
    m.paint((m.A < 3.2) & (m.A > 1.0) & (m.X > 6.8) & (m.Z > 5.4), 'p2hot', 'p1')
    m.add(m.rbox(-18, -15.4, -7.6, 7.6, 8.4, 9.4, .4), 'p1')
    m.lightbar(-3.8, 11.2, 4.6, 1.3, .8)
    m.add(m.rbox(17.4, 18.6, -5, 5, 1.8, 5.2, .4), 'trim')
    return m


@car
def interceptor():
    m = Model('interceptor', 36, 18, 13)
    saloon(m, f0=6.6, r0=-14, wx=(-10.8, 11), hub='hubdark', wr=3.3)
    # brush strokes of the new paint stop short, the old colours show
    k = m.sbox(-9.4, 5.2, 7.6, 99, 2.6, 7.2)
    m.paint(k & (m.Z < 4.6 + np.sin(m.X * 1.1) * 1.1), 'white', ['p1', 'p1line'])
    m.paint((m.X > 8.6 + np.sin(m.A * 1.5) * 1.6) & (m.Z > 5.8), 'p2', 'p1')
    m.paint((m.X < -14.6 + np.sin(m.A * 1.3) * .9) & (m.Z > 6.6), 'ink3', 'p1')
    m.paint(m.ell(-7, 0, 13, 1.8, 3.4, 2), 'white', 'p1')
    # where the light bar was: two brackets and one dead lamp
    m.add(m.box(-4.4, -3.0, -5, 5, 12.4, 13.4), 'trim')
    m.add(m.rbox(-4.6, -2.8, -1.4, 1.4, 13, 14.6, .4), 'bared')
    m.add(m.rbox(17.4, 18.6, -5.4, 5.4, 2, 6.4, .4), 'trim')
    m.add(m.ell(6.4, 8.6, 9.0, .9, 1.0, .9, True), 'chrome')
    return m


@car
def rook():
    m = Model('rook', 37, 18, 13)
    L, W = 37, 18
    m.cabin(-13.8, -8.6, .2, 5.0, 7.2, 12.4, W / 2 - 1.2, W / 2 - 3.0, 'p1', pillars=(-5.2,), glass='glassblk', hi='glassblkhi')
    m.hull([(-18.5, 7.2), (-17.2, 8.4), (-12, 8.4), (-4, 7.8), (5, 8.0), (16, 7.6), (18.5, 6.4)], 'p1', zb=1.8, nr=12, nf=11, n=5)
    m.paint(m.sbox(-18, 18, 8, 99, 4.8, 5.5), 'chrome', 'p1')
    m.add(m.rbox(7, 13.6, -2.6, 2.6, 7, 9, .8), 'p1'); m.paint(m.box(12.8, 14, -2, 2, 7.8, 8.8), 'black')
    m.wheels((-11, 11.4), 3.5, 2.9, hub='hub', hubr=.45)
    seam(m, 4.4, 3, 7.6); seam(m, -5.2, 3, 7.6)
    m.paint(m.sbox(-2.6, 1.4, 8, 99, 5.8, 7.2), 'goldhot', 'p1')     # the badge on the door
    grille(m, 17.4, 7.6, 4.4, 7)
    m.head(18.0, 6.9, 5.8, 1.2, rx=1.0); m.add(m.ell(18.0, 4.4, 5.8, .9, 1.1, 1.1, True), 'head')
    # bull bar
    for y in (2.6,):
        m.add(m.rod((19.4, y, 1.6), (19.4, y, 7.6), .7, True), 'chrome')
    m.add(m.rod((19.4, -7.4, 6.6), (19.4, 7.4, 6.6), .7), 'chrome'); m.add(m.rod((19.4, -8, 3), (19.4, 8, 3), .8), 'chrome')
    m.tail(-18.2, 5.4, 6.2, 2.6, .7)
    m.bumper(-18.3, 3.2)
    # one red lamp on the roof
    m.add(m.cylz(-2.4, 0, 1.9, 12, 13.0), 'trim')
    m.add(m.ell(-2.4, 0, 13.8, 1.8, 1.8, 1.8), 'bared')
    m.lights['beacon'] += [[-2.4, 0, 14]]
    m.add(m.rod((-15.6, 0, 8), (-17, 0, 14.6), .3), 'steelline')
    return m


@car
def vossedan():
    m = Model('vossedan', 38, 18, 13)
    saloon(m, body='voss', glass='glassblk', hi='glassblkhi', r0=-16.4, r1=-9.4, f1=2.2, f0=8.2, belt=7.4, hood=7.2, boot=8.0, wx=(-11.6, 12), wr=3.4, hub='dark', nr=8, nf=7,
           seams=(6.4, -3.6), headmat='headcold', tw=3.2, seamname='vossline')
    m.paint(m.sbox(-19, 19, 8, 99, 5.2, 6.0) & (np.abs(m.X) < 17), 'cold', ['voss', 'vossline'])
    m.paint(m.box(17.4, 99, -5.6, 5.6, 5.0, 5.9), 'cold')
    m.paint((m.A < 3.6) & (m.X > -9) & (m.X < 1) & (m.Z > 12), 'glassblk')
    m.paint(m.box(18, 99, -5, 5, 3.4, 4.8), 'black')
    return m


def eye(m, k, u, v, r, outer='inkhot', inner='cold'):
    """The Voss eye: a ring and a lit pupil, painted where mask k holds, in local coordinates u, v."""
    d = np.sqrt((u / 1.45) ** 2 + v ** 2)
    m.paint(k & (d < r), outer)
    m.paint(k & (np.sqrt(u ** 2 + v ** 2) < r * .72), inner)
    m.paint(k & (np.sqrt(u ** 2 + v ** 2) < r * .3), outer)


@car
def vossuv():
    m = Model('vossuv', 38, 20, 19)
    L, W = 38, 20
    m.cabin(-18.4, -17.0, 3.6, 7.4, 10, 19, W / 2 - 1.0, W / 2 - 2.4, 'voss', pillars=(-2.0, -9.4), glass='glassblk', hi='glassblkhi', top=.78, crown=.4)
    m.hull([(-19, 9.8), (-18, 10.8), (6, 10.8), (16.4, 10.2), (19, 8.6)], 'voss', zb=2.6, nr=20, nf=14, n=7)
    m.paint(m.sbox(-19, 19, 9, 99, 0, 4.4), 'trim', 'voss')
    m.wheels((-11.6, 11.8), 4.1, 3.2, hub='hubdark')
    m.paint(m.sbox(-18, 18, 9, 99, 7.4, 8.3), 'cold', 'voss')
    seam(m, 5.6, 4.6, 10.4, 'vossline'); seam(m, -2, 4.6, 10.4, 'vossline')
    eye(m, (m.X > 8) & (m.X < 16) & (m.Z > 9), m.Y, m.X - 11.6, 2.6)
    m.paint((np.abs(m.A - 5.4) < .36) & (m.X > 8) & (m.Z > 9), 'vossline', 'voss')
    m.add(m.rbox(18.4, 20, -7, 7, 2.6, 7.4, .6), 'trim'); m.paint(m.box(19, 22, -5, 5, 4.6, 5.4), 'steelline')
    m.head(18.4, 7.4, 8.2, 1.2, 'headcold', rx=1.1, ry=1.8, rz=.9)
    m.tail(-18.8, 8.2, 8, .9, 1.6)
    m.add(m.rbox(-2.4, -.6, -7, 7, 18.4, 19.8, .4), 'trim'); m.paint(m.box(-.9, 1, -6, 6, 18.8, 19.6), 'cold')
    m.paint(m.box(-14, -5, -4.4, 4.4, 18.4, 99), 'vossline', 'voss'); m.paint(m.box(-13.2, -5.8, -3.6, 3.6, 18.4, 99), 'voss', 'vossline')
    return m


@car
def vosslimo():
    m = Model('vosslimo', 52, 20, 14, R=4)
    L, W = 52, 20
    m.cabin(-21, -14.4, 6.6, 13.0, 7.2, 13.8, W / 2 - 1.4, W / 2 - 3.6, 'voss', pillars=(-10.4, -2.0), glass='glassblk', hi='glassblkhi', top=.8)
    m.hull([(-26, 7.2), (-24, 8.8), (-16, 8.6), (0, 7.9), (13, 8.1), (23, 7.4), (26, 5.6)], 'voss', zb=1.8, nr=7, nf=6, n=4.4)
    for x in (-17, 17):
        m.add((((m.X - x) / 7.6) ** 2 + ((m.Z - 2.6) / 6.6) ** 2 <= 1) & (m.A < W / 2) & (m.A > 6) & (m.Z > 1.8), 'voss')
    # wings of cold light: swept lines on the flanks and blades on the tail
    m.paint((m.A > 8.4) & (np.abs(m.Z - 5.2 - np.clip(-m.X - 4, 0, 30) * .1) < .5) & (m.X > -24) & (m.X < 22), 'cold', 'voss')
    m.add((m.X < -15) & (m.X > -27.4) & (np.abs(m.A - 8.6) < .7) & (m.Z > 7) & (m.Z < 8.6 + (-15 - m.X) * .34), 'voss')
    m.paint((m.X < -16) & (np.abs(m.A - 8.6) < .8) & (m.Z > 7.7 + (-15 - m.X) * .34), 'cold', 'voss')
    m.paint((m.A < 5) & (m.X > 13.4) & (np.abs(m.A - 1.6 - (26 - m.X) * .1) < .5) & (m.Z > 6.4), 'cold', 'voss')
    m.wheels((-17, 17), 3.7, 3.0, hub='dark')
    seam(m, 7, 3, 7.6, 'vossline'); seam(m, -2, 3, 7.6, 'vossline'); seam(m, -10.4, 3, 7.6, 'vossline')
    m.paint(m.box(-10, 3, -3.4, 3.4, 13, 99), 'glassblk')
    eye(m, m.Z > 13, m.Y, m.X + 3.4, 2.7)
    m.add(m.rbox(24.8, 26.6, -3.4, 3.4, 2.6, 7.4, .6), 'chrome'); m.paint(m.box(26.2, 27, -2.6, 2.6, 3.4, 6.8), 'black')
    m.head(24.8, 7.0, 5.8, 1.2, 'headcold', rx=1.2, ry=1.9, rz=.9)
    m.tail(-25.4, 6, 6.4, 2.6, .7)
    m.add(m.rbox(25, 27, -9, 9, 1.6, 3.2, .5), 'trim')
    return m


# ------------------------------------------------------------------ sad cars
@car
def wreck():
    m = Model('wreck', 34, 17, 11)
    m.cabin(-13.4, -9.0, 1.0, 6.2, 4.8, 10.8, 7.4, 5.8, 'rust2', pillars=(-3.8,), glass='black', hi='black')
    m.hull([(-17, 5.0), (-15, 6.0), (-8, 6.0), (5, 5.6), (10, 6.4), (15, 4.9), (17, 3.6)], 'rust3', zb=.2, nr=9, nf=8, n=5)
    m.paint(m.ell(9.6, 3, 6, 5.2, 4.2, 3), 'rust4', 'rust3'); m.paint(m.ell(-13, -4, 6, 4, 3.6, 3), 'rust2', 'rust3'); m.paint(m.ell(-4, 2.4, 11, 4, 2.6, 2), 'rust3', 'rust2')
    m.paint(m.sbox(-7, 5, 7, 99, 2, 4), 'rust2', 'rust3')
    m.cut(m.ell(11.6, -4.4, 6.6, 3.8, 3.0, 1.6)); m.paint(m.ell(11.6, -4.4, 6.6, 4.2, 3.4, 2.2), 'black')
    for x in (-10.4, 10.6):
        m.paint(((m.X - x) ** 2 + (m.Z - 1.6) ** 2 < 3.4 ** 2) & (m.A > 6.6) & (m.Z < 4.6), 'black')
        m.add(m.cyly(x, 1.6, 1.4, 5, 8, True), 'steelline')
    m.paint(m.box(16, 99, -6, 6, 1.4, 3.4), 'black'); m.add(m.rbox(16.6, 17.8, -8.6, 4, .4, 1.8, .4), 'steelline')
    m.lights = {'head': [], 'tail': [], 'beacon': []}
    return m


@car
def stranded():
    m = Model('stranded', 34, 17, 15)
    m.H = 12
    saloon(m)
    m.H = 15
    # snow lies on everything that faces up
    zt = np.where(m.m > 0, m.Z, 0).max(2, keepdims=True)
    inside = zt > 5
    bump = .5 * np.sin(m.X * .55 + 1) * np.cos(m.Y * .6)
    k = inside & (m.Z > zt - .8) & (m.Z < zt + 1.9 + bump)
    m.add(k & (m.A < 8.2) & (np.abs(m.X) < 16.6), 'snow')
    m.add(m.ell(-4, 0, 12, 8.4, 6.8, 3.6) & (m.Z > 11.4), 'snow')
    # wiped hole in the windscreen, drift round the wheels
    m.paint((m.X > 2.0) & (m.X < 6.4) & (m.A < 2.6) & (m.Z > 6), 'glass', 'snow')
    d = m.sbox(-16, 16, 6.2, 9.4, 0, 3) & (m.Z < 1.6 + 1.3 * np.sin(m.X * .5 + 2))
    m.add(d, 'snow'); m.add(m.ell(15.6, 0, .4, 3.2, 8, 3.4) & (m.Z > 0), 'snow'); m.add(m.ell(-15.6, 0, .4, 3, 8, 3.2) & (m.Z > 0), 'snow')
    m.soft = 1.0
    return m

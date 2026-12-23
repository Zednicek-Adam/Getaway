"""Lorries, buses, machines, trains, boats and things that fly."""
import numpy as np

from veh_core import Model
from veh_cars import CARS, bonnet_line, car, eye, glaze, grille, plate, seam, van_box


def lorry_cab(m, x0, x1, zr, body='p1', glass='glass', hi='glasshi', zb=3.0, w=None, lean=2.2, belt=None, head='head', roof=None, r=1.6):
    """A flat-fronted cab between x0 and x1."""
    w = (w or m.W - 1) / 2
    belt = belt or zb + (zr - zb) * .46
    f = x1 - lean * np.clip((m.Z - belt) / (zr - belt), 0, 1)
    q = [np.maximum(x0 - m.X, m.X - f) + r, m.A - w + r, np.maximum(zb - m.Z, m.Z - zr) + r]
    k = sum(np.maximum(v, 0) ** 2 for v in q) <= r * r
    m.add(k, body)
    if roof:
        m.paint(k & (m.Z > zr - 1.6), roof)
    g = k & (m.X > f - 1.6) & (m.A < w - 1.5) & (m.Z > belt + .8) & (m.Z < zr - 2.2)
    m.add(g, glass)
    s = m.Y + (m.Z - belt) * .8
    m.add(g & (s > -w * .45) & (s < -w * .45 + 2.8), hi)
    g = k & (m.A > w - 1.0) & (m.X > x0 + 2.2) & (m.X < f - 1.6) & (m.Z > belt + .8) & (m.Z < zr - 2.6)
    m.add(g, glass)
    m.add(g & (m.X > x1 - lean - 3.6) & (m.Z > belt + 3), hi)
    m.head(x1 - .3, w - 2.6, zb + 3.2, 1.5, head, rx=1.0, ry=1.8)
    m.paint(m.box(x1 - 1, 99, -w + 5, w - 5, zb + 2.2, zb + 4.6), 'black')
    m.add(m.rbox(x1 - 1.4, x1 + .6, -w - .2, w + .2, zb - 1.0, zb + 1.4, .6), 'trim')
    m.add(m.sbox(x1 - 3.4, x1 - 2.4, w, w + 1.6, belt + 1.4, belt + 4.8), 'trim')
    return belt


def chassis(m, x0, x1, z=4.6, w=7.0):
    m.add(m.sbox(x0, x1, 0, w, z - 1.8, z), 'trim')


def rear_lamps(m, z=6.4, x=None, y=None):
    m.tail(-m.L / 2 + .5 if x is None else x, m.W / 2 - 2.4 if y is None else y, z, 1.4, 1.1)


@car
def bus():
    m = Model('bus', 76, 24, 30)
    van_box(m, -38, 37, 38, 29, 2.8, 'p1', r=2.6, z_belt=11, w=23.6)
    m.paint(m.Z > 26.4, 'p2')
    m.paint(m.sbox(-38, 40, 10, 99, 7.8, 9.0), 'p2', 'p1')
    panes = [(-35 + i * 8.4, -35 + i * 8.4 + 7.0) for i in range(8)]
    glaze(m, 13, 24, panes, rear=14, glass='warmwin', hi='gold3', pillar=2.2)
    # people inside, one dark pane where the driver sits
    for x, y in ((-31, 1), (-19, 1), (-13, 1), (3, 1), (20, 1)):
        m.paint(m.sbox(x - 1.9, x + 1.9, 10.6, 99, 13, 15.8) | ((m.X - x) ** 2 + (m.Z - 17.4) ** 2 < 3.2) & (m.A > 10.6), 'rust2', ['warmwin', 'gold3'])
    m.paint(m.box(35.5, 99, -9, 9, 13, 22.6), 'glass'); m.paint(m.box(35.5, 99, -7, -3.6, 13, 22.6), 'glasshi')
    m.paint(m.box(35, 99, -7.6, 7.6, 23.8, 27), 'taxisign')
    m.paint(m.box(35, 99, -5.6, -2.4, 24.8, 26), 'inkhot', 'taxisign'); m.paint(m.box(35, 99, -1, 5.6, 24.8, 26), 'inkhot', 'taxisign')
    # doors, on both sides because of the mirror
    for x in (31.4, 1.2):
        m.paint(m.sbox(x - 3, x + 3, 10.8, 99, 4, 23), 'glass'); m.paint(m.sbox(x - .4, x + .4, 10.8, 99, 4, 23), 'chrome')
    # roof hatches and air unit
    m.add(m.rbox(-26, -14, -6.6, 6.6, 28, 31, .9), 'p1'); m.paint(m.box(-24, -16, -4.6, 4.6, 30, 99), 'trim')
    for x in (4, 22):
        m.add(m.rbox(x - 3, x + 3, -3.4, 3.4, 28, 30, .5), 'p2hot'); m.paint(m.box(x - 3, x + 3, -3.4, 3.4, 29.9, 99), 'p1')
    m.wheels((-22, 22), 4.6, 3.6, hub='hub', hubr=.5)
    m.head(37.4, 8.8, 6.6, 1.8, rx=1.0); m.bumper(37.8, 3.8, 'trim')
    rear_lamps(m, 9)
    return m


@car
def boxtruck():
    m = Model('boxtruck', 56, 23, 30)
    chassis(m, -27, 22)
    lorry_cab(m, 13.6, 28, 22, 'p1')
    m.add(m.rbox(-28, 12.6, -11.4, 11.4, 5.6, 30, 1.0), 'p2')
    m.paint(m.sbox(-26, 10.6, 10.6, 99, 13, 19.6), 'p1', 'p2')
    m.paint(m.sbox(-19, 3, 10.6, 99, 15, 17.6), 'p2', 'p1')
    m.paint(m.sbox(-27, 12, 11, 99, 5, 7.0), 'steelline')
    # roof ribs
    for x in range(-24, 12, 7):
        m.paint(m.box(x - .4, x + .4, -10, 10, 29, 99), 'p2line')
    m.paint(m.box(-99, -27.2, -.4, .4, 6, 29), 'p2line'); m.paint(m.box(-99, -27.2, -10, 10, 13, 16), 'p1', 'p2')
    m.add(m.rbox(14, 19, -7, 7, 21, 25.6, 1.4), 'p1')
    m.wheels((-18, 19.6), 4.4, 3.4, arch=.6)
    rear_lamps(m, 5.2)
    return m


@car
def vosstruck():
    m = Model('vosstruck', 58, 23, 30)
    chassis(m, -28, 24)
    lorry_cab(m, 14.4, 29, 23, 'voss', 'glassblk', 'glassblkhi', head='headcold', lean=3.6)
    m.add(m.rbox(-29, 13, -11.4, 11.4, 5, 30, 1.8), 'voss')
    m.paint(m.sbox(-30, 14, 10, 99, 5, 8), 'trim', 'voss')
    m.paint(m.sbox(-27, 11, 10.8, 99, 12.0, 13.2), 'cold', 'voss')
    m.paint(m.box(-99, -28, -9, 9, 12.0, 13.2), 'cold', 'voss')
    for x in (-15, -1):
        m.paint(m.sbox(x - .4, x + .4, 11, 99, 8, 28), 'vossline', 'voss')
    eye(m, m.A > 10.8, m.X + 8, m.Z - 20.4, 4.6)
    eye(m, m.Z > 29.2, m.Y, m.X + 8, 5.4)
    m.paint((m.Z > 29) & (np.abs(m.A - 9) < .4), 'vossline', 'voss')
    m.paint((m.Z > 29) & (np.abs(m.X + 22) < .4), 'vossline', 'voss'); m.paint((m.Z > 29) & (np.abs(m.X - 7) < .4), 'vossline', 'voss')
    m.add(m.rbox(15, 20.6, -8, 8, 22, 27, 1.8), 'voss')
    m.paint(m.box(20, 21, -6, 6, 23.4, 24.6), 'cold')
    m.wheels((-20, -11, 20.4), 4.3, 3.4, arch=.6, hub='hubdark')
    m.add(m.rbox(28.6, 30.4, -8, 8, 1.8, 4.4, .6), 'trim')
    rear_lamps(m, 9)
    return m


@car
def tanker():
    m = Model('tanker', 68, 23, 27)
    chassis(m, -33, 28)
    lorry_cab(m, 20, 34, 23, 'p2')
    m.add((((m.Y) / 11) ** 2 + ((m.Z - 15.6) / 10.4) ** 2 <= 1) & (m.X > -34) & (m.X < 18), 'p1')
    m.cut((((m.Y) / 11) ** 2 + ((m.Z - 15.6) / 10.4) ** 2 + (np.maximum(np.abs(m.X + 8) - 23.6, 0) / 5) ** 2 > 1) & (m.X < 19) & (m.Z > 5.4))
    for x in (-28, -15, -1, 12):
        m.paint((np.abs(m.X - x) < .9) & (m.Z > 5), 'chrome', 'p1')
    m.paint(m.sbox(-26, 10, 5, 99, 11.6, 15.4), 'p2', 'p1')
    m.add(m.sbox(-26, 12, 0, 2.6, 25, 26.6), 'trim')
    for x in (-22, -8, 6):
        m.add(m.cylz(x, 0, 2.7, 25, 27.6), 'steel')
    m.paint(m.box(-99, -33.2, -3.4, 3.4, 12, 18), 'goldhot'); m.paint(m.box(-99, -33.2, -1, 1, 13, 17), 'redhot')
    m.wheels((-27, -17.6, 14.6, 26), 4.4, 3.4, arch=0)
    m.add(m.rbox(-34, -32.6, -10, 10, 4, 6.6, .4), 'trim')
    rear_lamps(m, 5.4)
    return m


@car
def bigrig():
    m = Model('bigrig', 46, 23, 28)
    chassis(m, -23, 20, 5.4, 6)
    # sleeper, cab, long nose
    m.add(m.rbox(-9, 1.4, -10, 10, 4.6, 26.6, 1.6), 'p1')
    m.cabin(-1, -1, 6.4, 8.6, 14.6, 24, 9.6, 8.6, 'p1', top=.86, rear=False, crown=.8)
    m.add(m.rbox(-1, 8, -9.8, 9.8, 4.6, 15, 1.0), 'p1')
    m.hull([(4, 14.6), (12, 14.6), (20, 13.8), (22.6, 12.8)], 'p1', zb=5.2, W=14, L0=4, L1=22.8, nr=20, nf=12, n=5)
    for x in (14.6,):
        d = np.sqrt((m.X - x) ** 2 + (m.Z - 4.8) ** 2)
        m.add((d < 6.8) & (m.A > 6) & (m.A < 11.4) & (m.Z > 5.2), 'p1')
        m.add((d < 6.8) & (m.A > 6) & (m.A < 11.4) & (m.X < x) & (m.X > 4) & (m.Z > 3.6), 'p1')
    # stripe in the second colour
    m.paint(m.sbox(-9, 23, 6.6, 99, 11.0, 12.8), 'p2', 'p1')
    m.paint((m.A > 1.6) & (m.A < 3.4) & (m.X > 9) & (m.Z > 12), 'p2hot', 'p1')
    m.paint((np.abs(m.X + 4) < 1.4) & (m.Z > 25), 'p2', 'p1')
    grille(m, 21.8, 5, 6.2, 12.6, 'chrome')
    for y in (-3, -1, 1, 3):
        m.paint(m.box(22, 99, y - .4, y + .4, 6.6, 12), 'black')
    m.add(m.rbox(21.4, 24, -11.2, 11.2, 2.6, 5.6, .8), 'chrome')
    # stacks, tanks, air horns
    m.add(m.cylz(-9.8, 9.4, 1.3, 6, 30, True), 'chrome'); m.paint(m.cylz(-9.8, 9.4, .7, 29.4, 31, True), 'black')
    m.add(m.cylx(9.2, 5.4, 2.6, -7, 4, True), 'chrome')
    m.add(m.rod((1, 3.4, 25), (6, 3.4, 25), .8, True), 'chrome')
    for y in (-6.4, -3.2, 0, 3.2, 6.4):
        m.add(m.ell(6.4, y, 24.6, .8, .8, .8), 'amber')
    m.paint(m.sbox(-8, 0, 9.4, 99, 5.6, 6.6), 'amber', 'p1')
    m.head(21.4, 8.8, 9.0, 1.7, rx=1.4)
    m.wheels((-17.6, -8.4), 4.8, 4.2, arch=0, hub='hub')
    m.wheels((14.8,), 4.8, 3.4, arch=.5, hub='hub')
    m.add(m.cylz(-14, 0, 4.4, 5, 6.8), 'dark'); m.paint(m.cylz(-14, 0, 1.4, 6, 8), 'black')
    m.add(m.sbox(-23, -12, 6.6, 11, 9.6, 10.6), 'trim')
    m.tail(-22.6, 7, 5.2, 1.4, 1)
    return m


def coil(m, x, z0, z1, r, y=0):
    """One winding of a transformer: a fat copper drum."""
    m.add(m.cylz(x, y, r, z0, z1), 'rust4')
    for q in np.arange(z0 + 1.2, z1 - .5, 2.0):
        m.paint(m.cylz(x, y, r + 1, q, q + .7), 'rust2', 'rust4')
    m.add(m.cylz(x, y, r - 1.4, z1, z1 + .8), 'dark'); m.add(m.cylz(x, y, 1.1, z1, z1 + 2.4), 'goldhot')


@car
def flatbed():
    m = Model('flatbed', 66, 23, 20)
    lorry_cab(m, 18.6, 33, 20, 'p1')
    m.add(m.rbox(-33, 17.6, -11.2, 11.2, 4.4, 6.8, .5), 'steel')
    m.paint(m.box(-32, 16.6, -10, 10, 6, 7), 'wood3')
    for x in range(-29, 17, 4):
        m.paint(m.box(x - .35, x + .35, -10, 10, 6, 7), 'wood4')
    m.paint(m.sbox(-34, 18, 10.6, 99, 4, 7), 'p2', 'steel')
    m.add(m.rbox(-23, 7, -7.6, 7.6, 6.8, 9.4, .6), 'dark')
    m.add(m.rbox(15.2, 17, -10, 10, 6, 15, .4), 'trim')
    for x in (-17.4, -8, 1.4):
        coil(m, x, 9, 17.6, 4.4)
    m.add(m.rbox(-22, 6, -1.0, 1.0, 17.6, 19, .5), 'dark')
    for x in (-12.7, -3.3):
        t = np.abs(m.Y) / 11
        m.add((np.abs(m.X - x) < .8) & (np.abs(m.Z - (19.0 - 12.4 * np.maximum(t - .2, 0) / .8)) < 1.0) & (m.A < 11), 'goldhot')
    m.wheels((-26, -17, 24.6), 4.2, 3.4, arch=0)
    m.add(m.sbox(-31, -12, 7.4, 11, 8.0, 8.0), 'trim')
    rear_lamps(m, 5.6, -33)
    return m


@car
def firetruck():
    m = Model('firetruck', 62, 24, 28)
    chassis(m, -30, 26)
    lorry_cab(m, 13, 31, 22.6, 'red3', roof='white', lean=2.6)
    m.paint(m.sbox(12, 32, 10, 99, 9.6, 11.4), 'white', 'red3')
    m.add(m.rbox(-31, 12, -11.6, 11.6, 3.6, 19, 1.0), 'red3')
    m.paint(m.sbox(-31, 12.4, 10, 99, 9.6, 11.4), 'white', 'red3')
    # shutters and hose reel
    for a, b in ((-28, -19), (-9, -1), (1, 9.6)):
        m.paint(m.sbox(a, b, 10.6, 99, 12.4, 17.6), 'steel')
        for z in (13.6, 15.4, 17):
            m.paint(m.sbox(a, b, 10.6, 99, z - .3, z + .3), 'steelline')
    m.paint(m.box(-30, 11, -10, 10, 18.4, 99), 'steel', 'red3')
    m.add(m.rbox(-29, 10, -10.4, -7.0, 18.6, 21.4, .8), 'red3'); m.add(m.rbox(-29, 10, 7.0, 10.4, 18.6, 21.4, .8), 'red3')
    # turntable ladder, resting over the cab
    m.add(m.cylz(-20, 0, 4.6, 19, 22.4), 'dark')
    z = 23.4
    for y in (-3.4, 3.4):
        m.add(m.rbox(-28, 27, y - .8, y + .8, z - .8, z + 1.0, .4), 'whitewall')
    for x in np.arange(-26, 27, 3.6):
        m.add(m.box(x - .7, x + .7, -3, 3, z - .5, z + .6), 'whitewall')
    m.add(m.rbox(24, 29, -5, 5, 22.6, 26, .6), 'steel'); m.paint(m.box(25, 28, -4, 4, 25.2, 99), 'black')
    m.add(m.ell(-20, 0, 24.6, 2.6, 2.6, 2.4), 'redhot')
    m.lightbar(20, 22.2, 10.0, 1.5, 1.2)
    m.cut(m.box(17, 23, -3.0, 3.0, 25.4, 26.2) & (m.m == m.id['bared']))
    m.wheels((-19.6, 20.4), 4.6, 3.6, arch=.7)
    rear_lamps(m, 8)
    m.paint(m.box(-99, -30.2, -7, 7, 7, 17), 'steel')
    m.bumper(31, 3.4, 'whitewall', h=1.2)
    return m


@car
def ambulance():
    m = Model('ambulance', 42, 20, 24)
    m.add(m.rbox(4, 21, -9, 9, 2.6, 9.6, 1.8), 'white')
    van_box(m, 2, 13.4, 19.6, 19, 2.6, 'white', r=1.8, z_belt=9.4, w=18.4)
    glaze(m, 10.6, 16.2, [(7.4, 12.6)], w=18.4)
    m.add(m.rbox(-21, 6, -10, 10, 3, 22, 1.4), 'white')
    # orange band and squares, a green-free cross in red
    m.paint(m.sbox(-22, 22, 8, 99, 6.4, 9.2), 'rust4', 'white')
    m.paint(m.sbox(-22, 22, 8, 99, 6.4, 9.2) & (np.floor((m.X + 60) / 3.4) % 2 == 0), 'goldhot', 'rust4')
    m.paint(m.sbox(-9.4, -6.2, 9, 99, 10.8, 19.2) | m.sbox(-12, -3.6, 9, 99, 13.4, 16.6), 'redhot', 'white')
    m.paint((m.Z > 21) & ((np.abs(m.X + 9) < 1.7) & (m.A < 5.2) | (m.A < 1.7) & (np.abs(m.X + 9) < 5.2)), 'redhot', 'white')
    m.paint(m.box(-99, -20.2, -7, 7, 11.6, 17), 'glass'); m.paint(m.box(-99, -20, -.5, .5, 4, 21), 'whiteline')
    m.lightbar(3.6, 21.4, 7.4, 1.5, 1.1)
    m.wheels((-12, 12.6), 3.8, 2.8)
    grille(m, 20, 4.4, 4.6, 6.4)
    m.head(20.2, 7.0, 5.8, 1.5, rx=1.0, ry=1.7)
    m.bumper(20.6, 3, 'trim'); rear_lamps(m, 9)
    seam(m, 6.2, 3, 17, 'whiteline')
    return m


@car
def riot():
    m = Model('riot', 44, 21, 25)
    van_box(m, -22, 13.6, 20.4, 22, 3, 'p1', r=1.6, z_belt=10.6, w=20.4)
    glaze(m, 12, 18.4, [(7.4, 13.0)], pillar=1.8, w=20.4)
    m.paint(m.sbox(-19, 4.4, 9, 99, 7.4, 10.4), 'p2', 'p1')
    for x in (-15.6, -8.6, -1.6):
        m.paint(m.sbox(x - 2, x + 2, 9, 99, 13.2, 17.4), 'glassblk'); m.paint(m.sbox(x - .4, x + .4, 9, 99, 13.2, 17.4), 'steelline')
    m.paint(m.sbox(-22, 21, 9, 99, 3, 5.0), 'trim', 'p1')
    # mesh over the screen, armour plates with bolts
    for y in (-4.2, 0, 4.2):
        m.paint(m.box(12, 99, y - .36, y + .36, 11, 19), 'steelline', ['glass', 'glasshi'])
    m.add(m.rbox(-19, 6, -7.6, 7.6, 21.4, 23, .5), 'p1'); m.paint(m.box(-16.4, -8, -3.4, 3.4, 22, 99), 'trim'); m.paint(m.box(-1.8, 3.6, -5, 5, 22, 99), 'p2')
    m.lightbar(9.4, 21.6, 7.8, 1.5, 1.1)
    # ram plate
    m.add(m.rbox(20, 22.4, -10, 10, 2.2, 8.4, .8), 'dark')
    for y in (-6, 0, 6):
        m.paint(m.box(21.6, 99, y - .5, y + .5, 2, 8), 'steelline')
    m.head(20.6, 7.8, 9.6, 1.5, rx=1.0)
    m.wheels((-13, 13), 4.2, 3.2)
    rear_lamps(m, 9)
    m.paint(m.box(-99, -21.2, -6.6, -1, 12.6, 17), 'glassblk'); m.paint(m.box(-99, -21.2, 1, 6.6, 12.6, 17), 'glassblk')
    return m


@car
def plough():
    m = Model('plough', 50, 25, 26)
    chassis(m, -24, 16)
    lorry_cab(m, 1, 16.6, 23, 'rust4', w=22, roof='white', zb=3.6)
    # hopper with grit
    m.add(m.rbox(-24.6, -.4, -11, 11, 6, 17, .8), 'rust4')
    m.cut(m.box(-23, -2, -9.4, 9.4, 13.4, 40)); m.paint(m.box(-23.4, -1.6, -9.8, 9.8, 12, 13.6), 'sand3')
    m.add(m.ell(-12, 0, 12.6, 10, 8.4, 4.4) & (m.Z > 12), 'sand4')
    for x in (-18, -12, -6):
        m.add(m.sbox(x - .7, x + .7, 10.6, 11.7, 6, 16.4), 'rust2')
    m.paint(m.box(-99, -24, -11, 11, 7, 11) & (np.floor((m.Y + m.Z + 60) / 3) % 2 == 0), 'inkhot')
    m.paint(m.box(-99, -24, -11, 11, 7, 11), 'goldhot', 'rust4')
    # blade: a tall curl of steel, wider than the lorry
    for q in (0,):
        cx = 25.6; r = 8.6
        d = np.sqrt((m.X - cx - 1.6 + (m.A * .16)) ** 2 + (m.Z - 7.4) ** 2)
        k = (np.abs(d - r + 1) < 1.1) & (m.X < cx - .4 - m.A * .16) & (m.A < 12.4) & (m.Z < 14.2)
        m.add(k, 'goldhot')
        m.paint(k & (m.Z > 12.6), 'redhot'); m.paint(k & (m.Z < 2.2), 'steel')
        m.paint(k & (np.abs(m.A - 6) < .5), 'gold2')
    m.add(m.rod((15, 5, 4), (18, 5, 6), 1.0, True), 'steel')
    m.add(m.rbox(5, 8, -8, 8, 22.6, 24.4, .4), 'trim')
    m.add(m.ell(6.4, 6.4, 25, 1.5, 1.5, 1.5, True), 'amber')
    m.head(15.0, 7.4, 15.2, 1.5, rx=1.2)
    m.wheels((-15, 8.6), 4.9, 3.8, arch=.6)
    rear_lamps(m, 5.4, -24.6)
    return m


@car
def garbage():
    m = Model('garbage', 54, 23, 28)
    chassis(m, -24, 22)
    lorry_cab(m, 14, 27, 21.6, 'p1')
    zt = m.along([(-27, 20), (-20, 27), (-14, 28), (8, 28), (13, 25)], .5)
    m.add((m.X > -20) & (m.X < 13) & (m.Z > 5) & (m.Z < zt) & (m.A < 11.3 - np.maximum(m.Z - 24, 0) * .5), 'p1')
    m.add((m.X > -27) & (m.X < -19) & (m.Z > 6) & (m.Z < zt) & (m.A < 11.3), 'dark')
    m.cut(m.box(-99, -23, -9.2, 9.2, 8, 17)); m.paint(m.box(-99, -21, -9.4, 9.4, 7, 17.6), 'black')
    for x in (-13, -6, 1, 8):
        m.add(m.sbox(x - .7, x + .7, 10.8, 11.8, 5.4, 25), 'p1')
        m.paint(m.sbox(x - .7, x + .7, 11.2, 99, 5, 25), 'p2', 'p1')
    m.paint(m.sbox(-19, 13, 11, 99, 8.4, 10), 'p2', 'p1')
    m.paint((np.abs(m.X + 3) < 5) & (m.A < 5) & (m.Z > 27), 'p1line', 'p1'); m.paint((np.abs(m.X + 3) < 4.2) & (m.A < 4.2) & (m.Z > 27), 'p1', 'p1line')
    m.add(m.ell(-24.6, 5, 10.4, 2.6, 3.2, 3), 'ink5'); m.add(m.ell(-24.8, -3, 10, 2.8, 3.4, 2.8), 'ink3')
    m.add(m.ell(18, 7, 22.6, 1.3, 1.3, 1.3, True), 'amber')
    m.wheels((-15, 20), 4.5, 3.4, arch=.6)
    m.tail(-26.6, 10, 19, .9, 1.2)
    return m


@car
def tourbus():
    m = Model('tourbus', 72, 24, 32)
    van_box(m, -36, 35, 36, 30, 2.8, 'p1', r=2.0, z_belt=11, w=23.4)
    # open upper deck
    m.cut(m.rbox(-34, 27, -10.2, 10.2, 20, 44, 1.0)); m.paint(m.box(-34.4, 27.4, -10.6, 10.6, 18, 20.2), 'ink4')
    for x in np.arange(-30, 24, 6.4):
        for y in (-6.2, 6.2):
            m.add(m.rbox(x - 1.6, x + 1.8, y - 3.4, y + 3.4, 20, 23, .6), 'p2'); m.add(m.rbox(x - 2.6, x - 1, y - 3.4, y + 3.4, 20.4, 26.6, .6), 'p2')
    # some guests
    for x, y, k in ((-10.6, 7, 'red3'), (2, -5, 'teal4'), (8.6, 5.6, 'gold3'), (-23, -7, 'pink4'), (21.6, 7, 'navy4')):
        m.add(m.ell(x + .4, y, 24.6, 1.6, 2.0, 2.6), k); m.add(m.ell(x + .4, y, 28, 1.7, 1.7, 1.8), 'skin5'); m.add(m.ell(x - .2, y, 28.8, 1.7, 1.8, 1.4), 'wood3')
    m.paint(m.box(27, 99, -9, 9, 24.4, 29), 'glass'); m.paint(m.box(27, 99, -6, -3, 24.4, 29), 'glasshi')
    glaze(m, 11.6, 17.6, [(-33 + i * 8, -33 + i * 8 + 6.8) for i in range(7)], rear=12, glass='warmwin', hi='gold3', pillar=2)
    m.paint(m.box(33.6, 99, -9, 9, 11.4, 19), 'glass'); m.paint(m.box(33.6, 99, -7, -3.6, 11.4, 19), 'glasshi')
    m.paint(m.sbox(-36, 37, 10, 99, 19.4, 21), 'p2', 'p1')
    m.paint(m.sbox(-26, 18, 10, 99, 23.2, 27.4), 'p2', 'p1'); m.paint(m.sbox(-22, 14, 10, 99, 24.6, 26), 'p1hot', 'p2')
    m.paint(m.sbox(25, 32, 10.8, 99, 4, 17.6), 'glass'); m.paint(m.sbox(28.2, 28.9, 10.8, 99, 4, 17.6), 'chrome')
    m.wheels((-21, 20), 4.6, 3.6)
    m.head(35.4, 8.6, 6.8, 1.8, rx=1.0); m.bumper(35.8, 3.8, 'trim'); rear_lamps(m, 9)
    return m


@car
def tractor():
    m = Model('tractor', 32, 20, 24)
    # roller behind
    m.add(m.cyly(-12.6, 4.2, 4.0, -9.6, 9.6), 'steel')
    an = np.arctan2(m.Z - 4.2, m.X + 12.6)
    m.paint((np.cos(an * 6) > .55) & m.cyly(-12.6, 4.2, 4.2, -9.6, 9.6), 'steelline', 'steel')
    m.add(m.sbox(-13.2, -4, 9.2, 10, 3.8, 5), 'p1'); m.add(m.box(-6, -2, -2, 2, 4, 5.4), 'trim')
    # body and bonnet
    m.add(m.rbox(-3, 14.4, -3.6, 3.6, 5, 13, 1.2), 'p1')
    m.paint(m.sbox(4, 14, 3, 99, 6.6, 9.8), 'black', 'p1')
    m.paint(m.box(13.6, 99, -2.4, 2.4, 6.4, 11.6), 'whitewall'); m.paint(m.box(14, 99, -.4, .4, 6.4, 11.6), 'black')
    m.paint((m.A < .8) & (m.Z > 12) & (m.X > 1), 'p2hot', 'p1')
    m.add(m.sbox(-6, 1.6, 4.8, 9.6, 10.6, 12.0), 'p1')
    m.add(m.rbox(-5, -1.4, -2.4, 2.4, 9, 11.6, .6), 'black')
    # cab roof on posts
    for x in (-5.4, 1.6):
        m.add(m.rod((x, 4.4, 11), (x, 4.4, 21.6), .55, True), 'trim')
    m.paint(m.box(1, 2.2, -4, 4, 13, 21), 'glass')
    m.add(m.rbox(-7.6, 3.8, -6, 6, 21, 23.4, 1.0), 'p2')
    m.add(m.cylz(9, 0, .9, 12.6, 20), 'chrome')
    m.wheels((-2.6,), 6.4, 3.8, arch=0, hub='goldhot', hubr=.5, out=0)
    m.wheels((10.6,), 3.6, 2.6, track=8, arch=0, hub='goldhot', hubr=.5, out=0)
    m.add(m.box(10, 11.2, -6, 6, 3, 4.4), 'trim')
    m.head(13.8, 2.8, 12.2, 1.1); m.tail(-6.6, 7.4, 12.4, .9, .8)
    return m


@car
def forklift():
    m = Model('forklift', 26, 16, 22)
    m.add(m.rbox(-12.6, 4, -7, 7, 2.4, 8.6, 1.4), 'p1')
    m.add(m.rbox(-13, -6.4, -6.8, 6.8, 3, 11.4, 1.8), 'p1')
    m.paint(m.box(-99, -11.6, -7, 7, 5, 8) & (np.floor((m.Y + m.Z + 60) / 2.6) % 2 == 0), 'inkhot', 'p1')
    m.add(m.rbox(-6.6, -2.6, -3, 3, 8, 10.6, .6), 'p2'); m.add(m.rbox(-7.6, -5.8, -3, 3, 9, 14.6, .6), 'p2')
    m.add(m.rod((1.4, 0, 8), (.2, 0, 12.4), .5), 'trim'); m.add(m.rbox(-1.4, 1, -1.6, 1.6, 12, 13, .4), 'trim')
    for x in (-9.4, 3.2):
        m.add(m.rod((x, 6, 9), (x + (1.6 if x < 0 else -1.4), 5.6, 20), .55, True), 'trim')
    m.add(m.rbox(-9, 3, -6.4, 6.4, 19.4, 20.8, .5), 'p1')
    for y in (-3.4, 0, 3.4):
        m.cut(m.box(-7.4, 1.4, y - 1.1, y + 1.1, 19, 22))
    # mast and raised forks
    m.add(m.sbox(4.4, 6, 3.6, 5.2, 2, 21.6), 'steel'); m.add(m.box(4.4, 6, -5, 5, 20.4, 21.8), 'steel'); m.add(m.box(4.6, 5.8, -5, 5, 10, 11), 'steelline')
    m.add(m.box(6, 6.8, -5.4, 5.4, 7, 11.4), 'dark')
    m.add(m.sbox(6, 13, 2.6, 4.4, 6.8, 7.9), 'chrome')
    m.wheels((-7.6,), 2.9, 2.6, arch=.5); m.wheels((2.6,), 3.5, 3.0, arch=.5)
    m.head(4, 5.8, 17.8, 1.1); m.tail(-12.9, 5, 10, 1.1, .8)
    m.add(m.ell(-7, 0, 21.4, 1.3, 1.3, 1.3), 'amber')
    return m


@car
def mower():
    m = Model('mower', 22, 15, 14)
    m.add(m.rbox(-3.4, 5.4, -7.4, 7.4, 1.4, 4.2, .9), 'dark')
    m.hull([(1, 8.0), (4, 9.0), (9, 8.4), (11, 6.4)], 'p1', zb=2.6, W=8.4, L0=1, L1=11, nr=12, nf=4)
    m.add(m.rbox(-10, -1.4, -5, 5, 4, 7.4, 1.0), 'p1')
    m.paint(m.box(3, 10, -.9, .9, 7, 99), 'p2hot', 'p1')
    m.add(m.rbox(-7, -2.6, -2.9, 2.9, 7, 9.6, .8), 'trim'); m.add(m.rbox(-8.4, -6.4, -2.9, 2.9, 7.6, 13.6, .8), 'trim')
    m.add(m.rod((2.4, 0, 8), (.6, 0, 11.6), .5), 'trim'); m.add(m.cylz(.2, 0, 1.9, 11.2, 12), 'trim')
    m.wheels((-6.4,), 3.7, 3.0, arch=0, hub='goldhot', out=0); m.wheels((7.2,), 2.5, 2.2, track=6.6, arch=0, hub='goldhot', out=0)
    m.paint((np.abs(m.X) < 0) & (m.A < 0), 'black')
    m.head(10.2, 2.6, 6.8, 1.15); m.tail(-9.8, 3.4, 6, 1.1, .7)
    m.add(m.rbox(-13, -9.6, -4.4, 4.4, 3.4, 9.6, 1.2), 'leaf4'); m.paint(m.box(-14, -9, -5, 5, 8.6, 11), 'leaf3')
    return m


@car
def golfcart():
    m = Model('golfcart', 25, 14, 18)
    m.hull([(-12.5, 7.4), (-4, 7.6), (-3, 4.6), (4.4, 4.4), (5.4, 8.2), (10.6, 7.2), (12.5, 5)], 'p1', zb=2.2, nr=10, nf=6, n=5, smooth=.3)
    m.add(m.rbox(-7.4, -2.8, -5.8, 5.8, 6.4, 8.8, .8), 'p2'); m.add(m.rbox(-8.6, -6.8, -5.8, 5.8, 7, 12.4, .7), 'p2')
    m.add(m.rod((4.4, -2.6, 7), (2.6, -2.6, 10.4), .4), 'trim')
    for p, q in (((5.4, 5.6, 7), (2.6, 5.4, 16.4)), ((-9.4, 5.6, 7), (-8.6, 5.4, 16.4))):
        m.add(m.rod(p, q, .5, True), 'trim')
    m.add((np.abs(m.X - 5.2 + (m.Z - 8) * .32) < .5) & (m.A < 5) & (m.Z > 8) & (m.Z < 14.6), 'glass')
    m.add(m.rbox(-11.4, 4.6, -6.8, 6.8, 16, 18, .9), 'p1'); m.paint(m.box(-9, 2, -4.4, 4.4, 17.4, 99), 'p1line'); m.paint(m.box(-8.2, 1.2, -3.6, 3.6, 17.4, 99), 'p1', 'p1line')
    # golf bags
    for y, k in ((-2.6, 'redhot'), (2.4, 'navy4')):
        m.add(m.rod((-11.2, y, 6), (-10.6, y, 12), 1.6), k); m.add(m.rod((-10.6, y - .5, 12), (-10.4, y - .5, 14.4), .5), 'chrome')
    m.wheels((-7.4, 8), 2.7, 2.2, hub='white')
    m.head(11.6, 4.2, 5.8, 1.2); m.tail(-12.2, 4.6, 6, .9, .8)
    return m


@car
def trailer():
    m = Model('trailer', 50, 23, 26)
    chassis(m, -24, 25)
    m.add(m.rbox(-25, 20, -11.3, 11.3, 5.4, 26, 1.0), 'p1')
    m.paint(m.sbox(-25, 20, 11, 99, 5, 7.4), 'steelline')
    m.paint(m.sbox(-25, 20, 11, 99, 12, 16), 'p2', 'p1')
    for x in range(-20, 20, 6):
        m.paint(m.sbox(x - .36, x + .36, 11, 99, 7.4, 25), 'p1line', 'p1'); m.paint(m.box(x - .36, x + .36, -10, 10, 25, 99), 'p1line', 'p1')
    m.add(m.box(20, 25, -1.4, 1.4, 3, 4.6), 'trim'); m.add(m.rod((20, 6, 4), (25, 0, 4), .9, True), 'trim')
    m.paint(m.box(-99, -24.2, -.4, .4, 6, 25), 'p1line'); m.paint(m.box(-99, -24.2, 1.2, 2, 8, 24), 'chrome'); m.paint(m.box(-99, -24.2, -2, -1.2, 8, 24), 'chrome')
    m.wheels((-14, -4.8), 4.2, 3.2, arch=.6)
    rear_lamps(m, 5, -24.8)
    return m


@car
def dodgem():
    m = Model('dodgem', 24, 18, 14)
    e = lambda g: (np.abs(m.X / (11.9 + g)) ** 2.8 + (m.A / (8.9 + g)) ** 2.8 <= 1)
    m.add(e(0) & (m.Z > .8) & (m.Z < 4.6), 'black')
    m.paint(e(0) & (m.Z > 1.8) & (m.Z < 3.4), 'ink4')
    zt = m.along([(-11, 6.4), (-7, 9), (-2, 8.4), (4, 8.6), (9, 7.2), (11.4, 5)], .8)
    k = (np.abs(m.X / 10.6) ** 2.6 + (m.A / 7.6) ** 2.6 + (np.maximum(m.Z - 4, 0) / np.maximum(zt - 4, .5)) ** 3 <= 1) & (m.Z > 3)
    m.add(k, 'p1')
    m.paint((np.abs(m.Y) < 1.6) & (m.X > 3) & (m.Z > 4.6), 'p2hot', 'p1')
    m.paint(((m.X + 8.6) ** 2 + m.A ** 2 < 6) & (m.Z > 6), 'p2hot', 'p1')
    m.cut(((m.X + 2) / 4.8) ** 4 + (m.A / 4.8) ** 4 + (np.minimum(m.Z - 9, 0) / 4.6) ** 4 < 1)
    m.paint(((m.X + 2) / 5.4) ** 4 + (m.A / 5.4) ** 4 + (np.minimum(m.Z - 9, 0) / 5.2) ** 4 < 1, 'ink2')
    m.add(m.rbox(-6.4, -3.4, -3.8, 3.8, 5, 10, .9), 'gold3')
    m.add((np.abs(m.X - 1.4) < .5) & (np.abs(np.sqrt(m.Y ** 2 + (m.Z - 8.6) ** 2) - 1.6) < .55), 'chrome')
    # pole with a star
    m.add(m.rod((-9.4, 0, 6), (-9.4, 0, 20), .45), 'chrome'); m.add(m.ell(-9.4, 0, 15.4, .9, 1.9, 1.9), 'taxisign')
    m.head(10.0, 3.8, 6.2, 1.3); m.tail(-10.2, 4.4, 6, .9, .8)
    for t in np.arange(0, 6.28, .7):
        m.paint(((m.X - 11.6 * np.cos(t)) ** 2 + (m.Y - 8.6 * np.sin(t)) ** 2 < .9) & (m.Z > 3.4) & (m.Z < 5), 'taxisign')
    m.wheel = []
    return m


# ------------------------------------------------------------------ rails
@car
def loco():
    m = Model('loco', 86, 26, 34)
    m.add(m.rbox(-43, 43, -11, 11, 4.6, 9, .6), 'ink3')
    for x in (-30, -20, 20, 30):
        m.add(m.cyly(x, 4.2, 4.2, 6, 10.4, True), 'black'); m.add(m.cyly(x, 4.2, 2.4, 6, 10.8, True), 'hubdark')
    m.add(m.rbox(-14, 14, -10, 10, 1.8, 6, 1.6), 'dark')
    m.paint(m.sbox(-43, 43, 10, 99, 7.2, 8.4), 'goldhot')
    # engine hood, cab near the front, short nose
    m.add(m.rbox(-41, 16, -8.6, 8.6, 8, 25, 2.0), 'teal3')
    m.add(m.rbox(14, 30, -12, 12, 8, 32, 1.8), 'teal3'); m.paint(m.box(13, 31, -14, 14, 30.4, 40), 'ink4', 'teal3')
    m.add(m.rbox(28, 41, -8.6, 8.6, 8, 20, 2.4), 'teal3')
    m.paint(m.sbox(-41, 42, 7, 99, 13, 16.6), 'gold3', 'teal3')
    for x in range(-38, 12, 6):
        m.paint(m.sbox(x, x + 4, 8, 99, 17.6, 22.6), 'ink3'); m.paint(m.sbox(x + 1.6, x + 2.2, 8, 99, 17.6, 22.6), 'steelline')
    for x in (-32, -18):
        m.add(m.cylz(x, 0, 5.4, 24.6, 26.4), 'ink4'); m.paint(m.cylz(x, 0, 4.2, 26, 27), 'black'); m.paint(m.box(x - 5, x + 5, -.5, .5, 26, 27), 'steelline')
        m.paint(m.box(x - .5, x + .5, -5, 5, 26, 27), 'steelline')
    m.add(m.rbox(-8, 2, -4, 4, 24.6, 27.6, .8), 'ink4'); m.add(m.cylz(6, 0, 2.0, 24, 29), 'dark'); m.paint(m.cylz(6, 0, 1.2, 28.6, 30), 'black')
    m.paint(m.box(28.6, 32, -9.6, -1, 21.6, 28), 'glass'); m.paint(m.box(28.6, 32, 1, 9.6, 21.6, 28), 'glass'); m.paint(m.box(28.6, 32, -7.6, -5.4, 21.6, 28), 'glasshi')
    m.paint(m.sbox(17, 26, 11, 99, 20.6, 28), 'warmwin')
    # striped nose, one big lamp
    m.paint(m.box(39.6, 99, -9, 9, 8, 12.6) & (np.floor((m.Y + m.Z + 80) / 3.2) % 2 == 0), 'inkhot'); m.paint(m.box(39.6, 99, -9, 9, 8, 12.6), 'goldhot', 'teal3')
    m.add(m.cylx(0, 20.4, 3.2, 36, 41.2), 'dark'); m.add(m.ell(41, 0, 20.4, 1.4, 2.6, 2.6), 'head'); m.lights['head'] += [[41, 0, 20.4]]
    m.add(m.rbox(41.4, 43.4, -11.6, 11.6, 2.6, 7.6, .8), 'redhot'); m.add(m.rbox(-43.4, -41.4, -11.6, 11.6, 2.6, 7.6, .8), 'redhot')
    m.add(m.sbox(-40, 13, 10.4, 11.0, 13, 14), 'whitewall')
    m.tail(-41.2, 6.4, 18, 1.2, 1.2)
    return m


def bogies(m, xs):
    for x in xs:
        for dx in (-4.6, 4.6):
            m.add(m.cyly(x + dx, 3.8, 3.8, 6, 10, True), 'black'); m.add(m.cyly(x + dx, 3.8, 2.0, 6, 10.4, True), 'hubdark')
        m.add(m.sbox(x - 7, x + 7, 8, 9.6, 3.4, 6), 'dark')


@car
def railcar():
    m = Model('railcar', 78, 25, 28)
    bogies(m, (-27, 27))
    m.add(m.rbox(-39, 39, -12, 12, 5.6, 9.4, .6), 'rust3')
    m.add(m.rbox(-38, 38, -12.2, 12.2, 9, 15, .6), 'rust3'); m.cut(m.box(-36.6, 36.6, -10.8, 10.8, 9.4, 40)); m.paint(m.box(-37, 37, -11, 11, 8, 9.6), 'ink4')
    for x in range(-36, 38, 8):
        m.add(m.sbox(x - .8, x + .8, 11.6, 12.8, 5.6, 15.6), 'rust2')
    m.paint(m.sbox(-9, 9, 12, 99, 9.6, 13.4), 'voss', 'rust3'); eye(m, m.A > 11.8, m.X, m.Z - 11.5, 1.9)
    for x in (-24.6, -8.2, 8.2, 24.6):
        m.add(m.rbox(x - 7, x + 7, -8.6, 8.6, 9, 12, .6), 'dark')
        coil(m, x, 11.6, 24, 6.6)
        m.paint(m.cylz(x, 0, 2.6, 24.4, 25.4), 'steel')
    for x in (-16.4, 0, 16.4):
        m.add(m.box(x - .7, x + .7, -11, 11, 15, 16.4), 'goldhot')
    m.add(m.rbox(38, 40, -2, 2, 5, 8, .4), 'trim'); m.add(m.rbox(-40, -38, -2, 2, 5, 8, .4), 'trim')
    m.tail(-38.6, 9.4, 7.4, 1.2, 1)
    m.wheel = []
    return m


@car
def metro():
    m = Model('metro', 84, 24, 28)
    bogies(m, (-28, 28))
    van_box(m, -42, 40, 42, 27, 4.4, 'steel', r=2.6, z_belt=12, w=23.6)
    m.paint(m.sbox(-43, 43, 10, 99, 9.4, 11.4), 'redhot', 'steel')
    m.paint(m.box(36, 99, -13, 13, 4, 11.4), 'redhot', 'steel')
    glaze(m, 13.4, 21.6, [(-40, -35), (-26, -18), (-16.6, -8.6), (8.6, 16.6), (18, 26)], glass='warmwin', hi='gold3', windscreen=False)
    for x in (-31, 0, 32):
        m.paint(m.sbox(x - 4, x + 4, 11, 99, 5.6, 22.4), 'steelline'); m.paint(m.sbox(x - 3.3, x - .5, 11, 99, 12.6, 21.6), 'warmwin'); m.paint(m.sbox(x + .5, x + 3.3, 11, 99, 12.6, 21.6), 'warmwin')
        m.paint(m.sbox(x - .4, x + .4, 11, 99, 5.6, 22.4), 'black')
    for x, k in ((-22, 0), (-13, 0), (11, 0), (24, 0)):
        m.paint((m.sbox(x - 1.9, x + 1.9, 11, 99, 13.4, 16) | (((m.X - x) ** 2 + (m.Z - 17.4) ** 2 < 3.0) & (m.A > 11))), 'rust2', ['warmwin', 'gold3'])
    m.paint(m.box(38, 99, -9.4, 9.4, 13.4, 22.4), 'glass'); m.paint(m.box(38, 99, -7.4, -4, 13.4, 22.4), 'glasshi'); m.paint(m.box(38, 99, -.5, .5, 5, 23), 'steelline')
    m.paint(m.box(37, 99, -5, 5, 23.6, 26), 'taxisign')
    for y in (-7.4, 7.4):
        m.paint(m.box(-41, 38, y - .4, y + .4, 25, 99), 'steelline')
    for x in (-26, 14):
        m.add(m.rbox(x - 7, x + 7, -5.4, 5.4, 26, 28.6, .8), 'dark')
        for q in (-4, 0, 4):
            m.paint(m.box(x + q - .5, x + q + .5, -4, 4, 28, 99), 'black')
    m.paint(m.box(-99, -41, -5, 5, 6, 22), 'ink3')
    m.head(41.2, 8, 9, 1.6, rx=1); m.tail(-41.6, 9, 9, 1.4, 1.2)
    m.wheel = []
    return m


# ------------------------------------------------------------------ boats
def boat(m, L0, L1, W, zd, body, bow=2.2, stern=8, zb=0.0, sheer=0.0, flare=.12):
    """A hull with a pointed bow, deck at zd."""
    u = (m.X - (L0 + L1) / 2) / ((L1 - L0) / 2)
    n = np.where(u > 0, bow, stern)
    lift = sheer * np.clip(u, 0, 1) ** 2
    hw = W / 2 * np.maximum(1 - np.abs(np.clip(u, -1, 1)) ** n, 0) ** (1 / np.where(u > 0, bow * .8, stern))
    t = np.clip(m.Z / (zd + lift), 0, 1)
    k = (m.A < hw * (1 - flare + flare * t)) & (m.Z < zd + lift) & (m.Z >= zb) & (np.abs(u) < 1)
    m.add(k, body)
    return hw, lift, u


@car
def tugboat():
    m = Model('tugboat', 84, 34, 40)
    hw, lift, u = boat(m, -42, 42, 33, 13, 'p1', bow=2.4, stern=5, sheer=5)
    m.paint(m.Z < 3.6, 'ink2'); m.paint((m.Z > 3.6) & (m.Z < 5), 'whitewall')
    inner = (m.A < hw - 2.0) & (m.Z > 9.6 + lift) & (np.abs(u) < .955)
    m.cut(inner); m.paint((m.A < hw - 1.6) & (m.Z > 8 + lift) & (m.Z < 9.8 + lift) & (np.abs(u) < .96), 'wood4')
    for y in range(-14, 15, 4):
        m.paint((np.abs(m.Y - y) < .3) & (m.Z > 9 + lift) & (m.Z < 9.8 + lift) & (m.m == m.id['wood4']), 'wood3')
    m.paint((m.A > hw - 2.1) & (m.Z > 12 + lift), 'p2', 'p1')
    # tyres along the side as fenders
    for x in (-32, -21, -10, 1, 12, 23):
        w = float(np.interp(x, m.X[:, 0, 0], hw[:, 0, 0]))
        d = np.sqrt((m.X - x) ** 2 + (m.Z - 8.4) ** 2)
        m.add((np.abs(d - 2.5) < 1.2) & (np.abs(m.A - w - .3) < 1.0), 'black')
    # big rope fender on the bow
    m.add(m.ell(40, 0, 13.6, 3.0, 6.0, 3.6), 'ropes'); m.paint(m.ell(40, 0, 13.6, 4, 7, 4) & (np.floor((m.Y + m.Z) / 2) % 2 == 0), 'sand3', 'ropes')
    # deckhouse, wheelhouse with warm windows
    m.add(m.rbox(-16, 17, -9.4, 9.4, 9, 21, 1.4), 'p2'); m.paint(m.box(-17, 18, -11, 11, 9, 11.4), 'p1', 'p2')
    for x in (-10, -2.6, 11):
        m.paint(((m.X - x) ** 2 + (m.Z - 15.6) ** 2 < 4.4) & (m.A > 8.4), 'chrome'); m.paint(((m.X - x) ** 2 + (m.Z - 15.6) ** 2 < 2.4) & (m.A > 8.4), 'warmwin')
    m.paint(m.sbox(2.6, 6.6, 8.6, 99, 10.4, 18.6), 'wood3')
    m.add(m.rbox(-17, 18.6, -10.6, 10.6, 20.4, 21.8, .5), 'wood4')
    m.add(m.rbox(3, 16, -7.4, 7.4, 21, 32, 1.6), 'p2')
    m.paint(m.box(14, 99, -6.2, 6.2, 25, 30), 'warmwin'); m.paint(m.sbox(4.6, 13.6, 6.4, 99, 25, 30), 'warmwin'); m.paint(m.box(-99, 4.2, -5, 5, 25, 30) & (m.X > 2.6), 'warmwin')
    for q in (-2, 2):
        m.paint(m.box(14, 99, q - .4, q + .4, 25, 30), 'whitewall', 'warmwin')
    m.paint(m.sbox(8.8, 9.6, 6.4, 99, 25, 30), 'whitewall', 'warmwin')
    m.add(m.rbox(1.6, 17.8, -8.8, 8.8, 31.6, 33.6, .8), 'p1')
    m.add(m.rod((6, 0, 33), (6, 0, 42), .7), 'chrome'); m.add(m.ell(6, 0, 40.8, 1.2, 1.2, 1.2), 'head')
    m.add(m.ell(14, 4.6, 35.2, 1.6, 1.7, 1.6), 'chrome'); m.add(m.ell(15.2, 4.6, 35.2, 1.2, 1.3, 1.3), 'head'); m.lights['head'] += [[15.4, 4.6, 35.2]]
    # funnel
    m.add((((m.X + 7 + (m.Z - 21) * .16) / 5.6) ** 2 + (m.Y / 4.4) ** 2 <= 1) & (m.Z > 21) & (m.Z < 37), 'p1')
    m.paint((m.X < -.8) & (m.Z > 29) & (m.Z < 32.4) & (m.A < 5), 'p2', 'p1'); m.paint((m.X < -.8) & (m.Z > 34.4), 'inkhot', 'p1'); m.paint((m.X < -.8) & (m.Z > 36.2) & (m.A < 3) & (np.abs(m.X + 9.4) < 4.2), 'black')
    # winch and tow rope
    m.add(m.cyly(-24, 12.6, 3.0, -4.6, 4.6), 'ropes'); m.add(m.sbox(-27, -21, 4.6, 6, 9, 16), 'dark')
    m.add(m.cylz(-34, 3.6, 1.3, 9, 14.6, True), 'dark'); m.add(m.cylz(31, 3, 1.2, 9, 18.4, True), 'dark')
    m.add(m.ell(11, 10.8, 24.4, .8, .8, .8, True), 'amber')
    m.add(m.ell(-41, 0, 14, 1, 1, 1), 'tail'); m.lights['tail'] += [[-41, 0, 14]]
    return m


@car
def ferry():
    m = Model('ferry', 130, 46, 40)
    e = np.abs(m.X) / 65
    hw = 22.6 * np.maximum(1 - e ** 5, 0) ** .28
    m.add((m.A < hw * (.9 + .1 * np.clip(m.Z / 9, 0, 1))) & (m.Z < 9), 'p2')
    m.paint(m.Z < 2.6, 'red2'); m.paint((m.Z > 2.6) & (m.Z < 3.8), 'whitewall')
    m.paint((m.Z > 7.8) & (m.A < 13), 'ink4'); m.paint((m.Z > 7.8) & (m.A >= 13), 'teal3')
    # lane marks on the car deck
    for y in (0,):
        m.paint((np.abs(m.Y - y) < .6) & (m.Z > 7.8) & (np.floor((m.X + 80) / 4) % 2 == 0), 'whitewall')
    m.paint((np.abs(m.A - 12.4) < .6) & (m.Z > 7.8), 'goldhot')
    # ramps
    m.add(m.rbox(58, 66, -11, 11, 7, 11, .6), 'steel'); m.add(m.rbox(-66, -58, -11, 11, 7, 11, .6), 'steel')
    m.paint((np.abs(m.X) > 57) & (m.A < 11) & (m.Z > 7.8) & (np.floor((m.Y + np.abs(m.X) + 80) / 3) % 2 == 0), 'goldhot', 'steel')
    # bulwarks
    m.add((m.A < hw) & (m.A > hw - 1.6) & (m.Z > 8) & (m.Z < 13) & (np.abs(m.X) < 57), 'p1')
    # side houses carry the bridge across the middle
    m.add(m.sbox(-34, 34, 13.6, 21.6, 8, 23), 'p1')
    for x in range(-30, 32, 9):
        m.paint(m.sbox(x - 2.8, x + 2.8, 20.6, 99, 13, 19), 'warmwin')
    m.paint(m.sbox(-35, 35, 21, 99, 9, 11), 'p2', 'p1')
    m.add(m.rbox(-34, 34, -22, 22, 22, 24.4, .6), 'p1'); m.paint(m.box(-31, 31, -19.6, 19.6, 24, 99), 'teal4')
    for x in (-24, -16, 16, 24):
        for y in (-14, 14):
            m.add(m.rbox(x - 2, x + 2, y - 4.4, y + 4.4, 24, 26.4, .5), 'wood4')
    m.add(m.rbox(-9, 9, -17, 17, 24, 34, 1.4), 'p1')
    m.paint(m.box(7.4, 99, -15.4, 15.4, 28, 32) & (m.X < 10), 'warmwin'); m.paint(m.box(-10, -7.4, -15.4, 15.4, 28, 32), 'warmwin'); m.paint(m.sbox(-7, 7, 16, 99, 28, 32), 'warmwin')
    for y in (-10, -5, 0, 5, 10):
        m.paint((np.abs(m.Y - y) < .6) & (m.Z > 27) & (m.Z < 33), 'p1', 'warmwin')
    m.add(m.rbox(-10, 10, -18, 18, 33.4, 35.4, .7), 'p2')
    m.add(m.rbox(-4, 4, -13, -7, 35, 42, 1.4), 'red3'); m.paint(m.box(-5, 5, -14, -6, 39.6, 41), 'whitewall', 'red3'); m.paint(m.box(-3, 3, -12, -8, 41, 99), 'black')
    m.add(m.rod((0, 5, 35), (0, 5, 42), .8), 'chrome'); m.add(m.ell(0, 5, 41.4, 1.4, 1.4, 1.4), 'head')
    # orange boats
    for x in (-23, 23):
        m.add(m.ell(x, 21.4, 26.4, 6, 2.6, 2.4, True), 'rust4')
    m.head(57, 17, 12, 1.8); m.tail(-57, 17, 12, 1.6, 1.6, 1.2)
    m.wheel = []
    return m


# ------------------------------------------------------------------ in the air
@car
def drone():
    m = Model('drone', 18, 18, 6, R=5)
    d = np.sqrt(m.X ** 2 + m.Y ** 2)
    m.add((d / 6.4) ** 2.4 + (np.abs(m.Z - 3.2) / 2.9) ** 2.4 <= 1, 'voss')
    for sx, sy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        x, y = sx * 5.6, sy * 5.6
        q = np.sqrt((m.X - x) ** 2 + (m.Y - y) ** 2)
        m.add((q < 3.4) & (q > 2.2) & (np.abs(m.Z - 3.4) < .8), 'dark'); m.add((q <= 2.2) & (np.abs(m.Z - 3.2) < .5), 'steel')
        m.paint((q <= 2.2) & (np.abs((m.X - x) * sy - (m.Y - y) * sx) < .6), 'steelline', 'steel')
        m.add(q < .7, 'dark') if False else None
    m.add((d / 6.0) ** 2.4 + (np.abs(m.Z - 3.4) / 3.2) ** 2.4 <= 1, 'voss')
    m.paint((np.abs(d - 5.2) < .55) & (m.Z > 3), 'cold')
    # the eye sits on the front slope
    q = np.sqrt((m.X - 2.0) ** 2 + m.Y ** 2)
    m.paint((q < 3.2) & (m.Z > 3.2), 'inkhot', 'voss'); m.paint((q < 1.7) & (m.Z > 3.2), 'headcold')
    m.add(m.ell(4.8, 0, 2.4, 1.9, 2.0, 1.9), 'inkhot'); m.add(m.ell(6.2, 0, 2.2, 1.0, 1.2, 1.2), 'headcold')
    m.lights['head'] += [[4, 0, 0]]
    m.tail(-5.6, 1.6, 3.2, .8, .6)
    return m


@car
def heli():
    m = Model('heli', 60, 16, 20, R=4)
    # cabin, boom, fin, skids
    m.add(m.ell(12, 0, 9.6, 14.5, 7.4, 6.8), 'p1')
    m.add((np.sqrt(m.Y ** 2 + (m.Z - 11.6 - (-m.X) * .04) ** 2) < 1.4 + np.clip(m.X + 28, 0, 40) * .1) & (m.X < 6) & (m.X > -29), 'p1')
    m.add(m.rbox(-2, 13, -3.6, 3.6, 14, 18.4, 1.4), 'p1'); m.paint(m.sbox(3, 11, 3, 99, 15, 17.4), 'black')
    m.paint((m.X > 14.6 - np.maximum(9 - m.Z, 0) * -.4) & (m.Z > 7.4) & (m.A > .4), 'glass', 'p1')
    m.paint((m.X > 14.6) & (m.Z > 8) & (np.abs(m.A - 3.4) < .8), 'glasshi', 'glass')
    m.paint(m.sbox(5.4, 12.6, 5, 99, 9.4, 13.6), 'glass', 'p1')
    m.paint((m.Z < 7.4) & (m.X > -3) & (m.X < 26), 'p2', 'p1')
    m.paint((np.abs(m.X + 12) < 3) & (m.A < 9), 'p2', 'p1')
    m.add((np.abs(m.Y) < .8) & (m.X > -30) & (m.X < -23) & (m.Z > 10) & (m.Z < 12 + (-22 - m.X) * 1.3), 'p2')
    m.add(m.rbox(-23, -19, -6.4, 6.4, 12, 13.2, .5), 'p1')
    m.add(m.cylz(5.4, 0, 1.3, 18, 21), 'dark')
    m.add(m.cyly(-27.4, 15, 3.2, 1.0, 1.7), 'steel')
    m.add(m.rbox(0, 22, 5.6, 6.8, .4, 1.6, .5), 'trim'); m.add(m.rbox(0, 22, -6.8, -5.6, .4, 1.6, .5), 'trim')
    for x in (4, 17):
        m.add(m.rod((x, 6.2, 1), (x, 4, 5), .5, True), 'trim')
    m.add(m.ell(21, 0, 3.6, 1.8, 1.8, 1.6), 'dark'); m.add(m.ell(22, 0, 3.2, 1.3, 1.4, 1.3), 'head'); m.lights['head'] += [[22, 0, 3]]
    m.add(m.ell(-29, 0, 21, .9, .9, .9), 'tail'); m.lights['tail'] += [[-29, 0, 21]]
    m.add(m.ell(7, 6.8, 7.8, 1, 1, 1, True), 'amber')
    m.wheel = []
    return m


def rotor_frames():
    """Four frames of a big blurred disc, dithered so that the ground shows through. Turns by 22.5 degrees a frame."""
    from atlas import Sprite
    from palette import c
    out = {}
    R = 27
    for f in range(4):
        s = Sprite(2 * R + 3, 2 * R + 3, R + 1, R + 1)
        y, x = np.mgrid[-R - 1:R + 2, -R - 1:R + 2]
        d = np.hypot(x, y); a = np.arctan2(y, x)
        ph = f * np.pi / 8
        blade = np.abs(((a - ph + np.pi / 4) % (np.pi / 2)) - np.pi / 4)
        off = ((a - ph) % (np.pi / 2))          # 0 at the blade, grows behind it
        core = (blade * d < 1.3) & (d < R)
        smear = (d < R) & (off < .62) & ((x + y) % 2 == 0)
        thin = (d < R) & ((x + 2 * y) % 5 == 0) & (y % 2 == 0)
        rim = (np.abs(d - R + .6) < .6) & ((x + y) % 2 == 0)
        hub = d < 2.6
        a_ = core | smear | thin | rim | hub
        col = np.zeros(s.color.shape[:2] + (3,), np.uint8); col[...] = c('ink', 4)
        col[smear] = c('ink', 5); col[core] = c('ink', 6); col[rim] = c('ink', 6); col[hub] = c('ink', 2)
        s.color[..., :3] = np.where(a_[..., None], col, 0); s.color[..., 3] = a_ * 255
        s.z[...] = np.where(a_, 22, 0); s.gloss[...] = .3; s.mains[...] = False
        out[f'rotor_{f}'] = s
    return out

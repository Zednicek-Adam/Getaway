"""FINALE. The dark is a wave behind you. June's theme with everything on."""
from ._kit import *  # noqa: F401,F403

BUS = {'main': {'drive': 1.7}}


def build():
    s = Song('finale', 150, 32, key='Em')
    H = ['Em', 'Em', 'C', 'C', 'Am', 'Am', 'B7', 'B7', 'Em', 'D', 'G', 'Cmaj7', 'Am7', 'Em/B', 'B7sus4', 'B7',
         'G', 'D/F#', 'Em7', 'Cmaj7', 'G/B', 'Am7', 'Am7', 'B7', 'Em', 'Em', 'Cmaj7', 'Cmaj7', 'Am7', 'Am7', 'B7sus4', 'B7']
    s.harmony(H)
    M = 'main'
    s.room(M, 'plate', secs=2., dark=.9, pre=.02, lp=9500, hp=250)
    A = 'b4/1 e5/1 g5/.5 b5/1.5 | a5/.5 g5/1 f#5/.5? g5/2 | e5/1.5 g5/.5 c6/1 b5/1 | g5/1 e5/3 | a5/1.5 c6/.5 a5/1 e5/1 | a5/1 g5/.5 a5/.5 c6/2~ | d#6/2! c6/.5 b5/1.5 | a5/1 f#5/2.5 r/.5 |'
    B = 'b4/.5 e5/.5 g5/.5 b5/1.5 e6/1 | d6/1.5 a5/.5 f#5/1 a5/1 | b5/1.5 d6/.5 g6/1! d6/1 | c6/1 b5/1 g5/2 | a5/.5 c6/.5 e6/1.5 d6/.5 c6/1 | b5/2 g5/1 e5/1 | f#5/1 e5/1 b5/2~ | d#6/2! b5/1 f#5/1 |'
    C = 'd5/.5 g5/.5 b5/1.5 a5/.5 g5/1 | a5/1.5 f#5/.5 d5/2 | e5/.5 g5/.5 b5/1.5 d6/.5 b5/1 | c6/1.5 b5/.5 g5/2 | d6/1.5 c6/.5 b5/1 g5/1 | c6/1.5 b5/.5 a5/1 e5/1 | a5/1 b5/.5 c6/1.5 e6/1~ | d#6/3 r/1 |'
    D = A.split('d#6/2!')[0] + 'e6/2! d6/.5? b5/1.5 | d#6/2! f#6/2'
    m = s.part(M, 'lead', db=-1, role='mel', bands=[('hp', 280, 0, .7), ('peak', 2600, 1.5, 1), ('lp', 9500, 0, .7)], delay=(1, .75, .36, .22, 3800), rev=.24, comp=(-20, 2.5), sat=.2)
    m.play(lead, A + B + C + D, legato=.96, ms=3)
    m2 = s.part(M, 'brass', db=-7, pan=-.2, bands=[('hp', 180, 0, .7), ('lp', 6000, 0, .7)], rev=.25, sat=.2)
    m2.play(brass, A, up=-12, legato=.95, log=False)
    m2.play(brass, D, bar=24, up=-12, legato=.95, log=False)
    m2.play(brass, 'g3+d4/3.5! r/.5 | f#3+d4/3.5 r/.5 | g3+e4/3.5 r/.5 | g3+e4/3.5 r/.5 | b3+g4/3.5! r/.5 | a3+e4/3.5 r/.5 | c4+e4/3.5 r/.5 | b3+d#4/2 a3+f#4/1.5 r/.5', bar=16, log=False, vel=.85)
    c = s.part(M, 'chip', db=-11, pan=.35, bands=[('hp', 700, 0, .7)], delay=(.5, .75, .35, .3), rev=.12)
    c.play(chip, B, bar=8, log=False)
    c.play(chip, D, bar=24, up=12, log=False, vel=.8)
    ch = s.part(M, 'choir', db=-15, bands=[('hp', 280, 0, .7), ('lp', 7000, 0, .7)], rev=.45, width=1.3)
    ch.chords(choir, held(s, voicings(H, 'g3', 'g5', 4)), vel=.85, legato=1.02)
    p = s.part(M, 'pad', db=-12, duck=.9, bands=[('hp', 240, 0, .7), ('lp', 7000, 0, .7), ('peak', 900, -1.5, 1)], rev=.25, width=1.35)
    p.chords(glow, held(s, voicings(H, 'e3', 'e5', 4)), vel=.85, legato=1.)
    a = s.part(M, 'arp', db=-3.5, pan=-.3, duck=.5, bands=[('hp', 420, 0, .7)], delay=(.75, .5, .35, .3, 5000), rev=.12)
    arp(a, pluck, s, [0, 1, 2, 3, 4, 3, 2, 1], voicings(H, 'e4', 'e5', 4), vel=.6, only=[b for b in range(32) if b not in (16, 17)], ms=2)
    b = s.part(M, 'bass', db=-2, duck=.85, bands=[('peak', 300, -2, 1), ('peak', 800, 2, 1), ('lp', 5500, 0, .7)], sat=.3, comp=(-18, 3))
    bassline(b, sawbass, s, ['r/.25? r/.25 o/.25 r/.25 ' * 4, 'r/.25? r/.25 o/.25 r/.25 r/.25? r/.25 o/.25 r/.25 r/.25? r/.25 o/.25 r/.25 f/.25 o/.25 f/.25 a/.25'], low='e1', legato=.75, ms=2)
    d = s.part(M, 'kit', db=-1.5, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.08, comp=(-16, 3.5))
    cf = {7: 'x...x...x.x.x.x.', 15: 'x...x...x.......', 16: 'x...............', 17: '........x.......', 23: 'x...x...x.x.x.x.', 31: 'x...x...x.......'}
    d.hits(kick(f=51, sweep=180, dec=.16, click=.45, drive=.7), 'x...x...x...x...', fills=cf)
    sn = s.part(M, 'snare', db=-3, rev=.1, rev2=.35, bands=[('hp', 130, 0, .7)])
    sn.hits(snare(f=190, tone=.5, dec=.15, bright=8000, snap=.6, crunch=.5), ['....X.......X..-', '....X..-....X.-o'], fills={7: '....X...x.x.XoxX', 15: '....X.x.xoxxXXXX', 16: '................', 17: '............ooxx', 23: '....X...x.xxXxXX', 31: '....X.x.xxxxXXXX'})
    t = s.part(M, 'toms', db=-7, rev=.2)
    for f, pan, pats in ((150, -.5, {7: 'x.x.............', 23: 'x.x.............'}), (105, 0, {7: '......xx........', 16: 'x.......x.......', 23: '......xx........'}), (70, .4, {0: 'x.......x.......', 16: 'x.....x...x.x...', 17: 'x..x..x.x.x.x.x.', 24: 'x.......x.......'})):
        t.hits(tom(f=f, dec=.3), '.', only=[], fills=pats, pan=pan)
    h = s.part(M, 'top', db=-7.5, pan=.15, bands=[('hp', 3000, 0, .7)])
    on = [b for b in range(32) if b not in (16, 17)]
    h.hits(hat(dec=.025, metal=.6), 'xoxoxoxoxoxoxoxo', only=on)
    h.hits(hat(dec=.1, metal=.6), '..x...x...x...x.', only=on)
    h.hits(ride(dec=.5), 'x...x...x...x...', only=range(24, 32), pan=-.5, vel=.6)
    h.hits(crash(dec=1.5), 'x...............', only=[0, 8, 16, 18, 24], vel=.9)
    s.sidechain(M, s.pattern_beats('x...x...x...x...', fills=cf), .65, .22)
    z = s.part(M, 'riser', db=-13, rev=.2)
    z.add(56, riser(s.sec * 8))
    z.add(88, riser(s.sec * 8))
    return s

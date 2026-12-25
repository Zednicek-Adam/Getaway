"""GARAGE. Moss's radio: lo-fi, kettle on. The client's hook (d c d f) sits in the vibraphone, D dorian as he wrote it."""
from ._kit import *  # noqa: F401,F403

BUS = {'main': {'wow': 2.2, 'drive': 1.4, 'tilt': [('hs', 7000, -4)]}}


def build():
    s = Song('garage', 78, 16, swing=(.5, .6), key='Dm')
    H = ['Dm9', 'Fmaj9', 'G13', 'Am7'] * 2 + ['Dm9', 'Em7', 'Fmaj9', 'G13', 'Dm9', 'Am7', 'G13', 'A7b13']
    s.harmony(H)
    M = 'main'
    s.room(M, 'plate', secs=1.4, dark=1.3, pre=.02, lp=6500)
    k = s.part(M, 'keys', db=-3, trem=(.5, .45), bands=[('hp', 170, 0, .7), ('lp', 3800, 0, .7), ('peak', 420, -2, 1)], rev=.2, sat=.2, duck=.5)
    vv = voicings(H, 'e3', 'd5', 4, rootless=True)
    k.chords(inst(epiano, bright=.6), [(i * 4 + o, l, v) for i, v in enumerate(vv) for o, l in (((0, 1.8), (2.5, 1.1)) if i % 2 == 0 else ((0, 1.2), (1.75, .5), (3, .8)))], vel=.62, strum=.013, ms=8)
    m = s.part(M, 'vibes', db=1, role='mel', pan=.12, bands=[('hp', 280, 0, .7), ('lp', 7000, 0, .7)], delay=(.75, 1.5, .4, .3, 3200), rev=.25)
    m.play(vibes, 'r/1 d5/1.5 c5/.25 d5/.25 f5/1 | r/1 c5/1.5 a4/.25 c5/.25 e5/1 | r/1 b4/1.5 a4/.25 b4/.25 d5/1 | r/1 e5/1 c5/.5 a4/1.5 | r/1 d5/1.5 c5/.25 d5/.25 f5/1 | r/1 c5/1.5 a4/.25 c5/.25 e5/1 | r/1 d5/1.5 b4/.25 d5/.25 e5/1 | r/2 c5/.5 e5/.5 g5/1', ms=10)
    n = s.part(M, 'guitar', db=-1, role='mel', pan=-.2, bands=[('hp', 200, 0, .7), ('lp', 4500, 0, .7)], delay=(.75, 1, .3, .2, 2600), rev=.22)
    n.play(inst(string, bright=.3, damp=.45, pos=.2, ring=2.2, r=.1, body=.35, slide=.05), 'a4/.5 d5/.5 f5/.5 a5/1.5 r/1 | g5/.5 e5/1.5~ d5/.5? e5/1.5 | r/1 c5/.5 e5/.5 a5/1 g5/1 | e5/1.5~ d5/.5 b4/2 | a4/.5 d5/.5 f5/.5 a5/1 c6/1.5 | c6/1 g5/1 e5/1.5 r/.5 | d5/1 e5/.5 f5/.5 b5/1.5 r/.5 | a5/1 g5/.5 e5/.5 c#5/1.5 r/.5', bar=8, ms=10)
    b = s.part(M, 'bass', db=0, bands=[('lp', 1500, 0, .7), ('peak', 90, 1.5, .8), ('peak', 300, -2, 1)], comp=(-18, 3), duck=.3)
    bassline(b, upright, s, ['r/1.5 r/.25? f/.75 s/.5? r/.5 -/.5', 'r/1.5 r/.25? f/.75 -/.5 a/1?'], low='e1', legato=.92, ms=8)
    p = s.part(M, 'pad', db=-17, duck=.6, bands=[('hp', 240, 0, .7), ('lp', 2600, 0, .7)], rev=.35, width=1.3)
    p.chords(warm, held(s, voicings(H, 'c3', 'c5', 4, rootless=True)), vel=.7, legato=1.02)
    d = s.part(M, 'kit', db=-2.5, bands=[('peak', 360, -2, 1), ('lp', 8500, 0, .7)], rev=.08, comp=(-18, 3.5), sat=.2)
    kp = ['x......xx.......', 'x..x....x.x.....']
    kf = {7: 'x......xx.....x.', 15: 'x......xx.......'}
    d.hits(kick(f=54, sweep=120, dec=.17, click=.18, drive=.5, lp=3800), kp, fills=kf, ms=5)
    d.hits(snare(f=180, tone=.55, dec=.1, bright=4500, snap=.35), ['....x.......x...', '....x..-....x..-'], fills={7: '....x..-....x.xo', 15: '....x..-..o-xoxx'}, vel=.9, ms=6)
    h = s.part(M, 'hats', db=-10, pan=.25, bands=[('lp', 9000, 0, .7)])
    h.hits(hat(dec=.03, metal=.35), ['x-o-x-o-x-o-x-oo', 'x-o-x-ooxoo-x-o-'], ms=7)
    h.hits(hat(dec=.14, metal=.35), ['..............o.', '................'])
    crackle(s, M, 'dust', -25, density=16)
    s.sidechain(M, s.pattern_beats(kp, fills=kf), .4, .25)
    return s

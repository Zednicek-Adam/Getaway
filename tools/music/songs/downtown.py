"""DOWNTOWN. Glass, clocks and big low brass. June's theme comes home to E minor and is finally heard whole."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'drive': 1.4}, 'lit': {'drive': 1.3}, 'chase': {'drive': 1.6}}


def build():
    s = Song('downtown', 118, 18, key='Em')
    H = ['Em', 'Em', 'Cmaj7', 'Cmaj7', 'Am7', 'Am7', 'B7', 'B7', 'Em', 'D', 'G', 'Cmaj7', 'Am7', 'Em/B', 'B7sus4', 'B7', 'Em', 'Em']
    s.harmony(H)
    s.room('bed', 'hall', secs=3.2, dark=1.1, pre=.03, lp=7500, hp=220)
    s.room('lit', 'hall', secs=2.6, dark=.9, pre=.03, lp=9000, hp=240)
    s.room('chase', 'plate', secs=1.3, dark=1., lp=8500)
    lowbrass = inst(voice, shape='saw', uni=6, det=13, spread=.7, cut=300, env=1.7, fa=.12, fd=1.1, fs=.5, a=.07, d=.8, s=.85, r=.35, res=.4, drive=.3)

    # ---- bed ----
    b = s.part('bed', 'low brass', db=-2.5, bands=[('hp', 40, 0, .7), ('peak', 280, -2, 1), ('lp', 3200, 0, .7)], rev=.22, comp=(-18, 2.5))
    b.play(lowbrass, 'e2+b2/3! r/1 | r/2.5 e2+b2/.5? g2+b2/1? | c2+g2/3! r/1 | r/4 | a1+e2/3! r/1 | r/2.5 a1+e2/.5? c2+e2/1? | b1+f#2/3! r/1 | r/3 b1+f#2/1? |'
           'e2+b2/3! r/1 | d2+a2/3 r/1 | g2+d3/3! r/1 | c2+g2/3 r/1 | a1+e2/3! r/1 | b1+g2/3 r/1 | b1+e2/3! r/1 | b1+d#2/2 b1+f#2/2 | e2+b2/3! r/1 | r/4', vel=.9)
    c = s.part('bed', 'clock', db=-1, rev=.15, bands=[('hp', 500, 0, .7)])
    c.hits(tick(f=3400, dec=.008), 'x...o...x...o...', pan=-.3, ms=0)
    c.hits(tick(f=5100, dec=.005), '..-...-...-..--.', pan=.35, ms=0)
    u = s.part('bed', 'pulse', db=0, duck=.4, bands=[('hp', 90, 0, .7), ('lp', 2600, 0, .7)], rev=.08, delay=(.75, .5, .3, .2))
    bassline(u, inst(voice, shape='saw', uni=2, det=6, cut=260, env=1.6, fd=.09, a=.002, d=.12, s=.1, r=.05, res=1.4), s,
             ['r/.5 r/.25? r/.25? r/.5 r/.25? r/.25? r/.5 r/.25? r/.25? f/.5 r/.5?'], low='c2', vel=.8, legato=.8, ms=2)
    p = s.part('bed', 'glass pad', db=-16, bands=[('hp', 220, 0, .7), ('lp', 4000, 0, .7)], rev=.45, width=1.3)
    p.chords(ooh, held(s, voicings(H, 'e3', 'e5', 4)), vel=.6, legato=1.03)
    d = s.part('bed', 'heart', db=-5, rev=.15)
    d.hits(kick(f=44, sweep=80, dec=.26, click=.06, drive=.4, lp=1000), ['x.o.............', 'x.o.......o.....'])
    d.hits(metal(f=230, dec=.6, seed=12, top=8), ['................', '............-...', '................', '........-.......'], pan=.4, vel=.8)
    air(s, 'bed', 'height', -28, 250, 2000, 4)

    # ---- lit ----
    m = s.part('lit', 'theme', db=-2, role='mel', bands=[('hp', 230, 0, .7), ('peak', 2400, 1, 1), ('lp', 8500, 0, .7)], delay=(1, 1.5, .32, .2, 3400), rev=.28, comp=(-20, 2.5), sat=.15)
    A = ('b4/1 e5/1 g5/.5 b5/1.5 | a5/.5 g5/1 f#5/.5? g5/2 | e5/1.5 g5/.5 c6/1 b5/1 | g5/1 e5/3 | a5/1.5 c6/.5 a5/1 e5/1 | a5/1 g5/1 c6/2~ | d#6/2! c6/.5 b5/1.5 | a5/1 f#5/2.5 r/.5 |')
    m.play(brass, A, legato=.96)
    m.play(lead, 'b4/.5 e5/.5 g5/.5 b5/1.5 e6/1 | d6/1.5 a5/.5 f#5/1 a5/1 | b5/1.5 d6/.5 g6/1! d6/1 | c6/1 b5/1 g5/2 | a5/.5 c6/.5 e6/1.5 d6/.5 c6/1 | b5/2 g5/1 e5/1 | f#5/1 e5/1 b5/2~ | d#6/2! b5/1 f#5/1 | e5/3.5 r/.5', bar=8, legato=.96)
    m2 = s.part('lit', 'theme below', db=-9, pan=-.25, bands=[('hp', 160, 0, .7), ('lp', 4000, 0, .7)], rev=.25)
    m2.play(brass, A, up=-12, legato=.96, log=False, vel=.8)
    st = s.part('lit', 'strings', db=-10.5, duck=.45, bands=[('hp', 260, 0, .7), ('lp', 7000, 0, .7), ('peak', 900, -1.5, 1)], rev=.35, width=1.35)
    st.chords(inst(voice, shape='bow', uni=6, det=14, spread=.95, cut=2600, env=.5, fa=.4, fs=.8, a=.22, d=1, s=.9, r=.6, vib=9), held(s, voicings(H, 'e3', 'g5', 4)), vel=.75, legato=1.02)
    a = s.part('lit', 'windows', db=-3, pan=.3, duck=.3, bands=[('hp', 450, 0, .7)], delay=(.75, 1, .4, .35, 5000), rev=.2)
    arp(a, pluck, s, [0, 1, 2, 3, 1, 2, 3, 4], voicings(H, 'e4', 'e5', 4), vel=.55, only=[1, 3, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17])
    d = s.part('lit', 'kit', db=-4, bands=[('peak', 360, -2, 1)], rev=.14, comp=(-18, 3))
    kp = ['x.....x...x.....', 'x.....x...x..x..']
    kf = {7: 'x.....x...x.x.x.', 15: 'x.....x...x.x...', 17: 'x...x.....x.....'}
    d.hits(kick(f=48, sweep=160, dec=.2, click=.3, drive=.6, lp=6000), kp, fills=kf)
    d.hits(snare(f=175, tone=.5, dec=.17, bright=7500, snap=.5), ['....X.......X...', '....X..-....X..-'], fills={7: '....X...x.oxXoxX', 15: '....X..-x.xxX.xX', 17: '....X.......xxXX'}, vel=.95)
    for f, pan, pat in ((62, -.2, 'x.......x.......'), (84, .3, '......x.......x.')):
        d.hits(tom(f=f, dec=.35, noise=.05), '................', only=[], fills={0: pat, 8: pat, 16: pat}, pan=pan, vel=.9)
    h = s.part('lit', 'hats', db=-10, pan=.2)
    h.hits(hat(dec=.028, metal=.6), 'x-o-x-o-x-o-x-oo')
    h.hits(hat(dec=.15, metal=.6), ['..............x.', '......x.........'])
    h.hits(crash(dec=1.5), 'x...............', only=[0, 8, 16], vel=.8)
    s.sidechain('lit', s.pattern_beats(kp, fills=kf), .5, .26)

    # ---- chase ----
    o = s.part('chase', 'ostinato', db=-5, duck=.75, bands=[('hp', 80, 0, .7), ('peak', 800, 2.5, 1), ('lp', 5500, 0, .7)], sat=.35)
    bassline(o, sawbass, s, ['r/.25! r/.25? r/.25 o/.25 r/.25 r/.25? s/.25 r/.25 r/.25! r/.25? r/.25 o/.25 r/.25 f/.25 s/.25 f/.25'], low='g1', legato=.7, ms=2)
    t = s.part('chase', 'strings', db=-4.5, pan=-.2, duck=.35, bands=[('hp', 350, 0, .7), ('lp', 7500, 0, .7)], rev=.26, width=1.2)
    bow = inst(voice, shape='bow', uni=5, det=12, cut=3800, env=.5, fd=.08, a=.008, d=.08, s=.35, r=.05, velcut=2)
    for i, v in enumerate(voicings(H, 'e4', 'g5', 3)):
        for q in (0, .5, .75, 1.5, 2, 2.5, 2.75, 3.5):
            t.chords(bow, [(i * 4 + q, .2, v)], vel=.85 if q in (0, 1.5, 2, 3.5) else .6, ms=3)
    br = s.part('chase', 'alarm brass', db=-9, pan=.15, bands=[('hp', 200, 0, .7), ('lp', 6500, 0, .7)], rev=.3)
    br.play(brass, 'r/4 | r/2 b4/.5 e5/.5 g5/.5 b5/.5 | r/4 | r/2 b5/.5? a5/.5? g5/.5? e5/.5? | r/4 | r/2 e4/.5 a4/.5 c5/.5 e5/.5 | r/4 | r/2 f#4/.5 a4/.5 b4/.5 d#5/.5', vel=.9)
    br.play(brass, 'r/4 | r/2.5 a4/.5 d5/.5 f#5/.5 | r/4 | r/2.5 g4/.5 c5/.5 e5/.5 | r/4 | r/2.5 g4/.5 b4/.5 e5/.5 | b4+e5/1.5 b4+e5/.5 f#4+b4/2 | b4+d#5/1.5 b4+d#5/.5 f#5/1 a5/1', bar=8, vel=.9)
    d = s.part('chase', 'kit', db=-3, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.1, comp=(-16, 3.5))
    ck = ['x..x..x.x..x..x.', 'x..x..x.x.x...x.']
    cf = {7: 'x..x..x.x.x.x.x.', 17: 'x..x..x.x.......'}
    d.hits(kick(f=51, sweep=180, dec=.17, click=.45, drive=.8), ck, fills=cf)
    d.hits(snare(f=190, tone=.5, dec=.14, bright=8000, snap=.6, crunch=.6), ['....X..-.-..X...', '....X..-.-..X.-o'], fills={7: '....X..-x.x.XoxX', 15: '....X..-x.xxX.xX', 17: '....X.x.xoxxXXXX'})
    h = s.part('chase', 'top', db=-10, pan=-.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.65), 'xoxxxoxoxoxxxoxo')
    h.hits(metal(f=900, dec=.09, seed=3, dirt=.4), ['..........x.....', '......x.......x.'], pan=.5, vel=.5)
    h.hits(crash(dec=1.2), 'x...............', only=[0, 8, 16], vel=.8)
    s.sidechain('chase', s.pattern_beats(ck, fills=cf), .65, .2)
    z = s.part('chase', 'riser', db=-14, rev=.2)
    z.add(28, riser(s.sec * 4))
    z.add(64, riser(s.sec * 8))
    return s

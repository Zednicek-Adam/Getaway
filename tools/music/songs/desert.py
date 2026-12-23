"""DUSTBOWL. A train beat, a twanging guitar with a spring reverb, somebody whistling June's theme in A minor."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'wow': .9, 'drive': 1.3}, 'lit': {'wow': .5, 'drive': 1.2}, 'chase': {'drive': 1.5}}


def build():
    s = Song('desert', 112, 16, key='Am')
    H = ['Am', 'Am7', 'F', 'G', 'Am', 'Fmaj7', 'Dm7', 'E7', 'Am', 'G', 'F', 'C', 'Dm', 'Am', 'E7', 'E7']
    s.harmony(H)
    s.room('bed', 'hall', secs=2.6, dark=1.2, pre=.03, lp=6500, hp=260)
    s.room('lit', 'hall', secs=2.6, dark=1., pre=.035, lp=8000, hp=280)
    s.room('chase', 'plate', secs=1.1, dark=1.1, lp=8000)
    bari = inst(string, bright=.6, damp=.38, pos=.12, ring=2.4, r=.1, body=.3, drive=.35, slide=.06)

    # ---- bed ----
    b = s.part('bed', 'bass', db=-2, bands=[('lp', 1800, 0, .7), ('peak', 85, 2, .8)], comp=(-18, 3))
    bassline(b, upright, s, ['r/1.5 -/.5 f/1 -/1', 'r/1.5 -/.5 f/1 a/1?'], low='e1', legato=.9)
    g = s.part('bed', 'baritone', db=-6, pan=-.2, bands=[('hp', 120, 0, .7), ('lp', 5000, 0, .7), ('peak', 350, -2, 1)], spr=.55, rev=.12, trem=(1, .25))
    g.play(bari, 'a2/1.5! e3/.5 a3/1 r/1 | r/2 g3/.5? e3/.5~ d3/.5? c3/.5? | f2/1.5! c3/.5 f3/1 r/1 | g2/1.5 d3/.5 g3/1 b3/1? |'
           'a2/1.5! e3/.5 a3/1 r/1 | f2/1.5 c3/.5 e3/1 r/1 | d3/1.5! a3/.5 f3/1~ e3/.5? d3/.5? | e2/1.5 b2/.5 g#3/1 r/1 |'
           'a2/1.5! e3/.5 a3/1 r/1 | g2/1.5 d3/.5 b3/1 r/1 | f2/1.5! c3/.5 a3/1 g3/.5? f3/.5? | c3/1.5 g3/.5 e3/1 r/1 |'
           'd3/1.5! a3/.5 f3/1 r/1 | a2/1.5 e3/.5 c3/1~ b2/.5? a2/.5? | e2/1.5! b2/.5 e3/1 g#3/1? | e3/2 r/2', ms=7)
    d = s.part('bed', 'brushes', db=-7, rev=.12)
    d.hits(snare(f=190, tone=.15, dec=.05, bright=5500, snap=.15), ['o-oxo-oxo-oxo-ox', 'o-oxo-oxo-oxooox'], vel=.6, pan=.15, ms=4)
    d.hits(kick(f=52, sweep=90, dec=.15, click=.12, drive=.3, lp=1800), 'x.......x.......')
    w = s.part('bed', 'sleepers', db=-8, pan=-.35, rev=.25)
    w.hits(wood(f=640), ['..o.....-.o.....', '..o.....-.o...-.'], vel=.8)
    air(s, 'bed', 'dust', -29, 300, 3500, 3)
    bl = s.part('bed', 'far bell', db=-15, pan=.5, rev=.8)
    bl.play(tubular, 'r/32 | e4/4? | r/28', log=False)

    # ---- lit ----
    m = s.part('lit', 'whistle', db=-3, role='mel', bands=[('hp', 350, 0, .7)], delay=(1, 1.5, .32, .22, 4000), rev=.4, comp=(-20, 2.5))
    m.play(whistle, 'e5/1 a5/1 c6/.5 e6/1.5 | d6/.5 c6/1 b5/.5? c6/2 | a5/1.5 c6/.5 f6/1.5 e6/.5 | d6/2 b5/1 g5/1 | e5/1 a5/1 c6/.5 e6/1.5~ | d6/.5? c6/1 a5/.5 f5/2 | f5/1 a5/1 d6/1.5 c6/.5 | b5/2 g#5/1.5 r/.5', legato=.97, ms=9)
    m.play(whistle, 'f6/1.5 e6/.5 d6/1 a5/1 | c6/1 b5/.5 a5/.5 e5/2 | g#5/1 b5/1 d6/1 b5/1~ | e6/3 r/1', bar=12, legato=.97, ms=9)
    t = s.part('lit', 'twang', db=-1, role='mel', pan=.25, bands=[('hp', 200, 0, .7), ('lp', 7500, 0, .7), ('peak', 2500, 1.5, 1)], spr=.6, delay=(.75, 1, .3, .2, 3500), rev=.12, trem=(2, .3))
    t.play(twang, 'e4/.5! a4/.5 c5/1 b4/.5~ a4/1.5 | g4/.5! b4/.5 d5/1.5 b4/.5 g4/1 | a4/.5! c5/.5 f5/1.5 e5/.5~ c5/1 | e5/1 g4/1 c5/1.5 r/.5', bar=8, ms=6)
    t.play(twang, 'r/2 a3/.5? c4/.5? e4/1? | r/4 | r/2.5 f4/.5? a4/.5? c5/.5? | r/2 d5/.5? b4/.5? g4/1? | r/4 | r/3 a4/.5? c5/.5? | r/4 | r/2 e4/.5? g#4/.5? b4/.5? d5/.5?', bar=0, vel=.8)
    t.play(twang, 'r/2.5 a4/.5? d5/.5? f5/.5? | r/2.5 c5/.5? b4/.5?~ a4/.5? | r/4 | e4/.5 g#4/.5 b4/.5 d5/.5 e5/1.5 r/.5', bar=12, vel=.8)
    st = s.part('lit', 'strum', db=-5, pan=-.4, bands=[('hp', 220, 0, .7), ('lp', 7000, 0, .7)], rev=.15)
    vv = voicings(H, 'e3', 'e5', 4)
    st.chords(nylon, [(i * 4 + o, l, c) for i, c in enumerate(vv) for o, l in ((0, .8), (1.5, .3), (2, .8), (3, .4), (3.5, .3))], vel=.55, strum=.014)
    p = s.part('lit', 'choir', db=-17, duck=.4, bands=[('hp', 240, 0, .7), ('lp', 5000, 0, .7)], rev=.45, width=1.3)
    p.chords(choir, held(s, voicings(H, 'e3', 'e5', 3)), vel=.7, legato=1.02)
    d = s.part('lit', 'kit', db=-4.5, bands=[('peak', 360, -2, 1)], rev=.14, comp=(-18, 3))
    kp = ['x.......x..x....', 'x.......x.....o.']
    kf = {15: 'x.......x.......'}
    d.hits(kick(f=52, sweep=130, dec=.17, click=.25, drive=.4, lp=5000), kp, fills=kf)
    d.hits(snare(f=200, tone=.4, dec=.09, bright=7000, snap=.4), ['--o-X-o---o-X-o-', '--o-X-o---o-X-oo'], fills={7: '--o-X-o-x-xoX-xx', 15: '--o-X-o-xoxoxxXX'}, vel=.9)
    h = s.part('lit', 'tamb', db=-13, pan=.3)
    h.hits(tamb(dec=.06), '..x...x...x...x.')
    h.hits(shaker(dec=.03), 'x-ooxoooxoooxooo', pan=-.5, vel=.8)
    s.sidechain('lit', s.pattern_beats(kp, fills=kf), .4, .24)

    # ---- chase ----
    o = s.part('chase', 'gallop', db=-5, duck=.6, bands=[('hp', 80, 0, .7), ('peak', 800, 2, 1), ('lp', 5000, 0, .7)], sat=.25)
    bassline(o, sawbass, s, ['r/.5! r/.25? r/.25 o/.5 r/.25? r/.25 r/.5! r/.25? r/.25 f/.5 r/.25? r/.25', 'r/.5! r/.25? r/.25 o/.5 r/.25? r/.25 r/.5! f/.25? f/.25 o/.5 f/.25 a/.25'], low='g1', legato=.72, ms=2)
    st = s.part('chase', 'tremolo guitar', db=-6, pan=-.25, duck=.3, bands=[('hp', 280, 0, .7), ('lp', 6500, 0, .7)], spr=.45, rev=.12)
    for i, v in enumerate(voicings(H, 'c4', 'a5', 3)):
        seq = [(q * .25, .22, [v[-1] if q % 4 != 3 else v[-2]], .8 if q % 4 == 0 else .55, False) for q in range(16)]
        st.play(twang, (seq, 4), bar=i, ms=3)
    br = s.part('chase', 'brass', db=-11, pan=.2, bands=[('hp', 260, 0, .7), ('lp', 6500, 0, .7)], rev=.3)
    br.chords(brass, [(i * 4 + q, l, c) for i, c in enumerate(voicings(H, 'e4', 'e5', 3)) for q, l in ((0, .4), (2.5, .2), (3, .3)) if i % 2 == 0], vel=.85)
    d = s.part('chase', 'kit', db=-3.5, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.09, comp=(-16, 3.5))
    cf = {7: 'x...x...x.x.x.x.', 15: 'x...x...x.......'}
    d.hits(kick(f=52, sweep=170, dec=.15, click=.45, drive=.6), 'x...x...x...x...', fills=cf)
    d.hits(snare(f=205, tone=.45, dec=.11, bright=8000, snap=.6), ['o-oxX-oxo-oxX-ox', 'o-oxX-oxo-oxX-xx'], fills={7: 'o-oxX-oxx.x.XxxX', 15: 'o-oxX.xxxoxxXXXX'})
    h = s.part('chase', 'top', db=-11, pan=.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.1, metal=.55), '..x...x...x...x.')
    h.hits(tamb(), 'x.o.x.o.x.o.x.o.', vel=.6, pan=-.4)
    h.hits(crash(dec=1.), 'x...............', only=[0, 8], vel=.8)
    s.sidechain('chase', list(range(64)), .6, .22)
    z = s.part('chase', 'riser', db=-15, rev=.2)
    z.add(28, riser(s.sec * 4))
    z.add(60, riser(s.sec * 4))
    return s

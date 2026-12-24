"""HEIST. Somebody in soft shoes: an upright bass on tiptoe, a snap on four, a muted trumpet that thinks it is clever.
`lit` is a guard who heard something, `chase` is the alarm. D minor, June's theme squeezed into semitones."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'wow': .8, 'drive': 1.2}, 'lit': {'drive': 1.2}, 'chase': {'drive': 1.4}}


def build():
    s = Song('heist', 112, 16, swing=(.5, .6), key='Dm')
    H = ['Dm9', 'Dm9', 'Gm9', 'A7b9', 'Dm9', 'Dm9', 'Bbmaj7', 'A7b9', 'Gm9', 'Gm9', 'Dm9', 'Dm9', 'Bbmaj7', 'Gm9', 'A7b9', 'A7b9']
    s.harmony(H)
    s.room('bed', 'plate', secs=1.6, dark=1.3, pre=.02, lp=6000, hp=260)
    s.room('lit', 'plate', secs=1.4, dark=1.2, pre=.02, lp=6500)
    s.room('chase', 'plate', secs=1.0, dark=1.1, lp=7500)

    # ---- bed: nobody has seen you ----
    b = s.part('bed', 'bass', db=0, bands=[('lp', 1900, 0, .7), ('peak', 95, 1.5, .8), ('peak', 320, -2, 1)], comp=(-18, 3))
    walk = 'd2/.5! r/.5 f2/.5 r/.5 a2/.5 r/.25 g#2/.25? a2/.5 c3/.5'
    step = 'd2/.5! r/1 a1/.5 c2/.5 r/.5 c#2/.5? r/.5'
    b.play(upright, f'{walk} | {step} | g1/.5! r/.5 bb1/.5 r/.5 d2/.5 r/.25 c#2/.25? d2/.5 f2/.5 | a1/.5! r/1 e2/.5 g2/.5 r/.5 bb1/.5? a1/.5 |'
           f'{walk} | {step} | bb1/.5! r/.5 d2/.5 r/.5 f2/.5 r/.25 e2/.25? f2/.5 a2/.5 | a1/.5! r/1 c#2/.5 e2/.5 r/.5 g2/.5? r/.5 |'
           'g1/.5! r/.5 bb1/.5 r/.5 d2/.5 r/.25 c#2/.25? d2/.5 f2/.5 | g1/.5! r/1 d2/.5 f2/.5 r/.5 a1/.5? c2/.5 |'
           f'{walk} | {step} | bb1/.5! r/.5 d2/.5 r/.5 f2/.5 r/.5 a2/.5 r/.5 | g1/.5! r/.5 bb1/.5 r/.5 d2/.5 r/.5 f2/.5 r/.5 | a1/.5! r/1 e2/.5 g2/.5 r/.5 e2/.5? r/.5 | a1/.5! r/.5 c#2/.5 r/.5 e2/.5 g2/.5 bb2/.5 c#3/.5', legato=.85, ms=6)
    t = s.part('bed', 'trumpet', db=-5, pan=.12, role='mel', bands=[('hp', 330, 0, .7), ('peak', 1200, 2, 1), ('lp', 5200, 0, .7)], delay=(.75, 1.5, .4, .3, 2600), rev=.32, comp=(-20, 2.5))
    t.play(mute, 'r/4 | r/2 a4/.5 c#5/.25? d5/.75 f5/.5 | r/1 d5/1.5~ c5/.5 bb4/1 | r/1 g4/.5? bb4/.5 a4/1.5 r/.5 | r/4 | r/2 a4/.5 c#5/.25? d5/.75 a5/.5 | r/1 f5/1.5~ e5/.5 d5/1 | r/1 bb4/.5? g4/.5 a4/1.5 r/.5 |'
           'd5/1.5 f5/.5 bb5/1 a5/.5 r/.5 | r/4 | r/1 a4/.5? d5/.5 f5/1.5 r/.5 | r/4 | f5/1.5 d5/.5 a5/1.5 r/.5 | r/1 bb4/.5 d5/.5 g5/1.5~ f5/.5 | e5/3 r/1 | r/4', legato=.92, ms=12)
    k = s.part('bed', 'keys', db=-11, pan=-.25, trem=(.5, .5), bands=[('hp', 220, 0, .7), ('lp', 3200, 0, .7)], delay=(.75, 1.25, .45, .35, 2200), rev=.3)
    vv = voicings(H, 'a3', 'e5', 4, rootless=True)
    k.chords(inst(epiano, bright=.5), [(i * 4 + o, .3, c) for i, c in enumerate(vv) for o in ((1.5,) if i % 2 == 0 else (1.5, 3.5))], vel=.6)
    v = s.part('bed', 'vibes', db=-12, pan=.4, bands=[('hp', 500, 0, .7)], delay=(1, 1.5, .45, .4, 4500), rev=.45)
    v.play(vibes, 'r/3 a5/.5? g#5/.5? | a5/1? r/3 | r/4 | r/3 bb5/.5? a5/.5? | r/4 | r/4 | r/3 a5/.5? c6/.5? | c#6/1? r/3', log=False, ms=8)
    d = s.part('bed', 'brushes', db=-9, pan=.1, bands=[('hp', 250, 0, .7), ('lp', 9000, 0, .7)], rev=.12)
    d.hits(hat(dec=.05, metal=.15, soft=1), ['x...x.o.x...x.o.', 'x...x.o.x..ox.o.'], vel=.7, ms=5)
    d.hits(shaker(dec=.09, f=4200), '....o.......o...', vel=.7, ms=5)
    n = s.part('bed', 'snaps', db=-9, pan=-.12, rev=.35, bands=[('hp', 700, 0, .7)])
    n.hits(clap(dec=.045, lo=1500, hi=4200), '....x.......x...', vel=.8, ms=6)
    q = s.part('bed', 'kick', db=-10, bands=[('lp', 1500, 0, .7)])
    q.hits(kick(f=52, sweep=80, dec=.13, click=.08, drive=.2, lp=1200), ['x.......x.......', 'x.........x.....'], vel=.8)
    crackle(s, 'bed', 'dust', -33, seed=11, density=8)

    # ---- lit: somebody is coming over ----
    e = s.part('lit', 'low strings', db=-5, bands=[('hp', 90, 0, .7), ('lp', 1900, 0, .7)], rev=.18, duck=.3)
    bow = inst(voice, shape='bow', uni=3, det=8, spread=.5, cut=1100, env=.7, fd=.12, fs=.3, a=.012, d=.12, s=.4, r=.06)
    bassline(e, bow, s, ['r/.25! r/.25? r/.25? r/.25? ' * 2 + 'r/.25! r/.25? r/.25? s/.25 f/.25 f/.25? s/.25 o/.25'], low='d2', legato=.7, ms=3)
    g = s.part('lit', 'high strings', db=-15, pan=.25, bands=[('hp', 600, 0, .7), ('lp', 5000, 0, .7)], rev=.5, width=1.3)
    g.chords(inst(voice, shape='bow', uni=4, det=12, spread=.9, cut=3200, a=.5, d=1, s=.9, r=.8, vib=14, vrate=5.6, vdelay=.2), held(s, voicings(H, 'a4', 'e6', 2, rootless=True)), vel=.6, legato=1.02)
    c = s.part('lit', 'conga', db=-8, pan=.3, rev=.14, bands=[('hp', 150, 0, .7)])
    c.hits(conga(f=220), ['x..x..x...x.x...', 'x..x..x...x.xx.x'], ms=6)
    c.hits(conga(f=300, slap=.5), ['......o..x.....x', '...o.....x....o.'], ms=6)
    w = s.part('lit', 'clock', db=-13, pan=-.35, rev=.2)
    w.hits(wood(f=1150, dec=.03), 'x...o...x...o...', ms=2)
    h = s.part('lit', 'hats', db=-13, pan=.15, bands=[('lp', 11000, 0, .7)])
    h.hits(hat(dec=.025, metal=.35), 'o-xoo-xoo-xoo-xo', ms=4)

    # ---- chase: the bell is ringing ----
    kp = ['x..x..x...x.....', 'x..x..x...x..x..']
    kf = {15: 'x..x..x.x.......', 7: 'x..x..x...x.x.x.'}
    o = s.part('chase', 'ostinato', db=-5, bands=[('hp', 70, 0, .7), ('peak', 700, 2, 1), ('lp', 4200, 0, .7)], duck=.55, sat=.3)
    bassline(o, sawbass, s, ['r/.25! r/.25? o/.25 r/.25 r/.25! r/.25? s/.25 r/.25 r/.25! r/.25? o/.25 r/.25 f/.25! s/.25 o/.25 s/.25'], low='d2', legato=.72, ms=2)
    z = s.part('chase', 'brass', db=-8, pan=-.2, bands=[('hp', 220, 0, .7), ('lp', 5500, 0, .7)], rev=.2)
    z.chords(brass, [(i * 4 + a, l, c) for i, c in enumerate(voicings(H, 'd4', 'a5', 3, rootless=True)) for a, l in (((0, .3), (1.5, .3)) if i % 2 == 0 else ((0, .3), (2.5, .3), (3.25, .3)))], vel=.85)
    y = s.part('chase', 'bell', db=-19, pan=.45, bands=[('hp', 800, 0, .7), ('lp', 6000, 0, .7)], rev=.3)
    y.play(fm_bell(), 'a5/.25 bb5/.25 a5/.25 bb5/.25 a5/.25 bb5/.25 a5/.25 bb5/.25 r/2 | r/4', log=False, ms=0)
    d = s.part('chase', 'kit', db=-2.5, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.08, comp=(-16, 3.5))
    d.hits(kick(f=52, sweep=170, dec=.17, click=.4, drive=.6), kp, fills=kf)
    d.hits(snare(f=196, tone=.5, dec=.12, bright=7000, snap=.6), ['....X..-.-..X..-', '....X..-.-..X.-x'], fills={7: '....X..-.-..X.xx', 15: '....X...x.xxXxXX'})
    h = s.part('chase', 'top', db=-11, pan=.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.5), 'x.xox.xox.xox.xo')
    h.hits(ride(dec=.35, bell=.4), 'x...x...x...x...', vel=.5)
    h.hits(crash(dec=1.), 'x...............', only=[0, 8], vel=.8)
    s.sidechain('chase', s.pattern_beats(kp, fills=kf), .55, .18)
    r = s.part('chase', 'riser', db=-16, rev=.2)
    r.add(60, riser(s.sec * 4))
    return s


def fm_bell():
    return inst(fm, ratio=3.01, index=1.4, idecay=.08, a=.001, d=.12, r=.05)

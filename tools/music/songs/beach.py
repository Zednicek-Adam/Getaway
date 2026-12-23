"""SUNSET BEACH. City pop with sand in its shoes: electric piano, slap bass, chords that lean out of the window.
June's theme in F minor, but harmonised from the sunny side (D flat first), so it smiles."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'wow': .8, 'drive': 1.2}, 'lit': {'wow': .5, 'drive': 1.2}, 'chase': {'drive': 1.4}}


def build():
    s = Song('beach', 104, 16, swing=(.5, .54), key='Ab')
    A = ['Dbmaj9', 'Dbmaj9', 'C7b13', 'C7b13', 'Fm9', 'Fm9', 'Ebm9', 'Ab13']
    H = A + A + ['Bbm9', 'Bbm9', 'Eb13', 'Eb13', 'Abmaj9', 'Abmaj9', 'Fm9', 'Fm9', 'Bbm9', 'Bbm9', 'Bbm9', 'Eb13', 'Dbmaj9', 'Dbmaj9', 'C7b9', 'C7b9']
    s.harmony(H, 2)
    s.room('bed', 'plate', secs=2.2, dark=1.2, pre=.03, lp=7500)
    s.room('lit', 'plate', secs=1.8, dark=.9, pre=.025, lp=9500)
    s.room('chase', 'plate', secs=1., dark=1., lp=8500)
    slap = inst(string, bright=.62, damp=.4, pos=.09, ring=1.3, r=.05, body=.75, click=.12, drive=.2, slide=.04)

    # ---- bed ----
    b = s.part('bed', 'bass', db=-1, bands=[('peak', 80, 2, .8), ('peak', 320, -2, 1), ('lp', 4200, 0, .7)], comp=(-18, 3.5))
    bassline(b, slap, s, ['r/.75! r/.25? -/.5 o/.25 -/.25', 'r/.5 f/.25? r/.25 s/.5 a/.5', 'r/.75! r/.25? -/.5 o/.25 r/.25?', '-/.5 r/.5 f/.5 o/.25 a/.25'], low='e1', legato=.85, ms=4)
    k = s.part('bed', 'keys', db=-6, trem=(.5, .5), bands=[('hp', 200, 0, .7), ('lp', 5000, 0, .7), ('peak', 420, -2, 1)], rev=.28)
    vv = voicings(H, 'eb3', 'db5', 4, rootless=True)
    k.chords(inst(epiano, bright=.7), [(i * 2, 1.7, c) for i, c in enumerate(vv) if i % 2 == 0 or H[i] != H[i - 1]] + [(i * 2 + .75, .7, c) for i, c in enumerate(vv) if i % 4 == 1], vel=.6, strum=.01)
    w = air(s, 'bed', 'surf', -30, 300, 5000, 4)
    w.rev = .2
    d = s.part('bed', 'kit', db=-8, rev=.1)
    d.hits(kick(f=52, sweep=120, dec=.17, click=.15, drive=.3, lp=2500), ['x.........x.....', 'x......o..x.....'])
    d.hits(rim(), ['....o.......o...', '....o..-....o...'], pan=.2, vel=.7)
    h = s.part('bed', 'shaker', db=-12, pan=-.3)
    h.hits(shaker(dec=.04), 'x-o-x-o-x-o-x-oo', ms=5)

    # ---- lit ----
    m = s.part('lit', 'lead', db=-3, role='mel', pan=.05, bands=[('hp', 280, 0, .7), ('lp', 8500, 0, .7)], delay=(.75, 1, .35, .24, 3600), rev=.24, comp=(-20, 2.5))
    sun = inst(voice, shape='tri', uni=2, det=6, spread=.3, cut=5200, a=.015, d=.3, s=.85, r=.14, vib=18, vdelay=.24, glide=.06, scoop=20, noise=.008)
    m.play(sun, 'c5/.5 f5/.5 ab5/.5 c6/2.5 | bb5/1 ab5/.5 g5/2.5 | ab5/1.5 g5/.5 f5/1 c5/1 | gb5/1 f5/.5 db5/.5 c5/1 eb5/1 |'
           'r/.5 f5/.5 ab5/.5 c6/1 eb6/1.5~ | c6/1.5 bb5/.5 g5/1 e5/1 | f5/1.5 ab5/.5 c6/1 g5/1 | bb5/1.5 ab5/.5 gb5/1 f5/.5 eb5/.5', legato=.95)
    v = s.part('lit', 'vibes', db=-4.5, role='mel', pan=-.2, bands=[('hp', 320, 0, .7)], delay=(.75, .5, .35, .25, 5000), rev=.26)
    v.play(vibes, 'db6/1.5 c6/.5 ab5/1 f5/1 | g5/1.5 bb5/.5 c6/2 | eb6/1 c6/.5 bb5/.5 g5/2 | ab5/1 g5/.5 f5/.5 c5/2 | db5/.5 f5/.5 ab5/.5 c6/1 db6/1.5 | c6/1 ab5/1 g5/1 f5/1 | f5/1 ab5/1 c6/2 | bb5/1 g5/1 e5/1 r/1', bar=8)
    m.play(sun, 'r/2 f5/.5? ab5/.5? c6/1? | r/3 db5/.5? e5/.5?', bar=14, vel=.8)
    p = s.part('lit', 'pad', db=-13, duck=.6, bands=[('hp', 260, 0, .7), ('lp', 5500, 0, .7)], rev=.3, width=1.3)
    p.chords(glow, [(i * 2, 2, c) for i, c in enumerate(voicings(H, 'eb3', 'eb5', 4, rootless=True))], vel=.7, legato=1.02)
    g = s.part('lit', 'guitar', db=-3.5, pan=.45, bands=[('hp', 380, 0, .7), ('lp', 7500, 0, .7)], rev=.12, cho=.4)
    chick = inst(string, bright=.6, damp=.42, pos=.12, ring=.4, r=.03)
    g.chords(chick, [(i * 2 + o, .13, c) for i, c in enumerate(voicings(H, 'c4', 'ab5', 3, rootless=True)) for o in ((.5, 1.25) if i % 2 == 0 else (.25, .5, 1.5))], vel=.6, strum=.006)
    d = s.part('lit', 'kit', db=-4.5, bands=[('peak', 360, -2, 1)], rev=.12, comp=(-18, 3))
    kp = ['x.....x.x.......', 'x..x....x.x.....']
    kf = {7: 'x.....x.x.x.....', 15: 'x.....x.........'}
    d.hits(kick(f=54, sweep=150, dec=.16, click=.3, drive=.4, lp=6000), kp, fills=kf)
    d.hits(snare(f=195, tone=.5, dec=.12, bright=7500, snap=.5), ['....x..-....x...', '....x..-.-..x..-'], fills={7: '....x..-....xoxx', 15: '....x..-x.oxxxxX'}, vel=.95)
    h = s.part('lit', 'hats', db=-10, pan=-.2)
    h.hits(hat(dec=.028, metal=.5), 'x-x-x-x-x-x-x-xo')
    h.hits(hat(dec=.14, metal=.5), ['......x.......x.', '......x.........'])
    h.hits(tamb(), '....o.......o...', vel=.6, pan=.5)
    c = s.part('lit', 'conga', db=-12, pan=.35, rev=.15, bands=[('hp', 170, 0, .7)])
    c.hits(conga(f=240), ['..o..xo...o..xo.', '..o..xo...o.xxo.'], ms=6)
    s.sidechain('lit', s.pattern_beats(kp, fills=kf), .45, .24)

    # ---- chase ----
    o = s.part('chase', 'ostinato', db=-5, duck=.75, bands=[('hp', 80, 0, .7), ('peak', 700, 2, 1), ('lp', 5000, 0, .7)], sat=.25)
    bassline(o, sawbass, s, ['r/.25! r/.25? o/.25 r/.25 r/.25? r/.25 o/.25 r/.25', 'r/.25! r/.25? o/.25 r/.25 f/.25 s/.25 o/.25 f/.25'], low='f1', legato=.72, ms=2)
    st = s.part('chase', 'brass', db=-10, pan=-.2, duck=.3, bands=[('hp', 320, 0, .7), ('lp', 7000, 0, .7)], rev=.2, delay=(.5, .75, .3, .2))
    st.chords(brass, [(i * 2 + q, .2, c) for i, c in enumerate(voicings(H, 'f4', 'f5', 3, rootless=True)) for q in ((.75,) if i % 2 == 0 else (0, .75, 1.5))], vel=.8)
    d = s.part('chase', 'kit', db=-3.5, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.08, comp=(-16, 3.5))
    cf = {7: 'x...x...x.x.x.x.', 15: 'x...x...x.......'}
    d.hits(kick(f=53, sweep=170, dec=.16, click=.45, drive=.6), 'x...x...x...x...', fills=cf)
    d.hits(snare(f=205, tone=.5, dec=.12, bright=8000, snap=.6), ['....X..-....X..-', '....X..-.-..X.-o'], fills={7: '....X..-x.x.XoxX', 15: '....X.x.xoxoxXXX'})
    h = s.part('chase', 'top', db=-10, pan=.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.55), 'xoxoxoxoxoxoxoxo')
    h.hits(hat(dec=.1, metal=.55), '..x...x...x...x.')
    h.hits(crash(dec=1.), 'x...............', only=[0, 8], vel=.8)
    s.sidechain('chase', list(range(64)), .7, .22)
    z = s.part('chase', 'riser', db=-15, rev=.2)
    z.add(28, riser(s.sec * 4))
    z.add(60, riser(s.sec * 4))
    return s

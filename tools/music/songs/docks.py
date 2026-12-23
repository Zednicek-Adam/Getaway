"""THE DOCKS. Dub at low tide: a bass you feel first, stabs that echo off the water, a foghorn.
June's theme on a melodica, C minor, its long note moved to the front."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'wow': 1.4, 'drive': 1.3}, 'lit': {'wow': 1.0, 'drive': 1.2}, 'chase': {'drive': 1.4}}


def build():
    s = Song('docks', 72, 12, swing=(.5, .56), key='Cm')
    H = ['Cm9', 'Abmaj7', 'Fm9', 'Gm7', 'Cm9', 'Abmaj7', 'Fm9', 'G7b9', 'Abmaj7', 'Bb9sus4', 'Cm9', 'Gm7']
    s.harmony(H)
    s.room('bed', 'hall', secs=3.2, dark=1.5, pre=.03, lp=5000, hp=260)
    s.room('lit', 'plate', secs=2.2, dark=1.2, pre=.025, lp=6500)
    s.room('chase', 'plate', secs=1.2, dark=1.2, lp=7000)

    # ---- bed ----
    b = s.part('bed', 'bass', db=0, bands=[('peak', 60, 2, .8), ('lp', 1500, 0, .7)], comp=(-18, 3))
    deep = inst(voice, shape='round', cut=650, env=1.0, fd=.25, a=.006, d=.6, s=.8, r=.09, sub=0, drive=.6, glide=.05)
    b.play(deep, 'c2/.75! r/.25 c2/.5 eb2/.5? g1/1 r/.5 bb1/.5 | ab1/.75! r/.25 ab1/.5 c2/.5? eb2/1 r/1 | f1/.75! r/.25 f1/.5 ab1/.5? c2/1 r/.5 eb2/.5? | g1/.75! r/.25 g1/.5 bb1/.5? d2/1 r/.5 b1/.5 |'
           'c2/.75! r/.25 c2/.5 eb2/.5? g1/1 r/.5 bb1/.5 | ab1/.75! r/.25 ab1/.5 c2/.5? eb2/1 g1/.5 ab1/.5 | f1/.75! r/.25 f1/.5 ab1/.5? c2/1 r/1 | g1/.75! r/.25 g1/.5 b1/.5? d2/1 f2/.5 d2/.5 |'
           'ab1/.75! r/.25 ab1/.5 c2/.5? eb2/1 r/.5 ab1/.5 | bb1/.75! r/.25 bb1/.5 f1/.5? bb1/1 r/.5 b1/.5 | c2/.75! r/.25 c2/.5 g1/.5? c2/1 r/1 | g1/.75! r/.25 g1/.5 bb1/.5? d2/.5 bb1/.5~ g1/1', legato=.95, ms=6)
    st = s.part('bed', 'stab', db=-5.5, pan=-.3, bands=[('hp', 260, 0, .7), ('lp', 2300, 0, .7)], delay=(.75, 1.25, .62, .8, 1900), rev=.35, sat=.3)
    vv = voicings(H, 'g3', 'eb5', 4, rootless=True)
    st.chords(inst(voice, shape='organ', cut=2200, env=1, fd=.1, a=.004, d=.1, s=.4, r=.06), [(i * 4 + 1.5, .22, c) for i, c in enumerate(vv) if i % 2 == 0] + [(i * 4 + 3.25, .18, c) for i, c in enumerate(vv) if i % 4 == 3], vel=.7)
    f = s.part('bed', 'foghorn', db=-12, pan=.35, bands=[('lp', 900, 0, .7), ('hp', 60, 0, .7)], rev=.9)
    fog = inst(voice, shape='horn', uni=3, det=7, spread=.4, cut=900, env=.6, fa=.5, fs=.7, a=.35, d=1, s=.9, r=.9, scoop=30)
    f.play(fog, 'r/14 c2+g2/2.5? r/7.5 | r/16 | r/6 c2+g2/2? ', log=False, ms=0)
    w = s.part('bed', 'drips', db=-17, delay=(.75, 1.75, .55, .8, 4500), rev=.6, bands=[('hp', 600, 0, .7)])
    r = np.random.default_rng(5)
    for i, at in enumerate(np.sort(r.choice(np.arange(2, 190), 15, replace=False)) / 4):
        c = vv[int(at // 4)]
        w.play(kalimba, ([(0, .5, [c[int(r.integers(4))] + 24], .5, False)], 1), bar=at / 4, pan=r.uniform(-.8, .8), log=False)
    d = s.part('bed', 'drop', db=-7, rev=.14, bands=[('peak', 300, -2, 1)])
    d.hits(kick(f=46, sweep=110, dec=.24, click=.12, drive=.3, lp=1800), ['........x.......', '........x.....o.'], vel=.95)
    d.hits(rim(f=1500, dec=.02), ['........x..-....', '...-....x.......'], pan=.15, vel=.6)
    h = s.part('bed', 'shaker', db=-15, pan=.3)
    h.hits(shaker(dec=.05, f=5200), 'o-..x-..o-..x-.-', ms=6)
    air(s, 'bed', 'fog', -31, 200, 1800, 3)

    # ---- lit ----
    m = s.part('lit', 'melodica', db=-4, pan=.1, role='mel', bands=[('hp', 280, 0, .7), ('peak', 900, 1.5, 1), ('lp', 5500, 0, .7)], delay=(.75, 1.5, .48, .34, 2400), rev=.24, comp=(-20, 2.5))
    mel = inst(voice, shape='hollow', uni=2, det=5, spread=.2, cut=2100, env=.6, fa=.04, fs=.6, a=.035, d=.3, s=.9, r=.12, vib=16, vdelay=.3, vrate=5, glide=.05, noise=.01)
    m.play(mel, 'g4/1.5 c5/.5 eb5/.5 g5/1.5 | r/.5 f5/.5 eb5/.5 d5/.5? eb5/2 | c5/1.5 eb5/.5 ab5/1 g5/1 | f5/1 d5/1 bb4/1.5 r/.5 |'
           'r/2 g4/.5 bb4/.5 c5/1 | eb5/1.5 d5/.5? c5/2 | ab4/1 c5/.5 eb5/.5 g5/2~ | f5/1 ab5/.5 g5/.5 b4/1.5 r/.5 |'
           'ab4/.5 c5/.5 eb5/.5 g5/2 r/.5 | f5/1 eb5/1 f5/1 ab5/1 | g5/2.5 eb5/.5 c5/1 | d5/2 bb4/1.5 r/.5', legato=.95, ms=9)
    k = s.part('lit', 'skank', db=-10, pan=-.35, bands=[('hp', 300, 0, .7), ('lp', 3400, 0, .7)], delay=(.75, .5, .3, .22, 2200), rev=.12, duck=.3)
    k.chords(inst(voice, shape='organ', cut=2600, env=.8, fd=.08, a=.003, d=.08, s=.5, r=.05), [(i * 4 + o, .16, c) for i, c in enumerate(voicings(H, 'c4', 'g5', 3, rootless=True)) for o in (.5, 1.5, 2.5, 3.5)], vel=.62)
    p = s.part('lit', 'pad', db=-13, bands=[('hp', 220, 0, .7), ('lp', 2800, 0, .7)], rev=.4, width=1.3, duck=.6)
    p.chords(warm, held(s, voicings(H, 'eb3', 'c5', 4, rootless=True)), vel=.7, legato=1.02)
    g = s.part('lit', 'lamps', db=-9, pan=.4, bands=[('hp', 500, 0, .7)], delay=(1.25, .75, .5, .5, 5000), rev=.45)
    arp(g, vibes, s, [0, None, None, 2, None, 1, None, None, 3, None, None, None, None, None, None, None], voicings(H, 'g4', 'g5', 4, rootless=True), vel=.55, only=[1, 3, 4, 7, 9, 10, 11])
    d = s.part('lit', 'kit', db=-8, bands=[('peak', 350, -2, 1)], rev=.12, comp=(-18, 3))
    kp = ['....o...x.....o.', '....o...x..o....']
    kf = {11: '........x..x..o.'}
    d.hits(kick(f=50, sweep=120, dec=.2, click=.2, drive=.4, lp=4000), kp, fills=kf)
    d.hits(snare(f=210, tone=.6, dec=.09, bright=5000, snap=.4), ['........x......-', '........x..-....'], fills={3: '........x..-o.ox', 7: '........x....xox', 11: '........x.oxo.xX'}, vel=.8)
    h = s.part('lit', 'hats', db=-8.5, pan=-.2, bands=[('lp', 13000, 0, .7)])
    h.hits(hat(dec=.03, metal=.3), 'x-o.x-oox-o.x-o-')
    h.hits(hat(dec=.15, metal=.3), ['......o.........', '..............x.'])
    c = s.part('lit', 'conga', db=-14, pan=.35, rev=.2, bands=[('hp', 160, 0, .7)])
    c.hits(conga(f=230), ['..o..x....o.x...', '..o..x..o...x.xo'], ms=7)
    c.hits(conga(f=310, slap=.5), ['.......x......o.', '...o...x........'], ms=7)
    s.sidechain('lit', s.pattern_beats(kp, fills=kf), .45, .3)

    # ---- chase: the same tempo, felt twice as fast ----
    o = s.part('chase', 'ostinato', db=-6, bands=[('hp', 80, 0, .7), ('peak', 600, 2, 1), ('lp', 3800, 0, .7)], duck=.7, sat=.3)
    bassline(o, sawbass, s, ['r/.25! r/.125? r/.125? o/.25 r/.25 r/.25! f/.25 r/.125? r/.125? s/.25 r/.25! r/.125? r/.125? o/.25 r/.25 t/.25 f/.25 s/.25 o/.25'], low='f1', legato=.75, ms=2)
    x = s.part('chase', 'echo stab', db=-13, pan=-.3, bands=[('hp', 320, 0, .7), ('lp', 4000, 0, .7)], delay=(.375, .75, .5, .5, 2600), rev=.2, duck=.4)
    x.chords(inst(voice, shape='saw', uni=4, det=10, cut=900, env=1.8, fd=.1, a=.003, d=.14, s=.2, r=.08, res=.8), [(i * 4 + o_, .2, c) for i, c in enumerate(voicings(H, 'c4', 'g5', 3, rootless=True)) for o_ in (.75, 2.25)], vel=.75)
    y = s.part('chase', 'dub siren', db=-21, pan=.45, bands=[('hp', 400, 0, .7), ('lp', 3000, 0, .7)], delay=(.75, .5, .55, .6, 2400), rev=.3)
    siren = inst(voice, shape='tri', cut=4000, a=.03, d=.2, s=.9, r=.1, vib=130, vrate=5.5, vdelay=.05)
    y.play(siren, 'r/12 g5/.75? r/.25 g5/.5? r/2.5 | r/12 b5/.75? r/.25 b5/.5? r/2.5 | r/12 g5/.75? r/.25 bb5/.5? r/2.5', log=False)
    d = s.part('chase', 'kit', db=-4, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.09, comp=(-16, 3.5))
    ck = ['x.........x.....x.........x..x..', 'x.....x...x.....x.........x.....']
    cf = {11: 'x.....x...x.....x...............', 5: 'x.....x...x.....x..x..x.........'}
    d.hits(kick(f=52, sweep=170, dec=.17, click=.4, drive=.6), ck, fills=cf, step=.125)
    d.hits(snare(f=200, tone=.5, dec=.11, bright=7000, snap=.6), ['....X..-.-..X.......X..-.-..X..-'], fills={5: '....X..-.-..X.......X.-x..x.X.xx', 11: '....X..-.-..X...x.x.xxx.xxXxXXXX'}, step=.125)
    h = s.part('chase', 'top', db=-13, pan=.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.5), 'xoxoxoxoxoxoxoxo')
    h.hits(hat(dec=.12, metal=.5), '..o...o...o...o.', vel=.7)
    h.hits(crash(dec=.9), 'x...............', only=[0, 6], vel=.75)
    s.sidechain('chase', s.pattern_beats(ck, fills=cf, step=.125), .65, .16)
    z = s.part('chase', 'riser', db=-16, rev=.2)
    z.add(44, riser(s.sec * 4))
    return s

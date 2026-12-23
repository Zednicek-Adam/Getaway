"""BOSS. Captain Rook. A march in a hurry: June's theme turned upside down, because he is on the wrong side.
In the middle it stops for breath and, for four bars, the tune is the right way up."""
from ._kit import *  # noqa: F401,F403

BUS = {'main': {'drive': 1.7}}


def build():
    s = Song('boss', 140, 28, key='Cm')
    H = ['Cm', 'Cm', 'Ab', 'Ab', 'Fm', 'Fm', 'G7', 'G7', 'Cm', 'Bb', 'Ab', 'Eb/G', 'Fm', 'Cm', 'Dm7b5', 'G7', 'Abmaj7', 'Bb', 'Cm9', 'Cm9', 'Fm7', 'Fm7', 'G7sus4', 'G7', 'Cm', 'Cm', 'Cm', 'Cm']
    s.harmony(H)
    M = 'main'
    s.room(M, 'plate', secs=1.6, dark=1., pre=.02, lp=8500, hp=230)
    hard = [b for b in range(28) if b not in (16, 17, 18, 19)]
    o = s.part(M, 'ostinato', db=-3, duck=.75, bands=[('peak', 320, -2, 1), ('peak', 900, 2, 1), ('lp', 5500, 0, .7)], sat=.35, comp=(-18, 3))
    loud = Song.__new__(Song)
    loud.__dict__.update(s.__dict__)
    loud.harm = [h for h in s.harm if h[0] // 4 in hard]
    bassline(o, sawbass, loud, ['r/.5! r/.25? r/.25 o/.25 r/.25? r/.25 r/.25? r/.5! r/.25? r/.25 s/.25 f/.25 t/.25 f/.25'], low='f1', legato=.72, ms=2)
    lb = s.part(M, 'low brass', db=-4, pan=-.1, bands=[('hp', 90, 0, .7), ('lp', 5000, 0, .7), ('peak', 300, -2, 1)], rev=.2, comp=(-18, 2.5), sat=.2)
    lb.play(brass, 'c3+g3/.75! r/.25 c3+g3/.5 r/.5 eb3+bb3/.75! r/.25 d3+a3/.5 r/.5 | r/2 c3+g3/.5 b2+f#3/.5 c3+g3/.5 r/.5 | ab2+eb3/.75! r/.25 ab2+eb3/.5 r/.5 c3+g3/.75! r/.25 bb2+f3/.5 r/.5 | r/2 ab2+eb3/.5 g2+d3/.5 ab2+eb3/.5 r/.5 |'
            'f2+c3/.75! r/.25 f2+c3/.5 r/.5 ab2+eb3/.75! r/.25 g2+d3/.5 r/.5 | r/2 f2+c3/.5 e2+b2/.5 f2+c3/.5 r/.5 | g2+d3/.75! r/.25 g2+d3/.5 r/.5 b2+f3/1.5! r/.5 | d3+g3/.5 r/.5 f3+b3/.5 r/.5 g3+d4/1.5! r/.5', log=False)
    m = s.part(M, 'rook', db=-2, role='mel', bands=[('hp', 240, 0, .7), ('peak', 2400, 1, 1), ('lp', 8000, 0, .7)], delay=(.75, 1, .3, .18, 3400), rev=.22, comp=(-20, 2.5), sat=.2)
    m.play(brass, 'g5/1! eb5/1 c5/.5 g4/1.5 | bb4/.5? d5/1 f5/.5 d5/2 | eb5/1.5 c5/.5 ab4/1 c5/1 | bb4/1 g4/3 | ab4/1.5 f4/.5 ab4/1 c5/1 | eb5/1 g5/1 eb5/2 | f5/2! d5/.5 ab4/1.5 | b4/1 d5/1 g5/1.5 r/.5', bar=8, legato=.94)
    m.play(brass, 'g5/1! eb5/1 c5/.5 g4/1.5 | r/4 | g5/.5! g5/.5 eb5/.5 eb5/.5 c5/.5 c5/.5 g4/1 | c5/2.5 r/1.5', bar=24, legato=.9)
    j = s.part(M, 'june', db=-3, role='mel', bands=[('hp', 320, 0, .7)], delay=(1, 1.5, .42, .35, 4500), rev=.4)
    j.play(glass, 'eb5/1 ab5/1 c6/.5 eb6/1.5 | d6/1 c6/.5 bb5/2.5 | g4/1 c5/1 eb5/.5 g5/1.5 | f5/.5 eb5/1 d5/.5 eb5/2', bar=16, vel=1.)
    p = s.part(M, 'pad', db=-13, duck=.6, bands=[('hp', 240, 0, .7), ('lp', 5000, 0, .7)], rev=.35, width=1.35)
    vv = voicings(H, 'd3', 'eb5', 4)
    p.chords(glow, [(i * 4, 4, v) for i, v in enumerate(vv) if i >= 8], vel=.75, legato=1.02)
    ch = s.part(M, 'choir', db=-18, bands=[('hp', 260, 0, .7), ('lp', 6000, 0, .7)], rev=.45, width=1.3)
    ch.chords(choir, [(i * 4, 4, v) for i, v in enumerate(voicings(H, 'g3', 'g5', 3)) if i >= 8 and i < 24], vel=.8, legato=1.02)
    st = s.part(M, 'strings', db=-7, pan=.2, duck=.3, bands=[('hp', 380, 0, .7), ('lp', 7500, 0, .7)], rev=.25)
    bow = inst(voice, shape='bow', uni=5, det=12, cut=3800, env=.5, fd=.08, a=.008, d=.08, s=.35, r=.05, velcut=2)
    for i, v in enumerate(voicings(H, 'c4', 'g5', 3)):
        if i in hard:
            qs = np.arange(0, 4, .25) if i >= 20 else (0, .75, 1.5, 2, 2.75, 3.5)
            for q in qs:
                st.chords(bow, [(i * 4 + q, .18, v)], vel=(.5 + .1 * q if i >= 20 and i < 24 else .75), ms=3)
    si = s.part(M, 'siren', db=-16, pan=-.4, bands=[('hp', 500, 0, .7), ('lp', 2600, 0, .7)], delay=(1, .5, .4, .4), rev=.4)
    si.play(inst(voice, shape='tri', cut=3000, a=.05, d=.3, s=.9, r=.15, glide=.12), 'g5/1? c5/1~? g5/1~? c5/1~? | r/12', reps=4, log=False)
    d = s.part(M, 'kit', db=-2, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.1, comp=(-16, 3.5))
    ck = ['x..x..x.x...x...', 'x..x..x.x.x.x...']
    cf = {7: 'x..x..x.x.x.x.x.', 15: 'x..x..x.x.......', 16: 'x...............', 17: '................', 18: '........x.......', 19: 'x.......x.x.x.x.', 27: 'x..x..x.........'}
    d.hits(kick(f=51, sweep=180, dec=.17, click=.45, drive=.8), ck, fills=cf)
    d.hits(snare(f=190, tone=.5, dec=.14, bright=8000, snap=.6, crunch=.6), ['....X..-.-..X...', '....X..-.-..X.-o'],
           fills={7: '....X..-x.x.XoxX', 15: '....X.x.xoxxXXXX', 16: '................', 17: '............-...', 18: '............o...', 19: '....o...ooooxxxX', 23: 'x.x.x.x.xxxxXXXX', 27: '....X.x.xoxoxxXX'})
    tk = s.part(M, 'taiko', db=-5, rev=.25)
    tk.hits(tom(f=68, dec=.35, noise=.08), ['x..x..x.........', '..........x.x.x.'], only=hard, pan=-.25)
    tk.hits(tom(f=92, dec=.3, noise=.08), ['..........x..x..', 'x..x..x.........'], only=hard, pan=.25)
    h = s.part(M, 'top', db=-8, pan=.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.65), 'xoxoxoxoxoxoxoxo', only=hard)
    h.hits(hat(dec=.1, metal=.65), '..x...x...x...x.', only=hard, vel=.8)
    h.hits(tick(f=4200), 'x...o...x...o...', only=[16, 17, 18, 19])
    h.hits(crash(dec=1.3), 'x...............', only=[0, 8, 16, 20, 24], vel=.85)
    s.sidechain(M, s.pattern_beats(ck, fills=cf), .65, .2)
    b2 = s.part(M, 'breath bass', db=-5, bands=[('lp', 900, 0, .7)])
    b2.play(subbass, 'ab1/3.5 r/.5 | bb1/3.5 r/.5 | c2/6 g1/1.5 r/.5', bar=16)
    z = s.part(M, 'riser', db=-14, rev=.2)
    z.add(28, riser(s.sec * 4))
    z.add(80, riser(s.sec * 16))
    return s

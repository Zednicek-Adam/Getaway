"""THE FOUNDRY. Seven-eight, hammer and hiss: struck rails, a bass with rust on it, furnace breath.
June's theme falls straight into the seven: 2+2+1+2."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'drive': 1.7}, 'lit': {'drive': 1.4, 'wow': .5}, 'chase': {'drive': 1.7}}


def build():
    s = Song('foundry', 124, 24, beats=3.5, key='Gm')
    H = ['Gm7', 'Gm7', 'Ebmaj7', 'Ebmaj7', 'Cm7', 'Cm7', 'D7b9', 'D7b9'] * 2 + ['Ebmaj7', 'Ebmaj7', 'Cm9', 'Cm9', 'Am7b5', 'Am7b5', 'D7b9', 'D7b9']
    s.harmony(H)
    s.room('bed', 'hall', secs=2.4, dark=1.2, pre=.02, lp=6500, hp=250)
    s.room('lit', 'plate', secs=1.7, dark=1.1, pre=.02, lp=8000)
    s.room('chase', 'plate', secs=1., dark=1., lp=8000)
    grit = inst(voice, shape='saw', uni=2, det=9, spread=.2, cut=240, env=1.9, fd=.2, fs=.2, a=.003, d=.35, s=.6, r=.06, res=1.6, sub=.7, drive=.8)

    # ---- bed ----
    b = s.part('bed', 'rust bass', db=-3, bands=[('lp', 2400, 0, .7), ('peak', 70, 2, .8), ('peak', 320, -2, 1)], comp=(-18, 3))
    bassline(b, grit, s, ['r/1! -/.5 r/.5? r/.5 -/.5 s/.5?', 'r/1! -/.5 r/.5? f/.5 t/1?', 'r/1! -/.5 r/.5? r/.5 -/.5 o/.5?', 'r/1! -/.5 f/.5? s/.5 f/.5 a/.5'], low='e1', legato=.9)
    d = s.part('bed', 'anvils', db=-11, rev=.4, bands=[('hp', 180, 0, .7), ('lp', 7500, 0, .7), ('peak', 2400, -2, 1)])
    d.hits(metal(f=310, dec=.35, seed=1), ['....x.........', '....x.....o...'], pan=-.4, vel=.8)
    d.hits(metal(f=196, dec=.8, seed=4, top=7), ['..............', '..............', '..........x...', '..............'], pan=.45, vel=.75)
    d.hits(metal(f=820, dec=.12, seed=7, dirt=.7), ['........o...-.', '......-.o.....'], pan=.2, vel=.7)
    k = s.part('bed', 'stamp', db=-6, rev=.12)
    k.hits(kick(f=44, sweep=90, dec=.22, click=.1, drive=.8, lp=1500), ['x.............', 'x.......o.....'])
    k.hits(shaker(dec=.03, rise=.05, f=3800), ['....o...-.o.-.', '....o...-.o.-o'], vel=.35, pan=-.2)
    h = s.part('bed', 'steam', db=-17, pan=.3, rev=.3, bands=[('hp', 1800, 0, .7), ('lp', 9000, 0, .7)])
    r = np.random.default_rng(6)
    for at in (3, 17.5, 31.5, 45, 59.5, 73.5):
        n = int(.9 * SR)
        h.add(at, (r.standard_normal((2, n)) * np.minimum(1, np.arange(n) / (.05 * SR)) * np.exp(-np.arange(n) / (.28 * SR))).astype('f4') * .5, pan=r.uniform(-.6, .6))
    f = s.part('bed', 'furnace', db=-16.5, bands=[('hp', 130, 0, .7), ('lp', 1500, 0, .7)], rev=.4, width=1.2)
    dark = inst(voice, shape='saw', uni=5, det=17, spread=.9, cut=360, env=.8, fa=1.2, fs=.5, a=.7, d=1, s=.8, r=.9, res=.9, lfo=.6, lrate=.12)
    f.chords(dark, [(i * 7, 7, c) for i, c in enumerate(voicings(H[::2], 'd3', 'd5', 3, rootless=True))], vel=.75)
    air(s, 'bed', 'draught', -30, 90, 700, 5)

    # ---- lit ----
    m = s.part('lit', 'lead', db=-4, pan=-.05, role='mel', bands=[('hp', 220, 0, .7), ('peak', 2500, 1, 1), ('lp', 7000, 0, .7)], delay=(1.5, 1, .35, .24, 2600), rev=.2, comp=(-20, 2.5), sat=.25)
    m.play(brass, 'd4/1! g4/1 bb4/.5 d5/1 | c5/.5 bb4/1.5 a4/.5? bb4/1 | g4/1.5 bb4/.5 eb5/1.5 | d5/1 bb4/1 g4/1.5 | c5/1 eb5/1 c5/.5 g4/1 | c5/1.5 d5/.5? eb5/1.5 | f#5/2! eb5/.5 d5/1 | c5/1 a4/1 f#4/1 r/.5', legato=.94)
    m.play(brass, 'g4/1.5 d5/.5 f5/1.5 | g5/2 f5/.5 d5/1 | eb5/1.5 d5/.5 bb4/1.5 | g4/2.5 r/1 | eb5/1 g5/1 eb5/.5 c5/1 | bb4/1 c5/2 r/.5 | d5/1 c5/1 a4/.5 f#4/1 | a4/1 d4/2 r/.5', bar=8, legato=.94, vel=.92)
    x = s.part('lit', 'rails', db=-6.5, pan=.3, role='mel', bands=[('hp', 380, 0, .7)], delay=(1, 1.5, .4, .32, 4500), rev=.3)
    hammer = inst(fm, ratio=3.5, index=1.4, idecay=.07, isus=.05, a=.001, d=.9, s=0, r=.3)
    x.play(hammer, 'bb5/1 d6/1 g5/.5 d6/1 | bb5/1 g5/1 eb5/1.5 | g5/1 c6/1 eb6/.5 d6/1 | c6/1.5 g5/2 | c6/1 a5/1 eb6/.5 c6/1 | a5/1.5 g5/2 | f#5/1 a5/1 c6/.5 eb6/1 | d6/2.5 r/1', bar=16)
    x.play(hammer, 'r/2.5 g5/.5? d6/.5? | r/3.5 | r/2.5 bb5/.5? eb6/.5? | r/3.5 | r/2.5 g5/.5? c6/.5? | r/3.5 | r/2.5 a5/.5? c6/.5? | r/3.5', reps=2, vel=.75)
    g = s.part('lit', 'pad', db=-14.5, bands=[('hp', 230, 0, .7), ('lp', 4000, 0, .7)], rev=.3, width=1.3, duck=.55)
    g.chords(warm, [(i * 7, 7, c) for i, c in enumerate(voicings(H[::2], 'd3', 'd5', 4, rootless=True))], vel=.8, legato=1.02)
    p = s.part('lit', 'sparks', db=-8, pan=-.35, bands=[('hp', 350, 0, .7)], delay=(.5, .75, .35, .3, 3500), rev=.15, duck=.3)
    arp(p, pluck, s, [0, None, 1, None, 2, None, 1, None, 3, 2, None, 1, None, 2], voicings(H, 'g3', 'g5', 4), vel=.6)
    d = s.part('lit', 'kit', db=-5, bands=[('peak', 360, -2, 1)], rev=.12, comp=(-18, 3))
    kp = ['x...x...x.....', 'x...x...x..x..']
    kf = {7: 'x...x...x.x.x.', 15: 'x...x...x.....', 23: 'x...x.........'}
    d.hits(kick(f=50, sweep=150, dec=.18, click=.3, drive=.7, lp=5500), kp, fills=kf)
    d.hits(snare(f=180, tone=.5, dec=.15, bright=6000, snap=.5, crunch=.7), ['....x.....x...', '....x.....x..-'], fills={7: '....x.....xoxx', 15: '....x...xoxoxX', 23: '....x.x.xoxxXX'}, vel=.9)
    h = s.part('lit', 'hats', db=-15, pan=.2)
    h.hits(hat(dec=.03, metal=.8), 'x-o-x-o-x-ox-o')
    h.hits(metal(f=1250, dec=.07, seed=3, dirt=.3), ['............o.', '......o.......'], vel=.6, pan=-.4)
    s.sidechain('lit', s.pattern_beats(kp, fills=kf), .5, .24)

    # ---- chase ----
    o = s.part('chase', 'ostinato', db=-6, bands=[('hp', 80, 0, .7), ('peak', 800, 2, 1), ('lp', 4500, 0, .7)], duck=.7, sat=.35)
    bassline(o, sawbass, s, ['r/.25! r/.25? r/.25 r/.25 o/.25 r/.25? r/.25 r/.25 r/.25! r/.25? s/.25 r/.25 f/.25 r/.25', 'r/.25! r/.25? r/.25 r/.25 o/.25 r/.25? r/.25 r/.25 t/.25! r/.25? f/.25 r/.25 s/.25 f/.25'], low='g1', legato=.7, ms=2)
    st = s.part('chase', 'press', db=-11, pan=.15, bands=[('hp', 260, 0, .7), ('lp', 5000, 0, .7)], rev=.22, duck=.3, sat=.4)
    st.chords(inst(voice, shape='saw', uni=5, det=16, cut=700, env=2, fd=.15, a=.003, d=.2, s=.3, r=.1, res=.8), [(i * 3.5 + o_, .3, c) for i, c in enumerate(voicings(H, 'g3', 'g5', 3)) for o_ in ((0, 2) if i % 2 == 0 else (0, 1, 2, 3)) if i % 4 != 1], vel=.75)
    al = s.part('chase', 'works siren', db=-20, bands=[('hp', 420, 0, .7), ('lp', 2800, 0, .7)], delay=(1, 1.5, .4, .4), rev=.5)
    ws = inst(voice, shape='horn', uni=3, det=10, cut=2600, a=.5, d=1, s=.9, r=.6, glide=1.1)
    al.play(ws, 'd5/3.5? | g5/3.5~? | r/21 | d5/3.5? | f#5/3.5~? | r/21 | d5/3.5? | f#5/3.5~? | r/21', log=False)
    d = s.part('chase', 'kit', db=-4, bands=[('peak', 380, -3, 1), ('peak', 3000, 1.5, 1)], rev=.1, comp=(-16, 3.5))
    ck = ['x...x...x..x..', 'x...x...x.x..x']
    cf = {15: 'x...x...x.x.x.', 23: 'x...x.........'}
    d.hits(kick(f=50, sweep=190, dec=.16, click=.5, drive=1.), ck, fills=cf)
    d.hits(snare(f=190, tone=.45, dec=.14, bright=7500, snap=.6, crunch=1.), ['....X..-..X...', '....X..-..X.-o'], fills={7: '....X..-.xX.xx', 15: '....X.x.XoxxXX', 23: '....XoxxXoxxXX'})
    d.hits(metal(f=420, dec=.18, seed=2, dirt=.6), ['............x.', '......x.......'], pan=-.4, vel=.5)
    d.hits(metal(f=640, dec=.1, seed=9, dirt=.6), ['..x...........', '..x.........x.'], pan=.4, vel=.45)
    h = s.part('chase', 'top', db=-13, pan=.1, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.8), 'x-xox-xox-xo-x')
    h.hits(crash(dec=1.), 'x.............', only=[0, 8, 16], vel=.75)
    s.sidechain('chase', s.pattern_beats(ck, fills=cf), .65, .2)
    z = s.part('chase', 'riser', db=-15, rev=.2)
    z.add(24.5, riser(s.sec * 3.5))
    z.add(77, riser(s.sec * 7))
    return s

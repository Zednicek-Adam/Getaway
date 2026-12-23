"""NEON STRIP. Full synthwave: gated snare, pumping pads, arps in the rain.
June's theme on a big lead in F# minor, over the client's own i VI iv V."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'drive': 1.3}, 'lit': {'drive': 1.3}, 'chase': {'drive': 1.5}}


def build():
    s = Song('neon', 108, 16, key='F#m')
    H = ['F#m7', 'Dmaj7', 'Bm7', 'C#7', 'F#m7', 'Dmaj7', 'Bm7', 'C#7', 'A', 'E', 'F#m7', 'Dmaj7', 'Bm7', 'Dmaj7', 'C#7sus4', 'C#7']
    s.harmony(H)
    s.room('bed', 'hall', secs=2.8, dark=1.2, pre=.03, lp=7000, hp=260)
    s.room('lit', 'plate', secs=2.3, dark=.9, pre=.03, lp=9500, hp=260)
    s.room('chase', 'plate', secs=1.1, dark=1., lp=8500)
    four = [b for b in range(64)]

    # ---- bed ----
    b = s.part('bed', 'pulse', db=-2, duck=.9, bands=[('lp', 2600, 0, .7), ('peak', 300, -2, 1)], comp=(-18, 3))
    bassline(b, sawbass, s, ['r/.5 r/.5? r/.5 r/.5? r/.5 r/.5? r/.5 r/.5?', 'r/.5 r/.5? r/.5 r/.5? r/.5 r/.5? f/.5 a/.5'], low='f#1', legato=.8, ms=2)
    p = s.part('bed', 'night pad', db=-12, duck=.8, bands=[('hp', 200, 0, .7), ('lp', 3000, 0, .7)], rev=.4, width=1.3)
    p.chords(warm, held(s, voicings(H, 'c#3', 'c#5', 4)), vel=.7, legato=1.02)
    g = s.part('bed', 'far sign', db=-9, pan=.35, bands=[('hp', 500, 0, .7), ('lp', 6000, 0, .7)], delay=(.75, 1.5, .55, .8, 3000), rev=.4)
    g.play(chip, 'r/16 | r/12 r/2 c#5/.25? f#5/.25? a5/.5? r/1 | r/16 | r/12 r/2 g#5/.25? f5/.25? c#5/.5? r/1', log=False)
    d = s.part('bed', 'kit', db=-7, rev=.12)
    d.hits(kick(f=48, sweep=130, dec=.2, click=.15, drive=.4, lp=2500), ['x.......x.......', 'x.......x.....o.'])
    d.hits(clap(dec=.12), ['....-.......-...', '....-.......-..-'], vel=1.)
    h = s.part('bed', 'hats', db=-13, pan=-.2)
    h.hits(hat(dec=.025, metal=.6), ['..x...x...x...x.', '..x...x...x.o.x.'])
    air(s, 'bed', 'rain', -34, 2500, 9000, 3)
    s.sidechain('bed', four, .5, .3)

    # ---- lit ----
    m = s.part('lit', 'lead', db=-2.5, role='mel', bands=[('hp', 260, 0, .7), ('peak', 2600, 1, 1), ('lp', 9000, 0, .7)], delay=(.75, 1, .4, .26, 3600), rev=.24, comp=(-20, 2.5), sat=.15)
    m.play(lead, 'r/.5 c#5/.5 f#5/.5 a5/.5 c#6/2 | r/.5 b5/.5 a5/.5 g#5/.5? a5/2 | f#5/1.5 a5/.5 d6/1 c#6/.5 b5/.5 | c#6/1.5 b5/.5 g#5/1 f5/1 |'
           'r/.5 c#5/.5 f#5/.5 a5/.5 c#6/1.5 e6/.5~ | d6/1 c#6/.5 a5/.5 f#5/2 | d6/1.5 c#6/.5 b5/1 f#5/1 | g#5/3 r/1 |'
           'e6/1.5! c#6/.5 a5/1 c#6/1 | b5/2.5 g#5/.5 b5/1 | a5/1.5 g#5/.5 f#5/1 a5/1 | f#5/1 a5/1 d6/2~ | d6/1 c#6/.5 b5/.5 f#5/2 | a5/.5 d6/.5 f#6/2! e6/.5 d6/.5 | c#6/3 r/.5 b5/.5 | g#5/1 f5/1 c#5/1 r/1', legato=.95)
    c = s.part('lit', 'chip double', db=-14, pan=.3, bands=[('hp', 700, 0, .7)], delay=(.5, .75, .4, .4), rev=.15)
    c.play(chip, 'e6/1.5 c#6/.5 a5/1 c#6/1 | b5/2.5 g#5/.5 b5/1 | a5/1.5 g#5/.5 f#5/1 a5/1 | f#5/1 a5/1 d6/2', bar=8, vel=.8, log=False)
    p = s.part('lit', 'pad', db=-9.5, duck=.9, bands=[('hp', 240, 0, .7), ('lp', 6500, 0, .7), ('peak', 900, -1.5, 1)], rev=.3, width=1.35, cho=.5)
    p.chords(glow, held(s, voicings(H, 'e3', 'e5', 4)), vel=.75, legato=1.)
    a = s.part('lit', 'arp', db=-2, pan=-.3, duck=.5, bands=[('hp', 380, 0, .7)], delay=(.75, .5, .4, .4, 4500), rev=.15)
    arp(a, pluck, s, [0, 2, 1, 3, 2, 4, 3, 1], voicings(H, 'c#4', 'c#5', 4), vel=.6, only=[0, 1, 2, 3, 6, 7, 8, 9, 10, 11, 14, 15])
    d = s.part('lit', 'kit', db=-4, bands=[('peak', 360, -2, 1)], rev=.05, comp=(-18, 3))
    kp = ['x.......x.x.....', 'x.......x.....x.']
    kf = {7: 'x.......x.x.x...', 15: 'x.......x.......'}
    d.hits(kick(f=50, sweep=160, dec=.2, click=.35, drive=.5, lp=6500), kp, fills=kf)
    n = s.part('lit', 'gated snare', db=-5, rev2=.55, bands=[('hp', 130, 0, .7)])
    n.hits(snare(f=180, tone=.6, dec=.16, bright=7500, snap=.5), '....X.......X...', fills={15: '....X.......X.xX'})
    t = s.part('lit', 'toms', db=-9, rev2=.4)
    for f, pan, pats in ((165, -.5, {7: '........x.x.....', 15: '........xx......'}), (120, 0, {7: '...........xx...', 15: '..........xx....'}), (88, .5, {7: '.............xxx', 15: '............x.x.'})):
        t.hits(tom(f=f, dec=.24), '................', only=[], fills=pats, pan=pan)
    h = s.part('lit', 'hats', db=-10, pan=.2)
    h.hits(hat(dec=.028, metal=.55), 'x-o-x-o-x-o-x-oo')
    h.hits(hat(dec=.16, metal=.55), ['..............x.', '......x.........'])
    h.hits(crash(dec=1.4), 'x...............', only=[0, 8], vel=.8)
    s.sidechain('lit', four, .55, .3)

    # ---- chase ----
    o = s.part('chase', 'roller', db=-5, duck=.85, bands=[('hp', 80, 0, .7), ('peak', 750, 2, 1), ('lp', 5000, 0, .7)], sat=.25)
    bassline(o, sawbass, s, ['r/.25? r/.25 o/.25 r/.25 ' * 4, 'r/.25? r/.25 o/.25 r/.25 r/.25? r/.25 o/.25 r/.25 r/.25? r/.25 s/.25 r/.25 f/.25 s/.25 o/.25 f/.25'], low='f#1', legato=.72, ms=2)
    st = s.part('chase', 'stabs', db=-10, pan=.2, duck=.3, bands=[('hp', 320, 0, .7), ('lp', 7000, 0, .7)], delay=(.75, .5, .35, .25), rev=.2)
    st.chords(brass, [(i * 4 + q, .22, v) for i, v in enumerate(voicings(H, 'f#4', 'f#5', 3)) for q in ((.75, 1.5) if i % 2 == 0 else (.75, 1.5, 2.75, 3.5))], vel=.8)
    d = s.part('chase', 'kit', db=-3.5, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.08, comp=(-16, 3.5))
    cf = {7: 'x...x...x.x.x.x.', 15: 'x...x...x.......'}
    d.hits(kick(f=52, sweep=180, dec=.17, click=.45, drive=.6), 'x...x...x...x...', fills=cf)
    d.hits(snare(f=195, tone=.5, dec=.13, bright=8000, snap=.6), ['....X.......X..-', '....X..-....X.-o'], fills={7: '....X...x.x.XoxX', 15: '....X.x.xoxoxXXX'})
    h = s.part('chase', 'top', db=-10, pan=-.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.6), 'xoxoxoxoxoxoxoxo')
    h.hits(hat(dec=.11, metal=.6), '..x...x...x...x.')
    h.hits(crash(dec=1.), 'x...............', only=[0, 8], vel=.8)
    s.sidechain('chase', four, .7, .24)
    z = s.part('chase', 'riser', db=-14, rev=.2)
    z.add(28, riser(s.sec * 4))
    z.add(56, riser(s.sec * 8))
    return s

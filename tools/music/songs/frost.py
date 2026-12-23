"""FROSTHILL. Halftime under the aurora: glass bells, breath of a choir, snow that eats the echo.
June's theme at half speed over a bright lydian sixth."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'wow': .8}, 'lit': {'wow': .8}, 'chase': {'drive': 1.3}}


def build():
    s = Song('frost', 112, 16, key='F#m')
    H = ['F#m9', 'F#m9', 'Dmaj9#11', 'Dmaj9#11', 'Bm9', 'Bm9', 'C#m7', 'C#m7', 'F#m9', 'F#m9', 'Amaj9', 'Amaj9', 'Eadd9/G#', 'Eadd9/G#', 'Bm9', 'C#7sus4']
    s.harmony(H)
    s.room('bed', 'hall', secs=3.8, dark=1.1, pre=.03, lp=8000, hp=240)
    s.room('lit', 'hall', secs=3.0, dark=.9, pre=.03, lp=10000, hp=260)
    s.room('chase', 'plate', secs=1.4, dark=1., lp=8000)

    # ---- bed ----
    b = s.part('bed', 'sub', db=-3, bands=[('lp', 900, 0, .7)], comp=(-20, 2.5))
    ice = inst(voice, shape='round', cut=380, env=.8, fd=.9, a=.03, d=1.4, s=.7, r=.3, drive=.2, glide=.08)
    b.play(ice, 'f#1/5 r/1 f#1/.5? c#2/1.5 | d2/5 r/1 d2/.5? a1/1.5 | b1/5 r/1 b1/.5? f#2/1.5 | c#2/5 r/1 b1/.5? g#1/1.5 | f#1/5 r/1 f#1/.5? c#2/1.5 | a1/5 r/1 a1/.5? e2/1.5 | g#1/5 r/1 g#1/.5? e2/1.5 | b1/3 r/1 | c#2/3 c#2/.5? g#1/.5')
    p = s.part('bed', 'choir', db=-15, bands=[('hp', 180, 0, .7), ('lp', 3600, 0, .7)], rev=.5, width=1.2)
    low = voicings(H[::2] + [], 'a2', 'a4', 4, rootless=True)
    p.chords(ooh, [(i * 8, 8, c) for i, c in enumerate(low[:7])] + [(56, 4, voicings(['Bm9'], 'a2', 'a4', 4, True)[0]), (60, 4, voicings(['C#7sus4'], 'b2', 'a4', 4)[0])], vel=.6)
    g = s.part('bed', 'icicles', db=-10, delay=(1.5, 1, .5, .55, 6000), rev=.6, bands=[('hp', 600, 0, .7)])
    g.play(glass, 'r/6 c#6/.5? g#6/1.5? | r/8 | r/5 f#6/1? d6/.5? a5/1.5? | r/8 | r/6 e6/.5? c#6/1.5? | r/8 | r/5.5 b5/.5? e6/.5? g#6/1.5? | r/8', ms=9)
    d = s.part('bed', 'drum', db=-6, rev=.3, bands=[('peak', 300, -2, 1)])
    d.hits(kick(f=45, sweep=80, dec=.3, click=.06, drive=.2, lp=900), ['x...............', '..........o.x...'], vel=.9)
    d.hits(rim(f=1300, dec=.014), ['........x.......', '........x......-'], vel=.55, pan=.1)
    t = s.part('bed', 'snowsteps', db=-14, pan=-.25, rev=.15)
    t.hits(shaker(dec=.05, rise=.025, f=5600), ['..o...x...o...x.', '..o...x...o-..x.'], ms=7)
    t.hits(tick(f=5200), ['...-....-.....-.', '.-....-.....-...'], vel=.8, spread=.7)
    air(s, 'bed', 'wind', -29, 350, 2600, 3)
    air(s, 'bed', 'high wind', -44, 3000, 9000, 5, 12)

    # ---- lit ----
    m = s.part('lit', 'bells', db=-2, role='mel', bands=[('hp', 380, 0, .7), ('peak', 2800, -2, 1)], delay=(1.5, 1, .42, .3, 5000), rev=.38)
    tune = ('c#5/2 f#5/2 | a5/1 c#6/3 | c#6/1? b5/.5 a5/1.5 g#5/1 | a5/3 r/1 | f#5/2 a5/2 | d6/1 c#6/1 b5/2 | g#5/3 e5/1 | b4/1 e5/1 g#5/2 |'
            'a5/2 e5/2 | f#5/3 r/1 | c#5/1 e5/1 g#5/2 | b5/2 a5/2 | g#5/3 f#5/1 | e5/2 b4/2 | d5/1 f#5/1 a5/1 b5/1 | g#5/2 f#5/1.5 r/.5')
    m.play(glass, tune, ms=7)
    m.play(celesta, tune, ms=7, vel=.5, up=12, log=False)
    v = s.part('lit', 'voice', db=-13, pan=-.1, bands=[('hp', 260, 0, .7), ('lp', 6500, 0, .7)], rev=.45, delay=(2, 1.5, .3, .2))
    v.play(inst(voice, shape='ah', uni=3, det=9, spread=.4, cut=5200, a=.16, d=.6, s=.9, r=.5, vib=17, vdelay=.35, glide=.1), 'a4/4 | r/2 g#4/2 | f#4/6 r/2 | d5/4~ c#5/4 | b4/6 r/2 |'
           'c#5/2~ e5/2 | f#5/3 e5/1 | c#5/3 b4/1 | c#5/4 | b4/3 a4/1 | g#4/3 r/1 | a4/2 b4/2 | c#5/2 b4/2', legato=1.02)
    c = s.part('lit', 'pad', db=-15, bands=[('hp', 230, 0, .7), ('lp', 5200, 0, .7)], rev=.35, width=1.3, duck=.5)
    c.chords(warm, held(s, voicings(H, 'c#3', 'c#5', 4, rootless=True)), vel=.75, legato=1.03)
    a = s.part('lit', 'twinkle', db=-9, bands=[('hp', 700, 0, .7)], delay=(.75, 1.25, .4, .5, 7000), rev=.35, trem=(.25, .7))
    arp(a, celesta, s, [0, None, 2, None, None, 3, None, 1, None, None, 2, None, None, None, 4, None], voicings(H, 'c#5', 'c#6', 4, rootless=True), vel=.5, only=[1, 2, 3, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15])
    d = s.part('lit', 'kit', db=-5.5, bands=[('peak', 350, -2, 1)], rev=.22, comp=(-18, 2.5))
    kp = ['x.....x.........', 'x.........x.x...', 'x.....x.........', 'x..x......x.....']
    kf = {15: 'x..x..x.........'}
    d.hits(kick(f=48, sweep=130, dec=.24, click=.2, drive=.4, lp=5000), kp, fills=kf)
    d.hits(snare(f=170, tone=.45, dec=.2, bright=6000, snap=.4), '........X.......', fills={7: '........X.....ox', 15: '........X.x.xoxX'}, vel=.9)
    d.hits(clap(dec=.2), '........o.......', vel=.7)
    h = s.part('lit', 'hats', db=-11, pan=.2, rev=.06)
    h.hits(hat(dec=.03, metal=.6), ['x-o-x-o-x-o-x-o-', 'x-o-x-ooxoo-x-o-'])
    h.hits(hat(dec=.2, metal=.6), ['..............o.', '......o.........'])
    b2 = s.part('lit', 'sleigh', db=-23, pan=-.35, rev=.2)
    b2.hits(tamb(dec=.05), 'o...o...o...o...')
    s.sidechain('lit', s.pattern_beats(kp, fills=kf), .5, .35)

    # ---- chase ----
    o = s.part('chase', 'ostinato', db=-6, bands=[('hp', 80, 0, .7), ('peak', 750, 2, 1), ('lp', 4200, 0, .7)], duck=.75, sat=.25)
    bassline(o, sawbass, s, ['r/.25! r/.25? r/.25 o/.25 r/.25? r/.25 f/.25 r/.25 r/.25! r/.25? s/.25 r/.25 o/.25 r/.25? f/.25 s/.25', 'r/.25! r/.25? r/.25 o/.25 r/.25? r/.25 f/.25 r/.25 r/.25! o/.25 r/.25 f/.25 s/.25 f/.25 t/.25 f/.25'], low='f#1', legato=.72, ms=2)
    t = s.part('chase', 'strings', db=-12, bands=[('hp', 380, 0, .7), ('lp', 7000, 0, .7)], rev=.3, width=1.2, duck=.35)
    bow = inst(voice, shape='bow', uni=5, det=12, cut=3600, a=.01, d=.07, s=.35, r=.05, velcut=2)
    for (at, ln, _), c in zip(s.harm, voicings(H, 'e4', 'c#6', 3, rootless=True)):
        for q in range(16):
            t.chords(bow, [(at + q * .25, .2, c)], vel=(.5 + .035 * q + (.12 if q % 4 == 0 else 0)) * (1 if (at // 4) % 2 else .85), ms=3)
    x = s.part('chase', 'glass alarm', db=-17, pan=.4, bands=[('hp', 700, 0, .7)], delay=(.75, .5, .5, .5, 6000), rev=.25)
    x.play(glass, 'c#7/.5 r/.25 c#7/.25 r/3 | r/4 | c#7/.5 r/.25 b6/.25 r/3 | r/4 | b6/.5 r/.25 b6/.25 r/3 | r/4 | g#6/.5 r/.25 b6/.25 r/3 | r/4', reps=2, vel=.8)
    d = s.part('chase', 'kit', db=-4, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.1, comp=(-16, 3.5))
    ck = ['x...x...x...x...', 'x...x...x...x.x.']
    cf = {7: 'x...x...x.x.x.x.', 15: 'x...x...x.......'}
    d.hits(kick(f=52, sweep=180, dec=.17, click=.45, drive=.6), ck, fills=cf)
    d.hits(snare(f=200, tone=.5, dec=.13, bright=7500, snap=.6), ['....X..-....X...', '....X..-.-..X.-o'], fills={7: '....X..-..x.XoxX', 15: '....X.x.xoxoxXXX'})
    d.hits(tom(f=95), ['................', '..........o..o..'], pan=-.3, vel=.7)
    h = s.part('chase', 'top', db=-13, pan=-.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.6), 'x-xox-xox-xox-xo')
    h.hits(hat(dec=.1, metal=.6), '..x...x...x...x.', vel=.75)
    h.hits(crash(dec=1.2), 'x...............', only=[0, 8], vel=.8)
    s.sidechain('chase', s.pattern_beats(ck, fills=cf), .7, .24)
    z = s.part('chase', 'riser', db=-15, rev=.25)
    z.add(28, riser(s.sec * 4))
    z.add(56, riser(s.sec * 8))
    return s

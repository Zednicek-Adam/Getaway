"""PRISON. Boots, a chain and a harmonica in cell nine. E minor, June's theme so slow it has to breathe between notes.
`lit` is a guard with a question, `chase` is the siren on the wall."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'wow': 1.2, 'drive': 1.3}, 'lit': {'drive': 1.2}, 'chase': {'drive': 1.4}}


def build():
    s = Song('prison', 84, 16, swing=(.5, .58), key='Em')
    H = ['Em7', 'Em7', 'Am7', 'Em7', 'Em7', 'G', 'Am7', 'B7', 'Cmaj7', 'G', 'Am7', 'Em7', 'Cmaj7', 'Am7', 'B7sus4', 'B7']
    s.harmony(H)
    s.room('bed', 'hall', secs=2.4, dark=1.4, pre=.03, lp=5200, hp=240)
    s.room('lit', 'hall', secs=1.8, dark=1.2, pre=.025, lp=6000)
    s.room('chase', 'plate', secs=1.1, dark=1.2, lp=7000)

    # ---- bed: another day ----
    g = s.part('bed', 'guitar', db=-1, pan=-.18, bands=[('hp', 90, 0, .7), ('lp', 5200, 0, .7), ('peak', 300, -2, 1)], rev=.24, sat=.15)
    lick = 'e2/1! r/.5 b2/.5 g2/.5 a2/.5~ b2/.5 r/.5'
    turn = 'e2/1! r/.5 d3/.5 b2/.5 a2/.5 g2/.5 r/.5'
    g.play(twang, f'{lick} | {turn} | a2/1! r/.5 e3/.5 c3/.5 d3/.5~ e3/.5 r/.5 | {turn} | {lick} | g2/1! r/.5 d3/.5 b2/.5 a2/.5~ g2/.5 r/.5 | a2/1! r/.5 e3/.5 c3/.5 b2/.5 a2/.5 r/.5 | b2/1! r/.5 f#3/.5 d#3/.5 b2/.5 a2/.5 f#2/.5 |'
           f'c3/1! r/.5 g3/.5 e3/.5 g3/.5 c3/.5 r/.5 | g2/1! r/.5 d3/.5 b2/.5 a2/.5~ g2/.5 r/.5 | a2/1! r/.5 e3/.5 c3/.5 d3/.5~ e3/.5 r/.5 | {turn} | c3/1! r/.5 g3/.5 e3/.5 g3/.5 c3/.5 r/.5 | a2/1! r/.5 e3/.5 c3/.5 b2/.5 a2/.5 r/.5 | b2/1! r/.5 f#3/.5 e3/.5 b2/.5 a2/.5 r/.5 | b2/1! r/.5 d#3/.5 f#3/1~ a2/.5 f#2/.5', legato=1.1, ms=10)
    m = s.part('bed', 'harmonica', db=-5, pan=.16, role='mel', bands=[('hp', 300, 0, .7), ('peak', 1100, 2, 1), ('lp', 4600, 0, .7)], delay=(1, 1.5, .35, .25, 2200), rev=.42, comp=(-20, 2.5))
    harp_ = inst(voice, shape='hollow', uni=2, det=9, spread=.25, cut=2600, env=.5, fa=.06, fs=.7, a=.05, d=.3, s=.9, r=.14, vib=22, vdelay=.3, vrate=5.2, glide=.09, scoop=60, noise=.014)
    m.play(harp_, 'b4/1.5 e5/2 r/.5 | r/4 | g5/1.5 e5/.5 d5/.5 c5/1 r/.5 | b4/2.5 r/1.5 | b4/1 e5/1 g5/1.5 r/.5 | b5/1.5~ a5/.5 g5/1.5 r/.5 | e5/1.5 d5/.5 c5/1.5 r/.5 | b4/2.5 r/1.5 |'
           'e5/1.5 g5/.5 b5/1.5 r/.5 | b5/.5 a5/.5 g5/2 r/1 | g5/1 e5/1.5 c5/.5 a4/1 | b4/3 r/1 | g5/1.5 e5/.5 c5/1.5 r/.5 | e5/1 d5/.5 c5/1.5 r/1 | b4/1 e5/2 r/1 | d#5/2.5 r/1.5', legato=.96, ms=14)
    k = s.part('bed', 'boots', db=-4, rev=.3, bands=[('peak', 300, -2, 1), ('lp', 2600, 0, .7)])
    k.hits(kick(f=50, sweep=70, dec=.2, click=.25, drive=.4, lp=2200), 'x.......x.......', ms=8)
    c = s.part('bed', 'chain', db=-11, pan=.1, rev=.4, bands=[('hp', 500, 0, .7), ('lp', 6500, 0, .7)])
    c.hits(clap(dec=.09, lo=700, hi=3200), '....x.......x...', ms=9)
    c.hits(metal(f=540, dec=.16, dirt=.6), ['....o.......o...', '....o.......o..-'], ms=9, vel=.6)
    p = s.part('bed', 'pad', db=-16, bands=[('hp', 180, 0, .7), ('lp', 2000, 0, .7)], rev=.5, width=1.3)
    p.chords(warm, held(s, voicings(H, 'b2', 'b4', 4)), vel=.7, legato=1.02)
    air(s, 'bed', 'yard', -34, 200, 1500, 3, seed=21)
    crackle(s, 'bed', 'dust', -34, seed=23, density=9)

    # ---- lit: you are out of place ----
    b = s.part('lit', 'pulse', db=-5, bands=[('hp', 60, 0, .7), ('lp', 1500, 0, .7)], comp=(-18, 3))
    bassline(b, roundbass, s, ['r/.5! r/.5? r/.5 r/.5? r/.5! r/.5? f/.5 s/.5'], low='e1', legato=.7, ms=4)
    t = s.part('lit', 'tremolo', db=-12, pan=-.3, trem=(.25, .7), bands=[('hp', 400, 0, .7), ('lp', 4200, 0, .7)], rev=.4)
    t.chords(inst(string, bright=.6, damp=.3, pos=.12, ring=3, r=.3, drive=.2), held(s, voicings(H, 'e4', 'b5', 3, rootless=False)), vel=.6, strum=.02)
    h = s.part('lit', 'keys on a ring', db=-14, pan=.35, rev=.2, bands=[('hp', 2000, 0, .7)])
    h.hits(tamb(dec=.06), 'o.xoo.xoo.xoo.xo', ms=6)
    w = s.part('lit', 'pipe', db=-12, pan=-.1, rev=.3)
    w.hits(metal(f=410, dec=.25, dirt=.3), ['x.......-..x....', 'x.......-.....x.'], ms=4)
    d = s.part('lit', 'toms', db=-9, rev=.2)
    d.hits(tom(f=92, dec=.24), ['x..x....x..x..x.', 'x..x....x.x...x.'], ms=6)

    # ---- chase: over the wall ----
    kp = ['x.....x.x.....x.', 'x..x..x.x.....x.']
    kf = {15: 'x.....x.x.......', 7: 'x..x..x.x.x.x...'}
    o = s.part('chase', 'ostinato', db=-5.5, bands=[('hp', 70, 0, .7), ('peak', 650, 2, 1), ('lp', 3800, 0, .7)], duck=.55, sat=.3)
    bassline(o, sawbass, s, ['r/.25! r/.25? r/.25? o/.25 r/.25! r/.25? s/.25 f/.25 r/.25! r/.25? r/.25? o/.25 s/.25 f/.25 t/.25 f/.25'], low='e1', legato=.74, ms=2)
    y = s.part('chase', 'siren', db=-19, pan=.4, bands=[('hp', 350, 0, .7), ('lp', 2600, 0, .7)], delay=(.5, .75, .4, .4, 2200), rev=.4)
    y.play(inst(voice, shape='tri', cut=3600, a=.25, d=.3, s=.9, r=.5, glide=.6), 'e5/2 b5/2~ | b4/2~ r/2', log=False)
    z = s.part('chase', 'slide', db=-9, pan=-.25, bands=[('hp', 250, 0, .7), ('lp', 5000, 0, .7)], rev=.2, sat=.4)
    z.chords(inst(string, bright=.8, damp=.25, pos=.1, ring=1.2, r=.08, drive=.6), [(i * 4 + a, l, v) for i, v in enumerate(voicings(H, 'e3', 'b4', 3)) for a, l in ((0, .4), (1.5, .4), (2.5, .9))], vel=.8, strum=.012)
    d = s.part('chase', 'kit', db=-2.5, bands=[('peak', 380, -3, 1), ('peak', 3200, 1.5, 1)], rev=.1, comp=(-16, 3.5))
    d.hits(kick(f=50, sweep=160, dec=.18, click=.4, drive=.6), kp, fills=kf)
    d.hits(snare(f=184, tone=.5, dec=.14, bright=6500, snap=.55), ['....X..-....X..-', '....X..-.-..X.-o'], fills={7: '....X..-..x.X.xx', 15: '....X..xx.xxXxXX'})
    h = s.part('chase', 'top', db=-12, pan=.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.5), 'xoxoxoxoxoxoxoxo')
    h.hits(crash(dec=1.), 'x...............', only=[0, 8], vel=.8)
    s.sidechain('chase', s.pattern_beats(kp, fills=kf), .55, .18)
    r = s.part('chase', 'riser', db=-16, rev=.2)
    r.add(60, riser(s.sec * 4))
    return s

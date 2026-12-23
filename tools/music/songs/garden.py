"""THE GARDENS. A slow waltz among plants that glow: harp, kalimba, chords that open sideways.
June's theme in three, sliding between keys that should not touch."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'wow': 1.}, 'lit': {'wow': .8}, 'chase': {'drive': 1.3}}


def build():
    s = Song('garden', 86, 16, beats=3, key='Em')
    H = ['Em9', 'Em9', 'Gm9', 'Gm9', 'Ebmaj9#11', 'Ebmaj9#11', 'B7b9', 'B7b9', 'Cmaj7#11', 'Cmaj7#11', 'Abmaj7#11', 'Abmaj7#11', 'Em9', 'Gm9', 'F#m7b5', 'B7b9']
    s.harmony(H)
    s.room('bed', 'hall', secs=3.4, dark=1.1, pre=.03, lp=7500, hp=240)
    s.room('lit', 'hall', secs=2.8, dark=.9, pre=.03, lp=9500, hp=260)
    s.room('chase', 'plate', secs=1.3, dark=1., lp=8500)

    # ---- bed ----
    b = s.part('bed', 'bass', db=1, bands=[('lp', 1400, 0, .7)], comp=(-20, 2.5))
    bassline(b, inst(string, bright=.12, damp=.5, pos=.3, ring=2.4, r=.12, body=.9), s, ['r/2 f/1?', 'r/3', 'r/2 f/1?', 'r/1.5 f/1.5?'], low='e1', legato=.95)
    h = s.part('bed', 'harp', db=1, pan=-.2, bands=[('hp', 170, 0, .7), ('lp', 6000, 0, .7)], rev=.4, delay=(1.5, 1, .35, .25, 4000))
    vv = voicings(H, 'g3', 'g5', 5)
    arp(h, harp, s, [0, 1, 2, 3, None, 2], vv, step=.5, vel=.55, legato=2.2, only=[0, 2, 4, 6, 8, 10, 12, 14], accent=6, ms=9)
    arp(h, harp, s, [None, None, 4, None, 1, None], vv, step=.5, vel=.45, legato=2.2, only=[1, 3, 5, 7, 9, 11, 13, 15], accent=6, ms=9)
    p = s.part('bed', 'mist', db=-19, bands=[('hp', 200, 0, .7), ('lp', 2800, 0, .7)], rev=.5, width=1.3)
    p.chords(ooh, held(s, voicings(H, 'c3', 'b4', 4, rootless=True)), vel=.6, legato=1.05)
    d = s.part('bed', 'beat', db=-8, rev=.2)
    d.hits(kick(f=48, sweep=70, dec=.22, click=.05, drive=.2, lp=900), ['x...........', 'x.......-...'])
    d.hits(wood(f=520), ['....-..o....', '....-..o..-.'], vel=.6, pan=.3)
    d.hits(wood(f=770), ['..........-.', '.-..........'], vel=.6, pan=-.4)
    k = s.part('bed', 'crickets', db=-11, rev=.1)
    k.hits(shaker(dec=.012, rise=.004, f=8200), ['--..--......', '......--..--', '--..........', '........--..'], spread=.8, ms=8)
    air(s, 'bed', 'leaves', -30, 900, 6000, 4)

    # ---- lit ----
    m = s.part('lit', 'kalimba', db=1.5, role='mel', pan=.1, bands=[('hp', 280, 0, .7)], delay=(1, 1.5, .4, .3, 5000), rev=.3)
    tune = ('b4/1 e5/1 g5/1 | b5/1.5 a5/.5? g5/1 | f5/2 g5/1 | d5/2.5 r/.5 | g5/1 bb5/1 d6/1 | a5/2 g5/1 | f#5/1 a5/1 c6/1 | b5/2.5 r/.5 |'
            'e5/1 g5/1 b5/1 | f#5/2 e5/1 | g5/1 eb5/1 d5/1 | c5/2.5 r/.5 | b4/1 e5/1 g5/1 | bb5/1.5 a5/.5 f5/1 | e5/1 a5/1 c6/1 | b5/1 f#5/1 d#5/1')
    m.play(kalimba, tune, ms=8)
    f = s.part('lit', 'flute', db=-9, pan=-.15, bands=[('hp', 320, 0, .7), ('lp', 6500, 0, .7)], rev=.42, delay=(1.5, 1, .3, .2))
    fl = inst(voice, shape='hollow', cut=1700, env=.5, fa=.08, fs=.6, a=.06, d=.4, s=.9, r=.18, vib=16, vdelay=.3, glide=.07, noise=.018)
    f.play(fl, tune.split('|')[0] and 'g4/3 | b4/2 e5/1 | d5/3 | bb4/2 a4/1 | bb4/3~ | d5/2 eb5/1 | d#5/3 | c5/1.5 a4/1.5 | b4/3 | e5/2 g5/1 | eb5/3 | g5/1.5 ab5/1.5 | f#5/3~ | f5/3 | e5/2 c5/1 | d#5/2.5 r/.5', legato=1., ms=9)
    g = s.part('lit', 'glow', db=-15.5, duck=.4, bands=[('hp', 250, 0, .7), ('lp', 5500, 0, .7)], rev=.35, width=1.35)
    g.chords(warm, held(s, voicings(H, 'b2', 'c5', 4, rootless=True)), vel=.8, legato=1.03)
    c = s.part('lit', 'celesta', db=-4, pan=.35, bands=[('hp', 600, 0, .7)], delay=(.75, 1, .45, .4, 7000), rev=.35)
    arp(c, celesta, s, [None, None, None, 2, None, 3, None, None, 4, None, 3, None], voicings(H, 'b4', 'c6', 4, rootless=True), vel=.5)
    d = s.part('lit', 'kit', db=-7, rev=.2, bands=[('peak', 360, -2, 1)], comp=(-18, 2.5))
    kp = ['x.......o...', 'x.....o.....']
    d.hits(kick(f=50, sweep=110, dec=.18, click=.15, drive=.3, lp=3500), kp)
    d.hits(rim(), ['....x...x...', '....x...x.-.'], vel=.6, pan=.15)
    d.hits(snare(f=190, tone=.3, dec=.09, bright=5500, snap=.2), '....-...-...', fills={7: '....-...ooxo', 15: '....-.o.oxox'}, vel=.8)
    t = s.part('lit', 'hand drum', db=-7, pan=-.35, rev=.2, bands=[('hp', 150, 0, .7)])
    t.hits(conga(f=190), ['x..o..o..o..', 'x..o..o.o.x.'], vel=.8, ms=7)
    h2 = s.part('lit', 'shaker', db=-7, pan=.4)
    h2.hits(shaker(dec=.04), 'x-ox-ox-ox-o', vel=.9)
    h2.hits(hat(dec=.03, metal=.7), '....o...o...', pan=-.7)
    s.sidechain('lit', s.pattern_beats(kp), .4, .3)

    # ---- chase ----
    o = s.part('chase', 'ostinato', db=-5, duck=.7, bands=[('hp', 80, 0, .7), ('peak', 750, 2, 1), ('lp', 4800, 0, .7)], sat=.2)
    bassline(o, sawbass, s, ['r/.25! r/.25? o/.25 r/.25 f/.25 r/.25 r/.25! r/.25? s/.25 r/.25 f/.25 o/.25', 'r/.25! r/.25? o/.25 r/.25 f/.25 r/.25 t/.25! r/.25? f/.25 r/.25 s/.25 f/.25'], low='g1', legato=.72, ms=2)
    st = s.part('chase', 'pizzicato', db=-3, pan=-.25, bands=[('hp', 300, 0, .7), ('lp', 7000, 0, .7)], rev=.3, delay=(.5, .75, .3, .2))
    arp(st, muted, s, [0, 2, 1, 2, 3, 2], voicings(H, 'g4', 'g5', 4, rootless=True), vel=.75, accent=6)
    bw = s.part('chase', 'strings', db=-11, pan=.2, duck=.3, bands=[('hp', 330, 0, .7), ('lp', 6500, 0, .7)], rev=.3)
    bow = inst(voice, shape='bow', uni=5, det=12, cut=3400, env=.6, fd=.1, a=.01, d=.12, s=.4, r=.08)
    bw.chords(bow, [(i * 3 + q, .3, c) for i, c in enumerate(voicings(H, 'c4', 'b5', 3, rootless=True)) for q in ((0, 1.5) if i % 2 == 0 else (0, 1, 2, 2.5))], vel=.8)
    d = s.part('chase', 'kit', db=-3.5, bands=[('peak', 380, -3, 1), ('peak', 3500, 1.5, 1)], rev=.1, comp=(-16, 3.5))
    ck = ['x.....x.....', 'x.....x.x...']
    cf = {15: 'x.....x.....'}
    d.hits(kick(f=52, sweep=170, dec=.16, click=.4, drive=.6), ck, fills=cf)
    d.hits(snare(f=205, tone=.5, dec=.11, bright=7500, snap=.6), ['...-X..-..X.', '...-X..-..X-'], fills={7: '....X.x.xoxX', 15: '....XoxoxxXX'})
    h = s.part('chase', 'top', db=-10, pan=.15, bands=[('hp', 3000, 0, .7)])
    h.hits(hat(dec=.025, metal=.55), 'xoxoxoxoxoxo')
    h.hits(hat(dec=.1, metal=.55), '..x...x...x.', vel=.8)
    h.hits(crash(dec=1.), 'x...........', only=[0, 8], vel=.7)
    s.sidechain('chase', s.pattern_beats(ck, fills=cf), .6, .22)
    z = s.part('chase', 'riser', db=-15, rev=.2)
    z.add(21, riser(s.sec * 3))
    z.add(45, riser(s.sec * 3))
    return s

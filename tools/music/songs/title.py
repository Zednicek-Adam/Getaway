"""TITLE. Four bars of dark city, June's theme on a music box, a chorus that opens the window, then all of it."""
from ._kit import *  # noqa: F401,F403

BUS = {'main': {'wow': .7, 'drive': 1.3}}
THEME = ('b4/1 e5/1 g5/.5 b5/1.5 | a5/.5 g5/1 f#5/.5? g5/2 | e5/1.5 g5/.5 c6/1 b5/1 | g5/1 e5/3 | a5/1.5 c6/.5 a5/1 e5/1 | a5/1 g5/1 c6/2~ | ')


def build():
    s = Song('title', 96, 28, key='Em')
    H = ['Em9', 'Em9', 'Cmaj7', 'Cmaj7', 'Em', 'Em', 'Cmaj7', 'Cmaj7', 'Am7', 'Am7', 'B7', 'B7',
         'G', 'D/F#', 'Em7', 'Cmaj7', 'G/B', 'Am7', 'Am7', 'B7', 'Em', 'Em', 'Cmaj7', 'Cmaj7', 'Am7', 'Am7', 'B7sus4', 'B7']
    s.harmony(H)
    s.room('main', 'hall', secs=3., dark=1., pre=.03, lp=8500, hp=240)
    M = 'main'
    # the city breathing
    air(s, M, 'night', -35, 300, 3500, 3)
    p = s.part(M, 'pad', db=-13, duck=.6, bands=[('hp', 210, 0, .7), ('lp', 5000, 0, .7)], rev=.4, width=1.35)
    vv = voicings(H, 'e3', 'e5', 4)
    p.chords(warm, held(s, vv[:12]), vel=.75, legato=1.03)
    p.chords(glow, [(48 + i * 4, 4, v) for i, v in enumerate(vv[12:])], vel=.8, legato=1.02)
    o = s.part(M, 'ooh', db=-17, bands=[('hp', 260, 0, .7), ('lp', 5000, 0, .7)], rev=.5, width=1.2)
    o.chords(ooh, held(s, voicings(H, 'b3', 'g5', 3)), vel=.7, legato=1.03)

    x = s.part(M, 'music box', db=-1, role='mel', pan=-.05, bands=[('hp', 380, 0, .7)], delay=(1.5, 1, .42, .32, 5000), rev=.4)
    x.play(musicbox, 'r/2 b5/.5? e6/.5? g6/1? | r/4 | r/2 b5/.5? e6/.5? g6/.5? b6/.5? | r/2.5 g6/.5? f#6/.5? g6/.5?', ms=9)
    x.play(musicbox, THEME + 'd#6/2! c6/.5 b5/1.5 | a5/1 f#5/2.5 r/.5', bar=4, ms=9)
    e = s.part(M, 'second box', db=-9, pan=.35, bands=[('hp', 380, 0, .7)], delay=(1, 1.5, .4, .4, 5000), rev=.4)
    e.play(kalimba, 'r/2 g4/.5? b4/.5? e5/1? | r/3 b4/1? | r/2 g4/.5? c5/.5? e5/1? | r/2 c5/.5? b4/.5? g4/1? | r/2 a4/.5? c5/.5? e5/1? | r/3 a4/1? | r/2 a4/.5? b4/.5? d#5/1? | r/2 d#5/.5? c5/.5? b4/1?', bar=4, vel=1.)
    k = s.part(M, 'keys', db=-9, pan=.15, trem=(.5, .4), bands=[('hp', 180, 0, .7), ('lp', 5000, 0, .7), ('peak', 420, -2, 1)], rev=.3)
    k.chords(inst(epiano, bright=.6), [(16 + i * 4, 3.4, v) for i, v in enumerate(voicings(H[4:20], 'c3', 'c5', 4))], vel=.6, strum=.015)

    b = s.part(M, 'bass', db=-1, duck=.7, bands=[('peak', 300, -2, 1), ('lp', 2600, 0, .7)], comp=(-18, 3))
    b.play(subbass, 'e1/7 r/1 | c2/7 r/1 | e2/3.5 r/.5 | e2/2.5 r/.5 b1/1 | c2/3.5 r/.5 | c2/2.5 r/.5 g1/1 | a1/3.5 r/.5 | a1/2.5 r/.5 e2/1 | b1/3.5 r/.5 | b1/2 a1/1 f#1/1', vel=.7)
    full = Song.__new__(Song)
    full.__dict__.update(s.__dict__)
    full.harm = [h for h in s.harm if h[0] >= 48]
    bassline(b, sawbass, full, ['r/.75! r/.25? r/.5 r/.5? r/.5 o/.5? r/.5 f/.5?', 'r/.75! r/.25? r/.5 r/.5? r/.5 r/.5? f/.5 a/.5'], low='e1', legato=.85, ms=3)

    m = s.part(M, 'lead', db=-1.5, role='mel', bands=[('hp', 260, 0, .7), ('peak', 2500, 1, 1), ('lp', 9000, 0, .7)], delay=(1, .75, .38, .26, 3600), rev=.28, comp=(-20, 2.5), sat=.15)
    m.play(lead, 'd5/.5 g5/.5 b5/1.5 a5/.5 g5/1 | a5/1.5 f#5/.5 d5/2 | e5/.5 g5/.5 b5/1.5 d6/.5 b5/1 | c6/1.5 b5/.5 g5/2 | d6/1.5 c6/.5 b5/1 g5/1 | c6/1.5 b5/.5 a5/1 e5/1 | a5/1 b5/.5 c6/1.5 e6/1~ | d#6/3 r/1', bar=12, legato=.96)
    m.play(lead, THEME + 'e6/2! d6/.5? b5/1.5 | d#6/1.5 b5/.5 f#5/1.5 r/.5', bar=20, legato=.96, vel=1.05)
    m2 = s.part(M, 'brass', db=-8, pan=-.2, bands=[('hp', 180, 0, .7), ('lp', 5000, 0, .7)], rev=.3)
    m2.play(brass, THEME + 'e6/2! d6/.5? b5/1.5 | d#6/1.5 b5/.5 f#5/1.5 r/.5', bar=20, up=-12, legato=.96, log=False)
    c = s.part(M, 'chip', db=-14, pan=.35, bands=[('hp', 800, 0, .7)], delay=(.75, .5, .4, .4), rev=.15)
    c.play(chip, 'r/2 e6/.25 g6/.25 b6/.5 r/1 | r/4 | r/2 c6/.25 e6/.25 g6/.5 r/1 | r/3 b6/.25 g6/.25 e6/.5 | r/2 a5/.25 c6/.25 e6/.5 r/1 | r/4 | r/2.5 b5/.25 e6/.25 f#6/.25 a6/.25 r/.5 | r/2 b6/.25 a6/.25 f#6/.25 d#6/.25 b5/1', bar=20)
    a = s.part(M, 'arp', db=-4, pan=-.3, duck=.5, bands=[('hp', 380, 0, .7)], delay=(.75, 1, .42, .4, 4500), rev=.18)
    arp(a, pluck, s, [0, 2, 1, 3, 2, 4, 3, 1], voicings(H, 'b3', 'b4', 4), vel=.6, only=[14, 15, 16, 17, 18] + list(range(20, 27)))

    d = s.part(M, 'kit', db=-3.5, bands=[('peak', 360, -2, 1)], rev=.1, comp=(-18, 3))
    kp = 'x.....x...x.....'
    on, kf = range(12, 28), {11: '............x.x.', 19: 'x.....x...x.x...', 27: 'x.....x.........'}
    d.hits(kick(f=49, sweep=160, dec=.2, click=.3, drive=.5, lp=6000), [kp, 'x.....x.x.x.....'], only=on, fills=kf)
    sn = s.part(M, 'snare', db=-4.5, rev=.12, rev2=.4, bands=[('hp', 130, 0, .7)])
    sn.hits(snare(f=180, tone=.55, dec=.16, bright=7500, snap=.5), '....X.......X...', only=range(12, 27), fills={19: '....X.......X.xx', 27: '....X...........'})
    t = s.part(M, 'toms', db=-9, rev2=.4)
    for f, pan, pats in ((165, -.5, {19: '........x.......', 11: '........x.......'}), (120, 0, {19: '..........xx....', 11: '..........x.....'}), (88, .5, {19: '.............x..', 11: '...........x.x.x'})):
        t.hits(tom(f=f, dec=.26), '.', only=[], fills=pats, pan=pan)
    h = s.part(M, 'hats', db=-10, pan=.2)
    h.hits(hat(dec=.028, metal=.55), ['x-o-x-o-x-o-x-oo'], only=range(12, 27))
    h.hits(hat(dec=.16, metal=.55), ['..............x.', '......x.........'], only=range(12, 27))
    h.hits(shaker(dec=.05), 'o-..o-..o-..o-..', only=range(6, 12), pan=-.5)
    h.hits(crash(dec=1.8), 'x...............', only=[12, 20], vel=.9)
    s.sidechain(M, s.pattern_beats([kp], only=on), .5, .28)
    z = s.part(M, 'riser', db=-16, rev=.3)
    z.add(40, riser(s.sec * 8))
    z.add(76, riser(s.sec * 4))
    return s

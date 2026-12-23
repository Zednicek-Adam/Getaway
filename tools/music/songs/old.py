"""OLD TOWN. Amber lanterns in the drizzle: dusty swing, upright bass, a muted horn and a music box.
June's theme in D minor, nearly undisguised: this is where the story starts."""
from ._kit import *  # noqa: F401,F403

BUS = {'bed': {'wow': 1.6, 'drive': 1.3}, 'lit': {'wow': 1.1, 'drive': 1.2}, 'chase': {'drive': 1.4}}


def build():
    s = Song('old', 92, 16, swing=(.5, .59), key='Dm')
    H = ['Dm9', 'Dm9', 'Bbmaj7', 'Bbmaj7', 'Gm9', 'Gm9', 'A7b9', 'A7b9', 'Dm9', 'Dm9', 'Bbmaj7', 'Bbmaj7', 'Em7b5', 'Em7b5', 'A7b9', 'A7b9',
         'Fmaj7', 'Fmaj7', 'Bbmaj7', 'Bbmaj7', 'Gm9', 'Gm9', 'A7', 'A7', 'Dm9', 'Dm9', 'Gm9', 'Gm9', 'Em7b5', 'A7b9', 'Dm9', 'Dm9']
    s.harmony(H, 2)
    s.room('bed', 'plate', secs=1.5, dark=1.4, pre=.02, lp=6000)
    s.room('lit', 'plate', secs=1.9, dark=1.2, pre=.03, lp=7500)
    s.room('chase', 'plate', secs=1., dark=1.2, lp=7000)

    # ---- bed ----
    b = s.part('bed', 'bass', db=-2, bands=[('lp', 2600, 0, .7), ('peak', 95, 2, .8), ('peak', 300, -2, 1)], rev=.02, comp=(-20, 3))
    b.play(upright, 'd2/1.5 a2/.5? d2/1 r/.5 a1/.5 | bb1/1.5 f2/.5? bb1/1 r/.5 bb1/.5? | g1/1.5 d2/.5? g1/.75 g1/.25? bb1/1 | a1/1.5 e2/.5? a1/1 c#2/.5 e2/.5 |'
           'd2/1.5 a2/.5? d2/1 r/.5 c2/.5 | bb1/1.5 f2/.5? bb1/1 d2/1 | e2/1.5 bb1/.5? e2/1 g2/1 | a1/1.5 a1/.5? g2/.5 e2/.5 c#2/.5 a1/.5 |'
           'f2/1.5 c2/.5? f1/1 r/.5 a1/.5 | bb1/1.5 f2/.5? bb1/1 d2/.5 bb1/.5 | g1/1.5 d2/.5? g1/1 bb1/1 | a1/1.5 e2/.5? a1/1 b1/.5 c#2/.5 |'
           'd2/1.5 a2/.5? d2/1 f2/1 | g1/1.5 d2/.5? g1/1 r/.5 g1/.5 | e2/1 e2/.5? bb1/.5 a1/1 c#2/1 | d2/2 r/.5 a1/.5 c2/.5 c#2/.5', legato=.92)
    k = s.part('bed', 'keys', db=-9, pan=-.15, trem=(1 / 1.5, .35), bands=[('hp', 180, 0, .7), ('lp', 3000, 0, .7), ('peak', 420, -2, 1)], rev=.22, sat=.2)
    v = voicings(H[::2][:14] + ['Em7b5', 'Dm9'], 'f3', 'd5', 4, rootless=True)
    k.chords(inst(epiano, bright=.55), [(i * 4 + .0, 2.4, c) for i, c in enumerate(v) if i != 14] + [(i * 4 + 2.5, .9, c) for i, c in enumerate(v) if i % 2 and i != 14], vel=.6, strum=.012)
    k.chords(inst(epiano, bright=.55), [(56, 1.6, v[14]), (58, 1.6, voicings(['A7b9'], 'f3', 'd5', 4, rootless=True)[0])], vel=.6, strum=.012)
    p = s.part('bed', 'lamp', db=-19, pan=.4, delay=(.75, 1.5, .5, .7, 2600), rev=.5, bands=[('hp', 400, 0, .7)])
    p.play(musicbox, 'r/28 a5/.5? d6/.5? f6/3? | r/28 a5/.5? c#6/.5? e6/3?', ms=8)
    d = s.part('bed', 'brush', db=-11, bands=[('hp', 260, 0, .7), ('lp', 7800, 0, .7)], rev=.12)
    d.hits(shaker(dec=.07, rise=.03, f=4200), 'o.-.x.-.o.-.x.--', fills={7: 'o.-.x.-.o-o-x-xo', 15: 'o.-.x.-.oo-ox-xx'}, pan=.2, ms=6)
    d.hits(rim(dec=.012), ['....o.......o...', '....o.......o..-'], pan=-.25, vel=.7)
    kk = s.part('bed', 'kick', db=-9, bands=[('lp', 1500, 0, .7)])
    kk.hits(kick(f=52, sweep=90, dec=.18, click=.1, drive=.2, lp=1200), ['x.......o.......', 'x.......o..-....'], vel=.8)
    crackle(s, 'bed', 'dust', -36)
    air(s, 'bed', 'drizzle', -45, 1500, 7000, 3)

    # ---- lit ----
    m = s.part('lit', 'horn', db=-5.5, pan=.12, role='mel', bands=[('hp', 260, 0, .7), ('peak', 1500, -1.5, 1), ('lp', 7000, 0, .7)], delay=(.75, 1, .32, .22, 2200), rev=.26, comp=(-20, 2.5))
    m.play(mute, 'r/1 a4/.5 d5/.5 f5/.5 a5/1.5 | r/.5 g5/.5 f5/.5 e5/.5? f5/2 | d5/1.5 f5/.5 bb5/.5 a5/.5 f5/1 | e5/2.5 r/.5 c#5/.5 e5/.5 |'
           'f5/1.5 e5/.5? d5/1 a4/1 | d5/1.5 c5/.5 bb4/1 a4/1 | g4/1 bb4/.5 d5/.5 g5/1 bb5/1 | a5/1.5 g5/.5 e5/.5 c#5/.5 r/1', legato=.95)
    m.play(mute, 'r/2.5 d5/.5? g5/.5 bb5/.5 | bb5/1 a5/.5 g5/.5 e5/1 c#5/1 | d5/3 r/1', bar=13, legato=.95, vel=.85)
    x = s.part('lit', 'musicbox', db=-9.5, pan=-.3, role='mel', bands=[('hp', 420, 0, .7)], delay=(.75, 1.5, .4, .3, 4000), rev=.35)
    x.play(musicbox, 'c5/1 f5/1 a5/.5 c6/1.5 | bb5/1 a5/.5 g5/.5 a5/2 | g5/1 bb5/.5 d6/.5 f6/1 d6/1 | c#6/2 e6/.5 c#6/.5 a5/1 | f5/1 a5/.5 d6/.5 a5/2', bar=8)
    x.play(musicbox, 'r/2 a5/.5? d6/.5? f6/1? | r/3 d6/.5? f6/.5? | r/2 f6/.5? d6/.5? bb5/1? | r/2 e6/.5? c#6/.5? a5/1?', bar=0, vel=.7)
    g = s.part('lit', 'pad', db=-15, bands=[('hp', 240, 0, .7), ('lp', 3200, 0, .7)], rev=.3, width=1.3, duck=.5)
    g.chords(warm, [(i * 2, 2, c) for i, c in enumerate(voicings(H, 'd3', 'c5', 4, rootless=True))], vel=.7, legato=1.02)
    gt = s.part('lit', 'guitar', db=-8, pan=.45, bands=[('hp', 260, 0, .7), ('lp', 4200, 0, .7)], rev=.18)
    vv = voicings(H, 'a3', 'f5', 3, rootless=True)
    gt.chords(inst(string, bright=.35, damp=.5, pos=.2, ring=.5, r=.05), [(i * 2 + o, .3, c) for i, c in enumerate(vv) for o in (1,)] + [(i * 2 + 1.75, .2, c) for i, c in enumerate(vv) if i % 4 == 3], vel=.6, strum=.009)
    dr = s.part('lit', 'kit', db=-6.5, bands=[('peak', 350, -2, 1), ('hs', 8000, -2)], rev=.1, comp=(-18, 3))
    kp = ['x.....x.x..o....', 'x.....x...x.....', 'x.....x.x..o....', 'x..o..x...x...o.']
    kf = {7: 'x.....x.x.x.....', 15: 'x..x..x.........'}
    dr.hits(kick(f=54, sweep=120, dec=.17, click=.22, drive=.4, lp=4500), kp, fills=kf, vel=.95)
    dr.hits(snare(f=175, tone=.55, dec=.11, bright=4200, snap=.35), ['....x.......x...', '....x..-....x..-'], fills={7: '....x..-....x.xo', 15: '....x..-..o-xoxX'}, vel=.85, pan=.05)
    ht = s.part('lit', 'hats', db=-11, pan=-.2, bands=[('lp', 9500, 0, .7)], rev=.05)
    ht.hits(hat(dec=.03, metal=.35), ['x-o-x-o-x-o-x-oo', 'x-o-x-o-x-o-xoo-'], fills={7: 'x-o-x-o-x-oo....'})
    ht.hits(hat(dec=.16, metal=.35), ['..............o.', '................'], fills={7: '............x...'})
    s.sidechain('lit', s.pattern_beats(kp, fills=kf), .45, .22)

    # ---- chase ----
    o = s.part('chase', 'ostinato', db=-6, bands=[('hp', 75, 0, .7), ('peak', 700, 2, 1), ('lp', 4200, 0, .7)], duck=.7, sat=.25, rev=.04)
    roots = {'D': 'd2', 'B': 'bb1', 'G': 'g1', 'A': 'a1', 'E': 'e2', 'F': 'f2'}
    fifth = {'D': 'a2', 'B': 'f2', 'G': 'd2', 'A': 'e2', 'E': 'bb2', 'F': 'c3'}
    for i, c in enumerate(H):
        r_, f_ = roots[c[0]], fifth[c[0]]
        o.play(sawbass, f'{r_}/.25! {r_}? {r_}/.5 {r_[:-1]}{int(r_[-1]) + 1}/.25 {f_}/.25 {r_}/.5' if i % 2 else f'{r_}/.5! {r_}/.25? {r_}/.25 {f_}/.5 {r_}/.25? {r_}/.25', bar=i / 2, legato=.75, ms=3)
    st = s.part('chase', 'strings', db=-13, pan=-.25, bands=[('hp', 350, 0, .7), ('lp', 5200, 0, .7)], rev=.25, duck=.4, delay=(.5, .75, .25, .2))
    stab = inst(voice, shape='bow', uni=4, det=10, cut=3200, env=.8, fd=.12, a=.006, d=.12, s=.35, r=.09)
    top = voicings(H, 'd4', 'a5', 3, rootless=True)
    st.chords(stab, [(i * 2 + o_, .22, c) for i, c in enumerate(top) for o_ in ((.75, 1.5) if i % 2 == 0 else (0, .75, 1.25))], vel=.75)
    al = s.part('chase', 'alarm', db=-19, pan=.4, bands=[('hp', 500, 0, .7), ('lp', 3400, 0, .7)], delay=(.75, .5, .45, .4), rev=.2)
    al.play(chip, 'a5/.25 r/.75 a5/.25 r/.25 g5/.25 r/2.25 ' * 1 + '| r/4 | bb5/.25 r/.75 bb5/.25 r/.25 a5/.25 r/2.25 | r/4', reps=4)
    d = s.part('chase', 'kit', db=-4, bands=[('peak', 380, -3, 1), ('peak', 3200, 1.5, 1)], rev=.09, comp=(-16, 3.5))
    ck = ['x..x..x.x..x....', 'x..x..x...xx..x.']
    cf = {7: 'x..x..x.x.x.x...', 15: 'x..x..x.........'}
    d.hits(kick(f=52, sweep=170, dec=.2, click=.4, drive=.6), ck, fills=cf)
    d.hits(snare(f=195, tone=.55, dec=.13, bright=7000, snap=.6), ['....X..-.-..X...', '....X..-.-..X.-o'], fills={7: '....X..-.x-xX-xx', 15: '....X.xxoxoxXxXX'})
    h = s.part('chase', 'top', db=-13, bands=[('hp', 3000, 0, .7)], pan=.15)
    h.hits(hat(dec=.028, metal=.55), 'xoxoxoxoxoxoxoxo')
    h.hits(tamb(), '..x...x...x...x.', vel=.7, pan=-.3)
    h.hits(crash(dec=.9), 'x...............', only=[0, 8], vel=.8)
    s.sidechain('chase', s.pattern_beats(ck, fills=cf), .7, .2)
    z = s.part('chase', 'riser', db=-15, rev=.2)
    z.add(28, riser(s.sec * 4))
    z.add(60, riser(s.sec * 4))
    return s

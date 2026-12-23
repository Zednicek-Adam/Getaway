"""DAWN. The same tune with the third raised: E major, nylon strings, morning. Everything resolves."""
from ._kit import *  # noqa: F401,F403

BUS = {'main': {'wow': .5, 'drive': 1.15}}


def build():
    s = Song('dawn', 80, 24, key='E')
    H = ['Eadd9', 'Eadd9', 'Amaj7', 'Amaj7', 'E', 'E', 'C#m7', 'C#m7', 'Amaj7', 'Amaj7', 'B7', 'B7', 'Amaj7', 'B', 'G#m7', 'C#m7', 'F#m7', 'Amaj7', 'B7sus4', 'B7', 'Amaj7', 'B7', 'Eadd9', 'Eadd9']
    s.harmony(H)
    M = 'main'
    s.room(M, 'hall', secs=2.4, dark=1., pre=.03, lp=8500, hp=230)
    g = s.part(M, 'guitar', db=-1, pan=-.2, bands=[('hp', 90, 0, .7), ('peak', 250, -2, 1), ('lp', 9000, 0, .7)], rev=.22)
    vv = voicings(H, 'g#3', 'g#4', 3)
    from synth import chord
    for i, v in enumerate(vv):
        r_ = 40 + (chord(H[i])[1] - 40) % 12
        fifth = r_ + 7
        pat = [(0, 2, [r_], .85, False), (.5, 1.5, [v[0]], .6, False), (1, 1.5, [v[1]], .65, False), (1.5, 1.5, [v[2]], .6, False), (2, 2, [fifth], .7, False), (2.5, 1.5, [v[1]], .55, False), (3, 1, [v[2]], .65, False), (3.5, .5, [v[1] if i % 2 else v[0]], .5, False)]
        g.play(nylon, (pat, 4), bar=i, ms=8)
    m = s.part(M, 'voice', db=-3, role='mel', pan=.05, bands=[('hp', 280, 0, .7), ('lp', 8000, 0, .7)], delay=(1, 1.5, .3, .2, 4000), rev=.34, comp=(-20, 2.5))
    A = 'b4/1 e5/1 g#5/.5 b5/1.5 | a5/.5 g#5/1 f#5/.5? g#5/2 | e5/1.5 g#5/.5 c#6/1 b5/1 | g#5/1 e5/3 | a5/1.5 c#6/.5 a5/1 e5/1 | a5/1 g#5/1 c#6/2~ | d#6/2! c#6/.5 b5/1.5 | a5/1 f#5/2.5 r/.5 |'
    B = 'c#6/1.5 b5/.5 a5/1 e5/1 | b5/1.5 a5/.5 f#5/2 | b5/1 d#6/1.5 b5/.5 g#5/1 | e5/1 g#5/1 b5/2 | a5/1.5 g#5/.5 f#5/1 c#5/1 | e5/1 a5/1 c#6/1 e6/1 | e6/1.5 c#6/.5? b5/2~ | d#6/2 b5/1 f#5/1 | c#6/1 e6/2! c#6/1 | b5/1.5 a5/.5 f#5/1 d#5/1~ | e5/4 | r/4'
    m.play(whistle, A, bar=4, legato=.97, ms=9)
    sun = inst(voice, shape='tri', uni=2, det=5, spread=.3, cut=4800, a=.03, d=.3, s=.88, r=.2, vib=16, vdelay=.26, glide=.06, noise=.008)
    m.play(sun, B, bar=12, legato=.97, ms=7, vel=.95)
    x = s.part(M, 'glock', db=-9, pan=.3, bands=[('hp', 500, 0, .7)], delay=(1.5, 1, .35, .3, 6000), rev=.35)
    x.play(celesta, 'r/2 b5/.5? e6/.5? g#6/1? | r/4 | r/2 c#6/.5? e6/.5? g#6/1? | r/3 e6/.5? c#6/.5?', ms=9)
    x.play(celesta, 'r/3 b5/.5? g#5/.5? | r/4 | r/2 e6/.5? c#6/.5? g#5/1? | r/4 | r/2 e6/.5? c#6/.5? a5/1? | r/4 | r/3 a5/.5? b5/.5? | r/2 d#6/.5? b5/.5? f#5/1?', bar=4)
    x.play(celesta, 'r/2 b5/.5 e6/.5 g#6/.5 b6/1.5 | r/1 g#6/1? e6/2?', bar=22)
    p = s.part(M, 'strings', db=-12, duck=.3, bands=[('hp', 230, 0, .7), ('lp', 6000, 0, .7), ('peak', 900, -1, 1)], rev=.4, width=1.35)
    st = inst(voice, shape='bow', uni=6, det=13, spread=.95, cut=2000, env=.5, fa=.5, fs=.8, a=.4, d=1, s=.9, r=.8, vib=9)
    p.chords(warm, held(s, voicings(H, 'e3', 'e5', 4))[:12], vel=.7, legato=1.03)
    p.chords(st, held(s, voicings(H, 'e3', 'g#5', 4))[12:], vel=.7, legato=1.03)
    k = s.part(M, 'keys', db=-8, pan=.25, trem=(.5, .4), bands=[('hp', 200, 0, .7), ('lp', 5000, 0, .7)], rev=.25)
    k.chords(inst(epiano, bright=.6), [(i * 4 + o, l, v) for i, v in enumerate(voicings(H, 'b2', 'b4', 4)) if i >= 8 for o, l in ((0, 2.2), (2.5, 1.2))], vel=.55, strum=.014)
    b = s.part(M, 'bass', db=-3, bands=[('lp', 1600, 0, .7)], comp=(-20, 2.5))
    late = Song.__new__(Song)
    late.__dict__.update(s.__dict__)
    late.harm = s.harm[8:]
    bassline(b, upright, late, ['r/1.5 -/.5 f/1.5 -/.5', 'r/1.5 r/.5? f/1 a/1?'], low='e1', legato=.95)
    d = s.part(M, 'kit', db=-6, rev=.16, comp=(-18, 2.5), bands=[('peak', 360, -2, 1)])
    kp = 'x.......x.x.....'
    d.hits(kick(f=52, sweep=110, dec=.17, click=.15, drive=.3, lp=3500), kp, only=range(12, 22), fills={22: 'x...............'})
    d.hits(snare(f=185, tone=.35, dec=.1, bright=6000, snap=.25), '....x.......x...', only=range(12, 22), fills={11: '........--ooooxx', 19: '....x..-....xoxo'}, vel=.85)
    d.hits(rim(), '....o.......o...', only=range(8, 11), vel=.8)
    h = s.part(M, 'top', db=-10, pan=-.25)
    h.hits(shaker(dec=.05), 'x-o-x-o-x-o-x-oo', only=range(8, 22), ms=6)
    h.hits(tamb(), '....o.......o...', only=range(12, 22), pan=.5, vel=.7)
    h.hits(crash(dec=1.8), 'o...............', only=[12, 20, 22], vel=.7)
    s.sidechain(M, s.pattern_beats(kp, only=range(12, 22)), .3, .3)
    air(s, M, 'morning', -38, 1500, 8000, 3)
    return s

"""One-shots. The three `lit` stings open with June's first four notes in major; the game shifts them by a few
semitones to the key of the region that is playing, so a block switching on is always in tune with the music."""
from ._kit import *  # noqa: F401,F403
from synth import db, reverb, saturate, eq

# written key of each sting (pitch class) goes to src/audio/keys.js


def make(secs, fill, wet=.35, kind='hall', rt=2.6):
    s = Song('sting', 120, 1, beats=int(np.ceil(secs * 2)))
    p = {}

    def part(name, gain=0., pan=0., rev=1.):
        p[name] = (s.part('main', name, db=gain), pan, rev)
        return p[name][0]
    fill(s, part)
    dry, send = (np.zeros((2, s.L), 'f4') for _ in range(2))
    for q, pan, rev in p.values():
        x = q.buf * q.gain * np.array([[min(1, 1 - pan)], [min(1, 1 + pan)]], 'f4')
        dry += x
        send += x * rev
    n = s.L
    pad = lambda y: np.concatenate([y, np.zeros((2, n + n % 2), 'f4')], 1)
    out = pad(dry) + wet * reverb(pad(send), kind, secs=rt, dark=.8, lp=10000, hp=250)
    out = eq(saturate(out / (np.abs(out).max() + 1e-9) * .9, 1.2), [('hp', 35, 0, .7)])[:, :n]
    k = int(.8 * SR)
    out[:, -k:] *= np.linspace(1, 0, k) ** 1.5
    return out.astype('f4')


def lit(root, run, top, colour):
    """root: midi of the home note near c4. A run up, an arrival, light everywhere."""
    def fill(s, part):
        beat = .5
        g, c, w = part('glass', 0, -.1), part('chip', -13, .3), part('pluck', -7, -.3)
        for i, st in enumerate(run):
            t = i * .22
            v = .6 + .4 * i / len(run)
            g.play(glass, ([(0, .5, [root + 12 + st], v, False)], 1), bar=t / s.beats, ms=2)
            c.play(chip, ([(0, .2, [root + 24 + st], v, False)], 1), bar=t / s.beats, ms=2)
            w.play(pluck, ([(0, .3, [root + st], v, False)], 1), bar=t / s.beats, ms=2)
        at = len(run) * .22 + .05
        hall, keys, sw = part('choir', -12), part('keys', -5, .1), part('swell', -14)
        chord_ = [root - 12, root - 5, root + 4, root + 7, root + 14]
        hall.chords(glow, [(at - .25, 2.6, chord_)], vel=.9)
        hall.chords(ooh, [(at, 2.8, [root + 4, root + 7, root + 12])], vel=.8)
        keys.chords(inst(epiano, bright=.8), [(at, 2.5, chord_)], vel=.8, strum=.02)
        for j, st in enumerate(top):
            g.play(colour, ([(0, 1.5, [root + 12 + st], .95 - .12 * j, False)], 1), bar=(at + j * .33) / s.beats, ms=3)
        low = part('bass', -2, 0, .1)
        low.play(subbass, ([(0, 2.2, [root - 24 if root - 24 >= 32 else root - 12], .9, False)], 1), bar=at / s.beats, ms=0)
        low.add(at, kick(f=50, sweep=120, dec=.3, click=.1, drive=.3, lp=2500)(.9, np.random.default_rng(1)))
        sw.add(0, riser(at * beat, 800, 11000), .9)
        sw.add(at, crash(dec=1.6)(.6, np.random.default_rng(2)), .8)
    return fill


def job(s, part):
    b, st, d = part('bass', 0, 0, .1), part('stab', -4, 0), part('drum', -1, 0, .3)
    b.play(sawbass, 'e2/.5! e2/.25 g2/.25 a2/.5 b2/.5! e2/1.5!', ms=0)
    st.play(brass, 'e4+b4/.4! r/.6 | e4+a4/.4 r/.1 f#4+b4/.4! | r/.1 b4+e5/1.6!', ms=0)
    c = part('chip', -12, .3)
    c.play(chip, 'r/2 b5/.17 e6/.17 b6/.5', ms=0)
    r = np.random.default_rng(1)
    for t, h in ((0, kick(f=52, click=.4)), (1, snare()), (1.5, kick(f=52, click=.4)), (2, kick(f=52, click=.4)), (2, crash(dec=1.))):
        d.add(t, h(.9, r), .8)


def region(s, part):
    p, m, d = part('pad', -10), part('lead', -3), part('drum', -4, 0, .5)
    p.chords(glow, [(0, 3, [40, 52, 59, 67, 71]), (3, 3, [48, 55, 64, 67, 74]), (6, 4, [43, 50, 59, 67, 74, 78])], vel=.9, legato=1.05)
    m.play(brass, 'b4/.67 e5/.67 g5/.66 b5/2 | a5/.67 g5/.67 f#5/.66 g5/3', ms=0)
    m.play(glass, 'b5/.67 e6/.67 g6/.66 b6/2 | a6/.67 g6/.67 f#6/.66 g6/3', ms=0, vel=.6)
    b = part('bass', -1, 0, .1)
    b.play(subbass, 'e2/2.9 c2/2.9 g1/3.5', ms=0)
    r = np.random.default_rng(3)
    for t in (0, 3, 6):
        d.add(t, tom(f=66, dec=.4, noise=.05)(1., r), 1.)
    d.add(6, crash(dec=2.)(.8, r), .5)
    d.add(4, riser(1.), .4)


def fail(s, part):
    m, b, d = part('mute', -1), part('bass', -3, 0, .1), part('drum', -3, 0, .4)
    m.play(mute, 'g4/.5 f#4/.5 f4/.5~ e4/1.8~', ms=0)
    m.play(inst(epiano, bright=.5), 'r/1.5 e3+a#3+c#4+g4/2.4', ms=0, vel=.7)
    b.play(upright, 'g2/.5 f#2/.5 f2/.5 e2/2', ms=0)
    d.add(1.5, tom(f=60, dec=.4)(.9, np.random.default_rng(1)), 1.)


def build():
    return {
        'sting_lit_a': (make(4.6, lit(57, [-5, 0, 4, 7], [12, 7, 16], glass)), -16.5),       # A: fifth, home, third, fifth
        'sting_lit_c': (make(4.6, lit(60, [-5, 0, 2, 4, 7], [16, 14, 12], bell)), -16.5),    # C: with a step in it
        'sting_lit_f': (make(4.6, lit(53, [0, 4, 7, 11, 14], [19, 16, 24], vibes)), -16.5),  # F: straight up the chord
        'sting_job': (make(3., job, .22, 'plate', 1.3), -16),
        'sting_region': (make(6., region, .4, 'hall', 3.), -16.5),
        'sting_fail': (make(3., fail, .3, 'plate', 1.6), -18),
    }

"""The album's shared instruments and June's theme, so nine regions sound like one record."""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from synth import *  # noqa: E402,F401,F403
from synth import SR, Song, clap, conga, crash, epiano, filt, fm, hat, inst, kick, metal, midi, modal, ride, rim, riser, shaker, snare, string, tamb, tick, tom, voice, voicings, whistle, wood  # noqa: E402,F401

# June's theme, from the client's own title tune: fifth, home, third, fifth; four, three, two, three.
#   b4 e5 g5 b5 | a5 g5 f#5 g5     over i VI iv V
# Every region bends it: other keys and modes, stretched, turned round, passed between instruments.

warm = inst(voice, shape='saw', uni=6, det=13, spread=.9, cut=750, env=.9, fa=.9, fd=2, fs=.6, a=.5, d=1, s=.85, r=1.1, res=.3, lfo=.45, lrate=.09)
glow = inst(voice, shape='saw', uni=4, det=9, spread=.8, cut=1300, env=.8, fa=.05, fd=.8, fs=.4, a=.06, d=.8, s=.7, r=.7, res=.3, lfo=.3, lrate=.13)
choir = inst(voice, shape='ah', uni=5, det=16, spread=.9, cut=5200, a=.55, d=1, s=.9, r=1.3, vib=13, vrate=4.6, vdelay=.4)
ooh = inst(voice, shape='oo', uni=4, det=14, spread=.8, cut=4200, a=.35, d=1, s=.9, r=1., vib=12, vrate=4.9, vdelay=.4)
chip = inst(voice, shape='pulse25', cut=4200, a=.002, d=.12, s=.55, r=.07, vib=9, vdelay=.18, vrate=6, velcut=.8)
chiptri = inst(voice, shape='tri', cut=5200, a=.002, d=.2, s=.7, r=.08, vib=8, vdelay=.2)
pluck = inst(voice, shape='saw', uni=3, det=9, spread=.6, cut=420, env=2.7, fd=.17, a=.002, d=.32, s=.05, r=.16, res=.9)
lead = inst(voice, shape='saw', uni=3, det=7, spread=.35, cut=1700, env=.8, fd=.4, fs=.4, a=.012, d=.4, s=.8, r=.16, vib=15, vdelay=.22, glide=.05, sub=.18, subshape='tri', res=.5)
subbass = inst(voice, shape='sine', cut=9000, a=.008, d=.3, s=.9, r=.09)
roundbass = inst(voice, shape='round', cut=900, env=1., fd=.2, a=.004, d=.5, s=.75, r=.08, drive=.25)
sawbass = inst(voice, shape='saw', uni=2, det=5, spread=.15, cut=300, env=2.1, fd=.16, fs=.12, a=.003, d=.25, s=.65, r=.06, res=1.2, sub=.5, drive=.35)
brass = inst(voice, shape='saw', uni=5, det=11, spread=.7, cut=520, env=1.7, fa=.07, fd=.7, fs=.55, a=.035, d=.5, s=.85, r=.25, res=.35, scoop=25)
mute = inst(voice, shape='mute', cut=6500, env=.4, fa=.05, fs=.5, a=.03, d=.3, s=.85, r=.14, vib=17, vdelay=.28, vrate=5.4, glide=.06, scoop=40, noise=.012)
musicbox = inst(modal, kind='musicbox', ring=1.5, tick=.12)
kalimba = inst(modal, kind='kalimba', ring=.8, tick=.25)
bell = inst(modal, kind='bell', ring=2.4)
glass = inst(modal, kind='glass', ring=2.0, tick=.05)
vibes = inst(modal, kind='vibes', ring=2.2, tick=.03)
celesta = inst(modal, kind='celesta', ring=1.3, tick=.05)
tubular = inst(modal, kind='tubular', ring=3.5)
harp = inst(string, bright=.35, damp=.35, pos=.28, ring=2.6, r=.5, body=.25)
upright = inst(string, bright=.16, damp=.5, pos=.3, ring=1.5, r=.07, body=.8, click=.05, slide=.05)
twang = inst(string, bright=.75, damp=.3, pos=.1, ring=2.6, r=.1, body=.12, drive=.25, slide=.06)
nylon = inst(string, bright=.3, damp=.45, pos=.22, ring=1.9, r=.12, body=.3)
muted = inst(string, bright=.45, damp=.5, pos=.12, ring=.28, r=.04, body=.15)


def crackle(song, stem, name, db_=-40, seed=4, density=14):
    """Dust on the record, plus a breath of hiss"""
    p = song.part(stem, name, db=db_, bands=[('hp', 700, 0, .7), ('lp', 7500, 0, .7)])
    r = np.random.default_rng(seed)
    for _ in range(int(song.L / SR * density)):
        k = int(r.uniform(8, 60))
        p.add(r.uniform(0, song.total), (r.standard_normal((2, k)) * np.exp(-np.arange(k) / (k / 5)) * r.pareto(2.2) * .5).clip(-3, 3).astype('f4'), pan=r.uniform(-.7, .7))
    p.buf += r.standard_normal((2, song.L)).astype('f4') * .035
    return p


def air(song, stem, name, db_, lo, hi, cycles=4, seed=9):
    """Slow wind: band-passed noise swelling a whole number of times per loop"""
    p = song.part(stem, name, db=db_, bands=[('hp', lo, 0, .7), ('lp', hi, 0, .7)])
    r = np.random.default_rng(seed)
    t = np.arange(song.L) / song.L * 2 * np.pi
    sw = .55 + .3 * np.sin(cycles * t) + .15 * np.sin((cycles * 2 + 1) * t + 1)
    p.buf += (r.standard_normal((2, song.L)) * np.stack([sw, .55 + .3 * np.sin(cycles * t + 1.2) + .15 * np.sin((cycles * 2 + 1) * t)])).astype('f4') * .3
    return p


def held(song, voicings_, each=None):
    """Chord list -> [(beat, beats, notes)] for Part.chords"""
    each = each or song.beats
    return [(i * each, each, v) for i, v in enumerate(voicings_)]


def bar_list(names, bars):
    return [names[i % len(names)] for i in range(bars)]


NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']


def bassline(part, ins, song, patterns, low='e1', **kw):
    """Bass figures written in chord degrees over song.harm: r root (or the slash bass), f fifth, t third,
    s seventh, o octave, n the octave's fifth, a approach (a semitone under the next root)."""
    from synth import chord
    base = midi(low)

    def root_of(name):
        pc = chord(name)[1]
        return base + (pc - base) % 12
    for i, (beat, length, name) in enumerate(song.harm):
        root, _, pcs = chord(name)
        r_ = root_of(name)
        nxt = root_of(song.harm[(i + 1) % len(song.harm)][2])
        up = lambda pc: r_ + (pc - r_) % 12
        deg = {'r': r_, 't': up(pcs[1]), 'f': up(pcs[2]), 's': up(pcs[3]) if len(pcs) > 3 else r_ + 12, 'o': r_ + 12, 'n': up(pcs[2]) + 12, 'a': nxt - 1}
        toks = []
        for tok in patterns[i % len(patterns)].split():
            if tok[0] in deg:
                m = deg[tok[0]]
                tok = NAMES[m % 12] + str(m // 12 - 1) + tok[1:]
            else:
                tok = 'r' + tok[1:]         # "-" is a rest
            toks.append(tok)
        part.play(ins, ' '.join(toks), bar=beat / song.beats, **kw)


def arp(part, ins, song, shape, notes, step=.25, vel=.7, legato=.8, only=None, accent=4, **kw):
    """notes: one voicing per chord; shape: indexes into it (None = rest), used in turn"""
    k = 0
    for (beat, length, _), v in zip(song.harm, notes):
        n = int(round(length / step))
        if only is not None and int(beat // song.beats) not in only:
            k += n
            continue
        seq = []
        for i in range(n):
            j = shape[(i if len(shape) == n else k + i) % len(shape)]
            if j is not None:
                m = v[j % len(v)] + 12 * (j // len(v))
                seq.append((i * step, step, [m], .8 if i % accent == 0 else .62, False))
        k += n
        part.play(ins, (seq, length), bar=beat / song.beats, vel=vel / .8, legato=legato, **kw)

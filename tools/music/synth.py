"""A small offline synthesiser, drum machine and mixing desk for the soundtrack.

Everything is built for loops. A song has a fixed number of samples L; notes that ring past
the end wrap round to the start, and every effect (EQ, delay, reverb, tape wobble, compressor)
works on the circle, so the loop has no seam by construction.

  oscillators   band-limited wavetables. The low-pass is a real 4-pole ladder response baked into
                a bank of tables; the filter envelope slides through the bank. No aliasing, no
                per-sample Python loops.
  strings       Karplus-Strong through scipy's IIR filter
  keys, bells   FM and modal synthesis
  drums         synthesised hit by hit, each with a few takes so repeats differ
"""
import functools
import math

import numpy as np
from scipy import fft as sf
from scipy import ndimage as nd
from scipy import signal as sg

SR = 44100
TAU = 2 * math.pi
NOTES = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def db(x):
    return 10 ** (x / 20)


def midi(name):
    """'d#5', 'eb4' -> MIDI number"""
    name = name.lower()
    p, i = NOTES[name[0]], 1
    while i < len(name) and name[i] in '#b':
        p += 1 if name[i] == '#' else -1
        i += 1
    return p + 12 * (int(name[i:]) + 1)


# ---- envelopes ------------------------------------------------------------------------------

def adsr(gate, a=.005, d=.2, s=.7, r=.1):
    """gate, a, d, r in seconds. Curved like an analogue envelope."""
    n, nr = max(8, int(gate * SR)), max(32, int(r * SR))
    t = np.arange(n, dtype='f4') / SR
    up = (1 - np.exp(-t / max(a, 1e-4) * 2.2)) / (1 - math.exp(-2.2))
    env = np.where(t < a, up, s + (1 - s) * np.exp(-np.maximum(t - a, 0) / max(d, 1e-3) * 2.5))
    env = np.minimum(env, 1)
    tail = np.linspace(1, 0, nr, dtype='f4')
    return np.concatenate([env, env[-1] * tail * tail]).astype('f4')


def expo(n, tau):
    return np.exp(-np.arange(n, dtype='f4') / (tau * SR))


def fade(x, ms=4):
    """No clicks at the cut end of a one-shot"""
    k = min(x.shape[-1] // 2, int(ms * SR / 1000))
    x[..., -k:] *= np.linspace(1, 0, k, dtype='f4')
    return x


# ---- oscillators ----------------------------------------------------------------------------

NPH = 2048
CUT0, CUTSTEP, NCUT = 40.0, 2.0, 19      # tables every half octave from 40 Hz to 20 kHz


def _bump(f, c, w):
    return np.exp(-.5 * ((np.log2(f / c)) / w) ** 2)


def _shape(shape, n, f):
    """Harmonic amplitudes (complex) of a waveform; f = n * f0 for fixed formants"""
    saw = -1j * (2 / math.pi) / n
    odd = (n % 2 == 1)
    if shape == 'saw':
        return saw
    if shape == 'square':
        return np.where(odd, 2 * saw, 0) * .8
    if shape.startswith('pulse'):           # pulse25, pulse12: the chip-tune voices
        w = int(shape[5:]) / 100
        return saw * (1 - np.exp(-1j * TAU * n * w))
    if shape == 'tri':
        return np.where(odd, (-1.0) ** (n // 2) * -1j * 8 / math.pi ** 2 / n ** 2, 0)
    if shape == 'sine':
        return np.where(n == 1, -1j, 0)
    if shape == 'round':                    # triangle with a little second and third: upright-ish
        return -1j * np.where(n == 1, 1, np.where(n == 2, .45, np.where(n == 3, .28, .5 / n ** 2)))
    if shape == 'hollow':                   # clarinet-like
        return np.where(odd, 1.2 * saw, .18 * saw)
    if shape == 'organ':
        amp = {1: 1, 2: .7, 3: .5, 4: .3, 6: .2, 8: .16}
        return -1j * np.array([amp.get(int(k), 0) for k in n])
    if shape == 'ah':
        g = _bump(f, 650, .35) + .7 * _bump(f, 1080, .22) + .28 * _bump(f, 2650, .2) + .16 * _bump(f, 3500, .2) + .1 * _bump(f, 250, .8)
        return saw * g * 2.4
    if shape == 'oo':
        g = _bump(f, 340, .5) + .35 * _bump(f, 820, .25) + .07 * _bump(f, 2500, .25)
        return saw * g * 2.2
    if shape == 'mute':                     # trumpet through a harmon mute
        g = .16 * _bump(f, 420, .9) + _bump(f, 1500, .5) + .8 * _bump(f, 2900, .35) + .25 * _bump(f, 5200, .4)
        return saw * g * 1.8
    if shape == 'horn':                     # big ship's horn or low brass body
        g = _bump(f, 220, .9) + .6 * _bump(f, 520, .5) + .3 * _bump(f, 1100, .5)
        return saw * g * 1.6
    if shape == 'bow':
        g = .7 + .8 * _bump(f, 300, .4) + .6 * _bump(f, 1100, .3) + .5 * _bump(f, 2600, .35)
        return saw * g * .8
    raise ValueError(shape)


@functools.lru_cache(maxsize=600)
def bank(shape, m, res):
    f0 = hz(m)
    top = min(NPH // 2 - 1, int(SR * .47 / f0))
    n = np.arange(1, top + 1)
    c = _shape(shape, n, n * f0)
    out = np.zeros((NCUT, NPH + 1), 'f4')
    for k in range(NCUT):
        fc = CUT0 * 2 ** (k / CUTSTEP) * 1.35
        s = 1j * n * f0 / fc
        h = (1 + .55 * res) / ((1 + s) ** 4 + res)
        X = np.zeros(NPH // 2 + 1, 'c16')
        X[1:top + 1] = c * h * NPH / 2
        w = np.fft.irfft(X, NPH)
        out[k, :-1] = w
        out[k, -1] = w[0]
    return out


def scan(tab, phase, k):
    p = (phase - np.floor(phase)) * NPH
    i = np.minimum(p.astype('i4'), NPH - 1)
    fr = (p - i).astype('f4')
    ki = k.astype('i4')
    kf = (k - ki).astype('f4')
    flat = tab.ravel()
    j = ki * (NPH + 1) + i
    a = flat[j]
    a = a + (flat[j + 1] - a) * fr
    j += NPH + 1
    b = flat[j]
    b = b + (flat[j + 1] - b) * fr
    return a + (b - a) * kf


def voice(m, dur, vel=1., rng=None, prev=None, shape='saw', uni=1, det=8, spread=.8, cut=2500, env=0., fa=.003, fd=.25, fs=0.,
          a=.005, d=.2, s=.7, r=.12, res=.4, key=.35, vib=0., vrate=5.2, vdelay=.25, glide=0., sub=0., subshape='sine',
          lfo=0., lrate=.2, drive=0., noise=0., pwm=0., velcut=1.2, scoop=0.):
    """One analogue-style note. cut in Hz, env in octaves, det and vib in cents, glide in seconds."""
    rng = rng or np.random.default_rng(1)
    amp = adsr(dur, a, d, s, r)
    n = len(amp)
    t = np.arange(n, dtype='f8') / SR
    cents = np.zeros(n)
    if vib:
        cents += vib * np.clip((t - vdelay) / .25, 0, 1) * np.sin(TAU * vrate * t + rng.uniform(0, 1))
    if glide and prev is not None and prev != m:
        cents += (prev - m) * 100 * np.exp(-t / glide * 3)
    if scoop:
        cents -= scoop * np.exp(-t / .035)
    base = np.cumsum(hz(m) * 2 ** (cents / 1200)) / SR if (vib or glide or scoop) else hz(m) * t
    fe = adsr(dur, fa, fd, fs, r)[:n] if env else 0
    fc = cut * 2 ** ((m - 60) / 12 * key + velcut * (vel - .8)) * 2 ** (env * fe + (lfo * np.sin(TAU * lrate * t + rng.uniform(0, TAU)) if lfo else 0))
    k = np.clip(np.log2(np.maximum(fc, 41) / CUT0) * CUTSTEP, 0, NCUT - 1.001) * np.ones(n)
    tab = bank(shape, int(round(m)), round(res, 1))
    out = np.zeros((2, n), 'f4')
    for u in range(uni):
        x = 0 if uni == 1 else (u / (uni - 1) * 2 - 1)
        ratio = 2 ** (x * det * (1 + .15 * rng.uniform(-1, 1)) / 1200)
        ph = base * ratio + (rng.uniform() if uni > 1 else 0)
        w = scan(tab, ph, k)
        if pwm:
            w = w - scan(tab, ph + .5 + .36 * pwm * np.sin(TAU * (.31 + .07 * u) * t + u), k)
        pan = spread * x * (1 if u % 2 else -1)
        g = 1 / math.sqrt(uni)
        out[0] += w * g * math.cos((pan + 1) * math.pi / 4) * 1.414
        out[1] += w * g * math.sin((pan + 1) * math.pi / 4) * 1.414
    if sub:
        out += sub * scan(bank(subshape, int(round(m)) - 12, 0), base / 2, np.full(n, 12.))
    if noise:
        out += noise * sg.lfilter([1, -1], [1, -.6], rng.standard_normal((2, n)).astype('f4'))
    out *= amp * vel
    if drive:
        out = np.tanh(out * (1 + drive * 3)) / (1 + drive * 1.2)
    return out


def inst(fn, **kw):
    """An instrument: a function with its knobs set"""
    return lambda m, dur, vel, rng, prev: fn(m, dur, vel=vel, rng=rng, prev=prev, **kw)


# ---- strings, keys, bells -------------------------------------------------------------------

@functools.lru_cache(maxsize=900)
def _string(m, take, bright, damp, pos, secs, ring):
    """Karplus-Strong with a pick position and a tuned three-point loop filter"""
    rng = np.random.default_rng(take * 977 + int(m) * 13)
    f = hz(m)
    n = int(secs * SR)
    total = SR / f - damp                   # the loop filter itself delays by `damp` samples
    N = int(total)
    q = total - N
    x = np.zeros(n, 'f8')
    exc = rng.uniform(-1, 1, N + 1)
    exc = sg.lfilter([1 - bright_to_pole(bright)], [1, -bright_to_pole(bright)], exc)
    exc -= exc.mean()
    p = max(1, int(N * pos))
    e2 = np.zeros(N + 1 + p)
    e2[:N + 1] += exc
    e2[p:] -= exc * .9
    x[:min(len(e2), n)] = e2[:n]
    g = .001 ** (1 / (f * ring))
    loop = g * np.convolve([1 - damp, damp], [1 - q, q])
    den = np.zeros(N + 4)
    den[0] = 1
    den[N:N + 3] -= loop
    y = sg.lfilter([1.], den, x)
    y = sg.lfilter([1, -1], [1, -.995], y)  # no DC
    return (y / (np.abs(y).max() + 1e-9)).astype('f4')


def bright_to_pole(b):
    return float(np.clip(1 - b, 0, .97))


def string(m, dur, vel=1., rng=None, prev=None, bright=.5, damp=.4, pos=.18, ring=2.5, r=.12, body=0., click=0., drive=0., slide=0.):
    rng = rng or np.random.default_rng(1)
    secs = min(dur + r, ring * 1.3)
    b = round(float(np.clip(bright * (.55 + .5 * vel), .03, 1)) * 12) / 12
    y = _string(int(m), int(rng.integers(3)), b, damp, pos, round(ring * 1.35, 2), ring)
    n = min(int(secs * SR), len(y))
    y = y[:n].copy()
    if slide and prev is not None and prev != m:
        t = np.arange(n) / SR
        warp = np.cumsum(2 ** ((np.clip(prev - m, -2, 2)) * np.exp(-t / slide * 3) / 12))
        y = np.interp(warp, np.arange(n), y).astype('f4')
    nr = min(n, int(r * SR))
    y[-nr:] *= np.linspace(1, 0, nr) ** 2
    if body:
        t = np.arange(n) / SR
        y += body * np.sin(TAU * hz(m) * t) * np.exp(-t / (ring * .22)) * np.minimum(1, t / .004)
    if click:
        k = int(.012 * SR)
        y[:k] += click * vel * rng.uniform(-1, 1, k) * expo(k, .002)
    if drive:
        y = np.tanh(y * (1 + 4 * drive)) / (1 + 1.5 * drive)
    return (y * vel).astype('f4')


def epiano(m, dur, vel=1., rng=None, prev=None, bright=1., r=.35, ring=2.2):
    n = int((dur + r) * SR)
    t = np.arange(n) / SR
    f = hz(m)
    dec = ring * 2 ** (-(m - 60) / 24)
    idx = bright * (.5 + 1.5 * vel ** 2) * np.exp(-t / .5) + .12
    y = np.sin(TAU * f * t + idx * np.sin(TAU * f * t + .3))
    y += .22 * vel * np.sin(TAU * f * t * 1.0015 + 1.1 * bright * np.exp(-t / .09) * np.sin(TAU * f * 14 * t if f * 14 < 15000 else TAU * f * 7 * t))
    y *= np.exp(-t / dec) * np.minimum(1, t / .002)
    k = int(r * SR)
    y[-k:] *= np.linspace(1, 0, k) ** 2
    return (y * vel * .7).astype('f4')


def fm(m, dur, vel=1., rng=None, prev=None, ratio=2., index=2., idecay=.2, isus=.2, a=.003, d=.5, s=0., r=.2, fb=0.):
    env = adsr(dur, a, d, s, r)
    t = np.arange(len(env)) / SR
    f = hz(m)
    i = index * (.4 + .6 * vel) * (isus + (1 - isus) * np.exp(-t / idecay))
    if f * ratio > 14000:
        i = i * 0
    y = np.sin(TAU * f * t + i * np.sin(TAU * f * ratio * t + fb * np.sin(TAU * f * ratio * t)))
    return (y * env * vel).astype('f4')


MODES = {
    # ratio, level, decay as a share of `ring`
    'musicbox': [(1, 1, 1), (2.01, .22, .5), (5.4, .35, .16), (8.93, .16, .07)],
    'kalimba': [(1, 1, 1), (2.0, .12, .4), (5.95, .22, .09), (10.3, .08, .04)],
    'bell': [(1, .8, 1), (2.0, .55, .7), (2.4, .3, .55), (3.0, .32, .5), (4.5, .22, .3), (5.33, .2, .22), (6.7, .13, .16), (8.4, .08, .1)],
    'glass': [(1, 1, 1), (2.76, .4, .55), (5.4, .22, .3), (8.93, .1, .16)],
    'vibes': [(1, 1, 1), (3.99, .28, .3), (10.2, .07, .06)],
    'celesta': [(1, 1, 1), (2, .3, .6), (3.0, .1, .35), (4.0, .28, .3), (6.5, .08, .1)],
    'tubular': [(.5, .35, .9), (1, 1, 1), (1.5, .5, .8), (2.0, .7, .7), (2.67, .45, .55), (3.5, .3, .4), (4.4, .2, .3), (5.4, .14, .22)],
}


def modal(m, dur, vel=1., rng=None, prev=None, kind='bell', ring=1.6, tick=.0, r=.6, choke=False):
    secs = min(ring * 2.2, dur + r) if choke else ring * 2.2
    n = int(secs * SR)
    t = np.arange(n) / SR
    f = hz(m)
    y = np.zeros(n)
    long = ring * 2 ** (-(m - 72) / 30)
    for ratio, lvl, dec in MODES[kind]:
        if f * ratio > 17000:
            continue
        v = lvl * (vel ** (.3 * math.log2(ratio + 1) + .3))
        y += v * np.sin(TAU * f * ratio * t + ratio) * np.exp(-t / (long * dec * .45))
    y *= np.minimum(1, t / .0015)
    if tick:
        k = int(.01 * SR)
        rr = rng or np.random.default_rng(2)
        y[:k] += tick * vel * rr.uniform(-1, 1, k) * expo(k, .0015)
    return fade((y * vel * .6).astype('f4'), 60)


def whistle(m, dur, vel=1., rng=None, prev=None, breath=.05, vib=28, glide=.07, a=.05, r=.1):
    rng = rng or np.random.default_rng(3)
    env = adsr(dur, a, .3, .85, r)
    n = len(env)
    t = np.arange(n) / SR
    cents = vib * np.clip((t - .22) / .3, 0, 1) * np.sin(TAU * 5.6 * t)
    if prev is not None:
        cents += np.clip(prev - m, -7, 7) * 100 * np.exp(-t / glide * 3)
    else:
        cents -= 60 * np.exp(-t / .03)
    ph = TAU * np.cumsum(hz(m) * 2 ** (cents / 1200)) / SR
    air = sg.sosfilt(sg.butter(2, [hz(m) * .9 / SR * 2, min(.95, hz(m) * 1.12 / SR * 2)], 'band', output='sos'), rng.standard_normal(n))
    y = np.sin(ph) + .06 * np.sin(2 * ph) + .025 * np.sin(3 * ph) + breath * 6 * air
    return (y * env * vel * .6).astype('f4')


# ---- drums ----------------------------------------------------------------------------------

def _noise(n, seed):
    return np.random.default_rng(seed).standard_normal(n).astype('f4') * .33


@functools.lru_cache(maxsize=64)
def _sos(kind, f, order=2):
    w = np.array(f) / (SR / 2)
    return sg.butter(order, w, kind, output='sos')


def filt(x, kind, f, order=2):
    return sg.sosfilt(_sos(kind, tuple(f) if isinstance(f, (list, tuple)) else f, order), x).astype('f4')


def _norm(x, peak=1.):
    return (x / (np.abs(x).max() + 1e-9) * peak).astype('f4')


def takes(fn):
    """Cache a drum by velocity layer and take, so repeats differ but cost nothing"""
    @functools.wraps(fn)
    @functools.lru_cache(maxsize=2000)
    def cached(layer, take, kw):
        return fn(layer / 5, take, **dict(kw))

    def make(**kw):
        items = tuple(sorted(kw.items()))

        def hit(vel, rng):
            layer = int(np.clip(round(vel * 5), 1, 6))
            return cached(layer, int(rng.integers(4)), items) * vel
        return hit
    return make


@takes
def kick(v, take, f=48, sweep=190, tau=.028, dec=.28, click=.35, drive=.5, lp=0):
    n = int((dec * 3.2 + .05) * SR)
    t = np.arange(n) / SR
    fr = f + sweep * np.exp(-t / tau) + sweep * 3.5 * np.exp(-t / .0035)
    y = np.sin(TAU * np.cumsum(fr) / SR) * np.exp(-np.maximum(t - .03, 0) / dec * 1.6)
    k = int(.02 * SR)
    y[:k] += click * v * filt(_noise(k, take), 'highpass', 1800) * 2 * expo(k, .0025)
    y = np.tanh(y * (1 + drive * 2.4)) / math.tanh(1 + drive * 2.4)
    if lp:
        y = filt(y, 'lowpass', lp)
    return fade(_norm(y), 30)


@takes
def snare(v, take, f=185, tone=.5, dec=.16, bright=6500, body=.09, snap=.5, crunch=.3):
    n = int((max(dec, body) * 5 + .03) * SR)
    t = np.arange(n) / SR
    drop = 1 + .5 * np.exp(-t / .012)
    ton = np.sin(TAU * np.cumsum(f * drop) / SR) + .55 * np.sin(TAU * np.cumsum(f * 1.78 * drop) / SR + .5)
    ns = _noise(n, 40 + take)
    wires = filt(filt(ns, 'highpass', 900), 'lowpass', bright * (.7 + .4 * v))
    y = tone * ton * np.exp(-t / body) * .8 + wires * np.exp(-t / dec) * 1.7
    k = int(.008 * SR)
    y[:k] += snap * filt(_noise(k, 90 + take), 'highpass', 2500) * expo(k, .0018) * 3
    y = np.tanh(y * (1 + crunch * 2)) / (1 + crunch)
    return fade(_norm(y), 20)


@takes
def clap(v, take, dec=.14, lo=900, hi=5200):
    n = int((dec * 5 + .05) * SR)
    t = np.arange(n) / SR
    env = np.zeros(n)
    r = np.random.default_rng(take)
    for k, at in enumerate([0, .011, .021, .031]):
        tt = t - at - r.uniform(-.001, .001)
        env += np.where(tt > 0, np.exp(-np.maximum(tt, 0) / (.006 if k < 3 else dec)), 0) * (.8 if k < 3 else 1)
    y = np.stack([filt(_noise(n, 7 + take + c * 50), 'bandpass', (lo, hi)) for c in range(2)])
    y = y * .5 + y.mean(0) * .7
    return fade(_norm(y * env), 20)


@takes
def hat(v, take, dec=.035, hp=7200, metal=.5, soft=0):
    n = int((dec * 6 + .02) * SR)
    t = np.arange(n) / SR
    m = np.zeros(n)
    for f in (205.3, 304.4, 369.6, 522.7, 540, 800):
        m += np.sign(np.sin(TAU * f * 2.1 * (1 + .004 * take) * t))
    y = metal * m / 6 + (1 - metal) * _noise(n, 20 + take) * 2
    y = filt(y, 'highpass', hp, 4)
    y = filt(y, 'lowpass', 11000 + 5000 * v)
    env = np.exp(-t / dec) * (np.minimum(1, t / .003) if soft else 1)
    return fade(_norm(y * env), 5)


@takes
def shaker(v, take, dec=.05, rise=.018, f=6200):
    n = int((rise + dec * 5) * SR)
    t = np.arange(n) / SR
    env = np.where(t < rise, (t / rise) ** 2, np.exp(-(t - rise) / dec))
    return fade(_norm(filt(_noise(n, 60 + take), 'bandpass', (f * .7, min(f * 1.8, 16000))) * env), 5)


@takes
def tamb(v, take, dec=.09):
    n = int(dec * 6 * SR)
    t = np.arange(n) / SR
    r = np.random.default_rng(5)
    y = sum(np.sin(TAU * f * t + r.uniform(0, 6)) * np.exp(-t / dec / r.uniform(.6, 1.2)) for f in r.uniform(5200, 12500, 14))
    y = y / 8 + filt(_noise(n, take), 'highpass', 6000) * np.exp(-t / dec * 1.6)
    return fade(_norm(y), 5)


@takes
def ride(v, take, dec=.7, bell=.3):
    n = int(dec * 3.5 * SR)
    t = np.arange(n) / SR
    r = np.random.default_rng(8)
    fs = r.uniform(2600, 12000, 40)
    y = sum(np.sin(TAU * f * t + r.uniform(0, 6)) * np.exp(-t / dec * r.uniform(.8, 2.6)) for f in fs) / 9
    y += bell * sum(np.sin(TAU * f * t) for f in (853, 1390, 2110)) * np.exp(-t / dec * 2) * .3
    y += filt(_noise(n, take), 'highpass', 5500) * np.exp(-t / .03) * .8
    return fade(_norm(y), 50)


@takes
def crash(v, take, dec=1.3, hp=2800):
    n = int(dec * 3.5 * SR)
    t = np.arange(n) / SR
    r = np.random.default_rng(11 + take)
    out = []
    for c in range(2):
        y = sum(np.sin(TAU * f * t + r.uniform(0, 6)) * np.exp(-t / dec * r.uniform(1, 3)) for f in r.uniform(hp, 13000, 36)) / 12
        out.append(y + filt(_noise(n, 13 + c + take), 'highpass', hp) * np.exp(-t / dec * 1.7) * 1.1)
    y = np.stack(out) * np.minimum(1, t / .002)
    return fade(_norm(y), 80)


@takes
def tom(v, take, f=110, dec=.28, noise=.12):
    n = int(dec * 4 * SR)
    t = np.arange(n) / SR
    y = np.sin(TAU * np.cumsum(f * (1 + .55 * np.exp(-t / .045))) / SR) * np.exp(-t / dec * 1.3)
    y += .3 * np.sin(TAU * np.cumsum(f * 1.59 * (1 + .4 * np.exp(-t / .03))) / SR) * np.exp(-t / dec * 3)
    y += noise * 2 * filt(_noise(n, take), 'bandpass', (600, 4500)) * np.exp(-t / .03)
    return fade(_norm(np.tanh(y * 1.5)), 20)


@takes
def rim(v, take, f=1720, dec=.018):
    n = int(.12 * SR)
    t = np.arange(n) / SR
    y = np.sin(TAU * f * t) * np.exp(-t / dec) + .8 * np.sin(TAU * f * .295 * t) * np.exp(-t / dec / 1.6) + .3 * filt(_noise(n, take), 'highpass', 2000) * np.exp(-t / .004)
    return fade(_norm(y), 5)


@takes
def wood(v, take, f=880, dec=.04):
    n = int(.25 * SR)
    t = np.arange(n) / SR
    f = f * (1 + .006 * take)
    y = np.sin(TAU * f * t) * np.exp(-t / dec) + .4 * np.sin(TAU * f * 2.71 * t) * np.exp(-t / dec * 2.2)
    return fade(_norm(y * np.minimum(1, t / .0006)), 5)


@takes
def conga(v, take, f=210, dec=.16, slap=.2):
    n = int(dec * 5 * SR)
    t = np.arange(n) / SR
    y = np.sin(TAU * np.cumsum(f * (1 + .16 * np.exp(-t / .02))) / SR) * np.exp(-t / dec) + .3 * np.sin(TAU * f * 1.6 * t) * np.exp(-t / dec * 3)
    y += slap * 3 * filt(_noise(n, take), 'bandpass', (1200, 5000)) * np.exp(-t / .008)
    return fade(_norm(y), 10)


@takes
def metal(v, take, f=310, dec=.5, seed=1, dirt=.4, n_modes=22, top=9):
    """A struck sheet, rail or pipe: many inharmonic modes, high ones dying first"""
    r = np.random.default_rng(seed)
    n = int(dec * 4 * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for k in range(n_modes):
        ratio = 1 + (top - 1) * (k / n_modes) ** 1.3 * r.uniform(.85, 1.15)
        y += r.uniform(.3, 1) / ratio ** .35 * np.sin(TAU * f * ratio * (1 + .002 * take) * t + r.uniform(0, 6)) * np.exp(-t / dec * (1 + ratio * .45))
    y += dirt * 4 * filt(_noise(n, take), 'bandpass', (900, 7000)) * np.exp(-t / .02)
    return fade(_norm(np.tanh(y * .8)), 30)


@takes
def tick(v, take, f=4200, dec=.006):
    n = int(.06 * SR)
    t = np.arange(n) / SR
    return fade(_norm(np.sin(TAU * f * t) * np.exp(-t / dec) + .5 * filt(_noise(n, take), 'highpass', 5000) * np.exp(-t / dec * 1.5)), 3)


def riser(secs, lo=300, hi=9000, seed=3):
    """Noise that opens up; stereo"""
    n = int(secs * SR)
    x = np.stack([_noise(n, seed), _noise(n, seed + 1)])
    out = np.zeros_like(x)
    steps = 24
    edges = np.linspace(0, n, steps + 1).astype(int)
    win = np.zeros((steps, n), 'f4')
    pos = np.arange(n) / n * steps
    for k in range(steps):
        f = lo * (hi / lo) ** (k / (steps - 1))
        w = np.clip(1 - np.abs(pos - k - .5), 0, 1)
        out += filt(x, 'bandpass', (f * .6, min(f * 1.7, 18000))) * w
    del win, edges
    return fade((out * np.linspace(0, 1, n) ** 1.8).astype('f4'), 8)


# ---- effects on the circle ------------------------------------------------------------------

def biquad(f, kind, fc, g=0., q=.707):
    """Analogue filter curves evaluated on the frequency grid f"""
    s = 1j * f / fc
    if kind == 'hp':
        return s * s / (s * s + s / q + 1)
    if kind == 'lp':
        return 1 / (s * s + s / q + 1)
    A = 10 ** (g / 40)
    if kind == 'peak':
        return (s * s + s * A / q + 1) / (s * s + s / (A * q) + 1)
    if kind == 'ls':
        r = math.sqrt(A) / q
        return A * (s * s + r * s + A) / (A * s * s + r * s + 1)
    if kind == 'hs':
        r = math.sqrt(A) / q
        return A * (A * s * s + r * s + 1) / (s * s + r * s + A)
    raise ValueError(kind)


@functools.lru_cache(maxsize=12)
def freqs(L):
    return sf.rfftfreq(L, 1 / SR).astype('f8')


def curve(L, bands):
    H = np.ones(L // 2 + 1, 'c16')
    for b in bands:
        H *= biquad(freqs(L), *b)
    return H


def spectral(x, H):
    return sf.irfft(sf.rfft(x, workers=2) * H.astype('c8'), x.shape[-1], workers=2)


def eq(x, bands):
    return spectral(x, curve(x.shape[-1], bands)) if bands else x


def echo(x, left, right, fb=.4, lp=3500, hp=250, cross=1.):
    """Tempo delay; left, right in samples. cross=1 bounces between the sides. Returns the wet part."""
    L = x.shape[-1]
    f = freqs(L)
    tone = biquad(f, 'lp', lp) * biquad(f, 'hp', hp)
    X = sf.rfft(x, workers=2)
    zl = np.exp(-1j * TAU * f * left / SR) * tone
    zr = np.exp(-1j * TAU * f * right / SR) * tone
    # L = zl (xl + fb [(1-c) L + c R]),  R = zr (xr + fb [(1-c) R + c L])
    a, b, c, d = 1 - zl * fb * (1 - cross), -zl * fb * cross, -zr * fb * cross, 1 - zr * fb * (1 - cross)
    det = a * d - b * c
    u, v = zl * X[0], zr * X[1]
    return sf.irfft(np.stack([(d * u - b * v) / det, (a * v - c * u) / det]).astype('c8'), L, workers=2)


@functools.lru_cache(maxsize=16)
def _ir(kind, L, secs, dark, seed):
    n = min(L, int(secs * 1.35 * SR))
    r = np.random.default_rng(seed)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    centres = [120, 250, 500, 1000, 2000, 4000, 8000, 14000]
    N = r.standard_normal((2, n))
    F = np.abs(sf.rfftfreq(n, 1 / SR)) + 1
    X = sf.rfft(N)
    for c in centres:
        w = np.clip(1 - np.abs(np.log2(F / c)), 0, 1)
        rt = secs * (1.05 if c < 300 else 1) * (1000 / c) ** (dark * .35 if c > 1000 else 0)
        out += sf.irfft(X * w, n) * 10 ** (-3 * t / rt)
    if kind == 'gate':
        out = np.stack([sf.irfft(X[i] * np.clip(np.log2(F / 150), 0, 1) * np.clip(np.log2(13000 / F), 0, 1), n) for i in range(2)])
        out *= np.where(t < secs * .75, 1 - .35 * t / secs, np.maximum(0, 1 - (t - secs * .75) / (secs * .12)))
    out *= 1 - np.exp(-t / (.012 if kind == 'hall' else .003))
    for k in range(9 if kind != 'gate' else 0):  # a few early reflections
        i = int(r.uniform(.004, .05 if kind == 'hall' else .028) * SR)
        out[r.integers(2), i] += r.choice([-1, 1]) * 5 * .8 ** k
    out /= np.sqrt((out ** 2).sum(1).mean())
    full = np.zeros((2, L), 'f4')
    full[:, :n] = out
    return sf.rfft(full, workers=2)


def reverb(x, kind='plate', secs=1.8, dark=1., pre=.012, hp=220, lp=9000, seed=1):
    """x: stereo send. Convolution with a made-up plate, hall or gated room."""
    L = x.shape[-1]
    f = freqs(L)
    H = _ir(kind, L, secs, dark, seed) * (np.exp(-1j * TAU * f * pre) * biquad(f, 'hp', hp) * biquad(f, 'lp', lp)).astype('c8')
    mid = x.mean(0)
    s = np.stack([.65 * x[0] + .35 * mid, .65 * x[1] + .35 * mid])
    return sf.irfft(sf.rfft(s, workers=2) * H, L, workers=2)


def spring(x, wet=1., t0=.037, fb=.62):
    """The boing of a guitar amp: echoes whose treble arrives late"""
    L = x.shape[-1]
    f = freqs(L)
    out = np.zeros(L // 2 + 1, 'c16')
    X = sf.rfft(x.mean(0), workers=2)
    Hs = []
    for ch, T in enumerate((t0, t0 * 1.13)):
        H = np.zeros_like(out)
        for k in range(1, 22):
            delay = k * T * (1 + .55 * (np.minimum(f, 4200) / 4200) ** 2)
            H += fb ** (k * .55) * (-1) ** k * np.exp(-1j * TAU * f * delay)
        Hs.append(H * biquad(f, 'lp', 3600) * biquad(f, 'hp', 260) * wet)
    return sf.irfft((X * np.stack(Hs)).astype('c8'), L, workers=2)


def wobble(x, ms=1.2, cycles=(7, 19, 160), mix=1., base=0., offset=0., shares=(1., .35, .06)):
    """Read the loop through a wandering tape head. cycles = whole turns per loop, so it closes."""
    L = x.shape[-1]
    t = np.arange(L) / L * TAU
    out = np.empty_like(x)
    for ch in range(2):
        d = sum(s * np.sin(c * t + offset * ch + 1.7 * k) for k, (c, s) in enumerate(zip(cycles, shares)))
        pos = np.arange(L) - (base + ms * (1 + d) / 2) * SR / 1000
        i = np.floor(pos).astype('i8')
        fr = (pos - i).astype('f4')
        a, b = x[ch].take(i, mode='wrap'), x[ch].take(i + 1, mode='wrap')
        out[ch] = a + (b - a) * fr
    return out if mix == 1 else x * (1 - mix * .5) + out * mix


def chorus(x, L_secs, depth=2.2, rate=.55, mix=.7):
    c = max(1, round(rate * L_secs))
    return wobble(x, depth, (c, c * 2 + 1), mix, base=7, offset=math.pi * .5, shares=(1, .25))


def saturate(x, drive=1., bias=.0):
    """Soft tape-like clipping at twice the sample rate"""
    L = x.shape[-1]
    X = sf.rfft(x, workers=2)
    pad = np.zeros((2, L + 1), 'c8')
    pad[:, :X.shape[1]] = X
    up = sf.irfft(pad, 2 * L, workers=2) * 2
    y = np.tanh(up * drive + bias) - math.tanh(bias)
    y /= drive
    Y = sf.rfft(y, workers=2)[:, :L // 2 + 1] / 2
    Y[:, 0] = 0
    return sf.irfft(Y.astype('c8'), L, workers=2)


def compress(x, thresh=-18, ratio=2.5, attack=.012, release=.16, makeup=True):
    L = x.shape[-1]
    hop = 64
    m = L // hop
    p = np.sqrt((x[:, :m * hop] ** 2).mean(0).reshape(m, hop).mean(1) + 1e-12)
    lev = 20 * np.log10(p)
    over = np.maximum(0, lev - thresh) * (1 - 1 / ratio)
    ka, kr = math.exp(-hop / SR / attack), math.exp(-hop / SR / release)
    g = 0.
    out = np.zeros(m)
    for turn in range(2):                   # second lap starts where the first ended
        for i in range(m):
            o = over[i]
            g = o + (g - o) * (ka if o > g else kr)
            out[i] = g
    gain = 10 ** (-np.interp(np.arange(L) / hop, np.arange(m) + .5, out, period=m) / 20)
    if makeup:
        gain *= 10 ** (np.mean(out) / 20 * .8)
    return (x * gain).astype('f4')


def limit(x, ceiling=.89, look=.003):
    k = int(look * SR)
    peak = np.abs(x).max(0)
    need = np.maximum(1, peak / ceiling)
    held = nd.maximum_filter1d(need, 2 * k + 1, mode='wrap')
    smooth = nd.uniform_filter1d(held, 2 * k + 1, mode='wrap')
    return (x / np.maximum(smooth, 1)).astype('f4')


# ---- loudness -------------------------------------------------------------------------------

def lufs(x):
    """ITU-R BS.1770 integrated loudness of a stereo loop"""
    f = freqs(x.shape[-1])
    pre = biquad(f, 'hs', 1500, 4., .707)
    k = spectral(x, pre * biquad(f, 'hp', 38.1, 0, .5))
    hop = int(.1 * SR)
    m = k.shape[1] // hop
    e = (k[:, :m * hop] ** 2).sum(0).reshape(m, hop).mean(1)
    e = np.convolve(np.concatenate([e, e[:3]]), np.ones(4) / 4, 'valid')
    l = -.691 + 10 * np.log10(e + 1e-12)
    g = e[l > -70]
    if not len(g):
        return -70.
    rel = -.691 + 10 * math.log10(g.mean()) - 10
    g = e[(l > -70) & (l > rel)]
    return -.691 + 10 * math.log10(g.mean())


# ---- harmony --------------------------------------------------------------------------------

QUAL = {
    '': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), 'm9': (0, 3, 7, 10, 2), 'maj9': (0, 4, 7, 11, 2),
    '9': (0, 4, 7, 10, 2), 'sus4': (0, 5, 7), 'sus2': (0, 2, 7), '7sus4': (0, 5, 7, 10), '9sus4': (0, 5, 7, 10, 2), 'add9': (0, 4, 7, 2), 'madd9': (0, 3, 7, 2),
    'm6': (0, 3, 7, 9), '6': (0, 4, 7, 9), '69': (0, 4, 7, 9, 2), '7b9': (0, 4, 7, 10, 1), '7#9': (0, 4, 7, 10, 3), '13': (0, 4, 7, 10, 2, 9), 'm11': (0, 3, 7, 10, 2, 5),
    'dim': (0, 3, 6), 'dim7': (0, 3, 6, 9), 'm7b5': (0, 3, 6, 10), 'mmaj7': (0, 3, 7, 11), 'mmaj9': (0, 3, 7, 11, 2), 'maj7#11': (0, 4, 7, 11, 6), 'aug': (0, 4, 8), '5': (0, 7),
    'maj9#11': (0, 4, 7, 11, 2, 6), '7#5': (0, 4, 8, 10), '7b13': (0, 4, 7, 10, 8),
}


def chord(name):
    """'F#m9/C#' -> (root pc, bass pc, tuple of pcs with the root first)"""
    base, _, bass = name.partition('/')
    i = 2 if len(base) > 1 and base[1] in '#b' else 1
    root = midi(base[:i].lower() + '4') % 12
    pcs = tuple((root + k) % 12 for k in QUAL[base[i:]])
    return root, (midi(bass.lower() + '4') % 12 if bass else root), pcs


def voicings(names, lo='e3', hi='e5', n=4, rootless=False):
    """Voice-led voicings: each chord moves as little as possible from the one before"""
    lo, hi = midi(lo), midi(hi)
    out, prev = [], None
    for name in names:
        root, _, pcs = chord(name)
        want = [p for p in pcs if not (rootless and p == root and len(pcs) > n)]
        if len(want) > n:                   # keep third and seventh and the colour, drop the fifth
            fifth = (root + 7) % 12
            want = [p for p in want if p != fifth][:n] if fifth in want else want[:n]
        spots = [[m for m in range(lo, hi + 1) if m % 12 == p] for p in want]
        best, cost = None, 1e9
        stack = [()]
        for s in spots:
            stack = [t + (m,) for t in stack for m in s]
        for t in stack:
            v = sorted(set(t))
            if len(v) < len(t):
                continue
            gaps = np.diff(v)
            c = sum(6 for g, b in zip(gaps, v) if g < 3 and b < 55) + sum(3 for g in gaps if g == 1) + sum(2 for g in gaps if g > 9)
            c += .15 * abs(np.mean(v) - (lo + hi) / 2)
            if prev is not None:
                c += sum(min(abs(a - b) for b in prev) for a in v) + .5 * abs(v[-1] - prev[-1])
            if c < cost:
                best, cost = v, c
        out.append(best)
        prev = best
    return out


# ---- the desk -------------------------------------------------------------------------------

def parse(text):
    """'d5/1.5 f5/.5! r/1 | a4+c5/2' -> [(start, length, [midi], velocity, glide)], beats.
    ! louder, ? softer, ~ slide in from the note before; a length sticks until the next one."""
    at, dur, out = 0., 1., []
    for tok in text.replace('|', ' ').split():
        vel, slide = .8, False
        while tok[-1] in '!?~':
            if tok[-1] == '!':
                vel += .15
            elif tok[-1] == '?':
                vel -= .25
            else:
                slide = True
            tok = tok[:-1]
        name, _, d = tok.partition('/')
        if d:
            dur = float(d)
        if name != 'r':
            out.append((at, dur, [midi(x) for x in name.split('+')], vel, slide))
        at += dur
    return out, at


class Part:
    def __init__(self, song, stem, name, db=0., pan=0., bands=(), sat=0., cho=0., delay=None, rev=0., rev2=0., duck=0., width=1., trem=None, comp=None, spr=0., role=None):
        self.__dict__.update(song=song, stem=stem, name=name, gain=10 ** (db / 20), pan=pan, bands=bands, sat=sat, cho=cho, delay=delay, rev=rev, rev2=rev2,
                             duck=duck, width=width, trem=trem, comp=comp, spr=spr, role=role)
        self.buf = np.zeros((2, song.L), 'f4')
        self.notes = []
        self.rng = np.random.default_rng(abs(hash_(song.name + stem + name)))

    def add(self, beat, x, gain=1., pan=0.):
        """Drop a sound at a beat; whatever passes the end of the loop comes round again"""
        L = self.song.L
        if x.ndim == 1:
            x = np.stack([x * math.cos((pan + 1) * math.pi / 4) * 1.414, x * math.sin((pan + 1) * math.pi / 4) * 1.414])
        elif pan:
            x = np.stack([x[0] * min(1, 1 - pan), x[1] * min(1, 1 + pan)])
        i = int(round(beat * self.song.spb)) % L
        x = x[:, :L]
        n = min(x.shape[1], L - i)
        self.buf[:, i:i + n] += x[:, :n] * gain
        if n < x.shape[1]:
            self.buf[:, :x.shape[1] - n] += x[:, n:] * gain

    def human(self, beat, ms):
        return self.song.swung(beat) + self.rng.normal(0, ms / 1000) / self.song.sec

    def play(self, ins, text, bar=0., vel=1., legato=1., up=0, reps=1, ms=5, strum=0., log=True, pan=0.):
        """Play written notes from a bar. legato = share of the written length that sounds."""
        S = self.song
        seq, total = parse(text) if isinstance(text, str) else text
        prev = None
        for k in range(reps):
            for at, dur, ms_, v, slide in seq:
                b = bar * S.beats + k * total + at
                accent = 1.06 if b % 1 == 0 else .95
                for j, m in enumerate(ms_):
                    g = float(np.clip(v * vel * accent * self.rng.normal(1, .045), .08, 1.3))
                    secs = max(.03, dur * legato * S.sec)
                    snd = ins(m + up, secs, g, self.rng, prev if slide else None)
                    self.add(self.human(b, ms) + j * strum / S.sec, snd, pan=pan)
                    if log:
                        self.notes.append((b % S.total, dur * legato, m + up))
                    prev = m + up
        return total

    def chords(self, ins, seq, vel=.8, legato=1., strum=0., ms=5):
        """seq: [(beat, beats, [midi...])]"""
        for b, dur, ms_ in seq:
            for j, m in enumerate(ms_):
                g = float(np.clip(vel * self.rng.normal(1, .05), .08, 1.2))
                self.add(self.human(b, ms) + j * strum / self.song.sec, ins(m, dur * legato * self.song.sec, g, self.rng, None))
                self.notes.append((b % self.song.total, dur * legato, m))

    def hits(self, drum, bars, only=None, fills=None, step=.25, vel=1., pan=0., ms=3, spread=0.):
        """bars: pattern strings used in turn, one per bar; X loud, x normal, o soft, - ghost.
        fills: {bar: pattern} replaces a bar; only: which bars play."""
        S = self.song
        levels = {'X': 1., 'x': .8, 'o': .55, '-': .3}
        for b in range(S.bars):
            pat = bars[b % len(bars)] if not isinstance(bars, str) else bars
            if fills and b in fills:
                pat = fills[b]
            elif only is not None and b not in only:
                continue
            pat = pat.replace(' ', '')
            for i, ch in enumerate(pat):
                if ch in levels:
                    v = float(np.clip(levels[ch] * vel * self.rng.normal(1, .06), .05, 1.2))
                    at = b * S.beats + i * step
                    self.add(self.human(at, ms), drum(v, self.rng), pan=pan + (self.rng.uniform(-spread, spread) if spread else 0))


def hash_(s):
    h = 2166136261
    for c in s.encode():
        h = (h ^ c) * 16777619 & 0xffffffff
    return h


class Song:
    def __init__(self, name, bpm, bars, beats=4, swing=(0.5, .5), key=''):
        self.name, self.bars, self.beats, self.key, self.swing = name, bars, beats, key, swing
        self.total = bars * beats
        self.L = sf.next_fast_len(round(self.total * 60 / bpm * SR), real=True)
        self.L += self.L % 2 and 1
        while sf.next_fast_len(self.L, real=True) != self.L or self.L % 2:
            self.L = sf.next_fast_len(self.L + 1, real=True)
        self.spb = self.L / self.total
        self.sec = self.spb / SR
        self.bpm = 60 / self.sec
        self.parts, self.pump, self.harm, self.rooms = [], {}, [], {}
        self.meter = False

    def swung(self, beat):
        unit, ratio = self.swing
        if ratio == .5:
            return beat
        b = math.floor(beat / unit + 1e-9)
        p = beat / unit - b
        p = p * 2 * ratio if p < .5 else ratio + (p - .5) * 2 * (1 - ratio)
        return (b + p) * unit

    def part(self, stem, name, **kw):
        p = Part(self, stem, name, **kw)
        self.parts.append(p)
        return p

    def harmony(self, names, each=None):
        """Chord names spread over the loop (each = beats per chord); repeats to fill it"""
        each = each or self.beats
        n = int(round(self.total / each))
        self.harm = [(i * each, each, names[i % len(names)]) for i in range(n)]
        return self.harm

    def chord_at(self, beat):
        for s, d, name in self.harm:
            if s <= beat % self.total < s + d:
                return name

    def room(self, stem, kind='plate', **kw):
        self.rooms[stem] = (kind, kw)

    def sidechain(self, stem, beats, depth=.6, release=.28, hold=.03):
        """Everything with duck > 0 in this stem breathes with these beats"""
        t = np.full(self.L, 1e9, 'f4')
        for b in beats:
            i = int(self.swung(b) * self.spb) % self.L
            n = min(int(.8 * SR), self.L)
            idx = (i + np.arange(n)) % self.L
            t[idx] = np.minimum(t[idx], np.arange(n, dtype='f4') / SR)
        x = np.clip((t - hold) / release, 0, 1)
        shape = 1 - (.5 - .5 * np.cos(math.pi * x)) ** .8
        shape = nd.uniform_filter1d(shape, int(.004 * SR), mode='wrap')
        self.pump[stem] = depth * shape

    def pattern_beats(self, bars, only=None, fills=None, step=.25):
        out = []
        for b in range(self.bars):
            pat = bars[b % len(bars)] if not isinstance(bars, str) else bars
            if fills and b in fills:
                pat = fills[b]
            elif only is not None and b not in only:
                continue
            out += [b * self.beats + i * step for i, c in enumerate(pat.replace(' ', '')) if c in 'Xx']
        return out

    def mixdown(self, stem, glue=-16, drive=1.1, tilt=(), wow=0.):
        L, secs = self.L, self.L / SR
        dry, send, send2 = (np.zeros((2, L), 'f4') for _ in range(3))
        for p in self.parts:
            if p.stem != stem:
                continue
            x = p.buf * p.gain
            if p.sat:
                x = saturate(x, 1 + p.sat * 3)
            if p.bands:
                x = eq(x, p.bands)
            if p.comp:
                x = compress(x, *p.comp)
            if p.cho:
                x = chorus(x, secs, mix=p.cho)
            if p.trem:                      # (cycles per beat, depth): panning tremolo of an old electric piano
                w = np.sin(np.arange(L) / L * TAU * round(p.trem[0] * self.total)) * p.trem[1]
                x = x * np.stack([1 - w * .5 - p.trem[1] * .25, 1 + w * .5 - p.trem[1] * .25]).astype('f4')
            if p.delay:                     # (left beats, right beats, feedback, wet[, lp])
                d = p.delay
                x = x + d[3] * echo(x, d[0] * self.spb, d[1] * self.spb, d[2], lp=d[4] if len(d) > 4 else 3200)
            if p.spr:
                x = x + spring(x, p.spr)
            if p.width != 1:
                m, s = x.mean(0), (x[0] - x[1]) / 2 * p.width
                x = np.stack([m + s, m - s])
            if p.pan:
                x = x * np.array([[math.cos((p.pan + 1) * math.pi / 4)], [math.sin((p.pan + 1) * math.pi / 4)]], 'f4') * 1.414
            if p.duck and stem in self.pump:
                x = x * (1 - np.minimum(.97, self.pump[stem] * p.duck))
            if self.meter:
                p.level = round(lufs(x), 1)
            dry += x
            if p.rev:
                send += x * p.rev
            if p.rev2:
                send2 += x * p.rev2
        kind, kw = self.rooms.get(stem, ('plate', {}))
        out = dry
        if np.any(send):
            wet = reverb(send, kind, **kw)
            if stem in self.pump:
                wet = wet * (1 - .5 * np.minimum(.97, self.pump[stem]))
            out = out + wet
        if np.any(send2):
            out = out + reverb(send2, 'gate', secs=.34, hp=160, lp=8500, seed=5)
        rms = 20 * math.log10(np.sqrt((out ** 2).mean()) + 1e-9)
        out = out * db(-18 - rms)           # known level into the bus chain
        if glue:
            out = compress(out, glue, 2., .025, .18)
        if drive:
            out = saturate(out, drive)
        if tilt:
            out = eq(out, tilt)
        if wow:
            out = wobble(out, wow)
        # bass in the middle, nothing useless underneath
        side = eq(np.stack([out[0] - out[1]] * 2) / 2, [('hp', 130, 0, .7)])[0]
        mid = out.mean(0)
        out = np.stack([mid + side, mid - side])
        return eq(out, [('hp', 28, 0, .7), ('lp', 17500, 0, .7)])

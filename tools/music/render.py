"""Render the soundtrack:  python tools/music/render.py [name...] [--check] [--jobs 3]

Songs live in tools/music/songs/<name>.py; each has build() -> Song. A song with the stems
bed, lit, chase becomes <name>_bed, _lit, _chase; one with a single stem becomes <name>.
Output: public/audio/music/*.ogg, *.m4a and index.json. --check writes no music, only prints the
measurements. --png DIR draws spectrograms.
"""
import argparse
import importlib
import json
import math
import subprocess
import sys
import time
from multiprocessing import Pool
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'public' / 'audio' / 'music'
sys.path.insert(0, str(HERE))
from synth import SR, biquad, chord, db, freqs, limit, lufs, sf, spectral  # noqa: E402

PRE = .25                                   # seconds of wrap at both ends of every file
OCT = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
# Power per octave of a well-balanced electronic mix: about 1.7 dB down per octave on top of pink
TARGET = np.array([-9, 0, -.5, -3, -5, -7, -9, -11.5, -14.5, -21])
REGION_LUFS = {'bed': -21.5, 'lit': -20.6, 'chase': -20.4}
TRACK_LUFS = {'title': -17.5, 'boss': -16.5, 'finale': -16, 'dawn': -18, 'garage': -19}


def octaves(x):
    X = np.abs(sf.rfft(x, workers=2)) ** 2
    f = freqs(x.shape[-1])
    e = X.sum(0)
    return np.array([10 * math.log10(e[(f >= c / 2 ** .5) & (f < c * 2 ** .5)].sum() + 1e-9) for c in OCT])


def balance(mix, amount=.6, most=4.):
    """A gentle mastering EQ that leans the whole mix toward TARGET"""
    have = octaves(mix)
    want = TARGET + np.mean((have - TARGET)[1:8])
    fix = np.clip((want - have) * amount, -most, most)
    fix[0] = min(fix[0], 0)
    f = np.maximum(freqs(mix.shape[-1]), 10)
    g = np.interp(np.log2(f), np.log2(OCT), fix)
    return 10 ** (g / 20), fix


def stats(x):
    peak = np.abs(x).max()
    rms = np.sqrt((x ** 2).mean())
    lo = spectral(x, biquad(freqs(x.shape[-1]), 'lp', 120, 0, .7))
    cc = lambda y: float((y[0] * y[1]).sum() / (np.sqrt((y[0] ** 2).sum() * (y[1] ** 2).sum()) + 1e-9))
    o = octaves(x)
    return {'lufs': round(lufs(x), 1), 'peak': round(20 * math.log10(peak + 1e-9), 1), 'crest': round(20 * math.log10(peak / (rms + 1e-9)), 1),
            'corr': round(cc(x), 2), 'corrlow': round(cc(lo), 2), 'oct': [round(v - max(o)) for v in o]}


def harmony(song):
    """Strong-beat melody notes outside the chord, and semitone rubs between parts"""
    bad, strong = [], 0
    if song.harm:
        for p in song.parts:
            if p.role != 'mel':
                continue
            for b, d, m in p.notes:
                if b % 1 == 0 and d >= .74 or d >= 1.4:
                    strong += 1
                    name = song.chord_at(b)
                    if m % 12 not in chord(name)[2]:
                        bad.append(f'{p.stem}/{p.name} bar {int(b // song.beats)} beat {b % song.beats:g}: {m % 12} over {name}')
    notes = sorted((b, b + d, m, p.stem + '/' + p.name) for p in song.parts for b, d, m in p.notes if d > .3)
    rubs = {}
    for i, (s, e, m, n) in enumerate(notes):
        for s2, e2, m2, n2 in notes[i + 1:]:
            if s2 >= e:
                break
            if n != n2 and min(e, e2) - s2 > .45 and (abs(m - m2) in (1, 13)):
                rubs.setdefault((n, n2), []).append(f'{s2:g}:{min(m, m2)}/{max(m, m2)}')
    return strong, bad, rubs


def wrap(x):
    k = int(PRE * SR)
    return np.concatenate([x[:, -k:], x, x[:, :k]], 1)


def encode(x, path, q, kbps):
    raw = np.clip(x.T, -1, 1).astype('<f4').tobytes()
    base = ['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-']
    subprocess.run(base + ['-c:a', 'libvorbis', '-q:a', str(q), str(path) + '.ogg'], input=raw, check=True)
    subprocess.run(base + ['-c:a', 'aac', '-b:a', f'{kbps}k', '-movflags', '+faststart', str(path) + '.m4a'], input=raw, check=True)


def picture(stems, path, title, bpm, beats):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from scipy import signal as sg
    fig, axes = plt.subplots(len(stems), 1, figsize=(15, 3.1 * len(stems)), squeeze=False)
    for ax, (name, x) in zip(axes[:, 0], stems.items()):
        f, t, S = sg.spectrogram(x.mean(0), SR, nperseg=4096, noverlap=4096 - 1024)
        ax.pcolormesh(t, f[1:], 10 * np.log10(S[1:] + 1e-12), vmin=-110, vmax=-45, cmap='magma', shading='auto', rasterized=True)
        ax.set_yscale('log')
        ax.set_ylim(35, 16000)
        ax.set_xticks(np.arange(0, x.shape[1] / SR, 60 / bpm * beats))
        ax.set_xticklabels(range(len(ax.get_xticks())), fontsize=7)
        ax.set_title(f'{title} {name}', fontsize=9, loc='left')
    fig.tight_layout()
    fig.savefig(path, dpi=70)
    plt.close(fig)


def work(args):
    name, check, png = args
    t0 = time.time()
    mod = importlib.import_module('songs.' + name)
    song = mod.build()
    song.meter = check
    names = list(dict.fromkeys(p.stem for p in song.parts))
    bus = getattr(mod, 'BUS', {})
    raw = {s: song.mixdown(s, **bus.get(s, {})) for s in names}
    lines = [f'== {name}  {song.bpm:.2f} bpm  {song.L / SR:.2f} s']
    if check:                               # how loud each part sits against the loudest of its stem
        for st in names:
            top = max(p.level for p in song.parts if p.stem == st)
            lines.append(f'   {st}: ' + ', '.join(f'{p.name} {p.level - top:.0f}' for p in song.parts if p.stem == st))
    region = set(names) == {'bed', 'lit', 'chase'}
    if region:
        goal = {**REGION_LUFS, **getattr(mod, 'LUFS', {})}
        x = {s: v * db(goal[s] - lufs(v)) for s, v in raw.items()}
        g, fix = balance(sum(x.values()), getattr(mod, 'BALANCE', .6))
        x = {s: spectral(v, g) for s, v in x.items()}
        x = {s: v * db(goal[s] - lufs(v)) for s, v in x.items()}
        trim = db(-18 - lufs(x['bed'] + x['lit']))
        x = {s: limit(v * trim, .42 if s != 'chase' else .46) for s, v in x.items()}
        combos = {'bed': ['bed'], 'lit': ['lit'], 'chase': ['chase'], 'bed+lit': ['bed', 'lit'], 'bed+chase': ['bed', 'chase'], 'all': ['bed', 'lit', 'chase']}
        for c, ss in combos.items():
            lines.append(f'   {c:10s} {stats(sum(x[s] for s in ss))}')
        files = {f'{name}_{s}': v for s, v in x.items()}
    else:
        v = raw[names[0]]
        g, fix = balance(v, getattr(mod, 'BALANCE', .6))
        v = spectral(v, g)
        goal = TRACK_LUFS.get(name, getattr(mod, 'LUFS', -17))
        for _ in range(2):
            v = limit(v * db(goal - lufs(v)), .84)
        x = {name: v}
        lines.append(f'   {name:10s} {stats(v)}')
        files = x
    lines.append(f'   master eq  {[round(float(v), 1) for v in fix]}')
    strong, bad, rubs = harmony(song)
    lines.append(f'   strong melody notes {strong}, outside the chord {len(bad)}: {bad[:8]}')
    lines += [f'   rub {a} x {b}: {len(v)} {v[:6]}' for (a, b), v in sorted(rubs.items(), key=lambda kv: -len(kv[1]))[:6]]
    if png:
        picture(x, Path(png) / f'{name}.png', name, song.bpm, song.beats)
    if not check:
        OUT.mkdir(parents=True, exist_ok=True)
        for f, v in files.items():
            stem = f.split('_')[-1]
            encode(wrap(v), OUT / f, getattr(mod, 'Q', {'bed': .6, 'lit': 1, 'chase': 1}.get(stem, 1.5)), {'bed': 64, 'lit': 72, 'chase': 72}.get(stem, 80))
    meta = {'length': round(song.L / SR, 6), 'pre': PRE, 'bpm': round(song.bpm, 4), 'beats': song.beats, 'bars': song.bars}
    lines.append(f'   {time.time() - t0:.1f} s')
    return name, meta, '\n'.join(lines)


def stings(check):
    """One-shots: no wrap, no loop"""
    mod = importlib.import_module('songs.stings')
    meta, lines = {}, ['== stings']
    for name, (x, goal) in mod.build().items():
        x = x * db(goal - lufs(x))
        x = limit(x, .8)
        x[:, -int(.05 * SR):] *= np.linspace(1, 0, int(.05 * SR))
        lines.append(f'   {name:14s} {x.shape[1] / SR:.2f} s {stats(x)}')
        if not check:
            OUT.mkdir(parents=True, exist_ok=True)
            encode(x, OUT / name, 2, 80)
        meta[name] = {'length': round(x.shape[1] / SR, 4), 'pre': 0, 'bpm': 0, 'sting': True}
    return meta, '\n'.join(lines)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('names', nargs='*')
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--jobs', type=int, default=3)
    ap.add_argument('--png')
    a = ap.parse_args()
    every = sorted(p.stem for p in (HERE / 'songs').glob('*.py') if not p.stem.startswith('_'))
    names = a.names or every
    index_file = OUT / 'index.json'
    index = json.loads(index_file.read_text('utf-8')) if index_file.exists() else {}
    if 'stings' in names:
        meta, text = stings(a.check)
        index.update(meta)
        print(text, flush=True)
    rest = [(n, a.check, a.png) for n in names if n != 'stings']
    if rest:
        with Pool(min(a.jobs, len(rest))) as pool:
            for name, meta, text in pool.imap_unordered(work, rest):
                index[name] = meta
                print(text, flush=True)
    if not a.check:
        index_file.write_text(json.dumps(dict(sorted(index.items())), indent=1), 'utf-8')

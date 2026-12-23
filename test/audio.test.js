import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REACH, placeAt, sliderGain } from '../src/audio/space.js';
import { ENGINES, createGears, familyOf, firingLoop } from '../src/audio/engine.js';
import { KEYS, penta, stingFor, tinkRun } from '../src/audio/keys.js';
import { ALIAS, SFX, render } from '../src/audio/sfx.js';
import { VOICES, syllable } from '../src/audio/voices.js';
import { PLACES, bedLevels } from '../src/audio/beds.js';
import { barLength, createMusic, nextBar } from '../src/audio/music.js';
import { createAudio } from '../src/audio/index.js';
import { loudness, peak } from '../src/audio/dsp.js';
import { CHARACTERS } from '../src/content/characters.js';
import { REGIONS } from '../src/content/regions.js';
import VEHICLES from '../src/content/vehicles.json';
import INDEX from '../public/audio/music/index.json';
import effectsSource from '../src/app/effects.js?raw';

// --- a pretend sound card -------------------------------------------------------------------
function fakeContext() {
    const ctx = { currentTime: 0, sampleRate: 44100, state: 'running', sources: [], made: 0 };
    const param = (v = 0) => ({ value: v, log: [], setValueAtTime(x, t) { this.value = x; this.log.push(['set', x, t]); }, setTargetAtTime(x, t, c) { this.target = x; this.log.push(['to', x, t, c]); }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
    const node = (extra = {}) => { ctx.made++; return { outs: [], connect(n) { this.outs.push(n); return n; }, disconnect() { this.outs = []; }, ...extra }; };
    const source = (extra) => { const s = node({ start(when = 0, offset = 0) { this.started = when; this.offset = offset; }, stop(when = 0) { this.stopped = when; }, ...extra }); ctx.sources.push(s); return s; };
    Object.assign(ctx, {
        destination: node(),
        createGain: () => node({ gain: param(1) }),
        createBiquadFilter: () => node({ frequency: param(350), Q: param(1), gain: param(0) }),
        createStereoPanner: () => node({ pan: param(0) }),
        createDynamicsCompressor: () => node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
        createWaveShaper: () => node(),
        createConvolver: () => node(),
        createOscillator: () => source({ frequency: param(440) }),
        createBufferSource: () => source({ playbackRate: param(1) }),
        createBuffer: (n, length, sampleRate) => { const d = Array.from({ length: n }, () => new Float32Array(length)); return { duration: length / sampleRate, sampleRate, length, numberOfChannels: n, getChannelData: (i) => d[i] }; },
        resume: () => { ctx.state = 'running'; return Promise.resolve(); },
        suspend: () => { ctx.state = 'suspended'; return Promise.resolve(); },
    });
    return ctx;
}
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

describe('space', () => {
    const ear = { x: 100, y: 100 };
    it('pans, fades and is silent far away', () => {
        expect(placeAt(ear, undefined, undefined)).toMatchObject({ pan: 0, gain: 1 });
        expect(placeAt(ear, 100, 100)).toMatchObject({ pan: 0, gain: 1 });
        expect(placeAt(ear, 300, 100).pan).toBeGreaterThan(0.2);
        expect(placeAt(ear, -100, 100).pan).toBeLessThan(-0.2);
        expect(placeAt(ear, 100 + REACH, 100).gain).toBe(0);
        let last = 2;
        for (let d = 0; d <= 800; d += 50) { const p = placeAt(ear, 100, 100 + d); expect(p.gain).toBeLessThanOrEqual(last); last = p.gain; expect(Math.abs(p.pan)).toBeLessThanOrEqual(0.8); }
        expect(placeAt(ear, NaN, 3).gain).toBe(1);
    });
    it('sliders: off is off, the default is 1', () => {
        expect(sliderGain(0, 0.7)).toBe(0);
        expect(sliderGain(0.7, 0.7)).toBe(1);
        expect(sliderGain(1, 0.7)).toBeGreaterThan(1);
    });
});

describe('engine', () => {
    const drive = (s, seconds, input) => { const trace = []; for (let t = 0; t < seconds; t += 1 / 60) { const v = typeof input === 'function' ? input(t) : input; s.update(1 / 60, v); trace.push({ gear: s.gear, revs: s.revs, load: s.load }); } return trace; };
    it('climbs through the gears, never two at once, and settles', () => {
        const s = createGears(5), t = drive(s, 6, (x) => ({ speed: Math.min(1, x / 0.75), load: 1 }));
        expect(s.gear).toBe(4);
        const shifts = t.map((x, i) => (i && x.gear !== t[i - 1].gear ? i : -1)).filter((i) => i > 0);
        expect(shifts).toHaveLength(4);
        for (let i = 1; i < shifts.length; i++) expect(shifts[i] - shifts[i - 1]).toBeGreaterThan(28);
        const end = t.slice(-60).map((x) => x.revs);
        expect(Math.max(...end) - Math.min(...end)).toBeLessThan(0.01);
        expect(end[0]).toBeLessThan(0.8); // cruising is calmer than climbing
        for (const x of t) { expect(x.revs).toBeGreaterThanOrEqual(0); expect(x.revs).toBeLessThanOrEqual(1.13); }
    });
    it('comes back to idle and does not hunt between gears', () => {
        const s = createGears(5);
        drive(s, 4, { speed: 1, load: 1 });
        drive(s, 3, { speed: 0, load: 0 });
        expect(s.gear).toBe(0);
        expect(s.revs).toBeLessThan(0.02);
        for (let v = 0.1; v <= 1.05; v += 0.05) {
            const c = createGears(5); drive(c, 5, { speed: v, load: 0.8 });
            expect(new Set(drive(c, 4, { speed: v, load: 0.8 }).map((x) => x.gear)).size).toBe(1);
        }
    });
    it('survives nonsense', () => { const s = createGears(5); s.update(1 / 60, { speed: NaN, load: undefined }); s.update(0, {}); expect(Number.isFinite(s.revs)).toBe(true); });
    it('knows every vehicle, and the ones with a character', () => {
        for (const k in VEHICLES) expect(ENGINES[familyOf(k)]).toBeTruthy();
        expect(['wren', 'orchid', 'anvil', 'hotrod', 'kei', 'tuktuk', 'plough', 'bigrig', 'flamingo', 'racer'].map(familyOf)).toEqual(['six', 'soft', 'v8', 'v8', 'putter', 'putter', 'diesel', 'diesel', 'tight', 'tight']);
        for (const f in ENGINES) {
            expect(ENGINES[f].hz[1]).toBeLessThan(240);
            const { data } = firingLoop(ENGINES[f]);
            expect(data.every(Number.isFinite)).toBe(true);
        }
    });
});

describe('keys', () => {
    it('has a key and a sting for every region, all files exist', () => {
        for (const r of REGIONS) {
            expect(KEYS[r.id]).toBeTruthy();
            for (const s of ['lit', 'job', 'region', 'fail']) { const g = stingFor(s, r.id); expect(INDEX[g.file]).toBeTruthy(); expect(g.rate).toBeGreaterThan(0.78); expect(g.rate).toBeLessThan(1.27); }
        }
        // The variants are written in A, C and F: after moving, each must land on the region's home note
        const written = { a: 9, c: 0, f: 5 };
        for (const k in KEYS) expect((written[KEYS[k].lit[0]] + KEYS[k].lit[1] - KEYS[k].home + 24) % 12).toBe(0);
    });
    it('lamps climb and come home', () => {
        for (let i = 0; i < 50; i++) { const run = tinkRun(Math.random); expect(run).toHaveLength(11); expect(penta(run.at(-1)) % 12).toBe(0); expect(run[8]).toBeGreaterThan(run[0]); }
    });
});

describe('effects', () => {
    it('knows every name the game plays', () => {
        const names = [...effectsSource.matchAll(/audio\.play\(([^;]*?)\)/g)].flatMap((m) => [...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]));
        expect(names.length).toBeGreaterThan(30);
        for (const n of [...names, 'thunder', 'ui_move', 'ui_select', 'ui_back', 'ui_no', 'ui_open', 'ui_next', 'ui_learnt', 'ui_on']) expect(n === 'power' || !!SFX[ALIAS[n] ?? n], n).toBe(true);
        for (const a in ALIAS) expect(SFX[ALIAS[a]] || ALIAS[a] === 'power', a).toBeTruthy();
    });
    it('are clean: finite, below full scale, at their level, silent at both ends', () => {
        for (const n in SFX) for (const ch of [render(n, 0)]) {
            expect(Math.abs(loudness(ch) - SFX[n].db), n).toBeLessThan(2.2);
            for (const b of ch) { expect(peak(b), n).toBeLessThan(0.96); expect(peak(b), n).toBeGreaterThan(0.01); expect(Math.abs(b[0]), n).toBeLessThan(1e-6); expect(Math.abs(b.at(-1)), n).toBeLessThan(1e-3); }
        }
    });
    it('everybody who talks has a voice of their own', () => {
        const pitch = new Set();
        for (const who in CHARACTERS) { expect(VOICES[who], who).toBeTruthy(); pitch.add(VOICES[who].f); expect(peak(syllable(who, 1)[0])).toBeGreaterThan(0.01); }
        expect(pitch.size).toBe(Object.keys(CHARACTERS).length);
        expect(syllable('nobody', 0)[0].length).toBeGreaterThan(100);
    });
});

describe('beds', () => {
    it('every region has one; rain empties the terraces', () => {
        for (const r of REGIONS) expect(PLACES[r.id]).toBeTruthy();
        expect(bedLevels('old', { lit: false }).crowd).toBe(0);
        expect(bedLevels('old', { lit: true }).crowd).toBeGreaterThan(bedLevels('old', { lit: true, rain: 1 }).crowd);
        expect(bedLevels('nowhere', { rain: NaN }).rain).toBe(0);
    });
});

describe('music', () => {
    let ctx, m, loads, gate;
    const buffer = (name) => ({ name, sampleRate: 44100, duration: (INDEX[name.replace(/_(bed|lit|chase)$/, '')] ?? { length: 3 }).length + 0.5 });
    const setup = (load) => {
        ctx = fakeContext(); loads = []; gate = {};
        m = createMusic({ index: async () => INDEX, load: load ?? (async (n) => { loads.push(n); if (gate[n]) await gate[n]; return buffer(n); }) });
    };
    const run = async (seconds) => { for (let t = 0; t < seconds; t += 1 / 60) { m.tick(1 / 60); ctx.currentTime += 1 / 60; if (Math.round(t * 60) % 6 === 0) await settle(); } };
    const playing = () => ctx.sources.filter((s) => s.started !== undefined && (s.stopped === undefined || s.stopped > ctx.currentTime)).map((s) => s.buffer.name);
    beforeEach(() => setup());

    it('remembers wishes made before the first click', async () => {
        m.region('old'); m.mix({ bed: 1, lit: 0, chase: 0 });
        await run(0.2);
        expect(ctx.sources).toHaveLength(0);
        m.attach(ctx, ctx.destination);
        await run(1);
        expect(playing().sort()).toEqual(['old_bed', 'old_chase', 'old_lit']);
    });
    it('three stems start on the same sample and loop the same stretch', async () => {
        m.attach(ctx, ctx.destination); m.region('docks'); await run(1);
        const s = ctx.sources, at = (x) => (x.started - x.offset).toFixed(5);
        expect(s).toHaveLength(3);
        expect(new Set(s.map(at)).size).toBe(1);
        for (const x of s) { expect(x.loop).toBe(true); expect(x.loopStart).toBeCloseTo(0.25, 4); expect(x.loopEnd - x.loopStart).toBeCloseTo(INDEX.docks.length, 4); }
    });
    it('a stem that arrives late joins in place', async () => {
        let open; m.attach(ctx, ctx.destination); gate.old_lit = new Promise((r) => { open = r; });
        m.region('old'); await run(3);
        expect(playing()).not.toContain('old_lit');
        open(); await run(1);
        const [bed, lit] = ['old_bed', 'old_lit'].map((n) => ctx.sources.find((s) => s.buffer.name === n));
        expect(lit.started - (lit.offset - lit.loopStart)).toBeCloseTo(bed.started - (bed.offset - bed.loopStart), 4);
    });
    it('changes region on a bar line, not for a glance over the border, and picks up where it left off', async () => {
        m.attach(ctx, ctx.destination); m.region('old'); await run(5);
        const t0 = m.state().since;
        m.region('docks'); await run(0.3); m.region('old'); await run(4);
        expect(m.state().playing).toBe('old');
        m.region('docks'); await run(5);
        expect(m.state().playing).toBe('docks');
        const start = ctx.sources.find((s) => s.buffer.name === 'docks_bed').started, bars = (start - t0) / barLength(INDEX.old);
        expect(Math.abs(bars - Math.round(bars))).toBeLessThan(0.001);
        expect(playing().sort()).toEqual(['docks_bed', 'docks_chase', 'docks_lit']);
        await run(3); m.region('old'); await run(6);
        const back = ctx.sources.filter((s) => s.buffer.name === 'old_bed').at(-1), bar = (back.offset - back.loopStart) / barLength(INDEX.old);
        expect(bar).toBeGreaterThan(1);
        expect(Math.abs(bar - Math.round(bar))).toBeLessThan(0.001);
    });
    it('tracks take over and hand back', async () => {
        m.attach(ctx, ctx.destination); m.region('old'); await run(3);
        m.track('boss'); await run(2);
        expect(playing()).toEqual(['boss']);
        m.region('neon'); await run(1);
        expect(playing()).toEqual(['boss']);
        m.track(null); await run(4);
        expect(playing().sort()).toEqual(['neon_bed', 'neon_chase', 'neon_lit']);
    });
    it('keeps two regions in memory', async () => {
        m.attach(ctx, ctx.destination);
        for (const r of ['old', 'docks', 'frost', 'foundry']) { m.region(r); await run(6); }
        const held = m.state().bank.map((b) => b.split('_')[0]);
        expect(new Set(held)).toEqual(new Set(['frost', 'foundry']));
    });
    it('fades stems only when the mix changes', async () => {
        m.attach(ctx, ctx.destination); m.region('old'); m.mix({ bed: 1, lit: 0, chase: 0 }); await run(2);
        const chase = ctx.sources.find((s) => s.buffer.name === 'old_chase').outs[0].gain, n = chase.log.length;
        for (let i = 0; i < 60; i++) { m.mix({ bed: 1, lit: 0, chase: 0 }); await run(1 / 60); }
        expect(chase.log.length).toBe(n);
        m.mix({ bed: 1, lit: 0, chase: 1 }); await run(0.1);
        expect(chase.log.length).toBe(n + 1);
        expect(chase.log.at(-1)[3]).toBeLessThan(0.15); // in fast
        m.mix({ bed: 1, lit: 0, chase: 0 }); await run(0.1);
        expect(chase.log.at(-1)[3]).toBeGreaterThan(0.6); // out slowly
    });
    it('a missing file is a silence, not an error; the old music plays on', async () => {
        setup(async (n) => { if (/boss|frost_bed/.test(n)) throw new Error('404'); return buffer(n); });
        m.attach(ctx, ctx.destination); m.region('old'); await run(2);
        m.track('boss'); await run(3);
        expect(playing()).toContain('old_bed');
        m.track(null); m.region('frost'); await run(4);
        expect(playing()).toContain('old_bed');
        m.sting('nonsense'); m.sting('lit'); await run(1);
    });
    it('knows its bar lines', () => {
        const q = { length: 16, bars: 8 };
        expect(nextBar(1, q, 1)).toBe(1); expect(nextBar(1, q, 1.1)).toBe(3); expect(nextBar(1, q, 20.9)).toBe(21);
    });
});

describe('createAudio', () => {
    afterEach(() => { vi.unstubAllGlobals(); });
    const everything = (a) => {
        a.listener.x = 5; a.unlock(); a.setVolumes({ music: 0.5, sfx: 0.5 }); a.setVolumes(); a.play('crash_l', { x: 1, y: 2, vol: 1 }); a.play('power', { x: 0, y: 0 }); a.play('no such sound'); a.play('toString'); a.play(undefined);
        a.play('tink', { x: 0, y: 0 }); a.play('ui_move'); a.play('land', null); a.talk('moss'); a.talk(undefined); a.siren(0.5, 10, 10); a.siren(0); a.ambient('docks', { rain: 0.5, wind: 0.2, lit: true }); a.ambient('nowhere'); a.duck(0.6); a.pause(true); a.pause(false);
        a.engine.set({ on: true, speed: 0.5, load: 1, boost: true, skid: 1, kind: 'anvil', quiet: false }); a.music.region('old'); a.music.mix({ bed: 1 }); a.music.track('title'); a.music.track(null); a.music.sting('lit'); a.update(1 / 60); a.update(NaN); a.update();
    };
    it('does nothing, quietly, without Web Audio', () => { const a = createAudio({ base: '/audio/' }); expect(() => everything(a)).not.toThrow(); expect(a.ctx).toBe(null); });
    it('runs with one, and goes quiet when nothing changes', async () => {
        const ctx = fakeContext();
        vi.stubGlobal('AudioContext', function AudioContext() { return ctx; });
        const warn = vi.spyOn(console, 'warn');
        const a = createAudio({ loader: async (n) => (n === 'index' ? INDEX : { name: n, sampleRate: 44100, duration: 40 }) });
        everything(a);
        const step = async (n) => { for (let i = 0; i < n; i++) { a.engine.set({ on: true, speed: 0.5, load: 1, boost: false, skid: 0, kind: 'anvil' }); a.siren(0.4, 50, 0); a.ambient('docks', { rain: 0.5, wind: 0.2, lit: true }); a.music.region('old'); a.music.mix({ bed: 1, lit: 0, chase: 0 }); a.update(1 / 60); ctx.currentTime += 1 / 60; if (i % 10 === 0) await settle(); } };
        await step(300);
        // The whole city at once must not become eighty explosions
        const quiet = ctx.sources.length;
        for (let i = 0; i < 80; i++) { a.play('power', { x: 50 * i, y: 0 }); ctx.currentTime += 0.01; }
        expect(ctx.sources.length - quiet).toBeLessThan(50);
        const made = ctx.made;
        await step(300);
        expect(ctx.made).toBe(made); // a steady drive creates no nodes at all
        expect(a.state().music.playing).toBe('old');
        expect(warn).not.toHaveBeenCalled();
    });
});

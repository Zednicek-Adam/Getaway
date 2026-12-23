// Everything you hear. createAudio() is called once; every method may be called at any time, every frame, before the first
// click, without Web Audio and without files, and never throws.
//
//   music ─ muffle ─ duck ─ dip under stings ┐
//   stings ──────────────────────────────────┴─ music slider ┐
//   effects ─ pan ─────────┬──────────────── effects slider ─┤
//   engine, siren, beds ─ menu fade ─┬────── effects slider ─┼─ limiter ─ soft ceiling ─ speakers
//   echo of the street  <─ sends ────┘                       ┘
import { ALIAS, SFX, render } from './sfx.js';
import { TAKES, syllable, voiceOf } from './voices.js';
import { createEngine } from './engine.js';
import { createBeds } from './beds.js';
import { createMusic } from './music.js';
import { createPainter } from './painter.js';
import { keyOf, penta, tinkRun } from './keys.js';
import { REACH, placeAt, sliderGain } from './space.js';
import { biquad, clamp, gain, knob, toBuffer } from './util.js';

const NORMAL = { music: 0.7, sfx: 0.9 }; // where the sliders stand by default
const BUSY = 34; // one-shots at a time
const LIMIT = { threshold: -9, knee: 6, ratio: 14, attack: 0.002, release: 0.14 };
const TRIM = 0.62; // takes back what the browser's limiter adds on its own
// Drawn ahead of time, most urgent first, so the first crash does not cost a frame
const FIRST = ['ui_move', 'ui_select', 'ui_next', 'ui_back', 'ui_open', 'boost', 'crash_s', 'crash_m', 'smash_wood', 'land', 'power_chunk', 'power_hum', 'tink', 'crash_l', 'smash_metal', 'smash_glass', 'smash_soft', 'nearmiss', 'item', 'radio', 'horn', 'hey', 'spotted', 'lost', 'done', 'pop', 'checkpoint'];

export function createAudio({ base = '/audio/', loader } = {}) {
    let ctx = null, dead = false, unlocked = false, paused = false, ducked = 0, hidden = false;
    let N = null, engine = null, beds = null, siren = null, painter = null;
    const vol = { music: NORMAL.music, sfx: NORMAL.sfx };
    const listener = { x: 0, y: 0 };
    const drawn = {}, last = {}, turn = {}, blips = {};
    let voices = 0, talkAt = 0, talkStep = 0, tinkAt = -9, tinkStep = 0, run = null, warmed = false;

    const music = createMusic({
        load: loader ?? loadFile,
        index: async () => (loader ? loader('index') : (await fetch(`${base}music/index.json`)).json()),
    });

    let ext = null;
    async function loadFile(name) {
        ext ??= document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'm4a';
        const get = async (e) => {
            const res = await fetch(`${base}music/${name}.${e}`);
            if (!res.ok) throw new Error(`${name} ${res.status}`);
            return ctx.decodeAudioData(await res.arrayBuffer());
        };
        try { return await get(ext); } catch (e) {
            if (ext !== 'ogg') throw e;
            const b = await get('m4a'); // says it knows Vorbis, does not
            ext = 'm4a';
            return b;
        }
    }

    function build() {
        const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!Ctx) { dead = true; return; }
        try { ctx = new Ctx({ latencyHint: 'interactive', sampleRate: 44100 }); } catch { ctx = new Ctx(); }
        const lid = ctx.createDynamicsCompressor();
        for (const k in LIMIT) lid[k].value = LIMIT[k];
        // The last word: whatever gets past the limiter is rounded off below full scale
        const ceiling = ctx.createWaveShaper(), curve = new Float32Array(2049);
        for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
        ceiling.curve = curve;
        const master = gain(ctx, 1, ctx.destination);
        lid.connect(gain(ctx, TRIM * 0.5, ceiling));
        ceiling.connect(master);
        const musicOut = gain(ctx, 1, lid), sfxOut = gain(ctx, 1, lid), world = gain(ctx, 1, sfxOut), loops = gain(ctx, 1, world);
        // The street: two walls, not a cathedral
        const room = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let c = 0; c < 2; c++) {
            const d = ir.getChannelData(c), gap = Math.floor(ctx.sampleRate * (0.011 + c * 0.004));
            let lp = 0;
            for (let i = gap; i < len; i++) { const x = (i - gap) / (len - gap); lp += (Math.random() * 2 - 1 - lp) * (0.5 * (1 - x) ** 2 + 0.05); d[i] = lp * (1 - x) ** 3.4; }
        }
        room.buffer = ir;
        const tail = biquad(ctx, 'highpass', 190, 0.7);
        room.connect(tail);
        tail.connect(gain(ctx, 0.8, sfxOut));
        const hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), h = hiss.getChannelData(0);
        for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
        N = { master, sfxOut, world, loops, room, music: knob(musicOut.gain, 1), sfx: knob(sfxOut.gain, 1), loopLevel: knob(loops.gain, 1), worldLevel: knob(world.gain, 1) };
        painter = createPainter();
        warm();
        engine = createEngine(ctx, loops, room, hiss, shot, painter);
        beds = createBeds(ctx, loops, painter);
        siren = createSiren();
        music.attach(ctx, musicOut);
        levels();
    }

    function levels() {
        if (!N) return;
        const t = ctx.currentTime;
        N.music(sliderGain(vol.music, NORMAL.music) * 0.86, t, 0.03);
        N.sfx(sliderGain(vol.sfx, NORMAL.sfx), t, 0.03);
        N.loopLevel(paused ? 0 : 1 - 0.45 * ducked, t, 0.1);
    }

    const live = () => ctx && ctx.state === 'running' && vol.sfx > 0;

    function take(name) {
        const n = SFX[name].n ?? 1;
        let v = Math.floor(Math.random() * n);
        if (n > 1 && v === turn[name]) v = (v + 1) % n;
        turn[name] = v;
        return paint(name, v);
    }
    const paint = (name, v) => (drawn[name] ??= [])[v] ??= toBuffer(ctx, render(name, v));

    // One sound, once. Everything that is not a loop goes through here
    function shot(name, { x, y, vol: level = 1, rate = 1, when = 0, pan } = {}) {
        const s = SFX[name];
        if (!live() || !s) return;
        const at = placeAt(listener, x, y, s.reach ?? REACH), v = level * at.gain;
        if (!(v > 0.01) || voices > BUSY) return;
        let r = rate * (s.key ? 2 ** (keyOf(music.key).home / 12) : 1);
        if (s.vary) r *= 2 ** ((Math.random() * 2 - 1) * s.vary / 12);
        play1(take(name), { v, rate: r, when, pan: pan ?? at.pan, cut: at.cut, wet: (s.wet ?? 0) * (1 + (1 - at.gain)), ui: name.startsWith('ui_') });
    }

    function play1(buffer, { v, rate, when = 0, pan = 0, cut = 20000, wet = 0, ui = false }) {
        const src = ctx.createBufferSource(), g = gain(ctx, v), side = pan ? ctx.createStereoPanner() : null;
        src.buffer = buffer;
        src.playbackRate.value = rate;
        let node = src;
        if (cut < 14000) node = node.connect(biquad(ctx, 'lowpass', cut, 0.5));
        node = node.connect(g);
        if (side) { side.pan.value = pan; node = node.connect(side); }
        node.connect(ui ? N.sfxOut : N.world);
        if (wet > 0.01) node.connect(gain(ctx, wet, N.room));
        voices++;
        src.onended = () => { voices--; node.disconnect(); };
        src.start(when);
    }

    // The moment the whole game is about: handle, contactor, current, and the lamps of the block one after another
    function power(o) {
        const t = ctx.currentTime, soft = o.vol ?? 1, home = keyOf(music.key).home;
        if (run && t - run.at < 1.2) { // many blocks at once: breakers falling in a row through the city, one lamp each
            if (t - run.last < 0.09) return;
            run.last = t;
            run.step = (run.step + 1) % 10;
            shot('power_chunk', { ...o, vol: soft * 0.4, rate: 1 + run.step * 0.012 });
            tink({ x: o.x, y: o.y, when: t + 0.16, step: run.step, vol: soft * 0.8, home });
            run.at = Math.max(run.at, t - 0.6);
            return;
        }
        shot('power_chunk', o);
        shot('power_hum', { ...o, when: t + 0.17 });
        const n = 11, steps = tinkRun(Math.random, n);
        run = { at: t, last: t, step: 0, until: t + 2.4 };
        for (let k = 0; k < n; k++) {
            // The light runs outwards and picks up speed, so the lamps come quicker and quicker
            const at = 0.36 + 1.5 * (k / (n - 1)) ** 0.8 + (Math.random() - 0.5) * 0.05;
            tink({ when: t + at, step: steps[k], vol: soft * (0.75 + Math.random() * 0.3) * (k === n - 1 ? 1.15 : 1), pan: (Math.random() * 2 - 1) * (0.25 + 0.55 * k / n), home });
        }
    }
    function tink({ when = 0, step, vol: v = 1, x, y, pan, home = keyOf(music.key).home }) {
        const cents = 1 + (Math.random() - 0.5) * 0.004; // no two lamps are quite the same
        shot('tink', { x, y, pan, when, vol: v * (1 - 0.03 * step), rate: 2 ** ((penta(step) + (home > 2 ? home - 12 : home)) / 12) * cents });
    }

    function createSiren() {
        // Two rounded voices a fifth apart rise and fall between notes of the key, behind a wall
        const cut = biquad(ctx, 'lowpass', 900, 0.6), level = gain(ctx, 0), side = ctx.createStereoPanner();
        cut.connect(level).connect(side).connect(N.loops);
        side.connect(gain(ctx, 0.4, N.room));
        let osc = null, phase = 0, worn = 0, px = 0, py = 0, drift = 0, off = 0;
        const set = { level: knob(level.gain, 0), cut: knob(cut.frequency, 900), pan: knob(side.pan, 0) };
        const want = { level: 0, x: 0, y: 0 };
        return {
            want,
            update(dt) {
                const t = ctx.currentTime, on = want.level > 0.02;
                if (!on) {
                    if (!osc) return;
                    set.level(0, t, 0.35);
                    off += dt;
                    worn = Math.max(0, worn - dt * 0.4);
                    if (off > 2) { osc.forEach((o) => o.stop()); osc = null; worn = 0; }
                    return;
                }
                off = 0;
                if (!osc) {
                    osc = [['sine', 0.45], ['triangle', 0.8]].map(([type, a]) => { const o = ctx.createOscillator(); o.type = type; o.connect(gain(ctx, a, cut)); o.start(); return o; });
                    phase = 0; px = want.x; py = want.y;
                }
                const near = clamp(want.level), dist = Math.hypot(want.x - listener.x, want.y - listener.y), was = Math.hypot(px - listener.x, py - listener.y);
                // Coming closer it is a shade sharp, leaving a shade flat. A jump means another car took over
                const v = Math.abs(dist - was) < 60 && dt > 0 ? clamp((was - dist) / dt / 400, -1, 1) : 0;
                drift += (v - drift) * Math.min(1, dt * 3);
                px = want.x; py = want.y;
                phase += dt * (0.2 + 0.14 * near ** 2);
                const swing = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2), home = keyOf(music.key).home;
                const low = 440 * 2 ** ((((home + 12) % 12) + 60 - 5 - 69) / 12); // from the fifth below home ...
                const f = low * 2 ** (swing ** 0.8 * 7 / 12) * (1 + drift * 0.035); // ... up a fifth and back
                osc[0].frequency.setTargetAtTime(f, t, 0.03);
                osc[1].frequency.setTargetAtTime(f * 1.5, t, 0.03);
                // After a few seconds the player knows. It steps back and leaves the stage to the music
                worn = Math.min(1, worn + dt / 7);
                set.level(0.15 * near ** 1.5 * (1 - 0.5 * worn) * (0.75 + 0.25 * swing), t, 0.12);
                set.cut(450 + 900 * near, t, 0.15);
                set.pan(clamp((want.x - listener.x) / 460, -0.75, 0.75), t, 0.15);
            },
        };
    }

    // Have everything drawn in the background, the most urgent first
    function warm() {
        const get = (name, v) => painter.ask('sfx', name, v, (r) => { (drawn[name] ??= [])[v] ??= toBuffer(ctx, r.channels); });
        for (const name of [...FIRST, ...Object.keys(SFX).filter((n) => !FIRST.includes(n))]) for (let v = 0; v < (SFX[name].n ?? 1); v++) get(name, v);
    }

    // Wrap what the game calls: sound must never be the reason that something stops
    const safe = (fn) => (...args) => { if (dead) return undefined; try { return fn(...args); } catch (e) { if (!safe.told) { safe.told = true; console.warn('audio:', e); } return undefined; } };

    const special = {
        power,
        tink(o) {
            // Lamps lit one after another climb the scale; a lone one starts it again
            const t = ctx.currentTime;
            tinkStep = t - tinkAt < 0.9 ? tinkStep + (Math.random() < 0.72 ? 1 : -1) : Math.floor(Math.random() * 3);
            if (tinkStep > 9) tinkStep = 5;
            tinkAt = t;
            tink({ ...o, step: tinkStep, vol: (o.vol ?? 1) * (run && t < run.until ? 0.55 : 0.9) });
        },
    };

    const a = {
        listener,
        unlock: safe(() => {
            unlocked = true;
            if (!ctx) build();
            if (!ctx) return;
            if (ctx.state !== 'running' && !hidden) ctx.resume?.()?.catch?.(() => {});
            if (!warmed) { warmed = true; music.warm(); }
        }),
        setVolumes: safe((v = {}) => {
            for (const k of ['music', 'sfx']) if (Number.isFinite(v[k])) vol[k] = clamp(v[k]);
            levels();
        }),
        play: safe((name, o) => {
            if (!live()) return;
            if (Object.hasOwn(ALIAS, name)) name = ALIAS[name];
            const t = ctx.currentTime;
            if (!Object.hasOwn(special, name) && !Object.hasOwn(SFX, name)) return;
            // The same thing twice within a blink is one thing
            const since = t - (last[name] ?? -9);
            if (since < (SFX[name]?.gap ?? 0.035)) return;
            last[name] = t;
            const p = { x: o?.x, y: o?.y, vol: Number.isFinite(o?.vol) ? clamp(o.vol, 0, 2) : 1, rate: Number.isFinite(o?.rate) && o.rate > 0 ? clamp(o.rate, 0.25, 4) : 1 };
            if (since < 0.3) p.vol *= 0.72; // a row of fences is a rattle, not ten explosions
            if (Object.hasOwn(special, name)) special[name](p); else shot(name, p);
        }),
        talk: safe((who) => {
            if (!live()) return;
            const t = ctx.currentTime;
            if (t - talkAt < 0.045) return;
            talkStep = t - talkAt > 0.4 ? 0 : talkStep + 1; // a new sentence starts high and settles
            talkAt = t;
            const set = blips[who] ??= [];
            let k = Math.floor(Math.random() * TAKES);
            if (k === turn[`talk${who}`]) k = (k + 1) % TAKES;
            turn[`talk${who}`] = k;
            set[k] ??= toBuffer(ctx, syllable(who, k));
            play1(set[k], { v: 0.85 + Math.random() * 0.2, rate: 1.04 - Math.min(0.07, talkStep * 0.003) + (Math.random() - 0.5) * 0.03, wet: voiceOf(who).radio ? 0 : 0.05, ui: true });
        }),
        siren: safe((level, x, y) => {
            if (!siren) return;
            siren.want.level = clamp(level);
            if (level > 0) { siren.want.x = x || 0; siren.want.y = y || 0; }
        }),
        ambient: safe((region, s) => { beds?.set(region, s); }),
        duck: safe((v) => { v = clamp(v); if (v === ducked) return; ducked = v; music.duck(v); levels(); }),
        // A menu is open: the world falls silent, the music goes next door, buttons still click
        pause: safe((v) => { v = !!v; if (v === paused) return; paused = v; music.pause(v); levels(); }),
        update: safe((dt) => {
            if (!ctx) { music.tick(Number.isFinite(dt) ? dt : 0); return; }
            dt = clamp(dt, 0, 0.1);
            music.tick(dt);
            if (ctx.state !== 'running') return;
            engine.update(dt);
            siren.update(dt);
            beds.update();
        }),
        engine: { set: safe((s) => { if (engine) engine.set(s); }) },
        music: { region: safe(music.region), mix: safe((v) => music.mix(v ?? {})), track: safe(music.track), sting: safe(music.sting) },

        // --- for the workbench and the tests
        get ctx() { return ctx; },
        get master() { return N?.master ?? null; },
        get nodes() { return N; },
        names: [...Object.keys(SFX), 'power'],
        state: () => ({ ctx: ctx?.state ?? null, voices, paused, ducked, revs: engine?.revs, gear: engine?.gear, beds: beds ? Object.keys(beds.live) : [], music: music.state() }),
    };

    // The first touch of anything wakes it, even if a menu keeps the event to itself
    if (typeof window !== 'undefined') for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) window.addEventListener(e, () => { if (ctx?.state !== 'running') a.unlock(); }, { capture: true, passive: true });

    // Nobody looks, nobody hears
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', safe(() => {
        hidden = document.hidden;
        if (!ctx) return;
        if (hidden) ctx.suspend(); else if (unlocked) ctx.resume();
    }));
    return a;
}

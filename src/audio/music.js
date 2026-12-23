// The soundtrack. A region is three recordings of one piece (bed, lit, chase) that run from one clock and only change in
// level; a track is one recording. Every file is `pre` seconds of its own end, the loop, then its start again, so looping
// pre .. pre+length has no seam.
//
// Callers say what they want as often as they like; tick() works out what has to happen. Nothing here throws: a file that
// is missing is simply not heard.
import { stingFor } from './keys.js';
import { gain, biquad, knob } from './util.js';

export const STEMS = ['bed', 'lit', 'chase'];
const LEVEL = { bed: 0.92, lit: 0.85, chase: 0.95 };
const TRACK_LEVEL = { title: 0.85, boss: 0.86, finale: 0.84, dawn: 0.9, garage: 0.85 };
// Seconds a stem takes to come and to go
const FADE = { bed: [0.8, 1.2], lit: [1.4, 2], chase: [0.4, 2] };
const STING = { lit: [0.82, 0.5, 2.6], job: [0.8, 0.6, 1.8], region: [0.95, 0.26, 4.2], fail: [0.85, 0.22, 2.4] }; // level, music under it, seconds
const SETTLE = 0.7; // drive along a border and the band does not change its mind every second
const HARD = new Set(['boss', 'finale']); // these start on the spot
const CLEAR = new Set(['title', 'garage', 'dawn']); // a menu does not muffle its own music
const MARGIN = 0.18;

export const barLength = (m) => m.length / (m.bars || 8);
// First bar line of a piece that began at t0, at or after t
export const nextBar = (t0, m, t) => { const b = barLength(m); return t0 + Math.ceil((t - t0) / b - 1e-6) * b; };
export const phaseAt = (t0, m, t) => (((t - t0) % m.length) + m.length) % m.length;

export function createMusic({ load, index = async () => null }) {
    const want = { region: null, since: 0, track: null, mix: { bed: 1, lit: 0, chase: 0 } };
    const bank = new Map(); // file -> {buffer, state, at}
    const places = {}; // where each region left off
    let ctx = null, meta = null, asked = false, clock = 0;
    let bus = null, stingBus = null, deck = null, settled = null, plan = null, paused = false, muffle = null, duck = null, dip = null, lastSting = {};
    const recent = [], fading = [];

    const filesOf = (name, region) => (region ? STEMS.map((s) => `${name}_${s}`) : [name]);
    // Everything lands on whole samples: between two of them the browser has to guess, and the treble goes dull
    const snap = (t, rate = ctx.sampleRate) => Math.round(t * rate) / rate;
    function info(name, buffer) {
        const m = meta?.[name] ?? { length: buffer.duration, pre: 0, bars: 8 }, r = buffer.sampleRate;
        return { ...m, pre: snap(m.pre, r), length: snap(m.length, r) };
    }

    function fetchFile(file) {
        let f = bank.get(file);
        if (f && (f.state !== 'failed' || clock - f.at < 20)) return f;
        f = { state: 'loading', buffer: null, at: clock };
        bank.set(file, f);
        Promise.resolve().then(() => load(file, ctx)).then((b) => { f.buffer = b; f.state = b ? 'ready' : 'failed'; }).catch(() => { f.state = 'failed'; f.at = clock; });
        return f;
    }

    // Two regions and two tracks stay in memory, the rest is let go
    function remember(name, region) {
        const i = recent.findIndex((r) => r.name === name);
        if (i >= 0) recent.splice(i, 1);
        recent.unshift({ name, region });
        for (const kind of [true, false]) {
            const same = recent.filter((r) => r.region === kind);
            for (const old of same.slice(2)) {
                recent.splice(recent.indexOf(old), 1);
                for (const f of filesOf(old.name, kind)) bank.delete(f);
            }
        }
    }

    function stem(d, name, buffer, when) {
        const src = ctx.createBufferSource(), g = gain(ctx, 0, d.out), m = d.meta;
        src.buffer = buffer;
        src.loop = true;
        src.loopStart = m.pre;
        src.loopEnd = m.pre + m.length;
        src.connect(g);
        src.start(when, m.pre + snap(phaseAt(d.t0, m, when), buffer.sampleRate) % m.length);
        const s = d.stems[name] = { src, g, level: 0 };
        if (d.region) { s.level = want.mix[name] * LEVEL[name]; g.gain.setValueAtTime(s.level, when); } else g.gain.setValueAtTime(TRACK_LEVEL[d.name] ?? 0.85, when);
        return s;
    }

    function begin(name, region, when, fadeIn) {
        const first = fetchFile(filesOf(name, region)[0]);
        when = snap(when);
        const m = info(name, first.buffer), out = gain(ctx, 0, bus);
        const d = { name, region, meta: m, out, stems: {}, t0: when - (region ? snap(places[name] ?? 0) : 0) };
        out.gain.setValueAtTime(0, when);
        out.gain.setTargetAtTime(1, when, fadeIn / 3);
        if (region) for (const s of STEMS) { const f = fetchFile(`${name}_${s}`); if (f.state === 'ready') stem(d, s, f.buffer, when); }
        else stem(d, name, first.buffer, when);
        remember(name, region);
        return d;
    }

    function end(d, when, seconds) {
        if (d.region) places[d.name] = Math.floor(phaseAt(d.t0, d.meta, when) / barLength(d.meta) + 0.02) * barLength(d.meta) % d.meta.length;
        d.out.gain.setTargetAtTime(0, when, seconds / 4);
        d.until = when + seconds * 1.6;
        for (const s in d.stems) try { d.stems[s].src.stop(d.until); } catch { /* it never began */ }
        fading.push(d);
    }

    function swap(name, region, now) {
        const from = deck, first = fetchFile(filesOf(name, region)[0]);
        if (region) for (const f of filesOf(name, true)) fetchFile(f);
        if (first.state !== 'ready') {
            // A track that cannot be had must not hold on to the old one's silence: keep playing what we have
            return;
        }
        if (from?.region && region) {
            // Region to region: wait for the bar line, then hand over
            if (plan?.name !== name || now > plan.when - 0.05) plan = { name, when: nextBar(from.t0, from.meta, now + MARGIN + 0.05) };
            if (plan.when - now > MARGIN) return;
            deck = begin(name, true, plan.when, 0.15);
            end(from, plan.when, 1.4);
        } else {
            const when = now + 0.05, hard = HARD.has(name);
            deck = begin(name, region, when, !from ? (hard ? 0.05 : 0.6) : hard ? 0.1 : 1.3);
            if (from) end(from, when, hard ? 0.7 : 1.6);
        }
        plan = null;
    }

    function layers(now) {
        for (const s of STEMS) {
            const st = deck.stems[s];
            if (!st) { // came down the wire later than the bed: join in at the right place
                const f = fetchFile(`${deck.name}_${s}`);
                if (f.state !== 'ready') continue;
                const late = stem(deck, s, f.buffer, snap(Math.max(now + 0.05, deck.t0)));
                late.g.gain.setValueAtTime(0, now);
                late.level = 0;
                continue;
            }
            const v = (want.mix[s] || 0) * LEVEL[s];
            if (Math.abs(v - st.level) < 0.004) continue;
            st.g.gain.setTargetAtTime(v, now, FADE[s][v > st.level ? 0 : 1] / 3);
            st.level = v;
        }
    }

    const m = {
        region(id) {
            if (!id || id === want.region) return;
            want.region = id;
            want.since = clock;
        },
        mix(v) {
            for (const s of STEMS) if (v[s] !== undefined && Number.isFinite(v[s])) want.mix[s] = Math.min(1, Math.max(0, v[s]));
        },
        track(name) { want.track = name || null; },
        sting(name) {
            const s = STING[name];
            if (!ctx || !s || clock - (lastSting[name] ?? -9) < 2.5) return;
            lastSting[name] = clock;
            const { file, rate } = stingFor(name, m.key), f = fetchFile(file), asked = clock;
            const go = (tries) => {
                if (f.state === 'loading' && tries > 0) { setTimeout(() => go(tries - 1), 60); return; }
                if (f.state !== 'ready' || clock - asked > 1.2 || !ctx) return;
                const now = ctx.currentTime, when = now + (name === 'lit' ? 0.13 : 0.02); // the breaker speaks first
                const src = ctx.createBufferSource();
                src.buffer = f.buffer;
                src.playbackRate.value = rate;
                src.connect(gain(ctx, s[0], stingBus));
                src.start(when);
                dip.gain.cancelScheduledValues(now);
                dip.gain.setTargetAtTime(s[1], now, 0.05);
                dip.gain.setTargetAtTime(1, when + s[2], 0.6);
            };
            go(20);
        },

        // --- for the rest of src/audio
        get key() { return want.track ?? settled ?? want.region ?? 'old'; },
        attach(context, out, stings) {
            ctx = context;
            dip = gain(ctx, 1, out);
            const d = gain(ctx, 1, dip), tone = biquad(ctx, 'lowpass', 20000, 0.5);
            tone.connect(d);
            duck = knob(d.gain, 1);
            muffle = knob(tone.frequency, 20000);
            bus = gain(ctx, 1, tone);
            stingBus = stings ?? out;
            if (!asked) { asked = true; Promise.resolve().then(index).then((i) => { meta = i ?? {}; }).catch(() => { meta = {}; }); }
        },
        // 0 = music in front, 1 = somebody is talking
        duck(v) { if (ctx) duck(1 - 0.72 * v, ctx.currentTime, v > 0 ? 0.12 : 0.45); },
        pause(v) { paused = v; },
        warm() { for (const f of ['sting_lit_f', 'sting_lit_a', 'sting_lit_c', 'sting_job', 'sting_region', 'sting_fail']) fetchFile(f); },
        tick(dt) {
            clock += dt;
            if (!ctx || !meta) return;
            const now = ctx.currentTime;
            if (want.region !== settled && (settled === null || clock - want.since >= SETTLE)) settled = want.region;
            const goal = want.track ?? settled, region = !want.track;
            if (!goal) { if (deck) { end(deck, now, 1.4); deck = null; } } else if (deck?.name !== goal) swap(goal, region, now);
            else plan = null;
            if (deck?.region) layers(now);
            for (let i = fading.length - 1; i >= 0; i--) if (now > fading[i].until + 0.2) { fading[i].out.disconnect(); fading.splice(i, 1); }
            muffle(paused && !CLEAR.has(want.track) ? 520 : 20000, now, 0.14);
        },
        state() {
            return {
                playing: deck?.name ?? null, since: deck?.t0, plan: plan && { ...plan }, fading: fading.map((d) => d.name), bank: [...bank].map(([k, f]) => `${k}:${f.state}`),
                levels: deck ? Object.fromEntries(Object.entries(deck.stems).map(([k, s]) => [k, s.level])) : {}, phase: deck && ctx ? phaseAt(deck.t0, deck.meta, ctx.currentTime) : 0, meta: deck?.meta,
            };
        },
    };
    return m;
}

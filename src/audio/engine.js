// The car. One loop of firing cylinders is drawn per kind of engine and played faster or slower; behind it sit the fixed
// resonances of the exhaust and the body, which is what keeps a real engine from turning into a mosquito when it revs.
import { SR, filter, loopable, noise, buf, rng } from './dsp.js';
import { biquad, clamp, gain, knob, lerp, toBuffer } from './util.js';

// hz: cylinders firing per second, idling and flat out. Kept low on purpose: nothing whines.
// pulse: how sharp one bang is; rough: gas noise in it; beat: uneven strength (and `late`: uneven timing) of the cylinders
// body: resonances [Hz, Q, dB]; cut: how far the sound opens, idling and flat out
const V8 = { beat: [1, 0.5, 0.92, 0.42, 0.8, 1, 0.45, 0.7], late: [0, 0.09, -0.05, 0.1, 0, -0.08, 0.06, -0.04] };
export const ENGINES = {
    six: { hz: [36, 178], gears: 5, pulse: 12, rough: 0.3, beat: [1, 0.62, 0.86, 0.7, 0.94, 0.58], late: [0, 0.03, -0.02, 0.03, 0, -0.03], body: [[135, 1, 3], [310, 1.2, 6], [690, 1.4, 5]], cut: [480, 1700], vol: 1 },
    four: { hz: [30, 158], gears: 5, pulse: 13, rough: 0.35, beat: [1, 0.66, 0.88, 0.6], late: [0, 0.03, 0, -0.04], body: [[160, 1, 3], [390, 1.3, 6], [860, 1.5, 5]], cut: [500, 1800], vol: 0.95 },
    v8: { hz: [32, 142], gears: 4, pulse: 11, rough: 0.34, ...V8, body: [[88, 1.1, 6], [215, 1.3, 7], [520, 1.5, 4]], cut: [420, 1500], vol: 1.1, pops: true },
    cruiser: { hz: [28, 118], gears: 4, pulse: 8, rough: 0.2, ...V8, body: [[82, 1, 5], [190, 1.2, 5], [430, 1.4, 2]], cut: [330, 1000], vol: 1 },
    tight: { hz: [46, 232], gears: 6, pulse: 12, rough: 0.28, beat: [1, 0.72, 0.9, 0.66, 0.96, 0.74, 0.86, 0.62], late: [0, 0.03, -0.02, 0.02, 0, -0.03, 0.02, -0.02], body: [[210, 1, 2], [480, 1.3, 6], [1020, 1.5, 5]], cut: [620, 2100], vol: 1, pops: true },
    putter: { hz: [17, 84], gears: 3, pulse: 13, rough: 0.3, beat: [1, 0.72], late: [0, 0.07], body: [[240, 1.6, 6], [560, 1.8, 6], [1050, 2, 2]], cut: [700, 1700], vol: 1.25 },
    diesel: { hz: [21, 88], gears: 6, pulse: 10, rough: 0.4, beat: [1, 0.82, 0.95, 0.8, 0.98, 0.84], body: [[74, 1, 6], [175, 1.3, 6], [610, 1.6, 4]], cut: [480, 1250], vol: 1.1 },
    ship: { hz: [9, 34], gears: 1, pulse: 12, rough: 0.35, beat: [1, 0.8, 0.9, 0.75], body: [[62, 1, 6], [140, 1.2, 6], [420, 1.5, 3]], cut: [420, 900], vol: 1.1 },
    soft: { hz: [58, 196], gears: 1, hum: [1, 0.42, 0.2, 0.05, 0.1, 0.03], rough: 0.02, beat: [1], body: [[170, 0.9, 3], [420, 1, 2], [900, 1, 0]], cut: [420, 1100], vol: 1.2 },
    coil: { hz: [44, 176], gears: 1, hum: [1, 0.6, 0.45, 0.2, 0.22, 0.08], rough: 0.08, beat: [1, 0.9], body: [[120, 1, 4], [340, 1.2, 4], [760, 1.4, 2]], cut: [480, 1400], vol: 1.1 },
};
const FAMILY = {
    four: 'estate wren husky coyote scoops hatch van taxi sedan wagon jeep minibus golf',
    v8: 'muscle anvil hotrod blackout monster pursuit rook',
    cruiser: 'barge sundae limo hearse oldtimer',
    tight: 'sport flamingo racer',
    putter: 'kei tuktuk bathtub mower',
    diesel: 'bus pickup offroad boxtruck vosstruck tanker bigrig flatbed firetruck ambulance plough garbage tourbus tractor riot vossuv loco',
    ship: 'tugboat ferry',
    soft: 'orchid golfcart forklift dodgem metro vossedan vosslimo drone',
    coil: 'delta',
};
const KIND = {};
for (const f in FAMILY) for (const k of FAMILY[f].split(' ')) KIND[k] = f;
// Small differences between cars of one family: pitch
const TUNE = { racer: 1.06, hotrod: 0.93, monster: 0.86, blackout: 0.95, bigrig: 0.9, plough: 0.96, bathtub: 0.88, kei: 1.15, limo: 0.92, scoops: 0.9, coyote: 0.94, interceptor: 0.92 };
export const familyOf = (kind) => KIND[kind] ?? 'six';

// Gears and revs from nothing but speed and throttle. Cars here reach top speed in under a second, so gears change on a
// clock, not only on revs: a full launch still climbs through them, and cruising settles low.
export function createGears(count = 5) {
    const ratio = Array.from({ length: count }, (_, i) => (count === 1 ? 1 : 3.1 * (0.7 / 3.1) ** (i / (count - 1))));
    const s = { gear: 0, revs: 0, load: 0, shift: 0, since: 1, step: 0 };
    s.update = (dt, { speed = 0, load = 0, boost = false }) => {
        speed = clamp(speed, 0, 1.4);
        load = clamp(load);
        s.since += dt;
        s.shift = Math.max(0, s.shift - dt);
        s.step = 0;
        const at = (g) => speed * ratio[g];
        if (at(s.gear) > 0.93 && s.gear < count - 1 && s.since > 0.55) {
            s.gear++; s.step = 1; s.since = 0; s.shift = 0.15;
        } else if (s.gear > 0 && at(s.gear) < (load > 0.5 ? 0.42 : 0.3)) {
            while (s.gear > 0 && at(s.gear) < 0.42) s.gear--;
            s.step = -1; s.since = 0.2;
        }
        let want = Math.min(1, at(s.gear));
        if (count > 1 && load > 0.1) want = Math.max(want, 0.3 * load * (1 - speed)); // the clutch slips a little
        if (boost) want = Math.min(1.12, want + 0.12);
        const tau = s.shift > 0 ? 0.075 : want > s.revs ? 0.24 : 0.3;
        // While the clutch is down the revs fall towards the next gear
        if (s.shift > 0) want = Math.min(want, s.revs) * (ratio[s.gear] / ratio[Math.max(0, s.gear - 1)]);
        s.revs += (want - s.revs) * (1 - Math.exp(-dt / tau));
        const push = s.shift > 0 ? load * 0.25 : boost ? 1 : load * (speed > 0.93 ? 0.72 : 1);
        s.load += (push - s.load) * (1 - Math.exp(-dt / (push > s.load ? 0.06 : 0.12)));
        return s;
    };
    return s;
}

// Twenty turns of the engine, every bang slightly different
export function firingLoop(spec, seed = 3) {
    const r = rng(seed), n = spec.beat.length, turns = Math.ceil(56 / n), hz = Math.sqrt(spec.hz[0] * spec.hz[1]);
    const T = SR / hz, len = Math.round(T * n * turns), out = new Float32Array(len);
    if (spec.hum) {
        for (let i = 0; i < len; i++) {
            const p = (i / T) * Math.PI * 2;
            for (let h = 0; h < spec.hum.length; h++) out[i] += spec.hum[h] * Math.sin(p * (h + 1)) * (1 + 0.12 * Math.sin((i / len) * Math.PI * 2 * (h + 1)));
        }
    }
    for (let k = 0; k < n * turns; k++) {
        const c = k % n, at = (k + (spec.late?.[c] ?? 0) + (r() - 0.5) * 0.02) * T, level = spec.beat[c] * (0.93 + r() * 0.14) * (spec.hum ? 0.12 : 1);
        const sharp = spec.pulse ?? 4, body = Math.ceil(T * 1.15);
        let lp = 0;
        for (let i = 0; i < body; i++) {
            const x = i / T, fade = x > 1 ? 1 - (x - 1) / 0.15 : 1;
            const bang = x * sharp * Math.exp(1 - x * sharp) - 0.42 * x * sharp * 0.45 * Math.exp(1 - x * sharp * 0.45);
            lp += (r() * 2 - 1 - lp) * 0.35;
            out[(Math.floor(at) + i + len) % len] += (bang + lp * spec.rough * Math.exp(-x * 5) * 2.2) * level * fade;
        }
    }
    let mean = 0, sq = 0;
    for (const v of out) mean += v / len;
    for (let i = 0; i < len; i++) { out[i] -= mean; sq += out[i] * out[i] / len; }
    const g = 0.2 / Math.sqrt(sq || 1);
    for (let i = 0; i < len; i++) out[i] *= g;
    return { data: out, hz };
}

// Rubber: a few unsteady notes scrubbing against each other, no shriek
export function tyreLoop() {
    const r = rng(11), b = buf(2.6), gusts = Array.from({ length: 27 }, () => 0.55 + r() * 0.45);
    for (const [f, q, a] of [[610, 9, 1], [875, 11, 0.8], [1240, 9, 0.4], [420, 2, 0.5]]) noise(b, r, { dur: 2.6, hold: 2.6, f, to: f * (0.93 + r() * 0.14), q, amp: a, a: 0.001 });
    for (let i = 0; i < b.length; i++) { const x = i / SR * 10, k = Math.floor(x); b[i] *= lerp(gusts[k], gusts[k + 1], x - k) * 0.4; }
    return loopable(filter(b, 'lp', 2600), 0.3);
}

const LEVEL = 0.15;

export function createEngine(ctx, out, room, noiseBuffer, shot, painter) {
    const now = () => ctx.currentTime;
    const loops = {};
    const state = { on: false, speed: 0, load: 0, boost: false, skid: 0, kind: 'wren', quiet: false, surface: null };
    let run = null, gears = createGears(5), steady = 0, seen = 0, lastLoad = 0, popAt = -1, acc = 0;

    // Road, tyres and the boost jet live as long as the page; they are silent most of the time
    const road = noiseLoop(140, 'lowpass', 0.5), jet = noiseLoop(420, 'bandpass', 0.7), rubber = {};
    function noiseLoop(f, type, q) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer; src.loop = true;
        const flt = biquad(ctx, type, f, q), g = gain(ctx, 0, out);
        src.connect(flt).connect(g);
        src.start(0, Math.random() * 2);
        return { level: knob(g.gain, 0), tune: knob(flt.frequency, f) };
    }
    {
        const src = ctx.createBufferSource();
        src.loop = true;
        painter.ask('tyres', '', 0, (r) => { src.buffer = toBuffer(ctx, r.channels); src.start(); });
        const flt = biquad(ctx, 'lowpass', 2400, 0.6), g = gain(ctx, 0, out);
        src.connect(flt).connect(g).connect(gain(ctx, 0.25, room));
        rubber.level = knob(g.gain, 0); rubber.tune = knob(src.playbackRate, 1); rubber.cut = knob(flt.frequency, 2400);
    }

    function start(kind) {
        const family = familyOf(kind), spec = ENGINES[family], loop = loops[family];
        if (!loop) loops[family] = { buffer: null };
        if (!loop) painter.ask('engine', family, 0, (r) => { loops[family] = { buffer: toBuffer(ctx, r.channels), hz: r.hz }; });
        if (!loop?.buffer) return null; // still being drawn: next frame
        const src = ctx.createBufferSource();
        src.buffer = loop.buffer; src.loop = true;
        let node = src.connect(biquad(ctx, 'highpass', 34, 0.7)).connect(biquad(ctx, 'lowshelf', 170, 0.7, -6)); // the chest of it, not the boom
        for (const [f, q, db] of spec.body) node = node.connect(biquad(ctx, 'peaking', f, q, db));
        const cut = biquad(ctx, 'lowpass', spec.cut[0], 0.5), g = gain(ctx, 0, out);
        node.connect(cut).connect(g).connect(gain(ctx, 0.06, room));
        const base = spec.hz[0] / loop.hz * (TUNE[kind] ?? 1);
        src.start(0, Math.random() * loop.buffer.duration);
        gears = createGears(spec.gears);
        return { kind, spec, src, hz: loop.hz, tune: TUNE[kind] ?? 1, rate: knob(src.playbackRate, base), cut: knob(cut.frequency, spec.cut[0]), level: knob(g.gain, 0) };
    }
    function stop() {
        if (!run) return;
        run.level(0, now(), 0.07);
        run.src.stop(now() + 0.6);
        run = null;
    }

    return {
        get revs() { return gears.revs; },
        get gear() { return gears.gear; },
        set(s) {
            for (const k in state) if (s[k] !== undefined) state[k] = s[k];
        },
        update(dt) {
            acc += dt;
            if (acc < 0.015) return;
            dt = acc; acc = 0;
            const t = now(), { spec } = run ?? {};
            if (!state.on) {
                if (run) { stop(); road.level(0, t, 0.1); jet.level(0, t, 0.1); rubber.level(0, t, 0.05); }
                return;
            }
            if (!run || run.kind !== state.kind) { stop(); run = start(state.kind); seen = 0; return; }
            const speed = clamp(state.speed, 0, 1.4), g = gears.update(dt, state), revs = clamp(g.revs, 0, 1.15);
            // Ears stop listening to what does not change: so does the mix
            seen += dt;
            steady = Math.abs(g.load - lastLoad) > 0.15 || g.step || state.boost ? 0 : steady + dt;
            if (steady === 0) lastLoad = g.load;
            const calm = 1 - 0.3 * clamp((steady - 2) / 4);
            // No engine holds a note. Idling it hunts a little, pulling it leans on every bump
            const hunt = revs < 0.06 ? 0.013 : 0.007, wobble = 1 + hunt * (Math.sin(t * 5.1) * 0.5 + Math.sin(t * 8.3 + 1) * 0.35 + Math.sin(t * 1.27) * 0.8);
            run.rate(lerp(spec.hz[0], spec.hz[1], revs) / run.hz * run.tune * wobble, t, 0.03);
            run.cut(lerp(spec.cut[0], spec.cut[1], clamp(revs * 0.45 + g.load * 0.55)), t, 0.06);
            run.level(LEVEL * spec.vol * (0.42 + 0.2 * Math.min(1, revs) + 0.38 * g.load) * calm * (state.quiet ? 0.45 : 1) * Math.min(1, seen * 2), t, 0.05);
            road.level(0.05 * Math.min(1, speed) ** 1.6 * (state.quiet ? 0.5 : 1), t, 0.12);
            road.tune(170 + 330 * Math.min(1, speed), t, 0.15);
            jet.level(state.boost ? 0.05 : 0, t, state.boost ? 0.06 : 0.16);
            jet.tune(state.boost ? 760 : 380, t, 0.2);
            const loose = /sand|snow|ice|grass|dirt/.test(state.surface ?? ''), skid = clamp(state.skid) * clamp(speed * 2.2 - 0.1);
            rubber.level(skid * (loose ? 0.09 : 0.13), t, skid > 0 ? 0.035 : 0.09);
            rubber.tune(loose ? 0.62 : 0.88 + 0.2 * Math.min(1, speed), t, 0.12);
            // Lifting off after a hard pull: the exhaust clears its throat
            if (spec.pops && g.load < 0.3 && revs > 0.55 && lastLoad > 0.6 && t - popAt > 1.6) {
                popAt = t;
                for (let k = 0; k < 3; k++) shot('pop', { vol: 0.75 - k * 0.15, when: t + 0.06 + k * (0.07 + Math.random() * 0.05) });
            }
        },
        silence() { stop(); },
    };
}

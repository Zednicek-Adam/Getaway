// What the city sounds like when nothing happens: rain, wind, water, insects, people far away. Each bed is one loop drawn
// the first time it is needed and played twice, half a loop apart, left and right.
import { SR, buf, filter, finish, loopable, modes, noise, rng, tone, vox } from './dsp.js';
import { clamp, gain, knob, toBuffer } from './util.js';

const sway = (b, fn) => { for (let i = 0; i < b.length; i++) b[i] *= fn(i / SR); return b; };
const cyc = (t, len, n, ph = 0) => 0.5 + 0.5 * Math.sin((t / len * n + ph) * Math.PI * 2);

export const BEDS = {
    rain: {
        db: -29, make(r) {
            const b = buf(4.4);
            noise(b, r, { dur: 4.4, hold: 4.4, type: 'bp', f: 1500, q: 0.45, amp: 0.4 });
            noise(b, r, { dur: 4.4, hold: 4.4, type: 'lp', f: 420, amp: 0.25 });
            for (let i = 0; i < 420; i++) { const f = 700 + r() ** 2 * 1900; tone(b, { at: r() * 4.35, dur: 0.012 + r() * 0.02, f, to: f * 1.25, amp: 0.12 + r() ** 4 * 0.7, a: 0.001 }); }
            return loopable(filter(b, 'lp', 4200), 0.4);
        },
    },
    wind: { db: -31, make(r) { const L = 11, b = buf(L + 1), c = buf(L + 1); noise(b, r, { dur: 12, hold: 12, f: 260, q: 1.6 }); noise(c, r, { dur: 12, hold: 12, f: 520, q: 3 }); sway(b, (t) => 0.3 + 0.7 * cyc(t, L, 2) * cyc(t, L, 3, 0.3)); sway(c, (t) => 0.35 * cyc(t, L, 3, 0.6) * cyc(t, L, 5, 0.1)); for (let i = 0; i < b.length; i++) b[i] += c[i]; return loopable(b, 1); } },
    // Water slapping a wooden pile, a rope that creaks
    harbour: {
        db: -33, make(r) {
            const L = 10, b = buf(L + 1);
            noise(b, r, { dur: 11, hold: 11, type: 'lp', f: 300, amp: 0.25 });
            sway(b, (t) => 0.4 + 0.6 * cyc(t, L, 3));
            for (let i = 0; i < 16; i++) { const at = (i + r() * 0.7) * L / 16, a = 0.25 + r() * 0.5; noise(b, r, { at, dur: 0.35 + r() * 0.3, amp: a * 0.5, a: 0.07, f: 420 + r() * 300, to: 900, q: 1.3 }); for (let k = 0; k < 3; k++) { const f = 260 + r() * 260; tone(b, { at: at + 0.06 + k * 0.05 + r() * 0.03, dur: 0.07, f, to: f * 1.6, amp: a * 0.3, a: 0.01 }); } }
            for (const at of [2.7, 7.6]) tone(b, { at, dur: 0.6, hold: 0.3, f: 176, to: 208, amp: 0.06, a: 0.15, harm: [0.7, 0.5, 0.4], vib: [23, 0.05] });
            return loopable(b, 1);
        },
    },
    waves: { db: -30, make(r) { const L = 13, b = buf(L + 1), c = buf(L + 1); noise(b, r, { dur: 14, hold: 14, type: 'lp', f: 480, amp: 0.8 }); noise(c, r, { dur: 14, hold: 14, f: 1500, q: 0.5, amp: 0.35 }); const swell = (t, d) => { const x = ((t + d) / (L / 2)) % 1; return (x < 0.35 ? (x / 0.35) ** 2 : (1 - (x - 0.35) / 0.65) ** 1.7); }; sway(b, (t) => 0.2 + 0.8 * swell(t, 0)); sway(c, (t) => 0.05 + swell(t, -0.5 + L)); for (let i = 0; i < b.length; i++) b[i] += c[i]; return loopable(b, 1); } },
    // Kept low and far between: 2.6 kHz is a lot of insect
    crickets: {
        db: -38, make(r) {
            const L = 7, b = buf(L + 0.5);
            for (const [f, every, pulses, amp, off] of [[2350, 1.4, 3, 0.5, 0.1], [2030, 1.75, 4, 0.35, 0.8], [2620, 2.33, 3, 0.2, 1.3]]) for (let t = off; t < L; t += every) for (let k = 0; k < pulses; k++) tone(b, { at: t + k * 0.052 + r() * 0.004, dur: 0.045, hold: 0.012, f, amp: amp * (0.8 + r() * 0.2), a: 0.012 });
            for (const at of [1.9, 5.2]) for (let k = 0; k < 2; k++) tone(b, { at: at + k * 0.22, dur: 0.16, f: 390, to: 330, amp: 0.25, a: 0.03, harm: [0.4] }); // something answers from the pond
            return loopable(b, 0.5);
        },
    },
    // People a street away, happy about something
    crowd: {
        db: -34, make(r) {
            const L = 9, b = buf(L + 1);
            for (let i = 0; i < 90; i++) { const f = 95 + r() ** 1.3 * 190, v = ['a', 'o', 'uh', 'e', 'u']; vox(b, r, { at: r() * (L + 0.5), dur: 0.16 + r() * 0.36, hold: 0.08, f: f * (0.95 + r() * 0.2), to: f * (0.85 + r() * 0.2), a: 0.05, amp: 0.2 + r() * 0.5, vowels: [v[Math.floor(r() * 5)], v[Math.floor(r() * 5)]], soft: 0.6, breath: 0.1, size: 0.9 + r() * 0.25 }); }
            noise(b, r, { dur: L + 1, hold: L + 1, f: 420, q: 0.8, amp: 0.07 });
            return loopable(filter(b, 'lp', 1300), 1);
        },
    },
    // A hammer somewhere behind three walls, and what it lets out
    foundry: {
        db: -31, make(r) {
            const L = 9.6, b = buf(L + 1);
            for (let i = 0; i < 4; i++) {
                const at = 0.3 + i * 2.4;
                tone(b, { at, dur: 0.5, f: 88, to: 38, bend: 0.3, amp: 0.8 });
                modes(b, [[131, 0.4, 1], [247, 0.22, 0.8], [402, 0.1, 0.5]], { at: at + 0.01, amp: 0.7, r, loose: 0.04 });
                if (i % 2) noise(b, r, { at: at + 0.9, dur: 0.9, amp: 0.13, a: 0.12, f: 1400, to: 800, q: 0.7 });
            }
            noise(b, r, { dur: L + 1, hold: L + 1, type: 'lp', f: 150, amp: 0.12 });
            return loopable(filter(b, 'lp', 1100), 1);
        },
    },
    // A big quiet building after closing: ducts, a strip light that needs changing, a clock
    hush: {
        db: -36, make(r) {
            const L = 8, b = buf(L + 1);
            noise(b, r, { dur: 9, hold: 9, type: 'lp', f: 210, amp: 0.6 });
            noise(b, r, { dur: 9, hold: 9, f: 640, q: 0.8, amp: 0.07 });
            sway(b, (t) => 0.8 + 0.2 * cyc(t, L, 1));
            tone(b, { dur: 9, hold: 9, f: 100, amp: 0.05, a: 0.01, harm: [0.7, 0.3, 0.4, 0.1, 0.2] });
            for (let k = 0; k < 8; k++) { noise(b, r, { at: k, dur: 0.012, amp: 0.16, f: k % 2 ? 1500 : 1900, q: 3 }); tone(b, { at: k, dur: 0.03, f: k % 2 ? 620 : 760, amp: 0.05, a: 0.001 }); }
            return loopable(b, 1);
        },
    },
    // The night itself: air, and a city that is not quite silent
    air: { db: -40, make(r) { const L = 8, b = buf(L + 1); noise(b, r, { dur: 9, hold: 9, type: 'lp', f: 240, amp: 0.6 }); sway(b, (t) => 0.7 + 0.3 * cyc(t, L, 2)); return loopable(b, 1); } },
};

// How much of each a region has; `lit` = [dark, lit]
export const PLACES = {
    old: { air: 1, crowd: [0, 0.8], wind: 0.25 },
    docks: { air: 0.6, harbour: 1, crowd: [0, 0.45], wind: 0.4 },
    frost: { air: 0.5, wind: 1, crowd: [0, 0.5] },
    foundry: { air: 1, foundry: [0.55, 1], crowd: [0, 0.35], wind: 0.2 },
    neon: { air: 0.8, crowd: [0.1, 1.1], wind: 0.15 },
    beach: { waves: 1, crowd: [0, 0.6], wind: 0.25 },
    desert: { air: 0.5, crickets: 0.8, wind: 0.7, crowd: [0, 0.35] },
    garden: { air: 0.5, crickets: 1, wind: 0.2, crowd: [0, 0.25] },
    downtown: { air: 1.4, crowd: [0.05, 1], wind: 0.4 },
    // Not regions, but somewhere to be
    inside: { hush: 1 },
    prison: { hush: 0.7, crowd: [0.35, 0.35], wind: 0.35 },
};

export function bedLevels(region, { rain = 0, wind = 0, lit = false } = {}) {
    const p = PLACES[region] ?? PLACES.old, out = {};
    for (const k in p) out[k] = Array.isArray(p[k]) ? p[k][lit ? 1 : 0] : p[k];
    out.wind = clamp((out.wind ?? 0) * (0.5 + clamp(wind) * 1.6) + clamp(wind - 0.15) * 0.8, 0, 1.6);
    out.rain = clamp(rain) ** 0.8 * 1.15;
    // Nobody sits outside in the rain, and it drowns the insects
    if (out.crowd) out.crowd *= 1 - 0.5 * clamp(rain);
    if (out.crickets) out.crickets *= 1 - clamp(rain * 1.5);
    return out;
}

export const renderBed = (name) => finish([BEDS[name].make(rng(name.length * 17 + 5))], BEDS[name].db, 0.7)[0];

export function createBeds(ctx, out, painter) {
    const live = {}, buffers = {};
    const asked = new Set();
    let want = {}, last = '';
    return {
        live,
        set(region, s = {}) {
            // Weather moves by hairs every frame: only hundredths count
            const key = `${region}|${Math.round(clamp(s.rain) * 50)}|${Math.round(clamp(s.wind) * 25)}|${!!s.lit}`;
            if (key === last) return;
            last = key;
            want = bedLevels(region, s);
            for (const n in want) if (want[n] > 0.02 && !asked.has(n)) {
                asked.add(n);
                painter.ask('bed', n, 0, (r) => { buffers[n] = toBuffer(ctx, r.channels); });
            }
        },
        update() {
            const now = ctx.currentTime;
            for (const n in buffers) {
                const v = want[n] ?? 0;
                let b = live[n];
                if (!b) {
                    if (v <= 0.02) continue;
                    const g = gain(ctx, 0, out);
                    const srcs = [-0.75, 0.75].map((p, i) => {
                        const s = ctx.createBufferSource(), side = ctx.createStereoPanner();
                        s.buffer = buffers[n]; s.loop = true;
                        side.pan.value = p;
                        s.connect(side).connect(g);
                        s.start(0, i * s.buffer.duration * 0.5);
                        return s;
                    });
                    b = live[n] = { srcs, g, level: knob(g.gain, 0), idle: 0 };
                }
                b.level(v, now, 0.9);
                if (v > 0.02) b.idle = 0;
                else if (!b.idle) b.idle = now;
                else if (now - b.idle > 6) { b.srcs.forEach((s) => s.stop()); b.g.disconnect(); delete live[n]; }
            }
        },
    };
}

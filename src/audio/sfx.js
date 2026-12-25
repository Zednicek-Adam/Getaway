// Every effect in the game as a small drawing. A recipe:
//   make(b, r, v)  paints into a buffer (v = which variant); return [left, right] for a wide one
//   len     seconds            n      how many variants (default 1; they never repeat back to back)
//   db      loudness of the loudest tenth of a second (music sits around -21)
//   wet     how much goes to the street's echo          vary  random detune, in semitones either way
//   key     true: written in C major, moved to the key of the music
//   reach   px to silence (default 700)                 gap   seconds before the same name may sound again
// Bright noise is kept short and quiet: 2 to 5 kHz is where a game starts to hurt after an hour.
import { buf, debris, drive, filter, finish, modes, noise, note, rng, tone, vox } from './dsp.js';
import { INSIDE } from './sfx_inside.js';

// --- things that ring -------------------------------------------------------------------------
// A felt hammer on a wooden bar: the sound of menus and small rewards
function mallet(b, at, m, amp = 1, t = 0.35) {
    const f = note(m);
    tone(b, { at, dur: t, f, amp, a: 0.002 });
    tone(b, { at, dur: t * 0.35, f: f * 3.93, amp: amp * 0.1, a: 0.001 });
    tone(b, { at, dur: 0.02, f: f * 0.5, amp: amp * 0.3, a: 0.001 });
}
// Glass bell with a soft bloom
function glass(b, at, m, amp = 1, t = 1) {
    const f = note(m);
    tone(b, { at, dur: t, f, amp, a: 0.003, fm: [2.0, 0.35, 0.08] });
    tone(b, { at, dur: t * 0.5, f: f * 2.756, amp: amp * 0.09, a: 0.002 });
    tone(b, { at, dur: t * 1.1, f: f * 1.003, amp: amp * 0.35, a: 0.02 });
}
const SHEET = [[182, 1, 0.32], [297, 0.7, 0.26], [431, 0.6, 0.22], [668, 0.45, 0.17], [957, 0.35, 0.13], [1390, 0.2, 0.09], [2110, 0.1, 0.05]];
const PLANK = [[210, 1, 0.09], [396, 0.8, 0.07], [612, 0.5, 0.05], [1040, 0.3, 0.035], [1630, 0.15, 0.02]];
const BOTTLE = [[1180, 0.7, 0.16], [1790, 0.6, 0.13], [2630, 0.4, 0.09], [3510, 0.16, 0.05]];
const shard = (b, r, tune = 1) => (at, amp) => modes(b, BOTTLE, { at, amp: amp * 0.5, r, loose: 0.5, tune: tune * (0.7 + r() * 0.8), damp: 0.4 + r() * 0.6 });
const clatter = (b, r, tune = 1) => (at, amp) => { modes(b, SHEET, { at, amp, r, loose: 0.3, tune: tune * (1.5 + r() * 1.6), damp: 0.35 }); noise(b, r, { at, dur: 0.015, amp: amp * 0.6, f: 1800, q: 1 }); };
const splinter = (b, r) => (at, amp) => { modes(b, PLANK, { at, amp, r, loose: 0.4, tune: 1.2 + r() * 1.4, damp: 0.7 }); noise(b, r, { at, dur: 0.012, amp: amp * 0.5, f: 1500, q: 0.8 }); };
const thump = (b, at, f, amp, dur) => tone(b, { at, dur, f: f * 2.6, to: f, bend: 0.25, amp, a: 0.002 });
const wide = (sec, r, paint) => { const l = buf(sec), q = buf(sec); paint(l, r, -1); paint(q, r, 1); return [l, q]; };

export const SFX = {
    // === the breaker. Two moves: the handle finds its groove, then the whole cabinet jumps
    power_chunk: {
        len: 1.5, n: 3, db: -10.5, wet: 0.3, reach: 2600, make(b, r) {
            noise(b, r, { dur: 0.03, amp: 0.35, f: 1250, q: 1.5 });
            modes(b, [[430, 0.5, 0.05], [912, 0.35, 0.035], [1630, 0.12, 0.02]], { amp: 0.6, r, loose: 0.05 });
            thump(b, 0.004, 92, 0.3, 0.09);
            const at = 0.125 + r() * 0.012;
            thump(b, at, 50, 0.8, 0.36);
            tone(b, { at, dur: 0.17, f: 310, to: 150, amp: 0.6, a: 0.002, harm: [0.4, 0.2] });
            noise(b, r, { at, dur: 0.09, amp: 0.9, type: 'lp', f: 1900, to: 420, q: 0.8 });
            modes(b, [[148, 0.8, 0.38], [263, 0.6, 0.3], [417, 0.42, 0.24], [702, 0.26, 0.16], [1165, 0.15, 0.09], [1880, 0.06, 0.05]], { at: at + 0.001, amp: 0.55, r, loose: 0.04 });
            // the spring behind the plate settles
            for (let k = 0; k < 4; k++) modes(b, [[655, 0.4, 0.05], [1240, 0.22, 0.03]], { at: at + 0.07 + k * (0.036 - k * 0.004), amp: 0.2 * 0.6 ** k, r, loose: 0.1 });
            return drive(b, 1.35);
        },
    },
    // Current runs into the street: a mains hum climbing an octave into the home note
    power_hum: {
        len: 2.9, db: -20, wet: 0.35, key: true, reach: 2600, make(b, r) {
            const L = b, R = buf(2.9);
            for (const [q, side] of [[L, 0], [R, 1]]) {
                const f = note(48) * (side ? 1.0025 : 1);
                const glide = { a: 0.55, hold: 0.45, dur: 2.8, bend: 0.36, f: f * 0.5, to: f };
                tone(q, { ...glide, amp: 0.42, harm: [0.8, 0.5, 0.4, 0.14, 0.22] });
                tone(q, { ...glide, at: 0.18, dur: 2.5, f: f * 0.75, to: f * 1.5, amp: 0.3, harm: [0.6, 0.25, 0.12] });
                tone(q, { ...glide, at: 0.3, dur: 2.4, f, to: f * 2, amp: 0.26, harm: [0.3], vib: [5.5, 0.003] });
                noise(q, r, { at: 0.1, dur: 1.9, amp: 0.2, a: 0.7, f: 240, to: 1500, q: 0.9, bend: 1.4 });
            }
            return [filter(L, 'lp', 1700, 0.6), filter(R, 'lp', 1700, 0.6)];
        },
    },
    // One lamp catching. Pitched by whoever plays it
    tink: {
        len: 1.1, n: 4, db: -23.5, wet: 0.5, gap: 0.028, make(b, r, v) {
            const f = 1046.5;
            tone(b, { dur: 0.72 + v * 0.09, f, amp: 0.8, a: 0.002, fm: [1.5 + v * 0.5, 0.16, 0.03] });
            tone(b, { dur: 0.6, f: f * 2.003, amp: 0.13 - v * 0.02, a: 0.004 });
            tone(b, { dur: 0.05, f: f * 2.76, amp: 0.1, a: 0.001 });
            noise(b, r, { dur: 0.008, amp: 0.25, f: 1900, q: 1.2 });
            // the gas flutters before it holds
            if (v % 2) for (let k = 0; k < 3; k++) tone(b, { at: 0.03 + k * 0.026, dur: 0.02, f: f * 1.5, amp: 0.07, a: 0.002 });
            return b;
        },
    },
    // The block says thank you, under the sting: felt more than heard
    done: { len: 1.8, db: -27, wet: 0.5, key: true, make(b) { for (const [m, at, a] of [[48, 0, 1], [55, 0.05, 0.7], [64, 0.1, 0.5], [67, 0.16, 0.35]]) tone(b, { at, dur: 1.6 - at, f: note(m), amp: a, a: 0.18, harm: [0.2, 0.06] }); return b; } },

    // === knocks
    crash_s: {
        len: 0.4, n: 4, db: -20, wet: 0.12, vary: 1.5, gap: 0.09, make(b, r) {
            thump(b, 0, 84, 0.5, 0.11);
            noise(b, r, { dur: 0.05, amp: 0.5, type: 'lp', f: 1500, to: 400 });
            modes(b, SHEET, { amp: 0.4, r, loose: 0.25, tune: 1.25, damp: 0.5 });
            clatter(b, r)(0.05 + r() * 0.03, 0.07);
            return b;
        },
    },
    crash_m: {
        len: 0.9, n: 4, db: -14.5, wet: 0.22, vary: 1, gap: 0.09, make(b, r) {
            thump(b, 0, 60, 0.65, 0.2);
            noise(b, r, { dur: 0.11, amp: 0.85, type: 'lp', f: 2600, to: 380 });
            noise(b, r, { at: 0.02, dur: 0.16, amp: 0.4, f: 900, to: 480, q: 1.2, buzz: [47, 0.7] }); // sheet metal folding
            modes(b, SHEET, { amp: 0.5, r, loose: 0.3, damp: 0.9 });
            debris(b, r, { at: 0.12, dur: 0.45, n: 9, amp: 0.13, make: clatter(b, r) });
            return drive(b, 1.5);
        },
    },
    crash_l: {
        len: 1.7, n: 3, db: -10.5, wet: 0.35, vary: 0.8, gap: 0.12, make(b, r) {
            thump(b, 0, 44, 0.8, 0.42);
            thump(b, 0.045, 74, 0.5, 0.18);
            noise(b, r, { dur: 0.2, amp: 1.1, type: 'lp', f: 3000, to: 260 });
            noise(b, r, { at: 0.03, dur: 0.3, amp: 0.6, f: 760, to: 330, q: 1.1, buzz: [38, 0.8] });
            modes(b, SHEET, { amp: 0.6, r, loose: 0.3, tune: 0.8, damp: 1.5 });
            modes(b, SHEET, { at: 0.05, amp: 0.3, r, loose: 0.4, tune: 1.3, damp: 1.1 });
            debris(b, r, { at: 0.14, dur: 0.7, n: 11, amp: 0.13, make: clatter(b, r) });
            debris(b, r, { at: 0.1, dur: 0.95, n: 16, amp: 0.085, make: shard(b, r) });
            return drive(b, 1.8);
        },
    },
    wreck: {
        len: 2.6, n: 2, db: -9.5, wet: 0.5, gap: 0.2, reach: 1000, make(b, r) {
            thump(b, 0, 36, 0.8, 0.8);
            noise(b, r, { dur: 0.95, amp: 1.2, type: 'lp', f: 2300, to: 90, bend: 0.6 });
            noise(b, r, { at: 0.06, dur: 1.5, amp: 0.45, type: 'lp', f: 700, to: 120, a: 0.05 });
            noise(b, r, { dur: 0.06, amp: 0.5, f: 1500, q: 0.6 });
            modes(b, SHEET, { at: 0.02, amp: 0.45, r, loose: 0.3, tune: 0.7, damp: 1.8 });
            debris(b, r, { at: 0.25, dur: 1.5, n: 18, amp: 0.13, make: clatter(b, r, 0.9) });
            return drive(b, 1.8);
        },
    },
    hurt: { len: 0.7, n: 3, db: -13.5, wet: 0.25, make(b, r) { thump(b, 0, 60, 1, 0.2); modes(b, SHEET, { amp: 0.7, r, loose: 0.2, tune: 1.1, damp: 1.4 }); noise(b, r, { dur: 0.07, amp: 0.6, f: 1100, q: 0.7 }); return drive(b, 1.5); } },

    // === street furniture
    smash_wood: { len: 0.6, n: 4, db: -17.5, wet: 0.18, vary: 1.5, gap: 0.05, make(b, r) { thump(b, 0, 95, 0.6, 0.09); modes(b, PLANK, { amp: 0.8, r, loose: 0.3 }); noise(b, r, { dur: 0.07, amp: 0.6, f: 1100, to: 600, q: 0.7 }); return debris(b, r, { at: 0.03, dur: 0.36, n: 9, amp: 0.4, make: splinter(b, r) }); } },
    smash_metal: { len: 1.1, n: 4, db: -17.5, wet: 0.25, vary: 2, gap: 0.05, make(b, r, v) { thump(b, 0, 88, 0.5, 0.1); modes(b, [[236, 1, 0.55], [389, 0.7, 0.45], [612, 0.5, 0.34], [1013, 0.3, 0.2], [1720, 0.1, 0.1]], { amp: 0.6, r, loose: 0.12, tune: 1 + v * 0.13 }); noise(b, r, { dur: 0.03, amp: 0.4, f: 1500, q: 0.8 }); return debris(b, r, { at: 0.16, dur: 0.5, n: 4, amp: 0.2, make: clatter(b, r, 0.8) }); } },
    smash_glass: { len: 1.1, n: 4, db: -18.5, wet: 0.25, vary: 1, gap: 0.05, make(b, r) { thump(b, 0, 110, 0.5, 0.07); noise(b, r, { dur: 0.06, amp: 0.5, f: 2100, to: 1300, q: 0.7 }); modes(b, BOTTLE, { amp: 0.3, r, loose: 0.3 }); debris(b, r, { at: 0.015, dur: 0.75, n: 24, amp: 0.3, make: shard(b, r) }); return filter(b, 'lp', 5200); } },
    smash_soft: { len: 0.4, n: 4, db: -22, wet: 0.08, vary: 2, gap: 0.05, make(b, r) { thump(b, 0, 82, 0.35, 0.08); noise(b, r, { dur: 0.2, amp: 0.5, f: 900, to: 1700, q: 0.6, a: 0.008 }); return debris(b, r, { at: 0.02, dur: 0.24, n: 10, amp: 0.3, make: (at, amp) => noise(b, r, { at, dur: 0.03, amp, f: 1300 + r() * 1500, q: 1 }) }); } },
    crack: { len: 0.7, n: 2, db: -16.5, wet: 0.25, make(b, r) { noise(b, r, { dur: 0.018, amp: 0.8, f: 1700, q: 0.7 }); modes(b, BOTTLE, { amp: 0.35, r, loose: 0.3, tune: 0.8 }); for (let k = 0; k < 7; k++) shard(b, r, 0.8)(0.02 + k * k * 0.006 + r() * 0.01, 0.3 * 0.8 ** k); return thump(b, 0, 120, 0.4, 0.07); } },

    // === the car
    boost: {
        len: 1.3, n: 2, db: -14, wet: 0.25, gap: 0.12, make: (_, r) => wide(1.3, r, (b, q, side) => {
            thump(b, 0, 52, 0.55, 0.28);
            noise(b, q, { dur: 0.95, amp: 0.95, a: 0.035, f: 260, to: 1350, q: 0.75, bend: 0.5 });
            noise(b, q, { at: 0.02, dur: 0.6, amp: 0.55, a: 0.05, type: 'lp', f: 900, to: 240 });
            tone(b, { dur: 0.7, f: 72 + side, to: 168 + side * 2, amp: 0.4, a: 0.03, bend: 0.6, harm: [0.5, 0.35, 0.2, 0.1] });
            drive(b, 1.4);
        }),
    },
    boost_empty: { len: 0.5, db: -23, gap: 0.4, make(b, r) { for (const [at, f] of [[0, 104], [0.11, 88], [0.24, 70]]) { tone(b, { at, dur: 0.1, f, to: f * 0.7, amp: 0.7, harm: [0.6, 0.4, 0.2] }); noise(b, r, { at, dur: 0.05, amp: 0.3, f: 700, q: 0.8 }); } return b; } },
    jump: { len: 0.6, db: -20, wet: 0.1, make(b, r) { noise(b, r, { dur: 0.5, amp: 0.7, a: 0.12, f: 380, to: 1300, q: 0.9 }); return tone(b, { dur: 0.35, f: 130, to: 260, amp: 0.45, a: 0.02, harm: [0.3] }); } },
    land: { len: 0.6, n: 3, db: -13, wet: 0.2, vary: 1, make(b, r) { thump(b, 0, 54, 0.6, 0.24); noise(b, r, { dur: 0.1, amp: 0.7, type: 'lp', f: 1100, to: 260 }); modes(b, SHEET, { at: 0.01, amp: 0.16, r, loose: 0.3, damp: 0.7 }); thump(b, 0.13, 62, 0.4, 0.12); clatter(b, r)(0.14, 0.06); return drive(b, 1.4); } },
    nearmiss: { len: 0.6, n: 3, db: -20.5, wet: 0.15, vary: 1.5, gap: 0.2, make: (_, r) => wide(0.6, r, (b, q, side) => { const at = side < 0 ? 0 : 0.06; noise(b, q, { at, dur: 0.45, amp: 0.9, a: 0.11, f: 1250, to: 360, q: 1.4 }); tone(b, { at, dur: 0.36, f: 330, to: 205, amp: 0.2, a: 0.1, harm: [0.4, 0.2] }); }) },
    splash: { len: 1.3, n: 2, db: -15, wet: 0.25, make(b, r) { thump(b, 0, 62, 0.7, 0.18); noise(b, r, { dur: 0.6, amp: 0.9, a: 0.02, f: 700, to: 1900, q: 0.6 }); return debris(b, r, { at: 0.2, dur: 0.9, n: 26, amp: 0.25, make: (at, amp) => { const f = 500 + r() * 900; tone(b, { at, dur: 0.05, f, to: f * 1.7, amp }); } }); } },
    pop: { len: 0.14, n: 5, db: -25, vary: 2, make(b, r) { thump(b, 0, 80, 0.8, 0.07); return noise(b, r, { dur: 0.045, amp: 0.6, type: 'lp', f: 1500, to: 500 }); } },
    door: { len: 0.5, n: 2, db: -20.5, wet: 0.12, make(b, r) { noise(b, r, { dur: 0.02, amp: 0.3, f: 1500, q: 1.2 }); thump(b, 0.09, 78, 0.9, 0.13); noise(b, r, { at: 0.09, dur: 0.06, amp: 0.6, type: 'lp', f: 900, to: 300 }); return modes(b, SHEET, { at: 0.09, amp: 0.1, r, loose: 0.2, damp: 0.5 }); } },
    // A click with a body, then the beam filling the air in front of you
    lights_on: { len: 0.8, db: -21, wet: 0.2, key: true, make(b, r) { noise(b, r, { dur: 0.012, amp: 0.8, f: 1900, q: 1.1 }); modes(b, [[640, 0.7, 0.03], [1480, 0.3, 0.015]], { amp: 0.8 }); thump(b, 0.002, 120, 0.5, 0.05); for (const [m, a] of [[55, 0.32], [60, 0.24], [67, 0.12]]) tone(b, { at: 0.02, dur: 0.7, f: note(m) * 0.94, to: note(m), bend: 0.2, amp: a, a: 0.07, harm: [0.15] }); return b; } },
    lights_off: { len: 0.7, db: -21, wet: 0.2, key: true, make(b, r) { noise(b, r, { dur: 0.012, amp: 0.7, f: 1300, q: 1.1 }); modes(b, [[470, 0.7, 0.03], [1120, 0.25, 0.015]], { amp: 0.8 }); thump(b, 0.002, 96, 0.6, 0.06); for (const [m, a] of [[55, 0.3], [48, 0.3]]) tone(b, { at: 0.01, dur: 0.55, f: note(m), to: note(m) * 0.72, amp: a, a: 0.01, harm: [0.15] }); return b; } },
    horn: { len: 0.5, n: 4, db: -22, wet: 0.25, gap: 0.35, make(b, r, v) { const f = [349, 392, 311, 440][v], long = v % 2 ? 0.34 : 0.22; for (const q of [f, f * 1.26]) tone(b, { dur: long + 0.08, hold: long - 0.02, f: q, amp: 0.4, a: 0.012, harm: [0.7, 0.55, 0.3, 0.2, 0.1] }); return filter(b, 'lp', 1700, 0.6); } },
    horn_rook: { len: 1.2, db: -16.5, wet: 0.4, make(b) { for (const [at, d] of [[0, 0.16], [0.26, 0.6]]) for (const f of [146.8, 174.6, 220]) tone(b, { at, dur: d + 0.14, hold: d, f, amp: 0.4, a: 0.02, harm: [0.8, 0.6, 0.45, 0.3, 0.2, 0.1] }); return drive(filter(b, 'lp', 1300, 0.7), 1.3); } },
    hey: {
        len: 0.45, n: 6, db: -23, wet: 0.2, vary: 0.8, gap: 0.6, make(b, r, v) {
            const f = [150, 215, 178, 255, 128, 235][v];
            noise(b, r, { dur: 0.05, amp: 0.12, f: 1500, q: 0.8, a: 0.02 });
            return vox(b, r, { at: 0.035, dur: 0.3, hold: 0.06, f: f * 1.12, to: f * 0.8, a: 0.025, vowels: v % 3 === 2 ? ['o', 'u'] : ['e', 'i'], soft: 0.35, size: f > 200 ? 1.12 : 1 });
        },
    },

    // === the pulse: breath in, let go, and the street goes quiet
    pulse: {
        len: 2.1, db: -10, wet: 0.45, make: (_, r) => wide(2.1, r, (b, q, side) => {
            tone(b, { dur: 0.15, f: 150, to: 720 + side * 6, amp: 0.4, a: 0.06, harm: [0.5, 0.2] });
            noise(b, q, { dur: 0.15, amp: 0.3, a: 0.1, f: 400, to: 1900, q: 1.5 });
            const at = 0.14;
            thump(b, at, 42, 0.9, 0.6);
            noise(b, q, { at, dur: 0.09, amp: 0.8, f: 1500, to: 700, q: 0.7 });
            tone(b, { at, dur: 0.5, f: 620, to: 58, amp: 0.6, bend: 0.4, harm: [0.5, 0.4, 0.3, 0.2], fm: [0.5, 1.6, 0.2] });
            noise(b, q, { at: at + 0.02, dur: 1.4, amp: 0.6, a: 0.08, f: 1100, to: 160, q: 0.7, bend: 0.6 }); // the ring running outwards
            for (let k = 0; k < 9; k++) noise(b, q, { at: at + 0.08 + q() * 0.7, dur: 0.02 + q() * 0.03, amp: 0.25 * (1 - k / 12), f: 1100 + q() * 1000, q: 3, buzz: [100, 0.9] });
            drive(b, 1.5);
        }),
    },
    powerdown: { len: 1.3, n: 3, db: -18.5, wet: 0.3, vary: 1.5, gap: 0.05, make(b, r) { noise(b, r, { dur: 0.02, amp: 0.5, f: 1500, q: 1 }); tone(b, { at: 0.01, dur: 1.1, hold: 0.2, f: 330, to: 38, bend: 0.7, amp: 0.7, harm: [0.5, 0.3, 0.2, 0.1] }); tone(b, { at: 0.01, dur: 0.8, hold: 0.1, f: 497, to: 60, bend: 0.7, amp: 0.25, harm: [0.3] }); return filter(b, 'lp', 1500, 0.6); } },

    // === the law. Low brass, no alarms
    spotted: { len: 0.9, db: -17.5, wet: 0.3, key: true, make(b, r) { for (const [at, m, d] of [[0, 57, 0.1], [0.14, 64, 0.32]]) for (const x of [m - 12, m, m + 7]) tone(b, { at, dur: d + 0.18, hold: d, f: note(x) * 0.985, to: note(x), bend: 0.1, amp: 0.3, a: 0.015, harm: [0.7, 0.5, 0.35, 0.2, 0.1] }); thump(b, 0, 60, 0.7, 0.14); thump(b, 0.14, 52, 1, 0.22); noise(b, r, { at: 0.14, dur: 0.05, amp: 0.2, f: 1200 }); return filter(b, 'lp', 1500, 0.7); } },
    alert: { len: 0.8, db: -20.5, wet: 0.35, key: true, make(b) { for (const [at, m] of [[0, 69], [0.13, 72]]) tone(b, { at, dur: 0.45, hold: 0.05, f: note(m - 12), amp: 0.5, a: 0.008, harm: [0.6, 0.35, 0.18, 0.08] }); thump(b, 0, 66, 0.6, 0.12); return filter(b, 'lp', 1700, 0.7); } },
    lost: { len: 1.6, db: -21.5, wet: 0.5, key: true, make(b, r) { noise(b, r, { dur: 0.9, amp: 0.16, a: 0.2, f: 900, to: 300, q: 0.8 }); mallet(b, 0.02, 76, 0.7, 0.6); mallet(b, 0.17, 72, 0.7, 0.7); mallet(b, 0.32, 67, 0.8, 1.1); return tone(b, { at: 0.3, dur: 1.2, f: note(48), amp: 0.3, a: 0.1 }); } },
    busted: { len: 2.2, db: -12.5, wet: 0.5, key: true, make(b, r) { thump(b, 0, 44, 0.8, 0.4); modes(b, [[118, 0.9, 1.1], [209, 0.7, 0.9], [341, 0.5, 0.7], [563, 0.3, 0.45], [905, 0.15, 0.25]], { amp: 0.8, r }); noise(b, r, { dur: 0.08, amp: 0.7, type: 'lp', f: 1600, to: 500 }); for (const [at, m] of [[0.42, 57], [0.62, 56], [0.82, 52]]) for (const x of [m, m - 12]) tone(b, { at, dur: at > 0.8 ? 1.2 : 0.3, f: note(x), amp: 0.35, a: 0.015, harm: [0.6, 0.4, 0.25, 0.1] }); return drive(filter(b, 'lp', 1700), 1.2); } },
    gate: { len: 1.5, db: -18.5, wet: 0.3, reach: 900, make(b, r) { thump(b, 0, 70, 0.6, 0.12); modes(b, SHEET, { amp: 0.3, r, tune: 0.8 }); tone(b, { at: 0.05, dur: 1.1, hold: 0.85, f: 88, to: 126, amp: 0.35, a: 0.08, harm: [0.5, 0.35, 0.25, 0.12] }); for (let k = 0; k < 9; k++) noise(b, r, { at: 0.1 + k * 0.105, dur: 0.035, amp: 0.3, f: 1000, q: 1.5 }); thump(b, 1.12, 55, 1, 0.2); modes(b, SHEET, { at: 1.12, amp: 0.35, r, tune: 0.7 }); return filter(b, 'lp', 2600); } },

    // === work
    item: { len: 0.7, db: -20.5, wet: 0.3, key: true, gap: 0.05, make(b) { mallet(b, 0, 79, 0.7, 0.3); mallet(b, 0.07, 84, 0.8, 0.5); return tone(b, { at: 0.07, dur: 0.4, f: note(91), amp: 0.08, a: 0.01 }); } },
    throw: { len: 0.35, n: 3, db: -23, vary: 2, make(b, r) { noise(b, r, { dur: 0.24, amp: 0.8, a: 0.07, f: 600, to: 1500, q: 1.3 }); return noise(b, r, { at: 0.02, dur: 0.05, amp: 0.2, f: 1900, q: 0.8 }); } },
    stunt: { len: 1, db: -19.5, wet: 0.4, key: true, make(b, r) { noise(b, r, { dur: 0.4, amp: 0.2, a: 0.15, f: 500, to: 1700, q: 1 }); [67, 72, 74, 76, 79, 84].forEach((m, i) => mallet(b, i * 0.045, m, 0.5 + i * 0.06, 0.25 + i * 0.06)); return b; } },
    steam: { len: 1.5, n: 2, db: -20, wet: 0.3, make(b, r) { noise(b, r, { dur: 1.3, amp: 0.8, a: 0.02, hold: 0.15, f: 1700, to: 800, q: 0.7 }); return noise(b, r, { dur: 0.7, amp: 0.4, type: 'lp', f: 600, to: 200 }); } },
    count: { len: 0.35, db: -19, wet: 0.15, key: true, make(b, r) { noise(b, r, { dur: 0.01, amp: 0.3, f: 1400 }); return mallet(b, 0, 67, 0.9, 0.22), tone(b, { dur: 0.13, f: note(55), amp: 0.4, a: 0.002 }); } },
    go: { len: 1.1, db: -16, wet: 0.35, key: true, make(b, r) { thump(b, 0, 58, 0.7, 0.18); noise(b, r, { dur: 0.3, amp: 0.12, a: 0.01, f: 1200, to: 2200, q: 0.8 }); for (const m of [67, 72, 76, 79]) tone(b, { dur: 0.75, hold: 0.12, f: note(m), amp: 0.3, a: 0.005, harm: [0.3, 0.12] }); return b; } },
    check: { len: 0.6, db: -19, wet: 0.25, key: true, gap: 0.1, make(b, r) { noise(b, r, { dur: 0.15, amp: 0.15, a: 0.03, f: 800, to: 1800, q: 1 }); mallet(b, 0, 72, 0.8, 0.2); mallet(b, 0.055, 79, 0.9, 0.4); return b; } },
    checkpoint: { len: 1.2, db: -19, wet: 0.35, key: true, make(b) { mallet(b, 0, 72, 0.7, 0.3); mallet(b, 0.09, 76, 0.7, 0.35); glass(b, 0.18, 79, 0.5, 0.9); return tone(b, { at: 0.18, dur: 0.6, f: note(60), amp: 0.25, a: 0.02 }); } },
    hook: { len: 0.6, n: 2, db: -17.5, wet: 0.2, make(b, r) { clatter(b, r, 0.8)(0, 0.4); clatter(b, r, 0.9)(0.05, 0.3); thump(b, 0.1, 66, 0.9, 0.16); return modes(b, SHEET, { at: 0.1, amp: 0.5, r, tune: 1.2, damp: 1.1 }); } },
    unhook: { len: 0.6, n: 2, db: -19.5, wet: 0.2, make(b, r) { modes(b, SHEET, { amp: 0.5, r, tune: 1.5, damp: 0.8 }); noise(b, r, { dur: 0.02, amp: 0.4, f: 1500 }); return debris(b, r, { at: 0.06, dur: 0.35, n: 6, amp: 0.3, make: clatter(b, r) }); } },
    load: { len: 0.5, n: 3, db: -19, wet: 0.12, vary: 1, make(b, r) { thump(b, 0, 76, 1, 0.14); modes(b, PLANK, { amp: 0.5, r, loose: 0.2, tune: 0.8 }); noise(b, r, { dur: 0.06, amp: 0.4, type: 'lp', f: 1000 }); splinter(b, r)(0.09, 0.2); return b; } },
    reward: { len: 2.4, db: -18, wet: 0.5, key: true, make(b, r) { [60, 64, 67, 72, 76, 79].forEach((m, i) => mallet(b, i * 0.075, m, 0.7, 0.6)); glass(b, 0.45, 84, 0.45, 1.7); glass(b, 0.52, 79, 0.3, 1.7); for (const m of [48, 55, 64]) tone(b, { at: 0.42, dur: 1.7, f: note(m), amp: 0.25, a: 0.06, harm: [0.2] }); noise(b, r, { at: 0.35, dur: 1, amp: 0.05, a: 0.2, f: 1700, to: 2600, q: 1 }); return b; } },
    learnt: { len: 2, db: -19, wet: 0.45, key: true, make(b) { [[67, 0], [72, 0.11], [76, 0.22], [81, 0.33], [79, 0.5]].forEach(([m, at], i) => (i < 4 ? mallet(b, at, m, 0.6, 0.45) : glass(b, at, m, 0.6, 1.3))); return tone(b, { at: 0.5, dur: 1.2, f: note(60), amp: 0.3, a: 0.05, harm: [0.2] }); } },
    // Somebody presses the button on a handset: squelch, a breath of line noise, click
    radio: { len: 0.4, n: 3, db: -25, gap: 0.3, vary: 0.5, make(b, r) { noise(b, r, { dur: 0.13, hold: 0.1, amp: 0.6, f: 1350, q: 1.6, buzz: [31 + r() * 14, 0.5] }); noise(b, r, { at: 0.13, dur: 0.12, amp: 0.15, f: 1100, q: 1.2, a: 0.01 }); noise(b, r, { dur: 0.01, amp: 0.7, f: 1700, q: 1 }); return modes(b, [[820, 0.4, 0.03]], { at: 0.13 }); } },

    // === weather
    thunder: {
        len: 6, n: 3, db: -14, wet: 0.4, vary: 2, gap: 1, make: (_, r) => {
            const hits = Array.from({ length: 7 }, (__, k) => [0.05 + (k + r() * 0.8) * 0.33, 0.3 + r() * 0.7]);
            return wide(6, r, (b, q, side) => {
                noise(b, q, { dur: 0.3, amp: 0.5, a: 0.01, type: 'lp', f: 1500, to: 300 });
                for (const [at, a] of hits) noise(b, q, { at: at + side * 0.02 + 0.02, dur: 1.3 + a, amp: a * 0.9, a: 0.05, type: 'lp', f: 170 + a * 210, to: 60 });
                noise(b, q, { at: 0.3, dur: 5.5, amp: 0.65, a: 0.9, type: 'lp', f: 130, to: 45 });
                drive(b, 1.2);
            });
        },
    },

    // === menus: felt, wood and one warm bar. Quiet
    ui_move: { len: 0.12, n: 3, db: -31, gap: 0.03, key: true, make(b, r, v) { mallet(b, 0, 72 + [0, 2, 4][v], 0.6, 0.09); return noise(b, r, { dur: 0.008, amp: 0.25, f: 1200 }); } },
    ui_select: { len: 0.6, db: -24, wet: 0.2, key: true, make(b, r) { noise(b, r, { dur: 0.012, amp: 0.4, f: 1100 }); thump(b, 0, 130, 0.3, 0.05); mallet(b, 0, 72, 0.7, 0.2); mallet(b, 0.06, 79, 0.8, 0.45); return b; } },
    ui_back: { len: 0.45, db: -26, wet: 0.15, key: true, make(b, r) { noise(b, r, { dur: 0.012, amp: 0.3, f: 900 }); mallet(b, 0, 76, 0.6, 0.18); mallet(b, 0.06, 69, 0.7, 0.35); return b; } },
    ui_no: { len: 0.35, db: -25, make(b, r) { for (const at of [0, 0.1]) { thump(b, at, 105, 0.8, 0.08); noise(b, r, { at, dur: 0.03, amp: 0.3, type: 'lp', f: 800 }); } return b; } },
    ui_open: { len: 0.7, db: -26, wet: 0.25, key: true, make(b, r) { noise(b, r, { dur: 0.3, amp: 0.4, a: 0.08, f: 420, to: 1400, q: 1 }); mallet(b, 0.05, 67, 0.5, 0.3); mallet(b, 0.12, 74, 0.5, 0.5); return b; } },
    ui_next: { len: 0.14, n: 3, db: -30, vary: 1, make(b, r) { noise(b, r, { dur: 0.03, amp: 0.5, f: 1250, to: 800, q: 1.2 }); return thump(b, 0, 190, 0.3, 0.04); } },
    ui_on: { len: 0.35, db: -26, wet: 0.1, key: true, make(b, r) { noise(b, r, { dur: 0.01, amp: 0.6, f: 1500, q: 1.1 }); modes(b, [[590, 0.6, 0.03]], {}); mallet(b, 0.02, 79, 0.5, 0.25); return b; } },

    // === for the scenes
    phone: { len: 1.5, db: -22, wet: 0.25, key: true, make(b) { for (const at of [0, 0.42]) for (let k = 0; k < 5; k++) mallet(b, at + k * 0.055, k % 2 ? 79 : 76, 0.6, 0.09); return b; } },
    hangup: { len: 0.6, db: -25, make(b, r) { noise(b, r, { dur: 0.02, amp: 0.7, f: 1100, q: 1 }); thump(b, 0, 130, 0.5, 0.05); noise(b, r, { at: 0.05, dur: 0.4, amp: 0.15, f: 1000, q: 0.9 }); return b; } },
    static: { len: 1, n: 2, db: -25, make(b, r) { for (let k = 0; k < 9; k++) noise(b, r, { at: r() * 0.8, dur: 0.05 + r() * 0.12, amp: 0.3 + r() * 0.5, f: 600 + r() * 800, q: 1.6, buzz: [30 + r() * 60, 0.8] }); return b; } },
    switch: { len: 0.3, n: 2, db: -20, wet: 0.2, make(b, r) { noise(b, r, { dur: 0.012, amp: 0.7, f: 1500, q: 1 }); modes(b, [[540, 0.7, 0.05], [1230, 0.3, 0.025]], { r, loose: 0.05 }); return thump(b, 0.003, 98, 0.8, 0.07); } },
    // A street dying: the hum runs down and the last relay lets go
    blackout: { len: 3, db: -13.5, wet: 0.5, key: true, make: (_, r) => wide(3, r, (b, q, side) => { thump(b, 0, 40, 1.1, 0.5); noise(b, q, { dur: 0.08, amp: 0.6, type: 'lp', f: 1500, to: 400 }); tone(b, { dur: 2.4, hold: 0.5, f: 130.8 + side * 0.4, to: 30, amp: 0.6, bend: 0.8, harm: [0.6, 0.4, 0.25, 0.15] }); noise(b, q, { dur: 1.8, amp: 0.3, a: 0.04, f: 1300, to: 130, q: 0.8 }); thump(b, 2.2, 52, 0.5, 0.2); }) },
    whoosh: { len: 0.9, n: 2, db: -19, wet: 0.2, make(b, r) { return noise(b, r, { dur: 0.8, amp: 0.8, a: 0.28, f: 320, to: 1300, q: 0.9 }); } },
    roar: { len: 1.9, n: 3, db: -17, gap: 0.3, make(b, r) { noise(b, r, { dur: 1.8, amp: 0.9, a: 0.7, hold: 0.2, type: 'lp', f: 260, to: 170 }); noise(b, r, { dur: 1.7, amp: 0.25, a: 0.8, f: 520, to: 380, q: 0.7 }); return tone(b, { dur: 1.7, f: 41, to: 36, amp: 0.4, a: 0.6 }); } },
    boom: { len: 2.2, db: -11, wet: 0.5, make(b, r) { thump(b, 0, 34, 1.5, 1.1); noise(b, r, { dur: 1.2, amp: 0.7, type: 'lp', f: 900, to: 70 }); return drive(b, 1.4); } },
    ...INSIDE,
};

// Other names people may reach for
export const ALIAS = { ring: 'phone', call: 'phone', zap: 'pulse', explosion: 'wreck', lightning: 'thunder', rumble: 'boom', honk: 'horn', powerup: 'power_hum', smash: 'smash_wood', crash: 'crash_l', tyre: 'skid', ui_learn: 'learnt', ui_learnt: 'learnt', open: 'ui_open', select: 'ui_select' };

// Paint one variant: always [mono] or [left, right], finished to its loudness
export function render(name, variant = 0) {
    const s = SFX[name];
    let seed = 7 + variant * 101;
    for (let i = 0; i < name.length; i++) seed = (seed * 31 + name.charCodeAt(i)) | 0;
    const blank = buf(s.len), made = s.make(blank, rng(seed), variant) ?? blank;
    const channels = Array.isArray(made) ? made : [made];
    for (const b of channels) filter(b, 'hp', 26, 0.7); // nothing below hearing eats the headroom
    return finish(channels, s.db, 0.95);
}

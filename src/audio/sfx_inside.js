// Coins, tyres, and everything that makes a noise on the wrong side of a bank's front door. Same recipes as sfx.js.
import { buf, debris, drive, filter, modes, noise, note, tone, vox } from './dsp.js';

const thump = (b, at, f, amp, dur) => tone(b, { at, dur, f: f * 2.4, to: f, bend: 0.25, amp, a: 0.002 });
const tick = (b, r, at, f, amp, dur = 0.02) => { noise(b, r, { at, dur, amp, f, q: 2 }); tone(b, { at, dur: dur * 1.4, f: f * 0.6, amp: amp * 0.4, a: 0.001 }); };
const LOCKER = [[190, 0.8, 0.2], [340, 0.6, 0.16], [560, 0.4, 0.1], [910, 0.2, 0.06]];
const STEEL = [[96, 1, 1.3], [171, 0.7, 1], [288, 0.5, 0.8], [473, 0.3, 0.5], [820, 0.12, 0.25]];
const chirp = (b, at, m, amp, t = 0.12) => { tone(b, { at, dur: t, f: note(m), amp, a: 0.002, harm: [0.3, 0.1] }); };

export const INSIDE = {
    // === the streets
    coin: { len: 0.3, db: -21, key: true, reach: 900, make(b) { chirp(b, 0, 84, 0.5, 0.05); chirp(b, 0.035, 91, 0.8, 0.24); } },
    coin_run: { len: 0.8, db: -17, wet: 0.2, key: true, make(b) { [79, 84, 88, 91, 96].forEach((m, i) => chirp(b, i * 0.055, m, 0.7, 0.35)); } },
    bars: { len: 0.7, n: 2, db: -13, wet: 0.2, make(b, r) { for (const at of [0, 0.13]) { thump(b, at, 90, 0.6, 0.1); modes(b, LOCKER, { at, amp: 0.8, r, loose: 0.1, tune: 1.4 }); } tone(b, { at: 0.15, dur: 0.5, f: 180, to: 520, amp: 0.25, a: 0.05, harm: [0.4, 0.2] }); } },
    heal: { len: 0.7, db: -17, wet: 0.2, key: true, make(b) { [72, 76, 79, 84].forEach((m, i) => chirp(b, i * 0.07, m, 0.7, 0.3)); } },
    boost_full: { len: 0.5, db: -20, wet: 0.2, key: true, make(b, r) { tone(b, { dur: 0.35, f: note(60), to: note(72), amp: 0.4, a: 0.02, harm: [0.4] }); chirp(b, 0.16, 84, 0.5, 0.3); noise(b, r, { dur: 0.3, amp: 0.12, f: 900, to: 2600, q: 1.2, a: 0.08 }); } },
    clean: { len: 0.25, n: 2, db: -24, gap: 0.12, make(b, r) { noise(b, r, { dur: 0.2, amp: 0.7, a: 0.02, f: 1300 + r() * 200, to: 700, q: 2.2 }); tone(b, { dur: 0.14, f: 620, to: 540, amp: 0.15, a: 0.02 }); } },
    skid: { len: 0.6, n: 3, db: -20, gap: 0.2, make(b, r) { const f = 760 + r() * 120; tone(b, { dur: 0.5, hold: 0.15, f, to: f * 0.82, amp: 0.4, a: 0.03, harm: [0.5, 0.3], vib: [31, 0.02] }); noise(b, r, { dur: 0.5, hold: 0.1, amp: 0.6, a: 0.03, f: 1000, to: 600, q: 1.4 }); return filter(b, 'lp', 3000); } },
    lay: { len: 0.35, n: 2, db: -17, make(b, r) { thump(b, 0, 130, 0.7, 0.12); modes(b, LOCKER, { amp: 0.5, r, loose: 0.2, tune: 1.7, damp: 0.6 }); tick(b, r, 0.13, 2100, 0.35); } },
    clack: { len: 0.25, n: 3, db: -21, reach: 900, make(b, r) { for (const at of [0, 0.075]) { thump(b, at, 74, 0.6, 0.09); modes(b, STEEL, { at, amp: 0.3, r, loose: 0.1, tune: 3, damp: 0.12 }); } } },
    train: { len: 2.6, db: -12, wet: 0.4, reach: 2600, make(b, r) { for (const [f, a] of [[311, 0.5], [370, 0.45], [466, 0.4], [554, 0.25]]) tone(b, { dur: 2.4, hold: 1.2, f: f * 0.985, to: f, bend: 0.1, amp: a, a: 0.06, harm: [0.6, 0.35, 0.2] }); noise(b, r, { dur: 2.3, hold: 1.2, amp: 0.15, a: 0.08, f: 1500, q: 0.7 }); return filter(b, 'lp', 3200); } },
    cash: { len: 0.6, n: 2, db: -16, wet: 0.1, make(b, r) { tick(b, r, 0, 1900, 0.5); thump(b, 0.03, 180, 0.35, 0.07); modes(b, [[2093, 0.7, 0.5], [3136, 0.3, 0.35], [4186, 0.12, 0.2]], { at: 0.09, amp: 0.55, r, loose: 0.01 }); } },
    spray: { len: 1.1, db: -20, make(b, r) { for (let k = 0; k < 4; k++) tick(b, r, k * 0.07, 2300, 0.45); noise(b, r, { at: 0.34, dur: 0.7, hold: 0.45, amp: 0.6, a: 0.02, f: 3000, q: 0.6 }); return filter(b, 'lp', 5200); } },

    // === feet and hands
    step: { len: 0.1, n: 6, db: -31, vary: 1.5, reach: 260, make(b, r) { thump(b, 0, 95 + r() * 25, 0.6, 0.05); noise(b, r, { dur: 0.03, amp: 0.3, f: 700 + r() * 300, q: 1.1 }); } },
    step_run: { len: 0.12, n: 6, db: -25, vary: 1.5, reach: 400, make(b, r) { thump(b, 0, 115 + r() * 25, 0.8, 0.06); noise(b, r, { dur: 0.045, amp: 0.5, f: 950 + r() * 400, q: 0.9 }); } },
    rustle: { len: 0.3, n: 4, db: -27, vary: 2, make(b, r) { for (let k = 0; k < 4; k++) noise(b, r, { at: k * 0.055 + r() * 0.02, dur: 0.06 + r() * 0.05, amp: 0.4 + r() * 0.4, a: 0.01, f: 1500 + r() * 1400, q: 0.9 }); } },
    pick: { len: 0.3, n: 5, db: -25, vary: 1, make(b, r) { for (let k = 0; k < 3; k++) tick(b, r, k * 0.08 + r() * 0.03, 2200 + r() * 1200, 0.5, 0.012); modes(b, [[1700, 0.3, 0.05]], { at: 0.2, amp: 0.4, r, loose: 0.2 }); } },
    dial: { len: 0.3, n: 4, db: -26, vary: 0.6, make(b, r) { for (let k = 0; k < 5; k++) tick(b, r, k * 0.05, 1500 + r() * 300, 0.45, 0.01); } },
    pin_feel: { len: 0.06, n: 3, db: -23, vary: 0.4, make(b, r) { tick(b, r, 0, 2900, 0.6, 0.01); } },
    pin_set: { len: 0.2, n: 3, db: -15, vary: 0.6, make(b, r) { tick(b, r, 0, 1700, 0.8, 0.014); thump(b, 0.004, 210, 0.5, 0.05); modes(b, [[2350, 0.5, 0.09], [3540, 0.25, 0.06]], { amp: 0.45, r, loose: 0.03 }); } },
    pin_slip: { len: 0.28, n: 3, db: -15, vary: 1, make(b, r) { for (let k = 0; k < 4; k++) tick(b, r, k * 0.035 + r() * 0.01, 1500 - k * 230, 0.6, 0.014); thump(b, 0.13, 105, 0.6, 0.09); } },
    latch: { len: 0.35, n: 2, db: -19, make(b, r) { tick(b, r, 0, 1400, 0.6); thump(b, 0.09, 120, 0.6, 0.09); modes(b, LOCKER, { at: 0.09, amp: 0.5, r, loose: 0.2, tune: 2 }); } },
    click: { len: 0.08, n: 2, db: -24, make(b, r) { tick(b, r, 0, 1900, 0.7, 0.012); tick(b, r, 0.03, 1300, 0.4, 0.012); } },
    dig: { len: 0.4, n: 5, db: -22, vary: 2, reach: 420, make(b, r) { noise(b, r, { dur: 0.2, amp: 0.7, a: 0.03, f: 1300 + r() * 500, to: 700, q: 1.6 }); debris(b, r, { at: 0.12, dur: 0.25, n: 9, amp: 0.4, make: (at, amp) => noise(b, r, { at, dur: 0.012, amp, f: 1800 + r() * 1200, q: 1.5 }) }); } },
    punch: { len: 0.2, n: 4, db: -14, vary: 1.5, make(b, r) { thump(b, 0, 82, 1, 0.12); noise(b, r, { dur: 0.05, amp: 0.8, type: 'lp', f: 1700, to: 500, q: 0.8 }); return drive(b, 1.6); } },
    thud: { len: 0.4, n: 3, db: -18, vary: 1, make(b, r) { thump(b, 0, 56, 0.9, 0.2); thump(b, 0.11, 70, 0.4, 0.12); noise(b, r, { dur: 0.09, amp: 0.35, type: 'lp', f: 700 }); } },
    bag: { len: 0.35, n: 3, db: -20, vary: 1, make(b, r) { noise(b, r, { dur: 0.16, amp: 0.6, a: 0.03, f: 900, to: 1500, q: 0.9 }); thump(b, 0.1, 88, 0.5, 0.12); for (let k = 0; k < 4; k++) modes(b, [[2400, 0.3, 0.06], [3300, 0.2, 0.04]], { at: 0.1 + r() * 0.12, amp: 0.18, r, loose: 0.4 }); } },
    stash: { len: 0.5, n: 2, db: -15, make(b, r) { thump(b, 0, 66, 1, 0.2); modes(b, LOCKER, { at: 0.005, amp: 0.4, r, loose: 0.2, damp: 0.7 }); noise(b, r, { dur: 0.12, amp: 0.5, type: 'lp', f: 900 }); } },
    locker: { len: 0.5, n: 2, db: -20, make(b, r) { modes(b, LOCKER, { amp: 0.5, r, loose: 0.1, tune: 1.3 }); thump(b, 0.2, 80, 0.5, 0.1); modes(b, LOCKER, { at: 0.2, amp: 0.9, r, loose: 0.1 }); } },
    jam: { len: 0.8, db: -15, make(b, r) { tone(b, { dur: 0.35, f: 420, to: 70, amp: 0.5, a: 0.005, harm: [0.7, 0.5, 0.4, 0.3] }); modes(b, STEEL, { at: 0.3, amp: 0.8, r, tune: 1.8, damp: 0.35 }); noise(b, r, { at: 0.3, dur: 0.4, amp: 0.25, a: 0.05, f: 1700, q: 0.7 }); return drive(b, 1.5); } },
    drill: { len: 1.5, n: 2, db: -20, reach: 520, make(b, r) { tone(b, { dur: 1.45, hold: 1.2, f: 148, to: 156, amp: 0.4, a: 0.05, harm: [0.8, 0.6, 0.5, 0.3, 0.3, 0.2], vib: [19, 0.012] }); noise(b, r, { dur: 1.45, hold: 1.2, amp: 0.35, a: 0.08, f: 1500, q: 1.4 }); return filter(drive(b, 1.4), 'lp', 2600); } },

    // === shots
    shot: { len: 0.6, n: 3, db: -10, wet: 0.35, reach: 1400, make(b, r) { thump(b, 0, 60, 1, 0.16); noise(b, r, { dur: 0.05, amp: 1, type: 'lp', f: 4200, to: 900, q: 0.7 }); noise(b, r, { at: 0.02, dur: 0.4, amp: 0.3, type: 'lp', f: 900, to: 200 }); return drive(b, 2); } },
    shot_hush: { len: 0.25, n: 3, db: -20, make(b, r) { noise(b, r, { dur: 0.09, amp: 0.8, f: 1100, to: 500, q: 1 }); tick(b, r, 0.05, 2100, 0.4); thump(b, 0, 110, 0.4, 0.05); } },
    spang: { len: 0.35, n: 4, db: -20, vary: 3, make(b, r) { const f = 1500 + r() * 900; tone(b, { dur: 0.3, f, to: f * 0.55, amp: 0.45, a: 0.001 }); noise(b, r, { dur: 0.03, amp: 0.8, f: 2000, q: 0.8 }); } },

    // === the ones who watch
    notice: { len: 0.25, db: -23, key: true, reach: 420, make(b) { chirp(b, 0, 67, 0.7, 0.1); chirp(b, 0.07, 68, 0.6, 0.16); } },
    huh: { len: 0.32, n: 3, db: -17, vary: 1.5, reach: 420, make(b, r) { vox(b, r, { dur: 0.27, hold: 0.06, f: 118 + r() * 20, to: 168 + r() * 30, vowels: ['uh', 'a'], amp: 0.9, breath: 0.12 }); } },
    spot: { len: 0.55, db: -12, wet: 0.2, key: true, make(b, r) { for (const m of [60, 66, 72, 78]) tone(b, { dur: 0.5, f: note(m), amp: 0.35, a: 0.002, harm: [0.7, 0.5, 0.4, 0.25] }); thump(b, 0, 70, 0.8, 0.2); noise(b, r, { dur: 0.06, amp: 0.4, f: 1600, q: 0.7 }); return filter(b, 'lp', 3400); } },
    shout: { len: 0.5, n: 3, db: -13, vary: 1, make(b, r) { vox(b, r, { dur: 0.16, f: 190, to: 230, vowels: ['e', 'e'], amp: 1, soft: 0.2 }); vox(b, r, { at: 0.17, dur: 0.3, f: 240, to: 160, vowels: ['a', 'u'], amp: 1, soft: 0.2 }); return drive(b, 1.6); } },
    alarm: { len: 1.3, db: -12, wet: 0.35, make(b, r) { for (let k = 0; k < 9; k++) modes(b, [[1180, 0.8, 0.5], [1745, 0.4, 0.4], [2630, 0.16, 0.2]], { at: k * 0.06, amp: 0.5 * (1 - k * 0.05), r, loose: 0.01 }); thump(b, 0, 60, 0.7, 0.3); } },
    bell: { len: 1, db: -19, wet: 0.2, make(b, r) { for (let k = 0; k < 11; k++) modes(b, [[985, 0.7, 0.35], [1490, 0.35, 0.25], [2210, 0.12, 0.15]], { at: k * 0.052, amp: 0.45, r, loose: 0.01 }); return filter(b, 'lp', 3600); } },
    beep: { len: 0.16, db: -22, reach: 420, make(b) { tone(b, { dur: 0.12, hold: 0.06, f: 1320, amp: 0.6, a: 0.003, harm: [0.2] }); } },

    // === doors
    door_in: { len: 0.45, n: 3, db: -23, vary: 1, reach: 420, make(b, r) { tone(b, { dur: 0.28, hold: 0.1, f: 210, to: 260, amp: 0.14, a: 0.05, harm: [0.6, 0.5, 0.3], vib: [27, 0.05] }); tick(b, r, 0, 1300, 0.4); thump(b, 0.02, 120, 0.4, 0.07); } },
    unlock: { len: 0.4, n: 2, db: -17, make(b, r) { tick(b, r, 0, 2200, 0.5); tick(b, r, 0.09, 1600, 0.6); thump(b, 0.17, 120, 0.7, 0.09); modes(b, LOCKER, { at: 0.17, amp: 0.45, r, loose: 0.1, tune: 1.8 }); } },
    safe: { len: 0.9, db: -15, wet: 0.15, key: true, make(b, r) { thump(b, 0, 74, 0.9, 0.16); modes(b, STEEL, { amp: 0.5, r, loose: 0.05, tune: 1.6, damp: 0.5 }); [76, 83, 88].forEach((m, i) => chirp(b, 0.2 + i * 0.07, m, 0.4, 0.4)); } },
    vault: { len: 2.2, db: -10, wet: 0.4, reach: 1600, make(b, r) { for (const at of [0, 0.16, 0.3]) { thump(b, at, 62, 0.8, 0.14); modes(b, LOCKER, { at, amp: 0.5, r, loose: 0.1 }); } tone(b, { at: 0.4, dur: 1.1, hold: 0.5, f: 62, to: 84, amp: 0.35, a: 0.2, harm: [0.8, 0.6, 0.5, 0.3], vib: [13, 0.04] }); modes(b, STEEL, { at: 1.35, amp: 1, r, loose: 0.03 }); thump(b, 1.35, 42, 1, 0.4); return drive(b, 1.3); } },
};

// Nobody speaks: every letter that types out is one soft syllable. Pitch, size of the mouth and temper make the person.
import { buf, drive, filter, finish, rng, tone, vox } from './dsp.js';

// f: pitch, size: smaller = bigger person, soft: how much is rounded off, len: seconds, move: how far the pitch wanders
export const VOICES = {
    moss: { f: 172, size: 0.94, soft: 0.45, len: 0.075, move: 1.6, vowels: ['uh', 'a', 'o', 'e'], breath: 0.16 },    // gravel and tea
    june: { f: 262, size: 1.12, soft: 0.45, len: 0.062, move: 3, vowels: ['a', 'e', 'i', 'uh'], breath: 0.05 },
    voss: { f: 124, size: 1, soft: 0.85, len: 0.085, move: 0.8, vowels: ['o', 'u', 'uh', 'o'], breath: 0.03 },      // never raises it
    rook: { f: 98, size: 0.88, soft: 0.5, len: 0.08, move: 1.2, vowels: ['o', 'uh', 'a', 'o'], breath: 0.1 },
    pearl: { f: 196, size: 1, soft: 0.5, len: 0.08, move: 2.2, vowels: ['a', 'o', 'a', 'uh'], breath: 0.1 },
    otto: { f: 84, size: 0.8, soft: 0.65, len: 0.095, move: 2, vowels: ['o', 'o', 'u', 'uh'], breath: 0.08 },
    ida: { f: 208, size: 1.04, soft: 0.3, len: 0.06, move: 1.6, vowels: ['a', 'e', 'uh', 'a'], breath: 0.08 },
    vivi: { f: 318, size: 1.2, soft: 0.4, len: 0.05, move: 4, vowels: ['i', 'e', 'a', 'i'], breath: 0.04 },
    sol: { f: 146, size: 0.98, soft: 0.6, len: 0.095, move: 2.4, vowels: ['a', 'o', 'uh', 'a'], breath: 0.12, fall: 0.86 },
    hank: { f: 104, size: 0.86, soft: 0.6, len: 0.07, move: 0.9, vowels: ['uh', 'a', 'uh', 'o'], breath: 0.14 },
    fern: { f: 158, size: 1.06, soft: 0.8, len: 0.07, move: 2.2, vowels: ['e', 'uh', 'i', 'u'], breath: 0.3 },
    nino: { f: 188, size: 1.05, soft: 0.4, len: 0.06, move: 3.4, vowels: ['a', 'o', 'e', 'i'], breath: 0.05, fall: 1.1 },
    dispatch: { f: 176, size: 1, soft: 0.2, len: 0.06, move: 1, vowels: ['a', 'e', 'uh', 'e'], breath: 0.25, radio: true },
    voice: { f: 294, size: 1.1, soft: 0.6, len: 0.07, move: 3, vowels: ['a', 'i', 'e', 'a'], breath: 0.02, chime: true, fall: 1.04 },
};
export const TAKES = 6;
const DB = -26;

export function voiceOf(who) {
    if (VOICES[who]) return VOICES[who];
    let h = 7;
    for (const c of String(who)) h = (h * 31 + c.charCodeAt(0)) & 0xffff;
    return { f: 120 + h % 150, size: 0.9 + (h % 7) / 25, soft: 0.5, len: 0.07, move: 2, vowels: ['a', 'uh', 'e', 'o'], breath: 0.1 };
}

export function syllable(who, take) {
    const v = voiceOf(who), r = rng(take * 13 + Math.round(v.f)), b = buf(v.len + 0.03);
    // Pitches of one person sit on a small scale, so chatter sounds like a tune somebody mumbles
    const f = v.f * 2 ** ([0, 2, -2, 1, -1, 3][take] * v.move / 3 / 12 * 1.6);
    vox(b, r, { dur: v.len + 0.02, hold: v.len * 0.35, a: 0.009, f: f * 1.03, to: f * (v.fall ?? 0.95), amp: 1, vowels: [v.vowels[take % 4], v.vowels[(take + 1) % 4]], breath: v.breath, soft: v.soft, size: v.size });
    if (v.chime) tone(b, { dur: v.len + 0.02, f: f * 2, amp: 0.05, a: 0.006 });
    if (v.radio) { filter(b, 'bp', 1050, 0.7); drive(b, 3); filter(b, 'lp', 2400); }
    return finish([b], DB - (v.radio ? 2 : 0), 0.6);
}

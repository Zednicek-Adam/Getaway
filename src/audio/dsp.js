// A small sound workshop in plain JavaScript. Every effect in the game is drawn into a Float32Array with these tools
// once, then only played back: cheap while driving, and it can be tested in Node.
export const SR = 44100;
const TAU = Math.PI * 2;

export function rng(seed = 1) {
    let s = (seed * 2654435761) >>> 0 || 1;
    return () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const buf = (seconds) => new Float32Array(Math.max(1, Math.ceil(seconds * SR)));
export const semis = (n) => 2 ** (n / 12);
export const note = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Attack, hold, then an exponential fall that reaches -60 dB at `dur`
function envelope(dur, a, hold) {
    const na = Math.max(1, a * SR), nh = na + hold * SR, fall = Math.exp(-6.9 / Math.max(1, dur * SR - nh));
    let e = 1;
    return (i) => (i < na ? i / na : i < nh ? 1 : (e *= fall));
}

// One period of a tone with overtones, for the long ones
function cycle(harm) {
    const w = new Float32Array(2049);
    for (let i = 0; i <= 2048; i++) {
        const p = TAU * i / 2048;
        w[i] = Math.sin(p);
        for (let h = 0; h < harm.length; h++) w[i] += harm[h] * Math.sin(p * (h + 2));
    }
    return w;
}

// A pitched voice. `to` glides over the length, `harm` are the levels of the overtones, `fm` = [ratio, depth, falls to]
export function tone(out, { at = 0, dur = 0.2, f = 440, to = f, amp = 1, a = 0.003, hold = 0, harm = null, fm = null, vib = null, bend = 1, phase = 0 }) {
    const i0 = Math.floor(at * SR), n = Math.min(Math.floor(dur * SR), out.length - i0);
    const env = envelope(dur, a, hold), lr = Math.log(to / f);
    const wave = harm && n > 4000 ? cycle(harm) : null;
    let p = phase, inc = 0;
    for (let i = 0; i < n; i++) {
        if ((i & 15) === 0) {
            const x = i / n;
            let fc = f * Math.exp(lr * (bend === 1 ? x : x ** bend));
            if (vib) fc *= 1 + vib[1] * Math.sin(TAU * vib[0] * i / SR);
            inc = TAU * fc / SR;
        }
        p += inc;
        let q = p;
        if (fm) q += fm[1] * (fm[2] ? Math.exp(-i / (fm[2] * SR)) : 1) * Math.sin(p * fm[0]);
        let y;
        if (wave) {
            const x = (q / TAU - Math.floor(q / TAU)) * 2048, k = x | 0;
            y = wave[k] + (wave[k + 1] - wave[k]) * (x - k);
        } else y = Math.sin(q);
        if (harm && !wave) for (let h = 0; h < harm.length; h++) if (harm[h]) y += harm[h] * Math.sin(q * (h + 2));
        out[i0 + i] += y * env(i) * amp;
    }
    return out;
}

// Filtered noise; the filter slides from `f` to `to` and keeps its level however narrow it gets. `buzz` = [rate, depth] makes it rattle
export function noise(out, r, { at = 0, dur = 0.2, amp = 1, a = 0.002, hold = 0, type = 'bp', f = 1000, to = f, q = 0.7, bend = 1, buzz = null }) {
    const i0 = Math.floor(at * SR), n = Math.min(Math.floor(dur * SR), out.length - i0);
    const env = envelope(dur, a, hold), lr = Math.log(to / f), k = 1 / q;
    let s1 = 0, s2 = 0, a1 = 0, a2 = 0, a3 = 0, level = 1;
    for (let i = 0; i < n; i++) {
        if ((i & 31) === 0) {
            const x = i / n, fc = clamp(f * Math.exp(lr * (bend === 1 ? x : x ** bend)), 20, SR * 0.45), g = Math.tan(Math.PI * fc / SR);
            const band = type === 'lp' ? fc : type === 'hp' ? SR / 2 - fc : fc * 1.57 / q;
            level = Math.min(9, 0.6 / Math.sqrt(Math.min(1, band * 2 / SR)));
            a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
        }
        const x = r() * 2 - 1, v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
        s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
        let y = type === 'lp' ? v2 : type === 'hp' ? x - k * v1 - v2 : v1 * k;
        if (buzz) y *= 1 - buzz[1] + buzz[1] * Math.sin(TAU * buzz[0] * i / SR) ** 2;
        out[i0 + i] += y * env(i) * amp * level;
    }
    return out;
}

// Something struck: a handful of ringing modes [Hz, level, seconds to -60 dB]
export function modes(out, list, { at = 0, amp = 1, tune = 1, damp = 1, r = null, loose = 0 } = {}) {
    const i0 = Math.floor(at * SR);
    for (const [f0, level, t60] of list) {
        const f = f0 * tune * (r ? 1 + (r() - 0.5) * loose : 1), d = Math.exp(-6.9 / (t60 * damp * SR));
        const w = TAU * f / SR, c = 2 * Math.cos(w) * d, dd = d * d;
        let y1 = 0, y2 = -Math.sin(w) * level * amp * (r ? 0.8 + r() * 0.4 : 1) / d;
        const n = Math.min(Math.floor(t60 * damp * SR * 1.1), out.length - i0);
        for (let i = 0; i < n; i++) {
            const y = c * y1 - dd * y2;
            y2 = y1; y1 = y;
            out[i0 + i] += y;
        }
    }
    return out;
}

// Bits falling and settling: many small hits, thinning out
export function debris(out, r, { at = 0, dur = 0.6, n = 14, amp = 0.3, make }) {
    for (let i = 0; i < n; i++) {
        const x = (i + r()) / n;
        make(at + dur * x ** 1.5, amp * (1 - x) ** 1.3 * (0.4 + 0.6 * r()), r);
    }
    return out;
}

// A small voice: pulses through two or three mouth shapes. `vowels` = [from, to], each [F1, F2, F3]
export const VOWELS = { a: [760, 1250, 2500], e: [520, 1750, 2500], i: [310, 2050, 2700], o: [480, 850, 2400], u: [340, 760, 2200], uh: [600, 1150, 2400] };
export function vox(out, r, { at = 0, dur = 0.2, f = 180, to = f, amp = 1, a = 0.01, hold = 0, vowels = ['a', 'a'], breath = 0.05, soft = 0.5, size = 1 }) {
    const i0 = Math.floor(at * SR), n = Math.min(Math.floor(dur * SR), out.length - i0), env = envelope(dur, a, hold);
    const A = VOWELS[vowels[0]], B = VOWELS[vowels[1] ?? vowels[0]], lr = Math.log(to / f);
    const s = [[0, 0], [0, 0], [0, 0]], c = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], G = [1, 0.5 * (1 - soft * 0.6), 0.16 * (1 - soft)], Q = [5, 8, 9];
    let p = 0, lp = 0;
    for (let i = 0; i < n; i++) {
        const x = i / n;
        if ((i & 31) === 0) for (let j = 0; j < 3; j++) {
            const g = Math.tan(Math.PI * (A[j] + (B[j] - A[j]) * x) * size / SR), k = 1 / Q[j], a1 = 1 / (1 + g * (g + k));
            c[j][0] = a1; c[j][1] = g * a1; c[j][2] = g * g * a1;
        }
        p += f * Math.exp(lr * x) / SR;
        p -= Math.floor(p);
        // A rounded glottal pulse: open for 60 % of the time, then shut
        const src = (p < 0.6 ? Math.sin(Math.PI * p / 0.6) ** 2 * (1 - 0.5 * p) : 0) - 0.27 + (r() * 2 - 1) * breath;
        lp += (src - lp) * (1 - soft * 0.7);
        let y = lp * 0.25;
        for (let j = 0; j < 3; j++) {
            const m = s[j], v3 = lp - m[1], v1 = c[j][0] * m[0] + c[j][1] * v3, v2 = m[1] + c[j][1] * m[0] + c[j][2] * v3;
            m[0] = 2 * v1 - m[0]; m[1] = 2 * v2 - m[1];
            y += v1 * G[j];
        }
        out[i0 + i] += y * env(i) * amp;
    }
    return out;
}

// Filter a whole buffer in place
export function filter(b, type, f, q = 0.7) {
    const g = Math.tan(Math.PI * Math.min(f, SR * 0.45) / SR), k = 1 / q, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    let s1 = 0, s2 = 0;
    for (let i = 0; i < b.length; i++) {
        const x = b[i], v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
        s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
        b[i] = type === 'lp' ? v2 : type === 'hp' ? x - k * v1 - v2 : type === 'bp' ? v1 * k : x + (q - 1) * v1 * k;
    }
    return b;
}

// Warm overload: rounds the peaks and thickens what is under them
export function drive(b, k = 1.5) {
    const n = 1 / Math.tanh(k);
    for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k) * n;
    return b;
}

export function mixIn(out, b, gain = 1, at = 0) {
    const i0 = Math.floor(at * SR);
    for (let i = 0; i < b.length && i0 + i < out.length; i++) out[i0 + i] += b[i] * gain;
    return out;
}

export function peak(b) {
    let m = 0;
    for (let i = 0; i < b.length; i++) { const v = Math.abs(b[i]); if (v > m) m = v; }
    return m;
}

// The loudest tenth of a second in dB, weighted roughly as ears do (less bass, more presence)
export function loudness(channels) {
    const win = Math.floor(SR * 0.1), hop = win >> 2;
    let best = 1e-12;
    const sums = [];
    for (const ch of channels) {
        const b = filter(Float32Array.from(ch), 'hp', 60, 0.6);
        let lp = 0, acc = 0, k = 0;
        for (let i = 0; i < b.length; i++) {
            lp += (b[i] - lp) * 0.19;
            const y = lp + (b[i] - lp) * 1.58;
            acc += y * y;
            if ((i + 1) % hop === 0 || i === b.length - 1) { sums[k] = (sums[k] ?? 0) + acc; acc = 0; k++; }
        }
    }
    for (let i = 0; i < sums.length; i++) best = Math.max(best, ((sums[i] ?? 0) + (sums[i + 1] ?? 0) + (sums[i + 2] ?? 0) + (sums[i + 3] ?? 0)) / win / channels.length);
    return 10 * Math.log10(best);
}

// Bring a finished sound to a loudness in dB, round off what sticks out, and end it in silence
export function finish(channels, db, ceiling = 0.9) {
    const g = 10 ** ((db - loudness(channels)) / 20), tail = Math.floor(SR * 0.012);
    for (const b of channels) {
        for (let i = 0; i < b.length; i++) {
            let v = b[i] * g;
            const m = Math.abs(v), knee = ceiling * 0.6;
            if (m > knee) v = Math.sign(v) * (knee + (ceiling - knee) * Math.tanh((m - knee) / (ceiling - knee)));
            b[i] = v;
        }
        for (let i = 0; i < tail && i < b.length; i++) b[b.length - 1 - i] *= i / tail;
        b[0] = 0;
    }
    return channels;
}

// Turn a stretch of sound into a loop: its tail melts into its beginning
export function loopable(b, seconds) {
    const n = Math.floor(seconds * SR), len = b.length - n, out = b.slice(0, len);
    for (let i = 0; i < n; i++) {
        const x = (i / n) * Math.PI / 2;
        out[i] = b[i] * Math.sin(x) + b[len + i] * Math.cos(x);
    }
    return out;
}

// A parameter that only talks to the audio thread when there is news
export function knob(param, value = param.value) {
    let last = value;
    param.value = value;
    return (v, now, tc = 0.05) => {
        if (!Number.isFinite(v) || Math.abs(v - last) <= Math.abs(last) * 0.004 + 1e-5) return;
        last = v;
        param.setTargetAtTime(v, now, tc);
    };
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => (v > a ? (v < b ? v : b) : a); // NaN becomes a

export function gain(ctx, value, to) {
    const g = ctx.createGain();
    g.gain.value = value;
    if (to) g.connect(to);
    return g;
}

export function biquad(ctx, type, f, q = 0.7, db = 0) {
    const n = ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    if (db) n.gain.value = db;
    return n;
}

export function toBuffer(ctx, channels, rate = 44100) {
    const b = ctx.createBuffer(channels.length, channels[0].length, rate);
    channels.forEach((c, i) => b.getChannelData(i).set(c));
    return b;
}

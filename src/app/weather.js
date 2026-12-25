// Rain and snow, and a slow blend from one to the next.
const WEATHER = {
    clear: {},
    drizzle: { rain: 0.32 },
    rain: { rain: 0.75, wx: 0.2 },
    storm: { rain: 0.95, wx: -0.6, thunder: 1 },
    flurry: { snow: 0.22, wx: 0.2 },
    snow: { snow: 0.6, wx: 0.3 },
};
const KEYS = ['rain', 'snow', 'wx', 'thunder'];

export function createWeather() {
    const now = { rain: 0, snow: 0, wx: 0, thunder: 0 }, out = { rain: 0, snow: 0, wind: [0, 0], lightning: 0 };
    let next = 6, flash = 0;
    return {
        out,
        // True on the frame lightning strikes
        update(dt, kind, { quick = false } = {}) {
            const want = WEATHER[kind] ?? WEATHER.clear, k = quick ? 1 : 1 - Math.exp(-dt * 0.7);
            for (const q of KEYS) now[q] += ((want[q] ?? 0) - now[q]) * k;
            out.rain = now.rain < 0.004 ? 0 : now.rain; out.snow = now.snow < 0.004 ? 0 : now.snow;
            out.wind[0] = now.wx + 0.1;
            let struck = false;
            if (now.thunder > 0.5 && (next -= dt) <= 0) { next = 7 + Math.random() * 12; flash = 1; struck = true; }
            flash = Math.max(0, flash - dt * 2.6);
            out.lightning = flash > 0.55 && flash < 0.68 ? 0.1 : flash;
            return struck;
        },
    };
}

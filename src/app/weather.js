// What each kind of weather is made of, and a slow blend from one to the next.
export const WEATHER = {
    clear: { fog: 0.05 },
    drizzle: { rain: 0.3, wet: 0.7, fog: 0.1 },
    rain: { rain: 0.7, wet: 1, fog: 0.12 },
    storm: { rain: 0.95, wet: 1, fog: 0.16, wx: -0.6, thunder: 1 },
    fog: { fog: 0.6, wet: 0.45 },
    snow: { snow: 0.6, fog: 0.08, aurora: 0.5, wx: 0.3 },
    blizzard: { snow: 1, fog: 0.5, wx: 1.1 },
    aurora: { snow: 0.2, aurora: 1, fog: 0.04, wx: 0.1 },
    embers: { embers: 0.8, fog: 0.16 },
    dust: { dust: 0.5, wx: 0.6 },
    fireflies: { fireflies: 0.8, fog: 0.14 },
    dawn: { sun: 1, fog: 0.1 },
};
const KEYS = ['rain', 'snow', 'fog', 'dust', 'embers', 'fireflies', 'wet', 'aurora', 'sun', 'wx', 'thunder'];

export function createWeather() {
    const now = Object.fromEntries(KEYS.map((k) => [k, 0]));
    const out = { wind: [0, 0], lightning: 0 };
    let next = 6;
    let flash = 0;
    return {
        out,
        update(dt, kind, { quick = false, sun = null } = {}) {
            const want = WEATHER[kind] ?? WEATHER.clear;
            const k = quick ? 1 : 1 - Math.exp(-dt * 0.7);
            for (const q of KEYS) now[q] += ((want[q] ?? 0) - now[q]) * k;
            if (sun !== null) now.sun = sun;
            for (const q of KEYS) if (q !== 'wx' && q !== 'thunder') out[q] = now[q] < 0.004 ? 0 : now[q];
            out.wind[0] = now.wx + 0.1;
            let struck = false;
            if (now.thunder > 0.5) {
                next -= dt;
                if (next <= 0) { next = 7 + Math.random() * 12; flash = 1; struck = true; }
            }
            flash = Math.max(0, flash - dt * 2.6);
            out.lightning = flash > 0.55 && flash < 0.68 ? 0.1 : flash;
            return struck;
        },
    };
}

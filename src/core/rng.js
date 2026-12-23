// Seeded random numbers: the same seed builds the same city on every machine
export function makeRng(seed) {
    let a = seed >>> 0;
    const next = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
        next,
        int: (min, max) => min + Math.floor(next() * (max - min + 1)),
        range: (min, max) => min + next() * (max - min),
        chance: (p) => next() < p,
        pick: (list) => list[Math.floor(next() * list.length)],
        // entries: [[value, weight], ...]
        weighted(entries) {
            let roll = next() * entries.reduce((s, [, w]) => s + w, 0);
            for (const [value, w] of entries) if ((roll -= w) < 0) return value;
            return entries[entries.length - 1][0];
        },
        shuffle(list) {
            for (let i = list.length - 1; i > 0; i--) {
                const j = Math.floor(next() * (i + 1));
                [list[i], list[j]] = [list[j], list[i]];
            }
            return list;
        },
    };
}

export const hash2 = (x, y, s = 0) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

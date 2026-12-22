// Seeded random numbers. The same seed gives the same map on every machine,
// which is what lets an online guest build the host's city from one number.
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
            const total = entries.reduce((s, [, w]) => s + w, 0);
            let roll = next() * total;
            for (const [value, w] of entries) {
                roll -= w;
                if (roll < 0) return value;
            }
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

export const randomSeed = () => Math.floor(Math.random() * 0xffffffff);

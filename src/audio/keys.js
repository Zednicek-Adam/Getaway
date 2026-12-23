// Which key everything is in. Every place and track has a home key; bells, rewards and lamps are written in C major and
// moved there, so whatever the player does is in tune with the music.
// `home` = semitones from C to the major key that shares the music's notes (D minor -> F). `lit` = the sting variant and how
// far to move it (they are written in A, C and F).
export const KEYS = {
    old: { home: 5, lit: ['f', 0] },          // D minor
    docks: { home: 3, lit: ['f', -2] },       // C minor
    frost: { home: -3, lit: ['a', 0] },       // F# minor
    foundry: { home: -2, lit: ['a', 1] },     // G minor
    neon: { home: -3, lit: ['c', -3] },       // F# minor
    beach: { home: -4, lit: ['a', -1] },      // A flat
    desert: { home: 0, lit: ['c', 0] },       // A minor
    garden: { home: -5, lit: ['f', 2] },      // E minor
    downtown: { home: -5, lit: ['a', -2] },   // E minor
    title: { home: -5, lit: ['f', 2] },
    boss: { home: 3, lit: ['f', -2] },
    finale: { home: -5, lit: ['a', -2] },
    dawn: { home: 4, lit: ['f', -1] },
    garage: { home: 5, lit: ['f', 0] },
};
export const keyOf = (name) => KEYS[name] ?? KEYS.old;

// The region and job stings are in E minor / G major: move them only where the step is small
export function stingFor(name, key) {
    const k = keyOf(key);
    if (name === 'lit') return { file: `sting_lit_${k.lit[0]}`, rate: 2 ** (k.lit[1] / 12) };
    const step = ((k.home + 5 + 18) % 12) - 6;
    return { file: `sting_${name}`, rate: name === 'fail' || Math.abs(step) > 4 ? 1 : 2 ** (step / 12) };
}

// Major pentatonic: any handful of these, in any order, sounds meant
const STEPS = [0, 2, 4, 7, 9];
export const penta = (i) => STEPS[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);

// The lamps of one block coming on: where the run goes. Mostly up, never the same twice, always home at the end.
export function tinkRun(rand, n = 11) {
    const out = [];
    let i = Math.floor(rand() * 3) - 1;
    for (let k = 0; k < n; k++) {
        out.push(i);
        i += k % 4 === 3 ? -1 - Math.floor(rand() * 2) : 1 + Math.floor(rand() * 1.6);
        i = Math.max(-1, Math.min(9, i));
    }
    out[n - 1] = 10;
    return out;
}

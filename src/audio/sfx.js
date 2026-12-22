// Every one-shot effect as data: a list of voices the engine synthesises on
// the spot, so effects cost no downloads. The palette is a toy city's: tin,
// rubber, brass and paper. Pitched rewards sit in E major, the key of the
// title theme, so they don't fight the music.
//
// A voice:
//   wave    'square' | 'triangle' | 'sawtooth' | 'sine' | 'noise'
//   at      start, in seconds from the trigger
//   dur     length in seconds; the voice fades out over it
//   vol     peak gain (0..1)
//   freq    pitch in Hz (tones only); `to` slides the pitch there over dur
//   filter  { type, freq, to, q }: a biquad, `to` sweeps its cutoff
//   fm      { ratio, depth }: a sine wobbling the pitch, for bells and metal
//   attack  seconds to reach full volume (default 3 ms)
//   flat    true holds the volume to the end instead of fading from the start
//   echo    0..1, how much goes to the reverb

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 'E6' / 'F#5' / 'Bb3' -> Hz (A4 = 440)
export function noteFreq(name) {
    const match = /^([A-G])([#b]?)(-?\d)$/.exec(name);
    if (!match) throw new Error(`bad note ${name}`);
    const [, letter, accidental, octave] = match;
    const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
    const midi = 12 * (Number(octave) + 1) + SEMITONES[letter] + shift;
    return 440 * 2 ** ((midi - 69) / 12);
}

const run = (wave, notes, { step, ring = step, vol, at = 0, echo, fm }) =>
    notes.map((note, i) => ({ wave, at: at + i * step, dur: ring, vol, freq: noteFreq(note), echo, fm }));
const noise = (at, dur, vol, type, freq, to, more = {}) => ({ wave: 'noise', at, dur, vol, filter: { type, freq, to, q: more.q }, ...more });
const tone = (wave, at, dur, vol, freq, to, more = {}) => ({ wave, at, dur, vol, freq, to, ...more });
// Struck metal: a sine with an inharmonic wobble
const bell = (at, dur, vol, freq, echo = 0.3) => ({ wave: 'sine', at, dur, vol, freq, fm: { ratio: 2.76, depth: 1.6 }, echo });

export const SFX = {
    // --- the board: flaps, paper and the ticket punch
    flap: [noise(0, 0.018, 0.1, 'bandpass', 2600, 1400, { q: 1.4 }), tone('square', 0, 0.012, 0.025, 180)],
    move: [noise(0, 0.02, 0.14, 'bandpass', 1900, undefined, { q: 2 }), tone('triangle', 0, 0.035, 0.12, noteFreq('B5'))],
    select: [noise(0, 0.03, 0.22, 'bandpass', 900, 500, { q: 2 }), noise(0.055, 0.03, 0.2, 'highpass', 2800), tone('triangle', 0.05, 0.12, 0.2, noteFreq('E6'))],
    back: [noise(0, 0.03, 0.18, 'bandpass', 700, 400, { q: 2 }), tone('triangle', 0, 0.1, 0.16, noteFreq('B4'), noteFreq('E4'))],
    denied: [tone('square', 0, 0.07, 0.07, 150), tone('square', 0.09, 0.11, 0.07, 120)],
    punch: [noise(0, 0.02, 0.4, 'highpass', 2200), tone('square', 0, 0.05, 0.16, 210, 70), noise(0.07, 0.05, 0.2, 'bandpass', 3400, 1700, { q: 3 })],
    // Three rising chimes before an announcement
    chime: [bell(0, 0.9, 0.16, noteFreq('B4'), 0.6), bell(0.22, 0.9, 0.16, noteFreq('E5'), 0.6), bell(0.44, 1.4, 0.18, noteFreq('G#5'), 0.7)],

    // --- pickups
    // Pitched up the scale along a string of coins (see engine: `rate`)
    coin: [bell(0, 0.2, 0.3, noteFreq('E6'), 0.12), tone('square', 0, 0.035, 0.09, noteFreq('B6'))],
    bag: [noise(0, 0.07, 0.2, 'bandpass', 1400, 600), bell(0.02, 0.2, 0.16, noteFreq('E6')), bell(0.07, 0.2, 0.15, noteFreq('G#6')), bell(0.12, 0.3, 0.14, noteFreq('B6'))],
    gold: [bell(0, 0.7, 0.2, noteFreq('E5'), 0.5), bell(0.05, 0.8, 0.16, noteFreq('B5'), 0.5), bell(0.12, 0.9, 0.13, noteFreq('E6'), 0.5), tone('sine', 0, 0.12, 0.4, 120, 60)],
    loose: [noise(0, 0.12, 0.16, 'highpass', 3000, 6000), bell(0.05, 0.2, 0.14, noteFreq('B5'))],
    power: run('triangle', ['E5', 'B5', 'E6'], { step: 0.05, ring: 0.14, vol: 0.26, echo: 0.15 }),
    armor: [tone('square', 0, 0.05, 0.1, 320, 180), bell(0.03, 0.35, 0.2, 410, 0.2), noise(0, 0.05, 0.2, 'highpass', 4000)],
    life: run('square', ['E5', 'G#5', 'B5', 'E6', 'B5', 'E6'], { step: 0.075, ring: 0.12, vol: 0.09, echo: 0.3 }),
    crate: [tone('triangle', 0, 0.08, 0.4, 170, 90), noise(0, 0.06, 0.24, 'lowpass', 1200), noise(0.08, 0.18, 0.05, 'highpass', 5000), tone('square', 0.1, 0.1, 0.06, noteFreq('E6'))],
    fuel: [tone('sine', 0, 0.1, 0.24, 260, 520), tone('sine', 0.08, 0.1, 0.24, 300, 620), tone('sine', 0.16, 0.12, 0.24, 360, 760)],
    pump: [tone('sine', 0, 0.06, 0.13, 330, 460)],
    combo: [tone('square', 0, 0.06, 0.1, noteFreq('B5')), tone('square', 0.05, 0.16, 0.12, noteFreq('E6'), noteFreq('F#6'), { echo: 0.2 })],
    close: [noise(0, 0.22, 0.4, 'bandpass', 700, 3600, { q: 1.6, attack: 0.05 }), tone('triangle', 0.1, 0.12, 0.16, noteFreq('B5'))],
    // Till, drawer, coins
    bank: [
        noise(0, 0.05, 0.3, 'highpass', 3000), tone('square', 0, 0.05, 0.12, 190, 90), bell(0.06, 1.1, 0.24, noteFreq('E6'), 0.5), bell(0.075, 1.1, 0.13, noteFreq('B6'), 0.5),
        ...[0.16, 0.2, 0.25, 0.29, 0.34, 0.4].map((at, i) => bell(at, 0.12, 0.09, noteFreq(['G#6', 'E6', 'B6', 'G#6', 'E6', 'B6'][i]), 0.1)),
    ],
    buy: [noise(0, 0.12, 0.2, 'bandpass', 1500, 3800, { q: 5 }), noise(0.13, 0.12, 0.2, 'bandpass', 1500, 3800, { q: 5 }), bell(0.26, 0.5, 0.2, noteFreq('B5'))],

    // --- whoever was on the pavement
    leap: [tone('triangle', 0, 0.07, 0.2, 520, 940), tone('triangle', 0.07, 0.12, 0.16, 940, 610)],
    fly: [tone('sawtooth', 0, 0.12, 0.07, 1500, 1050, { filter: { type: 'bandpass', freq: 1800, q: 3 } }), tone('sawtooth', 0.14, 0.16, 0.07, 1620, 980, { filter: { type: 'bandpass', freq: 1800, q: 3 } }), noise(0, 0.25, 0.08, 'bandpass', 900, 500, { q: 1 })],
    cluck: [tone('square', 0, 0.045, 0.07, 620, 480), tone('square', 0.08, 0.045, 0.07, 640, 500), tone('square', 0.17, 0.14, 0.08, 700, 1080)],
    slide: [tone('square', 0, 0.09, 0.06, 330, 270, { fm: { ratio: 0.12, depth: 0.5 } }), noise(0.08, 0.3, 0.12, 'bandpass', 4200, 2400, { q: 3, attack: 0.04 })],

    // --- driving
    horn: [tone('sawtooth', 0, 0.24, 0.1, 392, undefined, { flat: true, filter: { type: 'lowpass', freq: 1800 } }), tone('sawtooth', 0, 0.24, 0.1, 494, undefined, { flat: true, filter: { type: 'lowpass', freq: 1800 } })],
    skid: [noise(0, 0.22, 0.4, 'bandpass', 1900, 1300, { q: 6, attack: 0.015 }), tone('sawtooth', 0, 0.16, 0.06, 840, 700, { filter: { type: 'bandpass', freq: 1700, q: 4 } })],
    ice: [noise(0, 0.45, 0.28, 'bandpass', 5200, 3000, { q: 5, attack: 0.05 }), tone('sine', 0, 0.4, 0.05, 1500, 900)],
    nitro: [noise(0, 0.75, 0.42, 'bandpass', 300, 2600, { q: 0.8, attack: 0.03, echo: 0.2 }), tone('sawtooth', 0, 0.6, 0.12, 70, 260, { filter: { type: 'lowpass', freq: 900 } }), tone('sine', 0, 0.16, 0.5, 130, 45)],
    nitroFull: run('triangle', ['B4', 'E5', 'B5'], { step: 0.045, ring: 0.14, vol: 0.24 }),
    push: [tone('triangle', 0, 0.12, 0.25, 110, 70), noise(0, 0.1, 0.1, 'lowpass', 700)],
    dry: [tone('sawtooth', 0, 0.1, 0.1, 110, 60, { filter: { type: 'lowpass', freq: 700 } }), tone('sawtooth', 0.14, 0.1, 0.09, 95, 50, { filter: { type: 'lowpass', freq: 600 } }), tone('sawtooth', 0.3, 0.3, 0.08, 80, 28, { filter: { type: 'lowpass', freq: 500 } })],
    launch: [noise(0, 0.5, 0.2, 'bandpass', 500, 2400, { q: 1, attack: 0.1 }), tone('sine', 0, 0.45, 0.22, 180, 620)],
    land: [tone('sine', 0, 0.22, 0.6, 120, 38), noise(0, 0.14, 0.35, 'lowpass', 900, 200), noise(0.04, 0.1, 0.1, 'bandpass', 2600, undefined, { q: 4 })],
    thrown: [tone('sine', 0, 0.8, 0.2, 300, 1100), noise(0, 0.9, 0.24, 'bandpass', 400, 1800, { q: 2, attack: 0.2 })],

    // --- knocks. Tin toys: a thump, a rattle, something still ringing
    bump: [tone('sine', 0, 0.12, 0.5, 170, 60), noise(0, 0.07, 0.3, 'lowpass', 1800, 500), bell(0.01, 0.2, 0.06, 620, 0.1)],
    ram: [tone('sine', 0, 0.24, 0.7, 150, 42), noise(0, 0.16, 0.5, 'lowpass', 3000, 500), bell(0, 0.4, 0.15, 330, 0.3), bell(0.05, 0.3, 0.08, 507, 0.2), noise(0.14, 0.2, 0.08, 'highpass', 5000)],
    clang: [bell(0, 0.6, 0.24, 280, 0.4), bell(0, 0.4, 0.12, 431, 0.4), noise(0, 0.05, 0.4, 'highpass', 2500), tone('sine', 0, 0.12, 0.5, 120, 60)],
    smash: [noise(0, 0.12, 0.4, 'bandpass', 2400, 800), bell(0, 0.24, 0.12, 540, 0.2), tone('sine', 0, 0.12, 0.45, 160, 60), noise(0.1, 0.24, 0.09, 'highpass', 6000)],
    wreck: [tone('sine', 0, 0.4, 0.8, 130, 32), noise(0, 0.35, 0.55, 'lowpass', 4200, 300, { echo: 0.3 }), bell(0.02, 0.6, 0.14, 247, 0.5), bell(0.1, 0.5, 0.09, 392, 0.5), noise(0.22, 0.35, 0.07, 'highpass', 5000), bell(0.42, 0.25, 0.05, 880, 0.4)],
    explosion: [tone('sine', 0, 0.9, 0.95, 110, 24), noise(0, 0.9, 0.8, 'lowpass', 3800, 110, { echo: 0.6 }), noise(0, 0.08, 0.5, 'highpass', 1500), noise(0.25, 0.8, 0.12, 'bandpass', 1400, 400, { echo: 0.5 })],
    bust: [tone('sine', 0, 0.7, 0.9, 120, 26), noise(0, 0.7, 0.6, 'lowpass', 3000, 140, { echo: 0.5 }), ...run('sawtooth', ['E4', 'D4', 'C4', 'B3'], { step: 0.17, ring: 0.24, vol: 0.1, at: 0.35, echo: 0.3 })],
    barrier: [noise(0, 0.05, 0.4, 'bandpass', 1300), tone('triangle', 0, 0.09, 0.4, 420, 180), noise(0.09, 0.05, 0.2, 'bandpass', 1700), noise(0.2, 0.04, 0.12, 'bandpass', 2000)],

    // --- weapons
    bombDrop: [tone('triangle', 0, 0.1, 0.35, 300, 120), noise(0.05, 0.6, 0.06, 'highpass', 5000, undefined, { flat: true })],
    tick: [tone('square', 0, 0.03, 0.14, 1200)],
    rocket: [noise(0, 0.6, 0.5, 'bandpass', 500, 3400, { q: 1, echo: 0.3 }), tone('sawtooth', 0, 0.35, 0.12, 700, 120), tone('sine', 0, 0.12, 0.5, 160, 60)],

    // --- the law
    star: [tone('square', 0, 0.1, 0.1, 660), tone('square', 0.1, 0.1, 0.1, 880), tone('square', 0.2, 0.1, 0.1, 660), tone('square', 0.3, 0.16, 0.1, 880)],
    starsGone: run('triangle', ['B5', 'G#5', 'E5'], { step: 0.09, ring: 0.2, vol: 0.18, echo: 0.3 }),
    heli: [...[0, 0.09, 0.18, 0.27].map((at) => noise(at, 0.07, 0.3, 'lowpass', 500)), tone('square', 0.38, 0.2, 0.05, 440, 520)],
    roadblock: [noise(0, 0.08, 0.3, 'bandpass', 800), tone('triangle', 0, 0.1, 0.35, 130, 80), noise(0.12, 0.08, 0.26, 'bandpass', 900), tone('triangle', 0.12, 0.1, 0.35, 120, 70)],
    light: [tone('square', 0, 0.5, 0.05, 520, 540, { flat: true }), tone('sine', 0, 0.09, 0.3, 90)],
    radio: [noise(0, 0.05, 0.3, 'bandpass', 2200, undefined, { q: 3, flat: true }), tone('square', 0.05, 0.04, 0.03, 1400)],

    // --- the railway. Two reeds a third apart, breathy, with a tail
    whistle: [
        ...[[0, 0.28], [0.36, 0.9]].flatMap(([at, dur]) => [
            ...[466, 554, 698].map((f) => tone('sawtooth', at, dur, 0.055, f, f * 0.985, { flat: true, attack: 0.05, echo: 0.8, filter: { type: 'lowpass', freq: 2100 } })),
            noise(at, dur, 0.06, 'bandpass', 2400, undefined, { q: 1, attack: 0.04, flat: true, echo: 0.7 }),
        ]),
    ],
    ding: [bell(0, 0.34, 0.24, 1180, 0.25)],
    brakes: [noise(0, 1.3, 0.1, 'bandpass', 4200, 2600, { q: 9, attack: 0.2, echo: 0.4 }), noise(1.1, 0.8, 0.22, 'highpass', 2500, undefined, { attack: 0.02 })],
    shunt: [tone('sine', 0, 0.3, 0.9, 95, 34), bell(0, 1.1, 0.24, 196, 0.6), bell(0.02, 0.8, 0.13, 311, 0.6), noise(0, 0.1, 0.5, 'highpass', 1800), noise(0.13, 0.05, 0.3, 'bandpass', 900), noise(0.23, 0.05, 0.2, 'bandpass', 900)],
    rails: [noise(0, 0.3, 0.2, 'bandpass', 3000, 5200, { q: 8 }), bell(0, 0.5, 0.13, 740, 0.4), tone('triangle', 0.05, 0.2, 0.2, noteFreq('E5'), noteFreq('B5'))],
    ship: [tone('sawtooth', 0, 1.7, 0.13, 92, 90, { flat: true, attack: 0.15, echo: 0.8, filter: { type: 'lowpass', freq: 480 } }), tone('sawtooth', 0, 1.7, 0.1, 138, 136, { flat: true, attack: 0.15, echo: 0.8, filter: { type: 'lowpass', freq: 480 } })],
    bridge: [noise(0, 0.8, 0.12, 'bandpass', 500, 700, { q: 6, attack: 0.1 }), bell(0.7, 0.3, 0.13, 220, 0.4)],
    storm: [noise(0, 2.6, 0.32, 'bandpass', 260, 900, { q: 1.3, attack: 1.2 })],
    barrel: [tone('triangle', 0, 0.1, 0.4, 140, 80), noise(0.1, 0.09, 0.24, 'lowpass', 500), noise(0.24, 0.09, 0.2, 'lowpass', 500), noise(0.4, 0.09, 0.14, 'lowpass', 500)],

    // --- moments
    objective: [noise(0, 0.02, 0.3, 'highpass', 2200), ...run('triangle', ['E5', 'G#5'], { step: 0.07, ring: 0.22, vol: 0.2, at: 0.04, echo: 0.3 })],
    stepDone: [noise(0, 0.02, 0.4, 'highpass', 2200), tone('square', 0, 0.05, 0.16, 210, 70), ...run('triangle', ['E5', 'B5', 'E6', 'G#6'], { step: 0.07, ring: 0.3, vol: 0.2, at: 0.08, echo: 0.4 })],
    secret: run('sine', ['E5', 'G5', 'Bb5', 'C#6', 'E6', 'G6', 'Bb6', 'C#7'], { step: 0.075, ring: 0.35, vol: 0.13, echo: 0.8, fm: { ratio: 1.5, depth: 0.6 } }),
    cleared: [...run('square', ['E5', 'E5', 'E5', 'G#5', 'B5', 'E6'], { step: 0.11, ring: 0.16, vol: 0.08, echo: 0.3 }), ...run('triangle', ['E3', 'E3', 'B3', 'E4'], { step: 0.165, ring: 0.22, vol: 0.34 }), bell(0.66, 1.6, 0.2, noteFreq('E6'), 0.7), bell(0.7, 1.6, 0.14, noteFreq('G#6'), 0.7)],
    failed: [...run('sawtooth', ['E4', 'D#4', 'D4'], { step: 0.24, ring: 0.3, vol: 0.09, echo: 0.4 }), tone('sawtooth', 0.72, 1, 0.1, noteFreq('C#4'), noteFreq('B3'), { echo: 0.5 }), tone('sine', 0.72, 0.8, 0.5, 70, 34)],
    bag2: run('square', ['B4', 'E5', 'G#5', 'E6'], { step: 0.05, ring: 0.1, vol: 0.09, echo: 0.2 }),
};

// One blip per letter spoken, each voice at its own pitch
export const VOICES = {
    you: { freq: 230, wave: 'triangle' },
    mags: { freq: 290, wave: 'square' },
    fuse: { freq: 420, wave: 'square' },
    dutch: { freq: 140, wave: 'triangle' },
    echo: { freq: 500, wave: 'triangle' },
    vane: { freq: 105, wave: 'sawtooth' },
};

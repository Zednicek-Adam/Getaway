// A shared radio signature runs through pickups, tuning and region clears.
// Tones use Hz, seconds and peak gain. Filtered noise supplies the transients.
// Keeping these voices as data also makes their envelopes testable without
// a browser or audio device.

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

// A run of notes, one every `step` seconds, each ringing for `ring` seconds
function tone(wave, freq, dur, vol, at = 0, to = freq, hold = 0) {
    return { wave, freq, dur, vol, at, to, hold };
}

function noise(freq, to, dur, vol, at = 0, type = 'lowpass', q = 0.8) {
    return { wave: 'noise', filter: { type, freq, to, q }, dur, vol, at };
}

function phrase(notes, step = 0.056, vol = 0.16, at = 0, ring = 0.32) {
    return notes.flatMap((note, i) => {
        const f = noteFreq(note);
        const t = at + i * step;
        return [tone('triangle', f, ring, vol, t), tone('sine', 2.01 * f, ring * 0.55, vol * 0.27, t)];
    });
}

// A pair of slightly sagging reeds. Different models transpose the whole horn.
function beep(at, length) {
    return [355, 442].map(f => ({
        ...tone('sawtooth', f * 1.02, length, 0.093, at, f * 0.985, length * 0.58),
        filter: { type: 'lowpass', freq: 1690, to: 990 },
    }));
}

function chime(at) {
    return [740, 1114, 1936].map((f, i) => tone('sine', f, 0.84 - i * 0.116, 0.138 / (1 + i), at));
}

function hit(at, scale) {
    return [
        noise(3200, 170, 0.29, 0.38 * scale, at),
        tone('sine', 178, 0.32, 0.36 * scale, at, 48),
        noise(4200, 6200, 0.18, 0.09 * scale, at + 0.037, 'highpass'),
    ];
}

export const SFX = {
    menuMove: [noise(1600, 850, 0.046, 0.13), tone('sine', 575, 0.072, 0.112, 0, 380)],
    menuSelect: [...phrase(['A4', 'E5'], 0.056), noise(2450, 1000, 0.1, 0.11, 0, 'bandpass')],
    coin: [...phrase(['E5', 'B5'], 0.039, 0.16), tone('sine', 2410, 0.16, 0.036, 0.042)],
    powerUp: phrase(['A4', 'C#5', 'E5', 'F#5'], 0.044, 0.14),
    life: [...phrase(['A4', 'C#5', 'A5', 'E5', 'B5'], 0.073), tone('triangle', 220, 0.6, 0.16)],
    diamond: [...phrase(['B5', 'D6', 'F#6', 'A6']), ...phrase(['D5', 'F#5', 'B5'], 0.085, 0.12, 0.12)],
    bank: [
        noise(1100, 4200, 0.08, 0.2), ...chime(0.055), ...phrase(['A4', 'E5', 'A5', 'C#6'], 0.061, 0.145),
        tone('triangle', 110, 0.46, 0.23, 0.174),
    ],
    wanted: [
        noise(2300, 1500, 0.125, 0.1, 0, 'bandpass'),
        tone('triangle', 440, 0.16, 0.14, 0.04, 704, 0.071),
        tone('triangle', 704, 0.23, 0.135, 0.13, 480),
    ],
    escaped: phrase(['E5', 'D5', 'A4', 'A5'], 0.064, 0.125),
    roadblock: [0, 0.122].flatMap(at => [
        ...hit(at, 0.45), tone('triangle', 295, 0.2, 0.168, at, 172),
    ]),
    clang: [...chime(0), noise(5200, 2700, 0.08, 0.24), tone('sine', 480, 0.12, 0.19, 0, 180)],
    bombDrop: [...hit(0, 0.52), tone('triangle', 570, 0.11, 0.21, 0.042, 135)],
    explosion: [
        ...hit(0, 1), noise(1700, 78, 1.1, 0.37, 0.024), tone('sine', 97, 0.71, 0.4, 0.022, 29),
        noise(3240, 220, 0.48, 0.13, 0.147), noise(4220, 1030, 0.34, 0.075, 0.265),
    ],
    fizzle: [noise(3000, 580, 0.36, 0.19, 0, 'bandpass', 2)],
    rocket: [
        ...hit(0, 0.67), noise(620, 4200, 0.57, 0.27, 0.04, 'bandpass', 1.2),
        tone('triangle', 205, 0.32, 0.17, 0.036, 1480, 0.1),
    ],
    nitro: [
        tone('sine', 166, 0.74, 0.15, 0, 770, 0.14),
        tone('triangle', 81, 0.66, 0.15, 0, 837, 0.1),
        noise(970, 6900, 0.85, 0.29, 0, 'bandpass', 1.24),
        noise(4500, 1500, 0.73, 0.06, 0.2, 'highpass'),
    ],
    skid: [
        noise(1120, 470, 0.24, 0.12, 0, 'bandpass', 1.8),
        tone('sine', 890, 0.16, 0.022, 0.012, 517),
    ],
    splash: [noise(560, 2700, 0.36, 0.24), ...phrase(['B4', 'E5'], 0.088, 0.125)],
    nearMiss: [
        noise(2900, 100, 0.52, 0.22, 0, 'bandpass', 1.3),
        tone('sine', 434, 0.33, 0.12, 0.018, 116, 0.037), ...phrase(['C#5', 'E5'], 0.05, 0.13, 0.13),
    ],
    ram: [...hit(0, 0.84), tone('triangle', 185, 0.182, 0.13, 0, 46)],
    crash: [...hit(0, 0.88), ...hit(0.08, 0.56), noise(3000, 110, 0.6, 0.15, 0.11)],
    busted: [...hit(0, 0.88), tone('triangle', 553, 0.66, 0.21, 0.05, 98, 0.15), ...phrase(['E4', 'C4'], 0.1, 0.18, 0.19)],
    gameOver: [
        ...hit(0, 0.85), noise(3080, 320, 0.54, 0.18, 0.07, 'bandpass'),
        ...phrase(['F#5', 'E5', 'C#5', 'A4', 'G#4'], 0.161, 0.18, 0.17, 0.62),
        ...phrase(['D3', 'B2', 'F#2'], 0.322, 0.25, 0.17, 1.22),
        tone('triangle', 329.63, 1.4, 0.15, 0.98, 164.82),
    ],
    push: [noise(680, 210, 0.11, 0.2), tone('sine', 131, 0.09, 0.088, 0, 76)],
    stall: [0, 0.157, 0.33].flatMap((at, i) => [
        noise(550, 170, 0.2, 0.3, at), tone('triangle', 165 - i * 21, 0.25, 0.18, at, 42),
    ]),
    pump: [tone('sine', 830, 0.056, 0.071, 0, 1150), noise(1200, 450, 0.055, 0.1)],
    denied: [tone('triangle', 198, 0.18, 0.2, 0, 124), tone('triangle', 147, 0.18, 0.18, 0.112, 88)],
    buy: [...chime(0), ...phrase(['E5', 'A5', 'B5'])],

    // Each station signs on with a different take on the radio's interval.
    radio_neon: [noise(2600, 900, 0.21, 0.1, 0, 'bandpass'), ...phrase(['D5', 'A5', 'E6'], 0.081, 0.115, 0.09)],
    radio_harbor: [tone('triangle', 146, 0.69, 0.125, 0, 144, 0.24),
        tone('sine', 220, 0.78, 0.115, 0, 217, 0.24), ...phrase(['A4', 'D5', 'E5'], 0.112, 0.125, 0.15)],
    radio_mesa: [tone('triangle', 110, 0.5, 0.17, 0, 73), ...phrase(['D4', 'A4', 'D5', 'F5'], 0.1, 0.17),
        ...phrase(['A4', 'D5', 'F5'], 0.1, 0.058, 0.31)],
    radio_pines: [...phrase(['D5', 'A5', 'G5'], 0.11, 0.116, 0.081),
        tone('sine', 944, 0.16, 0.048, 0, 1760), tone('sine', 1110, 0.15, 0.047, 0.43, 1560)],
    radio_frost: [...phrase(['A5', 'E6', 'D6'], 0.09, 0.109, 0.1, 0.74), ...chime(0)],
    radio_sun: [...phrase(['D4', 'A4', 'E5', 'G5', 'A5'], 0.082, 0.14),
        ...phrase(['D3', 'A3', 'E4', 'G4', 'A4'], 0.082, 0.084, 0.062, 0.67)],
    sleepers: [0, 0.055].flatMap(at => [
        noise(1240, 470, 0.067, 0.152, at), tone('sine', 280, 0.069, 0.11, at, 120),
        tone('triangle', 1244, 0.094, 0.033, at, 1130),
    ]),

    // Gold Line and station ID
    ticket: [noise(4750, 300, 0.13, 0.16), ...phrase(['A5', 'G#5', 'E5', 'B5'], 0.069)],
    crossing: [...chime(0), ...chime(0.42)],
    clack: [0, 0.064].flatMap(at => [
        noise(1350, 460, 0.121, 0.23, at), tone('triangle', 114, 0.145, 0.147, at, 72),
    ]),
    whistle: [
        ...[294, 370, 440].map(f => ({
            ...tone('triangle', f * 0.985, 0.97, 0.085, 0, f * 1.012, 0.36), attack: 0.078,
        })),
        noise(880, 2900, 1.1, 0.17, 0, 'bandpass', 2.5),
        tone('sine', 147, 1.18, 0.07, 0, 145, 0.35),
    ],
    bullion: [...chime(0.055), ...phrase(['D5', 'F#5', 'A5', 'C#6', 'E6'], 0.066), ...hit(0, 0.65)],
    trainHit: [...hit(0, 1), ...hit(0.14, 0.88), ...chime(0.137), noise(580, 118, 0.9, 0.45)],
    tuned: [
        noise(2480, 440, 0.15, 0.15, 0, 'bandpass', 1.6),
        tone('sine', 722, 0.13, 0.074, 0, 1060), ...phrase(['A4', 'E5', 'B5'], 0.074, 0.139, 0.064),
    ],
    signal: [...phrase(['A4', 'E5', 'B5'], 0.059), noise(2150, 1100, 0.18, 0.13, 0, 'bandpass')],
    horn: beep(0, 0.206),
    encore: [0, 0.14, 0.28, 0.56].flatMap((at, i) => beep(at, i === 3 ? 0.45 : 0.13)),
    cat: [
        { ...tone('triangle', 560, 0.173, 0.103, 0, 944, 0.15), attack: 0.057 },
        tone('triangle', 944, 0.465, 0.115, 0.162, 421, 0.113),
    ],
    secret: [...phrase(['F#4', 'B4', 'C#5', 'E5', 'F#5'], 0.052), ...phrase(['B5', 'E6'], 0.11, 0.071, 0.25, 0.82)],
    brakeCue: [
        tone('sine', 130, 0.33, 0.23, 0, 49), noise(3400, 240, 0.45, 0.14, 0, 'bandpass'),
        tone('triangle', 96, 0.26, 0.13, 0.22, 43),
    ],
    countdown: [tone('sine', 740, 0.13, 0.15), tone('triangle', 1480, 0.062, 0.09)],
    finish: [...phrase(['A4', 'C#5', 'E5', 'A5'], 0.1), ...chime(0.33)],
    onAir: [
        ...phrase(['A4', 'E5', 'B5', 'A5', 'F#5', 'E5', 'A5'], 0.11, 0.146, 0.11, 0.56),
        ...phrase(['A2', 'D3', 'E3', 'A2'], 0.22, 0.26, 0.11, 0.94),
        noise(3300, 660, 0.27, 0.132, 0, 'bandpass'), ...chime(0.77),
    ],
};

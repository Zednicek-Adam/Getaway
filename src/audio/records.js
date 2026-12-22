import { noteFreq } from './sfxRecipes';

// Mina's six station breaks, written in eighth notes. Each side has its own
// tempo, bass line and rhythm. Dashes leave holes for the delay return.
const sides = {
    neon: {
        bpm: 142, bass: 'D2 D2 - A2 D3 - A2 C3 / Bb2 - F2 A2 C3 - G2 C3',
        lead: 'D5 - A4 C5 E5 - D5 - / F5 E5 D5 - A4 - G4 A4 / D5 - A4 C5 E5 - G5 A5 / F5 E5 C5 - D5 - - -',
        drums: 'k.hs.hk.k.hhsh.k', wave: 'square',
    },
    harbor: {
        bpm: 106, bass: 'G2 - D3 - F3 D3 - A2 / C3 - G2 - D3 - D2 -',
        lead: 'G4 - - A4 Bb4 - D5 - / - C5 - Bb4 A4 - D4 - / G4 - - A4 Bb4 - F5 - / D5 - C5 Bb4 G4 - - -',
        drums: 'k.h.s.h..kh.s.hh', wave: 'sine',
    },
    mesa: {
        bpm: 152, bass: 'A2 - E3 A2 - C3 E3 - / F2 - C3 F2 - G2 G#2 -',
        lead: 'E5 D5 C5 - A4 - E4 - / E5 D5 C5 - A4 - - - / C5 B4 A4 - G4 - E4 - / D4 E4 G4 G#4 A4 - - -',
        drums: 'k.hhsh.kh.khs.hh', wave: 'triangle',
    },
    pines: {
        bpm: 120, bass: 'B2 - - F#2 - - B2 - / E2 - G2 - A2 - F#2 -',
        lead: 'B4 - - D5 - - F#5 - / E5 - B4 - - A4 - - / B4 - - D5 - - F#5 - / A5 - F#5 - B5 - - -',
        drums: 'k..h..s.h..hk..h', wave: 'triangle', echo: 0.48,
    },
    frost: {
        bpm: 132, bass: 'F2 - C3 - A2 - C3 - / D2 - A2 - Bb2 - C3 -',
        lead: 'F5 A5 C6 - A5 F5 E5 - / F5 - E5 D5 C5 - - - / F5 A5 C6 - A5 F5 E5 - / D5 - E5 - F5 - - -',
        drums: 'k.h.s.h.k.h.s.h.', wave: 'sine',
    },
    sun: {
        bpm: 174, bass: 'D2 A2 - D3 - A2 C3 - / G2 - D3 - A2 - C3 C#3',
        lead: 'D5 - A5 - E5 F5 G5 - / B5 A5 - G5 F5 E5 D5 - / D5 - A5 - E5 F5 G5 - / B5 C6 A5 - D6 - - -',
        drums: 'k.hhs.h..hkhsh.h', wave: 'square',
    },
};

export function cutRecord(id) {
    const { lead, bass, bpm, drums, wave, echo = 0.22 } = sides[id];
    const step = 30 / bpm;
    const notes = pattern => pattern.replaceAll(' / ', ' ').split(' ');
    const voices = [];
    const play = (wave, freq, at, vol, dur, hold = 0, to = freq) =>
        voices.push({ wave, freq, at, vol, dur, hold, to });

    notes(lead).forEach((note, i) => {
        if (note === '-') return;
        const f = noteFreq(note), at = i * step;
        const volume = wave === 'square' ? 0.073 : 0.148;
        play(wave, f, at, volume, step * 2, step * 0.32);
        play('sine', f * 2.003, at, 0.044, step * 1.5);
        play('triangle', f, at + 1.5 * step, volume * echo, step * 2);
    });
    const low = notes(bass);
    for (let i = 0; i < 32; i++) {
        const at = i * step;
        const note = low[i % low.length];
        if (note !== '-') play('triangle', noteFreq(note), at, 0.21, step * 2.4, step * 0.5);
        for (let n = 0; n < 2; n++) {
            const beat = drums[(i * 2 + n) % drums.length];
            const time = at + n * step * 0.5;
            if (beat === 'k') play('sine', 169, time, 0.33, 0.19, 0, 39);
            if (beat === 's') play('triangle', 245, time, 0.117, 0.1, 0, 125);
            if (beat === 'h' || beat === 's') {
                const snare = beat === 's';
                voices.push({ wave: 'noise', dur: snare ? 0.26 : 0.087, vol: snare ? 0.18 : 0.072, at: time,
                    filter: { type: 'highpass', freq: snare ? 825 : 5200, to: snare ? 3000 : 8100 } });
            }
        }
    }
    const duration = Math.max(32 * step, ...voices.map(v => v.at + v.dur));
    return { voices, duration };
}

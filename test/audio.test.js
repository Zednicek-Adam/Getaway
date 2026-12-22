import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
    AUDIO_KEY, AUDIO_MODES, DEFAULT_AUDIO_MODE, loadAudioMode, saveAudioMode, nextAudioMode, musicAllowed, sfxAllowed,
} from '../src/audio/audioSettings';
import { SFX, VOICES, noteFreq } from '../src/audio/sfx';
import { spatialMix } from '../src/audio/soundscape';
import { CHAPTERS } from '../src/core/story';

function memoryStorage(initial = {}) {
    const data = new Map(Object.entries(initial));
    return {
        getItem: (k) => (data.has(k) ? data.get(k) : null),
        setItem: (k, v) => { data.set(k, String(v)); },
    };
}

const throwingStorage = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
};

describe('audio settings', () => {
    it('defaults to sound effects only', () => {
        expect(DEFAULT_AUDIO_MODE).toBe('sfx');
        expect(loadAudioMode(memoryStorage())).toBe('sfx');
        expect(loadAudioMode(memoryStorage({ [AUDIO_KEY]: 'loud' }))).toBe('sfx');
        expect(loadAudioMode(throwingStorage)).toBe('sfx');
    });

    it('round-trips a saved mode', () => {
        const storage = memoryStorage();
        saveAudioMode(storage, 'on');
        expect(loadAudioMode(storage)).toBe('on');
        expect(() => saveAudioMode(throwingStorage, 'off')).not.toThrow();
    });

    it('cycles on -> sfx -> off -> on', () => {
        expect(AUDIO_MODES.map(nextAudioMode)).toEqual(['sfx', 'off', 'on']);
    });

    it('plays music only when on, effects unless off', () => {
        expect(AUDIO_MODES.map(musicAllowed)).toEqual([true, false, false]);
        expect(AUDIO_MODES.map(sfxAllowed)).toEqual([true, true, false]);
    });
});

describe('sound effect recipes', () => {
    it('converts note names to Hz', () => {
        expect(noteFreq('A4')).toBeCloseTo(440);
        expect(noteFreq('A5')).toBeCloseTo(880);
        expect(noteFreq('C4')).toBeCloseTo(261.63, 1);
        expect(noteFreq('F#5')).toBeCloseTo(noteFreq('Gb5'));
        expect(() => noteFreq('H2')).toThrow();
    });

    // Web Audio's exponential ramps throw on a zero or negative target
    it('every voice is playable', () => {
        const waves = ['square', 'triangle', 'sawtooth', 'sine', 'noise'];
        for (const [name, voices] of Object.entries(SFX)) {
            expect(voices.length, name).toBeGreaterThan(0);
            for (const v of voices) {
                expect(waves, name).toContain(v.wave);
                expect(v.at, name).toBeGreaterThanOrEqual(0);
                expect(v.dur, name).toBeGreaterThan(0.01);
                expect(v.vol, name).toBeGreaterThan(0);
                expect(v.vol, name).toBeLessThanOrEqual(1);
                if (v.wave !== 'noise') expect(v.freq, name).toBeGreaterThan(0);
                if (v.to !== undefined) expect(v.to, name).toBeGreaterThan(0);
                if (v.filter) {
                    expect(v.filter.freq, name).toBeGreaterThan(0);
                    if (v.filter.to !== undefined) expect(v.filter.to, name).toBeGreaterThan(0);
                }
            }
        }
    });

    // play('name') with a typo would fail silently in the game
    it('every effect the game fires exists', () => {
        const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
            (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
        const names = new Set();
        for (const file of files('src')) {
            const text = readFileSync(file, 'utf8');
            for (const [, name] of text.matchAll(/\.play\('([\w]+)'/g)) names.add(name);
        }
        // The director's event -> effect tables
        const director = readFileSync('src/app/director.js', 'utf8');
        for (const [, table] of director.matchAll(/const (?:SOUND|PICKUP) = \{([\s\S]*?)\};/g)) for (const [, name] of table.matchAll(/: '(\w+)'/g)) names.add(name);
        expect(names.size).toBeGreaterThan(40);
        for (const name of names) expect(SFX, name).toHaveProperty(name);
    });

    it('gives everyone in the story a voice', () => {
        for (const c of CHAPTERS) for (const who of [...c.intro, ...c.outro]) expect(VOICES, who).toHaveProperty(who);
    });
});

describe('spatial mix', () => {
    it('is loud beside you, silent out of range, and leans to its side', () => {
        expect(spatialMix(0, 0, 10)).toEqual({ level: 1, pan: 0 });
        expect(spatialMix(12, 0, 10).level).toBe(0);
        expect(spatialMix(4, 0, 10).pan).toBeGreaterThan(0);
        expect(spatialMix(-4, 0, 10).pan).toBeLessThan(0);
        expect(spatialMix(3, 0, 10).level).toBeGreaterThan(spatialMix(6, 0, 10).level);
    });
});

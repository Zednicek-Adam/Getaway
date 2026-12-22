import { describe, it, expect } from 'vitest';
import {
    SAVE_KEY,
    SAVE_VERSION,
    defaultSave,
    getBrowserStorage,
    sanitizeSave,
    loadSave,
    writeSave,
} from '../src/storage';

// Map-backed fake storage matching the { getItem, setItem, removeItem } shape.
function makeFakeStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => { map.set(k, String(v)); },
        removeItem: (k) => { map.delete(k); },
        _map: map,
    };
}

describe('storage', () => {
    it('write → load round-trips a save', () => {
        const storage = makeFakeStorage();
        const save = defaultSave();
        save.bests.banked = 1234;
        save.topRuns = [{ ...defaultSave().bests, banked: 1234, name: 'ACE' }];
        save.runsPlayed = 3;
        writeSave(storage, save);

        const loaded = loadSave(storage);
        expect(loaded).toEqual(save);
    });

    it('missing key → defaults', () => {
        const storage = makeFakeStorage();
        expect(loadSave(storage)).toEqual(defaultSave());
    });

    it('corrupt JSON → defaults', () => {
        const storage = makeFakeStorage();
        storage.setItem(SAVE_KEY, '{not valid json');
        expect(loadSave(storage)).toEqual(defaultSave());
    });

    it('wrong version → defaults', () => {
        const storage = makeFakeStorage();
        storage.setItem(SAVE_KEY, JSON.stringify({
            version: SAVE_VERSION + 1,
            banked: 999,
            upgrades: { engine: 3 },
        }));
        expect(loadSave(storage)).toEqual(defaultSave());
    });

    it('a v1 save from before bests drops its money and upgrades', () => {
        // Every run starts at $0 with a stock car, so neither is kept any more
        const clean = sanitizeSave({ version: SAVE_VERSION, banked: 700, upgrades: { engine: 1 } });
        expect(clean).toEqual(defaultSave());
        expect('banked' in clean).toBe(false);
        expect('upgrades' in clean).toBe(false);
    });

    it('round-trips bests and sanitizes junk in them', () => {
        const storage = makeFakeStorage();
        const save = defaultSave();
        save.bests.banked = 4200;
        save.bests.timeSurvived = 95;
        writeSave(storage, save);
        expect(loadSave(storage).bests).toEqual(save.bests);

        const junk = sanitizeSave({ version: SAVE_VERSION, bests: { banked: -1, longestChase: 12.8 } });
        expect(junk.bests.banked).toBe(0);
        expect(junk.bests.longestChase).toBe(12);
    });

    it('round-trips the top runs; an old save reads an empty list', () => {
        const storage = makeFakeStorage();
        const save = defaultSave();
        save.topRuns = [{ ...defaultSave().bests, banked: 900, timeSurvived: 60, name: 'RUN 4' }];
        writeSave(storage, save);
        expect(loadSave(storage).topRuns).toEqual(save.topRuns);
        expect(sanitizeSave({ version: SAVE_VERSION, banked: 5 }).topRuns).toEqual([]);
    });

    it('counts runs played; an old or junk count reads as 0', () => {
        expect(defaultSave().runsPlayed).toBe(0);
        expect(sanitizeSave({ version: SAVE_VERSION, runsPlayed: 7 }).runsPlayed).toBe(7);
        expect(sanitizeSave({ version: SAVE_VERSION, runsPlayed: 7.9 }).runsPlayed).toBe(7);
        expect(sanitizeSave({ version: SAVE_VERSION }).runsPlayed).toBe(0);
        expect(sanitizeSave({ version: SAVE_VERSION, runsPlayed: -2 }).runsPlayed).toBe(0);
        expect(sanitizeSave({ version: SAVE_VERSION, runsPlayed: 'lots' }).runsPlayed).toBe(0);
    });

    it('writeSave with a throwing setItem does not throw', () => {
        const storage = {
            getItem: () => null,
            setItem: () => { throw new Error('quota exceeded'); },
            removeItem: () => {},
        };
        expect(() => writeSave(storage, defaultSave())).not.toThrow();
    });

    it('loadSave with a throwing getItem does not throw and returns defaults', () => {
        const storage = {
            getItem: () => { throw new Error('access denied'); },
            setItem: () => {},
            removeItem: () => {},
        };
        let result;
        expect(() => { result = loadSave(storage); }).not.toThrow();
        expect(result).toEqual(defaultSave());
    });

    it('keeps the story checkpoint, unlocks and settings, and drops nonsense', () => {
        const clean = sanitizeSave({
            version: SAVE_VERSION,
            done: ['city', 'atlantis', 'city'], secrets: ['loaf', 7],
            story: { chapter: 2, bank: 1200.7, upgrades: { engine: 9, wings: 3 } },
            car: 'loaf', paint: 'plaid', settings: { pixels: 'chunky', shake: false },
        });
        expect(clean.done).toEqual(['city']);
        expect(clean.secrets).toEqual(['loaf']);
        expect(clean.story.chapter).toBe(2);
        expect(clean.story.bank).toBe(1200);
        expect(clean.story.upgrades.engine).toBe(3);
        expect(clean.story.upgrades).not.toHaveProperty('wings');
        expect(clean.car).toBe('loaf');
        expect(clean.paint).toBe('red');
        expect(clean.settings).toEqual({ pixels: 'chunky', shake: false, flash: true });
        expect(sanitizeSave({ version: SAVE_VERSION, story: { chapter: 99 } }).story).toBeNull();
    });

    it('still hands out a store when the browser blocks localStorage', () => {
        const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
        Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
        try {
            const storage = getBrowserStorage();
            storage.setItem('a', 1);
            expect(storage.getItem('a')).toBe('1');
        } finally {
            if (was) Object.defineProperty(globalThis, 'localStorage', was);
            else delete globalThis.localStorage;
        }
    });
});

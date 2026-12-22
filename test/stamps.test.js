import { describe, it, expect } from 'vitest';
import { newStamps, STAMPS } from '../src/stamps';
import { newRunStats } from '../src/bests';
import { defaultSave, sanitizeSave } from '../src/storage';
import { isUnlocked } from '../src/progress';
import { dailyRegion, dailySeed, dayKey, shareText } from '../src/daily';
import { REGIONS } from '../src/core/regions';
import { STRINGS } from '../src/i18n';

const session = (more = {}, run = {}) => ({ mode: 'line', legs: 0, setup: {}, world: {}, run: { ...newRunStats(), ...run }, ...more });

describe('stamps', () => {
    it('gives nothing for a run that has only started', () => {
        expect(newStamps(session(), defaultSave())).toEqual([]);
    });

    it('gives each stamp once', () => {
        const save = defaultSave();
        const s = session({}, { banked: 200, jumps: 5 });
        expect(newStamps(s, save)).toEqual(['paid', 'air']);
        save.stamps = ['paid', 'air'];
        expect(newStamps(s, save)).toEqual([]);
    });

    it('only gives the line stamps for free runs', () => {
        expect(newStamps(session({ legs: 2 }), defaultSave())).toContain('clean');
        expect(newStamps(session({ legs: 2, mode: 'story' }), defaultSave())).not.toContain('clean');
        expect(newStamps(session({ legs: 2 }, { busts: 1 }), defaultSave())).not.toContain('clean');
    });

    it('only names run counters that exist', () => {
        const run = new Proxy(newRunStats(), { get: (o, k) => { if (!(k in o)) throw new Error(`no counter ${String(k)}`); return o[k]; } });
        expect(() => newStamps({ ...session(), run }, defaultSave())).not.toThrow();
    });

    it('has a name and a description for every stamp', () => {
        for (const { id } of STAMPS) for (const key of [`stamp.${id}`, `stamp.${id}.text`]) expect(STRINGS.en).toHaveProperty([key]);
    });

    it('opens paints, and survives a save and load', () => {
        const save = sanitizeSave({ ...defaultSave(), stamps: ['paid', 'air', 'gold', 'gap', 'late', 'nonsense', 'paid'], daily: { day: '2026-12-22', banked: 900 } });
        expect(save.stamps).toHaveLength(5);
        expect(save.daily).toEqual({ day: '2026-12-22', banked: 900 });
        expect(isUnlocked(save, 'stamps:5')).toBe(true);
        expect(isUnlocked(save, 'stamps:10')).toBe(false);
        expect(sanitizeSave({ ...defaultSave(), daily: { day: 'soon', banked: 9 } }).daily).toBeNull();
    });
});

describe("today's train", () => {
    it('is the same all day and different at every stop and on every date', () => {
        const day = dayKey(new Date(2026, 11, 22, 23, 59));
        expect(day).toBe('2026-12-22');
        expect(dailySeed(day, 0)).toBe(dailySeed('2026-12-22', 0));
        const seeds = [0, 1, 2].flatMap((leg) => ['2026-12-22', '2026-12-23'].map((d) => dailySeed(d, leg)));
        expect(new Set(seeds).size).toBe(6);
    });

    it('visits every region over a couple of months', () => {
        const seen = new Set(Array.from({ length: 60 }, (_, i) => dailyRegion(dayKey(new Date(2026, 0, 1 + i)))));
        expect(seen.size).toBe(REGIONS.length);
    });

    it('writes a result to paste', () => {
        const words = { daily: 'TODAY', line: 'LINE', stops: 'STOPS' };
        expect(shareText({ name: 'G', day: '2026-12-22', banked: '$900', stops: 2, time: '3:10', url: 'https://x.y/', words })).toBe('G\nTODAY 2026-12-22\n$900. STOPS: 2. 3:10\nhttps://x.y/');
    });
});

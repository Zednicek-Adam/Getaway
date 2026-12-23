// The Spanish edition: nothing the game can say may be left in English, and numbers must survive.
import { describe, it, expect, afterEach } from 'vitest';
import { missing, strings } from '../tools/strings.mjs';
import { t, setLanguage } from '../src/i18n.js';
import { es as west } from '../src/i18n/es_west.js';
import { es as east } from '../src/i18n/es_east.js';
import { es as story } from '../src/i18n/es_story.js';

afterEach(() => setLanguage('en'));

describe('Spanish', () => {
    it('covers every job, film and name', () => {
        const all = strings();
        expect(all.west.length + all.east.length + all.story.length).toBeGreaterThan(1500);
        const m = missing(all);
        expect(m.west).toEqual([]);
        expect(m.east).toEqual([]);
        expect(m.story).toEqual([]);
    });
    it('has no lines left over from an older text', () => {
        const all = strings();
        const known = new Set([...all.west, ...all.east, ...all.story]);
        const old = [west, east, story].flatMap((b) => Object.keys(b)).filter((k) => !known.has(k));
        expect(old).toEqual([]);
    });
    it('keeps the objectives short enough for the screen', () => {
        const long = [west, east].flatMap((b) => Object.entries(b)).filter(([en, es]) => es.length > Math.max(14, en.length * 1.7 + 6));
        expect(long).toEqual([]);
    });
    it('puts numbers back into counted lines', () => {
        setLanguage('es');
        expect(t('Lap 1 of 2')).toMatch(/1.*2/);
        expect(t('Lap 1 of 2')).not.toBe('Lap 1 of 2');
        setLanguage('en');
        expect(t('Lap 1 of 2')).toBe('Lap 1 of 2');
    });
});

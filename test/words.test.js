import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { es as pages } from '../src/i18n/es.js';
import { es as story } from '../src/i18n/es_story.js';
import { ALIAS, SFX } from '../src/audio/sfx.js';
import { setLanguage, t } from '../src/i18n.js';
import { files, texts } from './texts.js';

const book = { ...story, ...pages };

describe('Spanish', () => {
    for (const [part, list] of Object.entries(texts())) it(`has every line of the ${part}`, () => {
        expect(list.length).toBeGreaterThan(100);
        expect(list.filter((s) => book[s] === undefined && book[s.replace(/\d+/g, '#')] === undefined)).toEqual([]);
    });
    it('keeps the gaps for numbers and names', () => {
        const holes = (s) => (s.match(/\{\w+\}|#/g) ?? []).sort().join();
        for (const [en, es] of Object.entries(book)) expect(holes(es), en).toBe(holes(en));
    });
    it('counts', () => { setLanguage('es'); expect(t('1 bag')).toBe('1 bolsa'); expect(t('{n} at home', { n: '$3' })).toBe('$3 en casa'); setLanguage('en'); });
});

describe('sound', () => {
    it('exists for every name the game plays', () => {
        const miss = new Set();
        for (const f of files('src')) for (const m of readFileSync(f, 'utf8').matchAll(/(?:audio\.play\(|\.sfx\(|\bsfx: |\{ name: (?=[^}]*\}\)))'([a-z_0-9]+)'/g)) if (!SFX[m[1]] && !ALIAS[m[1]] && m[1] !== 'power') miss.add(`${f}: ${m[1]}`);
        expect([...miss]).toEqual([]);
    });
});

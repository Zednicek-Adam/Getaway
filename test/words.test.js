import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { es as pages } from '../src/i18n/es.js';
import { es as story } from '../src/i18n/es_story.js';
import { ALIAS, SFX } from '../src/audio/sfx.js';
import { setLanguage, t } from '../src/i18n.js';
import { CHARACTERS } from '../src/content/characters.js';
import { CHAPTERS } from '../src/content/story/index.js';
import { ROOMS } from '../src/content/rooms/index.js';
import { REGIONS } from '../src/content/regions.js';
import { UPGRADES } from '../src/content/upgrades.js';

const book = { ...story, ...pages }, names = new Set(Object.values(CHARACTERS).map((c) => c.name));
const files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : []; });
const known = (s) => book[s] !== undefined || book[s.replace(/\d+/g, '#')] !== undefined || names.has(s) || /^(fast|map|bomb|drive|gun|act)$/.test(s) || !/[A-Za-z]{2}/.test(s);

// Every piece of text hanging off the content, however deep
function* words(o, seen = new Set()) {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    for (const [k, v] of Object.entries(o)) {
        if (typeof v === 'string') { if (['text', 'tip', 'title', 'hook', 'late', 'hint', 'leave', 'toast'].includes(k)) yield v; } else if (Array.isArray(v) && typeof v[0] === 'string' && CHARACTERS[v[0]] && typeof v[1] === 'string') yield v[1];
        else yield* words(v, seen);
    }
}

describe('Spanish', () => {
    it('has every line of the story, the jobs and the garage', () => {
        const lines = [...words(CHAPTERS), ...words(ROOMS), ...words(UPGRADES), ...REGIONS.map((r) => r.name), ...Object.values(ROOMS).map((r) => r.name)];
        expect(lines.length).toBeGreaterThan(200);
        expect([...new Set(lines)].filter((s) => !known(s))).toEqual([]);
    });
    it('has every line the code asks for by name', () => {
        const miss = [];
        for (const f of files('src')) for (const m of readFileSync(f, 'utf8').matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) { const s = m[1].replace(/\\'/g, "'"); if (!known(s)) miss.push(`${f}: ${s}`); }
        expect(miss).toEqual([]);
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
        for (const f of files('src')) for (const m of readFileSync(f, 'utf8').matchAll(/(?:audio\.play\(|\bsfx: |\{ name: (?=[^}]*\}\)))'([a-z_0-9]+)'/g)) if (!SFX[m[1]] && !ALIAS[m[1]] && m[1] !== 'power') miss.add(`${f}: ${m[1]}`);
        expect([...miss]).toEqual([]);
    });
});

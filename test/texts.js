// Every English text the game can show, collected from where it is written. words.test.js holds the translations against it.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CHARACTERS } from '../src/content/characters.js';
import { CHAPTERS } from '../src/content/story/index.js';
import { ROOMS } from '../src/content/rooms/index.js';
import { PLANS } from '../src/content/rooms/prison.js';
import { REGIONS } from '../src/content/regions.js';
import { UPGRADES } from '../src/content/upgrades.js';
import { PLACE_INFO, SIDE } from '../src/content/places.js';
import { CARS } from '../src/content/cars.js';
import { PAINTS } from '../src/content/paints.js';
import { TRACKS } from '../src/core/classic/sim.js';

export const files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : []; });
const KEYS = ['text', 'tip', 'title', 'hook', 'late', 'hint', 'leave', 'toast', 'label', 'name', 'sub', 'line', 'note', 'caught', 'what', 'to', 'small', 'big'];

// Whatever hangs off a piece of content, however deep
function* words(o, seen = new Set()) {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    for (const [k, v] of Object.entries(o)) {
        if (typeof v === 'string') { if (KEYS.includes(k)) yield v; } else if (Array.isArray(v) && typeof v.at(-1) === 'string' && CHARACTERS[v.at(-2)]) yield v.at(-1);
        else yield* words(v, seen);
    }
}
// Key names, the outlines of icons, selectors, and what is the same in every language
const CODE = /[{<]svg|^rgb|^#|^\.|^\(|^M[\d.]|^(Key[A-Z]|(Shift|Control|Alt|Meta)(Left|Right)|Arrow\w+|Numpad\w+|Escape|Enter|Tab|Space|Esc|JavaScript, WebGL 2|Barlow Condensed .*|what the free city says)$/;
const unquote = (s) => s.slice(1, -1).replace(/\\(.)/g, '$1');
const Q = `('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")`;
function* written(dir, res) {
    for (const f of files(dir)) { const src = readFileSync(f, 'utf8'); for (const re of res) for (const m of src.matchAll(new RegExp(re, 'g'))) yield unquote(m[1]); }
}

// {story, places, code}: lists without repeats. Code names slip in now and then; a text has a capital letter or a space.
export function texts() {
    const text = (s) => /[A-Za-z]{2}/.test(s) && (/^[A-Z"'¿]/.test(s) || /\s/.test(s)) && !CODE.test(s);
    const sets = {
        story: [...words(CHAPTERS), ...written('src/content/story', [`\\.say\\([^,()]+, ${Q}`, `\\.(?:note|card)\\(${Q}`, `\\.card\\([^,()]+, ${Q}`])],
        rooms: [...words(ROOMS), ...words(PLANS), ...written('src/content/rooms', [`(?:text|title|sub|name): ${Q}`, `\\['[a-z]+', ${Q}\\]`, `[?:] ${Q}`, `, ${Q}\\)`])],
        places: [...words(REGIONS), ...words(PLACE_INFO), ...words(SIDE), ...words(CARS), ...words(PAINTS), ...words(UPGRADES), ...words(TRACKS), ...Object.values(CHARACTERS).map((c) => c.name)],
        code: [...['src/app', 'src/ui', 'src/core/foot', 'src/core/classic', 'src/story'].flatMap((d) => [...written(d, [`\\bt\\(${Q}`, `[?:] ${Q}`, `\\(${Q}[,)]`, `\\[${Q}`, `, ${Q}`, `\\?\\? ${Q}`, `\\w = ${Q}`, `[&|]{2} ${Q}`, `=> ${Q}`])])],
    };
    const seen = new Set();
    return Object.fromEntries(Object.entries(sets).map(([k, l]) => [k, l.filter((s) => text(s) && !seen.has(s) && seen.add(s))]));
}

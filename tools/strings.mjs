// Every line of English the game can show, and which of them have no Spanish yet.
//   node tools/strings.mjs                 how many are missing, per group
//   node tools/strings.mjs west            the missing ones of a group as JSON (west, east, story)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JOBS } from '../src/content/jobs/index.js';
import * as FILMS from '../src/content/story/index.js';
import { REGIONS, regionOfBlock } from '../src/content/regions.js';
import { CHARACTERS } from '../src/content/characters.js';
import { PAINTS } from '../src/content/paints.js';
import { PLAN } from '../src/core/world/plan.js';
import { REASONS } from '../src/core/missions/index.js';
import { setLanguage, t } from '../src/i18n.js';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const VEHICLES = JSON.parse(readFileSync(`${SRC}content/vehicles.json`, 'utf8'));
const lineish = (v) => typeof v === 'string' && v.trim().length > 0;

// Anything shaped like [who, text, mood?] or [when, who, text, mood?]
function spoken(v, add) {
    if (!Array.isArray(v)) return;
    if (lineish(v[0]) && lineish(v[1]) && v[0] in CHARACTERS) return void add(v[1]);
    if (lineish(v[1]) && lineish(v[2]) && v[1] in CHARACTERS) return void add(v[2]);
    for (const o of v) spoken(o, add);
}

function ofJob(job, add) {
    for (const k of ['title', 'lead']) if (job[k]) add(job[k]);
    for (const k of ['call', 'intro', 'outro']) spoken(job[k], add);
    const stage = (s) => {
        for (const k of ['text', 'fail', 'label', 'name']) if (lineish(s[k])) add(s[k]);
        for (const k of ['say', 'bark', 'lines']) spoken(s[k], add);
        for (const o of Object.values(s)) {
            if (Array.isArray(o)) { for (const q of o) if (q && typeof q === 'object' && !Array.isArray(q)) stage(q); } else if (o && typeof o === 'object') stage(o);
        }
    };
    job.stages.forEach(stage);
}

function ofFilm(v, add) {
    if (typeof v === 'function') { try { v = v({}); } catch { return; } }
    if (Array.isArray(v)) { for (const o of v) ofFilm(o, add); return; }
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v.say)) add(v.say[1]);
    if (v.title && typeof v.title === 'object') for (const k of ['big', 'small']) if (v.title[k]) add(v.title[k]);
    for (const [k, o] of Object.entries(v)) if (k !== 'say' && k !== 'title') ofFilm(o, add);
}

// What the engine says itself: quoted text after sub, label, objective or text in its source
function ofEngine(add) {
    const look = (dir) => {
        for (const f of readdirSync(dir)) {
            const path = `${dir}/${f}`;
            if (statSync(path).isDirectory()) { look(path); continue; }
            if (!f.endsWith('.js') || f === 'validate.js') continue;
            for (const line of readFileSync(path, 'utf8').split('\n')) {
                if (!/\b(sub|label|objective|text|reason)\b/.test(line) || line.trim().startsWith('//')) continue;
                for (const m of line.matchAll(/'([A-Z][^']+)'/g)) add(m[1]);
            }
        }
    };
    look(`${SRC}core/missions`);
    for (const r of Object.values(REASONS)) add(r);
    for (const s of ['Lap # of #', 'gates', 'Back on the road']) add(s);
}

export function strings() {
    const out = { west: new Set(), east: new Set(), story: new Set() };
    const west = new Set(['old', 'docks', 'frost', 'foundry']);
    for (const j of JOBS) { const g = west.has(REGIONS[regionOfBlock(...j.block)].id) ? out.west : out.east; ofJob(j, (s) => g.add(s)); }
    const add = (s) => { if (!out.west.has(s) && !out.east.has(s)) out.story.add(s); };
    for (const f of Object.values(FILMS)) ofFilm(f, add);
    for (const r of REGIONS) add(r.name);
    for (const c of Object.values(CHARACTERS)) add(c.name);
    for (const v of Object.values(VEHICLES)) if (v.role === 'hero' || /^The /.test(v.name)) add(v.name);
    for (const p of PAINTS) add(p.name);
    for (const b of Object.values(PLAN)) add(b.name);
    ofEngine(add);
    for (const s of out.west) out.east.delete(s);
    return { west: [...out.west], east: [...out.east], story: [...out.story] };
}

// Names and sounds that are the same in both languages are listed as themselves, so a gap is always a gap
export function missing(all = strings()) {
    setLanguage('es');
    const known = (s) => { const mark = t(s); return mark !== s || same.has(s); };
    const out = Object.fromEntries(Object.entries(all).map(([k, list]) => [k, list.filter((s) => !known(s))]));
    setLanguage('en');
    return out;
}
import { es as w } from '../src/i18n/es_west.js';
import { es as e } from '../src/i18n/es_east.js';
import { es as s } from '../src/i18n/es_story.js';
import { es as p } from '../src/i18n/es.js';
const same = new Set([w, e, s, p].flatMap((b) => Object.entries(b).filter(([k, v]) => k === v).map(([k]) => k)));

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1].replace(/\//g, '\\').replace(/\\/g, process.platform === 'win32' ? '\\' : '/')) {
    const m = missing();
    if (process.argv[2]) console.log(JSON.stringify(m[process.argv[2]], null, 1));
    else for (const [k, list] of Object.entries(m)) console.log(k, list.length, 'missing');
}

// Reads job files the way a tired proof-reader would and says in plain words what is wrong.
//
//   const errors = validateJobs(jobs, world);   // [] = fine; errors.warnings = things worth a second look
import { SEALED, blockIndex, blockXY } from '../constants.js';
import { CHARACTERS, MOODS } from '../../content/characters.js';
import { REGIONS } from '../../content/regions.js';
import VEHICLES from '../../content/vehicles.json' with { type: 'json' };
import PROPS from '../../content/props.json' with { type: 'json' };
import { STAGES, INSTANT, COMMON, HINTS, FAIL_IF, BARK_WHEN, WAVES, WEATHER, JOB_FIELDS } from './schema.js';
import { findPlace } from './places.js';
import { STORY, blockStates, litBefore, regionOf } from './rules.js';
import { dist } from './geom.js';

export const LIMITS = { text: 40, line: 100, driving: 70, title: 26, fail: 34, failWords: 5, inARow: 4, lead: 40 };

// Getting somewhere is not what a job is about; the first other thing you do is
const MOVING = new Set(['goto', 'pickup', 'drop', 'escape']);
export function mainActivity(job) {
    if (job.main) return job.main;
    const real = (job.stages ?? []).filter((s) => s.do in STAGES);
    return (real.find((s) => !MOVING.has(s.do)) ?? real.find((s) => s.do !== 'goto') ?? real[0])?.do ?? null;
}

// The picture an item is drawn with
export const itemSprite = (what) => [what, `pickup_${what}`, `${what}_0`].find((k) => k in PROPS) ?? null;

export function validateJobs(jobs, world) {
    const errors = [];
    const warnings = [];
    const ids = new Set();
    const blocks = new Map();

    for (const job of jobs) {
        const name = job.id ? `${job.id} "${job.title ?? '?'}"` : `job without id (${JSON.stringify(job).slice(0, 60)})`;
        const bad = (msg) => errors.push(`${name}: ${msg}`);
        const hm = (msg) => warnings.push(`${name}: ${msg}`);

        if (!job.id) bad('has no id');
        else if (ids.has(job.id)) bad('another job has the same id');
        ids.add(job.id);
        for (const k of Object.keys(job)) if (!JOB_FIELDS.includes(k) && k !== 'main') bad(`unknown field "${k}"`);
        if (!job.title) bad('has no title');
        else if (job.title.length > LIMITS.title) bad(`title is ${job.title.length} letters, ${LIMITS.title} fit`);
        if (!Array.isArray(job.block) || job.block.length !== 2) { bad('block must be [bx, by]'); continue; }
        const home = blockIndex(...job.block);
        const region = REGIONS[regionOf(home)];
        const owned = [...region.story, ...region.side].some(([bx, by]) => blockIndex(bx, by) === home);
        if (!owned) bad(`block ${job.block} is not in regions.js`);
        if (blocks.has(home)) bad(`block ${job.block} already belongs to ${blocks.get(home)}`);
        blocks.set(home, job.id);
        person(job.who, 'who');
        if (job.car && !VEHICLES[job.car]) bad(`no such car "${job.car}"`);
        if (job.reward?.car && !VEHICLES[job.reward.car]) bad(`no such reward car "${job.reward.car}"`);
        if (job.weather && !WEATHER.includes(job.weather)) bad(`unknown weather "${job.weather}"`);
        if (job.lead && job.lead.length > LIMITS.lead) bad(`lead is ${job.lead.length} letters, ${LIMITS.lead} fit`);
        lines(job.intro, 'intro', LIMITS.line);
        lines(job.outro, 'outro', LIMITS.line);
        lines(job.call, 'call', LIMITS.driving);
        if (!job.stages?.length) { bad('has no stages'); continue; }

        // What is open when this job can first be played
        const open = blockStates(litBefore(home));
        for (const at of job.gates ?? []) {
            if (!Array.isArray(at) || at.length !== 2) bad(`gates must be a list of [bx, by], got ${JSON.stringify(at)}`);
            else open[blockIndex(...at)] ||= 1;
        }
        const from = findPlace(world, job.ring ?? 'job', home);
        if (!from) bad(`ring: no such place ${JSON.stringify(job.ring ?? 'job')}`);
        if (job.start && !findPlace(world, job.start, home)) bad(`start: no such place ${JSON.stringify(job.start)}`);
        const reached = from ? flood(world, open, from) : null;

        let talked = (job.intro ?? []).length;
        if (talked > LIMITS.inARow) bad(`intro has ${talked} lines in a row, ${LIMITS.inARow} is the most before the player drives`);
        if ((job.outro ?? []).length > LIMITS.inARow) bad(`outro has ${job.outro.length} lines in a row, ${LIMITS.inARow} is the most`);
        const real = job.stages.filter((s) => s.do in STAGES);
        if (!real.length) bad('nothing for the player to do');
        if (real.length > 7) hm(`${real.length} stages; 3 to 6 plays best`);

        job.stages.forEach((s, i) => {
            const where = `stage ${i + 1} (${s.do ?? '?'})`;
            const no = (msg) => bad(`${where}: ${msg}`);
            const def = STAGES[s.do] ?? INSTANT[s.do];
            if (!def) { no(`unknown kind "${s.do}". Known: ${[...Object.keys(STAGES), ...Object.keys(INSTANT)].join(', ')}`); return; }
            const isReal = s.do in STAGES;
            const known = new Set([...Object.keys(def.need), ...(def.any ?? []).flat(), ...def.may, ...(isReal ? COMMON : ['do']), 'label', 'music']);
            for (const k of Object.keys(s)) if (!known.has(k)) no(`unknown field "${k}"`);

            for (const [k, type] of Object.entries(def.need)) {
                if (s[k] == null) no(`needs "${k}"`);
                else check(s[k], type, k, no);
            }
            for (const group of def.any ?? []) if (!group.some((k) => s[k] != null)) no(`needs ${group.map((k) => `"${k}"`).join(' or ')}`);
            for (const k of ['items', 'lamps', 'ramps', 'fires', 'targets', 'route']) if (s[k] && !(k in def.need)) check(s[k], 'places', k, no);
            if (s.within && !(Array.isArray(s.within) && s.within.length === 2)) no('within must be [bx, by]');
            else if (s.within && open[blockIndex(...s.within)] === SEALED) no(`within ${s.within}: that block is still sealed at this point; add it to the job's gates`);
            if (s.do === 'ram' || s.do === 'tail' || s.do === 'escort') target(s, no);
            for (const o of s.rivals ?? []) if (!VEHICLES[o.kind]) no(`rival: no such car "${o.kind}"`);
            for (const c of [...(s.spawn ?? []), ...(s.cars ?? []), ...(s.guards ?? []), ...(s.do === 'pulsehit' ? s.targets ?? [] : [])]) spawned(c, no);
            if (s.do === 'tow' && !VEHICLES[s.what]) no(`tow: no such vehicle "${s.what}"`);
            if ((s.do === 'boss' && !VEHICLES[s.kind]) || (s.do === 'swap' && !VEHICLES[s.car])) no(`no such vehicle "${s.kind ?? s.car}"`);
            if (s.do === 'boss') person(s.who, `${where}: who`);
            if (['collect', 'smash', 'herd'].includes(s.do) && !s.throw && s.what && !itemSprite(s.what)) no(`nothing to draw for "${s.what}" (looked for "${s.what}" and "pickup_${s.what}" in props.json)`);
            if (s.do === 'outrun' && !WAVES.includes(s.what)) no(`what must be one of ${WAVES.join(', ')}`);
            if (s.do === 'tail' && s.near >= s.far) no('near must be smaller than far');
            if (s.do === 'weather' && !WEATHER.includes(s.weather)) no(`unknown weather "${s.weather}"`);
            if (s.heat != null && !(s.heat >= 0 && s.heat <= 3)) no('heat goes from 0 to 3');

            if (isReal) {
                if (!s.text) no('needs "text", the player must always know what to do');
                else if (s.text.length > LIMITS.text) no(`text is ${s.text.length} letters, ${LIMITS.text} fit: "${s.text}"`);
                if (s.text && /[.!]$/.test(s.text)) hm(`${where}: text reads better without the full stop`);
                if (s.hint && !HINTS.includes(s.hint)) no(`unknown hint "${s.hint}". Known: ${HINTS.join(', ')}`);
                for (const f of [].concat(s.failIf ?? [])) if (!FAIL_IF.includes(f)) no(`unknown failIf "${f}". Known: ${FAIL_IF.join(', ')}`);
                for (const b of s.bark ?? []) {
                    if (!Array.isArray(b) || b.length < 3) { no(`bark must be [when, who, text], got ${JSON.stringify(b)}`); continue; }
                    if (!BARK_WHEN.includes(b[0])) no(`unknown bark "${b[0]}". Known: ${BARK_WHEN.join(', ')}`);
                    lines([b.slice(1)], `${where}: bark`, LIMITS.driving);
                }
                for (const f of typeof s.fail === 'string' ? [s.fail] : Object.values(s.fail ?? {})) {
                    if (f.split(/\s+/).length > LIMITS.failWords || f.length > LIMITS.fail) no(`fail reason is too long, five words at most: "${f}"`);
                }
                talked = 0;
            }
            if (s.say) lines(s.say, `${where}: say`, LIMITS.driving);
            if (s.do === 'say') {
                lines(s.lines, where, s.hold ? LIMITS.line : LIMITS.driving);
                if (s.hold) talked += s.lines?.length ?? 0;
                if (talked > LIMITS.inARow) no(`that makes ${talked} lines in a row without driving, ${LIMITS.inARow} is the most`);
            }
            if (s.do === 'power') {
                const lit = s.block ? blockIndex(...s.block) : home;
                if (!s.r) open[lit] ||= 1;
            }
        });

        function person(who, what) {
            if (!who) bad(`${what} is missing`);
            else if (!CHARACTERS[who]) bad(`${what}: nobody is called "${who}"`);
        }
        function lines(list, where, max) {
            if (list == null) return;
            if (!Array.isArray(list)) { bad(`${where}: must be a list of [who, text, mood?]`); return; }
            for (const l of list) {
                if (!Array.isArray(l)) { bad(`${where}: must be a list of [who, text, mood?], got ${JSON.stringify(l)}`); continue; }
                const [who, text, mood] = l;
                person(who, where);
                if (!text) bad(`${where}: empty line for ${who}`);
                else if (text.length > LIMITS.line) bad(`${where}: line is ${text.length} letters, ${LIMITS.line} fit: "${text}"`);
                else if (text.length > max) hm(`${where}: ${text.length} letters is long to read while driving (aim for ${max}): "${text}"`);
                if (mood && !MOODS.includes(mood)) bad(`${where}: unknown mood "${mood}". Known: ${MOODS.join(', ')}`);
            }
        }
        function check(value, type, k, no) {
            if (type === 'place') spotAt(value, k, no);
            else if (type === 'places') {
                if (!Array.isArray(value) || !value.length) no(`"${k}" must be a list of places`);
                else value.forEach((v, n) => spotAt(v, `${k}[${n}]`, no));
            } else if (type === 'list' || type === 'lines') { if (!Array.isArray(value)) no(`"${k}" must be a list`); } else if (type === 'target') { if (typeof value !== 'object' && typeof value !== 'string') no(`"${k}" must describe a car`); } else if (typeof value !== type) no(`"${k}" must be a ${type}`);
        }
        function spotAt(at, k, no) {
            const p = findPlace(world, at, home);
            if (!p) { no(`${k}: no such place ${JSON.stringify(at)}`); return; }
            const b = blockXY(p.block);
            if (open[p.block] === SEALED) no(`${k}: ${JSON.stringify(at)} is in block ${b.bx},${b.by}, still sealed at this point; add it to the job's gates`);
            else if (reached && !reached(p)) no(`${k}: ${JSON.stringify(at)} in block ${b.bx},${b.by} cannot be reached by road from the start ring`);
        }
        function target(s, no) {
            const t = s.target;
            if (!t || typeof t === 'string' || t.is) return;
            if (!VEHICLES[t.kind]) no(`target: no such vehicle "${t.kind}"`);
            if (!t.route) no('target needs a route (a list of places)');
            else check(t.route, 'places', 'target.route', no);
            for (const f of [].concat(s.foes ?? [])) if (f.kind && !VEHICLES[f.kind]) no(`foes: no such vehicle "${f.kind}"`);
        }
        function spawned(c, no) {
            if (!VEHICLES[c.kind ?? 'patrol'] && !['guard', 'cop', 'worker'].includes(c.kind)) no(`no such vehicle "${c.kind}"`);
            if (c.at) spotAt(c.at, `${c.kind}.at`, no);
            for (const k of ['route', 'path']) if (c[k]) check(c[k], 'places', k, no);
        }
    }

    // Two story jobs in a row must not feel the same
    for (let i = 1; i < STORY.length; i++) {
        const a = jobs.find((j) => blockIndex(...(j.block ?? [0, 0])) === STORY[i - 1].block);
        const b = jobs.find((j) => blockIndex(...(j.block ?? [0, 0])) === STORY[i].block);
        if (!a || !b) continue;
        const what = mainActivity(a);
        if (what && what === mainActivity(b)) errors.push(`${b.id} "${b.title}": the main thing you do is "${what}", the same as in ${a.id} just before it`);
    }
    errors.warnings = warnings;
    return errors;
}

// Every crossing you can drive to from a point, with sealed blocks shut
function flood(world, open, from) {
    const { nodes, edges } = world.graph;
    const ok = (n) => open[n.block] !== SEALED;
    let start = null;
    for (const n of nodes) if (ok(n) && (!start || dist(n, from) < dist(start, from))) start = n;
    const seen = new Uint8Array(nodes.length);
    if (!start) return () => false;
    const todo = [start.id];
    seen[start.id] = 1;
    while (todo.length) {
        for (const e of nodes[todo.pop()].edges) {
            const edge = edges[e];
            for (const n of [edge.a, edge.b]) {
                if (seen[n] || !ok(nodes[n])) continue;
                seen[n] = 1;
                todo.push(n);
            }
        }
    }
    return (p) => {
        let best = null;
        for (const n of nodes) if (n.block === p.block && (!best || dist(n, p) < dist(best, p))) best = n;
        return !!best && !!seen[best.id];
    };
}

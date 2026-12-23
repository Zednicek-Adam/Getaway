// Runs jobs written as data (src/content/jobs, format in docs/CONTRACTS.md, guide in docs/JOBS.md).
//
// Call update(dt) once after every sim.step(), before sim.events is drained. Read .hud, .goals, .trail and friends every
// frame; take one-off things from .out. Events in .out that carry a done() function hold the game until you call it.
//
// state: 'free'    driving around, the next story ring is marked
//        'talk'    waiting for a scene or a conversation (somebody has to call done())
//        'play'    a stage is running
//        'lit'     the block just came on, let it sink in
//        'failed'  waiting for retry() or abort()
import { SEALED, OPEN, LIT, blockIndex } from '../constants.js';
import { makeRng } from '../rng.js';
import { REGIONS } from '../../content/regions.js';
import { CHARACTERS } from '../../content/characters.js';
import { clamp, dist, goFirst } from './geom.js';
import { findPlace, place } from './places.js';
import { createTrail } from './trail.js';
import { createRadio } from './radio.js';
import { createToolbox, teamOf } from './toolbox.js';
import { adapt } from './adapters.js';
import { HANDLERS } from './stages/index.js';
import { INSTANT } from './schema.js';
import { STORY, blockStates, regionOf } from './rules.js';

export { createBot } from './bot.js';
export { validateJobs } from './validate.js';
export { REGIONS };

// Stages that need the road for themselves get less of the ordinary traffic
const ROOM = { escort: 0.4, race: 0.5, outrun: 0.5, tow: 0.6, boss: 0.5, minspeed: 0.6 };

// Why it went wrong, in five words or fewer
export const REASONS = {
    busted: 'The police boxed you in',
    wrecked: 'You wrecked the car',
    time: 'Too slow that time',
    seen: 'They saw you',
    hit: 'You hit something',
    lightsOn: 'Your lights gave you away',
    broke: 'It broke on the way',
    gone: 'They got away',
    close: 'Too close, they noticed',
    far: 'You lost them',
    spark: 'The spark went out',
    dark: 'The dark caught you',
    snow: 'The snow caught you',
    water: 'The water caught you',
    fire: 'The fire caught you',
    beaten: 'Somebody else got there first',
    dead: 'They did not make it',
    slow: 'You slowed down too much',
};

const START_CAR = 'wren';
const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

export function createMissions({ sim, world, jobs, save = null }) {
    const byId = new Map(jobs.map((j) => [j.id, j]));
    const byBlock = new Map(jobs.map((j) => [blockIndex(...j.block), j]));
    const sims = adapt(sim, world);
    const out = [];
    const emit = (e) => { out.push(e); return e; };
    const radio = createRadio(emit);
    const trail = createTrail({ find: (a, b) => sims.path(a, b) });

    // What survives between jobs
    let kept = fresh();
    function fresh() {
        return { done: new Set(), used: new Set(), cars: [START_CAR], paints: [], car: START_CAR, paint: null, regions: new Set(), called: new Set() };
    }

    // What the app draws and shows
    const state = { spark: 0, hose: null, dark: null, aboard: [], lights: [] };

    let mode = 'free';
    let run = null;      // the job being played
    let st = null;       // the stage being played
    let pending = null;  // the event we wait for
    let goals = [];
    let hud = { objective: '', sub: null, timer: null, progress: null, meter: null };
    let hint = null;
    let armed = false;   // rings only work once you have been outside them
    let quiet = 0;       // s since the last job, for the phone call that leads to the next
    let litFor = 0;
    let respawn = 0;
    let leaving = [];    // cars that no longer matter, removed when you are not looking
    let waving = [];     // people you dropped off, likewise
    let closing = [];    // sealed blocks to shut again once you are out of them
    let handled = new WeakSet();
    let lastPlace = null;

    // --- things a job owns -----------------------------------------------------
    // Everything spawned lands in a list, so a retry can sweep it away and build it again.
    const scope = () => (st && !st.instant ? st : run);
    const keep = (list, thing) => {
        const s = scope();
        if (s && thing) s[list].push(thing);
        return thing;
    };
    const letGo = (list, thing, remove) => {
        for (const s of [st, run]) {
            const i = s?.[list]?.indexOf(thing) ?? -1;
            if (i >= 0) s[list].splice(i, 1);
        }
        if (thing) remove(thing);
    };
    function spawn(spec, { stays = false } = {}) {
        const { at, x, y, a, ai, route, as, ...rest } = spec;
        const p = at != null ? toolbox.place(at) : { x, y, a };
        let brain = typeof ai === 'string' ? { type: ai } : { ...(ai ?? { type: route ? 'convoy' : 'park' }) };
        const way = brain.route ?? route ?? brain.path;
        if (way && way.length && !(way.length > 1 && way.every((q) => typeof q === 'object' && !Array.isArray(q)))) {
            const line = toolbox.route(way, { loop: brain.loop });
            if (brain.type === 'guard') brain.path = line.pts; else brain.route = line.lane;
        } else if (way && brain.type !== 'guard') brain.route = way;
        let angle = a ?? p.a ?? 0;
        const first = brain.route ?? brain.path;
        if (a == null && first?.length > 1 && dist(first[0], p) < 60) {
            const on = first.find((q) => dist(q, p) > 30) ?? first[1];
            angle = Math.atan2(on.y - p.y, on.x - p.x);
        }
        const car = sims.spawn({ team: teamOf(spec.kind), ...rest, x: p.x, y: p.y, a: angle, ai: brain });
        car.job = true;
        const entry = { car, spec: { ...spec, ai: brain, route: undefined }, as };
        (stays || !st || st.instant ? run : st).cars.push(entry);
        return car;
    }
    const named = (name) => [...(st?.cars ?? []), ...(run?.cars ?? [])].find((e) => e.as === name)?.car;

    const api = {
        state, emit, keep, letGo, spawn, named,
        // Somebody who stood waiting drives along behind the player from now on, also after a retry
        join(name, gap = 80) {
            const e = run?.cars.find((q) => q.as === name);
            if (!e) return;
            const ai = { type: 'follow', target: 'player', gap };
            e.spec = { ...e.spec, ai };
            sims.setAi(e.car, ai);
        },
        wave: (ped) => waving.push({ ped, t: 0 }),
        light(x, y, r, more = {}) {
            const block = blockIndex(clamp(Math.floor(x / 1024), 0, 8), clamp(Math.floor(y / 1024), 0, 8));
            state.lights.push({ x, y, block, r: 0, max: r, ...more });
            emit({ type: 'light', x, y, r, block, ...more });
        },
        bark(when) {
            const list = st?.s.bark;
            if (!list) return;
            const k = list.findIndex((b, i) => b[0] === when && !run.said.has(`${st.i}:${i}`));
            if (k < 0) return;
            const now = run.t;
            if (when !== 'count' && now - (st.barked[when] ?? -9) < 5) return;
            if (!radio.say([[list[k][1], list[k][2], list[k][3]]], { aside: when !== 'count', stage: st.i, bark: true })) return;
            st.barked[when] = now;
            run.said.add(`${st.i}:${k}`);
        },
        addTime(s) {
            if (st?.left == null) return;
            st.left += s;
            emit({ type: 'time', add: s });
        },
    };
    const toolbox = createToolbox({ sim, world, api, sims, radio });

    // --- blocks ----------------------------------------------------------------
    const litBlocks = () => new Set([...kept.done].map((id) => byId.get(id)).filter(Boolean).map((j) => blockIndex(...j.block)));
    function refreshBlocks({ quietly = false } = {}) {
        const want = blockStates(litBlocks());
        const opened = [];
        for (let i = 0; i < want.length; i++) {
            if (sim.blocks[i] === want[i]) continue;
            if (want[i] === OPEN && sim.blocks[i] === SEALED) opened.push(i);
            sim.setBlock(i, want[i]);
        }
        if (opened.length && !quietly) emit({ type: 'open', blocks: opened });
        return opened;
    }
    function refreshAbilities() {
        const lit = litBlocks();
        const at = (id, k) => blockIndex(...REGIONS.find((r) => r.id === id).story[k]);
        // Granted for good once the job that teaches them is done; during that job the job itself hands them over
        sim.abilities.lights = lit.has(at('docks', 0));
        sim.abilities.pulse = lit.has(at('foundry', 2));
    }
    function grant(ability) {
        if (sim.abilities[ability]) return;
        sim.abilities[ability] = true;
        emit({ type: 'ability', id: ability });
    }

    const nextStory = () => STORY.map((s) => byBlock.get(s.block)).find((j) => j && !kept.done.has(j.id)) ?? null;
    const ringOf = (job) => place(world, job.ring ?? 'job', blockIndex(...job.block));
    function available() {
        const list = [];
        const story = nextStory();
        for (const job of jobs) {
            const block = blockIndex(...job.block);
            const isStory = STORY.some((s) => s.block === block);
            if (kept.done.has(job.id) || sim.blocks[block] === SEALED || (isStory && job !== story)) continue;
            const p = ringOf(job);
            list.push({ job, block, x: p.x, y: p.y, story: isStory });
        }
        return list;
    }
    let rings = null; // worked out again whenever a block changes

    // --- talking -----------------------------------------------------------------
    // Shows something that stops the game, then goes on with `then`
    function wait(event, then) {
        mode = 'talk';
        sims.hold(true);
        pending = event;
        event.done = () => {
            if (pending !== event) return;
            pending = null;
            sims.hold(false);
            then();
        };
        emit(event);
    }
    function chain(events, then) {
        const list = events.filter(Boolean);
        const step = () => (list.length ? wait(list.shift(), step) : then());
        step();
    }
    const talk = (lines) => (lines?.length ? { type: 'say', lines: lines.map(([who, text, mood]) => ({ who, text, mood: mood ?? 'calm' })) } : null);
    const scene = (id, params) => (id ? { type: 'scene', id, params } : null);

    // --- running a job ------------------------------------------------------------
    function start(id) {
        const job = byId.get(id);
        if (!job) throw new Error(`No such job: ${id}`);
        if (run) abort({ silent: true });
        const block = blockIndex(...job.block);
        const story = STORY.find((s) => s.block === block);
        const region = REGIONS[regionOf(block)];
        toolbox.block = block;
        toolbox.rng = makeRng(hash(id));
        toolbox.ease = 0;
        run = {
            job, block, story, i: -1, t: 0, fails: 0, tries: new Map(), cp: null, said: new Set(), cars: [], items: [], peds: [],
            opened: [], forced: [], weather: job.weather ?? null, own: { kind: sim.player.kind },
        };
        radio.clear();
        setHint(null);
        emit({ type: 'start', job, block, title: job.title, who: job.who, story: !!story });
        for (const at of job.gates ?? []) letIn(blockIndex(...at));
        sims.calm();
        if (job.patrols === false) sims.patrols(false);
        if (story?.first && region.id === 'docks') grant('lights');
        if (job.start) {
            const p = toolbox.place(job.start);
            sims.put({ x: p.x, y: p.y, a: p.a });
        }
        if (run.weather) emit({ type: 'weather', kind: run.weather });
        const card = [];
        if (story?.first && !kept.regions.has(region.id)) {
            kept.regions.add(region.id);
            card.push({ type: 'title', kind: 'region', region: region.id, big: region.name, small: null });
        }
        chain([scene(job.scene), ...card, talk(job.intro)], () => {
            if (job.car) swap(job.car);
            emit({ type: 'title', kind: 'job', big: job.title, small: CHARACTERS[job.who]?.name, brief: true });
            next();
        });
    }

    function swap(kind, at) {
        const p = at ? toolbox.place(at) : sim.player;
        emit({ type: 'cut' });
        sims.put({ kind, x: p.x, y: p.y, a: p.a, ...(kind === kept.car && kept.paint ? { paint: kept.paint } : {}) });
    }

    function letIn(block) {
        if (sim.blocks[block] !== SEALED || run.opened.includes(block)) return;
        run.opened.push(block);
        sims.openBlock(block, run.opened);
    }

    // Walks through instant steps until it reaches a stage, a conversation or the end
    function next() {
        for (;;) {
            run.i += 1;
            const s = run.job.stages[run.i];
            if (!s) {
                complete();
                return;
            }
            if (!(s.do in INSTANT)) {
                enter(s);
                return;
            }
            if (instant(s)) return;
        }
    }

    // Returns true when the step holds the game and will call next() itself
    function instant(s) {
        st = { instant: true, s, i: run.i, cars: run.cars, items: run.items, peds: run.peds, barked: {} };
        const at = s.at ? toolbox.place(s.at) : null;
        switch (s.do) {
            case 'say':
                if (run.said.has(`say${run.i}`)) return false;
                run.said.add(`say${run.i}`);
                if (!s.hold) {
                    radio.say(s.lines, { stage: run.i });
                    return false;
                }
                chain([talk(s.lines)], next);
                return true;
            case 'scene': {
                const key = `scene${run.i}`;
                if (run.said.has(key)) return false;
                run.said.add(key);
                chain([scene(s.id, s.params)], next);
                return true;
            }
            case 'power': {
                const block = s.block ? blockIndex(...s.block) : run.block;
                const p = at ?? sim.player;
                if (s.r) api.light(p.x, p.y, s.r);
                else {
                    sim.setBlock(block, LIT, { x: p.x, y: p.y });
                    emit({ type: 'lit', block, x: p.x, y: p.y, early: true });
                }
                return false;
            }
            case 'gate': {
                const g = s.id ?? world.gates.reduce((b, q) => (!b || dist(q, at) < dist(b, at) ? q : b), null)?.id;
                if (g != null) {
                    run.forced.push({ id: g, step: run.i, was: sim.gateOpen(g) });
                    sim.setGate(g, s.open);
                }
                return false;
            }
            case 'swap': {
                // as: get into the one that is standing there
                const e = s.as && run.cars.find((q) => q.as === s.as);
                if (e) {
                    run.cars = run.cars.filter((q) => q !== e);
                    sims.remove(e.car);
                }
                swap(s.car, e ? { x: e.car.x, y: e.car.y, a: e.car.a } : s.at);
                return false;
            }
            case 'heat':
                if (s.heat) sims.police(s.heat); else sims.calm();
                return false;
            case 'weather':
                run.weather = s.weather;
                emit({ type: 'weather', kind: s.weather });
                return false;
            case 'spawn':
                for (const c of s.cars) spawn(c, { stays: true });
                return false;
            case 'clear':
                run.cars = run.cars.filter((e) => {
                    if (s.as && e.as !== s.as) return true;
                    leaving.push({ car: e.car, t: 0 });
                    return false;
                });
                return false;
            case 'wait':
                st = { wait: s.time, s, i: run.i, cars: [], items: [], peds: [], barked: {} };
                mode = 'play';
                return true;
            case 'give':
                if (s.ability) grant(s.ability);
                if (s.what) toolbox[s.take ? 'unload' : 'load'](s.what, sim.player);
                if (s.who && !s.take) state.aboard.push(s.who);
                if (s.who && s.take) state.aboard = state.aboard.filter((w) => w !== s.who);
                return false;
            case 'camera': {
                const event = { type: 'camera', at: at && { x: at.x, y: at.y }, zoom: s.zoom ?? 1, time: s.time ?? 1.6 };
                if (s.hold === false) {
                    emit(event);
                    return false;
                }
                chain([event], next);
                return true;
            }
            default: return false;
        }
    }

    function enter(s) {
        // A stage that is not a checkpoint of its own falls back to the one before it
        if (s.checkpoint !== false || !run.cp) run.cp = snapshot();
        begin(s);
    }

    function begin(s) {
        mode = 'play';
        const cp = run.cp.i;
        toolbox.ease = clamp((run.tries.get(cp) ?? 0) - 1, 0, 3);
        st = { s, i: run.i, cars: [], items: [], peds: [], t: 0, left: null, barked: {} };
        sims.room(ROOM[s.do] ?? 1);
        // Police first: a chase stage may call them, an ordinary one may want them gone
        if (s.heat === 0) sims.calm();
        else if (s.heat && !['escape', 'survive', 'sneak'].includes(s.do)) sims.police(s.heat, s.cops);
        if (s.weather) {
            run.weather = s.weather;
            emit({ type: 'weather', kind: s.weather });
        }
        st.chased = sim.police?.state === 'chase'; // they were after you already
        for (const c of s.spawn ?? []) spawn(c);
        st.h = HANDLERS[s.do](toolbox, s);
        if (s.time && !st.h.ownsTime) st.left = s.time * (1 + toolbox.ease * 0.14);
        if (s.say && !run.said.has(`stage${run.i}`)) {
            run.said.add(`stage${run.i}`);
            radio.forget(run.i);
            radio.say(s.say, { stage: run.i });
        }
        if (s.hint) setHint(s.hint);
        emit({ type: 'objective', text: s.text ?? '', stage: run.i, do: s.do });
        if (s.music) emit({ type: 'music', track: s.music });
        refresh();
    }

    // Everything needed to stand here again
    function snapshot() {
        const p = sim.player;
        return {
            i: run.i, kind: p.kind, x: p.x, y: p.y, a: p.a, cargo: p.cargo ?? null, lights: p.lights,
            weather: run.weather, aboard: [...state.aboard], glow: state.lights.map((l) => ({ ...l })),
            cars: run.cars.map((e) => ({ spec: e.spec, as: e.as, x: e.car.x, y: e.car.y, a: e.car.a })),
            opened: [...run.opened],
        };
    }

    function sweep(scopeOf) {
        if (!scopeOf) return;
        for (const e of scopeOf.cars) sims.remove(e.car);
        for (const i of scopeOf.items) sims.removeItem(i);
        for (const p of scopeOf.peds) sims.removePed(p);
        scopeOf.cars = [];
        scopeOf.items = [];
        scopeOf.peds = [];
    }

    function leaveStage({ gently = true } = {}) {
        if (!st) return;
        st.h?.close?.();
        if (gently) {
            // They drive on and vanish round a corner instead of popping out of existence
            for (const e of st.cars) leaving.push({ car: e.car, t: 0 });
            for (const i of st.items) if (i.kind === 'vossbox_broken') run.items.push(i); else sims.removeItem(i);
            for (const p of st.peds) waving.push({ ped: p, t: 0 });
            st.cars = [];
            st.items = [];
            st.peds = [];
        } else sweep(st);
        st = null;
    }

    function fail(key) {
        const s = st.s;
        // One text for the stage is about its own rule. Wrecked and caught say so, or nobody knows what went wrong
        const own = typeof s.fail === 'string' ? (key === 'wrecked' || key === 'busted' ? null : s.fail) : s.fail?.[key];
        const reason = own ?? REASONS[key] ?? 'Not this time';
        run.fails += 1;
        run.tries.set(run.cp.i, (run.tries.get(run.cp.i) ?? 0) + 1);
        mode = 'failed';
        setHint(null);
        radio.clear();
        sims.pin(false);
        sims.hold(true);
        emit({ type: 'fail', key, reason, job: run.job.id, stage: run.i, tries: run.fails });
    }

    function retry() {
        if (mode !== 'failed') return false;
        const cp = run.cp;
        leaveStage({ gently: false });
        sweep(run);
        for (const l of leaving) sims.remove(l.car);
        leaving = [];
        sims.calm();
        sims.clearRoom(cp);
        for (const f of run.forced.filter((q) => q.step > cp.i).reverse()) sim.setGate(f.id, f.was);
        run.forced = run.forced.filter((q) => q.step <= cp.i);
        sims.put({ kind: cp.kind, x: cp.x, y: cp.y, a: cp.a });
        sims.lights(cp.lights);
        sim.player.cargo = cp.cargo;
        state.aboard = [...cp.aboard];
        for (const w of waving) sims.removePed(w.ped);
        waving = [];
        state.lights = cp.glow.map((l) => ({ ...l }));
        if (cp.weather !== run.weather) emit({ type: 'weather', kind: cp.weather });
        run.weather = cp.weather;
        for (const c of cp.cars) spawn({ ...c.spec, at: undefined, x: c.x, y: c.y, a: c.a, as: c.as }, { stays: true });
        sims.hold(false);
        emit({ type: 'retry', job: run.job.id, stage: cp.i });
        run.i = cp.i;
        begin(run.job.stages[run.i]);
        return true;
    }

    // Back to free roam without finishing
    function abort({ silent = false } = {}) {
        if (!run) return;
        const job = run.job;
        const failed = mode === 'failed';
        leaveStage({ gently: false });
        tidyUp();
        if (failed) {
            const p = ringOf(job);
            sims.put({ kind: kept.car, x: p.x, y: p.y, a: p.a });
        } else if (sim.player.kind !== kept.car) swap(kept.car);
        run = null;
        mode = 'free';
        pending = null;
        armed = false;
        sims.hold(false);
        if (!silent) emit({ type: 'left', job: job.id });
    }

    function tidyUp() {
        for (const e of run.cars) leaving.push({ car: e.car, t: 0 });
        for (const i of run.items) sims.removeItem(i);
        for (const p of run.peds) waving.push({ ped: p, t: 0 });
        run.cars = [];
        run.items = [];
        run.peds = [];
        closing.push(...run.opened);
        for (const f of run.forced) sim.setGate(f.id, null);
        sims.room(1);
        if (run.job.patrols === false) sims.patrols(true);
        sims.calm();
        sims.pin(false);
        sim.player.cargo = null;
        state.aboard = [];
        state.spark = 0;
        state.hose = null;
        state.dark = null;
        state.lights = [];
        setHint(null);
        if (run.weather) emit({ type: 'weather', kind: null });
    }

    function complete() {
        const { job, block, story } = run;
        const p = lastPlace?.box ?? sim.player;
        const first = kept.done.size === 0;
        kept.done.add(job.id);
        if (job.reward?.car && !kept.cars.includes(job.reward.car)) kept.cars.push(job.reward.car);
        if (job.reward?.paint && !kept.paints.includes(job.reward.paint)) kept.paints.push(job.reward.paint);
        st = null;
        mode = 'lit';
        litFor = story?.last ? 3.4 : 2.4;
        sims.calm();
        if (sim.blocks[block] !== LIT) sim.setBlock(block, LIT, { x: p.x, y: p.y });
        emit({ type: 'lit', block, x: p.x, y: p.y, first, region: story?.last ? REGIONS[story.region].id : null });
        emit({ type: 'save' });
    }

    function wrapUp() {
        const { job, block, story } = run;
        chain([talk(job.outro), scene(job.outroScene)], () => {
            tidyUp();
            if (sim.player.kind !== kept.car) swap(kept.car);
            run = null;
            mode = 'free';
            armed = false;
            quiet = 0;
            const opened = refreshBlocks();
            refreshAbilities();
            rings = null;
            emit({
                type: 'done', job: job.id, block, title: job.title, story: !!story, lit: kept.done.size, of: 81,
                region: story?.last ? REGIONS[story.region].id : null, reward: job.reward ?? null, next: nextStory()?.id ?? null, opened,
            });
            if (job.reward) emit({ type: 'reward', ...job.reward });
            if (kept.done.size === 1) setHint('map');
            emit({ type: 'save' });
        });
    }

    // --- hints --------------------------------------------------------------------
    function setHint(id) {
        const want = id && !kept.used.has(id) ? id : null;
        if (want === hint) return;
        hint = want;
        emit({ type: 'hint', id: want });
    }
    // The player did it: they know now, never tell them again
    function used(id) {
        if (kept.used.has(id)) return;
        kept.used.add(id);
        if (hint === id) setHint(null);
        emit({ type: 'learned', id });
    }
    let driven = 0;
    let boosted = 0;
    function watchKeys(dt, events) {
        const p = sim.player;
        if (p.speed > 70) driven += dt;
        if (driven > 0.7) used('drive');
        // A tap by accident is not knowing it: count it once they have held it for a moment
        if (p.boosting) boosted += dt;
        if (boosted > 0.4) used('boost');
        if (events.some((e) => e.type === 'lights')) used('lights');
        if (events.some((e) => e.type === 'pulse')) used('pulse');
    }

    // Do passing patrols care about you right now? Only on a job, only in stages where a chase adds something, and never
    // before the player has met the police in the job that introduces them. A stage can say so itself with watch: true/false
    const CURIOUS = new Set(['goto', 'pickup', 'drop', 'collect', 'smash', 'ram', 'deliver', 'stunt']);
    const metPolice = () => !byId.has('old2') || kept.done.has('old2');
    function watched() {
        if (mode !== 'play' || !st?.h) return false;
        return st.s.watch ?? (CURIOUS.has(st.s.do) && metPolice());
    }

    // A long jump can carry a car over the wall of a block that is still closed, and nothing leads out of there.
    // Put it back on the last open spot
    let home = null;
    function backOverTheWall(events) {
        const p = sim.player;
        const block = blockIndex(clamp(Math.floor(p.x / 1024), 0, 8), clamp(Math.floor(p.y / 1024), 0, 8));
        const closed = sim.blocks[block] === SEALED && !run?.opened.includes(block); // a job can open its own way in
        if (closed && home && events.some((e) => e.type === 'land' && (e.car == null || e.car === p))) {
            sim.unstick(p, home.x, home.y);
            p.vx = p.vy = 0;
            emit({ type: 'toast', text: 'That block is still closed' });
        } else if (!closed && !p.air) home = { x: p.x, y: p.y };
    }

    // --- every tick -----------------------------------------------------------------
    function update(dt) {
        const events = [];
        for (const e of sim.events) {
            if (handled.has(e)) continue;
            handled.add(e);
            events.push(e);
        }
        toolbox.events = events;
        toolbox.hits = sims.hits(events);
        radio.update(dt);
        watchKeys(dt, events);
        for (const l of state.lights) l.r += (l.max - l.r) * Math.min(1, dt * 5);
        sayGoodbye(dt);
        backOverTheWall(events);
        sims.watch(watched());
        if (events.some((e) => e.type === 'power' || e.type === 'gate')) rings = null;

        if (mode === 'free') roam(dt, events);
        else if (mode === 'play') play(dt, events);
        else if (mode === 'lit') {
            litFor -= dt;
            goals = [];
            hud = { objective: '', sub: null, timer: null, progress: null, meter: null };
            trail.clear();
            if (litFor <= 0) wrapUp();
        } else if (mode === 'failed' || mode === 'talk') {
            goals = mode === 'talk' ? [] : goals;
        }
        if (mode === 'talk') trail.clear();
    }

    function play(dt, events) {
        run.t += dt;
        if (st.wait != null) {
            st.wait -= dt;
            if (st.wait <= 0) {
                st = null;
                next();
            }
            return;
        }
        const { s, h } = st;
        st.t += dt;
        // The police have no part in this stage: a patrol you bump into shakes its head and drives on
        if ((s.cops === 0 || !watched()) && !s.heat && !st.chased && events.some((e) => e.type === 'spotted' && e.hit)) sims.calm();
        const over = events.find((e) => e.type === 'busted' || e.type === 'wrecked');
        if (over || sim.player.dead) return fail(over?.type ?? 'wrecked');

        if (s.failIf) {
            const list = [].concat(s.failIf);
            if (list.includes('seen') && events.some((e) => e.type === 'spotted')) return fail('seen');
            if (list.includes('hit') && toolbox.hits.some((q) => q.power > 0.3)) return fail('hit');
            if (list.includes('lightsOn') && sim.player.lights && st.t > 4) return fail('lightsOn');
        }

        clearTheWay(dt);
        const got = h.update(dt);
        if (got === true) {
            lastPlace = s.at ? findPlace(world, s.at, run.block) : null;
            emit({ type: 'stage', n: run.i, do: s.do });
            leaveStage();
            next();
            return undefined;
        }
        if (got?.fail) return fail(got.fail);

        if (st.left != null && !h.clockHeld?.()) {
            st.left -= dt;
            if (st.left <= 0) return fail('time');
            if (st.left < Math.min(12, s.time * 0.25)) api.bark('late');
        }
        const part = h.part?.() ?? 0;
        if (part >= 0.5) api.bark('half');
        if (events.some((e) => e.type === 'spotted')) api.bark('seen');
        if (events.some((e) => e.type === 'lost')) api.bark('lost');
        if (toolbox.hits.some((q) => q.power > 0.4)) api.bark('hit');
        if (sim.player.health < sim.player.maxHealth * 0.35) api.bark('low');
        const first = goals[0];
        if (s.do !== 'outrun' && (first?.kind === 'go' || s.do === 'smash') && first && dist(first, sim.player) < 280) api.bark('near');
        refresh();
        trail.update(dt, sim.player, target());
        return undefined;
    }

    const target = () => {
        const to = st.h.to?.();
        if (to !== undefined) return to;
        return goals[0] ?? null;
    };

    function refresh() {
        const { s, h } = st;
        goals = h.goals();
        const t = h.timer?.() ?? st.left;
        const fill = h.fill?.();
        if (fill && goals[0]) goals[0].t = fill;
        const progress = h.progress?.() ?? null;
        const shown = t == null ? null : Math.max(0, t);
        if (progress && (progress.n !== hud.progress?.n || progress.of !== hud.progress?.of)) emit({ type: 'progress', ...progress });
        if (shown != null && Math.ceil(shown) !== Math.ceil(hud.timer ?? -1)) emit({ type: 'timer', t: Math.ceil(shown) });
        hud = { objective: s.text ?? '', sub: h.sub?.() ?? null, timer: shown, progress, meter: h.meter?.() ?? null };
    }

    function roam(dt, events) {
        const p = sim.player;
        quiet += dt;
        if (respawn > 0) {
            respawn -= dt;
            if (respawn <= 0) {
                const at = ringNear();
                sims.calm();
                sims.put({ x: at.x, y: at.y, a: at.a });
            }
            return;
        }
        if (events.some((e) => e.type === 'busted' || e.type === 'wrecked') || p.dead) {
            respawn = 1.4;
            emit({ type: 'towed' });
            return;
        }
        rings ??= available();
        const story = rings.find((r) => r.story);
        if (story?.job.auto && quiet > 0.05) {
            start(story.job.id);
            return;
        }
        goals = rings.map((r) => ({ x: r.x, y: r.y, r: 46, kind: r.story ? 'go' : 'side', job: r.job.id }));
        goals = goFirst(goals);
        hud = {
            objective: story ? story.job.lead ?? 'Follow the gold light' : rings.length ? 'Light the blocks that are left' : 'Drive wherever you like',
            sub: story ? toolbox.metres(story) : null, timer: null, progress: null, meter: null,
        };
        trail.update(dt, p, story ? goals[0] : null);
        // The phone rings on the way to the next job
        if (story?.job.call && quiet > 2.5 && !kept.called.has(story.job.id)) {
            kept.called.add(story.job.id);
            radio.say(story.job.call);
        }
        const inside = rings.find((r) => dist(r, p) < 46);
        if (!inside) armed = true;
        // A ring always works: whoever is after you gives up when the job begins
        else if (armed && (inside.story || p.speed < 150)) start(inside.job.id);
    }

    // A quiet place to wake up after a crash between jobs
    function ringNear() {
        const p = sim.player;
        const b = world.blocks[blockIndex(clamp(Math.floor(p.x / 1024), 0, 8), clamp(Math.floor(p.y / 1024), 0, 8))];
        return Object.entries(b.spots).filter(([n]) => n.startsWith('road')).map(([, q]) => q).sort((m, n) => dist(m, p) - dist(n, p))[0] ?? b.spots.job;
    }

    // A truck the story needs must not be stopped by two people arguing about a parking space: whoever holds it up
    // is eased to the side, and if that does not help, gone
    function clearTheWay(dt) {
        for (const e of [...(st?.cars ?? []), ...run.cars]) {
            const c = e.car;
            const type = c.ai?.type;
            if ((type !== 'convoy' && type !== 'flee' && type !== 'race') || c.ai.speed < 10 || c.ai.done || c.dead || c.disabled > 0) continue;
            c.jam = c.speed < Math.max(14, Math.min(c.ai.speed, 160) * 0.3) ? (c.jam ?? 0) + dt : 0;
            if (c.jam < 1) continue;
            for (const o of [...sim.cars]) {
                if (o === c || o.job || dist(o, c) > 100) continue;
                const f = (o.x - c.x) * Math.cos(c.a) + (o.y - c.y) * Math.sin(c.a);
                if (f < -10) continue;
                if (c.jam > 4) { sims.remove(o); continue; }
                const off = (o.y - c.y) * Math.cos(c.a) - (o.x - c.x) * Math.sin(c.a);
                const side = off >= 0 ? 1 : -1;
                const nx = o.x - Math.sin(c.a) * side * 50 * dt;
                const ny = o.y + Math.cos(c.a) * side * 50 * dt;
                if (toolbox.free(nx, ny)) { o.x = nx; o.y = ny; }
            }
        }
    }

    function sayGoodbye(dt) {
        waving = waving.filter((w) => {
            w.t += dt;
            if (w.t < 6 || (dist(w.ped, sim.player) < 420 && w.t < 40)) return true;
            sims.removePed(w.ped);
            return false;
        });
        leaving = leaving.filter((l) => {
            // Trains and boats keep to their own way, everybody else drives off like ordinary traffic
            if (l.t === 0 && !l.car.fixed) sims.setAi(l.car, l.car.dead || l.car.disabled > 0 ? { type: 'park' } : { type: 'traffic' });
            l.t += dt;
            if (dist(l.car, sim.player) < 480 && l.t < 40) return true;
            sims.remove(l.car);
            return false;
        });
        if (!closing.length) return;
        const p = sim.player;
        const here = blockIndex(clamp(Math.floor(p.x / 1024), 0, 8), clamp(Math.floor(p.y / 1024), 0, 8));
        closing = closing.filter((b) => {
            if (b === here && sim.blocks[b] === SEALED) return true; // never lock the player in
            sims.closeBlock(b);
            return false;
        });
    }

    // --- saving ----------------------------------------------------------------------
    function saveData() {
        const p = sim.player;
        return {
            v: 1, done: [...kept.done], used: [...kept.used], cars: [...kept.cars], paints: [...kept.paints], car: kept.car, paint: kept.paint,
            regions: [...kept.regions], called: [...kept.called], at: run ? null : { x: Math.round(p.x), y: Math.round(p.y), a: +p.a.toFixed(2) },
        };
    }
    function load(data) {
        if (run) abort({ silent: true });
        const d = data ?? {};
        const f = fresh();
        kept = {
            done: new Set((d.done ?? []).filter((id) => byId.has(id))), used: new Set(d.used ?? []),
            cars: d.cars?.length ? [...d.cars] : f.cars, paints: [...(d.paints ?? [])], car: d.car ?? f.car, paint: d.paint ?? null,
            regions: new Set(d.regions ?? []), called: new Set(d.called ?? []),
        };
        refreshBlocks({ quietly: true });
        refreshAbilities();
        rings = null;
        quiet = 0;
        armed = false;
        driven = 0;
        boosted = 0;
        const last = [...kept.done].pop();
        const open = d.at && sim.blocks[blockIndex(clamp(Math.floor(d.at.x / 1024), 0, 8), clamp(Math.floor(d.at.y / 1024), 0, 8))] !== SEALED;
        const at = open ? d.at : last ? ringOf(byId.get(last)) : null;
        if (at) sims.put({ kind: kept.car, x: at.x, y: at.y, a: at.a ?? 0 });
        else {
            const first = nextStory();
            const p = first && findPlace(world, first.start ?? first.ring ?? 'job', blockIndex(...first.block));
            if (p) sims.put({ kind: kept.car, x: p.x, y: p.y, a: p.a });
        }
    }
    load(save);

    return {
        update, available, start, abort, retry, load, save: saveData, used, out,
        // Garage: which car you own and drive
        garage: {
            get cars() { return kept.cars; }, get paints() { return kept.paints; }, get car() { return kept.car; }, get paint() { return kept.paint; },
            choose(kind, paint = kept.paint) {
                if (!kept.cars.includes(kind)) return false;
                kept.car = kind;
                kept.paint = paint;
                if (!run) swap(kind);
                return true;
            },
        },
        get state() { return mode; },
        get active() { return run?.job ?? null; },
        get stage() { return st && !st.instant && run ? { i: st.i, do: st.s.do, text: st.s.text, t: st.t } : null; },
        get goals() { return goals; },
        get trail() { return trail.points; },
        get path() { return trail.full; },
        get hud() { return hud; },
        get hint() { return hint; },
        get pending() { return pending; },
        get aboard() { return state.aboard; },
        get lights() { return state.lights; },
        get spark() { return state.spark; },
        get dark() { return state.dark; },
        get hose() { return state.hose; },
        get weather() { return run?.weather ?? null; },
        get lit() { return kept.done.size; },
        get done() { return kept.done; },
        get next() { return nextStory(); },
        // For the bot: what a player would be trying to do this instant
        aim() {
            if (mode === 'play' && st?.h) {
                const a = st.h.aim();
                return a && [].concat(st.s.failIf ?? []).includes('lightsOn') ? { ...a, dark: true } : a;
            }
            if (mode === 'free' && goals.length) return { to: goals.find((g) => g.kind === 'go') ?? goals[0], r: 30 };
            return null;
        },
        get events() { return toolbox.events; },
        wayTo: (a, b) => sims.path(a, b),
        canSee: (a, b) => sims.plain(a, b),
        world,
    };
}

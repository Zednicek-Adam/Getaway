import { describe, expect, it, vi } from 'vitest';
import { createDirector } from '../src/cinema/index.js';
import { KINDS, kindOf, lineTime } from '../src/cinema/steps.js';
import { SCENES } from '../src/cinema/scenes/index.js';
import { CHARACTERS, MOODS } from '../src/content/characters.js';
import { REGIONS } from '../src/content/regions.js';
import { JOBS } from '../src/content/jobs/index.js';
import { STORY } from '../src/content/story/index.js';
import { findPlace } from '../src/core/missions/places.js';
import { createSim } from '../src/core/sim/index.js';
import { buildWorld } from '../src/core/world/index.js';

const world = buildWorld(7);
const ids = Object.keys(STORY);
const outer = REGIONS.map((r) => r.id).filter((id) => id !== 'downtown');

// Every step of a script, those inside {all} too
const flat = (steps) => steps.flatMap((s) => (Array.isArray(s) ? flat(s) : s.all ? [s, ...flat(s.all)] : [s]));
const every = ids.flatMap((id) => flat(STORY[id]).map((s) => ({ id, s })));
const lines = every.filter(({ s }) => s.say).map(({ id, s }) => ({ id, who: s.say[0], text: s.say[1], mood: s.say[2] ?? 'calm' }));

function setup({ ui, audio, camera = { view: { x: 208, y: 8728, zoom: 1, shake: 0 } }, sim = createSim(world, { seed: 5 }) } = {}) {
    const box = { sim, weather: null, sun: null };
    const d = createDirector({
        root: null, world, base: '/', camera, audio,
        ui: ui ?? { say: () => new Promise(() => {}), hush() {}, hint() {}, title() {}, screen: async () => ({}), settings: {} },
        get sim() { return box.sim; },
        setWeather: (k) => { box.weather = k; },
        setSun: (v) => { box.sun = v; },
    });
    return { d, box, sim };
}
// Plays until the promise has come back; seconds of film, or null if it never ended
async function run(d, sim, promise, { step = 1 / 20, limit = 90, each, tick = true } = {}) {
    let over = false;
    promise.then(() => { over = true; });
    for (let s = 0; s < limit; s += step) {
        await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
        if (over) return s;
        d.update(step);
        void d.view;
        if (tick) sim?.step?.({ mx: 0, my: 0 });
        each?.(s);
    }
    return null;
}
const settle = (d) => { for (let i = 0; i < 40; i++) { d.update(0.05); void d.view; } };

describe('the scripts', () => {
    it('are all there', () => {
        const want = ['intro', ...REGIONS.map((r) => `${r.id}_intro`), ...outer.map((id) => `${id}_done`), 'voss_1', 'voss_2', 'voss_3', 'blueprint', 'rook_turns', 'june_free', 'long_night', 'ending', 'complete'];
        for (const id of want) expect(STORY[id]?.length, id).toBeGreaterThan(0);
    });
    it('cover every scene a job asks for', () => {
        const asked = [];
        const look = (q) => { if (Array.isArray(q)) q.forEach(look); else if (q && typeof q === 'object') for (const [k, v] of Object.entries(q)) { if ((k === 'scene' || k === 'outroScene' || k === 'introScene') && typeof v === 'string') asked.push(v); else look(v); } };
        look(JOBS);
        expect(asked.filter((id) => !STORY[id])).toEqual([]);
    });
    it('only use steps the director knows', () => {
        for (const { id, s } of every) {
            expect(kindOf(s), `${id}: ${JSON.stringify(s)}`).toBeTruthy();
            expect(KINDS.filter((k) => k in s && k !== 'wait').length + (kindOf(s) === 'wait' ? 1 : 0), `${id}: ${JSON.stringify(s)}`).toBe(1);
            if (s.scene) expect(Object.keys(SCENES), id).toContain(s.scene);
        }
    });
    it('point at places that exist', () => {
        for (const id of ids) {
            const cast = new Set(['player', 'standin']);
            const real = (at) => {
                if (at === undefined || cast.has(at)) return;
                if (at?.see) { expect(world.landmarks[at.see]?.building, `${id}: ${at.see}`).toBeDefined(); return; }
                const p = findPlace(world, at, 0);
                expect(Number.isFinite(p?.x) && Number.isFinite(p?.y), `${id}: ${JSON.stringify(at)}`).toBe(true);
            };
            for (const s of flat(STORY[id])) {
                if (s.spawn) { real(s.spawn.at); cast.add(s.spawn.as); }
                if (s.cam) { real(s.cam.at); real(s.cam.from); }
                if (s.dark || s.power) real(s.from);
                if (s.follow) real(s.follow);
                if (s.glide) { real(s.glide.car); s.glide.path.forEach(real); }
                if (s.drive) { real(s.drive.car); (Array.isArray(s.drive.to) && Array.isArray(s.drive.to[0]) ? s.drive.to : [s.drive.to]).forEach(real); }
                if (s.remove) real(s.remove);
            }
        }
    });
    it('give every line to somebody with a face for it', () => {
        for (const l of lines) {
            expect(CHARACTERS[l.who], `${l.id}: ${l.who}`).toBeTruthy();
            expect(MOODS, `${l.id}: ${l.text}`).toContain(l.mood);
        }
    });
    it('keep lines short: 90 letters, two sentences, plain dashes', () => {
        for (const { id, text } of lines) {
            expect(text.length, `${id}: ${text}`).toBeLessThanOrEqual(90);
            // "Six." and "Bad coffee." are breaths, not sentences
            const sentences = text.replace(/\bMr\./g, 'Mr').split(/[.!?]+["\s]*/).filter((q) => q.trim().split(/\s+/).length > 2);
            expect(sentences.length, `${id}: ${text}`).toBeLessThanOrEqual(2);
            expect(text, id).not.toMatch(/[\u2013\u2014\u2018\u2019\u201c\u201d\u2026]/);
        }
    });
    it('never talk for more than four lines without a new picture', () => {
        const moves = new Set(['scene', 'set', 'look', 'cam', 'power', 'drive', 'glide', 'follow', 'title', 'fade']);
        for (const id of ids) {
            let n = 0;
            for (const s of flat(STORY[id])) {
                if (s.say) n++; else if (moves.has(kindOf(s))) n = 0;
                expect(n, id).toBeLessThanOrEqual(4);
            }
        }
    });
});

describe('the director', () => {
    const LENGTH = { intro: [25, 36], ending: [30, 48], complete: [6, 10], june_free: [8, 14], voss_1: [6, 25], voss_2: [8, 25], voss_3: [6, 25] };
    const bounds = (id) => LENGTH[id] ?? (id.endsWith('_intro') ? [6, 10] : [8, 25]);

    it.each(ids)('plays %s to the end in time and hands everything back', async (id) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { d, box, sim } = setup();
        const cars = sim.cars.filter((c) => c.own === 'film').length;
        const blocks = [...sim.blocks];
        const played = d.play(id);
        expect(d.active).toBe(true);
        expect(sim.held).toBe(true);
        const time = await run(d, sim, played);
        expect(warn.mock.calls).toEqual([]);
        warn.mockRestore();
        expect(time, id).not.toBeNull();
        expect(time).toBeGreaterThanOrEqual(bounds(id)[0]);
        expect(time).toBeLessThanOrEqual(bounds(id)[1]);
        expect(d.active).toBe(false);
        expect(sim.held).toBe(false);
        expect([...sim.blocks]).toEqual(blocks);
        expect(sim.cars.filter((c) => c.own === 'film' && !c.gone).length).toBe(cars);
        expect(box.weather).toBeNull();
        expect(box.sun).toBeNull();
        settle(d);
        expect(d.view).toBeNull();
    });

    it('can be left at any moment', async () => {
        let seed = 11;
        const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        for (const id of ids) for (let n = 0; n < 3; n++) {
            const { d, box, sim } = setup();
            const at = random() * 14;
            const time = await run(d, sim, d.play(id), { each: (s) => { if (s >= at) d.skip(); } });
            expect(time, `${id} left at ${at}`).not.toBeNull();
            expect(sim.held, id).toBe(false);
            expect(sim.cars.some((c) => c.own === 'film' && !c.gone), id).toBe(false);
            expect(sim.player.ai ?? null, id).toBeNull();
            expect([box.weather, box.sun], id).toEqual([null, null]);
            settle(d);
            expect(d.view, id).toBeNull();
        }
    }, 60000);

    it('gets by without an interface, without sound, without a city', async () => {
        for (const id of ids) {
            const a = setup({ ui: {}, audio: {} });
            expect(await run(a.d, a.sim, a.d.play(id)), id).not.toBeNull();
            expect(a.sim.held).toBe(false);
        }
        const bare = createDirector({ root: null });
        for (const id of ids) expect(await run(bare, null, bare.play(id)), id).not.toBeNull();
    }, 60000);

    it('goes on when a page, a line or a step breaks', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const boom = () => { throw new Error('boom'); };
        const { d, sim } = setup({ ui: { say: boom, title: boom, screen: () => Promise.reject(new Error('no')) }, audio: { play: boom } });
        expect(await run(d, sim, d.play('ending'))).not.toBeNull();
        expect(await run(d, sim, d.play([{ nonsense: 1 }, { call: boom }, { cam: { at: 'nowhere at all' } }, { wait: 0.1 }]))).not.toBeNull();
        expect(sim.held).toBe(false);
        warn.mockRestore();
    });

    it('survives losing its actors halfway', async () => {
        for (const id of ['old_intro', 'downtown_intro', 'garden_intro', 'june_free']) {
            const { d, sim } = setup();
            const time = await run(d, sim, d.play(id), { each: (s) => { if (s > 1.5) for (const c of [...sim.cars]) if (c.own === 'film') sim.remove(c); } });
            expect(time, id).not.toBeNull();
        }
    });

    it('returns at once for a scene it has never heard of', async () => {
        const { d, sim } = setup();
        await d.play('nobody_wrote_this');
        await d.play([]);
        await d.play(undefined);
        expect(d.active).toBe(false);
        expect(sim.held).toBeFalsy();
        expect(d.has('intro')).toBe(true);
        expect(d.has('toString')).toBe(false);
    });

    it('leaves the city held if somebody else was holding it', async () => {
        const { d, sim } = setup();
        sim.hold(true);
        await run(d, sim, d.play('docks_intro'));
        expect(sim.held).toBe(true);
    });

    it('turns a line when the reader does, and reads on by itself when nobody does', async () => {
        const say = [{ say: ['june', 'This is a line of about forty letters now.'] }];
        const slow = setup();
        const alone = await run(slow.d, slow.sim, slow.d.play(say));
        expect(alone).toBeGreaterThan(1.5);
        expect(alone).toBeLessThan(lineTime(say[0].say[1]) + 0.3);
        const fast = setup({ ui: { say: async () => {} } });
        expect(await run(fast.d, fast.sim, fast.d.play(say))).toBeLessThan(0.3);
    });

    it('plays one scene after the other, never two at once', async () => {
        const { d, sim } = setup();
        const order = [];
        const a = d.play([{ wait: 1 }]).then(() => order.push('a'));
        const b = d.play([{ wait: 1 }]).then(() => order.push('b'));
        await run(d, sim, a);
        expect(order).toEqual(['a']);
        expect(d.active).toBe(true);        // the next one is already on its way
        await run(d, sim, b);
        expect(order).toEqual(['a', 'b']);
        expect(d.active).toBe(false);
        expect(sim.held).toBe(false);
    });

    it('keeps quiet behind the title page, then opens with the intro', async () => {
        const { d, sim } = setup();
        await d.backdrop({ lit: 3 });
        const order = [];
        const region = d.play('old_intro').then(() => order.push('old_intro'));
        for (let i = 0; i < 40; i++) d.update(0.05);
        expect(d.active).toBe(false);
        expect(sim.held).toBeFalsy();
        await d.backdrop(null);
        const intro = d.play('intro').then(() => order.push('intro'));
        expect(d.script).toBe('intro');
        await run(d, sim, intro);
        await run(d, sim, region);
        expect(order).toEqual(['intro', 'old_intro']);
    });

    it('lets go of everything when a new session starts', async () => {
        const { d, box, sim } = setup();
        const both = Promise.all([d.play('garden_intro'), d.play('garden_done')]);
        for (let i = 0; i < 40; i++) d.update(0.05);
        box.sim = createSim(world, { seed: 6 });
        d.attach({ sim: box.sim, missions: null });
        await both;
        expect(d.active).toBe(false);
        expect(d.view?.cam ?? null).toBeNull();
        expect(sim.held).toBe(false);
        expect(box.sim.held).toBeFalsy();
    });
});

import { describe, expect, it } from 'vitest';
import { LIT, OPEN } from '../src/core/constants.js';
import { createSim } from '../src/core/sim/index.js';
import { buildWorld } from '../src/core/world/index.js';
import { makeRng } from '../src/core/rng.js';
import { tinyWorld } from './helpers/tinyWorld.js';

const city = buildWorld(7), tiny = tinyWorld();
const all = (state) => new Uint8Array(81).fill(state);
const step = (sim, n, input) => { for (let i = 0; i < n; i++) sim.step(typeof input === 'function' ? input(i) : input); };

// Drives through the streets to far places, one after another, looking a little ahead
function driver(sim, rng) {
    let track = null, s = 0, slow = 0;
    return () => {
        const p = sim.player;
        slow = p.speed < 30 ? slow + 1 : 0;
        if (!track || s > track.length - 260 || slow > 60) {
            slow = 0;
            for (let k = 0; k < 20; k++) {
                const a = rng.range(0, 6.28), way = sim.nav.route(p.x, p.y, Math.min(9100, Math.max(100, p.x + Math.cos(a) * 1500)), Math.min(9100, Math.max(100, p.y + Math.sin(a) * 1500)));
                if (!way || way.length < 3) continue;
                track = sim.track(way); s = 0;
                if (track.length > 900) break;
            }
        }
        if (!track) return { mx: 1, my: 0 };
        s = sim.trackPos(track, p.x, p.y, s);
        const q = sim.trackPoint(track, s + 34 + p.speed * 0.2), far = sim.trackPoint(track, s + 200), d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        return { mx: (q.x - p.x) / d, my: (q.y - p.y) / d, boost: Math.cos(far.a - p.a) > 0.97 };
    };
}
function chase(seed, heat, input, seconds) {
    const rng = makeRng(seed * 13 + heat), b = city.blocks[rng.int(0, 80)], at = b.spots[`road${rng.int(0, 9)}`];
    const sim = createSim(city, { seed, open: all(seed % 2 ? LIT : OPEN), patrols: 0 });
    sim.setPlayer('wren', { ...at });
    step(sim, 60);
    sim.setHeat(heat);
    const drive = input || driver(sim, rng);
    for (let i = 0; i < seconds * 60; i++) {
        sim.step(drive());
        if (sim.over) return { end: sim.over, t: i / 60 };
        if (sim.events.some((e) => e.type === 'lost')) return { end: 'lost', t: i / 60 };
        sim.events.length = 0;
    }
    return { end: 'still on', t: seconds };
}

describe('a chase', () => {
    it('can be lost by driving on', () => {
        const runs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((seed) => chase(seed, 1, null, 90));
        expect(runs.filter((r) => r.end === 'lost').length, JSON.stringify(runs)).toBeGreaterThanOrEqual(9);
        expect(runs.filter((r) => r.end === 'busted')).toEqual([]);
        const mean = runs.reduce((t, r) => t + r.t, 0) / runs.length;
        expect(mean).toBeGreaterThan(8);
        expect(mean).toBeLessThan(45);
    }, 60000);
    it('gets hotter, but does not become hopeless', () => {
        const runs = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => chase(seed, 3, null, 150));
        expect(runs.filter((r) => r.end === 'lost').length, JSON.stringify(runs)).toBeGreaterThanOrEqual(5);
    }, 60000);
    it('ends in handcuffs for those who stand still', () => {
        for (const heat of [1, 2, 3]) for (const seed of [1, 2, 3]) {
            const r = chase(seed, heat, () => ({ mx: 0, my: 0 }), 25);
            expect(r.end, `heat ${heat}, seed ${seed}`).toBe('busted');
            expect(r.t).toBeGreaterThan(2);       // there is always a moment to step on it
        }
    }, 60000);
});

describe('the rule of the game: lights off in a dark block', () => {
    // A police car parked in the street, nose to the east, and you `dx` px along it
    function sees({ dx, dy = 0, lights, block = OPEN }) {
        const sim = createSim(tiny, { open: all(block), traffic: 0, people: 0, patrols: 0 }), n = tiny.graph.nodes[4 * 9 + 3];
        const cop = sim.spawn({ kind: 'patrol', x: n.x, y: n.y, a: 0, fixed: true });
        sim.setPlayer('wren', { x: n.x + dx, y: n.y + dy, a: 0, lights });
        step(sim, 6);
        expect(sim.hidden()).toBe(!lights && block !== LIT);
        return cop.sees;
    }
    it('they see you in the cone of their headlights', () => {
        expect(sees({ dx: 120, lights: false })).toBe(true);
        expect(sees({ dx: 180, lights: false })).toBe(true);
    });
    it('and nowhere else: not behind them, not beside them, not further off', () => {
        expect(sees({ dx: -60, lights: false })).toBe(false);
        expect(sees({ dx: -160, lights: false })).toBe(false);
        expect(sees({ dx: 50, dy: 34, lights: false })).toBe(false);
        expect(sees({ dx: 240, lights: false })).toBe(false);
    });
    it('with your lights on they see you from all sides', () => {
        for (const dx of [-160, -60, 120, 240]) expect(sees({ dx, lights: true }), `${dx}`).toBe(true);
        expect(sees({ dx: 340, lights: true })).toBe(false);
    });
    it('and where the street lamps are on, switching off does not help', () => {
        for (const dx of [-160, -60, 120, 240]) expect(sees({ dx, lights: false, block: LIT }), `${dx}`).toBe(true);
    });
    it('nobody sees through houses', () => {
        const n = tiny.graph.nodes[4 * 9 + 3], m = tiny.graph.nodes[5 * 9 + 4];
        expect(sees({ dx: m.x - n.x, dy: m.y - n.y, lights: true })).toBe(false);
    });
    // Whoever drives into whom: `mine` and `theirs` are the speeds the two noses meet with
    it('a patrol that bumps into somebody who waits starts no chase, driving into a patrol does', () => {
        const meet = (mine, theirs) => {
            const sim = createSim(tiny, { open: all(OPEN), traffic: 0, people: 0, patrols: 0 }), n = tiny.graph.nodes[4 * 9 + 3];
            sim.police.watch = false;
            sim.setPlayer('wren', { x: n.x, y: n.y, a: 0 });
            const cop = sim.spawn({ kind: 'patrol', x: n.x + 45, y: n.y, a: Math.PI, ai: { type: 'park' } });
            sim.player.vx = mine; cop.vx = -theirs;
            step(sim, 60, { mx: mine ? 1 : 0, my: 0 });
            expect(sim.player.lastHit).toBe(cop);
            return sim.police.state;
        };
        expect(meet(0, 200)).toBe('calm');
        expect(meet(60, 200)).toBe('calm');
        expect(meet(200, 0)).toBe('chase');
    });
    it('a train hurts and shoves but never wrecks the player', () => {
        const sim = createSim(tiny, { open: all(OPEN), traffic: 0, people: 0, patrols: 0 }), n = tiny.graph.nodes[4 * 9 + 3];
        sim.setPlayer('wren', { x: n.x + 200, y: n.y, a: Math.PI });
        for (const start of [0, 90, 180]) sim.spawn({ kind: start === 180 ? 'loco' : 'railcar', x: n.x, y: n.y, ai: { type: 'rail', route: [{ x: n.x - 200, y: n.y }, { x: n.x + 900, y: n.y }], start, speed: 150 } });
        let low = sim.player.health;
        for (let i = 0; i < 900; i++) { sim.step({ mx: -1, my: 0, boost: true }); low = Math.min(low, sim.player.health); }
        expect(low).toBeLessThan(sim.player.maxHealth * 0.95);
        expect(sim.player.dead).toBe(false);
    });
    it('sneaking past a patrol from behind raises no alarm, with lights on it does', () => {
        const run = (lights) => {
            const sim = createSim(tiny, { open: all(OPEN), traffic: 0, people: 0, patrols: 0 }), n = tiny.graph.nodes[4 * 9 + 3];
            sim.spawn({ kind: 'patrol', x: n.x, y: n.y, a: 0, fixed: true });
            sim.setPlayer('wren', { x: n.x - 110, y: n.y, a: 0, lights });
            step(sim, 240);
            return sim.police.state;
        };
        expect(run(false)).toBe('calm');
        expect(run(true)).toBe('chase');
    });
});

describe('the city lives', () => {
    it('with more going on where the lights are on', () => {
        const count = (state) => {
            const sim = createSim(city, { seed: 3, open: all(state), patrols: 0 }), drive = driver(sim, makeRng(5));
            sim.setPlayer('wren', { ...city.blocks[40].spots.road1 });
            let cars = 0, peds = 0, n = 0;
            for (let i = 0; i < 2400; i++) {
                sim.step(drive());
                if (i < 600 || i % 30) continue;
                const near = (q) => q !== sim.player && Math.abs(q.x - sim.player.x) < 330 && Math.abs(q.y - sim.player.y) < 185;
                cars += sim.cars.filter(near).length; peds += sim.peds.filter(near).length; n++;
            }
            return { cars: cars / n, peds: peds / n };
        };
        const lit = count(LIT), dark = count(OPEN);
        expect(lit.cars).toBeGreaterThan(5); expect(lit.cars).toBeLessThan(14);
        expect(lit.peds).toBeGreaterThan(7); expect(lit.peds).toBeLessThan(24);
        expect(dark.cars).toBeGreaterThan(0.5); expect(dark.cars).toBeLessThan(4);
        expect(dark.peds).toBeLessThan(6);
    }, 30000);
    it('and does not jam behind a parked player', () => {
        const sim = createSim(city, { seed: 2, open: all(LIT), patrols: 0 });
        sim.setPlayer('wren', { ...city.blocks[31].spots.road0 });
        const wait = new Map();
        let longest = 0;
        step(sim, 3600, () => {
            for (const c of sim.cars) if (c.own === 'traffic' && !c.dead) { const t = c.speed < 8 ? (wait.get(c.id) || 0) + 1 : 0; wait.set(c.id, t); longest = Math.max(longest, t); }
        });
        expect(longest / 60).toBeLessThan(20);
    }, 30000);
});

describe('robust', () => {
    const wild = (rng) => (i) => {
        if (i % 20 === 0) { const a = rng.int(0, 7) * Math.PI / 4; wild.now = { mx: Math.cos(a), my: Math.sin(a) }; }
        return { ...wild.now, boost: rng.chance(0.4), lights: i % 97 === 0, pulse: i % 211 === 0, brake: rng.chance(0.05) };
    };
    const state = (sim) => JSON.stringify([sim.cars.map((c) => [c.id, c.kind, c.x, c.y, c.a, c.vx, c.vy, c.health]), sim.peds.map((p) => [p.x, p.y]), sim.police.heat, sim.police.state, sim.police.lose]);

    it('the same seed and the same keys give the same drive', () => {
        const run = () => {
            const sim = createSim(city, { seed: 11, open: all(LIT) }), keys = wild(makeRng(4));
            sim.setPlayer('wren', { ...city.blocks[30].spots.road2 });
            step(sim, 600, keys);
            sim.setHeat(2);
            step(sim, 1800, keys);
            return state(sim);
        };
        expect(run()).toBe(run());
    }, 30000);
    it('two sims do not disturb each other', () => {
        const make = () => { const sim = createSim(city, { seed: 11, open: all(LIT) }); sim.setPlayer('wren', { ...city.blocks[30].spots.road2 }); return sim; };
        const alone = make(), a = make(), b = make();
        const east = { mx: 1, my: 0 }, south = { mx: 0, my: 1, boost: true };
        step(alone, 400, east);
        for (let i = 0; i < 400; i++) { a.step(east); b.step(south); }
        expect(state(a)).toBe(state(alone));
    }, 30000);
    it('never a number that is none', () => {
        for (const [kind, seed] of [['wren', 1], ['bus', 2], ['blackout', 3]]) {
            const rng = makeRng(seed), sim = createSim(city, { seed, open: all(OPEN) }), keys = wild(rng);
            sim.abilities.lights = sim.abilities.pulse = true;
            sim.setPlayer(kind, { ...city.blocks[rng.int(0, 80)].spots.road4 });
            for (let i = 0; i < 3600; i++) {
                if (i % 600 === 300) sim.setHeat(1 + (i / 600 | 0) % 3);
                if (i % 900 === 0) sim.setBlock(rng.int(0, 80), LIT);
                if (sim.over) sim.revive();
                sim.step(keys(i));
                sim.events.length = 0;
                if (i % 10) continue;
                for (const c of sim.cars) if (!Number.isFinite(c.x + c.y + c.z + c.vx + c.vy + c.a + c.w + c.speed + c.health + c.drift + c.boost)) throw new Error(`${c.kind} after ${i} steps with ${kind}`);
                for (const q of sim.peds) if (!Number.isFinite(q.x + q.y)) throw new Error(`somebody on foot after ${i} steps`);
            }
        }
    }, 60000);
    it('a busy lit city with a chase takes well under 1.5 ms a step', () => {
        const sim = createSim(city, { seed: 6, open: all(LIT) }), drive = driver(sim, makeRng(8));
        sim.setPlayer('wren', { ...city.blocks[40].spots.road3 });
        step(sim, 600, drive);
        sim.setHeat(3);
        const t = performance.now();
        for (let i = 0; i < 2400; i++) { if (sim.over) sim.revive(); sim.step(drive()); sim.events.length = 0; }
        expect((performance.now() - t) / 2400).toBeLessThan(1.5);     // 0.1-0.3 ms on a quiet machine
    }, 30000);
});

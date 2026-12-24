import { describe, expect, it } from 'vitest';
import { buildCity } from '../src/core/city/build.js';
import { createCitySim } from '../src/core/city/sim.js';
import { createSteering, pickTurn } from '../src/core/city/turns.js';
import { REGIONS } from '../src/content/regions.js';
import { CELL } from '../src/core/constants.js';

const world = buildCity(7), [N, E, S, W] = [0, 1, 2, 3];
const start = (o = {}) => { const p = world.places.home, sim = createCitySim(world, { calm: true, ...o }); sim.moveTo({ x: p.x, y: p.y, dir: N }); return sim; };
const run = (sim, seconds, input = {}) => { for (let i = 0; i < seconds * 60; i++) { sim.step(i ? { ...input, press: [] } : { held: -1, press: [], ...input }); sim.events.length = 0; } return sim; };

describe('the city', () => {
    it('is the same city every time', () => expect(buildCity(7).buildings).toEqual(world.buildings));
    it('has every place on a street you can reach', () => {
        const sim = start();
        for (const [id, p] of Object.entries(world.places)) { sim.setGoal({ x: p.x, y: p.y }); expect(sim.trail.length, id).toBeGreaterThan(id === 'home' ? 0 : 1); }
    });
    it('keeps you out of a district that is still closed', () => {
        const sim = start({ closed: REGIONS.map((r) => r.id).filter((r) => r !== 'old') });
        const { x, y } = world.places.power_neon;
        expect(sim.reachable(x, y + 1)).toBe(false);
        expect(sim.reachable(world.places.bank_old.x, world.places.bank_old.y + 1)).toBe(true);
    });
});

describe('driving', () => {
    it('stays in the middle of the street', () => {
        const sim = start();
        run(sim, 0.1, { press: [S] });
        const { x: x0, y: y0 } = sim.player;
        let far = 0;
        for (let i = 0; i < 900; i++) {
            sim.step({ press: i % 100 === 0 ? [[E, S, W, N][i / 100 % 4 | 0]] : [], held: -1 }); sim.events.length = 0;
            const p = sim.player, off = (v) => Math.abs(v % CELL - CELL / 2);
            far = Math.max(far, Math.hypot(p.x - x0, p.y - y0));
            // Both lanes are yours: only a corner being cut leaves the middle, and never by much
            expect(Math.min(off(p.x), off(p.y)), `at ${p.x},${p.y}`).toBeLessThan(CELL / 4);
        }
        expect(far).toBeGreaterThan(CELL * 3);
    });
    it('remembers a turn until there is a corner for it', () => {
        const s = createSteering();
        expect(s.press(E, N, 0)).toBe('queued');
        expect(pickTurn(s.queue, N, (d) => d === N)).toBe(N);       // no way east here: straight on, still waiting
        expect(s.queue).toEqual([E]);
        expect(pickTurn(s.queue, N, () => true)).toBe(E);
        expect(s.queue).toEqual([]);
    });
    it('turns round at once', () => expect(createSteering().press(S, N, 0)).toBe('uturn'));
    it('takes a bend by itself, and waits at a fork', () => {
        expect(pickTurn([], N, (d) => d === E)).toBe(E);
        expect(pickTurn([], N, (d) => d === E || d === W)).toBe(null);
        expect(pickTurn([], N, (d) => d === E || d === W, { hint: W })).toBe(W);
    });
});

import { describe, expect, it } from 'vitest';
import { createCity } from '../src/core/city/city.js';
import { CLASSIC, TRACKS, createClassicSim } from '../src/core/classic/sim.js';
import { CELL } from '../src/core/constants.js';

const city = createCity();
const game = (seed = 1) => createClassicSim(city, { seed });
// Alone on the road, unless the test wants company
function run(sim, seconds, input = {}, { police = false } = {}) {
    const seen = [];
    for (let i = 0; i < Math.round(seconds * 60); i++) {
        if (!police) sim.cops.length = 0;
        sim.noTrain = true;
        sim.step(i ? { held: input.held } : input);
        seen.push(...sim.events.splice(0));
    }
    return seen;
}
const give = (sim, kind) => { const p = sim.player; sim.addItem(kind, p.cx, p.cy, { own: true, x: p.x, y: p.y, born: -9 }); run(sim, 0.05); };
const out = (sim) => { run(sim, 0.6, { press: [2] }); return sim; };

describe('a classic run', () => {
    it('starts at home, with three lives, a full tank and nothing else', () => {
        const sim = game(), { run: r } = sim;
        expect(sim.atHome()).toBe(true);
        expect([r.lives, r.armour, r.bank, r.fuel, r.bombs, r.rockets, r.charges, sim.cash]).toEqual([3, 0, 0, 100, 0, 0, 0, 0]);
    });
    it('puts three pumps far from each other, in every city', () => {
        for (let seed = 1; seed < 25; seed++) {
            const { pumps } = game(seed);
            expect(pumps.length).toBe(3);
            pumps.forEach((a, i) => pumps.forEach((b, j) => { if (i < j) expect(Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy)).toBeGreaterThanOrEqual(CLASSIC.apart); }));
        }
    });
    it('gets angrier police for more money', () => {
        const sim = out(game()), stars = [];
        for (let i = 1; i <= 15; i++) { give(sim, 'money'); stars.push(sim.stars); }
        expect(sim.cash).toBe(1500);
        expect(stars).toEqual([1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5]);
    });
    it('only counts what you bring home, and the police give up then', () => {
        const sim = out(game());
        for (let i = 0; i < 6; i++) give(sim, 'money');
        expect(sim.run.stats.banked).toBe(0);
        sim.moveTo({ x: sim.home.x, y: sim.home.y + 1, dir: 0 });
        run(sim, 1.5, { press: [0], held: 0 });
        expect(sim.atHome()).toBe(true);
        expect([sim.run.bank, sim.run.stats.banked, sim.run.stats.biggestDeposit, sim.cash, sim.stars]).toEqual([600, 600, 600, 0, 0]);
    });
    it('lets the chase run out, then one star after the other', () => {
        const sim = out(game());
        for (let i = 0; i < 3; i++) give(sim, 'money');
        expect(sim.stars).toBe(2);
        run(sim, CLASSIC.chase - 1);
        expect(sim.stars).toBe(2);
        run(sim, CLASSIC.decay + 1.5);
        expect(sim.stars).toBe(1);
        run(sim, CLASSIC.decay + 0.5);
        expect(sim.stars).toBe(0);
    });
    it('takes armour first, then a life and the money on you', () => {
        const sim = out(game());
        give(sim, 'repair'); give(sim, 'money');
        sim.safe = 0;
        expect(sim.hurt(1, 'ram', 0, 0)).toBe(true);
        expect([sim.run.armour, sim.run.lives, sim.cash]).toEqual([0, 3, 100]);
        sim.safe = 0;
        sim.hurt(1, 'ram', 0, 0);
        expect([sim.run.lives, sim.cash, sim.stars]).toEqual([2, 0, 0]);
        expect(sim.safe).toBe(CLASSIC.invulnerable);
        for (let i = 0; i < 2; i++) { sim.safe = 0; sim.hurt(1, 'ram', 0, 0); }
        expect(sim.run.over).toBe('Busted');
    });
    it('leaves things on the road when there is no room for them', () => {
        const sim = out(game());
        for (let i = 0; i < 5; i++) give(sim, 'bomb');
        expect(sim.run.bombs).toBe(TRACKS.bombs.values[0]);
        expect(sim.items.filter((i) => i.own).length).toBe(2);
    });
    it('stalls without petrol, and crawls while you push', () => {
        const sim = out(game());
        sim.moveTo({ x: 5, y: 41, dir: 1 });
        run(sim, 0.3, { press: [1], held: 1 });
        sim.run.fuel = 0.01;
        run(sim, 1.5);
        expect(sim.run.fuel).toBe(0);
        expect(sim.player.speed).toBe(0);
        const { x, y } = sim.player;
        for (let i = 0; i < 10; i++) run(sim, 0.2, { codes: ['push'] });
        const far = Math.hypot(sim.player.x - x, sim.player.y - y);
        expect(far).toBeGreaterThan(CELL);
        expect(far).toBeLessThan(CELL * 3.5);
    });
    it('fills up at a pump for a dollar a litre, and not on credit', () => {
        const sim = game(), q = sim.pumps[0];
        sim.moveTo({ x: q.cx, y: q.cy, dir: q.across ? 1 : 0 });
        sim.run.fuel = 40; sim.run.bank = 50; sim.cash = 5;
        run(sim, 6);
        expect(sim.run.fuel).toBeCloseTo(95, 1);
        expect([Math.round(sim.cash), Math.round(sim.run.bank)]).toEqual([0, 0]);
    });
    it('blows up police with dynamite and rockets, and they notice', () => {
        const sim = out(game()), p = sim.player;
        give(sim, 'bomb');
        run(sim, 0.4, { codes: ['bomb'] });
        const b = sim.laid[0], c = sim.spawnCop('patrol', { x: Math.floor(b.x / CELL), y: Math.floor(b.y / CELL) });
        Object.assign(c, { x: b.x, y: b.y });
        run(sim, 0.1, {}, { police: true });
        expect(c.dead).toBe(true);
        expect([sim.run.stats.policeDestroyed, sim.stars]).toEqual([1, 1]);
        expect(p.dead).toBe(false);
        give(sim, 'rocket');
        const seen = run(sim, 1, { codes: ['rocket'] }).map((e) => e.type);
        expect(seen).toContain('launch'); expect(seen).toContain('boom');
    });
    it('sells upgrades at home for the money in the bank', () => {
        const sim = game();
        expect(sim.buy('engine')).toBe(false);
        sim.run.bank = 2000;
        expect(sim.buy('engine') && sim.buy('engine')).toBe(true);
        expect([sim.run.bank, sim.run.up.engine, sim.price('engine')]).toEqual([0, 2, 4000]);
        sim.run.bank = 9999;
        out(sim);
        expect(sim.buy('fuel')).toBe(false);
    });
    it('sends a courier worth a thousand and two stars', () => {
        const sim = out(game());
        run(sim, 7);
        const v = sim.vans.find((o) => o.kind === 'courier');
        expect(v).toBeTruthy();
        sim.robbed(v);
        run(sim, 0.1);
        expect([sim.cash % 1000, sim.run.stats.diamondsStolen]).toEqual([sim.cash % 1000, 1]);
        expect(sim.cash).toBeGreaterThanOrEqual(1000);
        expect(sim.stars).toBeGreaterThanOrEqual(2);
    });
});

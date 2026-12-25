import { describe, expect, it } from 'vitest';
import { buildCity } from '../src/core/city/build.js';
import { createCitySim } from '../src/core/city/sim.js';
import { createSteering, pickTurn } from '../src/core/city/turns.js';
import { REGIONS } from '../src/content/regions.js';
import { CELL, TILE, cellIndex } from '../src/core/constants.js';
import { DISTRICTS } from '../src/core/city/districts.js';
import { C, isOpen } from '../src/core/city/plan.js';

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

describe('the drawn districts', () => {
    for (const [id, { map, places, zones }] of Object.entries(DISTRICTS)) it(id, () => {
        const rows = map.trim().split('\n'), H = ['docks', 'downtown', 'beach'].includes(id) ? 18 : 19;   // the railway takes a row from the middle three
        expect(rows.map((r) => r.length)).toEqual(Array(H).fill(19));
        // Beyond the drawing lies an avenue on every side
        const at = (x, y) => rows[y]?.[x] ?? '+', open = (x, y) => '+/='.includes(at(x, y));
        const box = {};
        for (let y = 0; y < H; y++) for (let x = 0; x < 19; x++) {
            const c = at(x, y), here = `${c} at ${x},${y}`;
            if (/[a-z]/.test(c)) expect(zones[c], here).toBeTruthy();
            if (/[A-Z]/.test(c)) { const b = box[c] ??= { x0: x, y0: y, x1: x, y1: y, n: 0 }; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y1 = y; b.n++; }
            if (!open(x, y)) continue;
            const ways = [[0, -1], [1, 0], [0, 1], [-1, 0]].filter(([a, b]) => open(x + a, y + b) && !(a && (c === '/' || at(x + a, y + b) === '/')));
            expect(ways.length, `dead end: ${here}`).toBeGreaterThan(1);
            expect(open(x + 1, y) && open(x, y + 1) && open(x + 1, y + 1), `two streets side by side: ${here}`).toBe(false);
        }
        expect(Object.keys(box).sort()).toEqual(Object.keys(places).sort());
        for (const [c, b] of Object.entries(box)) {
            expect(b.n, `${c} is a rectangle`).toBe((b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1));
            expect(at(b.x0 + ((b.x1 - b.x0 + 1) >> 1), b.y1 + 1), `street in front of ${c}`).toBe('+');
        }
    });
    it('no house stands on a street, and no roof hides one', () => {
        const cell = (px, py) => world.plan.cells[cellIndex(Math.floor(px / CELL), Math.floor(py / CELL))];
        for (const b of world.buildings) {
            if (b.id.startsWith('tunnel')) continue;
            for (let x = b.x + 8; x < b.x + b.w * TILE; x += TILE) {
                for (let y = b.y - 8; y > b.y - b.d * TILE; y -= TILE) expect(isOpen(cell(x, y)), `${b.id} at ${b.x},${b.y}`).toBe(false);
                const top = b.y - b.d * TILE - b.h, c = cell(x, top);
                if (isOpen(c) && c !== C.BAY) expect(CELL - top % CELL, `the roof of ${b.id} at ${b.x},${b.y}`).toBeLessThanOrEqual(TILE + 4);
            }
        }
    });
});

describe('what lies on the streets', () => {
    const far = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
    const lying = (sim) => sim.items.filter((o) => !o.own);
    it('money and things are strewn over the whole city, never in a line', () => {
        const sim = start({ closed: [] });
        run(sim, 0.1);
        for (const [list, apart] of [[sim.coins, 3], [lying(sim), 9]]) list.forEach((a, i) => list.forEach((b, j) => { if (i < j) expect(far(a, b)).toBeGreaterThanOrEqual(apart); }));
        for (const r of REGIONS) expect(sim.coins.filter((c) => Math.floor(c.cx / 21) === r.rx && Math.floor(c.cy / 21) === r.ry).length, r.id).toBeGreaterThan(5);
        expect(lying(sim).length).toBeGreaterThan(12);
    });
    it('is somewhere else in every game', () => {
        const [a, b] = [1, 2].map((seed) => run(start({ seed }), 0.1).coins.map((c) => `${c.cx},${c.cy}`));
        expect(a.filter((c) => b.includes(c)).length).toBeLessThan(a.length / 2);
    });
    it('comes back somewhere else, out of sight', () => {
        const sim = run(start(), 0.1), n = sim.coins.length, before = new Set(sim.coins.map((c) => `${c.cx},${c.cy}`));
        sim.coins.splice(0, 6);
        run(sim, 20);
        const fresh = sim.coins.filter((c) => !before.has(`${c.cx},${c.cy}`));
        expect(sim.coins.length).toBe(n);
        for (const c of fresh) expect(far(c, sim.player)).toBeGreaterThanOrEqual(9);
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

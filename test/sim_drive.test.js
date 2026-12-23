import { describe, expect, it } from 'vitest';
import { createSim, SPECS } from '../src/core/sim/index.js';
import { buildWorld } from '../src/core/world/index.js';
import { G, S } from '../src/core/world/types.js';
import { makeRng } from '../src/core/rng.js';
import { tinyWorld } from './helpers/tinyWorld.js';

const city = buildWorld(7), tiny = tinyWorld();
const EMPTY = { open: true, traffic: 0, people: 0, patrols: 0 };
const node = (i, j) => tiny.graph.nodes[j * 9 + i];
// The small town with a few more things standing about: [kind, x, y]
const withProps = (...list) => ({ ...tiny, props: [...tiny.props, ...list.map(([kind, x, y], i) => ({ id: tiny.props.length + i, kind, x, y, block: blockOf(x >> 10, y >> 10), v: 0, broken: false }))] });
const go = (a) => ({ mx: Math.cos(a), my: Math.sin(a) });
const DIR = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => go(k * Math.PI / 4));
const blockOf = (bx, by) => by * 9 + bx;
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ON_RAILS = ['loco', 'railcar', 'metro', 'tugboat', 'ferry', 'drone', 'heli'];

function step(sim, n, input, each) {
    for (let i = 0; i < n; i++) { sim.step(typeof input === 'function' ? input(i) : input); if (each) each(i); }
}

describe('a corner', () => {
    // One key press at full speed, `early` px before the middle of the crossing
    function corner(car, i, early, boost = false) {
        const n = node(i, 4), sim = createSim(tiny, EMPTY);
        sim.setPlayer(car, { x: n.x - 330, y: n.y, a: 0 });
        const p = sim.player;
        p.vx = p.spec.speed;
        let pressed = false, crash = 0, slowest = 999;
        step(sim, 150, () => { pressed ||= p.x > n.x - early; return { ...(pressed ? DIR[2] : DIR[0]), boost }; }, () => {
            for (const e of sim.events) if (e.type === 'crash' && e.a === p && e.prop === undefined) crash = Math.max(crash, e.power);
            sim.events.length = 0;
            if (pressed && p.y < n.y + 60) slowest = Math.min(slowest, p.speed);
        });
        return { ok: crash === 0 && Math.abs(p.x - n.x) < 45 && p.y > n.y + 150 && Math.abs(angle(p.a - Math.PI / 2)) < 0.12, slowest, top: p.spec.speed };
    }

    it('fits into a 64 px street whenever you press', () => {
        for (const early of [130, 114, 98, 82, 66, 50, 34]) expect(corner('wren', 1, early).ok, `${early} px before`).toBe(true);
    });
    it('fits into a 96 px road, also late', () => {
        for (const early of [130, 98, 66, 34, 2]) expect(corner('wren', 3, early).ok, `${early} px before`).toBe(true);
    });
    it('keeps its speed when pressed in good time', () => {
        for (const early of [114, 98]) { const c = corner('wren', 1, early); expect(c.slowest).toBeGreaterThan(c.top * 0.9); }
    });
    it('fits with the boost on and with the big ones', () => {
        expect(corner('wren', 1, 98, true).ok).toBe(true);
        for (const car of ['bus', 'plough', 'bigrig', 'limo', 'blackout']) expect(corner(car, 3, 90).ok, car).toBe(true);
    });
});

describe('the feel', () => {
    const start = (car = 'wren', opts = {}) => {
        const sim = createSim(tiny, { ...EMPTY, ...opts }), n = node(0, 4);
        sim.setPlayer(car, { x: n.x + 60, y: n.y, a: 0 });
        return sim;
    };
    it('is quick off the mark and stops where you mean it to', () => {
        const sim = start(), p = sim.player;
        step(sim, 60, DIR[0]);
        expect(p.speed).toBeGreaterThan(p.spec.speed * 0.88);
        step(sim, 40, DIR[0]);
        const x = p.x;
        step(sim, 45, DIR[4], () => {});
        expect(p.x - x).toBeLessThan(110);
    });
    it('turns round in half a second', () => {
        const sim = start(), p = sim.player;
        step(sim, 90, DIR[0]);
        let t = 0;
        while (Math.abs(angle(p.a - Math.PI)) > 0.35 && t < 90) { sim.step(DIR[4]); t++; }
        expect(t).toBeLessThan(36);
    });
    it('does not wobble when a diagonal is held', () => {
        const sim = createSim(city, EMPTY), spot = city.blocks[blockOf(1, 2)].spots.plaza;
        sim.setPlayer('wren', { x: spot.x, y: spot.y, a: Math.PI / 4 });
        let flips = 0, last = 0;
        step(sim, 40, DIR[1], () => { const w = Math.sign(Math.round(sim.player.w * 20)); if (w && last && w !== last) flips++; if (w) last = w; });
        expect(flips).toBeLessThanOrEqual(1);
    });
    it('keeps most of the speed along a wall, also without the helping hand', () => {
        for (const assist of [true, false]) {
            const sim = createSim(tiny, { ...EMPTY, assist }), n = node(3, 4), a = 25 * Math.PI / 180;
            sim.setPlayer('wren', { x: n.x + 90, y: n.y, a });
            const p = sim.player;
            p.vx = Math.cos(a) * 250; p.vy = Math.sin(a) * 250;
            let hit = -1, after = 0;
            step(sim, 60, go(a), (i) => { if (hit < 0 && sim.events.some((e) => e.type === 'crash')) hit = i; if (hit >= 0 && i === hit + 3) after = p.speed; });
            if (!assist) expect(hit).toBeGreaterThan(0);
            if (hit >= 0) expect(after).toBeGreaterThan(250 * 0.8);
        }
    });
    it('goes through bins and cones as if they were not there', () => {
        const n = node(0, 4), w = withProps(['cone', n.x + 300, n.y], ['bin', n.x + 330, n.y], ['crate', n.x + 360, n.y]);
        const sim = createSim(w, EMPTY);
        sim.setPlayer('wren', { x: n.x + 60, y: n.y, a: 0 });
        const p = sim.player;
        let smashed = 0, slowest = 999;
        step(sim, 110, DIR[0], () => { smashed += sim.events.filter((e) => e.type === 'smash').length; sim.events.length = 0; if (p.x > n.x + 290 && p.x < n.x + 420) slowest = Math.min(slowest, p.speed); });
        expect(smashed).toBe(3);
        expect(slowest).toBeGreaterThan(p.spec.speed * 0.8);
    });
    it('is fun on ice: wide, but it comes round', () => {
        const sim = createSim(city, EMPTY), b = city.blocks[blockOf(1, 2)];
        sim.setPlayer('wren', { x: b.cx - 60, y: b.cy, a: 0 });
        const p = sim.player;
        p.vx = 230;
        expect(city.ground[(p.y >> 4) * 576 + (p.x >> 4)]).toBe(G.ICE);
        step(sim, 60, DIR[2]);
        expect(p.y).toBeGreaterThan(b.cy + 60);
        expect(Math.abs(angle(Math.atan2(p.vy, p.vx) - Math.PI / 2))).toBeLessThan(0.6);
    });
});

describe('every vehicle', () => {
    it('drives, turns and stays in one piece', () => {
        const b = city.blocks[blockOf(1, 8)], road = b.spots.road0;
        for (const [kind, spec] of Object.entries(SPECS)) {
            if (!spec.speed || ON_RAILS.includes(kind)) continue;
            const sim = createSim(city, EMPTY), p = () => sim.player, n = sim.nav.nearest(road.x, road.y);
            const a = Math.atan2(sim.nav.uy[n.edge], sim.nav.ux[n.edge]);
            sim.setPlayer(kind, { x: road.x, y: road.y, a });
            let top = 0;
            step(sim, 420, (i) => DIR[Math.floor(i / 70) * 3 % 8], () => { top = Math.max(top, p().speed); if (sim.over) sim.revive(); });
            for (const k of ['x', 'y', 'vx', 'vy', 'a', 'z']) expect(Number.isFinite(p()[k]), `${kind}.${k}`).toBe(true);
            expect(top, kind).toBeGreaterThan(spec.speed * 0.7);
            expect(sim.solidAt(p().x, p().y), kind).toBe(S.NONE);
        }
    });
    it('that runs on rails or flies can be spawned', () => {
        const sim = createSim(city, EMPTY);
        for (const kind of ON_RAILS) sim.spawn({ kind, x: 4600, y: 4300, a: 0 });
        step(sim, 60, DIR[0]);
        for (const c of sim.cars) expect(Number.isFinite(c.x + c.y + c.a), c.kind).toBe(true);
    });
});

describe('nobody gets stuck', () => {
    // Thrown at things from everywhere: afterwards there must be a way out that works at once
    function trials(kind, count, seed) {
        const sim = createSim(city, { ...EMPTY, seed }), rng = makeRng(seed), p = () => sim.player, stuck = [];
        for (let n = 0; n < count;) {
            const x = rng.range(60, 9150), y = rng.range(60, 9150);
            sim.setPlayer(kind, { x: 4600, y: 4600 });
            if (!sim.nav.free(x, y, p().rad + 2)) continue;
            n++;
            sim.setPlayer(kind, { x, y, a: rng.range(0, 6.28) });
            const v = rng.range(0, 330);
            p().vx = Math.cos(p().a) * v; p().vy = Math.sin(p().a) * v;
            let k = rng.int(0, 7);
            step(sim, 90, (i) => { if (i % 30 === 29) k = rng.int(0, 7); return DIR[k]; }, () => { if (sim.over) sim.revive(); });
            // Then what a person does: hold the key toward the most open side, and if that does not work the next one
            const sx = p().x, sy = p().y, room = (q) => sim.nav.ray(sx, sy, DIR[q].mx, DIR[q].my, 200);
            const keys = [0, 1, 2, 3, 4, 5, 6, 7].sort((q, w) => room(w) - room(q));
            let far = 0;
            for (let q = 0; q < 3 && far < 60; q++) step(sim, 90, DIR[keys[q]], () => { far = Math.max(far, Math.hypot(p().x - sx, p().y - sy)); });
            if (far < 60) stuck.push(`${kind} at ${Math.round(sx)},${Math.round(sy)}`);
            sim.events.length = 0;
        }
        return stuck;
    }
    it('in 500 random places', () => {
        expect([...trials('wren', 200, 4), ...trials('bus', 100, 5), ...trials('limo', 100, 6), ...trials('monster', 100, 7)]).toEqual([]);
    }, 60000);
    it('between trees and a wall', () => {
        // Trees a little less than a bus away from the houses, at every distance and angle
        const n = node(1, 4), held = [];
        for (let gap = 14; gap <= 30; gap += 4) for (let k = 0; k < 8; k++) {
            const y = n.y + 72 + gap, x = n.x + 120, w = withProps(['tree_old', x, y], ['tree_old', x + 34, y - 8]);
            const sim = createSim(w, EMPTY);
            sim.setPlayer('bus', { x: x - 6 * k + 10, y: y + 16, a: k * 0.4 - 1.2 });
            const p = sim.player;
            step(sim, 90, (i) => DIR[(k + (i / 30 | 0)) % 8]);
            const sx = p.x, sy = p.y;
            let far = 0;
            for (const q of [4, 0, 6, 5, 7]) if (far < 60) step(sim, 90, DIR[q], () => { far = Math.max(far, Math.hypot(p.x - sx, p.y - sy)); });
            if (far < 60) held.push(`${gap} px, start ${k}`);
        }
        expect(held).toEqual([]);
    });
});

describe('ramps', () => {
    it('bring everybody down on dry land in one piece', () => {
        const bad = [];
        for (const kind of ['wren', 'bus', 'kei']) {
            const sim = createSim(city, EMPTY);
            for (const r of city.ramps) for (const boost of [false, true]) {
                const c = Math.cos(r.a), s = Math.sin(r.a), id = `${kind} ramp ${r.id}${boost ? ' boosted' : ''}`;
                sim.setPlayer(kind, { x: r.x - c * 110, y: r.y - s * 110, a: r.a });
                const p = sim.player, v = p.spec.speed * (boost ? 1.4 : 0.8);
                p.vx = c * v; p.vy = s * v;
                let landed = false, splash = false;
                for (let i = 0; i < 200 && !landed; i++) { sim.step({ mx: c, my: s, boost }); for (const e of sim.events) { landed ||= e.type === 'land'; splash ||= e.type === 'splash'; } sim.events.length = 0; }
                const along = (p.x - r.x) * c + (p.y - r.y) * s;
                if (!landed || splash || along < 50 || sim.solidAt(p.x, p.y) || sim.over) bad.push(`${id}: ${landed ? '' : 'never landed '}${splash ? 'in the water ' : ''}${Math.round(along)} px`);
                if (sim.over) sim.revive();
            }
        }
        expect(bad).toEqual([]);
    }, 30000);
});

describe('gates', () => {
    it('that are shut hold anything', () => {
        const out = [];
        for (const g of city.gates) for (const from of [g.a, g.b]) {
            const sim = createSim(city, { ...EMPTY, open: [from] }), b = city.blocks[from];
            const side = g.vertical ? Math.sign(b.cx - g.x) : Math.sign(b.cy - g.y);
            const x = g.x + (g.vertical ? side * 90 : 0), y = g.y + (g.vertical ? 0 : side * 90), a = Math.atan2(g.y - y, g.x - x);
            expect(sim.gateOpen(g.id)).toBe(false);
            sim.setPlayer('monster', { x, y, a });
            const p = sim.player;
            p.vx = Math.cos(a) * 340; p.vy = Math.sin(a) * 340;
            step(sim, 60, (i) => ({ ...go(a + (i > 25 ? 0.5 : 0)), boost: true }));
            if (p.x < b.x || p.y < b.y || p.x >= b.x + 1024 || p.y >= b.y + 1024) out.push(`gate ${g.id} from ${b.bx},${b.by}`);
        }
        expect(out).toEqual([]);
    }, 60000);
    it('open when both sides are', () => {
        const g = city.gates.find((q) => q.a === blockOf(1, 8) || q.b === blockOf(1, 8));
        const sim = createSim(city, { ...EMPTY, open: [g.a, g.b] });
        expect(sim.gateOpen(g.id)).toBe(true);
        expect(sim.solidAt(g.x, g.y)).toBe(S.NONE);
    });
});

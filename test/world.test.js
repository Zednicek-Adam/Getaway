import { describe, expect, it } from 'vitest';
import { BLOCK, GRID, WORLD, WORLD_TILES as WT, blockIndex } from '../src/core/constants.js';
import { buildWorld, groundAt, heightAt, lineOfSight, nearestNode, nearestRoadPoint, solidAt, spot, G, S, SPOTS } from '../src/core/world/index.js';
import BUILDINGS from '../src/content/buildings.json';
import PROPS from '../src/content/props.json';

const CW = WT * 2;
const world = buildWorld(7);
const { nodes, edges } = world.graph;
const where = (b) => `${b.bx},${b.by}`;

// Exact distance from a point to the nearest solid cell, looking r px far
function clearance(x, y, r) {
    let best = r;
    for (let cy = Math.floor((y - r) / 8); cy <= Math.floor((y + r) / 8); cy++) for (let cx = Math.floor((x - r) / 8); cx <= Math.floor((x + r) / 8); cx++) {
        if (cx < 0 || cy < 0 || cx >= CW || cy >= CW || !world.solid[cy * CW + cx]) continue;
        best = Math.min(best, Math.hypot(Math.max(cx * 8 - x, 0, x - cx * 8 - 8), Math.max(cy * 8 - y, 0, y - cy * 8 - 8)));
    }
    return best;
}

// Everything a point 8 px wide can get to: stricter than any car
function flood(solid, starts) {
    const seen = new Uint8Array(CW * CW), queue = [];
    for (const [x, y] of starts) { const i = (y >> 3) * CW + (x >> 3); if (!seen[i] && !solid[i]) { seen[i] = 1; queue.push(i); } }
    while (queue.length) {
        const i = queue.pop(), x = i % CW;
        for (const j of [x > 0 ? i - 1 : i, x < CW - 1 ? i + 1 : i, i - CW, i + CW]) if (j >= 0 && j < seen.length && !seen[j] && !solid[j]) { seen[j] = 1; queue.push(j); }
    }
    return seen;
}

describe('the city', () => {
    it('is the same every time', () => {
        const again = buildWorld(7);
        for (const k of ['ground', 'mark', 'solid', 'height']) expect(Buffer.compare(Buffer.from(world[k]), Buffer.from(again[k])), k).toBe(0);
        for (const k of ['blocks', 'buildings', 'props', 'lamps', 'gates', 'graph', 'ramps', 'landmarks', 'rails', 'waterways']) expect(JSON.stringify(world[k]) === JSON.stringify(again[k]), k).toBe(true);
    });

    it('builds quickly', () => {
        const t = performance.now();
        buildWorld(7);
        expect(performance.now() - t).toBeLessThan(3000); // about 0.5 s on a quiet machine
    });

    it('has 81 blocks with their own names, 46 of them story', () => {
        expect(world.blocks).toHaveLength(81);
        expect(new Set(world.blocks.map((b) => b.name)).size).toBe(81);
        expect(world.blocks.filter((b) => b.role === 'story')).toHaveLength(46);
        world.blocks.forEach((b, i) => { expect(b.i).toBe(i); expect(b.x).toBe(b.bx * BLOCK); expect(b.neighbours.length).toBeGreaterThanOrEqual(2); });
    });

    it('keeps every wish of the plan', () => expect(world.missing).toEqual([]));
});

describe('places', () => {
    const reach = flood(world.solid, nodes.map((n) => [n.x + 0.5, n.y + 0.5]));
    it('every block has every spot, open, roomy and reachable', () => {
        const bad = [];
        for (const b of world.blocks) for (const name of SPOTS) {
            const p = b.spots[name];
            if (!p) { bad.push(`${where(b)} ${name} missing`); continue; }
            if (p.x < b.x || p.y < b.y || p.x >= b.x + BLOCK || p.y >= b.y + BLOCK || !Number.isFinite(p.a)) bad.push(`${where(b)} ${name} outside`);
            if (clearance(p.x, p.y, 40) < 40) bad.push(`${where(b)} ${name} ${clearance(p.x, p.y, 40).toFixed(0)} px`);
            if (!reach[(p.y >> 3) * CW + (p.x >> 3)]) bad.push(`${where(b)} ${name} cut off`);
        }
        expect(bad).toEqual([]);
    });

    it('nothing heavy stands on a spot', () => {
        const bad = [];
        for (const p of world.props) {
            const def = PROPS[p.kind];
            if (!['hard', 'lamp'].includes(def.kind)) continue;
            for (const name of SPOTS) { const s = world.blocks[p.block].spots[name]; if (Math.hypot(s.x - p.x, s.y - p.y) < def.r + 34) bad.push(`${p.kind} on ${name} in ${where(world.blocks[p.block])}`); }
        }
        expect(bad).toEqual([]);
    });

    it('every job has one breaker beside it', () => {
        for (const b of world.blocks) {
            const list = world.props.filter((p) => p.kind === 'breaker' && p.block === b.i);
            expect(list, where(b)).toHaveLength(1);
            const d = Math.hypot(list[0].x - b.spots.job.x, list[0].y - b.spots.job.y);
            expect(d, where(b)).toBeGreaterThan(40);
            expect(d, where(b)).toBeLessThan(110);
        }
    });

    it('has every landmark once, with a road point in front of it', () => {
        for (const [id, def] of Object.entries(BUILDINGS)) {
            if (!def.tags.includes('landmark')) continue;
            expect(world.buildings.filter((b) => b.id === id), id).toHaveLength(1);
            const l = world.landmarks[id];
            expect(world.buildings[l.building].id).toBe(id);
            expect(solidAt(world, l.x, l.y), id).toBe(S.NONE);
        }
        expect(world.landmarks.garage.block).toBe(blockIndex(1, 8));
        expect(world.landmarks.voss_tower.block).toBe(blockIndex(4, 4));
        expect(world.landmarks.old_cinema.block).toBe(blockIndex(0, 6));
        expect(world.landmarks.old_belltower.block).toBe(blockIndex(2, 8));
        expect(world.landmarks.garden_substation.block).toBe(blockIndex(4, 6));
    });
});

describe('sealing', () => {
    it('with its gates shut nothing gets out of a block', () => {
        const leaks = [];
        for (const b of world.blocks) {
            const seen = flood(world.solid, [...Object.values(b.spots).map((p) => [p.x, p.y]), ...b.nodes.map((n) => [Math.min(Math.max(nodes[n].x, b.x + 24), b.x + BLOCK - 24), Math.min(Math.max(nodes[n].y, b.y + 24), b.y + BLOCK - 24)])]);
            for (let i = 0; i < seen.length; i++) if (seen[i]) {
                const x = (i % CW) * 8, y = Math.floor(i / CW) * 8;
                if (x < b.x || y < b.y || x >= b.x + BLOCK || y >= b.y + BLOCK) { leaks.push(`${where(b)} at ${x},${y}`); break; }
            }
        }
        expect(leaks).toEqual([]);
    }, 60000);

    it('with all gates open the whole city is one place', () => {
        const open = world.solid.slice();
        for (const g of world.gates) for (const c of g.cells) { expect(open[c]).toBe(S.GATE); open[c] = 0; }
        const p = spot(world, 1, 8, 'job'), seen = flood(open, [[p.x, p.y]]);
        for (const b of world.blocks) for (const n of SPOTS) expect(seen[(b.spots[n].y >> 3) * CW + (b.spots[n].x >> 3)], `${where(b)} ${n}`).toBe(1);
    });

    it('every pair of neighbours shares one or two gates', () => {
        for (const b of world.blocks) for (const n of b.neighbours) {
            const between = world.gates.filter((g) => (g.a === b.i && g.b === n) || (g.b === b.i && g.a === n));
            expect(between.length, `${where(b)} - ${where(world.blocks[n])}`).toBeGreaterThanOrEqual(1);
            expect(between.length).toBeLessThanOrEqual(2);
        }
    });
});

describe('roads', () => {
    const joined = (list) => {
        const near = new Map();
        for (const e of list) for (const [p, q] of [[e.a, e.b], [e.b, e.a]]) near.set(p, [...(near.get(p) || []), q]);
        const start = near.keys().next().value, seen = new Set([start]), todo = [start];
        while (todo.length) for (const q of near.get(todo.pop())) if (!seen.has(q)) { seen.add(q); todo.push(q); }
        return seen.size === near.size;
    };
    it('hang together, in the city and inside every block', () => {
        expect(joined(edges)).toBe(true);
        for (const b of world.blocks) expect(joined(edges.filter((e) => e.block === b.i)), where(b)).toBe(true);
    });

    it('main roads form one network', () => expect(joined(edges.filter((e) => e.main || (e.open && [blockIndex(1, 2)].includes(e.block))))).toBe(true));

    it('can be driven from end to end', () => {
        const open = world.solid.slice(), bad = [];
        for (const g of world.gates) for (const c of g.cells) open[c] = 0;
        for (const e of edges) {
            const a = nodes[e.a], b = nodes[e.b], n = Math.ceil(e.len / 8);
            expect(a.edges).toContain(e.id);
            for (let k = 0; k <= n; k++) for (const side of [-1, 0, 1]) {
                const o = side * (e.width / 2 - 10), x = a.x + (b.x - a.x) * k / n - (b.y - a.y) / e.len * o, y = a.y + (b.y - a.y) * k / n + (b.x - a.x) / e.len * o;
                if (x < 0 || y < 0 || x >= WORLD || y >= WORLD) continue;
                if (open[(y >> 3) * CW + (x >> 3)]) { bad.push(`${where(world.blocks[e.block])} edge ${e.id} at ${((x % BLOCK) / 16).toFixed(1)},${((y % BLOCK) / 16).toFixed(1)}`); k = n; break; }
            }
        }
        expect(bad).toEqual([]);
    });

    it('has nothing hard on the asphalt', () => {
        const bad = [];
        for (const p of world.props) {
            if (!['hard', 'lamp'].includes(PROPS[p.kind].kind)) continue;
            const q = nearestRoadPoint(world, p.x, p.y), e = q && edges[q.edge];
            if (e && !e.open && Math.hypot(q.x - p.x, q.y - p.y) < e.width / 2 - 2) bad.push(`${p.kind} in ${where(world.blocks[p.block])} at ${((p.x % BLOCK) / 16).toFixed(1)},${((p.y % BLOCK) / 16).toFixed(1)}`);
        }
        expect(bad).toEqual([]);
    });

    it('has no stubs', () => {
        for (const n of nodes) if (n.edges.length === 1) expect(edges[n.edges[0]].len, `${where(world.blocks[n.block])} ${n.x},${n.y}`).toBeGreaterThan(60);
    });
});

describe('buildings and lamps', () => {
    it('never overlap, and never stand on a road', () => {
        const taken = new Map(), bad = [];
        world.buildings.forEach((b, n) => {
            const def = BUILDINGS[b.id];
            expect([b.w, b.d, b.h]).toEqual([def.w * 16, def.d * 16, def.h]);
            for (let y = b.y - b.d; y < b.y; y += 16) for (let x = b.x; x < b.x + b.w; x += 16) {
                const k = y * WORLD + x;
                if (taken.has(k)) bad.push(`${b.id} on ${world.buildings[taken.get(k)].id}`);
                taken.set(k, n);
                if ([G.ROAD, G.STREET, G.BRIDGE, G.WATER].includes(groundAt(world, x, y)) && groundAt(world, x, y) !== G.STREET) bad.push(`${b.id} on ground ${groundAt(world, x, y)}`);
                if (solidAt(world, x + 8, y + 8) !== S.WALL || heightAt(world, x + 8, y + 8) !== Math.min(255, b.h)) bad.push(`${b.id} not solid`);
            }
        });
        for (const e of edges) { const a = nodes[e.a], b = nodes[e.b]; for (let t = 0; t <= 1; t += 0.1) if (taken.has(Math.floor((a.y + (b.y - a.y) * t) / 16) * 16 * WORLD + Math.floor((a.x + (b.x - a.x) * t) / 16) * 16)) bad.push(`road through a building in ${where(world.blocks[e.block])}`); }
        expect(bad).toEqual([]);
    });

    it('tall ones do not hide a street behind them, except towers and landmarks', () => {
        const bad = [];
        for (const b of world.buildings) {
            const def = BUILDINGS[b.id];
            if (b.h <= 48 || def.tags.includes('tall') || def.tags.includes('landmark')) continue;
            for (let y = b.y - b.d - 40; y < b.y - b.d; y += 8) for (let x = b.x + 4; x < b.x + b.w; x += 8) {
                const q = nearestRoadPoint(world, x, y), e = edges[q.edge];
                if (!e.open && Math.hypot(q.x - x, q.y - y) < e.width / 2 - 2) { bad.push(`${b.id} in ${where(world.blocks[b.block])}`); y = b.y; break; }
            }
        }
        expect(bad).toEqual([]);
    });

    it('does not repeat itself along a street', () => {
        for (const b of world.blocks) {
            if (['docks'].includes(b.region)) continue; // containers come in rows
            const mine = world.buildings.filter((q) => q.block === b.i);
            for (const p of mine) {
                const next = mine.find((q) => q.y === p.y && q.x === p.x + p.w && q.id === p.id);
                const third = next && mine.find((q) => q.y === p.y && q.x === next.x + next.w && q.id === p.id);
                expect(third, `${p.id} three times in ${where(b)}`).toBeFalsy();
            }
        }
    });

    it('lights every block with 30 to 70 lamps on the mains', () => {
        for (const b of world.blocks) {
            const n = b.lamps.filter((l) => world.lamps[l].mains).length;
            expect(n, where(b)).toBeGreaterThanOrEqual(30);
            expect(n, where(b)).toBeLessThanOrEqual(70);
        }
        world.lamps.forEach((l, i) => { expect(l.id).toBe(i); expect(l.color.every((c) => c >= 0 && c <= 1)).toBe(true); });
    });
});

describe('questions', () => {
    it('finds roads, nodes and lines of sight', () => {
        const p = nearestRoadPoint(world, 1500, 1500), e = edges[p.edge];
        expect(Math.abs(nodes[e.a].x + (nodes[e.b].x - nodes[e.a].x) * p.t - p.x)).toBeLessThan(0.01);
        const far = nodes.reduce((m, n) => (Math.hypot(n.x - 4000, n.y - 4000) < Math.hypot(m.x - 4000, m.y - 4000) ? n : m));
        expect(nearestNode(world, 4000, 4000).id).toBe(far.id);
        const t = world.buildings[world.landmarks.voss_tower.building];
        expect(lineOfSight(world, t.x - 40, t.y - 60, t.x + t.w + 40, t.y - 60)).toBe(false);
        expect(lineOfSight(world, t.x - 40, t.y + 20, t.x + t.w + 40, t.y + 20)).toBe(true);
    });
    it('ferries stay on the water', () => {
        for (const w of world.waterways) for (let i = 1; i < w.pts.length; i++) for (let t = 0; t <= 1; t += 0.02) {
            const x = w.pts[i - 1].x + (w.pts[i].x - w.pts[i - 1].x) * t, y = w.pts[i - 1].y + (w.pts[i].y - w.pts[i - 1].y) * t;
            expect([G.WATER, G.BRIDGE, G.WOOD], `${w.id} at ${x},${y}`).toContain(groundAt(world, x, y));
        }
    });
    it('ramps have a clear run and somewhere to land', () => {
        const bad = [];
        expect(world.ramps.length).toBeGreaterThan(8);
        for (const r of world.ramps) {
            const c = Math.cos(r.a), s = Math.sin(r.a);
            for (let d = -90; d <= r.l / 2; d += 7) if (solidAt(world, r.x + c * d, r.y + s * d)) { bad.push(`ramp ${r.id} in ${where(world.blocks[r.block])}: blocked at ${d}`); break; }
            for (const d of [170, 200]) if (solidAt(world, r.x + c * d, r.y + s * d)) { bad.push(`ramp ${r.id} in ${where(world.blocks[r.block])}: lands in ${solidAt(world, r.x + c * d, r.y + s * d)} at ${d}`); break; }
        }
        expect(bad).toEqual([]);
    });
});

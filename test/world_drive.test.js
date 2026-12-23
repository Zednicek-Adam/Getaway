// Is the city pleasant to drive through? What the plan cannot promise, checked on the finished map.
import { describe, expect, it } from 'vitest';
import { WORLD_TILES as WT } from '../src/core/constants.js';
import { buildWorld, G } from '../src/core/world/index.js';
import BUILDINGS from '../src/content/buildings.json';
import PROPS from '../src/content/props.json';

const CW = WT * 2, world = buildWorld(7), { nodes, edges } = world.graph;
const where = (p) => `${p.kind || p.id} at ${p.x},${p.y}`;
const gate = new Set(world.gates.flatMap((g) => g.cells));
const shut = (x, y) => x < 0 || y < 0 || x >= CW || y >= CW || (world.solid[y * CW + x] !== 0 && !gate.has(y * CW + x));

describe('the way is free', () => {
    it('no lamp, tree or rock stands in a lane', () => {
        const bad = [];
        for (const p of world.props) {
            const def = PROPS[p.kind];
            if (!['hard', 'lamp'].includes(def.kind)) continue;
            for (const e of new Set(world.blocks[p.block].nodes.flatMap((n) => nodes[n].edges))) {
                const a = nodes[edges[e].a], b = nodes[edges[e].b], dx = b.x - a.x, dy = b.y - a.y;
                const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
                if (Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y) < edges[e].width / 2 + def.r - 2) { bad.push(where(p)); break; }
            }
        }
        expect(bad).toEqual([]);
    });
    it('every opening is wide enough for a car', () => {
        // Every free cell belongs to some place where a disc of 10 px fits
        const fits = new Uint8Array(CW * CW), near = [], under = [];
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
            if (Math.hypot(Math.max(0, Math.abs(x) * 8 - 4), Math.max(0, Math.abs(y) * 8 - 4)) < 10) near.push([x, y]);
            if (Math.hypot(x, y) * 8 <= 12) under.push([x, y]);
        }
        for (let y = 2; y < CW - 2; y++) for (let x = 2; x < CW - 2; x++) if (near.every(([i, j]) => !shut(x + i, y + j))) for (const [i, j] of under) fits[(y + j) * CW + x + i] = 1;
        let traps = 0;
        for (let y = 0; y < CW; y++) for (let x = 0; x < CW; x++) if (!shut(x, y) && !fits[y * CW + x]) traps++;
        expect(traps).toBe(0);
    });
    it('no roof hides the little railways', () => {
        const bad = [];
        for (const line of world.rails) for (let i = 0; i < line.pts.length; i++) {
            const p = line.pts[i], q = line.pts[(i + 1) % line.pts.length];
            for (let t = 0; t < 1; t += 0.05) {
                const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t;
                for (const b of world.buildings) if (x > b.x && x < b.x + b.w && y > b.y - b.d - b.h && y < b.y) bad.push(`${b.id} over ${line.id}`);
            }
        }
        expect([...new Set(bad)]).toEqual([]);
    });
    it('nothing tall hides a breaker', () => {
        for (const b of world.blocks) {
            const s = world.props[b.breaker];
            const front = world.props.filter((p) => p.block === b.i && PROPS[p.kind].kind === 'hard' && PROPS[p.kind].h > 40 && Math.abs(p.x - s.x) < 14 && p.y > s.y && p.y - s.y < PROPS[p.kind].h - 10);
            expect(front.map(where), `${b.bx},${b.by}`).toEqual([]);
        }
    });
});

describe('things fit their region', () => {
    const region = (p) => world.blocks[p.block].region;
    it('red rock in the desert, snow only in the north', () => {
        for (const p of world.props) {
            if (p.kind === 'rock_a' && region(p) === 'desert') expect(p.v, where(p)).toBe(0);
            if (p.kind === 'rock_a' && region(p) === 'frost') expect(p.v, where(p)).not.toBe(0);
            if (p.kind === 'rock_b') expect(['desert', 'beach']).toContain(region(p));
            if (p.kind === 'logs' && region(p) !== 'frost') expect(p.v, where(p)).toBe(1);
        }
    });
    it('there is gravel between the hedges of the mazes', () => {
        const b = world.blocks[7 * 9 + 3];
        let gravel = 0;
        for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (world.ground[(b.by * 64 + y) * WT + b.bx * 64 + x] === G.PATH) gravel++;
        expect(gravel).toBeGreaterThan(300);
    });
    it('every building stands where its drawing says', () => {
        for (const b of world.buildings) expect(BUILDINGS[b.id].w * 16, b.id).toBe(b.w);
    });
});

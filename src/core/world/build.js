// Builds the city from plan.js: ground, roads, borders, buildings, props, lamps, spots and the road graph.
// The same seed always gives the same city, tile for tile.
import { TILE, BLOCK_TILES as BT, BLOCK, GRID, WORLD_TILES as WT, WORLD, blockIndex } from '../constants.js';
import { makeRng, hash2 } from '../rng.js';
import { G, S } from './types.js';
import { REGIONS, regionOfBlock } from '../../content/regions.js';
import BUILDINGS from '../../content/buildings.json' with { type: 'json' };
import PROPS from '../../content/props.json' with { type: 'json' };
import { PLAN } from './plan.js';
import { STYLE, BORDERS } from './style.js';
import { KIND, layRoads } from './roads.js';
import { dressCity } from './dress.js';

const CW = WT * 2;           // solid cells across the world
const DIRS = { e: 0, s: Math.PI / 2, w: Math.PI, n: -Math.PI / 2 };

// The largest plot, in tiles, that may stay open without the plan asking for it
const BIG = { square: 130, parking: 170, yard: 180, park: 260, containers: 400 };

// What a tile is taken by
const FREE = 0, ROAD = 1, PAVE = 2, OPEN = 3, HOUSE = 4, FENCE = 5, LANE = 6, GATE = 7;

// Light that does not come from the mains
const OWN_POWER = new Set(['traffic_light', 'vossbox', 'glowflower_a', 'glowflower_b', 'vosscrate', 'buoy', 'campfire', 'ladle', 'signal', 'skidlight', 'fire_0']);
const LIGHT = {
    lamp_plaza: [1, 0.86, 0.62], string_lights: [1, 0.78, 0.45], bollard_light: [0.85, 0.92, 1], boardwalk_lamp: [1, 0.74, 0.5], phonebox: [1, 0.8, 0.6],
    glowflower_a: [0.45, 1, 0.55], glowflower_b: [0.35, 0.85, 1], buoy: [1, 0.35, 0.25], campfire: [1, 0.55, 0.2], ladle: [1, 0.45, 0.12],
    neon_sign_a: [1, 0.55, 0.2], neon_sign_b: [0.25, 0.95, 1], slot: [1, 0.85, 0.3], billboard: [0.8, 0.95, 1], billboard_b: [1, 0.9, 0.7],
    newsstand: [1, 0.85, 0.6], metro_sign: [0.45, 0.7, 1], skidlight: [1, 0.95, 0.85],
};

// Drawings that only suit one place: rust-red rocks, snow-capped ones and bare grey stone; logs with and without snow
const ROCK = { frost: 1, foundry: 1, docks: 2, neon: 2, beach: 2 };
const lookOf = (kind, region) => (kind === 'rock_a' ? ROCK[region] ?? 0 : kind === 'logs' ? (region === 'frost' ? 0 : 1) : null);

// Half a car and a little: where a disc of this size does not fit, no car does
const CAR = 11;

export function buildWorld(seed = 7) {
    const ground = new Uint8Array(WT * WT), mark = new Uint8Array(WT * WT), height = new Uint8Array(WT * WT);
    const solid = new Uint8Array(CW * CW);
    const use = new Uint8Array(WT * WT);       // FREE, ROAD, ...
    const fixed = new Uint8Array(WT * WT);     // an area from the plan or a border: the ground stays as it is
    const taken = new Uint8Array(WT * WT);     // a prop stands here
    const runway = new Uint8Array(WT * WT);    // where cars fly: nothing hard here
    const buildings = [], props = [], lamps = [], gates = [], ramps = [], rails = [];
    const nodes = [], edges = [];
    const landmarks = {};
    const T = (x, y) => y * WT + x;
    const inside = (x, y) => x >= 0 && y >= 0 && x < WT && y < WT;

    const regionAt = (bx, by) => REGIONS[regionOfBlock(bx, by)];
    const blocks = Array.from({ length: GRID * GRID }, (_, i) => {
        const bx = i % GRID, by = Math.floor(i / GRID), region = regionAt(bx, by);
        const story = region.story.findIndex(([x, y]) => x === bx && y === by);
        const side = region.side.findIndex(([x, y]) => x === bx && y === by);
        const near = [[bx, by - 1], [bx + 1, by], [bx, by + 1], [bx - 1, by]].filter(([x, y]) => x >= 0 && y >= 0 && x < GRID && y < GRID);
        return {
            i, bx, by, region: region.id, x: bx * BLOCK, y: by * BLOCK, cx: (bx + 0.5) * BLOCK, cy: (by + 0.5) * BLOCK,
            name: PLAN[`${bx},${by}`].name, role: story >= 0 ? 'story' : 'side', order: story >= 0 ? story : side,
            spots: {}, neighbours: near.map(([x, y]) => blockIndex(x, y)), gates: [], lamps: [], nodes: [],
        };
    });
    const plans = blocks.map((b) => PLAN[`${b.bx},${b.by}`]);
    const laid = plans.map((p) => layRoads(p.roads));

    // ---- small tools -------------------------------------------------------
    function setSolid(tx, ty, what) {
        const c = ty * 2 * CW + tx * 2;
        solid[c] = solid[c + 1] = solid[c + CW] = solid[c + CW + 1] = what;
    }
    function rect(x0, y0, w, h, fn) {
        for (let y = Math.max(0, y0); y < Math.min(WT, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(WT, x0 + w); x++) fn(x, y, T(x, y));
    }
    function area(x0, y0, w, h, g, keep = OPEN) {
        rect(x0, y0, w, h, (x, y, i) => { ground[i] = g; use[i] = keep; fixed[i] = 1; });
    }
    function oval(cx, cy, rx, ry, g) {
        rect(Math.floor(cx - rx - 1), Math.floor(cy - ry - 1), Math.ceil(rx * 2 + 3), Math.ceil(ry * 2 + 3), (x, y, i) => {
            const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
            const wob = 1 + 0.07 * Math.sin(Math.atan2(dy, dx) * 5 + cx) + 0.04 * Math.sin(Math.atan2(dy, dx) * 9);
            if (dx * dx + dy * dy < wob) { ground[i] = g; use[i] = OPEN; fixed[i] = 1; }
        });
    }
    function addProp(kind, x, y, block, extra) {
        const p = { id: props.length, kind, x: Math.round(x), y: Math.round(y), block, v: lookOf(kind, blocks[block].region) ?? Math.floor(hash2(x | 0, y | 0, 5) * 4), broken: false, ...extra };
        props.push(p);
        const tx = Math.floor(p.x / TILE), ty = Math.floor((p.y - 1) / TILE);
        if (inside(tx, ty)) taken[T(tx, ty)] = 1;
        const def = PROPS[kind];
        if (!def) throw new Error(`No prop "${kind}"`);
        if (def.light) {
            const [lx, z, radius, intensity] = def.light;
            const region = REGIONS.find((r) => r.id === blocks[block].region);
            const color = LIGHT[kind] || region.key.map((c) => Math.round((c * 0.86 + 0.14) * 1000) / 1000);
            const lamp = { id: lamps.length, x: p.x + lx, y: p.y, z, color, radius, intensity, block, mains: !OWN_POWER.has(kind), prop: p.id };
            lamps.push(lamp);
            blocks[block].lamps.push(lamp.id);
        }
        return p;
    }
    const blockOfTile = (tx, ty) => blockIndex(Math.min(GRID - 1, Math.floor(tx / BT)), Math.min(GRID - 1, Math.floor(ty / BT)));

    // ---- 1. bare ground, and what the city ends in --------------------------
    const BASE = { garden: G.GRASS };
    for (const b of blocks) {
        const g = BASE[b.region] ?? G.LOT;
        rect(b.bx * BT, b.by * BT, BT, BT, (x, y, i) => { ground[i] = g; });
    }
    const jag = (k, s) => Math.round(1.2 * Math.sin(k * 0.21 + s) + 0.8 * Math.sin(k * 0.53 + s * 3));
    for (let k = 0; k < WT; k++) {
        const by = Math.floor(k / BT), bx = by;
        // West: the harbour
        const quay = by >= 3 && by < 6 ? 5 : by >= 6 ? 5 : 5 + jag(k, 1);
        area(0, k, Math.max(3, quay), 1, G.WATER);
        // East: the ocean. The beach blocks draw their own shore
        if (by < 3) { area(WT - 5, k, 5, 1, G.WATER); area(WT - 8, k, 3, 1, G.WOOD); }
        if (by >= 6) { const w = 5 + jag(k, 2); area(WT - w - 3, k, w + 3, 1, G.SAND); area(WT - w, k, w, 1, G.WATER); }
        // South: the river under the old town and the gardens
        if (bx < 6) area(k, WT - 5, 1, 5, G.WATER);
    }

    // ---- 2. borders between regions ----------------------------------------
    const borderOf = (a, b) => (blocks[a].region === blocks[b].region ? null : BORDERS[`${blocks[a].region}|${blocks[b].region}`] || BORDERS[`${blocks[b].region}|${blocks[a].region}`]);
    const shared = [];            // {a, b, vertical, line: first tile past the border, from: tile where it starts}
    for (const b of blocks) {
        if (b.bx < GRID - 1) shared.push({ a: b.i, b: b.i + 1, vertical: true, line: (b.bx + 1) * BT, from: b.by * BT });
        if (b.by < GRID - 1) shared.push({ a: b.i, b: b.i + GRID, vertical: false, line: (b.by + 1) * BT, from: b.bx * BT });
    }
    const BAND = { canal: [2, 3, G.WATER], moat: [1, 3, G.WATER], railway: [0, 3, G.RAIL], seawall: [1, 1, G.PLAZA], greatHedge: [1, 1, G.GRASS], citywall: [1, 1, G.PLAZA], cliff: [2, 2, G.LOT], redrock: [2, 2, G.LOT] };
    for (const s of shared) {
        s.type = borderOf(s.a, s.b);
        if (!s.type) continue;
        const [before, after, g] = BAND[s.type];
        if (s.vertical) area(s.line - before, s.from, before + after, BT, g);
        else area(s.from, s.line - before, BT, before + after, g);
    }

    // ---- 3. areas of the plan ----------------------------------------------
    const AREA = { plaza: G.PLAZA, parking: G.PARKING, yard: G.LOT, grass: G.GRASS, sand: G.SAND, water: G.WATER, ocean: G.WATER, wood: G.WOOD, slag: G.SLAG, tracks: G.RAIL };
    const ROUND = { lake: G.ICE, pond: G.WATER, bowl: G.PATH };
    plans.forEach((plan, bi) => {
        const ox = blocks[bi].bx * BT, oy = blocks[bi].by * BT;
        for (const [what, x, y, w, h] of plan.areas || []) {
            if (what in ROUND) oval(ox + x, oy + y, w, h, ROUND[what]);
            else area(ox + x, oy + y, w, h, AREA[what]);
        }
    });

    // ---- 4. roads ----------------------------------------------------------
    const paint = (a, b, half, fn) => {
        const x0 = Math.floor(Math.min(a[0], b[0]) - half), x1 = Math.ceil(Math.max(a[0], b[0]) + half);
        const y0 = Math.floor(Math.min(a[1], b[1]) - half), y1 = Math.ceil(Math.max(a[1], b[1]) + half);
        const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
        for (let y = Math.max(0, y0); y < Math.min(WT, y1); y++) for (let x = Math.max(0, x0); x < Math.min(WT, x1); x++) {
            const px = x + 0.5 - a[0], py = y + 0.5 - a[1];
            const t = Math.max(0, Math.min(1, (px * dx + py * dy) / l2));
            const qx = px - dx * t, qy = py - dy * t;
            if (qx * qx + qy * qy < half * half) fn(x, y, T(x, y));
        }
    };
    const world0 = (b, p) => [p[0] + b.bx * BT, p[1] + b.by * BT];
    const paveTile = (region, k) => (x, y, i) => {
        if (use[i] === ROAD || use[i] === LANE) return;
        const wet = ground[i] === G.WATER;
        use[i] = PAVE;
        if (wet) { ground[i] = G.BRIDGE; fixed[i] = 1; } else if (!fixed[i] && k.pave > 1 && STYLE[region].pavement) ground[i] = G.SIDEWALK;
        if (k.wood) ground[i] = G.WOOD;
    };
    // Pavements first, then streets, then main roads, so that the bigger road wins
    blocks.forEach((b, bi) => {
        const { roads, nodes: pts, segs } = laid[bi];
        for (const r of roads) {
            const k = KIND[r.kind];
            if (!k.pave) continue;
            const fn = paveTile(b.region, k);
            for (let i = 0; i < r.pts.length - (r.loop ? 0 : 1); i++) paint(world0(b, r.pts[i]), world0(b, r.pts[(i + 1) % r.pts.length]), k.w / 2 + k.pave, fn);
        }
        // Corners at crossings are cut back, so that turning at speed is forgiving
        pts.forEach((p, n) => {
            const arms = segs.filter((s) => s.a === n || s.b === n);
            if (arms.length < 2) return;
            const turns = arms.some((s) => arms.some((q) => {
                const u = [pts[s.a === n ? s.b : s.a], pts[q.a === n ? q.b : q.a]].map((e) => Math.atan2(e[1] - p[1], e[0] - p[0]));
                return Math.abs(Math.sin(u[0] - u[1])) > 0.7;
            }));
            if (!turns) return;
            const w = Math.max(...arms.map((s) => KIND[s.kind].w)), pave = Math.max(...arms.map((s) => KIND[s.kind].pave));
            const kind = arms.map((s) => KIND[s.kind]).find((q) => q.pave === pave);
            const c = world0(b, p);
            paint(c, c, (w / 2 + pave) * 1.414 + (pave ? 0.8 : 0.3), (x, y, i) => { if (use[i] === FREE || use[i] === PAVE) { if (kind.pave) paveTile(b.region, kind)(x, y, i); else use[i] = LANE; } });
        });
    });
    for (const kinds of ['I', 'A', 'W', 'P', 'S', 'M']) blocks.forEach((b, bi) => {
        for (const r of laid[bi].roads) {
            if (r.kind !== kinds) continue;
            const k = KIND[r.kind];
            const g = { M: G.ROAD, S: G.STREET, A: G.STREET, P: G.PATH, W: G.WOOD }[r.kind];
            const fn = (x, y, i) => {
                if (ground[i] === G.WATER || ground[i] === G.BRIDGE) { ground[i] = k.wood || k.open ? G.WOOD : G.BRIDGE; fixed[i] = 1; } else if (g !== undefined) ground[i] = g;
                if (k.open) { if (use[i] !== ROAD) use[i] = OPEN; } else use[i] = ROAD;
            };
            for (let i = 0; i < r.pts.length - (r.loop ? 0 : 1); i++) paint(world0(b, r.pts[i]), world0(b, r.pts[(i + 1) % r.pts.length]), k.w / 2, fn);
        }
    });

    // Rails lie on top of whatever they cross
    const track = new Uint8Array(WT * WT);
    plans.forEach((plan, bi) => {
        if (!plan.rail) return;
        const b = blocks[bi], { id, loop, r, pts } = plan.rail;
        const round = layRoads(`I${loop ? 'o' : ''}/${r} ${pts.map((p) => p.join(',')).join(' ')}`).roads[0].pts.map((p) => world0(b, p));
        for (let i = 0; i < round.length - (loop ? 0 : 1); i++) {
            paint(round[i], round[(i + 1) % round.length], 1.05, (x, y, i2) => { ground[i2] = G.RAIL; fixed[i2] = 1; track[i2] = 1; if (use[i2] !== ROAD) use[i2] = OPEN; });
        }
        rails.push({ id, loop: !!loop, block: bi, pts: round.map(([x, y]) => ({ x: x * TILE, y: y * TILE })) });
    });

    // ---- 5. ports and their gates -------------------------------------------
    for (const s of shared) {
        const ends = [];
        for (const r of laid[s.a].roads) for (const p of r.pts) {
            if (s.vertical ? p[0] === BT : p[1] === BT) ends.push([s.vertical ? p[1] : p[0], KIND[r.kind].w]);
        }
        s.ports = ends.filter((e, i) => ends.findIndex((q) => q[0] === e[0]) === i);
        for (const [at, w] of s.ports) {
            const half = w / 2 + 1, cells = [];
            for (let k = -half; k < half; k++) {
                const tx = s.vertical ? s.line - 1 : s.from + at + k, ty = s.vertical ? s.from + at + k : s.line - 1;
                use[T(tx, ty)] = GATE;
                const c = ty * 2 * CW + tx * 2;
                cells.push(c, c + 1, c + CW, c + CW + 1);
            }
            const gate = {
                id: gates.length, a: s.a, b: s.b, vertical: s.vertical, width: half * 2 * TILE, cells,
                x: s.vertical ? s.line * TILE - 8 : (s.from + at) * TILE, y: s.vertical ? (s.from + at) * TILE : s.line * TILE - 8,
            };
            gates.push(gate);
            blocks[s.a].gates.push(gate.id);
            blocks[s.b].gates.push(gate.id);
        }
    }

    // ---- 6. the road graph --------------------------------------------------
    const nodeAt = new Map();
    blocks.forEach((b, bi) => {
        const ids = laid[bi].nodes.map((p) => {
            const x = Math.round((p[0] + b.bx * BT) * TILE), y = Math.round((p[1] + b.by * BT) * TILE), key = `${x},${y}`;
            if (!nodeAt.has(key)) { nodeAt.set(key, nodes.length); nodes.push({ id: nodes.length, x, y, block: bi, edges: [] }); }
            const id = nodeAt.get(key);
            if (!b.nodes.includes(id)) b.nodes.push(id);
            return id;
        });
        for (const s of laid[bi].segs) {
            const a = nodes[ids[s.a]], c = nodes[ids[s.b]], k = KIND[s.kind];
            const mid = T(Math.floor((a.x + c.x) / 2 / TILE), Math.floor((a.y + c.y) / 2 / TILE));
            const edge = { id: edges.length, a: a.id, b: c.id, len: Math.hypot(a.x - c.x, a.y - c.y), width: Math.round(k.w) * TILE, main: !!k.main, block: bi, surface: ground[mid], alley: !!k.alley, open: !!k.open };
            edges.push(edge);
            a.edges.push(edge.id);
            c.edges.push(edge.id);
        }
    });

    // ---- 7. buildings -------------------------------------------------------
    // A roof is drawn as far north of its walls as the house is high. No roof over a road, and none over the little railways:
    // you have to see the engine come round the bend
    const hidesRoad = (id, x, y) => {
        const def = BUILDINGS[id], roof = Math.ceil(def.h / TILE);
        let over = false;
        rect(x, y - def.d - roof, def.w, roof, (tx, ty, i) => { if (track[i]) over = true; });
        if (over) return true;
        if (def.h <= 48 || def.tags.includes('tall') || def.tags.includes('landmark')) return false;
        let hit = false;
        rect(x, y - def.d - 3, def.w, 3, (tx, ty, i) => { if (use[i] === ROAD) hit = true; });
        return hit;
    };
    function fits(id, x, y, bi, canUse = FREE) {
        const def = BUILDINGS[id], b = blocks[bi];
        const x0 = b.bx * BT, y0 = b.by * BT;
        if (x < x0 || y - def.d < y0 || x + def.w > x0 + BT || y > y0 + BT) return false;
        for (let ty = y - def.d; ty < y; ty++) for (let tx = x; tx < x + def.w; tx++) {
            const i = T(tx, ty);
            if (runway[i] || !(use[i] === FREE || (canUse === OPEN && use[i] === OPEN && ground[i] !== G.WATER && ground[i] !== G.RAIL && ground[i] !== G.SLAG)) || (canUse === FREE && taken[i])) return false;
        }
        return !hidesRoad(id, x, y);
    }
    function build(id, x, y, bi, rng) {
        const def = BUILDINGS[id];
        const b = { id, v: rng.int(0, 2), x: x * TILE, y: y * TILE, w: def.w * TILE, d: def.d * TILE, h: def.h, block: bi };
        rect(x, y - def.d, def.w, def.d, (tx, ty, i) => { use[i] = HOUSE; height[i] = Math.min(255, def.h); setSolid(tx, ty, S.WALL); });
        if (def.tags.includes('landmark') || id === 'old_chapel' || id === 'old_market') b.landmark = true;
        buildings.push(b);
        return b;
    }
    // Keep the way to every ramp free, and where you come down
    plans.forEach((plan, bi) => {
        for (const [x, y, dir, wide] of plan.ramps || []) {
            const ux = Math.round(Math.cos(DIRS[dir])), uy = Math.round(Math.sin(DIRS[dir])), half = wide / 2 + 1;
            for (let k = -8; k <= 15; k++) for (let o = -half; o < half; o++) {
                const tx = Math.floor(blocks[bi].bx * BT + x + ux * k + uy * o + 0.01), ty = Math.floor(blocks[bi].by * BT + y + uy * k + ux * o + 0.01);
                if (!inside(tx, ty) || blockOfTile(tx, ty) !== bi) continue;
                runway[T(tx, ty)] = 1;
                if (use[T(tx, ty)] === FREE) use[T(tx, ty)] = OPEN;
            }
        }
    });
    const rngs = blocks.map((b) => makeRng(seed * 7919 + b.i * 131 + 17));
    const missing = [];
    plans.forEach((plan, bi) => {
        const b = blocks[bi];
        for (const [id, lx, ly] of plan.put || []) {
            if (!BUILDINGS[id]) throw new Error(`No building "${id}" (${b.bx},${b.by})`);
            let best = null;
            for (let r = 0; r <= 14 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
                const x = b.bx * BT + lx + dx, y = b.by * BT + ly + dy;
                if (fits(id, x, y, bi, OPEN)) { best = [x, y]; break; }
            }
            if (!best) { missing.push(`${id} in ${b.bx},${b.by}`); continue; }
            build(id, best[0], best[1], bi, rngs[bi]);
        }
    });

    // Walls, fences and hedges, one tile at a time
    const WALLS = { wall: ['wall_h', 'wall_v', 12], chain: ['chain_h', 'chain_v', 0], fence: ['fence_h', 'fence_v', 0], picket: ['picket_h', 'picket_v', 6], hedge: ['hedge_a', 'hedge_a', 18] };
    function barrierTile(tx, ty, kind, vertical) {
        const i = T(tx, ty), bi = blockOfTile(tx, ty);
        if (use[i] === HOUSE || use[i] === FENCE || use[i] === GATE || ground[i] === G.WATER) return;
        use[i] = FENCE;
        setSolid(tx, ty, S.LOW);
        const x = tx * TILE + 8, y = ty * TILE + 15, k = vertical ? ty : tx, h = hash2(tx, ty, 3);
        if (WALLS[kind]) {
            const w = WALLS[kind];
            height[i] = w[2];
            addProp(w[vertical ? 1 : 0], x, y, bi);
        } else if (kind === 'pine') {
            height[i] = 24;
            if (k % 3 !== 2) addProp(h < 0.6 ? 'pine_a' : 'pine_b', x + h * 6 - 3, y, bi);
            else if (h < 0.5) addProp('rock_a', x, y, bi);
        } else if (kind === 'rock') {
            // The red ones belong to the canyon, on both sides of its border
            const red = blocks[bi].region === 'desert' || blocks[bi].region === 'beach', look = red ? { v: 0 } : { v: h < 0.5 ? 1 : 2 };
            height[i] = 16;
            if (k % 3 === 0) addProp(h < 0.45 && red ? 'rock_b' : 'rock_a', x, y, bi, look);
            else if (k % 3 === 1 || h < 0.6) addProp('rock_a', x, y - 2, bi, look);
        }
    }

    // Plots: what is left between the streets
    const plotOf = new Int32Array(WT * WT).fill(-1);
    const plots = [];
    blocks.forEach((b, bi) => {
        const plan = plans[bi], style = STYLE[b.region], rng = rngs[bi];
        const list = [], wished = new Set();
        rect(b.bx * BT, b.by * BT, BT, BT, (sx, sy, si) => {
            if (use[si] !== FREE || plotOf[si] >= 0) return;
            const id = plots.length, tiles = [si];
            plotOf[si] = id;
            let x0 = sx, x1 = sx, y0 = sy, y1 = sy;
            for (let q = 0; q < tiles.length; q++) {
                const x = tiles[q] % WT, y = (tiles[q] / WT) | 0;
                x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
                for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
                    if (nx < b.bx * BT || ny < b.by * BT || nx >= (b.bx + 1) * BT || ny >= (b.by + 1) * BT) continue;
                    const i = T(nx, ny);
                    if (use[i] === FREE && plotOf[i] < 0) { plotOf[i] = id; tiles.push(i); }
                }
            }
            const plot = { id, block: bi, tiles, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, use: null };
            plots.push(plot);
            list.push(plot);
        });
        for (const [x, y, what] of plan.plots || []) {
            let id = plotOf[T(b.bx * BT + x, b.by * BT + y)];
            if (id < 0) {
                const near = list.map((p) => [Math.hypot(p.x0 + p.w / 2 - b.bx * BT - x, p.y0 + p.h / 2 - b.by * BT - y), p.id]).sort((a, c) => a[0] - c[0])[0];
                id = near ? near[1] : -1;
            }
            if (id >= 0) { plots[id].use = what; wished.add(id); }
        }
        for (const p of list) {
            if (!p.use) p.use = p.tiles.length < 60 ? 'built' : rng.weighted(style.plots);
            // Big ones left open are dull to drive past
            if (!wished.has(p.id) && p.tiles.length > BIG[p.use]) p.use = 'built';
            if (p.tiles.length < 14) p.use = 'scrap';
        }
        for (const p of list) if (p.use === 'built' || p.use === 'chalets') cutThrough(p, rng);
        const recent = [];
        for (const p of list) {
            if (p.use === 'containers') stack(p, rng);
            else if (p.use === 'maze') maze(p);
            else if (p.use === 'yard' && ['docks', 'foundry'].includes(b.region)) enclose(p, 'chain', 7, 5);
            else if (p.use === 'garden' && p.tiles.length > 60) enclose(p, 'hedge', 5, 5);
            else if (p.use === 'park' && b.region === 'old') enclose(p, 'wall', 6, 5);
        }
        for (const p of list) if (p.use === 'built' || p.use === 'chalets') raise(p, style, rng, (plan.fill ?? 0.8) * (p.use === 'chalets' ? 0.6 : 1), recent);
    });

    // Rows of containers with lanes between them, shifted so that no lane runs straight for long
    function stack(p, rng) {
        let row = 0;
        for (let y = p.y0 + 1; y + 2 <= p.y0 + p.h; y += 6, row++) {
            for (let x = p.x0 + (row % 2 ? 5 : 1); x + 2 <= p.x0 + p.w; ) {
                const id = rng.weighted([['docks_container_a', 5], ['docks_container_b', 5], ['docks_container_d', 2], ['docks_container_c', 1]]), d = BUILDINGS[id];
                if (fits(id, x, y + d.d, p.block)) { build(id, x, y + d.d, p.block, rng); x += d.w + (rng.chance(0.4) ? 0 : 4); } else x++;
                if (rng.chance(0.12)) x += 4;
            }
        }
    }
    function onEdge(p, x, y) { return plotOf[T(x, y)] === p.id && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => plotOf[T(x + dx, y + dy)] !== p.id); }
    // A low wall round a plot with gaps wide enough to dive through
    function enclose(p, kind, on, off) {
        for (const i of p.tiles) {
            const x = i % WT, y = (i / WT) | 0;
            if (use[i] !== FREE || !onEdge(p, x, y)) continue;
            const side = plotOf[T(x + 1, y)] !== p.id || plotOf[T(x - 1, y)] !== p.id;
            const k = (side ? y - p.y0 : x - p.x0) % (on + off);
            if (k >= off) barrierTile(x, y, kind, side);
        }
    }
    // Hedges round the outside, then a slalom or a green heart inside. Every gap is four tiles wide
    function maze(p) {
        const mx = p.x0 + (p.w >> 1), my = p.y0 + (p.h >> 1), long = p.w > 15 || p.h > 15;
        for (const i of p.tiles) {
            const x = i % WT, y = (i / WT) | 0;
            if (use[i] !== FREE || !onEdge(p, x, y)) continue;
            if ((x >= mx - 2 && x < mx + 2) || (y >= my - 2 && y < my + 2)) continue;
            if ((plans[p.block].bare || []).some(([bx, by, r]) => Math.hypot(blocks[p.block].bx * BT + bx - x - 0.5, blocks[p.block].by * BT + by - y - 0.5) < r)) continue;
            barrierTile(x, y, 'hedge', false);
        }
        const hedge = (x, y) => { if (plotOf[T(x, y)] === p.id && use[T(x, y)] === FREE) barrierTile(x, y, 'hedge', false); };
        if (!long) for (let k = 0; k < 4; k++) hedge(mx - 1 + (k & 1), my - 1 + (k >> 1));
        else if (p.w >= p.h) { let n = 0; for (let x = p.x0 + 6; x < p.x0 + p.w - 5; x += 5, n++) if (Math.abs(x - mx) > 1 || p.h > 12) for (let y = p.y0; y < p.y0 + p.h - 5; y++) hedge(x, n % 2 ? y : y + 5); } else { let n = 0; for (let y = p.y0 + 6; y < p.y0 + p.h - 5; y += 5, n++) for (let x = p.x0; x < p.x0 + p.w - 5; x++) hedge(n % 2 ? x : x + 5, y); }
    }

    // An alley three tiles wide through the middle of a big plot
    function cutThrough(p, rng) {
        if (p.w < 13 || p.h < 9) return;
        const b = blocks[p.block];
        const lane = (x, y) => { const i = T(x, y); if (plotOf[i] === p.id && use[i] === FREE) { use[i] = LANE; if (!fixed[i]) ground[i] = b.region === 'garden' || b.region === 'desert' || b.region === 'frost' ? G.PATH : G.STREET; } };
        const cx = p.x0 + (p.w >> 1) - 1 + rng.int(-1, 1), cy = p.y0 + (p.h >> 1) - 1;
        if (p.w >= p.h * 0.8 || p.w > 16) for (let y = p.y0; y < p.y0 + p.h; y++) for (let k = 0; k < 3; k++) lane(cx + k, y);
        if (p.h > p.w * 1.3 || p.h > 18) for (let x = p.x0; x < p.x0 + p.w; x++) for (let k = 0; k < 3; k++) lane(x, cy + k);
    }

    // Fills a plot: facades to the street first, low backs next, then what fits behind
    function raise(p, style, rng, fill, recent) {
        const b = blocks[p.block];
        const open = (x, y) => { if (!inside(x, y)) return false; const u = use[T(x, y)]; return (u === ROAD || u === PAVE || u === OPEN || u === LANE) && ground[T(x, y)] !== G.WATER; };
        const free = (x, y) => inside(x, y) && plotOf[T(x, y)] === p.id && use[T(x, y)] === FREE;
        const choose = (table, test) => {
            const list = table.filter(([id]) => test(id) && !(recent.at(-1) === id && recent.at(-2) === id)).map(([id, w]) => [id, (recent.includes(id) ? 0.04 : 1) * w * Math.sqrt(BUILDINGS[id].w)]);
            if (!list.length) return null;
            const id = rng.weighted(list);
            recent.push(id);
            if (recent.length > 3) recent.shift();
            return id;
        };
        const row = (y, isStart, southOf, table) => {
            let x = p.x0;
            while (x < p.x0 + p.w) {
                if (!isStart(x, y)) { x++; continue; }
                let end = x;
                while (end < p.x0 + p.w && isStart(end, y)) end++;
                while (x < end) {
                    if (!rng.chance(fill)) { x += 3; continue; }
                    const id = choose(table, (q) => BUILDINGS[q].w <= end - x && fits(q, x, southOf(y, BUILDINGS[q].d), p.block));
                    if (!id) { x++; continue; }
                    build(id, x, southOf(y, BUILDINGS[id].d), p.block, rng);
                    x += BUILDINGS[id].w + (rng.chance(0.84) ? 0 : 3);
                }
            }
        };
        for (let y = p.y0; y < p.y0 + p.h; y++) row(y, (x, q) => free(x, q) && open(x, q + 1), (q) => q + 1, style.front);
        for (let y = p.y0; y < p.y0 + p.h; y++) row(y, (x, q) => free(x, q) && open(x, q - 1), (q, d) => q + 1 + d, style.back);
        // Along the side streets: one after another with a way through between them, so that each facade is seen
        const column = (x, isStart, left) => {
            for (let y = p.y0 + p.h; y > p.y0; ) {
                if (!isStart(x, y - 1)) { y--; continue; }
                if (!rng.chance(fill)) { y -= 3; continue; }
                const table = rng.chance(tall ? 0.85 : 0.6) ? style.front : style.back;
                const id = choose(table, (q) => fits(q, left ? x : x - BUILDINGS[q].w + 1, y, p.block) && lane3(q, left ? x : x - BUILDINGS[q].w + 1, y));
                if (!id) { y--; continue; }
                build(id, left ? x : x - BUILDINGS[id].w + 1, y, p.block, rng);
                y -= BUILDINGS[id].d + 3;
            }
        };
        const lane3 = (id, x, y) => {
            const d = BUILDINGS[id];
            for (let ty = y - d.d - 3; ty < y + 3; ty++) for (let tx = x; tx < x + d.w; tx++) if (inside(tx, ty) && use[T(tx, ty)] === HOUSE) return false;
            return true;
        };
        const tall = b.region === 'downtown';
        for (let x = p.x0; x < p.x0 + p.w; x++) {
            column(x, (q, y) => free(q, y) && open(q - 1, y), true);
            column(x, (q, y) => free(q, y) && open(q + 1, y), false);
        }
        // Behind and beside: only where a car can still get round
        const clear = (id, x, y) => {
            const d = BUILDINGS[id];
            for (let ty = y - d.d - 2; ty < y + 2; ty++) for (let tx = x - 2; tx < x + d.w + 2; tx++) if (inside(tx, ty) && use[T(tx, ty)] === HOUSE) return false;
            return true;
        };
        const tries = Math.round(p.tiles.length / 2.5 * fill);
        for (let t = 0; t < tries; t++) {
            const i = rng.pick(p.tiles), x = i % WT, y = ((i / WT) | 0) + 1;
            const id = choose(rng.chance(0.5) ? style.front : style.back, (q) => fits(q, x, y, p.block) && clear(q, x, y));
            if (id) build(id, x, y, p.block, rng);
        }
    }

    // ---- 8. walls along the borders, so that a sealed block is sealed ---------
    const NATURAL = { frost: 'pine', desert: 'rock' };
    for (const s of shared) {
        const style = STYLE[blocks[s.a].region];
        const line = (offset, kind) => {
            for (let k = 0; k < BT; k++) {
                const tx = s.vertical ? s.line + offset : s.from + k, ty = s.vertical ? s.from + k : s.line + offset;
                if (offset !== -1 && (use[T(tx, ty)] === ROAD || use[T(tx, ty)] === PAVE || use[T(tx, ty)] === LANE)) continue;
                barrierTile(tx, ty, kind, s.vertical);
            }
        };
        if (!s.type) line(-1, NATURAL[blocks[s.a].region] || style.fence);
        else if (s.type === 'canal' || s.type === 'moat') line(-1, 'wall');
        else if (s.type === 'railway') { line(-1, 'chain'); line(3, 'chain'); } else if (s.type === 'greatHedge') { line(-1, 'hedge'); line(0, 'hedge'); } else if (s.type === 'citywall') { line(-1, 'wall'); line(0, 'hedge'); } else if (s.type === 'seawall') { line(-1, 'wall'); } else if (s.type === 'cliff') { line(-1, 'pine'); line(0, 'rock'); } else if (s.type === 'redrock') { line(-1, 'rock'); line(0, 'rock'); line(1, 'rock'); }
    }
    // The mountains in the north and the canyon in the south-east
    for (let x = 0; x < WT; x++) {
        const region = regionAt(Math.floor(x / BT), 0).id;
        const deep = 4 + Math.max(-1, Math.min(1, jag(x, 5)));
        for (let y = 0; y < deep; y++) {
            const i = T(x, y);
            if (use[i] !== FREE && use[i] !== OPEN) continue;
            if (ground[i] === G.WATER) continue;
            use[i] = FENCE;
            setSolid(x, y, S.LOW);
            height[i] = 30;
            if ((x + y * 2) % 3 === 0) {
                const h = hash2(x, y, 9);
                const kind = region === 'frost' ? (h < 0.5 ? 'pine_a' : h < 0.75 ? 'pine_b' : 'rock_a') : region === 'foundry' ? (h < 0.35 ? 'tree_bare' : h < 0.6 ? 'pine_a' : 'rock_a') : (h < 0.5 ? 'pine_a' : h < 0.7 ? 'pine_b' : 'rock_a');
                addProp(kind, x * TILE + 8 + h * 8 - 4, y * TILE + 15, blockOfTile(x, y));
            }
        }
    }
    for (let x = 6 * BT; x < WT; x++) {
        const deep = 4 + Math.max(-1, Math.min(1, jag(x, 7)));
        for (let y = WT - deep; y < WT; y++) {
            const i = T(x, y);
            if (ground[i] === G.WATER || (use[i] !== FREE && use[i] !== OPEN)) continue;
            use[i] = FENCE;
            setSolid(x, y, S.LOW);
            height[i] = 30;
            const h = hash2(x, y, 9);
            if ((x * 2 + y) % 3 === 0) addProp(h < 0.5 ? 'rock_b' : 'rock_a', x * TILE + 8, y * TILE + 15, blockOfTile(x, y));
        }
    }

    // A strip two tiles wide with only one way in is a trap at any speed: a fence across its mouth says so in time
    function shutPockets() {
        const free = new Uint8Array(WT * WT), wide = new Uint8Array(WT * WT), seen = new Uint8Array(WT * WT);
        for (let y = 0; y < WT; y++) for (let x = 0; x < WT; x++) { const c = y * 2 * CW + x * 2; free[T(x, y)] = solid[c] || solid[c + 1] || solid[c + CW] || solid[c + CW + 1] ? 0 : 1; }
        const next = (i) => [i + 1, i - 1, i + WT, i - WT];
        for (let y = 0; y < WT - 2; y++) for (let x = 0; x < WT - 2; x++) {
            let room = true;
            const at = T(x, y);
            for (let k = 0; k < 9 && room; k++) room = free[at + k % 3 + ((k / 3) | 0) * WT] === 1;
            if (room) for (let k = 0; k < 9; k++) wide[at + k % 3 + ((k / 3) | 0) * WT] = 1;
        }
        for (let i = 0; i < wide.length; i++) if (free[i] && (use[i] === ROAD || use[i] === GATE)) wide[i] = 1;
        const narrow = (i) => free[i] && !wide[i];
        for (let s = 0; s < WT * WT; s++) {
            if (!narrow(s) || seen[s]) continue;
            const strip = [s];
            seen[s] = 1;
            for (let q = 0; q < strip.length; q++) for (const j of next(strip[q])) if (narrow(j) && !seen[j]) { seen[j] = 1; strip.push(j); }
            // Its mouths: groups of tiles that touch open ground
            const edge = new Set(strip.filter((i) => next(i).some((j) => wide[j])));
            const mouths = [];
            for (const i of edge) {
                const group = [i];
                edge.delete(i);
                for (let q = 0; q < group.length; q++) for (let k = 0; k < 9; k++) { const j = group[q] + (k % 3 - 1) + (((k / 3) | 0) - 1) * WT; if (edge.delete(j)) group.push(j); }
                mouths.push(group);
            }
            if (mouths.length > 1) continue;
            const far = new Map((mouths[0] || []).map((i) => [i, 1])), queue = [...far.keys()];
            for (let q = 0; q < queue.length; q++) for (const j of next(queue[q])) if (narrow(j) && !far.has(j)) { far.set(j, far.get(queue[q]) + 1); queue.push(j); }
            if (mouths.length && Math.max(...far.values()) < 3) continue;
            for (const i of mouths[0] || []) barrierTile(i % WT, (i / WT) | 0, STYLE[blocks[blockOfTile(i % WT, (i / WT) | 0)].region].fence, wide[i + 1] === 1 || wide[i - 1] === 1);
            for (const i of strip) if (use[i] !== FENCE) setSolid(i % WT, (i / WT) | 0, S.LOW);
        }
    }

    // Gaps between two walls that are narrower than a car look like a way through and only ever catch its nose: they are shut
    function fillGaps() {
        const fits = new Uint8Array(CW * CW), reach = Math.ceil(CAR / 8), near = [], under = [];
        for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
            if (Math.hypot(Math.max(0, Math.abs(x) * 8 - 4), Math.max(0, Math.abs(y) * 8 - 4)) < CAR) near.push(y * CW + x);
            if (Math.hypot(x, y) * 8 <= CAR + 1) under.push(y * CW + x);
        }
        for (let y = reach; y < CW - reach; y++) for (let i = y * CW + reach, end = (y + 1) * CW - reach; i < end; i++) {
            let k = 0;
            while (k < near.length && !solid[i + near[k]]) k++;
            if (k === near.length) for (k = 0; k < under.length; k++) fits[i + under[k]] = 1;
        }
        for (let y = 0; y < CW; y++) for (let x = 0; x < CW; x++) {
            const i = y * CW + x;
            if (solid[i] || fits[i]) continue;
            const u = use[T(x >> 1, y >> 1)];
            if (u !== ROAD && u !== GATE) solid[i] = S.LOW;
        }
    }

    // ---- 9. what stops a car on the ground itself ------------------------------
    for (let i = 0; i < ground.length; i++) {
        if (ground[i] === G.WATER) setSolid(i % WT, (i / WT) | 0, S.WATER);
        else if (ground[i] === G.SLAG) setSolid(i % WT, (i / WT) | 0, S.LOW);
    }
    fillGaps();
    shutPockets();
    fillGaps();
    // The edge of the world is always shut
    for (let k = 0; k < WT; k++) for (const [x, y] of [[k, 0], [k, WT - 1], [0, k], [WT - 1, k]]) if (!solid[y * 2 * CW + x * 2]) setSolid(x, y, S.LOW);

    const world = {
        seed, ground, mark, solid, height, blocks, buildings, props, lamps, gates, graph: { nodes, edges }, ramps, landmarks, rails,
        waterways: [], bounds: { x0: 0, y0: 0, x1: WORLD, y1: WORLD }, missing,
    };
    const kit = { world, plans, laid, plots, plotOf, use, fixed, taken, rngs, runway, T, inside, rect, setSolid, barrierTile, addProp, blockOfTile, FREE, ROAD, PAVE, OPEN, HOUSE, FENCE, LANE, GATE, DIRS };
    // Shut every gate: the simulation opens them
    for (const g of gates) for (const c of g.cells) solid[c] = S.GATE;
    dressCity(kit);
    return world;
}

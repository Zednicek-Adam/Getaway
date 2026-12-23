// Second half of building the city: paint on the roads, places to go, lamps, and all the things lying about.
import { TILE, BLOCK_TILES as BT, BLOCK, GRID, WORLD_TILES as WT, WORLD } from '../constants.js';
import { hash2 } from '../rng.js';
import { G, M, S, SPOTS } from './types.js';
import PROPS from '../../content/props.json' with { type: 'json' };
import { STYLE, STORIES } from './style.js';
import { KIND } from './roads.js';
import { nearestRoadPoint } from './query.js';

const CW = WT * 2;

// Distance to the nearest marked cell, in cells, good to about 5 %
function distances(size, marked) {
    const d = new Float32Array(size * size);
    for (let i = 0; i < d.length; i++) d[i] = marked[i] ? 0 : 999;
    const D = 1.36;
    for (let y = 1; y < size - 1; y++) for (let i = y * size + 1, e = i + size - 2; i < e; i++) {
        const v = d[i];
        if (v) d[i] = Math.min(v, d[i - 1] + 1, d[i - size] + 1, d[i - size - 1] + D, d[i - size + 1] + D);
    }
    for (let y = size - 2; y > 0; y--) for (let i = y * size + size - 2, e = i - size + 2; i > e; i--) {
        const v = d[i];
        if (v) d[i] = Math.min(v, d[i + 1] + 1, d[i + size] + 1, d[i + size + 1] + D, d[i + size - 1] + D);
    }
    return d;
}

export function dressCity(kit) {
    const { world, plans, laid, plots, plotOf, use, fixed, taken, rngs, runway, T, inside, rect, addProp, DIRS, FREE, ROAD, PAVE, OPEN, HOUSE, LANE } = kit;
    const { ground, mark, solid, height, blocks, props, lamps, graph, ramps, landmarks } = world;
    const { nodes, edges } = graph;
    const isRoad = (x, y) => use[T(x, y)] === ROAD;

    paintRoads();
    const hard = blocks.map(() => []);        // things a car can't move, by block: [x, y, r]
    const put = (kind, x, y, bi, extra) => {
        const def = PROPS[kind];
        if (def && ['hard', 'lamp', 'smash', 'float'].includes(def.kind) && def.r > 0) hard[bi].push([x, y, def.r, def.kind === 'hard']);
        return addProp(kind, x, y, bi, extra);
    };
    // Corners where cars cut in: no posts, no trees
    const corners = blocks.map((b, bi) => laid[bi].nodes.map((p, n) => {
        const arms = laid[bi].segs.filter((s) => (s.a === n || s.b === n) && s.kind !== 'I');
        const angle = (s) => { const e = laid[bi].nodes[s.a === n ? s.b : s.a]; return Math.atan2(e[1] - p[1], e[0] - p[0]); };
        const turns = arms.length > 1 && arms.some((s) => Math.abs(Math.sin(angle(s) - angle(arms[0]))) > 0.6);
        return turns ? [b.x + p[0] * TILE, b.y + p[1] * TILE, (Math.max(...arms.map((s) => KIND[s.kind].w)) / 2 + 2.3) * 1.41 * TILE] : null;
    }).filter(Boolean));
    placeRamps();
    plans.forEach((plan, bi) => {
        const b = blocks[bi];
        for (const [kind, x, y] of plan.props || []) put(kind, b.x + x * TILE, b.y + y * TILE, bi);
    });

    const solidDist = distances(CW, solid);
    const roadMask = new Uint8Array(WT * WT);
    for (let i = 0; i < use.length; i++) roadMask[i] = use[i] === ROAD ? 1 : 0;
    const roadDist = distances(WT, roadMask);
    const reach = reachable();
    const fronts = blocks.map((b, bi) => world.buildings.filter((h) => h.landmark && h.block === bi));
    const ways = blocks.map((b, bi) => edges.filter((e) => e.block === bi));

    const spotList = blocks.map(() => []);
    blocks.forEach(placeSpots);
    for (const b of world.buildings) {
        if (!b.landmark) continue;
        const p = nearestRoadPoint(world, b.x + b.w / 2, b.y + 24, b.block);
        landmarks[b.id] = { x: p.x, y: p.y, block: b.block, building: world.buildings.indexOf(b) };
    }
    if (landmarks.old_garage) landmarks.garage = landmarks.old_garage;

    blocks.forEach(placeLamps);
    blocks.forEach(lineAvenues);
    blocks.forEach(dressPlots);
    blocks.forEach(dressKerbs);
    blocks.forEach(tellStories);
    world.waterways = waterways();

    // ---------------------------------------------------------------------
    // Paint: lane lines, kerb lines, crossings, stop bars
    function paintRoads() {
        const walkers = new Set(['old', 'neon', 'beach', 'downtown', 'garden']);
        blocks.forEach((b, bi) => {
            const { nodes: pts, segs } = laid[bi];
            for (const s of segs) {
                if (s.kind !== 'M' && s.kind !== 'S') continue;
                if (s.kind === 'S' && b.region === 'desert') continue;
                const p = pts[s.a], q = pts[s.b];
                const h = Math.abs(p[1] - q[1]) < 0.01, v = Math.abs(p[0] - q[0]) < 0.01;
                if (!h && !v) continue;
                const [lo, hi] = (h ? p[0] < q[0] : p[1] < q[1]) ? [s.a, s.b] : [s.b, s.a];
                const ax = h ? 0 : 1, w = KIND[s.kind].w, main = s.kind === 'M';
                const mid = Math.round(pts[lo][1 - ax]);
                // How far another road reaches into this one at a crossing; 0 = the road just goes on
                const trim = (n) => {
                    let t = 0;
                    for (const o of segs) {
                        if (o === s || (o.a !== n && o.b !== n) || o.kind === 'A') continue;
                        const e = pts[o.a === n ? o.b : o.a];
                        if (Math.abs(e[1 - ax] - pts[n][1 - ax]) > 0.5 * Math.abs(e[ax] - pts[n][ax])) t = Math.max(t, KIND[o.kind].w / 2);
                    }
                    return t;
                };
                const arms = (n) => segs.filter((o) => (o.a === n || o.b === n) && o.kind !== 'A').length;
                const tl = trim(lo), th = trim(hi);
                const from = Math.round(pts[lo][ax] + tl), to = Math.round(pts[hi][ax] - th);
                const at = (along, across, code) => {
                    const x = b.bx * BT + (h ? along : across), y = b.by * BT + (h ? across : along);
                    if (inside(x, y) && use[T(x, y)] === ROAD && ground[T(x, y)] !== G.RAIL) mark[T(x, y)] = code;
                };
                const z = walkers.has(b.region) && to - from >= 9;
                const zl = z && tl && arms(lo) > 2 ? 2 : 0, zh = z && th && arms(hi) > 2 ? 2 : 0;
                for (let k = from; k < to; k++) {
                    if (k < from + zl || k >= to - zh) {
                        for (let c = mid - w / 2; c < mid + w / 2; c++) at(k, c, h ? M.ZEBRA_H : M.ZEBRA_V);
                        continue;
                    }
                    at(k, mid - 1, h ? (main ? M.LINE_S : M.DASH_S) : (main ? M.LINE_E : M.DASH_E));
                    at(k, mid, h ? (main ? M.LINE_N : M.DASH_N) : (main ? M.LINE_W : M.DASH_W));
                    if (main) { at(k, mid - 3, h ? M.EDGE_N : M.EDGE_W); at(k, mid + 2, h ? M.EDGE_S : M.EDGE_E); }
                }
                // Stop bars, on the right-hand lane of those who arrive
                if (to - from >= 6) {
                    if (th && arms(hi) > 2) for (let c = 0; c < w / 2; c++) at(to - zh - 1, h ? mid + c : mid - 1 - c, h ? M.STOP_E : M.STOP_S);
                    if (tl && arms(lo) > 2) for (let c = 0; c < w / 2; c++) at(from + zl, h ? mid - 1 - c : mid + c, h ? M.STOP_W : M.STOP_N);
                }
            }
            for (const [what, x, y, w, h] of plans[bi].areas || []) if (what === 'parking') bays(b.bx * BT + x, b.by * BT + y, w, h);
        });
    }

    // Parking bays two tiles wide and three deep along the top and bottom of a car park
    function bays(x0, y0, w, h) {
        const bay = (x, y, code) => { const i = T(x, y); if (ground[i] === G.PARKING && use[i] !== ROAD) mark[i] = code; };
        for (let x = 0; x < w - (w % 2); x++) {
            const odd = x % 2;
            for (let r = 0; r < 3; r++) {
                if (h >= 6) bay(x0 + x, y0 + r, odd ? (r ? M.NONE : M.BAY_N) : (r ? M.BAY_W : M.BAY_NW));
                if (h >= 10) bay(x0 + x, y0 + h - 1 - r, odd ? (r ? M.NONE : M.BAY_S) : (r ? M.BAY_W : M.BAY_SW));
            }
        }
    }

    function placeRamps() {
        plans.forEach((plan, bi) => {
            const b = blocks[bi];
            for (const [x, y, dir, wide, lift] of plan.ramps || []) {
                const px = b.x + x * TILE, py = b.y + y * TILE, a = DIRS[dir];
                const n = Math.max(1, Math.round(wide / 2)), w = n * 30;
                const along = dir === 'e' || dir === 'w';
                ramps.push({ id: ramps.length, x: px, y: py, a, w, l: along ? 36 : 30, dz: Math.round(16 * lift), block: bi });
                for (let k = 0; k < n; k++) {
                    const off = (k - (n - 1) / 2) * 30;
                    addProp(dir === 'e' || dir === 'w' ? 'ramp_e' : `ramp_${dir}`, px + (along ? 0 : off), py + (along ? off + 15 : 15), bi, dir === 'w' ? { flip: true, ramp: ramps.length - 1 } : { ramp: ramps.length - 1 });
                }
                // Two arrows on the run-up
                const ux = Math.round(Math.cos(a)), uy = Math.round(Math.sin(a));
                for (const k of [3, 5]) {
                    const tx = Math.floor(px / TILE) - ux * k, ty = Math.floor(py / TILE) - uy * k, i = T(tx, ty);
                    mark[i] = { e: M.ARROW_E, w: M.ARROW_W, n: M.ARROW_N, s: M.ARROW_S }[dir];
                }
            }
        });
    }

    // Which 8 px cells a car can get to from a road without passing a gate
    function reachable() {
        const ok = new Uint8Array(CW * CW), queue = new Int32Array(CW * CW);
        let head = 0, tail = 0;
        for (let y = 0; y < CW; y++) for (let x = 0; x < CW; x++) {
            if (use[T(x >> 1, y >> 1)] === ROAD && solidDist[y * CW + x] > 1.6) { ok[y * CW + x] = 1; queue[tail++] = y * CW + x; }
        }
        while (head < tail) {
            const i = queue[head++];
            for (const j of [i + 1, i - 1, i + CW, i - CW]) if (!ok[j] && solidDist[j] > 1.6) { ok[j] = 1; queue[tail++] = j; }
        }
        return ok;
    }

    // Exactly how far this point is from anything solid, up to r
    function clear(x, y, r) {
        const c0 = Math.floor((x - r) / 8), c1 = Math.floor((x + r) / 8), r0 = Math.floor((y - r) / 8), r1 = Math.floor((y + r) / 8);
        for (let cy = Math.max(0, r0); cy <= Math.min(CW - 1, r1); cy++) for (let cx = Math.max(0, c0); cx <= Math.min(CW - 1, c1); cx++) {
            if (!solid[cy * CW + cx]) continue;
            const dx = Math.max(cx * 8 - x, 0, x - cx * 8 - 8), dy = Math.max(cy * 8 - y, 0, y - cy * 8 - 8);
            if (dx * dx + dy * dy < r * r) return false;
        }
        return true;
    }

    // ---------------------------------------------------------------------
    function placeSpots(b, bi) {
        const cand = [];
        for (let ty = 2; ty < BT - 2; ty++) for (let tx = 2; tx < BT - 2; tx++) {
            const gx = b.bx * BT + tx, gy = b.by * BT + ty, c = (gy * 2 + 1) * CW + gx * 2 + 1;
            if (!reach[c] || solidDist[c] < 5.2) continue;
            const x = gx * TILE + 8, y = gy * TILE + 8;
            if (hard[bi].some(([hx, hy, hr]) => Math.hypot(hx - x, hy - y) < hr + 42)) continue;
            cand.push({ x, y, d: solidDist[c] * 8, road: use[T(gx, gy)] === ROAD, rd: roadDist[T(gx, gy)], g: ground[T(gx, gy)], lane: use[T(gx, gy)] === LANE });
        }
        const done = spotList[bi];
        const far = (p, r) => done.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= r);
        const best = (list, score) => {
            let top = null, high = -Infinity;
            for (const p of list) { const v = score(p); if (v > high && clear(p.x, p.y, 42)) { high = v; top = p; } }
            return top;
        };
        const set = (name, p, a) => {
            const spot = { x: Math.round(p.x), y: Math.round(p.y), a };
            b.spots[name] = spot;
            done.push(spot);
        };
        const toRoad = (p) => { const q = nearestRoadPoint(world, p.x, p.y, bi); return Math.hypot(q.x - p.x, q.y - p.y) < 6 ? q.a : Math.atan2(q.y - p.y, q.x - p.x); };
        const off = cand.filter((p) => !p.road && p.g !== G.ICE);
        const plan = plans[bi];
        const jx = b.x + (plan.job ? plan.job[0] : 32) * TILE, jy = b.y + (plan.job ? plan.job[1] : 32) * TILE;
        const job = best(off, (p) => (p.d >= 52 ? 0 : -60) - Math.hypot(p.x - jx, p.y - jy) - (p.rd < 2 ? 40 : 0) - (p.rd > 9 ? 80 : 0)) || best(cand, (p) => -Math.hypot(p.x - jx, p.y - jy));
        set('job', job, toRoad(job));
        placeBreaker(b, bi, job);
        const pick = (name, score, gap) => {
            const p = best(off.filter((q) => far(q, gap)), score) || best(off.filter((q) => far(q, 64)), score) || best(cand.filter((q) => far(q, 64)), score) || best(cand, score);
            set(name, p, toRoad(p));
        };
        pick('plaza', (p) => Math.min(p.d, 150) + (p.g === G.PLAZA ? 40 : p.g === G.SAND || p.g === G.PARKING ? 15 : 0) - Math.hypot(p.x - b.cx, p.y - b.cy) * 0.03, 96);
        for (const n of ['lotA', 'lotB', 'lotC']) pick(n, (p) => Math.min(p.d, 90) + (p.g === G.PARKING || p.g === G.LOT ? 25 : 0) + (p.rd > 3 ? 10 : 0), 224);
        pick('alley', (p) => -p.d + Math.min(p.rd, 8) * 5 + (p.lane ? 40 : 0), 128);

        // Along the roads, on the right-hand lane
        const lanes = [];
        for (const id of new Set(b.nodes.flatMap((n) => nodes[n].edges))) {
            const e = edges[id];
            if (e.block !== bi || e.alley || e.open || e.len < 48) continue;
            for (const [p, q] of [[nodes[e.a], nodes[e.b]], [nodes[e.b], nodes[e.a]]]) {
                const ux = (q.x - p.x) / e.len, uy = (q.y - p.y) / e.len;
                for (let t = 24; t <= e.len - 24; t += 32) {
                    const x = p.x + ux * t - uy * e.width / 4, y = p.y + uy * t + ux * e.width / 4;
                    const c = (y >> 3) * CW + (x >> 3);
                    if (x < b.x + 72 || y < b.y + 72 || x > b.x + BLOCK - 72 || y > b.y + BLOCK - 72) continue;
                    if (solidDist[c] >= 5 && reach[c] && clear(x, y, 41) && !hard[bi].some(([hx, hy, hr]) => Math.hypot(hx - x, hy - y) < hr + 40)) lanes.push({ x, y, a: Math.atan2(uy, ux) });
                }
            }
        }
        const near = (px, py) => lanes.reduce((m, p) => (Math.hypot(p.x - px, p.y - py) < Math.hypot(m.x - px, m.y - py) ? p : m), lanes[0]);
        for (const [n, fx, fy] of [['nw', 0.17, 0.17], ['ne', 0.83, 0.17], ['sw', 0.17, 0.83], ['se', 0.83, 0.83]]) { const p = near(b.x + fx * BLOCK, b.y + fy * BLOCK); set(n, p, p.a); }
        // Spread out: each next one is the farthest from all before it
        const chosen = [near(b.cx, b.cy)];
        const gap = new Float32Array(lanes.length).fill(1e9);
        while (chosen.length < 10) {
            const last = chosen[chosen.length - 1];
            let top = 0;
            lanes.forEach((p, i) => { gap[i] = Math.min(gap[i], Math.hypot(p.x - last.x, p.y - last.y)); if (gap[i] > gap[top]) top = i; });
            chosen.push(lanes[top]);
        }
        chosen.forEach((p, i) => set(`road${i}`, p, p.a));
        for (const n of SPOTS) if (!b.spots[n]) throw new Error(`No ${n} in ${b.bx},${b.by}`);
    }

    // The switch stands a car's length behind the ring where the job starts
    function placeBreaker(b, bi, job) {
        for (const r of [58, 66, 76, 90, 50]) for (const a of [-90, -60, -120, -30, -150, 0, 180, 45, 135, 90]) {
            const x = job.x + Math.cos(a * Math.PI / 180) * r, y = job.y + Math.sin(a * Math.PI / 180) * r;
            const i = T(Math.floor(x / TILE), Math.floor(y / TILE));
            if (use[i] === ROAD || use[i] === LANE || inLane(x, y, bi, 6) || !clear(x, y, 12) || taken[i] || hard[bi].some(([hx, hy, hr]) => Math.hypot(hx - x, hy - y) < hr + 26)) continue;
            put('breaker', x, y, bi);
            b.breaker = props.length - 1;
            return;
        }
        throw new Error(`No room for the breaker in ${b.bx},${b.by}`);
    }

    // ---------------------------------------------------------------------
    function farFromSpots(x, y, bi, r) { return spotList[bi].every((s) => Math.hypot(s.x - x, s.y - y) >= r); }
    // The breaker and the front of a landmark are what you look for: nothing tall right in front of them
    function hidesDoor(def, x, y, bi) {
        if (def.h < 26) return false;
        const s = props[blocks[bi].breaker];
        if (s && Math.abs(s.x - x) < def.w / 2 + 12 && y > s.y - 6 && y - s.y < def.h + 6) return true;
        return fronts[bi].some((b) => x > b.x - 4 && x < b.x + b.w + 4 && y >= b.y && y < b.y + def.h * 0.8);
    }
    // Would it leave a gap to its neighbour that looks like a way through but is narrower than a car?
    function halfGap(x, y, bi, r) {
        return hard[bi].some(([hx, hy, hr, stands]) => { if (!stands) return false; const gap = Math.hypot(hx - x, hy - y) - hr - r; return gap > 6 && gap < 23; });
    }
    // Does something this big stand in the way on one of the block's roads, tracks or paths?
    function inLane(x, y, bi, r) {
        for (const e of ways[bi]) {
            const a = nodes[e.a], b = nodes[e.b], dx = b.x - a.x, dy = b.y - a.y;
            const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
            if (Math.hypot(a.x + dx * t - x, a.y + dy * t - y) < e.width / 2 + r) return true;
        }
        return false;
    }
    // A free place for a prop: off the road, nothing there, not on top of a spot
    function room(kind, x, y, bi, pad = 0) {
        const def = PROPS[kind], tx = Math.floor(x / TILE), ty = Math.floor((y - 1) / TILE);
        if (!inside(tx, ty) || (def.light && blocks[bi].lamps.length >= (def.kind === 'lamp' ? 66 : 62))) return false;
        const i = T(tx, ty);
        if (taken[i] || use[i] === ROAD || use[i] === HOUSE || ground[i] === G.WATER || ground[i] === G.SLAG || ground[i] === G.RAIL) return false;
        const stiff = ['hard', 'lamp'].includes(def.kind) || def.r >= 6;
        if (!farFromSpots(x, y, bi, stiff ? 41 + def.r : 26)) return false;
        if (runway[i] && (stiff || def.kind !== 'soft')) return false;
        if (stiff && ground[i] === G.ICE) return false; // people slide here, sideways and with their eyes shut
        if ((plans[bi].bare || []).some(([bx, by, r]) => Math.hypot(blocks[bi].x + bx * TILE - x, blocks[bi].y + by * TILE - y) < r * TILE)) return false;
        if (stiff && (use[i] === LANE || inLane(x, y, bi, def.r))) return false;
        if (hidesDoor(def, x, y, bi)) return false;
        if (def.kind === 'hard' && halfGap(x, y, bi, def.r)) return false;
        if (stiff && corners[bi].some(([cx, cy, r]) => (cx - x) ** 2 + (cy - y) ** 2 < r * r)) return false;
        return clear(x, y - 2, Math.max(3, Math.min(def.w / 2 - 2, 14)) + pad);
    }
    function tryPut(kind, x, y, bi, pad) { return room(kind, x, y, bi, pad) ? put(kind, x, y, bi) : null; }

    function placeLamps(b, bi) {
        const kind = STYLE[b.region].lamp, plan = plans[bi];
        const mine = () => b.lamps.length;
        const apart = (x, y, r) => b.lamps.every((l) => Math.hypot(lamps[l].x - x, lamps[l].y - y) >= r);
        for (const [gap, close] of [[10, 108], [7, 88], [5, 70], [3.5, 60], [2.5, 50]]) {
            if (mine() >= 36) break;
            for (const road of laid[bi].roads) {
                const k = KIND[road.kind];
                if (road.kind === 'A' || (road.kind === 'I' && gap === 10)) continue;
                let walked = gap / 2, side = 1;
                const n = road.pts.length;
                for (let i = 0; i < n - (road.loop ? 0 : 1); i++) {
                    const p = road.pts[i], q = road.pts[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
                    if (!len) continue;
                    const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
                    for (; walked < len; walked += gap) {
                        if (mine() >= 58) return;
                        for (const s of [side, -side]) {
                            // North kerbs stand back by the wall; south kerbs stay near the road so that roofs do not hide them
                            const nx = -uy * s, ny = ux * s, off = k.w / 2 * TILE + (ny > 0.5 ? 7 : 20);
                            const x = b.x + (p[0] + ux * walked) * TILE + nx * off, y = b.y + (p[1] + uy * walked) * TILE + ny * off;
                            if (x < b.x + 16 || y < b.y + 24 || x > b.x + BLOCK - 24 || y > b.y + BLOCK - 24) continue;
                            if (!apart(x, y, close) || roadDist[T(Math.floor(x / TILE), Math.floor(y / TILE))] < 0.9) continue;
                            if (tryPut(road.kind === 'W' ? 'boardwalk_lamp' : kind, x, y, bi)) { side = -s; break; }
                        }
                    }
                    walked -= len;
                }
            }
        }
        // Open squares get their own light
        for (const [what, x, y, w, h] of plan.areas || []) {
            if (what !== 'plaza' || w * h < 60) continue;
            for (const [fx, fy] of [[0.1, 0.15], [0.9, 0.15], [0.1, 0.9], [0.9, 0.9]]) {
                const px = b.x + (x + w * fx) * TILE, py = b.y + (y + h * fy) * TILE;
                if (mine() < 64 && apart(px, py, 74)) tryPut('lamp_plaza', px, py, bi);
            }
        }
    }

    // ---------------------------------------------------------------------
    function scatter(p, table, rng, per, gapTiles, bi) {
        const n = Math.round(p.tiles.length / per);
        const put0 = [];
        for (let k = 0; k < n * 2 && put0.length < n; k++) {
            const i = rng.pick(p.tiles), kind = rng.weighted(table);
            const x = (i % WT) * TILE + 8 + rng.int(-4, 4), y = ((i / WT) | 0) * TILE + 12 + rng.int(-3, 3);
            if (use[i] === HOUSE || use[i] === ROAD || use[i] === LANE) continue;
            if (put0.some(([qx, qy]) => Math.hypot(qx - x, qy - y) < gapTiles * TILE)) continue;
            if (tryPut(kind, x, y, bi)) put0.push([x, y]);
        }
    }

    function dressPlots(b, bi) {
        const style = STYLE[b.region], rng = rngs[bi];
        for (const p of plots) {
            if (p.block !== bi) continue;
            const paint = (g) => { for (const i of p.tiles) if (use[i] === FREE && !fixed[i]) ground[i] = g; };
            const cx = (p.x0 + p.w / 2) * TILE, cy = (p.y0 + p.h / 2) * TILE;
            switch (p.use) {
                case 'forest': scatter(p, style.tree, rng, 5.5, 2.3, bi); scatter(p, style.yard, rng, 22, 2, bi); break;
                case 'slope': scatter(p, [['pine_b', 2], ['rock_a', 2], ['snowpile', 5], ['pine_a', 1]], rng, 13, 3.4, bi); break;
                case 'field': scatter(p, style.yard, rng, 14, 3, bi); break;
                case 'snowmen': scatter(p, [['snowman', 8], ['snowpile', 3], ['sled', 1], ['pine_b', 1]], rng, 11, 2.6, bi); break;
                case 'chalets': scatter(p, style.tree, rng, 14, 2.6, bi); scatter(p, style.yard, rng, 26, 2, bi); break;
                case 'park':
                    paint(G.GRASS);
                    scatter(p, style.tree, rng, 15, 3, bi);
                    scatter(p, [['bench', 3], ['bush', 5], ['bin', 1]], rng, 18, 2, bi);
                    tryPut('lamp_plaza', cx, cy, bi);
                    break;
                case 'garden':
                    paint(G.GRASS);
                    scatter(p, style.tree, rng, 17, 3, bi);
                    scatter(p, [['glowflower_a', 4], ['bush', 4], ['topiary_ball', 2], ['bench', 1]], rng, 13, 2.2, bi);
                    break;
                case 'flowers':
                    for (const i of p.tiles) {
                        const x = i % WT, y = (i / WT) | 0;
                        if (y % 3 === 0 && x % 2 === 0 && x % 14 < 10) tryPut(x % 14 === 8 && y % 2 ? 'glowflower_b' : (x + y) % 6 ? 'bush' : 'glowflower_a', x * TILE + 8, y * TILE + 12, bi);
                    }
                    break;
                case 'parking':
                    paint(G.PARKING);
                    bays(p.x0, p.y0, p.w, p.h);
                    scatter(p, [['cone', 3], ['bin', 1]], rng, 40, 3, bi);
                    break;
                case 'square':
                    paint(G.PLAZA);
                    if (!tryPut(rng.pick(b.region === 'neon' ? ['fountain', 'dice'] : ['fountain', 'statue']), cx, cy + 12, bi)) tryPut('lamp_plaza', cx, cy, bi);
                    scatter(p, [['bench', 4], ['planter', 3], ['bin', 1]], rng, 16, 2.4, bi);
                    break;
                case 'desert': scatter(p, style.tree, rng, 17, 3.6, bi); scatter(p, style.yard, rng, 24, 2.6, bi); break;
                case 'dunes': paint(G.SAND); scatter(p, [['skull', 2], ['cactus_b', 3], ['rock_a', 1], ['joshua', 1], ['roadsign', 1]], rng, 34, 4, bi); break;
                case 'pumps':
                    for (let y = p.y0 + 4; y < p.y0 + p.h - 1; y += 6) for (let x = p.x0 + 4 + (y % 4); x < p.x0 + p.w - 2; x += 8) {
                        if (plotOf[T(x, y)] === p.id && tryPut('pumpjack', x * TILE, y * TILE, bi, 8)) tryPut('barrel', x * TILE + 38, y * TILE + 4, bi);
                    }
                    scatter(p, [['barrel', 4], ['tyres', 1], ['cactus_b', 2]], rng, 30, 2.5, bi);
                    break;
                case 'containers': scatter(p, style.yard, rng, 26, 2, bi); break;
                // Raked gravel between the hedges, so that the way through reads as one
                case 'maze': paint(G.PATH); scatter(p, [['glowflower_a', 4], ['bench', 1], ['bush', 1]], rng, 24, 3, bi); break;
                case 'scrap': scatter(p, [[{ frost: 'snowpile', desert: 'cactus_b' }[b.region] || 'bush', 1]], rng, 8, 2, bi); break;
                default: scatter(p, style.yard, rng, p.use === 'yard' ? 11 : 15, 2.2, bi);
            }
        }
        // Areas from the plan that would otherwise lie bare
        for (const [what, x, y, w, h] of plans[bi].areas || []) {
            const tiles = [];
            const list = { sand: b.region === 'beach' ? [['deckchair', 5], ['parasol', 4], ['palm_b', 1], ['sandcastle', 0.4], ['surfboards', 0.6]] : null, plaza: [['bench', 3], ['planter', 2], ['bin', 1]], yard: style.yard, grass: b.region === 'garden' ? [['bush', 3], ['glowflower_a', 2]] : [['bush', 3], ['bench', 2], ['bin', 1]] }[what];
            if (!list || w * h < 40) continue;
            rect(b.bx * BT + x, b.by * BT + y, w, h, (tx, ty, i) => { if (use[i] === OPEN) tiles.push(i); });
            if (tiles.length) scatter({ tiles }, list.filter(([k]) => !PROPS[k].regions || PROPS[k].regions.includes('*') || PROPS[k].regions.includes(b.region)), rng, what === 'plaza' ? 30 : 20, 3, bi);
        }
    }

    // Main roads are lined with trees in even steps, so that you can feel which road is the big one
    function lineAvenues(b, bi) {
        const tree = STYLE[b.region].avenue;
        if (tree) for (const road of laid[bi].roads) {
            if (road.kind !== 'M') continue;
            let walked = 3;
            for (let i = 0; i < road.pts.length - (road.loop ? 0 : 1); i++) {
                const p = road.pts[i], q = road.pts[(i + 1) % road.pts.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
                if (!len) continue;
                const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
                for (; walked < len; walked += 5) for (const s of [1, -1]) {
                    const x = b.x + (p[0] + ux * walked - uy * s * 4.1) * TILE, y = b.y + (p[1] + uy * walked + ux * s * 4.1) * TILE + 3;
                    if (b.lamps.every((l) => Math.hypot(lamps[l].x - x, lamps[l].y - y) > 34)) tryPut(tree, x, y, bi);
                }
                walked -= len;
            }
        }
        // Traffic lights where a street meets a main road, a little way back from the corner
        if (['desert', 'garden', 'docks', 'frost'].includes(b.region)) return;
        const { nodes: pts, segs } = laid[bi];
        pts.forEach((p, n) => {
            const arms = segs.filter((s) => s.a === n || s.b === n);
            if (!arms.some((s) => s.kind === 'M') || arms.filter((s) => s.kind === 'S' || s.kind === 'M').length < 3 || !arms.some((s) => s.kind === 'S')) return;
            for (const [dx, dy] of [[7, 3.9], [-7, -3.9]]) tryPut('traffic_light', b.x + (p[0] + dx) * TILE, b.y + (p[1] + dy) * TILE, bi);
        });
    }

    // Street furniture along the outer pavement
    function dressKerbs(b, bi) {
        const style = STYLE[b.region], rng = rngs[bi];
        for (const road of laid[bi].roads) {
            if (road.kind !== 'M' && road.kind !== 'S') continue;
            const w = KIND[road.kind].w;
            let walked = rng.range(2, 6);
            for (let i = 0; i < road.pts.length - (road.loop ? 0 : 1); i++) {
                const p = road.pts[i], q = road.pts[(i + 1) % road.pts.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
                if (!len) continue;
                const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
                for (; walked < len; walked += rng.range(3.5, 8)) {
                    const s = rng.chance(0.5) ? 1 : -1, off = (w / 2 + 1.35) * TILE;
                    const x = b.x + (p[0] + ux * walked) * TILE - uy * s * off, y = b.y + (p[1] + uy * walked) * TILE + ux * s * off + 3;
                    const kind = rng.weighted(style.kerb);
                    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
                    if (!inside(tx, ty) || roadDist[T(tx, ty)] < 1.1 || ground[T(tx, ty)] === G.BRIDGE) continue;
                    if (b.lamps.some((l) => Math.hypot(lamps[l].x - x, lamps[l].y - y) < 18)) continue;
                    tryPut(kind, x, y, bi);
                }
                walked -= len;
            }
        }
    }

    // Little scenes that someone left behind: three or four things that belong together
    function tellStories(b, bi) {
        const list = STORIES[b.region] || [], rng = rngs[bi];
        let left = 5;
        for (const story of rng.shuffle([...list])) {
            for (let k = 0; k < 40 && left > 0; k++) {
                const tx = rng.int(4, BT - 5), ty = rng.int(5, BT - 4), i = T(b.bx * BT + tx, b.by * BT + ty);
                if (use[i] !== FREE && use[i] !== OPEN && use[i] !== PAVE) continue;
                const x = b.x + tx * TILE, y = b.y + ty * TILE;
                if (!story.every(([kind, dx, dy]) => room(kind, x + dx, y + dy, bi))) continue;
                if (story.some(([kind]) => PROPS[kind].light) && b.lamps.length > 66) break;
                for (const [kind, dx, dy] of story) put(kind, x + dx, y + dy, bi);
                left--;
                break;
            }
        }
    }

    // Water the ferry and the tug can follow
    function waterways() {
        const lane = (id, pts, loop = false) => ({ id, loop, pts: pts.map(([x, y]) => ({ x: Math.round(x * TILE), y: Math.round(y * TILE) })) });
        return [
            lane('tug', [[1.6, 3 * BT + 2], [1.6, 4.5 * BT], [1.6, 6 * BT - 2]]),
            lane('canal_west', [[3 * BT + 0.5, 3 * BT + 4], [3 * BT + 0.5, 6 * BT - 4]]),
            lane('canal_east', [[6 * BT + 0.5, 3 * BT + 4], [6 * BT + 0.5, 6 * BT - 4]]),
            lane('ferry', [[WT - 3, 3 * BT + 2], [WT - 3, 4.5 * BT], [WT - 3, 6 * BT - 2]]),
        ];
    }
}

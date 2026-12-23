// Finding your way: which street is this, how do I get there, can A see B.
import { WORLD, blockAt } from '../constants.js';
import { S } from '../world/types.js';
import { clamp } from './util.js';

const CELL = 128;
const W = Math.ceil(WORLD / CELL);
const SOLID_W = WORLD / 8;

export function createNav(sim, world) {
    const { nodes, edges } = world.graph;
    const n = nodes.length;
    const m = edges.length;

    // Edge geometry in flat arrays: these are read thousands of times a second
    const ax = new Float32Array(m), ay = new Float32Array(m), ux = new Float32Array(m), uy = new Float32Array(m);
    const len = new Float32Array(m), half = new Float32Array(m);
    const ea = new Int32Array(m), eb = new Int32Array(m);
    const gate = new Int32Array(m).fill(-1);
    edges.forEach((e, i) => {
        const a = nodes[e.a], b = nodes[e.b];
        const dx = b.x - a.x, dy = b.y - a.y;
        const l = Math.hypot(dx, dy) || 1;
        ax[i] = a.x; ay[i] = a.y; ux[i] = dx / l; uy[i] = dy / l;
        len[i] = l; half[i] = (e.width || 64) / 2;
        ea[i] = e.a; eb[i] = e.b;
    });

    // Which edges pass near each 128 px square
    const lists = Array.from({ length: W * W }, () => []);
    for (let i = 0; i < m; i++) {
        const steps = Math.ceil(len[i] / 32);
        for (let s = 0; s <= steps; s++) {
            const x = ax[i] + ux[i] * len[i] * s / steps, y = ay[i] + uy[i] * len[i] * s / steps;
            for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
                const cx = clamp(Math.floor((x + ox * 72) / CELL), 0, W - 1), cy = clamp(Math.floor((y + oy * 72) / CELL), 0, W - 1);
                const list = lists[cy * W + cx];
                if (list[list.length - 1] !== i && !list.includes(i)) list.push(i);
            }
        }
    }
    const listAt = (x, y) => lists[clamp(Math.floor(y / CELL), 0, W - 1) * W + clamp(Math.floor(x / CELL), 0, W - 1)];

    const near = { edge: -1, t: 0, off: 0, d: Infinity }; // off: signed distance to the right of a->b
    function tryEdge(i, x, y) {
        const dx = x - ax[i], dy = y - ay[i];
        const along = dx * ux[i] + dy * uy[i];
        const t = along < 0 ? 0 : along > len[i] ? len[i] : along;
        const ex = dx - ux[i] * t, ey = dy - uy[i] * t;
        const d = Math.sqrt(ex * ex + ey * ey);
        if (d < near.d) { near.edge = i; near.t = t; near.d = d; near.off = dy * ux[i] - dx * uy[i]; }
    }
    // Nearest street to a point. The result object is reused: read it at once.
    function nearest(x, y) {
        near.edge = -1; near.d = Infinity;
        const list = listAt(x, y);
        for (let k = 0; k < list.length; k++) tryEdge(list[k], x, y);
        if (near.edge < 0) for (let i = 0; i < m; i++) tryEdge(i, x, y);
        return near;
    }

    // Gates sit across an edge: closing one cuts that edge
    for (const g of world.gates) {
        const r = nearest(g.x, g.y);
        if (r.edge >= 0 && r.d < 40) gate[r.edge] = g.id;
    }

    // --- A* ---------------------------------------------------------------
    const cost = new Float32Array(n), from = new Int32Array(n), stamp = new Int32Array(n), done = new Int32Array(n);
    const heap = new Int32Array(m * 2 + 16), key = new Float32Array(m * 2 + 16);
    let hs = 0, run = 0;
    const push = (node, k) => {
        let i = hs++;
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (key[p] <= k) break;
            heap[i] = heap[p]; key[i] = key[p]; i = p;
        }
        heap[i] = node; key[i] = k;
    };
    const pop = () => {
        const top = heap[0];
        const node = heap[--hs], k = key[hs];
        let i = 0;
        for (;;) {
            let c = i * 2 + 1;
            if (c >= hs) break;
            if (c + 1 < hs && key[c + 1] < key[c]) c++;
            if (key[c] >= k) break;
            heap[i] = heap[c]; key[i] = key[c]; i = c;
        }
        heap[i] = node; key[i] = k;
        return top;
    };
    const passable = (e, gates) => !gates || gate[e] < 0 || sim.gateOpen(gate[e]);

    // salt: a number that makes each driver prefer slightly different streets, so a pack spreads out
    function route(x0, y0, x1, y1, { gates = true, salt = 0, points = true, max = 6000 } = {}) {
        const s = nearest(x0, y0), se = s.edge, st = s.t;
        const g = nearest(x1, y1), ge = g.edge, gt = g.t;
        if (se < 0 || ge < 0) return null;
        const gx = ax[ge] + ux[ge] * gt, gy = ay[ge] + uy[ge] * gt;
        if (se === ge && passable(se, gates && (st - len[se] / 2) * (gt - len[se] / 2) < 0)) {
            return [{ x: ax[se] + ux[se] * st, y: ay[se] + uy[se] * st }, { x: gx, y: gy }];
        }
        run++; hs = 0;
        const seed = (node, c) => {
            if (stamp[node] === run && cost[node] <= c) return;
            stamp[node] = run; cost[node] = c; from[node] = -1;
            push(node, c + Math.hypot(nodes[node].x - gx, nodes[node].y - gy) * 0.85);
        };
        // A gate in the middle of the start or goal street cuts it into two halves
        const cut = (e) => gates && gate[e] >= 0 && !sim.gateOpen(gate[e]);
        if (!cut(se) || st < len[se] / 2) seed(ea[se], st);
        if (!cut(se) || st >= len[se] / 2) seed(eb[se], len[se] - st);
        const okA = !cut(ge) || gt < len[ge] / 2, okB = !cut(ge) || gt >= len[ge] / 2;
        let best = Infinity, end = -1, count = 0;
        while (hs > 0 && count++ < max) {
            const k0 = key[0];
            if (k0 >= best) break;
            const u = pop();
            if (done[u] === run) continue;
            done[u] = run;
            if (okA && u === ea[ge] && cost[u] + gt < best) { best = cost[u] + gt; end = u; }
            if (okB && u === eb[ge] && cost[u] + len[ge] - gt < best) { best = cost[u] + len[ge] - gt; end = u; }
            const list = nodes[u].edges;
            for (let i = 0; i < list.length; i++) {
                const e = list[i];
                if (!passable(e, gates)) continue;
                const v = ea[e] === u ? eb[e] : ea[e];
                if (done[v] === run) continue;
                let w = len[e] * (edges[e].main ? 0.88 : 1);
                if (salt) w *= 1 + 0.45 * (((e * 7919 + salt * 104729) >>> 0) % 97) / 97;
                const c = cost[u] + w;
                if (stamp[v] === run && cost[v] <= c) continue;
                stamp[v] = run; cost[v] = c; from[v] = u;
                push(v, c + Math.hypot(nodes[v].x - gx, nodes[v].y - gy) * 0.85);
            }
        }
        if (end < 0) return null;
        const ids = [];
        for (let u = end; u >= 0; u = from[u]) ids.push(u);
        ids.reverse();
        if (!points) return ids;
        const out = [{ x: ax[se] + ux[se] * st, y: ay[se] + uy[se] * st }];
        for (const id of ids) out.push({ x: nodes[id].x, y: nodes[id].y });
        out.push({ x: gx, y: gy });
        return out;
    }

    // --- Sight --------------------------------------------------------------
    // Steps along the 8 px grid. mask: which kinds of solid block the line.
    function clear(x0, y0, x1, y1, wallsOnly) {
        const solid = sim.solid;
        const dx = x1 - x0, dy = y1 - y0;
        const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6);
        for (let i = 1; i <= steps; i++) {
            const x = x0 + dx * i / steps, y = y0 + dy * i / steps;
            if (x < 0 || y < 0 || x >= WORLD || y >= WORLD) return false;
            const s = solid[(y >> 3) * SOLID_W + (x >> 3)];
            if (s && (!wallsOnly || s === S.WALL)) return false;
        }
        return true;
    }
    const sees = (x0, y0, x1, y1) => clear(x0, y0, x1, y1, true);
    // Room for a car of half width r all the way?
    function drivable(x0, y0, x1, y1, r) {
        const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1;
        const px = -dy / l * r, py = dx / l * r;
        return clear(x0 + px, y0 + py, x1 + px, y1 + py, false) && clear(x0 - px, y0 - py, x1 - px, y1 - py, false);
    }
    // How far can I go in this direction before something solid?
    function ray(x, y, dx, dy, max) {
        const solid = sim.solid;
        for (let d = 4; d < max; d += 6) {
            const px = x + dx * d, py = y + dy * d;
            if (px < 0 || py < 0 || px >= WORLD || py >= WORLD) return d;
            if (solid[(py >> 3) * SOLID_W + (px >> 3)]) return d;
        }
        return max;
    }
    const solidAt = (x, y) => (x < 0 || y < 0 || x >= WORLD || y >= WORLD ? S.WALL : sim.solid[(y >> 3) * SOLID_W + (x >> 3)]);

    // Is a circle here free of anything solid?
    function free(x, y, r) {
        const x0 = (x - r) >> 3, x1 = (x + r) >> 3, y0 = (y - r) >> 3, y1 = (y + r) >> 3;
        if (x - r < 0 || y - r < 0 || x + r >= WORLD || y + r >= WORLD) return false;
        for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (sim.solid[cy * SOLID_W + cx]) return false;
        return true;
    }

    return { nodes, edges, ax, ay, ux, uy, len, half, ea, eb, gate, listAt, nearest, route, sees, drivable, ray, free, solidAt, passable, blockAt };
}

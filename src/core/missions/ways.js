// Finding the way from anywhere to anywhere. The simulation knows the streets; squares, yards and car parks are not
// streets, so the first and last stretch are felt out tile by tile until they meet one.
import { TILE, WORLD, WORLD_TILES as W } from '../constants.js';

const CELLS = WORLD / 8;
const LIMIT = 5000; // tiles looked at before giving up

export function createWays(sim, world) {
    const solid = () => sim.solid ?? world.solid;

    // Tiles a street runs through: that is where feeling about can stop
    const street = new Uint8Array(W * W);
    for (const e of world.graph.edges) {
        if (e.open) continue;
        const a = world.graph.nodes[e.a];
        const b = world.graph.nodes[e.b];
        const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10) || 1;
        for (let i = 0; i <= n; i++) street[((a.y + (b.y - a.y) * i / n) >> 4) * W + ((a.x + (b.x - a.x) * i / n) >> 4)] = 1;
    }

    const blocked = (s, x, y) => x < 0 || y < 0 || x >= WORLD || y >= WORLD || s[(y >> 3) * CELLS + (x >> 3)] !== 0;
    const roomy = (s, t) => {
        const c = (t % W) * 2;
        const r = ((t / W) | 0) * 2 * CELLS;
        return !(s[r + c] || s[r + c + 1] || s[r + CELLS + c] || s[r + CELLS + c + 1]);
    };

    // Could a car drive straight from a to b?
    function plain(a, b, half = 9) {
        const s = solid();
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        const nx = -(b.y - a.y) / (d || 1) * half;
        const ny = (b.x - a.x) / (d || 1) * half;
        const n = Math.ceil(d / 7);
        for (let i = 1; i <= n; i++) {
            const x = a.x + (b.x - a.x) * i / n;
            const y = a.y + (b.y - a.y) * i / n;
            if (blocked(s, x + nx, y + ny) || blocked(s, x - nx, y - ny) || blocked(s, x, y)) return false;
        }
        return true;
    }

    const from = new Int32Array(W * W);
    const seen = new Int32Array(W * W);
    let run = 0;
    const DIRS = [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1];
    // Shortest way over open ground from p to the nearest street, or to `goal` if that comes first
    function feel(p, goal) {
        const s = solid();
        const start = (p.y >> 4) * W + (p.x >> 4);
        const end = goal ? (goal.y >> 4) * W + (goal.x >> 4) : -1;
        run += 1;
        const queue = [start];
        seen[start] = run;
        from[start] = -1;
        for (let i = 0; i < queue.length && i < LIMIT; i++) {
            const t = queue[i];
            if (t === end || (street[t] && roomy(s, t))) {
                const pts = [];
                for (let u = t; u !== start && u >= 0; u = from[u]) pts.push({ x: (u % W) * TILE + 8, y: ((u / W) | 0) * TILE + 8 });
                pts.push({ x: p.x, y: p.y });
                return { pts: shorten(pts.reverse()), home: t === end };
            }
            for (let k = 0; k < 8; k++) {
                const u = t + DIRS[k];
                if (u < 0 || u >= W * W || seen[u] === run || !roomy(s, u)) continue;
                // No squeezing past corners
                if (k > 3 && !(roomy(s, t + (k === 4 || k === 6 ? 1 : -1)) && roomy(s, t + (k < 6 ? W : -W)))) continue;
                seen[u] = run;
                from[u] = t;
                queue.push(u);
            }
        }
        return null;
    }
    // Skips every point you can see past
    function shorten(pts) {
        const out = [pts[0]];
        let i = 0;
        while (i < pts.length - 1) {
            let j = Math.min(pts.length - 1, i + 14);
            while (j > i + 1 && !plain(pts[i], pts[j], 13)) j--;
            out.push(pts[j]);
            i = j;
        }
        return out;
    }

    // Leave out what you would only turn back for, as long as the short cut is really clear
    function trim(pts, p) {
        while (pts.length > 2) {
            const [a, b] = pts;
            const ux = a.x - p.x;
            const uy = a.y - p.y;
            const back = Math.hypot(ux, uy) < 12 || ux * (b.x - a.x) + uy * (b.y - a.y) < -0.5 * Math.hypot(ux, uy) * Math.hypot(b.x - a.x, b.y - a.y);
            if (!back || !plain(p, b)) break;
            pts.shift();
        }
        return pts;
    }

    function route(a, b) {
        const pts = sim.path(a.x, a.y, b.x, b.y, { gates: true });
        return pts?.length > 1 ? pts : null;
    }
    // The crossings you can see from here
    const crossings = (p) => world.graph.nodes.map((n) => ({ x: n.x, y: n.y, d: Math.hypot(n.x - p.x, n.y - p.y) }))
        .filter((n) => n.d < 340 && n.d > 1 && plain(p, n)).sort((m, n) => m.d - n.d).slice(0, 3);
    function streets(a, b) {
        const pts = route(a, b);
        if (pts) return pts;
        // On the last bit of a street that ends at a closed gate: that street does not count, so go by its open end
        for (const n of crossings(b)) {
            const way = route(a, n);
            if (way) return [...way, { x: b.x, y: b.y }];
        }
        for (const n of crossings(a)) {
            const way = route(n, b);
            if (way) return [{ x: a.x, y: a.y }, ...way];
        }
        return null;
    }

    // [{x, y}, ...] from a to b, or null when there is no way. Closed gates count as walls.
    function path(a, b) {
        if (Math.hypot(a.x - b.x, a.y - b.y) < 420 && plain(a, b)) return [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];
        let pts = streets(a, b);
        let head = [];
        let tail = [];
        // Off the street, with something between you and it?
        if (!pts || !plain(a, pts[0])) {
            const way = feel(a, b);
            if (way?.home) return [...way.pts, { x: b.x, y: b.y }];
            if (way) head = way.pts;
        }
        if (!pts || !plain(b, pts[pts.length - 1])) {
            const way = feel(b, null);
            if (way) tail = way.pts.reverse();
        }
        if (head.length || tail.length) pts = streets(head[head.length - 1] ?? a, tail[0] ?? b);
        if (!pts) return null;
        const mid = trim(pts.map((p) => ({ x: p.x, y: p.y })), head[head.length - 1] ?? a);
        const last = tail[0] ?? b;
        const all = trim(mid.reverse(), last).reverse();
        return [...head, ...all, ...tail];
    }

    return { path, plain };
}

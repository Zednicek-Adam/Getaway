// Getting about on foot: what stops you, what you can see past, and the way from here to there.
import { TILE } from '../constants.js';

export const dirOf = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > Math.abs(s) * 1.05 ? (c > 0 ? 'e' : 'w') : s > 0 ? 's' : 'n'; };

export function createNav(map, doors) {
    const { w, h, solid, tall } = map;
    const doorAt = new Map(doors.map((d) => [d.i, d]));
    const tileOf = (x, y) => { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); return tx < 0 || ty < 0 || tx >= w || ty >= h ? -1 : ty * w + tx; };
    // who: 'you' may not walk through locked doors, guards carry keys
    const stops = (i, keys) => {
        if (i < 0) return true;
        const d = doorAt.get(i);
        if (d) return d.kind === 'door' ? false : d.kind === 'vault' ? d.open < 0.9 : !(d.unlocked || (keys && d.kind !== 'vault'));
        return !!solid[i];
    };
    const free = (x, y, rx, ry, keys) => !stops(tileOf(x - rx, y - ry), keys) && !stops(tileOf(x + rx, y - ry), keys) && !stops(tileOf(x - rx, y + ry), keys) && !stops(tileOf(x + rx, y + ry), keys);

    // Move by (dx, dy), slide along walls, and slip round corners you only just catch. True if something stopped you
    function walk(o, dx, dy, keys = false) {
        const rx = o.rx ?? 4.5, ry = o.ry ?? 3.5;
        let hit = false;
        for (const [ax, step] of [['x', dx], ['y', dy]]) {
            if (!step) continue;
            const nx = ax === 'x' ? o.x + step : o.x, ny = ax === 'y' ? o.y + step : o.y;
            if (free(nx, ny, rx, ry, keys)) { o.x = nx; o.y = ny; continue; }
            hit = true;
            const other = ax === 'x' ? dy : dx;
            if (Math.abs(other) > Math.abs(step) * 0.5) continue;
            for (let s = 1; s <= 7; s++) {
                const up = ax === 'x' ? free(nx, o.y - s, rx, ry, keys) : free(o.x - s, ny, rx, ry, keys);
                const down = ax === 'x' ? free(nx, o.y + s, rx, ry, keys) : free(o.x + s, ny, rx, ry, keys);
                if (!up && !down) continue;
                const to = (up ? -1 : 1) * Math.min(Math.abs(step), s);
                if (ax === 'x' && free(o.x, o.y + to, rx, ry, keys)) o.y += to; else if (ax === 'y' && free(o.x + to, o.y, rx, ry, keys)) o.x += to;
                break;
            }
        }
        return hit;
    }

    const blind = (i) => { if (i < 0) return true; const d = doorAt.get(i); return d ? d.kind !== 'gate' && d.open < 0.5 : !!tall[i]; };
    // Is there anything between two points that hides one from the other?
    function clear(x0, y0, x1, y1, test = blind) {
        const l = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(l / 4);
        const from = tileOf(x0, y0), to = tileOf(x1, y1);
        for (let k = 1; k < n; k++) {
            const i = tileOf(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n);
            if (i !== from && i !== to && test(i)) return false;
        }
        return true;
    }
    const wall = (i) => { if (i < 0) return true; const d = doorAt.get(i); return d ? d.open < 0.5 && !(d.kind === 'gate') : !!tall[i]; };

    // The shortest walk, as points in the middle of tiles, corners cut where that is safe
    const from = new Int32Array(w * h), queue = new Int32Array(w * h);
    function path(x0, y0, x1, y1, keys = true) {
        let start = tileOf(x0, y0), goal = tileOf(x1, y1);
        if (start < 0 || goal < 0) return null;
        // The goal may stand on a desk or in a wall: go next to it
        if (stops(goal, keys)) {
            const tx = goal % w, ty = (goal / w) | 0;
            const opts = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => ({ i: tx + a < 0 || ty + b < 0 || tx + a >= w || ty + b >= h ? -1 : (ty + b) * w + tx + a, d: Math.hypot((tx + a + 0.5) * TILE - x0, (ty + b + 0.5) * TILE - y0) }))
                .filter((o) => o.i >= 0 && !stops(o.i, keys));
            for (const o of opts.sort((a, b) => a.d - b.d)) { const p = path(x0, y0, (o.i % w + 0.5) * TILE, (((o.i / w) | 0) + 0.5) * TILE, keys); if (p) return p; }
            return null;
        }
        if (stops(start, keys)) {
            const near = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1].map((d) => start + d).find((i) => i >= 0 && i < w * h && !stops(i, keys));
            if (near === undefined) return null;
            start = near;
        }
        from.fill(-1);
        from[start] = start;
        let head = 0, tail = 0;
        queue[tail++] = start;
        while (head < tail && from[goal] < 0) {
            const i = queue[head++], x = i % w;
            for (const [d, ok] of [[1, x < w - 1], [-1, x > 0], [w, i + w < w * h], [-w, i >= w]]) {
                const j = i + d;
                if (!ok || from[j] >= 0 || stops(j, keys)) continue;
                from[j] = i; queue[tail++] = j;
            }
        }
        if (from[goal] < 0) return null;
        const cells = [];
        for (let i = goal; ; i = from[i]) { cells.push({ x: (i % w + 0.5) * TILE, y: (((i / w) | 0) + 0.5) * TILE }); if (i === start) break; }
        cells.reverse();
        const out = [];
        let a = { x: x0, y: y0 };
        for (let k = 0; k < cells.length;) {
            let far = k;
            for (let j = Math.min(cells.length - 1, k + 7); j > k; j--) if (wide(a, cells[j], keys)) { far = j; break; }
            out.push(cells[far]);
            a = cells[far];
            k = far + 1;
        }
        return out;
    }
    // Room for a body all the way along a straight line
    function wide(a, b, keys) {
        const l = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(l / 5);
        for (let k = 0; k <= n; k++) if (!free(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, 5, 4, keys)) return false;
        return true;
    }
    return { tileOf, stops, free, walk, clear, path, wall, doorAt, wide };
}

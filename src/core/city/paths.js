// Finding the way on the street grid.
import { CELLS, DX, DY, opposite, cellIndex } from '../constants.js';

const N = CELLS * CELLS;
const queue = new Int32Array(N * 4);

// Steps from every cell to a target, for whoever may use the cells open(index) allows
export function distances(links, tx, ty, open, out = new Uint16Array(N)) {
    out.fill(65535);
    let head = 0, tail = 0;
    const start = cellIndex(tx, ty);
    out[start] = 0;
    queue[tail++] = start;
    while (head < tail) {
        const i = queue[head++], x = i % CELLS, y = (i / CELLS) | 0, next = out[i] + 1;
        for (let d = 0; d < 4; d++) {
            const nx = x + DX[d], ny = y + DY[d];
            if (nx < 0 || ny < 0 || nx >= CELLS || ny >= CELLS) continue;
            const j = ny * CELLS + nx;
            // Walk against the arrows: can one drive from j to i?
            if (out[j] <= next || !(links[j] & (1 << opposite(d))) || !open(j)) continue;
            out[j] = next;
            queue[tail++] = j;
        }
    }
    return out;
}

// The shortest drive to a target without turning round in the road unless there is no other way.
// Returns the cells from the start on, the start included.
const from = new Int32Array(N * 4);
export function route(links, sx, sy, dir, tx, ty, open, { turnFirst = false } = {}) {
    const goal = cellIndex(tx, ty), start = cellIndex(sx, sy) * 4 + dir;
    if (cellIndex(sx, sy) === goal) return [{ x: sx, y: sy }];
    from.fill(-1);
    from[start] = start;
    let head = 0, tail = 0;
    queue[tail++] = start;
    while (head < tail) {
        const s = queue[head++], i = s >> 2, back = opposite(s & 3), x = i % CELLS, y = (i / CELLS) | 0;
        for (let d = 0; d < 4; d++) {
            if (!(links[i] & (1 << d)) || (d === back && !(turnFirst && s === start) && links[i] !== 1 << d)) continue;
            const nx = x + DX[d], ny = y + DY[d], j = ny * CELLS + nx, q = j * 4 + d;
            if (from[q] >= 0 || !open(j)) continue;
            from[q] = s;
            if (j === goal) {
                const out = [];
                for (let k = q; ; k = from[k]) { out.push({ x: (k >> 2) % CELLS, y: ((k >> 2) / CELLS) | 0 }); if (k === start) break; }
                return out.reverse();
            }
            queue[tail++] = q;
        }
    }
    return turnFirst ? null : route(links, sx, sy, dir, tx, ty, open, { turnFirst: true });
}

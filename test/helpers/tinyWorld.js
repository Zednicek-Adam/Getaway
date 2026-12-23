// A small plain city with the same shapes as buildWorld(): 3 x 3 blocks in the
// south-west corner, straight streets, square houses. Quick to build and the same
// every time, so driving can be tested without the real map.
import { BLOCK, BLOCK_TILES, GRID, WORLD_TILES, blockIndex } from '../../src/core/constants.js';
import { G, S } from '../../src/core/world/types.js';
import { regionOfBlock } from '../../src/content/regions.js';

const N = WORLD_TILES, SN = N * 2;
// Street middle lines inside a block, in tiles, and how wide they are
const LINES = [[10, 6], [32, 4], [54, 5]];

export function tinyWorld({ x0 = 0, y0 = 6, w = 3, h = 3, ice = null, plaza = [1, 7] } = {}) {
    const ground = new Uint8Array(N * N), mark = new Uint8Array(N * N), height = new Uint8Array(N * N);
    const solid = new Uint8Array(SN * SN).fill(S.WALL);
    const nodes = [], edges = [], props = [], lamps = [], gates = [], buildings = [];
    const setSolid = (tx, ty, v) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) solid[(ty * 2 + j) * SN + tx * 2 + i] = v; };
    const inside = (bx, by) => bx >= x0 && by >= y0 && bx < x0 + w && by < y0 + h;

    const T0 = x0 * BLOCK_TILES, U0 = y0 * BLOCK_TILES, TW = w * BLOCK_TILES, UH = h * BLOCK_TILES;
    const xs = [], ys = [];
    for (let b = 0; b < w; b++) for (const [c, wd] of LINES) xs.push([T0 + b * BLOCK_TILES + c, wd]);
    for (let b = 0; b < h; b++) for (const [c, wd] of LINES) ys.push([U0 + b * BLOCK_TILES + c, wd]);
    const X0 = xs[0][0] - 3, X1 = xs[xs.length - 1][0] + 3, Y0 = ys[0][0] - 3, Y1 = ys[ys.length - 1][0] + 3;
    const street = (tx, ty, t) => {
        if (tx < T0 + 1 || ty < U0 + 1 || tx >= T0 + TW - 1 || ty >= U0 + UH - 1) return;
        const i = ty * N + tx;
        if (t === G.SIDEWALK && ground[i]) return;
        ground[i] = t; setSolid(tx, ty, 0);
    };
    for (const pass of [G.SIDEWALK, G.ROAD]) {
        const extra = pass === G.SIDEWALK ? 2 : 0;
        for (const [c, wd] of xs) for (let ty = Y0 - extra; ty < Y1 + extra; ty++) for (let k = -Math.ceil(wd / 2) - extra; k < Math.floor(wd / 2) + extra; k++) street(c + k, ty, pass);
        for (const [c, wd] of ys) for (let tx = X0 - extra; tx < X1 + extra; tx++) for (let k = -Math.ceil(wd / 2) - extra; k < Math.floor(wd / 2) + extra; k++) street(tx, c + k, pass);
    }
    if (plaza && inside(...plaza)) {
        const px = plaza[0] * BLOCK_TILES + 14, py = plaza[1] * BLOCK_TILES + 14;
        for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) { ground[(py + j) * N + px + i] = ground[(py + j) * N + px + i] || G.PLAZA; setSolid(px + i, py + j, 0); }
    }
    if (ice) for (let j = 0; j < BLOCK_TILES; j++) for (let i = 0; i < BLOCK_TILES; i++) { const k = (ice[1] * BLOCK_TILES + j) * N + ice[0] * BLOCK_TILES + i; if (ground[k] === G.ROAD) ground[k] = G.ICE; }
    for (let i = 0; i < N * N; i++) if (!ground[i]) height[i] = 50;

    const mid = ([c, wd]) => (c + (wd % 2 ? -0.5 : 0)) * 16;
    const id = (i, j) => j * xs.length + i;
    ys.forEach((y, j) => xs.forEach((x, i) => {
        const px = mid(x), py = mid(y);
        nodes.push({ id: id(i, j), x: px, y: py, block: blockIndex(Math.floor(px / BLOCK), Math.floor(py / BLOCK)), edges: [] });
    }));
    const link = (a, b, wd) => {
        const A = nodes[a], B = nodes[b], e = { id: edges.length, a, b, len: Math.hypot(A.x - B.x, A.y - B.y), width: wd * 16, main: wd >= 6, surface: G.ROAD };
        e.block = blockIndex(Math.floor((A.x + B.x) / 2 / BLOCK), Math.floor((A.y + B.y) / 2 / BLOCK));
        edges.push(e); A.edges.push(e.id); B.edges.push(e.id);
        if (A.block !== B.block) {
            const vertical = A.y === B.y;       // the barrier runs north-south across an east-west street
            const line = vertical ? Math.ceil(Math.max(A.x, B.x) / BLOCK - 1) * BLOCK : Math.ceil(Math.max(A.y, B.y) / BLOCK - 1) * BLOCK;
            const gx = vertical ? line : A.x, gy = vertical ? A.y : line, cells = [];
            const r = (wd * 16) / 2 + 40;
            for (let k = -r; k < r; k += 8) for (const o of [-8, 0]) {
                const cx = Math.floor((vertical ? gx + o : gx + k) / 8), cy = Math.floor((vertical ? gy + k : gy + o) / 8);
                const c = cy * SN + cx;
                if (!solid[c]) cells.push(c);
            }
            gates.push({ id: gates.length, a: A.block, b: B.block, x: gx, y: gy, vertical, width: wd * 16, cells });
        }
    };
    ys.forEach((y, j) => xs.forEach((x, i) => {
        if (i + 1 < xs.length) link(id(i, j), id(i + 1, j), y[1]);
        if (j + 1 < ys.length) link(id(i, j), id(i, j + 1), x[1]);
    }));
    for (const g of gates) for (const c of g.cells) solid[c] = S.GATE;

    const prop = (kind, x, y) => props.push({ id: props.length, kind, x, y, block: blockIndex(Math.floor(x / BLOCK), Math.floor(y / BLOCK)), v: 0, broken: false });
    for (const e of edges) {
        const A = nodes[e.a], B = nodes[e.b], ux = (B.x - A.x) / e.len, uy = (B.y - A.y) / e.len;
        for (let t = 90, k = 0; t < e.len - 80; t += 110, k++) {
            const s = k % 2 ? 1 : -1, off = e.width / 2 + 20;
            const x = A.x + ux * t - uy * off * s, y = A.y + uy * t + ux * off * s;
            prop('lamp_old', x, y);
            lamps.push({ id: lamps.length, x, y, z: 38, color: [1, 0.7, 0.3], radius: 120, intensity: 1, block: e.block, mains: true, prop: props.length - 1 });
            if (k % 3 === 1) prop('bin', x + ux * 24, y + uy * 24);
        }
    }

    const blocks = Array.from({ length: GRID * GRID }, (_, i) => {
        const bx = i % GRID, by = Math.floor(i / GRID), x = bx * BLOCK, y = by * BLOCK;
        const mine = nodes.filter((n) => n.block === i), spots = {};
        if (mine.length) {
            const at = (n, a = 0) => ({ x: n.x, y: n.y, a });
            Object.assign(spots, { job: at(mine[4]), plaza: plaza && plaza[0] === bx && plaza[1] === by ? { x: x + 21 * 16, y: y + 21 * 16, a: 0 } : at(mine[4]), nw: at(mine[0]), ne: at(mine[2]), sw: at(mine[6]), se: at(mine[8]), lotA: at(mine[1]), lotB: at(mine[3]), lotC: at(mine[5]), alley: at(mine[7]) });
            for (let k = 0; k < 10; k++) spots[`road${k}`] = at(mine[k % 9]);
        }
        return { i, bx, by, region: regionOfBlock(bx, by), x, y, cx: x + BLOCK / 2, cy: y + BLOCK / 2, name: `Block ${bx},${by}`, role: 'side', order: 0, spots, neighbours: [], gates: gates.filter((g) => g.a === i || g.b === i).map((g) => g.id), lamps: lamps.filter((l) => l.block === i).map((l) => l.id), nodes: mine.map((n) => n.id) };
    });
    const garage = nodes[id(3, 6)];
    return {
        ground, mark, solid, height, blocks, buildings, props, lamps, gates, graph: { nodes, edges }, ramps: [],
        landmarks: { garage: { x: garage.x, y: garage.y, block: garage.block, building: 0 } }, bounds: { x0: x0 * BLOCK, y0: y0 * BLOCK, x1: (x0 + w) * BLOCK, y1: (y0 + h) * BLOCK },
    };
}

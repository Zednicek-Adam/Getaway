// Questions about the city. All of them are cheap enough to ask every frame.
import { TILE, BLOCK, WORLD, WORLD_TILES as WT, blockAt, blockIndex } from '../constants.js';
import { S } from './types.js';

const CW = WT * 2;
const clampT = (v) => Math.max(0, Math.min(WT - 1, Math.floor(v / TILE)));

export const groundAt = (world, x, y) => world.ground[clampT(y) * WT + clampT(x)];
export const markAt = (world, x, y) => world.mark[clampT(y) * WT + clampT(x)];
export const heightAt = (world, x, y) => world.height[clampT(y) * WT + clampT(x)];
export function solidAt(world, x, y) {
    if (x < 0 || y < 0 || x >= WORLD || y >= WORLD) return S.LOW;
    return world.solid[(y >> 3) * CW + (x >> 3)];
}
export const blockOf = (world, x, y) => world.blocks[blockAt(x, y)];
export const spot = (world, bx, by, name) => world.blocks[blockIndex(bx, by)].spots[name];

// Which edges and nodes pass through each block, built once per world
const caches = new WeakMap();
function cacheOf(world) {
    let c = caches.get(world.graph);
    if (c && c.n === world.graph.edges.length) return c;
    const { nodes, edges } = world.graph;
    c = { n: edges.length, edges: world.blocks.map(() => []) };
    for (const e of edges) {
        const a = nodes[e.a], b = nodes[e.b];
        for (const bi of new Set([e.block, blockAt(a.x, a.y), blockAt(b.x, b.y)])) c.edges[bi].push(e);
    }
    caches.set(world.graph, c);
    return c;
}

function around(x, y) {
    const bx = Math.max(0, Math.min(8, Math.floor(x / BLOCK))), by = Math.max(0, Math.min(8, Math.floor(y / BLOCK)));
    const out = [];
    for (let j = Math.max(0, by - 1); j <= Math.min(8, by + 1); j++) for (let i = Math.max(0, bx - 1); i <= Math.min(8, bx + 1); i++) out.push(blockIndex(i, j));
    return out;
}

// The closest point in the middle of a road. a = direction from edge.a to edge.b, t = 0..1 along it.
// Give a block to look only at the roads inside it.
export function nearestRoadPoint(world, x, y, block = -1) {
    const { nodes } = world.graph, c = cacheOf(world);
    let best = null, d2 = Infinity;
    for (const bi of block >= 0 ? [block] : around(x, y)) for (const e of c.edges[bi]) {
        if (e.open || (block >= 0 && e.block !== block)) continue;
        const a = nodes[e.a], b = nodes[e.b], dx = b.x - a.x, dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
        const px = a.x + dx * t, py = a.y + dy * t, q = (px - x) ** 2 + (py - y) ** 2;
        if (q < d2) { d2 = q; best = { x: px, y: py, a: Math.atan2(dy, dx), edge: e.id, t }; }
    }
    return best;
}

export function nearestNode(world, x, y) {
    const { nodes } = world.graph;
    let best = null, d2 = Infinity;
    for (const bi of around(x, y)) for (const id of world.blocks[bi].nodes) {
        const q = (nodes[id].x - x) ** 2 + (nodes[id].y - y) ** 2;
        if (q < d2) { d2 = q; best = nodes[id]; }
    }
    return best;
}

// Can one point see the other? Only buildings are in the way
export function lineOfSight(world, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 7));
    for (let i = 0; i <= n; i++) if (solidAt(world, ax + dx * i / n, ay + dy * i / n) === S.WALL) return false;
    return true;
}

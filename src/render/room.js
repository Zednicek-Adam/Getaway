// Inside: the same renderer, but the ground is a floor plan and what never moves is walls and counters.
import { TILE } from '../core/constants.js';
import { T } from '../core/foot/map.js';

const WALL = 40;    // how high walls stand in the shadow map: over every lamp and head
const COUNTER = 9;

const KIND = { pave: 1, yard: 15, water: 7, grass: 8 };

// room: what the content says, map: what readRoom() made of it
export function createRoomWorld(room, map) {
    const n = Math.max(map.w, map.h), size = n * TILE;
    const ground = new Uint8Array(n * n), height = new Uint8Array(n * n);
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
        const k = map.kind[y * map.w + x], o = y * n + x;
        ground[o] = KIND[map.floor[y * map.w + x]] ?? 0;
        height[o] = k === T.WALL ? WALL : k === T.COUNTER ? COUNTER : 0;
    }
    return { kind: 'room', tiles: n, blockSize: size, ground, height, room, map, lamps: lampsOf(room, map), bounds: { x0: 0, y0: 0, x1: map.W, y1: map.H } };
}

// Every room gets its own ceiling lights: one in the middle of a small one, a row of them in a hall
function lampsOf(room, map) {
    const { w, h, kind } = map, seen = new Uint8Array(w * h), out = [];
    const spec = { gap: 6, z: 36, color: [1, 0.86, 0.62], radius: 118, intensity: 0.6, ...room.lamp };
    const open = (i) => kind[i] === T.FLOOR || kind[i] === T.COUNTER;
    for (let s = 0; s < w * h; s++) {
        if (seen[s] || !open(s)) continue;
        const cells = [];
        const todo = [s];
        seen[s] = 1;
        while (todo.length) {
            const i = todo.pop();
            cells.push(i);
            for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && !seen[j] && open(j) && Math.abs(j % w - i % w) < 2) { seen[j] = 1; todo.push(j); }
        }
        const xs = cells.map((i) => i % w), ys = cells.map((i) => (i / w) | 0);
        const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1;
        const nx = Math.max(1, Math.round((x1 - x0) / spec.gap)), ny = Math.max(1, Math.round((y1 - y0) / spec.gap));
        const inside = new Set(cells);
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
            const x = x0 + (i + 0.5) * (x1 - x0) / nx, y = y0 + (j + 0.5) * (y1 - y0) / ny, c = Math.floor(y) * w + Math.floor(x);
            if (!inside.has(c)) continue;
            const look = room.lampOn?.[map.floor[c]];
            if (look === null) continue;
            out.push({ ...spec, ...look, x: x * TILE, y: y * TILE, block: 0, mains: true });
        }
    }
    for (const l of room.lamps ?? []) out.push({ ...spec, ...l, x: l.x * TILE, y: l.y * TILE, block: 0, mains: l.mains !== false });
    return out;
}

export function roomGround(world, atlas) {
    const { map, tiles: n } = world, tiles = {}, at = new Map();
    let page = null, k = 0;
    for (const [name, f] of atlas.families.inside) if (name.startsWith('f_')) { tiles[name] = f.r; page = f.page; at.set(name, ++k); }
    const base = new Uint16Array(n * n), over = new Uint16Array(n * n);
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
        const f = map.floor[y * map.w + x];
        if (f) base[y * n + x] = at.get(`f_${f}_${(x & 1) + (y & 1) * 2}`) ?? 0;
    }
    return { tiles, page, idx: { base, over } };
}

export function buildRoomScene(world, atlas) {
    const { map, room } = world, list = [];
    const wallish = (x, y) => { const k = map.at(x, y); return k === T.WALL || k === T.GLASS; };
    const mask = (x, y, is) => (is(x, y - 1) ? 1 : 0) | (is(x + 1, y) ? 2 : 0) | (is(x, y + 1) ? 4 : 0) | (is(x - 1, y) ? 8 : 0);
    const add = (x, y, name) => {
        const hit = atlas.find('inside', name);
        if (hit) list.push({ type: 'wall', hit, x: x * TILE, y: (y + 1) * TILE - 1, sort: (y + 1) * TILE - 1, block: 0, seed: ((x * 7 + y * 13) % 17) / 17 });
    };
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
        const k = map.at(x, y), style = room.walls ?? 'plaster';
        if (k === T.WALL) add(x, y, `w_${style}_${mask(x, y, wallish)}`);
        else if (k === T.GLASS) add(x, y, `g_${style}_${mask(x, y, wallish)}`);
        else if (k === T.COUNTER) add(x, y, `counter_${mask(x, y, (a, b) => map.at(a, b) === T.COUNTER)}`);
    }
    const inside = (o, x0, y0, x1, y1) => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1;
    const pick = (items) => ({ each(x0, y0, x1, y1, fn) { for (const o of items) if (inside(o, x0, y0, x1, y1)) fn(o); } });
    return { things: pick(list), lamps: pick(world.lamps.map((l, i) => ({ ...l, seed: (i * 0.618) % 1 }))), gates: [], world };
}

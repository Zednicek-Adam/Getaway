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
    return { kind: 'room', tiles: n, blockSize: size, ground, height, room, map, bounds: { x0: 0, y0: 0, x1: map.W, y1: map.H } };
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
        if (hit) list.push({ type: 'wall', hit, x: x * TILE, y: (y + 1) * TILE - 1, sort: (y + 1) * TILE - 1, block: 0, seed: 0.5 });     // one number for all: walls get an outline together, not tile by tile
    };
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
        const k = map.at(x, y), style = room.walls ?? 'plaster';
        if (k === T.WALL) add(x, y, `w_${style}_${mask(x, y, wallish)}`);
        else if (k === T.GLASS) add(x, y, `g_${style}_${mask(x, y, wallish)}`);
        else if (k === T.COUNTER) add(x, y, `counter_${mask(x, y, (a, b) => map.at(a, b) === T.COUNTER)}`);
    }
    const inside = (o, x0, y0, x1, y1) => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1;
    const pick = (items) => ({ each(x0, y0, x1, y1, fn) { for (const o of items) if (inside(o, x0, y0, x1, y1)) fn(o); } });
    return { things: pick(list), lamps: pick([]), gates: [], world };
}

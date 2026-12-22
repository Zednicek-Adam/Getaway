import * as THREE from 'three';
import { TILE } from '../core/mapgen';
import { makeRng } from '../core/rng';
import { Builder, solidMaterial } from './builder';
import { KERB } from './ground';

// Dresses every lot. The camera looks down from the south, so a building
// hides the street behind it: anything with a road to its north stays low,
// and height is saved for the middle of the blocks.

const CHUNK = 11;
const NEON = ['#ff3d7f', '#35e0ff', '#ffb52e', '#8b6bff', '#4dffa0'];

export function buildProps(map) {
    const look = map.region.look;
    const N = map.size;
    const chunks = new Map();
    const at = (x, y) => {
        const k = `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`;
        if (!chunks.has(k)) chunks.set(k, new Builder());
        return chunks.get(k);
    };
    const ctx = { map, look, at, lamps: [], rng: makeRng(map.seed ^ 0x77123), night: look.night };

    streetLamps(ctx);
    const style = STYLES[map.region.id];
    for (const lot of carveLots(map, ctx.rng, style.big)) style.lot(ctx, lot);
    style.extra?.(ctx);
    outskirts(ctx, style);
    landmarks(ctx);

    const group = new THREE.Group();
    const mat = solidMaterial({ cutout: true, windows: true });
    for (const b of chunks.values()) {
        if (b.empty) continue;
        const m = new THREE.Mesh(b.geometry(), mat);
        m.castShadow = m.receiveShadow = true;
        group.add(m);
    }
    group.userData.dispose = () => mat.dispose();
    return { group, lamps: ctx.lamps, mat, N };
}

// Rectangular lots over the free land, with what's around each
function carveLots(map, rng, big) {
    const N = map.size;
    const taken = new Set();
    const free = (x, y) => map.get(x, y) === TILE.LAND && !taken.has(`${x},${y}`);
    const lots = [];
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            if (!free(x, y)) continue;
            let w = 1, h = 1;
            if (rng.chance(big) && free(x + 1, y)) w = 2;
            if (rng.chance(big) && free(x, y + 1) && (w === 1 || free(x + 1, y + 1))) h = 2;
            for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) taken.add(`${x + i},${y + j}`);
            let toRoad = 99, north = 99, rail = false;
            for (let d = 1; d < 5 && north === 99; d++) for (let i = 0; i < w; i++) if (map.isRoad(x + i, y - d) || map.isRail(x + i, y - d)) north = d;
            for (let r = 1; r < 6 && toRoad === 99; r++) {
                for (let j = -r; j < h + r; j++) for (let i = -r; i < w + r; i++) if (map.isRoad(x + i, y + j)) toRoad = Math.min(toRoad, r);
            }
            for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (map.isRail(x + i, y + j)) rail = true;
            lots.push({
                x, y, w, h, north, toRoad, rail,
                cx: x + w / 2, cz: y + h / 2,
                south: map.isRoad(x, y + h) || map.isRoad(x + w - 1, y + h),
            });
        }
    }
    return lots;
}

const cap = (lot, high) => (lot.north === 1 ? Math.min(high, 0.72) : lot.north === 2 ? Math.min(high, 1.7) : high);

// --- shared bits ------------------------------------------------------------

function streetLamps({ map, at, lamps, look, rng }) {
    for (const { x, y } of map.roadCells()) {
        if ((x * 7 + y * 13) % 4 !== 0 || map.get(x, y) !== TILE.ROAD) continue;
        const side = [[0, -1], [0, 1], [-1, 0], [1, 0]].find(([dx, dy]) => map.get(x + dx, y + dy) === TILE.LAND);
        if (!side) continue;
        const [dx, dy] = side;
        const lx = x + 0.5 + dx * 0.57, lz = y + 0.5 + dy * 0.57;
        const b = at(x, y);
        const pole = { desert: '#7a5a3e', snow: '#4a5068', terminus: '#c89a3c' }[map.region.id] ?? '#3a3c50';
        b.box(lx, KERB, lz, 0.05, 0.62, 0.05, pole);
        b.box(lx - dx * 0.1, 0.66, lz - dy * 0.1, 0.07 + Math.abs(dx) * 0.16, 0.04, 0.07 + Math.abs(dy) * 0.16, pole);
        b.box(lx - dx * 0.17, 0.62, lz - dy * 0.17, 0.09, 0.05, 0.09, look.lamp, { glow: look.night > 0.2 ? 1 : 0.2 });
        if (look.night > 0.2) lamps.push({ x: x + 0.5 + dx * 0.3, y: y + 0.5 + dy * 0.3, r: 1.7, color: look.lamp, power: 0.5 * look.night });
        if (rng.chance(0.12)) b.box(lx + dy * 0.3, KERB, lz + dx * 0.3, 0.1, 0.16, 0.1, '#d8433c', { top: '#f0685c' });
    }
}

function tree(b, x, z, rng, kind = 'round', s = 1) {
    const h = rng.range(0.8, 1.15) * s;
    if (kind === 'pine' || kind === 'snowpine') {
        const c = kind === 'pine' ? ['#2c5a48', '#356b54', '#417e60'] : ['#3d6a63', '#4c7c74', '#5f9187'];
        b.cyl(x, KERB, z, 0.05, 0.04, 0.16, '#5a4030', { n: 5 });
        for (let i = 0; i < 3; i++) {
            const y = KERB + 0.12 + i * 0.22 * h, r = (0.3 - i * 0.075) * s;
            b.cyl(x, y, z, r, 0.02, 0.36 * h, c[i], { n: 6 });
            if (kind === 'snowpine') b.cyl(x, y + 0.16 * h, z, r * 0.62, 0.01, 0.22 * h, '#eef6ff', { n: 6 });
        }
        return;
    }
    const c = rng.pick(kind === 'autumn' ? ['#b8592e', '#c9762f', '#a8452f'] : kind === 'gold' ? ['#c9a13a', '#b38a34'] : ['#3f7d4e', '#4b8f59', '#357049']);
    b.cyl(x, KERB, z, 0.05, 0.04, 0.22 * h, '#5e4433', { n: 5 });
    b.cyl(x, KERB + 0.18 * h, z, 0.17 * s, 0.25 * s, 0.16 * h, c, { n: 7 });
    b.cyl(x, KERB + 0.34 * h, z, 0.25 * s, 0.1 * s, 0.22 * h, c, { n: 7 });
}

function parkedCar(b, x, z, rot, rng) {
    const c = rng.pick(['#8f3f45', '#3f6a92', '#c9c2b0', '#4d5a4c', '#c08a3a', '#56566e']);
    b.at(x, KERB, z, rot);
    b.box(0, 0.06, 0, 0.6, 0.11, 0.3, c);
    b.box(-0.03, 0.17, 0, 0.32, 0.1, 0.26, '#20283a', { taper: 0.18, top: c });
    b.home();
}

function roofKit(b, lot, y, w, d, rng) {
    const n = rng.int(1, 3);
    for (let i = 0; i < n; i++) {
        const x = lot.cx + rng.range(-0.3, 0.3) * w, z = lot.cz + rng.range(-0.3, 0.3) * d;
        const k = rng.int(0, 3);
        if (k === 0) b.box(x, y, z, 0.2, 0.1, 0.16, '#8e90a0', { top: '#a5a8b8' });
        else if (k === 1) {
            for (const [dx, dz] of [[-0.07, -0.07], [0.07, 0.07], [-0.07, 0.07], [0.07, -0.07]]) b.box(x + dx, y, z + dz, 0.02, 0.12, 0.02, '#4a3a34');
            b.cyl(x, y + 0.12, z, 0.12, 0.12, 0.18, '#8a5a3e', { n: 8 });
            b.cyl(x, y + 0.3, z, 0.14, 0.01, 0.08, '#5e3f30', { n: 8 });
        } else if (k === 2) b.box(x, y, z, 0.03, 0.35, 0.03, '#6a6c80');
        else b.box(x, y, z, 0.26, 0.05, 0.2, '#5b5e72', { top: '#6d7188' });
    }
}

// Buildings outside the map's edge so the view never runs out of world
function outskirts(ctx, style) {
    const { map, rng } = ctx;
    const N = map.size;
    for (let y = -9; y < N + 9; y++) {
        for (let x = -11; x < N + 11; x++) {
            if (map.inBounds(x, y)) continue;
            if (map.region.gen.sea && y >= N - 6) continue;
            if (rng.chance(style.outDensity ?? 0.4)) style.out(ctx, x + 0.5, y + 0.5);
        }
    }
}

// --- the city -----------------------------------------------------------------

const CITY_WALLS = ['#4a4a72', '#5a4668', '#3f5570', '#6a4a5a', '#54506e', '#3c4a5e'];
const CITY_SHOPS = ['#7a4a62', '#4a6a7a', '#7a6248', '#5c5a86', '#4d7466'];

function tower(ctx, lot, high, { walls = CITY_WALLS, style, trim } = {}) {
    const { rng, at, lamps, night } = ctx;
    const b = at(lot.x, lot.y);
    const color = rng.pick(walls);
    const w = lot.w - 0.3, d = lot.h - 0.3;
    const h = cap(lot, high);
    const o = { win: style ?? rng.int(1, 3), seed: rng.next(), top: trim ?? shadeHex(color, 0.72) };
    b.box(lot.cx, KERB, lot.cz, w, h, d, color, o);
    b.box(lot.cx, KERB + h, lot.cz, w + 0.04, 0.05, d + 0.04, shadeHex(color, 1.25), { top: shadeHex(color, 0.62) });
    let top = KERB + h + 0.05;
    if (h > 1.9 && rng.chance(0.6)) {
        const h2 = h * rng.range(0.25, 0.45);
        b.box(lot.cx, top, lot.cz, w * 0.66, h2, d * 0.66, color, o);
        top += h2;
        if (rng.chance(0.5)) {
            b.box(lot.cx, top, lot.cz, 0.04, 0.7, 0.04, '#8a8ca4');
            b.box(lot.cx, top + 0.7, lot.cz, 0.07, 0.07, 0.07, '#ff3040', { glow: 1 });
        }
    } else roofKit(b, lot, top, w, d, rng);

    // A neon sign on the street side, and its spill on the pavement
    if (lot.south && night > 0.4 && rng.chance(0.62)) {
        const c = rng.pick(NEON);
        const z = lot.y + lot.h - 0.13;
        if (rng.chance(0.5)) {
            b.box(lot.cx + rng.range(-0.2, 0.2), KERB + 0.32, z, 0.5, 0.13, 0.05, '#1a1428');
            b.box(lot.cx, KERB + 0.345, z + 0.03, 0.4, 0.08, 0.03, c, { glow: 1 });
        } else {
            const x = lot.x + 0.24;
            b.box(x, KERB + 0.25, z + 0.06, 0.09, Math.min(0.7, h * 0.7), 0.09, '#1a1428');
            for (let i = 0; i < 3; i++) b.box(x, KERB + 0.3 + i * 0.15, z + 0.1, 0.07, 0.09, 0.05, c, { glow: 1 });
        }
        lamps.push({ x: lot.cx, y: lot.y + lot.h + 0.4, r: 1.5, color: c, power: 0.55 });
    }
}

function shop(ctx, lot) {
    const { rng, at, lamps, night } = ctx;
    const b = at(lot.x, lot.y);
    const color = rng.pick(CITY_SHOPS);
    const w = lot.w - 0.26, d = lot.h - 0.34;
    const h = cap(lot, rng.range(0.5, 0.75));
    b.box(lot.cx, KERB, lot.cz - 0.03, w, h, d, color, { win: 2, seed: rng.next(), top: shadeHex(color, 0.7) });
    b.box(lot.cx, KERB + h, lot.cz - 0.03, w + 0.04, 0.06, d + 0.04, shadeHex(color, 1.3), { top: shadeHex(color, 0.6) });
    if (lot.south) {
        const c = rng.pick(['#e2554a', '#e8b23c', '#3fa7a0', '#d86aa0']);
        const z = lot.y + lot.h - 0.17;
        for (let i = 0; i < Math.round(w / 0.14); i++) {
            b.box(lot.cx - w / 2 + 0.07 + i * 0.14, KERB + 0.28, z, 0.13, 0.05, 0.2, i % 2 ? '#f2ead8' : c);
        }
        if (night > 0.4) lamps.push({ x: lot.cx, y: lot.y + lot.h + 0.1, r: 1.1, color: '#ffc878', power: 0.45 });
    }
    roofKit(b, lot, KERB + h + 0.06, w, d, rng);
}

function plaza(ctx, lot, kind = 'round') {
    const { rng, at } = ctx;
    const b = at(lot.x, lot.y);
    for (let j = 0; j < lot.h; j++) {
        for (let i = 0; i < lot.w; i++) {
            if (rng.chance(0.75)) tree(b, lot.x + i + rng.range(0.3, 0.7), lot.y + j + rng.range(0.3, 0.7), rng, kind);
        }
    }
    if (rng.chance(0.4)) b.box(lot.cx + 0.2, KERB, lot.cz + 0.25, 0.3, 0.08, 0.1, '#8a6a48');
}

// --- styles ---------------------------------------------------------------------

const STYLES = {
    city: {
        big: 0.5, outDensity: 0.55,
        lot(ctx, lot) {
            const { rng, map } = ctx;
            if (lot.rail && lot.north > 1) return void plaza(ctx, lot);
            const centre = 1 - Math.hypot(lot.cx - map.size / 2, lot.cz - map.size / 2) / (map.size * 0.6);
            const roll = rng.next();
            if (lot.toRoad > 2 && roll < 0.3) return void plaza(ctx, lot);
            if (roll < 0.1) {
                for (let i = 0; i < lot.w * 2; i++) if (rng.chance(0.7)) parkedCar(ctx.at(lot.x, lot.y), lot.x + 0.28 + i * 0.46, lot.cz, Math.PI / 2, rng);
                return;
            }
            if (roll < 0.17) return void plaza(ctx, lot);
            if (roll < 0.4 || lot.north === 1) return void shop(ctx, lot);
            tower(ctx, lot, rng.range(1.0, 1.6) + Math.max(0, centre) * rng.range(0.8, 2.6));
        },
        out(ctx, x, z) {
            const lot = { x: x - 0.5, y: z - 0.5, w: 1, h: 1, cx: x, cz: z, north: 9, south: false };
            tower(ctx, lot, ctx.rng.range(0.7, 2.6));
        },
    },

    docks: {
        big: 0.6, outDensity: 0.3,
        lot(ctx, lot) {
            const { rng, at } = ctx;
            const b = at(lot.x, lot.y);
            const roll = rng.next();
            if (lot.w === 2 && roll < 0.5) {
                const c = rng.pick(['#a8493e', '#7a8794', '#b5793c', '#5d7f86']);
                const h = cap(lot, rng.range(0.55, 0.9)) * 0.8;
                const w = lot.w - 0.24, d = lot.h - 0.3;
                b.box(lot.cx, KERB, lot.cz, w, h, d, c, { win: lot.north > 1 ? 2 : 0, seed: rng.next() });
                b.gable(lot.cx, KERB + h, lot.cz, w + 0.08, 0.26, d + 0.08, shadeHex(c, 0.72), { end: c });
                if (lot.south) b.box(lot.cx, KERB, lot.y + lot.h - 0.14, 0.5, 0.34, 0.04, '#2f3540');
            } else if (roll < 0.86) {
                // Container stacks
                const cols = ['#a65a4c', '#4a7488', '#b08c4e', '#5b7f6a', '#6f6478', '#b3ab9c'];
                for (let j = 0; j < lot.h * 2; j++) {
                    const levels = lot.north === 1 ? rng.int(0, 2) : rng.int(0, 4);
                    for (let k = 0; k < levels; k++) {
                        const c = rng.pick(cols);
                        const w = lot.w === 2 ? 1.6 : 0.78;
                        b.box(lot.cx + rng.range(-0.03, 0.03), KERB + k * 0.29, lot.y + 0.26 + j * 0.48, w, 0.28, 0.36, c, { top: shadeHex(c, 1.15) });
                        for (let q = 1; q < 5; q++) b.box(lot.cx - w / 2 + (q * w) / 5, KERB + k * 0.29 + 0.02, lot.y + 0.26 + j * 0.48, 0.03, 0.23, 0.375, shadeHex(c, 0.82));
                    }
                }
            } else if (roll < 0.93) {
                for (let i = 0; i < 4; i++) b.cyl(lot.x + 0.3 + (i % 2) * 0.35, KERB, lot.y + 0.3 + (i >> 1) * 0.35, 0.09, 0.09, 0.2, rng.pick(['#3f7d86', '#b5533c']), { n: 7 });
            } else plaza(ctx, lot);
        },
        extra(ctx) {
            const { map, at, rng } = ctx;
            const N = map.size;
            // Gantry cranes along the sea wall, and what's tied up there
            for (let x = 5; x < N - 4; x += rng.int(8, 11)) {
                if (map.canalX !== null && Math.abs(x - map.canalX) < 4) continue;
                const z = N - 1.6;
                const b = at(Math.min(N - 1, x), N - 2);
                for (const [dx, dz] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]]) b.box(x + dx, -0.4, z + dz, 0.12, 2.3, 0.12, '#e08a2e');
                b.box(x, 1.85, z, 1.7, 0.16, 1.2, '#e08a2e', { top: '#f0a040' });
                b.box(x, 2.0, z - 1.2, 0.2, 0.14, 4.2, '#d67c24');
                b.box(x, 1.7, z - 1.0, 0.3, 0.2, 0.3, '#3a4250');
                b.box(x, 0.9, z - 2.1, 0.02, 1.1, 0.02, '#2a2f3a');
            }
            for (let i = 0; i < 9; i++) {
                const x = rng.range(1, N - 1), z = N + rng.range(0.6, 7);
                boat(at(Math.floor(Math.min(N - 1, x)), N - 1), x, z, rng);
            }
        },
        out(ctx, x, z) { tree(ctx.at(Math.max(0, Math.min(43, x)), Math.max(0, Math.min(43, z))), x, z, ctx.rng, 'round', 1.1); },
    },

    desert: {
        big: 0.3, outDensity: 0.22,
        lot(ctx, lot) {
            const { rng, at } = ctx;
            const b = at(lot.x, lot.y);
            const roll = rng.next();
            if (lot.toRoad === 1 && roll < 0.2) {
                // Adobe, flat roofed, with its beams sticking out
                const c = rng.pick(['#d98f5e', '#c97850', '#e0a878', '#cf8a6a']);
                const w = lot.w - 0.34, d = lot.h - 0.36, h = cap(lot, rng.range(0.42, 0.62));
                b.box(lot.cx, KERB, lot.cz, w, h, d, c, { taper: 0.05, win: 4, seed: rng.next(), top: shadeHex(c, 0.86) });
                b.box(lot.cx, KERB + h, lot.cz, w * 0.95, 0.06, 0.06, shadeHex(c, 1.12));
                for (let i = 0; i < 4 * lot.w; i++) b.box(lot.cx - w / 2 + 0.1 + i * 0.17, KERB + h * 0.82, lot.y + lot.h - 0.18, 0.04, 0.04, 0.14, '#7a4a30');
            } else if (lot.toRoad >= 3 && lot.north > 3 && roll < 0.42) {
                mesa(b, lot.cx, lot.cz, rng, rng.range(0.5, 0.95) * Math.min(1.4, lot.w), rng.range(0.8, 2.2));
            } else if (roll < 0.62) {
                const n = rng.int(1, 3);
                for (let i = 0; i < n; i++) cactus(b, lot.x + rng.range(0.25, lot.w - 0.25), lot.y + rng.range(0.25, lot.h - 0.25), rng, lot.north === 1 ? 0.8 : 1.15);
            } else if (roll < 0.8) {
                for (let i = 0; i < 3; i++) {
                    const r = rng.range(0.08, 0.2);
                    b.cyl(lot.x + rng.range(0.2, lot.w - 0.2), KERB, lot.y + rng.range(0.2, lot.h - 0.2), r, r * 0.6, r * 1.1, rng.pick(['#b8683f', '#c97f4e']), { n: 6 });
                }
            } else if (roll < 0.83 && lot.north > 1) windpump(b, lot.cx, lot.cz);
        },
        out(ctx, x, z) {
            const { rng, map } = ctx;
            const b = ctx.at(Math.max(0, Math.min(43, x)), Math.max(0, Math.min(43, z)));
            const far = Math.max(-x, x - map.size, -z, z - map.size);
            if (far > 2 && z < map.size && rng.chance(0.5)) mesa(b, x, z, rng, rng.range(0.9, 1.9), rng.range(1, 3.6));
            else cactus(b, x, z, rng, 1.1);
        },
    },

    snow: {
        big: 0.3, outDensity: 0.7,
        lot(ctx, lot) {
            const { rng, at, lamps } = ctx;
            const b = at(lot.x, lot.y);
            const roll = rng.next();
            if (lot.toRoad === 1 && roll < 0.24) {
                const c = rng.pick(['#8a5638', '#7a4a34', '#9a6444', '#a8483c']);
                const w = lot.w - 0.34, d = lot.h - 0.38, h = cap(lot, 0.42) * 0.9;
                b.box(lot.cx, KERB, lot.cz, w, h, d, c, { win: 4, seed: rng.next() });
                b.gable(lot.cx, KERB + h, lot.cz, w + 0.16, 0.34, d + 0.16, '#f2f8ff', { end: shadeHex(c, 0.8) });
                b.box(lot.cx + w * 0.28, KERB + h + 0.1, lot.cz - 0.1, 0.1, 0.32, 0.1, '#6a5a58', { top: '#f2f8ff' });
                if (lot.south) lamps.push({ x: lot.cx, y: lot.y + lot.h - 0.1, r: 1.1, color: '#ffb45a', power: 0.4 });
            } else if (lot.toRoad >= 3 && lot.north > 3 && roll < 0.35) {
                peak(b, lot.cx, lot.cz, rng, rng.range(0.7, 1.2), rng.range(0.9, 2.4));
            } else if (roll < 0.86) {
                const n = lot.toRoad > 1 ? rng.int(1, 3) : rng.int(0, 2);
                for (let i = 0; i < n; i++) tree(b, lot.x + rng.range(0.28, lot.w - 0.28), lot.y + rng.range(0.28, lot.h - 0.28), rng, 'snowpine', lot.north === 1 ? 0.8 : rng.range(0.9, 1.4));
            } else if (roll < 0.93) b.cyl(lot.cx, KERB, lot.cz, 0.34, 0.12, 0.22, '#ffffff', { n: 8 });
        },
        out(ctx, x, z) {
            const { rng, map } = ctx;
            const b = ctx.at(Math.max(0, Math.min(43, x)), Math.max(0, Math.min(43, z)));
            const far = Math.max(-x, x - map.size, -z, z - map.size);
            if (far > 3 && z < map.size && rng.chance(0.35)) peak(b, x, z, rng, rng.range(1.2, 2.3), rng.range(2, 5));
            else tree(b, x, z, rng, 'snowpine', rng.range(1, 1.5));
        },
    },

    terminus: {
        big: 0.6, outDensity: 0.6,
        lot(ctx, lot) {
            const { rng, map } = ctx;
            const b = ctx.at(lot.x, lot.y);
            const roll = rng.next();
            if (lot.rail && lot.north > 1 || roll < 0.12) return void plaza(ctx, lot, 'gold');
            if (roll < 0.22 && lot.w === 1 && lot.h === 1) return void statue(b, lot.cx, lot.cz);
            const centre = Math.max(0, 1 - Math.hypot(lot.cx - map.size / 2, lot.cz - map.size / 2) / (map.size * 0.55));
            const wall = rng.pick(['#6a4a5c', '#5a4258', '#7a5660', '#4a3a50']);
            const w = lot.w - 0.28, d = lot.h - 0.28;
            const h = cap(lot, rng.range(0.9, 1.6) + centre * rng.range(1, 3));
            // Stepped deco towers trimmed in gold
            let y = KERB, k = 1;
            const steps = h > 1.4 ? 3 : 1;
            for (let i = 0; i < steps; i++) {
                const hh = h * [0.55, 0.28, 0.17][i] / (steps === 1 ? 0.55 : 1);
                b.box(lot.cx, y, lot.cz, w * k, hh, d * k, wall, { win: 3, seed: rng.next(), top: shadeHex(wall, 0.7) });
                y += hh;
                b.box(lot.cx, y - 0.03, lot.cz, w * k + 0.05, 0.06, d * k + 0.05, '#d9a83e', { top: shadeHex(wall, 0.66), glow: 0.15 });
                k *= 0.7;
            }
            if (steps > 1) b.cyl(lot.cx, y, lot.cz, 0.07, 0.0, 0.5, '#ffd257', { n: 5, glow: 0.4 });
            // His banners
            if (lot.south && rng.chance(0.45) && h > 0.6) {
                const z = lot.y + lot.h - 0.12;
                b.box(lot.cx, KERB + 0.2, z, 0.22, 0.44, 0.03, '#b8202e', { glow: 0.25 });
                b.box(lot.cx, KERB + 0.38, z + 0.02, 0.1, 0.1, 0.02, '#ffd257', { glow: 0.6 });
            }
        },
        out(ctx, x, z) { STYLES.terminus.lot(ctx, { x: x - 0.5, y: z - 0.5, w: 1, h: 1, cx: x, cz: z, north: 9, south: false, rail: false }); },
    },
};

function mesa(b, x, z, rng, r, h) {
    const bands = ['#a8542f', '#c26a3c', '#b45c34', '#d6884e', '#c26a3c'];
    let y = KERB, k = r;
    const n = Math.max(2, Math.round(h * 2));
    for (let i = 0; i < n; i++) {
        const hh = h / n;
        b.cyl(x, y, z, k, k * 0.94, hh, bands[i % bands.length], { n: 8, top: '#e0a062' });
        y += hh;
        k *= rng.range(0.82, 0.97);
    }
}

function peak(b, x, z, rng, r, h) {
    b.cyl(x, KERB, z, r, r * 0.55, h * 0.5, '#7a88a4', { n: 7, top: '#eaf2fc' });
    b.cyl(x, KERB + h * 0.5, z, r * 0.62, 0.02, h * 0.5, '#f0f6ff', { n: 7 });
    b.cyl(x + r * 0.5, KERB, z + r * 0.4, r * 0.5, r * 0.1, h * 0.35, '#8a98b4', { n: 6, top: '#eaf2fc' });
}

function cactus(b, x, z, rng, s) {
    const c = rng.pick(['#4f8a4a', '#5a9a52']);
    const h = rng.range(0.4, 0.62) * s;
    b.cyl(x, KERB, z, 0.06, 0.055, h, c, { n: 6 });
    for (const side of rng.chance(0.7) ? [-1, 1] : [1]) {
        const y = KERB + h * rng.range(0.35, 0.55);
        b.box(x + side * 0.1, y, z, 0.12, 0.06, 0.07, c);
        b.box(x + side * 0.15, y, z, 0.07, h * 0.36, 0.07, c);
    }
    if (rng.chance(0.3)) b.box(x, KERB + h, z, 0.07, 0.04, 0.07, '#ff6f91');
}

function windpump(b, x, z) {
    b.cyl(x, KERB, z, 0.16, 0.05, 1.1, '#8a6a4a', { n: 4 });
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        b.box(x + Math.cos(a) * 0.15, KERB + 1.12 + Math.sin(a) * 0.15, z + 0.1, 0.12, 0.05, 0.03, '#e8ddc8');
    }
    b.box(x, KERB + 1.1, z - 0.15, 0.04, 0.14, 0.24, '#c4523a');
}

function statue(b, x, z) {
    b.box(x, KERB, z, 0.62, 0.16, 0.62, '#4a3a44');
    b.box(x, KERB + 0.16, z, 0.4, 0.16, 0.4, '#5a4852');
    const g = { glow: 0.12 };
    b.box(x, KERB + 0.32, z, 0.18, 0.26, 0.12, '#e8b23c', g);
    b.box(x, KERB + 0.56, z, 0.24, 0.2, 0.15, '#f2c24c', g);
    b.box(x, KERB + 0.76, z, 0.12, 0.12, 0.12, '#ffd66a', g);
    b.box(x, KERB + 0.86, z, 0.18, 0.05, 0.18, '#e8b23c', g);
    b.box(x + 0.15, KERB + 0.7, z + 0.04, 0.06, 0.24, 0.06, '#f2c24c', g);
}

function boat(b, x, z, rng) {
    const c = rng.pick(['#e8e2d0', '#3f7fa0', '#c9503f', '#4a5a68']);
    b.at(x, -0.32, z, rng.range(0, 6));
    b.box(0, 0, 0, 0.9, 0.16, 0.34, c, { taper: -0.08, top: '#b58a5c' });
    b.box(0.5, 0.02, 0, 0.2, 0.13, 0.2, c, { taper: 0.4 });
    b.box(-0.12, 0.16, 0, 0.3, 0.18, 0.22, '#f4efe2', { top: '#c9503f' });
    b.box(0.12, 0.16, 0, 0.03, 0.5, 0.03, '#6a4a34');
    b.home();
}

// --- landmarks ---------------------------------------------------------------------

function landmarks(ctx) {
    const { map, at, lamps } = ctx;
    // The safehouse: a lock-up garage with its door open and the light on
    {
        const { x, y } = map.base.building;
        const b = at(x, y), cx = x + 0.5, cz = y + 0.5;
        b.box(cx, KERB, cz - 0.04, 0.88, 0.52, 0.76, '#a8503e', { top: '#5c3430' });
        b.box(cx, KERB + 0.52, cz - 0.04, 0.94, 0.06, 0.82, '#d8c8a4', { top: '#6e4038' });
        b.box(cx, KERB, cz + 0.345, 0.56, 0.36, 0.03, '#ffcf6a', { glow: 0.85 });
        b.box(cx, KERB + 0.34, cz + 0.36, 0.62, 0.05, 0.05, '#3a2a2a');
        b.box(cx, KERB + 0.62, cz + 0.2, 0.56, 0.24, 0.05, '#2a1e2a');
        b.box(cx, KERB + 0.65, cz + 0.235, 0.48, 0.18, 0.03, '#ffd24a', { glow: 1 });
        b.box(cx, KERB + 0.67, cz + 0.255, 0.06, 0.14, 0.02, '#7a3a10');
        b.box(cx - 0.32, KERB + 0.58, cz - 0.2, 0.14, 0.12, 0.14, '#8a8ca0');
        lamps.push({ x: cx, y: y + 1.1, r: 2, color: '#ffcf6a', power: 0.5 });
    }
    for (const f of map.fuel) {
        const { x, y } = f.building;
        const b = at(x, y), cx = x + 0.5, cz = y + 0.5;
        b.box(cx, KERB, cz - 0.2, 0.7, 0.36, 0.4, '#e8e2d2', { win: 2, seed: x, top: '#8a8f94' });
        for (const dx of [-0.36, 0.36]) b.box(cx + dx, KERB, cz + 0.36, 0.06, 0.62, 0.06, '#d8dce2');
        b.box(cx, KERB + 0.62, cz + 0.14, 0.94, 0.1, 0.62, '#2f9e5e', { top: '#e8f0ea' });
        b.box(cx, KERB + 0.645, cz + 0.46, 0.9, 0.05, 0.03, '#8bffb0', { glow: 1 });
        b.box(cx, KERB, cz + 0.22, 0.14, 0.26, 0.12, '#d8433c', { top: '#f4f0e4' });
        b.box(cx, KERB + 0.14, cz + 0.285, 0.09, 0.07, 0.02, '#c8ffe0', { glow: 0.9 });
        lamps.push({ x: cx, y: y + 1, r: 1.9, color: '#7dffb0', power: 0.45 });
    }
    platform(ctx);
    if (map.secret) curio(ctx);
}

function platform({ map, at, lamps }) {
    const { crossing, pad, side } = map.station;
    const b = at(pad.x, pad.y);
    // Canopies on the lots either side of the pad, clock towards the camera
    const across = side === 'v' ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]];
    const wood = '#5c3a4a', roof = '#b8344a';
    across.forEach(([dx, dy], i) => {
        const x = pad.x + dx, y = pad.y + dy;
        if (map.get(x, y) !== TILE.LAND) return;
        const cx = x + 0.5, cz = y + 0.5;
        b.box(cx, KERB, cz, 0.96, 0.08, 0.96, '#b9b0a6', { top: '#cfc6ba' });
        const low = dy === 1;
        const h = low ? 0.34 : 0.58;
        for (const [px, pz] of [[-0.38, -0.34], [0.38, -0.34], [-0.38, 0.34], [0.38, 0.34]]) b.box(cx + px, KERB + 0.08, cz + pz, 0.05, h, 0.05, wood);
        b.gable(cx, KERB + 0.08 + h, cz, 1.02, 0.2, 0.98, roof, { end: '#e8d8b8' });
        b.box(cx, KERB + 0.08, cz - 0.2, 0.5, 0.1, 0.14, '#8a6a48');
        if (i === 0) {
            b.box(cx, KERB + 0.66 + (low ? -0.2 : 0), cz + 0.42, 0.3, 0.26, 0.06, '#2a2030');
            b.box(cx, KERB + 0.7 + (low ? -0.2 : 0), cz + 0.46, 0.2, 0.18, 0.02, '#fff2c8', { glow: 1 });
        }
        lamps.push({ x: cx, y: cz + 0.4, r: 1.6, color: '#8fe4ff', power: 0.5 });
    });
    lamps.push({ x: crossing.x + 0.5, y: crossing.y + 0.5, r: 1.4, color: '#8fe4ff', power: 0.3 });
}

// Something odd on a corner of every map. Honk at it.
function curio({ map, at, lamps }) {
    const { x, y } = map.secret;
    const b = at(x, y), cx = x + 0.5, cz = y + 0.5;
    switch (map.secret.id) {
        case 'city': // the bakery's giant loaf
            b.box(cx, KERB, cz, 0.8, 0.4, 0.7, '#e8d2a8', { win: 2, seed: 3, top: '#b58a5c' });
            b.box(cx, KERB + 0.42, cz + 0.05, 0.7, 0.24, 0.34, '#c8843c', { taper: 0.12, top: '#e8b068' });
            for (let i = -1; i <= 1; i++) b.box(cx + i * 0.18, KERB + 0.65, cz + 0.05, 0.05, 0.03, 0.3, '#fbe3b0', { glow: 0.3 });
            lamps.push({ x: cx, y: y + 1.2, r: 1.5, color: '#ffc070', power: 0.6 });
            break;
        case 'docks': // a rubber duck the size of a house
            b.cyl(cx, KERB, cz, 0.36, 0.4, 0.2, '#ffd23c', { n: 10 });
            b.cyl(cx, KERB + 0.2, cz, 0.4, 0.22, 0.14, '#ffd23c', { n: 10 });
            b.cyl(cx + 0.08, KERB + 0.32, cz + 0.08, 0.17, 0.2, 0.14, '#ffdc50', { n: 9 });
            b.cyl(cx + 0.08, KERB + 0.46, cz + 0.08, 0.2, 0.08, 0.14, '#ffdc50', { n: 9 });
            b.box(cx + 0.3, KERB + 0.4, cz + 0.16, 0.16, 0.05, 0.13, '#ff7a2c');
            b.box(cx + 0.18, KERB + 0.5, cz + 0.26, 0.05, 0.06, 0.03, '#1a1420');
            break;
        case 'desert': // it came down hard
            b.cyl(cx, KERB, cz, 0.62, 0.3, 0.05, '#8a5238', { n: 9 });
            b.at(cx, KERB + 0.08, cz, 0.4);
            b.cyl(0, 0, 0, 0.2, 0.46, 0.09, '#9aa4b8', { n: 10 });
            b.cyl(0, 0.09, 0, 0.46, 0.18, 0.1, '#c4cede', { n: 10 });
            b.cyl(0, 0.19, 0, 0.17, 0.08, 0.13, '#7dffb8', { n: 8, glow: 0.9 });
            b.home();
            for (let i = 0; i < 6; i++) b.box(cx + Math.cos(i) * 0.4, KERB + 0.15, cz + Math.sin(i) * 0.4, 0.05, 0.05, 0.05, i % 2 ? '#ff5ad0' : '#5affc8', { glow: 1 });
            break;
        case 'snow': // a snowman in a policeman's cap
            b.cyl(cx, KERB, cz, 0.24, 0.28, 0.16, '#ffffff', { n: 9 });
            b.cyl(cx, KERB + 0.16, cz, 0.28, 0.14, 0.14, '#ffffff', { n: 9 });
            b.cyl(cx, KERB + 0.28, cz, 0.15, 0.19, 0.1, '#ffffff', { n: 9 });
            b.cyl(cx, KERB + 0.38, cz, 0.19, 0.1, 0.1, '#ffffff', { n: 9 });
            b.cyl(cx, KERB + 0.47, cz, 0.1, 0.12, 0.12, '#f6fbff', { n: 8 });
            b.box(cx, KERB + 0.59, cz, 0.24, 0.04, 0.24, '#22335c');
            b.box(cx, KERB + 0.62, cz, 0.19, 0.08, 0.19, '#2c437a', { taper: -0.2 });
            b.box(cx, KERB + 0.52, cz + 0.15, 0.04, 0.04, 0.14, '#ff8a2c');
            break;
        default: // the Commissioner, twice life size
            b.at(cx, 0, cz, 0, 1.25);
            statue(b, 0, 0);
            b.home();
            lamps.push({ x: cx, y: cz, r: 1.6, color: '#ffd257', power: 0.7 });
    }
}

export function shadeHex(hex, k) {
    const v = parseInt(hex.slice(1), 16);
    const f = (s) => Math.max(0, Math.min(255, Math.round(((v >> s) & 255) * k)));
    return `#${((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0')}`;
}

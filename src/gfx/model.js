// The street plan turned into a town: what stands on every lot, how high, and where the lamps are.
// Everything is in art pixels, U to a cell. Nothing here changes how the game plays.
import { CELLS, DX, DY, N, E, S, W, cellIndex } from '../core/constants.js';
import { makeRng, hash2 } from '../core/rng.js';
import { C, isOpen, lookOf } from '../core/city/plan.js';

export const U = 40;                // art pixels to a cell
export const SIZE = CELLS * U;      // 2520
export const FLOOR = 9;             // the height of one storey

// How a building's walls are drawn; the numbers are the ones the wall shader knows
export const WALL = { plain: 0, flats: 1, office: 2, glass: 3, tin: 4, shop: 5, stone: 6, tank: 7 };

// What each district is built of: walls, roofs, what the light is like
export const LOOK = {
    old: { walls: ['#6a4238', '#5b3b34', '#77564a', '#7d6a57', '#63483f', '#70605a', '#54423f'], roofs: ['tar', 'tar', 'gravel', 'tin', 'gravel'], floors: [2, 4], ground: 'yard', lamp: [1, 0.62, 0.25], lit: 0.2 },
    docks: { walls: ['#4c5558', '#5a4a42', '#53585a', '#6b5a49', '#414c50'], roofs: ['tin', 'tin', 'tar', 'saw'], floors: [1, 2], ground: 'concrete', lamp: [1, 0.66, 0.32], lit: 0.07 },
    frost: { walls: ['#5c4a3e', '#6a5b4d', '#4d4a4a', '#6e6a66'], roofs: ['slate', 'slate', 'tin'], floors: [1, 2], ground: 'snow', lamp: [1, 0.72, 0.42], lit: 0.3 },
    foundry: { walls: ['#553a33', '#4b3a37', '#5e463d', '#4a4746'], roofs: ['tar', 'saw', 'gravel', 'tin'], floors: [2, 4], ground: 'cinder', lamp: [1, 0.55, 0.22], lit: 0.13 },
    neon: { walls: ['#4a3f49', '#3f3c46', '#574a4c', '#3a3d49', '#5c5150'], roofs: ['tar', 'tar', 'gravel'], floors: [2, 5], ground: 'yard', lamp: [0.95, 0.72, 0.5], lit: 0.3 },
    beach: { walls: ['#7c7468', '#6f7674', '#847563', '#6b6a70', '#8a8272'], roofs: ['gravel', 'concrete', 'tar'], floors: [2, 5], ground: 'concrete', lamp: [1, 0.74, 0.46], lit: 0.12 },
    desert: { walls: ['#6e5b47', '#7a6750', '#5d5147', '#6a6258'], roofs: ['tin', 'gravel', 'tin'], floors: [1, 1], ground: 'dust', lamp: [1, 0.68, 0.34], lit: 0.2 },
    garden: { walls: ['#7d776c', '#6f6a62', '#82725f', '#656a68'], roofs: ['slate', 'slate', 'tile'], floors: [2, 2], ground: 'lawn', lamp: [1, 0.78, 0.52], lit: 0.25 },
    downtown: { walls: ['#4b545c', '#5b5f63', '#3f4a54', '#66645f', '#525a5a'], roofs: ['gravel', 'concrete', 'tar'], floors: [5, 9], ground: 'paving', lamp: [0.86, 0.9, 1], lit: 0.3 },
};
const NEON = ['#ff3d6e', '#38d6ff', '#ffb02e', '#ff5a36', '#b45cff', '#5dffb0'];
const CONTAINERS = ['#7a3a2c', '#2f4f5c', '#5b5f3a', '#6d6a66', '#8a6a2f', '#3c5a4c', '#4a4550'];

export function buildModel(city, { seed = 7 } = {}) {
    const { plan } = city, { cells, lots, wet } = plan;
    const at = (x, y) => (x < 0 || y < 0 || x >= CELLS || y >= CELLS ? C.LOT : cells[cellIndex(x, y)]);
    const open = (x, y) => isOpen(at(x, y));
    const m = { buildings: [], trees: [], lamps: [], glows: [], parked: [], props: [], fences: [], ground: [], tracks: [], smoke: [], signs: [] };
    let rng = makeRng(seed);
    let L = LOOK.old, region = 'old';

    // ---- small tools
    const box = (x, y, w, h, z, o = {}) => {
        const b = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), z0: 0, z, wall: WALL.plain, c: '#55524e', roof: 'tar', lit: 0, region, seed: rng.int(1, 9999), ...o };
        if (b.w < 3 || b.h < 3) return null;
        m.buildings.push(b);
        return b;
    };
    const ground = (kind, x, y, w, h, o = {}) => m.ground.push({ kind, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), region, ...o });
    const tree = (x, y, r, kind = 'leaf') => m.trees.push({ x, y, r, kind, seed: rng.int(0, 999) });
    const prop = (kind, x, y, a = 0, o = {}) => m.props.push({ kind, x, y, a, ...o });
    const fence = (x0, y0, x1, y1, kind = 'wire') => m.fences.push({ x0, y0, x1, y1, kind });
    const glow = (x, y, r, c, k = 1) => m.glows.push({ x, y, r, c, k });
    const PAINT = ['#6b2f2b', '#2f3f52', '#57595c', '#8a8a86', '#3a4a3f', '#1f2226', '#7a6a4d', '#4a5560', '#a09c92', '#5a3340', '#3b3f46'];
    const KINDS = [['sedan', 5], ['hatch', 4], ['estate', 3], ['van', 2], ['pickup', 1], ['taxi', 0.4]];
    const park = (x, y, a, kind = rng.weighted(KINDS), paint = rng.pick(PAINT)) => m.parked.push({ kind, x, y, a: a + rng.range(-0.03, 0.03), p1: paint, p2: '#c9c3b4' });
    const streets = (x, y, w, h) => {      // which sides of a rectangle look at a street
        const cx = Math.round(x / U), cy = Math.round(y / U), cw = Math.round(w / U), ch = Math.round(h / U);
        const some = (fn, n) => { let k = 0; for (let i = 0; i < n; i++) if (open(...fn(i))) k++; return k > n / 2; };
        return { n: some((i) => [cx + i, cy - 1], cw), s: some((i) => [cx + i, cy + ch], cw), w: some((i) => [cx - 1, cy + i], ch), e: some((i) => [cx + cw, cy + i], ch) };
    };
    const cut = (len, lo, hi) => {      // a length split into pieces
        const out = [];
        let left = len;
        while (left > hi + lo) { const p = rng.int(lo, hi); out.push(p); left -= p; }
        if (left > hi) { const p = Math.round(left / 2); out.push(p, left - p); } else if (left > 0) out.push(left);
        return out;
    };

    // ---- a wall of houses along the edge of a block, yards behind
    function house(x, y, w, h, side, o = {}) {
        const floors = o.floors ?? rng.int(...L.floors), shop = o.shop ?? 0;
        const z = floors * FLOOR + rng.int(0, 4);
        const isShop = rng.chance(shop), roof = o.roof ?? rng.pick(L.roofs);
        const b = box(x, y, w, h, z, { wall: isShop ? WALL.shop : o.wall ?? WALL.flats, c: rng.pick(L.walls), roof, lit: L.lit * rng.range(0.4, 1.5), side });
        if (!b) return null;
        if (isShop) {
            const c = rng.pick([[1, 0.78, 0.5], [0.85, 0.95, 0.9], [1, 0.66, 0.36]]);
            b.shop = c;
            const cx = side === 'w' ? x - 5 : side === 'e' ? x + w + 5 : x + w / 2, cy = side === 'n' ? y - 5 : side === 's' ? y + h + 5 : y + h / 2;
            glow(cx, cy, 15, c, 0.55);
        }
        if (o.neon && rng.chance(o.neon)) neon(b);
        return b;
    }
    const neon = (b, c = rng.pick(NEON), k = 0.8) => {
        b.neon = c;
        const n = parseInt(c.slice(1), 16), col = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
        glow(b.x + b.w / 2, b.y + b.h + 4, Math.min(46, b.w * 0.7 + 12), col, k);
        if (b.w > 30) glow(b.x + b.w / 2, b.y - 4, Math.min(40, b.w * 0.5 + 8), col, k * 0.6);
    };
    function rows(x, y, w, h, o = {}) {
        const s = streets(x, y, w, h), min = o.min ?? 15, max = o.max ?? 32;
        const thin = h < 62, narrow = w < 62;
        ground(o.yard ?? L.ground, x, y, w, h);
        if (thin || narrow) {
            // one row, front to back
            if (w >= h) { let i = x; for (const p of cut(w, min, max)) { house(i, y, p, h, s.s ? 's' : 'n', o); i += p; } } else { let j = y; for (const p of cut(h, min, max)) { house(x, j, w, p, s.w ? 'w' : 'e', o); j += p; } }
            return;
        }
        const d = Math.min(o.depth ?? rng.int(27, 33), Math.floor((h - 8) / 2)), e = Math.min(o.depth ?? rng.int(26, 32), Math.floor((w - 8) / 2));
        for (const side of ['n', 's']) {
            if (!s[side] && rng.chance(0.4)) continue;
            let i = x;
            for (const p of cut(w, min, max)) {
                const back = rng.chance(0.4) ? rng.int(2, 6) : 0, gap = o.gaps && i > x + 5 && i + p < x + w - 5 && rng.chance(o.gaps);
                if (!gap) house(i, side === 'n' ? y : y + h - d + back, p, d - back, side, o);
                i += p;
            }
        }
        const inner = h - 2 * d;
        if (inner > 26) {
            for (const side of ['w', 'e']) {
                if (!s[side]) continue;
                let j = y + d;
                for (const p of cut(inner, min, max)) {
                    const back = rng.chance(0.4) ? rng.int(2, 6) : 0;
                    if (!(o.gaps && rng.chance(o.gaps))) house(side === 'w' ? x : x + w - e + back, j, e - back, p, side, o);
                    j += p;
                }
            }
        }
        yard(x + (s.w && inner > 26 ? e : 3), y + d, w - (inner > 26 ? (s.w ? e : 3) + (s.e ? e : 3) : 6), inner, o);
    }
    function yard(x, y, w, h, o = {}) {
        if (w < 12 || h < 9) return;
        const n = Math.round(w * h / 900);
        for (let i = 0; i < n; i++) {
            const a = rng.range(x + 5, x + w - 6), b = rng.range(y + 5, y + h - 6), k = rng.next();
            if (k < 0.3) box(a - 6, b - 5, rng.int(8, 14), rng.int(7, 10), rng.int(5, 8), { roof: 'tin', c: '#4c4540', wall: WALL.plain });
            else if (k < 0.55) tree(a, b, rng.range(6, 9), region === 'frost' ? 'pine' : region === 'desert' ? 'dry' : rng.chance(0.4) ? 'bare' : 'leaf');
            else if (k < 0.75 && h > 20) park(a, b, rng.pick([0, Math.PI / 2]));
            else prop(rng.pick(['bins', 'crates', 'pallet', 'bins']), a, b, rng.pick([0, 1.57]));
        }
        void o;
    }
    // Houses that stand alone, each in its own garden
    function detached(x, y, w, h, o = {}) {
        const pw = o.plot ?? 40, nx = Math.max(1, Math.round(w / pw)), ny = Math.max(1, Math.round(h / (o.deep ?? 44))), s = streets(x, y, w, h);
        ground(o.yard ?? L.ground, x, y, w, h);
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
            const px = x + i * w / nx, py = y + j * h / ny, gw = w / nx, gh = h / ny;
            const face = ny > 1 && j === ny - 1 && s.s ? 's' : j === 0 && s.n ? 'n' : i === 0 && s.w ? 'w' : i === nx - 1 && s.e ? 'e' : 's';
            const hw = Math.min(gw - 12, rng.int(...(o.w ?? [19, 25]))), hh = Math.min(gh - 12, rng.int(...(o.h ?? [15, 19])));
            const hx = px + (gw - hw) / 2 + rng.range(-3, 3), hy = py + (gh - hh) / 2 + rng.range(-3, 3);
            if (o.hedge) { fence(px + 1, py + 1, px + gw - 1, py + 1, o.hedge); fence(px + 1, py + 1, px + 1, py + gh - 1, o.hedge); if (i === nx - 1) fence(px + gw - 1, py + 1, px + gw - 1, py + gh - 1, o.hedge); if (j === ny - 1) fence(px + 1, py + gh - 1, px + gw - 1, py + gh - 1, o.hedge); }
            // the drive, with a car on it more often than not
            const vertical = face === 'n' || face === 's', dx = px + (rng.chance(0.5) ? 5 : gw - 13);
            if (vertical) { ground('drive', dx, face === 's' ? hy + 4 : py, 8, face === 's' ? py + gh - hy - 4 : hy - py + 6); if (rng.chance(0.55)) park(dx + 4, face === 's' ? py + gh - 14 : py + 14, Math.PI / 2 * (rng.chance(0.5) ? 1 : 3)); }
            ground('path', hx + hw / 2 - 1, face === 'n' ? py : hy + hh, 3, face === 'n' ? hy - py : py + gh - hy - hh);
            if (o.pool && gw > 60 && rng.chance(0.6)) ground('pool', px + gw - 24, py + gh / 2 - 8, 16, 11);
            box(hx, hy, hw, hh, rng.int(...(o.z ?? [12, 17])), { wall: WALL.flats, c: rng.pick(L.walls), roof: o.roof ?? rng.pick(L.roofs), lit: 0.35 * rng.range(0.3, 1.4), side: face });
            if (rng.chance(o.wing ?? 0.4)) box(hx + (rng.chance(0.5) ? -7 : hw - 1), hy + hh * 0.4, 8, hh * 0.55, rng.int(8, 11), { wall: WALL.flats, c: rng.pick(L.walls), roof: o.roof ?? 'slate', lit: 0.2 });
            for (let k = 0; k < (o.trees ?? 2); k++) { const tx = rng.range(px + 5, px + gw - 5), ty = rng.range(py + 5, py + gh - 5); if (tx < hx - 5 || tx > hx + hw + 5 || ty < hy - 5 || ty > hy + hh + 5) tree(tx, ty, rng.range(6, 10), o.tree ?? 'leaf'); }
        }
    }
    function scatter(x, y, w, h, every, fn) { const n = Math.round(w * h / every); for (let i = 0; i < n; i++) fn(rng.range(x + 4, x + w - 4), rng.range(y + 4, y + h - 4)); }
    function forest(x, y, w, h, o = {}) {
        ground(o.ground ?? (region === 'frost' ? 'snow' : 'grass'), x, y, w, h);
        for (let j = y + 7; j < y + h - 5; j += o.step ?? 14) for (let i = x + 7; i < x + w - 5; i += o.step ?? 14) if (rng.chance(o.fill ?? 0.8)) tree(i + rng.range(-5, 5), j + rng.range(-5, 5), rng.range(...(o.r ?? [7, 11])), o.tree ?? 'pine');
    }
    function carpark(x, y, w, h, o = {}) {
        ground('parking', x, y, w, h, { rows: true });
        for (let j = y + 14; j < y + h - 10; j += 40) for (let i = x + 9; i < x + w - 8; i += 13) for (const k of [0, 1]) {
            const cy = j + k * 25 - 1;
            if (cy < y + h - 10 && rng.chance(o.fill ?? 0.4)) park(i, cy, Math.PI / 2 * (k ? 3 : 1));
        }
        for (let i = x + 30; i < x + w - 10; i += 80) m.lamps.push({ x: i, y: y + h / 2, a: 0, c: L.lamp, r: 40, twin: true });
    }
    function tower(x, y, w, h, o = {}) {
        const c = rng.pick(L.walls), glass = o.glass ?? rng.chance(0.4), base = rng.int(14, 24), z = o.z ?? rng.int(L.floors[0], L.floors[1]) * FLOOR;
        const wall = glass ? WALL.glass : WALL.office, lit = L.lit * rng.range(0.5, 1.3);
        if (w > 40 && h > 40) {
            box(x, y, w, h, base, { wall: WALL.shop, c, roof: 'gravel', lit, shop: [0.8, 0.9, 1] });
            const i = rng.int(5, 9);
            box(x + i, y + i, w - 2 * i, h - 2 * i, z, { z0: base, wall, c, roof: rng.pick(L.roofs), lit, ac: true, beacon: z > 70 });
            if (z > 58 && rng.chance(0.6)) box(x + i + 8, y + i + 8, w - 2 * i - 16, h - 2 * i - 16, z + rng.int(8, 14), { z0: z, wall, c, roof: 'concrete', lit: 0 });
        } else box(x, y, w, h, z, { wall, c, roof: rng.pick(L.roofs), lit, ac: true });
        for (const [gx, gy] of [[x + w / 2, y + h + 4], [x + w / 2, y - 4]]) glow(gx, gy, 18, [0.8, 0.9, 1], 0.35);
    }

    // ---- what stands on each piece of town
    const Z = {
        terrace: (x, y, w, h) => rows(x, y, w, h, { min: 14, max: 22, shop: 0.12, floors: rng.chance(0.5) ? 3 : undefined }),
        flats: (x, y, w, h) => rows(x, y, w, h, { min: 26, max: 44, floors: rng.int(3, 5), roof: rng.pick(['tar', 'gravel']) }),
        shops: (x, y, w, h) => rows(x, y, w, h, { min: 14, max: 26, shop: 0.7 }),
        market(x, y, w, h) {
            ground('paving', x, y, w, h);
            rows(x, y, w, 36, { shop: 0.5 });
            box(x + w * 0.5 - 40, y + 62, 80, 34, 13, { wall: WALL.shop, c: '#4e5a55', roof: 'glassroof', lit: 0.5, shop: [1, 0.8, 0.5] });
            for (let i = 0; i < 9; i++) prop('stall', x + 24 + i * (w - 48) / 8, y + h - 22, 0, { v: i });
            for (let i = 0; i < 5; i++) tree(x + 16 + i * (w - 32) / 4, y + 50, 8, 'bare');
        },
        church(x, y, w, h) {
            ground(region === 'frost' ? 'snow' : 'grass', x, y, w, h);
            const cx = x + w / 2 - 16, cy = y + h * 0.36;
            box(cx, cy, 34, 58, 24, { wall: WALL.stone, c: '#6d675e', roof: 'slate', lit: 0.4 }); box(cx - 14, cy + 14, 62, 17, 22, { wall: WALL.stone, c: '#6d675e', roof: 'slate' });
            box(cx + 8, cy + 48, 18, 18, 52, { wall: WALL.stone, c: '#766f64', roof: 'copper' });
            for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) if (rng.chance(0.8)) prop('grave', x + 10 + i * 8, y + 14 + j * 10);
            scatter(x, y, w, h, 1500, (a, b) => { if (Math.abs(a - cx - 17) > 38 || Math.abs(b - cy - 30) > 46) tree(a, b, rng.range(8, 11), region === 'frost' ? 'pine' : 'bare'); });
            ground('path', x + w / 2 - 3, cy + 66, 6, y + h - cy - 66);
        },
        park(x, y, w, h) {
            ground('grass', x, y, w, h); ground('path', x, y + h / 2 - 3, w, 6); ground('path', x + w / 2 - 3, y, 6, h);
            if (w > 110 && h > 110) ground('pond', x + w * 0.56, y + h * 0.58, w * 0.32, h * 0.27, { round: true });
            scatter(x, y, w, h, 620, (a, b) => { if (Math.abs(a - x - w / 2) > 9 && Math.abs(b - y - h / 2) > 9 && !(a > x + w * 0.5 && b > y + h * 0.53)) tree(a, b, rng.range(8, 13), rng.chance(0.3) ? 'bare' : 'leaf'); });
            for (const k of [0.25, 0.75]) { prop('bench', x + w * k, y + h / 2 - 6); m.lamps.push({ x: x + w * k + 8, y: y + h / 2 - 5, a: 1.57, c: L.lamp, r: 26 }); }
        },
        warehouses(x, y, w, h) {
            ground('concrete', x, y, w, h);
            const across = w > h, n = Math.max(1, Math.round((across ? w : h) / 62));
            for (let i = 0; i < n; i++) {
                const p = (across ? w : h) / n, bx = across ? x + i * p + 2 : x + 2, by = across ? y + 2 : y + i * p + 2, bw = across ? p - 4 : w - 4, bh = across ? h - 4 : p - 4, yardy = bh > 60;
                box(bx, by, bw, yardy ? bh - 30 : bh, rng.int(17, 24), { wall: WALL.tin, c: rng.pick(L.walls), roof: rng.pick(['tin', 'saw', 'tin', 'tar']), lit: 0.08, dock: 's' });
                if (yardy) { for (let k = 0; k < 3; k++) { const kx = bx + 10 + k * (bw - 20) / 2, k2 = rng.next(); if (k2 < 0.35) m.parked.push({ kind: 'boxtruck', x: kx, y: by + bh - 16, a: Math.PI / 2, p1: rng.pick(PAINT), p2: '#8f8c84' }); else if (k2 < 0.7) prop('crates', kx, by + bh - 14); else prop('pallet', kx, by + bh - 12); } glow(bx + bw / 2, by + bh - 24, 24, L.lamp, 0.8); }
            }
        },
        containers(x, y, w, h) {
            ground('concrete', x, y, w, h);
            const wide = w >= h;
            for (let j = y + 6; j < y + h - 12; j += wide ? 11 : 27) for (let i = x + 5; i < x + w - 9; i += wide ? 27 : 11) {
                if ((wide ? Math.round((j - y) / 11) : Math.round((i - x) / 11)) % 3 === 2 || rng.chance(0.14)) continue;
                const z = rng.pick([9, 9, 18, 18, 27]);
                box(i, j, wide ? 25 : 9, wide ? 9 : 25, z, { wall: WALL.tin, c: rng.pick(CONTAINERS), roof: 'container', rc: rng.pick(CONTAINERS) });
            }
            if (w > 120) { box(x + w * 0.44, y - 2, 7, h + 4, 44, { z0: 38, wall: WALL.plain, c: '#8a6a2f', roof: 'girder' }); m.lamps.push({ x: x + w * 0.44 + 3, y: y + h * 0.5, a: 0, c: [1, 0.9, 0.75], r: 58, bare: true }); }
        },
        fish: (x, y, w, h) => Z.warehouses(x, y, w, h),
        bars: (x, y, w, h) => rows(x, y, w, h, { min: 15, max: 26, shop: 0.65, floors: 2, neon: 0.2 }),
        boatyard(x, y, w, h) { ground('concrete', x, y, w, h); box(x + 6, y + 6, 70, 34, 20, { wall: WALL.tin, c: '#475255', roof: 'tin', dock: 's' }); for (let i = 0; i < 6; i++) prop('boat', x + 100 + (i % 3) * 42, y + 22 + (i / 3 | 0) * 36, rng.range(-0.3, 0.3), { v: i }); },
        offices(x, y, w, h) {
            ground(region === 'downtown' ? 'paving' : 'concrete', x, y, w, h);
            const nx = Math.max(1, Math.round(w / 66)), ny = Math.max(1, Math.round(h / 62)), g = region === 'downtown' ? 3 : 4;
            for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
                const px = x + i * w / nx + g, py = y + j * h / ny + g, pw = w / nx - 2 * g, ph = h / ny - 2 * g;
                if (region === 'downtown') { if (nx * ny > 3 && rng.chance(0.1)) { ground('parking', px, py, pw, ph); park(px + 14, py + 14, 1.57); park(px + 30, py + 14, 1.57); } else tower(px, py, pw, ph); } else box(px, py, pw, ph, rng.int(16, 26), { wall: WALL.office, c: rng.pick(L.walls), roof: rng.pick(L.roofs), lit: 0.15 });
            }
        },
        lighthouse(x, y, w, h) { ground('pier', x, y, w, h); box(x + w / 2 - 10, y + h / 2 - 10, 20, 20, 50, { wall: WALL.plain, c: '#8d8a83', roof: 'beacon' }); m.beacon = { x: x + w / 2, y: y + h / 2, z: 56 }; },
        forest: (x, y, w, h) => forest(x, y, w, h),
        observatory(x, y, w, h) { forest(x, y, w, h, { fill: 0.4 }); ground('drive', x + w / 2 - 40, y + h / 2 - 34, 80, 68); clear(x + w / 2 - 46, y + h / 2 - 40, 92, 80); box(x + w / 2 - 24, y + h / 2 - 22, 48, 44, 26, { wall: WALL.stone, c: '#77756f', roof: 'dome' }); },
        chalets: (x, y, w, h) => detached(x, y, w, h, { plot: 38, deep: 42, tree: 'pine', roof: 'slate', trees: 3 }),
        lake(x, y, w, h) { ground('ice', x, y, w, h); },
        works(x, y, w, h) {
            ground('cinder', x, y, w, h);
            if (w > 200 && h > 200) {
                // The mill he worked in: three long halls, stacks, tanks. Nothing in it is lit any more
                for (let i = 0; i < 3; i++) box(x + 12 + i * 78, y + 16, 72, h * 0.6, 34, { wall: WALL.tin, c: '#4a3b36', roof: 'saw', lit: 0 });
                for (let i = 0; i < 4; i++) { box(x + 26 + i * 70, y + h * 0.6 + 26, 15, 15, 78, { wall: WALL.tank, c: '#5a4338', roof: 'stack' }); }
                for (let i = 0; i < 3; i++) box(x + w - 62, y + 20 + i * 48, 42, 42, 26, { wall: WALL.tank, c: '#55504b', roof: 'tank' });
                box(x + 14, y + h - 52, 120, 34, 27, { wall: WALL.flats, c: '#54403a', roof: 'tar', lit: 0 });
                box(x + 150, y + h - 46, 90, 26, 18, { wall: WALL.tin, c: '#4b4643', roof: 'tin' });
                fence(x + 2, y + h - 3, x + w - 2, y + h - 3); fence(x + 2, y + 2, x + 2, y + h - 3); fence(x + w - 2, y + 2, x + w - 2, y + h - 3);
                return;
            }
            const n = Math.max(1, Math.round(w / 90));
            for (let i = 0; i < n; i++) box(x + 4 + i * w / n, y + 4, w / n - 8, h * 0.62, rng.int(20, 30), { wall: WALL.tin, c: rng.pick(L.walls), roof: rng.pick(['saw', 'saw', 'tin']), lit: 0.05, dock: 's' });
            for (let i = 0; i < n; i++) { if (rng.chance(0.6)) { const s = box(x + 16 + i * w / n, y + h * 0.7, 13, 13, rng.int(56, 72), { wall: WALL.tank, c: '#5a4338', roof: 'stack' }); if (rng.chance(0.6)) m.smoke.push({ x: s.x + 6, y: s.y + 6, z: s.z }); } else box(x + 10 + i * w / n, y + h * 0.68, 28, 28, 20, { wall: WALL.tank, c: '#5b5853', roof: 'tank' }); }
        },
        yard(x, y, w, h) {
            ground('cinder', x, y, w, h); fence(x + 2, y + 2, x + w - 2, y + 2); fence(x + 2, y + h - 2, x + w - 2, y + h - 2);
            scatter(x, y, w, h, 900, (a, b) => prop(rng.pick(['scrap', 'pipes', 'scrap', 'crates', 'pallet']), a, b, rng.range(0, 3)));
            if (w > 70) box(x + 6, y + 8, 30, 18, 10, { wall: WALL.tin, c: '#4d4643', roof: 'tin' });
        },
        sidings(x, y, w, h) {
            ground('ballast', x, y, w, h);
            for (let j = y + 12; j < y + h - 6; j += 18) { m.tracks.push({ x, y: j, w }); let i = x + rng.int(0, 60); while (i < x + w - 54) { if (rng.chance(0.62)) box(i, j - 6, 48, 12, 13, { wall: WALL.tin, c: rng.pick(['#5b3b31', '#4a4d50', '#54492f']), roof: 'wagon' }); i += 51; } }
        },
        workshops: (x, y, w, h) => rows(x, y, w, h, { min: 22, max: 38, floors: rng.int(1, 2), shop: 0.15, roof: rng.pick(['tin', 'saw', 'tar']) }),
        canteens: (x, y, w, h) => rows(x, y, w, h, { min: 16, max: 28, floors: 2, shop: 0.5 }),
        hotels: (x, y, w, h) => rows(x, y, w, h, { min: 30, max: 48, floors: rng.int(4, 6), neon: 0.4, shop: 0.4 }),
        clubs: (x, y, w, h) => rows(x, y, w, h, { min: 16, max: 34, floors: rng.int(2, 3), neon: 0.45, shop: 0.5 }),
        median(x, y, w, h) { ground('paving', x, y, w, h); for (let j = y + 18; j < y + h; j += 34) tree(x + w / 2, j, 9, 'palm'); for (let j = y + 35; j < y + h; j += 68) m.lamps.push({ x: x + w / 2, y: j, a: 0, c: L.lamp, r: 38, twin: true }); },
        theatre(x, y, w, h) { ground('paving', x, y, w, h); const b = box(x + 14, y + 10, w - 28, h - 46, 40, { wall: WALL.stone, c: '#5a4a4c', roof: 'gravel', lit: 0.3, ac: true }); neon(b, '#ffb02e', 1); box(x + w / 2 - 26, y + h - 38, 52, 12, 14, { wall: WALL.shop, c: '#5a4a4c', roof: 'concrete', shop: [1, 0.8, 0.5], neon: '#ffb02e' }); for (let i = 0; i < 6; i++) park(x + 24 + i * 24, y + h - 12, 0); },
        flamingos(x, y, w, h) { ground('grass', x, y, w, h); ground('pond', x + 26, y + 26, w - 52, h - 52, { round: true }); scatter(x, y, w, h, 1100, (a, b) => { if (a < x + 24 || a > x + w - 24 || b < y + 22 || b > y + h - 22) tree(a, b, 8, 'palm'); }); },
        carpark: (x, y, w, h) => carpark(x, y, w, h, { fill: 0.35 }),
        plaza(x, y, w, h) { ground('paving', x, y, w, h); scatter(x, y, w, h, 1500, (a, b) => tree(a, b, 7, 'bare')); if (w > 60 && h > 60) prop('fountain', x + w / 2, y + h / 2); },
        museum(x, y, w, h) { ground('paving', x, y, w, h); box(x + 22, y + 30, w - 44, h - 84, 28, { wall: WALL.stone, c: '#7b766b', roof: 'glassroof', lit: 0.2 }); box(x + w / 2 - 30, y + h - 58, 60, 14, 22, { wall: WALL.stone, c: '#837d72', roof: 'concrete', lit: 0.5 }); for (let i = 0; i < 6; i++) tree(x + 14 + i * (w - 28) / 5, y + h - 16, 8, 'leaf'); },
        deco: (x, y, w, h) => rows(x, y, w, h, { min: 24, max: 42, neon: 0.1, shop: 0.25 }),
        grand(x, y, w, h) { ground('paving', x, y, w, h); box(x + 6, y + 6, w - 12, 34, 50, { wall: WALL.flats, c: '#7c7468', roof: 'gravel', lit: 0.12, ac: true }); box(x + 6, y + 40, 28, h - 60, 44, { wall: WALL.flats, c: '#7c7468', roof: 'gravel', lit: 0.1 }); box(x + w - 34, y + 40, 28, h - 60, 44, { wall: WALL.flats, c: '#7c7468', roof: 'gravel', lit: 0.1 }); ground('pool', x + w / 2 - 15, y + 56, 30, 18); },
        aquarium(x, y, w, h) { ground('paving', x, y, w, h); box(x + 16, y + 18, w - 32, h * 0.45, 22, { wall: WALL.glass, c: '#4d6066', roof: 'glassroof', lit: 0.1 }); box(x + 20, y + h * 0.62, 40, 40, 16, { wall: WALL.tank, c: '#5b6467', roof: 'dome' }); ground('pool', x + w - 56, y + h * 0.64, 40, 30); },
        sands(x, y, w, h) { ground('sand', x, y, w, h); ground('boards', x, y, 12, h); scatter(x + 16, y, w - 20, h, 2600, (a, b) => prop(rng.pick(['parasol', 'boat', 'pallet']), a, b, rng.range(0, 3), { v: 1 })); for (let j = y + 40; j < y + h - 20; j += 130) box(x + 20, j, 22, 15, 9, { wall: WALL.plain, c: '#6a6f6c', roof: 'tin' }); },
        oilfield(x, y, w, h) {
            ground('dust', x, y, w, h);
            for (let j = 0; j * 52 < h - 50; j++) for (let i = 0; i * 62 < w - 80; i++) prop('pumpjack', x + 34 + i * 62, y + 30 + j * 52, rng.pick([0, 3.14]));
            for (let i = 0; i < 3; i++) box(x + w - 48, y + 14 + i * 44, 36, 36, 20, { wall: WALL.tank, c: '#5e5a53', roof: 'tank' });
        },
        mainstreet: (x, y, w, h) => rows(x, y, w, h, { min: 20, max: 34, shop: 0.45, gaps: 0.25, floors: 1, yard: 'dust' }),
        desert(x, y, w, h, lot) { ground('dust', x, y, w, h); void lot; scatter(x, y, w, h, 1300, (a, b) => { const k = rng.next(); if (k < 0.5) tree(a, b, rng.range(3, 6), 'dry'); else prop(k < 0.8 ? 'rock' : 'scrap', a, b, rng.range(0, 3)); }); },
        airfield(x, y, w, h) { ground('dust', x, y, w, h); ground('runway', x + w * 0.52, y + 6, 44, h - 12); for (let i = 0; i < 2; i++) box(x + 10, y + 16 + i * 88, 64, 52, 24, { wall: WALL.tin, c: '#5a5c5a', roof: 'tin', dock: 'e' }); prop('plane', x + w * 0.52 + 22, y + h * 0.7, -1.57); },
        drivein(x, y, w, h) { carpark(x, y + 30, w, h - 30, { fill: 0.25 }); ground('dust', x, y, w, 30); box(x + w / 2 - 50, y + 10, 100, 7, 46, { z0: 12, wall: WALL.plain, c: '#8b897f', roof: 'concrete' }); },
        villas: (x, y, w, h) => detached(x, y, w, h, { plot: 58, deep: 58, w: [25, 32], h: [20, 25], pool: true, hedge: 'hedge', trees: 5, z: [16, 21] }),
        cottages: (x, y, w, h) => detached(x, y, w, h, { plot: 40, deep: 42, hedge: 'hedge', trees: 3 }),
        formal(x, y, w, h) { ground('lawn', x, y, w, h); ground('path', x, y + h / 2 - 3, w, 6); for (let j = y + 14; j < y + h - 8; j += 20) for (let i = x + 12; i < x + w - 8; i += 20) if (((i - x) / 20 | 0) % 2 === 0) tree(i, j, 6, 'ball'); },
        maze(x, y, w, h) { ground('lawn', x, y, w, h); for (let k = 0; k < 4; k++) { const o = 10 + k * 15, a = x + o, b = y + o, c = x + w - o, d = y + h - o; if (c - a < 20 || d - b < 20) break; fence(a, b, c, b, 'hedge'); fence(a, d, k % 2 ? c : c - 16, d, 'hedge'); fence(a, b, a, k % 2 ? d - 16 : d, 'hedge'); fence(c, b, c, d, 'hedge'); } prop('fountain', x + w / 2, y + h / 2); },
        lakeside(x, y, w, h) { ground('grass', x, y, w, h); scatter(x, y, w, h, 700, (a, b) => tree(a, b, rng.range(8, 12), 'leaf')); },
        water(x, y, w, h) { ground('water', x, y, w, h); },
    };
    // Trees and props out of the way of something that comes later
    function clear(x, y, w, h) { const out = (o) => o.x < x || o.x > x + w || o.y < y || o.y > y + h; m.trees = m.trees.filter(out); m.props = m.props.filter(out); }

    // ---- the places of the story. The bay is at the bottom of the lot, in the middle; the drive runs up to it
    const front = (x, y, w, h) => ({ bx: x + w / 2, by: y + h - U, top: y + 5, deep: h - U - 8 });
    const sides = (x, y, w, h, o) => { // ordinary houses to the left and right of the forecourt
        const k = (w - U) / 2;
        if (k > 20) { rows(x, y + h - 58, k - 4, 56, { ...o, max: 40 }); rows(x + w - k + 4, y + h - 58, k - 4, 56, { ...o, max: 40 }); }
    };
    const bank = (x, y, w, h) => {
        const f = front(x, y, w, h), bw = Math.min(w - 10, 84), bh = Math.min(f.deep, 62), bx = f.bx - bw / 2, by = f.by - bh;
        ground('paving', x, y, w, h);
        if (by - y > 26) rows(x, y, w, by - y - 8, { yard: L.ground });
        box(bx, by, bw, bh, 26, { wall: WALL.stone, c: '#7a756b', roof: 'bank', lit: 0.12, side: 's', bank: true });
        box(f.bx - 17, f.by - 5, 34, 8, 21, { wall: WALL.stone, c: '#88837a', roof: 'concrete', lit: 0.6, side: 's' });
        for (const s of [-1, 1]) { m.lamps.push({ x: f.bx + s * 21, y: f.by + 8, a: 0, c: [1, 0.88, 0.7], r: 24, bare: true }); prop('planter', f.bx + s * 27, f.by + 12); }
        glow(f.bx, f.by + 4, 24, [1, 0.88, 0.68], 0.8);
        if (w > bw + 40) { const k = (w - bw) / 2 - 5; if (k > 14) { box(x + 2, by + 4, k, bh - 4, rng.int(2, 3) * FLOOR, { wall: WALL.flats, c: rng.pick(L.walls), roof: rng.pick(L.roofs), lit: L.lit }); box(x + w - k - 2, by + 4, k, bh - 4, rng.int(2, 3) * FLOOR, { wall: WALL.flats, c: rng.pick(L.walls), roof: rng.pick(L.roofs), lit: L.lit }); } }
    };
    const PLACE = {
        home(x, y, w, h) {
            const f = front(x, y, w, h);
            ground('yard', x, y, w, h);
            box(x + 2, y + 2, w - 4, f.deep, 38, { wall: WALL.flats, c: '#6a4238', roof: 'tar', lit: 0.05, home: true, side: 's' });
            sides(x, y, w, h, { floors: 3 });
            glow(f.bx, f.by - 2, 15, [1, 0.74, 0.42], 0.9);
        },
        garage(x, y, w, h) {
            const f = front(x, y, w, h);
            ground('concrete', x, y, w, h);
            box(x + 8, f.by - 58, w - 16, 60, 17, { wall: WALL.shop, c: '#51504c', roof: 'saw', shop: [1, 0.7, 0.4], side: 's', dock: 's' });
            if (f.by - 60 - y > 30) { fence(x + 3, y + 3, x + w - 3, y + 3); scatter(x, y, w, f.by - 66 - y, 700, (a, b) => (rng.chance(0.6) ? park(a, b, rng.range(0, 6)) : prop('scrap', a, b, rng.range(0, 3)))); }
            for (let i = 0; i < 2; i++) park(x + 12 + i * 14, y + h - 18, 1.57);
            prop('tyres', x + w - 14, y + h - 14); glow(f.bx, f.by + 6, 24, [1, 0.72, 0.4], 0.8);
        },
        shop(x, y, w, h) { const f = front(x, y, w, h); ground('yard', x, y, w, h); if (f.deep > 74) rows(x, y, w, f.deep - 44); box(x + 6, f.by - 40, w - 12, 40, 27, { wall: WALL.shop, c: '#77564a', roof: 'tar', shop: [1, 0.76, 0.44], lit: 0.25, side: 's' }); glow(f.bx, f.by + 5, 26, [1, 0.76, 0.46], 1); if (w > 90) sides(x, y, w, h, {}); },
        bar(x, y, w, h) { const f = front(x, y, w, h); ground('pier', x, y, w, h); const b = box(x + 8, f.by - 44, w - 40, 44, 18, { wall: WALL.shop, c: '#54453a', roof: 'tin', shop: [1, 0.6, 0.32], lit: 0.4 }); neon(b, '#ff5a36', 0.7); for (let i = 0; i < 3; i++) prop('boat', x + w - 16, y + 24 + i * 36, 1.57, { v: i }); prop('crates', x + 14, y + h - 16); },
        spray(x, y, w, h) { const f = front(x, y, w, h); ground('concrete', x, y, w, h); if (f.deep > 80) rows(x, y, w, f.deep - 50, {}); const b = box(x + 14, f.by - 42, w - 28, 42, 15, { wall: WALL.shop, c: '#4a5256', roof: 'tin', shop: [0.6, 0.85, 1], dock: 's' }); neon(b, '#38d6ff', 0.6); for (let i = 0; i < 3; i++) prop('tyres', x + 12 + i * 6, y + h - 12); },
        lodge(x, y, w, h) { const f = front(x, y, w, h); forest(x, y, w, h, { fill: 0.5 }); clear(x + 12, f.by - 62, w - 24, h); box(x + 20, f.by - 50, w - 40, 44, 22, { wall: WALL.flats, c: '#5c4a3e', roof: 'slate', lit: 0.6 }); glow(f.bx, f.by + 4, 30, [1, 0.72, 0.4], 0.9); },
        shed(x, y, w, h) { const f = front(x, y, w, h); ground('cinder', x, y, w, h); box(x + 12, y + 8, w - 24, f.by - y - 6, 19, { wall: WALL.tin, c: '#4a4542', roof: 'saw', dock: 's' }); prop('scrap', x + 14, y + h - 14); prop('pipes', x + w - 14, y + h - 14); glow(f.bx, f.by + 4, 15, L.lamp, 0.6); },
        substation(x, y, w, h) { const f = front(x, y, w, h); ground('gravel', x, y, w, h); fence(x + 4, y + 4, x + w - 4, y + 4); fence(x + 4, y + 4, x + 4, f.by); fence(x + w - 4, y + 4, x + w - 4, f.by); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) box(x + 14 + i * (w - 40) / 2, y + 14 + j * (f.deep - 28) / 1.4, 14, 14, 12, { wall: WALL.tin, c: '#5a5f60', roof: 'tank' }); m.lamps.push({ x: f.bx, y: f.by - 2, a: 0, c: [0.85, 0.95, 1], r: 36, bare: true }); },
        casino(x, y, w, h) { const f = front(x, y, w, h); ground('paving', x, y, w, h); const b = box(x + 8, y + 8, w - 16, f.deep, 34, { wall: WALL.stone, c: '#52414a', roof: 'casino', lit: 0.5, ac: true }); neon(b, '#ffb02e', 1.2); box(f.bx - 26, f.by - 6, 52, 14, 16, { wall: WALL.shop, c: '#5a4a4c', roof: 'concrete', shop: [1, 0.82, 0.5], neon: '#ff3d6e' }); for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) tree(f.bx + s * (34 + i * 20), y + h - 14, 8, 'palm'); } },
        villa(x, y, w, h) { const f = front(x, y, w, h); ground('lawn', x, y, w, h); box(x + 14, y + 12, w - 46, 40, 20, { wall: WALL.glass, c: '#8d8a80', roof: 'concrete', lit: 0.5 }); box(x + 14, y + 52, 26, 22, 12, { wall: WALL.flats, c: '#8d8a80', roof: 'concrete', lit: 0.4 }); ground('pool', x + 50, y + 58, 30, 16); fence(x + 2, y + 2, x + w - 2, y + 2, 'hedge'); fence(x + 2, y + 2, x + 2, y + h - 2, 'hedge'); fence(x + w - 2, y + 2, x + w - 2, y + h - 2, 'hedge'); for (let i = 0; i < 3; i++) tree(x + w - 14, y + 20 + i * 26, 8, 'palm'); void f; },
        prison(x, y, w, h) {
            const f = front(x, y, w, h);
            ground('concrete', x, y, w, h); ground('dust', x + 60, y + 24, w - 130, 60);
            for (const [a, b, c, d] of [[x + 6, y + 6, w - 12, 5], [x + 6, y + 6, 5, f.by - y - 6], [x + w - 11, y + 6, 5, f.by - y - 6], [x + 6, f.by - 4, w / 2 - 28, 5], [x + w / 2 + 22, f.by - 4, w / 2 - 28, 5]]) box(a, b, c, d, 17, { wall: WALL.plain, c: '#6a6a66', roof: 'concrete' });
            box(x + 20, y + 92, w - 40, f.by - y - 112, 34, { wall: WALL.flats, c: '#5f605d', roof: 'gravel', lit: 0.1, ac: true }); box(x + 20, y + 20, 32, 72, 26, { wall: WALL.flats, c: '#5f605d', roof: 'gravel', lit: 0.1 });
            for (const [a, b] of [[x + 4, y + 4], [x + w - 18, y + 4], [x + 4, f.by - 14], [x + w - 18, f.by - 14]]) { box(a, b, 14, 14, 34, { wall: WALL.stone, c: '#74736d', roof: 'tin', lit: 1 }); m.lamps.push({ x: a + 7, y: b + (b < y + 40 ? 22 : -8), a: 0, c: [0.95, 0.98, 1], r: 46, bare: true, hidden: true }); }
        },
        motel(x, y, w, h) { const f = front(x, y, w, h); ground('parking', x, y, w, h); const b = box(x + 6, y + 6, w - 12, 24, 13, { wall: WALL.flats, c: '#6e5b47', roof: 'gravel', lit: 0.5 }); neon(b, '#ff5a36', 0.6); box(x + 6, y + 30, 22, 44, 13, { wall: WALL.flats, c: '#6e5b47', roof: 'gravel', lit: 0.5 }); for (let i = 0; i < 4; i++) if (rng.chance(0.6)) park(x + 44 + i * 16, y + 48, 1.57); void f; },
        mansion(x, y, w, h) { const f = front(x, y, w, h); ground('lawn', x, y, w, h); ground('drive', f.bx - 22, f.by - 26, 44, 64); box(f.bx - 62, y + 26, 124, 46, 27, { wall: WALL.stone, c: '#827b6e', roof: 'slate', lit: 0.25 }); box(f.bx - 62, y + 72, 30, 34, 24, { wall: WALL.stone, c: '#827b6e', roof: 'slate', lit: 0.2 }); box(f.bx + 32, y + 72, 30, 34, 24, { wall: WALL.stone, c: '#827b6e', roof: 'slate', lit: 0.2 }); prop('fountain', f.bx, f.by - 10); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) tree(f.bx + s * 84, y + 22 + i * 38, 7, 'ball'); },
        tower(x, y, w, h) {
            const f = front(x, y, w, h);
            ground('paving', x, y, w, h);
            box(x + 14, y + 40, w - 28, h - 140, 16, { wall: WALL.shop, c: '#454c54', roof: 'gravel', shop: [0.8, 0.9, 1], lit: 0.5 });
            box(x + 32, y + 62, w - 64, h - 186, 62, { z0: 16, wall: WALL.glass, c: '#39434d', roof: 'concrete', lit: 0.35 });
            box(x + 48, y + 84, w - 96, h - 232, 92, { z0: 62, wall: WALL.glass, c: '#39434d', roof: 'helipad', lit: 0.35, beacon: true });
            for (let i = 0; i < 5; i++) for (const s of [-1, 1]) tree(f.bx + s * (40 + i * 13), f.by + 6, 6, 'ball');
            for (const s of [-1, 1]) m.lamps.push({ x: f.bx + s * 30, y: f.by - 20, a: 0, c: [0.85, 0.92, 1], r: 40, bare: true });
        },
        station(x, y, w, h) { const f = front(x, y, w, h); ground('paving', x, y, w, h); box(x + 6, y + 6, w - 12, 34, 24, { wall: WALL.glass, c: '#4f5a5d', roof: 'glassroof', lit: 0.4 }); box(x + 14, y + 40, w - 28, f.by - y - 42, 28, { wall: WALL.stone, c: '#7a7264', roof: 'copper', lit: 0.4 }); glow(f.bx, f.by + 4, 34, [1, 0.86, 0.62], 0.9); for (const s of [-1, 1]) park(f.bx + s * 46, f.by + 20, 0, 'taxi'); },
    };
    const KIND = { home: 'home', garage: 'garage', bakery: 'shop', pier: 'bar', lodge: 'lodge', hideout: 'shed', casino: 'casino', villa: 'villa', prison: 'prison', motel: 'motel', mansion: 'mansion', tower: 'tower', station: 'station' };

    // ---- all the lots, one by one, each with dice of its own
    const rects = (lot) => { // a lot of any shape as a few rectangles of cells
        const own = new Set(lot.cells), out = [];
        for (const i of lot.cells) {
            if (!own.has(i)) continue;
            const x = i % CELLS, y = (i / CELLS) | 0;
            let w = 1, h = 1;
            while (own.has(cellIndex(x + w, y)) && x + w < CELLS) w++;
            const row = (j) => { for (let k = 0; k < w; k++) if (!own.has(cellIndex(x + k, j))) return false; return true; };
            while (y + h < CELLS && row(y + h)) h++;
            for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) own.delete(cellIndex(x + k, y + j));
            out.push([x * U, y * U, w * U, h * U]);
        }
        return out;
    };
    for (const lot of lots) {
        region = lot.region; L = LOOK[region];
        rng = makeRng(Math.floor(hash2(lot.x, lot.y, seed) * 1e9));
        if (lot.place) {
            const id = lot.place, kind = id.startsWith('bank') ? null : KIND[id] ?? (id.startsWith('spray') ? 'spray' : 'substation');
            const r = [lot.x * U, lot.y * U, lot.w * U, lot.h * U];
            if (kind) PLACE[kind](...r); else bank(...r);
            // The way in from the street
            const f = front(...r);
            m.ground.push({ kind: 'bay', x: f.bx - U / 2, y: f.by, w: U, h: U, region });
            clear(f.bx - 14, f.by, 28, U);
            m.parked = m.parked.filter((p) => Math.abs(p.x - f.bx) > 24 || p.y < f.by - 4 || p.y > f.by + U);
            continue;
        }
        const make = Z[lot.zone];
        if (!make) throw new Error(`no zone called ${lot.zone}`);
        for (const r of rects(lot)) make(...r, lot);
    }

    // ---- outside the outermost avenues
    for (let i = 0; i < CELLS; i++) for (const [x, y] of [[0, i], [CELLS - 1, i], [i, 0], [i, CELLS - 1]]) {
        if (at(x, y) !== C.LOT) continue;
        region = lookOf(x, y); L = LOOK[region]; rng = makeRng(x * 977 + y * 31 + seed);
        const sea = (region === 'docks' && x === 0) || (region === 'beach' && x > 0) || (region === 'old' && x === 0);
        if (sea) { ground('water', x * U, y * U, U, U); continue; }
        ground({ frost: 'snow', desert: 'dust', foundry: 'cinder' }[region] ?? 'grass', x * U, y * U, U, U);
        for (let k = 0; k < 4; k++) tree(x * U + rng.range(6, 34), y * U + rng.range(6, 34), rng.range(7, 11), { frost: 'pine', desert: 'dry', neon: 'palm', foundry: 'bare' }[region] ?? 'leaf');
    }

    // ---- the streets: lamps at junctions and at equal steps between them, cars at the kerb
    const ways = (x, y) => [N, E, S, W].map((d) => open(x + DX[d], y + DY[d]) && !(at(x + DX[d], y + DY[d]) === C.BAY));
    for (let y = 0; y < CELLS; y++) for (let x = 0; x < CELLS; x++) {
        const c = at(x, y);
        if (c !== C.ROAD && c !== C.AVENUE) continue;
        region = lookOf(x, y); L = LOOK[region]; rng = makeRng(x * 7919 + y * 104729 + seed);
        const [n, e, s, w] = ways(x, y), count = n + e + s + w, px = x * U, py = y * U, bridge = wet[cellIndex(x, y)];
        const lampAt = (sx, sy) => m.lamps.push({ x: px + (sx < 0 ? 3.5 : U - 3.5), y: py + (sy < 0 ? 3.5 : U - 3.5), a: Math.atan2(-sy, -sx), c: L.lamp, r: region === 'desert' ? 34 : 38 });
        if (count >= 3 || (count === 2 && !(n && s) && !(e && w))) {
            // one lamp at every junction, on a corner that is a corner
            const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].filter(([a, b]) => !open(x + a, y + b) || !open(x + a, y) || !open(x, y + b));
            if (corners.length) lampAt(...corners[(x * 3 + y) % corners.length]);
            continue;
        }
        const vertical = n && s, step = vertical ? y : x;
        if (step % 4 === 2 && !bridge) { const side = (vertical ? x : y) % 2 ? 1 : -1; if (vertical) lampAt(side, rng.chance(0.5) ? 1 : -1); else lampAt(rng.chance(0.5) ? 1 : -1, side); continue; }
        if (bridge || c === C.AVENUE || region === 'desert' || region === 'docks') continue;
        // Cars left for the night
        if (rng.chance(0.34)) {
            const side = rng.chance(0.5) ? 1 : -1, along = rng.range(8, 32);
            const [sx, sy] = vertical ? [px + (side > 0 ? U - 7.5 : 7.5), py + along] : [px + along, py + (side > 0 ? U - 7.5 : 7.5)];
            const near = vertical ? open(x + side, y) : open(x, y + side);
            if (!near) m.kerbside = (m.kerbside ?? 0) + 1, m.parked.push({ kind: rng.weighted(KINDS), x: sx, y: sy, a: (vertical ? Math.PI / 2 : 0) + (side > 0 ? Math.PI : 0), p1: rng.pick(PAINT), p2: '#c9c3b4', kerb: true });
        }
        if (rng.chance(0.2)) prop(rng.pick(['hydrant', 'bin', 'bin', 'box']), vertical ? px + (rng.chance(0.5) ? 2.5 : U - 2.5) : px + rng.range(6, 34), vertical ? py + rng.range(6, 34) : py + (rng.chance(0.5) ? 2.5 : U - 2.5));
    }
    // Fences and hedges are low walls
    for (const f of m.fences) {
        const x = Math.min(f.x0, f.x1), y = Math.min(f.y0, f.y1), across = f.y0 === f.y1, t = f.kind === 'hedge' ? 4 : 1, l = across ? Math.abs(f.x1 - f.x0) : Math.abs(f.y1 - f.y0);
        if (l < 2) continue;
        region = 'old';
        m.buildings.push({ x: Math.round(x - (across ? 0 : t / 2)), y: Math.round(y - (across ? t / 2 : 0)), w: across ? Math.round(l) : t, h: across ? t : Math.round(l), z0: 0, z: f.kind === 'hedge' ? 6 : 5, wall: WALL.plain, c: f.kind === 'hedge' ? '#22301f' : '#3a3b3c', roof: f.kind, lit: 0, region, seed: 1 });
    }
    return m;
}

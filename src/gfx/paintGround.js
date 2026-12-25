// Paints the ground of the whole city, one pixel at a time: asphalt with its patches, pavements, yards, grass, water.
// Alpha says what a pixel is made of: 255 ordinary, 254 water, 253 gives its own light.
import { CELLS, N, E, S, W, DX, DY, cellIndex } from '../core/constants.js';
import { hash2 } from '../core/rng.js';
import { C, isOpen, lookOf } from '../core/city/plan.js';
import { U, SIZE } from './model.js';
import { createSheet, pal, rgb, shade, noise, withA } from './px.js';

const PAVE = 5;                     // how wide a pavement is
const h = hash2;
const pick = (list, x, y, s) => list[(h(x, y, s) * list.length) | 0];
// Two sizes of noise and a sprinkle: enough for the ground never to look like a tile
const rough = (list, size, seed) => (x, y) => {
    const v = noise(x, y, size, seed) * 0.62 + noise(x, y, size * 0.32, seed + 1) * 0.28 + h(x, y, seed) * 0.1;
    return list[Math.max(0, Math.min(list.length - 1, (v * 1.5 - 0.25) * list.length | 0))];
};

const ASPHALT = pal('#2d2e32', '#313236', '#35363a', '#3a3b3f'), TARMAC = pal('#303034', '#36363a', '#3b3b3f', '#424246');
const SLAB = pal('#66656a', '#6b6a6f', '#707074', '#76757a'), JOINT = rgb('#55545a'), KERB = rgb('#85847f'), GUTTER = rgb('#242529');
const PAINT = pal('#a39d8a', '#8f8a7a', '#b0a994'), YELLOW = pal('#a5803a', '#8d6d33');
const KIND = {
    yard: rough(pal('#3d3a37', '#444140', '#4a4643', '#524c47'), 22, 11),
    concrete: rough(pal('#4b4b4c', '#515152', '#575756', '#5e5d5a'), 34, 21),
    cinder: rough(pal('#2f2c2c', '#363231', '#3d3836', '#46403b'), 18, 31),
    grass: rough(pal('#2d3628', '#333d2b', '#3a452f', '#444c33'), 16, 41),
    lawn: rough(pal('#374230', '#3b4732', '#404c35', '#465139'), 40, 51),
    snow: rough(pal('#8c95a0', '#989fa9', '#a5abb3', '#b1b6bc'), 28, 61),
    dust: rough(pal('#5a4c3b', '#635441', '#6b5b46', '#75654d'), 30, 71),
    sand: rough(pal('#7a6d55', '#83765c', '#8b7e63', '#94876b'), 26, 81),
    gravel: rough(pal('#45423e', '#4d4a45', '#56524c', '#605b54'), 5, 91),
    ballast: rough(pal('#37332f', '#403b36', '#49433d', '#524b43'), 4, 101),
    drive: rough(pal('#55524d', '#5b5852', '#615d57', '#67635c'), 12, 111),
};
KIND.path = KIND.gravel;

export function paintGround(city, model) {
    const { plan } = city, { cells, wet } = plan;
    const s = createSheet(SIZE, SIZE, rgb('#333333'));
    const at = (x, y) => (x < 0 || y < 0 || x >= CELLS || y >= CELLS ? C.LOT : cells[cellIndex(x, y)]);
    const open = (x, y) => isOpen(at(x, y));

    // ---------------------------------------------------------------- the lots
    const water = pal('#16232d', '#1a2933', '#1e2f3a', '#243844');
    const wave = (x, y) => withA(water[Math.min(3, (noise(x, y * 2.2, 13, 5) * 3 + noise(x, y * 2, 40, 6) * 1.6) | 0)], 254);
    const inOval = (g, x, y, grow = 0) => { const a = (x + 0.5 - g.x - g.w / 2) / (g.w / 2 + grow), b = (y + 0.5 - g.y - g.h / 2) / (g.h / 2 + grow); return a * a + b * b + (noise(x, y, 14, 9) - 0.5) * 0.35 < 1; };
    const FLOORS = {
        paving: (x, y) => { const row = Math.floor(y / 6), i = x + (row & 1) * 5; return i % 10 === 0 || y % 6 === 0 ? JOINT : pick(pal('#5f5d5b', '#656260', '#6a6764'), Math.floor(i / 10), row, 3); },
        parking: (x, y) => rough(TARMAC, 30, 131)(x, y),
        boards: (x, y) => (y % 4 === 0 ? rgb('#3b322a') : pick(pal('#5b4d3e', '#625342', '#6a5a47'), Math.floor((x + Math.floor(y / 4) * 7) / 18), Math.floor(y / 4), 7)),
        ice: (x, y) => { const v = noise(x, y, 30, 7), crack = Math.abs(noise(x, y, 22, 8) - 0.5) < 0.012; return crack ? rgb('#c3ccd4') : pal('#66798a', '#6e8191', '#788b9a')[(v * 3) | 0]; },
        runway: (x, y) => rough(ASPHALT, 24, 141)(x, y),
    };
    FLOORS.pier = FLOORS.boards;
    for (const g of model.ground) {
        const { kind, x, y, w, h: hh } = g;
        if (kind === 'water') { s.fill(x, y, w, hh, wave); continue; }
        if (kind === 'bay') { s.fill(x, y, w, hh, rough(TARMAC, 20, 151)); continue; }
        if (kind === 'pond') { s.fill(x - 4, y - 4, w + 8, hh + 8, (i, j) => (inOval(g, i, j) ? wave(i, j) : inOval(g, i, j, 3) ? pick(pal('#57523f', '#4d4a3a'), i, j, 4) : 0)); continue; }
        if (kind === 'pool') { s.rect(x - 2, y - 2, w + 4, hh + 4, rgb('#8d8a82')); s.fill(x, y, w, hh, (i, j) => withA(noise(i, j, 7, 3) > 0.55 ? rgb('#2f6470') : rgb('#28545f'), 254)); continue; }
        s.fill(x, y, w, hh, FLOORS[kind] ?? KIND[kind] ?? KIND.yard);
        if (kind === 'yard' || kind === 'concrete' || kind === 'cinder') { // stains and weeds
            for (let k = 0; k < w * hh / 700; k++) { const a = x + h(x, k, 5) * w, b = y + h(y, k, 6) * hh, r = 1.5 + h(k, x, 7) * 4, c = h(k, y, 8) > 0.6 ? pal('#3a4230', '#434a35') : null; s.disc(a, b, r, (i, j) => (i < x || j < y || i >= x + w || j >= y + hh || h(i, j, 9) > 0.72 ? s.get(i, j) : c ? pick(c, i, j, 1) : shade(s.get(i, j), 0.84))); }
        }
        if (kind === 'dust' || kind === 'snow') for (let k = 0; k < w * hh / 1500; k++) { // tyre tracks and drifts
            const a = x + h(x, k, 15) * w, b = y + h(y, k, 16) * hh;
            for (let i = 0; i < 12; i++) if (a + i < x + w && b + 1 < y + hh) s.dim(a + i, b + Math.sin(i * 0.5) * 1.4, kind === 'snow' ? 0.9 : 0.88);
        }
        if (kind === 'parking' && g.rows) for (let j = y + 2; j < y + hh - 24; j += 40) for (let i = x + 2; i <= x + w - 2; i += 13) { for (let k = 0; k < 24; k++) if (h(i, j + k, 2) > 0.25) { s.set(i, j + k, PAINT[1]); if (j + 25 + k < y + hh - 2) s.set(i, j + 25 + k, PAINT[1]); } }
        if (kind === 'runway') { for (let j = y + 6; j < y + hh; j += 22) s.rect(x + w / 2 - 1, j, 2, 12, PAINT[0]); for (let i = 0; i < 6; i++) { s.rect(x + 5 + i * 6, y + 4, 3, 16, PAINT[1]); s.rect(x + 5 + i * 6, y + hh - 20, 3, 16, PAINT[1]); } }
        if (kind === 'ice') s.fill(x, y, w, hh, (i, j) => { const e = Math.min(i - x, j - y, x + w - 1 - i, y + hh - 1 - j) + (noise(i, j, 10, 4) - 0.5) * 12; return e < 4 ? KIND.snow(i, j) : 0; });
        if (kind === 'sand') s.fill(x, y, w, hh, (i, j) => (x + w - i < 7 + noise(i, j, 12, 3) * 9 && !open(Math.floor((x + w) / U), Math.floor(j / U)) ? shade(s.get(i, j), 0.72) : 0));
    }

    // ---------------------------------------------------------------- the tracks
    const rail = (x, y, w) => {
        for (let i = x; i < x + w; i += 5) s.rect(i, y - 5, 2.4, 11, pick(pal('#3a2d25', '#33281f', '#42342a'), i, y, 3));
        for (const d of [-3, 3]) { s.rect(x, y + d, w, 1, rgb('#8b8782')); s.rect(x, y + d + 1, w, 1, rgb('#2a2624')); }
    };
    for (const t of model.tracks) rail(t.x, t.y, t.w);

    // ---------------------------------------------------------------- the streets
    const asphalt = rough(ASPHALT, 26, 161), tarmac = rough(TARMAC, 40, 171), dust = KIND.dust;
    const cobble = (x, y) => { const row = Math.floor(y / 4), i = x + (row & 1) * 2; return i % 5 === 0 || y % 4 === 0 ? rgb('#29282a') : pick(pal('#434042', '#494648', '#4f4b4b'), Math.floor(i / 5), row, 2); };
    for (let cy = 0; cy < CELLS; cy++) for (let cx = 0; cx < CELLS; cx++) {
        const c = at(cx, cy), px = cx * U, py = cy * U, look = lookOf(cx, cy);
        if (c === C.RAIL || c === C.CROSSING) {
            s.fill(px, py, U, U, KIND.ballast);
            if (c === C.CROSSING) s.fill(px + PAVE, py, U - 2 * PAVE, U, asphalt);
            for (const d of [-9, 9]) { if (c === C.RAIL) rail(px, py + U / 2 + d, U); else for (const k of [-3, 3]) { s.rect(px, py + U / 2 + d + k, U, 1, rgb('#8b8782')); s.rect(px, py + U / 2 + d + k + 1, U, 1, GUTTER); } }
            if (c === C.CROSSING) for (const j of [1, U - 3]) for (let i = PAVE; i < U - PAVE; i += 4) s.rect(px + i, py + j, 2, 2, PAINT[0]);
            continue;
        }
        if (!isOpen(c)) continue;
        const main = c === C.AVENUE, rural = look === 'desert' && !main, bridge = wet[cellIndex(cx, cy)];
        const nb = [N, E, S, W].map((d) => open(cx + DX[d], cy + DY[d])), corner = (a, b) => open(cx + a, cy + b);
        const bays = [N, E, S, W].map((d) => at(cx + DX[d], cy + DY[d]) === C.BAY || at(cx + DX[d], cy + DY[d]) === C.ALLEY);
        const count = nb.filter(Boolean).length, base = c === C.ALLEY ? (look === 'old' ? cobble : asphalt) : rural ? dust : look === 'old' && !main ? asphalt : main ? tarmac : asphalt;
        if (c === C.TUNNEL) { s.fill(px, py, U, U, (x, y) => shade(asphalt(x, y), 0.55)); s.frame(px, py, U, U, rgb('#4b4a48'), 4); continue; }
        if (c === C.BAY) {
            // A white frame on the forecourt, open to the street
            for (let j = 6; j < U - 4; j++) for (const i of [9, 30]) if (h(px + i, py + j, 4) > 0.2) s.set(px + i, py + j, PAINT[0]);
            for (let i = 9; i <= 30; i++) if (h(px + i, py, 4) > 0.2) s.set(px + i, py + 6, PAINT[0]);
            continue;
        }
        const P0 = c === C.ALLEY ? 0 : rural ? 0 : main ? 4 : PAVE;
        for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) {
            const X = px + x, Y = py + y;
            // How deep into a pavement: from the closed sides, and round the corners between two open ones
            let e = 99;
            if (!nb[N]) e = Math.min(e, y); if (!nb[S]) e = Math.min(e, U - 1 - y); if (!nb[W]) e = Math.min(e, x); if (!nb[E]) e = Math.min(e, U - 1 - x);
            const cr = (a, b, dx, dy) => { if (nb[a] && nb[b] && !corner(...dx)) e = Math.min(e, Math.max(dy[0], dy[1])); };
            cr(N, W, [-1, -1], [x, y]); cr(N, E, [1, -1], [U - 1 - x, y]); cr(S, W, [-1, 1], [x, U - 1 - y]); cr(S, E, [1, 1], [U - 1 - x, U - 1 - y]);
            if (rural) {
                const edge = e + (noise(X, Y, 9, 3) - 0.5) * 7;
                const rut = Math.abs(Math.abs((nb[N] || nb[S] ? x : y) - U / 2 + 0.5) - 6) < 2;
                s.d[Y * SIZE + X] = edge < 4 ? dust(X, Y) : shade(dust(X, Y), rut ? 0.7 : 0.8);
                continue;
            }
            if (e < P0) {
                if (bridge) { s.d[Y * SIZE + X] = e < 2 ? rgb('#8a867d') : e === P0 - 1 ? KERB : pick(SLAB, X >> 2, Y >> 2, 1); continue; }
                if (e === P0 - 1) s.d[Y * SIZE + X] = KERB;
                else {
                    const joint = (X % 6 === 0) !== (Y % 6 === 0) && (X % 6 === 0 || Y % 6 === 0);
                    s.d[Y * SIZE + X] = look === 'frost' && noise(X, Y, 9, 4) > 0.45 ? KIND.snow(X, Y) : joint ? JOINT : pick(SLAB, (X / 6) | 0, (Y / 6) | 0, 1);
                }
                continue;
            }
            if (e === P0 && P0) { s.d[Y * SIZE + X] = GUTTER; continue; }
            s.d[Y * SIZE + X] = base(X, Y);
        }
        if (rural) continue;
        if (c === C.ALLEY) { for (let k = 0; k < 5; k++) { const a = px + 3 + h(px, k, 5) * 34, b = py + 2 + h(py, k, 6) * 36; s.dimRect(a, b, 2 + h(k, px, 1) * 4, 2, 0.8); } continue; }

        // Worn lanes, patches, manholes, oil
        const straight = count === 2 && ((nb[N] && nb[S]) || (nb[E] && nb[W])), vertical = nb[N] && nb[S];
        if (straight || count >= 3) for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) {
            const a = vertical || count >= 3 ? x : y, d = Math.abs(a - U / 2 + 0.5);
            if (d > 5 && d < 9 && h(px + x, py + y, 12) > 0.55) s.dim(px + x, py + y, 0.92);
        }
        const r = h(cx, cy, 31);
        if (r < 0.22) { const w = 8 + h(cx, cy, 32) * 14, q = 6 + h(cx, cy, 33) * 12, a = px + 8 + h(cx, cy, 34) * 10, b = py + 8 + h(cx, cy, 35) * 12; s.fill(a, b, w, q, (x, y) => shade(rough(ASPHALT, 8, 181)(x, y), 0.82)); }
        else if (r < 0.34) { const a = px + 15 + h(cx, cy, 36) * 10, b = py + 15 + h(cx, cy, 37) * 10; s.disc(a, b, 2.6, rgb('#222327')); s.disc(a, b, 1.7, rgb('#4a4a4c')); }
        else if (r < 0.6) { const a = px + 10 + h(cx, cy, 38) * 20, b = py + 10 + h(cx, cy, 39) * 20, q = 1.5 + h(cx, cy, 40) * 3.5; s.disc(a, b, q, (x, y) => (h(x, y, 5) > 0.25 ? shade(s.get(x, y), 0.76) : s.get(x, y))); }
        if (h(cx, cy, 41) < 0.4) { let a = px + 6 + h(cx, cy, 42) * 28, b = py + 6 + h(cx, cy, 43) * 28; for (let k = 0; k < 16; k++) { s.dim(a, b, 0.68); a += h(k, cx, 44) * 2.4 - 1; b += h(k, cy, 45) * 2.4 - 1; } }

        // Paint on the road
        if (straight) {
            const mid = U / 2, worn = (x, y) => (h(x, y, 51) > 0.18 ? PAINT[(h(x, y, 52) * 3) | 0] : 0), put = (x, y, w, q) => s.fill(px + x, py + y, w, q, worn);
            const next = (d) => { const ax = cx + DX[d], ay = cy + DY[d]; let n = 0; for (let k = 0; k < 4; k++) if (open(ax + DX[k], ay + DY[k]) && at(ax + DX[k], ay + DY[k]) !== C.BAY) n++; return n >= 3 && at(ax, ay) !== C.CROSSING; };
            const zebra = main || look === 'downtown' || h(cx, cy, 53) > 0.45;
            const [a, b] = vertical ? [N, S] : [W, E], za = zebra && next(a), zb = zebra && next(b);
            if (main) { for (const d of [-1, 1]) if (vertical) s.fill(px + mid + d - (d < 0 ? 1 : 0), py, 1, U, (x, y) => (h(x, y, 54) > 0.12 ? YELLOW[0] : 0)); else s.fill(px, py + mid + d - (d < 0 ? 1 : 0), U, 1, (x, y) => (h(x, y, 54) > 0.12 ? YELLOW[0] : 0)); }
            else for (const k of [2, 22]) { if ((k < 14 && za) || (k > 14 && zb)) continue; if (vertical) put(mid - 0.5, k + 3, 1.4, 11); else put(k + 3, mid - 0.5, 11, 1.4); }
            const bars = (k) => { for (let i = P0 + 2; i < U - P0 - 2; i += 5) if (vertical) put(i, k, 3, 7); else put(k, i, 7, 3); };
            if (za) bars(1); if (zb) bars(U - 8);
        }
        void bays;
    }

    // ---------------------------------------------------------------- shade at the foot of the walls, so that nothing floats
    const foot = new Uint8Array(SIZE * SIZE);
    for (const b of model.buildings) if (!b.z0) for (let y = Math.max(0, b.y); y < Math.min(SIZE, b.y + b.h); y++) foot.fill(Math.min(255, b.z), y * SIZE + Math.max(0, b.x), y * SIZE + Math.min(SIZE, b.x + b.w));
    for (const b of model.buildings) {
        if (b.z0 > 20) continue;
        const reach = Math.min(5, 2 + b.z / 12);
        for (let y = b.y - 2; y < b.y + b.h + reach; y++) for (let x = b.x - 2; x < b.x + b.w + reach; x++) {
            if (x < 0 || y < 0 || x >= SIZE || y >= SIZE || foot[y * SIZE + x]) continue;
            const d = Math.max(b.x - x, x - b.x - b.w + 1, b.y - y, y - b.y - b.h + 1, 0);
            if (d <= reach) s.d[y * SIZE + x] = shade(s.d[y * SIZE + x], d <= 1 ? 0.62 : d <= 3 ? 0.76 : 0.88);
        }
    }
    for (const t of model.trees) for (let y = -t.r; y <= t.r; y++) for (let x = -t.r; x <= t.r; x++) if (x * x + y * y < t.r * t.r * (t.kind === 'bare' || t.kind === 'dry' ? 0.3 : 0.9)) s.dim(t.x + x + 1, t.y + y + 1.5, 0.66);
    s.foot = foot;
    return s;
}

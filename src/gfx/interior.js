// Inside a building: floors, walls and furniture, painted from the same letters the rules read.
import { TILE as T16 } from '../core/constants.js';
import { hash2 as h } from '../core/rng.js';
import { T } from '../core/foot/map.js';
import { rgb, pal, shade, mix, withA, noise, createSheet, R, O, P, L, draw } from './px.js';
import { heights } from './world.js';

const pick = (l, x, y, s) => l[(h(x, y, s) * l.length) | 0];
const own = (hex) => withA(rgb(hex), 253);
const D = rgb('#121317');
export const WALL_Z = 19, COUNTER_Z = 8;

// ---------------------------------------------------------------- floors: a colour for every pixel
const slab = (cols, size, line, seed) => (x, y) => { const i = Math.floor(x / size), j = Math.floor(y / size), u = x % size, v = y % size; return u === 0 || v === 0 ? line : shade(pick(cols, i, j, seed), 0.97 + 0.06 * h(x, y, seed)); };
const boards = (cols, wide, long, line) => (x, y) => { const j = Math.floor(y / wide), o = (j * 13) % long, i = Math.floor((x + o) / long); return y % wide === 0 || (x + o) % long === 0 ? line : shade(pick(cols, i, j, 3), 0.94 + 0.1 * h(x >> 2, y, 4)); };
const weave = (a, b) => (x, y) => ((x + y) % 2 ? a : (x % 8 === 0 && y % 8 === 0 ? b : shade(a, 0.95)));
const rough = (cols, size, seed) => (x, y) => shade(cols[Math.min(cols.length - 1, (noise(x, y, size, seed) * cols.length) | 0)], 0.94 + 0.1 * h(x, y, seed));
export const FLOORS = {
    marble: slab(pal('#8f8a7e', '#87826f', '#94907f'), 16, rgb('#726d61'), 1), marble2: (x, y) => { const c = ((x >> 4) + (y >> 4)) % 2; return x % 16 === 0 || y % 16 === 0 ? rgb('#5e5d5b') : shade(c ? rgb('#8d8c86') : rgb('#6f706f'), 0.97 + 0.06 * h(x, y, 2)); },
    carpet: weave(rgb('#5a3a36'), rgb('#6d4a42')), carpet2: weave(rgb('#3d4c50'), rgb('#4d5f63')), steel: (x, y) => { const u = x % 16, v = y % 16; return u === 0 || v === 0 ? rgb('#3c4146') : (u === 2 || u === 14) && (v === 2 || v === 14) ? rgb('#7a8085') : shade(rgb('#575d62'), 0.97 + 0.05 * h(x, y >> 2, 3)); },
    lino: slab(pal('#7f8378', '#797d72'), 16, rgb('#6c7066'), 5), concrete: (x, y) => (x % 64 === 0 || y % 64 === 0 ? rgb('#4b4c4b') : rough(pal('#5e5f5d', '#666765', '#6d6e6b'), 22, 6)(x, y)), tile: slab(pal('#8b9390', '#838b89'), 8, rgb('#666e6c'), 7),
    wood: boards(pal('#6e5139', '#664a34', '#765840'), 5, 38, rgb('#4b3626')), parquet: (x, y) => { const c = ((x >> 4) + (y >> 4)) % 2, u = c ? x : y; return u % 4 === 0 ? rgb('#4f3826') : shade(pick(pal('#7a5a3d', '#72533a'), u >> 2, (c ? y : x) >> 4, 8), 0.95 + 0.08 * h(x, y, 8)); },
    casino: (x, y) => { const u = x % 16 - 8, v = y % 16 - 8, d = Math.abs(u) + Math.abs(v); return d < 2 ? rgb('#a07a3e') : d === 7 ? rgb('#7b4a3a') : shade(rgb('#54262c'), 0.96 + 0.08 * h(x, y, 9)); },
    train: (x, y) => (y % 4 === 0 ? rgb('#3b4044') : shade(rgb('#4a5054'), 0.96 + 0.07 * h(x, y, 10))),
    pave: (x, y) => { const j = Math.floor(y / 12), u = (x + (j % 2) * 6) % 12; return u === 0 || y % 12 === 0 ? rgb('#45464a') : shade(pick(pal('#5a5b5e', '#55565a', '#606164'), Math.floor((x + (j % 2) * 6) / 12), j, 11), 0.95 + 0.08 * h(x, y, 11)); },
    dirt: rough(pal('#574a3b', '#61533f', '#6b5c47'), 14, 12), grass: rough(pal('#2f3a28', '#38452e', '#435135'), 9, 13), sandf: rough(pal('#8f8064', '#998a6c', '#a39374'), 16, 14),
    water: (x, y) => withA(noise(x, y * 2, 14, 15) > 0.62 ? rgb('#3f7683') : rgb('#2f6270'), 254),
};
// Walls: what you see of the side, and the cut on top
export const WALLS = {
    plaster: ['#8a7f6c', '#23211f'], brickw: ['#7c4f3e', '#221b19'], log: ['#6a4d36', '#211a15'], velvet: ['#6a2f35', '#1f1417'], wagon: ['#4e5b50', '#191d1b'], prison: ['#7d8279', '#202321'], villa: ['#a89c86', '#2a2722'], mansion: ['#5f4a38', '#1e1814'], bank: ['#4f5a68', '#16191f'], office: ['#8c9092', '#222427'], steelw: ['#5a6064', '#1a1d1f'], marblew: ['#9a978c', '#272623'],
};

// ---------------------------------------------------------------- furniture. b: [w, d, height] of the box it is, or none: then it is a flat picture
const WOOD = rgb('#6e5139'), WOOD2 = rgb('#84644a'), STEEL = rgb('#6d7378'), STEEL2 = rgb('#8a9095'), DARK = rgb('#2a2d31'), WHITE = rgb('#b9b6ac'), PAPER = rgb('#cfc9b6'), RED = rgb('#8c3a30'), GREEN = rgb('#3c5240'), BLUE = rgb('#3e5467');
const lid = (w, d, c, more = []) => [R(-w / 2, -d / 2, w, d, shade(c, 0.6)), R(-w / 2 + 1, -d / 2 + 1, w - 2, d - 2, c), ...more];
const rows = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).flat();
export const FURN = {
    safe: { b: [14, 12, 10], c: '#3d4349', s: lid(14, 12, rgb('#4a5157'), [R(-4, 2.6, 8, 1.4, STEEL2)]) },
    console: { b: [16, 10, 6], c: '#33373c', s: lid(16, 10, rgb('#3c4147'), [R(-7, -4, 6, 3, D), R(1, -4, 6, 3, D), R(-6.4, -3.5, 4.8, 2, own('#7fc4c9')), R(1.6, -3.5, 4.8, 2, own('#5fa3b8')), R(-5, 1.6, 10, 2, rgb('#5a6066'))]) },
    fuse: { b: [10, 5, 12], c: '#5b6268', s: lid(10, 5, STEEL, [R(-1, -1, 2, 2, own('#d2a84a'))]) },
    locker: { b: [14, 9, 14], c: '#4c5a5e', s: lid(14, 9, rgb('#5a6a6f'), [R(-0.5, -4, 1, 8, rgb('#3b474b'))]) },
    desk: { b: [16, 10, 6], c: '#5a4230', s: lid(16, 10, WOOD, [R(-6, -3, 4, 5, PAPER), R(-5, -1.6, 3, 0.7, rgb('#77736a')), R(1.6, -3.4, 5, 3, D), R(2.2, -2.9, 3.8, 1.9, rgb('#54626a'))]) },
    cabinet: { b: [14, 9, 9], c: '#5f655f', s: lid(14, 9, rgb('#727972'), [R(-0.4, -4, 0.8, 8, rgb('#4a4f4a'))]) },
    shelf: { b: [16, 7, 12], c: '#4e3b2b', s: lid(16, 7, rgb('#5a4431'), rows(6, (i) => R(-6.8 + i * 2.3, -2, 1.7, 4, [RED, BLUE, GREEN, PAPER, rgb('#7a6a42'), BLUE][i]))) },
    vending: { b: [14, 10, 13], c: '#7a3a34', s: lid(14, 10, rgb('#6a3530'), [R(-5, 2.4, 10, 1.6, own('#d8dfe0'))]) },
    cooler: { b: [8, 8, 11], c: '#a3a9a8', s: lid(8, 8, rgb('#b3b9b8'), [O(0, 0, 2.6, 2.6, rgb('#5f8fa3'))]) },
    sofa: { b: [16, 10, 4], c: '#4a3a34', s: lid(16, 10, rgb('#5f4a41'), [R(-8, -5, 16, 3, rgb('#443530')), R(-0.4, -2, 0.8, 6, rgb('#443530'))]) },
    column: { b: [11, 11, 19], c: '#8a867a', s: [R(-5.5, -5.5, 11, 11, D), R(-4.5, -4.5, 9, 9, rgb('#2c2b28'))] },
    crate: { b: [13, 13, 9], c: '#5b4633', s: lid(13, 13, WOOD, [L([-5, -5], [5, 5], 1.4, WOOD2), L([5, -5], [-5, 5], 1.4, WOOD2)]) },
    boxes: { b: [15, 14, 13], c: '#6b5540', s: [R(-7.5, -7, 15, 14, D), R(-7, -6.4, 8, 7, rgb('#7d664c')), R(1.4, -6.4, 5.6, 6, rgb('#6e5941')), R(-7, 1, 6.6, 5.6, rgb('#6e5941')), R(0, 0, 7, 6.6, rgb('#8a7255')), R(3, 0, 1, 6.6, rgb('#a5906c'))] },
    deposit: { b: [16, 7, 14], c: '#7d776a', s: lid(16, 7, rgb('#8c8676'), [R(-0.4, -3, 0.8, 6, rgb('#5f5a4f'))]) },
    slots: { b: [12, 10, 12], c: '#5a2f3a', s: lid(12, 10, rgb('#6a3844'), [R(-4, 1.4, 8, 2.4, own('#e8b85c')), R(-3, -3, 6, 2, own('#c9605a'))]) },
    roulette: { b: [22, 14, 6], c: '#4e3424', s: lid(22, 14, rgb('#2f5240'), [O(-5, 0, 5, 5, rgb('#5a3c28')), O(-5, 0, 3.8, 3.8, D), O(-5, 0, 2, 2, rgb('#a07a3e')), R(2, -4, 7, 8, rgb('#3a6650')), R(3, -3, 2, 2, RED), R(6, 1, 2, 2, D)]), wide: true },
    cards: { b: [18, 12, 6], c: '#4e3424', s: lid(18, 12, rgb('#2f5240'), [R(-5, -2, 2.4, 3.4, PAPER), R(-1, 0, 2.4, 3.4, PAPER), R(3, -2.4, 2.4, 3.4, PAPER), O(6, 3, 1, 1, RED)]) },
    seat: { b: [14, 11, 5], c: '#3f4a5a', s: lid(14, 11, rgb('#4d5b70')) },
    bed: { b: [14, 26, 4], c: '#5a5f62', s: lid(14, 26, rgb('#7c8078'), [R(-5.5, -11.5, 11, 5, PAPER), R(-6, -4, 12, 15.6, rgb('#56645f'))]), oy: 5 },
    toilet: { b: [8, 9, 5], c: '#9a9d98', s: lid(8, 9, WHITE, [O(0, 1, 2.6, 2.8, rgb('#6d7a7c'))]) }, sink: { b: [10, 7, 7], c: '#9a9d98', s: lid(10, 7, WHITE, [R(-3, -1.6, 6, 3.6, rgb('#7d898a')), R(-0.5, -3, 1, 2, STEEL)]) },
    table: { b: [16, 14, 5], c: '#565c5e', s: lid(16, 14, rgb('#7b8284')) }, bench: { b: [16, 11, 6], c: '#5a4230', s: lid(16, 11, WOOD, [R(-6, -3, 5, 1.6, STEEL2), R(1, 0, 4, 3, RED)]) },
    stove: { b: [15, 12, 7], c: '#5b6063', s: lid(15, 12, STEEL, [O(-3.4, -2, 2.4, 2.4, D), O(3.4, -2, 2.4, 2.4, D), O(-3.4, 3, 1.8, 1.8, D), O(3.4, 3, 1.8, 1.8, D)]) },
    washer: { b: [13, 12, 9], c: '#8d9290', s: lid(13, 12, rgb('#a3a8a5'), [R(-4, 3, 8, 1.6, BLUE)]) }, weights: { b: [16, 9, 3], c: '#33363a', s: [R(-8, -1, 16, 2, STEEL2), R(-7, -4.5, 3, 9, D), R(4, -4.5, 3, 9, D), R(-3, -3, 6, 6, RED)] },
    hoop: { b: [4, 4, 18], c: '#5a5f62', s: lid(4, 4, STEEL) }, statue: { b: [11, 11, 14], c: '#7f7d74', s: lid(11, 11, rgb('#8c8a80'), [O(0, 0, 3.4, 4, rgb('#a5a396')), O(0.4, 0, 1.8, 1.8, rgb('#bab8ab'))]) },
    fire: { b: [16, 7, 12], c: '#4a4240', s: lid(16, 7, rgb('#55504c'), [R(-5, 1, 10, 2.2, own('#ff9a3c')), R(-3, 1.6, 5, 1.6, own('#ffd27a'))]) }, tv: { b: [16, 6, 8], c: '#1d1f23', s: lid(16, 6, rgb('#26282d'), [R(-7, 1.4, 14, 1.4, own('#8fc4e0'))]) },
    piano: { b: [18, 14, 7], c: '#17181b', s: [P([[-9, -7], [9, -7], [9, 1], [3, 3], [-1, 7], [-9, 7]], D), P([[-8, -6], [8, -6], [8, 0], [2.4, 2], [-1.6, 6], [-8, 6]], rgb('#24262b')), R(-8, 4, 7, 2, WHITE)] }, pool_chair: { b: [9, 18, 3], c: '#8a8676', s: lid(9, 18, rgb('#a9a48f'), rows(4, (i) => R(-3.5, -7 + i * 4, 7, 1, rgb('#7d8c8f')))) },
    vase: { b: [7, 7, 8], c: '#6a5a4a', s: [O(0, 0, 3.4, 3.4, D), O(0, 0, 2.7, 2.7, rgb('#7c6a56')), O(0, 0, 1.3, 1.3, D)] }, bath: { b: [15, 22, 6], c: '#a9aca6', s: lid(15, 22, WHITE, [R(-5, -8.5, 10, 17, rgb('#7fa3ac'), 3)]) },
    till: { on: COUNTER_Z, s: [R(-4, -3.4, 8, 6.4, D, 0.6), R(-3.4, -2.8, 6.8, 2.6, own('#7fae8a')), R(-3.4, 0.4, 6.8, 2, STEEL)], open: [R(-4, -3.4, 8, 6.4, D, 0.6), R(-3.4, -2.8, 6.8, 2.6, rgb('#33403a')), R(-3.6, 0, 7.2, 4.6, STEEL), R(-3, 0.8, 6, 3, D)] },
    plant: { leaf: true }, lamp: { s: [O(0, 0, 4, 4, D), O(0, 0, 3.2, 3.2, own('#f0cf92')), O(0, 0, 1, 1, rgb('#fff4dd'))], z: 12 },
    chair: { s: [R(-3.6, -3.4, 7.2, 6.8, D, 1.4), R(-2.9, -2.7, 5.8, 5.4, rgb('#4c4a46'), 1), R(-3.4, 1.8, 6.8, 1.8, rgb('#2f2e2c'), 0.8)], z: 3 },
    rope: { s: [R(-8, -0.6, 16, 1.2, rgb('#7a2f35')), O(-7, 0, 1.7, 1.7, D), O(-7, 0, 1.1, 1.1, rgb('#a58a4a')), O(7, 0, 1.7, 1.7, D), O(7, 0, 1.1, 1.1, rgb('#a58a4a'))], z: 5 },
    poster: { s: [R(-5, -1.6, 10, 3.2, D), R(-4.4, -1, 8.8, 2, rgb('#8a6a4a'))], z: 6 }, hole: { s: [O(0, 0, 6, 4, D), O(0, 0.4, 4.6, 2.8, rgb('#050506'))], z: 1 },
    mat: { s: [R(-6, -4, 12, 8, rgb('#4a4238'), 1), R(-5, -3, 10, 6, rgb('#5a5044'), 1)], z: 0 },
    // things worth taking
    cash: { s: [R(-3.6, -2.6, 7.2, 5.2, D, 0.6), R(-3, -2, 6, 4, rgb('#7f9a66')), R(-0.8, -2, 1.6, 4, PAPER)], z: 1 },
    bag: { s: [R(-6, -4, 12, 8, D, 2.6), R(-5.3, -3.3, 10.6, 6.6, rgb('#565b4a'), 2.2), R(-2.4, -0.6, 4.8, 1.2, rgb('#a39e85')), R(-4.6, -3, 0.9, 6, rgb('#3a3e32')), R(3.7, -3, 0.9, 6, rgb('#3a3e32'))], z: 2 },
    gold: { s: [R(-5.4, -3.4, 10.8, 6.8, D, 0.6), ...[[-4.8, -2.8], [0.2, -2.8], [-2.4, 0.2]].map(([x, y]) => R(x, y, 4.6, 2.6, rgb('#c29a45')))], z: 2 },
    keycard: { s: [R(-3.4, -2.2, 6.8, 4.4, D, 0.6), R(-2.8, -1.6, 5.6, 3.2, rgb('#b0463a')), R(-2.8, -0.4, 5.6, 0.8, PAPER)], z: 2 }, bluecard: { s: [R(-3.4, -2.2, 6.8, 4.4, D, 0.6), R(-2.8, -1.6, 5.6, 3.2, rgb('#3f6f9a')), R(-2.8, -0.4, 5.6, 0.8, PAPER)], z: 2 },
    medkit: { s: [R(-4.4, -3.4, 8.8, 6.8, D, 1), R(-3.8, -2.8, 7.6, 5.6, WHITE, 0.6), R(-0.8, -2, 1.6, 4, RED), R(-2, -0.8, 4, 1.6, RED)], z: 2 }, ammo: { s: [R(-3.4, -2.6, 6.8, 5.2, D, 0.6), R(-2.8, -2, 5.6, 4, rgb('#6a5a34')), R(-2, -1.4, 1, 2.8, rgb('#c29a45')), R(0, -1.4, 1, 2.8, rgb('#c29a45'))], z: 2 },
    uniform: { s: [P([[-6, -3], [-2, -5], [2, -5], [6, -3], [4.4, 0], [3, -1], [3, 5], [-3, 5], [-3, -1], [-4.4, 0]], D), P([[-5, -3], [-2, -4.3], [2, -4.3], [5, -3], [4, -1.4], [2.3, -2], [2.3, 4.3], [-2.3, 4.3], [-2.3, -2], [-4, -1.4]], rgb('#c9c4b6'))], z: 1 },
    spoon: { s: [L([-3, 2], [1.6, -1], 1.4, STEEL2), O(2.8, -1.8, 1.8, 1.5, STEEL2)], z: 6 }, hook: { s: [L([-3, 0], [2, 0], 1.6, STEEL2), L([2, 0], [3, 2.4], 1.6, STEEL2), L([3, 2.4], [1, 3.4], 1.4, STEEL2)], z: 1 },
    ledger: { s: [R(-4, -3, 8, 6, D, 0.6), R(-3.4, -2.4, 6.8, 4.8, RED), R(2.2, -2.4, 1, 4.8, PAPER)], z: 2 }, deeds: { s: [R(-4.4, -3.4, 8.8, 6.8, D), R(-3.8, -2.8, 7.6, 5.6, PAPER), R(-2.6, -1.6, 5, 0.8, rgb('#77736a')), R(-2.6, 0, 5, 0.8, rgb('#77736a'))], z: 2 },
    parcel: { s: [R(-3.6, -2.6, 7.2, 5.2, D, 0.8), R(-3, -2, 6, 4, PAPER, 0.6), R(-3, -0.4, 6, 0.9, RED)], z: 2 }, letter: { s: [R(-3.6, -2.4, 7.2, 4.8, D), R(-3, -1.8, 6, 3.6, PAPER), L([-3, -1.8], [0, 0.6], 0.7, rgb('#8c8879')), L([3, -1.8], [0, 0.6], 0.7, rgb('#8c8879'))], z: 2 },
};
FURN.sheet = { b: [15, 13, 5], c: '#8d8a80', s: [R(-7.5, -6.5, 15, 13, D, 2), O(-2, -1, 5, 4.6, PAPER), O(3, 1.6, 4, 3.6, WHITE), O(0, 3, 3.6, 2.6, rgb('#a5a298'))] };
FURN.wallspot = FURN.mat; FURN.weights.b[2] = 3;
export const DOORS = { door: ['#7a5a3f', 2], locked: ['#5b6268', 2], vault: ['#8a9095', 6], gate: ['#3d4347', 1], glass: ['#8fb0b8', 1] };

// map: what readRoom() made of it
export function createRoomWorld(room, map) {
    const w = map.W, ht = map.H, ground = createSheet(w, ht, rgb('#08090b')), roofs = createSheet(w, ht), solids = [], lamps = [];
    const style = WALLS[room.walls] ?? WALLS.plaster, side = style[0], cut = rgb(style[1]), rim = mix(cut, rgb(side), 0.42);
    const at = (x, y) => map.at(x, y), wall = (x, y) => at(x, y) === T.WALL, solidish = (x, y) => [T.WALL, T.GLASS, T.VOID].includes(at(x, y));
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
        const f = FLOORS[map.floor[ty * map.w + tx]];
        if (f) ground.fill(tx * T16, ty * T16, T16, T16, f);
    }
    // Where floor meets wall it is darker; doors have a sill
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
        const k = at(tx, ty), x = tx * T16, y = ty * T16;
        if (k === T.FLOOR || k === T.COUNTER) { if (wall(tx, ty - 1)) { ground.dimRect(x, y, 16, 4, 0.72); ground.dimRect(x, y + 4, 16, 3, 0.86); } if (wall(tx - 1, ty)) ground.dimRect(x, y, 3, 16, 0.8); if (wall(tx + 1, ty)) ground.dimRect(x + 14, y, 2, 16, 0.84); if (wall(tx, ty + 1)) ground.dimRect(x, y + 14, 16, 2, 0.84); }
        if (k >= T.DOOR) ground.dimRect(x, y, 16, 16, 0.7);
    }
    // Walls as few boxes as will do: runs from left to right, then whole columns of equal runs
    const runs = [];
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) if (wall(tx, ty)) { let n = 1; while (wall(tx + n, ty)) n++; const up = runs.find((r) => r.x === tx && r.w === n && r.y + r.h === ty); if (up) up.h++; else runs.push({ x: tx, y: ty, w: n, h: 1 }); tx += n - 1; }
    for (const r of runs) solids.push({ x: r.x * 16, y: r.y * 16, w: r.w * 16, h: r.h * 16, z0: 0, z: WALL_Z, wall: 8, c: side, seed: 1 });
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
        const x = tx * 16, y = ty * 16, k = at(tx, ty);
        if (k === T.WALL) {
            roofs.fill(x, y, 16, 16, (i, j) => shade(cut, 0.94 + 0.1 * h(i, j, 21)));
            const open = (a, b) => at(a, b) !== T.WALL && at(a, b) !== T.VOID && a >= 0 && b >= 0 && a < map.w && b < map.h;
            if (open(tx, ty - 1)) roofs.rect(x, y, 16, 1, rim); if (open(tx, ty + 1)) roofs.rect(x, y + 15, 16, 1, rim);
            if (open(tx - 1, ty)) roofs.rect(x, y, 1, 16, rim); if (open(tx + 1, ty)) roofs.rect(x + 15, y, 1, 16, rim);
            for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (open(tx + a, ty + b)) roofs.set(x + (a > 0 ? 15 : 0), y + (b > 0 ? 15 : 0), rim);
        } else if (k === T.GLASS) {
            const wide = solidish(tx - 1, ty) || solidish(tx + 1, ty), b = wide ? { x, y: y + 5, w: 16, h: 6 } : { x: x + 5, y, w: 6, h: 16 };
            solids.push({ ...b, z0: 0, z: 7, wall: 0, c: '#5d6b70', seed: 1 });
            roofs.rect(b.x, b.y, b.w, b.h, rgb('#39454a')); roofs.rect(b.x + (wide ? 0 : 2), b.y + (wide ? 2 : 0), wide ? 16 : 2, wide ? 2 : 16, rgb('#a9c6cc'));
        } else if (k === T.COUNTER) {
            const c = (a, b) => at(a, b) === T.COUNTER, t = c(tx, ty - 1) || c(tx, ty + 1), wide = c(tx - 1, ty) || c(tx + 1, ty) || !t, b = wide && !t ? { x, y: y + 2, w: 16, h: 12 } : { x: wide ? x : x + 2, y, w: wide ? 16 : 12, h: 16 };
            solids.push({ ...b, z0: 0, z: COUNTER_Z, wall: 0, c: '#5a4230', seed: 1 });
            roofs.fill(b.x, b.y, b.w, b.h, (i, j) => (j === b.y || j === b.y + b.h - 1 ? WOOD : shade(rgb('#8c7458'), 0.95 + 0.08 * h(i >> 2, j, 5))));
        }
    }
    // Furniture that stays where it is
    for (const t of map.things) {
        const f = FURN[t.kind];
        if (!f?.b || t.touch) continue;
        const [bw, bd, bz] = f.b, x = Math.round(t.x - bw / 2), y = Math.round(t.y - bd / 2 + (f.oy ?? 0));
        solids.push({ x, y, w: bw, h: bd, z0: 0, z: bz, wall: 0, c: f.c, seed: 1 });
        roofs.blit(draw(f.s, { w: bw, h: bd, ox: bw / 2, oy: bd / 2 }), x, y);
        ground.dimRect(x - 1, y + 2, bw + 3, bd + 1, 0.72);
    }
    // Lamps hang where there is room for them, one to every few steps
    const has = [];
    for (let ty = 1; ty < map.h - 1; ty++) for (let tx = 1; tx < map.w - 1; tx++) {
        const f = map.floor[ty * map.w + tx], outside = ['pave', 'dirt', 'grass', 'sandf', 'water'].includes(f);
        if (at(tx, ty) !== T.FLOOR || !f || room.dim) continue;
        const free = (a, b) => at(tx + a, ty + b) === T.FLOOR;
        if (!free(1, 0) || !free(-1, 0) || !free(0, 1) || !free(0, -1)) continue;
        if (has.some((o) => Math.abs(o[0] - tx) < (outside ? 9 : 6) && Math.abs(o[1] - ty) < (outside ? 6 : 4))) continue;
        has.push([tx, ty]);
        lamps.push({ x: (tx + 0.5) * 16, y: (ty + 0.5) * 16, z: 17, r: outside ? 70 : 84, c: outside ? [1, 0.72, 0.42] : room.lampLight ?? [1, 0.9, 0.74], k: outside ? 0.5 : 0.5 });
    }
    return { kind: 'room', room, map, size: [w, ht], ground, roofs, solids, height: heights(solids, w, ht), still: [], lamps, bounds: { x0: 0, y0: 0, x1: w, y1: ht } };
}
void P;

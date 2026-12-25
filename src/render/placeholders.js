import BUILDINGS from '../content/buildingList.js';
import PROPS from '../content/props.json';

// Plain boxes for art that hasn't been drawn yet. They carry normals, heights and
// glow like the real thing, so the light can be judged before the art exists.
const LOOK = {
    old: [[150, 74, 67], [82, 46, 66], [255, 178, 77]], docks: [[34, 97, 92], [52, 59, 94], [64, 242, 204]],
    frost: [[135, 97, 65], [189, 215, 234], [255, 190, 100]], foundry: [[130, 64, 42], [52, 59, 94], [255, 120, 50]],
    neon: [[79, 53, 112], [35, 40, 69], [255, 64, 191]], beach: [[226, 115, 112], [220, 196, 149], [255, 160, 120]],
    desert: [[194, 165, 122], [130, 64, 42], [255, 204, 89]], garden: [[125, 118, 128], [51, 131, 111], [170, 255, 120]],
    downtown: [[59, 89, 146], [52, 59, 94], [204, 230, 255]],
};
const TILE_COLORS = [
    [20, 22, 40], [51, 55, 72], [95, 90, 102], [125, 131, 143], [110, 104, 110], [140, 132, 140], [62, 67, 86], [29, 60, 100],
    [61, 117, 68], [135, 97, 65], [148, 184, 216], [74, 75, 88], [135, 97, 65], [220, 196, 149], [120, 40, 30], [74, 80, 101],
];

export function drawPlaceholders(families, ground) {
    const todo = [];
    for (const [id, b] of Object.entries(BUILDINGS)) if (!families.buildings.has(id)) todo.push({ family: 'buildings', id, w: b.w * 16, h: b.d * 16 + b.h, ax: 0, ay: b.d * 16 + b.h - 1, b });
    for (const [id, p] of Object.entries(PROPS)) if (!families.props.has(id) && !families.props.has(`${id}_0`)) todo.push({ family: 'props', id, w: p.w, h: p.h, ax: p.w >> 1, ay: p.h - 1, p });
    if (![...families.vehicles.keys()].length) for (let i = 0; i < 48; i++) if (i <= 12 || i >= 36) todo.push({ family: 'vehicles', id: `_box_${i}`, w: 44, h: 50, ax: 22, ay: 28, a: i / 48 * Math.PI * 2 });
    if (!families.people.size) todo.push({ family: 'people', id: '_someone', w: 9, h: 17, ax: 4, ay: 16, person: true });
    if (!ground) for (let k = 0; k < 16; k++) for (let v = 0; v < 4; v++) todo.push({ ground: `k${k}_${v}`, w: 16, h: 16, ax: 0, ay: 0, k, v });
    if (!todo.length) return null;

    const W = 2048;
    todo.sort((a, b) => b.h - a.h);
    let x = 1, y = 1, shelf = 0;
    for (const t of todo) {
        if (x + t.w + 1 > W) { x = 1; y += shelf + 1; shelf = 0; }
        t.x = x; t.y = y; x += t.w + 1; shelf = Math.max(shelf, t.h);
    }
    const H = y + shelf + 1;
    const c = new Uint8Array(W * H * 4), n = new Uint8Array(W * H * 4), e = new Uint8Array(W * H * 4);
    const put = (px, py, col, nx = 0, ny = 0, z = 0, gloss = 0, glow = null, own = false) => {
        const o = (py * W + px) * 4;
        c[o] = col[0]; c[o + 1] = col[1]; c[o + 2] = col[2]; c[o + 3] = 255;
        n[o] = 128 + nx * 127; n[o + 1] = 128 + ny * 127; n[o + 2] = Math.min(255, z); n[o + 3] = gloss > 1.5 ? 255 : 128 + 122 * gloss;
        if (glow) { e[o] = glow[0]; e[o + 1] = glow[1]; e[o + 2] = glow[2]; }
        e[o + 3] = own ? 128 : 255;
    };
    const mul = (col, k) => col.map((v) => Math.max(0, Math.min(255, v * k)));
    const frames = [];
    const tiles = ground ? null : {};

    for (const t of todo) {
        if (t.ground) {
            tiles[t.ground] = [t.x, t.y, 16, 16, 0, 0];
            const cobble = t.k === 2 || t.k === 5 || t.k === 3;
            for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
                const s = t.k === 3 || t.k === 5 ? 16 : 8, jj = j % s, ii = (i + ((j / s | 0) % 2) * 4) % s;
                const gap = cobble && (jj === 0 || ii === 0);
                const wob = ((i * 7 + j * 13 + t.v * 31) % 23) === 0 ? 0.9 : 1;
                put(t.x + i, t.y + j, mul(TILE_COLORS[t.k], gap ? 0.78 : wob), cobble ? (ii === 1 ? -0.3 : ii === s - 1 ? 0.3 : 0) : 0, cobble ? (jj === 1 ? -0.3 : jj === s - 1 ? 0.3 : 0) : 0, 0,
                    t.k === 7 ? 2 : t.k === 10 ? 0.7 : 0.12, t.k === 14 ? [255, 110, 30] : null, true);
            }
            continue;
        }
        frames.push([t.family, t.id, [t.x, t.y, t.w, t.h, t.ax, t.ay]]);
        if (t.b) {
            const { b } = t, roofRows = b.d * 16;
            const [wall, roof, glow] = LOOK[b.region] || LOOK.downtown;
            for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) {
                const edge = i === 0 || i === t.w - 1;
                if (j < roofRows) {
                    const lip = i < 3 || i > t.w - 4 || j < 3 || j > roofRows - 4;
                    put(t.x + i, t.y + j, mul(roof, lip ? 1.25 : (j % 8 === 0 ? 0.85 : 1)), 0, lip ? 0 : (j % 8 === 1 ? 0.25 : 0), b.h, 0.1);
                    continue;
                }
                const z = t.h - 1 - j, up = z % 22, ci = (i + 4) % 20;
                const pane = up >= 8 && up <= 17 && ci >= 6 && ci <= 13 && i > 5 && i < t.w - 5 && z < b.h - 3;
                const on = ((((i + 4) / 20 | 0) * 7 + (z / 22 | 0) * 5 + b.w) % 5) < 3;
                if (pane) put(t.x + i, t.y + j, [35, 48, 80], 0, 0.95, z, 0.8, on ? mul(glow, ci === 9 || up === 13 ? 0.55 : 0.95) : null);
                else {
                    const row = z % 5 === 0, col = (i + (z / 5 | 0) * 5) % 10 === 0;
                    put(t.x + i, t.y + j, mul(wall, edge ? 0.6 : row || col ? 0.84 : 1), col ? 0.25 : 0, row ? 0.7 : 0.97, z, 0.05);
                }
            }
        } else if (t.a !== undefined) {
            const f = [Math.cos(t.a), Math.sin(t.a)], L = 17, B = 8.5;
            for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) for (let z = 13; z >= 1; z--) {
                const gx = i - t.ax, gy = j - t.ay + z;
                const u = gx * f[0] + gy * f[1], v = -gx * f[1] + gy * f[0];
                const cabin = z > 7;
                const inX = cabin ? u > -10 && u < 4 : Math.abs(u) < L - (z < 3 ? 1 : 0), inY = Math.abs(v) < (cabin ? B - 1.5 : B);
                if (!inX || !inY) continue;
                const top = z === (cabin ? 13 : 7);
                const du = cabin ? Math.min(u + 10, 4 - u) : L - Math.abs(u), dv = (cabin ? B - 1.5 : B) - Math.abs(v);
                const side = du < dv ? [Math.sign(cabin ? u + 3 : u), 0] : [0, Math.sign(v)];
                const nx = side[0] * f[0] - side[1] * f[1], ny = side[0] * f[1] + side[1] * f[0];
                const glass = cabin && !top && z > 8;
                const front = !cabin && !top && u > L - 2 && Math.abs(v) > 3.5 && z > 3, rear = !cabin && !top && u < -L + 2 && Math.abs(v) > 3.5 && z > 3;
                const tyre = z < 3;
                const shade = top ? 205 : 150;
                put(t.x + i, t.y + j, tyre ? [30, 30, 40] : glass ? [40, 60, 90] : [shade, 0, shade], top ? 0 : nx * 0.9, top ? 0 : ny * 0.9, z, glass ? 0.8 : 0.5,
                    front ? [255, 240, 200] : rear ? [255, 40, 30] : null, true);
                break;
            }
        } else if (t.p) {
            const { p } = t, lamp = p.kind === 'lamp', lit = p.light;
            const flat2 = p.kind === 'ramp';
            for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) {
                const z = t.h - 1 - j, dx = (i - t.ax) / Math.max(1, t.w / 2);
                if (flat2) { put(t.x + i, t.y + j, [169, 128, 82], 0, 0.2, 2 + (i / t.w) * 10); continue; }
                const head = z > t.h * 0.72;
                if ((lamp || p.h > 30) && !head && Math.abs(i - t.ax) > (lamp ? 1 : 2)) continue;
                const round = Math.hypot(dx, (z - t.h * 0.84) / (t.h * 0.16));
                if ((lamp || p.h > 30) && head && round > 1) continue;
                const leafy = /tree|pine|palm|bush|hedge|topiary|cactus|joshua/.test(t.id);
                const glow = lit && (lamp ? head && round < 0.8 : z > t.h * 0.4 && Math.abs(dx) < 0.6);
                put(t.x + i, t.y + j, leafy && (head || p.h <= 30) ? [61, 117, 68] : lamp ? [52, 59, 94] : [135, 97, 65], dx * 0.8, 0.5, z, 0.2, glow ? [255, 214, 150] : null, /fire|glow|voss/.test(t.id));
            }
        } else {
            for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) {
                const z = t.h - 1 - j;
                if (z > 11 && Math.abs(i - 4) > 2) continue;
                put(t.x + i, t.y + j, z > 11 ? [219, 163, 119] : z > 5 ? [59, 89, 146] : [35, 40, 69], (i - 4) / 6, 0.6, z);
            }
        }
    }
    return { w: W, h: H, c, n, e, frames, ground: tiles };
}

// Stand-in for groundTiles.js
export const placeholderGround = (world, frames) => {
    const names = Object.keys(frames);
    const base = new Uint16Array(world.ground.length), over = new Uint16Array(world.ground.length);
    for (let i = 0; i < base.length; i++) base[i] = names.indexOf(`k${world.ground[i] & 15}_${(i * 7 + (i / world.tiles | 0) * 3) & 3}`) + 1;
    return { base, over };
};

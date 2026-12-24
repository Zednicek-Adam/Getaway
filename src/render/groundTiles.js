// Picks the ground picture for every tile of the world.
//
// `frames` is the frames object of public/art/ground.json. A tile index i means:
//   0      nothing
//   i > 0  frameNames(frames)[i - 1]: the frames in the order they stand in the file (it is written sorted)
// base covers the whole tile; over lies on top of it where its alpha is set and brings its own normals and gloss.
// What the tile names mean is explained at the top of tools/art/ground.py.
import { BLOCK_TILES } from '../core/constants.js';
import { hash2 } from '../core/rng.js';
import { G } from '../core/world/types.js';
import { REGIONS, regionOfBlock } from '../content/regions.js';

export const frameNames = (frames) => Object.keys(frames);

// Nothing in the atlas cycles: water moves in the shader (gloss 2), so this stays empty.
export const ANIMATED = {};

const TYPES = 16;
const VARIANTS = 4;
const SURFACE = {
    [G.ROAD]: 'road', [G.STREET]: 'street', [G.SIDEWALK]: 'sidewalk', [G.LOT]: 'lot', [G.PLAZA]: 'plaza', [G.PARKING]: 'parking',
    [G.WATER]: 'water', [G.GRASS]: 'grass', [G.PATH]: 'path', [G.ICE]: 'ice', [G.RAIL]: 'road', [G.WOOD]: 'wood', [G.SAND]: 'sand',
    [G.SLAG]: 'slag', [G.BRIDGE]: 'bridge',
};
// Ground loose enough to creep over what is next to it, strongest first
const SOFT = [[G.GRASS, 'grass'], [G.LOT, 'lot'], [G.SAND, 'sand'], [G.PATH, 'path']];
// Regions where even grass is kept behind a kerb
const NEAT = new Set(['old', 'neon', 'garden', 'downtown']);

// Neighbours, in the order of the mask's bits: N E S W NE SE SW NW
const DX = [0, 1, 0, -1, 1, 1, -1, -1];
const DY = [-1, 0, 1, 0, -1, 1, 1, -1];

// A corner only shows when both sides next to it are clear
const REDUCE = new Uint8Array(256).map((_, m) => {
    if (m & 3) m &= ~16;
    if (m & 6) m &= ~32;
    if (m & 12) m &= ~64;
    if (m & 9) m &= ~128;
    return m;
});

// Big painted things: [name, tiles wide, tiles high, on what, chance per 8 x 8 tile cell]
const PAINTED = {
    old: [['hopscotch', 1, 4, [G.SIDEWALK, G.PLAZA], 0.1]],
    docks: [['bay4', 2, 2, [G.LOT], 0.12], ['bay7', 2, 2, [G.LOT], 0.12], ['bay9', 2, 2, [G.LOT], 0.12], ['hazard', 4, 1, [G.LOT, G.STREET], 0.12]],
    frost: [['sledge', 4, 1, [G.LOT, G.PATH], 0.25]],
    foundry: [['hazard', 4, 1, [G.LOT, G.STREET, G.PLAZA], 0.2]],
    neon: [['carpet', 2, 4, [G.PLAZA, G.SIDEWALK], 0.25]],
    beach: [['sun', 2, 2, [G.PLAZA, G.SIDEWALK], 0.15]],
    desert: [['route', 2, 2, [G.ROAD, G.STREET], 0.15]],
    garden: [['rose', 2, 2, [G.PLAZA, G.PATH], 0.12]],
    downtown: [['vossonly', 4, 1, [G.PARKING, G.STREET], 0.2]],
};
// How wet each region is: chance of a pool (2 x 2) per cell, and of a small puddle per tile
const WET = { old: [0.3, 0.012], docks: [0.4, 0.015], frost: [0, 0], foundry: [0.2, 0.008], neon: [0.5, 0.02], beach: [0, 0], desert: [0, 0], garden: [0.08, 0.003], downtown: [0.25, 0.01] };

const SPOTS = [[3, 2], [2, 1], [2, 2], [1, 1]];

// Everything the picker needs, looked up once by name instead of once per tile
function buildTables(frames) {
    const at = new Map(frameNames(frames).map((name, i) => [name, i + 1]));
    const find = (name) => at.get(name) || 0;
    // Straight edges come in three shapes: [mask, mask with shape 1, with shape 2]
    const shaped = (prefix) => [0, 1, 2].map((k) => new Uint16Array(256).map((_, m) => (m ? find(`${prefix}_${REDUCE[m]}${k ? `_${k}` : ''}`) || find(`${prefix}_${REDUCE[m]}`) : 0)));
    const masked = (prefix) => new Uint16Array(256).map((_, m) => (m ? find(`${prefix}_${REDUCE[m]}`) : 0));
    return REGIONS.map(({ id }) => {
        const base = new Uint16Array(TYPES * VARIANTS * 16);
        for (const [g, name] of Object.entries(SURFACE)) {
            for (let v = 0; v < VARIANTS; v++) {
                for (let k = 0; k < 16; k++) base[(g * VARIANTS + v) * 16 + k] = find(`${id}_${name}_${v}_${k & 3}${k >> 2}`);
            }
        }
        const rail = new Uint16Array(2 * 4 * 4 * 4); // [turned][width - 1][across][along]
        for (let k = 0; k < rail.length; k++) rail[k] = find(`${id}_rail_${k >> 6 ? 'v' : 'h'}${((k >> 4) & 3) + 1}_${(k >> 2) & 3}_${k & 3}`);
        const soft = SOFT.map(([g, name]) => ({ g, edge: shaped(`${id}_${name}_edge`) })).filter((s) => s.edge[0][1]);
        const strength = new Uint8Array(TYPES); // who creeps over whom
        soft.forEach((s, i) => { strength[s.g] = soft.length - i; });
        const neat = NEAT.has(id);
        const raised = new Uint8Array(TYPES);
        raised[G.SIDEWALK] = raised[G.PLAZA] = 1;
        if (neat) for (const s of soft) if (s.g !== G.PATH && s.g !== G.SAND) raised[s.g] = 1;
        const mark = new Uint16Array(64 * 3);
        for (let k = 0; k < mark.length; k++) mark[k] = find(`${id}_mark_${Math.floor(k / 3)}_${k % 3}`);
        const list = (...names) => names.map((n) => find(`${id}_d_${n}`)).filter(Boolean);
        const pieces = (name, w, h) => Array.from({ length: w * h }, (_, k) => find(`${id}_d_${name}_${k % w}${Math.floor(k / w)}`));
        return {
            base, rail, soft, strength, raised, mark,
            kerb: [masked(`${id}_kerb_road`), masked(`${id}_kerb_street`)],
            gutter: [masked(`${id}_gutter_road`), masked(`${id}_gutter_street`)],
            gutterExtra: ['road', 'street'].map((r) => new Uint16Array(27).map((_, k) => find(`${id}_gutter_${r}_${k % 9}_${Math.floor(k / 9)}`))),
            hardEdge: [shaped(`${id}_road_edge`), shaped(`${id}_street_edge`)],
            quay: masked(`${id}_quay`), wall: masked(`${id}_wall`), shore: masked(`${id}_shore`), jetty: masked(`${id}_jetty`), slagwall: masked(`${id}_slagwall`),
            wallExtra: [1, 2, 3].map((k) => find(`${id}_wall_1_${k}`)),
            busy: id === 'docks' ? 0.3 : 0.12,
            onRoad: list('manhole', 'crack0', 'crack1', 'crack2'),
            onStreet: list('manhole', 'grate'),
            tyres: list('tyreh', 'tyrev'),
            litter: list('leaves0', 'leaves1', 'leaves2'),
            puddles: list('puddle0', 'puddle1', 'puddle2'),
            wet: WET[id],
            // Stains, repairs, drifts: [3 x 2, 2 x 1, 2 x 2, 1 x 1] per surface, thrown about so the ground never repeats
            spots: Array.from({ length: TYPES }, (_, g) => (SURFACE[g] && g !== G.RAIL ? SPOTS.map(([w, h], v) => ({ w, h, tiles: pieces(`${SURFACE[g]}_spot${v}`, w, h) })).filter((b) => b.tiles.some(Boolean)) : [])),
            big: [
                ...PAINTED[id].map(([name, w, h, on, chance]) => ({ w, h, on, chance, tiles: pieces(name, w, h) })),
                ...[[2, 1], [1, 1], [2, 2]].map(([w, h], v) => ({ w, h, on: [G.LOT, G.STREET, G.PARKING, ...(id === 'foundry' ? [G.ROAD] : [])], chance: 0.35, tiles: pieces(`stain${v}`, w, h) })),
                ...[0, 1, 2].map((v) => ({ w: 2, h: 2, on: [G.ROAD, G.STREET, G.PARKING, ...(id === 'garden' ? [] : [G.LOT, G.PLAZA])], chance: WET[id][0], tiles: pieces(`pool${v}`, 2, 2) })),
            ].filter((b) => b.tiles.some(Boolean)),
        };
    });
}

export function buildGroundIndices(world, frames) {
    const { ground } = world;
    const paint = world.mark || new Uint8Array(ground.length);
    const size = Math.round(Math.sqrt(ground.length));
    const base = new Uint16Array(ground.length);
    const over = new Uint16Array(ground.length);
    const tables = buildTables(frames);
    const blocks = Math.ceil(size / BLOCK_TILES);
    const regionAt = new Uint8Array(blocks * blocks);
    for (let i = 0; i < regionAt.length; i++) regionAt[i] = Math.max(0, regionOfBlock(i % blocks, Math.floor(i / blocks)));

    const isHardRoad = (g) => g === G.ROAD || g === G.STREET || g === G.BRIDGE;
    const isLow = (g) => isHardRoad(g) || g === G.PARKING || g === G.RAIL;
    const near = new Uint8Array(8);
    const maskOf = (test) => {
        let m = 0;
        for (let k = 0; k < 8; k++) if (test(near[k])) m |= 1 << k;
        return m;
    };
    // A road next door may be the main kind or a street: the kerb has to show the right one in its rounded corners
    const roadKind = (mask) => {
        for (let k = 0; k < 8; k++) if (mask & (1 << k) && near[k] !== G.STREET) return 0;
        return 1;
    };
    const run = (i, step, room) => {
        let n = 0;
        while (n < room && n < 12 && ground[i + step * (n + 1)] === G.RAIL) n++;
        return n;
    };

    for (let y = 0, i = 0; y < size; y++) {
        for (let x = 0; x < size; x++, i++) {
            const g = ground[i];
            if (!g) continue;
            const t = tables[regionAt[Math.floor(y / BLOCK_TILES) * blocks + Math.floor(x / BLOCK_TILES)]];
            const v = Math.floor(hash2(x >> 2, y >> 2, g) * VARIANTS);
            base[i] = t.base[(g * VARIANTS + v) * 16 + (y & 3) * 4 + (x & 3)];
            if (g === G.RAIL) {
                const l = run(i, -1, x), r = run(i, 1, size - 1 - x), u = run(i, -size, y), d = run(i, size, size - 1 - y);
                const turned = u + d > l + r;
                const width = turned ? l + r + 1 : u + d + 1;
                const across = (turned ? l : u) % 4;
                base[i] = t.rail[((turned ? 1 : 0) << 6) | ((Math.min(4, width) - 1) << 4) | (across << 2) | ((turned ? y : x) & 3)] || base[i];
            }
            const h = hash2(x, y, 11);
            if (paint[i]) {
                over[i] = t.mark[paint[i] * 3 + Math.floor(h * 3)];
                if (over[i]) continue;
            }
            let same = true;
            for (let k = 0; k < 8; k++) {
                const nx = x + DX[k], ny = y + DY[k];
                near[k] = nx < 0 || ny < 0 || nx >= size || ny >= size ? g : ground[ny * size + nx] || g;
                if (near[k] !== g) same = false;
            }
            if (same) continue;

            if (g === G.WATER) {
                const deck = maskOf((n) => n === G.WOOD || n === G.BRIDGE);
                const land = maskOf((n) => n !== G.WATER && n !== G.WOOD && n !== G.BRIDGE && n !== G.ICE);
                const gentle = t.shore[1] && !maskOf((n) => n === G.SIDEWALK || n === G.PLAZA || isLow(n));
                if (deck && !(land & 1)) over[i] = t.jetty[deck];
                else if (land) {
                    over[i] = (gentle ? t.shore : t.wall)[land];
                    if (!gentle && REDUCE[land] === 1 && h < t.busy) over[i] = t.wallExtra[Math.floor((h / t.busy) * 3)];
                }
                continue;
            }
            if (g === G.SLAG) {
                over[i] = t.slagwall[maskOf((n) => n !== G.SLAG)];
                continue;
            }
            const strength = t.strength[g];
            const water = maskOf((n) => n === G.WATER);
            if (water && g !== G.WOOD && g !== G.ICE && !(strength && t.shore[1])) {
                over[i] = t.quay[water];
                if (over[i]) continue;
            }
            if (t.raised[g]) {
                const m = maskOf(isLow);
                if (m) {
                    over[i] = t.kerb[roadKind(m)][m];
                    continue;
                }
            } else if (strength) {
                const m = maskOf(isHardRoad);
                if (m) {
                    over[i] = t.hardEdge[roadKind(m)][Math.floor(h * 3)][m];
                    continue;
                }
            } else if (isLow(g)) {
                const m = maskOf((n) => t.raised[n]);
                if (m && g !== G.RAIL) {
                    const kind = g === G.STREET ? 1 : 0;
                    const one = REDUCE[m];
                    over[i] = t.gutter[kind][m];
                    if (one < 9 && h < 0.09) over[i] = t.gutterExtra[kind][(h < 0.03 ? 9 : 18) + one] || over[i];
                    continue;
                }
            }
            // The strongest soft neighbour creeps in
            if (isHardRoad(g)) continue;
            for (const s of t.soft) {
                if (t.strength[s.g] <= strength || (t.raised[s.g] && isLow(g))) continue;
                const m = maskOf((n) => n === s.g);
                if (m) {
                    over[i] = s.edge[Math.floor(h * 3)][m];
                    break;
                }
            }
        }
    }

    const place = (x, y, { w, h, tiles }, kind) => {
        if (x + w > size || y + h > size) return;
        for (let k = 0; k < w * h; k++) {
            const j = (y + Math.floor(k / w)) * size + x + (k % w);
            if (ground[j] !== kind || over[j]) return;
        }
        for (let k = 0; k < w * h; k++) over[(y + Math.floor(k / w)) * size + x + (k % w)] = tiles[k];
    };

    // Big decals: a few tries per 8 x 8 tile cell, only where all their tiles are free
    for (let cy = 0; cy < size >> 3; cy++) {
        for (let cx = 0; cx < size >> 3; cx++) {
            const t = tables[regionAt[Math.floor(cy * 8 / BLOCK_TILES) * blocks + Math.floor(cx * 8 / BLOCK_TILES)]];
            for (let b = 0; b < t.big.length; b++) {
                const { w, h, on, chance } = t.big[b];
                if (hash2(cx, cy, 100 + b) > chance) continue;
                const x = cx * 8 + Math.floor(hash2(cx, cy, 200 + b) * (9 - w));
                const y = cy * 8 + Math.floor(hash2(cx, cy, 300 + b) * (9 - h));
                const kind = ground[y * size + x];
                if (on.includes(kind)) place(x, y, t.big[b], kind);
            }
        }
    }

    // Spots: about one per 4 x 4 cell, anywhere in it
    for (let cy = 0; cy < size >> 2; cy++) {
        for (let cx = 0; cx < size >> 2; cx++) {
            const h = hash2(cx, cy, 51);
            if (h > 0.62) continue;
            const x = cx * 4 + Math.floor(hash2(cx, cy, 52) * 4), y = cy * 4 + Math.floor(hash2(cx, cy, 53) * 4);
            const kind = ground[y * size + x];
            const list = tables[regionAt[Math.floor(cy * 4 / BLOCK_TILES) * blocks + Math.floor(cx * 4 / BLOCK_TILES)]].spots[kind];
            if (list.length) place(x, y, list[Math.floor((h / 0.62) * list.length)], kind);
        }
    }

    // Small decals: rare, so the ground stays quiet
    for (let y = 0, i = 0; y < size; y++) {
        for (let x = 0; x < size; x++, i++) {
            const g = ground[i];
            if (!g || over[i] || g === G.WATER || g === G.SLAG || g === G.ICE || g === G.RAIL || g === G.WOOD) continue;
            const h = hash2(x, y, 23);
            if (h > 0.07) continue;
            const t = tables[regionAt[Math.floor(y / BLOCK_TILES) * blocks + Math.floor(x / BLOCK_TILES)]];
            const pick = (list) => (list.length ? list[Math.floor(hash2(x, y, 37) * list.length)] : 0);
            const soft = t.strength[g] > 0;
            if (h < t.wet[1] && !soft && g !== G.SIDEWALK) over[i] = pick(t.puddles);
            else if (g === G.ROAD || g === G.PARKING) {
                if (h > 0.02 && h < 0.036) over[i] = pick(t.onRoad);
                else if (h > 0.05 && h < 0.053) over[i] = pick(t.litter);
            } else if (g === G.STREET) {
                if (h > 0.02 && h < 0.026) over[i] = pick(t.onStreet);
                else if (h > 0.05 && h < 0.055) over[i] = pick(t.litter);
            } else if (h > 0.03 && h < (g === G.SIDEWALK || g === G.PLAZA ? 0.055 : 0.042)) over[i] = pick(t.litter);
        }
    }
    return { base, over };
}

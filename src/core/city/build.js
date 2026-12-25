// Turns the street plan into a picture of a city: ground, paint, buildings, trees, lamps.
// Nothing here changes how the game plays; the plan alone decides where you can drive.
import { CELLS, CELL, CELL_TILES as CT, TILE, WORLD_TILES as WT, WORLD, DX, DY, N, E, S, W, cellIndex, centre, blockAt } from '../constants.js';
import { makeRng, hash2 } from '../rng.js';
import { G, M } from '../world/types.js';
import { STYLE } from '../world/style.js';
import { REGION } from '../../content/regions.js';
import BUILDINGS from '../../content/buildingList.js';
import PROPS from '../../content/props.json' with { type: 'json' };
import { makePlan, C, isOpen, lookOf, linked, RAIL_ROW } from './plan.js';
import { createZones } from './zones.js';

const LIGHT = {
    lamp_plaza: [1, 0.86, 0.62], string_lights: [1, 0.78, 0.45], bollard_light: [0.85, 0.92, 1], boardwalk_lamp: [1, 0.74, 0.5], phonebox: [1, 0.8, 0.6],
    glowflower_a: [0.45, 1, 0.55], glowflower_b: [0.35, 0.85, 1], buoy: [1, 0.35, 0.25], campfire: [1, 0.55, 0.2], ladle: [1, 0.45, 0.12],
    neon_sign_a: [1, 0.55, 0.2], neon_sign_b: [0.25, 0.95, 1], slot: [1, 0.85, 0.3], billboard: [0.8, 0.95, 1], billboard_b: [1, 0.9, 0.7],
    newsstand: [1, 0.85, 0.6], metro_sign: [0.45, 0.7, 1], skidlight: [1, 0.95, 0.85],
};
const OWN_POWER = new Set(['traffic_light', 'glowflower_a', 'glowflower_b', 'buoy', 'campfire', 'ladle', 'signal', 'skidlight']);
const ROCK = { frost: 1, foundry: 1, docks: 2, neon: 2, beach: 2 };
const lookOfProp = (kind, region) => (kind === 'rock_a' ? ROCK[region] ?? 0 : kind === 'logs' ? (region === 'frost' ? 0 : 1) : null);

// Where people live or shop, and so leave their cars
const LIVED = new Set(['terrace', 'flats', 'shops', 'market', 'church', 'park', 'clubs', 'median', 'deco', 'sands', 'offices', 'plaza', 'chalets', 'canteens', 'workshops']);
// What lies between and behind the houses
const YARD = { old: G.LOT, docks: G.LOT, frost: G.LOT, foundry: G.LOT, neon: G.LOT, beach: G.SAND, desert: G.LOT, garden: G.GRASS, downtown: G.PLAZA };

export function buildCity(seed = 7) {
    const plan = makePlan();
    const rng = makeRng(seed ^ 0x51ab);
    const { cells } = plan;
    const ground = new Uint8Array(WT * WT), mark = new Uint8Array(WT * WT), height = new Uint8Array(WT * WT);
    const taken = new Uint8Array(WT * WT);
    const buildings = [], props = [], lamps = [], parked = [];
    const T = (x, y) => y * WT + x;
    const at = (x, y) => (x < 0 || y < 0 || x >= CELLS || y >= CELLS ? C.LOT : cells[cellIndex(x, y)]);

    const prop = (kind, x, y, extra = {}) => {
        const spec = PROPS[kind];
        if (!spec) return null;
        const look = lookOfProp(kind, extra.region);
        const p = { id: props.length, kind, x: Math.round(x), y: Math.round(y), block: blockAt(x, y), v: look ?? (hash2(x | 0, y | 0, 3) < 0.5 ? 1 : 0), broken: false };
        props.push(p);
        if (spec.light) {
            const [lx, lz, radius, intensity] = spec.light;
            const own = OWN_POWER.has(kind);
            lamps.push({ id: lamps.length, x: p.x + lx, y: p.y, z: lz, radius, intensity, pool: spec.kind === 'lamp', block: p.block, mains: !own, prop: p.id, color: LIGHT[kind] ?? (extra.region ? REGION[extra.region].key : undefined) });
        }
        return p;
    };
    const mine = (tx, ty, w = 1, h = 1) => {
        for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) if (x >= 0 && y >= 0 && x < WT && y < WT) taken[T(x, y)] = 1;
    };
    const free = (tx, ty, w = 1, h = 1) => {
        for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) if (x < 0 || y < 0 || x >= WT || y >= WT || taken[T(x, y)]) return false;
        return true;
    };

    // ---- streets
    for (let cy = 0; cy < CELLS; cy++) for (let cx = 0; cx < CELLS; cx++) {
        const c = at(cx, cy), region = lookOf(cx, cy), tx = cx * CT, ty = cy * CT;
        const fill = (x0, y0, x1, y1, g) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ground[T(tx + x, ty + y)] = g; };
        const paint = (x, y, m) => { mark[T(tx + x, ty + y)] = m; };
        const wet = plan.wet[cellIndex(cx, cy)];
        if (c === C.LOT) { fill(0, 0, 3, 3, wet ? G.WATER : YARD[region]); continue; }
        if (c === C.RAIL || c === C.CROSSING) {
            fill(0, 0, 3, 3, region === 'desert' || region === 'beach' ? G.SAND : G.LOT);
            fill(0, 1, 3, 2, G.RAIL);
            if (c === C.CROSSING) { fill(1, 0, 2, 0, G.ROAD); fill(1, 3, 2, 3, G.ROAD); paint(1, 0, M.HATCH); paint(2, 0, M.HATCH); paint(1, 3, M.HATCH); paint(2, 3, M.HATCH); }
            continue;
        }
        const g = c === C.AVENUE || c === C.TUNNEL ? G.ROAD : c === C.ALLEY ? G.PATH : c === C.BAY ? G.PARKING : G.STREET;
        const side = STYLE[region].pavement ? G.SIDEWALK : G.LOT;
        fill(0, 0, 3, 3, c === C.ALLEY ? YARD[region] : side);
        fill(1, 1, 2, 2, g);
        const arms = [0, 1, 2, 3].map((d) => linked(plan, cx, cy, d));
        if (wet) {
            // A bridge: planks from bank to bank, rails on either side
            fill(0, 0, 3, 3, G.BRIDGE);
            for (let k = 0; k < 4; k++) for (const s of [0, 1]) arms[N] ? prop('fence_v', (tx + s * 4) * TILE + (s ? -3 : 3), (ty + k) * TILE + 16, { region }) : prop('fence_h', (tx + k) * TILE + 8, (ty + s * 4) * TILE + (s ? 0 : 6), { region });
            continue;
        }
        if (arms[N]) fill(1, 0, 2, 0, g);
        if (arms[S]) fill(1, 3, 2, 3, g);
        if (arms[W] || (c === C.TUNNEL && cx === 0)) fill(0, 1, 0, 2, g);
        if (arms[E] || (c === C.TUNNEL && cx === CELLS - 1)) fill(3, 1, 3, 2, g);
        if (c === C.TUNNEL && cy === 0) fill(1, 0, 2, 0, g);
        if (c === C.TUNNEL && cy === CELLS - 1) fill(1, 3, 2, 3, g);
        if (c === C.BAY) {
            fill(0, 0, 3, 3, G.PARKING);
            for (const x of [0, 3]) for (let y = 0; y < 4; y++) paint(x, y, x ? M.BAY_E : M.BAY_W);
            continue;
        }
        if (c === C.ALLEY || c === C.TUNNEL) continue;
        const n = arms.reduce((a, b) => a + b, 0);
        const solid = c === C.AVENUE;
        const [h0, h1, v0, v1] = solid ? [M.LINE_S, M.LINE_N, M.LINE_E, M.LINE_W] : [M.DASH_S, M.DASH_N, M.DASH_E, M.DASH_W];
        if (n === 2 && arms[N] && arms[S]) for (let y = 0; y < 4; y++) { paint(1, y, v0); paint(2, y, v1); }
        else if (n === 2 && arms[E] && arms[W]) for (let x = 0; x < 4; x++) { paint(x, 1, h0); paint(x, 2, h1); }
        else if (n >= 3 && STYLE[region].pavement) {
            // Where two streets cross you can walk over every arm. Where one ends in another, only over the mouth of the one that
            // ends, and only on a main road. Nobody paints a crossing on an alley or somebody's drive
            const minor = (d) => [C.ALLEY, C.BAY].includes(at(cx + DX[d], cy + DY[d]));
            if (n === 3) for (let d = 0; d < 4; d++) if (!solid || arms[(d + 2) % 4]) arms[d] = false;
            for (let d = 0; d < 4; d++) if (minor(d)) arms[d] = false;
            if (arms[N]) { paint(1, 0, M.ZEBRA_V); paint(2, 0, M.ZEBRA_V); }
            if (arms[S]) { paint(1, 3, M.ZEBRA_V); paint(2, 3, M.ZEBRA_V); }
            if (arms[W]) { paint(0, 1, M.ZEBRA_H); paint(0, 2, M.ZEBRA_H); }
            if (arms[E]) { paint(3, 1, M.ZEBRA_H); paint(3, 2, M.ZEBRA_H); }
        }
    }

    // ---- buildings
    const put = (id, tx, base, region, extra = {}) => {
        const spec = BUILDINGS[id];
        const b = { id, v: 0, x: tx * TILE, y: base * TILE, w: spec.w, d: spec.d, h: spec.h, block: blockAt((tx + spec.w / 2) * TILE, base * TILE - 1), region, ...extra };
        buildings.push(b);
        for (let y = base - spec.d; y < base; y++) for (let x = tx; x < tx + spec.w; x++) if (x >= 0 && y >= 0 && x < WT && y < WT) height[T(x, y)] = Math.min(255, spec.h);
        mine(tx, base - spec.d, spec.w, spec.d);
        return b;
    };
    const zones = createZones({ rng, put, prop, mine, free, ground, mark, parked, T });
    for (const l of plan.lots) {
        if (!l.place) { zones.build(l); continue; }
        const b = zones.place(l, plan.places[l.place], STYLE[l.region].lamp);
        plan.places[l.place].b = { x: b.x, y: b.y, w: BUILDINGS[l.building].w * TILE };
    }

    // ---- the edge of the map: the sea on two sides, trees or rocks on the others
    const rim = {};
    for (let i = 0; i < CELLS; i++) for (const [x, y] of [[i, 0], [i, CELLS - 1], [0, i], [CELLS - 1, i]]) if (at(x, y) === C.LOT) {
        const region = lookOf(x, y);
        if ((x === 0 && (region === 'docks' || region === 'old')) || (x === CELLS - 1 && region === 'beach')) for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) ground[T(x * CT + a, y * CT + b)] = G.WATER;
        else (rim[region] ??= []).push([x, y]);
    }
    for (const [region, list] of Object.entries(rim)) zones.rim(list, region);
    for (const pair of plan.tunnels) for (const t of pair) {
        const id = t.d === N ? 'tunnel_n' : t.d === S ? 'tunnel_s' : 'tunnel_side';
        put(id, t.x * CT, (t.y + 1) * CT, 'downtown', { v: 0 });
    }

    // ---- lamps and street furniture, the way a town council would set them out: a lamp on the same corner of every junction,
    // more at equal steps along a long street, a bench and a bin under them, a hydrant at the start of the block
    const water = (x, y) => ground[T(Math.max(0, Math.min(WT - 1, x)), Math.max(0, Math.min(WT - 1, y)))] === G.WATER;
    const paved = (x, y) => (at(x, y) === C.ROAD || at(x, y) === C.AVENUE) && !plan.wet[cellIndex(x, y)];
    const armsOf = (x, y) => [0, 1, 2, 3].map((d) => linked(plan, x, y, d));
    // The pavement ends at water on side d of a cell
    const quayOf = (x, y, arms, d) => !arms[d] && water(x * CT + (d === E ? 4 : d === W ? -1 : 1), y * CT + (d === S ? 4 : d === N ? -1 : 1));
    const through = (x, y) => { const a = armsOf(x, y); return paved(x, y) ? (a[E] && a[W] && !a[N] && !a[S] ? 'flat' : a[N] && a[S] && !a[E] && !a[W] ? 'up' : 'node') : null; };
    const lit = (x, y) => lamps.some((l) => l.pool && Math.hypot(l.x - x, l.y - y) < 120);
    const lamp = (cx, cy, dy) => { const x = cx * CELL + 7, y = cy * CELL + dy, region = lookOf(cx, cy); if (!lit(x, y)) prop(STYLE[region].lamp, x, y, { region }); };
    for (let cy = 0; cy < CELLS; cy++) for (let cx = 0; cx < CELLS; cx++) {
        if (!paved(cx, cy)) continue;
        const region = lookOf(cx, cy), px = cx * CELL, py = cy * CELL, arms = armsOf(cx, cy);
        // A rail or a line of bollards along the quay
        for (const d of [N, E, S, W]) if (quayOf(cx, cy, arms, d)) for (let k = 0; k < 4; k++) {
            const flat = d === N || d === S, x = flat ? px + k * 16 + 8 : px + (d === E ? 61 : 3), y = flat ? py + (d === S ? 63 : 6) : py + k * 16 + 14;
            if (region !== 'docks') prop(flat ? 'fence_h' : 'fence_v', x, y, { region });
            else if (k % 2) prop('bollard', x, y - (d === S ? 3 : 0), { region });
        }
        if (through(cx, cy) !== 'node') continue;
        lamp(cx, cy, 12);
        if (at(cx, cy) === C.AVENUE && arms.filter(Boolean).length > 2 && (region === 'downtown' || region === 'neon')) prop('traffic_light', px + CELL - 9, py + 12, { region });
    }
    // Every straight piece of street between two corners
    const zoneOf = new Map(plan.lots.flatMap((l) => l.cells.map((c) => [c, l.zone])));
    let streets = 0, blocks = 0;
    for (const way of ['flat', 'up']) for (let a = 0; a < CELLS; a++) for (let b = 0; b < CELLS; b++) {
        const cell = (i) => (way === 'flat' ? [i, a] : [a, i]);
        if (through(...cell(b)) !== way) continue;
        const from = b;
        while (b + 1 < CELLS && through(...cell(b + 1)) === way && lookOf(...cell(b + 1)) === lookOf(...cell(from))) b++;
        const n = b - from + 1, [x0, y0] = cell(from), region = lookOf(x0, y0), st = STYLE[region], main = at(x0, y0) === C.AVENUE;
        const lampsHere = Math.round((n + 1) / 4.5) - 1, step = (n + 1) / (lampsHere + 1);
        const under = new Set(Array.from({ length: Math.max(0, lampsHere) }, (_, i) => from - 1 + Math.round(step * (i + 1))));
        // Cars along the kerb of a side street where people live
        const kerb = !main && way === 'up' && n >= 3 && st.cars && LIVED.has(zoneOf.get(cellIndex(x0 + 1, y0))) && streets++ % 2 === 0;
        const rest = st.rest[blocks++ % st.rest.length];
        for (let i = from; i <= b; i++) {
            const [cx, cy] = cell(i), px = cx * CELL, py = cy * CELL, arms = armsOf(cx, cy), quay = (d) => quayOf(cx, cy, arms, d);
            const bay = [-1, 0, 1].some((d) => at(cx + d, cy - 1) === C.BAY);          // the way in has to be seen
            if (under.has(i)) lamp(cx, cy, way === 'flat' ? 12 : 30);
            if (way === 'flat') {
                if (quay(N) || bay) continue;
                if (main && st.avenue) {
                    // No tree in front of somebody's shop
                    if (!under.has(i) && (i - from) % 2 && !height[T(cx * CT + 1, cy * CT - 1)] && !height[T(cx * CT + 2, cy * CT - 1)]) prop(st.avenue, px + 32, py + 12, { region });
                    continue;
                }
                if (under.has(i) || (n < 4 && n > 1 && i === from + (n >> 1))) rest.forEach((kind, k) => prop(kind, px + 24 + k * 16, py + 12, { region }));
                else if (i === from && n > 1) prop(st.kerb, px + 12, py + 12, { region });
            } else if (main && st.avenue) {
                if ((i - from) % 2) for (const [side, d] of [[5, W], [CELL - 5, E]]) if (!quay(d)) prop(st.avenue, px + side, py + 40, { region });
            } else if (kerb && !quay(E)) {
                for (let k = 0; k < 4; k++) ground[T(cx * CT + 3, cy * CT + k)] = G.PARKING;
                for (const k of [16, 48]) if (rng.next() < 0.6) zones.car(region, (px + CELL - 8) / TILE, (py + k) / TILE);
            }
        }
    }
    // Signals where a street crosses the railway
    for (let cx = 0; cx < CELLS; cx++) if (at(cx, RAIL_ROW) === C.CROSSING) {
        prop('signal', cx * CELL + 9, RAIL_ROW * CELL + 12, { region: 'foundry' });
        prop('signal', cx * CELL + CELL - 9, RAIL_ROW * CELL + CELL - 4, { region: 'foundry' });
    }

    const gates = plan.gates.map((g) => {
        // The barrier stands on the line between the avenue and the street
        const x = centre(g.x) + DX[g.d] * CELL / 2, y = centre(g.y) + DY[g.d] * CELL / 2;
        return { i: g.i, id: `gate${g.i}`, region: g.region, x, y, vertical: g.d === E || g.d === W, width: 34, cell: cellIndex(g.x, g.y), d: g.d };
    });
    return {
        kind: 'city', plan, tiles: WT, blockSize: CELL * 7, ground, mark, height, buildings, props, lamps, parked, gates,
        bounds: { x0: 0, y0: 0, x1: WORLD, y1: WORLD }, places: plan.places,
    };
}
export { isOpen, C };

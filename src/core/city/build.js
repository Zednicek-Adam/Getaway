// Turns the street plan into a picture of a city: ground, paint, buildings, trees, lamps.
// Nothing here changes how the game plays; the plan alone decides where you can drive.
import { CELLS, CELL, CELL_TILES as CT, TILE, WORLD_TILES as WT, WORLD, DX, DY, N, E, S, W, cellIndex, centre, blockAt } from '../constants.js';
import { makeRng, hash2 } from '../rng.js';
import { G, M } from '../world/types.js';
import { STYLE } from '../world/style.js';
import { REGION } from '../../content/regions.js';
import BUILDINGS from '../../content/buildings.json' with { type: 'json' };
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
        else if (n >= 3 && STYLE[region].pavement && (solid || hash2(cx, cy, 5) < 0.45)) {
            // A crossing on each arm of the junction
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

    // ---- lamps and street furniture. Lamps are few and far apart, or there would be no dark between them
    const lamp = (kind, x, y, extra) => { if (!lamps.some((l) => l.pool && Math.hypot(l.x - x, l.y - y) < 170)) prop(kind, x, y, extra); };
    const water = (x, y) => ground[T(Math.max(0, Math.min(WT - 1, x)), Math.max(0, Math.min(WT - 1, y)))] === G.WATER;
    for (let cy = 0; cy < CELLS; cy++) for (let cx = 0; cx < CELLS; cx++) {
        const c = at(cx, cy);
        if ((c !== C.ROAD && c !== C.AVENUE) || plan.wet[cellIndex(cx, cy)]) continue;
        const region = lookOf(cx, cy), st = STYLE[region], px = cx * CELL, py = cy * CELL;
        const arms = [0, 1, 2, 3].map((d) => linked(plan, cx, cy, d));
        const n = arms.reduce((a, b) => a + b, 0);
        // A rail or a line of bollards wherever the pavement ends at water
        const quay = [N, E, S, W].map((d) => !arms[d] && water(cx * CT + (d === E ? 4 : d === W ? -1 : 1), cy * CT + (d === S ? 4 : d === N ? -1 : 1)));
        for (const d of [N, E, S, W]) if (quay[d]) for (let k = 0; k < 4; k++) {
            const flat = d === N || d === S, x = flat ? px + k * 16 + 8 : px + (d === E ? 61 : 3), y = flat ? py + (d === S ? 63 : 6) : py + k * 16 + 14;
            if (region !== 'docks') prop(flat ? 'fence_h' : 'fence_v', x, y, { region });
            else if (k % 2) prop('bollard', x, y - (d === S ? 3 : 0), { region });
        }
        if (n >= 3) {
            lamp(st.lamp, px + 7, py + 12, { region });
            if (c === C.AVENUE && (region === 'downtown' || region === 'neon')) prop('traffic_light', px + CELL - 9, py + 12, { region });
            continue;
        }
        // Between the corners: main roads are lined with trees, side streets have the odd thing standing about
        const flat = arms[E] && arms[W], up = arms[N] && arms[S];
        if (!flat && !up) continue;
        if (c === C.AVENUE && st.avenue) {
            // Not in front of a parking bay: the way in has to be seen
            const bay = [-1, 0, 1].some((d) => at(cx + d, cy - 1) === C.BAY);
            if (flat && !quay[N] && (cx & 1) && !bay) prop(st.avenue, px + 32, py + 12, { region });
            if (up && (cy & 1)) for (const [side, d] of [[5, W], [CELL - 5, E]]) if (!quay[d]) prop(st.avenue, px + side, py + 40, { region });
        } else if ((cx + cy) % 3 === 0) {
            if (flat) lamp(st.lamp, px + 7, py + 12, { region }); else lamp(st.lamp, px + 7, py + 30, { region });
        } else if (rng.chance(0.4)) {
            const kind = rng.weighted(st.kerb);
            if (flat && !quay[N]) prop(kind, px + 24, py + 12, { region }); else if (up && !quay[E]) prop(kind, px + CELL - 7, py + 34, { region });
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

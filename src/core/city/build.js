// Turns the street plan into a picture of a city: ground, paint, buildings, trees, lamps.
// Nothing here changes how the game plays; the plan alone decides where you can drive.
import { CELLS, CELL, CELL_TILES as CT, TILE, WORLD_TILES as WT, WORLD, DX, DY, N, E, S, W, cellIndex, centre, blockAt } from '../constants.js';
import { makeRng, hash2 } from '../rng.js';
import { G, M } from '../world/types.js';
import { STYLE, STORIES } from '../world/style.js';
import { REGION } from '../../content/regions.js';
import BUILDINGS from '../../content/buildings.json' with { type: 'json' };
import PROPS from '../../content/props.json' with { type: 'json' };
import { makePlan, C, isOpen, lookOf, linked, RAIL_ROW } from './plan.js';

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
const OPEN = { old: G.GRASS, docks: G.LOT, frost: G.LOT, foundry: G.LOT, neon: G.PLAZA, beach: G.SAND, desert: G.SAND, garden: G.GRASS, downtown: G.PLAZA };
// How far a roof may lean over the pavement behind it
const LEAN = 14;

const tall = (id) => BUILDINGS[id].d * TILE + BUILDINGS[id].h;

export function buildCity(seed = 7) {
    const plan = makePlan(seed);
    const rng = makeRng(seed ^ 0x51ab);
    const { cells } = plan;
    const ground = new Uint8Array(WT * WT), mark = new Uint8Array(WT * WT), height = new Uint8Array(WT * WT);
    const taken = new Uint8Array(WT * WT);
    const buildings = [], props = [], lamps = [];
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
        if (c === C.LOT) { fill(0, 0, 3, 3, YARD[region]); continue; }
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
    // How far to the nearest twin, and which one that is: a street of eleven bakeries is a bad dream
    const twin = (id, x, y) => {
        let d = Infinity, v = -1;
        for (const b of buildings) if (b.id === id) { const k = Math.hypot(b.x - x, b.y - y); if (k < d) { d = k; v = b.v; } }
        return { d, v };
    };
    const put = (id, tx, base, region, extra = {}) => {
        const spec = BUILDINGS[id];
        const near = twin(id, tx * TILE, base * TILE).v;
        const b = { id, v: near < 0 ? rng.int(0, 2) : (near + 1 + rng.int(0, 1)) % 3, x: tx * TILE, y: base * TILE, w: spec.w, d: spec.d, h: spec.h, block: blockAt((tx + spec.w / 2) * TILE, base * TILE - 1), region, ...extra };
        buildings.push(b);
        for (let y = base - spec.d; y < base; y++) for (let x = tx; x < tx + spec.w; x++) if (x >= 0 && y >= 0 && x < WT && y < WT) height[T(x, y)] = Math.min(255, spec.h);
        mine(tx, base - spec.d, spec.w, spec.d);
        return b;
    };
    // A row of houses standing on one line, as many as fit, none taller than there is room for
    const row = (tx0, w, base, room, region, list) => {
        const fit = list.filter(([id]) => BUILDINGS[id] && tall(id) <= room && BUILDINGS[id].w <= w);
        if (!fit.length) return 0;
        let x = tx0, left = w, last = null, top = 0;
        const set = [];
        while (true) {
            const now = fit.filter(([id]) => BUILDINGS[id].w <= left && (id !== last || fit.length === 1));
            const any = now.length ? now : fit.filter(([id]) => BUILDINGS[id].w <= left);
            if (!any.length) break;
            // Lean towards houses that fill the room there is
            const id = rng.weighted(any.map(([i, k]) => [i, k * (0.25 + tall(i) / room) * (set.includes(i) ? 0.02 : 0.02 + Math.min(1, twin(i, x * TILE, base * TILE).d / 560) ** 3)]));
            set.push(id);
            left -= BUILDINGS[id].w;
            last = id;
            top = Math.max(top, tall(id));
        }
        // Spread what is left as gaps between them
        const gaps = set.length + 1;
        set.forEach((id, i) => {
            const g = Math.floor(left / gaps) + (i < left % gaps ? 1 : 0);
            x += i === 0 ? Math.floor(left / gaps / 2) : g;
            put(id, x, base, region);
            x += BUILDINGS[id].w;
        });
        return top;
    };
    const fillLot = (l, x, w) => {
        // From the street backwards: each row stands clear of the roofs in front of it
        const tx = x * CT, tw = w * CT, y0 = l.y * CT, st = STYLE[l.region];
        let base = (l.y + l.h) * CT, first = true;
        while (base - y0 >= 3) {
            const room = (base - y0) * TILE + LEAN;
            const top = row(tx, tw, base, room, l.region, first ? st.front : [...st.back, ...st.front]);
            if (!top) break;
            base -= Math.ceil(top / TILE);
            first = false;
        }
        return base;
    };
    const scatter = (l, x, w, y0, y1, n, list) => {
        for (let k = 0; k < n * 3 && n > 0; k++) {
            const tx = x * CT + rng.int(0, w * CT - 1), ty = rng.int(y0, Math.max(y0, y1 - 1));
            const kind = rng.weighted(list);
            const room = PROPS[kind]?.kind === 'hard' ? 2 : 1;
            if (!free(tx, ty, room, 1)) continue;
            prop(kind, tx * TILE + 8 * room, ty * TILE + 13, { region: l.region });
            mine(tx, ty, room, 1);
            n--;
        }
    };

    for (const l of plan.lots) {
        const st = STYLE[l.region], look = { region: l.region };
        const tx = l.x * CT, ty = l.y * CT, tw = l.w * CT, th = l.h * CT;
        if (l.place) {
            const bay = plan.places[l.place];
            const spec = BUILDINGS[l.building];
            // Forecourt
            for (let y = ty + th - CT; y < ty + th; y++) for (let x = tx; x < tx + tw; x++) if (x < bay.x * CT || x >= bay.x * CT + CT) ground[T(x, y)] = st.pavement ? G.PLAZA : G.LOT;
            mine(bay.x * CT, bay.y * CT, CT, CT);
            const door = bay.x * CT + 2;
            const bx = Math.max(tx, Math.min(tx + tw - spec.w, Math.round(door - spec.w / 2)));
            const base = ty + th - CT;
            const b = put(l.building, bx, base, l.region, { place: l.place });
            plan.places[l.place].b = { x: b.x, y: b.y, w: spec.w * TILE };
            // Neighbours on either side, and something behind if there is room
            for (const [sx, sw] of [[tx, bx - tx], [bx + spec.w, tx + tw - bx - spec.w]]) if (sw >= 3) row(sx, sw, base, (th - CT) * TILE + LEAN, l.region, st.front);
            const behind = base - Math.ceil(tall(l.building) / TILE);
            if (behind - ty >= 4) row(tx, tw, behind, (behind - ty) * TILE + LEAN, l.region, [...st.back, ...st.front]);
            const lampAt = (x) => { if (free(x, ty + th - 1)) { prop(st.lamp, x * TILE + 8, (ty + th - 1) * TILE + 4, look); mine(x, ty + th - 1); } };
            lampAt(bay.x * CT - 1); lampAt(bay.x * CT + CT);
            scatter(l, l.x, l.w, ty + th - CT, ty + th - 1, l.w, st.kerb);
            continue;
        }
        const kind = l.w * l.h <= 9 && rng.chance(0.13) ? 'open' : 'built';
        if (kind === 'open') {
            for (let y = ty; y < ty + th; y++) for (let x = tx; x < tx + tw; x++) if (at(Math.floor(x / CT), l.y) !== C.ALLEY) ground[T(x, y)] = OPEN[l.region];
            const cx = (tx + tw / 2) * TILE, cy = (ty + th / 2) * TILE;
            const centrepiece = { old: 'fountain', garden: 'fountain', downtown: 'fountain', neon: 'fountain', docks: 'anchor', frost: 'ice_bear', foundry: 'ladle', beach: 'sandcastle', desert: 'rock_b' }[l.region];
            if (l.alley === undefined && rng.chance(0.6)) { prop(centrepiece, cx, cy + 8, look); mine(Math.floor(cx / TILE) - 2, Math.floor(cy / TILE) - 1, 4, 3); }
            else if (l.alley === undefined) for (const [k, dx, dy] of rng.pick(STORIES[l.region])) prop(k, cx + dx, cy + dy, look);
            scatter(l, l.x, l.w, ty, ty + th, Math.round(l.w * l.h * 1.1), st.tree);
            scatter(l, l.x, l.w, ty, ty + th, Math.round(l.w * l.h * 0.8), st.yard);
            continue;
        }
        const parts = l.alley === undefined ? [[l.x, l.w]] : [[l.x, l.alley - l.x], [l.alley + 1, l.x + l.w - l.alley - 1]];
        for (const [x, w] of parts) {
            if (w <= 0) continue;
            const left = fillLot(l, x, w);
            scatter(l, x, w, ty, Math.max(ty + 1, left), Math.round(w * 1.2), st.yard);
        }
        if (l.alley !== undefined) {
            // Rubbish along the walls of an alley, and one bare bulb half way
            for (let y = ty; y < ty + th; y++) for (const side of [0, 3]) if (rng.chance(0.3)) prop(rng.pick(['bin', 'crate', 'barrel', 'tyres']), (l.alley * CT + side) * TILE + 8, y * TILE + 12, look);
        }
    }

    // ---- the edge of the map: a last row of houses, water, trees or rocks
    const edge = (cx, cy) => {
        const region = lookOf(cx, cy), st = STYLE[region];
        const wet = { docks: 1, beach: 1 }[region] && (cx === 0 || cx === CELLS - 1);
        const tx = cx * CT, ty = cy * CT;
        if (wet) {
            for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) ground[T(tx + x, ty + y)] = (cx === 0 ? x < 3 : x > 0) ? G.WATER : region === 'beach' ? G.WOOD : G.LOT;
            if (rng.chance(0.25)) prop(rng.pick(['buoy', 'rowboat']), tx * TILE + 30, ty * TILE + 40, { region });
            return;
        }
        for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (hash2(tx + x, ty + y, 9) < 0.5) ground[T(tx + x, ty + y)] = OPEN[region] === G.PLAZA ? G.LOT : OPEN[region];
        scatter({ region }, cx, 1, ty, ty + 4, 2, st.tree);
    };
    for (let i = 0; i < CELLS; i++) for (const [x, y] of [[i, 0], [i, CELLS - 1], [0, i], [CELLS - 1, i]]) if (at(x, y) === C.LOT) edge(x, y);
    for (const pair of plan.tunnels) for (const t of pair) {
        const id = t.d === N ? 'tunnel_n' : t.d === S ? 'tunnel_s' : 'tunnel_side';
        put(id, t.x * CT, (t.y + 1) * CT, 'downtown', { v: 0 });
    }

    // ---- lamps and street furniture. Few and far apart, or there would be no dark between them
    const lamp = (kind, x, y, extra) => { if (!lamps.some((l) => l.pool && Math.hypot(l.x - x, l.y - y) < 170)) prop(kind, x, y, extra); };
    for (let cy = 0; cy < CELLS; cy++) for (let cx = 0; cx < CELLS; cx++) {
        const c = at(cx, cy);
        if (c !== C.ROAD && c !== C.AVENUE) continue;
        const region = lookOf(cx, cy), st = STYLE[region];
        const arms = [0, 1, 2, 3].map((d) => linked(plan, cx, cy, d));
        const n = arms.reduce((a, b) => a + b, 0);
        const corner = (k) => [(cx + (k & 1 ? 1 : 0)) * CELL + (k & 1 ? -7 : 7), cy * CELL + (k & 2 ? CELL - 4 : 12)];
        const junction = n >= 3;
        if (junction || (cx + cy) % 3 === 0) {
            const k = junction ? 0 : arms[E] ? 0 : cx % 2;
            const [x, y] = corner(k);
            lamp(st.lamp, x, y, { region });
        } else if (rng.chance(0.42)) {
            const k = rng.pick(arms[E] || arms[W] ? [0, 1] : [0, 1, 2, 3]);
            const [x, y] = corner(k);
            prop(rng.weighted(st.kerb), x, y, { region });
        }
        if (junction && c === C.AVENUE && (region === 'downtown' || region === 'neon')) { const [x, y] = corner(1); prop('traffic_light', x - 2, y, { region }); }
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
        kind: 'city', plan, tiles: WT, blockSize: CELL * 7, ground, mark, height, buildings, props, lamps, gates,
        bounds: { x0: 0, y0: 0, x1: WORLD, y1: WORLD }, places: plan.places,
    };
}
export { isOpen, C };

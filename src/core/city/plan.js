// The street plan: which cells are road, which are built on, and where the story's places stand.
// Four avenues run each way and frame the nine districts. Inside each frame the ground is cut up by
// streets until the pieces are small: that gives a maze with no dead ends and always two ways round.
import { CELLS, DX, DY, N, E, S, W, cellIndex } from '../constants.js';
import { makeRng } from '../rng.js';
import { REGIONS } from '../../content/regions.js';

export const C = { LOT: 0, ROAD: 1, AVENUE: 2, ALLEY: 3, BAY: 4, RAIL: 5, CROSSING: 6, TUNNEL: 7 };
export const isOpen = (c) => c !== C.LOT && c !== C.RAIL;

export const AVENUES = [1, 21, 41, 61];
export const RAIL_ROW = 22;

// What must stand where. w, h = the piece of ground it needs, in cells, with the parking bay in front (south).
// A place without a building is only a spot to stop at.
export const PLACES = {
    old: [
        { id: 'home', building: 'old_flats_a', w: 3, h: 3 },
        { id: 'garage', building: 'old_garage', w: 3, h: 3 },
        { id: 'bakery', building: 'old_shop_a', w: 2, h: 3 },
        { id: 'bank_old', building: 'bank_old', w: 3, h: 3 },
    ],
    docks: [
        { id: 'bank_docks', building: 'bank_docks', w: 3, h: 3 },
        { id: 'pier', building: 'docks_bar', w: 3, h: 3 },
        { id: 'spray_docks', building: 'spray', w: 3, h: 3 },
    ],
    frost: [
        { id: 'bank_frost', building: 'bank_frost', w: 3, h: 3 },
        { id: 'lodge', building: 'frost_lodge', w: 3, h: 4 },
    ],
    foundry: [
        { id: 'bank_foundry', building: 'bank_foundry', w: 3, h: 3 },
        { id: 'hideout', building: 'foundry_shed_a', w: 3, h: 3 },
        { id: 'power_foundry', building: 'foundry_substation', w: 3, h: 4 },
        { id: 'spray_foundry', building: 'spray', w: 3, h: 3 },
    ],
    neon: [
        { id: 'casino', building: 'neon_casino_a', w: 4, h: 4 },
        { id: 'bank_neon', building: 'bank_neon', w: 3, h: 3 },
        { id: 'power_neon', building: 'neon_substation', w: 3, h: 4 },
    ],
    beach: [
        { id: 'bank_beach', building: 'bank_beach', w: 3, h: 3 },
        { id: 'villa', building: 'beach_deco_b', w: 3, h: 3 },
        { id: 'spray_beach', building: 'spray', w: 3, h: 3 },
        { id: 'power_beach', building: 'beach_substation', w: 3, h: 4 },
    ],
    desert: [
        { id: 'prison', building: 'prison', w: 6, h: 5 },
        { id: 'motel', building: 'desert_motel_b', w: 3, h: 3 },
        { id: 'bank_desert', building: 'bank_desert', w: 3, h: 3 },
    ],
    garden: [
        { id: 'mansion', building: 'garden_mansion', w: 5, h: 5 },
        { id: 'bank_garden', building: 'bank_garden', w: 3, h: 3 },
        { id: 'spray_garden', building: 'spray', w: 3, h: 3 },
    ],
    downtown: [
        { id: 'tower', building: 'voss_tower', w: 5, h: 8 },
        { id: 'station', building: 'station', w: 4, h: 3, top: true },
        { id: 'bank_downtown', building: 'dt_bank', w: 4, h: 4 },
    ],
};

// Edges where the city meets the sea, the hills or the desert are dressed by build.js
export function makePlan(seed) {
    for (let k = 0; k < 40; k++) {
        const plan = tryPlan(seed + k * 7919);
        if (plan) return plan;
    }
    throw new Error('no street plan fits');
}

function tryPlan(seed) {
    const rng = makeRng(seed);
    const cells = new Uint8Array(CELLS * CELLS);
    const lots = [], places = {};
    const last = AVENUES[AVENUES.length - 1];
    for (const a of AVENUES) for (let i = AVENUES[0]; i <= last; i++) {
        cells[cellIndex(a, i)] = C.AVENUE;
        cells[cellIndex(i, a)] = C.AVENUE;
    }

    for (const region of REGIONS) {
        const x0 = AVENUES[region.rx] + 1, x1 = AVENUES[region.rx + 1] - 1;
        const y0 = AVENUES[region.ry] + 1 + (region.ry === 1 ? 1 : 0), y1 = AVENUES[region.ry + 1] - 1;
        const list = PLACES[region.id].map((p) => ({ ...p })).sort((a, b) => b.w * b.h - a.w * a.h);
        if (!carve({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }, list, region.id, y0)) return null;
    }

    // One place takes a corner of the rectangle or stands inside it; roads go round it and what is left is cut up further
    function carve(q, list, region, top) {
        if (!list.length) { split(q, region); return true; }
        for (let k = 0; k < 24; k++) {
            const [p, ...rest] = list;
            const spots = (room, need) => {
                const out = [];
                for (let o = 0; o + need <= room; o++) if ((o === 0 || o >= 3) && (room - o - need === 0 || room - o - need >= 3)) out.push(o);
                return out;
            };
            const xs = spots(q.w, p.w), ys = p.top ? (q.y === top ? [0] : []) : spots(q.h, p.h);
            if (!xs.length || !ys.length) return false;
            const ox = rng.pick(xs), oy = rng.pick(ys);
            if (p.top && q.h - p.h < 3 && q.h !== p.h) return false;
            const upright = rng.chance(0.5);
            const left = { x: q.x, y: q.y, w: ox - 1, h: q.h }, right = { x: q.x + ox + p.w + 1, y: q.y, w: q.w - ox - p.w - 1, h: q.h };
            const over = { x: q.x, y: q.y, w: q.w, h: oy - 1 }, under = { x: q.x, y: q.y + oy + p.h + 1, w: q.w, h: q.h - oy - p.h - 1 };
            if (upright) { over.x = under.x = q.x + ox; over.w = under.w = p.w; } else { left.y = right.y = q.y + oy; left.h = right.h = p.h; }
            const parts = [left, right, over, under].filter((r) => r.w > 0 && r.h > 0);
            // Hand the other places to the parts they fit in
            const share = parts.map(() => []);
            let fits = true;
            for (const o of rest) {
                const at = parts.map((r, i) => [r, i]).filter(([r]) => {
                    const ok = (room, need) => room === need || room - need >= 3;
                    return ok(r.w, o.w) && (o.top ? r.y === top && (r.h === o.h || r.h - o.h >= 3) : ok(r.h, o.h));
                }).map(([r, i]) => [i, r.w * r.h / (1 + share[i].length * 2)]);
                if (!at.length) { fits = false; break; }
                share[rng.weighted(at)].push(o);
            }
            if (!fits) continue;
            const undo = cells.slice(), lotCount = lots.length;
            if (upright) {
                if (left.w > 0) line(q.x + ox - 1, q.y, 0, q.h);
                if (right.w > 0) line(q.x + ox + p.w, q.y, 0, q.h);
                if (over.h > 0) line(over.x, q.y + oy - 1, over.w, 0);
                if (under.h > 0) line(under.x, q.y + oy + p.h, under.w, 0);
            } else {
                if (over.h > 0) line(q.x, q.y + oy - 1, q.w, 0);
                if (under.h > 0) line(q.x, q.y + oy + p.h, q.w, 0);
                if (left.w > 0) line(q.x + ox - 1, left.y, 0, left.h);
                if (right.w > 0) line(q.x + ox + p.w, right.y, 0, right.h);
            }
            lots.push({ x: q.x + ox, y: q.y + oy, w: p.w, h: p.h, region, place: p.id, building: p.building });
            if (parts.every((r, i) => carve(r, share[i], region, top))) return true;
            cells.set(undo);
            lots.length = lotCount;
        }
        return false;
    }

    function line(x, y, w, h) {
        for (let i = 0; i < Math.max(w, h); i++) cells[cellIndex(x + (w ? i : 0), y + (h ? i : 0))] = C.ROAD;
    }

    function split(q, region) {
        const wide = q.w >= 5, tall = q.h >= 5 || (q.h === 4 && rng.chance(0.0));
        if (!wide && !tall) { lots.push({ ...q, region }); return; }
        // Cut across the longer side, never leaving less than two cells
        const upright = wide && (!tall || q.w * (0.75 + rng.next() * 0.5) >= q.h);
        const room = upright ? q.w : q.h;
        const c = rng.int(2, room - 3);
        if (upright) {
            line(q.x + c, q.y, 0, q.h);
            split({ x: q.x, y: q.y, w: c, h: q.h }, region);
            split({ x: q.x + c + 1, y: q.y, w: q.w - c - 1, h: q.h }, region);
        } else {
            line(q.x, q.y + c, q.w, 0);
            split({ x: q.x, y: q.y, w: q.w, h: c }, region);
            split({ x: q.x, y: q.y + c + 1, w: q.w, h: q.h - c - 1 }, region);
        }
    }

    // The railway runs the whole way across, just south of an avenue. Streets that reach it cross it.
    for (let x = 0; x < CELLS; x++) {
        const below = cells[cellIndex(x, RAIL_ROW + 1)];
        cells[cellIndex(x, RAIL_ROW)] = below === C.ROAD || below === C.AVENUE ? C.CROSSING : C.RAIL;
    }

    // Alleys: a police car does not fit. They cut the widest pieces in two.
    const plain = rng.shuffle(lots.filter((l) => !l.place && l.w >= 4 || !l.place && l.w === 3 && l.h <= 3));
    const alleys = {};
    for (const l of plain) {
        alleys[l.region] = alleys[l.region] || 0;
        if (alleys[l.region] >= 4) continue;
        // Both ends have to open onto a street, not the railway
        const x = l.x + 1 + (l.w >= 4 ? rng.int(0, l.w - 3) : 0);
        const up = cells[cellIndex(x, l.y - 1)], down = cells[cellIndex(x, l.y + l.h)];
        if (![C.ROAD, C.AVENUE].includes(up) || ![C.ROAD, C.AVENUE].includes(down)) continue;
        for (let y = l.y; y < l.y + l.h; y++) cells[cellIndex(x, y)] = C.ALLEY;
        l.alley = x;
        alleys[l.region]++;
    }

    // Parking bays in front of the places
    for (const l of lots) {
        if (!l.place) continue;
        const x = l.x + (l.w >> 1), y = l.y + l.h - 1;
        if (![C.ROAD, C.AVENUE].includes(cells[cellIndex(x, y + 1)])) return null;
        cells[cellIndex(x, y)] = C.BAY;
        places[l.place] = { id: l.place, x, y, region: l.region, building: l.building };
    }

    // Tunnels: in on one side of the city, out on the other
    const tunnels = [];
    for (const [a, b] of [[{ x: 0, y: 31, d: W }, { x: CELLS - 1, y: 31, d: E }], [{ x: 31, y: 0, d: N }, { x: 31, y: CELLS - 1, d: S }]]) {
        cells[cellIndex(a.x, a.y)] = cells[cellIndex(b.x, b.y)] = C.TUNNEL;
        tunnels.push([a, b]);
    }

    // Which way you can leave each cell: one bit for each direction
    const links = new Uint8Array(CELLS * CELLS);
    for (let y = 0; y < CELLS; y++) for (let x = 0; x < CELLS; x++) {
        const c = cells[cellIndex(x, y)];
        if (!isOpen(c)) continue;
        for (let d = 0; d < 4; d++) {
            const nx = x + DX[d], ny = y + DY[d];
            if (nx < 0 || ny < 0 || nx >= CELLS || ny >= CELLS) continue;
            const o = cells[cellIndex(nx, ny)];
            if (!isOpen(o)) continue;
            // Bays open south, alleys and crossings run north to south
            if ((c === C.BAY && d !== S) || (o === C.BAY && d !== N)) continue;
            if ([C.ALLEY, C.CROSSING].includes(c) && (d === E || d === W)) continue;
            if ([C.ALLEY, C.CROSSING].includes(o) && (d === E || d === W)) continue;
            links[cellIndex(x, y)] |= 1 << d;
        }
    }

    // Where each district can be shut off: its streets' mouths on the avenues
    const gates = [];
    for (const region of REGIONS) {
        const x0 = AVENUES[region.rx], x1 = AVENUES[region.rx + 1], y0 = AVENUES[region.ry], y1 = AVENUES[region.ry + 1];
        const add = (x, y, d) => { if (links[cellIndex(x, y)] & (1 << d)) gates.push({ i: gates.length, region: region.id, x: x + DX[d], y: y + DY[d], d: (d + 2) % 4 }); };
        for (let i = x0 + 1; i < x1; i++) { add(i, y0, S); add(i, y1, N); }
        for (let i = y0 + 1; i < y1; i++) { add(x0, i, E); add(x1, i, W); }
    }
    return { cells, links, lots, places, tunnels, gates, seed };
}

export const linked = (plan, x, y, d) => (plan.links[cellIndex(x, y)] >> d) & 1;

export function districtOf(x, y) {
    for (let i = 0; i < REGIONS.length; i++) {
        const r = REGIONS[i];
        if (x > AVENUES[r.rx] && x < AVENUES[r.rx + 1] && y > AVENUES[r.ry] && y < AVENUES[r.ry + 1]) return r.id;
    }
    return null; // an avenue belongs to nobody
}
// Every cell has a look, avenues included
export const lookOf = (x, y) => REGIONS.find((r) => r.rx === Math.min(2, Math.floor(x / 21)) && r.ry === Math.min(2, Math.floor(y / 21))).id;

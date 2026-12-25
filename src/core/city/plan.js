// The street plan: which cells are road, which are built on, and where the story's places stand.
// Four avenues run each way and frame the nine districts; what lies inside each frame is drawn by hand in districts.js.
import { CELLS, DX, DY, N, E, S, W, cellIndex } from '../constants.js';
import { REGIONS } from '../../content/regions.js';
import { DISTRICTS } from './districts.js';

export const C = { LOT: 0, ROAD: 1, AVENUE: 2, ALLEY: 3, BAY: 4, RAIL: 5, CROSSING: 6, TUNNEL: 7 };
export const isOpen = (c) => c !== C.LOT && c !== C.RAIL;

export const AVENUES = [1, 21, 41, 61];
export const RAIL_ROW = 22;

// What stands at each place of the story. The parking bay is at the bottom of its ground, in the middle.
const BUILDING = {
    home: 'old_flats_a', garage: 'old_garage', bakery: 'old_shop_a', bank_old: 'bank_old',
    bank_docks: 'bank_docks', pier: 'docks_bar', spray_docks: 'spray',
    bank_frost: 'bank_frost', lodge: 'frost_lodge',
    bank_foundry: 'bank_foundry', hideout: 'foundry_shed_a', power_foundry: 'foundry_substation', spray_foundry: 'spray',
    casino: 'neon_casino_a', bank_neon: 'bank_neon', power_neon: 'neon_substation',
    bank_beach: 'bank_beach', villa: 'beach_deco_b', spray_beach: 'spray', power_beach: 'beach_substation',
    prison: 'prison', motel: 'desert_motel_b', bank_desert: 'bank_desert',
    mansion: 'garden_mansion', bank_garden: 'bank_garden', spray_garden: 'spray',
    tower: 'voss_tower', station: 'station', bank_downtown: 'dt_bank',
};

export function makePlan() {
    const cells = new Uint8Array(CELLS * CELLS);
    const wet = new Uint8Array(CELLS * CELLS); // water, with a bridge over it where the cell is also a road
    const lots = [], places = {};
    const last = AVENUES[AVENUES.length - 1];
    for (const a of AVENUES) for (let i = AVENUES[0]; i <= last; i++) {
        cells[cellIndex(a, i)] = C.AVENUE;
        cells[cellIndex(i, a)] = C.AVENUE;
    }

    // Read the drawings. Cells of one letter that touch make one lot.
    for (const region of REGIONS) {
        const x0 = AVENUES[region.rx] + 1, y0 = AVENUES[region.ry] + 1 + (region.ry === 1 ? 1 : 0);
        const { map, places: names, zones } = DISTRICTS[region.id], rows = map.trim().split('\n');
        const seen = new Set();
        const letter = (x, y) => rows[y]?.[x];
        for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
            const c = letter(x, y), i = cellIndex(x0 + x, y0 + y);
            if (c === '+' || c === '=') cells[i] = C.ROAD;
            if (c === '/') cells[i] = C.ALLEY;
            if (c === '~' || c === '=') wet[i] = 1;
            if ('+=/'.includes(c) || seen.has(i)) continue;
            const own = [], next = [[x, y]];
            seen.add(i);
            while (next.length) {
                const [a, b] = next.pop();
                own.push([x0 + a, y0 + b]);
                for (let d = 0; d < 4; d++) {
                    const j = cellIndex(x0 + a + DX[d], y0 + b + DY[d]);
                    if (letter(a + DX[d], b + DY[d]) === c && !seen.has(j)) { seen.add(j); next.push([a + DX[d], b + DY[d]]); }
                }
            }
            const xs = own.map((q) => q[0]), ys = own.map((q) => q[1]), lx = Math.min(...xs), ly = Math.min(...ys);
            const lot = { x: lx, y: ly, w: Math.max(...xs) - lx + 1, h: Math.max(...ys) - ly + 1, region: region.id, cells: own.map(([a, b]) => cellIndex(a, b)).sort((a, b) => a - b) };
            const place = names[c];
            lots.push(place ? { ...lot, place, building: BUILDING[place] } : { ...lot, zone: c === '~' ? 'water' : zones[c] });
        }
    }

    // The railway runs the whole way across, just south of an avenue. Streets that reach it cross it.
    for (let x = 0; x < CELLS; x++) {
        const below = cells[cellIndex(x, RAIL_ROW + 1)];
        cells[cellIndex(x, RAIL_ROW)] = below === C.ROAD || below === C.AVENUE ? C.CROSSING : C.RAIL;
    }

    // Parking bays in front of the places
    for (const l of lots) {
        if (!l.place) continue;
        const x = l.x + (l.w >> 1), y = l.y + l.h - 1;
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
    return { cells, wet, links, lots, places, tunnels, gates };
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

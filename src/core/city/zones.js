// What stands on each piece of town. districts.js says where a zone is; here is how it is laid out.
// Everything is measured in tiles (16 px). A block is built the way towns build them: houses wall to wall along the street,
// more houses along the back, and a yard in the middle. No house turns up twice within sight of itself.
import { TILE, CELL_TILES as CT, CELLS } from '../constants.js';
import { G, M } from '../world/types.js';
import BUILDINGS from '../../content/buildingList.js';

const LEAN = 16;                                    // how far a roof may lean over the pavement behind it, in pixels
export const tall = (id) => BUILDINGS[id].t;
const rows = (id) => Math.ceil(tall(id) / TILE);    // tiles of the block a building hides
const wide = (id) => BUILDINGS[id].w;

const PAINT = [[0.62, 0.2, 0.2], [0.2, 0.36, 0.6], [0.82, 0.78, 0.66], [0.26, 0.46, 0.34], [0.78, 0.56, 0.2], [0.42, 0.42, 0.5], [0.5, 0.3, 0.5]];
const CARS = {
    old: ['oldtimer', 'hatch', 'wagon'], docks: ['van', 'boxtruck'], frost: ['jeep', 'wagon'], foundry: ['van', 'sedan', 'wagon'], neon: ['sedan', 'hatch', 'taxi', 'wagon'],
    beach: ['hatch', 'wagon', 'jeep'], desert: ['jeep', 'wagon', 'oldtimer', 'sedan'], garden: ['oldtimer', 'golfcart'], downtown: ['sedan', 'taxi', 'hatch'],
};
const [EAST, SOUTH, WEST, NORTH] = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

// What each region is made of, for the zones that several of them share
const KIND = {
    old: { church: 'old_chapel', fence: 'wall', tree: 'tree_old', small: 'tree_old_b', bush: 'bush', green: G.GRASS },
    docks: { fence: 'chain', tree: 'tree_bare', small: 'tree_bare', bush: 'crate', green: G.LOT },
    frost: { church: 'frost_church', fence: 'picket', tree: 'pine_a', small: 'pine_b', bush: 'snowpile', green: G.LOT },
    foundry: { fence: 'chain', tree: 'tree_bare', small: 'tree_bare', bush: 'barrel', green: G.LOT },
    neon: { fence: 'fence', tree: 'palm_a', small: 'palm_b', bush: 'planter', green: G.GRASS },
    beach: { fence: 'picket', tree: 'palm_a', small: 'palm_b', bush: 'bush', green: G.GRASS },
    desert: { fence: 'fence', tree: 'joshua', small: 'cactus_a', bush: 'cactus_b', green: G.SAND },
    garden: { fence: 'hedge', tree: 'tree_old', small: 'topiary_ball', bush: 'bush', green: G.GRASS },
    downtown: { fence: 'fence', tree: 'tree_old', small: 'tree_old_b', bush: 'planter', green: G.GRASS },
};

// Open ground can have any shape
const OPEN = new Set(['forest', 'desert', 'formal', 'lakeside', 'water', 'lake', 'plaza', 'observatory']);

// The ordinary houses of each region by use: front (on the street), back (the rear of the next street), side (along a side
// street, one behind the other), lone (with ground round it)
const ROW = {};
for (const [id, b] of Object.entries(BUILDINGS)) if (b.use) ((ROW[b.region] ??= {})[b.use] ??= []).push(id);
// Houses drawn by hand that stand among the others, once or twice in a district
const LANDMARK = {
    old: { front: ['old_flats_b', 'old_shop_b', 'old_shop_c', 'old_police', 'old_flats_a', 'old_house_a', 'old_house_b', 'old_house_d'] },
    docks: { front: ['docks_bar', 'docks_fish', 'docks_office', 'docks_warehouse_b'] },
    frost: { front: ['frost_shop_a', 'frost_shop_b', 'frost_hotel'], lone: ['frost_chalet_a', 'frost_chalet_b', 'frost_chalet_c', 'frost_chalet_d'] },
    foundry: { front: ['foundry_canteen', 'foundry_office', 'foundry_flats', 'foundry_shed_b'] },
    neon: { front: ['neon_club', 'neon_arcade', 'neon_noodles', 'neon_diner', 'neon_karaoke', 'neon_flats'] },
    beach: { front: ['beach_deco_a', 'beach_deco_c', 'beach_surf', 'beach_icecream', 'beach_bar'] },
    desert: { front: ['desert_saloon'] },
    garden: { lone: ['garden_villa_a', 'garden_villa_b'], front: ['garden_cottage'] },
    downtown: { front: ['dt_tower_c', 'dt_office_a', 'dt_office_b', 'dt_office_c', 'dt_shop_a', 'dt_shop_b'] },
};
const SHOP = /shop|bar|saloon|fish|noodles|diner|club|arcade|karaoke|canteen|surf|icecream|office_c/;
const isShop = (id) => BUILDINGS[id].tags?.includes('shop') || SHOP.test(id);
const paintOf = (id, k) => BUILDINGS[id][k] ?? id;

// Single towers beside an alley
const TOWERS = ['dt_tower_a', 'dt_tower_d', 'dt_tower_b', 'dt_tower_c'];

export function createZones(k) {
    const { rng, prop, mine, free, ground, mark, parked, T } = k;
    let region = 'old', own = new Set(), v0 = 0, basins = 0, blocks = 0, spires = 0, dumps = 0;
    const stands = new Map();                       // where each house already stands
    const put = (id, x, base, ...rest) => { if (!stands.has(id)) stands.set(id, []); stands.get(id).push([x + wide(id) / 2, base]); return k.put(id, x, base, ...rest); };

    // ---- small tools. All of them only touch tiles of the zone being built
    const has = (x, y) => own.has(Math.floor(y / CT) * CELLS + Math.floor(x / CT));
    const lay = (x, y, w, h, g) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (has(a, b)) ground[T(a, b)] = g; };
    const paint = (x, y, m) => { if (has(x, y)) mark[T(x, y)] = m; };
    const set = (kind, x, y, dx = 8, dy = 13) => { const a = Math.floor(x), b = Math.floor(y); if (!has(a, b) || !free(a, b)) return null; mine(a, b); return prop(kind, x * TILE + dx, y * TILE + dy, { region }); };
    const oval = (x, y, w, h, g) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (((a + 0.5) / w * 2 - 1) ** 2 + ((b + 0.5) / h * 2 - 1) ** 2 <= 1.02) lay(x + a, y + b, 1, 1, g); };
    const row = (kind, x, y, n, step) => { for (let i = 0; i < n; i++) set(Array.isArray(kind) ? kind[i % kind.length] : kind, x + i * step, y); };
    const car = (x, y, a, kinds = CARS[region]) => {
        const c = rng.pick(PAINT);
        parked.push({ kind: rng.pick(kinds), x: Math.round(x * TILE), y: Math.round(y * TILE), a, p1: c, p2: c.map((q) => Math.min(1, q * 1.25 + 0.1)) });
        mine(Math.floor(x) - 1, Math.floor(y) - 1, 2, 2);
    };
    // A fence round a rectangle. gates: the columns left open along the bottom
    const fence = (x, y, w, h, { sides = 'nesw', gates = [], kind = KIND[region].fence } = {}) => {
        const [across, down] = kind === 'hedge' ? ['hedge_a', 'hedge_a'] : [`${kind}_h`, `${kind}_v`];
        for (let a = x; a < x + w; a++) {
            if (sides.includes('n')) set(across, a, y, 8, 12);
            if (sides.includes('s') && !gates.includes(a - x)) set(across, a, y + h - 1, 8, 12);
        }
        for (let b = y + 1; b < y + h - (sides.includes('s') ? 1 : 0); b++) {
            if (sides.includes('w')) set(down, x, b, kind === 'hedge' ? 8 : 4, 14);
            if (sides.includes('e')) set(down, x + w - 1, b, kind === 'hedge' ? 8 : 12, 14);
        }
    };

    // How much a house would look like a copy here: nothing if it stands nowhere near, a lot if it is just round the corner
    const copy = (id, x, y) => (stands.get(id) ?? []).reduce((a, [p, q], i, l, far = Math.hypot(p - x, q - y)) => a + 0.8 + 7 * Math.max(0, 1 - far / 62) + (far < 28 ? 20 : 0), BUILDINGS[id].use ? 0 : (stands.get(id)?.length ?? 0) * 4);
    // Houses for a length of street, wall to wall, w tiles in all
    //   shops  how many of them ought to be shops, 0 to 1     like  houses with this tag come first
    //   room   how far up the screen they may reach, in pixels     gap  tiles of ground between them
    // The backs of a terrace may repeat, as they do in life, though never two in a row
    const choose = (x, y, w, use, { room = Infinity, shops = 0.35, like = null, gap = 0 } = {}) => {
        const list = [...(ROW[region][use] ?? []), ...(LANDMARK[region][use] ?? [])], again = use === 'back';
        const fit = list.filter((id) => tall(id) <= room && wide(id) <= w);
        const cost = new Map(fit.map((id) => [id, copy(id, x + w / 2, y)]));
        let best = [], score = -Infinity;
        for (let n = 0; n < 300; n++) {
            const l = [];
            let left = w, s = 0;
            while (l.length < 12) {
                const next = fit.filter((id) => wide(id) + (l.length ? gap : 0) <= left && (again ? l[l.length - 1] !== id : !l.includes(id)));
                if (!next.length) break;
                const a = rng.pick(next), b = rng.pick(next), id = cost.get(a) <= cost.get(b) ? a : b;
                left -= wide(id) + (l.length ? gap : 0);
                l.push(id);
            }
            if (!l.length) break;
            l.forEach((id, i) => {
                const b = BUILDINGS[id], prev = l[i - 1];
                s -= cost.get(id) + (l.indexOf(id) < i ? 1.2 : 0) + (like && !b.tags?.includes(like) ? 1.6 : 0);
                if (prev) s -= (paintOf(prev, 'wall') === paintOf(id, 'wall') ? 1.5 : 0) + (paintOf(prev, 'roof') === paintOf(id, 'roof') ? 0.7 : 0) + (Math.abs(b.t - tall(prev)) < 3 ? 0.4 : 0);
                // Corner houses belong on corners, with the tower to the outside
                if (b.tags?.includes('left')) s += i === 0 ? 2 : -9;
                if (b.tags?.includes('right')) s += i === l.length - 1 ? 2 : -9;
                if (b.tags?.includes('corner') && i > 0 && i < l.length - 1) s -= 1;
            });
            s = s / Math.sqrt(l.length) - left * (gap ? 0.8 : 5) - Math.abs(l.filter(isShop).length / l.length - shops) * 3 + rng.next();
            if (s > score) { score = s; best = l; }
        }
        return best;
    };
    const spare = (ids, w) => w - ids.reduce((a, id) => a + wide(id), 0);
    // Set houses on one line. Returns how many tiles deep the row is, roofs and all, and where each one stands
    const street = (x, w, base, ids, { gap = 0, lawn = null, ends = gap } = {}) => {
        const over = spare(ids, w), n = ids.length;
        // What is left over goes between the houses, or between them and the ends as well
        const slots = n - 1 + (ends ? 2 : 0), share = slots > 0 ? Math.floor(over / slots) : 0;
        let more = slots > 0 ? over - share * slots : 0;
        const next = () => share + (more-- > 0 ? 1 : 0);
        let at = x + (ends ? next() : n < 2 ? over >> 1 : 0);
        const out = [];
        v0++;
        ids.forEach((id, i) => {
            put(id, at, base, region, { v: BUILDINGS[id].use ? 0 : (v0 + i) % 3 });
            out.push({ id, x: at, w: wide(id), door: at + (BUILDINGS[id].door ?? wide(id) / 2), base });
            const g = i < n - 1 ? next() : 0;
            if (lawn && g) lawn(at + wide(id), g, base);
            at += wide(id) + g;
        });
        return { deep: n ? Math.max(...ids.map(rows)) : 0, houses: out, from: out[0]?.x ?? x, to: at };
    };
    const line = (x, w, base, use, o = {}) => street(x, w, base, choose(x, base, w, use, o), o);
    // What grows in a gap between two houses
    const verge = (x, w, base) => { for (let a = 0; a < w; a += 2) set(a % 4 ? KIND[region].bush : KIND[region].small, x + a + (w > 1 ? 0.5 : 0), base - 1); };
    // The lowest a row can stand and still not lean over the pavement behind it
    const lowest = (y, ids) => y + Math.ceil((Math.max(...ids.map(tall)) - LEAN) / TILE);

    // A yard between the backs of houses: things stand along its walls, and one thing in the middle
    const yard = (x, y, w, h) => {
        if (h < 1 || w < 3) return;
        const turn = blocks % 3, mid = x + w / 2 - 0.5, row1 = (list, y1, step = 3) => { for (let a = 1, i = 0; a < w - 1; a += step, i++) set(list[(i + turn) % list.length], x + a, y1); };
        const st = KIND[region];
        if (region === 'old' || region === 'frost') {
            lay(x, y, w, h, turn === 1 && region === 'old' ? G.STREET : st.green);
            if (h < 3) { row1(['bin', 'crate', 'bush', 'laundry'], y + h - 1, 4); return; }
            set(st.tree, mid, y + (h >> 1) + 1); set('bench', mid - 2, y + (h >> 1) + 1); set('bench', mid + 2, y + (h >> 1) + 1);
            if (w >= 9) { set(region === 'old' ? 'laundry' : 'logs', x + 2.4, y + 2); set(st.small, x + w - 2, y + h - 1); set(st.small, x + 1, y + h - 1); }
        } else if (region === 'downtown') {
            lay(x, y, w, h, G.PARKING);
            if (h >= 3) bays(x + 1, y, (w - 2) >> 1, { up: true });
        } else if (region === 'neon') {
            if (h >= 3 && w >= 6) { set('string_lights', mid, y + 2); row('cafe_table', x + 1.5, y + 2, Math.floor((w - 2) / 2), 2); }
            row1(['bin', 'crate', 'bin'], y, 4);
        } else if (region === 'beach') {
            lay(x, y, w, h, G.GRASS);
            if (h >= 4 && w >= 9) { pool(Math.floor(mid - 1), y + 1, 4, 2); set('palm_a', x + 1, y + h - 1); set('palm_a', x + w - 2, y + h - 1); } else row1(['palm_b', 'planter', 'bush'], y + h - 1, 4);
        } else if (region === 'foundry') {
            for (let a = 0; a < w; a += 3) { if (a) for (let b = 0; b < h; b++) set('chain_v', x + a, y + b, 0, 14); if (h > 1) set(['laundry', 'barrel', 'pallets', 'crate'][(a / 3 + turn) % 4], x + a + 1, y + h - 1); }
        } else row1(['pallets', 'crate', 'barrel', 'nets'], y + h - 1, 3);
    };

    // A whole block. A house front on every bit of the street, the backs of the next street behind, and if there is room
    // houses down both sides and a yard in the middle
    const block = (z, { green = 3, back = true, ...o } = {}) => {
        const base = z.y + z.h, turn = blocks++;
        if (z.h < 11 || !back || (KIND[region].tree && turn % green === green - 1 && z.h < 16)) {
            // Low houses with their gardens behind them
            const f = line(z.x, z.w, base, 'front', { ...o, room: Math.min(z.h * TILE + LEAN, z.h >= 11 ? 118 : Infinity) });
            if (region === 'downtown' || region === 'neon' || region === 'docks') yard(z.x, z.y, z.w, z.h - f.deep); else gardens(z, f.houses, z.y, z.h - f.deep);
            return f;
        }
        const rear = choose(z.x, z.y, z.w, 'back', { room: (z.h - 5) * TILE, shops: 0 }), line2 = lowest(z.y, rear);
        const ids = choose(z.x, base, z.w, 'front', { ...o, room: z.h * TILE + LEAN }), deep = Math.max(...ids.map((id) => BUILDINGS[id].d));
        if (region !== 'neon') lay(z.x, z.y, z.w, base - deep - z.y, KIND[region].green);
        let x0 = z.x, x1 = z.x + z.w;
        if (z.w >= 12 && ROW[region].side && base - deep - line2 >= 5) {
            for (const x of [z.x, z.x + z.w - 3]) for (let y = base - deep; ;) {
                const [id] = choose(x, y, 3, 'side', { room: (y - line2) * TILE + 40, shops: 0 });
                if (!id) break;
                street(x, 3, y, [id]);
                y -= BUILDINGS[id].d;
            }
            x0 += 3; x1 -= 3;
        }
        street(z.x, z.w, line2, rear, { lawn: verge });
        const f = street(z.x, z.w, base, ids, { lawn: verge });
        let y0 = line2, y1 = base - f.deep;
        if (x0 === z.x && y1 - y0 >= 5) {
            // Deep enough for one more row, facing the yard
            const more = choose(z.x, y1, z.w, 'back', { shops: 0, room: (y1 - y0 + 3) * TILE });
            const at = Math.max(y0 + 1, Math.ceil(y0 + Math.max(...more.map(tall)) / TILE) - 2);
            if (more.length && at < y1 + 3) { street(z.x, z.w, at, more, { lawn: verge }); y0 = at; }
        }
        yard(x0, y0, x1 - x0, y1 - y0);
        return f;
    };

    // Houses that stand alone, each on its own ground: a path to the door, a fence to the street, a car on every other drive
    const plots = (z, { use = 'lone', set: back = 2, gap = 1, cars = true, ground: g = KIND[region].green, fenced = true } = {}) => {
        const st = KIND[region], slim = z.w < 8;
        if (slim) { gap = 0; back = 1; cars = false; }
        lay(z.x, z.y, z.w, z.h, g);
        let edge = z.y + z.h;
        while (edge - z.y >= 7) {
            const base = edge - back, ids = choose(z.x, base, slim ? z.w : z.w - 1, use, { room: (base - z.y) * TILE + LEAN, gap, shops: 0 });
            if (!ids.length) break;
            const r = street(z.x, z.w, base, ids, { gap, ends: !slim });
            r.houses.forEach((o, i) => {
                const d = Math.floor(o.door), end = r.houses[i + 1]?.x ?? z.x + z.w, room = end - o.x - o.w;
                lay(d, base, 1, back, G.PATH); mine(d, base, 1, back);
                if (cars && room >= 3 && (i + v0) % 2 === 0) {
                    lay(o.x + o.w, base - 3, 2, back + 3, G.PARKING); mine(o.x + o.w, base - 3, 2, back + 3);
                    car(o.x + o.w + 1, base - 1, (i + v0) % 4 ? SOUTH : NORTH);
                } else if (room >= 2) { set(st.tree, o.x + o.w + (room - 1) / 2, base - 1); set(st.bush, o.x + o.w + (room - 1) / 2, base + back - 2); }
                set(st.bush, o.x + (o.door - o.x < o.w / 2 ? o.w - 1.2 : 0.2), base);
            });
            if (fenced && !slim) for (let x = z.x; x < z.x + z.w; x++) set(st.fence === 'hedge' ? 'hedge_a' : `${st.fence}_h`, x, edge - 1, 8, st.fence === 'hedge' ? 14 : 12);
            // The back garden, up to the lane behind it
            const top = base - r.deep, next = top - z.y >= 8 ? top - 1 : z.y;
            if (top - next >= 1) for (let a = 1, i = 0; a < z.w - 1; a += 3, i++) set(i % 2 ? st.small : st.tree, z.x + a, top - (top - next > 2 ? 1 : 0));
            if (top - z.y < 8) { if (top - z.y > 3) wood(z.x, z.y, z.w, top - z.y - 1, [[st.tree, 3], [st.small, 2]], 3, 0.8); break; }
            edge = top - 1;
            lay(z.x, edge, z.w, 1, G.PATH); mine(z.x, edge, z.w, 1);
        }
    };

    // ---- pieces that several districts share
    const gardens = (z, houses, y, h) => {
        // One strip of garden behind every house, with a fence between neighbours
        const st = KIND[region];
        if (h < 1) return;
        lay(z.x, y, z.w, h + 3, st.green);
        for (let x = z.x; x < z.x + z.w; x++) set(st.fence === 'hedge' ? 'hedge_a' : `${st.fence}_h`, x, y, 8, 12);
        houses.forEach((o, i) => {
            if (i) for (let b = y + 1; b < y + h; b++) set(st.fence === 'hedge' ? 'hedge_a' : `${st.fence}_v`, o.x, b, 0, 14);
            const cx = o.x + o.w / 2 - 0.5, my = y + Math.max(1, Math.floor(h / 2));
            const what = h < 2 ? -1 : (i + v0) % 4;
            if (what === 0 && h >= 3) { set(st.tree, cx, my); set(st.bush, o.x + 0.6, y + h - 1); }
            else if (what === 1 && h >= 3 && region !== 'frost') { set('laundry', cx, my + 1); }
            else if (what === 2) { set(st.small, o.x + 0.6, my); set(st.bush, o.x + o.w - 1.4, my); }
            else if (what > 0) { set(st.bush, cx, my); if (h >= 4) set(region === 'frost' ? 'logs' : 'bench', cx, y + h - 1); }
        });
    };
    const wood = (x, y, w, h, kinds, step = 2.6, keep = 1) => {
        // Trees on a loose grid: no gaps, no clumps
        for (let b = 0; b * step < h; b++) for (let a = 0; a * step < w; a++) if (rng.next() < keep) {
            const px = x + (a + 0.5 + (b % 2) * 0.5) * step + rng.range(-0.35, 0.35) * step * 0.6 - 0.5, py = y + (b + 0.6) * step + rng.range(-0.3, 0.3) * step * 0.6 - 0.5;
            if (px < x || px > x + w - 1 || py < y || py > y + h - 1) continue;
            set(rng.weighted(kinds), px, py);
        }
    };
    const avenue = (kind, x, y, w, h, step = 4) => {
        // Trees along the inside of all four edges
        for (let a = 1; a < w; a += step) { set(kind, x + a, y + 1); set(kind, x + a, y + h - 1); }
        for (let b = 1 + step; b < h - 2; b += step) { set(kind, x + 1, y + b); set(kind, x + w - 2, y + b); }
    };
    const cross = (z, w = 2, g = G.PATH) => {
        // Paths from the middle of each side to the centre
        lay(z.x, z.y + (z.h >> 1) - (w >> 1), z.w, w, g);
        lay(z.x + (z.w >> 1) - (w >> 1), z.y, w, z.h, g);
    };
    const bays = (x, y, n, { up = true, cars = 0.6, kinds } = {}) => {
        // Parking bays side by side, two tiles wide and three deep
        for (let i = 0; i <= n; i++) for (let b = 0; b < 3; b++) { if (i < n) paint(x + i * 2, y + b, M.BAY_W); else paint(x + i * 2 - 1, y + b, M.BAY_E); }
        for (let i = 0; i < n; i++) if (rng.next() < cars) car(x + i * 2 + 1, y + 1.5, up ? NORTH : SOUTH, kinds);
    };
    const pool = (x, y, w, h) => {
        lay(x - 1, y - 1, w + 2, h + 2, G.PLAZA);
        lay(x, y, w, h, G.WATER);
        mine(x, y, w, h);
        set('deckchair', x - 1, y); set('deckchair', x - 1, y + 1); set('parasol', x + w, y + 1);
    };
    const church = (z) => {
        const id = KIND[region].church, st = KIND[region], x = z.x + ((z.w - wide(id)) >> 1), base = z.y + z.h - 2;
        lay(z.x, z.y, z.w, z.h, st.green);
        lay(x + (wide(id) >> 1) - 1, base, 2 + (wide(id) & 1), 2, G.PATH);
        put(id, x, base, region, { v: 0 });
        fence(z.x, z.y, z.w, z.h, { gates: [z.w / 2 - 1, z.w / 2, z.w / 2 + (wide(id) & 1 ? 1 : -1)].map(Math.floor) });
        // The churchyard: stones in two rows on either side, a tree at each corner
        for (const [a, d] of [[z.x + 1, 1], [z.x + z.w - 2, -1]]) {
            set(st.tree, a, z.y + 2); set(st.small, a, z.y + z.h - 3);
            for (let b = z.y + 5; b < z.y + z.h - 4; b += 2) if (region === 'old') set('bollard', a + d * 0.5, b);
        }
    };

    // Downtown: towers wall to wall, and lower ones in the row behind so that there is always something over their shoulders
    const towers = (z) => {
        lay(z.x, z.y, z.w, z.h, G.PLAZA);
        const base = z.y + z.h, room = z.h * TILE + LEAN;
        if (z.w < 12 && spires < 4 && (blocks++ % 2 === 0)) {
            // One tower with a square round it
            const id = TOWERS[spires++], x = z.x + ((z.w - wide(id)) >> 1);
            put(id, x, base - 1, region, { v: 0 });
            for (let y = z.y + 2; y < base; y += 4) for (const a of [z.x, z.x + z.w - 1]) { set('tree_old_b', a, y); set('planter', a, y + 2); }
            return;
        }
        const ids = choose(z.x, base, z.w, 'front', { room, shops: 0.4 }), deep = base - Math.max(...ids.map((id) => BUILDINGS[id].d));
        const rear = choose(z.x, z.y, z.w, 'back', { room: 128, shops: 0 }), line2 = lowest(z.y, rear);
        street(z.x, z.w, line2, rear);
        if (deep - line2 >= 3) street(z.x, z.w, deep, choose(z.x, deep, z.w, 'back', { shops: 0 }));
        street(z.x, z.w, base, ids);
    };

    const Z = {
        terrace: (z) => block(z, { shops: 0.2 }),
        flats: (z) => block(z, { shops: 0.1 }),
        shops: (z) => block(z, { shops: 0.8 }),
        church, park: null,
        market: (z) => {
            const { x, y, w, h } = z;
            lay(x, y, w, h, G.PLAZA);
            // Merchants' houses along the top, the clock tower at the end of them, the market hall and a fountain in front
            line(x, w - 6, y + 7, 'front', { shops: 0.8, room: 7 * TILE + LEAN });
            put('old_belltower', x + w - 5, y + 11, region, { v: 0 });
            put('old_market', x + 1, y + h - 1, region, { v: 0 });
            prop('fountain', (x + w - 7) * TILE, (y + h - 3) * TILE + 4, { region }); mine(x + w - 9, y + h - 5, 4, 3);
            row('cafe_table', x + 2, y + 7, 4, 2); set('string_lights', x + 13, y + 8); row('cafe_table', x + 11.5, y + 8, 3, 1.6);
            for (const a of [w - 11, w - 3]) { set('bench', x + a, y + h - 3); set('tree_old_b', x + a, y + h - 5); }
            for (let a = 10; a < w - 1; a += 3) { set('parasol', x + a, y + h - 1); set('crate', x + a + 1, y + h - 1, 6); }
        },

        // ---- docks
        warehouses: (z) => block(z, { like: 'ware', shops: 0.1, green: 99 }),
        containers: (z) => {
            // Stacks in straight lanes, as the crane left them. The crane stands in the widest one
            const crane = z.w >= 20, cols = crane ? [0, 4, 12, 16] : z.w >= 8 ? [0, 4] : [0];
            cols.forEach((c, i) => {
                // The front of the stack is always full; the gaps are at the back, where the last ship was loaded from
                const full = Math.floor(z.h / 4), n = full - (rng.chance(0.6) ? 0 : full > 4 ? 2 : 1);
                for (let j = 0; j < n; j++) put(rng.chance(0.42) ? 'docks_container_b' : 'docks_container_a', z.x + c, z.y + z.h - j * 4, region, { v: rng.int(0, 2) });
            });
            if (crane) { prop('crane', (z.x + 10) * TILE, (z.y + z.h - 2) * TILE, { region }); mine(z.x + 8, z.y, 4, z.h); }
        },
        fish: (z) => block(z, { shops: 0.6, green: 99 }),
        bars: (z) => block(z, { shops: 1 }),
        offices: (z) => (region === 'docks' ? block(z, { shops: 0.3 }) : towers(z)),
        boatyard: (z) => {
            const mid = z.x + (z.w >> 1);
            put('docks_museum', mid - 4, z.y + z.h, region, { v: 0 });
            prop('anchor', (mid - 6) * TILE, (z.y + z.h - 1) * TILE, { region }); prop('anchor', (mid + 7) * TILE, (z.y + z.h - 1) * TILE, { region });
            for (const x of [z.x + 1, z.x + 4, z.x + z.w - 5, z.x + z.w - 2]) for (const y of [1, 4]) set('rowboat', x, z.y + y);
        },
        lighthouse: (z) => {
            lay(z.x, z.y, z.w, z.h, G.WATER);
            oval(z.x, z.y, z.w, z.h, G.LOT);
            put('docks_lighthouse', z.x + 2, z.y + z.h - 1, region, { v: 0 });
            for (const [a, b] of [[1, 5], [6, 5], [1, 2], [6, 2]]) set('rock_a', z.x + a, z.y + b);
        },

        // ---- frosthill
        forest: (z) => {
            if (z.w >= 20 && z.h >= 12) {
                // A clearing with a fire, and a slope with sleds on it
                const cx = z.x + z.w / 2, cy = z.y + 8;
                prop('campfire', cx * TILE, cy * TILE, { region }); mine(cx - 4, cy - 3, 8, 8);
                prop('logs', (cx - 2.2) * TILE, cy * TILE + 4, { region }); prop('logs', (cx + 2.2) * TILE, cy * TILE + 4, { region }); prop('bench', cx * TILE, (cy - 1.4) * TILE, { region });
            }
            wood(z.x, z.y, z.w, z.h, [['pine_a', 5], ['pine_b', 3], ['snowpile', 1]], 2.4, 0.95);
        },
        observatory: (z) => {
            const mid = z.x + z.w / 2;
            oval(mid - 7, z.y + 3, 14, 13, G.PLAZA);
            lay(mid - 1, z.y + z.h - 3, 2, 3, G.PLAZA);
            put('frost_observatory', mid - 3, z.y + z.h - 3, region, { v: 0 });
            mine(mid - 7, z.y + 4, 14, 12);
            for (const a of [-5, 5]) { prop('bench', (mid + a) * TILE, (z.y + z.h - 2) * TILE, { region }); }
            wood(z.x, z.y, z.w, z.h, [['pine_a', 4], ['pine_b', 2]], 2.4);
        },
        lake: (z) => {
            lay(z.x, z.y, z.w, z.h, G.LOT);
            for (let b = 0; b < z.h - 1; b++) for (let a = 1; a < z.w - 1; a++) {
                // A rectangle with its corners worn away
                const dx = Math.max(0, Math.abs(a + 0.5 - z.w / 2) - z.w / 2 + 6), dy = Math.max(0, Math.abs(b + 0.5 - z.h / 2) - z.h / 2 + 6);
                if (dx * dx + dy * dy < 26) ground[T(z.x + a, z.y + b)] = G.ICE;
            }
            put('frost_icehouse', z.x + z.w - 9, z.y + 8, region, { v: 0 });
            const cx = (z.x + 9) * TILE, cy = (z.y + 11) * TILE;
            for (const [n, dx, dy] of [['ice_bear', 0, 0], ['sled', 60, 40], ['sled', -70, 30], ['snowman', 130, 60], ['snowman', 148, 64]]) prop(n, cx + dx, cy + dy, { region });
            for (const [a, b] of [[0, 0], [z.w - 1, 0], [0, z.h - 1], [z.w - 1, z.h - 1]]) set('pine_a', z.x + a, z.y + b);
            for (const a of [2, z.w - 3]) { set('pine_b', z.x + a, z.y); set('pine_b', z.x + a, z.y + z.h - 1); }
            row('bench', z.x + 7, z.y + z.h - 1, 3, 5);
        },
        chalets: (z) => plots(z, z.w < 8 ? { use: 'front' } : {}),

        // ---- foundry row
        works: (z) => {
            const { x, y, w, h } = z;
            if (h >= 24) {
                // Two furnaces between three chimneys; what they pour runs down a channel to the mills
                put('foundry_stacks', x + 1, y + 12, region, { v: 0 }); put('foundry_furnace', x + 6, y + 12, region, { v: 0 });
                put('foundry_stacks', x + 14, y + 12, region, { v: 1 });
                put('foundry_furnace', x + 19, y + 12, region, { v: 1 }); put('foundry_stacks', x + 27, y + 12, region, { v: 0 });
                lay(x + 9, y + 12, 2, 3, G.SLAG); lay(x + 22, y + 12, 2, 3, G.SLAG); lay(x + 3, y + 14, w - 6, 2, G.SLAG);
                mine(x + 3, y + 12, w - 6, 4);
                street(x, w, y + h, ['foundry_mill_a', 'foundry_hammer', 'foundry_crusher', 'foundry_mill_a'], { as: true });
                for (const a of [1, w - 3]) { set('ladle', x + a, y + 13); set('coil', x + a, y + 16); }
                return;
            }
            // A mill at each end, the workshops that live off it between them, tanks and sheds behind
            const between = choose(x + 8, y + h, w - 14, 'front', { like: 'work', shops: 0 });
            const r = street(x, w, y + h, ['foundry_mill_a', ...between, 'foundry_mill_b']), left = h - r.deep;
            const behind = ['foundry_shed_b', 'foundry_tanks', 'foundry_shed_b', 'foundry_tanks', 'foundry_shed_a'].slice(0, Math.floor(w / 6));
            if (left >= 5) street(x, w, y + left, behind); else for (let a = 1; a < w - 1; a += 3) set(a % 2 ? 'coil' : 'barrel', x + a, y + left - 1);
        },
        yard: (z) => {
            // Three kinds of yard behind a fence: pipes and coils, lorries, and what is left of cars
            const kind = dumps++ % 3, mid = z.w >> 1;
            if (kind === 1) lay(z.x, z.y, z.w, z.h, G.PARKING);
            fence(z.x, z.y, z.w, z.h, { gates: [mid - 1, mid, mid + 1] });
            if (kind === 1) { bays(z.x + 2, z.y + 2, (z.w - 4) >> 1, { cars: 0.7, kinds: ['boxtruck', 'van'] }); return; }
            const things = kind ? [['tyres', 'crate'], ['tyres', 'barrel'], ['tyres', 'pallets']] : [['pipes'], ['coil', 'coil', 'barrel'], ['pallets', 'pipes']];
            for (let b = 2, i = 0; b < z.h - 1; b += 3, i++) for (let a = 2, j = 0; a < z.w - 2; a += 3, j++) if (kind && (j + i) % 3 === 0) car(z.x + a + 0.5, z.y + b + 0.5, [0.3, 1.8, 2.6, 4.4][(i + j) % 4], ['sedan', 'wagon', 'hatch']); else set(things[i % 3][j % things[i % 3].length], z.x + a, z.y + b);
        },
        sidings: (z) => {
            // Two dead tracks with the wagons nobody came back for
            for (const y of [1, 5]) {
                lay(z.x + 1, z.y + y, z.w - 2, 2, G.RAIL);
                mine(z.x, z.y + y - 1, z.w, 3);
                for (const a of [0.4, z.w - 1.4]) prop('tyres', (z.x + a) * TILE + 8, (z.y + y + 1) * TILE + 8, { region });
                let a = 4;
                while (a < z.w - 4) {
                    const gap = rng.chance(0.3) ? 6 : 0;
                    if (a + gap >= z.w - 4) break;
                    parked.push({ kind: a === 4 && y === 1 ? 'loco' : 'railcar', x: Math.round((z.x + a + gap) * TILE), y: (z.y + y + 1) * TILE, a: EAST, p1: rng.pick([[0.5, 0.24, 0.16], [0.3, 0.32, 0.4], [0.44, 0.34, 0.2]]), p2: [0.3, 0.28, 0.3] });
                    a += gap + 5.4;
                }
            }
        },
        workshops: (z) => block(z, { like: 'work', shops: 0.2, green: 99 }),
        canteens: (z) => block(z, { shops: 0.8, green: 99 }),

        // ---- the neon strip
        hotels: (z) => { street(z.x, z.w, z.y + z.h, ['neon_hotel_b', 'neon_hotel_a', 'neon_hotel_b']); },
        clubs: (z) => block(z, { shops: 0.9, green: 99 }),
        median: (z) => {
            lay(z.x, z.y, z.w, z.h, G.PLAZA);
            lay(z.x + 1, z.y + 1, z.w - 2, z.h - 2, G.GRASS);
            for (let b = 2; b < z.h - 1; b += 4) { set('palm_a', z.x + 1, z.y + b, 16); set('planter', z.x + 1, z.y + b + 2, 16); }
        },
        theatre: (z) => {
            lay(z.x, z.y, z.w, z.h, G.PLAZA);
            put('neon_theatre', z.x + 6, z.y + z.h - 2, region, { v: 0 });
            for (const a of [0.8, z.w - 1.8]) { set('billboard_b', z.x + (a < 5 ? 2.5 : z.w - 3.5), z.y + z.h - 3); set('palm_a', z.x + a, z.y + 3); set('palm_a', z.x + a, z.y + 7); }
            row('bollard_light', z.x + 6, z.y + z.h - 1, 2, 7);
        },
        flamingos: (z) => {
            const mid = z.x + z.w / 2;
            lay(z.x, z.y, z.w, z.h, G.GRASS);
            lay(z.x, z.y + z.h - 2, z.w, 2, G.PLAZA); lay(mid - 1, z.y + z.h - 4, 2, 4, G.PLAZA);
            oval(z.x + 1, z.y + 6, 7, 7, G.WATER); oval(z.x + z.w - 8, z.y + 6, 7, 7, G.WATER); mine(z.x + 1, z.y + 6, 7, 7); mine(z.x + z.w - 8, z.y + 6, 7, 7);
            put('neon_flamingo', mid - 2, z.y + z.h - 4, region, { v: 0 });
            for (const a of [1, 5, z.w - 6, z.w - 2]) { set('palm_a', z.x + a, z.y + 3); set('palm_b', z.x + a, z.y + z.h - 2); }
        },
        carpark: (z) => {
            lay(z.x, z.y, z.w, z.h, G.PARKING);
            put('neon_parking', z.x + 1, z.y + 9, region, { v: 0 }); put('neon_parking', z.x + 8, z.y + 9, region, { v: 1 });
            bays(z.x + 1, z.y + 10, 7, { up: true }); bays(z.x + 1, z.y + z.h - 4, 7, { up: false });
        },

        // ---- downtown
        plaza: (z) => {
            lay(z.x, z.y, z.w, z.h, G.PLAZA);
            for (let b = 2; b < z.h; b += 4) for (let a = 1; a < z.w - 1; a += 4) { set('tree_old_b', z.x + a, z.y + b, 16); set((a + b) % 8 < 4 ? 'bench' : 'planter', z.x + a, z.y + b + 2, 16); }
        },
        museum: (z) => {
            const mid = z.x + z.w / 2;
            lay(z.x, z.y, z.w, z.h, G.PLAZA);
            put('dt_museum', mid - 4, z.y + z.h - 4, region, { v: 0 });
            for (const a of [-6.5, 6.5]) { prop('statue', (mid + a) * TILE, (z.y + z.h - 3) * TILE, { region }); }
            for (const a of [1, z.w - 2]) for (let b = 2; b < z.h - 6; b += 4) set('tree_old', z.x + a, z.y + b);
            for (let a = 5; a < z.w - 4; a += 4) set('tree_old_b', z.x + a, z.y + 2);
            row('bench', z.x + 5, z.y + z.h - 2, 3, 4);
        },

        // ---- sunset beach
        deco: (z) => {
            if (z.w < 8 && z.h >= 14) plots(z, { use: 'front' }); else block(z, { shops: 0.35, green: 2 });
        },
        grand: (z) => {
            lay(z.x, z.y, z.w, z.h, G.PLAZA);
            put('beach_grand', z.x + 1, z.y + z.h - 1, region, { v: 0 });
            for (const a of [0, z.w - 1]) { set('palm_a', z.x + a, z.y + z.h - 1); set('palm_a', z.x + a, z.y + z.h - 6); }
        },
        aquarium: (z) => {
            const mid = z.x + z.w / 2;
            lay(z.x, z.y, z.w, z.h, G.PLAZA);
            put('beach_aquarium', mid - 4, z.y + z.h - 3, region, { v: 0 });
            lay(z.x + 1, z.y + 1, z.w - 2, 2, G.WATER); mine(z.x + 1, z.y + 1, z.w - 2, 2);
            for (const a of [0, z.w - 1]) for (const b of [5, 9, z.h - 1]) set('palm_b', z.x + a, z.y + b);
            row('planter', z.x + 3, z.y + z.h - 1, 3, 2.5);
        },
        sands: (z) => {
            // Boardwalk, then parasols in rows, then the sea
            lay(z.x, z.y, z.w, z.h, G.SAND);
            lay(z.x, z.y, 2, z.h, G.WOOD);
            for (let b = 2; b < z.h - 1; b += 4) {
                const n = b >> 2;
                if (n % 5 === 2) { put('beach_tower', z.x + 6, z.y + b + 2, region, { v: 0 }); set('surfboards', z.x + 4, z.y + b + 1); continue; }
                if (n % 5 === 4) { put('beach_hut_a', z.x + 3, z.y + b + 2, region, { v: n % 3 }); put('beach_hut_a', z.x + 6, z.y + b + 2, region, { v: (n + 1) % 3 }); put('beach_hut_a', z.x + 9, z.y + b + 2, region, { v: (n + 2) % 3 }); continue; }
                for (const a of [4, 9]) { set('parasol', z.x + a, z.y + b); set('deckchair', z.x + a - 1, z.y + b, 6, 16); set('deckchair', z.x + a + 1, z.y + b, 10, 16); }
            }
        },

        // ---- the dustbowl
        oilfield: (z) => {
            lay(z.x, z.y, z.w, z.h, G.SAND);
            put('desert_refinery', z.x + z.w - 9, z.y + 13, region, { v: 0 });
            put('desert_watertower', z.x + z.w - 13, z.y + 13, region, { v: 0 });
            for (const y of [3, 8, 13, 18]) for (const x of [2, 7, 12]) set('pumpjack', z.x + x, z.y + y, 16);
            for (let a = 15; a < z.w - 2; a += 3) set('pipes', z.x + a, z.y + 16);
            row('barrel', z.x + 16, z.y + 18, 5, 2);
        },
        mainstreet: (z) => {
            if (z.w >= 20) { street(z.x, z.w, z.y + z.h, ['desert_gas', 'desert_dino', 'desert_diner'], { ends: 0 }); return; }
            block(z, { shops: 1, green: 99 });
        },
        desert: (z) => {
            lay(z.x, z.y, z.w, z.h, G.SAND);
            // A few big rocks with room round them, cacti between
            const rocks = [];
            for (let i = 0; i < z.w * z.h / 18; i++) {
                const x = z.x + rng.range(2, z.w - 3), y = z.y + rng.range(2, z.h - 2);
                if (rocks.some(([a, b]) => Math.hypot(a - x, b - y) < 7) || !has(x + 2, y) || !has(x - 2, y)) continue;
                if (!free(Math.floor(x) - 1, Math.floor(y) - 1, 4, 3)) continue;
                rocks.push([x, y]);
                set('rock_b', x, y); set('rock_a', x + 2, y + 0.4); if (rng.chance(0.5)) set('rock_a', x - 1.8, y + 0.5);
            }
            wood(z.x, z.y, z.w, z.h, [['cactus_a', 3], ['joshua', 3], ['cactus_b', 5], ['skull', 0.4]], 4.6, 0.7);
        },
        airfield: (z) => {
            const strip = z.x + z.w - 7;
            lay(z.x, z.y, z.w, z.h, G.SAND);
            lay(strip, z.y, 6, z.h, G.ROAD);
            for (let b = 1; b < z.h - 1; b++) { if (b % 4 < 2) { paint(strip + 2, z.y + b, M.LINE_E); paint(strip + 3, z.y + b, M.LINE_W); } paint(strip, z.y + b, M.EDGE_W); paint(strip + 5, z.y + b, M.EDGE_E); }
            mine(strip, z.y, 6, z.h);
            put('desert_hangar', z.x + 1, z.y + 11, region, { v: 0 }); put('desert_hangar', z.x + 1, z.y + z.h - 1, region, { v: 1 });
            row('barrel', z.x + 2, z.y + 12, 3, 1);
        },
        drivein: (z) => {
            const mid = z.x + z.w / 2;
            lay(z.x, z.y, z.w, z.h, G.LOT);
            put('desert_drivein', mid - 5, z.y + 7, region, { v: 0 });
            for (const y of [9, 13]) bays(z.x + 3, z.y + y, 9, { cars: y === 9 ? 0.75 : 0.45 });
            for (const a of [1, z.w - 2]) for (let b = 2; b < z.h; b += 5) set('joshua', z.x + a, z.y + b);
        },

        // ---- the gardens
        formal: (z) => {
            lay(z.x, z.y, z.w, z.h, G.GRASS);
            // Beds edged with hedge on both sides of the house, the same on the left as on the right
            for (const x of [z.x + 1, z.x + z.w - 11]) for (const y of [5, 14]) {
                lay(x - 1, z.y + y - 1, 12, 9, G.PATH); lay(x, z.y + y, 10, 7, G.GRASS);
                fence(x, z.y + y, 10, 7, { gates: [4, 5] });
                for (const a of [2, 5, 8]) for (const b of [2, 4]) set((a + b) % 2 ? 'glowflower_a' : 'topiary_ball', x + a - 0.5, z.y + y + b);
            }
            for (let a = 2; a < z.w - 1; a += 4) set('tree_old', z.x + a, z.y + 2);
        },
        maze: (z) => {
            // Hedges all the way round and three walls in, with one opening in each
            const flip = z.x > CELLS * CT / 2, hedge = (a, b) => set('hedge_a', z.x + (flip ? z.w - 1 - a : a), z.y + b, 8, 14);
            lay(z.x, z.y, z.w, z.h, G.PATH);
            const ring = (lo, hi, gates) => {
                for (let a = lo; a <= hi; a++) { hedge(a, lo); if (!gates.includes(a)) hedge(a, hi); }
                for (let b = lo + 1; b < hi; b++) { hedge(lo, b); if (!gates.includes(-b)) hedge(hi, b); }
            };
            ring(1, 14, [7, 8]); ring(4, 11, [-6, -7]);
            hedge(2, 9); hedge(3, 9); hedge(9, 12); hedge(9, 13); hedge(12, 4); hedge(13, 4);
            for (const [a, b] of [[5, 6], [10, 6], [5, 10], [10, 10]]) set('glowflower_a', z.x + a, z.y + b);
            prop('statue', (z.x + z.w / 2) * TILE, (z.y + z.h / 2 + 1) * TILE, { region });
        },
        cottages: (z) => plots(z, { use: 'front' }),
        villas: (z) => {
            if (z.w < 8) { plots(z, { use: 'front' }); return; }
            plots(z, { gap: 3 });
            for (let y = z.y; y < z.y + z.h - 1; y++) for (const x of [z.x, z.x + z.w - 1]) set('hedge_a', x, y, 8, 14);
        },
        lakeside: (z) => {
            lay(z.x, z.y, z.w, z.h, G.GRASS);
            if (z.h < 12) {
                // Glasshouses in a row
                street(z.x, z.w, z.y + z.h - 1, ['garden_glass_a', 'garden_glass_b'], { gap: 1 });
                row(['glowflower_a', 'topiary_ball', 'glowflower_b'], z.x + 0.5, z.y + z.h - 1, Math.floor(z.w / 2), 2);
                return;
            }
            const left = z.x < CELLS * CT / 2;
            put(left ? 'garden_teahouse' : 'garden_pavilion', left ? z.x + 1 : z.x + z.w - 5, z.y + 9, region, { v: 0 });
            wood(z.x, z.y, z.w, z.h, [['tree_old', 3], ['tree_old_b', 2], ['bush', 1], ['glowflower_a', 1]], 3.4, 0.85);
        },

        // ---- water
        water: (z) => {
            const cx = z.x + z.w / 2, cy = z.y + z.h / 2;
            if (region === 'neon') {
                // The casino's own lake, with fountains that dance for nobody
                for (const [a, b] of [[0, 0], [-4.5, -3], [4.5, -3], [-4.5, 4], [4.5, 4]]) prop('fountain', (cx + a) * TILE, (cy + b) * TILE + 12, { region });
            } else if (region === 'docks') {
                const boat = (kind, x, y, a) => parked.push({ kind, x: Math.round((z.x + x) * TILE), y: Math.round((z.y + y) * TILE), a, p1: rng.pick(PAINT), p2: [0.8, 0.78, 0.7] });
                const n = basins++;
                if (n === 0) { boat('ferry', 11, 5, EAST); boat('tugboat', 24, 2.4, EAST); set('buoy', 25, 9); }
                if (n === 1) { boat('tugboat', 8, 2.4, EAST); boat('tugboat', 15, 9.4, WEST); set('rowboat', 2, 8); set('rowboat', 2, 5); }
                if (n === 2) { set('rowboat', 24, 3); set('rowboat', 27, 5); set('buoy', 7, 9); set('buoy', 23, 9); }
            } else if (region === 'beach') {
                for (let b = 6; b < z.h - 3; b += 13) { set('buoy', z.x + z.w - 4, z.y + b); if (z.w > 10) set('rowboat', z.x + 5, z.y + b + 6); }
            } else if (region === 'garden' && z.w >= 20) {
                set('rowboat', cx - 4, cy); set('rowboat', cx + 5, cy + 3);
            } else if (region === 'old' && z.w >= 16) set('rowboat', cx, cy);
        },
    };
    Z.park = (z) => {
        const st = KIND[region], mid = [z.x + z.w / 2, z.y + z.h / 2];
        lay(z.x, z.y, z.w, z.h, G.GRASS);
        cross(z);
        if (region === 'old') {
            oval(mid[0] - 5, mid[1] - 5, 10, 10, G.PATH);
            oval(mid[0] - 4, mid[1] - 4, 8, 8, G.WATER); mine(mid[0] - 4, mid[1] - 4, 8, 8);
            set('rowboat', mid[0] - 1, mid[1]);
        } else {
            oval(mid[0] - 4, mid[1] - 4, 8, 8, G.PLAZA);
            prop('fountain', mid[0] * TILE, mid[1] * TILE + 14, { region }); mine(mid[0] - 2, mid[1] - 1, 4, 2);
        }
        for (const a of [-3, 2]) { set('bench', mid[0] + a, z.y + 3); set('bench', mid[0] + a, z.y + z.h - 3); }
        avenue(st.tree, z.x, z.y, z.w, z.h, region === 'old' ? 4 : 3);
    };

    // The ground of a place in the story: its house, the parking bay, a lamp on either side of it, neighbours if there is room
    const place = (z, l, bay, lamp) => {
        const spec = BUILDINGS[l.building], base = z.y + z.h - CT, bx = bay.x * CT, st = KIND[region];
        const grand = l.w >= 5;
        lay(z.x, z.y, z.w, z.h, grand ? st.green : ground[T(z.x, z.y)]);
        lay(z.x, base, z.w, CT, region === 'desert' ? G.LOT : G.PLAZA);
        lay(bx, base, CT, CT, G.PARKING);
        mine(bx, base, CT, CT);
        for (const x of [bx - 1, bx + CT]) set(lamp, x, base + 3, 8, 4);
        const x0 = Math.max(z.x, Math.min(z.x + z.w - spec.w, Math.round(bx + 2 - spec.w / 2)));
        const b = put(l.building, x0, base, region, { place: l.place });
        const left = [z.x, x0 - z.x], right = [x0 + spec.w, z.x + z.w - x0 - spec.w], behind = z.h - CT - rows(l.building);
        if (region === 'desert' && grand) {
            for (const x of [z.x, z.x + z.w - 2]) { set('rock_a', x, base + 1); set('cactus_b', x + 1, base + 3); }
        } else if (grand) {
            for (const [x, w] of [left, right]) if (w >= 2) for (let y = z.y + 3; y < base; y += 3) set((y - z.y) % 2 ? st.tree : st.small, x + w / 2 - 0.5, y);
            for (const x of [z.x + 1, z.x + z.w - 2]) { set(st.small, x, base + 1); set(st.bush, x, base + 3); }
        } else {
            for (const [x, w] of [left, right]) if (w >= Math.min(...ROW[region].front.map(wide))) line(x, w, base, 'front', { room: (z.h - CT) * TILE + LEAN });
                else for (let b = 0; b < 3 && w; b++) set(b === 2 ? st.bush : 'bin', x + (w - 1) / 2, base - 1 - b * 2);
            for (const x of [z.x, z.x + z.w - 1]) { set(st.bush, x, base + 1); set(st.bush, x, base + 3); }
            if (behind >= 5) { const ids = choose(z.x, z.y, z.w, 'back', { room: behind * TILE + LEAN + 40, shops: 0 }); if (ids.length) street(z.x, z.w, lowest(z.y, ids), ids, { lawn: verge }); }
            else if (behind >= 2) for (let a = 1; a < z.w - 1; a += 3) set(a % 2 ? st.small : st.bush, z.x + a, z.y + behind - 1);
        }
        return b;
    };

    return {
        // A car left at the kerb, facing the way the street runs
        car(where, x, y) { region = where; car(x, y, NORTH); },
        place(lot, bay, lamp) {
            region = lot.region;
            own = new Set(lot.cells);
            return place({ x: lot.x * CT, y: lot.y * CT, w: lot.w * CT, h: lot.h * CT }, lot, bay, lamp);
        },
        // The rim of the map: whatever grows there, thick enough that nobody asks what is behind it
        rim(cells, where) {
            region = where;
            own = new Set(cells.map(([x, y]) => y * CELLS + x));
            const st = KIND[region];
            for (const [x, y] of cells) {
                lay(x * CT, y * CT, CT, CT, region === 'desert' ? G.SAND : st.green);
                wood(x * CT, y * CT, CT, CT, [[st.tree, 4], [st.small, 3], [st.bush, 1]], 2, 0.9);
            }
        },
        build(lot) {
            region = lot.region;
            own = new Set(lot.cells);
            const z = { x: lot.x * CT, y: lot.y * CT, w: lot.w * CT, h: lot.h * CT, top: lot.y === 23 };
            const make = Z[lot.zone];
            if (!make) throw new Error(`no zone called ${lot.zone}`);
            if (OPEN.has(lot.zone) || lot.cells.length === lot.w * lot.h) { make(z); return; }
            // Houses need straight sides: an L is built as two rectangles, the biggest first
            const left = new Set(lot.cells);
            while (left.size) {
                let best = null;
                for (const i of left) {
                    const x = i % CELLS, y = Math.floor(i / CELLS);
                    let w = Infinity;
                    for (let h = 1; left.has((y + h - 1) * CELLS + x); h++) {
                        let n = 0;
                        while (n < w && left.has((y + h - 1) * CELLS + x + n)) n++;
                        w = n;
                        if (!best || w * h > best.w * best.h) best = { x, y, w, h };
                    }
                }
                own = new Set();
                for (let y = best.y; y < best.y + best.h; y++) for (let x = best.x; x < best.x + best.w; x++) { own.add(y * CELLS + x); left.delete(y * CELLS + x); }
                make({ x: best.x * CT, y: best.y * CT, w: best.w * CT, h: best.h * CT });
            }
        },
    };
}

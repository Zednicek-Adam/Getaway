// What stands on each piece of town. districts.js says where a zone is; here is how it is laid out.
// Everything is measured in tiles (16 px) and set out in rows, pairs and grids, so that a block looks built for a reason.
import { TILE, CELL_TILES as CT, CELLS } from '../constants.js';
import { G, M } from '../world/types.js';
import BUILDINGS from '../../content/buildings.json' with { type: 'json' };

const LEAN = 16;                                    // how far a roof may lean over the pavement behind it, in pixels
export const tall = (id) => BUILDINGS[id].d * TILE + BUILDINGS[id].h;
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
    old: { house: ['old_house_a', 'old_house_b', 'old_house_c', 'old_house_d'], flats: ['old_flats_a', 'old_flats_b'], shop: ['old_shop_b', 'old_shop_c'], church: 'old_chapel', fence: 'wall', tree: 'tree_old', small: 'tree_old_b', bush: 'bush', green: G.GRASS },
    docks: { house: ['docks_office'], shop: ['docks_bar', 'docks_fish'], fence: 'chain', tree: 'tree_bare', small: 'tree_bare', bush: 'crate', green: G.LOT },
    frost: { house: ['frost_chalet_a', 'frost_chalet_b', 'frost_chalet_c', 'frost_chalet_d'], shop: ['frost_shop_a', 'frost_shop_b'], church: 'frost_church', fence: 'picket', tree: 'pine_a', small: 'pine_b', bush: 'snowpile', green: G.LOT },
    foundry: { flats: ['foundry_flats'], fence: 'chain', tree: 'tree_bare', small: 'tree_bare', bush: 'barrel', green: G.LOT },
    neon: { fence: 'fence', tree: 'palm_a', small: 'palm_b', bush: 'planter', green: G.GRASS },
    beach: { house: ['beach_deco_a', 'beach_deco_b', 'beach_deco_c'], fence: 'picket', tree: 'palm_a', small: 'palm_b', bush: 'bush', green: G.GRASS },
    desert: { fence: 'fence', tree: 'joshua', small: 'cactus_a', bush: 'cactus_b', green: G.SAND },
    garden: { fence: 'hedge', tree: 'tree_old', small: 'topiary_ball', bush: 'bush', green: G.GRASS },
    downtown: { fence: 'fence', tree: 'tree_old', small: 'tree_old_b', bush: 'planter', green: G.GRASS },
};

// Open ground can have any shape
const OPEN = new Set(['forest', 'desert', 'formal', 'lakeside', 'water', 'lake', 'plaza', 'observatory']);

// Who lives next door to a place in the story
const NEXT = {
    old: ['old_house_a', 'old_house_c', 'old_house_b', 'old_shop_c'], docks: ['docks_office', 'docks_fish', 'docks_container_b', 'docks_container_a'], frost: ['frost_chalet_c', 'frost_shop_a', 'frost_chalet_a'],
    foundry: ['foundry_shed_b', 'foundry_office', 'foundry_shed_a'], neon: ['neon_noodles', 'neon_karaoke', 'neon_club', 'neon_diner'], beach: ['beach_surf', 'beach_icecream', 'beach_deco_c', 'beach_hut_b'],
    desert: ['desert_trailer_a', 'desert_trailer_b', 'desert_diner'], garden: ['garden_shed', 'garden_cottage', 'garden_gatehouse'], downtown: ['dt_shop_a', 'dt_shop_b', 'dt_office_b'],
};

// Rows of the strip, for pieces one, two and three cells wide
const CLUBS = [
    [['neon_noodles'], ['neon_karaoke']],
    [['neon_club'], ['neon_karaoke', 'neon_noodles'], ['neon_flats'], ['neon_diner'], ['neon_arcade']],
    [['neon_club', 'neon_diner'], ['neon_flats', 'neon_arcade'], ['neon_karaoke', 'neon_noodles', 'neon_karaoke'], ['neon_diner', 'neon_flats'], ['neon_arcade', 'neon_club'], ['neon_noodles', 'neon_flats']],
];
// The old town's shops, with somebody living between them
const SHOPS = {
    8: [['old_house_a', 'old_shop_b'], ['old_shop_c', 'old_house_b']],
    12: [['old_shop_c', 'old_house_a', 'old_shop_b']],
    16: [['old_shop_b', 'old_house_a', 'old_house_a', 'old_shop_b']],
};
// Downtown is all glass: whole blocks of it, and single towers beside an alley
const OFFICES = [['dt_tower_c', 'dt_office_c', 'dt_office_b'], ['dt_office_a', 'dt_office_c', 'dt_office_a'], ['dt_office_b', 'dt_tower_c', 'dt_office_c'], ['dt_office_c', 'dt_office_b', 'dt_tower_c']];
const TOWERS = ['dt_tower_a', 'dt_tower_d', 'dt_tower_b', 'dt_tower_a'];

export function createZones(k) {
    const { rng, put, prop, mine, free, ground, mark, parked, T } = k;
    let region = 'old', own = new Set(), v0 = 0, offices = 0, basins = 0, clubs = 0, shops = 0;
    const recent = [];                              // the last few buildings, so that neighbours differ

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

    // Buildings that fill a length of street, the same from the left as from the right if it can be done
    const pack = (w, types, room, gap = 0) => {
        const fit = types.filter((id) => tall(id) <= room && wide(id) <= w);
        if (!fit.length) return [];
        const len = (l) => l.reduce((a, id) => a + wide(id), 0) + Math.max(0, l.length - 1) * gap;
        let best = [], score = -Infinity;
        for (let n = 0; n < 70; n++) {
            let l = [];
            const half = [];
            while (rng.chance(0.8)) { half.push(rng.pick(fit)); if (len([...half, ...half]) > w) { half.pop(); break; } }
            l = [...half, ...half.slice().reverse()];
            const mid = fit.filter((id) => len([...l, id]) <= w);
            if (mid.length && (rng.chance(0.6) || !l.length)) l.splice(half.length, 0, rng.pick(mid));
            if (n > 45) { l = []; for (let i = 0; i < 12; i++) { const more = fit.filter((id) => len([...l, id]) <= w); if (!more.length) break; l.push(rng.pick(more)); } }
            const kinds = new Set(l).size, even = l.length > 2 && l.every((id, i) => id === l[l.length - 1 - i]);
            const s = -(w - len(l)) * 3 + (even ? 2 : 0) - Math.abs(kinds - Math.min(2, fit.length)) * 0.9 - l.filter((id) => recent.includes(id)).length / Math.max(1, l.length) * 2.5 + rng.next();
            if (s > score) { score = s; best = l; }
        }
        return best;
    };
    // Set a row of buildings on one line. Returns how many tiles deep it is, roofs and all, and where each one stands
    // types: what to choose from, or with `as` exactly what stands there
    const street = (x, w, base, types, { gap = 0, room = Infinity, lawn = null, as = false } = {}) => {
        const ids = as ? types : pack(w, types, room, gap);
        const spare = w - ids.reduce((a, id) => a + wide(id), 0);
        const n = ids.length;
        // What is left over goes between the houses first, then to the ends
        const between = n > 1 ? Math.floor(spare / (gap ? n : n - 1)) : 0;
        let at = x + (gap || n < 2 ? Math.floor((spare - between * (n - 1)) / 2) : 0), extra = gap || n < 2 ? 0 : spare - between * (n - 1);
        const out = [];
        v0++;
        recent.push(...new Set(ids)); recent.splice(0, recent.length - 5);
        ids.forEach((id, i) => {
            put(id, at, base, region, { v: (v0 + i) % 3 });
            out.push({ id, x: at, w: wide(id) });
            const g = between + (extra-- > 0 ? 1 : 0);
            if (lawn && i < n - 1 && g) lawn(at + wide(id), g, base);
            at += wide(id) + g;
        });
        return { deep: ids.length ? Math.max(...ids.map(rows)) : 0, houses: out, from: out[0]?.x ?? x, to: at };
    };

    // ---- pieces that several districts share
    const gardens = (z, houses, y, h) => {
        // One strip of garden behind every house, with a fence between neighbours
        const st = KIND[region];
        if (h < 1) return;
        lay(z.x, y, z.w, h + 3, st.green);
        for (let x = z.x; x < z.x + z.w; x++) set(`${st.fence}_h`, x, y, 8, 12);
        houses.forEach((o, i) => {
            if (i) for (let b = y + 1; b < y + h; b++) set(`${st.fence}_v`, o.x, b, 0, 14);
            const cx = o.x + o.w / 2 - 0.5, my = y + Math.max(1, Math.floor(h / 2));
            const what = h < 2 ? -1 : (i + v0) % 4;
            if (what === 0 && h >= 3) { set(st.tree, cx, my); set(st.bush, o.x + 0.6, y + h - 1); }
            else if (what === 1 && h >= 3 && region !== 'frost') { set('laundry', cx, my + 1); }
            else if (what === 2) { set(st.small, o.x + 0.6, my); set(st.bush, o.x + o.w - 1.4, my); }
            else if (what > 0) { set(st.bush, cx, my); if (h >= 4) set(region === 'frost' ? 'logs' : 'bench', cx, y + h - 1); }
        });
    };
    const terrace = (z, types = KIND[region].house, { gap = 0, two = 0.5 } = {}) => {
        const front = street(z.x, z.w, z.y + z.h, types, { room: z.h * TILE + LEAN, gap });
        const left = z.h - front.deep;
        const back = types.filter((id) => rows(id) <= left - (two < 1 ? 2 : 0) + 1);
        if (back.length && (left >= 8 || rng.chance(two))) {
            // A second row along the top, and what is between them is everybody's yard
            const deep = Math.max(...back.map(rows)), base = z.y + Math.min(left, deep);
            street(z.x, z.w, base, back, { room: (base - z.y) * TILE + LEAN, gap });
            if (left - deep >= 2) gardens({ ...z, y: base }, front.houses, base, left - deep);
        } else gardens(z, front.houses, z.y, left);
        return front;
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

    const Z = {
        terrace: (z) => terrace(z),
        flats: (z) => {
            const st = KIND[region], front = street(z.x, z.w, z.y + z.h, st.flats, { room: z.h * TILE + LEAN, gap: z.w % 6 ? 1 : 0, lawn: (x, g, base) => { set(st.tree, x + (g - 1) / 2, base - 1); } });
            const h = z.h - front.deep;
            lay(z.x, z.y, z.w, h + 2, st.green);
            if (h < 2) return;
            fence(z.x, z.y, z.w, h, { sides: 'n' });
            for (let a = 2; a < z.w - 1; a += 5) set(a % 2 ? st.tree : 'laundry', z.x + a, z.y + 2 + (a % 2 ? 0 : 1));
        },
        shops: (z) => {
            const st = KIND[region], rowOf = region === 'old' && SHOPS[z.w];
            const front = street(z.x, z.w, z.y + z.h, rowOf ? rowOf[shops++ % rowOf.length] : st.shop, { room: z.h * TILE + LEAN, as: !!rowOf });
            const left = z.h - front.deep;
            if (left >= 6 && st.house) terrace({ ...z, h: left }, st.house);
            else if (left >= 1) for (let a = 1; a < z.w - 1; a += 3) set(['crate', 'bin', 'pallets'][a % 3], z.x + a, z.y + left - 1);
        },
        church, park: null,
        market: (z) => {
            const { x, y, w, h } = z, mid = x + w / 2;
            lay(x, y, w, h, G.PLAZA);
            put('old_market', mid - 4, y + 8, region, { v: 0 });
            put('old_belltower', x + 1, y + 11, region, { v: 0 });
            put('old_shop_b', x + w - 6, y + 6, region, { v: 1 });
            prop('fountain', mid * TILE, (y + 12) * TILE + 4, { region }); mine(mid - 2, y + 10, 4, 3);
            // Stalls in two rows either side of the fountain, and tables under the lights
            for (const a of [1, 4, w - 6, w - 3]) { set('parasol', x + a, y + h - 2); set('crate', x + a + 1, y + h - 2, 6); }
            set('string_lights', x + w - 4, y + 8); row('cafe_table', x + w - 6, y + 9, 3, 2);
            set('tree_old_b', x + 6, y + h - 1); set('tree_old_b', x + w - 8, y + h - 1);
            set('bench', mid - 5, y + 11); set('bench', mid + 4, y + 11);
        },

        // ---- docks
        warehouses: (z) => {
            const types = z.w >= 6 ? ['docks_warehouse_a', 'docks_warehouse_b', 'docks_warehouse_c'] : ['docks_container_c'];
            let base = z.y + z.h;
            while (base - z.y >= 6) {
                const r = street(z.x, z.w, base, types, { room: (base - z.y) * TILE + LEAN });
                if (!r.deep) break;
                base -= r.deep + 1;
            }
            const left = base - z.y + 1;
            if (left >= 2) for (let a = 1; a < z.w - 1; a += 4) { set('pallets', z.x + a, z.y + left - 1); if (left > 2) set('crate', z.x + a, z.y + left - 2); }
        },
        containers: (z) => {
            // Stacks in straight lanes, as the crane left them. The crane stands in the widest one
            const crane = z.w >= 20, cols = crane ? [0, 4, 12, 16] : z.w >= 8 ? [0, 4] : [0];
            for (let base = z.y + z.h; base - z.y >= 4; base -= 4) cols.forEach((c, i) => {
                if (rng.chance(0.12)) return;
                put(rng.chance(0.42) && base - z.y >= 5 ? 'docks_container_b' : 'docks_container_a', z.x + c, base, region, { v: (i + base) % 3 });
            });
            if (crane) { prop('crane', (z.x + 10) * TILE, (z.y + z.h - 2) * TILE, { region }); mine(z.x + 8, z.y, 4, z.h); }
        },
        fish: (z) => {
            const r = street(z.x, z.w, z.y + z.h, ['docks_fish', 'docks_office'], { room: z.h * TILE + LEAN });
            const left = z.h - r.deep;
            if (left >= 6) street(z.x, z.w, z.y + left - 1, ['docks_fish', 'docks_container_a', 'docks_office'], { room: (left - 1) * TILE + LEAN });
            else for (let a = 1; a < z.w - 1; a += 4) { set('nets', z.x + a, z.y + left - 1); set('barrel', z.x + a + 2, z.y + left - 1); }
        },
        bars: (z) => {
            const r = street(z.x, z.w, z.y + z.h, ['docks_bar'], { room: z.h * TILE + LEAN });
            for (let a = 1; a < z.w; a += 2) set('barrel', z.x + a, z.y + z.h - r.deep - 1);
        },
        offices: (z) => Z[`offices_${region}`](z),
        offices_docks: (z) => {
            const r = street(z.x, z.w, z.y + z.h, ['docks_office'], { room: z.h * TILE + LEAN });
            for (let a = 1; a < z.w; a += 4) set(a % 8 === 1 ? 'tree_bare' : 'bench', z.x + a, z.y + z.h - r.deep - 1);
        },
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
        chalets: (z) => {
            // Each on its own ground, a pine in every gap
            let base = z.y + z.h;
            while (base - z.y >= 5) {
                const line = base, r = street(z.x, z.w, base, KIND.frost.house, { room: (base - z.y) * TILE + LEAN, gap: 1, lawn: (x, g) => { set('pine_b', x + (g - 1) / 2, line - 2); } });
                if (!r.deep) break;
                base -= r.deep + 1;
                if (base - z.y >= 1) for (let a = 0; a < z.w; a += 3) set(a % 2 ? 'pine_b' : 'snowpile', z.x + a + 0.5, base);
            }
            if (base - z.y >= 2) wood(z.x, z.y, z.w, base - z.y, [['pine_a', 3], ['pine_b', 2]], 2.4);
        },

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
            const r = street(x, w, y + h, ['foundry_mill_a', 'foundry_mill_b'], { room: h * TILE + LEAN });
            const left = h - r.deep;
            if (left >= 5) street(x, w, y + left, ['foundry_shed_b', 'foundry_tanks'], { room: left * TILE + LEAN });
            else for (let a = 1; a < w - 1; a += 3) set(a % 2 ? 'coil' : 'barrel', x + a, y + left - 1);
        },
        yard: (z) => {
            fence(z.x, z.y, z.w, z.h, { gates: [1, 2, 3, 4], sides: 'nes' });
            const things = ['pipes', 'coil', 'pallets', 'barrel'];
            for (let b = 2, i = 0; b < z.h - 1; b += 3, i++) for (let a = 2; a < z.w - 2; a += 3) set(things[i % 4], z.x + a, z.y + b);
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
        workshops: (z) => {
            const a = street(z.x, z.w, z.y + z.h, z.x % 8 ? ['foundry_shed_a'] : ['foundry_shed_b'], { room: 7 * TILE }), left = z.h - a.deep;
            if (left >= 5) street(z.x, z.w, z.y + 5, ['foundry_shed_b'], { room: 6 * TILE });
            for (let b = z.y + z.h - 2; b > z.y + z.h - 6; b -= 2) set(b % 4 ? 'coil' : 'pallets', z.x + z.w - 1, b);
        },
        canteens: (z) => {
            const a = street(z.x, z.w, z.y + z.h, z.x % 8 ? ['foundry_office', 'foundry_office'] : ['foundry_canteen'], { as: true }), left = z.h - a.deep;
            if (left >= 5) street(z.x, z.w, z.y + left - 1, z.x % 8 ? ['foundry_shed_b'] : ['foundry_tanks'], { room: 8 * TILE });
        },

        // ---- the neon strip
        hotels: (z) => { street(z.x, z.w, z.y + z.h, ['neon_hotel_a', 'neon_hotel_b'], { room: z.h * TILE + LEAN }); },
        clubs: (z) => {
            // No two blocks of the strip alike: whole rows are chosen, not single houses
            const list = z.w >= 12 ? CLUBS[2] : z.w >= 8 ? CLUBS[1] : CLUBS[0];
            let base = z.y + z.h;
            for (let k = 0; k < 8 && base - z.y >= 4; k++) {
                const now = list[clubs++ % list.length];
                if (Math.max(...now.map(tall)) > (base - z.y) * TILE + LEAN) continue;
                const line = base, r = street(z.x, z.w, base, now, { as: true, lawn: (x, g) => { set(clubs % 2 ? 'palm_b' : 'planter', x + (g - 1) / 2, line - 1); } });
                base -= r.deep + 1;
            }
            if (base - z.y >= 1) for (let a = 1; a < z.w - 1; a += 3) set(a % 2 ? 'bin' : 'crate', z.x + a, z.y);
        },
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
        offices_downtown: (z) => {
            const i = offices++, lot = z.w >= 20 ? OFFICES[i % OFFICES.length] : [TOWERS[i % TOWERS.length]];
            lay(z.x, z.y, z.w, z.h, G.PLAZA);
            const r = street(z.x, z.w, z.y + z.h, lot, { as: true }), left = z.h - r.deep;
            if (z.w < 20) return;
            for (let a = 1; a < z.w && left >= 2; a += 4) set('tree_old_b', z.x + a, z.y + 1, 16);
        },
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
            const list = z.w >= 6 ? KIND.beach.house : ['beach_deco_c'];
            const r = street(z.x, z.w, z.y + z.h, list, { room: z.h * TILE + LEAN }), left = z.h - r.deep;
            if (left >= 7) { const b = street(z.x, z.w, z.y + left - (left >= 9 ? 2 : 0), ['beach_surf', 'beach_icecream', 'beach_deco_c'], { room: (left - (left >= 9 ? 2 : 0)) * TILE + LEAN }); if (left >= 9) row('palm_b', z.x + 1, z.y + left - 1, Math.floor(z.w / 4), 4); if (left - b.deep >= 3) set('palm_a', z.x + 1, z.y + 1); return; }
            lay(z.x, z.y, z.w, left, G.GRASS);
            if (left >= 4 && z.w >= 10) { pool(z.x + 4, z.y + 1, 4, 2); set('palm_a', z.x + 1, z.y + 3); set('palm_a', z.x + z.w - 2, z.y + 3); }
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
            const r = street(z.x, z.w, z.y + z.h, z.w >= 20 ? ['desert_barn', 'desert_trailer_a', 'desert_dino', 'desert_barn'] : z.w >= 12 ? ['desert_gas', 'desert_diner'] : ['desert_saloon'], { as: true });
            const left = z.h - r.deep;
            if (left >= 4) street(z.x, z.w, z.y + left - 1, ['desert_trailer_a', 'desert_trailer_b'], { room: left * TILE + LEAN, gap: 1 });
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
        cottages: (z) => {
            const r = street(z.x, z.w, z.y + z.h, ['garden_cottage', 'garden_cottage'], { as: true, lawn: (x, g, base) => { set('bench', x + (g - 1) / 2, base - 1); set('bush', x + (g - 1) / 2, base - 3); } });
            gardens(z, r.houses, z.y, z.h - r.deep);
        },
        villas: (z) => {
            if (z.w < 8) {
                let base = z.y + z.h;
                while (base - z.y >= 5) { const r = street(z.x, z.w, base, base === z.y + z.h ? ['garden_cottage'] : ['garden_shed', 'garden_gatehouse'], { room: (base - z.y) * TILE + LEAN }); if (!r.deep) break; base -= r.deep + 1; if (base - z.y > 0) row('bush', z.x + 0.5, base, 2, 2); }
                return;
            }
            // One big house behind a hedge, with a car on the drive
            const id = z.h >= 10 ? 'garden_villa_a' : 'garden_glass_a', x = z.x + 1, base = z.y + z.h - 2;
            lay(z.x, z.y, z.w, z.h, G.GRASS);
            lay(x + wide(id), z.y + z.h - 6, 3, 6, G.PARKING); lay(x + 2, base, 2, 2, G.PATH);
            put(id, x, base, region, { v: v0++ % 3 });
            car(x + wide(id) + 1.5, z.y + z.h - 3, SOUTH);
            mine(x + wide(id), z.y + z.h - 6, 3, 6); mine(x + 2, base, 2, 2);
            fence(z.x, z.y, z.w, z.h);
            set('topiary_ball', x + 1, base); set('topiary_ball', x + 4, base); set('tree_old', z.x + z.w - 3, z.y + 3);
        },
        lakeside: (z) => {
            lay(z.x, z.y, z.w, z.h, G.GRASS);
            if (z.h < 12) {
                // Glasshouses in a row
                const r = street(z.x, z.w, z.y + z.h, ['garden_glass_b'], { room: z.h * TILE + LEAN, gap: 1 });
                row('glowflower_a', z.x + 0.5, z.y + z.h - 1, 1, 1);
                return r;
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
            for (const [x, w] of [left, right]) if (w >= 3) street(x, w, base, NEXT[region], { room: (z.h - CT) * TILE + LEAN });
            for (const x of [z.x, z.x + z.w - 1]) { set(st.bush, x, base + 1); set(st.bush, x, base + 3); }
            if (behind >= 5) street(z.x, z.w, z.y + behind, NEXT[region], { room: behind * TILE + LEAN });
            else if (behind >= 2) for (let a = 1; a < z.w - 1; a += 3) set(a % 2 ? st.small : st.bush, z.x + a, z.y + behind - 1);
        }
        return b;
    };

    return {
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

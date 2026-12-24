// The streets, alive: you, the police, what lies on the road, the train. 60 ticks a second, no pictures.
import { CELLS, CELL, STEP, DX, DY, N, E, S, W, opposite, cellIndex, centre } from '../constants.js';
import { makeRng } from '../rng.js';
import { C, RAIL_ROW, districtOf } from './plan.js';
import { createCar, drive, place, uturn, keep, LATE } from './car.js';
import { createSteering, pickTurn } from './turns.js';
import { distances, route } from './paths.js';

export const RULES = {
    speed: 3.45,            // cells a second
    boost: 1.5,             // times that with nitro
    burn: 0.42, refill: 0.05,   // nitro bar per second
    clean: 0.13,            // nitro for a turn called at the last moment
    cleanWindow: 0.17,      // seconds before the junction that count as the last moment
    coin: 5,
    safe: 1.6,              // seconds you can't be hit again
    bars: 9,                // seconds the ram bars last
    sight: 8,               // cells the police see down a street
    cool: 5,                // seconds out of sight to lose a star
};
// Who comes at how many stars, and how fast they are next to you
export const RESPONSE = [
    { units: ['patrol', 'patrol'], speed: 0.62 },
    { units: ['patrol', 'patrol'], speed: 0.84 },
    { units: ['patrol', 'patrol', 'patrol'], speed: 0.9 },
    { units: ['patrol', 'patrol', 'pursuit', 'pursuit'], speed: 0.95 },
    { units: ['patrol', 'pursuit', 'pursuit', 'pursuit', 'riot'], speed: 0.98, blocks: true },
    { units: ['pursuit', 'pursuit', 'pursuit', 'pursuit', 'riot', 'riot'], speed: 1.0, blocks: true, heli: true },
];
// Like the ghosts: each car hunts in its own way, so together they cut you off
const ROLES = ['chase', 'ahead', 'flank', 'chase', 'ahead', 'flank'];

const ROUND = 26;         // cells from you that are kept full of coins and things
const near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r && Math.hypot(a.x - b.x, a.y - b.y) < r;

export function createCitySim(city, { seed = 1, closed = [], start = { x: 21, y: 50, dir: N }, car = 'wren', perks = {}, calm = false } = {}) {
    const { plan } = city, { cells, links } = plan;
    const rng = makeRng(seed);
    const shut = new Uint8Array(CELLS * CELLS);             // cells behind a barrier
    const steering = createSteering();
    const maxHearts = 3 + (perks.hearts || 0);

    const sim = {
        city, time: 0, events: [], steering, closed: new Set(closed),
        player: createCar({ kind: car, ...start, want: 0 }),
        hearts: maxHearts, maxHearts, safe: 0, bars: 0, nitro: 1, boosting: false,
        bombs: perks.bombs ?? 1, maxBombs: 3 + (perks.bombs || 0), cash: 0, chain: 0, chainAt: -9,
        stars: 0, hidden: 0, seen: false, last: null, cooled: 0, limit: 5, floor: 0,
        cops: [], vans: [], items: [], coins: [], laid: [], blocks: [], heli: null,
        train: null, parked: null, goal: null, trail: [], power: new Float32Array(81).fill(1),
        gates: new Uint8Array(city.gates.length), stopped: true, calm, busted: false, quiet: false,
        crossings: [],
    };
    const emit = (type, data = {}) => sim.events.push({ type, ...data });
    const at = (x, y) => (x < 0 || y < 0 || x >= CELLS || y >= CELLS ? C.LOT : cells[cellIndex(x, y)]);

    // ---------------------------------------------------------------- where one may drive
    function setClosed(list) {
        sim.closed = new Set(list);
        city.gates.forEach((g) => {
            const closedNow = sim.closed.has(g.region);
            sim.gates[g.i] = closedNow ? 0 : 1;
            shut[g.cell] = closedNow ? 1 : 0;
        });
        openCells = null;
    }
    const barrier = (i) => { const y = (i / CELLS) | 0; return y === RAIL_ROW && sim.train?.down && sim.train.near(i % CELLS); };
    const playerOpen = (i) => !shut[i];
    const copOpen = (i) => !shut[i] && cells[i] !== C.ALLEY && cells[i] !== C.TUNNEL && cells[i] !== C.BAY && !barrier(i);
    const can = (car2, d, open) => (links[cellIndex(car2.cx, car2.cy)] >> d) & 1 && open(cellIndex(car2.cx + DX[d], car2.cy + DY[d]));

    let openCells = null;
    // Plain street cells you can reach right now, for putting things on
    function streets() {
        if (!openCells) {
            const p = sim.player, far = distances(links, p.cx, p.cy, playerOpen);
            openCells = [];
            for (let i = 0; i < far.length; i++) if (far[i] < 65535 && (cells[i] === C.ROAD || cells[i] === C.AVENUE || cells[i] === C.ALLEY)) openCells.push(i);
        }
        return openCells;
    }

    // ---------------------------------------------------------------- things on the road
    const busy = (x, y) => sim.items.some((o) => o.cx === x && o.cy === y) || sim.coins.some((o) => o.cx === x && o.cy === y);
    const gap = (x, y, x2, y2) => Math.abs(x - x2) + Math.abs(y - y2);

    function addItem(kind, x, y, extra = {}) {
        const it = { id: `i${sim.items.length}_${sim.time.toFixed(2)}`, kind, cx: x, cy: y, x: centre(x), y: centre(y), born: sim.time, ...extra };
        sim.items.push(it);
        return it;
    }
    // A line of coins that runs along the streets, round a corner or two
    function addTrail(x, y) {
        let d = [0, 1, 2, 3].filter((k) => links[cellIndex(x, y)] >> k & 1)[0];
        if (d === undefined) return;
        const n = rng.int(4, 8);
        const run = `t${sim.time.toFixed(2)}_${x}_${y}`;
        for (let k = 0; k < n; k++) {
            if (busy(x, y)) return;
            sim.coins.push({ cx: x, cy: y, x: centre(x), y: centre(y), run });
            const ways = [0, 1, 2, 3].filter((q) => q !== opposite(d) && links[cellIndex(x, y)] >> q & 1 && !shut[cellIndex(x + DX[q], y + DY[q])] && ![C.BAY, C.TUNNEL, C.CROSSING].includes(at(x + DX[q], y + DY[q])));
            if (!ways.length) return;
            const nd = ways.includes(d) && rng.chance(0.78) ? d : rng.pick(ways);
            // Two to a cell, so they chime like a run on a piano
            sim.coins.push({ cx: x, cy: y, half: nd, x: centre(x) + DX[nd] * CELL / 2, y: centre(y) + DY[nd] * CELL / 2, run });
            d = nd; x += DX[d]; y += DY[d];
        }
    }
    function restock(dt) {
        sim.stockAt = (sim.stockAt ?? 0) - dt;
        if (sim.stockAt > 0 || sim.bare) return;
        sim.stockAt = 0.5;
        // Only round about where you are: what lies further off than that is taken up again
        const p = sim.player, list = streets().filter((i) => gap(i % CELLS, (i / CELLS) | 0, p.cx, p.cy) <= ROUND);
        if (!list.length) return;
        sim.coins = sim.coins.filter((c) => gap(c.cx, c.cy, p.cx, p.cy) <= ROUND + 8);
        sim.items = sim.items.filter((o) => o.own || gap(o.cx, o.cy, p.cx, p.cy) <= ROUND + 8);
        const spot = (min) => {
            for (let k = 0; k < 12; k++) {
                const i = rng.pick(list), x = i % CELLS, y = (i / CELLS) | 0;
                if (gap(x, y, p.cx, p.cy) >= min && !busy(x, y) && !sim.items.some((o) => gap(x, y, o.cx, o.cy) < 6)) return [x, y];
            }
            return null;
        };
        const want = Math.min(260, list.length * 0.8);
        if (sim.coins.length < want) { const q = spot(sim.time < 1 ? 3 : 8); if (q) addTrail(...q); if (sim.coins.length < want * 0.6) sim.stockAt = 0; }
        if (sim.items.filter((o) => !o.own).length < Math.min(9, list.length / 40)) {
            const q = spot(sim.time < 1 ? 5 : 9);
            const kinds = [['bars', 4], ['bomb', 4], ['cash', 4], ['nitro', 3], ['heart', sim.hearts < sim.maxHearts ? 5 : 1.5]];
            if (q) addItem(rng.weighted(kinds.filter(([k]) => !sim.noItems?.has(k))), ...q);
        }
    }
    function take(it) {
        sim.items.splice(sim.items.indexOf(it), 1);
        if (it.kind === 'bars') sim.bars = RULES.bars;
        else if (it.kind === 'heart') sim.hearts = Math.min(sim.maxHearts, sim.hearts + 1);
        else if (it.kind === 'bomb') sim.bombs = Math.min(sim.maxBombs, sim.bombs + 1);
        else if (it.kind === 'nitro') sim.nitro = 1;
        else if (it.kind === 'cash') sim.cash += it.value ?? 200;
        emit('item', { item: it });
    }

    // ---------------------------------------------------------------- police
    const inAlley = () => at(sim.player.cx, sim.player.cy) === C.ALLEY;
    // Straight down the street with nothing between, or right next to you
    function sees(c) {
        const p = sim.player;
        if (c.dead || c.stun > 0 || sim.quiet) return false;
        const d = gap(c.cx, c.cy, p.cx, p.cy);
        const dark = sim.power[Math.floor(p.y / city.blockSize) * 9 + Math.floor(p.x / city.blockSize)] < 0.5;
        const reach = inAlley() ? 1 : dark ? RULES.sight * 0.5 : RULES.sight;
        if (d > reach) return false;
        if (d <= 1) return true;
        if (c.cx !== p.cx && c.cy !== p.cy) return false;
        const dir = c.cx === p.cx ? (p.cy > c.cy ? S : N) : (p.cx > c.cx ? E : W);
        let { cx, cy } = c;
        for (let k = 0; k < d; k++) { if (!(links[cellIndex(cx, cy)] >> dir & 1)) return false; cx += DX[dir]; cy += DY[dir]; }
        return true;
    }

    function spawnCop(kind, { x, y, role, name } = {}) {
        let i;
        if (x === undefined) {
            const p = sim.player, far = distances(links, p.cx, p.cy, playerOpen);
            const list = [];
            for (let k = 0; k < far.length; k++) if (far[k] >= 11 && far[k] <= 24 && copOpen(k) && gap(k % CELLS, (k / CELLS) | 0, p.cx, p.cy) >= 9) list.push(k);
            if (!list.length) return null;
            i = rng.pick(list); x = i % CELLS; y = (i / CELLS) | 0;
        }
        const dir = [0, 1, 2, 3].find((d) => links[cellIndex(x, y)] >> d & 1) ?? 0;
        const c = createCar({ kind, x, y, dir, team: 'police', role: role ?? ROLES[sim.cops.length % ROLES.length], hp: kind === 'riot' ? 2 : 1, name, bounce: 0 });
        sim.cops.push(c);
        return c;
    }
    const fields = { chase: new Uint16Array(CELLS * CELLS), ahead: new Uint16Array(CELLS * CELLS), flank: new Uint16Array(CELLS * CELLS) };
    let fieldAt = -9;
    function hunt() {
        if (sim.time - fieldAt < 0.2) return;
        fieldAt = sim.time;
        const p = sim.player, t = sim.seen || !sim.last ? { x: p.cx, y: p.cy } : sim.last;
        distances(links, t.x, t.y, copOpen, fields.chase);
        // Four cells down the road you are on
        let x = t.x, y = t.y, d = p.dir;
        for (let k = 0; k < 4; k++) {
            const i = cellIndex(x, y);
            if (!(links[i] >> d & 1) || !copOpen(cellIndex(x + DX[d], y + DY[d]))) {
                const o = [0, 1, 2, 3].find((q) => q !== opposite(d) && links[i] >> q & 1 && copOpen(cellIndex(x + DX[q], y + DY[q])));
                if (o === undefined) break;
                d = o;
            }
            x += DX[d]; y += DY[d];
        }
        distances(links, x, y, copOpen, fields.ahead);
        // The far side of you from the first car that chases
        const lead = sim.cops.find((c) => c.role === 'chase');
        let fx = t.x, fy = t.y;
        if (lead) { fx = Math.max(1, Math.min(CELLS - 2, 2 * t.x - lead.cx)); fy = Math.max(1, Math.min(CELLS - 2, 2 * t.y - lead.cy)); }
        let best = null;
        for (let r = 0; r < 6 && !best; r++) for (let j = -r; j <= r && !best; j++) for (let i = -r; i <= r; i++) {
            const qx = fx + i, qy = fy + j;
            if (qx > 0 && qy > 0 && qx < CELLS && qy < CELLS && [C.ROAD, C.AVENUE].includes(at(qx, qy)) && !shut[cellIndex(qx, qy)]) { best = [qx, qy]; break; }
        }
        distances(links, ...(best ?? [t.x, t.y]), copOpen, fields.flank);
    }
    function copTurn(c) {
        const back = opposite(c.dir);
        let ways = [0, 1, 2, 3].filter((d) => can(c, d, copOpen));
        if (!ways.length) return null;
        if (c.route) { // told where to go by the story
            const f = distances(links, c.route.x, c.route.y, copOpen);
            return ways.sort((a, b) => f[cellIndex(c.cx + DX[a], c.cy + DY[a])] - f[cellIndex(c.cx + DX[b], c.cy + DY[b])])[0];
        }
        const fleeing = sim.bars > 0 && sim.stars > 0 && gap(c.cx, c.cy, sim.player.cx, sim.player.cy) < 9;
        if (sim.stars > 0 && !c.idle) {
            hunt();
            const p = sim.player, d2 = gap(c.cx, c.cy, p.cx, p.cy);
            // Near you, or lost: everybody goes straight for you
            const f = fleeing ? fields.chase : d2 < 4 || !sim.seen ? fields.chase : fields[c.role];
            const score = (d) => {
                const j = cellIndex(c.cx + DX[d], c.cy + DY[d]);
                let v = f[j] === 65535 ? 400 : f[j];
                if (fleeing) v = -v;
                if (d === back) v += fleeing ? 1 : 5;
                // Don't queue up behind a colleague
                if (sim.cops.some((o) => o !== c && !o.dead && o.cx === c.cx + DX[d] && o.cy === c.cy + DY[d])) v += 2.5;
                return v + rng.next() * 0.8;
            };
            // Out of sight they reach the spot where they last had you, then search round it
            if (!sim.seen && fields.chase[cellIndex(c.cx, c.cy)] <= 1) sim.last = searchSpot();
            return ways.sort((a, b) => score(a) - score(b))[0];
        }
        const on = ways.filter((d) => d !== back);
        if (on.length) ways = on;
        return ways.includes(c.dir) && rng.chance(0.6) ? c.dir : rng.pick(ways);
    }
    function searchSpot() {
        const l = sim.last;
        for (let k = 0; k < 20; k++) {
            const x = l.x + rng.int(-6, 6), y = l.y + rng.int(-6, 6);
            if (x > 0 && y > 0 && x < CELLS - 1 && y < CELLS - 1 && [C.ROAD, C.AVENUE].includes(at(x, y)) && !shut[cellIndex(x, y)]) return { x, y };
        }
        return l;
    }
    function setStars(n, why) {
        n = Math.max(sim.floor, Math.min(sim.limit, n));
        if (n === sim.stars) return;
        const up = n > sim.stars;
        sim.stars = n;
        sim.cooled = 0;
        if (up) { sim.last = { x: sim.player.cx, y: sim.player.cy }; sim.hidden = 0; }
        emit(up ? 'stars' : n ? 'cooler' : 'lost', { n, why });
    }
    function wreck(c, by) {
        if (c.dead) return;
        c.dead = true;
        emit('wreck', { x: c.x, y: c.y, car: c, by });
        if (by !== 'train') sim.wrecks = (sim.wrecks || 0) + 1;
    }
    function hurt(k, why, x, y) {
        if (sim.safe > 0 || sim.busted || sim.calm) return false;
        sim.hearts -= k;
        sim.safe = RULES.safe;
        emit('hit', { why, x, y });
        if (sim.hearts <= 0) { sim.hearts = 0; sim.busted = true; sim.stopped = true; emit('busted', { why }); }
        return true;
    }

    function police(dt) {
        const r = RESPONSE[sim.stars], p = sim.player;
        sim.cops = sim.cops.filter((c) => !c.dead);
        sim.seen = false;
        for (const c of sim.cops) if ((sim.stars > 0 || c.keen) && sees(c)) { sim.seen = true; c.spots = sim.time; }
        if (sim.heli && sim.stars >= 5 && !inAlley() && Math.hypot(sim.heli.x - p.x, sim.heli.y - p.y) < 90) sim.seen = true;
        if (sim.stars > 0) {
            if (sim.seen) { sim.last = { x: p.cx, y: p.cy }; if (sim.hidden > 0.6) emit('spotted', {}); sim.hidden = 0; sim.cooled = Math.max(0, sim.cooled - dt * 2); } else {
                sim.hidden += dt;
                if (sim.hidden > 1.2 && sim.stars > sim.floor) {
                    sim.cooled += dt / RULES.cool;
                    if (sim.cooled >= 1) setStars(sim.stars - 1);
                }
            }
        }
        // Enough cars for the stars there are, one new one at a time
        sim.spawnAt = (sim.spawnAt ?? 0) - dt;
        const crew = sim.noPatrols && !sim.stars ? [] : r.units;
        const have = sim.cops.filter((c) => !c.extra);
        if (have.length < crew.length && sim.spawnAt <= 0) {
            const need = crew.slice();
            for (const c of have) { const k = need.indexOf(c.kind); if (k >= 0) need.splice(k, 1); }
            spawnCop(need[0] ?? crew[0]);
            sim.spawnAt = sim.stars ? 1.1 : 0.2;
        } else if (have.length > crew.length) {
            const far = have.filter((c) => gap(c.cx, c.cy, p.cx, p.cy) > 13);
            if (far.length) sim.cops.splice(sim.cops.indexOf(far[0]), 1);
        }
        for (const c of sim.cops) {
            const chase = sim.stars > 0 && !c.idle;
            c.siren = chase;
            const k = c.kind === 'riot' ? 0.8 : c.kind === 'pursuit' ? 1.02 : 1;
            c.want = c.parked ? 0 : RULES.speed * r.speed * k * (c.pace ?? 1) * (sim.bars > 0 && chase ? 0.75 : 1);
            // Leave room for the one in front
            if (sim.cops.some((o) => o !== c && !o.dead && o.dir === c.dir && near(c, o, 46) && (o.x - c.x) * DX[c.dir] + (o.y - c.y) * DY[c.dir] > 4)) c.want *= 0.7;
            if (!c.parked) drive(c, dt, copTurn);
            if (c.dead || c.stun > 0) continue;
            // Standing in a bay is no hiding place: whoever drives past gets you
            if (near(c, p, sim.stopped ? (sim.stars > 0 && sim.still > 1.2 ? 74 : 0) : 27)) {
                if (sim.bars > 0) { c.hp = 0; wreck(c, 'bars'); sim.cash += 100; emit('bounty', { x: c.x, y: c.y, value: 100 }); if (sim.stars < 1) setStars(1, 'ram'); } else if (sim.stars > 0 || c.keen) {
                    if (hurt(1, 'ram', (c.x + p.x) / 2, (c.y + p.y) / 2)) { c.stun = 1.9; if (sim.stars < 1) setStars(1, 'ram'); }
                } else if (sim.safe <= 0) { // you drove into a patrol that wanted nothing from you
                    setStars(1, 'ram');
                    c.stun = 1.2; sim.safe = 1;
                    emit('bump', { x: c.x, y: c.y });
                }
            }
        }
        roadblocks(dt, r);
        chopper(dt, r);
    }
    function roadblocks(dt, r) {
        const p = sim.player;
        sim.blocks = sim.blocks.filter((b) => {
            const old = sim.time - b.born > 16 || (!sim.stars && !b.own);
            if (old && gap(b.cx, b.cy, p.cx, p.cy) > 9) return false;
            return !b.broken;
        });
        for (const b of sim.blocks) if (near(b, p, 34) && !b.broken) {
            if (sim.bars > 0 || sim.boosting) { b.broken = true; emit('smash', { x: b.x, y: b.y }); if (!sim.bars) sim.nitro = Math.max(0, sim.nitro - 0.3); } else if (hurt(1, 'block', b.x, b.y)) { b.broken = true; emit('smash', { x: b.x, y: b.y }); }
        }
        if (!r.blocks || sim.noBlocks) return;
        sim.blockAt = (sim.blockAt ?? 4) - dt;
        if (sim.blockAt > 0 || sim.blocks.length >= 2 || !sim.seen) return;
        sim.blockAt = 7;
        // Across the road ahead of you, with at least one junction before it so there is a way out
        let { cx: x, cy: y } = p, junction = false;
        const d = p.dir;
        for (let k = 1; k < 10; k++) {
            if (!(links[cellIndex(x, y)] >> d & 1)) return;
            x += DX[d]; y += DY[d];
            const i = cellIndex(x, y), ways = [0, 1, 2, 3].filter((q) => links[i] >> q & 1).length;
            if (k >= 5 && junction && ways === 2 && [C.ROAD, C.AVENUE].includes(cells[i]) && !shut[i]) { sim.blocks.push({ cx: x, cy: y, x: centre(x), y: centre(y), across: d === E || d === W, born: sim.time }); emit('block', { x: centre(x), y: centre(y) }); return; }
            if (ways > 2) junction = true;
        }
    }
    function chopper(dt, r) {
        const p = sim.player;
        if (r.heli && !sim.heli) sim.heli = { x: p.x - 700, y: p.y - 300, vx: 0, vy: 0 };
        const h = sim.heli;
        if (!h) return;
        const away = !r.heli, tx = away ? h.x + 900 : p.x + Math.sin(sim.time * 0.7) * 60, ty = away ? h.y - 500 : p.y + Math.cos(sim.time * 0.9) * 46;
        const dx = tx - h.x, dy = ty - h.y, l = Math.hypot(dx, dy) || 1, v = Math.min(away ? 260 : 195, l * 1.4);
        h.vx += (dx / l * v - h.vx) * Math.min(1, dt * 1.6); h.vy += (dy / l * v - h.vy) * Math.min(1, dt * 1.6);
        h.x += h.vx * dt; h.y += h.vy * dt;
        if (away && Math.hypot(h.x - p.x, h.y - p.y) > 1000) sim.heli = null;
    }

    // ---------------------------------------------------------------- Voss's money trucks, and anyone else you hunt
    function spawnVan({ kind = 'vosstruck', x, y, hp = 3, speed = 0.66, flee = true, drops = 6, value = 250, tag } = {}) {
        if (x === undefined) {
            const list = streets().filter((i) => cells[i] !== C.ALLEY && gap(i % CELLS, (i / CELLS) | 0, sim.player.cx, sim.player.cy) > 8);
            const i = rng.pick(list.length ? list : streets());
            x = i % CELLS; y = (i / CELLS) | 0;
        }
        const dir = [0, 1, 2, 3].find((d) => links[cellIndex(x, y)] >> d & 1) ?? 0;
        const v = createCar({ kind, x, y, dir, hp, maxHp: hp, pace: speed, flee, drops, value, tag, safe: 0 });
        sim.vans.push(v);
        return v;
    }
    function vans(dt) {
        const p = sim.player;
        for (const v of sim.vans) {
            v.safe = Math.max(0, v.safe - dt);
            const close = gap(v.cx, v.cy, p.cx, p.cy) < 7;
            v.want = v.dead || v.parked ? 0 : RULES.speed * v.pace * (v.safe > 0 ? 1.45 : 1);
            drive(v, dt, (c) => {
                const back = opposite(c.dir);
                const ways = [0, 1, 2, 3].filter((d) => can(c, d, copOpen) && d !== back);
                if (!ways.length) return can(c, back, copOpen) ? back : null;
                if (c.flee && close && rng.chance(0.75)) return ways.sort((a, b) => gap(c.cx + DX[b] * 3, c.cy + DY[b] * 3, p.cx, p.cy) - gap(c.cx + DX[a] * 3, c.cy + DY[a] * 3, p.cx, p.cy))[0];
                return ways.includes(c.dir) && rng.chance(0.55) ? c.dir : rng.pick(ways);
            });
            if (v.dead || v.safe > 0 || !near(v, p, 30) || sim.stopped) continue;
            v.hp -= sim.bars > 0 || sim.boosting ? 2 : 1;
            v.safe = 0.9;
            sim.safe = Math.max(sim.safe, 0.6);
            emit('ramvan', { x: (v.x + p.x) / 2, y: (v.y + p.y) / 2, van: v });
            p.speed *= 0.45;
            if (v.hp > 0) continue;
            v.dead = true; v.want = 0;
            emit('vandown', { x: v.x, y: v.y, van: v });
            // The money flies out over the streets round it
            const spots = [];
            const f = distances(links, v.cx, v.cy, playerOpen);
            for (const i of streets()) if (f[i] <= 3) spots.push(i);
            rng.shuffle(spots).slice(0, v.drops).forEach((i) => addItem('cash', i % CELLS, (i / CELLS) | 0, { own: true, value: v.value, from: [v.x, v.y], tag: v.tag }));
        }
        sim.vans = sim.vans.filter((v) => !v.dead || sim.time - (v.gone ??= sim.time) < 25);
    }

    // ---------------------------------------------------------------- the train
    const CAR_LEN = 88, TRAIN_SPEED = 430;
    function runTrain(dt) {
        if (sim.noTrain) { sim.train = null; return; }
        if (!sim.train) {
            sim.nextTrain = (sim.nextTrain ?? 12) - dt;
            if (sim.nextTrain > 0) return;
            const dir = rng.chance(0.5) ? 1 : -1, n = rng.int(5, 7), length = n * CAR_LEN;
            sim.train = {
                dir, n, length, head: dir > 0 ? -900 : CELLS * CELL + 900, y: centre(RAIL_ROW),
                down: true,
                // Is the crossing at column x shut? From two seconds before it comes until the last wagon has gone
                near(x) { const c = centre(x), to = (c - this.head) * this.dir; return to < TRAIN_SPEED * 2.2 && to > -(this.length + 30); },
                over(px) { const to = (px - this.head) * this.dir; return to < 14 && to > -(this.length + 8); },
            };
            emit('train', { dir });
        }
        const t = sim.train;
        t.head += t.dir * TRAIN_SPEED * dt;
        const hitY = (o) => Math.abs(o.y - t.y) < 25 && t.over(o.x);
        const p = sim.player;
        if (!sim.stopped && hitY(p) && hurt(2, 'train', p.x, p.y)) {
            // Thrown clear on the side the car was going to
            const ox = p.x, oy = p.y, d = p.dir === N || p.dir === S ? p.dir : S;
            p.cx = Math.round((p.x - CELL / 2) / CELL); p.cy = RAIL_ROW + DY[d]; p.dir = d; p.t = 0; p.px = p.cx; p.py = RAIL_ROW;
            keep(p, ox, oy);
        }
        for (const c of [...sim.cops, ...sim.vans]) if (!c.dead && hitY(c)) wreck(c, 'train');
        if ((t.head - (t.dir > 0 ? CELLS * CELL : 0)) * t.dir > t.length + 900) { sim.train = null; sim.nextTrain = rng.range(22, 40); }
    }

    // ---------------------------------------------------------------- you
    const canGo = (d) => can(sim.player, d, playerOpen);
    // The way to leave the junction ahead if nobody presses anything, worked out before we get there
    let hint = -1, stale = false;
    function decide() {
        const p = sim.player, before = steering.queue.length, was = p.dir;
        const d = pickTurn(steering.queue, p.dir, canGo, { held: sim.input.held ?? -1, hint });
        if (d !== null && d !== was && before > steering.queue.length && sim.time - (sim.pressAt ?? -9) < RULES.cleanWindow) clean();
        return d;
    }
    // A turn called at the very last moment
    function clean() {
        sim.nitro = Math.min(1, sim.nitro + RULES.clean);
        sim.cleans = (sim.cleans || 0) + 1;
        emit('clean', { x: sim.player.x, y: sim.player.y });
    }
    function arrive(p) {
        const i = cellIndex(p.cx, p.cy);
        emit('cell', { x: p.cx, y: p.cy });
        openCells = openCells && sim.time % 5 < 0.02 ? null : openCells;
        if (cells[i] === C.TUNNEL) {
            const pair = plan.tunnels.find((q) => q.some((t) => t.x === p.cx && t.y === p.cy));
            const out = pair[0].x === p.cx && pair[0].y === p.cy ? pair[1] : pair[0];
            p.cx = out.x; p.cy = out.y; p.px = out.x - DX[p.dir]; p.py = out.y - DY[p.dir]; p.t = 0;
            place(p, 0);
            emit('tunnel', { x: p.x, y: p.y });
            fieldAt = -9;
        }
        stale = true;
        if (cells[i] === C.BAY) {
            const spot = Object.values(plan.places).find((q) => q.x === p.cx && q.y === p.cy);
            steering.clear();
            sim.parked = spot;
            emit('bay', { place: spot.id });
            return true;
        }
        sim.parked = null;
        return false;
    }
    function trail() {
        const p = sim.player, g = sim.goal;
        hint = -1;
        stale = false;
        if (!g) { sim.trail = []; return; }
        const ahead = p.moving && p.t > 0;
        const sx = ahead ? p.cx + DX[p.dir] : p.cx, sy = ahead ? p.cy + DY[p.dir] : p.cy;
        const cellsTo = route(links, sx, sy, p.dir, g.x, g.y, playerOpen);
        sim.trail = cellsTo ?? [];
        if (cellsTo?.length > 1) hint = [0, 1, 2, 3].find((d) => cellsTo[1].x === sx + DX[d] && cellsTo[1].y === sy + DY[d]);
    }

    function press(d) {
        const p = sim.player;
        if (sim.busted) return;
        sim.pressAt = sim.time;
        if (sim.parked) {
            // Out of the bay whatever you press, and on round the corner if you meant that
            sim.parked = null;
            steering.clear();
            if (d === E || d === W) steering.queue.push(d);
            p.px = p.cx; p.py = p.cy - 1;
            p.px = p.cx + DX[S]; p.py = p.cy + DY[S];
            sim.stopped = false;
            uturn(p);
            emit('leave', {});
            trail();
            return;
        }
        if (sim.stopped) { sim.stopped = false; if (!p.moving && canGo(d)) { if (d === opposite(p.dir)) uturn(p); else if (d !== p.dir) steering.queue.push(d); return; } }
        // Just missed the junction? It still counts
        if (p.moving && p.t < LATE && p.t > 0 && d !== p.dir && d !== opposite(p.dir) && !steering.queue.length && canGo(d)) {
            const ox = p.x, oy = p.y;
            p.dir = d;
            keep(p, ox, oy);
            clean();
            trail();
            return;
        }
        const did = steering.press(d, p.dir, sim.time);
        if (did === 'uturn') {
            if (p.moving || canGo(d)) { uturn(p); emit('uturn', { x: p.x, y: p.y }); p.speed *= 0.8; trail(); }
        }
        emit('press', { did, d });
    }

    // Where the waiting turns will happen, to paint arrows on the road
    function plans() {
        const p = sim.player, out = [];
        let x = p.cx, y = p.cy, d = p.dir;
        if (p.moving && p.t > 0) { x += DX[d]; y += DY[d]; }
        for (const q of steering.queue) {
            for (let k = 0; k < 24; k++) {
                const i = cellIndex(x, y);
                if (links[i] >> q & 1 && !shut[cellIndex(x + DX[q], y + DY[q])]) { out.push({ x: centre(x), y: centre(y), d: q }); d = q; x += DX[d]; y += DY[d]; break; }
                if (!(links[i] >> d & 1)) return out;
                x += DX[d]; y += DY[d];
            }
        }
        return out;
    }

    sim.input = { held: -1, boost: false };
    Object.assign(sim, {
        setClosed, addItem, addTrail, spawnCop, spawnVan, setStars, wreck, press, plans, emit, hurt,
        setGoal(g) { sim.goal = g; trail(); },
        reachable: (x, y) => streets().includes(cellIndex(x, y)),
        // Put the car somewhere, standing still
        moveTo({ x, y, dir }) {
            const p = sim.player;
            Object.assign(p, { cx: x, cy: y, dir, t: 0, px: x - DX[dir], py: y - DY[dir], moving: false, speed: 0, ox: 0, oy: 0, swing: 0 });
            place(p, 0);
            steering.clear();
            sim.stopped = true;
            sim.parked = at(x, y) === C.BAY ? Object.values(plan.places).find((q) => q.x === x && q.y === y) : null;
            openCells = null;
            trail();
        },
        clearRoads() { sim.cops = []; sim.vans = []; sim.blocks = []; sim.laid = []; sim.heli = null; sim.stars = 0; sim.hidden = 0; sim.cooled = 0; sim.floor = 0; },
        district: () => districtOf(sim.player.cx, sim.player.cy),
        crossing: (x) => cells[cellIndex(x, RAIL_ROW)] === C.CROSSING,
        canGo,
        step(input = {}) {
            sim.input = input;
            const p = sim.player, dt = STEP;
            sim.time += dt;
            for (const d of input.press ?? []) press(d);
            sim.safe = Math.max(0, sim.safe - dt);
            sim.still = sim.stopped ? (sim.still ?? 0) + dt : 0;
            if (sim.bars > 0) { sim.bars = Math.max(0, sim.bars - dt); if (!sim.bars) emit('barsoff'); }

            const burning = !!input.boost && sim.nitro > (sim.boosting ? 0 : 0.08) && !sim.stopped && p.moving;
            if (burning && !sim.boosting) emit('boost', {});
            sim.boosting = burning;
            sim.nitro = burning ? Math.max(0, sim.nitro - RULES.burn / (perks.tank ?? 1) * dt) : Math.min(1, sim.nitro + RULES.refill * dt);
            p.want = sim.stopped || sim.busted ? 0 : RULES.speed * (perks.engine ?? 1) * (sim.slow ?? 1) * (burning ? RULES.boost : 1);
            p.accel = burning ? 11 : 7;
            if (sim.stopped && !p.moving) place(p, dt); else drive(p, dt, decide, arrive);
            if (stale) trail();

            if (input.item && !sim.stopped) {
                if (sim.bombs > 0) { sim.bombs--; sim.laid.push({ x: p.x - Math.cos(p.a) * 22, y: p.y - Math.sin(p.a) * 22, born: sim.time }); emit('lay', { x: p.x, y: p.y }); } else emit('empty', {});
            }
            sim.laid = sim.laid.filter((b) => {
                const live = sim.time - b.born > 0.25, hit = live && [...sim.cops, ...sim.vans].find((c) => !c.dead && near(c, b, 30));
                if (hit) {
                    emit('boom', { x: b.x, y: b.y });
                    for (const c of sim.cops) if (near(c, b, 74)) wreck(c, 'bomb');
                    for (const v of sim.vans) if (near(v, b, 74) && !v.dead) v.hp = Math.min(v.hp, 1);
                    return false;
                }
                return sim.time - b.born < 14;
            });

            // Pick up what we drive over
            for (let k = sim.coins.length - 1; k >= 0; k--) {
                const c = sim.coins[k];
                if (!near(c, p, 24)) continue;
                sim.coins.splice(k, 1);
                sim.chain = sim.time - sim.chainAt < 1.3 ? sim.chain + 1 : 0;
                sim.chainAt = sim.time;
                sim.cash += RULES.coin;
                sim.nitro = Math.min(1, sim.nitro + 0.012);
                emit('coin', { x: c.x, y: c.y, n: sim.chain });
                if (sim.chain > 5 && !sim.coins.some((o) => o.run === c.run)) { sim.cash += 25; emit('run', { x: c.x, y: c.y, value: 25 }); }
            }
            for (const it of [...sim.items]) if (near(it, p, 26) && sim.time - it.born > 0.4) take(it);

            if (!sim.busted && !sim.frozen) { police(dt); vans(dt); }
            runTrain(dt);
            restock(dt);
        },
    });
    setClosed(closed);
    return sim;
}

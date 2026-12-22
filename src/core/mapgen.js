import { makeRng } from './rng';
import { MAP_SIZE } from '../constants';
import { DIRS, DX, DY } from './dirs';
import { RailLoop } from './rail';

// Builds a region's street plan from a seed. Pure: no renderer, no Math.random.
//
// Streets start as an irregular lattice (lines a few tiles apart), then some
// stretches are removed to merge blocks, and some get a kink so they wind.
// The railway is a rectangle laid through the gaps between lattice lines, so
// roads only ever meet it square on, at level crossings.

export const TILE = {
    LAND: 0,
    ROAD: 1,
    RAIL: 2,
    CROSSING: 3,  // road and rail
    BUILDING: 4,  // a landmark's own lot
    WATER: 5,
    BRIDGE: 6,    // road over water
};

const key = (x, y) => `${x},${y}`;
const MARGIN = 3;

export class GameMap {
    constructor(region, seed) {
        this.region = region;
        this.seed = seed;
        this.size = MAP_SIZE;
        this.width = MAP_SIZE;
        this.height = MAP_SIZE;
        this.grid = [];
        this.ice = new Set();
    }

    get(x, y) {
        return this.inBounds(x, y) ? this.grid[y][x] : -1;
    }

    inBounds(x, y) {
        return x >= 0 && y >= 0 && x < this.size && y < this.size;
    }

    isRoad(x, y) {
        const c = this.get(x, y);
        return c === TILE.ROAD || c === TILE.CROSSING || c === TILE.BRIDGE;
    }

    isRail(x, y) {
        const c = this.get(x, y);
        return c === TILE.RAIL || c === TILE.CROSSING;
    }

    roadNeighbours(x, y) {
        return DIRS.filter((d) => this.isRoad(x + DX[d], y + DY[d]));
    }

    isIce(x, y) {
        return this.ice.has(key(x, y));
    }

    // Every road tile, once
    roadCells() {
        if (!this.roadList) {
            this.roadList = [];
            for (let y = 0; y < this.size; y++) {
                for (let x = 0; x < this.size; x++) if (this.isRoad(x, y)) this.roadList.push({ x, y });
            }
        }
        return this.roadList;
    }

    // Pads stay clear of pickups, hazards and roadblocks
    isPad(x, y) {
        return [this.base, this.station, ...this.fuel].some((l) => l && l.pad.x === x && l.pad.y === y);
    }

    isBase(x, y) {
        return this.base.pad.x === x && this.base.pad.y === y;
    }

    fuelAt(x, y) {
        return this.fuel.find((f) => f.pad.x === x && f.pad.y === y) ?? null;
    }
}

export function generateMap(region, seed) {
    for (let attempt = 0; attempt < 60; attempt++) {
        const map = tryGenerate(region, (seed + attempt * 7919) >>> 0, seed);
        if (map) return map;
    }
    throw new Error(`no map for ${region.id} seed ${seed}`);
}

function tryGenerate(region, seed, publicSeed) {
    const rng = makeRng(seed);
    const map = new GameMap(region, publicSeed);
    const N = map.size;
    for (let y = 0; y < N; y++) map.grid.push(new Array(N).fill(TILE.LAND));

    // The railway's rectangle first; the streets work around it
    const ring = {
        x0: rng.int(8, 10), x1: N - 1 - rng.int(8, 10),
        y0: rng.int(8, 10), y1: N - 1 - rng.int(8, 10),
    };
    const canalX = region.gen.canal ? Math.round((ring.x0 + ring.x1) / 2) + rng.int(-2, 2) : null;
    const xs = latticeLines(rng, region.gen.gap, N, [ring.x0, ring.x1], canalX === null ? [] : [canalX, canalX + 1]);
    const ys = latticeLines(rng, region.gen.gap, N, [ring.y0, ring.y1], []);

    const edges = latticeEdges(xs.length, ys.length);
    dropEdges(rng, edges, xs.length * ys.length, region.gen.drop);

    const nearRail = (x, y) => Math.abs(x - ring.x0) < 2 || Math.abs(x - ring.x1) < 2 ||
        Math.abs(y - ring.y0) < 2 || Math.abs(y - ring.y1) < 2 ||
        (canalX !== null && x >= canalX - 1 && x <= canalX + 2);
    for (const e of edges) carveStraight(map, xs, ys, e);
    for (const e of edges) if (rng.chance(region.gen.bump)) kinkEdge(rng, map, xs, ys, e, nearRail);

    layRail(map, ring);
    if (canalX !== null) layCanal(map, canalX);
    if (region.gen.sea) layCoast(map, rng);

    map.rail = new RailLoop(ring);
    map.crossings = [];
    for (const { x, y } of map.roadCells()) {
        if (map.get(x, y) !== TILE.CROSSING) continue;
        // A crossing is straight track over a straight road, nothing else
        if (map.roadNeighbours(x, y).length !== 2) return null;
        map.crossings.push({ x, y, s: map.rail.nearest(x + 0.5, y + 0.5).s, vertical: y > ring.y0 && y < ring.y1 });
    }
    if (map.crossings.length < 6) return null;

    if (!placeLandmarks(map, rng, ring)) return null;
    if (region.rules.ice) {
        for (const { x, y } of map.roadCells()) {
            if (map.roadNeighbours(x, y).length === 4 && !map.isPad(x, y) && rng.chance(region.rules.ice)) map.ice.add(key(x, y));
        }
    }
    map.bridges = canalX === null ? [] : bridgesOver(map, canalX);
    map.canalX = canalX;
    return map;
}

// Street positions along one axis. Lines keep two tiles clear of the railway
// (one to stop on, one for the barrier) and of the canal.
function latticeLines(rng, [min, max], N, rails, water) {
    const lines = [MARGIN];
    const clear = (p) => rails.every((r) => Math.abs(p - r) >= 2) && water.every((w) => Math.abs(p - w) >= 2);
    let pos = MARGIN;
    for (;;) {
        let next = pos + rng.int(min, max);
        while (!clear(next)) next++;
        if (next > N - 1 - MARGIN) break;
        lines.push(next);
        pos = next;
    }
    // Close the outer ring road if there's room, or move the last line out
    const last = N - 1 - MARGIN;
    if (last - pos >= 3) lines.push(last);
    return lines;
}

function latticeEdges(nx, ny) {
    const edges = [];
    for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
            const a = j * nx + i;
            if (i < nx - 1) edges.push({ a, b: a + 1, i, j, horizontal: true });
            if (j < ny - 1) edges.push({ a, b: a + nx, i, j, horizontal: false });
        }
    }
    return edges;
}

// Remove a share of the streets. Every junction keeps two ways out (no dead
// ends: a dead end with a cop behind you is just a lost life), and the town
// stays in one piece.
function dropEdges(rng, edges, nodes, share) {
    const degree = new Array(nodes).fill(0);
    for (const e of edges) { degree[e.a]++; degree[e.b]++; }
    let budget = Math.floor(edges.length * share);
    for (const e of rng.shuffle([...edges])) {
        if (budget <= 0) break;
        if (degree[e.a] <= 2 || degree[e.b] <= 2) continue;
        const rest = edges.filter((o) => o !== e);
        if (!connected(rest, nodes)) continue;
        edges.splice(edges.indexOf(e), 1);
        degree[e.a]--;
        degree[e.b]--;
        budget--;
    }
}

function connected(edges, nodes) {
    const parent = Array.from({ length: nodes }, (_, i) => i);
    const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    let groups = nodes;
    for (const { a, b } of edges) {
        const ra = find(a), rb = find(b);
        if (ra !== rb) { parent[ra] = rb; groups--; }
    }
    return groups === 1;
}

function carveStraight(map, xs, ys, { i, j, horizontal }) {
    if (horizontal) for (let x = xs[i]; x <= xs[i + 1]; x++) map.grid[ys[j]][x] = TILE.ROAD;
    else for (let y = ys[j]; y <= ys[j + 1]; y++) map.grid[y][xs[i]] = TILE.ROAD;
}

// Pull the middle of a street two tiles to one side, if there's open land for
// it and the railway isn't in the way
function kinkEdge(rng, map, xs, ys, { i, j, horizontal }, nearRail) {
    const from = horizontal ? xs[i] : ys[j];
    const to = horizontal ? xs[i + 1] : ys[j + 1];
    const fixed = horizontal ? ys[j] : xs[i];
    if (to - from < 6) return;
    const at = (along, across) => (horizontal ? { x: along, y: across } : { x: across, y: along });
    const step = rng.pick([-1, 1]);
    for (let p = from + 1; p < to; p++) {
        const own = at(p, fixed);
        if (nearRail(own.x, own.y)) return;
        for (const o of [1, 2, 3]) {
            const c = at(p, fixed + o * step);
            if (map.get(c.x, c.y) !== TILE.LAND || nearRail(c.x, c.y)) return;
        }
    }
    for (let p = from + 3; p <= to - 3; p++) { const c = at(p, fixed); map.grid[c.y][c.x] = TILE.LAND; }
    for (const o of [1, 2]) {
        for (const p of [from + 2, to - 2]) { const c = at(p, fixed + o * step); map.grid[c.y][c.x] = TILE.ROAD; }
    }
    for (let p = from + 2; p <= to - 2; p++) { const c = at(p, fixed + 2 * step); map.grid[c.y][c.x] = TILE.ROAD; }
}

function layRail(map, { x0, x1, y0, y1 }) {
    const lay = (x, y) => { map.grid[y][x] = map.grid[y][x] === TILE.ROAD ? TILE.CROSSING : TILE.RAIL; };
    for (let x = x0; x <= x1; x++) { lay(x, y0); lay(x, y1); }
    for (let y = y0 + 1; y < y1; y++) { lay(x0, y); lay(x1, y); }
}

function layCanal(map, cx) {
    for (let y = 0; y < map.size; y++) {
        for (const x of [cx, cx + 1]) {
            const c = map.grid[y][x];
            if (c === TILE.LAND) map.grid[y][x] = TILE.WATER;
            else if (c === TILE.ROAD) map.grid[y][x] = TILE.BRIDGE;
        }
    }
}

// The sea takes the whole southern edge; the streets run out over it on piers
function layCoast(map, rng) {
    let depth = 5;
    for (let x = 0; x < map.size; x++) {
        if (x % 3 === 0) depth = Math.max(4, Math.min(6, depth + rng.int(-1, 1)));
        for (let y = map.size - depth; y < map.size; y++) {
            const c = map.grid[y][x];
            if (c === TILE.LAND) map.grid[y][x] = TILE.WATER;
            else if (c === TILE.ROAD) map.grid[y][x] = TILE.BRIDGE;
        }
    }
}

// Drawbridges: the two-tile spans over the canal, away from the sea piers
function bridgesOver(map, cx) {
    const out = [];
    for (let y = 0; y < map.size; y++) {
        if (map.get(cx, y) === TILE.BRIDGE && map.get(cx + 1, y) === TILE.BRIDGE &&
            map.isRoad(cx - 1, y) && map.isRoad(cx + 2, y)) out.push({ y, cells: [{ x: cx, y }, { x: cx + 1, y }] });
    }
    return out;
}

function placeLandmarks(map, rng, ring) {
    map.fuel = [];
    const mid = (map.size - 1) / 2;
    const inside = (c) => c.x > ring.x0 && c.x < ring.x1 && c.y > ring.y0 && c.y < ring.y1;
    // A landmark needs a straight bit of road with an empty lot to its north,
    // so the building stands behind its pad instead of hiding it
    const spots = map.roadCells().filter(({ x, y }) => map.get(x, y) === TILE.ROAD &&
        map.get(x, y - 1) === TILE.LAND && map.isRoad(x - 1, y) && map.isRoad(x + 1, y) &&
        !map.isRail(x - 1, y) && !map.isRail(x + 1, y));
    rng.shuffle(spots);

    const base = spots.filter(inside).sort((a, b) =>
        Math.hypot(a.x - mid, a.y - mid) - Math.hypot(b.x - mid, b.y - mid))[0];
    if (!base) return false;
    map.base = { pad: base, building: { x: base.x, y: base.y - 1 } };

    // The train stops with its car-carrier beside a crossing; the pad is the
    // road tile just inside the loop
    const stops = map.crossings.filter((c) => {
        const run = map.rail.straightRun(c.s);
        return run.before >= 6 && run.after >= 4;
    });
    if (stops.length === 0) return false;
    const far = (c) => Math.hypot(c.x - base.x, c.y - base.y);
    const crossing = rng.pick(stops.sort((a, b) => far(b) - far(a)).slice(0, 3));
    const pad = { x: crossing.x, y: crossing.y };
    if (crossing.vertical) pad.x += crossing.x === ring.x0 ? 1 : -1;
    else pad.y += crossing.y === ring.y0 ? 1 : -1;
    map.station = { crossing, pad, side: crossing.vertical ? 'v' : 'h' };

    let spacing = 13;
    while (map.fuel.length < 3 && spacing > 3) {
        for (const s of spots) {
            if (map.fuel.length >= 3) break;
            const near = (o) => Math.abs(o.x - s.x) + Math.abs(o.y - s.y) < spacing;
            if (near(base) || near(pad) || map.fuel.some((f) => near(f.pad))) continue;
            map.fuel.push({ pad: s, building: { x: s.x, y: s.y - 1 } });
        }
        spacing -= 2;
    }
    for (const l of [map.base, ...map.fuel]) map.grid[l.building.y][l.building.x] = TILE.BUILDING;

    // Something odd stands on a lot a long way from home
    const odd = spots.filter((s) => map.get(s.x, s.y - 1) === TILE.LAND && far(s) > 14 && !map.isPad(s.x, s.y));
    map.secret = odd.length > 0 ? { x: odd[0].x, y: odd[0].y - 1, id: map.region.id } : null;
    if (map.secret) map.grid[map.secret.y][map.secret.x] = TILE.BUILDING;
    return map.fuel.length === 3;
}

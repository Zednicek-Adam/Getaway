// The Night Mail carries a pirate radio show across six local frequencies.
// The route is linear, but every cleared stop can also be played from a fresh start.
// Segment lengths, street density, fuel use and police sight change with the terrain.
export const REGIONS = [
    { id: 'neon',   dial: '88.1',  color: 0xff638e, sky: 0x201944, par: 18,  weather: 'rain',  job: 'tape' },
    { id: 'harbor', dial: '90.7',  color: 0x4af5df, sky: 0x0d334b, par: 42,  weather: 'foam',  job: 'cargo',
        roads: { segment: [4, 8], bends: 0.26 }, cash: 125, sight: 4, loot: { rocket: 0.08 } },
    { id: 'mesa',   dial: '94.3',  color: 0xffb44e, sky: 0x612b45, par: 64,  weather: 'dust',  job: 'relay',
        roads: { segment: [7, 12], bends: 0.12, spacing: 4, density: 0.22 }, cash: 150, fuel: 1.85, loot: { nitro: 0.16 } },
    { id: 'pines',  dial: '98.5',  color: 0xb7ec68, sky: 0x153031, par: 66,  weather: 'motes', job: 'towers',
        roads: { segment: [3, 6], bends: 0.88, density: 0.23 }, sight: 3, canopy: true, loot: { repair: 0.18 } },
    { id: 'frost',  dial: '102.9', color: 0x87ceff, sky: 0x203762, par: 68, weather: 'snow',  job: 'heist',
        roads: { segment: [5, 9], bends: 0.4, spacing: 4, density: 0.22 }, cash: 150, railSpeed: 135, slipstream: true },
    { id: 'sun',    dial: '107.7', color: 0xff8061, sky: 0x60264a, par: 88, weather: 'sun',   job: 'broadcast',
        roads: { segment: [3, 8], bends: 0.28, spacing: 2, density: 0.29 }, cash: 200, railSpeed: 125, sight: 8, loot: { bomb: 0.18 } },
];

export const CARS = [
    { id: 'comet',  name: 'COMET',   color: 0xff525c, clears: 0, speed: 1,    tank: 100, plates: 3, horn: 1 },
    { id: 'bolt',   name: 'VOLT',    color: 0x39e9ed, clears: 0, speed: 0.86, tank: 75,  plates: 2, horn: 1.24 },
    { id: 'van',    name: 'BOXCAR',  color: 0xffba39, clears: 0, speed: 1.07, tank: 120, plates: 5, horn: 0.72, bombs: 2 },
    { id: 'cab',    name: 'NIGHT OWL', color: 0xd4f064, clears: 2, speed: 0.97, tank: 92, plates: 3, horn: 0.9, stealth: 2 },
    { id: 'rally',  name: 'ALPINE',  color: 0xb794ff, clears: 4, speed: 0.93, tank: 110, plates: 2, horn: 1.12, boost: 1.4 },
    { id: 'ghost',  name: 'AIRWAVE', color: 0xff91cb, clears: 6, speed: 0.9,  tank: 88,  plates: 3, horn: 1.5, ticket: true },
];

export const carTexture = (car, progress) => {
    const idx = CARS.findIndex(c => c.id === car.id);
    if (idx >= 0 && (progress.paint & (1 << idx))) return 'remix-' + car.id;
    return car.id === 'comet' ? 'playerCar' : 'car-' + car.id;
};

export const SECRETS = ['answer', 'encore', 'cat', 'ghost'];
export const MODES = ['story', 'crew', 'rivals', 'arcade'];
export const DUEL_MS = 120000;
export const isTeam = mode => mode === 'crew' || mode === 'rivals';
export const isStory = mode => mode === 'story' || mode === 'crew';

function int(value, max) {
    return Number.isSafeInteger(value) ? Math.max(0, Math.min(value, max)) : 0;
}

// Stamps use one bit per feat. A later fast or clean run can fill in a missing stamp.
export function readProgress(raw) {
    const cleared = int(raw?.cleared, REGIONS.length);
    const cars = [0, 1].map((fallback, i) => {
        const c = raw?.cars?.[i];
        return Number.isInteger(c) && CARS[c]?.clears <= cleared ? c : fallback;
    });
    if (cars[1] === cars[0]) cars[1] = cars[0] === 1 ? 0 : 1;
    return {
        cleared, cars,
        stamps: REGIONS.map((_, i) => i < cleared ? int(raw?.stamps?.[i], 7) | 1 : 0),
        times: REGIONS.map((_, i) => i < cleared ? int(raw?.times?.[i], 86400000) : 0),
        secrets: SECRETS.filter(key => Array.isArray(raw?.secrets) && raw.secrets.includes(key)),
        // A B-side banked in region i unlocks a second finish for car i.
        records: int(raw?.records, 63),
        paint: int(raw?.paint, 63) & int(raw?.records, 63),
        crewBest: int(raw?.crewBest, Number.MAX_SAFE_INTEGER),
        reducedMotion: raw?.reducedMotion === true,
    };
}

export function clearRegion(progress, index, ms, busts) {
    const time = Math.max(1, Math.ceil(ms));
    const previous = progress.cleared;
    const earned = 1 | (busts === 0 ? 2 : 0) | (time <= REGIONS[index].par * 1000 ? 4 : 0);
    progress.cleared = Math.max(previous, index + 1);
    progress.stamps[index] |= earned;
    progress.times[index] = Math.min(progress.times[index] || time, time);
    return { earned, time, reward: CARS.find(c => c.clears > previous && c.clears <= progress.cleared) };
}

export function settingsFor(progress, options = {}) {
    const mode = MODES.includes(options.mode) ? options.mode : 'story';
    const region = int(options.region ?? progress.cleared, Math.min(progress.cleared, REGIONS.length - 1));
    return { region, mode, cars: progress.cars.slice(0, isTeam(mode) ? 2 : 1) };
}

// Distances are in actual road tiles, including winding streets around the track.
// The BFS insertion order is also a stable tie breaker for equally good locations.
export function distances(map, from) {
    const seen = new Map([[keyOf(from), 0]]);
    const queue = [from];
    for (let i = 0; i < queue.length; i++) {
        const p = queue[i];
        const d = seen.get(keyOf(p)) + 1;
        for (const [x, y] of [[p.x - 1, p.y], [p.x + 1, p.y], [p.x, p.y - 1], [p.x, p.y + 1]]) {
            const key = x + ',' + y;
            if (seen.has(key) || !map.isRoad(x, y)) continue;
            seen.set(key, d);
            queue.push({ x, y });
        }
    }
    return seen;
}

export const keyOf = p => p.x + ',' + p.y;
export const at = (p, x, y) => p?.x === x && p?.y === y;
export const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function stop(type, p, payout, heat = 1) {
    return { type, x: p.x, y: p.y, payout, heat };
}

// Missions are on reachable roads. Never use a building, a random pickup or a
// moving target as a prerequisite. Base and platform are explicit destinations.
export function planJob(map, region) {
    const base = map.base.pad;
    const station = map.rail.station.pad;
    const costs = distances(map, base);
    const used = [base, station, ...map.fuelStations.map(s => s.pad)];
    const roads = Array.from(costs.keys(), key => {
        const [x, y] = key.split(',').map(Number);
        return { x, y };
    }).filter(p => !map.isRail(p.x, p.y));
    const choose = (steps, sign = 0, from = base) => {
        const hops = from === base ? costs : distances(map, from);
        const score = p => Math.abs(hops.get(keyOf(p)) - steps) + (sign * (p.x - base.x) < 1 && sign ? 8 : 0)
            + Math.max(0, 6 - Math.min(...used.map(q => distance(p, q)))) * 4;
        const pick = roads.filter(p => !used.some(q => at(q, p.x, p.y)))
            .reduce((a, b) => score(a) <= score(b) ? a : b);
        used.push(pick);
        return pick;
    };
    const home = stop('home', base, 0, 0);
    const vault = stop('vault', station, 1200, 3);
    switch (region.job) {
        case 'tape':
            return [stop('tape', choose(10, 1), 400), home];
        case 'cargo':
            return [stop('crate', choose(16, -1), 350), stop('crate', choose(20, 1), 450), home];
        case 'relay': {
            // Both pumps are safe refuelling points on the longer desert run.
            const pumps = map.fuelStations.map(f => f.pad)
                .sort((a, b) => costs.get(keyOf(a)) - costs.get(keyOf(b)));
            const legs = pumps.slice(0, 2).flatMap(first => {
                const end = choose(19, 0, first);
                const hops = distances(map, first).get(keyOf(end));
                return [stop('battery', first, 250), { ...stop('relay', end, 450), limit: (4 + hops * 0.42) * 1000 }];
            });
            return [...legs, home];
        }
        case 'towers':
            return [stop('tower', choose(18, -1), 300), stop('tower', choose(28), 300),
                stop('tower', choose(21, 1), 400), home];
        case 'heist':
            return [stop('key', choose(22, station.x < base.x ? 1 : -1), 350), vault, home];
        case 'broadcast': {
            const gates = map.rail.crossings.map(i => map.rail.line.cells[i])
                .filter(p => costs.has(keyOf(p))).sort((a, b) => costs.get(keyOf(a)) - costs.get(keyOf(b)));
            // Two distinct crossings, separated even on the fallback layout.
            const second = gates.slice(1).sort((a, b) => distance(b, gates[0]) - distance(a, gates[0]))[0];
            return [stop('switch', gates[0], 500), stop('switch', second, 500), vault,
                stop('tower', choose(23, station.x < base.x ? 1 : -1), 500), stop('air', base, 0, 0)];
        }
        default: return [];
    }
}

// One shared radio job. Tuning a transmitter or cracking a seal persists on a
// bust. Physical cargo stays with its driver and goes back to the last stop.
export class Job {
    constructor(stops) {
        this.stops = stops;
        this.index = 0;
        this.carrier = null;
        this.elapsed = 0;
        this.busts = 0;
        this.deadline = 0;
        this.recovery = null;
    }

    get goal() { return this.recovery ?? this.stops[this.index]; }
    get complete() { return this.index === this.stops.length && this.index > 0; }
    get remaining() { return Math.max(0, this.deadline - this.elapsed); }

    update(delta) {
        this.elapsed += delta;
    }

    // Honks work from two road tiles away. Other stops require actual contact.
    visit(driver, x, y, { horn = false, vault = false } = {}) {
        const goal = this.goal;
        if (!goal || (this.carrier !== null && this.carrier !== driver)) return null;
        if (goal.type === 'tower') {
            if (!horn || distance(goal, { x, y }) > 2) return null;
        } else if (!at(goal, x, y)) return null;
        if (goal.type === 'vault' && !vault) return null;
        if (this.recovery) {
            this.recovery = null;
            this.carrier = driver;
            return { ...goal, bonus: 0 };
        }
        const bonus = goal.limit && this.remaining > 0 ? 750 : 0;
        this.index++;
        this.deadline = this.goal?.limit ? this.elapsed + this.goal.limit : 0;
        // One driver has to bring the final recording back. An idle
        // teammate sitting at the garage cannot complete the job remotely.
        this.carrier = ['tape', 'battery', 'vault'].includes(goal.type) ||
            ['air', 'home'].includes(this.goal?.type) ? driver : null;
        return { ...goal, bonus };
    }

    handoff(from, to) {
        if (from !== this.carrier || to === from || this.complete) return false;
        this.carrier = to;
        return true;
    }

    busted(driver, street) {
        this.busts++;
        if (this.carrier !== driver) return false;
        const cargo = this.stops[this.index - 1]?.type;
        // Don't undo a tuned mast, powered relay or opened vault. The
        // physical recording can be recovered where the driver was hit.
        if (street && ['vault', 'tower', 'relay', 'crate'].includes(cargo)) {
            this.recovery = stop('recover', street, 0, 1);
        } else this.index--;
        this.carrier = null;
        this.deadline = 0;
        return true;
    }
}

import { at, distance, distances, keyOf } from './campaign';

// Optional courier work. A clean delivery banks a record and its paint in
// story mode. Free Ride and Rivals immediately put another tape in play.
export function recordSpots(map, stops) {
    const hops = distances(map, map.base.pad);
    const avoid = [...stops, map.rail.station.pad, ...map.fuelStations.map(f => f.pad)];
    const ranked = map.roads.filter(p => hops.has(keyOf(p)) &&
        !map.isRail(p.x, p.y) && hops.get(keyOf(p)) > 6 &&
        avoid.every(q => distance(p, q) >= 3));
    // Deliveries work in both directions. Spread them out instead of
    // choosing a cluster of dead ends on one side of the loop.
    const choices = [];
    for (const limit of [20, 15, 21, 17, 24]) {
        const score = p => Math.abs(hops.get(keyOf(p)) - limit) +
            3 * choices.reduce((sum, q) => sum + Math.max(0, 15 - distance(p, q)), 0);
        const pool = ranked.filter(p => !choices.includes(p));
        if (!pool.length) break;
        choices.push(pool.reduce((a, b) => score(a) < score(b) ? a : b));
    }
    return choices.map(p => ({ x: p.x, y: p.y, type: 'record' }));
}

export class SideB {
    constructor(spots, mode) {
        this.spots = spots;
        this.round = 0;
        this.repeat = ['arcade', 'rivals', 'daily'].includes(mode);
        this.rivals = mode === 'rivals';
        this.carrier = null;
        this.protectedUntil = 0;
        this.amount = this.repeat ? 900 : 1200;
    }

    get spot() {
        if (this.carrier !== null || !this.spots.length) return null;
        if (!this.repeat && this.round) return null;
        return this.spots[this.round % this.spots.length];
    }

    claim(id, position, now) {
        if (!at(this.spot, position.x, position.y)) return false;
        this.carrier = id;
        this.protectedUntil = now + 1900;
        return true;
    }

    steal(id, separation, now) {
        if (!this.rivals || this.carrier === null || this.carrier === id ||
            separation > 1.65 || now < this.protectedUntil) return false;
        this.carrier = id;
        this.protectedUntil = now + 2100;
        return true;
    }

    deliver(id) {
        if (this.carrier !== id) return 0;
        this.round++;
        this.carrier = null;
        return this.amount;
    }

    drop(id) {
        if (this.carrier !== id) return false;
        this.carrier = null;
        return true;
    }
}

// Unique gates per ride. A U-turn over one switch cannot keep paying out.
// The player must get back onto a road alive to collect the bonus.
export class RailRush {
    constructor() {
        this.gates = new Set();
        this.aboard = false;
    }

    board(index) {
        this.aboard = true;
        this.gates.clear();
        this.gates.add(index);
    }

    gate(index) {
        if (!this.aboard || this.gates.has(index)) return false;
        this.gates.add(index);
        return true;
    }

    get pot() { return this.aboard ? Math.max(0, this.gates.size - 1) * 450 : 0; }

    leave() {
        const pot = this.pot;
        this.aboard = false;
        this.gates.clear();
        return pot;
    }
}

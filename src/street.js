import { TILE_SIZE } from './constants';

// Short, event-driven driving rewards. Time is simulation time, never wall time.
export class Streak {
    constructor() { this.reset(); }

    reset() {
        this.count = 0;
        this.time = 0;
    }

    tick(delta) {
        this.time -= delta;
        if (this.time <= 0) this.reset();
    }

    collect(value) {
        this.count++;
        this.time = 4200;
        return Math.round(value * this.factor);
    }

    get factor() { return this.count >= 8 ? 3 : this.count >= 5 ? 2 : this.count >= 3 ? 1.5 : 1; }
}

export function cashOut(state) {
    // Money taken at speed pays extra. No multiplication of already banked cash.
    const tip = Math.floor(state.carried * [0, 0, 0.1, 0.25, 0.5, 1][state.stars]);
    state.carried += tip;
    return { amount: state.deposit(), tip };
}

// Award a close call only after a pursuer that was converging has passed.
// Tailgating, parking and repeated frames beside the same cop do not farm cash.
export class CloseCalls {
    constructor() { this.units = new WeakMap(); }

    check(unit, car, now) {
        const dx = (unit.visual.x - car.visual.x) / TILE_SIZE;
        const dy = (unit.visual.y - car.visual.y) / TILE_SIZE;
        const d = dx * dx + dy * dy;
        let event = this.units.get(unit);
        if (!event) {
            event = { min: Infinity, closeAt: 0, cooldown: 0 };
            this.units.set(unit, event);
        }
        if (!car.isMoving || !unit.isMoving || unit.stunRemaining || now < event.cooldown) {
            event.min = Infinity;
            return false;
        }
        if (d < 0.55) {
            event.min = Infinity;
            event.cooldown = now + 2500;
        } else if (d < 1.25 && d < event.min && car.direction !== unit.direction) {
            event.min = d;
            event.closeAt = now;
        } else if (d >= 2.25 && event.min < 1.25) {
            event.min = Infinity;
            event.cooldown = now + 4000;
            return now - event.closeAt < 800;
        }
        return false;
    }
}

export class Horn {
    constructor() {
        this.last = -Infinity;
        this.count = 0;
    }

    press(now) {
        if (now - this.last < 100) return null;
        this.count = now - this.last < 600 ? this.count + 1 : 1;
        this.last = now;
        if (this.count === 5) {
            this.count = 0;
            return 'encore';
        }
        return 'horn';
    }
}

// One free splash on entry. A car that stays for a full tank still pays for
// the extra fuel, and a dry car can never be stranded on a pad without cash.
export function passPump(state, pump, now) {
    if (!pump || state.fuel >= state.maxFuel) return 0;
    if (pump.readyAt > now && !state.isOutOfFuel()) return 0;
    pump.readyAt = now + 15000;
    const before = state.fuel;
    state.addFuel(state.maxFuel * 0.35);
    return Math.ceil(state.fuel - before);
}

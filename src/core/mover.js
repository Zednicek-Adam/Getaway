import { DX, DY, DIRS } from './dirs';
import { DIRECTIONS } from '../constants';
import { TurnQueue, DoubleTap, isOpposite, pickMove, steer } from '../turnQueue';
import { CONFIG } from './config';

// Anything that drives tile to tile. `x, y` is the tile it left, `tx, ty` the
// one it's heading for and `t` how far along it is; `px, py` is the
// continuous position in tiles (a tile's centre is at +0.5).

let nextId = 1;

export class Mover {
    constructor(kind, x, y, speed) {
        this.id = nextId++;
        this.kind = kind;
        this.x = this.tx = x;
        this.y = this.ty = y;
        this.t = 0;
        this.moving = false;
        this.dir = DIRECTIONS.RIGHT;
        this.speed = speed;
        this.px = x + 0.5;
        this.py = y + 0.5;
        this.stun = 0;
    }

    // Advance by dt. `choose()` is asked for a direction whenever the car
    // stands on a tile (null = stay put); `arrive()` runs on every tile
    // reached and may return true to stop there.
    drive(dt, speed, choose, arrive) {
        let left = dt * speed;
        for (let guard = 0; guard < 4; guard++) {
            if (!this.moving) {
                const dir = choose();
                if (dir === null || dir === undefined) break;
                this.start(dir);
            }
            const step = Math.min(left, 1 - this.t);
            this.t += step;
            left -= step;
            if (this.t < 1 - 1e-9) break;
            this.x = this.tx;
            this.y = this.ty;
            this.t = 0;
            this.moving = false;
            if (arrive && arrive()) break;
            if (left <= 1e-9) break;
        }
        this.place();
    }

    start(dir) {
        this.dir = dir;
        this.tx = this.x + DX[dir];
        this.ty = this.y + DY[dir];
        this.moving = true;
        this.t = 0;
    }

    place() {
        this.px = this.x + (this.tx - this.x) * this.t + 0.5;
        this.py = this.y + (this.ty - this.y) * this.t + 0.5;
    }

    // Spin round, mid-tile included
    reverse(dir) {
        if (this.moving) {
            [this.x, this.tx] = [this.tx, this.x];
            [this.y, this.ty] = [this.ty, this.y];
            this.t = 1 - this.t;
        }
        this.dir = dir;
    }

    teleport(x, y) {
        this.x = this.tx = x;
        this.y = this.ty = y;
        this.t = 0;
        this.moving = false;
        this.place();
    }

    // The tile the car is mostly on
    get cx() { return Math.floor(this.px); }
    get cy() { return Math.floor(this.py); }

    behind() {
        return { x: this.x - DX[this.dir], y: this.y - DY[this.dir] };
    }

    distTo(o) {
        return Math.hypot(this.px - o.px, this.py - o.py);
    }

    faceOpenRoad(canMove) {
        const open = DIRS.filter(canMove);
        if (open.length > 0) this.dir = open[0];
    }
}

export function roamPick(rng, mover, canMove) {
    const open = DIRS.filter(canMove);
    if (open.length === 0) return null;
    const onward = open.filter((d) => !isOpposite(d, mover.dir));
    return rng.pick(onward.length > 0 ? onward : open);
}

// A driver's car: a person's, or a bot's standing in for one
export class PlayerCar extends Mover {
    constructor(x, y, spec, setup) {
        super('player', x, y, spec.speed);
        this.spec = spec;
        this.index = setup.index;
        this.team = setup.team ?? 'robber';
        this.name = setup.name ?? `P${setup.index + 1}`;
        this.paint = setup.paint ?? 'red';
        this.bot = !!setup.bot;
        this.queue = new TurnQueue(CONFIG.PLAYER.QUEUE_MAX);
        this.tap = new DoubleTap(CONFIG.PLAYER.DOUBLE_TAP_MS);

        this.waiting = true;   // sits still until the first steer
        this.halted = false;   // the brake
        this.fuel = 100;
        this.carried = 0;
        this.lives = CONFIG.PLAYER.LIVES;
        this.armor = 0;
        this.dents = 0;
        this.bombs = 0;
        this.rockets = 0;
        this.nitros = 0;
        this.nitro = 0;        // seconds left on the burn
        this.nitroMeter = 0;   // 0..1, near misses fill it
        this.passes = 0;
        this.riding = false;   // on the rails, between crossings
        this.railWish = -99;   // when a turn onto the rails was last asked for
        this.bump = 0;
        this.invuln = 0;
        this.push = 0;
        this.pumpOwed = 0;
        this.splash = 0;
        this.air = 0;          // seconds left in the air (thrown, or a bridge jump)
        this.airPath = null;
        this.combo = 0;        // links in the chain
        this.comboTime = 0;
        this.out = false;      // no lives left (co-op)
        this.score = 0;        // hot bag / duel money
        this.hasBag = false;
        this.slow = 0;
        this.regen = 0;
        this.honks = [];
    }

    // A direction key. Returns 'uturn' if the car should spin now.
    steer(dir, nowMs) {
        this.waiting = false;
        this.halted = false;
        return steer(this.queue, this.tap, this.dir, dir, nowMs);
    }

    pick(canMove) {
        return pickMove(this.queue, this.dir, canMove);
    }

    get mult() {
        const level = Math.floor(this.combo / CONFIG.COMBO.PER_LEVEL);
        return Math.min(CONFIG.COMBO.MAX, 1 + level * CONFIG.COMBO.STEP);
    }
}

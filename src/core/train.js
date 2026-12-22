import { CONFIG } from './config';

// The train: a head position on the loop, a list of wagons behind it and a
// timetable. The loop itself is in rail.js; what the train does to whatever is
// in its way is the world's business.

const LINE_UP = ['engine', 'coach', 'gold', 'flat', 'coach', 'guard'];
const BOSS_LINE_UP = ['engine', 'coach', 'gold', 'gold', 'turret', 'guard'];

export class Train {
    constructor(map, { boss = false, beaten = false } = {}) {
        this.rail = map.rail;
        this.crossings = map.crossings;
        this.station = map.station;
        this.boss = boss;
        this.wagons = boss ? BOSS_LINE_UP : LINE_UP;
        this.hp = boss && !beaten ? CONFIG.BOSS.HP : 0;
        this.loot = CONFIG.TRAIN.LOOT_PER_LAP;
        this.stopped = 0;     // seconds left at the platform
        this.lap = 0;
        this.away = true;     // it has left the platform and may stop there again
        this.dead = beaten;
        this.v = 0;
        // The engine's nose stops here so the car-carrier lines up with the pad
        const flat = this.wagons.indexOf('flat');
        const offset = flat < 0 ? 0 : (flat + 0.5) * CONFIG.TRAIN.CAR_LEN;
        this.stopAt = this.rail.wrap(this.station.crossing.s + offset);
        this.head = this.rail.wrap(this.stopAt - this.rail.length * 0.45);
        this.closed = new Set(); // indexes of crossings with their barriers down
    }

    get length() {
        return this.wagons.length * CONFIG.TRAIN.CAR_LEN;
    }

    get cruise() {
        if (!this.boss) return CONFIG.TRAIN.SPEED;
        return CONFIG.BOSS.SPEED + (CONFIG.BOSS.HP - this.hp) * CONFIG.BOSS.SPEED_UP;
    }

    // Seconds until it next pulls up at the platform
    eta() {
        if (this.stopped > 0) return 0;
        return this.rail.ahead(this.head, this.stopAt) / this.cruise;
    }

    update(dt) {
        let arrived = false;
        let left = false;
        if (this.dead) {
            this.v = Math.max(0, this.v - dt * 3);
            this.head = this.rail.wrap(this.head + this.v * dt);
        } else if (this.stopped > 0) {
            this.v = 0;
            this.stopped -= dt;
            if (this.stopped <= 0) { this.stopped = 0; left = true; this.away = false; this.lap++; this.loot = CONFIG.TRAIN.LOOT_PER_LAP; }
        } else {
            // Until it's half a lap out, the platform behind it isn't a stop
            const ahead = this.rail.ahead(this.head, this.stopAt);
            if (ahead < this.rail.length * 0.6 && ahead > 3) this.away = true;
            const toStop = this.boss || !this.away ? Infinity : ahead;
            // Pull away gently, brake into the platform
            const limit = Math.max(0.5, Math.min(this.cruise, Math.sqrt(2 * 2.6 * toStop)));
            this.v = Math.min(limit, this.v + dt * 2.2);
            const step = this.v * dt;
            if (toStop <= step + 0.01) {
                this.head = this.stopAt;
                this.stopped = CONFIG.TRAIN.STOP_TIME;
                arrived = true;
            } else {
                this.head = this.rail.wrap(this.head + step);
            }
        }
        this.updateCrossings();
        return { arrived, left };
    }

    updateCrossings() {
        this.closed.clear();
        this.crossings.forEach((c, i) => {
            const toHead = this.rail.ahead(this.head, c.s);
            const sinceHead = this.rail.ahead(c.s, this.head);
            const coming = !this.dead && this.stopped === 0 && toHead < Math.max(2, this.v) * CONFIG.TRAIN.WARN;
            if (coming || sinceHead < this.length + 0.7) this.closed.add(i);
        });
    }

    // Middle of each wagon: { type, s, x, y, angle }
    bodies() {
        return this.wagons.map((type, i) => {
            const s = this.rail.wrap(this.head - (i + 0.5) * CONFIG.TRAIN.CAR_LEN);
            return { type, s, ...this.rail.at(s) };
        });
    }

    // How deep (px, py) is in the train: the wagon index it touches, or -1
    touching(px, py, reach = 0.62) {
        const near = this.rail.nearest(px, py);
        if (near.dist > reach) return -1;
        const back = this.rail.ahead(near.s, this.head);
        if (back > this.length + 0.25 && this.rail.length - back > 0.3) return -1;
        return Math.min(this.wagons.length - 1, Math.floor(Math.min(back, this.length - 0.01) / CONFIG.TRAIN.CAR_LEN));
    }

    get tail() {
        return this.rail.wrap(this.head - this.length);
    }
}

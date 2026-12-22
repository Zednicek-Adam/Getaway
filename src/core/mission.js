import { Mover } from './mover';
import { DIRS, DX, DY } from './dirs';

// A story chapter's to-do list. Each step sets its props up when it starts,
// listens for what the world reports and names the places the HUD arrow
// should point at. Step types:
//   bank    { amount }   put that much away at the safehouse, all told
//   van     {}           ram the prison transport until it opens
//   deliver {}           bring whoever was in it home
//   crates  { n }        pick up n marked crates
//   gold    { n }        pick up n gold bars (off the train)
//   masts   { n }        blow up n radio masts
//   boss    {}           stop Vane's train
//   board   {}           be on the platform when the train is in

export class Mission {
    constructor(world, steps, from = null) {
        this.world = world;
        this.steps = steps;
        this.index = from?.step ?? 0;
        this.count = 0;
        this.masts = [];
        this.passenger = null; // index of the driver carrying the crew member
        this.begin(from?.count);
    }

    get step() {
        return this.steps[this.index] ?? null;
    }

    // Where another go at the chapter picks up: the same job, as far along as
    // it was. Whoever was in the back has to be broken out again, and Vane's
    // train gets mended.
    get resume() {
        const { type } = this.step;
        return type === 'deliver' ? { step: this.index - 1, count: 0 } : { step: this.index, count: type === 'boss' ? 0 : this.count };
    }

    get goal() {
        const s = this.step;
        return s?.amount ?? s?.n ?? 1;
    }

    // Vane's train can only be caught on its own track
    get freeRails() {
        return this.step?.type === 'boss';
    }

    begin(count = 0) {
        const w = this.world;
        const s = this.step;
        this.count = count;
        if (!s) return;
        const left = s.n - count;
        if (s.type === 'van') this.spawnVan();
        if (s.type === 'crates') {
            const placed = [];
            for (let i = 0; i < left; i++) {
                const c = this.spread(placed, 9);
                placed.push(c);
                w.addPickup('crate', c.x, c.y);
            }
        }
        if (s.type === 'masts') {
            for (let i = 0; i < left; i++) this.placeMast();
            for (let i = 0; i < left + 1; i++) w.powerUp('bomb');
        }
        if (s.type === 'gold') w.powerUp('pass');
        w.emit('step', { index: this.index, step: s.type });
    }

    // A free road tile well away from the others already picked
    spread(placed, dist) {
        const w = this.world;
        for (let i = 0; ; i++) {
            const c = w.spotAway(Math.max(0, 8 - Math.floor(i / 10)));
            const clear = placed.every((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) >= dist - i / 10);
            if (clear && w.freeForPickup(c.x, c.y)) return c;
        }
    }

    placeMast() {
        const w = this.world;
        for (let i = 0; i < 400; i++) {
            const c = this.spread(this.masts.map((m) => m.pad), 10);
            const side = DIRS.map((d) => ({ x: c.x + DX[d], y: c.y + DY[d] })).find((o) => w.map.get(o.x, o.y) === 0);
            if (!side) continue;
            this.masts.push({ id: this.masts.length, x: side.x, y: side.y, pad: c, up: true });
            return;
        }
    }

    spawnVan() {
        const w = this.world;
        const s = w.spotAway(12);
        const v = new Mover('van', s.x, s.y, 0);
        v.hp = 3;
        v.mercy = 0;
        v.faceOpenRoad((d) => w.map.isRoad(s.x + DX[d], s.y + DY[d]));
        w.van = v;
    }

    on(event, data = {}) {
        const s = this.step;
        if (!s) return;
        if (event === 'bank' && s.type === 'bank') this.add(data.amount);
        if (event === 'bust' && s.type === 'deliver') {
            // They got them back: do it again
            this.passenger = null;
            this.index--;
            this.begin();
            return;
        }
        if (event === 'van' && s.type === 'van') { this.passenger = data.p.index; this.next(); }
        if (event === 'crate' && s.type === 'crates') this.add(1);
        if (event === 'gold' && s.type === 'gold') this.add(1);
        if (event === 'boss' && s.type === 'boss') this.next();
        if (event === 'blast' && s.type === 'masts') {
            for (const m of this.masts) {
                if (!m.up || Math.hypot(m.x + 0.5 - data.x, m.y + 0.5 - data.y) > Math.max(1.6, data.radius + 0.6)) continue;
                m.up = false;
                this.world.emit('mastDown', { x: m.x + 0.5, y: m.y + 0.5 });
                this.world.crime(1.5);
                this.add(1);
            }
        }
    }

    add(n) {
        this.count += n;
        if (this.count >= this.goal) this.next();
        else this.world.emit('progress', { index: this.index, count: this.count, goal: this.goal });
    }

    next() {
        const done = this.step.type;
        this.index++;
        this.world.emit('stepDone', { step: done });
        this.begin();
    }

    update() {
        const w = this.world;
        const s = this.step;
        if (!s) return;
        if (s.type === 'deliver') {
            const p = w.players[this.passenger] ?? w.players[0];
            if (w.map.isBase(p.cx, p.cy)) this.next();
        }
        // The masts need bombs; never let the street run out of them
        if (s.type === 'masts' && w.countPickups((o) => o.type === 'bomb') < 2) w.powerUp('bomb');
        if (s.type === 'boss' && w.countPickups((o) => o.type === 'rocket') < 2) w.powerUp('rocket');
        if (s.type === 'gold' && !w.perks.has('dutch') && w.countPickups((o) => o.type === 'pass') < 2) w.powerUp('pass');
        if (s.type === 'board') {
            const p = w.train.dead ? this.onPlatform() : w.boarding();
            if (p) {
                if (p.carried > 0) w.bankMoney(p);
                w.finish('cleared', { p: p.index });
            }
        }
    }

    onPlatform() {
        const pad = this.world.map.station.pad;
        return this.world.players.find((p) => !p.out && p.cx === pad.x && p.cy === pad.y);
    }

    // Where the arrow points: [{ x, y }], nearest is used
    markers() {
        const w = this.world;
        const s = this.step;
        if (!s) return [];
        const at = (c) => ({ x: c.x + 0.5, y: c.y + 0.5 });
        switch (s.type) {
            case 'bank': return w.players.some((p) => p.carried > 0 && w.wallet && p.carried + this.count >= this.goal) ? [at(w.map.base.pad)] : [];
            case 'van': return w.van ? [{ x: w.van.px, y: w.van.py }] : [];
            case 'deliver': return [at(w.map.base.pad)];
            case 'crates': return [...w.pickups.values()].filter((p) => p.type === 'crate').map(at);
            case 'gold': {
                const bars = [...w.pickups.values()].filter((p) => p.type === 'gold').map(at);
                if (bars.length > 0) return bars;
                const t = w.train.rail.at(w.train.tail);
                return [{ x: t.x, y: t.y }];
            }
            case 'masts': return this.masts.filter((m) => m.up).map(at);
            case 'boss': { const t = w.train.rail.at(w.train.tail); return [{ x: t.x, y: t.y }]; }
            case 'board': return [at(w.map.station.pad)];
            default: return [];
        }
    }
}


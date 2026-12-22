import { CONFIG } from './config';
import { makeRng } from './rng';

// Free run's odd jobs. Now and then one of the crew rings with something worth
// money: do it any time before the train leaves and the pay goes straight into
// the bank. There's no penalty for ignoring them.
//
// `count` reads how far along the world is, and the job starts from whatever
// that was when the phone rang. `live` jobs look at this moment instead.
export const JOBS = [
    { id: 'wreck', who: 'fuse', n: 2, pay: 400, count: (w) => w.run.policeDestroyed },
    { id: 'smash', who: 'fuse', n: 4, pay: 300, count: (w) => w.run.smashed },
    { id: 'shave', who: 'mags', n: 3, pay: 300, count: (w) => w.run.nearMisses },
    { id: 'combo', who: 'mags', n: 20, pay: 350, live: true, count: (w) => Math.max(0, ...w.players.map((p) => p.combo)) },
    { id: 'race', who: 'dutch', n: 1, pay: 400, count: (w) => w.run.trainsBeaten },
    { id: 'lure', who: 'dutch', n: 1, pay: 600, count: (w) => w.run.railroaded },
    { id: 'gold', who: 'dutch', n: 2, pay: 400, count: (w) => w.run.gold, start: (w) => w.powerUp('pass') },
    { id: 'courier', who: 'echo', n: 1, pay: 300, count: (w) => w.run.diamondsStolen },
    { id: 'heat', who: 'echo', n: 20, pay: 450, count: (w) => Math.floor(w.jobs.hot) },
    { id: 'jump', who: 'mags', n: 1, pay: 500, count: (w) => w.run.jumps, when: (w) => w.map.bridges.length > 0 },
];

export class Jobs {
    constructor(world) {
        this.world = world;
        // Its own dice, so the rest of the world rolls the same with or without it
        this.rng = makeRng(world.seed ^ 0x2f6e2b1);
        this.deck = [];
        this.now = null;    // { id, who, n, pay, done }
        this.wait = CONFIG.JOBS.FIRST;
        this.hot = 0;       // seconds spent at three stars or more
    }

    draw() {
        const w = this.world;
        if (this.deck.length === 0) this.deck = this.rng.shuffle(JOBS.filter((j) => !j.when || j.when(w)));
        const job = this.deck.pop();
        this.from = job.live ? 0 : job.count(w);
        this.age = 0;
        this.now = { id: job.id, who: job.who, n: job.n, pay: Math.round((job.pay * w.payRate) / 50) * 50, done: 0 };
        job.start?.(w);
        w.emit('job', { id: job.id, who: job.who });
    }

    update(dt) {
        const w = this.world;
        if (w.stars >= 3) this.hot += dt;
        if (!this.now) {
            this.wait -= dt;
            if (this.wait <= 0) this.draw();
            return;
        }
        const job = JOBS.find((j) => j.id === this.now.id);
        this.age += dt;
        this.now.done = Math.min(job.n, job.count(w) - this.from);
        if (this.now.done >= job.n) {
            const { id, who, pay } = this.now;
            w.wallet.bank += pay;
            w.run.banked += pay;
            w.run.jobs++;
            w.emit('jobDone', { id, who, pay });
            this.rest();
        } else if (this.age > CONFIG.JOBS.PATIENCE && this.now.done <= 0) this.rest();
    }

    rest() {
        this.now = null;
        this.wait = CONFIG.JOBS.REST;
    }
}

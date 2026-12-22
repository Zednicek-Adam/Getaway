import { World } from '../core/world';
import { REGIONS } from '../core/regions';
import { CHAPTERS, crewBefore } from '../core/story';
import { CONFIG } from '../core/config';
import { randomSeed } from '../core/rng';
import { stockUpgrades } from '../garage';
import { newRunStats } from '../bests';
import { money } from '../ui/dom';
import { t } from '../i18n';
import { dailySeed } from '../daily';

// One sitting: a story chapter, a free run down as much of the line as it
// lasts, or a versus round. It makes the worlds, carries the run from one to
// the next and tells the HUD what to aim for.
//
// setup: { mode, chapter, region, players: [{ car, paint, team, name, bot }],
//          locals: [world index of each driver on this screen], seed,
//          daily: the day, on today's train }

export class Session {
    constructor(setup, checkpoint = null) {
        this.setup = setup;
        this.mode = setup.mode;
        this.locals = setup.locals ?? [0];
        this.stop = setup.mode === 'story' ? setup.chapter : REGIONS.findIndex((r) => r.id === setup.region);
        this.legs = 0;
        this.checkpoint = checkpoint;
        this.wallet = checkpoint ? { bank: checkpoint.bank, upgrades: { ...checkpoint.upgrades } } : { bank: 0, upgrades: stockUpgrades() };
        this.run = newRunStats();
        this.carry = null;
        this.build(setup.seed ?? this.freshSeed());
    }

    get chapter() { return this.mode === 'story' ? CHAPTERS[this.setup.chapter] : null; }
    get region() { return REGIONS[this.stop % REGIONS.length]; }

    // What it takes to make this same world somewhere else (an online guest)
    get recipe() {
        const story = this.mode === 'story';
        return {
            mode: this.mode, region: this.region.id, seed: this.seed, stop: this.stop,
            players: this.setup.players.map((p) => ({ ...p, bot: !!p.bot })),
            steps: story ? this.chapter.steps : null,
            from: story ? this.setup.from ?? null : null,
            maxStars: story ? this.chapter.maxStars ?? 5 : 5,
            perks: story ? crewBefore(this.setup.chapter) : [],
            payRate: 1 + (this.mode === 'line' ? CONFIG.LINE.PAY_STEP * this.stop : 0),
        };
    }

    // Today's train is the same for everyone at every stop
    freshSeed() { return this.setup.daily ? dailySeed(this.setup.daily, this.legs) : randomSeed(); }

    build(seed) {
        this.seed = seed;
        const w = this.world = new World({ ...this.recipe, wallet: this.wallet, lives: this.mode === 'story' ? CONFIG.PLAYER.STORY_LIVES : CONFIG.PLAYER.LIVES });
        w.legs = this.legs;
        if (this.mode === 'line') w.run = this.run;
        else this.run = w.run;
        this.carry?.forEach((c, i) => Object.assign(w.players[i], c, { fuel: w.tank(w.players[i]) }));
    }

    // On to the next stop with whatever is in the boot
    nextStop() {
        const keep = ['lives', 'armor', 'bombs', 'rockets', 'nitros', 'nitroMeter', 'out'];
        this.carry = this.world.players.map((p) => Object.fromEntries(keep.map((k) => [k, p[k]])));
        // A partner who was out gets back in at the next station
        this.carry.forEach((c) => { if (c.out) { c.out = false; c.lives = 1; } });
        this.stop++;
        this.legs++;
        this.build(this.freshSeed());
    }

    canShop(p) {
        if (p.team !== 'robber' || this.mode === 'hotbag' || p.out) return false;
        const pad = this.world.map.base.pad;
        return Math.hypot(p.px - pad.x - 0.5, p.py - pad.y - 0.5) < CONFIG.GARAGE.REACH;
    }

    objective(index) {
        const w = this.world;
        const p = w.players[index];
        if (this.mode === 'story') {
            const s = w.mission.step;
            if (!s) return null;
            const goal = w.mission.goal;
            const key = s.type === 'board' && w.train.dead ? 'step.boardFree' : `step.${s.type}`;
            const text = t(key, { goal: money(goal), name: t(`name.${this.chapter.crew ?? 'mags'}`) });
            const count = s.type === 'bank' ? `${money(w.mission.count)}` : s.n ? `${w.mission.count}/${s.n}` : s.type === 'boss' ? `${CONFIG.BOSS.HP - w.train.hp}/${CONFIG.BOSS.HP}` : '';
            return { text, count };
        }
        if (this.mode === 'line') {
            const fare = w.fare();
            return w.wallet.bank >= fare ? { text: t('step.lineBoard'), count: money(fare) } : { text: t('step.lineBank', { goal: money(fare) }), count: '' };
        }
        if (this.mode === 'duel') return { text: p.team === 'cop' ? t('duo.duel.text', { goal: money(CONFIG.DUEL.GOAL), n: CONFIG.DUEL.BUSTS }) : t('step.bank', { goal: money(CONFIG.DUEL.GOAL) }), count: '' };
        return { text: t('duo.hotbag.text'), count: '' };
    }

    // World positions the arrow, the beams and the minimap point at
    markers(index) {
        const w = this.world;
        const p = w.players[index];
        const mid = (c) => ({ x: c.x + 0.5, y: c.y + 0.5 });
        if (this.mode === 'story') {
            const m = w.mission.markers();
            // Nothing in particular to chase, but money worth taking home
            if (m.length === 0 && w.mission.step?.type === 'bank' && p.carried >= 500) return [mid(w.map.base.pad)];
            return m;
        }
        if (this.mode === 'line') {
            const fare = w.fare();
            if (w.wallet.bank >= fare) return [mid(w.map.station.pad)];
            return p.carried > 0 && p.carried + w.wallet.bank >= Math.min(fare, w.wallet.bank + 600) ? [mid(w.map.base.pad)] : [];
        }
        if (this.mode === 'duel') {
            const robber = w.players.find((o) => o.team === 'robber');
            if (p.team === 'cop') return [{ x: robber.px, y: robber.py }];
            return p.carried > 0 ? [mid(w.map.base.pad)] : [];
        }
        const holder = w.players.find((o) => o.hasBag);
        if (holder === p) return [];
        return holder ? [{ x: holder.px, y: holder.py }] : w.bag ? [mid(w.bag)] : [];
    }
}

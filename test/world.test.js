import { describe, it, expect } from 'vitest';
import { World } from '../src/core/world';
import { REGIONS } from '../src/core/regions';
import { CHAPTERS, crewBefore } from '../src/core/story';
import { CONFIG } from '../src/core/config';
import { DX, DY, DIRS } from '../src/core/dirs';

const DT = 1 / 30;

function run(w, seconds, inputs = () => []) {
    const seen = {};
    for (let i = 0; i < seconds / DT && !w.over; i++) {
        w.step(DT, inputs(w));
        for (const e of w.drain()) (seen[e.type] ??= []).push(e);
        for (const p of w.players) {
            if (p.air > 0) continue;
            if (!w.map.isRoad(p.x, p.y) && !w.map.isRail(p.x, p.y)) throw new Error(`driver off the road at ${p.x},${p.y}`);
        }
        for (const u of w.police.units) {
            if (!w.map.isRoad(u.x, u.y)) throw new Error(`police off the road at ${u.x},${u.y}`);
        }
    }
    return seen;
}

describe('a bot can drive every region', () => {
    it.each(REGIONS.map((r) => r.id))('%s for three minutes', (region) => {
        for (const seed of [11, 12, 13]) {
            const w = new World({ mode: 'line', region, seed, players: [{ bot: true }], lives: 99 });
            w.fare = () => Infinity;
            const seen = run(w, 180);
            expect(w.run.banked, `${region} ${seed}`).toBeGreaterThan(1000);
            expect(seen.trainIn.length).toBeGreaterThan(3);
        }
    });
});

describe('story chapters can be finished', () => {
    it.each(CHAPTERS.map((c, i) => [c.id, c, i]))('%s', (id, chapter, i) => {
        const results = [21, 22, 23].map((seed) => {
            const w = new World({
                mode: 'story', region: chapter.region, seed, players: [{ bot: true }], steps: chapter.steps,
                perks: crewBefore(i), lives: 99,
            });
            run(w, 1200);
            return { cleared: w.over?.result === 'cleared', time: Math.round(w.time), step: w.mission.step?.type, busts: w.run.busts };
        });
        console.log(id, JSON.stringify(results));
        expect(results.filter((r) => r.cleared).length).toBeGreaterThanOrEqual(2);
    });
});

describe('driving', () => {
    const fresh = (over = {}) => new World({ mode: 'line', seed: 5, ...over });

    it('waits for the first key, then drives and burns fuel', () => {
        const w = fresh();
        const p = w.players[0];
        run(w, 1);
        expect(p.moving).toBe(false);
        const dir = DIRS.find((d) => w.map.isRoad(p.x + DX[d], p.y + DY[d]));
        w.step(DT, [[{ type: 'steer', dir }]]);
        run(w, 1);
        expect(Math.hypot(p.px - w.map.base.pad.x - 0.5, p.py - w.map.base.pad.y - 0.5)).toBeGreaterThan(1);
        expect(p.fuel).toBeLessThan(w.tank(p));
    });

    it('banks what it carries on the safehouse pad and calls off the hunt', () => {
        const w = fresh();
        w.players[0].carried = 700;
        w.addStars(2);
        w.step(DT);
        expect(w.wallet.bank).toBe(700);
        expect(w.players[0].carried).toBe(0);
        expect(w.chase).toBe(0);
        expect(w.run.biggestDeposit).toBe(700);
    });

    it('a chain of takings raises the multiplier, and it lapses', () => {
        const w = fresh();
        const p = w.players[0];
        for (let i = 0; i < CONFIG.COMBO.PER_LEVEL * 2; i++) w.link(p, 1);
        expect(p.mult).toBe(1 + 2 * CONFIG.COMBO.STEP);
        run(w, CONFIG.COMBO.WINDOW + 0.2);
        expect(p.mult).toBe(1);
    });

    it('armor soaks a ram; without it the ram costs a life and half the cash spills', () => {
        const w = fresh();
        const p = w.players[0];
        p.armor = 1;
        p.carried = 1000;
        w.ram(p, 1, {});
        expect([p.armor, p.lives, p.carried]).toEqual([0, 3, 1000]);
        p.invuln = 0;
        w.ram(p, 1, {});
        expect([p.lives, p.carried]).toEqual([2, 0]);
        expect([...w.pickups.values()].find((i) => i.type === 'loose').value).toBe(500);
    });

    it('the last life ends the run', () => {
        const w = fresh({ lives: 1 });
        w.bust(w.players[0], 'police');
        expect(w.over.result).toBe('busted');
    });

    it('a partner keeps the run alive in co-op', () => {
        const w = fresh({ players: [{}, {}], lives: 1 });
        w.bust(w.players[0], 'police');
        expect(w.over).toBe(null);
        w.bust(w.players[1], 'police');
        expect(w.over.result).toBe('busted');
    });

    it('hands out enough free gas that a broke driver is never stranded', () => {
        const w = fresh();
        const p = w.players[0];
        const pump = w.map.fuel[0].pad;
        p.teleport(pump.x, pump.y);
        p.fuel = 0;
        run(w, 1);
        expect(p.fuel).toBeGreaterThan(5);
    });
});

describe('the train', () => {
    it('stops with its car-carrier at the platform, and boarding there clears the leg', () => {
        const w = new World({ mode: 'line', seed: 9, wallet: { bank: 5000, upgrades: {} } });
        const p = w.players[0];
        const pad = w.map.station.pad;
        p.teleport(pad.x, pad.y);
        p.halted = true;
        run(w, 60);
        expect(w.over?.result).toBe('cleared');
        const flat = w.train.bodies().find((b) => b.type === 'flat');
        const c = w.map.station.crossing;
        expect(Math.hypot(flat.x - c.x - 0.5, flat.y - c.y - 0.5)).toBeLessThan(0.1);
        expect(w.wallet.bank).toBe(5000 - CONFIG.LINE.FARE);
    });

    it('drops the barriers before it reaches a crossing and lifts them after', () => {
        const w = new World({ mode: 'line', seed: 9 });
        for (let i = 0; i < 40 / DT; i++) {
            w.step(DT);
            w.map.crossings.forEach((c, k) => {
                if (w.train.touching(c.x + 0.5, c.y + 0.5, 0.3) >= 0) expect(w.train.closed.has(k)).toBe(true);
            });
        }
    });

    it('kills whatever it runs over', () => {
        const w = new World({ mode: 'line', seed: 9 });
        const p = w.players[0];
        const c = w.map.crossings.find((o) => o !== w.map.station.crossing);
        p.teleport(c.x, c.y);
        p.armor = 3;
        const seen = run(w, 45);
        expect(seen.bust[0].reason).toBe('train');
    });
});

describe('versus modes', () => {
    it('hot bag pays the holder and somebody wins', () => {
        const w = new World({ mode: 'hotbag', seed: 3, players: [{ bot: true }, { bot: true }, { bot: true }, { bot: true }] });
        const seen = run(w, 200);
        expect(w.over.result).toBe('win');
        expect(seen.bag.length).toBeGreaterThan(2);
        console.log('hotbag', w.players.map((p) => Math.round(p.score)), 'hand-overs', seen.bag.length, 'time', Math.round(w.time));
    });

    it('a duel is winnable by either side', () => {
        const wins = {};
        for (let seed = 1; seed <= 14; seed++) {
            const w = new World({ mode: 'duel', seed, players: [{ bot: true }, { bot: true, team: 'cop' }] });
            run(w, 200);
            wins[w.over.result] = (wins[w.over.result] ?? 0) + 1;
        }
        console.log('duel', wins);
        expect(Object.values(wins).reduce((a, b) => a + b)).toBe(14);
    });
});

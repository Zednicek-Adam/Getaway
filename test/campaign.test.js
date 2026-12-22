import { describe, expect, it } from 'vitest';
import { CARS, Job, REGIONS, clearRegion, distances, keyOf, planJob, readProgress, settingsFor } from '../src/campaign';
import { Run } from '../src/run';
import { loadSave } from '../src/storage';
import { MapManager } from '../src/managers/MapManager';
import { RailLine } from '../src/railway';
import { cashOut, CloseCalls, crossingThreat, Horn, passPump, Streak } from '../src/street';

const memory = () => {
    const data = new Map();
    return { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) };
};

function validateJob(map, region) {
    const goals = planJob(map, region);
    const reachable = distances(map, map.base.pad);
    expect(map.rail.station).toBeTruthy();
    expect(map.rail.crossings.length).toBeGreaterThanOrEqual(5);
    expect(map.fuelStations.length).toBe(3);
    expect(goals.length).toBeGreaterThanOrEqual(2);
    expect(goals.at(-1)).toMatchObject(map.base.pad);
    for (const goal of goals) expect(reachable.has(keyOf(goal))).toBe(true);
    for (const index of map.rail.crossings) expect(reachable.has(keyOf(map.rail.line.cells[index]))).toBe(true);
    const job = new Job(goals);
    for (const goal of goals) {
        expect(job.visit(0, -1, -1)).toBeNull();
        if (['tower', 'vault'].includes(goal.type)) expect(job.visit(0, goal.x, goal.y)).toBeNull();
        expect(job.visit(0, goal.x, goal.y, { horn: true, vault: true })).toMatchObject(goal);
    }
    expect(job.complete).toBe(true);
}

describe('rail signals', () => {
    const road = { isRail: () => false, isRoad: () => true, isCrossing: x => x === 7 };
    const car = x => ({ isMoving: true, gridX: x, targetX: x + 1, gridY: 2, targetY: 2,
        moveTimer: 0.5, moveConfig: { duration: 200 } });
    const rail = {
        line: { indexOf: () => 85 }, occupied: new Set(), isCrossingIndexClosed: () => true,
        run: { msUntilArrival: () => 810 },
    };

    it('warns at four tiles, estimating danger from the actual fractional approach', () => {
        expect(crossingThreat(car(2), road, rail)).toBeNull();
        expect(crossingThreat(car(3), road, rail)).toEqual({ index: 85, steps: 4, imminent: false });
        expect(crossingThreat(car(4), road, rail).imminent).toBe(true);
        expect(crossingThreat(car(5), road, rail).imminent).toBe(false);
        expect(crossingThreat(car(6), road, { ...rail, occupied: new Set([85]) }).imminent).toBe(true);
    });

    it('ignores open gates, stops, turns behind a wall and cars riding the rails', () => {
        const c = car(5);
        expect(crossingThreat(c, road, { ...rail, isCrossingIndexClosed: () => false })).toBeNull();
        expect(crossingThreat({ ...c, isMoving: false }, road, rail)).toBeNull();
        expect(crossingThreat(c, { ...road, isRoad: x => x !== 6 }, rail)).toBeNull();
        expect(crossingThreat(c, { ...road, isRail: () => true }, rail)).toBeNull();
    });
});

describe('radio campaign', () => {
    it('helps a busted rival catch up without overwriting stronger equipment or aiding a solo player', () => {
        const run = new Run({ mode: 'rivals' }, memory());
        const [one, two] = run.states;
        one.armor = one.bombs = one.nitros = 0;
        two.armor = two.bombs = two.nitros = 2;
        run.resupply(one);
        run.resupply(two);
        expect(one).toMatchObject({ armor: 2, bombs: 1, nitros: 1 });
        expect(two).toMatchObject({ armor: 2, bombs: 2, nitros: 2 });
        const solo = new Run({}, memory());
        const driver = solo.states[0];
        driver.armor = driver.bombs = driver.nitros = 0;
        solo.resupply(driver);
        expect(driver).toMatchObject({ armor: 1, bombs: 0, nitros: 0 });
    });

    it.each(REGIONS)('generates a completable job in $id', region => {
        for (let n = 0; n < 3; n++) {
            const map = new MapManager(null, 50, 50, region);
            map.generate();
            validateJob(map, region);
        }
    });
    it('can play every chapter on the emergency layout', () => {
        const map = new MapManager(null, 50, 50);
        map.generateProceduralMap = () => {
            map.playerSpawnPoint = { x: 25, y: 25 };
            map.rail.line = new RailLine(50, 50);
            map.generateFallbackMap();
        };
        map.generate();
        REGIONS.forEach(r => validateJob(map, r));
    });

    it('a passenger cannot deliver a tape a teammate is still carrying', () => {
        const job = new Job([{ x: 5, y: 6, type: 'tape' }, { x: 3, y: 4, type: 'home' }]);
        job.visit(0, 5, 6);
        expect(job.busted(1)).toBe(false);
        expect(job.visit(1, 3, 4)).toBeNull();
        expect(job.busted(0)).toBe(true);
        expect(job.index).toBe(0);
        job.visit(1, 5, 6);
        job.visit(1, 3, 4);
        expect(job.complete).toBe(true);
    });

    it('an expired battery misses the bonus but never deadlocks the route', () => {
        for (const delay of [999, 1000, 1001]) {
            const job = new Job([{ x: 1, y: 2, type: 'battery' }, { x: 2, y: 2, type: 'relay', limit: 1000 }]);
            job.visit(0, 1, 2);
            job.update(delay);
            expect(job.visit(0, 2, 2).bonus).toBe(delay < 1000 ? 750 : 0);
            expect(job.complete).toBe(true);
        }
    });

    it('keeps medals and best splits without lowering a later checkpoint', () => {
        const p = readProgress();
        clearRegion(p, 0, 100000, 0);
        expect(p.stamps[0]).toBe(3);
        expect(clearRegion(p, 1, 25000, 1).reward).toBe(CARS[3]);
        clearRegion(p, 0, 17000, 1);
        clearRegion(p, 0, 23000, 1);
        expect(p.stamps[0]).toBe(7);
        expect(p.cleared).toBe(2);
        expect(p.times[0]).toBe(17000);
        expect(readProgress(p)).toEqual(p);
    });

    it('validates saved cars, secrets, time and route bounds', () => {
        const p = readProgress({ cleared: 2, cars: [4, 4], stamps: [999, -5], times: [12, 'garbage'],
            secrets: ['cat', 'evil', 'cat'], reducedMotion: 'no' });
        expect(p.cars).toEqual([0, 1]);
        expect(p.secrets).toEqual(['cat']);
        expect(p.times.slice(0, 2)).toEqual([12, 0]);
        expect(p.stamps.slice(0, 2)).toEqual([7, 1]);
        expect(settingsFor(p, { region: 13, mode: 'x' })).toEqual({ mode: 'story', region: 2, cars: [0] });
    });
});

describe('run boundaries', () => {
    it('records only once across chapters and starts a fresh wallet on replay', () => {
        const store = memory();
        const run = new Run({}, store);
        run.states[0].pickupMoney();
        run.clear({ elapsed: 15000, busts: 0 });
        run.advance();
        expect(run.states[0].banked).toBe(100);
        expect(run.states[0].stars).toBe(0);
        expect(loadSave(store).runsPlayed).toBe(0);
        expect(run.finish().rank).toBe(1);
        expect(run.finish()).toBe(null);
        run.name('TAPE');
        const replay = new Run({}, store);
        expect(replay.states[0].banked).toBe(0);
        expect(replay.index).toBe(1);
        expect(replay.save.topRuns[0].name).toBe('TAPE');
        expect(replay.save.runsPlayed).toBe(1);
    });
    it('shares lives and wallet but leaves heat and inventory per driver', () => {
        const store = memory();
        const run = new Run({ mode: 'crew' }, store);
        const [a, b] = run.states;
        a.pickupMoney();
        b.onCaught();
        expect(a.lives).toBe(4);
        expect(a.stars).toBe(1);
        expect(b.stars).toBe(0);
        a.deposit();
        expect(b.banked).toBe(100);
        expect(b.moveDuration).toBeLessThan(a.moveDuration);
        expect(run.finish().score).toBe(100);
        expect(loadSave(store).topRuns).toEqual([]);
        expect(loadSave(store).progress.crewBest).toBe(100);
    });
    it('keeps match scores separate and ignores unbanked cash', () => {
        const store = memory();
        const run = new Run({ mode: 'rivals' }, store);
        const [a, b] = run.states;
        a.pickupMoney();
        b.pickupDiamond();
        a.deposit();
        expect(b.banked).toBe(0);
        expect(run.finish()).toEqual({ winner: 1, scores: [100, 0] });
        expect(loadSave(store).runsPlayed).toBe(0);
    });
});

describe('street rewards', () => {
    it('caps streaks, drops them on timeout, and applies heat once to the deposit', () => {
        const s = new Streak();
        for (let i = 0; i < 10; i++) s.collect(100);
        expect(s.collect(100)).toBe(300);
        s.tick(4200);
        expect(s.collect(100)).toBe(100);
        const player = new Run({}, memory()).states[0];
        player.carried = 100;
        player.stars = 5;
        expect(cashOut(player)).toEqual({ amount: 200, tip: 100 });
        expect(cashOut(player).amount).toBe(0);
        expect(player.run.banked).toBe(200);
    });
    it('splash fuel has a cooldown and a dry car can still escape', () => {
        const state = new Run({}, memory()).states[0];
        const pump = {};
        state.fuel = 30;
        expect(passPump(state, pump, 0)).toBe(35);
        expect(passPump(state, pump, 10000)).toBe(0);
        state.fuel = 0;
        expect(passPump(state, pump, 12000)).toBe(35);
    });
    it('encore needs five deliberate honks', () => {
        const h = new Horn();
        expect([0, 50, 300, 500, 700, 900].map(n => h.press(n))).toEqual(['horn', null, 'horn', 'horn', 'horn', 'encore']);
    });
    it('rewards a near pass once, not lingering contact', () => {
        const c = new CloseCalls();
        const car = { visual: { x: 0, y: 0 }, isMoving: true, direction: 1 };
        const unit = { visual: { x: 64, y: 0 }, isMoving: true, direction: 3 };
        expect(c.check(unit, car, 0)).toBe(false);
        unit.visual.x = 100;
        expect(c.check(unit, car, 300)).toBe(true);
        expect(c.check(unit, car, 600)).toBe(false);
    });
});

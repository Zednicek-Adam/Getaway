import { describe, expect, it } from 'vitest';
import { SideB, RailRush, recordSpots } from '../src/sideB';
import { CARS, Job, REGIONS, carTexture, distances, keyOf, planJob, readProgress } from '../src/campaign';
import { Run } from '../src/run';
import { MapManager } from '../src/managers/MapManager';
import { loadSave } from '../src/storage';

const spots = [{ x: 2, y: 1 }, { x: 8, y: 4 }];

describe('B-sides and contested deliveries', () => {
    it.each(REGIONS)('reserves real, drivable side streets in $id', region => {
        const map = new MapManager(null, 50, 50, region);
        map.generate();
        const job = planJob(map, region);
        const points = recordSpots(map, job);
        expect(points.length).toBeGreaterThan(0);
        const hops = distances(map, map.base.pad);
        for (const p of points) {
            expect(hops.get(keyOf(p))).toBeGreaterThan(6);
            expect(job.some(s => keyOf(s) === keyOf(p))).toBe(false);
            expect(map.isRail(p.x, p.y)).toBe(false);
        }
        expect(new Set(points.map(keyOf)).size).toBe(points.length);
    });

    it('can only bank a record once per story leg, even with two drivers', () => {
        const b = new SideB(spots, 'crew');
        expect(b.claim(0, spots[1], 0)).toBe(false);
        expect(b.claim(0, spots[0], 0)).toBe(true);
        expect(b.claim(1, spots[0], 0)).toBe(false);
        expect(b.steal(1, 0, 10000)).toBe(false);
        expect(b.drop(1)).toBe(false);
        expect(b.deliver(1)).toBe(0);
        expect(b.drop(0)).toBe(true);
        expect(b.spot).toEqual(spots[0]);
        expect(b.claim(1, spots[0], 12000)).toBe(true);
        expect(b.deliver(1)).toBe(1200);
        expect(b.deliver(1)).toBe(0);
        expect(b.spot).toBeNull();
    });

    it('keeps the tape contested, protects a fresh steal and moves the next delivery', () => {
        const b = new SideB(spots, 'rivals');
        expect(b.claim(1, spots[0], 400)).toBe(true);
        expect(b.steal(0, 1, 2200)).toBe(false);
        expect(b.steal(0, 1.8, 2600)).toBe(false);
        expect(b.steal(0, 1.6, 2600)).toBe(true);
        expect(b.steal(1, 1.6, 2700)).toBe(false);
        expect(b.steal(1, 1.6, 4700)).toBe(true);
        expect(b.deliver(1)).toBe(900);
        expect(b.spot).toEqual(spots[1]);
        expect(b.claim(0, spots[1], 8100)).toBe(true);
        expect(b.deliver(0)).toBe(900);
        expect(b.spot).toEqual(spots[0]);
    });

    it('saves the paint only when earned and ignores unowned finishes', () => {
        const store = { getItem() { return this.value; }, setItem(k, v) { this.value = v; } };
        const run = new Run({}, store);
        expect(carTexture(CARS[0], run.progress)).toBe('playerCar');
        expect(run.collectRecord()).toEqual(CARS[0]);
        expect(run.collectRecord()).toBeNull();
        expect(carTexture(CARS[0], loadSave(store).progress)).toBe('remix-comet');
        expect(readProgress({ paint: 63, records: 5 }).paint).toBe(5);
        const duel = new Run({ mode: 'rivals' }, null);
        expect(duel.collectRecord()).toBeNull();
    });

    it('lets either driver recover the transmitter without repeating the heist or its payout', () => {
        const job = new Job([{ x: 2, y: 1, type: 'vault', payout: 1200 },
            { x: 8, y: 8, type: 'tower' }, { x: 1, y: 2, type: 'air' }]);
        expect(job.visit(0, 2, 1, { vault: true }).payout).toBe(1200);
        expect(job.busted(0, spots[1])).toBe(true);
        expect(job.goal).toMatchObject({ type: 'recover', x: 8, y: 4 });
        expect(job.visit(0, 8, 8, { horn: true })).toBeNull();
        expect(job.visit(1, 8, 4)).toMatchObject({ payout: 0, bonus: 0 });
        expect(job.goal.type).toBe('tower');
        expect(job.carrier).toBe(1);
        expect(job.visit(1, 8, 8, { horn: true })).toBeTruthy();
        expect(job.busted(1, spots[0])).toBe(true);
        expect(job.goal.type).toBe('recover');
        job.visit(0, 2, 1);
        job.visit(0, 1, 2);
        expect(job.complete).toBe(true);
    });

    it('only lets the carrier hand over a job, and puts it back after a bust', () => {
        const job = new Job([{ x: 3, y: 4, type: 'tape' }, { x: 1, y: 2, type: 'home' }]);
        expect(job.handoff(0, 1)).toBe(false);
        job.visit(0, 3, 4);
        expect(job.handoff(1, 0)).toBe(false);
        expect(job.handoff(0, 1)).toBe(true);
        expect(job.visit(0, 1, 2)).toBeNull();
        expect(job.busted(0)).toBe(false);
        expect(job.busted(1)).toBe(true);
        expect(job.index).toBe(0);
    });
});

describe('rail rush', () => {
    it('awards each new crossing only once until the driver gets off', () => {
        const rush = new RailRush();
        expect(rush.gate(4)).toBe(false);
        rush.board(4);
        expect(rush.gate(4)).toBe(false);
        expect(rush.gate(12)).toBe(true);
        expect(rush.gate(12)).toBe(false);
        expect(rush.gate(4)).toBe(false);
        expect(rush.gate(16)).toBe(true);
        expect(rush.pot).toBe(900);
        expect(rush.leave()).toBe(900);
        expect(rush.leave()).toBe(0);
        rush.board(12);
        expect(rush.pot).toBe(0);
    });
});

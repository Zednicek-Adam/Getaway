import { describe, expect, it } from 'vitest';
import { DAILY_MS, DAILY_TARGET, dailyDispatch, dailyStandings, radioRandom, readDaily, recordDaily } from '../src/daily';
import { MapManager } from '../src/managers/MapManager';
import { REGIONS, CARS } from '../src/campaign';
import { recordSpots } from '../src/sideB';
import { Run } from '../src/run';
import { defaultSave, loadSave, writeSave } from '../src/storage';

const midnight = Date.UTC(2026, 11, 22);
const day = 86400000;

describe('daily drive', () => {
    it('changes at UTC midnight and samples every region and every loaner', () => {
        const d = dailyDispatch(midnight);
        expect(d.date).toBe('2026-12-22');
        expect(dailyDispatch(midnight + day - 1)).toEqual(d);
        expect(dailyDispatch(midnight - 1).seed).not.toBe(d.seed);
        const month = Array.from({ length: 36 }, (_, i) => dailyDispatch(midnight + i * day));
        expect(new Set(month.map(s => s.region)).size).toBe(REGIONS.length);
        expect(new Set(month.map(s => s.cars[0])).size).toBe(CARS.length);
        expect(new Set(month.map(s => s.region + '/' + s.cars[0])).size).toBe(REGIONS.length * CARS.length);
    });

    it('keeps the same roads, pumps, tape and crossing layout across drives', () => {
        function course(now) {
            const d = dailyDispatch(now);
            const map = new MapManager(null, 50, 50, REGIONS[d.region], radioRandom(d.seed));
            map.generate();
            return { roads: map.grid, station: map.rail.station, gates: map.rail.crossings,
                pumps: map.fuelStations, tapes: recordSpots(map, []), next: map.getRandomSpawnPoint() };
        }
        const original = course(midnight);
        expect(course(midnight + day)).not.toEqual(original);
        expect(course(midnight + 43200000)).toEqual(original);
    });

    it('tracks a local daily high and one streak step per qualifying day', () => {
        const record = readDaily();
        expect(recordDaily(record, 400, DAILY_TARGET - 1).streak).toBe(0);
        expect(recordDaily(record, 400, DAILY_TARGET).streak).toBe(1);
        const again = recordDaily(record, 400, DAILY_TARGET + 20);
        expect(again).toMatchObject({ high: true, streak: 1 });
        expect(recordDaily(record, 400, 0).best).toBe(DAILY_TARGET + 20);
        expect(dailyStandings(record, 401)).toEqual({ streak: 1, best: 0 });
        recordDaily(record, 401, 200);
        expect(recordDaily(record, 401, DAILY_TARGET).streak).toBe(2);
        expect(dailyStandings(record, 403)).toEqual({ streak: 0, best: 0 });
        expect(recordDaily(record, 403, DAILY_TARGET).streak).toBe(1);
        recordDaily(record, 400, 100000);
        expect(record.day).toBe(403);
        expect(record.best).toBe(DAILY_TARGET);
    });

    it('ignores malformed fields without discarding other records', () => {
        expect(readDaily({ day: -1, best: 'x', streak: 5, lastWin: 90 })).toEqual(readDaily());
        expect(readDaily({ day: 12, best: Infinity, streak: -1, lastWin: 'x' }))
            .toEqual({ day: 12, best: 0, streak: 0, lastWin: 0 });
    });

    it('loans the same car and ticket without writing unlocks, paint or ranked names', () => {
        const storage = { getItem() { return this.value; }, setItem(k, v) { this.value = v; } };
        const before = defaultSave();
        writeSave(storage, before);
        const run = new Run({ mode: 'daily', region: 4 }, storage);
        const s = run.states[0];
        expect(s.car).toBe(CARS[dailyDispatch().cars[0]]);
        expect(run.timer).toBe(DAILY_MS);
        expect(run.timed).toBe(true);
        expect(s.railPasses).toBe(1);
        expect(run.collectRecord()).toBeNull();
        s.carried = DAILY_TARGET;
        s.deposit();
        s.carried = 450;
        expect(run.finish()).toMatchObject({ score: DAILY_TARGET, high: true, streak: 1 });
        expect(run.finish()).toBeNull();
        const after = loadSave(storage);
        expect(after.daily.best).toBe(DAILY_TARGET);
        expect({ ...after, daily: before.daily }).toEqual(before);
    });
});

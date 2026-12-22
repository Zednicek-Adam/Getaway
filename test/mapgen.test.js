import { describe, it, expect } from 'vitest';
import { generateMap, TILE } from '../src/core/mapgen';
import { REGIONS } from '../src/core/regions';
import { DIRS, DX, DY } from '../src/core/dirs';

function flood(map, from) {
    const seen = new Set([`${from.x},${from.y}`]);
    const queue = [from];
    while (queue.length) {
        const c = queue.pop();
        for (const d of DIRS) {
            const n = { x: c.x + DX[d], y: c.y + DY[d] };
            const k = `${n.x},${n.y}`;
            if (map.isRoad(n.x, n.y) && !seen.has(k)) { seen.add(k); queue.push(n); }
        }
    }
    return seen;
}

describe.each(REGIONS.map((r) => [r.id, r]))('%s maps', (id, region) => {
    const maps = Array.from({ length: 25 }, (_, i) => generateMap(region, 1000 + i * 977));

    it('have one connected road network with no dead ends', () => {
        for (const map of maps) {
            const roads = map.roadCells();
            expect(flood(map, map.base.pad).size).toBe(roads.length);
            for (const { x, y } of roads) expect(map.roadNeighbours(x, y).length).toBeGreaterThanOrEqual(2);
        }
    });

    it('never run two streets side by side', () => {
        for (const map of maps) {
            for (const { x, y } of map.roadCells()) {
                const block = map.isRoad(x + 1, y) && map.isRoad(x, y + 1) && map.isRoad(x + 1, y + 1);
                expect(block).toBe(false);
            }
        }
    });

    it('have level crossings, a station, three pumps and a safehouse', () => {
        for (const map of maps) {
            expect(map.crossings.length).toBeGreaterThanOrEqual(6);
            expect(map.fuel).toHaveLength(3);
            for (const l of [map.base, ...map.fuel]) {
                expect(map.isRoad(l.pad.x, l.pad.y)).toBe(true);
                expect(map.get(l.building.x, l.building.y)).toBe(TILE.BUILDING);
            }
            expect(map.isRoad(map.station.pad.x, map.station.pad.y)).toBe(true);
        }
    });

    it('are the same for the same seed', () => {
        expect(generateMap(region, 42).grid).toEqual(generateMap(region, 42).grid);
        expect(generateMap(region, 42).grid).not.toEqual(generateMap(region, 43).grid);
    });
});

describe('RailLoop', () => {
    const map = generateMap(REGIONS[0], 7);

    it('is continuous all the way round', () => {
        const { rail } = map;
        for (let s = 0; s < rail.length; s += 0.25) {
            const a = rail.at(s), b = rail.at(s + 0.25);
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.26);
        }
    });

    it('finds the arc length of a point on it', () => {
        for (const s of [0, 5, 20.5, 40, 61]) expect(map.rail.nearest(map.rail.at(s).x, map.rail.at(s).y).s).toBeCloseTo(s, 1);
    });
});

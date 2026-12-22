import { describe, it, expect } from 'vitest';
import { World } from '../src/core/world';
import { CHAPTERS } from '../src/core/story';
import { takeSnapshot, applySnapshot } from '../src/net/snapshot';

const wire = (data) => JSON.parse(JSON.stringify(data));

// A host world with bots in it and a guest's copy that is only ever told
function pair(setup, seconds) {
    const host = new World(setup), guest = new World(setup);
    for (let t = 0; t < seconds; t += 1 / 30) { host.step(1 / 30); host.drain(); }
    applySnapshot(guest, wire(takeSnapshot(host)));
    return { host, guest };
}

const players = [{ bot: true }, { bot: true }];

describe('online snapshots', () => {
    it('brings a guest up to date in every region', () => {
        for (const region of ['city', 'docks', 'desert', 'snow', 'terminus']) {
            const { host, guest } = pair({ mode: 'line', region, seed: 11, players }, 40);
            expect(guest.players.map((p) => [p.carried, p.lives, p.dir])).toEqual(host.players.map((p) => [p.carried, p.lives, p.dir]));
            host.players.forEach((p, i) => { expect(guest.players[i].px).toBeCloseTo(p.px, 1); expect(guest.players[i].py).toBeCloseTo(p.py, 1); });
            expect(guest.police.units.map((u) => u.id)).toEqual(host.police.units.map((u) => u.id));
            expect([...guest.pickups.keys()].sort()).toEqual([...host.pickups.keys()].sort());
            expect(guest.train.head).toBeCloseTo(host.train.head, 1);
            expect([...guest.train.closed]).toEqual([...host.train.closed]);
            expect(guest.wallet.bank).toBe(host.wallet.bank);
        }
    });

    it('carries the mission, masts and all, so the arrow points the same way', () => {
        const { host, guest } = pair({ mode: 'story', region: 'snow', seed: 4, players, steps: CHAPTERS[3].steps }, 30);
        expect(guest.mission.index).toBe(host.mission.index);
        expect(guest.mission.masts.map((m) => m.up)).toEqual(host.mission.masts.map((m) => m.up));
        expect(guest.mission.markers().length).toBe(host.mission.markers().length);
    });

    it('keeps the same object for a car that is still there', () => {
        const { host, guest } = pair({ mode: 'line', region: 'city', seed: 2, players }, 5);
        const first = guest.civilians[0];
        host.step(1 / 30);
        applySnapshot(guest, wire(takeSnapshot(host)));
        expect(guest.civilians.find((c) => c.id === first.id)).toBe(first);
    });

    it('stays small enough to send twenty times a second', () => {
        const host = new World({ mode: 'line', region: 'city', seed: 2, players });
        for (let i = 0; i < 600; i++) { host.step(1 / 30); host.drain(); }
        expect(JSON.stringify(takeSnapshot(host)).length).toBeLessThan(9000);
    });
});

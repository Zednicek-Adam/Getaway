import { describe, expect, it } from 'vitest';
import { createLock, onLine, stepLock } from '../src/core/foot/lock.js';
import { makeRng } from '../src/core/rng.js';
import { ROOMS } from '../src/content/rooms/index.js';
import { visit } from './hands.js';

// Somebody whose hand is late by `late` seconds: they press that long after the pin has lit up
function human(l, late, seconds = 60) {
    let seen = -1;
    for (let i = 0; i < seconds * 60; i++) {
        if (onLine(l) && l.slip <= 0) { if (seen < 0) seen = i; } else seen = -1;
        const press = seen >= 0 && i - seen >= late * 60;
        stepLock(l, 1 * (l.pins[l.k].lift < l.pins[l.k].at + l.size * 0.4), press);
        if (press) seen = -1;
        if (l.open) return i / 60;
    }
    return Infinity;
}

describe('a lock', () => {
    it('opens for ordinary reflexes', () => {
        for (let seed = 1; seed < 40; seed++) for (const kind of ['door', 'safe']) expect(human(createLock(makeRng(seed), kind), 0.22), `${kind} ${seed}`).toBeLessThan(12);
    });
    it('drops the pin when you press off the line, and keeps the ones you have set', () => {
        const l = createLock(makeRng(3), 'door');
        while (!onLine(l)) stepLock(l, 1, false);
        expect(stepLock(l, 1, true)).toBe('set');
        for (let i = 0; i < 12; i++) stepLock(l, 1, false);
        expect(stepLock(l, 1, true)).toBe('slip');
        for (let i = 0; i < 40; i++) stepLock(l, 0, false);
        expect(l.pins.map((p) => p.set)).toEqual([true, false, false]);
        expect(l.pins[1].lift).toBe(0);
    });
    it('gives better picks more room', () => { expect(createLock(makeRng(1), 'safe', { ease: 0.4 }).size).toBeGreaterThan(createLock(makeRng(1), 'safe').size * 1.3); });
});

describe('the first bank', () => {
    const locked = (h) => h.sim.doors.find((d) => d.kind === 'locked'), quiet = (h) => { h.sim.guards.length = 0; h.sim.camerasOff = true; return h; };
    it('remembers a lock you had to leave', () => {
        const h = quiet(visit(ROOMS.bank_old)), d = locked(h);
        h.go([19, 4]); h.tick(); h.tick({ act: true });
        expect(h.sim.pick).toBeTruthy();
        const l = d.lock;
        while (!onLine(l)) h.tick({ my: -1 });
        h.tick({ my: -1, act: true });
        h.tick(); h.tick({ mx: -1 });
        expect(h.sim.pick).toBeFalsy();
        h.tick(); h.go([19, 4]);
        h.use('unlock');
        expect(h.sim.doors.find((q) => q.kind === 'locked').unlocked).toBe(true);
        expect(h.seen.filter((e) => e === 'pin_set').length).toBe(2);
    });
    it('does not let go because you were still walking when you pressed', () => {
        const h = quiet(visit(ROOMS.bank_old));
        h.go([19, 4]); h.tick(); h.tick({ mx: 1, act: true });
        for (let i = 0; i < 20; i++) h.tick({ mx: 1 });
        expect(h.sim.pick).toBeTruthy();
    });
    it('has a camera that sees you until somebody switches it off', () => {
        const stand = (off) => {
            const h = visit(ROOMS.bank_old), c = h.sim.cameras[0], p = h.sim.player;
            h.sim.guards.length = 0;
            if (off) { p.x = 5 * 16 + 8; p.y = 2.5 * 16; p.a = -Math.PI / 2; h.use('console'); }
            for (let i = 0; i < 600 && !h.sim.alarm; i++) { p.x = c.x + 8; p.y = c.y + 60; h.tick(); }
            return h.sim.alarm?.why;
        };
        expect(stand(false)).toBe('camera');
        expect(stand(true)).toBeUndefined();
    });
});

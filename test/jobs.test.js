import { describe, it, expect } from 'vitest';
import { World } from '../src/core/world';
import { JOBS } from '../src/core/jobs';
import { CONFIG } from '../src/core/config';
import { applySnapshot, takeSnapshot } from '../src/net/snapshot';

const line = (more = {}) => new World({ mode: 'line', region: 'docks', seed: 7, ...more });
const ring = (w) => { w.jobs.update(CONFIG.JOBS.FIRST + 1); return w.jobs.now; };

describe('odd jobs', () => {
    it('only ring in free run', () => {
        expect(line().jobs).not.toBeNull();
        expect(new World({ mode: 'hotbag', players: [{}, {}] }).jobs).toBeNull();
    });

    it('pay into the bank once, then leave you alone for a bit', () => {
        const w = line({ payRate: 1.5 });
        w.run.policeDestroyed = 5; // from before the phone rang
        w.jobs.deck = [JOBS.find((j) => j.id === 'wreck')];
        ring(w);
        w.jobs.update(0.1);
        expect(w.jobs.now.done).toBe(0);
        w.run.policeDestroyed += 2;
        w.jobs.update(0.1);
        expect(w.jobs.now).toBeNull();
        expect(w.wallet.bank).toBe(600);
        expect(w.run.jobs).toBe(1);
        w.jobs.update(0.1);
        expect(w.wallet.bank).toBe(600);
    });

    it('swaps a job nobody touched, but not one already begun', () => {
        const w = line();
        w.jobs.deck = [JOBS.find((j) => j.id === 'shave')];
        ring(w);
        w.run.nearMisses = 1;
        w.jobs.update(CONFIG.JOBS.PATIENCE + 1);
        expect(w.jobs.now.id).toBe('shave');
        w.jobs.now = null;
        w.jobs.wait = 0;
        w.jobs.update(0.1);
        w.jobs.update(CONFIG.JOBS.PATIENCE + 1);
        expect(w.jobs.now).toBeNull();
    });

    it('never asks for a bridge jump where there are no bridges', () => {
        const w = line({ region: 'desert' });
        for (let i = 0; i < 40; i++) {
            w.jobs.draw();
            expect(w.jobs.now.id).not.toBe('jump');
        }
    });

    it('reach an online guest', () => {
        const host = line(), guest = line();
        ring(host);
        applySnapshot(guest, JSON.parse(JSON.stringify(takeSnapshot(host))));
        expect(guest.jobs.now).toEqual(host.jobs.now);
    });
});

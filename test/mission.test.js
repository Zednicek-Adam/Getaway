import { describe, it, expect } from 'vitest';
import { World } from '../src/core/world';
import { CHAPTERS } from '../src/core/story';
import { CONFIG } from '../src/core/config';

const chapter = (i, more = {}) => new World({ mode: 'story', region: CHAPTERS[i].region, stop: i, seed: 11, steps: CHAPTERS[i].steps, maxStars: CHAPTERS[i].maxStars ?? 5, ...more });

describe('another go at a chapter', () => {
    it('picks up the same job, as far along as it was', () => {
        const w = chapter(0);
        w.players[0].carried = 600;
        w.bankMoney(w.players[0]);
        expect(w.mission.resume).toEqual({ step: 0, count: 600 });
        const again = chapter(0, { from: w.mission.resume });
        expect(again.mission.step.type).toBe('bank');
        expect(again.mission.count).toBe(600);
    });

    it('only puts out the crates and masts that are left', () => {
        const crates = chapter(1, { from: { step: 0, count: 3 } });
        expect(crates.countPickups((o) => o.type === 'crate')).toBe(2);
        const masts = chapter(3, { from: { step: 0, count: 1 } });
        expect(masts.mission.masts).toHaveLength(3);
    });

    it('goes back to the van if the passenger never got home', () => {
        const w = chapter(0, { from: { step: 2, count: 0 } });
        expect(w.mission.step.type).toBe('deliver');
        expect(w.mission.resume).toEqual({ step: 1, count: 0 });
        expect(chapter(0, { from: w.mission.resume }).van).not.toBeNull();
    });

    it("leaves Vane's train beaten once it has been", () => {
        const board = CHAPTERS[4].steps.findIndex((s) => s.type === 'board');
        expect(chapter(4).train.dead).toBe(false);
        expect(chapter(4, { from: { step: board, count: 0 } }).train.dead).toBe(true);
        const boss = chapter(4, { from: { step: board - 1, count: 0 } });
        expect(boss.train.dead).toBe(false);
        expect(boss.train.hp).toBe(CONFIG.BOSS.HP);
    });
});

describe('early chapters', () => {
    it('hold the police back', () => {
        const w = chapter(0);
        w.crime(99);
        expect(w.stars).toBe(3);
        w.addStars(5);
        expect(w.stars).toBe(3);
        const late = chapter(4);
        late.crime(99);
        expect(late.stars).toBe(5);
    });
});

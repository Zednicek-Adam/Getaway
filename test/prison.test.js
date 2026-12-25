import { describe, expect, it } from 'vitest';
import { prison, DAY } from '../src/content/rooms/prison.js';
import { visit } from './hands.js';

const phase = (id) => (s) => s.phase.id === id && s.clock > 0.5;
const night = (s) => s.phase.id === 'night' && s.clock > 13.5;
const day = DAY.reduce((n, d) => n + d.time, 0);

describe('Stonegate', () => {
    it('goes round the clock and counts the days', () => {
        const h = visit(prison, { memory: {} });
        const names = new Set();
        for (let i = 0; i < day - 1; i++) { names.add(h.sim.phase.id); h.wait(1); }
        expect([...names]).toEqual(['roll', 'work', 'yard', 'dinner', 'night']);
        h.wait(3);
        expect(h.sim.memory.day).toBe(2);
        expect(h.sim.phase.id).toBe('roll');
    });

    it('locks the cells at night', () => {
        const h = visit(prison, { memory: {} }).until(night, 200);
        expect(h.sim.doors.filter((d) => d.cell).every((d) => !d.unlocked)).toBe(true);
    });

    it('lets you dig out behind the poster', () => {
        const h = visit(prison, { memory: {} });
        h.until(phase('dinner'), 200).go('f', { fast: true }).go(h.thing('spoon')).use('pocket').go('y', { fast: true }).until(night, 80);
        h.go([2, 2]).use('dig');
        expect(h.sim.memory.dug).toBe(1);
        h.use('dig');
        expect(h.sim.free).toBe('wall');
        h.go([39, 27], { fast: true }).use('leave');
        expect(h.sim.done).toBeTruthy();
    });

    it('keeps the hole from one night to the next', () => {
        const memory = { dug: 0.4 }, h = visit(prison, { memory });
        h.sim.pack.push('spoon');
        h.until(night, 200).go([2, 2]).tick({ act: true, acting: true });
        for (let i = 0; i < 60; i++) h.tick({ acting: true });
        expect(memory.dug).toBeGreaterThan(0.4);
        expect(memory.dug).toBeLessThan(0.5);
    });

    it('lets a man in uniform walk out of the gate', () => {
        const h = visit(prison, { memory: {} }), { sim } = h;
        h.until(phase('work'), 60).go('i', { fast: true }).go(h.thing('uniform')).use('wear');
        expect(sim.disguise).toBe(true);
        const keeper = sim.guards.find((g) => g.drops === 'keycard');
        for (let i = 0; i < 60 && keeper.state !== 'down'; i++) { h.go(keeper, { fast: true }); h.tick(); if (sim.prompt?.what === 'knock') h.tick({ act: true }); }
        expect(keeper.state).toBe('down');
        h.go(h.thing('keycard'), { fast: true });
        expect(sim.keys.has('red')).toBe(true);
        h.go([29, 13], { fast: true }).use('unlock').go([37, 24], { fast: true }).use('unlock').go([39, 27], { fast: true });
        expect(sim.free).toBe('gate');
        h.use('leave');
        expect(sim.done).toBeTruthy();
    });

    it('lets you over the yard wall with a rope', () => {
        const h = visit(prison, { memory: { sawn: true } }), { sim } = h;
        h.until(phase('work'), 60).go('j', { fast: true });
        h.go(h.thing('sheet')).use('pocket').go(h.thing('sheet')).use('pocket');
        h.go(h.thing('hook'), { fast: true }).use('pocket');
        expect(sim.pack).toEqual(['sheet', 'sheet', 'hook']);
        h.go(h.thing('bench'), { fast: true }).use('tie');
        expect(sim.pack).toEqual(['rope']);
        h.until(night, 200).go([3, 23], { fast: true }).use('climb');
        expect(sim.free).toBe('yard');
        h.go([39, 27], { fast: true }).use('leave');
        expect(sim.done).toBeTruthy();
    });

    it('sends a parcel on the second morning, with something hard in it', () => {
        const h = visit(prison, { memory: {} });
        h.wait(day + 1);
        h.go(h.thing('parcel')).use('parcel');
        expect(h.sim.pack).toContain('file');
        h.until(night, 250).go([2, 4]).use('saw');
        expect(h.sim.memory.sawn).toBe(true);
        h.go([2, 7]);
    });

    it('takes your things when they catch you, but not what is in the mattress', () => {
        const h = visit(prison, { memory: {}, calm: false }), { sim } = h;
        sim.pack.push('spoon');
        h.go([1, 2]).use('bed');
        expect(sim.memory.stash).toEqual(['spoon']);
        sim.pack.push('hook');
        sim.hurt(0, 0, 'grab');
        h.tick();
        expect(sim.pack).toEqual([]);
        expect(sim.memory.stash).toEqual(['spoon']);
        expect(sim.memory.day).toBe(2);
    });
});

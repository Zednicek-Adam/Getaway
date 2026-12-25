import { describe, expect, it } from 'vitest';
import { ROOMS } from '../src/content/rooms/index.js';
import { SIDE } from '../src/content/places.js';
import { lookOver, walkThrough } from '../tools/check_rooms.mjs';
import { visit } from './hands.js';

describe('every building you can walk into', () => {
    for (const [id, room] of Object.entries(ROOMS)) {
        it(`${id}: nothing walled in, and the job can be done`, () => {
            expect(lookOver(room)).toEqual([]);
            if (id === 'prison') return; // has its own tests
            const r = walkThrough(room);
            expect(r.done, `stuck at "${r.goal}"`).toBeTruthy();
        });
    }
    it('every bank on the map has an inside', () => { for (const s of Object.values(SIDE)) for (const id of s.rooms) expect(ROOMS[id], id).toBeTruthy(); });
});

describe('guards', () => {
    const guard = (h) => h.sim.guards[0];
    it('see what is in front of them, given a moment', () => {
        const h = visit(ROOMS.bank_old, { calm: false }), g = guard(h), p = h.sim.player;
        for (let i = 0; i < 240 && !h.sim.alarm; i++) { p.x = g.x + Math.cos(g.a) * 40; p.y = g.y + Math.sin(g.a) * 40; p.safe = 9; h.tick(); }
        expect(h.sim.alarm || g.state !== 'round').toBeTruthy();
    });
    it('go down when you hit them from behind, and stay down for a while', () => {
        const h = visit(ROOMS.bank_old, { calm: false }), g = guard(h), p = h.sim.player;
        for (let i = 0; i < 120 && g.state !== 'down'; i++) { p.x = g.x - Math.cos(g.a) * 12; p.y = g.y - Math.sin(g.a) * 12; p.a = g.a; h.tick({ act: i % 20 === 5, acting: i % 20 > 4 }); }
        expect(h.sim.stats.knocks).toBe(1);
        expect(h.sim.alarm).toBeFalsy();
        h.wait(3);
        expect(g.state).toBe('down');
    });
});

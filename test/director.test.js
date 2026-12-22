import { describe, it, expect } from 'vitest';
import { Director, TAKES } from '../src/app/director';
import { STRINGS } from '../src/i18n';

describe('crew remarks', () => {
    it('has every line it can ask for', () => {
        for (const [id, n] of Object.entries(TAKES)) {
            for (const table of Object.values(STRINGS)) {
                expect(table[`bark.${id}`]).toBeTruthy();
                for (let i = 2; i <= n; i++) expect(table[`bark.${id}.${i}`]).toBeTruthy();
                expect(table[`bark.${id}.${n + 1}`]).toBeUndefined();
            }
        }
    });

    it('goes through the alternatives before repeating one, even across games', () => {
        const said = [];
        const world = { time: 0, perks: new Set(['mags']) };
        const director = new Director({ session: { mode: 'story', world }, sound: { play() {} }, huds: [{ say: (who, text) => said.push(text) }] });
        for (let i = 0; i < 4; i++) {
            director.reset();
            director.quiet = 0;
            director.bark('mags', 'ram');
        }
        expect(new Set(said.slice(0, 3)).size).toBe(3);
        expect(said[3]).toBe(said[0]);
    });
});

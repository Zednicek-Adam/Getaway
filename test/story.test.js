import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/content/story/index.js';
import { FILMS } from '../src/content/story/films.js';
import { CHARACTERS, MOODS } from '../src/content/characters.js';
import { REGIONS } from '../src/content/regions.js';
import { ROOMS } from '../src/content/rooms/index.js';
import { GARAGE } from '../src/content/cars.js';
import { playStory } from './story.js';

const steps = CHAPTERS.flatMap((c) => c.steps.map((s, i) => [`${c.id}.${i}`, s]));

describe('the story', () => {
    it('can be driven from the first letter to the last stop', async () => {
        const r = await playStory({ chapters: CHAPTERS });
        expect(r.camp.index).toBe(CHAPTERS.length);
        expect(r.fails).toEqual([]);
        expect(r.heists).toEqual(['bank_old', 'bank_docks', 'bank_frost', 'casino', 'prison', 'train', 'villa', 'mansion', 'tower_1', 'tower_2', 'tower_3']);
        // Nobody should need a robot's reflexes
        for (const l of r.left) if (Number.isFinite(l.s) && l.of) expect(l.s / l.of, l.key).toBeGreaterThan(0.15);
    }, 60000);
    it('only names people, rooms, cars and streets that exist', () => {
        const regions = REGIONS.map((r) => r.id);
        for (const [at, s] of steps) {
            for (const r of [...(s.open ?? []), ...(s.close ?? [])]) expect(regions, at).toContain(r);
            if (s.heist) expect(ROOMS[s.heist], at).toBeTruthy();
            if (s.film) expect(FILMS[s.film], at).toBeTruthy();
            if (s.give?.car) expect(GARAGE[s.give.car], at).toBeTruthy();
            const lines = Array.isArray(s.say?.[0]) ? s.say : s.say ? [s.say] : [];
            for (const [who, text, mood] of lines) { expect(CHARACTERS[who], `${at} ${who}`).toBeTruthy(); expect(text.length, `${at} ${text}`).toBeLessThan(125); if (mood) expect(MOODS, at).toContain(mood); }
        }
    });
});

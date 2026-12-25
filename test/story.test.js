import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/content/story/index.js';
import { SCENES } from '../src/content/story/scenes.js';
import { CHARACTERS } from '../src/content/characters.js';
import { REGIONS } from '../src/content/regions.js';
import { ROOMS } from '../src/content/rooms/index.js';
import { CARS } from '../src/content/cars.js';
import { playStory } from './story.js';

const steps = CHAPTERS.flatMap((c) => c.steps.map((s, i) => [`${c.id}.${i}`, s]));

describe('the story', () => {
    it('can be driven from the first night to the drive home', async () => {
        const r = await playStory({ chapters: CHAPTERS });
        expect(r.camp.index).toBe(CHAPTERS.length);
        expect(r.fails).toEqual([]);
        expect(r.heists).toEqual(['bank_old', 'bank_docks', 'bank_frost', 'casino', 'prison', 'villa', 'train']);
        // Every scene there is gets shown, apart from the one behind the menu
        expect([...new Set(r.films)].sort()).toEqual(Object.keys(SCENES).filter((id) => id !== 'title').sort());
        // Nobody should need a robot's reflexes
        for (const l of r.left) if (Number.isFinite(l.s) && l.of) expect(l.s / l.of, l.key).toBeGreaterThan(0.15);
    }, 60000);
    it('only names people, rooms, cars and streets that exist', () => {
        const regions = REGIONS.map((r) => r.id);
        for (const [at, s] of steps) {
            for (const r of [...(s.open ?? []), ...(s.close ?? [])]) expect(regions, at).toContain(r);
            if (s.heist) expect(ROOMS[s.heist], at).toBeTruthy();
            if (s.film) expect(SCENES[s.film], at).toBeTruthy();
            if (s.give?.car) expect(CARS[s.give.car], at).toBeTruthy();
            const lines = [s.say, s.bark, ...(s.talk ?? []).map((q) => q.slice(1))].filter(Boolean);
            for (const [who, text] of lines) { expect(CHARACTERS[who], `${at} ${who}`).toBeTruthy(); expect(text.length, `${at} ${text}`).toBeLessThan(125); }
        }
    });
});

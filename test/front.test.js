// Whatever chases you down the street (water, snow, fire, the dark) is drawn behind you, round every corner:
// if it covers you, it has caught you.
import { describe, it, expect } from 'vitest';
import { playJob } from './helpers/playJob.js';

describe('the front of a wave', () => {
    it.each(['beach4', 'frost4', 'foundry2'])('never covers somebody who is ahead of it (%s)', (id) => {
        let seen = 0;
        let covered = 0;
        const r = playJob(id, {
            skill: 0.7,
            watch: ({ sim, missions }) => {
                const k = missions.dark;
                if (!k) return;
                seen += 1;
                const ahead = (sim.player.x - k.x) * Math.cos(k.a) + (sim.player.y - k.y) * Math.sin(k.a);
                if (ahead < k.gap) covered += 1;
            },
        });
        expect(r.done).toBe(true);
        expect(seen).toBeGreaterThan(300);
        expect(covered).toBe(0);
    });
});

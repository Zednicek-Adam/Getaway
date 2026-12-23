// Old Town, the Docks and Frosthill: the job files are sound, they do not repeat themselves, and people of any skill get through.
import { assert, test } from 'vitest';
import old from '../src/content/jobs/old.js';
import docks from '../src/content/jobs/docks.js';
import frost from '../src/content/jobs/frost.js';
import { REGIONS } from '../src/content/regions.js';
import { validateJobs } from '../src/core/missions/index.js';
import { mainActivity } from '../src/core/missions/validate.js';
import { playJob, theWorld } from './helpers/playJob.js';

const SETS = { old, docks, frost };
const ALL = Object.values(SETS).flat();
// Playing a job blocks everything for seconds; the test runner needs a word in between
const breathe = () => new Promise((r) => { setTimeout(r, 0); });

test('the validator has nothing to complain about', () => {
    const errors = validateJobs(ALL, theWorld());
    assert.deepEqual([...errors], []);
});

test('every block of the three regions has its one job, story jobs in story order', () => {
    for (const [id, jobs] of Object.entries(SETS)) {
        const region = REGIONS.find((r) => r.id === id);
        assert.equal(jobs.length, 9);
        region.story.forEach((block, k) => assert.deepEqual(jobs.find((j) => j.id === `${id}${k + 1}`)?.block, block));
        for (const block of region.side) {
            const job = jobs.find((j) => String(j.block) === String(block));
            assert.ok(job?.id.startsWith(`${id}_`), `side block ${block}`);
        }
        assert.equal(jobs.find((j) => j.id === `${id}5`).outroScene, `${id}_done`);
    }
});

test('story jobs have a lead and a phone call, except the very first one', () => {
    for (const job of ALL.filter((j) => /\d$/.test(j.id))) {
        if (job.auto) continue;
        assert.ok(job.lead && job.call, job.id);
    }
    assert.equal(old[0].auto, true);
    assert.equal(old[0].stages[0].hint, 'drive');
    assert.ok(!old[0].intro, 'the first instruction must not wait behind a conversation');
});

test('at least six different things to do in each region', () => {
    for (const [id, jobs] of Object.entries(SETS)) {
        const kinds = new Set(jobs.map(mainActivity));
        assert.ok(kinds.size >= 6, `${id}: ${[...kinds]}`);
    }
});

for (const job of ALL) {
    test(`${job.id} "${job.title}" can be finished`, async () => {
        await breathe();
        const good = playJob(job.id, { skill: 1, seed: 1, limit: 400 });
        assert.ok(good.done, `skill 1: ${good.reason}`);
        assert.ok(good.fails <= 1, `skill 1 failed ${good.fails} times: ${good.reasons}`);
        await breathe();
        const usual = playJob(job.id, { skill: 0.6, seed: 2, limit: 400 });
        assert.ok(usual.done, `skill 0.6: ${usual.reason}`);
        assert.ok(usual.fails <= 2, `skill 0.6 failed ${usual.fails} times: ${usual.reasons}`);
        assert.ok(usual.time > 30, `over in ${usual.time.toFixed(0)} s`);
        await breathe();
        const fresh = playJob(job.id, { skill: 0.3, seed: 1, limit: 600 });
        assert.ok(fresh.done, `skill 0.3: ${fresh.reason}`);
        assert.ok(fresh.fails <= 4, `skill 0.3 failed ${fresh.fails} times: ${fresh.reasons}`);
    }, 60000);
}

test('Lights out cannot be failed', () => {
    for (const seed of [1, 2, 3]) assert.equal(playJob('old1', { skill: 0.3, seed }).fails, 0);
}, 60000);

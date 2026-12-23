// The Foundry, Neon Strip and Sunset Beach: the job files are sound, they do not repeat themselves, and people of any skill get through.
import { assert, test } from 'vitest';
import foundry from '../src/content/jobs/foundry.js';
import neon from '../src/content/jobs/neon.js';
import beach from '../src/content/jobs/beach.js';
import { JOBS } from '../src/content/jobs/index.js';
import { REGIONS } from '../src/content/regions.js';
import { validateJobs } from '../src/core/missions/index.js';
import { mainActivity } from '../src/core/missions/validate.js';
import { playJob, theWorld } from './helpers/playJob.js';

const SETS = { foundry, neon, beach };
const ALL = Object.values(SETS).flat();
const story = (id) => /\d$/.test(id);

test('the validator has nothing to complain about', () => {
    assert.deepEqual([...validateJobs(ALL, theWorld())], []);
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

test('story jobs have a lead and a phone call', () => {
    for (const job of ALL.filter((j) => story(j.id))) assert.ok(job.lead && job.call, job.id);
});

test('two story jobs in a row never ask for the same thing, also from one region to the next', () => {
    const line = REGIONS.flatMap((r) => r.story.map((block) => JOBS.find((j) => story(j.id) && String(j.block) === String(block)))).filter(Boolean);
    for (let i = 1; i < line.length; i++) {
        if (!ALL.includes(line[i]) && !ALL.includes(line[i - 1])) continue;
        assert.notEqual(mainActivity(line[i]), mainActivity(line[i - 1]), `${line[i - 1].id} and ${line[i].id}`);
    }
});

test('at least six different things to do in each region', () => {
    for (const [id, jobs] of Object.entries(SETS)) {
        const kinds = new Set(jobs.map(mainActivity));
        assert.ok(kinds.size >= 6, `${id}: ${[...kinds]}`);
    }
});

test('the big moments are where the story needs them', () => {
    const has = (id, want) => ALL.find((j) => j.id === id).stages.some((s) => Object.entries(want).every(([k, v]) => s[k] === v));
    assert.ok(has('foundry3', { do: 'give', ability: 'pulse' }));
    assert.ok(has('neon4', { do: 'scene', id: 'blueprint' }));
    // Nobody needs the pulse before they have it
    for (const id of ['foundry1', 'foundry2']) assert.ok(!has(id, { do: 'pulsehit' }), id);
});

// Vitest loses touch with a worker that stays busy for a minute, so let it breathe before each job
const breathe = () => new Promise((done) => { setTimeout(done, 0); });

for (const job of ALL) {
    test(`${job.id} "${job.title}" can be finished`, async () => {
        await breathe();
        const good = playJob(job.id, { skill: 1, seed: 1, limit: 400 });
        assert.ok(good.done, `skill 1: ${good.reason}`);
        assert.ok(good.fails <= 1, `skill 1 failed ${good.fails} times: ${good.reasons}`);
        const usual = playJob(job.id, { skill: 0.6, seed: 2, limit: 400 });
        assert.ok(usual.done, `skill 0.6: ${usual.reason}`);
        assert.ok(usual.fails <= 2, `skill 0.6 failed ${usual.fails} times: ${usual.reasons}`);
        assert.ok(usual.time > 30, `over in ${usual.time.toFixed(0)} s`);
        const new_ = playJob(job.id, { skill: 0.3, seed: 1, limit: 600 });
        assert.ok(new_.done, `skill 0.3: ${new_.reason}`);
        assert.ok(new_.fails <= 4, `skill 0.3 failed ${new_.fails} times: ${new_.reasons}`);
    }, 60000);
}

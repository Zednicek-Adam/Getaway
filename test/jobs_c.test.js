// Dustbowl, the Gardens and Downtown: the job files are sound, they do not repeat themselves, people of any skill get through,
// and the end of the story brings back everybody.
import { assert, test } from 'vitest';
import desert from '../src/content/jobs/desert.js';
import downtown from '../src/content/jobs/downtown.js';
import garden from '../src/content/jobs/garden.js';
import { REGIONS } from '../src/content/regions.js';
import { validateJobs } from '../src/core/missions/index.js';
import { findPlace } from '../src/core/missions/places.js';
import { mainActivity } from '../src/core/missions/validate.js';
import { createWays } from '../src/core/missions/ways.js';
import { createSim } from '../src/core/sim/index.js';
import { playJob, theWorld } from './helpers/playJob.js';

const SETS = { desert, garden, downtown };
const ALL = Object.values(SETS).flat();
const story = (job) => /\d$/.test(job.id);
const byId = (id) => ALL.find((j) => j.id === id);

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
    }
    assert.equal(byId('desert5').outroScene, 'desert_done');
    assert.equal(byId('garden5').outroScene, 'garden_done');
    assert.equal(byId('downtown6').outroScene, 'ending');
});

test('story jobs have a lead and a phone call', () => {
    for (const job of ALL.filter(story)) assert.ok(job.lead && job.call, job.id);
});

test('two story jobs in a row never ask for the same thing', () => {
    const line = ALL.filter(story);
    for (let i = 1; i < line.length; i++) assert.notEqual(mainActivity(line[i]), mainActivity(line[i - 1]), `${line[i - 1].id} and ${line[i].id}`);
});

test('at least six different things to do in each region', () => {
    for (const [id, jobs] of Object.entries(SETS)) {
        const kinds = new Set(jobs.map(mainActivity));
        assert.ok(kinds.size >= 6, `${id}: ${[...kinds]}`);
    }
});

test('the big moments are where the story needs them', () => {
    const scenes = (id) => byId(id).stages.filter((s) => s.do === 'scene').map((s) => s.id);
    assert.deepEqual(scenes('garden5'), ['rook_turns']);
    assert.deepEqual(scenes('downtown5'), ['june_free', 'long_night']);
    assert.ok(byId('downtown5').stages.some((s) => s.do === 'outrun' && s.what === 'dark'));
    assert.equal(byId('downtown6').stages.find((s) => s.do === 'boss').kind, 'vosslimo');
    // After the fight one lamp is left, and you stop for it
    const last = byId('downtown6').stages.at(-1);
    assert.ok(last.do === 'goto' && last.stop && last.at === 'breaker');
});

test('everybody you helped turns up in the end', () => {
    const text = JSON.stringify(['downtown2', 'downtown6'].map(byId));
    for (const who of ['pearl', 'otto', 'vivi', 'sol', 'hank', 'rook', 'moss', 'june']) assert.ok(text.includes(`"${who}"`), who);
});

test('no route sends anybody down a side street and straight back', () => {
    const world = theWorld();
    const ways = createWays(createSim(world, { open: true }), world);
    for (const job of ALL) {
        for (const s of job.stages) {
            const route = s.route ?? s.target?.route;
            if (!route) continue;
            const stops = route.map((p) => findPlace(world, p, job.block[1] * 9 + job.block[0]));
            if (s.laps > 1 || s.do === 'boss' || s.do === 'ram') stops.push(stops[0], stops[1]);
            const dots = [];
            for (let i = 1; i < stops.length; i++) {
                const leg = [stops[i - 1], ...(ways.path(stops[i - 1], stops[i]) ?? []), stops[i]];
                for (let k = 1; k < leg.length; k++) {
                    const n = Math.ceil(Math.hypot(leg[k].x - leg[k - 1].x, leg[k].y - leg[k - 1].y) / 10);
                    for (let q = 0; q < n; q++) dots.push({ x: leg[k - 1].x + (leg[k].x - leg[k - 1].x) * q / n, y: leg[k - 1].y + (leg[k].y - leg[k - 1].y) * q / n });
                }
            }
            for (let i = 14; i < dots.length - 14; i++) {
                const a = dots[i - 14];
                const b = dots[i + 14];
                assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 70, `${job.id} ${s.do}: the route turns back at ${Math.round(dots[i].x)}, ${Math.round(dots[i].y)}`);
            }
        }
    }
});

for (const job of ALL) {
    test(`${job.id} "${job.title}" can be finished`, async () => {
        // Three nights of driving without a pause: let vitest hear from us in between
        await new Promise((r) => { setTimeout(r, 0); });
        const good = playJob(job.id, { skill: 1, seed: 1, limit: 500 });
        assert.ok(good.done, `skill 1: ${good.reason}`);
        const usual = playJob(job.id, { skill: 0.6, seed: 2, limit: 500 });
        assert.ok(usual.done, `skill 0.6: ${usual.reason}`);
        assert.ok(usual.fails <= 3, `skill 0.6 failed ${usual.fails} times: ${usual.reasons}`);
        assert.ok(usual.time > 30, `over in ${usual.time.toFixed(0)} s`);
        const fresh = playJob(job.id, { skill: 0.3, seed: 1, limit: 700 });
        assert.ok(fresh.done, `skill 0.3: ${fresh.reason}`);
    }, 90000);
}

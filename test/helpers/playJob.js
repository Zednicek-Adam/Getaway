// Plays one job (or a made-up one) from its ring to the end with the bot, the way the app would run it.
//
//   playJob('old3', { skill: 0.6, seed: 2 }) -> { done, time, fails, reason, reasons, stages, lines, out }
//
// job: an id from src/content/jobs, or a job object. blocks: everything before it in the story counts as done.
import { STEP, OPEN, blockIndex } from '../../src/core/constants.js';
import { buildWorld } from '../../src/core/world/index.js';
import { createSim } from '../../src/core/sim/index.js';
import { createMissions, createBot } from '../../src/core/missions/index.js';
import { blockStates, litBefore } from '../../src/core/missions/rules.js';
import { JOBS } from '../../src/content/jobs/index.js';

let world = null;
export const theWorld = () => (world ??= buildWorld(7));

export function setup({ jobs = JOBS, save = null, seed = 1, sim: simOpts = {}, skill = 1 } = {}) {
    const w = theWorld();
    const sim = createSim(w, { seed, ...simOpts });
    const missions = createMissions({ sim, world: w, jobs, save });
    const bot = createBot(sim, missions, { skill, seed });
    return { world: w, sim, missions, bot };
}

// One tick, in the order the app uses. Conversations are read at once.
export function tick({ sim, missions, bot }, log) {
    if (bot) bot.update(STEP);
    sim.step(bot ?? { mx: 0, my: 0 });
    missions.update(STEP);
    sim.events.length = 0;
    for (const e of missions.out.splice(0)) {
        log?.push(e);
        e.done?.();
    }
}

export function playJob(job, { skill = 1, seed = 1, limit = 600, tries = 30, sim: simOpts, watch } = {}) {
    const def = typeof job === 'string' ? JOBS.find((j) => j.id === job) : job;
    if (!def) throw new Error(`No such job: ${job}`);
    const jobs = typeof job === 'string' ? JOBS : [def];
    // Whatever the story has lit by now, with the side blocks that opened along the way. The jobs before it count as done,
    // so patrols are as curious as they will be in the game
    const lit = litBefore(blockIndex(...def.block));
    const done = jobs.filter((j) => j !== def && lit.has(blockIndex(...j.block))).map((j) => j.id);
    const game = setup({ jobs, seed, skill, save: done.length ? { done, used: ['drive', 'boost'], cars: ['wren'], car: 'wren' } : null, sim: simOpts });
    const { sim, missions } = game;
    blockStates(lit).forEach((state, i) => sim.setBlock(i, state));
    sim.setBlock(blockIndex(...def.block), OPEN);
    // What the player has learned by then: hiding comes with the first job of the docks, the pulse with the third of the foundry
    if (lit.has(blockIndex(1, 5))) sim.abilities.lights = true;
    if (lit.has(blockIndex(4, 0))) sim.abilities.pulse = true;
    const ring = game.world.blocks[blockIndex(...def.block)].spots.job;
    sim.setPlayer('wren', { x: ring.x, y: ring.y, a: ring.a });

    const log = [];
    const reasons = [];
    const stages = [];
    let t = 0;
    let at = null;
    let fails = 0;
    missions.start(def.id);
    while (t < limit) {
        tick(game, log);
        t += STEP;
        watch?.({ ...game, t, log });
        const s = missions.stage;
        if (s && s.i !== at?.i) {
            at = { i: s.i, do: s.do, from: t };
            stages.push(at);
        }
        if (at) at.time = t - at.from;
        if (missions.state === 'failed') {
            fails += 1;
            const why = log.findLast((e) => e.type === 'fail') ?? {};
            reasons.push(`${why.stage}:${why.key}`);
            at.fails = (at.fails ?? 0) + 1;
            if (fails >= tries) break;
            missions.retry();
        }
        if (missions.state === 'free') break;
    }
    return { done: missions.done.has(def.id), time: t, fails, reason: reasons.at(-1) ?? (t >= limit ? `stuck in stage ${at?.i} (${at?.do})` : null), reasons, stages, log, game };
}

// The whole game from an empty save, one job after another, driven by the bot, driving between jobs too
import { test, expect } from 'vitest';
import { setup, tick } from './helpers/playJob.js';
import { STEP } from '../src/core/constants.js';
const SEED = Number(process.env.SEED ?? 1), SKILL = Number(process.env.SKILL ?? 0.7);
test('story from start to end', () => {
  const g = setup({ seed: SEED, skill: SKILL });
  const { sim, missions } = g; let t = 0, last = 0, fails = 0, idle = 0; const rows = []; let started = 0, from = 0, cur = null;
  const story = () => missions.next;
  while (t < 3600 * 3.2) {
    const log = [];
    tick(g, log); t += STEP;
    for (const e of log) {
      if (e.type === 'start') { cur = e.job.id; started = t; from = t - last; fails = 0; }
      if (e.type === 'fail') fails++;
      if (e.type === 'done') { rows.push([cur, Math.round(from), Math.round(t - started), fails]); last = t; }
      if (e.type === 'towed') rows.push(['TOWED', Math.round(t)]);
    }
    if (missions.state === 'failed') missions.retry();
    if (t - Math.max(last, started) > 700) { rows.push(['STUCK', cur, missions.state, missions.stage?.i, missions.hud.objective, Math.round(sim.player.x), Math.round(sim.player.y)]); break; }
    if (!story() && missions.state === 'free') break;
  }
  console.log(rows.map((r) => r.join(' ')).join(' | ')); console.log('minutes', (t / 60).toFixed(1), 'lit', missions.lit);
  expect(story()).toBeNull();
}, 600000);

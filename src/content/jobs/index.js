// Every job in the game, region by region. docs/JOBS.md explains how to write one.
import old from './old.js';
import docks from './docks.js';
import frost from './frost.js';
import foundry from './foundry.js';
import neon from './neon.js';
import beach from './beach.js';
import desert from './desert.js';
import garden from './garden.js';
import downtown from './downtown.js';

export const JOBS = [...old, ...docks, ...frost, ...foundry, ...neon, ...beach, ...desert, ...garden, ...downtown];
export default JOBS;

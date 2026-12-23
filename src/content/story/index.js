// Every film in the game, by the id that jobs and the app ask for. Written as data: see src/cinema/steps.js.
import * as intro from './intro.js';
import * as regions from './regions.js';
import * as calls from './calls.js';
import * as finale from './finale.js';

export const STORY = { ...intro, ...regions, ...calls, ...finale };
export default STORY;

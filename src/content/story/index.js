// The whole story, in order. Every chapter is a list of steps; src/story/campaign.js says what a step can be, scenes.js what
// happens in the films.
import { ACT1 } from './act1.js';
import { ACT2 } from './act2.js';
import { ACT3 } from './act3.js';

export const CHAPTERS = [...ACT1, ...ACT2, ...ACT3];

// Every substation that comes back buys June one short call. One step of the story each, and she gets a little closer.
import { above, across } from './shots.js';

// Where to look in her window
const face = { x: 0.42, y: 0.48 };
const locks = { x: 0.60, y: 0.40 };
const whole = { x: 0.5, y: 0.45 };
const from = (spot, zoom) => ({ look: { ...spot, zoom, time: 0 } });
const to = (spot, zoom, time) => ({ look: { ...spot, zoom, time } });

export const voss_1 = [
    { scene: 'office', params: { lit: 2, gains: 0.6 }, melt: 0.6 },
    { bars: 1 },
    { wait: 1 },
    { say: ['voss', 'Who is paying for that light?'] },
    { say: ['voice', 'Nobody, Mr. Voss!', 'happy'] },
    { say: ['voss', 'Then it is theft. Find me the thief.'] },
    { wait: 0.3 },
];

// The same voice from every radio in town
export const voss_2 = [
    { bars: 1 },
    { scene: 'drive', params: { region: 'neon', lit: true }, melt: 0.5 },
    { sfx: 'radio' },
    { say: ['voss', 'Good evening, everybody. Someone is giving away light for free.'] },
    { scene: 'drive', params: { region: 'desert', lit: false }, melt: 0.4 },
    { say: ['voss', 'Do enjoy it tonight. After sunrise you will need a contract.'] },
    { scene: 'call', params: { locks: 5, mood: 'angry' }, melt: 0.4 },
    from(face, 1.8), to(face, 1.65, 6),
    { say: ['june', 'He practised that all afternoon. I could hear him through the wall.', 'angry'] },
];

export const voss_3 = [
    { scene: 'office', params: { lit: 8, lever: 'up', mood: 'angry' }, melt: 0.6 },
    { bars: 1 },
    { wait: 0.3 },
    { say: ['voss', 'Where is Captain Rook?'] },
    { say: ['voice', 'He has resigned, Mr. Voss! He used a very short word.', 'happy'] },
    { look: { zoom: 1.35, x: 0.86, y: 0.72, time: 3.5 } },
    { say: ['voss', 'Then why wait for sunrise?'] },
    { wait: 0.5 },
];

export const old_done = [
    ...above('old'),
    ...across(1),
    { scene: 'call', params: { locks: 1, opens: 'later', mood: 'happy' }, melt: 0.5 },
    from(face, 1.9), to(whole, 1.24, 6),
    { sfx: 'radio' },
    { say: ['june', 'You did it! Old Town looks like a birthday cake from up here.', 'happy'] },
    { say: ['june', 'There are eight locks on my door, and one of them just', 'calm'], hold: -0.9 },
    { set: { opens: 'now' } },
    { sfx: 'door' },
    { wait: 0.9 },
    to(locks, 1.7, 5),
    { say: ['june', 'It opened! Every substation is a lock. Seven more, please.', 'happy'] },
];

export const docks_done = [
    ...above('docks'),
    { scene: 'call', params: { locks: 2, opens: 1.2, mood: 'calm' }, melt: 0.6 },
    from(whole, 1.2), to(face, 1.75, 9),
    { sfx: 'radio' },
    { say: ['june', 'Two! So he makes it dark, and then he sells us the batteries.', 'angry'] },
    { say: ['june', 'I live on his biscuits now. It\'s not much of a revenge, but I\'m thorough.', 'happy'] },
    ...voss_1,
];

export const frost_done = [
    ...above('frost'),
    ...across(3),
    { scene: 'call', params: { locks: 3, opens: 0.9 }, melt: 0.5 },
    from(locks, 1.9), to(face, 1.5, 7),
    { sfx: 'radio' },
    { say: ['june', 'Three. Is it true? Captain Rook moved his own car for an ambulance?'] },
    { say: ['june', 'Then he isn\'t Voss\'s man. He just hasn\'t noticed yet.', 'happy'] },
    { scene: 'drive', params: { region: 'frost', lit: true, car: 'rook', parked: true }, melt: 0.6 },
    { say: ['dispatch', 'Captain, you had them. What happened?'] },
    { say: ['rook', 'Snow. I lost them in the snow.', 'worried'] },
    { wait: 0.6 },
];

export const foundry_done = [
    ...above('foundry'),
    ...across(4, { time: 2.2, feed: 0.4 }),
    { look: { zoom: 1.4, x: 0.5, y: 0.35, time: 6 } },
    { say: ['june', 'Halfway! Now look at the tower. All the power he took goes in there.'] },
    { scene: 'call', params: { locks: 4, mood: 'worried' }, melt: 0.5 },
    from(whole, 1.1), to(whole, 1.4, 9),
    { shake: 0.32, time: 12 },
    { say: ['june', 'It\'s right under my floor and it hums all night. I call it Kevin.', 'worried'] },
    { say: ['june', 'Nobody needs that much light. So what does he want it for?'] },
];

export const neon_done = [
    ...above('neon'),
    { scene: 'call', params: { locks: 5, opens: 0.8, storm: true, wide: 1.4 }, melt: 0.6 },
    { sfx: 'radio' },
    { say: ['june', 'Five. The Long Night starts at sunrise, so we finish tonight. All right?', 'worried'] },
    ...voss_2,
];

export const beach_done = [
    ...above('beach'),
    { scene: 'skyline', params: { lit: 6, from: 5, at: 0.6, ferry: true }, melt: 0.8 },
    { look: { zoom: 1.3, x: 1, y: 0.86, time: 8 } },
    { wait: 2.2 },
    { sfx: 'radio' },
    { say: ['june', 'Do you see that? The last ferry is turning round.', 'happy'] },
    { say: ['june', 'They saw the lights. They\'re all coming home.', 'happy'] },
    { scene: 'call', params: { locks: 6, opens: 0.8, mood: 'happy' }, melt: 0.5 },
    from(locks, 1.7), to(whole, 1.25, 5),
    { wait: 0.8 },
    { say: ['june', 'Six. I\'ve packed already. It took a minute, I own one screwdriver.', 'happy'] },
];

export const desert_done = [
    ...above('desert'),
    { scene: 'call', params: { locks: 7, opens: 1, wide: 2.4, mood: 'happy' }, melt: 0.6 },
    { wait: 2 },
    { sfx: 'radio' },
    { say: ['june', 'You found my spare transformer! And people said, "June, why bury it?"', 'happy'] },
    { say: ['june', 'Hank is taking it to the plaza downtown, under the old street lamp.'] },
    ...across(7, { time: 0.8 }),
    { look: { zoom: 1.25, x: 0.5, y: 0.6, time: 5 } },
    { say: ['june', 'If Voss burns everything else, that one lamp still has a switch.', 'worried'] },
];

export const garden_done = [
    ...above('garden'),
    { scene: 'call', params: { locks: 8, opens: 0.8 }, melt: 0.6 },
    from(whole, 1.2), to(locks, 1.55, 6),
    { sfx: 'radio' },
    { wait: 0.2 },
    { say: ['june', 'Eight. That\'s all of th', 'happy'] },
    { set: { door: true } },
    { sfx: 'door' },
    { wait: 1 },
    { say: ['june', 'Oh. Hello, corridor.', 'worried'] },
    to(whole, 1.2, 5),
    { say: ['june', 'The stairs are full of guards, so I\'m going up to the roof. Come and get me!', 'worried'] },
    ...voss_3,
];

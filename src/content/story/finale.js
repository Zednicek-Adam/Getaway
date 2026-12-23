// The plan, the turn, the rescue, the switch, the morning.
import { above } from './shots.js';

// Neon Strip, the vault: what Voss is really up to
export const blueprint = [
    { bars: 1 },
    { scene: 'blueprint', params: { spot: 'title' }, melt: 0.6 },
    { wait: 0.9 },
    { say: ['vivi', '"The Long Night." So that\'s not a party.', 'worried'] },
    { set: { spot: 'wires' } },
    { say: ['moss', 'Those are the city\'s main lines. All of them run to his tower.'] },
    { set: { spot: 'dawn' } },
    { say: ['moss', 'At sunrise he sends it all back at once. That burns out every wire we have.', 'worried'] },
    { set: { spot: 'forever' } },
    { say: ['vivi', 'So it\'s dark forever. Unless you buy it from him.', 'angry'] },
    { set: { spot: 'all' } },
    { wait: 1.2 },
];

// The Gardens: the proof is under Captain Rook's windscreen wiper
export const rook_turns = [
    { bars: 1 },
    { scene: 'drive', params: { region: 'garden', lit: false, car: 'rook', parked: true, folder: true }, melt: 0.6 },
    { look: { zoom: 1.25, x: 0.5, y: 0.75, time: 9 } },
    { wait: 1 },
    { say: ['dispatch', 'Captain? Did you get the driver?'] },
    { say: ['rook', 'Wait. There\'s something on my windscreen.'] },
    { scene: 'blueprint', params: { spot: 'title' }, melt: 0.4 },
    { wait: 1.3 },
    { set: { spot: 'after' } },
    { say: ['rook', 'Every light in the city. For good. And he signed it.', 'worried'] },
    { scene: 'drive', params: { region: 'garden', lit: false, car: 'rook', parked: true }, melt: 0.4 },
    { say: ['dispatch', 'Captain? The driver?'] },
    { say: ['rook', 'Forget the driver. I\'ve been chasing the wrong car.', 'angry'] },
    { set: { parked: false } },
    { sfx: 'boost' },
    { wait: 1.6 },
];

// Downtown: nobody is behind the window any more, because she is in the car
export const june_free = [
    { bars: 1 },
    { scene: 'call', params: { locks: 8, door: true, away: true }, melt: 0.6 },
    { look: { zoom: 1.4, x: 0.55, y: 0.45, time: 5 } },
    { wait: 1.6 },
    { sfx: 'door' },
    { scene: 'drive', params: { region: 'downtown', lit: false, parked: true }, melt: 0.5 },
    { wait: 0.5 },
    { say: ['june', 'Hi.', 'happy'], hold: 0.7 },
    { say: ['june', 'You look terrible.', 'happy'] },
    { wait: 0.6 },
    { say: ['june', 'I\'d hug you, but you need both hands. Drive!', 'happy'] },
    { set: { parked: false } },
    { sfx: 'boost' },
    { wait: 1.4 },
];

// Voss does not wait for morning
export const long_night = [
    { bars: 1 },
    { scene: 'office', params: { lit: 8, lever: 'up', mood: 'angry' }, melt: 0.5 },
    { look: { zoom: 1.2, x: 0.75, y: 0.62, time: 5 } },
    { wait: 0.8 },
    { say: ['voss', 'I did offer you all a contract.'] },
    { say: ['voss', 'Good night, everyone.'] },
    { music: { track: null } },
    { set: { lever: 'down' } },
    { sfx: 'powerdown' },
    { shake: 0.5 },
    { wait: 1.5 },
    { scene: 'skyline', params: { blackout: true, at: 0.1, step: 0.42, june: false }, cut: true },
    { look: { zoom: 1.2, x: 0.5, y: 0.4, time: 6 } },
    { all: [
        [{ sfx: 'powerdown' }, { wait: 1.4 }, { sfx: 'powerdown', vol: 0.8 }, { wait: 1.4 }, { sfx: 'powerdown' }, { wait: 1.2 }],
        [{ wait: 1.4 }, { say: ['june', 'That\'s the Long Night. It\'s coming down the street.', 'worried'] }],
    ] },
    { say: ['june', 'Don\'t look in the mirror. Just drive!', 'worried'] },
];

// The last switch. Then morning
export const ending = [
    { music: { track: 'finale' } },
    ...above('downtown', { from: 0.9, to: 0.45, time: 4.4 }),
    { scene: 'skyline', params: { lit: 9, from: 0, at: 0.3, step: 0.3, dead: 3, window: false }, melt: 0.8 },
    { wait: 3 },
    { say: ['moss', 'Well, look at that. Now I need sunglasses.', 'happy'] },

    // Two voices and a car door
    { scene: 'drive', params: { region: 'downtown', lit: true, car: 'rook', parked: true, siren: true }, melt: 0.5 },
    { look: { zoom: 1.15, x: 0.5, y: 0.7, time: 6 } },
    { wait: 0.4 },
    { say: ['voss', 'Do you know who I am?', 'angry'] },
    { say: ['rook', 'Yes. Mind your head.'] },
    { sfx: 'door' },
    { set: { parked: false } },
    { wait: 0.9 },

    { music: { track: 'dawn' } },
    { weather: 'clear' },
    { scene: 'dawn', params: { shot: 'wide' }, melt: 1.4 },
    { wait: 4.6 },
    { scene: 'dawn', params: { shot: 'car' }, melt: 0.9 },
    { wait: 0.8 },
    { say: ['june', 'So where are we going?'], hold: 0.6 },
    { wait: 0.9 },
    { say: ['june', 'You have no idea. Good.', 'happy'] },
    { wait: 0.8 },
    { say: ['june', 'I get to pick the station.', 'happy'] },
    { sfx: 'radio' },
    { wait: 0.7 },
    { say: ['june', 'Wake me up when there\'s sea. Or pancakes.', 'happy'] },
    { wait: 2.2 },
    { title: { big: 'THE END', small: 'The whole city is on.', color: '#fff7da', time: 3.4 } },
    { wait: 3.2 },
    { screen: 'credits' },
    { fade: { amount: 1, time: 0.4 } },
];

// All 81 blocks
export const complete = [
    { bars: 1 },
    { scene: 'skyline', params: { lit: 9, dead: 0.01, window: false }, melt: 0.8 },
    { look: { zoom: 1.12, x: 0.5, y: 0.5, time: 9 } },
    { wait: 1 },
    { say: ['moss', 'Eighty-one blocks. The electricity bill is going to be a novel.', 'happy'] },
    { sfx: 'done' },
    { title: { big: 'EVERY LIGHT IS ON', small: 'Thank you for playing', color: '#ffcd5c', time: 4 } },
    { wait: 3.8 },
];

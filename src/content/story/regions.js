// The first look at every part of town: its landmark, its name, one line from the person who lives there.
// Somebody is always about, so that there is a light to see by.
const open = [{ bars: 1, time: 0.4 }, { fade: { amount: 1, time: 0.25 } }];
const light = { fade: { amount: 0, time: 0.7 } };
const at = (x, y) => ({ x, y });

export const old_intro = [
    ...open,
    { spawn: { as: 'truck', kind: 'vosstruck', at: at(2240, 8120), team: 'voss' } },
    { spawn: { as: 'patrol', kind: 'patrol', at: at(2880, 9100), siren: true } },
    { glide: { car: 'truck', path: [at(2240, 8120), at(2240, 9000)], speed: 105 }, go: true },
    { glide: { car: 'patrol', path: [at(2880, 9060), at(2880, 8384), at(2300, 8384)], speed: 140, wait: 1 }, go: true },
    { cam: { from: { see: 'old_belltower', dy: -70 }, at: { see: 'old_belltower', dy: 20 }, fromZoom: 0.62, zoom: 0.92, time: 8 }, go: true },
    light,
    { title: { region: 'old', small: 'The first night' } },
    { wait: 2.6 },
    { say: ['moss', 'Listen to that. A whole town walking into its furniture.'] },
    { wait: 0.3 },
];

export const docks_intro = [
    ...open,
    { spawn: { as: 'tug', kind: 'tugboat', at: at(3040, 3300), a: Math.PI } },
    { glide: { car: 'tug', path: [at(3000, 3330), at(2300, 3260)], speed: 62 }, go: true },
    { cam: { from: { see: 'docks_lighthouse', dx: 60, dy: -60 }, at: { see: 'docks_lighthouse', dx: -30, dy: 20 }, fromZoom: 1.2, zoom: 0.78, time: 8 }, go: true },
    light,
    { title: { region: 'docks', small: 'Pearl' } },
    { wait: 2.4 },
    { say: ['pearl', 'Mind the edge, driver. Everybody finds it once.', 'happy'] },
    { wait: 0.3 },
];

export const frost_intro = [
    ...open,
    { spawn: { as: 'plough', kind: 'plough', at: at(60, 2240) } },
    { glide: { car: 'plough', path: [at(120, 2240), at(1000, 2240)], speed: 92 }, go: true },
    { cam: { from: { see: 'frost_lodge', dy: -170 }, at: { see: 'frost_lodge', dy: 30 }, fromZoom: 0.68, zoom: 0.95, time: 8 }, go: true },
    light,
    { title: { region: 'frost', small: 'Otto' } },
    { wait: 2.4 },
    { say: ['otto', 'No power, no heat. This morning my beard froze to the door.', 'worried'] },
    { wait: 0.3 },
];

export const foundry_intro = [
    ...open,
    { cam: { from: { see: 'foundry_furnace', dy: -40 }, at: { see: 'foundry_furnace', dy: 40 }, fromZoom: 1.35, zoom: 0.66, time: 8 }, go: true },
    light,
    { title: { region: 'foundry', small: 'Ida' } },
    { wait: 2.4 },
    { say: ['ida', 'Voss locked us out of our own mill. My crew has hammers and free time.', 'angry'] },
    { wait: 0.3 },
];

// Two cars on a start line, and a third that shows us the flamingo
export const neon_intro = [
    ...open,
    { spawn: { as: 'vivi', kind: 'racer', at: at(6640, 1528), paint1: '#ff40bf', siren: false } },
    { spawn: { as: 'other', kind: 'hotrod', at: at(6600, 1548) } },
    { spawn: { as: 'fan', kind: 'taxi', at: at(6846, 1500), a: -Math.PI / 2 } },
    { cam: { from: { see: 'neon_flamingo', dx: -40, dy: 82 }, at: { see: 'neon_flamingo', dx: 300, dy: 120 }, fromZoom: 1.1, zoom: 0.8, time: 8 }, go: true },
    light,
    { title: { region: 'neon', small: 'Vivi' } },
    { wait: 1.7 },
    { sfx: 'boost' },
    { glide: { car: 'vivi', path: [at(6640, 1528), at(7360, 1528), at(7360, 1000)], speed: 330 }, go: true },
    { glide: { car: 'other', path: [at(6600, 1548), at(7360, 1548), at(7360, 1000)], speed: 300 }, go: true },
    { wait: 0.8 },
    { say: ['vivi', 'Nine casinos and not one sign on. I look amazing, you just can\'t tell.', 'happy'] },
    { wait: 0.3 },
];

export const beach_intro = [
    ...open,
    { spawn: { as: 'ferry', kind: 'ferry', at: at(9080, 4000), a: Math.PI / 2 } },
    { glide: { car: 'ferry', path: [at(9080, 4240), at(9080, 4900)], speed: 46 }, go: true },
    { spawn: { as: 'cab', kind: 'taxi', at: at(8688, 4950) } },
    { glide: { car: 'cab', path: [at(8688, 4900), at(8688, 4330), at(8560, 4224), at(8384, 4224)], speed: 95 }, go: true },
    { cam: { from: at(8740, 4400), at: at(8790, 4530), fromZoom: 0.72, zoom: 0.92, time: 8 }, go: true },
    light,
    { title: { region: 'beach', small: 'Sol' } },
    { wait: 2.4 },
    { say: ['sol', 'Everybody\'s leaving town and nobody\'s surfing. That\'s how you know.'] },
    { wait: 0.3 },
];

export const desert_intro = [
    ...open,
    { spawn: { as: 'rig', kind: 'bigrig', at: at(7300, 7360) } },
    { spawn: { as: 'load', kind: 'trailer', at: at(7240, 7360), lights: false } },
    { glide: { car: 'rig', path: [at(7560, 7360), at(8600, 7360)], speed: 108 }, go: true },
    { glide: { car: 'load', path: [at(7508, 7360), at(8548, 7360)], speed: 108 }, go: true },
    { cam: { from: { see: 'desert_dino', dx: 0, dy: -80 }, at: { see: 'desert_dino', dx: 130, dy: -50 }, fromZoom: 1.05, zoom: 0.72, time: 8 }, go: true },
    light,
    { title: { region: 'desert', small: 'Hank' } },
    { wait: 2.4 },
    { say: ['hank', 'Long road. No lights. Bad coffee. Two of those we can fix.'] },
    { wait: 0.3 },
];

export const garden_intro = [
    ...open,
    { spawn: { as: 'one', kind: 'guard', at: at(4470, 8800), ai: 'guard' } },
    { spawn: { as: 'two', kind: 'guard', at: at(4760, 8890), ai: 'guard' } },
    { spawn: { as: 'three', kind: 'guard', at: at(4800, 8660), ai: 'guard' } },
    { glide: { car: 'one', path: [at(4460, 8800), at(4760, 8800)], speed: 28 }, go: true },
    { glide: { car: 'two', path: [at(4780, 8900), at(4440, 8900)], speed: 30 }, go: true },
    { glide: { car: 'three', path: [at(4800, 8600), at(4800, 8860)], speed: 26 }, go: true },
    { cam: { from: { see: 'garden_mansion', dy: 10 }, at: { see: 'garden_mansion', dy: 130 }, fromZoom: 0.6, zoom: 1, time: 8 }, go: true },
    light,
    { title: { region: 'garden', small: 'Dr. Fern' } },
    { wait: 2.4 },
    { say: ['fern', 'Hello. Sorry. Could you whisper? His guards are in my hedges.', 'worried'] },
    { wait: 0.3 },
];

// The private army circles the tower all night
const ring = [at(4288, 4700), at(4288, 4500), at(4336, 4395), at(4469, 4299), at(4608, 4288), at(4747, 4299), at(4880, 4395), at(4928, 4544), at(4928, 4672), at(4880, 4821), at(4747, 4917), at(4469, 4917), at(4336, 4821), at(4288, 4672)];
export const downtown_intro = [
    ...open,
    { spawn: { as: 'one', kind: 'vossuv', at: ring[0], team: 'voss' } },
    { spawn: { as: 'two', kind: 'vossuv', at: ring[0], team: 'voss' } },
    { spawn: { as: 'three', kind: 'riot', at: ring[7], siren: true } },
    { glide: { car: 'one', path: ring, speed: 110 }, go: true },
    { glide: { car: 'two', path: [at(4288, 4780), ...ring.slice(0, -1)], speed: 110 }, go: true },
    { glide: { car: 'three', path: [...ring.slice(7), ...ring.slice(0, 7)], speed: 110 }, go: true },
    { cam: { from: { see: 'voss_tower', dy: -80 }, at: { see: 'voss_tower', dy: 50 }, fromZoom: 1.35, zoom: 0.6, time: 8.5 }, go: true },
    light,
    { title: { region: 'downtown', small: 'June' } },
    { wait: 2.6 },
    { say: ['june', 'See the big ugly tower? I\'m the one waving from the roof.', 'happy'] },
    { wait: 0.3 },
];

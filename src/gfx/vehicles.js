// Vehicles from above, drawn from a few shapes at any angle. x points forward, y to the right, one unit is one art pixel.
import { rgb, withA, R, O, P, L, draw } from './px.js';

// Paint is put on later, so that one drawing does for every colour: how light it is there, 100 = the paint as it is
const p1 = (k) => withA(k | k << 8 | k << 16, 252), p2 = (k) => withA(k | k << 8 | k << 16, 251);
const DARK = rgb('#0b0c10'), GLASS = rgb('#161d25'), SHINE = rgb('#33424f'), TYRE = rgb('#141416'), CHROME = rgb('#9a9a95'), GREY = rgb('#4b4d50'), BLACK = rgb('#1a1b1f');
const HEAD = withA(rgb('#fff0c2'), 253), TAIL = withA(rgb('#d3241c'), 250);
const BEACON = [withA(rgb('#ff2a2a'), 249), withA(rgb('#2f6bff'), 248)];

function car({ l, w, cab = [-0.32, 0.2], roof = 0.16, body = p1, hood = 0, bed = false, box = null, stripe = null, bar = null, wing = 0, round = 2.4, rack = false, sign = null, bull = false, doors = null }) {
    const a = l / 2, b = w / 2, c0 = l * cab[0], c1 = l * cab[1];
    const out = [
        R(-a - 0.6, -b - 0.6, l + 1.2, w + 1.2, DARK, round + 0.4),
        ...[-1, 1].flatMap((s) => [R(a * 0.52, s * b - 0.9, 4.4, 1.8, TYRE), R(-a * 0.72, s * b - 0.9, 4.4, 1.8, TYRE)]),
        R(-a, -b, l, w, body(88), round),
        R(-a + 0.8, -b + 1.1, l - 1.6, w - 2.2, body(104), round),
        R(c1, -b * 0.62, a - c1 - 1, b * 1.24, body(116), 1),                  // bonnet, a little lighter down the middle
    ];
    if (hood) out.push(R(c1 + 1.5, -1.6, a - c1 - 4, 3.2, BLACK, 0.8));
    if (stripe) out.push(R(-a + 0.4, -1.5, l - 0.8, 1.1, stripe), R(-a + 0.4, 0.4, l - 0.8, 1.1, stripe));
    if (doors) out.push(R(c0 + 1, -b + 0.1, c1 - c0 - 2, w - 0.2, doors));
    if (box) {
        const [x0, x1, col, line] = box;
        out.push(R(c0, -b + 0.9, c1 - c0, w - 1.8, GLASS, 1), R(c0, -b + 1.8, (c1 - c0) * 0.55, w - 3.6, body(112), 0.6));
        out.push(R(a * 1 - l + x0, -b - 0.5, x1 - x0, w + 1, DARK, 0.8), R(a - l + x0 + 0.6, -b, x1 - x0 - 1.2, w, col(94), 0.6), R(a - l + x0 + 1.6, -b + 1, x1 - x0 - 3.2, w - 2, col(110), 0.4));
        if (line) for (let i = x0 + 4; i < x1 - 2; i += 5) out.push(R(a - l + i, -b + 1, 0.9, w - 2, col(92)));
    } else {
        out.push(P([[c1 + 1.6, -b * 0.62], [c1 + 1.6, b * 0.62], [c1 - 0.6, b - 1], [c0 + 1, b - 1], [c0 - 1, b * 0.6], [c0 - 1, -b * 0.6], [c0 + 1, -b + 1], [c1 - 0.6, -b + 1]], GLASS));
        out.push(P([[c1 + 0.8, -b * 0.5], [c1 + 0.8, -b * 0.05], [c1 - 1, -b * 0.2], [c1 - 1, -b * 0.62]], SHINE));
        const r0 = c0 + l * 0.05, r1 = c1 - l * roof * 0.75;
        out.push(R(r0, -b + 1.9, r1 - r0, w - 3.8, body(98), 1.2), R(r0 + 0.6, -b + 2.6, r1 - r0 - 1.2, w - 5.2, body(122), 1));
        if (rack) for (const x of [r0 + 1.4, r0 + (r1 - r0) / 2, r1 - 1.8]) out.push(R(x, -b + 1.6, 0.8, w - 3.2, BLACK));
        if (bed) out.push(R(-a + 1.4, -b + 1.6, c0 + a - 2.6, w - 3.2, BLACK, 0.4), R(-a + 2.2, -b + 2.4, c0 + a - 4.2, w - 4.8, GREY));
    }
    if (wing) out.push(R(-a - 0.2, -b + 0.4, 1.9, w - 0.8, BLACK, 0.5));
    if (sign) out.push(R(-1.6, -2.4, 2.4, 4.8, sign, 0.5));
    if (bar) { const x = bar.x ?? (c0 + c1) / 2 - 1.2; out.push(R(x, -b + 1.6, 2.4, w - 3.2, BLACK, 0.4), R(x + 0.3, -b + 2, 1.8, b - 2.6, BEACON[0]), R(x + 0.3, 0.6, 1.8, b - 2.6, BEACON[1])); }
    if (bull) out.push(R(a - 0.3, -b + 1.4, 1.5, w - 2.8, BLACK, 0.4));
    for (const s of [-1, 1]) {
        out.push(R(a - 1.5, s > 0 ? b - 3.4 : -b + 0.9, 1.7, 2.5, HEAD, 0.4), R(-a - 0.1, s > 0 ? b - 3.3 : -b + 0.7, 1.3, 2.6, TAIL));
        out.push(R(c1 - 1.4, s > 0 ? b - 0.1 : -b - 1, 1.7, 1.1, body(80)));
    }
    return out;
}
const white = () => rgb('#b9bcbd'), ink = (k) => rgb(k > 110 ? '#2b2e36' : k > 95 ? '#23262d' : '#1a1c22'), navy = (k) => rgb(k > 110 ? '#26364d' : k > 95 ? '#1f2d41' : '#182334');
const crate = (k) => rgb(k > 105 ? '#77776f' : '#64645d'), steel = (k) => rgb(k > 105 ? '#6f7a7d' : '#5a6467');

function bus({ l = 48, w = 15, body = p1 }) {
    const a = l / 2, b = w / 2, out = [R(-a - 0.6, -b - 0.6, l + 1.2, w + 1.2, DARK, 2), R(-a, -b, l, w, body(90), 1.6), R(-a + 1, -b + 1.4, l - 2, w - 2.8, body(114), 1), R(a - 3.2, -b + 1, 2.3, w - 2, GLASS, 0.6)];
    for (let i = 0; i < 3; i++) out.push(R(-a + 8 + i * 12, -2.6, 6, 5.2, body(94), 0.6));
    for (const s of [-1, 1]) out.push(R(a - 1.2, s > 0 ? b - 3.2 : -b + 0.8, 1.5, 2.4, HEAD), R(-a - 0.1, s > 0 ? b - 3 : -b + 0.6, 1.2, 2.4, TAIL));
    return out;
}
function train(l, w, engine) {
    const a = l / 2, b = w / 2, c = engine ? (k) => rgb(k > 100 ? '#5d3a2c' : '#4a2f25') : (k) => rgb(k > 100 ? '#4d5052' : '#3e4143');
    const out = [R(-a, -b - 0.6, l, w + 1.2, DARK, 1), R(-a + 0.6, -b, l - 1.2, w, c(90), 1), R(-a + 2, -b + 1.6, l - 4, w - 3.2, c(110))];
    if (engine) out.push(R(a - 9, -b + 1.2, 3, w - 2.4, GLASS), R(-a + 5, -3, 12, 6, BLACK, 1), R(-a + 20, -2, 7, 4, GREY), R(a - 1.4, -2, 1.6, 4, HEAD));
    else for (let i = 5; i < l - 4; i += 6) out.push(R(-a + i, -b + 1, 1, w - 2, c(90)));
    return out;
}

// name: what the garage calls it. size: how long it is, for lamps and for the sheet
export const VEHICLES = {
    wren: { l: 22, w: 11, paint: ['#7d2f28', '#c9b98f'], shapes: () => car({ l: 22, w: 11, cab: [-0.3, 0.14], round: 2.8 }) },
    estate: { l: 25, w: 11.4, paint: ['#46564c', '#c9b98f'], shapes: () => car({ l: 25, w: 11.4, cab: [-0.45, 0.17], rack: true }) },
    pickup: { l: 26, w: 12, paint: ['#4a5a66', '#c9b98f'], shapes: () => car({ l: 26, w: 12, cab: [-0.1, 0.2], bed: true, roof: 0.1 }) },
    hatch: { l: 20.5, w: 11, paint: ['#8a8579', '#22252b'], shapes: () => car({ l: 20.5, w: 11, cab: [-0.42, 0.17], round: 2.6, wing: 1 }) },
    van: { l: 27, w: 12.6, paint: ['#8d8b84', '#5b6a70'], shapes: () => car({ l: 27, w: 12.6, cab: [0.14, 0.36], roof: 0.08, box: [0, 17, p1, true] }) },
    taxi: { l: 25, w: 11.4, paint: ['#a97f2e', '#22252b'], shapes: () => car({ l: 25, w: 11.4, sign: withA(rgb('#ffe2a0'), 253) }) },
    coupe: { l: 24.5, w: 11.6, paint: ['#2b3a4d', '#b9bcbd'], shapes: () => car({ l: 24.5, w: 11.6, cab: [-0.28, 0.1], round: 3.2 }) },
    muscle: { l: 26.5, w: 12.4, paint: ['#1f2024', '#a5562f'], shapes: () => car({ l: 26.5, w: 12.4, cab: [-0.26, 0.06], hood: 1, stripe: p2(105), wing: 1 }) },
    offroad: { l: 24, w: 12.8, paint: ['#4d5540', '#22252b'], shapes: () => car({ l: 24, w: 12.8, cab: [-0.44, 0.18], round: 1.6, rack: true, bull: true }) },
    sport: { l: 25, w: 12.2, paint: ['#a83a22', '#1a1b1f'], shapes: () => car({ l: 25, w: 12.2, cab: [-0.2, 0.12], round: 4, wing: 1, hood: 0 }) },
    interceptor: { l: 25.5, w: 11.8, paint: ['#3b3f46', '#8a8a86'], shapes: () => car({ l: 25.5, w: 11.8, bull: true, doors: p2(100) }) },
    bus: { l: 46, w: 14.4, paint: ['#6d6a58', '#8d8a80'], shapes: () => bus({ l: 46, w: 14.4 }) },
    sedan: { l: 24.5, w: 11.2, paint: ['#57595c', '#c9b98f'], shapes: () => car({ l: 24.5, w: 11.2 }) },
    boxtruck: { l: 36, w: 14, paint: ['#6a4238', '#8f8c84'], shapes: () => car({ l: 36, w: 14, cab: [0.22, 0.42], roof: 0.05, box: [0, 25, crate, true] }) },
    cashvan: { l: 32, w: 14, paint: ['#3d4a4c', '#a97f2e'], shapes: () => car({ l: 32, w: 14, cab: [0.17, 0.38], roof: 0.05, body: steel, box: [0, 20, steel, false], doors: null }).concat([R(-9, -1.6, 11, 3.2, rgb('#b08a35'))]) },
    courier: { l: 30, w: 13, paint: ['#a9adb0', '#38d6ff'], shapes: () => car({ l: 30, w: 13, cab: [0.16, 0.36], roof: 0.05, body: (k) => rgb(k > 105 ? '#a3a8ac' : '#888e93'), box: [0, 19, (k) => rgb(k > 105 ? '#b4b9bd' : '#8f959a'), false] }).concat([P([[-4, 0], [-1, -3.4], [2, 0], [-1, 3.4]], withA(rgb('#6fe3ff'), 253))]) },
    patrol: { l: 25, w: 11.4, police: true, shapes: () => car({ l: 25, w: 11.4, body: ink, doors: white(), bar: {} }) },
    pursuit: { l: 25.5, w: 11.8, police: true, shapes: () => car({ l: 25.5, w: 11.8, cab: [-0.28, 0.12], body: navy, bar: {}, bull: true, round: 3 }) },
    riot: { l: 31, w: 14, police: true, shapes: () => car({ l: 31, w: 14, cab: [0.18, 0.4], roof: 0.05, body: navy, box: [0, 20, navy, true], bar: { x: 6.6 }, bull: true }) },
    ambulance: { l: 30, w: 13, police: true, shapes: () => car({ l: 30, w: 13, cab: [0.18, 0.4], roof: 0.05, body: (k) => rgb(k > 105 ? '#b3b4b0' : '#94958f'), box: [0, 20, (k) => rgb(k > 105 ? '#bcbdb8' : '#9b9c96'), false], bar: { x: 5.6 } }).concat([R(-8, -3.4, 2, 6.8, rgb('#a83a22')), R(-10.4, -1, 6.8, 2, rgb('#a83a22'))]) },
    loco: { l: 56, w: 17, shapes: () => train(56, 17, true) },
    railcar: { l: 53, w: 16, shapes: () => train(53, 16, false) },
    heli: { l: 34, w: 12, shapes: () => [L([-17, 0], [2, 0], [2, 4], ink(100)), R(-18.5, -4.6, 2.6, 9.2, ink(120), 0.6), O(6, 0, 9, 5.6, DARK), O(6, 0, 8.2, 4.9, navy(110)), P([[7, -3.8], [12.6, -2], [14, 0], [12.6, 2], [7, 3.8]], GLASS), P([[8, -3], [12, -1.6], [12, -0.6], [8, -1.2]], SHINE), R(2, -6.4, 9, 0.8, CHROME), R(2, 5.6, 9, 0.8, CHROME)] },
};
export const ANGLES = 48;
export function drawVehicle(kind, i) {
    const v = VEHICLES[kind], size = Math.ceil(Math.hypot(v.l, v.w)) + 4;
    const a = i / ANGLES * Math.PI * 2, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
    const w = Math.min(size, Math.ceil(v.l * c + (v.w + 3) * s) + 4) | 1, h = Math.min(size, Math.ceil(v.l * s + (v.w + 3) * c) + 4) | 1;
    return draw(v.shapes(), { w, h, a });
}
export const angleIndex = (a) => ((Math.round(a / (Math.PI * 2) * ANGLES) % ANGLES) + ANGLES) % ANGLES;
export const spec = (kind) => VEHICLES[kind] ?? VEHICLES.sedan;

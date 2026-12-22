import { Builder } from './builder';
import { shadeHex } from './props';

// Every vehicle, built nose towards +x, about 0.8 tiles long, wheels on y = 0.
// Each returns a BufferGeometry; view.js wraps them in meshes.

const GLASS = '#1c2a40', TYRE = '#15161f', CHROME = '#c8ccd8', LAMP = '#fff3c4', TAIL = '#ff3a3a';
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const cache = new Map();

export function vehicleGeometry(name, paint = 0) {
    const k = `${name}:${paint}`;
    if (!cache.has(k)) {
        const b = new Builder();
        const g = MODELS[name](b, hex(paint)) ?? b;
        const made = g.geometry();
        made.userData.keep = true;
        cache.set(k, made);
    }
    return cache.get(k);
}

function wheels(b, dx, dz, r = 0.075, w = 0.07) {
    for (const x of [-dx, dx]) for (const z of [-dz, dz]) b.drum(x, r, z, r, w, TYRE, { alongZ: true, cap: '#6a6e80', n: 7 });
}

function lights(b, front, back, z, y, size = 0.07) {
    for (const s of [-1, 1]) {
        b.box(front, y, s * z, 0.03, size, size * 1.3, LAMP, { glow: 1 });
        b.box(back, y, s * z, 0.03, size * 0.8, size * 1.4, TAIL, { glow: 0.8 });
    }
}

function sedan(b, c, { roof = c, stripe = null } = {}) {
    wheels(b, 0.23, 0.17);
    b.box(0, 0.07, 0, 0.8, 0.12, 0.38, c, { taper: 0.02 });
    b.box(0.25, 0.18, 0, 0.3, 0.03, 0.35, shadeHex(c, 1.1), { taper: 0.05 });
    b.box(-0.06, 0.18, 0, 0.42, 0.13, 0.33, GLASS, { taper: 0.26, taperZ: 0.14, top: roof });
    b.box(-0.06, 0.305, 0, 0.3, 0.02, 0.27, roof);
    b.box(-0.33, 0.18, 0, 0.13, 0.03, 0.35, shadeHex(c, 0.95));
    b.box(0.4, 0.06, 0, 0.03, 0.05, 0.36, CHROME);
    b.box(-0.4, 0.06, 0, 0.03, 0.05, 0.36, CHROME);
    if (stripe) for (const z of [-0.06, 0.06]) {
        b.box(0.25, 0.205, z, 0.3, 0.012, 0.05, stripe);
        b.box(-0.06, 0.322, z, 0.3, 0.012, 0.05, stripe);
        b.box(-0.33, 0.205, z, 0.13, 0.012, 0.05, stripe);
    }
    lights(b, 0.405, -0.405, 0.13, 0.12);
}

const MODELS = {
    brick(b, c) { sedan(b, c, { stripe: '#f6f1e2' }); },

    cabbie(b, c) {
        sedan(b, c);
        for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box(-0.3 + i * 0.12, 0.12, s * 0.193, 0.06, 0.035, 0.01, i % 2 ? '#1a1a24' : '#f6f1e2');
        b.box(-0.06, 0.325, 0, 0.09, 0.07, 0.2, '#ffe27a', { glow: 1 });
    },

    vandal(b, c) { // long bonnet, short tail, engine through the hood
        wheels(b, 0.25, 0.185, 0.085, 0.09);
        b.box(0, 0.07, 0, 0.86, 0.11, 0.4, c, { taper: 0.02 });
        b.box(0.24, 0.18, 0, 0.36, 0.035, 0.37, shadeHex(c, 1.1), { taper: 0.06 });
        b.box(0.24, 0.21, 0, 0.14, 0.08, 0.13, '#30323e', { top: CHROME });
        b.box(-0.12, 0.18, 0, 0.36, 0.11, 0.33, GLASS, { taper: 0.3, taperZ: 0.16, top: c });
        b.box(-0.12, 0.29, 0, 0.22, 0.02, 0.26, c);
        b.box(-0.39, 0.2, 0, 0.09, 0.09, 0.03, '#22232c');
        b.box(-0.4, 0.28, 0, 0.13, 0.025, 0.42, shadeHex(c, 0.8));
        for (const z of [-0.07, 0.07]) b.box(0.05, 0.182, z, 0.76, 0.01, 0.05, '#15161f');
        for (const s of [-1, 1]) b.drum(-0.42, 0.06, s * 0.12, 0.025, 0.06, CHROME, { n: 6 });
        lights(b, 0.435, -0.435, 0.14, 0.11);
    },

    bento(b, c) { // tiny van, big face
        wheels(b, 0.2, 0.15);
        b.box(0, 0.07, 0, 0.7, 0.18, 0.36, c);
        b.box(0, 0.25, 0, 0.68, 0.14, 0.35, GLASS, { taper: 0.06, top: '#f4efe2' });
        b.box(-0.08, 0.245, 0, 0.42, 0.13, 0.365, '#f4efe2');
        b.box(0, 0.39, 0, 0.62, 0.03, 0.32, '#f4efe2');
        b.box(-0.1, 0.42, 0, 0.3, 0.05, 0.2, '#b58a5c');
        for (const s of [-1, 1]) b.box(-0.08, 0.28, s * 0.186, 0.12, 0.07, 0.01, '#e2373f', { glow: 0.2 });
        lights(b, 0.355, -0.355, 0.12, 0.14, 0.08);
    },

    dresina(b, c) { // a pick-up on rail wheels
        wheels(b, 0.24, 0.17);
        for (const x of [-0.36, 0.38]) {
            b.drum(x, 0.05, -0.2, 0.05, 0.03, CHROME, { alongZ: true, n: 7 });
            b.drum(x, 0.05, 0.2, 0.05, 0.03, CHROME, { alongZ: true, n: 7 });
            b.box(x, 0.05, 0, 0.03, 0.03, 0.4, '#5a5e70');
        }
        b.box(0, 0.08, 0, 0.8, 0.1, 0.36, c);
        b.box(0.12, 0.18, 0, 0.3, 0.17, 0.34, GLASS, { taper: 0.14, top: c });
        b.box(0.12, 0.35, 0, 0.26, 0.02, 0.3, c);
        b.box(-0.23, 0.18, 0.16, 0.34, 0.08, 0.03, c);
        b.box(-0.23, 0.18, -0.16, 0.34, 0.08, 0.03, c);
        b.box(-0.39, 0.18, 0, 0.03, 0.08, 0.34, c);
        b.box(-0.23, 0.18, 0, 0.3, 0.06, 0.24, '#8a6a48');
        b.box(0.12, 0.37, 0, 0.08, 0.06, 0.08, '#ff9a2c', { glow: 1 });
        for (let i = 0; i < 4; i++) b.box(0.4, 0.07, -0.15 + i * 0.1, 0.03, 0.06, 0.05, i % 2 ? '#1a1a24' : '#ffd23c');
        lights(b, 0.405, -0.405, 0.12, 0.14);
    },

    madam(b, c) { // a hearse
        wheels(b, 0.27, 0.17);
        b.box(0, 0.07, 0, 0.94, 0.12, 0.38, c);
        b.box(0.32, 0.19, 0, 0.28, 0.03, 0.34, shadeHex(c, 1.2));
        b.box(-0.12, 0.19, 0, 0.66, 0.15, 0.34, GLASS, { taper: 0.1, taperZ: 0.1, top: c });
        b.box(-0.14, 0.34, 0, 0.56, 0.025, 0.3, shadeHex(c, 0.85));
        for (const s of [-1, 1]) {
            b.box(-0.24, 0.2, s * 0.173, 0.24, 0.1, 0.012, '#8a5ce0', { glow: 0.5 });
            b.box(0, 0.15, s * 0.193, 0.9, 0.015, 0.01, CHROME);
        }
        b.box(0.45, 0.22, 0, 0.03, 0.07, 0.02, CHROME);
        lights(b, 0.475, -0.475, 0.13, 0.12);
    },

    loaf(b) { // it is bread
        wheels(b, 0.22, 0.15);
        b.box(0, 0.06, 0, 0.78, 0.17, 0.36, '#b5702e', { taper: -0.03 });
        b.box(0, 0.23, 0, 0.8, 0.13, 0.38, '#c98840', { taper: 0.12, taperZ: 0.3, top: '#e2ac62' });
        for (let i = -1; i <= 1; i++) b.box(i * 0.2, 0.352, 0, 0.05, 0.02, 0.24, '#fbe6b8', { rot: 0.35 });
        b.box(0.385, 0.16, 0, 0.03, 0.09, 0.26, GLASS);
        lights(b, 0.4, -0.4, 0.13, 0.1);
    },

    visitor(b, c) { // not from round here
        b.cyl(0, 0.12, 0, 0.12, 0.36, 0.07, '#8e98ae', { n: 12 });
        b.cyl(0, 0.19, 0, 0.36, 0.17, 0.08, '#c6d0e2', { n: 12 });
        b.cyl(0, 0.27, 0, 0.16, 0.09, 0.12, c, { n: 9, glow: 0.8 });
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            b.box(Math.cos(a) * 0.31, 0.185, Math.sin(a) * 0.31, 0.05, 0.04, 0.05, i % 2 ? '#ff5ad0' : '#5affc8', { glow: 1 });
        }
        b.cyl(0, 0.03, 0, 0.2, 0.1, 0.09, '#5affc8', { n: 9, glow: 1 });
    },

    // --- the law ---------------------------------------------------------------

    police(b, c) { // paint: 0 city, otherwise the region's livery
        const [main, second] = c === '#000000' ? ['#f2f4f8', '#1e2230'] : [c, '#f2f4f8'];
        wheels(b, 0.23, 0.17);
        b.box(0, 0.07, 0, 0.8, 0.12, 0.38, second);
        b.box(0, 0.071, 0, 0.36, 0.122, 0.384, main);
        b.box(0.25, 0.18, 0, 0.3, 0.03, 0.35, second);
        b.box(-0.05, 0.18, 0, 0.42, 0.12, 0.33, GLASS, { taper: 0.24, taperZ: 0.14, top: main });
        b.box(-0.05, 0.3, 0, 0.3, 0.02, 0.27, main);
        b.box(-0.33, 0.18, 0, 0.13, 0.03, 0.35, second);
        b.box(0.42, 0.06, 0, 0.04, 0.11, 0.3, '#30343f');
        lights(b, 0.405, -0.405, 0.13, 0.12);
    },

    swat(b, c) {
        const main = c === '#000000' ? '#2c3348' : shadeHex(c, 0.6);
        wheels(b, 0.26, 0.19, 0.09, 0.08);
        b.box(0, 0.08, 0, 0.88, 0.26, 0.42, main);
        b.box(0.3, 0.2, 0, 0.24, 0.12, 0.425, GLASS);
        b.box(-0.05, 0.34, 0, 0.72, 0.05, 0.38, shadeHex(main, 1.25), { taper: 0.06 });
        b.box(-0.2, 0.39, 0, 0.16, 0.06, 0.16, '#151824');
        b.box(0.46, 0.07, 0, 0.06, 0.16, 0.4, '#8a90a4');
        for (const s of [-1, 1]) b.box(-0.12, 0.2, s * 0.213, 0.3, 0.06, 0.01, '#f2f4f8');
        lights(b, 0.445, -0.445, 0.15, 0.13);
    },

    lightbar(b) { b.box(0, 0, 0, 0.07, 0.045, 0.24, '#ffffff', { glow: 1 }); },

    van(b) { // the prison transport
        wheels(b, 0.26, 0.18, 0.085, 0.08);
        b.box(0, 0.08, 0, 0.9, 0.3, 0.4, '#e0862c');
        b.box(0.33, 0.22, 0, 0.2, 0.13, 0.405, GLASS);
        b.box(-0.06, 0.38, 0, 0.76, 0.03, 0.38, '#f4efe2');
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(-0.32 + i * 0.13, 0.2, s * 0.203, 0.05, 0.12, 0.01, '#20222e');
        b.box(-0.06, 0.41, 0, 0.1, 0.06, 0.1, '#ff9a2c', { glow: 1 });
        lights(b, 0.455, -0.455, 0.14, 0.14);
    },

    courier(b) { // diamonds, badly hidden
        wheels(b, 0.25, 0.18, 0.08);
        b.box(0, 0.08, 0, 0.84, 0.12, 0.38, '#2f8fb0');
        b.box(0.28, 0.2, 0, 0.24, 0.16, 0.36, GLASS, { taper: 0.16, top: '#5fc8e8' });
        b.box(-0.14, 0.2, 0, 0.52, 0.2, 0.38, '#5fc8e8', { top: '#a8ecff' });
        b.at(-0.14, 0.44, 0);
        b.cyl(0, 0, 0, 0.0, 0.11, 0.1, '#c8fbff', { n: 6, glow: 0.7 });
        b.cyl(0, 0.1, 0, 0.11, 0.06, 0.04, '#ffffff', { n: 6, glow: 0.9 });
        b.home();
        lights(b, 0.425, -0.425, 0.13, 0.13);
    },

    civ0(b) { sedan(b, '#8fa3b8'); },
    civ1(b) { sedan(b, '#c2a06a', { roof: '#f2ead8' }); },
    civ2(b) { MODELS.bento(b, '#7fb0a0'); },
    civ3(b) { sedan(b, '#b46a78'); },
    civ4(b) {
        wheels(b, 0.25, 0.17);
        b.box(0, 0.08, 0, 0.84, 0.1, 0.36, '#6f8f5a');
        b.box(0.14, 0.18, 0, 0.28, 0.16, 0.34, GLASS, { taper: 0.14, top: '#6f8f5a' });
        b.box(-0.22, 0.18, 0, 0.36, 0.16, 0.28, '#a87a4a');
        lights(b, 0.425, -0.425, 0.12, 0.13);
    },
    civ5(b) { // ice cream
        MODELS.bento(b, '#f3b6c8');
        b.cyl(-0.1, 0.47, 0, 0.0, 0.07, 0.1, '#e0a860', { n: 6 });
        b.cyl(-0.1, 0.57, 0, 0.08, 0.03, 0.08, '#fff2f6', { n: 7 });
    },

    // --- the railway ---------------------------------------------------------------

    engine(b, c) { bogies(b); engineBody(b, c === '#000000' ? '#8a2436' : c, '#e8b84a'); },
    coach(b, c) {
        const main = c === '#000000' ? '#8a2436' : c;
        bogies(b);
        b.box(0, 0.14, 0, 1.26, 0.34, 0.5, main, { win: 0 });
        for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box(-0.5 + i * 0.2, 0.28, s * 0.252, 0.12, 0.12, 0.01, '#ffd98a', { glow: 0.9 });
        for (const s of [-1, 1]) b.box(0, 0.2, s * 0.253, 1.26, 0.03, 0.01, '#e8c878');
        b.box(0, 0.48, 0, 1.28, 0.07, 0.52, '#e8dcc0', { taper: 0.02, taperZ: 0.35 });
    },
    gold(b, c) {
        const main = c === '#000000' ? '#3a4258' : shadeHex(c, 0.7);
        bogies(b);
        b.box(0, 0.14, 0, 1.24, 0.38, 0.5, main);
        for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(-0.5 + i * 0.25, 0.14, s * 0.253, 0.05, 0.38, 0.02, shadeHex(main, 1.35));
        for (const s of [-1, 1]) {
            b.box(0, 0.22, s * 0.262, 0.26, 0.24, 0.02, '#e8b84a', { glow: 0.35 });
            b.box(0, 0.31, s * 0.275, 0.07, 0.07, 0.02, '#5a3a10');
        }
        b.box(0, 0.52, 0, 1.2, 0.05, 0.46, shadeHex(main, 1.2));
        b.box(0, 0.57, 0, 0.5, 0.05, 0.24, '#e8b84a', { glow: 0.4 });
    },
    flat(b) { // the car-carrier: the way out
        bogies(b);
        b.box(0, 0.12, 0, 1.28, 0.07, 0.5, '#7a5a40', { top: '#9a7650' });
        for (const s of [-1, 1]) b.box(0, 0.19, s * 0.24, 1.28, 0.05, 0.03, '#5fd8ff', { glow: 0.7 });
        for (let i = 0; i < 6; i++) b.box(-0.5 + i * 0.2, 0.191, 0, 0.05, 0.004, 0.36, i % 2 ? '#ffd23c' : '#30303a');
    },
    guard(b, c) {
        const main = c === '#000000' ? '#b8344a' : c;
        bogies(b);
        b.box(0.06, 0.14, 0, 1.06, 0.3, 0.48, main);
        b.box(0.1, 0.44, 0, 0.4, 0.14, 0.34, shadeHex(main, 1.15), { top: '#e8dcc0' });
        b.box(0.06, 0.44, 0, 1.1, 0.04, 0.52, '#e8dcc0');
        b.box(-0.58, 0.12, 0, 0.14, 0.05, 0.48, '#5a4232');
        for (const s of [-1, 1]) {
            b.box(-0.62, 0.17, s * 0.22, 0.03, 0.2, 0.03, '#e8b84a');
            b.box(-0.5, 0.36, s * 0.18, 0.04, 0.09, 0.09, '#ff2a3a', { glow: 1 });
        }
        b.box(-0.48, 0.18, 0, 0.02, 0.2, 0.16, '#2a2030');
    },
    turret(b, c) {
        const main = shadeHex(c, 0.6);
        bogies(b);
        b.box(0, 0.14, 0, 1.24, 0.26, 0.5, main, { taper: 0.06 });
        b.cyl(0, 0.4, 0, 0.22, 0.17, 0.15, '#e8b84a', { n: 8, glow: 0.15 });
        b.box(-0.3, 0.46, 0, 0.4, 0.06, 0.06, '#2a2432');
        for (const s of [-1, 1]) b.box(0, 0.26, s * 0.25, 1.1, 0.03, 0.02, '#ff3a3a', { glow: 0.8 });
    },

    ship(b) {
        b.box(0, -0.35, 0, 3.4, 0.5, 1.0, '#8a3440', { taper: -0.03, top: '#8c7a62' });
        b.box(1.9, -0.3, 0, 0.6, 0.48, 0.6, '#8a3440', { taper: 0.5 });
        b.box(-1.2, 0.15, 0, 0.7, 0.55, 0.8, '#f0eadb', { win: 2, seed: 2 });
        b.cyl(-1.35, 0.7, 0, 0.15, 0.13, 0.36, '#d8433c', { n: 8, top: '#20202a' });
        const cols = ['#c8503f', '#3d7ea6', '#d9a23a', '#4f8f68'];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.box(-0.4 + i * 0.75, 0.15 + j * 0.29 * (i % 2), (j - 0.5) * 0.42, 0.7, 0.28, 0.38, cols[(i + j * 2) % 4]);
    },

    heli(b) {
        b.box(0.05, 0, 0, 0.62, 0.26, 0.3, '#26304a', { taper: 0.2 });
        b.box(0.3, 0.05, 0, 0.22, 0.16, 0.26, '#7fd0ff', { taper: 0.3, glow: 0.3 });
        b.box(-0.5, 0.1, 0, 0.6, 0.09, 0.08, '#26304a');
        b.box(-0.78, 0.1, 0, 0.12, 0.26, 0.04, '#e8b84a');
        for (const s of [-1, 1]) b.box(0.05, -0.1, s * 0.18, 0.6, 0.03, 0.03, '#8a90a4');
        b.box(0, -0.06, 0, 0.1, 0.06, 0.1, '#ffffff', { glow: 1 });
    },
    rotor(b) {
        b.box(0, 0, 0, 1.7, 0.02, 0.08, '#aeb6c8');
        b.box(0, 0, 0, 0.08, 0.02, 1.7, '#aeb6c8');
    },

    // --- on the road --------------------------------------------------------------------

    coin(b) {
        b.drum(0, 0.17, 0, 0.13, 0.045, '#ffc52e', { alongZ: true, n: 10, cap: '#ffe07a', glow: 0.35 });
        b.box(0, 0.1, 0, 0.035, 0.14, 0.06, '#c07a10', { glow: 0.2 });
    },
    bag(b) {
        b.cyl(0, 0.03, 0, 0.13, 0.17, 0.12, '#b58a4a', { n: 8 });
        b.cyl(0, 0.15, 0, 0.17, 0.06, 0.12, '#c99c58', { n: 8 });
        b.cyl(0, 0.27, 0, 0.05, 0.1, 0.06, '#c99c58', { n: 8 });
        b.box(0, 0.1, 0.16, 0.09, 0.12, 0.02, '#ffd23c', { glow: 0.8 });
    },
    goldbar(b) {
        b.box(0, 0.06, 0, 0.36, 0.11, 0.17, '#ffb81c', { taper: 0.2, top: '#ffe58a', glow: 0.55 });
        b.box(0.02, 0.17, 0.0, 0.3, 0.1, 0.15, '#ffc93c', { taper: 0.2, top: '#fff0a8', glow: 0.6, rot: 0.6 });
    },
    loose(b) {
        b.box(0, 0.05, 0, 0.32, 0.18, 0.2, '#4a7a52', { top: '#5f9a68' });
        b.box(0, 0.23, 0, 0.12, 0.05, 0.04, '#2a3a30');
        b.box(0, 0.1, 0.105, 0.08, 0.08, 0.01, '#d8ffc0', { glow: 0.8 });
    },
    crate(b) {
        b.box(0, 0.03, 0, 0.32, 0.3, 0.32, '#b0793c', { top: '#cf9650' });
        for (const s of [-1, 1]) { b.box(0, 0.03, s * 0.165, 0.33, 0.05, 0.02, '#7a4e24'); b.box(0, 0.28, s * 0.165, 0.33, 0.05, 0.02, '#7a4e24'); }
        b.box(0, 0.12, 0.17, 0.14, 0.12, 0.01, '#ff4d3c', { glow: 0.9 });
    },
    bomb(b) {
        b.cyl(0, 0.05, 0, 0.09, 0.15, 0.1, '#2c3044', { n: 9 });
        b.cyl(0, 0.15, 0, 0.15, 0.07, 0.11, '#3a3f58', { n: 9 });
        b.box(0, 0.26, 0, 0.06, 0.05, 0.06, '#8a90a4');
        b.box(0.02, 0.31, 0, 0.04, 0.05, 0.04, '#ff8a2c', { glow: 1 });
    },
    rocket(b) {
        b.drum(0, 0.15, 0, 0.06, 0.3, '#f2f4f8', { n: 7 });
        b.box(0.2, 0.11, 0, 0.1, 0.08, 0.08, '#e2373f', { rot: 0, glow: 0.4 });
        for (const s of [-1, 1]) b.box(-0.14, 0.13, s * 0.08, 0.1, 0.03, 0.08, '#e2373f');
        b.box(-0.18, 0.12, 0, 0.06, 0.06, 0.06, '#ffb52e', { glow: 1 });
    },
    nitro(b) {
        b.cyl(0, 0.03, 0, 0.09, 0.09, 0.22, '#2f8fff', { n: 8, glow: 0.35 });
        b.cyl(0, 0.25, 0, 0.09, 0.04, 0.05, '#a8d8ff', { n: 8, glow: 0.5 });
        b.box(0, 0.3, 0, 0.05, 0.04, 0.05, CHROME);
        b.box(0, 0.1, 0.092, 0.08, 0.1, 0.01, '#ffffff', { glow: 1 });
    },
    armor(b) {
        b.box(0, 0.03, 0, 0.28, 0.2, 0.18, '#3fbf74', { top: '#7fe8a4', glow: 0.25 });
        b.box(0, 0.23, 0, 0.12, 0.04, 0.05, '#dfffe8');
        b.box(0, 0.075, 0.095, 0.05, 0.12, 0.01, '#ffffff', { glow: 1 });
        b.box(0, 0.11, 0.095, 0.12, 0.05, 0.012, '#ffffff', { glow: 1 });
    },
    pass(b) { // a railway ticket
        b.box(0, 0.05, 0, 0.32, 0.2, 0.03, '#ffe9b8', { glow: 0.5 });
        b.box(-0.1, 0.05, 0, 0.03, 0.2, 0.04, '#e2553f', { glow: 0.4 });
        b.box(0.05, 0.12, 0.018, 0.14, 0.02, 0.01, '#5a3a2a');
        b.box(0.05, 0.17, 0.018, 0.14, 0.02, 0.01, '#5a3a2a');
    },
    life(b) {
        b.at(0, 0.06, 0, 0);
        b.box(-0.07, 0.1, 0, 0.14, 0.1, 0.1, '#ff4d6a', { glow: 0.6 });
        b.box(0.07, 0.1, 0, 0.14, 0.1, 0.1, '#ff4d6a', { glow: 0.6 });
        b.box(0, 0.04, 0, 0.2, 0.08, 0.1, '#ff4d6a', { glow: 0.6 });
        b.box(0, 0, 0, 0.09, 0.05, 0.1, '#ff4d6a', { glow: 0.6 });
        b.home();
    },
    hotbag(b) {
        b.box(0, 0.08, 0, 0.46, 0.24, 0.24, '#8a5a34', { top: '#a8703f' });
        b.box(0, 0.32, 0, 0.16, 0.06, 0.05, '#4a2e1c');
        b.box(0, 0.14, 0.125, 0.12, 0.12, 0.01, '#ffd23c', { glow: 1 });
        b.box(0.12, 0.3, 0, 0.12, 0.05, 0.1, '#ffd23c', { glow: 0.8 });
    },
    barrel(b) {
        b.cyl(0, 0, 0, 0.14, 0.14, 0.32, '#c8352c', { n: 8, top: '#8a2420', glow: 0.15 });
        b.cyl(0, 0.1, 0, 0.145, 0.145, 0.04, '#ffd23c', { n: 8, glow: 0.7 });
        b.cyl(0, 0.32, 0, 0.09, 0.0, 0.2, '#ffae3c', { n: 6, glow: 1 });
    },
    roadblock(b) { // across a road running along x
        for (const z of [-0.26, 0.26]) {
            b.box(0, 0, z, 0.1, 0.24, 0.08, '#e8e8ee');
            b.box(0, 0.24, z, 0.08, 0.06, 0.08, '#ff3a3a', { glow: 1 });
        }
        for (let i = 0; i < 6; i++) b.box(0, 0.13, -0.35 + i * 0.14, 0.06, 0.1, 0.14, i % 2 ? '#f4f4f8' : '#e2373f');
    },
    barrierPost(b) {
        b.box(0, 0, 0, 0.12, 0.3, 0.12, '#e8e8ee', { top: '#c8352c' });
        b.box(0, 0.3, 0, 0.16, 0.12, 0.06, '#20222e');
    },
    barrierArm(b) { // pivots at the origin, lies along +x
        for (let i = 0; i < 6; i++) b.box(0.06 + i * 0.13, -0.02, 0, 0.13, 0.045, 0.045, i % 2 ? '#f6f6fa' : '#e2373f', { glow: 0.25 });
    },
    lampRed(b) { b.box(0, 0, 0, 0.07, 0.07, 0.03, '#ff2a2a', { glow: 1 }); },
    mast(b) {
        b.box(0, 0.07, 0, 0.5, 0.14, 0.5, '#5a6478');
        b.cyl(0, 0.2, 0, 0.2, 0.05, 1.9, '#c8433c', { n: 4 });
        for (let i = 0; i < 4; i++) b.cyl(0, 0.4 + i * 0.42, 0, 0.18 - i * 0.03, 0.17 - i * 0.03, 0.12, '#f4f4f8', { n: 4 });
        b.box(0.14, 1.3, 0.1, 0.18, 0.18, 0.06, '#e8ecf4');
        b.box(0, 2.1, 0, 0.1, 0.1, 0.1, '#ff2a3a', { glow: 1 });
    },
    bridgeLeaf(b) { // one half of the span, hinged at the origin, along +x
        b.box(0.5, -0.06, 0, 1.0, 0.06, 0.94, '#7a6450', { top: '#8a7058' });
        for (const s of [-1, 1]) b.box(0.5, 0, s * 0.45, 1.0, 0.09, 0.05, '#c8503f');
        for (let i = 0; i < 3; i++) b.box(0.2 + i * 0.3, 0.001, 0, 0.14, 0.004, 0.05, '#f2e6c0');
    },
    devil(b) {
        for (let i = 0; i < 8; i++) {
            const y = i * 0.24, r = 0.12 + i * i * 0.012;
            b.cyl(Math.sin(i * 1.3) * 0.06, y, Math.cos(i * 1.3) * 0.06, r, r + 0.06, 0.2, i % 2 ? '#e8b878' : '#cf9656', { n: 7 });
        }
    },
};

function bogies(b) {
    b.box(0, 0.08, 0, 1.3, 0.06, 0.4, '#22202c');
    for (const x of [-0.42, -0.24, 0.24, 0.42]) for (const s of [-1, 1]) b.drum(x, 0.07, s * 0.2, 0.07, 0.05, '#17161f', { alongZ: true, n: 7, cap: '#8a8ea0' });
}

function engineBody(b, main, gold) {
    b.box(-0.42, 0.14, 0, 0.42, 0.5, 0.5, main);
    b.box(-0.42, 0.42, 0, 0.3, 0.14, 0.51, '#ffdc8a', { glow: 0.8 });
    b.box(-0.42, 0.64, 0, 0.5, 0.06, 0.56, gold);
    b.drum(0.18, 0.36, 0, 0.21, 0.8, main, { n: 9, cap: '#2a2430' });
    for (const x of [-0.1, 0.18, 0.44]) b.drum(x, 0.36, 0, 0.222, 0.05, gold, { n: 9 });
    b.cyl(0.46, 0.54, 0, 0.07, 0.11, 0.22, '#2a2430', { n: 8, top: '#0e0d14' });
    b.cyl(0.1, 0.55, 0, 0.08, 0.05, 0.1, gold, { n: 8 });
    b.box(0.62, 0.05, 0, 0.16, 0.14, 0.44, gold, { taper: 0.5, taperZ: 0.1 });
    b.box(0.6, 0.34, 0, 0.05, 0.13, 0.13, '#fffbe0', { glow: 1 });
}


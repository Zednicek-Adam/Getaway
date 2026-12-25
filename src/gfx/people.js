// People from above: shoes, shoulders and arms, and a head, each a layer of its own so that somebody standing up looks it.
import { rgb, shade, R, O, L, P, draw } from './px.js';

const SKIN = ['#b98a6b', '#8f6248', '#c79c7c', '#6b4634'].map(rgb), D = rgb('#15161a');
const look = (skin, hair, top, legs, more = {}) => ({ skin: SKIN[skin], hair: rgb(hair), top: rgb(top), legs: rgb(legs), ...more });
export const LOOKS = {
    dan: look(0, '#3b2c22', '#7a7458', '#2f3642'),
    dan_mask: look(0, '#1c1d21', '#6d6850', '#2b2f38', { mask: true }),
    dan_prison: look(0, '#3b2c22', '#8a5a34', '#7c5130', { patch: rgb('#cfc8b4') }),
    dan_guard: look(0, '#28303c', '#4b5a52', '#2a2f36', { cap: true }),
    dan_waiter: look(0, '#3b2c22', '#c9c4b6', '#1f2126'),
    anna: look(0, '#6a4630', '#6d4a4f', '#333a48', { long: true }), ellie: look(0, '#7a5236', '#a07a3c', '#3c465a', { long: true, small: 0.76 }), sam: look(0, '#4a3526', '#4f6a72', '#33394a', { small: 0.66 }),
    frank: look(2, '#9a8f80', '#6a5a46', '#2a2724'), hale: look(3, '#1b1a1a', '#6b6355', '#2c2c30'), otto: look(2, '#c2beb4', '#8a5a34', '#7c5130', { patch: rgb('#cfc8b4') }), moss: look(1, '#23201e', '#37506a', '#2a3340'),
    watch: look(0, '#1d2430', '#2f3f58', '#1f242e', { cap: true }), heavy: look(2, '#1a1a1c', '#232428', '#1a1b1f', { big: 1.16 }), cop: look(0, '#141c2b', '#1f2f4e', '#171c28', { cap: true, badge: rgb('#c9b25e') }), warden: look(2, '#33372c', '#5d6150', '#33362e', { cap: true }),
    teller_0: look(0, '#2e221c', '#8f9298', '#26282e', { long: true }), teller_1: look(3, '#171414', '#77808c', '#26282e'), teller_2: look(2, '#b08b52', '#6d7a72', '#2b2c30', { long: true }),
    folk_0: look(0, '#4a3a2c', '#6a4038', '#2f3440'), folk_1: look(1, '#1c1816', '#44586a', '#3a342c', { long: true }), folk_2: look(2, '#8a857c', '#5c5f4a', '#2c2e33'), folk_3: look(3, '#141212', '#6f6246', '#262a33'), folk_4: look(0, '#5a2f22', '#53485f', '#2a2a33', { long: true }), folk_5: look(2, '#2a211c', '#7a7468', '#3a3e46'),
    child: look(0, '#6b4a30', '#a8443a', '#3a4356', { long: true, small: 0.72 }),
    inmate_0: look(1, '#1a1716', '#8a5a34', '#7c5130', { patch: rgb('#cfc8b4') }), inmate_1: look(0, '#7a5a3a', '#8a5a34', '#7c5130', { patch: rgb('#cfc8b4') }), inmate_2: look(3, '#141212', '#8a5a34', '#7c5130', { patch: rgb('#cfc8b4') }), inmate_3: look(2, '#4a4038', '#8a5a34', '#7c5130', { patch: rgb('#cfc8b4') }),
};
const get = (who) => LOOKS[who] ?? LOOKS.folk_0;
const scale = (shapes, k) => (k === 1 ? shapes : shapes.filter(Boolean).map((s) => (s.k === 'rect' ? { ...s, x: s.x * k, y: s.y * k, w: s.w * k, h: s.h * k, r: s.r * k } : s.k === 'oval' ? { ...s, x: s.x * k, y: s.y * k, rx: s.rx * k, ry: s.ry * k } : s.k === 'poly' ? { ...s, p: s.p.map((q) => [q[0] * k, q[1] * k]) } : { ...s, a: s.a.map((v) => v * k), b: s.b.map((v) => v * k), t: Array.isArray(s.t) ? s.t.map((v) => v * k) : s.t * k })));

// pose: walk (step 0..3), aim, hit, work, hands (up), down, cower. Everything faces east
function feet(l, step) {
    const s = [0, 3.4, 0, -3.4][step], c = shade(l.legs, 0.8);
    return [R(-2.4 + s, -3.6, 5, 2.8, D, 1.2), R(-2.4 - s, 0.8, 5, 2.8, D, 1.2), R(-1.8 + s * 0.6, -3.3, 3.4, 2.3, c, 1), R(-1.8 - s * 0.6, 1, 3.4, 2.3, c, 1)];
}
function body(l, pose, step) {
    const s = pose === 'walk' ? [0, 2.6, 0, -2.6][step] : 0, dark = shade(l.top, 0.7), light = shade(l.top, 1.24), arm = (ax, ay, bx, by) => [L([ax, ay], [bx, by], 3.5, D), L([ax, ay], [bx, by], 2.4, dark), O(bx, by, 1.4, 1.4, l.skin)];
    const arms = pose === 'aim' ? [...arm(0.4, 4.4, 7, 0.9), ...arm(0.4, -4.4, 7, -0.9), R(6.6, -0.8, 5.4, 1.6, D)]
        : pose === 'hit' ? [...arm(0.4, 4.6, 7.4, 3), ...arm(0, -4.8, -1, -6)]
        : pose === 'work' ? [...arm(0.4, 4.4, 5.6, 2.2), ...arm(0.4, -4.4, 5.6, -2.2)]
        : pose === 'hands' ? [...arm(0, 4.6, 3, 7.4), ...arm(0, -4.6, 3, -7.4)]
        : [...arm(0, 5, 1 - s, 5.8), ...arm(0, -5, 1 + s, -5.8)];
    return [...arms, O(0, 0, 3.9, 6.1, D), O(0, 0, 3.2, 5.4, l.top), R(-2.6, -4.6, 1.5, 9.2, dark, 0.7), R(0.9, -3.8, 1.1, 7.6, light, 0.5), l.patch && R(-2.6, -2, 1.9, 4, l.patch), l.badge && R(1.8, 1.8, 1.1, 1.2, l.badge)];
}
function head(l) {
    const top = shade(l.hair, 1.35);
    if (l.mask) return [O(0.4, 0, 3.4, 3.1, D), O(0.4, 0, 2.8, 2.5, rgb('#26282d')), R(2, -1.5, 1, 3, l.skin), O(-0.4, -0.8, 1, 0.8, rgb('#3a3d44'))];
    if (l.cap) return [R(1.6, -2.4, 3.2, 4.8, D, 1.2), O(0.2, 0, 3.5, 3.2, D), O(0.2, 0, 2.9, 2.6, l.hair), R(2.2, -1.9, 1.9, 3.8, shade(l.hair, 0.65), 0.8), O(-0.4, -0.7, 1.2, 1, top)];
    return [l.long && O(-1.6, 0, 3.4, 3.5, D), l.long && O(-1.6, 0, 2.7, 2.9, l.hair), O(0.4, 0, 3.4, 3.1, D), O(0.6, 0, 2.7, 2.5, l.skin), O(-0.5, 0, 2.6, 2.7, l.hair), O(-1, -0.8, 1.2, 1, top)];
}
const lying = (l) => [
    L([-4, -1.6], [-11, -3], 3.4, D), L([-4, 1.6], [-11.4, 2.4], 3.4, D), L([-4, -1.6], [-10.6, -3], 2.3, l.legs), L([-4, 1.6], [-11, 2.4], 2.3, l.legs),
    L([1, -4], [5, -7], 3, D), L([1, 4], [-1, 7.6], 3, D), L([1, -4], [4.6, -6.8], 2, shade(l.top, 0.75)), L([1, 4], [-1, 7.2], 2, shade(l.top, 0.75)),
    R(-5, -4.4, 9.6, 8.8, D, 2.6), R(-4.3, -3.7, 8.2, 7.4, l.top, 2.2), O(6.6, 0.4, 3.3, 3, D), O(6.6, 0.4, 2.6, 2.4, l.mask ? rgb('#26282d') : l.hair), !l.mask && O(7.6, 1, 1.6, 1.5, l.skin),
];

export const DIRS = 16;
export function createPeople(art) {
    const at = (a) => ((Math.round(a / Math.PI * DIRS / 2) % DIRS) + DIRS) % DIRS;
    const layer = (name, i, size, shapes) => art.frame(`${name}_${i}`, () => ({ pic: draw(shapes(), { size, a: i / DIRS * Math.PI * 2 }) }));
    // o: {who, x, y, a, pose, step, z, tint, k: art px per unit}. Pushes its sprites through `put`
    return (put, o) => {
        const l = get(o.who), i = at(o.a ?? 0), k = (l.small ?? l.big ?? 1) * 1.16, step = Math.floor(o.step ?? 0) % 4, pose = o.pose ?? 'walk', z = o.z ?? 0, more = { tint: o.tint, alpha: o.alpha };
        if (pose === 'down') { put({ x: o.x, y: o.y, z: z + 1, sort: 0.6, f: layer(`h_${o.who}_down`, i, 35, () => scale(lying(l), k)), ...more }); return; }
        if (pose === 'cower') { put({ x: o.x, y: o.y, z: z + 2, sort: 0.7, f: layer(`h_${o.who}_cower`, i, 25, () => scale([L([0, 4], [4, 1.6], 3, D), L([0, -4], [4, -1.6], 3, D), O(-0.6, 0, 4.6, 5.2, D), O(-0.6, 0, 3.9, 4.5, l.top), R(-3, -3, 1.4, 6, shade(l.top, 0.7), 0.6), O(2.4, 0, 2.7, 2.6, l.hair), L([0.4, 3.8], [3.8, 1.4], 2, shade(l.top, 0.8)), L([0.4, -3.8], [3.8, -1.4], 2, shade(l.top, 0.8))], k)), ...more }); return; }
        put({ x: o.x, y: o.y, z, sort: 0.6, f: layer(`h_${o.who}_f${step}`, i, 21, () => scale(feet(l, step), k)), ...more });
        put({ x: o.x, y: o.y, z: z + 6 * k, sort: 1, f: layer(`h_${o.who}_${pose}${pose === 'walk' ? step : ''}`, i, 31, () => scale(body(l, pose, step), k)), ...more });
        put({ x: o.x, y: o.y, z: z + 9.5 * k, sort: 1, f: layer(`h_${o.who}_head`, i, 15, () => scale(head(l), k)), ...more });
    };
}
void P;

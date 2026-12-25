// The people in the films, from the side: a skeleton of a few joints, real proportions, clothes on top.
// Angles in degrees. Arms and legs hang at 0 and swing forward with bigger numbers; an elbow bends forward, a knee back.
import { rgb, shade } from './raster.js';

const RAD = Math.PI / 180;
const P = (o = {}) => ({ lean: 0, nod: 0, sN: 5, eN: 10, sF: -3, eF: 12, hN: 3, kN: 3, hF: -4, kF: 3, drop: 0, ...o });
export const POSES = {
    stand: P(), tired: P({ lean: 7, nod: 16, sN: 6, eN: 8, sF: 2, eF: 8 }), bowed: P({ lean: 12, nod: 34, sN: 8, eN: 10, sF: 4, eF: 12 }), proud: P({ lean: -3, nod: -5 }),
    sit: P({ drop: 25, hN: 88, kN: 88, hF: 84, kF: 80, sN: 22, eN: 46, sF: 18, eF: 52, lean: 4 }), sitBowed: P({ drop: 25, hN: 88, kN: 88, hF: 84, kF: 80, sN: 34, eN: 42, sF: 30, eF: 46, lean: 26, nod: 30 }),
    table: P({ drop: 25, hN: 88, kN: 92, hF: 84, kF: 84, sN: 40, eN: 62, sF: 46, eF: 54, lean: 8, nod: 6 }), tableBowed: P({ drop: 25, hN: 88, kN: 92, hF: 84, kF: 84, sN: 52, eN: 58, sF: 56, eF: 50, lean: 20, nod: 34 }),
    hands: P({ drop: 25, hN: 88, kN: 92, hF: 84, kF: 84, sN: 66, eN: 96, sF: 66, eF: 98, lean: 22, nod: 40 }),      // face in the hands
    drive: P({ drop: 27, hN: 78, kN: 52, hF: 82, kF: 50, sN: 58, eN: 34, sF: 62, eF: 30, lean: -10, nod: 4 }), carry: P({ sN: 26, eN: 84, sF: 28, eF: 80, lean: -3 }), give: P({ sN: 58, eN: 28, sF: 52, eF: 34, lean: 6 }), reach: P({ sN: 74, eN: 14, lean: 8 }),
    hold: P({ sN: 12, eN: 4 }), phone: P({ sN: 48, eN: 128, nod: 8 }), smoke: P({ sN: 40, eN: 122, sF: 10, eF: 20 }), hug: P({ sN: 54, eN: 60, sF: 46, eF: 68, lean: 6, nod: 14 }), hugLow: P({ sN: 40, eN: 40, sF: 34, eF: 46, lean: 14, nod: 30 }),
    kneel: P({ drop: 24, hN: 84, kN: 88, hF: -4, kF: 86, sN: 44, eN: 34, sF: 38, eF: 40, lean: 8, nod: 12 }), kneelHug: P({ drop: 24, hN: 84, kN: 88, hF: -4, kF: 86, sN: 50, eN: 62, sF: 42, eF: 70, lean: 10, nod: 20 }), tableSmoke: P({ drop: 25, hN: 88, kN: 92, hF: 84, kF: 84, sN: 40, eN: 118, sF: 46, eF: 54, lean: 2, nod: -2 }), crouch: P({ drop: 20, hN: 96, kN: 118, hF: 70, kF: 112, sN: 50, eN: 30, sF: 44, eF: 30, lean: 26 }),
    surrender: P({ sN: 148, eN: 26, sF: 142, eF: 30, nod: 4 }), cuffed: P({ sN: -26, eN: -18, sF: -22, eF: -14, lean: 9, nod: 22 }), work: P({ sN: 56, eN: 44, sF: 48, eF: 56, lean: 10, nod: 18 }), wall: P({ lean: -9, hN: 14, kN: 4, hF: 2, kF: 2, sN: 24, eN: 88, sF: 20, eF: 92 }), wave: P({ sN: 150, eN: 22 }), glass: P({ drop: 25, hN: 88, kN: 92, hF: 84, kF: 84, sN: 72, eN: 34, sF: 40, eF: 128, lean: 12, nod: 4 }), lie: P({ drop: 48, lean: -86, hN: 86, kN: 8, hF: 84, kF: 14, sN: 6, eN: 30, nod: -4 }), point: P({ sN: 86, eN: 4 }), arms: P({ sN: -10, eN: 100, sF: -6, eF: 106, lean: -2 }), sleepSit: P({ drop: 25, hN: 80, kN: 74, hF: 74, kF: 70, sN: 14, eN: 50, sF: 12, eF: 54, lean: -10, nod: 32 }),
};
const JOINTS = Object.keys(POSES.stand);

const skin = { a: '#b98b6c', b: '#8d6047', c: '#c59b7c', d: '#6d4836' };
const W = (h, hair, cut, top, legs, more = {}) => ({ h, skin: rgb(more.skin ?? skin.a), hair: rgb(hair), cut, top: rgb(top), legs: rgb(legs), shoes: rgb(more.shoes ?? '#1d1b1b'), wide: more.wide ?? 1, coat: more.coat, collar: more.collar && rgb(more.collar), belly: more.belly ?? 0, beard: more.beard && rgb(more.beard), glasses: more.glasses, dress: more.dress });
export const CAST = {
    dan: W(100, '#33271f', 'short', '#6b6249', '#33394a', { collar: '#4c4636', beard: '#5a4436' }), dan_work: W(100, '#33271f', 'short', '#4d5a68', '#3a4250', { collar: '#38434e', beard: '#5a4436' }), dan_home: W(100, '#33271f', 'short', '#7b776a', '#33394a', { beard: '#5a4436' }),
    dan_mask: W(100, '#17181b', 'mask', '#4c4638', '#262a33'), dan_prison: W(100, '#33271f', 'shaved', '#8a6038', '#7c5533', { collar: '#6f4c2c', beard: '#5a4436' }), dan_suit: W(100, '#33271f', 'short', '#3c3f48', '#33363e', { collar: '#a8a398' }), dan_old: W(99, '#8d877c', 'short', '#5e5a50', '#3a3e48', { collar: '#48453d', beard: '#77716a' }),
    anna: W(93, '#5e3d29', 'tied', '#7a5250', '#3a3f52', { dress: 0 }), anna_belly: W(93, '#5e3d29', 'tied', '#7a5250', '#3a3f52', { belly: 5.5 }), anna_coat: W(93, '#5e3d29', 'tied', '#5b4a52', '#3a3f52', { coat: 1 }), anna_old: W(93, '#7d6a5a', 'tied', '#5f6a6a', '#3a3f4c', { coat: 1 }), anna_night: W(93, '#5e3d29', 'tied', '#6f8088', '#4c5860', { belly: 5.5 }),
    ellie: W(63, '#6b4630', 'pig', '#9a7336', '#4a5568'), ellie_night: W(63, '#6b4630', 'long', '#8a949c', '#8a949c'), ellie_ten: W(76, '#6b4630', 'pig', '#5c7480', '#3c4354'), ellie_teen: W(92, '#6b4630', 'long', '#7a3f38', '#2f3546'), sam: W(48, '#46331f', 'short', '#5a7560', '#3d4452'), sam_kid: W(66, '#46331f', 'short', '#5a7560', '#3d4452'),
    moss: W(97, '#26211e', 'cap', '#3f566c', '#2c3440', { skin: skin.b, wide: 1.16, beard: '#2c2623', collar: '#2f4152' }), frank: W(102, '#93897b', 'back', '#5d4c3b', '#2b2724', { skin: skin.c, coat: 1, collar: '#c1b7a3' }), hale: W(99, '#1d1a19', 'shaved', '#7b715d', '#33312f', { skin: skin.d, coat: 1, collar: '#d0c9b8', beard: '#2a2422' }), hale_old: W(98, '#77726b', 'shaved', '#5d5a56', '#33312f', { skin: skin.d, coat: 1, collar: '#9a9588', beard: '#5f5a55' }),
    otto: W(94, '#bdb8ac', 'bald', '#8a6038', '#7c5533', { skin: skin.c, collar: '#6f4c2c', beard: '#a8a298', glasses: true }), guard: W(101, '#2b3026', 'cap', '#565b4a', '#333730', { wide: 1.08 }), cop: W(101, '#121826', 'cap', '#26344f', '#1a202d', { wide: 1.06 }), cop2: W(98, '#121826', 'cap', '#26344f', '#1a202d', { skin: skin.d }), judge: W(97, '#aaa498', 'back', '#1d1d20', '#1d1d20', { coat: 1, collar: '#c9c3b4' }),
    joe: W(97, '#8f8a80', 'back', '#a5aba8', '#a5aba8', { shoes: '#a5aba8', beard: '#a19c92' }), girl: W(60, '#2f231b', 'pig', '#5f7a86', '#3a3f4c'),
    clerk: W(95, '#4a3226', 'tied', '#6f5a3e', '#33353c'), boss: W(98, '#5a5148', 'back', '#5b6068', '#33363c', { collar: '#c4beae' }), man1: W(98, '#2a231e', 'short', '#4e4a44', '#2c2e36', { coat: 1 }), man2: W(100, '#46392c', 'cap', '#5b5246', '#2f3138', { skin: skin.b }), man3: W(96, '#1c1a1a', 'short', '#4a5560', '#2f333d', { skin: skin.d }), woman1: W(92, '#33241c', 'long', '#59484e', '#2f3038', { coat: 1 }), old1: W(88, '#a39c90', 'tied', '#665d58', '#3a3a40', { coat: 1 }),
};
const at = (x, y, a, l) => [x + Math.sin(a * RAD) * l, y + Math.cos(a * RAD) * l];

export function createActor(who, o = {}) {
    const a = { who, x: 0, y: 0, face: 1, pose: 'stand', cur: { ...POSES[o.pose ?? 'stand'] }, quick: 7, walk: 0, going: null, hand: null, look: 0, talk: 0, breath: Math.random() * 6, alpha: 1, tint: null, view: 'side', rim: null, ...o };
    if (o.pose) a.cur = { ...POSES[o.pose] };
    a.update = (dt) => {
        a.breath += dt;
        a.talk = Math.max(0, a.talk - dt);
        const want = POSES[a.pose] ?? POSES.stand, k = 1 - Math.exp(-dt * a.quick);
        for (const j of JOINTS) a.cur[j] += (want[j] - a.cur[j]) * k;
        if (a.going) {
            const g = a.going, left = g.x - a.x, step = g.speed * dt;
            if (!g.back) a.face = Math.sign(left) || a.face;
            if (Math.abs(left) <= step) { a.x = g.x; a.going = null; g.done(); } else { a.x += Math.sign(left) * step; a.walk += step / (CAST[a.who].h * 0.0105); }
        }
    };
    return a;
}

// One layer of light on the edge that faces the lamp, then the body itself
export function drawActor(g, a) {
    if (a.hidden) return;
    const c = CAST[a.who], k = c.h / 100;
    if (a.shadow !== false) g.oval(a.x, a.y, 13 * k, 1.7, SHADE);
    if (a.rim) { const [dx, dy, col] = a.rim; body(g, a, c, k, dx / g.cam.k, dy / g.cam.k, col); }
    body(g, a, c, k, 0, 0, 0);
}
const SHADE = rgb('#0b0b0d');

function body(g, a, c, k, ox, oy, flat) {
    const f = a.face, j = { ...a.cur }, x = a.x + ox, y = a.y + oy, moving = !!a.going;
    if (moving) {
        const q = a.walk, s = Math.sin(q), sw = a.going.slow ? 0.7 : 1;
        j.hN = s * 25 * sw; j.hF = -s * 25 * sw; j.kN = Math.max(0, Math.cos(q)) * 42 * sw + 4; j.kF = Math.max(0, -Math.cos(q)) * 42 * sw + 4;
        if (!a.arms) { j.sN = j.sN * 0.4 - s * 18 * sw; j.eN = 14 + Math.max(0, -s) * 12; } if (a.arms !== 'both') { j.sF = j.sF * 0.4 + s * 18 * sw; j.eF = 14 + Math.max(0, s) * 12; }
        j.drop = Math.abs(Math.cos(q)) * 1.3; j.lean += 3;
    }
    const col = (v, m = 1) => (flat || (m === 1 ? v : shade(v, m)));
    const X = (v) => x + v * f * k, Y = (v) => y + v * k, breathe = Math.sin(a.breath * 1.7) * 0.35;
    // In the skeleton's own space: x forward, y down, the floor at 0, all for somebody 100 tall
    const hip = [0, -50 + j.drop], up = (l, o = 0) => { const s = Math.sin(j.lean * RAD), q = Math.cos(j.lean * RAD); return [hip[0] + s * l + q * o, hip[1] - q * l + s * o]; };
    const neck = up(32), sh = up(28.5 + breathe), w = c.wide, limb = (p, q, r0, r1, v) => g.limb(X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), r0 * k, r1 * k, v), poly = (pts, v) => g.poly(pts.map(([u, v2]) => [X(u), Y(v2)]), v);
    const leg = (h, kn, m, o) => {
        const p = [hip[0] + o, hip[1]], q = at(...p, h, 24.5), r = at(...q, h - kn, 22.5);
        limb(p, q, 5.2 * w, 4, col(c.legs, m)); limb(q, r, 3.9, 2.7, col(c.legs, m));
        const flatFoot = Math.abs(h - kn) < 40;
        if (flatFoot) poly([[r[0] - 3, r[1] + 1], [r[0] + 2.4, r[1] + 0.4], [r[0] + 7.6, r[1] + 3], [r[0] + 7.6, r[1] + 4.6], [r[0] - 3.4, r[1] + 4.6]], col(c.shoes, m)); else limb(r, at(...r, h - kn + 70, 7), 2.4, 1.8, col(c.shoes, m));
    };
    const arm = (s, e, m) => {
        const q = at(sh[0], sh[1], s, 16.5), r = at(...q, s + e, 14.5), h = at(...r, s + e + 6, 3);
        limb(sh, q, 3.9 * w, 3.1, col(c.top, m)); limb(q, r, 3, 2.3, col(c.top, m)); limb(r, h, 2.1, 1.9, col(c.skin, m));
        return h;
    };
    const far = 0.68;
    if (a.held === 'far' || a.handF) item(g, a.handF, arm(j.sF, j.eF, far), X, Y, k, f, flat); else arm(j.sF, j.eF, far);
    leg(j.hF, j.kF, far, -0.8);
    leg(j.hN, j.kN, 1, 0.8);
    // the trunk, and what hangs from it
    const t = 5.6 * w, lo = up(-2), low = [lo[0], lo[1] + 1];
    if (c.coat) { const s = at(low[0], low[1], (j.hN + j.hF) * 0.42, 17); poly([up(31, -3), up(30.4, 2.6), up(26, t + 1), up(4, t), [low[0] + 6, low[1]], [s[0] + 6.4, s[1]], [s[0] - 6.8, s[1]], [low[0] - 6.4, low[1]], up(6, -t - 0.4), up(25, -t - 1)], col(c.top)); }
    poly([up(32, -2.6), up(31, 2.4), up(26, t + 0.6), up(14, t - 0.2 + c.belly), up(8, t + c.belly * 0.9), up(0, 5.2 * w), up(-4, 4.6 * w), up(-4, -5 * w), up(2, -5.4 * w), up(14, -t + 0.4), up(25, -t - 0.8), up(30, -t + 1.4)], col(c.top));
    if (!flat) {
        poly([up(30, -t + 1.6), up(25, -t - 0.6), up(12, -t + 0.6), up(0, -5.2 * w), up(0, -2.6), up(14, -2.4), up(27, -2.6)], shade(c.top, 0.76));
        if (!c.coat && !c.belly) poly([up(0.4, -5.2 * w), up(0.4, 5.2 * w), up(-1.6, 5 * w), up(-1.6, -5.2 * w)], shade(c.top, 0.62));
    }
    // neck and head
    const n = j.lean * 0.55 + j.nod + a.look + (a.talk > 0 ? Math.sin(a.breath * 13) * 1.6 : 0), hd = [neck[0] + Math.sin((j.lean + n * 0.3) * RAD) * 5, neck[1] - Math.cos((j.lean + n * 0.3) * RAD) * 5];
    limb([neck[0] - 0.4, neck[1] + 2], hd, 2.9, 2.6, col(c.skin, 0.82));
    if (c.collar) poly([up(32.6, -3.4), up(33, 2.4), up(28.6, 4), up(29, -4.4)], col(c.collar));
    const cs = Math.cos(n * RAD), sn = Math.sin(n * RAD), H = ([u, v]) => { const q = (v + 5) * 1, p = u; return [hd[0] + p * cs - q * sn * 1, hd[1] + p * sn + q * cs - 5]; };
    const face = (pts, v) => poly(pts.map(H), v), big = c.h < 80 ? 1 + (80 - c.h) / 90 : 1, S = (pts) => pts.map(([u, v]) => [u * big, v * big]);
    const hair = col(c.hair), sk = col(c.skin);
    if (c.cut === 'tied') { face(S([[-4, -9], [-8.6, -7], [-9.2, -3], [-7, -1.6], [-4, -4]]), col(c.hair, 0.8)); } if (c.cut === 'long') face(S([[-4, -11], [-7.4, -7], [-7.6, 3], [-6, 5], [-2, 4], [-1, -6]]), col(c.hair, 0.85)); if (c.cut === 'pig') { face(S([[-5, -8], [-9, -8.4], [-10.4, -3], [-8.4, 0], [-6, -4]]), col(c.hair, 0.85)); }
    // skull and profile: brow, nose, lips, chin, jaw
    const down = a.talk > 0 && Math.sin(a.breath * 17) > 0.2 ? 0.7 : 0;
    face(S([[-1, -13], [3, -12.4], [5, -9.6], [5.2, -7.2], [6.9, -4.6], [5.4, -3.8], [5.6, -2.2], [4.9, -1.2 + down], [4.8, 0.8 + down], [2.6, 2 + down], [-1.6, 0], [-4.2, -2], [-6, -6], [-5.4, -10]]), sk);
    if (!flat) {
        face(S([[1.4, 1.2], [-1.6, 0], [-4.2, -2], [-3, -4], [0, -2.2]]), shade(c.skin, 0.78));
        if (c.beard) face(S([[4.8, 0.8 + down], [2.6, 2 + down], [-1.6, 0], [-3, -3], [-1.6, -4.4], [1, -1.6], [4.6, -1.4 + down]]), c.beard);
        const blink = a.breath % 3.7 < 0.12 || a.shut;
        if (c.cut !== 'mask' || true) { const e = H([3.4 * big, -7 * big]); g.rect(X(e[0]) - 0.5 * k, Y(e[1]), 1.1 * k, blink ? 0.5 * k : 1.3 * k, blink ? shade(c.skin, 0.6) : rgb('#17120f')); }
        if (c.glasses) { const e = H([3.8, -7]); g.rect(X(e[0]) - 1.6 * k, Y(e[1]) - 1.2 * k, 3.2 * k, 0.6, rgb('#c9c2b0')); }
    }
    if (c.cut === 'bald') face(S([[-4.4, -3], [-6.6, -6], [-6, -9], [-4, -8], [-2.6, -4.4]]), hair);
    else if (c.cut === 'shaved') face(S([[-3, -3.4], [-6.3, -6], [-5.8, -10.2], [-1, -13.4], [3.4, -12.6], [4.6, -10], [1, -10.6], [-0.8, -7.4]]), hair);
    else if (c.cut === 'cap') { face(S([[-6.8, -8], [-6, -12], [-1, -14.4], [3.8, -13.4], [5, -9.6], [9.4, -8.6], [9.2, -7.8], [4, -8.4]]), hair); }
    else if (c.cut === 'mask') { face(S([[-1, -13.6], [3.4, -13], [5.6, -9.8], [5.7, -8.4], [2.2, -8.4], [2.2, -5.4], [6.6, -5], [6, -1], [5, 1.4], [2.6, 2.8], [-2.4, 0.8], [-6.6, -5], [-6, -10.6]]), hair); }
    else face(S([[-3, -2.6], [-6.4, -4.6], [-6.8, -9], [-3.6, -13.6], [1.6, -14.4], [5.2, -12.6], [5.4, -9.8], [3, -11], [0.6, -10], [-0.6, -6.6], [-2.2, -6]]), hair);
    if (!flat && c.cut !== 'mask' && c.cut !== 'cap') { const e = H([-0.8 * big, -5.4 * big]); g.oval(X(e[0]), Y(e[1]), 1 * k, 1.5 * k, shade(c.skin, 0.86)); }
    const hnd = arm(j.sN, j.eN, 1);
    if (a.hand) item(g, a.hand, hnd, X, Y, k, f, flat);
    a.at = { hand: [X(hnd[0]), Y(hnd[1])], head: [X(hd[0]), Y(hd[1] - 6)] };
}

// What a hand can hold
const C = (h) => rgb(h);
function item(g, what, h, X, Y, k, f, flat) {
    if (!what) return;
    const x = X(h[0]), y = Y(h[1]), r = (a, b, w, hh, c) => g.rect(x + a * k, y + b * k, w * k, hh * k, flat || C(c));
    switch (what) {
        case 'lunchbox': r(-7, 1.6, 14, 9, '#8a3a2e'); r(-7, 1.6, 14, 1.4, '#a94f3e'); r(-7, 5.6, 14, 1, '#5e261e'); r(-2, -0.4, 4, 1.6, '#3a3a3a'); break;
        case 'groceries': g.poly([[x - 7 * k, y - 9 * k], [x + 7 * k, y - 9 * k], [x + 6 * k, y + 8 * k], [x - 6 * k, y + 8 * k]], flat || C('#9a7f5a')); r(-5, -14, 2.4, 6, '#5d7a45'); r(0, -13, 5, 5, '#c79a5a'); r(-2, -12, 2, 4, '#b9b6ac'); break;
        case 'bag': g.oval(x, y + 9 * k, 11 * k, 6.4 * k, flat || C('#3d4236')); r(-6, 0, 1, 6, '#2a2d25'); r(5, 0, 1, 6, '#2a2d25'); r(-7, 7.6, 14, 1.2, '#565c4c'); break;
        case 'paper': g.poly([[x - 1 * k, y - 8 * k], [x + 7 * f * k, y - 9 * k], [x + 8 * f * k, y + 1 * k], [x, y + 2 * k]], flat || C('#d8d2c0')); break;
        case 'letter': r(-4, -3, 8, 5.4, '#d8d2c0'); r(-4, -3, 8, 0.8, '#a39d8c'); break;
        case 'phone': r(-1.4, -5, 2.8, 8, '#26282c'); break;
        case 'plate': g.oval(x + 4 * f * k, y - 1 * k, 8 * k, 1.8 * k, flat || C('#c9c5b8')); g.oval(x + 4 * f * k, y - 2.4 * k, 4.4 * k, 1.6 * k, flat || C('#9a7648')); break;
        case 'cup': r(-2, -5, 4.6, 5, '#c9c5b8'); break;
        case 'suitcase': r(-10, 2, 20, 14, '#5d4230'); r(-10, 6, 20, 1, '#3f2c20'); r(-3, -0.6, 6, 2.4, '#2a1f18'); break;
        case 'smoke': r(0, -1, 4 * f, 0.8, '#d8d2c0'); g.rect(x + 4 * f * k, y - 1 * k, 1, 1, own2); break;
        case 'gun': r(f > 0 ? -1 : -8, -4, 9, 2.4, '#1c1d20'); r(-1, -2, 2.4, 4, '#1c1d20'); break;
        case 'toy': r(-4, -4, 8, 3, '#a8443a'); r(-2, -6, 4, 2, '#a8443a'); g.oval(x - 2.4 * k, y - 0.6 * k, 1.2 * k, 1.2 * k, C('#1a1a1c')); g.oval(x + 2.4 * k, y - 0.6 * k, 1.2 * k, 1.2 * k, C('#1a1a1c')); break;
        case 'coin': r(-1, -1, 2, 1.6, '#c9a63c'); break;
        case 'money': r(-3, -3.4, 7, 4, '#7f9a66'); r(-3, -1.8, 7, 1, '#5b6e4c'); break;
        case 'milk': r(-2.4, -8, 5, 9, '#d5d3c8'); r(-2.4, -8, 5, 2, '#5f7f9a'); break;
        case 'book': r(-4, -5, 8, 6, '#4f6a72'); break;
        case 'sandwich': g.poly([[x - 4 * k, y - 1 * k], [x + 4 * k, y - 1 * k], [x + 4 * k, y - 5 * k], [x - 3 * k, y - 4 * k]], flat || C('#c9a46c')); r(-4, -3.2, 8, 1, '#7a8a4a'); break;
        case 'mask': g.poly([[x - 3 * k, y], [x + 4 * k, y - 1 * k], [x + 3 * k, y + 9 * k], [x - 2 * k, y + 8 * k]], flat || C('#17181b')); break;
        case 'coat': g.poly([[x - 6 * k, y - 2 * k], [x + 6 * k, y - 2 * k], [x + 7 * k, y + 16 * k], [x - 7 * k, y + 14 * k]], flat || C('#6b6249')); break;
        case 'purse': r(-3, -4, 6, 5, '#8a5a7a'); r(-1.4, -5.4, 3, 1.4, '#c9b25e'); break;
        case 'gift': r(-6, -9, 12, 10, '#8a4a3c'); r(-1, -9, 2, 10, '#c9b98c'); r(-6, -5, 12, 1.6, '#c9b98c'); break;
        case 'boy': { const s = Math.sign(f); g.limb(x - 1 * s * k, y - 14 * k, x, y - 1 * k, 4.6 * k, 4.4 * k, flat || C('#5a7560')); g.limb(x, y, x + 6 * s * k, y + 7 * k, 2.8 * k, 2.2 * k, flat || C('#3d4452')); g.limb(x + 6 * s * k, y + 7 * k, x + 4 * s * k, y + 14 * k, 2.2 * k, 1.8 * k, flat || C('#3d4452')); g.oval(x - 2 * s * k, y - 22 * k, 5 * k, 5.6 * k, flat || C('#b98b6c')); g.oval(x - 2 * s * k, y - 25 * k, 5.2 * k, 3.6 * k, flat || C('#46331f')); g.limb(x - 2 * s * k, y - 13 * k, x - 9 * s * k, y - 12 * k, 2 * k, 1.6 * k, flat || C('#4d6653')); break; }
        case 'keys': r(-0.6, 0, 1.2, 3, '#c9b25e'); break;
        case 'torch': r(0, -1, 7 * f, 2, '#3a3c40'); break;
        case 'bundle': g.oval(x, y - 1 * k, 8 * k, 4.6 * k, flat || C('#b9b3a2')); g.oval(x + 5.6 * f * k, y - 3 * k, 2.6 * k, 2.6 * k, flat || C('#c59b7c')); break;
        default:
    }
}
const own2 = (rgb('#ff8a3c') & 0xffffff | 253 << 24) >>> 0;

// Where the films happen. A set: back(g, t, v) behind the people, front(g, t, v) before them, light(t, v) -> {ambient, lights},
// air(g, t, v) after the light. `v` is whatever the scene has switched on or off. The floor is at y = 0, up is minus.
import { rgb, own, shade, grain } from './raster.js';

const flick = (t, s = 1) => (Math.sin(t * 23 * s) + Math.sin(t * 37 * s) > 1.4 ? 0.86 : 1);
const D = rgb('#121316');
// ---------------------------------------------------------------- pieces
const boards = (g, x, w, top, cols, h = 60) => g.fill(x, top, w, h, (u, v) => { const d = v - top, row = Math.floor(Math.sqrt(d / 3)), p = u * (1 - d / 260) + row * 37; return Math.floor(p / 44) * 44 + 1.1 > p || Math.floor(Math.sqrt(d / 3)) !== Math.floor(Math.sqrt(Math.max(0, d - 1) / 3)) ? shade(cols[0], 0.62) : cols[(Math.floor(p / 44) * 7 + row * 3 & 3) % cols.length]; });
const tiles = (g, x, w, top, a, b, h = 60) => g.fill(x, top, w, h, (u, v) => { const d = v - top, row = Math.floor(Math.sqrt(d / 4)), s = 1 + d / 90, i = Math.floor(u / (13 * s)); return (i + row) % 2 ? a : b; });
const plain = (g, x, y, w, h, c, k = 0.05) => g.fill(x, y, w, h, (u, v, i, j) => (grain(i, j) > 0.93 ? shade(c, 1 - k) : c));
function windowed(g, x, y, w, h, { sky = '#1a2434', frame = '#5b5145', lit, city = true, cross = true, seed = 1, curtain } = {}) {
    g.rect(x - 3, y - 3, w + 6, h + 6, rgb(frame));
    g.rect(x, y, w, h, lit ? own(sky) : rgb(sky));
    if (city) { for (let i = 0; i < w / 9; i++) { const bh = h * (0.2 + 0.45 * grain(i * 3 + seed, seed)); g.rect(x + i * 9, y + h - bh, Math.min(9, w - i * 9), bh, lit ? own('#5f6a78') : rgb('#10161f')); for (let k = 0; k < bh / 5 - 1; k++) if (grain(i * 5 + seed, k * 3) > 0.7) g.rect(x + i * 9 + 2 + (k % 2) * 3, y + h - bh + 2 + k * 5, 1.4, 2, own('#d9a659')); } }
    if (cross) { g.rect(x + w / 2 - 1, y, 2, h, rgb(frame)); g.rect(x, y + h * 0.42, w, 2, rgb(frame)); }
    if (curtain) { const c = rgb(curtain); for (const [a, b] of [[x - 6, 1], [x + w - 5, -1]]) for (let i = 0; i < 4; i++) g.rect(a + i * 3, y - 5, 3, h + 12, i % 2 ? c : shade(c, 0.8)), void b; }
    g.rect(x - 5, y + h + 3, w + 10, 3, shade(rgb(frame), 1.2));
}
function door(g, x, w, h, c, { knob = 1, glass } = {}) { const d = rgb(c); g.rect(x - 4, -h - 4, w + 8, h + 4, shade(d, 0.7)); g.rect(x, -h, w, h, d); g.rect(x + 4, -h + 6, w - 8, h * 0.36, glass ? own(glass) : shade(d, 0.86)); g.rect(x + 4, -h * 0.5, w - 8, h * 0.42, shade(d, 0.86)); g.rect(knob > 0 ? x + w - 6 : x + 3, -h * 0.48, 2.6, 2.6, rgb('#b39a58')); }
const pendant = (g, x, y, c = '#3b4640', on = true) => { g.line(x, -220, x, y - 8, D); g.poly([[x - 4, y - 9], [x + 4, y - 9], [x + 13, y], [x - 13, y]], rgb(c)); g.oval(x, y + 0.6, 6, 2.4, on ? own('#ffe3ae') : rgb('#4a463c')); };
const chair = (g, x, face, c = '#59422f') => { const k = rgb(c); g.rect(x - 9, -26, 18, 3, k); g.rect(x - 9, -24, 2.6, 24, k); g.rect(x + 6.4, -24, 2.6, 24, shade(k, 0.75)); const b = face > 0 ? -10 : 7.4; g.rect(x + b, -58, 2.8, 58, k); g.rect(x + (face > 0 ? -10 : 6.4), -58, 4, 4, shade(k, 1.15)); g.rect(x + (face > 0 ? -9 : 6), -48, 3, 3, shade(k, 1.1)); };
const table = (g, x, w, c = '#6e5139', y = -34) => { const k = rgb(c); g.rect(x - w / 2 + 5, y + 3, 4, -y - 3, shade(k, 0.62)); g.rect(x + w / 2 - 9, y + 3, 4, -y - 3, shade(k, 0.62)); g.rect(x - w / 2, y, w, 4, k); g.rect(x - w / 2, y, w, 1, shade(k, 1.4)); g.rect(x - w / 2 + 3, y + 4, w - 6, 3, shade(k, 0.7)); };
const dish = (g, x, y, food) => { g.oval(x, y, 9, 1.8, rgb('#c9c5b8')); if (food) { g.oval(x, y - 1.6, 5.6, 2, rgb('#9a7648')); g.oval(x - 1, y - 2.4, 2, 1, rgb('#b9b48f')); } };
const cup = (g, x, y, c = '#b8b2a2') => { g.rect(x - 2.4, y - 6, 5, 6, rgb(c)); };
const lunchbox = (g, x, y, open) => { g.rect(x - 9, y - 9, 18, 9, rgb('#8a3a2e')); g.rect(x - 9, y - 5, 18, 1, rgb('#5e261e')); if (open) { g.poly([[x - 9, y - 9], [x + 9, y - 9], [x + 8, y - 19], [x - 8, y - 19]], rgb('#6e2e25')); g.rect(x - 7, y - 12, 14, 4, rgb('#7f9a66')); g.rect(x - 7, y - 10, 14, 0.8, rgb('#4d5f3e')); g.rect(x - 2, y - 12, 3, 4, rgb('#c2b48a')); } else { g.rect(x - 9, y - 9, 18, 1.6, rgb('#a94f3e')); g.rect(x - 2.4, y - 11.4, 5, 2, D); } };
const poster = (g, x, y, w, h, c) => { g.rect(x, y, w, h, rgb(c)); g.rect(x + 2, y + 2, w - 4, h * 0.4, shade(rgb(c), 0.7)); };
export function car(g, x, { c = '#6f7468', face = 1, light = true, k = 1, brake } = {}) {
    const q = (v) => x + v * face * k, p = (pts, col) => g.poly(pts.map(([a, b]) => [q(a), b * k]), col), b = rgb(c);
    g.oval(x, 0, 76 * k, 3, rgb('#09090b'));
    p([[-66, -34], [-68, -14], [68, -12], [70, -27], [58, -33], [30, -36], [14, -54], [-30, -55], [-46, -37]], b);
    p([[-28, -52], [-40, -37], [-9, -36], [-9, -52]], rgb('#141a20')); p([[-5, -52], [-5, -36], [25, -35.4], [12, -51]], rgb('#141a20'));
    p([[-68, -14], [68, -12], [67, -8], [-67, -9]], shade(b, 0.5)); p([[-66, -24], [70, -23], [70, -21.6], [-66, -22.4]], shade(b, 1.35));
    for (const w of [-42, 43]) { g.oval(q(w), -10 * k, 11.6 * k, 11.6 * k, D); g.oval(q(w), -9.6 * k, 9.6 * k, 9.6 * k, rgb('#1c1d20')); g.oval(q(w), -9.6 * k, 4.6 * k, 4.6 * k, rgb('#6d7173')); }
    p([[65, -29], [70, -26], [70, -21], [65, -22]], light ? own('#fff0cc') : rgb('#8d8a80')); p([[-68, -31], [-64, -32], [-64, -24], [-68, -23]], brake ? own('#ff3a26') : light ? own('#a8281c') : rgb('#5a1d18'));
}
const lampPost = (g, x, h = 168, on = true, arm = 1) => { g.rect(x - 1.6, -h, 3.2, h, rgb('#22252a')); g.rect(x - 4, -8, 8, 8, rgb('#22252a')); g.rect(arm > 0 ? x : x - 22, -h - 2, 22, 2.6, rgb('#22252a')); g.rect(x + (arm > 0 ? 14 : -24), -h, 10, 3, on ? own('#ffd79a') : rgb('#33363a')); };
const skyline = (g, base, seed, c, lit = 0.24, warm = '#c9944c') => { for (let i = -34; i < 34; i++) { const h = 30 + grain(i + 60, seed) * 88; g.rect(i * 17, base - h, 17.4, h + 4, c); for (let y = 6; y < h - 5; y += 7) for (let x = 2.4; x < 14; x += 5) if (grain(i * 9 + x * 3 + 700, y * 5 + seed) < lit) g.rect(i * 17 + x, base - h + y, 1.8, 2.6, own(warm)); } };
const brick = (g, x, y, w, h, c, seed = 0) => g.fill(x, y, w, h, (u, v) => { const r = Math.floor((v + 400) / 5), o = (r % 2) * 5, m = (v + 400) % 5 < 0.9 || (u + 900 + o) % 10 < 0.9; return m ? shade(c, 0.74) : shade(c, 0.92 + 0.16 * grain(Math.floor((u + 900 + o) / 10), r + seed)); });

// ---------------------------------------------------------------- the sets
export const SETS = {
    // v: lamp, heater, food: {l, r, m}, lunch: 'shut' | 'open', cake: 0..1, empty, day, letter, tv, tree
    kitchen: {
        half: 320,
        back(g, t, v) {
            const wall = rgb(v.day ? '#a9a08a' : '#7d7c68'), low = rgb(v.day ? '#8d9384' : '#575c50');
            plain(g, -320, -230, 640, 175, wall); g.fill(-320, -230, 640, 176, (x, y) => (Math.floor((x + 400) / 11) % 2 && !v.day ? shade(wall, 0.955) : 0));
            g.rect(-320, -56, 640, 56, low); g.rect(-320, -57, 640, 2.4, shade(low, 1.3)); for (let x = -320; x < 320; x += 16) g.rect(x, -53, 1, 50, shade(low, 0.84)); g.rect(-320, -5, 640, 5, shade(low, 0.7));
            boards(g, -320, 640, 0, [rgb('#5a4535'), rgb('#524030'), rgb('#604a39')]);
            windowed(g, -158, -138, 56, 66, v.day ? { sky: '#b9cfd6', lit: true, city: false, frame: '#b5ab94', curtain: '#a89a7c' } : { sky: '#17202e', frame: '#5e5647', seed: 4, curtain: v.empty ? null : '#6c5a48' });
            if (v.day) { g.oval(-140, -86, 15, 10, own('#7c9160')); g.oval(-118, -80, 13, 9, own('#6c8354')); }
            // the door and its frame, where somebody has kept count
            door(g, -238, 44, 118, v.day ? '#8d8168' : '#665844');
            for (let i = 0; i < (v.marks ?? 4); i++) { const y = -46 - i * 6.4; g.rect(-190, y, 6, 1, rgb('#2a2622')); g.rect(-190, y - 2.4, 1.4, 1.4, rgb('#2a2622')); }
            if (v.low) { g.rect(-190, -24, 6, 1, rgb('#8a3a2e')); g.rect(-190, -26.4, 1.4, 1.4, rgb('#8a3a2e')); }
            if (v.empty) { for (const [x, y, w, h] of [[-66, -146, 26, 32], [-28, -136, 20, 20], [96, -150, 40, 26]]) g.rect(x, y, w, h, shade(wall, 1.16)); g.rect(66, -96, 128, 0.8, shade(wall, 0.8)); g.rect(60, -4, 140, 1, shade(low, 0.6)); return; }
            // cupboards, stove, sink
            const cup1 = rgb(v.day ? '#a39a80' : '#6e6d5a');
            g.rect(66, -46, 132, 46, cup1); for (const x of [68, 101, 134, 167]) { g.rect(x, -42, 30, 38, shade(cup1, 0.88)); g.rect(x + 24, -30, 2.4, 5, rgb('#3a3a36')); } g.rect(62, -50, 140, 5, rgb('#80694d')); g.rect(62, -50, 140, 1, rgb('#a58a68'));
            for (const x of [70, 106, 142]) { g.rect(x, -142, 33, 40, cup1); g.rect(x + 2, -140, 29, 36, shade(cup1, 0.88)); g.rect(x + 26, -112, 2, 5, rgb('#3a3a36')); }
            g.rect(150, -64, 24, 14, rgb('#4a4d50')); g.rect(153, -61, 18, 8, D); g.rect(186, -60, 12, 10, rgb('#6f4a34')); for (const [x, c] of [[78, '#7a5a3a'], [86, '#59684f'], [93, '#8a7a5a']]) { g.rect(x, -61, 6, 11, rgb(c)); g.rect(x, -62.4, 6, 2, rgb('#3d3a34')); }
            g.rect(206, -112, 44, 112, rgb(v.day ? '#b0ab9a' : '#8b8a7f')); g.rect(206, -72, 44, 1.6, rgb('#4e4d48')); g.rect(209, -98, 2.4, 18, rgb('#4e4d48')); g.rect(209, -64, 2.4, 18, rgb('#4e4d48')); g.rect(222, -100, 12, 9, rgb('#c9b98c')); g.rect(224, -98, 3, 3, rgb('#a8443a')); g.rect(229, -96, 3, 3, rgb('#3e5f7a')); if (v.bill) g.rect(237, -88, 9, 12, rgb('#d8d2c0'));
            // pictures, a calendar, the heater
            g.rect(-66, -146, 26, 32, rgb('#4a3a2c')); g.rect(-63, -143, 20, 26, rgb('#8a8672')); g.oval(-57, -128, 3, 4, rgb('#4f4438')); g.oval(-50, -126, 2.6, 3.4, rgb('#5b4b3c')); g.rect(-60, -124, 14, 7, rgb('#4c5448'));
            g.rect(-28, -136, 20, 20, rgb('#cfc8b2')); g.rect(-28, -136, 20, 5, rgb('#8a3a2e')); for (let i = 0; i < 12; i++) g.rect(-26 + (i % 4) * 4.4, -128 + Math.floor(i / 4) * 3.8, 1.6, 1.6, rgb('#8c8672'));
            const hot = v.heater ?? 0; g.rect(-150, -40, 42, 26, rgb('#4c4a44')); for (let i = 0; i < 6; i++) g.rect(-147 + i * 6.4, -37, 4, 20, hot ? own(i % 2 ? '#c9542a' : '#e0703a') : rgb('#33322f'));
            if (v.tree) { g.poly([[-86, -16], [-52, -16], [-69, -74]], rgb('#2f4031')); g.poly([[-82, -34], [-56, -34], [-69, -78]], rgb('#38503a')); g.rect(-71, -16, 4, 16, rgb('#4a3626')); for (const [x, y] of [[-74, -30], [-62, -26], [-70, -48], [-64, -40], [-78, -22]]) g.rect(x, y, 1.6, 1.6, own(Math.sin(t * 2 + x) > 0 ? '#e8b04c' : '#a84a34')); }
            pendant(g, 0, -122, '#4a5148', v.lamp !== 0 && !v.day);
            for (const [x, f] of v.chairs ?? [[-66, 1], [66, -1]]) chair(g, x, f);
        },
        front(g, t, v) {
            if (v.empty) return;
            table(g, 0, 104, v.day ? '#7d6144' : '#6e5139');
            const f = v.food ?? {};
            if (f.l !== undefined) dish(g, -34, -36, f.l); if (f.r !== undefined) dish(g, 34, -36, f.r); if (f.m !== undefined) dish(g, 2, -36, f.m);
            if (v.pot) { g.rect(-9, -47, 18, 11, rgb('#5a5e60')); g.rect(-11, -48, 22, 2, rgb('#7b8082')); }
            if (v.cups) { cup(g, -20, -34); cup(g, 22, -34, '#8d9a9c'); }
            if (v.lunch) lunchbox(g, v.lunchAt ?? 14, -34, v.lunch === 'open');
            if (v.letter) { g.poly([[-6, -36.4], [9, -36.4], [12, -34], [-9, -34]], rgb('#d8d2c0')); }
            if (v.money) { for (let i = 0; i < 5; i++) g.rect(-16 + i * 7, -37 - (i % 2) * 2, 6.4, 3, rgb(i % 2 ? '#7f9a66' : '#6f8a5a')); }
            if (v.cake !== undefined) { g.rect(-13, -44, 26, 10, rgb('#b9a98a')); g.rect(-13, -44, 26, 3, rgb('#8a4a3c')); for (let i = 0; i < 9; i++) { const h = 1.4 + v.cake * 5; g.rect(-11 + i * 2.6, -44 - h, 1, h, rgb('#d8d2c0')); if (v.candles) g.rect(-11 + i * 2.6, -46.4 - h, 1, 2, own('#ffd27a')); } }
            if (v.balloons) for (const [x, y, c] of [[-92, -118, '#8a3f36'], [-82, -128, '#5b6f7c'], [118, -122, '#a5823e']]) { g.line(x, y + 9, x + 2, -60, rgb('#4b4a44')); g.oval(x, y + Math.sin(t + x), 7, 9, rgb(c)); }
        },
        light(t, v) {
            if (v.day) return { ambient: [0.74, 0.72, 0.68], lights: [{ x: -120, y: -90, r: 330, c: [1, 0.94, 0.8], k: 0.62 }] };
            if (v.empty) { // the street through a bare window, and what you carry in your hand
                const l = [{ x: -128, y: -98, r: 210, c: [0.62, 0.76, 1], k: 0.8 }, { x: 20, y: -4, r: 120, sy: 0.4, c: [0.6, 0.72, 0.95], k: 0.5 }];
                if (v.torch) l.push({ x: -196, y: -48, r: 74, c: [1, 0.86, 0.62], k: 0.95 * v.torch });
                return { ambient: [0.36, 0.42, 0.54], lights: l };
            }
            const on = v.lamp ?? 1, l = [{ x: 0, y: -112, r: 190, c: [1, 0.8, 0.5], k: 1.06 * on }, { x: -130, y: -104, r: 90, c: [0.5, 0.66, 1], k: 0.3 }];
            if (v.heater) l.push({ x: -129, y: -26, r: 70, c: [1, 0.42, 0.18], k: 0.75 * flick(t, 0.3) });
            if (v.candles) l.push({ x: 0, y: -54, r: 86, c: [1, 0.7, 0.36], k: 0.85 * flick(t, 0.4) });
            if (v.hall) l.push({ x: -216, y: -80, r: 150, c: [1, 0.8, 0.55], k: 0.6 });
            if (v.red) l.push({ x: -130, y: -110, r: 260, c: Math.floor(t * 3) % 2 ? [1, 0.12, 0.1] : [0.2, 0.36, 1], k: 0.75 });
            return { ambient: on > 0.3 ? [0.2, 0.21, 0.24] : [0.17, 0.2, 0.27], lights: l };
        },
        air(g, t, v) { if (v.empty) { g.glow([[-158, -138], [-102, -138], [96, 0], [-30, 0]], [0.05, 0.065, 0.09]); return; } if (!v.day && (v.lamp ?? 1) > 0.5) g.glow([[-13, -121], [13, -121], [84, 0], [-84, 0]], [0.035, 0.026, 0.014]); if (v.day) g.glow([[-158, -138], [-102, -138], [70, 0], [-60, 0]], [0.1, 0.09, 0.06]); },
    },
    // The foundry gate. v: day phase 0 dawn, notice, grass
    gate: {
        half: 350,
        back(g, t, v) {
            g.fill(-330, -230, 660, 232, (x, y) => { const k = (y + 230) / 230; return shade(rgb('#7f8486'), 0.55 + 0.5 * k); });
            const far = rgb('#454b50'), mid = rgb('#33383d');
            g.rect(-250, -120, 170, 120, far); for (let i = 0; i < 5; i++) g.poly([[-250 + i * 34, -120], [-216 + i * 34, -138], [-216 + i * 34, -120]], far);
            for (const [x, h] of [[-60, 190], [-24, 172], [190, 184]]) { g.poly([[x - 9, 0], [x + 9, 0], [x + 6, -h], [x - 6, -h]], mid); g.rect(x - 7.6, -h + 8, 15, 4, rgb('#6e4038')); if (v.smoke) for (let i = 0; i < 7; i++) g.oval(x + i * 9 + (t * 7) % 9, -h - 6 - i * 5, 5 + i * 1.8, 4 + i, rgb('#6d7274')); }
            g.rect(20, -96, 250, 96, mid); for (let i = 0; i < 9; i++) g.rect(28 + i * 26, -80, 16, 22, rgb('#23272b')); g.rect(20, -98, 250, 3, rgb('#4c5257'));
            // ground, then the gate itself
            plain(g, -330, 0, 660, 60, rgb('#4a4a48'), 0.12); for (const [x, w] of [[-120, 60], [40, 84], [150, 40]]) g.rect(x, 7, w, 1.6, rgb('#7d8588'));
            brick(g, -330, -104, 176, 104, rgb('#6b4b3e')); brick(g, 132, -104, 200, 104, rgb('#6b4b3e')); for (const x of [-160, 124]) { brick(g, x, -126, 24, 126, rgb('#7a5747')); g.rect(x - 3, -130, 30, 5, rgb('#8c8a80')); }
            for (let i = 0; i < 26; i++) g.rect(-134 + i * 10, -112 + (i % 2) * 2, 2.4, 112, rgb('#26292c')); for (const y of [-106, -58, -10]) g.rect(-136, y, 260, 3, rgb('#26292c'));
            g.rect(-8, -66, 13, 3, rgb('#8d9294')); g.rect(-5, -64, 7, 9, rgb('#a5823e'));
            if (v.grass) for (let i = 0; i < 40; i++) g.line(-130 + i * 6.3, 0, -129 + i * 6.3 + grain(i, 3) * 4, -5 - grain(i, 1) * 12, rgb('#6a7048'));
            g.rect(-60, -92, 44, 30, rgb('#d3cdbb')); g.rect(-60, -92, 44, 7, rgb('#8a3a2e')); for (let i = 0; i < 4; i++) g.rect(-56, -82 + i * 4.4, i === 3 ? 20 : 36, 1.4, rgb('#6d685c'));
            g.rect(-128, -150, 250, 18, rgb('#3a3f44')); g.rect(-128, -150, 250, 1.4, rgb('#6d7377')); 'MERIDIAN STEEL'.split('').forEach((ch, i) => glyph(g, ch, -98 + i * 14, -147, rgb('#a9a595')));
            // the fire in the drum
            g.rect(-204, -36, 24, 36, rgb('#4d372c')); g.rect(-204, -26, 24, 1.6, rgb('#33241d')); for (let i = 0; i < 5; i++) { const h = 9 + Math.sin(t * 11 + i * 2) * 5; g.poly([[-203 + i * 4.6, -36], [-198 + i * 4.6, -36], [-200 + i * 4.6, -36 - h]], own(i % 2 ? '#ff8a34' : '#ffc45c')); }
        },
        light: (t) => ({ ambient: [0.68, 0.72, 0.78], lights: [{ x: -192, y: -44, r: 110, c: [1, 0.55, 0.22], k: 0.62 * flick(t, 0.4) }] }),
        air: (g, t, v) => { if (v.snow) g.snow(t, 0.6); else if (!v.dry) g.rain(t, 0.3, 0.12, [0.1, 0.1, 0.1]); },
    },
    shop: {
        back(g, t, v) {
            plain(g, -320, -230, 640, 230, rgb('#77807c')); tiles(g, -320, 640, 0, rgb('#6f726c'), rgb('#5d605c'));
            for (const x of [-300, -190, -80]) { g.rect(x, -130, 98, 130, rgb('#4b4f50')); for (let r = 0; r < 4; r++) { g.rect(x + 3, -124 + r * 31, 92, 27, rgb('#33383a')); for (let i = 0; i < 9; i++) { const c = ['#8a4a3c', '#5f7a5a', '#b39a58', '#4f6a82', '#a59c86', '#7a5a78'][(i * 3 + r * 5 + (x + 300) / 55 | 0) % 6], h = 12 + grain(i + r * 9, x + 400) * 9; if (grain(i * 7 + x + 500, r) > 0.12) g.rect(x + 5 + i * 10, -98 + r * 31 - h, 8, h, rgb(c)); } g.rect(x + 1, -98 + r * 31, 96, 3, rgb('#80867f')); } }
            windowed(g, 60, -142, 120, 84, { sky: '#141b28', frame: '#4a5052', seed: 9, cross: false }); if (v.bank) { g.rect(92, -110, 60, 50, rgb('#3d4038')); for (let i = 0; i < 5; i++) g.rect(96 + i * 11, -98, 5, 38, rgb('#5d6054')); g.poly([[88, -110], [156, -110], [122, -126]], rgb('#4a4d43')); g.rect(116, -78, 12, 18, own('#e0b35c')); }
            for (const x of [-180, 20, 200]) { g.rect(x - 30, -196, 60, 4, own('#e2ece6')); g.rect(x - 32, -200, 64, 4, rgb('#4b4f50')); }
        },
        front(g, t, v) {
            g.rect(48, -42, 130, 42, rgb('#5b4a3a')); g.rect(48, -42, 130, 4, rgb('#8a7458')); for (let x = 52; x < 176; x += 14) g.rect(x, -36, 1, 34, rgb('#463a2e'));
            g.rect(118, -60, 26, 18, rgb('#3f4447')); g.rect(121, -57, 20, 7, own('#7fae8a'));
            for (const [k, x] of Object.entries(v.goods ?? {})) { if (k === 'milk') { g.rect(x - 3, -54, 7, 12, rgb('#d5d3c8')); g.rect(x - 3, -54, 7, 3, rgb('#5f7f9a')); } if (k === 'bread') g.rect(x - 7, -49, 15, 7, rgb('#a87c4a')); if (k === 'med') g.rect(x - 4, -48, 9, 6, rgb('#c9c5b8')), g.rect(x - 1, -47, 2, 4, rgb('#a8443a')); if (k === 'eggs') g.rect(x - 7, -47, 14, 5, rgb('#8d8a78')); }
        },
        light: (t) => ({ ambient: [0.3, 0.33, 0.34], lights: [-180, 20, 200].map((x, i) => ({ x, y: -192, r: 230, sy: 1, c: [0.86, 1, 0.94], k: i === 1 ? 0.8 * (Math.sin(t * 31) > 0.96 ? 0.5 : 1) : 0.72 })) }),
    },
    // In front of the house. v: window (is she up?), car, carx, police, snow, rain, day, dark, dan (in the car)
    street: {
        back(g, t, v) {
            const day = v.day;
            g.fill(-330, -230, 660, 232, (x, y) => shade(rgb(day ? '#8fa3ad' : '#1c2432'), 0.7 + 0.5 * (y + 230) / 230)); skyline(g, -60, 3, rgb(day ? '#6d7f88' : '#141a24'), day ? 0 : 0.14);
            brick(g, -330, -178, 660, 178, rgb('#6d4c40')); g.rect(-330, -184, 660, 7, rgb('#57534b')); g.rect(-330, -178, 660, 2, rgb('#36302c'));
            const win = (x, y, on, seed) => { g.rect(x - 3, y - 3, 34, 46, rgb('#4b463d')); g.rect(x, y, 28, 40, on ? own(on) : rgb(day ? '#4a5a64' : '#11161f')); if (on) { g.rect(x, y, 6, 40, own('#a8703a')); g.rect(x + 22, y, 6, 40, own('#a8703a')); if (v.shape && seed === 9) { g.oval(x + 14 + Math.sin(t * 0.5) * 2, y + 17, 3.6, 4.6, rgb('#3a2417')); g.rect(x + 9 + Math.sin(t * 0.5) * 2, y + 22, 10, 18, rgb('#3a2417')); } } g.rect(x + 13, y, 2, 40, rgb('#4b463d')); g.rect(x, y + 17, 28, 2, rgb('#4b463d')); g.rect(x - 5, y + 43, 38, 4, rgb('#8c8574')); };
            for (let i = 0; i < 8; i++) { win(-296 + i * 78, -160, 0, i); if (i !== 4) win(-296 + i * 78, -84, i === 5 && v.window ? '#f0b45c' : 0, i === 5 ? 9 : i); }
            g.rect(12, -92, 40, 92, rgb('#3c3a34')); g.rect(16, -86, 32, 80, rgb('#54402f')); g.rect(20, -80, 24, 22, v.window ? own('#c98a44') : rgb('#1a1c20')); g.rect(42, -42, 2.6, 3, rgb('#b39a58')); g.rect(6, -6, 52, 6, rgb('#77746a')); g.rect(8, -98, 48, 5, rgb('#77746a'));
            g.rect(-330, 0, 660, 9, rgb('#6d6c68')); for (let x = -330; x < 330; x += 22) g.rect(x, 0, 1, 9, rgb('#53524f')); g.rect(-330, 9, 660, 3, rgb('#8a8983')); plain(g, -330, 12, 660, 60, rgb('#303237'), 0.2);
            if (v.wet) for (const [x, w] of [[-150, 60], [-20, 40], [90, 74]]) g.rect(x, 20 + (x & 3), w, 2, rgb('#59636b'));
            if (v.bins) { g.rect(-120, -28, 17, 28, rgb('#3c4640')); g.rect(-122, -30, 21, 3, rgb('#57625a')); g.rect(-99, -26, 16, 26, rgb('#454a4f')); g.rect(-101, -28, 20, 3, rgb('#5f656a')); }
            lampPost(g, -176, 168, !day);
        },
        front(g, t, v) {
            if (v.car) { car(g, v.carx ?? -40, { c: v.carc ?? '#6f7468', light: v.carl, brake: v.brake, face: v.carf ?? 1 }); if (v.dan) { const x = (v.carx ?? -40); g.oval(x + 4, -44, 4.4, 5, rgb('#241d19')); g.rect(x - 3, -40, 13, 6, rgb('#2b2a24')); } }
            if (v.police) for (const [x, f] of v.police) { car(g, x, { c: '#23304a', face: f, light: true }); const on = Math.floor(t * 3) % 2; g.rect(x - 14, -60, 12, 5, on ? own('#ff2a1c') : rgb('#4a1512')); g.rect(x, -60, 12, 5, on ? rgb('#14224a') : own('#3a6bff')); }
        },
        light(t, v) {
            if (v.day) return { ambient: [0.86, 0.85, 0.82], lights: [] };
            const l = [{ x: -157, y: -160, r: 210, c: [1, 0.7, 0.38], k: 0.95 }];
            if (v.window) l.push({ x: 108, y: -62, r: 84, c: [1, 0.72, 0.38], k: 0.62 }, { x: 32, y: -60, r: 50, c: [1, 0.7, 0.36], k: 0.4 });
            if (v.car && v.carl) l.push({ x: (v.carx ?? -40) + 74 * (v.carf ?? 1), y: -24, r: 150, a: v.carf < 0 ? Math.PI : 0, cone: 0.36, c: [1, 0.92, 0.74], k: 0.8 });
            if (v.police) { const on = Math.floor(t * 3) % 2; for (const [x] of v.police) l.push({ x, y: -60, r: 210, c: on ? [1, 0.12, 0.1] : [0.2, 0.36, 1], k: 0.95 }); }
            return { ambient: [0.2, 0.24, 0.33], lights: l };
        },
        air(g, t, v) { if (v.day) return; g.glow([[-162, -166], [-152, -166], [-100, 10], [-214, 10]], [0.05, 0.034, 0.016]); if (v.rain) g.rain(t, v.rain); if (v.snow) g.snow(t, v.snow); },
    },
    // Inside a car at night, seen through its side. v: speed, pass (somebody beside him), day, rain, city
    car: {
        back(g, t, v) {
            const run = (v.run ?? t) * 1, sky = v.day ? '#a9bcc2' : '#131a26';
            g.clear(rgb(sky)); const o = run * 46 * (v.speed ?? 1);
            for (let layer = 0; layer < 2; layer++) for (let i = -9; i < 11; i++) { const w = 44 - layer * 8, s = o * (0.35 + layer * 0.5), n = Math.floor(s / w) + i, x = n * w - s, h = 50 + grain(n + 900, layer * 9 + 2) * 70; g.rect(x - 60, -40 - h + layer * 26, w + 1, h + 80, rgb(v.day ? (layer ? '#7d8c90' : '#96a6aa') : layer ? '#1a212d' : '#161c27')); if (!v.day) for (let k = 0; k < 7; k++) if (grain(n * 7 + k, layer) > 0.66) g.rect(x - 60 + 5 + (k % 3) * 11, -40 - h + layer * 26 + 8 + k * 9, 4, 5, own(grain(n, k) > 0.8 ? '#8fb0c4' : '#c9914a')); }
            // street lamps going by
            if (!v.day) for (let i = -1; i < 3; i++) { const x = ((i * 330 - o * 2.1) % 990 + 990) % 990 - 420; g.rect(x, -200, 3, 200, rgb('#0d1118')); g.rect(x - 14, -160, 16, 4, own('#ffcf8a')); }
            // the cabin: roof, pillars, seat, door, dashboard
            const dark = rgb('#1b1a1a'), trim = rgb('#2a2726');
            g.rect(-330, -230, 660, 106, dark); g.rect(-330, -126, 660, 3, trim); g.poly([[92, -126], [112, -126], [168, -52], [142, -52]], dark); g.rect(-330, -126, 206, 130, dark); g.rect(-330, -52, 660, 120, rgb('#25211f')); g.rect(-330, -54, 660, 3, rgb('#4a4039'));
            g.poly([[100, -66], [170, -62], [210, -20], [210, 30], [120, 30]], rgb('#2d2927')); g.rect(108, -66, 60, 3, rgb('#4a433d')); g.rect(112, -58, 12, 6, own('#5b8a6a')); g.rect(128, -58, 9, 6, own('#b3823a'));
            const seat = (x) => { g.poly([[x - 32, -92], [x - 18, -94], [x - 9, -30], [x - 22, -26]], rgb('#4a3a30')); g.poly([[x - 26, -34], [x + 24, -30], [x + 24, -18], [x - 26, -16]], rgb('#54423a')); g.rect(x - 32, -108, 13, 13, rgb('#4a3a30')); };
            if (v.pass) seat(-70); seat(14);
        },
        front(g) { g.poly([[45, -76], [49, -77], [59, -48], [55, -46]], rgb('#0f0f10')); g.poly([[52, -63], [104, -52], [104, -48], [52, -59]], rgb('#1c1a1a')); g.rect(-330, -20, 660, 100, rgb('#1d1a19')); g.rect(-330, -22, 660, 2.4, rgb('#3f3631')); g.rect(-30, -14, 26, 4, rgb('#4a403a')); },
        light(t, v) {
            if (v.day) return { ambient: [0.8, 0.79, 0.76], lights: [] };
            const o = (v.run ?? t) * 46 * (v.speed ?? 1) * 2.1, l = [{ x: 116, y: -62, r: 110, c: [0.55, 0.9, 0.62], k: 0.34 }];
            for (let i = -1; i < 3; i++) { const x = ((i * 330 - o) % 990 + 990) % 990 - 420; if (Math.abs(x) < 200) l.push({ x, y: -120, r: 170, c: [1, 0.72, 0.4], k: 0.9 * (1 - Math.abs(x) / 200) }); }
            if (v.red) l.push({ x: -190, y: -80, r: 260, c: Math.floor(t * 4) % 2 ? [1, 0.12, 0.1] : [0.2, 0.36, 1], k: 0.8 });
            l.push({ x: 40, y: -96, r: 150, c: [0.62, 0.72, 0.95], k: 0.42 });
            return { ambient: [0.34, 0.37, 0.46], lights: l };
        },
        air: (g, t, v) => { if (v.rain) g.rain(t, v.rain * 0.35, -0.9); },
    },
    garage: {
        back(g, t, v) {
            brick(g, -330, -230, 660, 230, rgb('#5d5a54')); plain(g, -330, 0, 660, 60, rgb('#45443f'), 0.2); g.oval(20, 8, 40, 4, rgb('#2c2b28')); g.rect(-330, -3, 660, 3, rgb('#33322f'));
            g.rect(-292, -168, 130, 168, rgb('#4b5052')); for (let y = -166; y < 0; y += 12) g.rect(-292, y, 130, 1.6, rgb('#33383a'));
            g.rect(-132, -140, 120, 62, rgb('#3f4a44')); for (let i = 0; i < 9; i++) { const x = -126 + i * 12.6, c = rgb(i % 3 ? '#8d9294' : '#8a4a34'); g.rect(x, -134, 3, 14 + (i * 7) % 16, c); g.rect(x - 1.4, -134, 6, 4, c); } for (let i = 0; i < 6; i++) g.oval(-116 + i * 18, -92, 5 - i * 0.5, 5 - i * 0.5, rgb('#6d7173')), g.oval(-116 + i * 18, -92, 2.4, 2.4, rgb('#3f4a44'));
            g.rect(-140, -44, 136, 6, rgb('#6e5139')); g.rect(-134, -38, 6, 38, rgb('#4a3626')); g.rect(-16, -38, 6, 38, rgb('#4a3626')); g.rect(-122, -56, 22, 12, rgb('#7a3a2e')); g.rect(-86, -60, 24, 16, rgb('#3a3c3e')); g.rect(-82, -57, 9, 8, own('#d2943e')); g.rect(-50, -52, 10, 8, rgb('#a5823e'));
            for (const [x, y] of [[226, -12], [226, -30], [250, -12]]) { g.oval(x, y, 13, 9, D); g.oval(x, y, 6, 4, rgb('#3a3a3a')); } poster(g, 214, -130, 34, 44, '#8a7a5a');
            pendant(g, -60, -128, '#5a3a2c'); pendant(g, 110, -138, '#5a3a2c');
        },
        front(g, t, v) { if (v.car !== false) { car(g, v.carx ?? 128, { c: '#6f7468', light: v.carl ?? false, face: -1 }); if (v.hood) g.poly([[(v.carx ?? 128) - 56, -34], [(v.carx ?? 128) - 24, -38], [(v.carx ?? 128) - 34, -78], [(v.carx ?? 128) - 42, -76]], rgb('#5b6056')); } if (v.crate) { g.rect(-6, -22, 30, 22, rgb('#5b4633')); g.rect(-6, -22, 30, 3, rgb('#84644a')); } },
        light: (t) => ({ ambient: [0.2, 0.21, 0.24], lights: [{ x: -60, y: -120, r: 180, c: [1, 0.78, 0.48], k: 1 }, { x: 110, y: -130, r: 180, c: [1, 0.78, 0.48], k: 0.8 * flick(t, 0.2) }] }),
        air: (g) => { g.glow([[-73, -127], [-47, -127], [8, 0], [-128, 0]], [0.035, 0.026, 0.014]); },
    },
    // A booth in a bar by the water
    bar: {
        back(g, t, v) {
            plain(g, -330, -230, 660, 230, rgb('#4d3f38')); g.rect(-330, -74, 660, 74, rgb('#3d2c24')); for (let x = -330; x < 330; x += 24) g.rect(x, -70, 1.6, 66, rgb('#2d201a')); g.rect(-330, -76, 660, 3, rgb('#6e5139')); boards(g, -330, 660, 0, [rgb('#42332a'), rgb('#3b2d25')]);
            windowed(g, -52, -150, 104, 62, { sky: '#101824', frame: '#3a2c24', seed: 13 });
            g.rect(-34, -132, 68, 14, rgb('#1c1a1c')); const on = Math.sin(t * 9) > -0.93; for (let i = 0; i < 6; i++) glyph(g, 'ANCHOR'[i], -30 + i * 10.4, -130, on ? own('#d8553c') : rgb('#4a201a'));
            g.rect(150, -150, 120, 74, rgb('#2c211c')); for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) g.rect(155 + i * 11, -136 + r * 23, 6, 15, rgb(['#6a7a4a', '#8a5a34', '#4f6a72', '#7a3a2e'][(i + r) % 4])); for (let r = 0; r < 3; r++) g.rect(152, -121 + r * 23, 116, 2, rgb('#5a4431'));
            const b = rgb('#6a2f2a'); g.rect(-116, -74, 26, 74, b); g.rect(-116, -76, 26, 4, shade(b, 1.3)); g.rect(-92, -28, 40, 28, shade(b, 0.84)); g.rect(90, -74, 26, 74, b); g.rect(90, -76, 26, 4, shade(b, 1.3)); g.rect(52, -28, 40, 28, shade(b, 0.84)); pendant(g, 0, -104, '#6a2f2a');
        },
        front(g, t, v) { table(g, 0, 84, '#5a4030'); cup(g, -20, -34, '#c9c5b8'); g.rect(18, -44, 6, 10, rgb('#a5702f')); g.rect(18, -45, 6, 2, rgb('#d8d2c0')); if (v.plan) g.poly([[-12, -36.4], [14, -36.4], [18, -34], [-16, -34]], rgb('#8fa0a5')); if (v.gun) { g.rect(-6, -38, 13, 3, rgb('#1c1d20')); g.rect(3, -36, 3, 3, rgb('#1c1d20')); } },
        light: (t) => ({ ambient: [0.19, 0.17, 0.2], lights: [{ x: 0, y: -96, r: 150, c: [1, 0.72, 0.42], k: 1.05 }, { x: 0, y: -124, r: 90, c: [1, 0.24, 0.16], k: 0.4 }, { x: 210, y: -120, r: 100, c: [1, 0.7, 0.4], k: 0.4 }] }),
        air: (g) => g.glow([[-13, -103], [13, -103], [66, -34], [-66, -34]], [0.04, 0.026, 0.014]),
    },
    // The queue in the bank at noon
    bank: {
        back(g) {
            plain(g, -330, -230, 660, 230, rgb('#8d8a7e')); g.fill(-330, 0, 660, 60, (x, y) => ((Math.floor(x / (20 + y * 0.3)) + Math.floor(Math.sqrt(y + 1) * 1.2)) % 2 ? rgb('#8a877c') : rgb('#6f6d65')));
            for (const x of [-250, -110, 210]) { g.rect(x, -230, 26, 230, rgb('#a19d8f')); g.rect(x, -230, 7, 230, rgb('#b4b0a2')); g.rect(x - 4, -10, 34, 10, rgb('#77746a')); }
            for (const x of [-200, -60]) { g.rect(x - 3, -176, 60, 130, rgb('#6d695d')); g.rect(x, -173, 54, 124, own('#cfdbe0')); g.rect(x + 26, -173, 2, 124, rgb('#6d695d')); g.rect(x, -120, 54, 2, rgb('#6d695d')); }
            g.rect(20, -64, 180, 64, rgb('#5a4230')); g.rect(16, -68, 188, 5, rgb('#8c7458')); for (const x of [40, 100, 160]) { g.rect(x, -118, 2, 50, rgb('#8d9294')); g.rect(x + 2, -118, 36, 50, rgb('#a9b5b6')); g.rect(x, -120, 40, 3, rgb('#5f6466')); }
        },
        front(g) { for (const x of [-150, -90, -30]) { g.rect(x, -36, 3, 36, rgb('#a58a4a')); g.oval(x + 1.5, -38, 3, 3, rgb('#c2a65e')); } for (let i = 0; i < 24; i++) { const x = -148 + i * 5; g.rect(x, -33 + Math.sin((i % 12) / 12 * Math.PI) * 7, 5, 2, rgb('#7a2f35')); } },
        light: () => ({ ambient: [0.66, 0.67, 0.66], lights: [{ x: -170, y: -110, r: 220, c: [0.95, 1, 1], k: 0.36 }, { x: -30, y: -110, r: 220, c: [0.95, 1, 1], k: 0.36 }] }),
        air: (g) => { g.glow([[-200, -173], [-146, -173], [-60, 0], [-150, 0]], [0.07, 0.075, 0.075]); g.glow([[-60, -173], [-6, -173], [80, 0], [-10, 0]], [0.07, 0.075, 0.075]); },
    },
    court: {
        back(g) {
            plain(g, -330, -230, 660, 230, rgb('#6b5a48')); for (let x = -330; x < 330; x += 40) { g.rect(x, -230, 2, 230, rgb('#4f4235')); g.rect(x + 6, -150, 28, 90, rgb('#5f4f3f')); } boards(g, -330, 660, 0, [rgb('#4a3829'), rgb('#433325')]);
            g.oval(155, -186, 17, 17, rgb('#a58a4a')); g.oval(155, -186, 13, 13, rgb('#5f4f3f')); windowed(g, -250, -196, 44, 104, { sky: '#aab6ba', lit: true, city: false, frame: '#4a3a2c' });
        },
        front(g, t, v) { g.rect(60, -104, 190, 104, rgb('#4a3626')); g.rect(54, -110, 202, 8, rgb('#6e5139')); for (let x = 70; x < 250; x += 30) g.rect(x, -94, 20, 82, rgb('#3e2d20')); g.rect(-84, -44, 70, 44, rgb('#54402f')); g.rect(-88, -48, 78, 5, rgb('#7d6144')); if (v.benches) for (const x of [-240, -170]) { g.rect(x, -30, 54, 5, rgb('#54402f')); g.rect(x, -56, 4, 56, rgb('#54402f')); g.rect(x + 46, -26, 4, 26, rgb('#43321f')); } },
        light: () => ({ ambient: [0.4, 0.38, 0.38], lights: [{ x: -228, y: -140, r: 260, c: [0.86, 0.95, 1], k: 0.62 }, { x: 155, y: -170, r: 150, c: [1, 0.85, 0.6], k: 0.56 }] }),
        air: (g) => g.glow([[-250, -196], [-206, -196], [-40, 0], [-150, 0]], [0.07, 0.075, 0.08]),
    },
    // Two sides of one pane of glass. v: drawing
    visit: {
        back(g, t, v) {
            plain(g, -330, -230, 660, 230, rgb('#6e756f')); g.rect(-330, -80, 660, 80, rgb('#4d5650')); g.rect(-330, -82, 660, 2.4, rgb('#8a9189')); tiles(g, -330, 660, 0, rgb('#555a56'), rgb('#4b504c'));
            for (const x of [-190, 190]) { g.rect(x - 26, -194, 52, 4, own('#dfe9e2')); }
            for (const x of [-250, 220]) { g.rect(x, -112, 40, 112, rgb('#565e5a')); g.rect(x + 9, -96, 22, 20, rgb('#2a302e')); } g.rect(-130, -150, 24, 24, rgb('#c9c5b8')); g.rect(-119, -147, 1.4, 10, D); g.rect(-119, -138, 7, 1.4, D);
            g.rect(-60, -36, 120, 4, rgb('#7b827d')); g.rect(-3, -36, 6, 36, rgb('#565e5a')); g.rect(-3, -230, 6, 104, rgb('#565e5a'));
        },
        front(g, t, v) {
            for (const x of [-44, 40]) { g.rect(x - 8, -26, 16, 3, rgb('#4b514e')); g.rect(x - 1.4, -24, 3, 24, rgb('#3b403e')); }
            g.rect(-2, -126, 4, 90, rgb('#7f918f')); g.rect(-1, -126, 1, 90, rgb('#b8cbc8')); g.rect(-60, -36, 58, 4, rgb('#8d948e')); g.rect(2, -36, 58, 4, rgb('#8d948e'));
            if (v.drawing) { const x = v.drawing; g.rect(x, -92, 19, 25, rgb('#d8d2c0')); g.rect(x + 3, -78, 9, 7, rgb('#8a4a3c')); g.poly([[x + 2, -78], [x + 13, -78], [x + 7.6, -84]], rgb('#5f4a3a')); g.rect(x + 14, -76, 1.6, 6, rgb('#4f6a82')); g.oval(x + 14.8, -77.6, 1.4, 1.4, rgb('#b98b6c')); g.oval(x + 15, -87, 2, 2, rgb('#c9a63c')); }
        },
        light: (t, v) => ({ ambient: [0.34, 0.38, 0.38], lights: [{ x: -190, y: -188, r: 220, c: [0.84, 1, 0.94], k: 0.7 }, { x: 190, y: -188, r: 220, c: [0.84, 1, 0.94], k: 0.7 * (v.dim ?? 1) }, { x: -44, y: -150, r: 130, c: [0.84, 1, 0.94], k: 0.62 }, { x: 52, y: -150, r: 130, c: [1, 0.94, 0.84], k: 0.66 * (v.dim ?? 1) }] }),
        air: (g) => g.glow([[-2, -126], [2, -126], [2, -36], [-2, -36]], [0.12, 0.14, 0.14]),
    },
    // v: day, marks (how many days on the wall), photo
    cell: {
        back(g, t, v) {
            g.fill(-330, -230, 660, 230, (x, y, i, j) => { const b = (Math.floor((y + 400) / 18) % 2) * 17, m = (y + 400) % 18 < 1 || (x + 900 + b) % 34 < 1; return m ? rgb('#4a504d') : grain(i, j) > 0.94 ? rgb('#5c635f') : rgb('#676f6a'); }); plain(g, -330, 0, 660, 60, rgb('#454946'), 0.16);
            g.rect(-24, -182, 54, 36, rgb('#363c3a')); g.rect(-21, -179, 48, 30, own(v.day ? '#c3d2d6' : '#2a3a56')); for (let i = 0; i < 5; i++) g.rect(-14 + i * 9, -179, 2.6, 30, rgb('#1f2322'));
            for (const y of [-34, -96]) { g.rect(-236, y, 136, 5, rgb('#4d5557')); g.rect(-234, y - 9, 132, 9, rgb('#7d8078')); g.rect(-234, y - 14, 28, 6, rgb('#a5a496')); } for (const x of [-238, -102]) g.rect(x, -130, 4, 130, rgb('#3a4143'));
            const n = v.marks ?? 0; for (let i = 0; i < n; i++) { const q = Math.floor(i / 5), r = i % 5, x = 62 + (q % 9) * 15, y = -128 + Math.floor(q / 9) * 14; if (r < 4) g.rect(x + r * 2.4, y, 1, 8, rgb('#b9b8ac')); else g.line(x - 1.4, y + 7, x + 9, y + 1, rgb('#b9b8ac')); }
            if (v.stool) { g.rect(v.stool - 9, -26, 18, 3, rgb('#5a6163')); g.rect(v.stool - 7, -24, 2, 24, rgb('#454b4d')); g.rect(v.stool + 5, -24, 2, 24, rgb('#454b4d')); }
            g.rect(226, -44, 26, 6, rgb('#a3a69e')); g.rect(232, -38, 13, 12, rgb('#8b8e87')); if (v.photo) { g.rect(-196, -88, 12, 15, rgb('#d8d2c0')); g.rect(-194.6, -86, 9, 9, rgb('#7a6a58')); }
            if (v.drawing) { g.rect(-172, -90, 19, 24, rgb('#d8d2c0')); g.rect(-169, -77, 9, 7, rgb('#8a4a3c')); g.poly([[-170, -77], [-159, -77], [-164.4, -83]], rgb('#5f4a3a')); }
        },
        front(g, t, v) { if (v.bars) for (let i = 0; i < 24; i++) g.rect(-330 + i * 28, -230, 5, 290, rgb('#17191a')); },
        light: (t, v) => (v.day ? { ambient: [0.36, 0.38, 0.4], lights: [{ x: 4, y: -164, r: 250, c: [0.95, 1, 1], k: 0.75 }] } : { ambient: [0.27, 0.32, 0.42], lights: [{ x: 4, y: -164, r: 260, c: [0.55, 0.72, 1], k: 0.7 }] }),
        air: (g, t, v) => { for (let i = 0; i < 4; i++) g.glow([[-11.4 + i * 9, -179], [-5 + i * 9, -179], [62 + i * 27, 14], [40 + i * 27, 14]], v.day ? [0.09, 0.095, 0.09] : [0.035, 0.05, 0.08]); },
    },
    ward: {
        back(g, t, v) {
            plain(g, -330, -230, 660, 230, rgb('#828e8c')); g.rect(-330, -90, 660, 90, rgb('#687573')); g.rect(-330, -92, 660, 2.4, rgb('#a3aead')); tiles(g, -330, 660, 0, rgb('#707b79'), rgb('#656f6d'));
            windowed(g, 90, -168, 76, 78, { sky: '#141d2c', frame: '#5f6a69', seed: 21 }); g.rect(-160, -190, 8, 190, rgb('#5d6766')); g.poly([[-152, -188], [-120, -188], [-128, -30], [-152, -20]], rgb('#93a09e'));
            g.rect(-94, -40, 120, 7, rgb('#8d9896')); g.rect(-96, -84, 5, 84, rgb('#a9b2b0')); g.rect(24, -56, 4, 56, rgb('#a9b2b0')); g.poly([[-92, -56], [22, -48], [22, -38], [-92, -38]], rgb('#c3c6bf')); g.poly([[-92, -76], [-64, -58], [-64, -46], [-92, -46]], rgb('#d8d8d0'));
            g.rect(-128, -52, 24, 52, rgb('#77827f')); g.rect(-122, -64, 5, 12, rgb('#a9c0c4')); g.rect(-114, -66, 8, 14, own('#e8c07a'));
        },
        front(g, t, v) { g.poly([[-58, -58], [22, -52], [26, -34], [-60, -36]], rgb('#6f8790')); g.poly([[-60, -58], [-48, -57], [-50, -36], [-62, -37]], rgb('#c9ccc4')); if (v.chair) { g.rect(64, -28, 26, 4, rgb('#4d5a5e')); g.rect(88, -62, 4, 62, rgb('#4d5a5e')); g.rect(64, -26, 3, 26, rgb('#3e484b')); } },
        light: () => ({ ambient: [0.27, 0.32, 0.36], lights: [{ x: -110, y: -64, r: 150, c: [1, 0.8, 0.52], k: 0.9 }, { x: 128, y: -130, r: 130, c: [0.5, 0.68, 1], k: 0.42 }] }),
    },
    // v: train (0 away .. 1 standing), tx: how far it has moved off, clock, snow
    platform: {
        back(g, t, v) {
            g.rect(-330, -230, 660, 232, rgb('#1a212c')); skyline(g, -40, 31, rgb('#131924'), 0.16);
            g.rect(-330, -230, 660, 34, rgb('#23282d')); for (let x = -330; x < 330; x += 55) g.poly([[x, -196], [x + 27, -210], [x + 55, -196]], rgb('#2f363c'));
            if (v.train !== undefined) {
                const x = v.train; // where its middle is
                for (let c = -2; c < 3; c++) { const q = x + c * 262; if (q > 460 || q < -460) continue; g.rect(q - 128, -150, 256, 134, rgb('#3d4a44')); g.rect(q - 128, -154, 256, 6, rgb('#5b6862')); g.rect(q - 128, -66, 256, 5, rgb('#a58a4a')); g.rect(q - 128, -30, 256, 14, rgb('#262d2a')); for (let i = 0; i < 5; i++) { const w = q - 116 + i * 42 + (i > 2 ? 26 : 0); g.rect(w - 2, -132, 34, 42, rgb('#2a332f')); g.rect(w, -130, 30, 38, own('#e8b768')); g.rect(w, -130, 30, 5, own('#b9833e')); if (grain(c * 5 + i + 40, 3) > 0.5) { g.oval(w + 14, -102, 4, 5, rgb('#4a3018')); g.rect(w + 7, -98, 14, 6, rgb('#4a3018')); } } g.rect(q + 10, -138, 26, 114, v.door && c === 0 ? own('#f0c47c') : rgb('#33403a')); g.rect(q + 14, -128, 18, 34, own('#e8b768')); for (const w of [-96, -70, 70, 96]) g.oval(q + w, -12, 11, 11, D); }
                if (v.kid && Math.abs(x) < 360) { const w = x - 116 + 42 * 2; g.oval(w + 9, -103, 3.4, 4.2, rgb('#3a2417')); g.rect(w + 4, -99, 10, 7, rgb('#3a2417')); g.oval(w + 21, -108, 3.8, 5, rgb('#3a2417')); g.rect(w + 15, -103, 12, 11, rgb('#3a2417')); g.rect(w + 5 , -108 + Math.sin(t * 6) * 1.6, 1.8, 6, rgb('#3a2417')); }
            }
            g.rect(-330, -4, 660, 5, rgb('#b3a35c')); plain(g, -330, 1, 660, 60, rgb('#54565a'), 0.14); for (let x = -330; x < 330; x += 44) g.rect(x, 1, 1, 60, rgb('#45474b'));
            for (const x of [-228, 178]) { g.rect(x, -200, 9, 204, rgb('#2c3338')); g.rect(x, -200, 2.4, 204, rgb('#48525a')); g.rect(x - 6, -4, 21, 7, rgb('#2c3338')); g.poly([[x - 14, -196], [x + 23, -196], [x + 9, -180], [x, -180]], rgb('#2c3338')); }
            g.line(-60, -230, -60, -176, D); g.oval(-60, -164, 14, 14, D); g.oval(-60, -164, 12, 12, own('#efe6cc')); const m = (v.clock ?? 0.66) * Math.PI * 2; g.line(-60, -164, -60 + Math.sin(m) * 9.6, -164 - Math.cos(m) * 9.6, rgb('#1a1a1a')); g.line(-60, -164, -60 + Math.sin(-0.16) * 6.4, -164 - Math.cos(-0.16) * 6.4, rgb('#1a1a1a')); g.rect(-60.6, -164.6, 1.4, 1.4, rgb('#8a3a2e'));
            for (const x of [-140, 60, 250]) { g.line(x, -230, x, -190, D); g.poly([[x - 12, -186], [x + 12, -186], [x + 5, -193], [x - 5, -193]], rgb('#3a4248')); g.rect(x - 8, -186, 16, 2.4, own('#ffe0a6')); }
        },
        front(g, t, v) { if (v.bench) { const x = v.bench; g.rect(x - 44, -25, 88, 4, rgb('#6e5139')); g.rect(x - 44, -52, 88, 5, rgb('#6e5139')); g.rect(x - 44, -43, 88, 4, rgb('#5f4631')); for (const q of [-38, 34]) g.rect(x + q, -52, 4, 52, rgb('#2c3338')); } },
        light: (t, v) => ({ ambient: [0.22, 0.26, 0.34], lights: [...[-140, 60, 250].map((x) => ({ x, y: -178, r: 170, c: [1, 0.8, 0.5], k: 0.85 })), ...(v.train !== undefined && Math.abs(v.train) < 420 ? [{ x: Math.max(-200, Math.min(200, v.train)), y: -90, r: 240, sy: 0.6, c: [1, 0.76, 0.42], k: 0.42 }] : [])] }),
        air: (g, t, v) => { if (v.steam) for (let i = 0; i < 9; i++) { const q = (t * 0.32 + i / 9) % 1, x = -150 + i * 44 + q * 26, y = -8 - q * 46, r = 7 + q * 17; g.glow([[x - r, y], [x - r * 0.6, y - r * 0.6], [x, y - r * 0.8], [x + r * 0.7, y - r * 0.5], [x + r, y], [x + r * 0.5, y + r * 0.5], [x - r * 0.5, y + r * 0.5]], [0.05 * (1 - q), 0.052 * (1 - q), 0.056 * (1 - q)]); } if (v.snow) g.snow(t, v.snow); },
    },
    // Years later. v: carx
    release: {
        back(g, t) {
            g.fill(-330, -230, 660, 232, (x, y) => shade(rgb('#9fb4bb'), 0.84 + 0.3 * (y + 230) / 230)); g.poly([[-330, -46], [-210, -72], [-90, -54], [40, -80], [190, -52], [330, -70], [330, 0], [-330, 0]], rgb('#8a8a72')); g.poly([[-330, -28], [-80, -40], [120, -30], [330, -42], [330, 0], [-330, 0]], rgb('#9a9067'));
            for (let i = 0; i < 3; i++) { const x = ((t * 2.4 + i * 240) % 780) - 390; g.oval(x, -186 + i * 14, 40, 7, rgb('#c3ced0')); g.oval(x + 18, -191 + i * 14, 24, 7, rgb('#cfd8d9')); }
            plain(g, -330, 0, 660, 60, rgb('#a39674'), 0.1); g.rect(-330, 16, 660, 28, rgb('#6f6e6a')); for (let x = -320; x < 330; x += 44) g.rect(x, 29, 22, 1.6, rgb('#b9b295'));
            g.rect(-330, -150, 190, 150, rgb('#96938a')); for (let y = -148; y < 0; y += 25) g.rect(-330, y, 190, 1, rgb('#827f77')); for (let x = -330; x < -140; x += 38) g.rect(x, -150, 1, 150, rgb('#827f77')); g.rect(-330, -156, 194, 7, rgb('#aaa79c')); for (let i = 0; i < 24; i++) g.oval(-328 + i * 8, -161, 4, 4, rgb('#6d7072')), g.oval(-328 + i * 8, -161, 2.8, 2.8, rgb('#b3c2c5'));
            g.rect(-214, -96, 48, 96, rgb('#5a6468')); g.rect(-210, -92, 40, 88, rgb('#6d787c')); g.rect(-176, -48, 3, 6, rgb('#c2a65e')); g.rect(-202, -84, 24, 14, rgb('#3e484c')); g.rect(-318, -210, 40, 60, rgb('#8a877e')); g.rect(-324, -216, 52, 8, rgb('#77746c')); g.rect(-312, -204, 28, 16, rgb('#4f5f66'));
        },
        front(g, t, v) { if (v.carx !== undefined) car(g, v.carx, { c: '#6f7468', light: false, face: v.carf ?? -1 }); },
        light: () => ({ ambient: [1, 0.98, 0.93], lights: [] }),
    },
    // Out on the road at night, after the chase
    road: {
        back(g, t, v) {
            g.fill(-330, -230, 660, 232, (x, y) => shade(rgb('#182130'), 0.7 + 0.6 * (y + 230) / 230)); for (let i = 0; i < 60; i++) g.rect(-330 + grain(i, 1) * 660, -226 + grain(i, 2) * 120, 1, 1, own('#8fa0b0')); g.poly([[-330, -40], [-160, -66], [30, -50], [210, -74], [330, -58], [330, 0], [-330, 0]], rgb('#121820'));
            plain(g, -330, -2, 660, 62, rgb('#2f3237'), 0.2); for (let x = -330; x < 330; x += 60) g.rect(x, 26, 30, 1.8, rgb('#8f8a72')); for (let x = -330; x < 330; x += 70) { g.rect(x, -20, 4, 20, rgb('#4a4d50')); } g.rect(-330, -19, 660, 5, rgb('#6d7173'));
            car(g, 150, { c: '#8a3a30', light: false, face: -1 }); g.poly([[66, -30], [112, -36], [106, -52], [72, -40]], rgb('#6a2c25'));
        },
        front(g, t) { car(g, -190, { c: '#6f7468', light: true }); void t; },
        light: () => ({ ambient: [0.27, 0.31, 0.4], lights: [{ x: -118, y: -30, r: 420, a: -0.06, cone: 0.5, c: [1, 0.92, 0.74], k: 1.15 }] }),
        air: (g, t) => { for (let i = 0; i < 6; i++) { const q = (t * 0.4 + i / 6) % 1; const x = 92 + q * 16, y = -44 - q * 60, r = 5 + q * 14; g.glow([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], [0.06 * (1 - q), 0.06 * (1 - q), 0.065 * (1 - q)]); } },
    },
    motel: {
        back(g, t, v) {
            g.fill(-330, -230, 660, 232, (x, y) => shade(rgb('#1c2333'), 0.7 + 0.6 * (y + 230) / 230)); for (let i = 0; i < 50; i++) g.rect(-330 + grain(i, 4) * 660, -226 + grain(i, 5) * 60, 1, 1, own('#8fa0b0'));
            g.rect(-330, -140, 660, 140, rgb('#7a6c58')); g.rect(-330, -150, 660, 12, rgb('#4d453a')); g.rect(-330, -138, 660, 4, rgb('#3a342c')); for (const x of [-300, -140, 20, 180]) { door(g, x, 38, 92, '#5b6a6c'); g.rect(x + 54, -88, 62, 44, rgb('#4d453a')); const lit = x === 20 && v.window !== 0; g.rect(x + 57, -85, 56, 38, lit ? own('#e8b05c') : rgb('#161a22')); if (lit) { g.rect(x + 57, -85, 11, 38, own('#a8703a')); g.rect(x + 102, -85, 11, 38, own('#a8703a')); if (v.inside) { const q = x + 82 + Math.sin(t * 0.8) * 2; g.oval(q, -66, 3.6, 4.6, rgb('#3a2417')); g.rect(q - 5, -61, 10, 14, rgb('#3a2417')); g.oval(q + 6, -57, 3, 3, rgb('#3a2417')); } } }
            for (const x of [-230, -70, 90, 250]) g.rect(x, -138, 5, 138, rgb('#3a342c')); g.rect(-330, 0, 660, 8, rgb('#77705f')); plain(g, -330, 8, 660, 60, rgb('#54493b'), 0.2); g.rect(-260, -196, 78, 28, rgb('#22252a')); [...'MOTEL'].forEach((ch, i) => glyph(g, ch, -254 + i * 14, -189, own(i === 3 && Math.sin(t * 13) > 0.6 ? '#4a2a1c' : '#e0703a')));
        },
        light: (t, v) => ({ ambient: [0.3, 0.33, 0.42], lights: [{ x: 105, y: -66, r: 130, c: [1, 0.72, 0.38], k: v.window === 0 ? 0 : 0.85 }, { x: -40, y: -128, r: 120, c: [1, 0.78, 0.5], k: 0.55 }, { x: -220, y: -180, r: 130, c: [1, 0.45, 0.2], k: 0.5 }] }),
    },
};

// Letters for signs, five high
const FONT = { A: ['01110', '10001', '10001', '11111', '10001', '10001'], C: ['01111', '10000', '10000', '10000', '10000', '01111'], D: ['11110', '10001', '10001', '10001', '10001', '11110'], E: ['11111', '10000', '11110', '10000', '10000', '11111'], H: ['10001', '10001', '11111', '10001', '10001', '10001'], I: ['11111', '00100', '00100', '00100', '00100', '11111'], L: ['10000', '10000', '10000', '10000', '10000', '11111'], M: ['10001', '11011', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001'], O: ['01110', '10001', '10001', '10001', '10001', '01110'], R: ['11110', '10001', '10001', '11110', '10010', '10001'], S: ['01111', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100'] };
function glyph(g, ch, x, y, c, k = 1.9) { (FONT[ch] ?? []).forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') g.rect(x + i * k, y + j * k, k, k, c); })); }

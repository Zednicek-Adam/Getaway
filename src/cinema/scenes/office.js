// Victor Voss at his window above the city he switched off. We never see his face, only its reflection.
//   lit      0..9 regions shining down there, against his wishes
//   gains    seconds until the last of them comes on (null = already on)
//   lever    null | 'up' | 'down' | 'spent'   the switch beside him; set it to 'down' and everything outside goes out.
//            'spent' = it was pulled, and it did not help
//   mood     his face in the glass       caught  true: blue light sweeps the ceiling
import { KEY, ORDER, clamp, face, flickOff, flickOn, glow, info, load, mod, pic, put, rect, rnd, smooth, stars } from '../kit.js';

const names = ['sky', 'voss_back', 'voss_cut', 'switch_up', 'switch_down', 'cloud', ...ORDER.flatMap((r) => [`city_${r}`, `lit_${r}`])];
const PLACE = { frost: [-150, 232], foundry: [-20, 124], neon: [150, 136], beach: [262, 162], desert: [350, 150], old: [-300, 140], docks: [-236, 140], garden: [70, 124], downtown: [-96, 210] };
const ROW = ['frost', 'foundry', 'neon', 'desert', 'beach', 'downtown', 'old', 'docks', 'garden'];
let p = {};
let pulled = null;
let ghost = null;

export default {
    names,
    faces: ['voss'],
    async enter(params = {}) {
        p = { lit: 0, gains: null, lever: null, mood: 'calm', ...params };
        pulled = p.lever === 'down' ? -10 : null;
        await load(names);
    },
    set(q, t = 0) { if (q.lever === 'down' && p.lever !== 'down') pulled = t; p = { ...p, ...q }; },
    cam: (t) => ({ zoom: 1 + 0.07 * smooth(t / 12), x: 0.56, y: 0.44 }),
    draw(ctx, t, w, h) {
        const tall = h > w;
        const floor = Math.round(h * (tall ? 0.70 : 0.83));
        const hz = Math.round(h * (tall ? 0.54 : 0.63));
        ctx.fillStyle = '#0d0f1e';
        ctx.fillRect(0, 0, w, h);
        const sky = pic('sky');
        if (sky) for (let x = 0; x < w; x += 960) ctx.drawImage(sky, x, hz - 420);
        stars(ctx, t, w, hz - 40, 1);
        for (let i = 0; i < 3; i++) put(ctx, 'cloud', mod(i * 400 + t * 3, w + 460) - 460, hz - 130 + i * 26);
        // the city below, small and mostly black
        const mid = w / 2;
        const k = clamp(w / 640, 0.6, 1.3);
        const on = (id, g) => {
            const i = ORDER.indexOf(id);
            let a = i < p.lit - (p.gains === null ? 0 : 1) ? 1 : 0;
            if (p.gains !== null && i === p.lit - 1) a = flickOn(t - p.gains - g * 0.3, i + g);
            if (pulled !== null) a *= flickOff(t - pulled - 0.5 - i * 0.13, i * 3 + g);
            return a;
        };
        for (const id of ROW) glow(ctx, mid + PLACE[id][0] * k, hz - 20, 90, KEY[id], 0.45 * on(id, 1), 0.7);
        rect(ctx, 0, hz - 3, w, h, '#0d0f1e');
        for (const id of ROW) {
            const x = Math.round(mid + PLACE[id][0] * k - PLACE[id][1] / 2);
            const m = info(`city_${id}`);
            put(ctx, `city_${id}`, x + m.x, hz - m.base + m.y);
            const l = info(`lit_${id}`);
            const im = pic(`lit_${id}`);
            if (im) for (let g = 0; g < 3; g++) { ctx.globalAlpha = clamp(on(id, g)); if (ctx.globalAlpha > 0.02) ctx.drawImage(im, 0, g * l.h, l.w, l.h, x + l.x, hz - l.base + l.y, l.w, l.h); }
            ctx.globalAlpha = 1;
        }
        // streets running away under the window
        for (let i = 0; i < 60; i++) {
            const id = ORDER[i % 9];
            const a = on(id, i % 3);
            if (a < 0.1) continue;
            rect(ctx, mid + PLACE[id][0] * k + (rnd(i) - 0.5) * 170, hz + 4 + rnd(i * 3) * (floor - hz - 8), 2, 1, KEY[id]);
        }

        // glass: his face, looking back at him
        const fx = Math.round(w * (tall ? 0.52 : 0.55));
        const fy = Math.round(hz - (tall ? 190 : 176));
        ghosted(ctx, t, fx, fy);
        ctx.save();
        ctx.globalAlpha = 0.05;
        ctx.fillStyle = '#afcbe8';
        for (const a of [0.12, 0.2, 0.66]) { ctx.beginPath(); ctx.moveTo(w * a, 0); ctx.lineTo(w * a + 46, 0); ctx.lineTo(w * a - 60, floor); ctx.lineTo(w * a - 106, floor); ctx.fill(); }
        ctx.restore();
        // mullions, floor, the cold strip along the ceiling
        const span = Math.max(150, Math.round(w / 4));
        for (let x = Math.round(mod(w * 0.5 - 40, span)); x < w; x += span) { rect(ctx, x, 0, 5, floor, '#0d0f1e'); rect(ctx, x, 0, 1, floor, '#343b5e'); }
        rect(ctx, 0, floor, w, h - floor, '#0d0f1e');
        rect(ctx, 0, floor, w, 2, '#232845');
        const dead = pulled !== null && t > pulled + 0.35 && t < pulled + 0.5;
        const top = Math.round(h * 0.10);
        rect(ctx, 0, 0, w, top, '#0d0f1e');
        if (!dead) { rect(ctx, 0, top, w, 2, '#52c5c4'); for (let x = 40; x < w; x += 90) glow(ctx, x, top, 80, '#1a6f83', 0.4, 0.5); }
        for (let i = 0; i < 16; i++) { ctx.globalAlpha = 0.5 * (1 - i / 16); rect(ctx, w * 0.18 + i * 3, floor + 3 + i * 2, w * 0.5, 1, '#171a30'); }
        ctx.globalAlpha = 1;

        const vx = Math.round(w * (tall ? 0.28 : 0.33) - 75);
        const vy = floor - 172 + Math.round(Math.sin(t * 1.1) * 0.7) + (tall ? 10 : 0);
        glow(ctx, vx + 76, vy + 70, 100, '#1a6f83', 0.30);
        put(ctx, 'voss_back', vx, vy);
        if (p.lever) {
            const sx = Math.round(tall ? w * 0.70 : w * 0.80) - 40;
            const sy = floor - 104;
            put(ctx, p.lever === 'spent' || (pulled !== null && t > pulled + 0.12) ? 'switch_down' : 'switch_up', sx, sy);
            glow(ctx, sx + 40, sy + 96, 26, pulled === null ? '#52c5c4' : '#e65a4d', 0.8);
            if (pulled !== null) {
                const q = t - pulled;
                if (q > 0.1 && q < 0.45) { glow(ctx, sx + 40, sy + 56, 90, '#d0f6ec', 1 - q * 2); for (let i = 0; i < 14; i++) { const a = rnd(i + 9) * 6.28; rect(ctx, sx + 40 + Math.cos(a) * q * 150, sy + 56 + Math.sin(a) * q * 90 + q * q * 160, 2, 2, '#fff7da'); } }
            }
        }
        if (p.caught) { const blue = Math.sin(t * 7) > 0; glow(ctx, w * (0.5 + 0.4 * Math.sin(t * 2.2)), top, 200, blue ? '#547ab4' : '#c23a3f', 0.5, 0.6); }
    },
    exit() {},
};

function ghosted(ctx, t, x, y) {
    if (!pic('voss_cut')) return;
    ghost ??= Object.assign(document.createElement('canvas'), { width: 96, height: 96 });
    const g = ghost.getContext('2d');
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, 96, 96);
    face(g, 'voss', 0, 0, t, p.mood);
    g.globalCompositeOperation = 'source-atop';         // everything in the glass is a little blue
    g.globalAlpha = 0.4;
    g.fillStyle = '#1a6f83';
    g.fillRect(0, 0, 96, 96);
    g.globalAlpha = 1;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.translate(Math.round(x) + 144, Math.round(y));
    ctx.scale(-1.5, 1.5);
    ctx.drawImage(ghost, 0, 0);
    ctx.restore();
    glow(ctx, x + 72, y + 62, 40, '#52c5c4', 0.22);
}

// Morning. First the whole city with its windows going out one by one, because it is day;
// then the car from close by, with two people in it.
//   close   seconds until the cut to the car (default 9)
//   shot    'wide' | 'car' to hold one of the two
import { ORDER, clamp, glow, info, lerp, load, mod, pic, put, rect, rnd, smooth, tile } from '../kit.js';

const PLACE = {
    frost: [-206, 232], foundry: [-92, 124], desert: [272, 150], downtown: [0, 210], neon: [146, 136], beach: [214, 162], old: [-170, 140], docks: [-262, 140], garden: [82, 124],
};
const ROW = ['frost', 'foundry', 'desert', 'downtown', 'TOWER', 'neon', 'beach', 'old', 'docks', 'garden'];
const names = ['sky_dawn', 'shore_dawn', 'cloud_dawn', 'tower', 'sun', 'bridge', 'car_small', 'car_two', 'wheels', 'rail', 'road_dawn', ...ORDER.flatMap((r) => [`dawn_${r}`, `lit_${r}`])];
let p = {};
let dark = null;    // the tower, turned to morning colours

export default {
    names,
    faces: ['june'],
    async enter(params = {}) { p = { close: 9, shot: null, ...params }; dark = null; await load(names); },
    set(q) { p = { ...p, ...q }; },
    cam: (t) => (car(t) ? { zoom: 1 + 0.03 * smooth((t - p.close) / 10), x: 0.5, y: 0.5 } : { zoom: 1.08 - 0.08 * smooth(t / 9), x: 0.5, y: 0.5 }),
    draw(ctx, t, w, h) {
        if (car(t)) close(ctx, t, w, h);
        else wide(ctx, t, w, h);
    },
    exit() {},
};
const car = (t) => (p.shot ? p.shot === 'car' : t >= p.close);

function morningTower() {
    const im = pic('tower');
    if (!im) return null;
    if (dark) return dark;
    dark = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height });
    const c = dark.getContext('2d');
    c.drawImage(im, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = 0.72;
    c.fillStyle = '#6e4e95';
    c.fillRect(0, 0, im.width, im.height);
    c.globalAlpha = 0.5;
    c.fillStyle = '#f79a86';
    c.fillRect(44, 0, 16, im.height);
    return dark;
}

function city(ctx, t, w, hz, k, lights) {
    const mid = Math.round(w / 2);
    const s = info('shore_dawn');
    for (let q = mod(mid - 512, 1024) - 1024; q < w; q += 1024) put(ctx, 'shore_dawn', q + s.x, hz - s.base + s.y);
    for (const id of ROW) {
        if (id === 'TOWER') { const m = morningTower(); if (m) ctx.drawImage(m, mid - 30, hz - 214); continue; }
        const x = mid + Math.round(PLACE[id][0] * k) - Math.round(PLACE[id][1] / 2);
        const m = info(`dawn_${id}`);
        put(ctx, `dawn_${id}`, x + m.x, hz - m.base + m.y);
        const im = pic(`lit_${id}`);
        if (!im || !lights) continue;
        const l = info(`lit_${id}`);
        // cut into little squares; each one goes out when its own person looks up and sees that it is day
        for (let yy = 0; yy < l.h; yy += 5) {
            for (let xx = 0; xx < l.w; xx += 8) {
                const n = rnd(xx * 3.1 + yy * 7.7 + l.w);
                if (t > 1.6 + n * 6.6) continue;
                for (let g = 0; g < 3; g++) ctx.drawImage(im, xx, g * l.h + yy, Math.min(8, l.w - xx), Math.min(5, l.h - yy), x + l.x + xx, hz - l.base + l.y + yy, Math.min(8, l.w - xx), Math.min(5, l.h - yy));
            }
        }
    }
}

function birds(ctx, t, x0, y0, n, s = 1) {
    ctx.fillStyle = '#4f3570';
    for (let i = 0; i < n; i++) {
        const x = Math.round(x0 + t * (15 + rnd(i) * 3) + (i % 2 ? -1 : 1) * i * 6.5 * s);
        const y = Math.round(y0 - t * 1.4 + i * 3.6 * s + Math.sin(t * 1.3 + i) * 2);
        const up = Math.sin(t * (7 + rnd(i) * 2) + i * 2) > 0;
        const f = up ? -1 : 1;
        ctx.fillRect(x, y, 1, 1);
        ctx.fillRect(x - 2, y + (up ? -1 : 0), 2, 1);
        ctx.fillRect(x + 1, y + (up ? -1 : 0), 2, 1);
        ctx.fillRect(x - 3, y + f, 1, 1);
        ctx.fillRect(x + 3, y + f, 1, 1);
    }
}

function wide(ctx, t, w, h) {
    const tall = h > w;
    const hz = Math.round(h * (tall ? 0.58 : 0.66));
    const sky = pic('sky_dawn');
    ctx.fillStyle = '#3b5992';
    ctx.fillRect(0, 0, w, h);
    if (sky) for (let x = Math.round((w - 960) / 2); x < w; x += 960) ctx.drawImage(sky, x, hz - 420 + 40);
    const sun = hz - lerp(-6, 116, smooth(t / 11));
    const sx = w / 2 + Math.min(w * 0.2, 128);
    glow(ctx, sx, sun, 190, '#e9a936', 0.34);
    put(ctx, 'sun', sx - 51, sun - 51);
    for (let i = 0; i < 4; i++) put(ctx, 'cloud_dawn', mod(i * 390 + 60 + t * 3, w + 460) - 460, hz - 190 + (i % 3) * 38);
    city(ctx, t, w, hz, clamp(w / 640, 0.52, 1.4), true);
    birds(ctx, t, w * 0.12, hz - 150, 7);
    // water full of morning
    rect(ctx, 0, hz, w, h - hz, '#9170b6');
    for (let y = 0; y < h - hz; y++) {
        const q = y / (h - hz);
        rect(ctx, 0, hz + y, w, 1, ['#f79a86', '#e27370', '#b79ad3', '#9170b6', '#6e4e95'][Math.min(4, Math.floor(q * 4 + rnd(y) * 0.9))]);
        const spread = 24 + y * 0.8;
        for (let i = 0; i < 4; i++) {
            const a = Math.sin(y * 1.9 + i * 2.1 + t * (1.4 + i * 0.3));
            if (a > 0.1) rect(ctx, sx + (rnd(i * 13 + y) - 0.5) * spread - a * 7, hz + y, a * 15, 1, y % 3 ? '#ffe79c' : '#fff7da');
        }
    }
    // the bridge, and the one car on it
    const deck = Math.round(h * (tall ? 0.80 : 0.90));
    tile(ctx, 'bridge', 640 - (w / 2 - 170), deck - 150, w);
    const im = pic('car_small');
    if (im) ctx.drawImage(im, Math.round(lerp(-60, w * 0.84, clamp((t - 0.6) / 9.5))), deck - 15);
}

function close(ctx, t, w, h) {
    const tall = h > w;
    const y0 = Math.round(tall ? h * 0.56 : Math.min(h * 0.54, h - 156));      // the car stays above the words
    const sky = pic('sky_dawn');
    ctx.fillStyle = '#3b5992';
    ctx.fillRect(0, 0, w, h);
    if (sky) for (let x = 0; x < w; x += 960) ctx.drawImage(sky, x, y0 - 420 + 6);
    const s = t - (p.shot ? 0 : p.close);
    const sx = w * (tall ? 0.70 : 0.76) - s * 1.2;
    glow(ctx, sx, y0 - 92, 190, '#e9a936', 0.36);
    put(ctx, 'sun', sx - 51, y0 - 92 - 51);
    for (let i = 0; i < 3; i++) put(ctx, 'cloud_dawn', mod(i * 430 - s * 6, w + 460) - 460, y0 - 210 + i * 34);
    // the city sinks behind them
    ctx.save();
    ctx.translate(Math.round(-w * 0.24 - s * 5), 34 + Math.round(s * 0.8));
    ctx.globalAlpha = 0.85;
    city(ctx, t, w, y0 - 8, 0.6, false);
    ctx.restore();
    birds(ctx, s + 3, w * 0.3, y0 - 120, 5, 1.5);
    rect(ctx, 0, y0 + 24, w, h, '#4f3570');
    rect(ctx, 0, y0 - 8, w, 34, '#b79ad3');
    for (let i = 0; i < 40; i++) rect(ctx, mod(rnd(i) * w - s * 14, w), y0 - 6 + rnd(i * 3) * 30, 6 + rnd(i * 5) * 14, 1, i % 2 ? '#ffc3a8' : '#dccbec');
    tile(ctx, 'rail', s * 150, y0 + 24 - 244 + 4, w);
    tile(ctx, 'road_dawn', s * 168, y0 + 26, w);
    rect(ctx, 0, y0 + 116, w, h, '#35234f');
    const x = Math.round(w * 0.5 - 70 + Math.sin(s * 0.4) * 8);
    const gy = y0 + 76;
    const bump = rnd(Math.floor(s * 6)) > 0.75 ? 1 : 0;
    ctx.globalAlpha = 0.5;
    rect(ctx, x - 18, gy - 2, 132, 4, '#201634');
    ctx.globalAlpha = 1;
    put(ctx, 'car_two', x, gy - 47 - bump);
    const wh = pic('wheels');
    if (wh) for (const dx of [17.5, 92]) ctx.drawImage(wh, (Math.floor(s * 38) % 4) * 22, 0, 22, 22, Math.round(x + dx), gy - 21, 22, 22);
    // the shadow of a cable slips over them now and then
    glow(ctx, x + 80, gy - 40, 60, '#ffcd5c', 0.16);
}

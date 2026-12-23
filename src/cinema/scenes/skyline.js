// The city across the water. `lit` regions shine, in the order the story visits them.
//   lit 0..9        how many are on at the end           from   how many are on at the start (default: lit)
//   at              when the change begins (s)           step   seconds between one region and the next
//   blackout        everything goes off in a wave, from the edges in (starts full, ends with nothing)
//   window          June's small window: blinking (default true while lit < 9)
//   car, lamp       the car on the quay, and the lamp beside it
//   dead            when Voss's eye goes out (s)
//   june            false: nobody at her window after a blackout
//   feed            from when on (s) you can see where the power goes: along the shore, into the tower
//   aside           the tower stands right of the middle, to leave room for a menu
//   ferry           a small ship full of people, coming home
import { KEY, ORDER, buffer, clamp, flickOff, flickOn, glow, info, lerp, load, mod, pic, put, rect, rnd, stars, beam } from '../kit.js';

// where each region stands, from the middle of a 640 wide picture; farthest first
const PLACE = {
    frost: [-206, 232], foundry: [-92, 124], desert: [272, 150], downtown: [0, 210], neon: [146, 136], beach: [214, 162], old: [-170, 140], docks: [-262, 140], garden: [82, 124],
};
const BACK = ['frost', 'foundry', 'desert', 'downtown'];
const FRONT = ['neon', 'beach', 'old', 'docks', 'garden'];
const CITY_H = 240;
// the dark arrives from the west and eats its way to the tower
const WAVE = ['docks', 'frost', 'old', 'desert', 'beach', 'foundry', 'neon', 'garden', 'downtown'];

let p = {};
let cv = null;
let stamp = -1;

export const NAMES = ['sky', 'shore', 'moon', 'cloud', 'tower', 'tower_glow', 'tower_iris', 'car_dark', 'car_lit', 'wheels', 'pole', ...ORDER.flatMap((r) => [`city_${r}`, `lit_${r}`])];

function power(id, g, t) {
    const i = ORDER.indexOf(id);
    const seed = i * 3 + g + 1;
    if (p.blackout) {
        const at = p.at + WAVE.indexOf(id) * p.step;
        return flickOff(t - at - g * 0.16, seed);
    }
    if (i < p.from) return 1;
    if (i < p.lit) return flickOn(t - p.at - (i - p.from) * p.step - g * 0.35, seed);
    return 0;
}

// Behind the title page the tower steps aside for the menu
const middle = (w) => Math.round(w / 2 + (p.aside && w > 420 ? w * 0.13 : 0));

function city(t, w) {
    const [c, ctx] = buffer(cv, w, CITY_H);
    cv = c;
    const k = clamp(w / 640, 0.52, 1.4);
    const mid = middle(w);
    const x = (id) => mid + Math.round(PLACE[id][0] * k) - Math.round(PLACE[id][1] / 2);
    let total = 0;
    const on = {};
    for (const id of ORDER) { on[id] = [0, 1, 2].map((g) => power(id, g, t)); total += (on[id][0] + on[id][1] + on[id][2]) / 3; }
    // light hanging in the air behind the roofs
    for (const id of ORDER) glow(ctx, x(id) + PLACE[id][1] / 2, CITY_H - 26, id === 'downtown' ? 120 : 92, KEY[id], 0.42 * (on[id][0] + on[id][1]) / 2, 0.8);
    const s = info('shore');
    for (let q = mod(mid - 512, 1024) - 1024; q < w; q += 1024) put(ctx, 'shore', q + s.x, CITY_H - s.base + s.y);
    const draw = (id) => {
        const m = info(`city_${id}`);
        put(ctx, `city_${id}`, x(id) + m.x, CITY_H - m.base + m.y);
        const l = info(`lit_${id}`);
        const im = pic(`lit_${id}`);
        if (!im) return;
        for (let g = 0; g < 3; g++) {
            const a = on[id][g] * (0.93 + 0.07 * Math.sin(t * 1.3 + g * 2 + l.w));
            if (a < 0.02) continue;
            ctx.globalAlpha = clamp(a);
            ctx.drawImage(im, 0, g * l.h, l.w, l.h, x(id) + l.x, CITY_H - l.base + l.y, l.w, l.h);
        }
        ctx.globalAlpha = 1;
        glow(ctx, x(id) + PLACE[id][1] / 2, CITY_H - 10, 60, KEY[id], 0.16 * on[id][1], 0.6);
    };
    BACK.forEach(draw);
    const tx = mid - 30;
    const ty = CITY_H - 214;
    put(ctx, 'tower', tx, ty);
    const alive = p.dead ? clamp(1 - (t - p.dead) * 2) * (Math.sin(t * 60) > 0 ? 1 : 0.4) : 1;
    if (alive > 0.01) {
        ctx.globalAlpha = alive;
        put(ctx, 'tower_glow', tx, ty);
        const look = Math.round(Math.sin(t * 0.35) * 3.4);
        const im = pic('tower_iris');
        const shut = clamp(Math.abs(mod(t, 7.3) - 0.14) / 0.14);        // it blinks, slowly, now and then
        if (im) ctx.drawImage(im, tx + 17 + look, ty + 17 + Math.round(13 * (1 - shut)), 26, Math.max(1, Math.round(26 * shut)));
        ctx.globalAlpha = 1;
        glow(ctx, tx + 30, ty + 30, 72, '#52c5c4', 0.5 * alive);
    } else {
        // the tower gives its light back: ordinary warm windows, all the way up
        for (let j = 0; j < 24; j++) {
            for (let i = 0; i < 6; i++) if (rnd(i * 9 + j * 31) < 0.7 * clamp((t - p.dead) * 0.6 - (24 - j) * 0.03)) rect(ctx, tx + 15 + i * 5 + (i > 2 ? 2 : 0), ty + 69 + j * 6, 3, 3, '#ffcd5c');
        }
    }
    if (p.window) {
        const q = mod(t, 3.2);
        const a = q < 1.5 || (q > 1.8 && q < 2.0) || (q > 2.3 && q < 2.5) || q > 2.8 ? 1 : 0.12;
        rect(ctx, tx + 40, ty + 68, 4, 5, a > 0.5 ? '#ffe79c' : '#8d5020');
        glow(ctx, tx + 42, ty + 70, 26, '#ffcd5c', 0.95 * a);
        if (a > 0.5 && total < 3) { ctx.globalAlpha = 0.7; rect(ctx, tx + 34, ty + 70, 16, 1, '#ffe79c'); rect(ctx, tx + 41, ty + 62, 2, 17, '#ffe79c'); ctx.globalAlpha = 1; }
    }
    FRONT.forEach(draw);
    return total / 9;
}

export default {
    names: NAMES,
    async enter(params = {}) {
        const lit = clamp(params.lit ?? (params.blackout ? 9 : 0), 0, 9);
        p = { at: 0.9, step: params.blackout ? 0.62 : 0.8, from: lit, window: lit < 9 && !params.blackout, car: true, ...params, lit };
        stamp = -1;
        await load(NAMES);
    },
    set(q) { p = { ...p, ...q }; },
    // where the camera should rest, 0..1 of the picture
    cam: (t) => ({ zoom: 1 + 0.05 * clamp(t / 14), x: 0.5, y: 0.42 }),
    draw(ctx, t, w, h) {
        const tall = h > w;
        const hz = Math.round(tall ? h * 0.60 : h * 0.725);
        const amount = city(t, w);
        if (p.blackout && p.june !== false) p.window = t > p.at + 9 * p.step + 0.9;
        const sky = pic('sky');
        ctx.fillStyle = '#0d0f1e';
        ctx.fillRect(0, 0, w, h);
        if (sky) for (let x = Math.round((w - 960) / 2); x < w; x += 960) ctx.drawImage(sky, x, hz - 420);
        // the darker the city, the more stars
        stars(ctx, t, w, hz - 30, lerp(1, 0.4, amount));
        put(ctx, 'moon', w / 2 - Math.min(w * 0.3, 210), hz - (tall ? 330 : 214));
        const cw = 460;
        for (let i = 0; i < 4; i++) put(ctx, 'cloud', mod(i * 390 + t * 2.2, w + cw) - cw, hz - 170 + (i % 3) * 34 - (tall ? 50 : 0));
        // an aircraft, a long way up
        const ax = mod(t * 9 + 120, w + 160) - 40;
        const ay = hz - 196 + ax * 0.04;
        if (mod(t, 1.4) < 0.16) { rect(ctx, ax, ay, 2, 1, '#e65a4d'); glow(ctx, ax, ay, 8, '#e65a4d', 0.7); } else if (mod(t, 1.4) > 0.7 && mod(t, 1.4) < 0.78) rect(ctx, ax + 3, ay, 1, 1, '#f7f8fb');
        ctx.drawImage(cv, 0, hz - CITY_H);

        // water: the same picture, upside down, broken into lines that slide
        const deep = h - hz;
        rect(ctx, 0, hz, w, deep, '#0d0f1e');
        for (let y = 0; y < deep; y++) {
            const src = CITY_H - 2 - Math.floor(y * 1.55);
            if (src < 0) break;
            const q = y / deep;
            const dx = Math.round(Math.sin(y * 0.55 - t * 1.9) * (0.6 + y * 0.05) + Math.sin(y * 0.21 + t * 0.8) * y * 0.03);
            ctx.globalAlpha = 0.62 * (1 - q * 0.75);
            ctx.drawImage(cv, 0, src, w, 1, dx, hz + y, w, 1);
        }
        ctx.globalAlpha = 1;
        rect(ctx, 0, hz, w, 1, '#232845');
        for (let i = 0; i < 46; i++) {
            const y = Math.floor(rnd(i * 5) ** 0.8 * deep);
            const len = 4 + rnd(i) * 16 * (0.4 + y / deep);
            const x = mod(rnd(i * 9) * (w + 60) + Math.sin(t * 0.5 + i) * 10 + t * 2, w + 60) - 30;
            ctx.globalAlpha = clamp(0.5 + 0.5 * Math.sin(t * 1.1 + i * 2)) * 0.55;
            rect(ctx, x, hz + 2 + y, len, 1, i % 3 ? '#1d2a50' : '#343b5e');
        }
        ctx.globalAlpha = 1;
        if (p.feed !== undefined) feed(ctx, t - p.feed, w, hz);
        if (p.ferry) ferry(ctx, t, w, hz, deep);
        if (p.car) quay(ctx, t, w, h, amount);
    },
    exit() { stamp = -1; },
};

// Little sparks running in from both ends of the city and up his cold line
function feed(ctx, s, w, hz) {
    if (s < 0) return;
    const mid = middle(w);
    const far = Math.min(w / 2, 330);
    for (let i = 0; i < 34; i++) {
        const way = i % 2 ? 1 : -1;
        const q = mod(rnd(i) + s * (0.20 + 0.10 * rnd(i * 5)), 1);
        const x = mid + way * far * (1 - q);
        const y = hz - 3 - Math.floor(rnd(i * 3) * 5);
        ctx.globalAlpha = clamp(s) * clamp(q * 5);
        rect(ctx, x, y, 5, 1, '#92e3d8');
        rect(ctx, x + (way < 0 ? 4 : 0), y, 1, 1, '#f7f8fb');
        glow(ctx, x + 2, y, 9, '#52c5c4', 0.8 * clamp(s));
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 6; i++) {
        const q = mod(s * 0.55 + i / 6, 1);
        glow(ctx, mid, hz - 6 - q * 148, 22, '#92e3d8', 0.95 * clamp(s));
        rect(ctx, mid - 1, hz - 12 - q * 148, 2, 9, '#f7f8fb');
    }
    glow(ctx, mid, hz - 184, 100 + Math.sin(s * 5) * 8, '#52c5c4', 0.5 * clamp(s / 2));
}

function ferry(ctx, t, w, hz, deep) {
    const x = Math.round(lerp(w - 40, w - 124, clamp(t / 13)));
    const y = Math.round(hz + deep * 0.32 + Math.sin(t * 0.9));
    for (let i = 0; i < 26; i++) rect(ctx, x + 84 + i * 3 + Math.sin(t * 2 + i) * 2, y + 1 + (i % 4), 5 - i / 7, 1, i % 3 ? '#343b5e' : '#667195');    // wake
    for (let i = 0; i < 11; i++) { const a = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7); ctx.globalAlpha = 0.55 * a; rect(ctx, x + 12 + i * 6 + Math.sin(t * 2.2 + i) * 2, y + 4 + (i * 5) % 9, 4, 1, '#ffcd5c'); }
    ctx.globalAlpha = 1;
    const ink = '#0d0f1e';
    for (let j = 0; j < 9; j++) rect(ctx, x + Math.max(0, j - 2), y - 8 + j, 88 - Math.max(0, j - 2) - (j > 5 ? 2 : 0), 1, j === 0 ? '#667195' : j < 3 ? '#e6e9f2' : j < 5 ? '#c23a3f' : ink);
    rect(ctx, x + 9, y - 17, 70, 9, '#b0b9d0');
    rect(ctx, x + 9, y - 17, 70, 1, '#f7f8fb');
    rect(ctx, x + 17, y - 25, 50, 8, '#8893b3');
    rect(ctx, x + 17, y - 25, 50, 1, '#d9dfeb');
    rect(ctx, x + 13, y - 32, 15, 7, '#d9dfeb');
    rect(ctx, x + 14, y - 30, 11, 3, '#ffe79c');
    rect(ctx, x + 50, y - 35, 9, 10, '#c23a3f');
    rect(ctx, x + 50, y - 35, 9, 3, ink);
    for (let i = 0; i < 12; i++) { const on = rnd(i * 3 + Math.floor(t * 0.4)) > 0.08; rect(ctx, x + 12 + i * 5.5, y - 14, 3, 3, on ? '#ffcd5c' : '#8d5020'); if (i < 8) rect(ctx, x + 20 + i * 5.7, y - 22, 3, 3, on ? '#ffe79c' : '#8d5020'); }
    for (let i = 0; i < 14; i++) {      // people along the rail, some of them waving
        const px = x + 8 + Math.round(rnd(i) * 72);
        rect(ctx, px, y - 11, 2, 3, ink);
        if (i % 3 === 0 && Math.sin(t * 7 + i) > 0) rect(ctx, px + 2, y - 13, 1, 2, ink);
    }
    for (let i = 0; i < 4; i++) { const q = mod(t * 0.25 + i / 4, 1); ctx.globalAlpha = 0.5 * (1 - q); rect(ctx, x + 53 + q * 26, y - 38 - q * 14, 3 + q * 7, 2 + q * 3, '#4a5379'); }
    ctx.globalAlpha = 1;
    rect(ctx, x + 2, y - 11, 1, 3, '#667195');
    glow(ctx, x + 2, y - 12, 12, '#e65a4d', 0.9);
    glow(ctx, x + 44, y - 14, 56, '#ffb24d', 0.42, 0.5);
}

// Our side of the water: a railing, a lamp, and somebody who has stopped to look
function quay(ctx, t, w, h, amount) {
    const y = h - 42 - (h > w && !p.aside ? Math.round(h * 0.05) : 0);      // clear of the black bar on an upright phone
    rect(ctx, 0, y, w, h - y, '#0d0f1e');
    rect(ctx, 0, y, w, 1, '#343b5e');
    rect(ctx, 0, y + 6, w, 1, '#171a30');
    for (let x = mod(Math.round(w / 2), 26) - 26; x < w; x += 26) { rect(ctx, x, y - 13, 2, 13, '#0d0f1e'); rect(ctx, x, y - 14, 2, 1, '#343b5e'); }
    rect(ctx, 0, y - 12, w, 2, '#0d0f1e');
    rect(ctx, 0, y - 12, w, 1, '#232845');
    rect(ctx, 0, y - 6, w, 1, '#0d0f1e');
    const cx = Math.round(p.aside && w > 420 ? w * 0.4 : w * 0.5 - Math.min(w * 0.42, 268));
    const lamp = p.lamp ?? (p.blackout ? flickOff(t - p.at - 9.6 * p.step, 4) : p.lit > 0 ? 1 : 0);
    const lx = cx + 104;
    put(ctx, 'pole', lx, y - 132);
    if (lamp > 0) {
        rect(ctx, lx + 27, y - 120, 9, 2, '#fff7da');
        glow(ctx, lx + 31, y - 118, 44, '#ffb24d', 0.8 * lamp);
        glow(ctx, lx + 20, y + 5, 96, '#ffb24d', 0.55 * lamp, 0.22);
    }
    const body = lamp > 0.4 ? 'car_lit' : 'car_dark';
    put(ctx, 'car_dark', cx, y - 38);
    if (lamp > 0.05) { ctx.globalAlpha = 0.8 * lamp; put(ctx, body, cx, y - 38); ctx.globalAlpha = 1; }
    const wh = pic('wheels');
    if (wh) for (const dx of [17.5, 92]) ctx.drawImage(wh, 0, 0, 22, 22, Math.round(cx + dx), y - 10, 22, 22);
    glow(ctx, cx + 5, y - 10, 18, '#e65a4d', 0.7);
    beam(ctx, cx + 124, y - 10, 150, 16, '#ffe79c', 0.42);
    glow(ctx, cx + 124, y - 10, 14, '#ffe79c', 0.7);
    if (amount < 0.2) glow(ctx, cx + 60, y + 11, 70, '#547ab4', 0.10, 0.2);
}

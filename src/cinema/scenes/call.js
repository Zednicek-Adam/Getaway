// June at the top of the tower, seen from outside through wet glass, with the radio she built.
//   locks    0..8   how many of the eight locks on her door are open at the end
//   opens    seconds until the last of them opens (null = it already is, 'later' = wait for {set: {opens: 'now'}})
//   wide     seconds outside first: his eye, then down to the one warm window under it (0 = straight in)
//   mood     her face when nobody is talking
//   door     true: the door behind her swings open and light falls in
//   away     true: she is gone, and only the radio is still on
//   storm    lightning
import { beam, clamp, face, film, glow, info, lerp, load, mod, pic, put, rain, rect, rnd, smooth, stars } from '../kit.js';

const names = ['sky', 'panel', 'room', 'radio', 'june_cut', 'top', 'top_glow', 'iris', 'cloud', 'city_downtown', 'city_old', 'city_neon', 'lit_downtown'];
let p = {};
let doorAt = null;
let near = 1;       // the window fills more of a wide screen
const RW = 196;
const RH = 150;

export default {
    names,
    faces: ['june'],
    async enter(params = {}) {
        p = { locks: 0, opens: null, wide: 0, mood: 'calm', storm: false, lit: params.locks ?? 0, ...params };
        doorAt = p.door ? 0.6 : null;
        if (p.opens === 'later') p.opens = Infinity;
        await load(names);
    },
    set(q, t = 0) { if (q.door && !p.door) doorAt = t; p = { ...p, ...q }; if (q.opens === 'now') p.opens = t; },
    cam: (t) => (t < p.wide
        ? { zoom: 1 + 0.4 * film((t - p.wide * 0.25) / p.wide), x: 0.5, y: 0.47 }
        : { zoom: near * (1 + 0.08 * smooth((t - p.wide) / 14)), x: 0.5, y: 0.45 }),
    draw(ctx, t, w, h) {
        near = clamp(w / 480, 1, 1.24);
        if (t < p.wide) outside(ctx, t, w, h);
        else inside(ctx, t, w, h);
        const flash = p.storm ? [0.8, 5.6, 5.8, 11.3].some((s) => t > s && t < s + 0.07) : false;
        if (flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; rect(ctx, 0, 0, w, h, '#7ba1d1'); ctx.restore(); }
    },
    exit() {},
};

function outside(ctx, t, w, h) {
    ctx.fillStyle = '#0d0f1e';
    ctx.fillRect(0, 0, w, h);
    const sky = pic('sky');
    if (sky) for (let x = Math.round((w - 960) / 2); x < w; x += 960) ctx.drawImage(sky, x, h - 420 + 40);
    stars(ctx, t, w, h * 0.7, 0.7);
    for (let i = 0; i < 3; i++) put(ctx, 'cloud', mod(i * 380 + t * 5, w + 460) - 460, h * 0.5 + i * 34);
    const x = Math.round(w / 2 - 150);
    // from his eye down to her window, which ends up at the point the camera is moving to
    const y = Math.round(lerp(h * 0.40 - 112, h * 0.47 - 306, film(t / (p.wide * 0.85))));
    glow(ctx, x + 150, y + 112, 170, '#1a6f83', 0.55);
    put(ctx, 'top', x, y);
    for (let yy = y + 460; yy < h; yy += 34) rect(ctx, x + 60, yy, 180, 34, '#232845');
    put(ctx, 'top_glow', x, y);
    const look = Math.round(Math.sin(t * 0.7 + 2) * 14);
    const drop = Math.round(Math.max(0, Math.sin(t * 0.5)) * 12);
    put(ctx, 'iris', x + 100 + look, y + 62 + drop);
    glow(ctx, x + 150 + look, y + 112 + drop, 110, '#2a9aa6', 0.42);
    // one window
    const wx = x + 134;
    const wy = y + 294;
    rect(ctx, wx - 3, wy - 3, 38, 30, '#0d0f1e');
    rect(ctx, wx, wy, 32, 24, '#8d5020');
    rect(ctx, wx + 2, wy + 2, 28, 20, '#e9a936');
    rect(ctx, wx + 4, wy + 3, 17, 12, '#ffcd5c');
    rect(ctx, wx + 10, wy + 9, 7, 7, '#331d20');         // her
    rect(ctx, wx + 7, wy + 16, 13, 6, '#331d20');
    rect(ctx, wx + 23, wy + 15, 5, 7, '#331d20');         // the radio
    rect(ctx, wx + 27, wy + 6, 1, 9, '#331d20');
    glow(ctx, wx + 16, wy + 12, 74, '#ffb24d', 0.7);
    rain(ctx, t, w, h, { n: 120, a: 0.4, slant: 0.35 });
}

function lock(i, t) {
    const done = i < p.locks - (p.opens === null ? 0 : 1);
    if (done) return 1;
    if (i === p.locks - 1 && p.opens !== null) return t > p.opens ? clamp((t - p.opens) * 5) : 0;
    return 0;
}

function inside(ctx, t, w, h) {
    ctx.fillStyle = '#232845';
    ctx.fillRect(0, 0, w, h);
    const x = Math.round(w / 2 - RW / 2);
    const y = Math.round(h * (h > w ? 0.40 : 0.43) - RH / 2);
    const panel = pic('panel');
    if (panel) for (let yy = y - 27 - 96 * 4; yy < h; yy += 96) for (let xx = x - 46 - 96 * 6; xx < w; xx += 96) ctx.drawImage(panel, xx, yy);
    // his cold line runs up the wall beside her warm square
    for (const lx of [x - 66, x + RW + 62]) { rect(ctx, lx, 0, 4, h, '#0d2c42'); rect(ctx, lx + 1, 0, 2, h, '#52c5c4'); for (let yy = 20; yy < h; yy += 70) glow(ctx, lx + 2, yy, 46, '#1a6f83', 0.4); }
    glow(ctx, x + 80, y + 78, 190, '#c27d27', 0.42);

    // frame
    rect(ctx, x - 12, y - 12, RW + 24, RH + 24, '#0d0f1e');
    rect(ctx, x - 10, y - 10, RW + 20, RH + 20, '#343b5e');
    rect(ctx, x - 10, y - 10, RW + 20, 1, '#667195');
    rect(ctx, x - 4, y - 4, RW + 8, RH + 8, '#0d0f1e');
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, RW, RH);
    ctx.clip();
    put(ctx, 'room', x, y);
    const open = doorAt === null ? 0 : film((t - doorAt) / 1.6);
    for (let i = 0; i < 8; i++) {
        const lx = x + 146 + (i % 2) * 22;
        const ly = y + 26 + Math.floor(i / 2) * 17;
        const q = lock(i, t);
        rect(ctx, lx - 2, ly - 2, 4, 4, q > 0.5 ? '#c2d880' : '#e65a4d');
        glow(ctx, lx, ly, 13, q > 0.5 ? '#8cb85c' : '#c23a3f', 0.85);
        if (q > 0 && q < 1) glow(ctx, lx, ly, 40, '#c2d880', 1 - q * 0.5);
    }
    if (open > 0) {
        // the door slides off to the right and the corridor behind it is full of light
        const dw = Math.round(58 * open);
        const c = pic('room');
        rect(ctx, x + 126, y + 8, 62, RH, '#fff7da');
        if (c) ctx.drawImage(c, 126, 8, 62, RH - 8, x + 126 + dw, y + 8, 62, RH - 8);
        glow(ctx, x + 150, y + 70, 120, '#ffe79c', 0.9 * open);
    }
    glow(ctx, x + 60, y + 58, 86, '#c27d27', 0.34 + 0.05 * Math.sin(t * 2.3));
    // June breathes, and leans in to the microphone when she speaks
    if (!p.away) {
        const breathe = Math.round(Math.sin(t * 1.5) * 0.8);
        face(ctx, 'june', x + 20, y + RH - 95 + breathe, t, p.opens !== null && t > p.opens + 0.1 && t < p.opens + 2 ? 'happy' : p.mood);
        const lampX = x + 20 + 55;
        const lampY = y + RH - 95 + 22 + breathe;
        glow(ctx, lampX, lampY, 34, '#ffe79c', 0.8);
        beam(ctx, lampX + 4, lampY, 96, 34, '#ffcd5c', 0.34);
    }
    put(ctx, 'radio', x + 112, y + RH - 68);
    glow(ctx, x + 112 + 46, y + RH - 68 + 36, 30, '#ffb24d', 0.6 + 0.2 * Math.sin(t * 5));
    ctx.restore();

    // glass: two slanting shines, and rain running down it
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, RW, RH);
    ctx.clip();
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = '#d9dfeb';
    for (const [a, b] of [[24, 20], [52, 6], [150, 26]]) { ctx.beginPath(); ctx.moveTo(x + a, y); ctx.lineTo(x + a + b, y); ctx.lineTo(x + a + b - 62, y + RH); ctx.lineTo(x + a - 62, y + RH); ctx.fill(); }
    for (let i = 0; i < 34; i++) {
        const sp = 8 + rnd(i) * 30;
        const yy = mod(rnd(i * 3) * RH * 2 + t * sp, RH + 30) - 15;
        const xx = rnd(i * 7) * RW + Math.sin(yy * 0.12 + i) * 1.6;
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = '#afcbe8';
        ctx.fillRect(Math.round(x + xx), Math.round(y + yy - 6), 1, 6);
        ctx.globalAlpha = 0.8;
        ctx.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 2);
    }
    ctx.restore();
    rect(ctx, x + RW / 2 + 30, y - 4, 4, RH + 8, '#0d0f1e');       // one bar across the window
    rect(ctx, x + RW / 2 + 30, y - 4, 1, RH + 8, '#4a5379');
    rect(ctx, x - 16, y + RH + 8, RW + 32, 7, '#4a5379');
    rect(ctx, x - 16, y + RH + 8, RW + 32, 1, '#8893b3');
    rect(ctx, x - 16, y + RH + 15, RW + 32, 3, '#0d0f1e');
    rain(ctx, t, w, h, { n: 80, a: 0.32, slant: 0.35 });
}

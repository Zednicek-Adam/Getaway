// The car from the side, rolling through a region at night: somebody is on the phone. It drives high in the picture, so
// that there is room for words under it.
//   region   'old'..'downtown'
//   lit      the windows and street lamps have power (default true; dark = a lamp here and there, on somebody's battery)
//   car      'car' | 'rook'      parked  true = standing still    folder  true = something under Rook's wiper
//   lights   headlights (default true)
import { KEY, beam, clamp, face, flickOff, glow, load, mod, motes, pic, put, rain, rect, rnd, snow, stars, tile, tileLights } from '../kit.js';

const ROAD = { old: 'old', frost: 'snow', beach: 'sand', desert: 'sand' };
const WET = new Set(['old', 'docks', 'neon', 'downtown']);
const names = (r) => ['sky', `far_${r}`, `farl_${r}`, `mid_${r}`, `midl_${r}`, `near_${r}`, `road_${ROAD[r] ?? 'city'}`, 'pole', 'car_dark', 'car_lit', 'rook_dark', 'rook_lit', 'folder', 'wheels'];
const GAP = 300;    // between two lamp posts
let p = {};
let rolls = 0;     // when it pulled away, for a car that was parked

export default {
    names: (q) => names(q.region ?? 'old'),
    async enter(params = {}) {
        p = { region: 'old', lit: true, lights: true, car: 'car', speed: 1, ...params };
        rolls = 0;
        await load(names(p.region));
    },
    set(q, t = 0) { if (p.parked && q.parked === false) rolls = t; p = { ...p, ...q }; },
    cam: (t) => ({ zoom: 1 + 0.045 * clamp(t / 12), x: 0.5, y: 0.5 }),
    draw(ctx, t, w, h) {
        const r = p.region;
        const key = KEY[r];
        const s = t - rolls;
        const dist = (p.parked ? 0 : rolls ? (s < 2.4 ? s * s / 4.8 : s - 1.2) : t) * p.speed;
        const y0 = Math.round(h * (h > w ? 0.54 : 0.50));       // where the houses stand
        const gy = y0 + 50;                                      // where the wheels stand
        const cx = Math.round(w * 0.5 - (p.parked ? 66 : rolls ? 66 + 18 * clamp(s / 2) : 84) + Math.sin(t * 0.33) * 10);
        ctx.fillStyle = '#0d0f1e';
        ctx.fillRect(0, 0, w, h);
        const sky = pic('sky');
        if (sky) for (let x = 0; x < w; x += 960) ctx.drawImage(sky, x, y0 - 420);
        if (!['old', 'neon', 'docks', 'downtown'].includes(r)) stars(ctx, t, w, y0 - 90, 0.9);
        if (r === 'frost') aurora(ctx, t, w, y0 - 150);
        const on = p.lit ? 1 : 0;
        for (let i = 0; i < 3; i++) glow(ctx, mod(i * 310 - dist * 14, w + 300) - 150, y0 - 30, 150, key, (0.16 + 0.34 * on), 0.7);
        const far = pic(`far_${r}`);
        tile(ctx, `far_${r}`, dist * 16, y0 - (far?.height ?? 0), w);
        tileLights(ctx, `farl_${r}`, `far_${r}`, dist * 16, y0 - (far?.height ?? 0), w, (g) => (on ? 0.85 : g === 1 ? 0.10 : 0));
        ctx.globalAlpha = 0.25;
        rect(ctx, 0, y0 - 40, w, 40, '#232845');                // haze between the two rows
        ctx.globalAlpha = 1;
        const mid = pic(`mid_${r}`);
        const my = y0 - (mid?.height ?? 0) + 2;
        tile(ctx, `mid_${r}`, dist * 62, my, w);
        tileLights(ctx, `midl_${r}`, `mid_${r}`, dist * 62, my, w, (g) => (on ? 0.95 : g === 2 ? 0.07 : 0));
        if (on) for (let i = 0; i < 4; i++) glow(ctx, mod(i * 260 + 80 - dist * 62, w + 300) - 150, y0 - 16, 80, key, 0.22, 0.7);
        const road = `road_${ROAD[r] ?? 'city'}`;
        tile(ctx, road, dist * 168, y0, w);
        rect(ctx, 0, y0 + 120, w, h, '#0d0f1e');

        // street lamps: the light slides over the car as they go by
        const lamps = [];
        for (let i = -1; i < w / GAP + 2; i++) {
            const n = Math.floor(dist * 168 / GAP) + i;
            const x = i * GAP - mod(dist * 168, GAP) + (p.parked ? 40 : 0);
            const alive = on ? 1 : mod(n, 3) === 0 ? 0.6 + 0.4 * (Math.sin(t * 31) + Math.sin(t * 17) > -0.6 ? 1 : 0) : 0;
            lamps.push([x, alive]);
            put(ctx, 'pole', x, y0 + 14 - 146);
            if (alive) {
                rect(ctx, x + 27, y0 - 121, 9, 2, '#fff7da');
                glow(ctx, x + 31, y0 - 120, 40, key, 0.9 * alive);
                glow(ctx, x + 24, y0 + 40, 118, key, 0.62 * alive, 0.26);
            }
        }
        const bump = p.parked ? 0 : (rnd(Math.floor(t * 7)) > 0.72 ? 1 : 0);
        car(ctx, t, cx, gy - 47 - bump, lamps, key, dist, gy);
        if (WET.has(r)) mirror(ctx, t, cx - 10, gy, w);

        if (r === 'docks') fog(ctx, t, w, y0);
        tile(ctx, `near_${r}`, dist * 330 + 500, h - 104, w);
        if (r === 'old') rain(ctx, t, w, h, { n: 50, a: 0.35, color: '#8893b3' });
        else if (r === 'neon' || r === 'downtown') rain(ctx, t, w, h, { n: 130, a: 0.45, slant: 0.5, color: r === 'neon' ? '#b79ad3' : '#7ba1d1' });
        else if (r === 'frost') snow(ctx, t, w, h, { wind: p.parked ? -10 : -130, speed: 40 });
        else if (r === 'foundry') motes(ctx, t, w, h, { n: 46, colors: ['#e65a4d', '#f98a6c', '#ffcd5c'], rise: 26, drift: -40 });
        else if (r === 'garden') motes(ctx, t, w, h, { n: 34, colors: ['#c2d880', '#8cb85c', '#dccbec'], rise: 5, drift: -22, blink: 1.3 });
        else if (r === 'desert') snow(ctx, t, w, h, { n: 60, color: '#a18463', a: 0.5, speed: 5, wind: -210 });
        else if (r === 'beach') motes(ctx, t, w, h, { n: 14, colors: ['#ffc3a8'], rise: 3, drift: -20, blink: 1 });
    },
    exit() {},
};

function car(ctx, t, x, y, lamps, key, dist, gy) {
    const dark = `${p.car}_dark`;
    const lit = pic(`${p.car}_lit`);
    rect(ctx, x + 6, gy - 3, 120, 4, '#0d0f1e');
    put(ctx, dark, x, y);
    if (lit) {
        for (let c = 0; c < 132; c += 3) {
            let a = 0.10;
            for (const [lx, alive] of lamps) a = Math.max(a, alive * clamp(1.15 - Math.abs(lx + 30 - (x + c)) / 82));
            // five even steps, or the edge of the light would look sprayed on
            ctx.globalAlpha = Math.round(clamp(a) * 5) / 5;
            if (ctx.globalAlpha > 0) ctx.drawImage(lit, c, 0, 3, lit.height, x + c, y, 3, lit.height);
        }
        ctx.globalAlpha = 1;
    }
    const wh = pic('wheels');
    if (wh) for (const dx of [17.5, 92]) ctx.drawImage(wh, (Math.floor(dist * 38) % 4) * 22, 0, 22, 22, Math.round(x + dx), gy - 21, 22, 22);
    if (p.folder) put(ctx, 'folder', x + 76, y + 5);
    if (p.car === 'rook' && p.siren) {
        const blue = Math.sin(t * 9) > 0;
        rect(ctx, x + (blue ? 49 : 58), y + 1, 8, 4, blue ? '#7ba1d1' : '#f98a6c');
        glow(ctx, x + 57, y + 2, 90, blue ? '#547ab4' : '#c23a3f', 0.55);
    }
    if (p.lights) {
        beam(ctx, x + 124, y + 29, 190, 26, '#ffe79c', 0.62);
        glow(ctx, x + 124, y + 28, 16, '#fff7da', 0.95);
        glow(ctx, x + 6, y + 28, 22, '#e65a4d', 0.85);
    }
}

// The wet road gives the picture back, torn into lines
function mirror(ctx, t, x, gy, w) {
    ctx.save();
    for (let i = 0; i < 34; i++) {
        ctx.globalAlpha = 0.34 * (1 - i / 34);
        const sx = Math.max(0, Math.round(x - 40));
        const ww = Math.min(w - sx, 330);
        const dx = Math.round(Math.sin(i * 0.9 + t * 9) * (0.4 + i * 0.05));
        ctx.drawImage(ctx.canvas, sx, gy - 4 - Math.floor(i * 1.5), ww, 1, sx + dx, gy + 1 + i, ww, 1);
    }
    ctx.restore();
}

function aurora(ctx, t, w, y) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let x = 0; x < w; x += 4) {
        const a = 0.5 + 0.5 * Math.sin(x * 0.012 + t * 0.35) * Math.sin(x * 0.031 - t * 0.2);
        const top = y - 30 + Math.sin(x * 0.014 + t * 0.25) * 22 + Math.sin(x * 0.04 + t * 0.6) * 5;
        for (let k = 0; k < 3; k++) {
            ctx.globalAlpha = Math.round(a * 4) / 4 * (0.20 - k * 0.05);
            ctx.fillStyle = k ? '#2a9aa6' : '#52c5c4';
            ctx.fillRect(x, Math.round(top - k * 18), 4, 34 + k * 8);
        }
    }
    ctx.restore();
}

function fog(ctx, t, w, y) {
    ctx.save();
    for (let k = 0; k < 4; k++) {
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#33836f';
        for (let x = 0; x < w; x += 8) {
            const n = Math.sin(x * 0.017 + t * (0.3 + k * 0.13) + k * 2) + Math.sin(x * 0.041 - t * 0.2 + k);
            const hh = Math.round((n + 2) * 5) * 2;
            ctx.fillRect(x, y - 16 + k * 14 - hh / 2, 8, hh);
        }
    }
    ctx.restore();
}

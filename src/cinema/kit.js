// What the illustrated scenes are drawn with: pictures, light and a few small sums.
// Everything is a pure function of time, so a scene can be drawn at any moment, in any order.
import { REGIONS } from '../content/regions.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const x = clamp(k); return x * x * (3 - 2 * x); };
export const film = (k) => { const x = clamp(k); return x * x * x * (x * (x * 6 - 15) + 10); };
export const mod = (a, n) => ((a % n) + n) % n;
// The same number for the same n, 0..1
export const rnd = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const css = (c) => (typeof c === 'string' ? c : `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`);
export const KEY = Object.fromEntries(REGIONS.map((r) => [r.id, r.key]));
export const ORDER = REGIONS.map((r) => r.id);

let base = '/';
let index = null;
const pictures = new Map();

export function setBase(url) {
    const next = url.endsWith('/') ? url : `${url}/`;
    if (next !== base) { base = next; index = null; pictures.clear(); }
}

function picture(name) {
    if (!pictures.has(name)) {
        pictures.set(name, new Promise((done) => {
            const im = new Image();
            im.onload = () => { pictures.get(name).im = im; done(im); };
            im.onerror = () => done(null);
            im.src = `${base}art/scenes/${name}.png`;
        }));
    }
    return pictures.get(name);
}

// Missing files are left out of the picture; a scene never fails for want of one
export async function load(names) {
    if (!index) {
        try { index = await (await fetch(`${base}art/scenes/index.json`)).json(); } catch { index = {}; }
    }
    await Promise.all(names.map(picture));
}

export const pic = (name) => pictures.get(name)?.im ?? null;
export const info = (name) => index?.[name] ?? { x: 0, y: 0, w: 1, h: 1 };

export function put(ctx, name, x, y) {
    const im = pic(name);
    if (im) ctx.drawImage(im, Math.round(x), Math.round(y));
}

// Repeats a picture sideways; ox is how far it has scrolled
export function tile(ctx, name, ox, y, w) {
    const im = pic(name);
    if (!im) return;
    for (let x = -Math.round(mod(ox, im.width)); x < w; x += im.width) ctx.drawImage(im, x, Math.round(y));
}

// A strip of lights in three groups, repeated like the strip it belongs to. on(group) -> 0..1
export function tileLights(ctx, name, strip, ox, y, w, on) {
    const im = pic(name);
    const full = pic(strip);
    if (!im || !full) return;
    const m = info(name);
    const start = -Math.round(mod(ox, full.width));
    for (let g = 0; g < 3; g++) {
        const a = on(g);
        if (a <= 0.01) continue;
        ctx.globalAlpha = clamp(a);
        for (let x = start; x < w; x += full.width) ctx.drawImage(im, 0, g * m.h, m.w, m.h, x + m.x, Math.round(y) + m.y, m.w, m.h);
    }
    ctx.globalAlpha = 1;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const sprites = new Map();

function sprite(key, w, h, rgb, value, steps) {
    if (sprites.has(key)) return sprites.get(key);
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    const im = c.createImageData(w, h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            // a few flat steps with a thin dithered seam: painted light, not a gradient
            const v = value(x + 0.5, y + 0.5) * steps;
            const f = clamp((v % 1 - 0.5) * 2 + 0.5);
            const q = (Math.floor(v) + (f > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)) / steps;
            const i = (y * w + x) * 4;
            im.data[i] = rgb[0] * 255;
            im.data[i + 1] = rgb[1] * 255;
            im.data[i + 2] = rgb[2] * 255;
            im.data[i + 3] = clamp(q) * 255;
        }
    }
    c.putImageData(im, 0, 0);
    sprites.set(key, cv);
    return cv;
}

const toRgb = (c) => (typeof c === 'string' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) : c);

// A pool of light. squash < 1 makes it lie flat
export function glow(ctx, x, y, r, color, a = 1, squash = 1) {
    if (a <= 0.01 || r < 2) return;
    const R = Math.max(4, Math.round(r / 4) * 4);
    const rgb = toRgb(color);
    const s = sprite(`g${R}|${rgb.map((v) => v.toFixed(2))}|${squash}`, R * 2, Math.max(2, Math.round(R * 2 * squash)), rgb,
        (px, py) => { const d = Math.hypot(px / R - 1, py / (R * squash) - 1); return d >= 1 ? 0 : (1 - d) ** 1.7; }, 7);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(a);
    ctx.drawImage(s, Math.round(x - R), Math.round(y - R * squash));
    ctx.restore();
}

// Headlights to the right of x, y
export function beam(ctx, x, y, len, wide, color, a = 1) {
    if (a <= 0.01) return;
    const rgb = toRgb(color);
    const s = sprite(`b${len}|${wide}|${rgb}`, len, wide * 2, rgb, (px, py) => {
        const u = px / len;
        const half = 0.12 + u * 0.88;
        const v = Math.abs(py / wide - 1) / half;
        return v >= 1 ? 0 : (1 - u) ** 1.3 * (1 - v * v) ** 0.7;
    }, 6);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(a);
    ctx.drawImage(s, Math.round(x), Math.round(y - wide));
    ctx.restore();
}

export function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = css(color);
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Lights never just come on: they stutter first. s = seconds since the switch, seed shifts the rhythm
export function flickOn(s, seed = 0) {
    const q = s - rnd(seed) * 0.35;
    if (q < 0) return 0;
    if (q < 0.06) return 0.8;
    if (q < 0.17) return 0.05;
    if (q < 0.24) return 0.6;
    if (q < 0.34) return 0.15;
    return clamp(0.7 + (q - 0.34) * 1.2);
}
export function flickOff(s, seed = 0) {
    const q = s - rnd(seed) * 0.35;
    if (q < 0) return 1;
    if (q < 0.05) return 0.2;
    if (q < 0.14) return 0.85;
    if (q < 0.2) return 0;
    if (q < 0.27) return 0.45;
    return 0;
}

export function rain(ctx, t, w, h, { n = 90, color = '#7ba1d1', a = 0.5, slant = 0.25, speed = 420, len = 9, seed = 0 } = {}) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = color;
    const count = Math.round(n * (w * h) / (640 * 360));
    for (let i = 0; i < count; i++) {
        const v = speed * (0.7 + rnd(i + seed) * 0.6);
        const y = mod(rnd(i * 3 + seed) * h + t * v, h + 40) - 20;
        const x = mod(rnd(i * 7 + seed) * (w + 80) - y * slant, w + 80) - 40;
        const l = Math.round(len * (0.6 + rnd(i * 5) * 0.8));
        for (let k = 0; k < l; k += 3) ctx.fillRect(Math.round(x - k * slant), Math.round(y + k), 1, 3);
    }
    ctx.restore();
}

export function snow(ctx, t, w, h, { n = 110, color = '#ddecf5', a = 0.9, speed = 26, wind = -12, seed = 0, size = 1 } = {}) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = color;
    const count = Math.round(n * (w * h) / (640 * 360));
    for (let i = 0; i < count; i++) {
        const near = rnd(i * 11 + seed);
        const y = mod(rnd(i * 3 + seed) * h + t * speed * (0.6 + near), h + 8) - 4;
        const x = mod(rnd(i * 7 + seed) * w + t * wind * (0.6 + near) + Math.sin(t * 0.9 + i) * 5, w + 8) - 4;
        const s = near > 0.8 ? size + 1 : size;
        ctx.fillRect(Math.round(x), Math.round(y), s, s);
    }
    ctx.restore();
}

// Sparks and fireflies: things that rise and wander and shine
export function motes(ctx, t, w, h, { n = 40, colors = ['#e65a4d'], a = 1, rise = 24, drift = 10, seed = 0, blink = 2 } = {}) {
    const count = Math.round(n * (w * h) / (640 * 360));
    ctx.save();
    for (let i = 0; i < count; i++) {
        const y = mod(rnd(i * 3 + seed) * h - t * rise * (0.5 + rnd(i * 5)), h);
        const x = mod(rnd(i * 7 + seed) * w + Math.sin(t * 0.7 + i * 2) * 14 + t * drift, w);
        ctx.globalAlpha = a * clamp(0.5 + 0.7 * Math.sin(t * blink + i * 1.7));
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(Math.round(x), Math.round(y), 1 + (i % 5 === 0), 1 + (i % 5 === 0));
    }
    ctx.restore();
}

export function stars(ctx, t, w, h, a = 1) {
    ctx.save();
    const n = Math.round(130 * w * h / (640 * 250));
    for (let i = 0; i < n; i++) {
        const y = rnd(i * 3.3) ** 1.5 * h;
        const tw = 0.55 + 0.45 * Math.sin(t * (0.6 + rnd(i) * 2) + i * 2.4);
        ctx.globalAlpha = clamp(a * tw * (1 - y / h * 0.7));
        ctx.fillStyle = i % 7 ? '#8893b3' : '#f7f8fb';
        const x = Math.round(rnd(i * 7.7) * w);
        ctx.fillRect(x, Math.round(y), 1, 1);
        if (i % 29 === 0) { ctx.globalAlpha *= 0.5; ctx.fillRect(x - 1, Math.round(y), 3, 1); ctx.fillRect(x, Math.round(y) - 1, 1, 3); }
    }
    ctx.restore();
}

// Who is speaking right now, set by the director so that faces inside a picture can move their lips
export const voice = { who: null, mood: 'calm', until: 0, now: 0 };
export function mouth(who, t) {
    const on = voice.who === who && voice.now < voice.until;
    return on && Math.sin(t * 21) + Math.sin(t * 13.7) * 0.6 > 0 ? 1 : 0;
}
const MOOD = { calm: 0, happy: 1, worried: 2, angry: 3 };
export function face(ctx, who, x, y, t, mood) {
    const im = pic(`${who}_cut`);
    if (!im) return;
    const m = MOOD[voice.who === who && voice.mood ? voice.mood : mood ?? 'calm'] ?? 0;
    ctx.drawImage(im, m * 96, mouth(who, t) * 96, 96, 96, Math.round(x), Math.round(y), 96, 96);
}

export function buffer(cv, w, h) {
    const c = cv ?? document.createElement('canvas');
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    return [c, ctx];
}

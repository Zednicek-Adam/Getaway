// Painting whole worlds pixel by pixel. A Sheet is a big picture in memory: one 32-bit number per pixel, 0xAABBGGRR, the way WebGL wants it.
import { hash2 } from '../core/rng.js';

export const rgb = (hex) => { const n = typeof hex === 'number' ? hex : parseInt(hex.slice(1), 16); return ((n & 255) << 16 | (n & 0xff00) | n >> 16 & 255 | 0xff000000) >>> 0; };
export const pal = (...hexes) => hexes.map(rgb);
// Same colour, lighter or darker
export const shade = (c, k) => {
    const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
    return (f(c & 255) | f(c >> 8 & 255) << 8 | f(c >> 16 & 255) << 16 | (c & 0xff000000)) >>> 0;
};
export const mix = (a, b, t) => {
    const f = (s) => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * t);
    return (f(0) | f(8) << 8 | f(16) << 16 | 0xff000000) >>> 0;
};
export const withA = (c, a) => ((c & 0xffffff) | a << 24) >>> 0;

// Smooth noise 0..1, about `size` pixels from one hill to the next
export function noise(x, y, size, seed = 0) {
    const fx = x / size, fy = y / size, x0 = Math.floor(fx), y0 = Math.floor(fy);
    let u = fx - x0, v = fy - y0;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = hash2(x0, y0, seed), b = hash2(x0 + 1, y0, seed), c = hash2(x0, y0 + 1, seed), d = hash2(x0 + 1, y0 + 1, seed);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

export function createSheet(w, h, fill = 0) {
    const d = new Uint32Array(w * h);
    if (fill) d.fill(fill);
    const s = {
        w, h, d,
        set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = c; },
        get: (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? d[(y | 0) * w + (x | 0)] : 0),
        rect(x, y, rw, rh, c) {
            const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(w, Math.round(x + rw)), y1 = Math.min(h, Math.round(y + rh));
            for (let j = y0; j < y1; j++) d.fill(c, j * w + x0, j * w + Math.max(x0, x1));
        },
        frame(x, y, rw, rh, c, t = 1) { s.rect(x, y, rw, t, c); s.rect(x, y + rh - t, rw, t, c); s.rect(x, y, t, rh, c); s.rect(x + rw - t, y, t, rh, c); },
        // fn(x, y) says the colour, or 0 for leave it
        fill(x, y, rw, rh, fn) {
            const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(w, Math.round(x + rw)), y1 = Math.min(h, Math.round(y + rh));
            for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const c = fn(i, j); if (c) d[j * w + i] = c; }
        },
        disc(cx, cy, r, c) {
            const r2 = r * r;
            for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) {
                const dx = i + 0.5 - cx, dy = j + 0.5 - cy;
                if (dx * dx + dy * dy <= r2) s.set(i, j, typeof c === 'function' ? c(i, j, dx, dy) : c);
            }
        },
        line(x0, y0, x1, y1, c, t = 1) {
            const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4));
            for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (t === 1) s.set(Math.floor(x), Math.floor(y), c); else s.rect(x - t / 2, y - t / 2, t, t, c); }
        },
        // Darken what is there
        dim(x, y, k) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = shade(d[y * w + x], k); },
        dimRect(x, y, rw, rh, k) { for (let j = Math.round(y); j < Math.round(y + rh); j++) for (let i = Math.round(x); i < Math.round(x + rw); i++) s.dim(i, j, k); },
        blit(o, x, y, { flip = false } = {}) {
            for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const c = o.d[j * o.w + (flip ? o.w - 1 - i : i)]; if (c >>> 24) s.set(x + i, y + j, c); }
        },
        bytes: () => new Uint8Array(d.buffer),
    };
    return s;
}

// ---------------------------------------------------------------- small pictures from shapes
// A picture is a list of shapes in its own coordinates, the last one on top. Every pixel takes the colour that covers
// most of it, so nothing is ever blended and edges stay hard at any angle.
//   {k: 'rect', x, y, w, h, r?, c}   {k: 'oval', x, y, rx, ry, c}   {k: 'poly', p: [[x, y], ...], c}   {k: 'line', a: [x, y], b: [x, y], t, c}
//   c: a colour from rgb(), or fn(x, y) -> colour
export const R = (x, y, w, h, c, r = 0) => ({ k: 'rect', x, y, w, h, r, c });
export const O = (x, y, rx, ry, c) => ({ k: 'oval', x, y, rx, ry, c });
export const P = (p, c) => ({ k: 'poly', p, c });
export const L = (a, b, t, c) => ({ k: 'line', a, b, t, c });
function hits(s, x, y) {
    if (s.k === 'rect') {
        const dx = Math.max(s.x + s.r - x, 0, x - (s.x + s.w - s.r)), dy = Math.max(s.y + s.r - y, 0, y - (s.y + s.h - s.r));
        return s.r ? dx * dx + dy * dy <= s.r * s.r : dx <= 0 && dy <= 0;
    }
    if (s.k === 'oval') { const dx = (x - s.x) / s.rx, dy = (y - s.y) / s.ry; return dx * dx + dy * dy <= 1; }
    if (s.k === 'line') {
        const [ax, ay] = s.a, [bx, by] = s.b, vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l));
        const dx = x - ax - vx * t, dy = y - ay - vy * t, r = Array.isArray(s.t) ? s.t[0] + (s.t[1] - s.t[0]) * t : s.t;
        return dx * dx + dy * dy <= r * r / 4;
    }
    let inside = false;
    for (let i = 0, j = s.p.length - 1; i < s.p.length; j = i++) {
        const [xi, yi] = s.p[i], [xj, yj] = s.p[j];
        if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}
export function draw(shapes, { size, a = 0, ss = 3, w = size, h = size, ox = w / 2, oy = h / 2 }) {
    const out = createSheet(w, h), cos = Math.cos(a), sin = Math.sin(a), n = ss * ss, votes = new Map(), list = shapes.filter(Boolean).reverse();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        votes.clear();
        let some = 0;
        for (let k = 0; k < n; k++) {
            const px = i + (k % ss + 0.5) / ss - ox, py = j + ((k / ss | 0) + 0.5) / ss - oy;
            const x = px * cos + py * sin, y = -px * sin + py * cos;
            for (const s of list) if (hits(s, x, y)) { const c = typeof s.c === 'function' ? s.c(x, y) : s.c; if (c) { votes.set(c, (votes.get(c) ?? 0) + (s.pull ?? 1)); some++; } break; }
        }
        if (some * 2 < n) continue;
        let best = 0, most = 0;
        for (const [c, v] of votes) if (v > most) { most = v; best = c; }
        out.d[j * w + i] = best;
    }
    return out;
}

// ---------------------------------------------------------------- many small pictures on one sheet
export function createAtlas(size = 1024) {
    const sheet = createSheet(size, size), frames = new Map();
    let x = 1, y = 1, row = 0;
    return {
        sheet, frames,
        // ox, oy: the point of the picture that goes where the thing stands
        add(name, pic, { ox = pic.w / 2, oy = pic.h / 2, ...more } = {}) {
            if (x + pic.w + 1 > size) { x = 1; y += row + 1; row = 0; }
            if (y + pic.h + 1 > size) throw new Error(`the atlas is full at ${name}`);
            sheet.blit(pic, x, y);
            const f = { x, y, w: pic.w, h: pic.h, ox, oy, ...more };
            frames.set(name, f);
            x += pic.w + 1; row = Math.max(row, pic.h);
            return f;
        },
        get: (name) => frames.get(name),
        used: () => y + row,
    };
}

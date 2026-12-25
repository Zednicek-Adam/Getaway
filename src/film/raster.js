// Draws a film picture pixel by pixel: flat shapes with hard edges, seen through a camera, then light laid over them in steps.
import { rgb, shade, withA } from '../gfx/px.js';

export { rgb, shade };
export const own = (hex) => withA(rgb(hex), 253);           // gives its own light: windows, bulbs, screens
const NOISE = new Float32Array(4096);
{ let s = 1234567; for (let i = 0; i < 4096; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 374761393 | 0; NOISE[i] = ((s >>> 8) & 0xffff) / 65536; } }
export const grain = (x, y) => NOISE[((y * 67 + (y >> 3) * 13) * 31 + x * 29 + (x >> 4) * 7) & 4095];

export function createRaster() {
    let W = 1, H = 1, d = new Uint32Array(1), image = null, field = null, key = '';
    const cam = { x: 0, y: -90, k: 1 };
    const g = {
        cam,
        get w() { return W; }, get h() { return H; }, get d() { return d; },
        resize(w, h) { W = w; H = h; image = new ImageData(W, H); d = new Uint32Array(image.data.buffer); field = new Float32Array(W * H * 3); key = ''; },
        sx: (x) => (x - cam.x) * cam.k + W / 2, sy: (y) => (y - cam.y) * cam.k + H / 2,
        clear(c) { d.fill(c); },
        rect(x, y, w, h, c) {
            const x0 = Math.max(0, Math.round(g.sx(x))), y0 = Math.max(0, Math.round(g.sy(y))), x1 = Math.min(W, Math.max(Math.round(g.sx(x)) + 1, Math.round(g.sx(x + w)))), y1 = Math.min(H, Math.max(Math.round(g.sy(y)) + 1, Math.round(g.sy(y + h))));
            for (let j = y0; j < y1; j++) if (x1 > x0) d.fill(c, j * W + x0, j * W + x1);
        },
        // fn(x, y in world, screen x, screen y) -> colour or 0
        fill(x, y, w, h, fn) {
            const x0 = Math.max(0, Math.round(g.sx(x))), y0 = Math.max(0, Math.round(g.sy(y))), x1 = Math.min(W, Math.round(g.sx(x + w))), y1 = Math.min(H, Math.round(g.sy(y + h)));
            for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const c = fn((i + 0.5 - W / 2) / cam.k + cam.x, (j + 0.5 - H / 2) / cam.k + cam.y, i, j); if (c) d[j * W + i] = c; }
        },
        poly(p, c) {
            const n = p.length, X = [], Y = [];
            let lo = 1e9, hi = -1e9;
            for (const [x, y] of p) { X.push(g.sx(x)); const v = g.sy(y); Y.push(v); if (v < lo) lo = v; if (v > hi) hi = v; }
            for (let j = Math.max(0, Math.floor(lo)); j < Math.min(H, Math.ceil(hi)); j++) {
                const yy = j + 0.5, cross = [];
                for (let i = 0, q = n - 1; i < n; q = i++) if (Y[i] > yy !== Y[q] > yy) cross.push(X[i] + (yy - Y[i]) * (X[q] - X[i]) / (Y[q] - Y[i]));
                cross.sort((a, b) => a - b);
                for (let i = 0; i + 1 < cross.length; i += 2) { const a = Math.max(0, Math.round(cross[i])), b = Math.min(W, Math.round(cross[i + 1])); if (b > a) d.fill(c, j * W + a, j * W + b); }
            }
        },
        oval(x, y, rx, ry, c) {
            const cx = g.sx(x), cy = g.sy(y), a = Math.max(0.6, rx * cam.k), b = Math.max(0.6, ry * cam.k);
            for (let j = Math.max(0, Math.floor(cy - b)); j <= Math.min(H - 1, cy + b); j++) { const q = 1 - ((j + 0.5 - cy) / b) ** 2; if (q <= 0) continue; const s = Math.sqrt(q) * a, x0 = Math.max(0, Math.round(cx - s)), x1 = Math.min(W, Math.round(cx + s)); if (x1 > x0) d.fill(c, j * W + x0, j * W + x1); }
        },
        // A limb: round at both ends, r0 thick at the start and r1 at the end
        limb(ax, ay, bx, by, r0, r1, c) {
            const x0 = g.sx(ax), y0 = g.sy(ay), x1 = g.sx(bx), y1 = g.sy(by), a = Math.max(0.5, r0 * cam.k), b = Math.max(0.5, r1 * cam.k), m = Math.max(a, b), vx = x1 - x0, vy = y1 - y0, l = vx * vx + vy * vy || 1;
            for (let j = Math.max(0, Math.floor(Math.min(y0, y1) - m)); j <= Math.min(H - 1, Math.max(y0, y1) + m); j++) for (let i = Math.max(0, Math.floor(Math.min(x0, x1) - m)); i <= Math.min(W - 1, Math.max(x0, x1) + m); i++) {
                const px = i + 0.5 - x0, py = j + 0.5 - y0, t = Math.max(0, Math.min(1, (px * vx + py * vy) / l)), dx = px - vx * t, dy = py - vy * t, r = a + (b - a) * t;
                if (dx * dx + dy * dy <= r * r) d[j * W + i] = c;
            }
        },
        line(ax, ay, bx, by, c) { const x0 = g.sx(ax), y0 = g.sy(ay), x1 = g.sx(bx), y1 = g.sy(by), n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let i = 0; i <= n; i++) { const x = Math.floor(x0 + (x1 - x0) * i / n), y = Math.floor(y0 + (y1 - y0) * i / n); if (x >= 0 && y >= 0 && x < W && y < H) d[y * W + x] = c; } },

        // ---- light. l: {x, y, r, c: [r, g, b], k, a?, cone?, sy?: squash}. ambient: [r, g, b]
        light(ambient, lights) {
            const now = `${W},${H},${cam.x.toFixed(2)},${cam.y.toFixed(2)},${cam.k.toFixed(3)}|${ambient.join()}|${lights.map((l) => `${l.x.toFixed(1)},${l.y.toFixed(1)},${l.r},${l.k.toFixed(2)},${l.c.join()},${l.a ?? ''}`).join('|')}`;
            if (now !== key) {
                key = now;
                field.fill(0);
                for (const l of lights) {
                    if (l.k <= 0.01) continue;
                    const cx = g.sx(l.x), cy = g.sy(l.y), r = l.r * cam.k, q = l.sy ?? 1, r2 = r * r;
                    for (let j = Math.max(0, Math.floor(cy - r * q)); j <= Math.min(H - 1, cy + r * q); j++) for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(W - 1, cx + r); i++) {
                        const dx = i + 0.5 - cx, dy = (j + 0.5 - cy) / q, e = dx * dx + dy * dy;
                        if (e > r2) continue;
                        let k = 1 - Math.sqrt(e) / r;
                        k = Math.min(1, k * k * 0.6 + k * 0.7) * l.k;
                        if (l.cone) { let a = Math.atan2(dy, dx) - l.a; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a > l.cone) continue; k *= Math.min(1, (l.cone - a) / (l.cone * 0.35)); }
                        const o = (j * W + i) * 3;
                        field[o] += l.c[0] * k; field[o + 1] += l.c[1] * k; field[o + 2] += l.c[2] * k;
                    }
                }
                // In steps, like everywhere else in the game
                for (let j = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, o += 3) {
                    const m = Math.max(field[o], field[o + 1], field[o + 2]);
                    if (m <= 0.02) { field[o] = ambient[0]; field[o + 1] = ambient[1]; field[o + 2] = ambient[2]; continue; }
                    const e = m + (grain(i, j) - 0.5) * 0.045, b = e < 0.08 ? 0 : e < 0.2 ? 0.15 : e < 0.38 ? 0.34 : e < 0.62 ? 0.58 : e < 0.95 ? 0.86 : 1.12, f = b / m;
                    field[o] = ambient[0] + field[o] * f; field[o + 1] = ambient[1] + field[o + 1] * f; field[o + 2] = ambient[2] + field[o + 2] * f;
                }
            }
            for (let i = 0, o = 0, n = W * H; i < n; i++, o += 3) {
                const c = d[i];
                if (c >>> 24 === 253) { d[i] = c | 0xff000000; continue; }
                const r = (c & 255) * field[o], gg = (c >> 8 & 255) * field[o + 1], b = (c >> 16 & 255) * field[o + 2];
                d[i] = (r > 255 ? 255 : r) | (gg > 255 ? 255 : gg) << 8 | (b > 255 ? 255 : b) << 16 | 0xff000000;
            }
        },
        // After the light: air you can see. c: [r, g, b] 0..1 is added
        glow(p, c) {
            const n = p.length, X = p.map(([x]) => g.sx(x)), Y = p.map(([, y]) => g.sy(y)), lo = Math.min(...Y), hi = Math.max(...Y), R = c[0] * 255, G = c[1] * 255, B = c[2] * 255;
            for (let j = Math.max(0, Math.floor(lo)); j < Math.min(H, Math.ceil(hi)); j++) {
                const yy = j + 0.5, cross = [];
                for (let i = 0, q = n - 1; i < n; q = i++) if (Y[i] > yy !== Y[q] > yy) cross.push(X[i] + (yy - Y[i]) * (X[q] - X[i]) / (Y[q] - Y[i]));
                cross.sort((a, b) => a - b);
                for (let i = 0; i + 1 < cross.length; i += 2) for (let x = Math.max(0, Math.round(cross[i])); x < Math.min(W, Math.round(cross[i + 1])); x++) g.mixIn(x, j, R, G, B);
            }
        },
        mixIn(x, y, r, gg, b) { const i = y * W + x, c = d[i]; d[i] = Math.min(255, (c & 255) + r) | Math.min(255, (c >> 8 & 255) + gg) << 8 | Math.min(255, (c >> 16 & 255) + b) << 16 | 0xff000000; },
        rain(t, k, slant = 0.18, c = [0.16, 0.18, 0.22]) {
            const n = Math.round(W * k * 0.5);
            for (let i = 0; i < n; i++) {
                const s = grain(i, 7), v = 330 + s * 220, y = ((t * v + grain(i, 3) * 4000) % (H + 40)) - 30, x = ((grain(i, 11) * 7919 + y * slant + Math.floor((t * v + grain(i, 3) * 4000) / (H + 40)) * 97) % W + W) % W, l = 7 + s * 8;
                for (let j = 0; j < l; j++) { const px = Math.floor(x + j * slant), py = Math.floor(y + j); if (px >= 0 && py >= 0 && px < W && py < H) g.mixIn(px, py, c[0] * 255 * (0.5 + s), c[1] * 255 * (0.5 + s), c[2] * 255 * (0.5 + s)); }
            }
        },
        snow(t, k) { for (let i = 0; i < W * k * 0.4; i++) { const s = grain(i, 5), y = (t * (16 + s * 22) + grain(i, 9) * 900) % H, x = (grain(i, 2) * 5000 + Math.sin(t * 0.7 + i) * 8 + t * 6) % W; g.mixIn(Math.floor(x), Math.floor(y), 90 + s * 90, 95 + s * 90, 105 + s * 90); } },
        // Darken towards a colour
        fade(a, r = 0, gg = 0, b = 0) { for (let i = 0; i < W * H; i++) { const c = d[i]; d[i] = (c & 255) * (1 - a) + r * a | ((c >> 8 & 255) * (1 - a) + gg * a) << 8 | ((c >> 16 & 255) * (1 - a) + b * a) << 16 | 0xff000000; } },
        show(ctx) { ctx.putImageData(image, 0, 0); },
    };
    return g;
}

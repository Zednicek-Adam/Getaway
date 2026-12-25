// A car from above, three times as fine as on the street, standing under the lamp in the garage. Drawn from the same shapes.
import { VEHICLES } from '../gfx/vehicles.js';
import { draw, rgb, shade, R } from '../gfx/px.js';

const N = 3;
const grow = (s) => (s.k === 'poly' ? { ...s, p: s.p.map(([x, y]) => [x * N, y * N]) } : s.k === 'line' ? { ...s, a: s.a.map((v) => v * N), b: s.b.map((v) => v * N), t: Array.isArray(s.t) ? s.t.map((v) => v * N) : s.t * N } : s.k === 'oval' ? { ...s, x: s.x * N, y: s.y * N, rx: s.rx * N, ry: s.ry * N } : { ...s, x: s.x * N, y: s.y * N, w: s.w * N, h: s.h * N, r: (s.r ?? 0) * N });
const FLOOR = ['#1a1b1c', '#232425', '#2e2f2e', '#3b3b38'].map(rgb), LINE = '#8d8a7c';

// paint: {color1, color2}, or null for a car you do not know yet: only its shape
export function carPicture(kind, paint, w = 190, h = 104) {
    const v = VEHICLES[kind], a = -0.42, out = draw(v.shapes().map(grow), { w, h, a, ss: 2 }), under = draw([R(-v.l * N / 2 - 1, -v.w * N / 2 - 1, v.l * N + 3, v.w * N + 3, 1, 8)], { w, h, a, ss: 1, ox: w / 2 + 3, oy: h / 2 + 5 });
    const one = rgb(paint?.color1 ?? v.paint?.[0] ?? '#55585c'), two = rgb(paint?.color2 ?? v.paint?.[1] ?? '#c9c4b6'), cos = Math.cos(a), sin = Math.sin(a), px = new Uint32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        // The floor: concrete, two painted lines, and light that falls off in steps
        const dx = i - w / 2, dy = j - h / 2, far = Math.hypot(dx * 0.62, dy * 1.05), u = dx * cos + dy * sin, q = -dx * sin + dy * cos;
        const step = far < 27 ? 3 : far < 40 ? 2 : far < 52 ? 1 : 0, dither = (i + j) % 2 && [27, 40, 52].some((r) => far > r - 2 && far < r) ? 1 : 0;
        let c = FLOOR[Math.max(0, step - dither)];
        if (Math.abs(Math.abs(q) - 31) < 1.2 && u > -58 && u < 58) c = shade(rgb(LINE), 0.42 + step * 0.17);
        if ((i * 7 + j * 13) % 61 === 0) c = shade(c, 0.88);
        if (under.d[j * w + i]) c = shade(c, 0.45);
        const s = out.d[j * w + i];
        if (s) {
            const al = s >>> 24, k = (s & 255) / 100;
            c = al === 252 ? shade(one, k) : al === 251 ? shade(two, k) : al === 250 ? shade((s | 0xff000000) >>> 0, 0.55) : (s | 0xff000000) >>> 0;
            if (!paint) c = al < 254 && al !== 252 && al !== 251 ? rgb('#1d1f22') : rgb('#17181b');
        }
        px[j * w + i] = c;
    }
    return new ImageData(new Uint8ClampedArray(px.buffer), w, h);
}

// Every roof in the city, painted where it stands. No two are the same: the same few things (tar, tin, tiles, skylights,
// chimneys, air conditioning) lie differently on each.
import { hash2 as h, makeRng } from '../core/rng.js';
import { SIZE } from './model.js';
import { createSheet, pal, rgb, shade, noise, withA } from './px.js';

const pick = (list, x, y, s) => list[(h(x, y, s) * list.length) | 0];
const TAR = pal('#26272a', '#292a2d', '#2d2e31', '#323336'), GRAVEL = pal('#43413f', '#494644', '#4f4c48', '#56524d'), CONC = pal('#53524f', '#595855', '#5f5d5a', '#66645f');
const TINS = ['#4b5458', '#54504b', '#5a463c', '#46504b', '#5d5a54', '#4d4a50'], SLATE = ['#343a42', '#3a3d42', '#3f3a3c', '#2f363b'], TILE = ['#553429', '#5f3a2c', '#4c322c'];
const GLASS = pal('#1c2a31', '#22333b', '#2a3e47'), SNOW = pal('#7f8994', '#8a939d', '#959da6');
const CONTAINER = 11;

export function paintRoofs(model) {
    const s = createSheet(SIZE, SIZE);
    const glow = (c, k = 1) => withA(shade(c, k), 253);
    for (const b of model.buildings) {
        const rng = makeRng(b.seed * 7919), { x, y, w, h: d } = b, x1 = x + w, y1 = y + d, cx = x + w / 2, cy = y + d / 2, S = b.seed;
        const inside = (i, j) => i >= x && j >= y && i < x1 && j < y1;
        const put = (i, j, c) => { if (inside(i, j)) s.set(i, j, c); };
        const fill = (fn) => s.fill(x, y, w, d, fn);
        const flat = (list, size = 14) => fill((i, j) => list[Math.min(list.length - 1, ((noise(i, j, size, S) * 0.7 + h(i, j, S) * 0.3) * list.length) | 0)]);
        const edge = (c, t = 1) => { s.frame(x, y, w, d, c, t); s.rect(x, y, w, 1, shade(c, 1.22)); s.rect(x, y, 1, d, shade(c, 1.12)); s.rect(x + t, y + t, w - 2 * t, 1, shade(c, 0.5)); s.rect(x + t, y + t, 1, d - 2 * t, shade(c, 0.5)); };
        const lump = (i, j, a, c, top = 1.15) => { s.dimRect(i + 1, j + 1, a + 1, c + 1, 0.55); void top; };
        // ---- things people put on roofs
        const unit = (i, j) => { const a = rng.int(5, 8), c = rng.int(4, 6); if (!inside(i, j) || !inside(i + a + 2, j + c + 2)) return; lump(i, j, a, c); s.rect(i, j, a, c, rgb('#6b6c6a')); s.rect(i, j, a, 1, rgb('#83847f')); s.disc(i + a / 2, j + c / 2 + 0.3, 1.7, rgb('#33353a')); };
        const vent = (i, j) => { if (!inside(i, j) || !inside(i + 4, j + 4)) return; lump(i, j, 2, 2); s.rect(i, j, 2, 2, rgb('#7b7974')); s.set(i + 1, j + 1, rgb('#2a2b2e')); };
        const chimney = (i, j) => { if (!inside(i, j) || !inside(i + 6, j + 5)) return; lump(i, j, 4, 3); s.rect(i, j, 4, 3, rgb('#5a3f37')); s.set(i + 1, j + 1, rgb('#17181a')); s.set(i + 2, j + 1, rgb('#17181a')); };
        const hatch = (i, j) => { if (!inside(i, j) || !inside(i + 7, j + 9)) return; lump(i, j, 5, 7); s.rect(i, j, 5, 7, shade(rgb(b.c), 0.9)); s.rect(i, j, 5, 1, shade(rgb(b.c), 1.2)); s.rect(i + 1, j + 6, 3, 1, rgb('#1d1e21')); };
        const skylight = (i, j, a, c, lit) => { if (!inside(i, j) || !inside(i + a, j + c)) return; s.rect(i, j, a, c, rgb('#77766f')); s.fill(i + 1, j + 1, a - 2, c - 2, (p, q) => ((p - i) % 4 === 3 ? rgb('#5d5c57') : lit ? glow(rgb(lit)) : pick(GLASS, p, q, S))); };
        const watertank = (i, j) => { if (!inside(i - 5, j - 5) || !inside(i + 6, j + 6)) return; s.disc(i + 1.5, j + 1.5, 5, (p, q) => shade(s.get(p, q), 0.55)); s.disc(i, j, 4.6, rgb('#4e3b2f')); s.disc(i, j, 3.6, rgb('#614a3a')); s.disc(i - 0.8, j - 0.8, 1.6, rgb('#75594a')); };
        const pipe = (i, j, a, across) => { for (let k = 0; k < a; k++) { put(across ? i + k : i, across ? j : j + k, rgb('#6f6d68')); const p = across ? i + k : i + 1, q = across ? j + 1 : j + k; if (inside(p, q)) s.dim(p, q, 0.6); } };
        const litter = (n) => {
            for (let k = 0; k < n; k++) {
                const i = Math.round(rng.range(x + 3, x1 - 9)), j = Math.round(rng.range(y + 3, y1 - 9)), r = rng.next();
                if (r < 0.34) unit(i, j); else if (r < 0.6) vent(i, j); else if (r < 0.72) pipe(i, j, rng.int(5, 14), rng.chance(0.5)); else if (r < 0.84) chimney(i, j); else if (r < 0.93) hatch(i, j); else skylight(i, j, 8, 6, rng.chance(0.3) ? '#c99a58' : null);
            }
        };
        const area = w * d;
        const gable = (list) => { // two slopes and a ridge; the one towards the moon is lighter
            const base = rgb(list[(S * 7) % list.length]), along = w >= d;
            fill((i, j) => {
                const a = along ? j - y : i - x, len = along ? d : w, t = a / len, row = along ? j : i, run = along ? i : j;
                const joint = row % 3 === 0 || (run + (Math.floor(row / 3) & 1) * 2) % 5 === 0;
                let k = t < 0.5 ? 1.22 : 0.72;
                if (joint) k *= 0.86;
                if (h(run >> 2, row >> 1, S) > 0.93) k *= 1.14;
                return shade(base, k);
            });
            if (along) { s.rect(x, Math.round(cy) - 1, w, 1, shade(base, 1.6)); s.rect(x, y, 1, d, shade(base, 0.55)); s.rect(x1 - 1, y, 1, d, shade(base, 0.55)); } else { s.rect(Math.round(cx) - 1, y, 1, d, shade(base, 1.6)); s.rect(x, y, w, 1, shade(base, 0.55)); s.rect(x, y1 - 1, w, 1, shade(base, 0.55)); }
            if (area > 180) chimney(x + Math.round(w * 0.22), y + Math.round(d * 0.3));
        };
        const ROOF = {
            tar() {
                flat(TAR, 20);
                for (let k = rng.int(5, 9); k < (w > d ? w : d); k += rng.int(8, 12)) if (w > d) s.fill(x + k, y, 1, d, (i, j) => shade(s.get(i, j), 0.8)); else s.fill(x, y + k, w, 1, (i, j) => shade(s.get(i, j), 0.8));
                for (let k = 0; k < area / 500; k++) { const i = rng.range(x + 3, x1 - 10), j = rng.range(y + 3, y1 - 8); s.fill(i, j, rng.int(4, 9), rng.int(3, 7), (p, q) => (inside(p, q) ? shade(s.get(p, q), k % 2 ? 1.18 : 0.84) : 0)); }
                edge(shade(rgb(b.c), 0.95), w > 24 ? 2 : 1); litter(area / 260);
                if (b.z > 26 && area > 500 && rng.chance(0.3)) watertank(x + w * 0.7, y + d * 0.35);
                if (rng.chance(0.25) && w > 26) for (let i = x + 6; i < x1 - 8; i += 4) put(i, Math.round(y + d * 0.6), pick(pal('#8d8a80', '#5f6b75', '#7b5a4e', '#6b6d5c'), i, y, 3)); // washing
            },
            gravel() { flat(GRAVEL, 9); edge(shade(rgb(b.c), 1.05), 2); litter(area / 300); if (b.ac) for (let i = 0; i < Math.min(4, w / 16 | 0); i++) unit(x + 6 + i * 11, y + Math.round(d * 0.4)); },
            concrete() { flat(CONC, 26); for (let i = x; i < x1; i++) for (let j = y; j < y1; j++) if ((i - x) % 14 === 0 || (j - y) % 14 === 0) s.dim(i, j, 0.84); edge(shade(rgb(b.c), 1.1), w > 12 ? 2 : 1); if (area > 300) litter(area / 420); },
            tin() {
                const base = rgb(pick(TINS, S, 1, 2)), along = w >= d;
                fill((i, j) => { const a = along ? i - x : j - y, t = along ? (j - y) / d : (i - x) / w, k = (t < 0.5 ? 1.12 : 0.82) * (a % 4 === 0 ? 0.76 : a % 4 === 1 ? 1.1 : 1); return noise(i, j, 11, S) > 0.72 ? shade(rgb('#5e4032'), k * 0.95) : shade(base, k); });
                if (along) s.rect(x, Math.round(cy), w, 1, shade(base, 1.35)); else s.rect(Math.round(cx), y, 1, d, shade(base, 1.35));
                s.frame(x, y, w, d, shade(base, 0.62));
                if (area > 900) for (let k = 0; k < w * d / 1400; k++) skylight(Math.round(rng.range(x + 5, x1 - 16)), Math.round(rng.chance(0.5) ? y + d * 0.24 : y + d * 0.68), 10, 5, null);
            },
            saw() {
                const p = 12, base = rgb(pick(TINS, S, 3, 2));
                fill((i, j) => { const a = (i - x) % p; return a < 4 ? ((j - y) % 6 === 0 ? rgb('#5e5e58') : pick(GLASS, i >> 1, j >> 2, S)) : shade(base, (1.2 - a * 0.045) * (((j - y) % 9 === 0) ? 0.85 : 1)); });
                for (let i = x + 4; i < x1; i += p) s.rect(i, y, 1, d, shade(base, 1.5));
                s.frame(x, y, w, d, shade(base, 0.6));
            },
            slate() { gable(SLATE); }, tile() { gable(TILE); },
            copper() { gable(['#3e5a50', '#456056']); },
            glassroof() { fill((i, j) => ((i - x) % 8 === 0 || (j - y) % 8 === 0 ? rgb('#6d706c') : h((i - x) >> 3, (j - y) >> 3, S) < b.lit * 0.6 ? glow(rgb('#a88d5c'), 0.8) : pick(GLASS, (i - x) >> 3, (j - y) >> 3, S))); s.frame(x, y, w, d, rgb('#7c7e78'), 2); },
            dome() { flat(GRAVEL); edge(rgb('#77756f'), 2); const r = Math.min(w, d) / 2 - 3; s.disc(cx, cy, r, (i, j, a, c) => { const l = 1 - (a * 0.6 + c * 0.6) / r; return shade(rgb('#6d7475'), 0.55 + 0.42 * Math.round(l * 3) / 3); }); s.rect(cx - 1.5, cy - r, 3, r, rgb('#1b1e22')); },
            tank() { s.fill(x, y, w, d, () => 0); const r = Math.min(w, d) / 2; s.disc(cx, cy, r, (i, j, a, c) => shade(rgb(b.c), Math.hypot(a, c) > r - 1.3 ? 1.4 : 0.8 + 0.3 * Math.round((1 - (a + c) / r) * 1.5) / 1.5)); s.line(cx, cy, cx + r * 0.7, cy - r * 0.7, rgb('#8b8a84')); s.disc(cx, cy, 1.6, rgb('#8b8a84')); },
            stack() { const r = w / 2; s.disc(cx, cy, r, shade(rgb(b.c), 1.5)); s.disc(cx, cy, r - 1.6, rgb('#0e0f11')); },
            container() { const base = rgb(b.rc ?? b.c), along = w >= d; fill((i, j) => shade(base, ((along ? i - x : j - y) % 3 === 0 ? 0.8 : 1.12) * (noise(i, j, 6, S) > 0.74 ? 0.8 : 1))); s.frame(x, y, w, d, shade(base, 0.62)); void CONTAINER; },
            wagon() { const base = rgb(b.c); fill((i, j) => shade(base, i % 6 === 0 ? 0.75 : 1.1)); s.rect(x, cy - 1, w, 2, shade(base, 1.4)); s.frame(x, y, w, d, shade(base, 0.6)); },
            girder() { fill((i, j) => ((i + j) % 8 < 2 || i === x || i === x1 - 1 ? shade(rgb(b.c), 1.1) : shade(rgb(b.c), 0.5))); },
            bank() { flat(GRAVEL, 12); edge(rgb('#8a857a'), 3); skylight(Math.round(cx - 16), Math.round(cy - 9), 33, 17, null); unit(x + 7, y + 7); unit(x1 - 16, y + 7); hatch(x1 - 13, y1 - 16); },
            casino() { flat(TAR, 16); edge(rgb('#6d5a4c'), 3); for (let r = 0; r < 3; r++) for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; if (a % 2 === r % 2) put(Math.round(cx + Math.cos(t) * (16 + r * 5)), Math.round(cy + Math.sin(t) * (10 + r * 4)), glow(rgb('#d99a3a'))); } unit(x + 9, y + 9); unit(x + 20, y + 9); unit(x1 - 18, y + 9); hatch(x1 - 14, y1 - 17); },
            helipad() { flat(CONC, 20); edge(rgb('#5d666d'), 2); const r = Math.min(w, d) / 2 - 7; for (let a = 0; a < 120; a++) { const t = a / 120 * Math.PI * 2; put(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), rgb('#a39d8a')); } s.rect(cx - 5, cy - 6, 2, 12, rgb('#a39d8a')); s.rect(cx + 3, cy - 6, 2, 12, rgb('#a39d8a')); s.rect(cx - 4, cy - 1, 8, 2, rgb('#a39d8a')); },
            hedge() { fill((i, j) => pick(pal('#223020', '#2b3b27', '#35472f', '#3e5236'), i, j, S)); },
            wire() { fill((i, j) => ((i + j) % 9 === 0 ? rgb('#8b8d8b') : rgb('#55585a'))); },
            beacon() { flat(CONC); edge(rgb('#8d8a83'), 2); s.disc(cx, cy, 4, glow(rgb('#ffe6b0'))); },
        };
        (ROOF[b.roof] ?? ROOF.tar)();
        if (b.region === 'frost' && !['tank', 'stack', 'dome'].includes(b.roof)) fill((i, j) => { const v = noise(i, j, 9, S + 5) + noise(i, j, 4, S) * 0.3, lit = s.get(i, j) >>> 24 !== 255; return !lit && v > 0.62 ? shade(pick(SNOW, i, j, 3), i - x < 2 || j - y < 2 ? 1.1 : (b.roof === 'slate' && (w >= d ? j > cy : i > cx) ? 0.78 : 1)) : 0; });
        if (b.dock) for (let i = x + 8; i < x1 - 14; i += 24) s.rect(i, y1 - 3, 12, 3, shade(rgb(b.c), 0.8));
    }
    return s;
}

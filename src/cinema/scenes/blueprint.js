// Voss's plan for the Long Night on a table in the dark, read with a torch.
//   spot   'title' | 'wires' | 'dawn' | 'after' | 'forever' | 'all'    where the torch is going (change it with {set:{spot}})
import { clamp, film, lerp, load, pic, put, rect, rnd } from '../kit.js';

const names = ['plan', 'table', 'mug', 'chip', 'pencil'];
const SPOT = { off: [-90, 330, 30], title: [150, 38, 74], wires: [106, 152, 90], dawn: [312, 100, 84], after: [262, 196, 58], forever: [330, 196, 74], all: [214, 142, 250] };
let p = {};
let from = SPOT.off;
let since = 0;
let last = [0, 0, 0];
let mask = null;

export default {
    names,
    async enter(params = {}) {
        p = { spot: 'title', ...params };
        from = SPOT.off;
        since = 0;
        await load(names);
    },
    set(q, t = 0) { if (q.spot) { from = last; since = t; } p = { ...p, ...q }; },
    cam: (t) => ({ zoom: 1.04 + 0.05 * clamp(t / 14), x: 0.5, y: 0.48 }),
    draw(ctx, t, w, h) {
        const to = SPOT[p.spot] ?? SPOT.all;
        const k = film((t - since) / 1.15);
        // the hand drifts a little even when it has arrived
        last = [lerp(from[0], to[0], k), lerp(from[1], to[1], k) - Math.sin(k * Math.PI) * 14, lerp(from[2], to[2], k)];
        // on a narrow screen the paper slides under us instead of shrinking
        const x = Math.round(w >= 430 ? (w - 420) / 2 : clamp(w / 2 - last[0], w - 424, 4));
        // what is low on the paper is pushed up a little, away from the words
        const y = Math.round(h * (h > w ? 0.40 : 0.44) - 140 - Math.max(0, last[1] - 130) * 0.55 * (p.spot === 'all' ? 0 : 1));
        const table = pic('table');
        ctx.fillStyle = '#2c1d22';
        ctx.fillRect(0, 0, w, h);
        if (table) for (let yy = y % 128 - 128; yy < h; yy += 128) for (let xx = x % 256 - 256; xx < w; xx += 256) ctx.drawImage(table, xx, yy);
        put(ctx, 'plan', x, y);
        put(ctx, 'mug', x + 372, y - 26);
        put(ctx, 'chip', x + 170, y + 232);
        put(ctx, 'chip', x + 192, y + 246);
        put(ctx, 'pencil', x + 208, y + 212 + 30);
        const lx = x + last[0] + Math.sin(t * 1.1) * 3 + Math.sin(t * 2.7) * 1.2;
        const ly = y + last[1] + Math.cos(t * 0.9) * 2.6;

        // darkness with a hole in it, in four flat rings
        if (!mask) mask = document.createElement('canvas');
        if (mask.width !== w || mask.height !== h) { mask.width = w; mask.height = h; }
        const m = mask.getContext('2d');
        m.globalCompositeOperation = 'source-over';
        m.clearRect(0, 0, w, h);
        m.fillStyle = '#0d0f1e';
        m.globalAlpha = 0.93;
        m.fillRect(0, 0, w, h);
        m.globalCompositeOperation = 'destination-out';
        const flick = 1 + 0.012 * Math.sin(t * 23) + (rnd(Math.floor(t * 8)) > 0.95 ? -0.03 : 0);
        for (const [q, a] of [[1.45, 0.20], [1.22, 0.30], [1.06, 0.45], [0.94, 0.75], [0.6, 0.9]]) disc(m, lx, ly, last[2] * q * flick, a);
        ctx.drawImage(mask, 0, 0);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        disc(ctx, lx, ly, last[2] * 0.94 * flick, 0.09, '#ffcd5c');
        disc(ctx, lx + 4, ly - 4, last[2] * 0.5, 0.08, '#ffe79c');
        ctx.restore();
        for (let i = 0; i < 22; i++) {                 // dust in the light
            const a = rnd(i) * 6.28 + t * 0.06 * (i % 2 ? 1 : -1);
            const d = rnd(i * 5) * last[2] * 0.85;
            ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.4 + i);
            rect(ctx, lx + Math.cos(a) * d, ly + Math.sin(a) * d - (t * 3 + i * 9) % 12, 1, 1, '#ffe79c');
        }
        ctx.globalAlpha = 1;
    },
    exit() {},
};

function disc(c, x, y, r, a, color) {
    c.globalAlpha = a;
    if (color) c.fillStyle = color;
    x = Math.round(x);
    y = Math.round(y);
    r = Math.max(1, r);
    for (let j = -Math.floor(r); j <= r; j++) {
        const hw = Math.round(Math.sqrt(Math.max(0, r * r - j * j)));
        c.fillRect(x - hw, y + j, hw * 2, 1);
    }
}

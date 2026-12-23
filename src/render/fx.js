// Particles, tyre marks and pulse rings. Everything here is short-lived and only for show.
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.random() * l.length | 0];

// n how many, life s, size px [from, to], speed px/s, up px/s, g gravity, drag per s,
// shape see FX_FS, own 0 = lit by the scene .. 1 = gives light, light: [r, g, b, radius, intensity, life]
const KINDS = {
    smoke: { n: 2, life: [0.5, 1.1], size: [3, 10], speed: 14, up: [8, 18], g: 0, drag: 2, shape: 0, own: 0, alpha: 0.6, colors: [[0.72, 0.74, 0.8], [0.6, 0.62, 0.7]] },
    dust: { n: 2, life: [0.5, 1.0], size: [2.5, 9], speed: 20, up: [4, 12], g: 0, drag: 2.5, shape: 0, own: 0, alpha: 0.6, colors: [[0.78, 0.64, 0.46], [0.66, 0.52, 0.38]] },
    snow: { n: 4, life: [0.35, 0.8], size: [1.5, 4.5], speed: 46, up: [20, 60], g: 150, drag: 1.5, shape: 0, own: 0, alpha: 0.8, colors: [[0.9, 0.95, 1], [0.78, 0.88, 1]] },
    spark: { n: 9, life: [0.16, 0.42], size: [1, 1], speed: 150, up: [20, 130], g: 420, drag: 1.2, shape: 1, own: 1, alpha: 1, streak: 0.028, bounce: 0.4, colors: [[1, 0.9, 0.55], [1, 0.68, 0.25], [1, 1, 0.85]], light: [1, 0.7, 0.3, 64, 1.1, 0.16] },
    splash: { n: 9, life: [0.25, 0.55], size: [1, 1], speed: 62, up: [50, 120], g: 330, drag: 0.5, shape: 1, own: 0.12, alpha: 0.9, streak: 0.03, colors: [[0.7, 0.86, 1], [0.9, 0.97, 1]] },
    flame: { n: 2, life: [0.28, 0.6], size: [5.5, 1.5], speed: 9, up: [26, 56], g: -20, drag: 1, shape: 3, own: 1, alpha: 0.9, colors: [[1, 0.72, 0.22], [1, 0.48, 0.12], [0.95, 0.3, 0.1]], light: [1, 0.5, 0.18, 88, 0.55, 0.12] },
    debris: { n: 8, life: [0.5, 1.1], size: [1.6, 1.2], speed: 105, up: [60, 170], g: 430, drag: 0.8, shape: 4, own: 0, alpha: 1, bounce: 0.35, colors: [[0.66, 0.5, 0.33], [0.5, 0.52, 0.6], [0.4, 0.28, 0.2]] },
    glass: { n: 8, life: [0.35, 0.8], size: [1, 1], speed: 90, up: [30, 120], g: 420, drag: 0.8, shape: 1, own: 0.25, alpha: 1, streak: 0.012, bounce: 0.4, colors: [[0.7, 0.95, 1], [0.95, 1, 1]] },
    leaf: { n: 5, life: [0.8, 1.8], size: [1.6, 1.4], speed: 42, up: [30, 80], g: 70, drag: 1.8, shape: 4, own: 0, alpha: 1, colors: [[0.4, 0.62, 0.32], [0.62, 0.72, 0.36], [0.28, 0.46, 0.28]] },
    paper: { n: 5, life: [1, 2.2], size: [2.2, 2.2], speed: 55, up: [50, 110], g: 80, drag: 1.7, shape: 4, own: 0, alpha: 1, colors: [[0.93, 0.92, 0.86], [0.8, 0.8, 0.78]] },
    ember: { n: 2, life: [0.8, 2], size: [1, 0.8], speed: 12, up: [18, 46], g: -8, drag: 0.6, shape: 6, own: 1, alpha: 0.9, colors: [[1, 0.5, 0.14], [1, 0.75, 0.3]] },
    mote: { n: 3, life: [0.7, 1.6], size: [2.4, 1], speed: 16, up: [14, 40], g: 0, drag: 1.4, shape: 6, own: 1, alpha: 1, colors: [[1, 0.82, 0.36], [1, 0.94, 0.7]], light: [1, 0.8, 0.35, 40, 0.25, 0.2] },
    heart: { n: 1, life: [1, 1.5], size: [4, 4.5], speed: 6, up: [16, 26], g: 0, drag: 1, shape: 5, own: 0.7, alpha: 1, colors: [[1, 0.42, 0.55], [1, 0.6, 0.7]] },
};

const SKIDS = 3000;
const SKID_LIFE = 45;

export function createFx() {
    const live = [];
    const spare = [];
    const lights = [];
    const rings = [];
    const skids = Array.from({ length: SKIDS }, () => ({ x: 0, y: 0, l: 0, w: 1.2, a: 0, k: 0, born: -1e9 }));
    const wheels = new Map();
    let skidAt = 0;
    let clock = 0;

    const fx = {
        limit: 900, live, lights, rings, skids,
        get clock() { return clock; },
        // opts: n, z, a (direction) + spread, speed, vx, vy (added, e.g. the car's own), color, size (scale), power 0..1
        emit(kind, x, y, opts = {}) {
            if (kind === 'ring') {
                rings.push({ x, y, t: 0, life: opts.life ?? 0.7, max: opts.r ?? 150 });
                if (rings.length > 4) rings.shift();
                return;
            }
            const k = KINDS[kind];
            if (!k) return;
            const power = opts.power ?? 1;
            const n = opts.n ?? Math.max(1, Math.round(k.n * (0.4 + 0.6 * power)));
            for (let i = 0; i < n && live.length < fx.limit; i++) {
                const p = spare.pop() || {};
                const dir = opts.a === undefined ? Math.random() * TAU : opts.a + rand(-1, 1) * (opts.spread ?? 0.5);
                const v = (opts.speed ?? k.speed) * rand(0.35, 1) * (0.5 + 0.5 * power);
                p.k = k; p.t = 0; p.life = rand(...k.life) * (opts.life ?? 1);
                p.x = x + rand(-1.5, 1.5); p.y = y + rand(-1.5, 1.5); p.z = (opts.z ?? 2) + rand(0, 2);
                p.vx = Math.cos(dir) * v + (opts.vx ?? 0); p.vy = Math.sin(dir) * v + (opts.vy ?? 0); p.vz = rand(...k.up) * (0.6 + 0.4 * power);
                p.color = opts.color ?? pick(k.colors); p.scale = (opts.size ?? 1) * rand(0.8, 1.2);
                p.alpha = opts.alpha ?? 1;
                live.push(p);
            }
            if (k.light && lights.length < 24) {
                const [r, g, b, radius, power2, life] = k.light;
                const near = lights.find((l) => Math.abs(l.x - x) < 14 && Math.abs(l.y - y) < 14);
                if (near) { near.t = 0; near.intensity = Math.min(power2 * 1.6, near.intensity + power2 * 0.2); }
                else lights.push({ x, y, z: (opts.z ?? 2) + 8, color: opts.color ?? [r, g, b], radius, intensity: power2 * (0.5 + 0.5 * power), t: 0, life });
            }
        },
        skid(x, y, a, strength, wheelId) {
            const last = wheels.get(wheelId);
            wheels.set(wheelId, { x, y, at: clock });
            if (!last || clock - last.at > 0.12) return;
            const dx = x - last.x, dy = y - last.y, l = Math.hypot(dx, dy);
            if (l < 0.5 || l > 40) return;
            const s = skids[skidAt++ % SKIDS];
            s.x = (x + last.x) / 2; s.y = (y + last.y) / 2; s.l = l / 2 + 0.7; s.a = Math.atan2(dy, dx); s.k = Math.min(1, strength) * 0.5; s.born = clock;
        },
        update(dt) {
            clock += dt;
            for (let i = live.length - 1; i >= 0; i--) {
                const p = live[i], k = p.k;
                p.t += dt;
                if (p.t >= p.life) { spare.push(p); live[i] = live[live.length - 1]; live.pop(); continue; }
                const slow = Math.exp(-k.drag * dt);
                p.vx *= slow; p.vy *= slow; p.vz = p.vz * (k.g ? 1 : slow) - k.g * dt;
                p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
                if (p.z < 0) {
                    p.z = 0;
                    if (k.bounce && p.vz < -40) { p.vz *= -k.bounce; p.vx *= 0.6; p.vy *= 0.6; } else { p.vz = 0; p.vx *= 0.8; p.vy *= 0.8; }
                }
            }
            for (let i = lights.length - 1; i >= 0; i--) if ((lights[i].t += dt) > lights[i].life) lights.splice(i, 1);
            for (let i = rings.length - 1; i >= 0; i--) if ((rings[i].t += dt) > rings[i].life) rings.splice(i, 1);
        },
        clear() { live.length = lights.length = rings.length = 0; wheels.clear(); for (const s of skids) s.born = -1e9; },

        writeParticles(list, x0, y0, x1, y1) {
            for (const p of live) {
                const sy = p.y - p.z;
                if (p.x < x0 - 12 || p.x > x1 + 12 || sy < y0 - 12 || sy > y1 + 12) continue;
                const k = p.k, t = p.t / p.life;
                const o = list.push(), d = list.data;
                d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z;
                d[o + 3] = Math.max(0.7, (k.size[0] + (k.size[1] - k.size[0]) * Math.sqrt(t)) * p.scale);
                d[o + 4] = p.color[0]; d[o + 5] = p.color[1]; d[o + 6] = p.color[2];
                d[o + 7] = k.alpha * p.alpha * (k.shape === 0 ? 1 - t : t > 0.7 ? (1 - t) / 0.3 : 1);
                d[o + 8] = k.shape; d[o + 9] = k.own;
                d[o + 10] = p.vx * (k.streak ?? 0); d[o + 11] = (p.vy - p.vz) * (k.streak ?? 0);
            }
        },
        writeSkids(list, x0, y0, x1, y1) {
            for (const s of skids) {
                const age = clock - s.born;
                if (age > SKID_LIFE || s.x < x0 - 30 || s.x > x1 + 30 || s.y < y0 - 30 || s.y > y1 + 30) continue;
                const o = list.push(), d = list.data;
                d[o] = s.x; d[o + 1] = s.y; d[o + 2] = s.l; d[o + 3] = s.w;
                d[o + 4] = s.a; d[o + 5] = s.k * Math.min(1, (SKID_LIFE - age) / 12); d[o + 6] = 1; d[o + 7] = 0;
            }
        },
    };
    return fx;
}

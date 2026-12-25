// Sparks, smoke, rubber on the road. Small squares that live for a moment; nothing here matters to the game.
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.random() * l.length | 0];
const hex = (...l) => l.map((h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; });

// n how many, life s, size px from-to, speed and up px/s, g gravity, drag per s, light: [r, g, b, radius, strength, life]
const KINDS = {
    smoke: { n: 2, life: [0.5, 1.2], size: [1, 4], speed: 9, up: [6, 12], g: 0, drag: 2, alpha: 0.32, colors: hex('#54565c', '#3f4147', '#64666b') },
    dust: { n: 2, life: [0.4, 0.9], size: [1, 3], speed: 12, up: [3, 8], g: 0, drag: 2.5, alpha: 0.3, colors: hex('#7a6d58', '#5f5547') },
    snow: { n: 3, life: [0.3, 0.7], size: [1, 2], speed: 24, up: [10, 34], g: 90, drag: 1.5, alpha: 0.6, colors: hex('#c5cbd2', '#a5adb6') },
    spark: { n: 9, life: [0.12, 0.36], size: [1, 1], speed: 92, up: [14, 80], g: 260, drag: 1.2, alpha: 1, bounce: 0.4, colors: hex('#ffe6a0', '#ffb04a', '#fff6da'), light: [1, 0.7, 0.3, 46, 0.8, 0.14] },
    splash: { n: 8, life: [0.2, 0.45], size: [1, 1], speed: 36, up: [30, 70], g: 210, drag: 0.5, alpha: 0.7, colors: hex('#8fb0c4', '#c5dbe6') },
    flame: { n: 2, life: [0.22, 0.5], size: [4, 1], speed: 7, up: [16, 34], g: -14, drag: 1, alpha: 0.95, colors: hex('#ffc14a', '#ff7a26', '#e2461c'), light: [1, 0.5, 0.18, 70, 0.7, 0.14] },
    debris: { n: 8, life: [0.5, 1.1], size: [2, 1], speed: 64, up: [36, 100], g: 260, drag: 0.8, alpha: 1, bounce: 0.35, colors: hex('#4a4d52', '#6b4431', '#2b2d31', '#7d8084') },
    glass: { n: 8, life: [0.35, 0.8], size: [1, 1], speed: 56, up: [20, 74], g: 260, drag: 0.8, alpha: 0.95, bounce: 0.4, colors: hex('#b5d5dc', '#e6f5f7') },
    leaf: { n: 5, life: [0.8, 1.8], size: [1, 1], speed: 26, up: [18, 50], g: 46, drag: 1.8, alpha: 1, colors: hex('#4d5a35', '#6a5a33') },
    paper: { n: 5, life: [0.9, 2], size: [2, 2], speed: 38, up: [30, 70], g: 60, drag: 1.7, alpha: 1, colors: hex('#a9b594', '#7f9168', '#c2c7b2') },
    ember: { n: 2, life: [0.8, 2], size: [1, 1], speed: 8, up: [12, 30], g: -6, drag: 0.6, alpha: 0.9, colors: hex('#ff8a2e', '#ffc05a') },
    mote: { n: 3, life: [0.3, 0.7], size: [1, 1], speed: 16, up: [12, 30], g: 0, drag: 1.4, alpha: 0.9, colors: hex('#d8d2ae', '#a9b594') },
    blood: { n: 6, life: [0.4, 0.8], size: [1, 1], speed: 40, up: [14, 44], g: 240, drag: 1, alpha: 1, colors: hex('#7a1f1a', '#561512') },
};
const SKIDS = 1400, SKID_LIFE = 40;

export function createFx() {
    const live = [], spare = [], lights = [], rings = [], skids = [], wheels = new Map();
    let clock = 0, at = 0;
    const fx = {
        k: 1,           // art pixels for one unit of whoever asks: the city counts in bigger numbers than the rooms
        share: 1, lights,
        // opts: n, z, a (direction) + spread, vx, vy, color, size, power 0..1
        emit(kind, x, y, o = {}) {
            x *= fx.k; y *= fx.k;
            if (kind === 'ring') { rings.push({ x, y, t: 0, life: o.life ?? 0.5, max: (o.r ?? 100) * fx.k }); return; }
            const k = KINDS[kind];
            if (!k) return;
            const power = o.power ?? 1, n = Math.ceil((o.n ?? k.n * (0.4 + 0.6 * power)) * fx.share);
            for (let i = 0; i < n && live.length < 700; i++) {
                const p = spare.pop() ?? {}, dir = o.a === undefined ? Math.random() * TAU : o.a + rand(-1, 1) * (o.spread ?? 0.5), v = (o.speed !== undefined ? o.speed * fx.k : k.speed) * rand(0.35, 1) * (0.5 + 0.5 * power);
                Object.assign(p, { k, t: 0, life: rand(...k.life) * (o.life ?? 1), x: x + rand(-1, 1), y: y + rand(-1, 1), z: (o.z ?? 2) * Math.min(1, fx.k + 0.2) + rand(0, 1.5), vx: Math.cos(dir) * v + (o.vx ?? 0) * fx.k, vy: Math.sin(dir) * v + (o.vy ?? 0) * fx.k, vz: rand(...k.up) * (0.6 + 0.4 * power), color: o.color ?? pick(k.colors), size: o.size ?? 1, alpha: o.alpha ?? 1 });
                live.push(p);
            }
            if (k.light && lights.length < 16) {
                const near = lights.find((l) => Math.abs(l.x - x) < 10 && Math.abs(l.y - y) < 10), [r, g, b, radius, strength, life] = k.light;
                if (near) near.t = 0; else lights.push({ x, y, z: 8, c: [r, g, b], r: radius, k0: strength * (0.5 + 0.5 * power), k: strength, t: 0, life });
            }
        },
        skid(x, y, strength, wheel) {
            x *= fx.k; y *= fx.k;
            const last = wheels.get(wheel);
            wheels.set(wheel, { x, y, at: clock });
            if (!last || clock - last.at > 0.12) return;
            const d = Math.hypot(x - last.x, y - last.y);
            if (d > 30) return;
            for (let i = 0; i < d; i++) skids[at++ % SKIDS] = { x: last.x + (x - last.x) * i / d, y: last.y + (y - last.y) * i / d, z: 0, k: Math.min(1, strength) * 0.42, born: clock };
        },
        update(dt) {
            clock += dt;
            for (let i = live.length - 1; i >= 0; i--) {
                const p = live[i], { k } = p;
                p.t += dt;
                if (p.t >= p.life) { spare.push(p); live[i] = live[live.length - 1]; live.pop(); continue; }
                const slow = Math.exp(-k.drag * dt);
                p.vx *= slow; p.vy *= slow; p.vz = p.vz * (k.g ? 1 : slow) - k.g * dt;
                p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
                if (p.z < 0) { p.z = 0; if (k.bounce && p.vz < -24) { p.vz *= -k.bounce; p.vx *= 0.6; p.vy *= 0.6; } else { p.vz = 0; p.vx *= 0.8; p.vy *= 0.8; } }
            }
            for (let i = lights.length - 1; i >= 0; i--) { const l = lights[i]; l.t += dt; l.k = l.k0 * (1 - l.t / l.life); if (l.t > l.life) lights.splice(i, 1); }
            for (let i = rings.length - 1; i >= 0; i--) if ((rings[i].t += dt) > rings[i].life) rings.splice(i, 1);
        },
        clear() { live.length = lights.length = rings.length = skids.length = 0; at = 0; wheels.clear(); },
        each(fn) {
            for (const s of skids) { const age = clock - s.born; if (age < SKID_LIFE) fn(s, 0.03, 0.03, 0.04, s.k * Math.min(1, (SKID_LIFE - age) / 12), 1); }
            for (const r of rings) { const q = r.t / r.life, rad = r.max * Math.sqrt(q), n = Math.ceil(rad * 1.6); for (let i = 0; i < n; i++) { const a = i / n * TAU; fn({ x: r.x + Math.cos(a) * rad, y: r.y + Math.sin(a) * rad, z: 1 }, 1, 0.9, 0.7, 0.5 * (1 - q), 1); } }
            for (const p of live) { const { k } = p, t = p.t / p.life; fn(p, p.color[0], p.color[1], p.color[2], k.alpha * p.alpha * (k.size[1] > k.size[0] ? 1 - t : t > 0.7 ? (1 - t) / 0.3 : 1), Math.max(1, Math.round((k.size[0] + (k.size[1] - k.size[0]) * Math.sqrt(t)) * p.size))); }
        },
    };
    return fx;
}

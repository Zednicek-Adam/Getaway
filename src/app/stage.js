// What the city and the rooms share when they turn their state into a picture: lists of sprites, lights and cones of sight.
import { spec } from '../gfx/vehicles.js';

export const RED = [1, 0.13, 0.1], BLUE = [0.2, 0.4, 1], AMBER = [1, 0.6, 0.2], TAIL = [1, 0.14, 0.08], BEAM = [1, 0.93, 0.76], COLD = [0.86, 0.93, 1];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cache = new Map();
export function toRgb(v) {
    if (!v || Array.isArray(v)) return v;
    if (!cache.has(v)) { const n = parseInt(v.slice(1), 16); cache.set(v, [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]); }
    return cache.get(v);
}

// k: art pixels for one unit of the simulation
export function createStage(art, k = 1) {
    const view = { time: 0, cam: null, sprites: [], lights: [], sights: [], weather: null, bars: 0, fade: null, flash: 0 };
    const stage = {
        view, art, k,
        begin() { view.sprites.length = view.lights.length = view.sights.length = 0; },
        sprite: (o) => { view.sprites.push(o); return o; },
        light: (o) => { view.lights.push(o); return o; },
        sight: (o) => { view.sights.push(o); return o; },
        // o: {x, y, a, kind, id, paint1, paint2, mine, siren, off, wrecked, brake, tint, lights, z}
        car(o) {
            const v = spec(o.kind), x = o.x * k, y = o.y * k, dx = Math.cos(o.a), dy = Math.sin(o.a), nose = v.l / 2, on = o.lights !== false && !o.off, beacon = v.police && o.siren && !o.off;
            const wide = -dy * v.w * 0.3, high = dx * v.w * 0.3;
            stage.sprite({ x, y, z: o.z ?? 3, sort: o.sort ?? 4, f: art.vehicle(o.kind, o.a), p1: toRgb(o.paint1 ?? v.paint?.[0]), p2: toRgb(o.paint2 ?? v.paint?.[1]), glow: on ? (o.brake ? 1.6 : 1) : 0.1, kind: beacon ? 1 : 0, tint: o.wrecked ? [0.05, 0.05, 0.06, 0.72] : o.tint });
            if (on) {
                const r = o.reach ?? (o.mine ? 168 : v.police ? 118 : 92), c = v.police ? COLD : BEAM;
                for (const s of [-1, 1]) stage.light({ x: x + dx * nose + wide * s, y: y + dy * nose + high * s, z: 5, a: o.a + s * 0.05, cone: o.mine ? 0.42 : 0.34, soft: 0.5, r, c, k: o.mine ? 0.86 : 0.55 });
                stage.light({ x: x - dx * (nose + 2), y: y - dy * (nose + 2), z: 4, r: o.brake ? 30 : 19, c: TAIL, k: o.brake ? 0.8 : 0.42, shadow: false });
                if (o.mine) stage.light({ x, y, z: 8, r: 30, c: [0.8, 0.86, 1], k: 0.34, shadow: false });
            }
            if (beacon) { const b = (view.time * 2.6) % 1 < 0.5; stage.light({ x, y, z: 12, r: 86, c: b ? RED : BLUE, k: 0.85 }); }
            if (o.boost) stage.light({ x: x - dx * (nose + 4), y: y - dy * (nose + 4), z: 4, r: 34, c: [0.45, 0.75, 1], k: 1, shadow: false });
        },
    };
    return stage;
}

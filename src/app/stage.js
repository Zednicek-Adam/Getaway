// What the city and the rooms share when they turn their state into a picture: pools of sprites and lights,
// cars, people. A view is the plain object renderer.draw() takes.
import { vehicleFrame } from '../render/index.js';

export const COLD = [0.7, 0.92, 1], WARM = [1, 0.9, 0.7], TAIL = [1, 0.12, 0.08], RED = [1, 0.1, 0.12], BLUE = [0.15, 0.35, 1], AMBER = [1, 0.55, 0.12], GOLD = [1, 0.74, 0.28], GREEN = [0.35, 1, 0.5];
const PLAYER_BEAM = [1, 0.93, 0.76];
const BEACONS = new Set(['patrol', 'pursuit', 'riot', 'ambulance', 'firetruck', 'rook']);
const FIX = new Set(['rook', 'patrol', 'pursuit', 'riot']);
const BLANK_SPRITE = ['p1', 'p2', 'glow', 'tint', 'sort', 'shadow', 'flip', 'mains', 'z', 'box', 'mine', 'block'], BLANK_LIGHT = ['a', 'cone', 'soft', 'pair', 'shadow', 'halo', 'sight', 'reveal'];
const CAR_SHADOW = { w: 36, h: 22 }, PERSON_SHADOW = { w: 11, h: 6 }, LYING_SHADOW = { w: 20, h: 9 }, LYING = { l: 7, w: 3, h: 4 };

const rgbCache = new Map();
export function toRgb(v) {
    if (!v) return null;
    if (Array.isArray(v)) return v;
    let c = rgbCache.get(v);
    if (!c) {
        const n = parseInt(v.slice(1), 16);
        rgbCache.set(v, c = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]);
    }
    return c;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createStage(art) {
    const sprites = [], lights = [];
    let used = 0, lit = 0;
    const view = {
        time: 0, cam: null, region: { ambient: [0.1, 0.1, 0.2], key: [1, 0.7, 0.3] }, weather: null, power: null, waves: [], gates: null,
        focus: null, sprites: [], lights: [], trail: null, goals: [], turns: [], bars: 0, fade: null, flash: 0, dark: null,
    };
    const sprite = (o) => { const s = sprites[used] ?? (sprites[used] = {}); used++; for (const k of BLANK_SPRITE) s[k] = undefined; return Object.assign(s, o); };
    const light = (o) => { const l = lights[lit] ?? (lights[lit] = {}); lit++; for (const k of BLANK_LIGHT) l[k] = undefined; return Object.assign(l, o); };

    function paints(car) {
        const own = art.paint?.[car.kind] ?? ['#c23a3f', '#f7f8fb'];
        if (FIX.has(car.kind)) return own.map(toRgb);
        return [toRgb(car.paint1) ?? toRgb(own[0]), toRgb(car.paint2) ?? toRgb(own[1])];
    }

    return {
        view, sprite, light,
        begin() { used = lit = 0; },
        end() { view.sprites = sprites.slice(0, used); view.lights = lights.slice(0, lit); return view; },

        // o: {x, y, z, a, kind, id, mine, siren, off, wrecked, boost, brake, lights, tint, reach}
        car(o, time) {
            const spec = art.vehicles[o.kind] ?? art.vehicles.wren;
            const dx = Math.cos(o.a), dy = Math.sin(o.a), z = o.z ?? 0;
            const beacon = BEACONS.has(o.kind) && o.siren && !o.off;
            const b = Math.floor(time * 6 + (o.id ?? 0)) % 2;
            const f = vehicleFrame(beacon ? `${o.kind}_b${b}` : o.kind, o.a);
            const [p1, p2] = paints(o);
            const on = o.lights !== false && !o.off;
            const glow = o.off ? (Math.random() < 0.08 ? 0.7 : 0.04) : on ? (o.brake ? 1.7 : 1.15) : beacon ? 1 : 0.05;
            sprite({ atlas: 'vehicles', frame: f.frame, flip: f.flip, x: o.x, y: o.y, z, p1, p2, glow, shadow: CAR_SHADOW, mine: o.mine, sort: o.sort ?? 0, tint: o.wrecked ? [0.05, 0.05, 0.08, 0.5] : o.tint });
            const nose = spec.length / 2 - 2;
            if (on) {
                const police = beacon || o.police;
                light({
                    x: o.x + dx * (nose - 4), y: o.y + dy * (nose - 4), a: o.a, reveal: true, cone: o.mine ? 0.5 : 0.36, soft: 0.5, pair: spec.width * 0.7,
                    color: o.mine ? PLAYER_BEAM : police ? [0.9, 0.95, 1] : WARM, radius: Math.min(o.reach ?? 999, o.mine ? 236 : police ? 150 : 120),
                });
                light({ x: o.x, y: o.y, reveal: true, soft: 0, radius: o.mine ? 60 : 26 });
                light({ x: o.x - dx * (nose + 3), y: o.y - dy * (nose + 3), z: 6, color: TAIL, radius: o.brake ? 62 : 40, intensity: o.brake ? 1.15 : 0.6 });
            }
            if (beacon) light({ x: o.x, y: o.y, z: 18, color: o.kind === 'rook' ? RED : b ? BLUE : RED, radius: 150, intensity: o.kind === 'rook' ? (b ? 1.5 : 0.2) : 1.35 });
            if (o.boost) light({ x: o.x - dx * (nose + 8), y: o.y - dy * (nose + 8), z: 6, color: [0.45, 0.8, 1], radius: 54, intensity: 1.6 });
        },
        heli(h, time, target) {
            const a = Math.atan2(h.vy, h.vx), f = vehicleFrame('heli', a), z = 78 + Math.sin(time * 1.3) * 3;
            sprite({ atlas: 'vehicles', frame: f.frame, flip: f.flip, x: h.x, y: h.y, z, sort: 220, shadow: { w: 50, h: 20 } });
            sprite({ atlas: 'vehicles', frame: `rotor_${Math.floor(time * 22) % 4}`, x: h.x, y: h.y, z: z + 20, sort: 221 });
            light({ x: h.x + (target?.dx ?? 0), y: h.y + (target?.dy ?? 0), z: 60, color: [0.92, 0.96, 1], radius: 140, intensity: 1.5, halo: 70 });
        },
        // o: {who, x, y, dir, phase, z, tint, pose: 'aim' | 'hit' | 'cower' | 'down', mine}
        person(o) {
            const { pose } = o, dir = pose === 'cower' && (o.dir || 's') === 'n' ? 's' : o.dir || 's', west = dir === 'w';
            const still = pose === 'hit' || pose === 'cower';
            const frame = pose === 'down' ? `${o.who}_down_0` : `${o.who}_${pose ? `${pose}_` : ''}${west ? 'e' : dir}${still ? 0 : Math.floor(o.phase || 0) % 5}`;
            sprite({ atlas: 'people', frame, flip: pose === 'down' ? o.flip : west, x: o.x, y: o.y, z: o.z || 0, sort: o.sort, shadow: pose === 'down' ? LYING_SHADOW : PERSON_SHADOW, box: pose === 'down' ? LYING : undefined, tint: o.tint, glow: 1, mine: o.mine });
        },
    };
}

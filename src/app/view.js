// Turns the state of the game into the list of sprites and lights the renderer draws.
import { vehicleFrame } from '../render/index.js';
import { REGIONS, regionOfBlock } from '../content/regions.js';
import { PAINT } from '../content/paints.js';
import { GRID, LIT } from '../core/constants.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BEACONS = { patrol: 1, pursuit: 1, riot: 1, ambulance: 1, firetruck: 1, rook: 1 };
const COLD = [0.7, 0.92, 1], WARM = [1, 0.9, 0.7], TAIL = [1, 0.12, 0.08], RED = [1, 0.1, 0.12], BLUE = [0.15, 0.35, 1], AMBER = [1, 0.55, 0.12];
const PLAYER_BEAM = [1, 0.93, 0.76], TORCH = [1, 0.92, 0.72], TORCH_ALARM = [1, 0.3, 0.2];
const ELECTRIC = [0.45, 0.8, 1], GOLD = [1, 0.74, 0.28];
const FIX = { rook: 1, patrol: 1, pursuit: 1, riot: 1 };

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

export function createView(world, art) {
    const view = {
        time: 0, cam: null, region: { ambient: [0.1, 0.1, 0.2], key: [1, 0.7, 0.3] }, weather: null, power: new Float32Array(GRID * GRID), waves: [], gates: null,
        focus: null, sprites: [], lights: [], trail: null, goals: [], bars: 0, fade: null, flash: 0, dark: null,
    };
    const ambient = [...REGIONS[0].ambient], key = [...REGIONS[0].key];
    let used = 0, lit = 0;
    const sprites = [], lights = [];
    const sprite = (o) => { const s = sprites[used] ?? (sprites[used] = {}); used++; for (const k of ['p1', 'p2', 'glow', 'tint', 'sort', 'shadow', 'flip', 'mains', 'z']) s[k] = undefined; return Object.assign(s, o); };
    const light = (o) => { const l = lights[lit] ?? (lights[lit] = {}); lit++; for (const k of ['a', 'cone', 'soft', 'pair', 'shadow', 'halo']) l[k] = undefined; return Object.assign(l, o); };

    // What you are carrying rides on the roof
    const CARGO = { fuse: 'pickup_fuse', battery: 'pickup_battery', part: 'pickup_part', seed: 'pickup_seed', plans: 'pickup_plans', reel: 'pickup_reel', dog: 'pickup_dog_0', crate: 'crate', ladle: 'ladle', logs: 'logs', coil: 'coil', tyres: 'tyres', fish: 'crate', champagne: 'crate' };
    const shape = { car: { w: 36, h: 22 }, person: { w: 11, h: 6 }, item: { w: 13, h: 6 } };

    function paints(car) {
        const own = art.paint?.[car.kind] ?? ['#c23a3f', '#f7f8fb'];
        const p = typeof car.paint1 === 'string' && PAINT[car.paint1];
        if (p) return [toRgb(p.color1 ?? own[0]), toRgb(p.color2 ?? own[1])];
        if (FIX[car.kind]) return [toRgb(own[0]), toRgb(own[1])];
        return [toRgb(car.paint1) ?? toRgb(own[0]), toRgb(car.paint2) ?? toRgb(own[1])];
    }

    function drawPerson(c) {
        const dir = c.dir || 's';
        sprite({ atlas: 'people', frame: `${c.who}_${dir === 'w' ? 'e' : dir}${Math.floor(c.phase || 0) % 5}`, flip: dir === 'w', x: c.x, y: c.y, z: c.z || 0, shadow: shape.person });
        if (c.cone && c.ai?.type === 'guard' && !c.dead) {
            const alarm = c.suspicion > 0.05;
            light({ x: c.x + Math.cos(c.cone.a) * 6, y: c.y + Math.sin(c.cone.a) * 6, z: 9, color: alarm ? TORCH_ALARM : TORCH, radius: c.cone.range * 1.08, intensity: 1.7, a: c.cone.a, cone: c.cone.half, soft: 0.25, shadow: true });
        }
    }

    // Between two ticks of the simulation things are drawn a little further along, so motion is smooth at any refresh rate
    let lag = 0;

    function drawCar(car, time, isPlayer, spark) {
        const c = Object.create(car, { x: { value: car.x + car.vx * lag }, y: { value: car.y + car.vy * lag } });
        const dx = Math.cos(c.a), dy = Math.sin(c.a);
        const off = c.dead || c.disabled > 0;
        const [p1, p2] = paints(c);
        if (c.kind === 'heli') {
            const f = vehicleFrame('heli', c.a), z = 74 + Math.sin(time * 1.3) * 3;
            sprite({ atlas: 'vehicles', frame: f.frame, flip: f.flip, x: c.x, y: c.y, z, p1, p2, sort: 200, shadow: { w: 50, h: 20 } });
            sprite({ atlas: 'vehicles', frame: `rotor_${Math.floor(time * 22) % 4}`, x: c.x, y: c.y, z: z + 20, sort: 201 });
            if (c.light) {
                light({ x: c.light.x, y: c.light.y, z: 60, color: [0.92, 0.96, 1], radius: c.light.r * 1.5, intensity: 1.5, halo: c.light.r * 0.8 });
            }
            return;
        }
        const beacon = BEACONS[c.kind] && c.siren && !off;
        const b = Math.floor(time * 6 + c.id) % 2;
        const f = vehicleFrame(beacon ? `${c.kind}_b${b}` : c.kind, c.a);
        const on = c.lights && !off;
        const drone = c.kind === 'drone';
        const z = (c.z || 0) + (drone ? Math.sin(time * 3 + c.id) * 2 : 0);
        // A knocked-out car sputters; a hurt one flashes
        const glow = off ? (Math.random() < 0.08 ? 0.7 : 0.04) : on ? (c.braking ? 1.7 : 1.15) : beacon ? 1 : 0.05;
        const shell = c.spec.length + 4;
        sprite({ atlas: 'vehicles', frame: f.frame, flip: f.flip, x: c.x, y: c.y, z, p1, p2, glow, shadow: shape.car, sort: z > 4 ? 40 : 0, tint: c.dead ? [0.05, 0.05, 0.08, 0.45] : undefined });
        const nose = c.spec.length / 2 - 2;
        if (on && !drone) {
            const police = c.team === 'police' || c.team === 'voss';
            const range = police ? c.cone.range : isPlayer ? 300 : 170;
            const a = police && c.watching !== false ? c.cone.a : c.a;
            const seen = police && c.sees;
            light({
                x: c.x + dx * nose, y: c.y + dy * nose, z: 8 + (c.z || 0), a, soft: police ? 0.35 : 0.7, shadow: true,
                color: isPlayer ? PLAYER_BEAM : c.team === 'voss' ? COLD : seen ? [1, 0.82, 0.72] : WARM, radius: range * (police ? 1.12 : 1),
                intensity: isPlayer ? 1.7 : police ? 1.5 : 0.95, cone: police ? c.cone.half : 0.36, pair: c.spec.width * 0.62,
            });
            light({ x: c.x - dx * (nose + 3), y: c.y - dy * (nose + 3), z: 6, color: TAIL, radius: c.braking ? 62 : 40, intensity: c.braking ? 1.15 : 0.6 });
        }
        if (isPlayer && c.cargo) {
            const back = c.spec.length > 44 ? c.spec.length * 0.2 : 3;
            sprite({ atlas: 'props', frame: CARGO[c.cargo] ?? 'pickup_box', x: c.x - dx * back, y: c.y - dy * back, z: z + c.spec.height - 1, sort: 12, mains: 0, glow: 1 });
        }
        if (drone && !off) light({ x: c.x, y: c.y, z: 22, color: COLD, radius: 62, intensity: 1.1 });
        if (beacon) light({ x: c.x, y: c.y, z: 18, color: c.kind === 'rook' ? RED : b ? BLUE : RED, radius: 135, intensity: c.kind === 'rook' ? (b ? 1.5 : 0.2) : 1.25 });
        if (off && !c.dead && Math.random() < 0.25) light({ x: c.x, y: c.y, z: 10, color: ELECTRIC, radius: 50, intensity: 1 });
        if (isPlayer && c.boosting) light({ x: c.x - dx * shell * 0.7, y: c.y - dy * shell * 0.7, z: 6, color: GOLD, radius: 74, intensity: 1.3 });
        if (isPlayer && !c.lights) light({ x: c.x, y: c.y, z: 16, color: [0.35, 0.45, 0.8], radius: 60, intensity: 0.35, halo: 1 });
        if (isPlayer && spark > 0) light({ x: c.x, y: c.y, z: 18, color: GOLD, radius: 60 + spark * 70, intensity: 0.7 + spark * 0.9 + Math.sin(time * 30) * 0.15 });
        if (c.tow) {
            // The rope
            const n = Math.max(2, Math.floor(Math.hypot(c.tow.x - c.x, c.tow.y - c.y) / 7));
            const ax = c.x - dx * c.spec.length / 2, ay = c.y - dy * c.spec.length / 2;
            const bx = c.tow.x + Math.cos(c.tow.a) * c.tow.spec.length / 2, by = c.tow.y + Math.sin(c.tow.a) * c.tow.spec.length / 2;
            for (let i = 1; i < n; i++) sprite({ atlas: 'props', frame: 'bollard_light', x: ax + (bx - ax) * i / n, y: ay + (by - ay) * i / n, z: 1, glow: 0, mains: 0 });
        }
    }

    // sim, missions, camera view and a few extras in; a view for renderer.draw out
    view.build = (sim, missions, { time, dt, cam, weather, title = false, sun = 0, size, behind = 0 }) => {
        used = 0; lit = 0; lag = behind;
        view.time = time;
        view.cam = cam;
        view.weather = weather;
        view.gates = sim.gates;
        const p = sim.player;
        const looking = clamp(Math.floor(cam.x / 1024), 0, 8) + clamp(Math.floor(cam.y / 1024), 0, 8) * GRID;
        const R = REGIONS[regionOfBlock(looking % GRID, Math.floor(looking / GRID))];
        const k = Math.min(1, dt * 1.4);
        for (let i = 0; i < 3; i++) { ambient[i] += (R.ambient[i] - ambient[i]) * k; key[i] += (R.key[i] - key[i]) * k; }
        view.region.ambient = ambient; view.region.key = key;
        view.waves = sim.waves;
        for (let i = 0; i < view.power.length; i++) view.power[i] = sim.blocks[i] === LIT && !sim.waves.some((w) => w.block === i) ? 1 - clamp(sun * 1.4 - 0.4, 0, 1) : 0;

        const W = (size?.w ?? 640) / 2 / cam.zoom + 160, H = (size?.h ?? 360) / 2 / cam.zoom + 160;
        const near = (o) => Math.abs(o.x - cam.x) < W && Math.abs(o.y - cam.y) < H;
        if (p && !p.gone && !title) drawCar(p, time, true, missions?.spark ?? 0);
        for (const c of sim.cars) {
            if (c.kind !== 'heli' && !(Math.abs(c.x - cam.x) < W + 160 && Math.abs(c.y - cam.y) < H + 160)) continue;
            if (c.person) drawPerson(c); else drawCar(c, time, false, 0);
        }
        for (const d of sim.peds) {
            if (d.gone || !near(d)) continue;
            const dir = d.dir || 's', jump = d.state === 'cheer' ? Math.abs(Math.sin(time * 9 + d.id)) * 5 : 0;
            sprite({ atlas: 'people', frame: `${d.who}_${dir === 'w' ? 'e' : dir}${Math.floor(d.phase || 0) % 5}`, flip: dir === 'w', x: d.x, y: d.y, z: (d.z || 0) + jump, shadow: shape.person });
            if (d.torch) light({ x: d.x + Math.cos(d.a) * 5, y: d.y + Math.sin(d.a) * 5, z: 9, color: TORCH, radius: 84, intensity: 1, a: d.a, cone: 0.4, soft: 0.7, shadow: true });
        }
        for (const it of sim.items) {
            if (it.gone || it.hidden || !near(it)) continue;
            const n = art.count('props', it.kind);
            const base = it.kind.replace(/_0$/, '');
            const frame = n > 1 ? `${base}_${Math.floor(time * 8 + it.id) % n}` : it.kind;
            const pick = it.kind.startsWith('pickup');
            sprite({ atlas: 'props', frame, x: it.x, y: it.y, z: (it.z || 0) + (pick ? 3 + Math.sin(time * 3 + it.id) * 2 : 0), shadow: shape.item, mains: 0, glow: 1 });
            if (pick) light({ x: it.x, y: it.y + 2, z: 12, color: GOLD, radius: 52, intensity: 0.8 });
            else if (/fire|campfire/.test(it.kind)) light({ x: it.x, y: it.y + 2, z: 14, color: AMBER, radius: 110, intensity: 1.2 + Math.sin(time * 17 + it.id) * 0.2 });
            else if (/voss/.test(it.kind) && !/broken/.test(it.kind)) light({ x: it.x, y: it.y + 4, z: 14, color: COLD, radius: 56, intensity: 0.8 });
        }
        for (const l of missions?.lights ?? []) light({ x: l.x, y: l.y, z: l.z ?? 38, color: key, radius: l.r * 1.25, intensity: 1.1, shadow: true });

        sprites.length = Math.max(used, sprites.length);
        view.sprites = sprites.slice(0, used);
        view.lights = lights.slice(0, lit);
        view.goals = title ? [] : missions?.goals ?? [];
        const trail = title ? null : missions?.trail;
        view.trail = trail && trail.length > 1 ? trail : null;
        const dark = missions?.dark;
        view.dark = null;
        if (dark && p) {
            // With a good lead its fringe licks the edge of the screen, whatever shape that has; from there it comes closer
            const c = -Math.cos(dark.a), s = -Math.sin(dark.a);
            const hw = (size?.w ?? 640) / 2 / cam.zoom, hh = (size?.h ?? 360) / 2 / cam.zoom;
            const edge = Math.max(40, Math.min(c ? (cam.x + Math.sign(c) * hw - p.x) / c : 1e9, s ? (cam.y + Math.sign(s) * hh - p.y) / s : 1e9));
            const back = 64 + edge * Math.min(1.5, dark.gap / 460);
            view.dark = { x: p.x + c * back, y: p.y + s * back, a: dark.a, edge: dark.edge, kind: dark.what ?? 'dark' };
        }
        view.focus = title || !p ? null : { x: p.x + p.vx * lag, y: p.y + p.vy * lag };
        return view;
    };
    return view;
}

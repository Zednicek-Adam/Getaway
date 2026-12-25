// A room and everybody in it, turned into sprites, lights and cones of sight.
import { TILE } from '../core/constants.js';
import { SIGHT } from '../core/foot/guards.js';
import { CAMERA } from '../core/foot/sim.js';
import { FURN, DOORS, WALL_Z, COUNTER_Z } from '../gfx/interior.js';
import { createPeople } from '../gfx/people.js';
import { rgb, shade, withA, R, O, L, P, draw } from '../gfx/px.js';
import { createStage, RED, clamp } from './stage.js';

const TORCH = [0.92, 0.84, 0.5], WARY = [1, 0.55, 0.14], HOT = [1, 0.2, 0.15], WATCH = [0.4, 0.75, 0.9];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const own = (hex) => withA(rgb(hex), 253), D = rgb('#121317');
// Marks over heads: small, plain, and only when they say something
const bar = (n) => [R(-6, -1.5, 12, 3, D), R(-5.4, -0.9, 10.8, 1.8, rgb('#3a3a3a')), R(-5.4, -0.9, 10.8 * n / 8, 1.8, own(n > 5 ? '#e0532f' : n > 2 ? '#e39a3a' : '#cfc394'))];
const MARKS = {
    spot: [R(-1.6, -5, 3.2, 6.4, D), R(-1.6, 1.6, 3.2, 3.2, D), R(-0.9, -4.3, 1.8, 5, own('#ef4a30')), R(-0.9, 2.3, 1.8, 1.8, own('#ef4a30'))],
    huh: [P([[-3, -4.6], [3, -4.6], [3.4, 0], [0.8, 1], [0.8, 4.4], [-1, 4.4], [-1, 0], [1, -1], [1, -3], [-3, -2.4]], own('#e39a3a'))],
    radio: [R(-2.4, -3, 4.8, 7, D, 0.6), R(-1.8, -2.4, 3.6, 5.8, own('#ef4a30')), R(1, -6, 1, 3.4, D)],
    zz: [R(-2.4, -2.4, 4.8, 1.2, own('#8fa0ad')), L([2, -2], [-2, 2], 1.3, own('#8fa0ad')), R(-2.4, 1.4, 4.8, 1.2, own('#8fa0ad'))],
};
const CORNER = own('#e8b04c');
const TARGET = (k) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [R(a < 0 ? -k : k - 4, b * k - (b > 0 ? 1.2 : 0), 4, 1.2, CORNER), R(a * k - (a > 0 ? 1.2 : 0), b < 0 ? -k : k - 4, 1.2, 4, CORNER)]);

export function createFootView(art) {
    const stage = createStage(art, 1), { view, sprite, light, sight } = stage;
    const person = createPeople(art), put = (o) => sprite(o);
    const flat = (name, shapes, size, x, y, z = 1, o = {}) => sprite({ x, y, z, sort: 0.4, f: art.shapes(name, shapes, size, o.a ?? 0), ...o });
    let shut = '', of = null;

    // Closed doors stop light and looks
    function doors(sim, world) {
        const key = sim.doors.map((d) => (d.open > 0.4 ? 1 : 0)).join('');
        if (key === shut && of === world) return;
        shut = key; of = world;
        const { w, d } = world.height;
        for (const q of sim.doors) {
            if (q.kind === 'gate') continue;
            for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (q.across ? j > 2 && j < 6 : i > 2 && i < 6) d[(q.ty * 8 + j) * w + q.tx * 8 + i] = q.open > 0.4 ? 0 : WALL_Z;
        }
        world.changed = true;
    }
    function door(d, room, time) {
        const kind = d.kind === 'vault' ? 'vault' : room.doorLook?.[d.kind] ?? d.kind, [c, t] = DOORS[kind] ?? DOORS.door, k = Math.round(d.open * 6) / 6;
        const turn = (d.across ? 0 : Math.PI / 2) + (kind === 'gate' ? 0 : -k * Math.PI / 2), slide = kind === 'gate' ? k * 13 : 0;
        const hx = d.x + (d.across ? -8 : 0), hy = d.y + (d.across ? 0 : -8);
        const shapes = kind === 'vault' ? [R(0, -3.4, 16, 6.8, D), R(0.6, -2.8, 14.8, 5.6, rgb(c)), R(3, -1, 10, 2, shade(rgb(c), 1.25)), O(8, 0, 2, 2, D)]
            : kind === 'gate' ? Array.from({ length: 6 }, (_, i) => R(0.6 + i * 2.8, -1, 1.5, 2, rgb('#6d7378')))
            : [R(0, -t / 2 - 0.6, 16, t + 1.2, D), R(0.5, -t / 2, 15, t, rgb(c)), R(12, -t / 2 - 0.6, 1.6, t + 1.2, rgb('#b9b0a0'))];
        for (const z of [1, 4, 7, 10, 13, 16]) sprite({ x: hx + (d.across ? slide : 0), y: hy + (d.across ? 0 : slide), z, sort: 0.3, f: art.shapes(`door_${kind}`, shapes, 37, turn) });
        if ((kind === 'locked' || kind === 'gate') && !d.open) light({ x: d.x, y: d.y + (d.across ? 7 : 0), z: 9, c: d.unlocked ? [0.35, 0.9, 0.45] : RED, r: 20, k: 0.5, shadow: false });
        if (d.drill && !d.opening && d.open === 0) {
            const { jam } = d.drill, x = d.x - (d.across ? 0 : 12), y = d.y + (d.across ? 12 : 0), a = d.across ? -Math.PI / 2 : 0;
            sprite({ x: x + (jam ? 0 : Math.sin(time * 70) * 0.5), y, z: 8, sort: 2, f: art.shapes('drill', [R(-7, -3, 10, 6, D, 1), R(-6.4, -2.4, 8.8, 4.8, rgb('#a5702f')), R(3, -1, 6, 2, rgb('#8a9095')), R(-5, -5, 2, 10, rgb('#33373c'))], 21, a) });
            light({ x, y, z: 9, c: jam ? RED : [1, 0.7, 0.3], r: jam ? 34 : 40, k: jam ? 0.9 * (Math.floor(time * 4) % 2) : 0.4 + 0.5 * Math.random(), shadow: false });
        }
    }
    function thing(sim, t, time) {
        const f = FURN[t.kind] ?? FURN[typeof t.frame === 'string' ? t.frame : ''], loose = t.touch || ['bag', 'take', 'wear', 'pocket', 'heal'].includes(t.use), z = (t.touch ? (Math.sin(time * 4) > 0 ? 1 : 0) : 0);
        if (t.kind === 'plant') {
            const v = (t.tx * 3 + t.ty) % 4;
            flat('pot', [O(0, 0, 3.6, 3.6, D), O(0, 0, 2.9, 2.9, rgb('#6b4a38'))], 9, t.x, t.y, 2);
            sprite({ x: t.x, y: t.y, z: 6, sort: 0.6, f: art.tree('palm', 6, v, false) }); sprite({ x: t.x, y: t.y, z: 10, sort: 0.6, f: art.tree('palm', 6, v, true) });
            return;
        }
        if (t.kind === 'poster') { const dug = sim.memory?.dug >= 1 || sim.use?.what === 'dig', g = dug ? FURN.hole : f; flat(dug ? 'hole' : 'poster', g.s, 15, t.x, t.y - 7, g.z); return; }
        if (!f) return;
        if (f.b) {
            // The box itself belongs to the building. What changes about it lies on top
            if (t.done && ['safe', 'deposit', 'cabinet', 'locker'].includes(t.kind)) { flat('hollow', [R(-5, -1.6, 10, 5, D), R(-4, -0.6, 8, 3, rgb('#050506')), R(-6, 3.4, 3, 6, rgb('#5f666c'))], 21, t.x, t.y, f.b[2], { sort: 0.5 }); }
            if (t.kind === 'console' && !sim.camerasOff && sim.lights) light({ x: t.x, y: t.y + 9, z: 9, c: [0.45, 0.8, 0.9], r: 30, k: 0.45, shadow: false });
            if (t.kind === 'vending' && sim.lights) light({ x: t.x, y: t.y + 9, z: 8, c: [0.85, 0.9, 1], r: 26, k: 0.4, shadow: false });
        } else flat(`${t.kind}${t.done && f.open ? '_o' : ''}`, t.done && f.open ? f.open : f.s, 21, t.x, t.y, (f.on ?? f.z ?? 1) + z, { sort: f.on ? 1 : loose ? 0.45 : 0.4, a: t.a ?? 0 });
        if (loose && !t.done) light({ x: t.x, y: t.y, z: 6, c: t.key ? RED : [1, 0.82, 0.45], r: 20, k: 0.4 + 0.12 * Math.sin(time * 5 + t.x), shadow: false });
        if (t.kind === 'lamp' && sim.lights) light({ x: t.x, y: t.y, z: 13, c: [1, 0.8, 0.5], r: 70, k: 0.6 });
        if (t.light && (sim.lights || t.light.own)) light({ x: t.x, y: t.y + 5, z: 11, c: t.light.color, r: t.light.radius ?? 60, k: (t.light.k ?? 0.7) * 0.5, shadow: false });
    }

    return {
        stage,
        // o: {time, cam, world, target, car}
        build(sim, o) {
            const { time, world } = o, p = sim.player, { room } = sim;
            stage.begin();
            doors(sim, world);
            const night = room.shade !== undefined ? 1 : 1, lit = sim.lights ? sim.glow ?? 1 : 0, tone = room.tone ?? [1, 0.96, 0.88], k = sim.lights ? (sim.shade ?? room.shade ?? 0.9) * 0.56 * night : 0;
            Object.assign(view, { time, cam: { ...o.cam }, weather: null, sun: 0, high: 300, lean: 0.12, vignette: 0.45, lamps: lit * (sim.shade ?? 1), room: sim.lights ? tone.map((v) => v * k) : [0.2, 0.25, 0.36] });
            const mark = (g, name, lift = 0, shapes = MARKS[name]) => sprite({ x: g.x, y: g.y - 11 - lift, z: 15, sort: 90, f: art.shapes(`mark_${name}`, shapes, 15) });
            // A picture is only there when it is wanted: marks do not turn, so they share one angle
            for (const t of sim.things) {
                if (t.kind === 'car') { stage.car({ kind: room.vehicle ?? o.car?.kind ?? 'estate', paint1: room.vehicle ? undefined : o.car?.paint1, paint2: room.vehicle ? undefined : o.car?.paint2, x: t.x, y: t.y, a: t.a ?? 0, mine: true, brake: true, reach: 120 }); continue; }
                if (!t.hidden) thing(sim, t, time);
            }
            for (const d of sim.doors) door(d, room, time);
            for (const b of sim.beams) {
                for (const [x, y] of [[b.x0, b.y0], [b.x1, b.wide ? b.y0 : b.y1]]) flat('emit', [R(-2, -2, 4, 4, D), R(-1, -1, 2, 2, own('#ef4a30'))], 7, x, y, 7, { sort: 3 });
                if (!b.on) continue;
                const n = Math.ceil((b.wide ? b.x1 - b.x0 : b.y1 - b.y0) / 16);
                for (let i = 0; i < n; i++) {
                    const x = b.wide ? b.x0 + (i + 0.5) * 16 : b.x0, y = b.wide ? b.y0 : b.y0 + (i + 0.5) * 16;
                    flat('beam', [R(-8, -0.5, 16, 1, own('#ff5a3c'))], 17, x, y, 7, { sort: 3, a: b.wide ? 0 : Math.PI / 2 });
                    light({ x, y, z: 6, c: RED, r: 17, k: 0.6, shadow: false });
                }
            }
            for (const b of sim.beacons) { light({ x: b.x, y: b.y, z: 40, c: [1, 0.96, 0.8], r: b.r, k: 1.1, shadow: false }); sight({ x: b.x, y: b.y, r: b.r, c: TORCH, k: 0.6 }); }
            for (const c of sim.cameras) {
                sprite({ x: c.x + Math.cos(c.a0) * 7, y: c.y + Math.sin(c.a0) * 7, z: 15, sort: 6, glow: c.off ? 0 : 1, f: art.shapes('camera', [R(-4, -1.4, 5, 2.8, D), R(-3, -2.2, 6, 4.4, rgb('#8a9095'), 0.6), R(2.6, -1.2, 1.6, 2.4, own('#ef4a30'))], 13, c.a) });
                if (!c.off) sight({ x: c.x + Math.cos(c.a0) * 9, y: c.y + Math.sin(c.a0) * 9, r: CAMERA.range, a: c.a, cone: CAMERA.half, c: mix(WATCH, HOT, c.sus), k: 1 });
            }

            // ---- people
            const step = (g) => (g.phase ? Math.floor(g.phase - 1) % 4 : 0);
            for (const g of sim.guards) {
                if (g.carried || g.gone) continue;
                if (g.state === 'down' || g.state === 'dead') {
                    if (g.state === 'dead') flat(`blood${g.id % 2}`, [O(-1, 1, 7, 5, rgb('#4a1713')), O(4, -2, 4, 3.4, rgb('#4a1713')), O(-6, 4, 2, 1.6, rgb('#4a1713'))], 21, g.x, g.y, 0, { a: g.id });
                    person(put, { who: g.who, pose: 'down', x: g.x, y: g.y, a: (g.a ?? 0) + Math.PI + g.id });
                    if (g.state === 'down') mark(g, g.sleep < 9 ? 'huh' : 'zz', Math.floor(time * 2) % 2 - 2);
                    continue;
                }
                const alert = g.state === 'alert', armed = g.kind !== 'warden' && alert && g.radio <= 0, range = alert || sim.alarm ? SIGHT.alarm : sim.crew.range(g);
                person(put, { who: g.who, pose: armed ? 'aim' : 'walk', x: g.x + (g.stun > 0 ? Math.sin(time * 50) : 0), y: g.y, a: g.look, step: step(g) });
                sight({ x: g.x, y: g.y, r: range, a: g.look, cone: alert ? 0.6 : SIGHT.half, c: alert ? HOT : mix(TORCH, WARY, clamp(g.sus * 2, 0, 1)), k: alert ? 0.7 : 1 });
                if (!sim.lights) light({ x: g.x + Math.cos(g.look) * 5, y: g.y + Math.sin(g.look) * 5, z: 9, a: g.look, cone: 0.5, r: range, c: [1, 0.95, 0.8], k: 0.8 });
                if (g.flash > 0) light({ x: g.x + Math.cos(g.look) * 12, y: g.y + Math.sin(g.look) * 12, z: 10, c: [1, 0.8, 0.45], r: 80, k: 1.6 });
                if (alert && g.radio > 0) mark(g, Math.floor(time * 7) % 2 ? 'radio' : 'spot');
                else if (alert) { if (!sim.alarm || g.lost > 1) mark(g, 'spot'); } else if (g.sus > 0.02) { const n = Math.min(8, Math.ceil(g.sus * 8)); mark(g, `see${n}`, 0, bar(n)); } else if (g.state === 'curious') mark(g, 'huh');
            }
            for (const c of sim.civs) {
                if (c.state === 'gone') continue;
                person(put, { who: c.who, pose: c.state === 'down' ? 'cower' : 'walk', x: c.x, y: c.y, a: c.a, step: step(c) });
                if (c.state === 'run') mark(c, 'spot');
                else if (c.state === 'down' && c.fear < 0.4 && !sim.alarm) { const n = Math.min(8, Math.max(1, Math.round((1 - c.fear / 0.4) * 8))); mark(c, `see${n}`, -4, bar(n)); }
            }

            if (!p.hidden) {
                const load = sim.carry.filter((c) => c.kind !== 'body'), body = sim.carry.find((c) => c.kind === 'body'), dx = Math.cos(p.a), dy = Math.sin(p.a);
                if (body) person(put, { who: body.guard.who, pose: 'down', x: p.x - dx * 13, y: p.y - dy * 13, a: p.a });
                const pose = p.swing > 0 ? 'hit' : p.shot > 0 || sim.gun && sim.alarm && !load.length && !sim.use ? 'aim' : sim.use || sim.pick ? 'work' : 'walk';
                person(put, { who: p.look, pose, x: p.x, y: p.y, a: p.a, step: step(p), tint: sim.safe > 0 && Math.floor(time * 14) % 2 ? [1, 1, 1, 0.55] : undefined });
                load.forEach((c, i) => sprite({ x: p.x - dx * (4.5 + i * 2), y: p.y - dy * (4.5 + i * 2), z: 8 + i * 3, sort: 0.9, f: art.shapes(`load_${c.kind}`, FURN[c.kind]?.s ?? FURN.bag.s, 17, p.a + Math.PI / 2) }));
                light({ x: p.x, y: p.y, z: 12, c: [0.85, 0.9, 1], r: 46, k: sim.lights ? 0.2 : 0.45, shadow: false });
                if (p.shot > 0.08) light({ x: p.x + dx * 13, y: p.y + dy * 13, z: 10, c: [1, 0.85, 0.5], r: 100, k: 1.8 });
            } else if (Math.floor(time * 2) % 2) sprite({ x: p.hidden.x, y: p.hidden.y - 12, z: 15, sort: 90, f: art.shapes('mark_you', [P([[-3, -2], [3, -2], [0, 2.4]], own('#e8dcc0'))], 9) });
            for (const b of sim.bullets) {
                flat('bullet', [R(-4, -0.6, 8, 1.2, own('#ffe0a0'))], 9, b.x, b.y, 8, { sort: 5, a: Math.atan2(b.vy, b.vx) });
                light({ x: b.x, y: b.y, z: 9, c: b.mine ? [1, 0.85, 0.5] : HOT, r: 30, k: 0.8, shadow: false });
            }
            if (sim.alarm) view.room = mix(view.room, [0.62, 0.2, 0.17], 0.22 + 0.2 * Math.sin(time * 6));
            if (o.target) {
                const t = o.target, q = Math.round(Math.sin(time * 5)), r = Math.round((t.r ?? 11) + q);
                sprite({ x: t.x, y: t.y, z: t.lift ? 12 : 1, sort: 30, f: art.shapes(`target_${r}`, TARGET(r), r * 2 + 5) });
            }
            for (const l of art.renderer.fx.lights) light(l);
            return view;
        },
    };
}
void TILE; void COUNTER_Z; void draw;

// Where the marker should be: what the room says comes next, or the way out with your arms full
export function footTarget(sim) {
    const t = sim.target();
    if (!t) return null;
    if (t.on === 'exit') return { x: t.x, y: t.y, r: 12 };
    if (t.on === 'thing') return { x: t.x, y: t.y, r: t.o.solid ? 12 : 9 };
    if (t.on === 'who') return { x: t.x, y: t.y, r: 11, lift: true };
    return { x: t.x, y: t.y, r: 12 };
}

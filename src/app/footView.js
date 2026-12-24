// Turns a room and everybody in it into a picture.
import { TILE } from '../core/constants.js';
import { SIGHT } from '../core/foot/guards.js';
import { RED, clamp } from './stage.js';

const LOOKS = { desk: 2, shelf: 2, vending: 2, sofa: 2 };     // things drawn in more than one way
const TORCH = [1, 0.94, 0.78], WARY = [1, 0.72, 0.25], HOT = [1, 0.22, 0.16];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const TALL = 24, LOW = 7;
const MARK = 25;                                            // how high over the feet a mark floats

export function createFootView(stage) {
    const { view, sprite, light } = stage;
    const power = new Float32Array(81);
    const inside = (frame, x, y, o) => sprite({ atlas: 'inside', frame, x, y, ...o });

    function frameOf(sim, t) {
        if (t.frame) return typeof t.frame === 'function' ? t.frame(sim, t) : t.frame;
        if (t.done && ['safe', 'till', 'deposit', 'cabinet'].includes(t.kind)) return `${t.kind}_open`;
        if (t.kind === 'console') return sim.camerasOff ? 'console_off' : 'console';
        if (t.kind === 'fuse') return sim.lights ? 'fuse' : 'fuse_off';
        const v = LOOKS[t.kind] ? (t.tx * 7 + t.ty * 3) % LOOKS[t.kind] : 0;
        return v ? `${t.kind}_v${v}` : t.kind;
    }

    // o: {time, cam, weather, size, target: {x, y} the thing to go for next, car, title}
    function build(sim, o) {
        const { time } = o, p = sim.player, { room } = sim;
        stage.begin();
        const bob = Math.sin(time * 4) > 0 ? 1 : 0;

        for (const t of sim.things) {
            if (t.kind === 'car') {
                stage.car({ kind: room.vehicle ?? o.car?.kind ?? 'wren', paint1: room.vehicle ? undefined : o.car?.paint1, paint2: room.vehicle ? undefined : o.car?.paint2, x: t.x, y: t.y, a: t.a ?? 0, mine: true, brake: true, reach: 150 }, time);
                continue;
            }
            if (t.hidden) continue;
            const loose = t.touch || t.use === 'bag' || t.use === 'take' || t.use === 'wear';
            const onCounter = t.kind === 'till';
            inside(frameOf(sim, t), t.x, t.y, {
                z: t.touch ? bob : 0, sort: onCounter ? 9 : t.sort ?? 0, block: 0, mains: sim.lights ? 1 : 0,
                shadow: loose ? { w: 11, h: 5 } : t.solid && !onCounter ? { w: 17, h: 9 } : undefined, box: t.solid && !onCounter && t.kind !== 'rope' ? { l: 7, w: 5, h: t.tall ? TALL : LOW } : undefined,
            });
            if (loose && !t.done) light({ x: t.x, y: t.y + 3, z: 9, color: t.key ? RED : [1, 0.8, 0.35], radius: 30, intensity: 0.5 + 0.12 * Math.sin(time * 5 + t.x) });
            if (t.kind === 'lamp') light({ x: t.x, y: t.y, z: 20, color: [1, 0.78, 0.45], radius: 90, intensity: sim.lights ? 0.8 : 0, shadow: true, halo: 6 });
            if (t.light && (sim.lights || t.light.own)) light({ x: t.x, y: t.y + 4, z: 14, color: t.light.color, radius: t.light.radius ?? 60, intensity: t.light.k ?? 0.7 });
            if (t.kind === 'console' && !sim.camerasOff && sim.lights) light({ x: t.x, y: t.y + 8, z: 12, color: [0.4, 0.9, 1], radius: 40, intensity: 0.5 });
        }

        for (const d of sim.doors) {
            const k = d.open <= 0.02 ? 0 : d.open < 0.4 ? 1 : d.open < 0.8 ? 2 : 3;
            const kind = d.kind === 'vault' ? 'vault' : room.doorLook?.[d.kind] ?? d.kind;
            const base = (d.ty + 1) * TILE - 1;
            const shut = d.open < 0.5 && kind !== 'gate';
            inside(`d_${kind}_${d.across ? 'h' : 'v'}_${k}`, d.x, base, { glow: 1, mains: 1, box: shut ? { l: d.across ? 8 : 3, w: d.across ? 3 : 8, h: 38, y: -7 } : { l: 0, w: 0, h: 0 } });
            if ((kind === 'locked' || kind === 'gate') && !d.open) light({ x: d.x + (d.across ? 6 : 0), y: base + 2, z: 12, color: d.unlocked ? [0.35, 1, 0.45] : RED, radius: 24, intensity: 0.55 });
            if (d.drill && !d.opening && d.open === 0) {
                const jam = d.drill.jam, x = d.x - (d.across ? 2 : 14), y = d.across ? base + 9 : d.y + 4;
                inside(jam ? 'drill_jam' : `drill_${Math.floor(time * 24) % 2}`, x, y, { sort: 6 });
                light({ x: x + 6, y, z: 8, color: jam ? RED : [1, 0.7, 0.3], radius: jam ? 40 : 46, intensity: jam ? 0.9 * (Math.floor(time * 4) % 2) : 0.6 + 0.5 * Math.random() });
            }
        }

        for (const b of sim.beams) {
            const n = Math.round((b.wide ? b.x1 - b.x0 : b.y1 - b.y0) / TILE);
            inside(b.wide ? 'emit_h' : 'emit_v', b.x0, b.wide ? b.y0 + 5 : b.y0 + 3, {});
            inside(b.wide ? 'emit_h' : 'emit_v', b.x1, b.wide ? b.y0 + 5 : b.y1 + 3, {});
            if (!b.on) continue;
            for (let k = 0; k < n; k++) {
                const x = b.wide ? b.x0 + (k + 0.5) * TILE : b.x0, y = b.wide ? b.y0 + 5 : b.y0 + (k + 0.5) * TILE + 5;
                inside(b.wide ? 'beam_h' : 'beam_v', x, y, { glow: 1 });
                light({ x, y: y - 2, z: 6, color: RED, radius: 26, intensity: 0.6, halo: 3 });
            }
        }

        for (const b of sim.beacons) {
            light({ x: b.x, y: b.y, z: 40, color: [1, 0.97, 0.85], radius: b.r * 1.5, intensity: 1.5 });
            light({ x: b.x, y: b.y, z: 12, color: [1, 0.97, 0.85], radius: b.r * 1.15, intensity: 2.6 });
        }

        for (const c of sim.cameras) {
            const way = Math.abs(Math.cos(c.a0)) > 0.7 ? 'e' : Math.sin(c.a0) > 0 ? 's' : 'n', dy = way === 's' ? 22 : way === 'e' ? 14 : -2;
            inside(`camera_${way}`, c.x, c.y + dy, { flip: Math.cos(c.a0) < -0.7, glow: c.off ? 0 : 1 });
            if (!c.off) light({ x: c.x + Math.cos(c.a0) * 7, y: c.y + Math.sin(c.a0) * 9, z: 16, a: c.a, cone: 0.42, soft: 0.25, shadow: true, radius: 142, color: mix([1, 0.35, 0.4], HOT, c.sus), intensity: 0.55 + c.sus * 1.2 });
        }

        // ---- people
        const mark = (g, frame, lift = 0) => inside(frame, g.x, g.y, { z: MARK + (g.kind === 'heavy' ? 4 : 0) + lift, sort: 300 });
        for (const g of sim.guards) {
            if (g.carried || g.gone) continue;
            const out = g.state === 'down' || g.state === 'dead';
            if (out) {
                if (g.state === 'dead') inside(`blood_${g.id % 2}`, g.x, g.y + 1, { sort: -30 });
                stage.person({ who: g.who, pose: 'down', flip: g.id % 2 === 0, x: g.x, y: g.y, z: Math.round((1 - (g.fall ?? 1)) * 6), sort: -4 });
                if (g.state === 'down') {
                    if (g.sleep < 9) inside(`stars_${Math.floor(time * 6) % 2}`, g.x, g.y, { z: 9, sort: 30 });
                    else mark(g, `mark_z${Math.floor(time * 1.6) % 2}`, -14);
                }
                continue;
            }
            const armed = g.kind !== 'warden' && (g.state === 'alert' && g.radio <= 0);
            stage.person({ who: g.who, pose: g.stun > 0 ? undefined : armed ? 'aim' : undefined, x: g.x + (g.stun > 0 ? Math.sin(time * 50) : 0), y: g.y, dir: g.dir, phase: g.phase });
            const alert = g.state === 'alert', range = alert || sim.alarm ? SIGHT.alarm : sim.crew.range(g);
            light({ x: g.x + Math.cos(g.look) * 5, y: g.y + Math.sin(g.look) * 4, z: 15, a: g.look, cone: alert ? 0.6 : SIGHT.half, soft: 0.22, shadow: true, radius: range * 1.16, color: alert ? HOT : mix(TORCH, WARY, clamp(g.sus * 1.5, 0, 1)), intensity: alert ? 1.6 : 1.7 });
            if (g.flash > 0) light({ x: g.x + Math.cos(g.look) * 12, y: g.y + Math.sin(g.look) * 10, z: 12, color: [1, 0.8, 0.45], radius: 80, intensity: 2 });
            if (alert && g.radio > 0) mark(g, Math.floor(time * 7) % 2 ? 'mark_radio' : 'mark_spot');
            else if (alert) { if (!sim.alarm || g.lost > 1) mark(g, 'mark_spot'); } else if (g.sus > 0.02) mark(g, `see_${Math.min(8, Math.ceil(g.sus * 8))}`);
            else if (g.state === 'curious') mark(g, 'mark_huh', bob);
        }
        for (const c of sim.civs) {
            if (c.state === 'gone') continue;
            stage.person({ who: c.who, pose: c.state === 'down' ? 'cower' : undefined, x: c.x, y: c.y, dir: c.dir, phase: c.phase });
            if (c.state === 'run') mark(c, 'mark_spot');
            else if (c.state === 'down' && c.fear < 0.4 && !sim.alarm) mark(c, `see_${Math.min(8, Math.round((1 - c.fear / 0.4) * 8))}`, -6);
        }

        if (!p.hidden) {
            const blink = sim.safe > 0 && Math.floor(time * 14) % 2;
            const load = sim.carry.find((c) => c.kind !== 'body'), body = sim.carry.find((c) => c.kind === 'body');
            const dx = Math.cos(p.a), dy = Math.sin(p.a);
            if (body) stage.person({ who: body.guard.who, pose: 'down', flip: dx > 0, x: p.x - dx * 11, y: p.y - dy * 7 + 2, sort: -3 });
            stage.person({ who: p.look, pose: p.swing > 0 ? 'hit' : p.shot > 0 || sim.gun && sim.alarm && !load && !sim.use ? 'aim' : undefined, x: p.x, y: p.y, dir: p.dir, phase: p.phase, tint: blink ? [1, 1, 1, 0.75] : undefined, mine: true });
            if (load) sim.carry.filter((c) => c.kind !== 'body').forEach((c, i) => inside(c.kind === 'gold' ? 'carry_gold' : 'carry_bag', p.x - (p.dir === 'e' ? 5 : p.dir === 'w' ? -5 : 0) + i * 3, p.y, { z: 2 + i * 4, sort: p.dir === 's' ? -0.6 : 0.6 }));
            light({ x: p.x, y: p.y + 2, z: 14, color: [0.75, 0.85, 1], radius: 62, intensity: sim.lights ? 0.32 : 0.5 });
            if (p.shot > 0.08) light({ x: p.x + dx * 13, y: p.y + dy * 11, z: 12, color: [1, 0.85, 0.5], radius: 100, intensity: 2.4 });
        } else if (Math.floor(time * 2) % 2) mark(p.hidden, 'mark_huh', 2);

        for (const b of sim.bullets) {
            inside(b.mine ? 'bullet' : 'bullet_hot', b.x, b.y, { z: 7, sort: 12 });
            light({ x: b.x, y: b.y, z: 9, color: b.mine ? [1, 0.85, 0.5] : HOT, radius: 34, intensity: 0.9, halo: 4 });
        }

        if (sim.alarm) {
            // The whole place turns with the alarm
            const k = 0.5 + 0.5 * Math.sin(time * 7);
            light({ x: p.x, y: p.y - 60, z: 60, color: RED, radius: 330, intensity: 0.26 * k });
        }

        power.fill(sim.lights ? sim.glow : 0);
        view.time = time;
        view.cam = o.cam;
        view.region = room.look3 ?? { ambient: sim.lights ? sim.ambient ?? room.ambient ?? [0.15, 0.14, 0.2] : [0.05, 0.06, 0.12], key: [1, 0.8, 0.5], grade: room.grade };
        view.weather = o.weather ?? null;
        view.power = power;
        view.waves = [];
        view.gates = null;
        view.focus = p.hidden ? { x: p.x, y: p.y } : { x: p.x, y: p.y };
        view.trail = null;
        view.turns = [];
        view.flat = true;
        if (o.target) inside('arrow_out', o.target.x, o.target.y, { z: (o.target.lift ?? 20) + Math.round(Math.sin(time * 5) * 2), sort: 200, glow: 1 });
        view.goals = o.target ? [{ x: o.target.x, y: o.target.y + 3, r: o.target.r ?? 11, kind: o.target.kind ?? 'pick' }] : [];
        return stage.end();
    }
    return { build };
}

// Where the arrow should point: what the room says comes next, or the way out with your arms full
export function footTarget(sim) {
    const t = sim.target();
    if (!t) return null;
    if (t.on === 'exit') return { x: t.x, y: t.y, kind: 'go', r: 12 };
    if (t.on === 'thing') return { x: t.x, y: t.y + (t.o.solid ? 6 : 0), r: t.o.solid ? 14 : 10 };
    if (t.on === 'door') return { x: t.x, y: t.y + (t.o.across ? 10 : 0), r: 13 };
    return { x: t.x, y: t.y, r: 13, kind: t.on === 'who' ? 'pick' : 'go', lift: t.on === 'who' ? 34 : undefined };
}

// The streets as a picture: the state of the city sim in, sprites and lights out.
import { REGIONS } from '../content/regions.js';
import { CELL, CELLS, DISTRICT, DX, DY, centre } from '../core/constants.js';
import { RAIL_ROW } from '../core/city/plan.js';
import { BLOCK, LAID, PICKUPS, pickup } from '../gfx/sprites.js';
import { rgb, R, P, O, L, withA } from '../gfx/px.js';
import { K } from '../gfx/world.js';
import { createStage, clamp, BLUE, RED, COLD } from './stage.js';

export const regionAt = (x, y) => REGIONS.find((r) => r.rx === clamp(Math.floor(x / CELL / DISTRICT), 0, 2) && r.ry === clamp(Math.floor(y / CELL / DISTRICT), 0, 2)) ?? REGIONS[0];
const own = (hex) => withA(rgb(hex), 253);
const DASH = [R(-3, -0.8, 6, 1.6, own('#c8923c'))], ARROW = [P([[-2, -4], [3, 0], [-2, 4], [-3.6, 4], [0.6, 0], [-3.6, -4]], own('#e8dcc0'))];
const ROTOR = [L([-19, 0], [19, 0], 1.6, rgb('#5d6167')), L([0, -19], [0, 19], 1.6, rgb('#5d6167'))];
const MARK = [R(-13, -13, 8, 1.4, own('#e8b04c')), R(-13, -13, 1.4, 8, own('#e8b04c')), R(5, -13, 8, 1.4, own('#e8b04c')), R(11.6, -13, 1.4, 8, own('#e8b04c')), R(-13, 11.6, 8, 1.4, own('#e8b04c')), R(-13, 5, 1.4, 8, own('#e8b04c')), R(5, 11.6, 8, 1.4, own('#e8b04c')), R(11.6, 5, 1.4, 8, own('#e8b04c'))];
const SIDE = [R(-9, -9, 5, 1.2, own('#8fa9b8')), R(-9, -9, 1.2, 5, own('#8fa9b8')), R(4, -9, 5, 1.2, own('#8fa9b8')), R(7.8, -9, 1.2, 5, own('#8fa9b8')), R(-9, 7.8, 5, 1.2, own('#8fa9b8')), R(-9, 4, 1.2, 5, own('#8fa9b8')), R(4, 7.8, 5, 1.2, own('#8fa9b8')), R(7.8, 4, 1.2, 5, own('#8fa9b8'))];
// A pump in the classic run: a box painted on the road and the thing itself at the kerb
const PAD = [R(-14, -8, 28, 1.3, own('#5f9cc4')), R(-14, 6.7, 28, 1.3, own('#5f9cc4')), R(-14, -8, 1.3, 16, own('#5f9cc4')), R(12.7, -8, 1.3, 16, own('#5f9cc4'))];
const PUMP = [R(-3.6, -2.8, 7.2, 5.6, rgb('#0f1012'), 0.6), R(-2.9, -2.1, 5.8, 4.2, rgb('#a83a22'), 0.4), R(-2, -1.5, 4, 1.6, own('#cfe6f2')), R(2.9, -1.4, 1.6, 0.9, rgb('#26282b'))];
const SHOT = [R(-5, -1.3, 8, 2.6, rgb('#8a8d86'), 0.5), P([[3, -1.6], [6.4, 0], [3, 1.6]], rgb('#a83a22')), R(-7, -0.8, 2.4, 1.6, own('#ffd27a'))];
const RING = [O(0, 0, 13, 13, own('#d24a34')), O(0, 0, 11.6, 11.6, 0)];

export function createCityView(art) {
    const stage = createStage(art, K), { view, sprite, light } = stage;
    const things = { get: (kind) => art.renderer.frame(`pick_${kind}`, () => ({ pic: pickup(kind) })) };

    return {
        stage,
        // cam: in the units of the simulation. behind: seconds since the last tick, so motion is smooth at any refresh rate
        build(sim, { time, cam, weather, sun = 0, size, behind = 0, goals = [], trail = true, extras = [], looks = {}, shots = [] }) {
            stage.begin();
            const p = sim.player, W = size.w / 2 / K + 120, H = size.h / 2 / K + 150;
            Object.assign(view, { time, cam: { ...cam, x: cam.x * K, y: cam.y * K, shake: (cam.shake ?? 0) * K }, weather, sun, room: null, vignette: 0.7 * (1 - sun) });
            const near = (o) => Math.abs(o.x - cam.x) < W && Math.abs(o.y - cam.y) < H;
            const at = (o) => ({ x: o.x + (o.vx || 0) * behind, y: o.y + (o.vy || 0) * behind });
            const lights = sun < 0.6;
            const flat = (f, x, y, o) => sprite({ x: x * K, y: y * K, z: 0, sort: 0.3, f, ...o });

            // ---- the way there, as dashes that wander along the road
            const line = trail && sim.trail.length > 1 ? [{ x: p.x, y: p.y }, ...sim.trail.slice(0, 26).map((c) => ({ x: centre(c.x), y: centre(c.y) }))] : null;
            if (line) {
                let carry = 26 - (time * 14) % 26, left = 24;
                for (let i = 0; i + 1 < line.length; i++) {
                    const a = line[i], b = line[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
                    if (l < 1) continue;
                    while (carry < l && left > 0) { const x = a.x + (b.x - a.x) * carry / l, y = a.y + (b.y - a.y) * carry / l; if (Math.hypot(x - p.x, y - p.y) > 34 && near({ x, y })) flat(art.shapes('dash', DASH, 9, ang), x, y, { glow: 0.75 * Math.min(1, left / 8) }); carry += 26; left--; }
                    carry -= l;
                }
            }
            sim.plans?.().forEach((q, i) => { if (near(q)) flat(art.shapes('turn', ARROW, 13, Math.atan2(DY[q.d], DX[q.d])), q.x + DX[q.d] * 13, q.y + DY[q.d] * 13, { sort: 0.4, glow: i ? 0.6 : 0.95 }); });
            for (const g of goals) {
                if (!near(g)) continue;
                if (g.kind === 'pump') {
                    flat(art.shapes('pad', PAD, 31, g.across ? 0 : Math.PI / 2), g.x, g.y, { sort: 0.35, glow: 0.7 });
                    const dx = g.across ? 0 : 30, dy = g.across ? -30 : 0;
                    flat(art.shapes('pump', PUMP, 11), g.x + dx, g.y + dy, { z: 4, sort: 3 });
                    light({ x: (g.x + dx) * K, y: (g.y + dy) * K, z: 12, r: 42, c: [0.62, 0.84, 1], k: 0.8, shadow: false });
                    continue;
                }
                if (g.kind === 'smash') { flat(art.shapes('ring', RING, 29), g.x, g.y, { sort: 0.4, glow: 0.7 + 0.3 * Math.sin(time * 8) }); continue; }
                const mine = g.kind !== 'side';
                flat(art.shapes(mine ? 'mark' : 'sidemark', mine ? MARK : SIDE, mine ? 29 : 21), g.x, g.y, { sort: 0.4, glow: mine ? 0.75 + 0.25 * Math.sin(time * 4) : 0.6 });
                if (mine) light({ x: g.x * K, y: g.y * K, z: 8, r: 44, c: [1, 0.76, 0.4], k: 0.5 + 0.12 * Math.sin(time * 4), shadow: false });
            }

            // ---- cars
            if (!sim.gone) {
                const armed = sim.bars > 0 && (sim.bars > 2 || Math.floor(time * 8) % 2), hurt = sim.safe > 0 && !sim.busted && Math.floor(time * 14) % 2;
                stage.car({ ...at(p), a: p.a, kind: p.kind, mine: true, paint1: sim.paint?.[0], paint2: sim.paint?.[1], boost: sim.boosting, off: sim.busted, brake: sim.stopped, lights, tint: hurt ? [1, 1, 1, 0.45] : armed ? [0.75, 0.8, 0.85, 0.28] : undefined });
                if (armed) flat(art.shapes('bullbar', [R(-1, -7, 2.4, 14, rgb('#a3a7a8')), R(-3, -6, 2, 2, rgb('#6d7173')), R(-3, 4, 2, 2, rgb('#6d7173'))], 17, p.a), p.x + Math.cos(p.a) * 22, p.y + Math.sin(p.a) * 22, { z: 3, sort: 5 });
            }
            for (const c of sim.cops) if (near(c)) stage.car({ ...at(c), a: c.a, kind: c.kind, id: c.id, siren: c.siren, off: c.stun > 0 || c.dead, wrecked: c.dead, brake: c.stun > 0, lights });
            for (const v of sim.vans) if (near(v)) stage.car({ ...at(v), a: v.a, kind: v.kind, id: v.id, off: v.dead, wrecked: v.dead, lights, tint: v.safe > 0 && Math.floor(time * 14) % 2 ? [1, 1, 1, 0.5] : undefined });
            for (const e of extras) stage.car({ lights, ...e });
            if (sim.heli) {
                const h = sim.heli, a = Math.atan2(h.vy, h.vx), z = 74;
                sprite({ x: h.x * K, y: h.y * K, z, sort: 20, f: art.vehicle('heli', a) });
                sprite({ x: h.x * K, y: h.y * K, z: z + 6, sort: 21, alpha: 0.6, f: art.shapes('rotor', ROTOR, 41, time * 23) });
                light({ x: p.x * K + (h.x - p.x) * K * 0.35, y: p.y * K + (h.y - p.y) * K * 0.35, z: 80, r: 62, c: COLD, k: 1, shadow: false });
            }

            // ---- the train, and the lamps at the crossings
            const t = sim.train;
            if (t) {
                for (let i = 0; i < t.n; i++) { const x = t.head - t.dir * (44 + i * 88) + t.dir * 430 * behind; if (Math.abs(x - cam.x) < W + 60 && Math.abs(t.y - cam.y) < H) stage.car({ x, y: t.y, a: t.dir > 0 ? 0 : Math.PI, kind: i ? 'railcar' : 'loco', lights: !i && lights, reach: 260, sort: 9 }); }
                for (let cx = Math.max(0, Math.floor((cam.x - W) / CELL)); cx <= Math.min(CELLS - 1, (cam.x + W) / CELL); cx++) {
                    if (!sim.crossing(cx) || !t.near(cx)) continue;
                    const on = Math.floor(time * 3) % 2;
                    for (const s of [-1, 1]) light({ x: (centre(cx) + s * 26) * K, y: (centre(RAIL_ROW) + s * 40) * K, z: 12, c: RED, r: 40, k: (s > 0) === !!on ? 1 : 0.08, shadow: false });
                }
            }

            for (const s of shots) {
                flat(art.shapes('shot', SHOT, 17, Math.atan2(DY[s.d], DX[s.d])), s.x, s.y, { z: 6, sort: 6 });
                light({ x: s.x * K, y: s.y * K, z: 8, r: 46, c: [1, 0.72, 0.36], k: 1, shadow: false });
            }

            // ---- what lies on the road
            const item = (kind, x, y, z = 0) => {
                const c = PICKUPS[kind].c;
                sprite({ x: x * K, y: y * K, z: 2 + z, sort: 1, f: things.get(kind) });
                light({ x: x * K, y: y * K, z: 5, r: kind === 'coin' ? 13 : 24, c, k: kind === 'coin' ? 0.42 : 0.6 + 0.1 * Math.sin(time * 3 + x), shadow: false });
            };
            for (const c of sim.coins) if (near(c)) item('coin', c.x, c.y);
            for (const it of sim.items) if (near(it)) {
                const age = sim.time - it.born, fly = it.from && age < 0.45 ? age / 0.45 : 1;
                item(looks[it.kind] ?? it.kind, it.from ? it.from[0] + (it.x - it.from[0]) * fly : it.x, it.from ? it.from[1] + (it.y - it.from[1]) * fly : it.y, Math.sin(fly * Math.PI) * 30 * (fly < 1));
            }
            for (const b of sim.laid) {
                if (looks.laid) { item(looks.laid, b.x, b.y); light({ x: b.x * K, y: b.y * K, z: 8, r: 34, c: RED, k: Math.floor(time * 6) % 2 ? 1 : 0.1 }); } else flat(art.shapes('laid', LAID, 15), b.x, b.y, { z: 1 });
            }
            for (const b of sim.blocks) if (near(b)) {
                for (const s of [-1, 1]) flat(art.shapes('block', BLOCK, 19, b.across ? Math.PI / 2 : 0), b.x + (b.across ? 0 : s * 13), b.y + (b.across ? s * 13 : 0), { z: 3, sort: 2 });
                light({ x: b.x * K, y: b.y * K, z: 10, c: Math.floor(time * 5) % 2 ? BLUE : RED, r: 70, k: 0.8 });
            }
            for (const l of art.renderer.fx.lights) light(l);
            return view;
        },
    };
}

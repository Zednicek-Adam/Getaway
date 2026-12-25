// The streets as a picture: the state of the city sim in, sprites and lights out.
import { REGIONS, REGION } from '../content/regions.js';
import { CELL, CELLS, DISTRICT, centre } from '../core/constants.js';
import { RAIL_ROW } from '../core/city/plan.js';
import { AMBER, BLUE, GOLD, RED, GREEN, clamp } from './stage.js';

const PICK = {
    bars: { frame: 'loot_bars', light: [0.55, 0.85, 1] }, heart: { frame: 'loot_heart', light: [1, 0.35, 0.45] }, bomb: { frame: 'loot_bomb', light: [1, 0.55, 0.2] },
    nitro: { frame: 'loot_nitro', light: [0.35, 0.75, 1] }, cash: { frame: 'loot_cash', light: [0.5, 1, 0.45] }, bag: { frame: 'loot_bag', light: GOLD },
};
const WAKE = 1.5;       // seconds
export const regionAt = (x, y) => REGIONS.find((r) => r.rx === clamp(Math.floor(x / CELL / DISTRICT), 0, 2) && r.ry === clamp(Math.floor(y / CELL / DISTRICT), 0, 2)) ?? REGIONS[0];

export function createCityView(stage) {
    const { view, sprite, light } = stage;
    const ambient = [...REGION.old.ambient], key = [...REGION.old.key];
    const power = new Float32Array(81);
    const item = { w: 13, h: 6 };
    const wake = [];        // where the car has just been: the colours stay for a moment, then the night closes in

    return {
        // behind: seconds since the last tick, so motion is smooth at any refresh rate
        build(sim, { time, dt, cam, weather, sun = 0, size, behind = 0, title = false, goals = [], trail = true, extras = [] }) {
            stage.begin();
            const p = sim.player;
            Object.assign(view, { time, cam, weather, gates: sim.gates, dark: null });
            const R = regionAt(cam.x, cam.y), k = Math.min(1, dt * 1.6);
            for (let i = 0; i < 3; i++) { ambient[i] += (R.ambient[i] - ambient[i]) * k; key[i] += (R.key[i] - key[i]) * k; }
            view.region.ambient = ambient; view.region.key = key;
            for (let i = 0; i < 81; i++) power[i] = sim.power[i] * (1 - clamp(sun * 1.4 - 0.4, 0, 1));
            view.power = power;

            const W = (size?.w ?? 640) / 2 / cam.zoom + 170, H = (size?.h ?? 360) / 2 / cam.zoom + 170;
            const near = (o) => Math.abs(o.x - cam.x) < W && Math.abs(o.y - cam.y) < H;
            const at = (o) => ({ x: o.x + (o.vx || 0) * behind, y: o.y + (o.vy || 0) * behind });

            if (!title && !sim.gone) {
                const blink = sim.safe > 0 && !sim.busted && Math.floor(time * 14) % 2 ? [1, 1, 1, 0.55] : undefined;
                const armed = sim.bars > 0 && (sim.bars > 2 || Math.floor(time * 8) % 2);
                stage.car({ ...at(p), a: p.a, kind: p.kind, id: p.id, mine: true, paint1: sim.paint?.[0], paint2: sim.paint?.[1], boost: sim.boosting, off: sim.busted, tint: armed ? [0.55, 0.85, 1, 0.3 + Math.sin(time * 18) * 0.12] : blink, brake: sim.stopped }, time);
                if (armed) {
                    light({ x: p.x, y: p.y, z: 18, color: [0.5, 0.85, 1], radius: 120, intensity: 1.5 + Math.sin(time * 24) * 0.4 });
                    sprite({ atlas: 'props', frame: `ram_${Math.floor(time * 14) % 2}`, x: p.x + Math.cos(p.a) * 19, y: p.y + Math.sin(p.a) * 19, z: 3, sort: Math.sin(p.a) > 0 ? 8 : -8, glow: 1, mains: 0 });
                }
            }
            for (const c of sim.cops) if (near(c)) stage.car({ ...at(c), a: c.a, kind: c.kind, id: c.id, siren: c.siren, police: true, off: c.stun > 0, wrecked: c.dead, brake: c.stun > 0 }, time);
            for (const v of sim.vans) if (near(v)) {
                stage.car({ ...at(v), a: v.a, kind: v.kind, id: v.id, off: v.dead, wrecked: v.dead, tint: v.safe > 0 && Math.floor(time * 14) % 2 ? [1, 1, 1, 0.5] : undefined, reach: 190 }, time);
                if (!v.dead) light({ x: v.x, y: v.y, z: 26, color: GOLD, radius: 90, intensity: 0.6 + 0.3 * Math.sin(time * 5) });
            }
            for (const e of extras) stage.car(e, time);
            if (sim.heli) stage.heli(sim.heli, time, { dx: (p.x - sim.heli.x) * 0.7, dy: (p.y - sim.heli.y) * 0.7 });

            const t = sim.train;
            if (t) {
                for (let i = 0; i < t.n; i++) {
                    const x = t.head - t.dir * (44 + i * 88);
                    if (Math.abs(x - cam.x) > W + 60 || Math.abs(t.y - cam.y) > H) continue;
                    stage.car({ x: x + t.dir * 430 * behind, y: t.y, a: t.dir > 0 ? 0 : Math.PI, kind: i ? 'railcar' : 'loco', id: i, lights: !i, reach: 420, sort: 4 }, time);
                }
                // Crossing lights
                for (let cx = Math.floor((cam.x - W) / CELL); cx <= (cam.x + W) / CELL; cx++) {
                    if (cx < 0 || cx >= CELLS || !sim.crossing(cx) || !t.near(cx)) continue;
                    const on = Math.floor(time * 3) % 2;
                    for (const s of [-1, 1]) light({ x: centre(cx) + s * 26, y: centre(RAIL_ROW) + s * 40, z: 16, color: RED, radius: 74, intensity: (s > 0) === !!on ? 1.6 : 0.1 });
                }
            }

            for (const c of sim.coins) if (near(c)) {
                // Never quite edge on: that frame is only an outline
                const f = [0, 0, 1, 2, 4, 5][Math.floor(time * 9 + c.x * 0.02 + c.y * 0.02) % 6];
                sprite({ atlas: 'props', frame: `coin_${f}`, x: c.x, y: c.y + 4, z: 5 + Math.sin(time * 4 + c.x * 0.05 + c.y * 0.05) * 1.5, shadow: { w: 8, h: 4 }, mains: 0, glow: 1 });
                light({ x: c.x, y: c.y + 2, z: 7, color: GOLD, radius: 26, intensity: 0.75, halo: 2 });
            }
            for (const it of sim.items) if (near(it)) {
                const look = PICK[it.kind] ?? { frame: it.kind, light: GOLD };
                const age = sim.time - it.born, fly = it.from && age < 0.45 ? age / 0.45 : 1;
                const x = it.from ? it.from[0] + (it.x - it.from[0]) * fly : it.x, y = it.from ? it.from[1] + (it.y - it.from[1]) * fly : it.y;
                sprite({ atlas: 'props', frame: look.frame, x, y: y + 4, z: 4 + Math.sin(time * 3 + it.x) * 2 + Math.sin(fly * Math.PI) * 60 * (fly < 1), shadow: item, mains: 0, glow: 1 });
                light({ x, y: y + 4, z: 14, color: look.light, radius: 66, intensity: 0.95 });
            }
            for (const b of sim.laid) {
                const on = Math.floor(time * 6) % 2;
                sprite({ atlas: 'props', frame: 'loot_bomb', x: b.x, y: b.y + 3, z: 0, shadow: item, mains: 0, glow: on });
                light({ x: b.x, y: b.y, z: 10, color: RED, radius: 60, intensity: on ? 1.4 : 0.2 });
            }
            for (const b of sim.blocks) if (near(b)) {
                for (const s of [-1, 0, 1]) sprite({ atlas: 'props', frame: b.across ? 'block_v' : 'block_h', x: b.x + (b.across ? 0 : s * 20), y: b.y + (b.across ? s * 20 + 6 : 4), shadow: { w: b.across ? 8 : 20, h: b.across ? 20 : 8 }, mains: 0, glow: 1 });
                light({ x: b.x, y: b.y, z: 18, color: Math.floor(time * 5) % 2 ? BLUE : RED, radius: 120, intensity: 1.3 });
            }
            for (const w of sim.walkers ?? []) if (near(w)) stage.person(w);

            const last = wake[wake.length - 1];
            if (last && (time < last.t || Math.hypot(p.x - last.x, p.y - last.y) > 200)) wake.length = 0;
            if (!title && !sim.gone && (!wake.length || Math.hypot(p.x - last.x, p.y - last.y) > 20)) wake.push({ x: p.x, y: p.y, t: time });
            while (wake.length && time - wake[0].t > WAKE) wake.shift();
            for (const w of wake) light({ x: w.x, y: w.y, reveal: true, soft: 0, radius: 62 * Math.sqrt(1 - (time - w.t) / WAKE) });

            view.flat = false;
            view.turns = title ? [] : sim.plans().map((q, i) => ({ x: q.x, y: q.y, d: q.d, i }));
            view.goals = title ? [] : goals;
            const line = trail && !title && sim.trail.length > 1 ? sim.trail : null;
            view.trail = line ? [{ x: p.x, y: p.y }, ...line.slice(0, 24).map((c) => ({ x: centre(c.x), y: centre(c.y) }))] : null;
            view.focus = title || sim.gone ? null : at(p);
            void AMBER; void GREEN;
            return stage.end();
        },
    };
}

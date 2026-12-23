// What the stage handlers may ask for. Keeps every "how do I do that in the simulation" out of the stages themselves.
import { G, S } from '../world/types.js';
import { WORLD_TILES, WORLD, TILE } from '../constants.js';
import { clamp, dist, makeLine, rightLane } from './geom.js';
import { place } from './places.js';
import VEHICLES from '../../content/vehicles.json' with { type: 'json' };
import PROPS from '../../content/props.json' with { type: 'json' };

const ROADS = new Set([G.ROAD, G.STREET, G.BRIDGE, G.WATER, G.VOID, G.SLAG]); // nobody waits for a lift in these
// 'fuse' is drawn as pickup_fuse, 'soup' has no picture of its own and comes in a box
const picture = (kind) => [kind, `pickup_${kind}`, `${kind}_0`].find((k) => k in PROPS) ?? 'pickup_box';
export const teamOf = (kind) => ({ police: 'police', voss: 'voss' }[VEHICLES[kind]?.role] ?? (kind === 'vosstruck' ? 'voss' : 'civil'));

export function createToolbox({ sim, world, api, sims, radio }) {
    const ground = (x, y) => world.ground[clamp(y / TILE | 0, 0, WORLD_TILES - 1) * WORLD_TILES + clamp(x / TILE | 0, 0, WORLD_TILES - 1)];
    const solid = (x, y) => {
        if (x < 0 || y < 0 || x >= WORLD || y >= WORLD) return true;
        return world.solid[(y >> 3) * (WORLD / 8) + (x >> 3)] !== S.NONE;
    };
    const roomy = (x, y, r) => {
        for (let oy = -r; oy <= r; oy += 7) for (let ox = -r; ox <= r; ox += 7) if (solid(x + ox, y + oy)) return false;
        return true;
    };

    const x = {
        sim, world, events: [], hits: [], ease: 0, block: 0, rng: null,
        get player() { return sim.player; },
        emit: api.emit,
        place: (at) => place(world, at, x.block),
        metres: (p) => (p ? `${Math.max(5, Math.round(dist(sim.player, p) / 8 / 5) * 5)} m` : null),
        nearest(list) {
            let best = null;
            let bd = Infinity;
            for (const p of list) {
                const d = dist(p, sim.player);
                if (d < bd) { bd = d; best = p; }
            }
            return best;
        },
        free: (px, py) => !solid(px, py) && ground(px, py) !== G.WATER,

        // The nearest spot with room for a person or a crate
        clear(p, r = 10) {
            if (roomy(p.x, p.y, r)) return { x: p.x, y: p.y };
            for (let d = 12; d < 160; d += 12) {
                for (let k = 0; k < 12; k++) {
                    const q = { x: p.x + Math.cos(k / 12 * Math.PI * 2) * d, y: p.y + Math.sin(k / 12 * Math.PI * 2) * d };
                    if (roomy(q.x, q.y, r)) return q;
                }
            }
            return { x: p.x, y: p.y };
        },
        // Where a person would wait beside this bit of road
        kerb(p, reach = 64) {
            let best = null;
            for (let d = 22; d <= reach; d += 7) {
                for (let k = 0; k < 16; k++) {
                    const q = { x: p.x + Math.cos(k / 16 * Math.PI * 2) * d, y: p.y + Math.sin(k / 16 * Math.PI * 2) * d };
                    if (roomy(q.x, q.y, 6) && !ROADS.has(ground(q.x, q.y))) { best = q; break; }
                }
                if (best) return best;
            }
            const a = (p.a ?? 0) + Math.PI / 2;
            return x.clear({ x: p.x + Math.cos(a) * 28, y: p.y + Math.sin(a) * 28 }, 6);
        },
        // n places in a block, well apart, in an order that makes a sensible round trip from the car
        scatter(n, within) {
            const block = world.blocks[within ? within[1] * 9 + within[0] : x.block];
            const pool = Object.entries(block.spots).filter(([name]) => /^(road|lot|plaza|alley)/.test(name)).map(([, p]) => ({ x: p.x, y: p.y, a: p.a }));
            x.rng.shuffle(pool);
            const picked = [];
            while (picked.length < n && pool.length) {
                let best = 0;
                let score = -1;
                pool.forEach((p, i) => {
                    const d = Math.min(...picked.map((q) => dist(p, q)), dist(p, sim.player), 420);
                    if (d > score) { score = d; best = i; }
                });
                picked.push(pool.splice(best, 1)[0]);
            }
            const out = [];
            let at = sim.player;
            while (picked.length) {
                let bi = 0;
                picked.forEach((p, i) => { if (dist(p, at) < dist(picked[bi], at)) bi = i; });
                at = picked.splice(bi, 1)[0];
                out.push(at);
            }
            return out;
        },

        // A drivable line through a list of places. marks = how far along each place is
        route(list, { loop = false, laps = 1 } = {}) {
            const stops = list.map((p) => x.place(p));
            const closed = loop && dist(stops[0], stops[stops.length - 1]) > 90 ? [...stops, stops[0]] : stops;
            const round = [];
            for (let l = 0; l < laps; l++) round.push(...(l ? closed.slice(1) : closed));
            const pts = [{ x: round[0].x, y: round[0].y }];
            const ends = [0];
            for (let i = 1; i < round.length; i++) {
                const leg = x.way(round[i - 1], round[i]);
                pts.push(...leg.slice(1));
                ends.push(pts.length - 1);
            }
            const line = makeLine(pts);
            let from = 0;
            line.marks = ends.map((e, i) => {
                // tidy() may have dropped points, so find each stop again on the finished line
                const hit = line.project(round[i], from);
                from = hit.d;
                return { x: round[i].x, y: round[i].y, d: hit.d };
            });
            // What other drivers should follow: same way, but keeping right like everybody else on the road
            line.lane = rightLane(line.pts);
            return line;
        },
        way: (a, b) => {
            const pts = sims.path(a, b);
            return pts ? [{ x: a.x, y: a.y }, ...pts, { x: b.x, y: b.y }] : [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];
        },
        lampNear(p) {
            let best = null;
            let bd = 170;
            for (const l of world.lamps) {
                if (Math.abs(l.x - p.x) > 170 || Math.abs(l.y - p.y) > 170) continue;
                const d = dist(l, p);
                if (d < bd) { bd = d; best = l; }
            }
            // Drive to the road point, light the real lamp beside it
            return { x: p.x, y: p.y, lx: best?.x ?? p.x, ly: best?.y ?? p.y, z: best?.z ?? 40, id: best?.id };
        },
        ramps: () => world.ramps.filter((r) => r.block === x.block),
        rampNear(p) {
            let best = null;
            for (const r of world.ramps) if (!best || dist(r, p) < dist(best, p)) best = r;
            return best && dist(best, p) < 400 ? best : null;
        },

        say: (lines) => radio.say(lines),
        bark: (when) => api.bark(when),
        light: (lx, ly, r, more) => api.light(lx, ly, r, more),
        setSpark: (v) => { api.state.spark = v; },
        setHose: (v) => { api.state.hose = v; },
        setDark: (v) => { api.state.dark = v; },
        addTime: (s) => api.addTime(s),

        // --- people and things -------------------------------------------------
        actor: (o) => api.keep('peds', sims.addPed(o)),
        dropActor: (ped) => api.letGo('peds', ped, (p) => sims.removePed(p)),
        walk: (ped, to, speed) => sims.walk(ped, to, speed),
        board(who) {
            api.state.aboard.push(who);
            api.emit({ type: 'board', who, x: sim.player.x, y: sim.player.y });
        },
        alight(who, at) {
            const i = api.state.aboard.indexOf(who);
            if (i >= 0) api.state.aboard.splice(i, 1);
            const p = sim.player;
            const to = x.kerb(at, 90);
            const ped = sims.addPed({ who, x: p.x + Math.cos(p.a + Math.PI / 2) * 14, y: p.y + Math.sin(p.a + Math.PI / 2) * 14 });
            sims.walk(ped, to, 44);
            api.wave(ped); // stays around until you have driven off
            api.emit({ type: 'alight', who, x: ped.x, y: ped.y });
        },
        load(what) {
            if (sim.player.cargo === what) return;
            sim.player.cargo = what;
            api.emit({ type: 'load', what, x: sim.player.x, y: sim.player.y });
        },
        unload(what, at) {
            sim.player.cargo = null;
            api.emit({ type: 'unload', what, x: at.x, y: at.y });
        },
        item: (o) => api.keep('items', sims.addItem({ ...o, kind: picture(o.kind) })),
        // Something you have to drive into: stops a slow car, breaks under a fast one (item.gone turns true)
        box: ({ min, ...o }) => api.keep('items', sims.addItem({ r: 14, ...o, smash: true, minSpeed: min })),
        moveItem: (item, p) => { item.x = p.x; item.y = p.y; },
        dropItem: (item) => api.letGo('items', item, (i) => sims.removeItem(i)),
        wreckage(kind, p) {
            if (kind === 'vossbox') api.keep('items', sims.addItem({ kind: 'vossbox_broken', x: p.x, y: p.y, decor: true }));
        },

        // --- cars -------------------------------------------------------------
        spawn: (spec, opts) => api.spawn(spec, opts),
        join: (name, gap) => api.join(name, gap),
        // Somewhere up the road, off the screen, facing the action
        spawnNear(spec, near, from = 430, to = 620) {
            let best = null;
            let score = Infinity;
            for (const n of world.graph.nodes) {
                const d = dist(n, near);
                if (d < from || d > to + 200 || dist(n, sim.player) < 380) continue;
                const s = Math.abs(d - (from + to) / 2) + x.rng.next() * 120;
                if (s < score && sims.path(n, near)) { score = s; best = n; }
            }
            const at = spec.at ? x.place(spec.at) : best ?? x.clear({ x: near.x + 460, y: near.y }, 14);
            return x.spawn({ ...spec, at: { x: at.x, y: at.y, a: Math.atan2(near.y - at.y, near.x - at.x) } });
        },
        // Either a car that is already there (by name) or a new one described in the stage
        target(t, ai) {
            if (typeof t === 'string' || t.is) {
                const car = api.named(t.is ?? t);
                if (car) {
                    if (ai) sims.setAi(car, ai);
                    return car;
                }
            }
            const { hp, ...spec } = t; // counted in hits by the stage, not the simulation's idea of health
            return x.spawn({ at: t.at ?? t.route?.[0], ...spec, ai: ai ?? t.ai ?? { type: 'park' } });
        },
        teamOf,
        arrived: (car) => !!car.ai?.done,
        drive: (car, speed) => sims.setSpeed(car, speed),
        pace: (car, skill, speed) => sims.setSkill(car, skill, speed),
        stop: (car) => sims.stop(car),
        release: (car, ai) => sims.setAi(car, ai),
        hunt: (car) => sims.hunt(car),
        police: (heat, n) => sims.police(heat, n),
        toughness: (car, hp) => sims.toughness(car, hp),
        shove: (car, on) => sims.shove(car, on),
        healthOf: (car) => car.health,
        // Knock points off a foe; three proper hits and it is out
        batter(car, n, max) {
            car.knocks = (car.knocks ?? 0) + n;
            api.emit({ type: 'hurt', x: car.x, y: car.y, big: n > 1, left: Math.max(0, max - car.knocks), of: max, car });
            if (car.knocks >= max) {
                sims.stop(car);
                car.dead = true;
                api.emit({ type: 'wreck', x: car.x, y: car.y, car });
            }
        },
        pin: (on) => sims.pin(on),
        hook: (car) => sims.hook(car),
        hooked: (car) => sims.hooked(car),
        unhook: (car) => sims.unhook(car),

        // Lines everybody up behind the start, player in the middle of the front row
        grid(course, rivals) {
            const start = course.point(0);
            const on = course.point(60);
            const a = Math.atan2(on.y - start.y, on.x - start.x);
            const side = { x: -Math.sin(a), y: Math.cos(a) };
            const slot = (row, col) => x.clear({
                x: start.x - Math.cos(a) * row * 52 + side.x * col * 26,
                y: start.y - Math.sin(a) * row * 52 + side.y * col * 26,
            }, 14);
            api.emit({ type: 'cut' });
            const mine = slot(0, rivals.length ? -0.5 : 0);
            sims.put({ x: mine.x, y: mine.y, a });
            rivals.forEach((o, i) => {
                const at = i === 0 ? slot(0, 0.75) : slot(Math.ceil(i / 2), i % 2 ? -0.6 : 0.75);
                o.car = x.spawn({ kind: o.kind ?? 'flamingo', paint1: o.paint1, paint2: o.paint2, team: 'friend', name: o.name, at: { ...at, a }, ai: { type: 'park' } });
            });
        },
    };
    return x;
}

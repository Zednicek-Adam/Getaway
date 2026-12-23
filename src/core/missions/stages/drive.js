// Stages about getting somewhere: goto, pickup, drop, deliver, collect, relight, stunt, hose, minspeed, drift.
//
// Every stage is a function (x, s) -> handler. x is the engine's toolbox (see engine.js), s the stage from the job file.
//   update(dt)  true = done, {fail:'key'} = failed, nothing = carry on
//   goals()     what to mark in the world, first one is where the gold trail goes unless to() says otherwise
//   to()        {x, y} or {path:[...]} for the trail, null for none
//   aim()       what a player would try to do right now; the bot turns it into steering
//   part()      0..1 how far along, drives the 'half' lines
import { clamp, dist, goFirst, lerp } from '../geom.js';

const SLOW = 45; // under this you count as stopped: nobody should have to fight the last few pixels

export function goto(x, s) {
    const at = x.place(s.at);
    const r = s.r ?? 46;
    const start = Math.max(1, dist(x.player, at));
    return {
        update: () => dist(x.player, at) < r && (!s.stop || x.player.speed < SLOW) && (!s.dark || !x.player.lights),
        goals: () => [{ x: at.x, y: at.y, r, kind: 'go' }],
        aim: () => ({ to: at, stop: s.stop || s.dark, r, dark: s.dark }),
        part: () => 1 - dist(x.player, at) / start,
        sub: () => (s.dark && x.player.lights ? 'Lights off first' : s.stop && dist(x.player, at) < r * 1.4 ? 'Stop here' : x.metres(at)),
    };
}

export function pickup(x, s) {
    const at = x.place(s.at);
    const r = s.r ?? 50;
    const start = Math.max(1, dist(x.player, at));
    const kerb = x.kerb(at);
    const who = s.who && x.actor({ who: s.who, x: kerb.x, y: kerb.y });
    const box = s.what && x.item({ kind: s.what, x: (at.x + kerb.x) / 2, y: (at.y + kerb.y) / 2 });
    let t = 0;
    return {
        update(dt) {
            const p = x.player;
            const here = dist(p, at) < r && p.speed < SLOW;
            if (who) {
                // They walk to you, and go back to the pavement if you drive off again
                if (here) x.walk(who, p, 66);
                else if (dist(p, at) > r * 1.6) x.walk(who, kerb, 50);
                else x.walk(who, null);
                if (here && dist(who, p) < 30) t += dt * 4;
                if (t >= 1) {
                    x.board(s.who);
                    x.dropActor(who);
                    return true;
                }
                return false;
            }
            t = here ? t + dt : Math.max(0, t - dt * 2);
            if (t < (s.wait ?? 0.45)) return false;
            x.load(s.what);
            x.dropItem(box);
            return true;
        },
        goals: () => [{ x: at.x, y: at.y, r, kind: 'go' }],
        aim: () => ({ to: at, stop: true, r }),
        part: () => 1 - dist(x.player, at) / start,
        sub: () => (dist(x.player, at) < r * 1.4 ? 'Stop here' : x.metres(at)),
        // How full the ring is while something is being loaded
        fill: () => (who ? 0 : clamp(t / (s.wait ?? 0.45), 0, 1)),
    };
}

export function drop(x, s) {
    const at = x.place(s.at);
    const r = s.r ?? 50;
    const start = Math.max(1, dist(x.player, at));
    let t = 0;
    return {
        update(dt) {
            const here = dist(x.player, at) < r && x.player.speed < SLOW;
            t = here ? t + dt : 0;
            if (t < (s.wait ?? 0.35)) return false;
            if (s.who) x.alight(s.who, at);
            if (s.what) x.unload(s.what, at);
            return true;
        },
        goals: () => [{ x: at.x, y: at.y, r, kind: 'go' }],
        aim: () => ({ to: at, stop: true, r }),
        part: () => 1 - dist(x.player, at) / start,
        sub: () => (dist(x.player, at) < r * 1.4 ? 'Stop here' : x.metres(at)),
        fill: () => clamp(t / (s.wait ?? 0.35), 0, 1),
    };
}

export function deliver(x, s) {
    const at = x.place(s.at);
    const r = s.r ?? 50;
    const start = Math.max(1, dist(x.player, at));
    const max = s.fragile + x.ease;
    let left = max;
    let calm = 0.8; // one crash is one crash, however long you scrape along the wall
    // A bus or a tanker shrugs off what would shake a small car
    const bump = 0.22 * Math.sqrt(Math.max(1, (x.player.maxHealth ?? 120) / 120));
    let sway = 0;
    let vx = x.player.vx;
    let vy = x.player.vy;
    x.load(s.what);
    return {
        update(dt) {
            const p = x.player;
            calm -= dt;
            for (const hit of x.hits) {
                if (calm > 0 || hit.power < bump) continue;
                calm = 0.9;
                left -= 1;
                x.emit({ type: 'crack', what: s.what, left, of: max, x: p.x, y: p.y });
                if (left > 0) x.bark('hit');
            }
            if (s.smoothly) {
                // Hard changes of direction build up slop; it settles when you drive evenly
                const jolt = Math.hypot(p.vx - vx, p.vy - vy) / dt / 900;
                const over = s.max ? Math.max(0, p.speed / s.max - 1) : 0; // max: faster than this and it slops as well
                sway = Math.max(0, sway + (jolt > 0.45 ? (jolt - 0.45) * dt * 1.5 : over ? 0 : -dt * 0.45) + over * dt * 1.1);
                if (sway >= 1) return { fail: 'broke' };
            }
            vx = p.vx;
            vy = p.vy;
            if (left <= 0) return { fail: 'broke' };
            if (dist(p, at) < r && (!s.stop || p.speed < SLOW)) {
                x.unload(s.what, at);
                return true;
            }
            return false;
        },
        goals: () => [{ x: at.x, y: at.y, r, kind: 'go' }],
        aim: () => ({ to: at, stop: s.stop, careful: true, max: s.max, r }),
        part: () => 1 - dist(x.player, at) / start,
        sub: () => x.metres(at),
        // With a bar to keep steady that bar is what you watch, not the hearts
        progress: () => (s.smoothly ? null : { n: left, of: max, label: 'fragile', hearts: true }),
        meter: () => (s.smoothly ? { id: 'sway', value: clamp(1 - sway, 0, 1), label: 'Steady', bad: sway > 0.6 } : null),
    };
}

export function collect(x, s) {
    const places = s.items ? s.items.map((p) => x.place(p)) : x.scatter(s.n, s.within);
    const r = s.r ?? (s.throw ? 60 : 34);
    const things = places.map((p) => ({ x: p.x, y: p.y, got: false, item: s.throw ? null : x.item({ kind: s.what, x: p.x, y: p.y }) }));
    let n = 0;
    const left = () => things.filter((t) => !t.got);
    const next = () => (s.ordered ? left()[0] : x.nearest(left()));
    return {
        update(dt) {
            for (const t of s.ordered ? left().slice(0, 1) : left()) {
                if (dist(x.player, t) > r) continue;
                if (s.fast && x.player.speed < s.fast) {
                    if (!t.told) x.emit({ type: 'toast', text: 'Faster!' });
                    t.told = true;
                    continue;
                }
                t.got = true;
                n += 1;
                if (t.item) x.dropItem(t.item);
                if (s.refill) x.addTime(s.refill);
                x.emit({ type: s.throw ? 'throw' : 'pick', what: s.what, x: x.player.x, y: x.player.y, to: x.kerb(t, 70), n, of: things.length });
                x.bark('count');
            }
            for (const t of things) if (t.told && dist(x.player, t) > r * 1.5) t.told = false;
            return n >= things.length;
        },
        goals() {
            const first = next();
            return goFirst(left().map((t) => ({ x: t.x, y: t.y, r, kind: t === first ? 'go' : 'pick', what: s.what })))
                .filter((g, i) => !s.ordered || i < 2);
        },
        aim: () => ({ to: next(), r, fast: s.fast }),
        part: () => n / things.length,
        sub: () => x.metres(next()),
        progress: () => ({ n, of: things.length, label: s.label ?? s.what }),
    };
}

export function relight(x, s) {
    const spots = s.lamps ? s.lamps.map((p) => x.lampNear(x.place(p))) : x.scatter(s.n, s.within).map((p) => x.lampNear(p));
    const lamps = spots.map((l) => ({ ...l, on: false }));
    const r = s.r ?? 54;
    const full = s.spark * (1 + x.ease * 0.15);
    let spark = full;
    let n = 0;
    const ordered = s.ordered ?? true;
    const left = () => lamps.filter((l) => !l.on);
    const next = () => (ordered ? left()[0] : x.nearest(left()));
    return {
        update(dt) {
            spark -= dt;
            x.setSpark(clamp(spark / full, 0, 1));
            for (const l of ordered ? left().slice(0, 1) : left()) {
                if (dist(x.player, l) > r) continue;
                l.on = true;
                n += 1;
                spark = full;
                x.light(l.lx, l.ly, 150, { lamp: l.id, z: l.z });
                x.emit({ type: 'progress', n, of: lamps.length });
                x.bark('count');
            }
            if (n >= lamps.length) return true;
            return spark <= 0 ? { fail: 'spark' } : false;
        },
        goals() {
            const first = next();
            return goFirst((ordered ? left().slice(0, 2) : left()).map((l) => ({ x: l.x, y: l.y, r, kind: l === first ? 'go' : 'lamp' })));
        },
        aim: () => ({ to: next(), r }),
        part: () => n / lamps.length,
        // The one bar on the screen belongs to the spark: that is what you can lose
        sub: () => `${Math.min(n + 1, lamps.length)} of ${lamps.length}, ${x.metres(next()) ?? ''}`,
        meter: () => ({ id: 'spark', value: clamp(spark / full, 0, 1), label: s.label ?? 'Spark', bad: spark < full * 0.3 }),
        close: () => x.setSpark(0),
    };
}

export function stunt(x, s) {
    const ramps = s.ramps ? s.ramps.map((p) => x.rampNear(x.place(p))).filter(Boolean) : x.ramps().slice(0, s.n);
    const need = s.n ?? ramps.length;
    const todo = ramps.map((p) => ({ ...p, done: false }));
    let n = 0;
    let from = null;
    let air = 0;
    const next = () => x.nearest(todo.filter((t) => !t.done));
    return {
        update(dt) {
            const p = x.player;
            for (const e of x.events) {
                if (e.type === 'jump' && (e.car == null || e.car === p)) {
                    from = x.nearest(todo.filter((t) => !t.done && dist(t, p) < 120));
                    air = 0;
                }
                if (e.type === 'splash' && (e.car == null || e.car === p)) from = null; // landed in the water: again
            }
            if (p.air || p.z > 1) air += dt;
            else if (from && air > 0.05) {
                if (air >= (s.air ?? 0)) {
                    from.done = true;
                    n += 1;
                    x.emit({ type: 'stunt', air, x: p.x, y: p.y, n, of: need });
                    x.bark('count');
                } else x.emit({ type: 'toast', text: 'Not enough speed' });
                from = null;
                air = 0;
            }
            return n >= need;
        },
        goals: () => goFirst(todo.filter((t) => !t.done).map((t) => ({ x: t.x, y: t.y, r: 40, kind: t === next() ? 'go' : 'pick' }))),
        to() {
            const t = next();
            return t && { x: t.x - Math.cos(t.a) * 120, y: t.y - Math.sin(t.a) * 120, then: [{ x: t.x, y: t.y }] };
        },
        aim: () => ({ jump: next() }),
        part: () => n / need,
        progress: () => ({ n, of: need, label: 'jumps' }),
    };
}

export function hose(x, s) {
    const r = s.r ?? 90;
    const soak = s.soak ?? 2.6;
    const fires = s.fires.map((p) => {
        const at = x.place(p);
        const k = x.kerb(at, 46);
        return { x: at.x, y: at.y, fx: k.x, fy: k.y, left: 1, item: x.item({ kind: 'fire', x: k.x, y: k.y }) };
    });
    let n = 0;
    const left = () => fires.filter((f) => f.left > 0);
    return {
        update(dt) {
            const p = x.player;
            x.setHose(null);
            for (const f of left()) {
                if (dist(p, f) < r && p.speed < 60) {
                    f.left -= dt / soak;
                    x.setHose({ x: p.x, y: p.y, tx: f.fx, ty: f.fy });
                    if (f.left <= 0) {
                        n += 1;
                        x.dropItem(f.item);
                        x.emit({ type: 'out', x: f.fx, y: f.fy, n, of: fires.length });
                        x.bark('count');
                    }
                    break;
                }
                if (f.left < 1) f.left = Math.min(1, f.left + dt * 0.12); // it creeps back if you leave early
            }
            return n >= fires.length;
        },
        goals: () => goFirst(left().map((f) => ({ x: f.x, y: f.y, r, kind: f === x.nearest(left()) ? 'go' : 'pick' }))),
        aim: () => ({ to: x.nearest(left()), stop: true, r: r * 0.7 }),
        part: () => n / fires.length,
        progress: () => ({ n, of: fires.length, label: 'fires' }),
        meter() {
            const f = left().find((q) => q.left < 1);
            return f ? { id: 'hose', value: 1 - f.left, label: 'Water' } : null;
        },
        close: () => x.setHose(null),
    };
}

export function minspeed(x, s) {
    const line = s.route ? x.route(s.route) : null;
    const grace = (s.grace ?? 2.4) * (1 + x.ease * 0.25);
    let live = false;
    let t = 0;
    let slow = 0;
    let d = 0;
    return {
        ownsTime: !line,
        update(dt) {
            const v = x.player.speed;
            t += dt;
            // Nothing counts until you have been fast once, or have dawdled for six seconds
            if (!live) {
                live = v >= s.min || t > 6;
                if (live) t = 0;
                return false;
            }
            slow = v < s.min ? slow + dt : Math.max(0, slow - dt * 1.6);
            if (slow >= grace) return { fail: 'slow' };
            if (!line) return t >= s.time;
            d = Math.max(d, line.project(x.player, d - 60, d + 500).d);
            return d >= line.length - 60;
        },
        goals: () => (line ? [{ ...line.point(line.length), r: 60, kind: 'go' }] : []),
        to: () => (line ? { path: line.slice(d, line.length) } : null),
        aim: () => (line ? { line, d, min: s.min } : { roam: true, min: s.min }),
        part: () => (line ? d / line.length : live ? t / s.time : 0),
        timer: () => (line ? undefined : live ? s.time - t : s.time),
        meter: () => ({ id: 'speed', value: clamp(x.player.speed / (s.min * 1.6), 0, 1), mark: 1 / 1.6, label: 'Speed', bad: live && x.player.speed < s.min }),
    };
}

export function drift(x, s) {
    let got = 0;
    let chain = 0;
    return {
        update(dt) {
            const p = x.player;
            const now = p.speed > 60 ? p.drift ?? 0 : 0;
            if (now > 0.25) {
                chain = Math.min(1, chain + dt * 0.5);
                got += now * dt * lerp(1, 1.8, chain); // one long slide is worth more than five short ones
            } else chain = Math.max(0, chain - dt);
            return got >= s.amount;
        },
        goals: () => [],
        to: () => null,
        aim: () => ({ slide: true }),
        part: () => got / s.amount,
        meter: () => ({ id: 'drift', value: clamp(got / s.amount, 0, 1), label: 'Slide' }),
    };
}

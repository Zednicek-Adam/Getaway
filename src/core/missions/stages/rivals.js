// Stages with somebody else in them: police, trucks, rivals, guards, waves of dark.
import { clamp, dist, goFirst } from '../geom.js';

export function escape(x, s) {
    let t = 0;
    let begun = false;
    // Already being chased? Then this is that chase, not a second one
    if (x.sim.police.state !== 'chase' || x.sim.police.heat < s.heat) x.police(s.heat, s.cops);
    return {
        update(dt) {
            t += dt;
            const p = x.sim.police;
            if (p.state !== 'calm') begun = true;
            // A chase that drags on: nobody new joins, so that everybody gets away in the end
            if (t > 55) p.force = false;
            if (x.events.some((e) => e.type === 'lost') && t > 1) return true;
            if (begun && p.state === 'calm') return true;
            // The call went out but nobody came: send them again rather than leave the player waiting for a chase
            if (!begun && t > 4) {
                t = 0;
                x.police(s.heat, s.cops);
            }
            return false;
        },
        goals: () => [],
        to: () => null,
        aim: () => ({ flee: true }),
        part: () => x.sim.police.lose ?? 0,
        sub: () => (x.sim.police.seen ? 'Get out of sight' : 'Stay out of sight'),
    };
}

export function survive(x, s) {
    const time = s.time * (1 - x.ease * 0.08);
    if (s.by) return drag(x, s, time);
    let t = 0;
    let again = 0;
    x.police(s.heat, s.cops);
    return {
        ownsTime: true,
        update(dt) {
            t += dt;
            again += dt;
            // Hiding is allowed, but somebody always comes looking again
            if (x.sim.police.state === 'calm' && again > 5) {
                again = 0;
                x.police(s.heat, s.cops);
            }
            return t >= time;
        },
        goals: () => (s.at ? [{ ...x.place(s.at), r: 60, kind: 'go' }] : []),
        to: () => null,
        aim: () => ({ flee: true }),
        part: () => t / time,
        timer: () => time - t,
    };
}

// Survive the other way round: one car hunts you, and the clock only runs while it is close
function drag(x, s, time) {
    const car = x.target({ is: s.by });
    x.hunt(car);
    car.immortal = true;
    car.siren = true;
    car.team = 'voss'; // off the police radio: his nudges must not call the whole force
    let t = 0;
    let away = 0;
    let mine = x.player.health;
    const close = () => dist(car, x.player) < 430;
    return {
        ownsTime: true,
        update(dt) {
            // He wants to stop you, not to scrap you
            const p = x.player;
            if (p.health < mine && x.hits.some((h) => h.other === car)) p.health = mine - (mine - p.health) * 0.35;
            mine = p.health;
            if (close()) {
                t += dt;
                away = 0;
            } else if ((away += dt) > 2) x.bark('lost');
            return t >= time;
        },
        goals: () => (close() ? [] : [{ x: car.x, y: car.y, r: 40, kind: 'go', car }]),
        to: () => null,
        // The bot runs while he is near and goes back for him when he is not
        aim: () => (dist(car, x.player) < 330 ? { flee: true } : { to: car }),
        part: () => t / time,
        timer: () => time - t,
        sub: () => (close() ? 'He is right behind you' : 'Too far: let him catch up'),
    };
}

// What a car has lost by now. Shared by ram and boss: bits fly off at each quarter
function bruise(x, car, max, brace = 1) {
    let left = max;
    let calm = 0;
    let shed = 0;
    let mine = x.player.health;
    let lean = 0;
    return {
        get left() { return left; },
        take(dt, weight = () => 1) {
            calm -= dt;
            let took = 0;
            // Whoever rams on purpose braces for it: brace is the share of the damage you still feel
            const p = x.player;
            if (brace < 1 && p.health < mine && x.hits.some((h) => h.other === car)) p.health = mine - (mine - p.health) * brace;
            mine = p.health;
            // Glued to his bumper at speed there is no bang any more, but it still wears him down
            lean = dist(car, p) < car.hl + car.rad + p.hl + p.rad + 6 && p.speed > 60 ? lean + dt : 0;
            const hits = lean > 1.3 ? [...x.hits, { other: car, power: 0.2, x: p.x, y: p.y }] : x.hits;
            for (const h of hits) {
                if (h.other !== car || calm > 0 || h.power < 0.1) continue;
                const w = weight(h);
                if (!w) continue;
                calm = 0.55;
                lean = 0;
                // A boosted hit is worth two: what you learned earlier pays off here
                const n = (h.boost || h.power > 0.62 ? 2 : 1) * w;
                took += n;
                left = Math.max(0, left - n);
                x.emit({ type: 'hurt', x: car.x, y: car.y, big: n > 1, left, of: max, car });
            }
            while (shed < 3 && left <= max * (1 - (shed + 1) * 0.25)) {
                shed += 1;
                x.emit({ type: 'shed', x: car.x, y: car.y, a: car.a, step: shed, car });
            }
            return took;
        },
    };
}

export function ram(x, s) {
    const t = s.target;
    const line = t.route ? x.route(t.route, { loop: t.loop ?? true }) : null;
    const car = x.target(t, line && { type: 'flee', route: line.lane, loop: t.loop ?? true });
    car.immortal = true; // hits decide, not dents
    x.player.health = x.player.maxHealth; // a fair start: the stage before may have been a ram too
    const max = t.hp ?? 5;
    const body = bruise(x, car, max, 0.25);
    const total = s.drops ?? 0;
    const things = [];
    const base = t.speed ?? Math.min(190, (car.spec?.speed ?? 200) * 0.85);
    let got = 0;
    let far = 0;
    let stopped = false;
    const spill = (n) => {
        while (things.length < Math.min(n, total)) {
            const i = things.length;
            const back = car.a + Math.PI + (i % 2 ? 0.5 : -0.5);
            const at = x.clear({ x: car.x + Math.cos(back) * 44, y: car.y + Math.sin(back) * 44 });
            things.push({ x: at.x, y: at.y, got: false, item: x.item({ kind: s.what ?? 'fuse', x: at.x, y: at.y }) });
            x.emit({ type: 'spill', x: at.x, y: at.y, what: s.what ?? 'fuse', n: things.length, of: total });
        }
    };
    const left = () => things.filter((q) => !q.got);
    return {
        update(dt) {
            const p = x.player;
            const d = dist(p, car);
            if (!stopped) {
                if (body.take(dt)) {
                    x.bark('hit');
                    spill(Math.floor(((max - body.left) / max) * total + 0.001));
                }
                if (body.left <= max * 0.4) x.bark('low');
                // The driver looks in the mirror: quick when you are on his bumper, careless when he thinks he is clear
                x.drive(car, clamp(base * (d < 160 ? 1.08 : d > 520 ? 0.62 : 0.95) - x.ease * 12, 60, 260));
                far = d > (s.lose ?? 1500) ? far + dt : 0;
                if (far > 6) return { fail: 'gone' };
                if (body.left <= 0 || car.dead) {
                    stopped = true;
                    x.stop(car);
                    spill(total);
                    x.emit({ type: 'wreck', x: car.x, y: car.y, car });
                }
            }
            for (const q of left()) {
                if (dist(p, q) > 40) continue;
                q.got = true;
                got += 1;
                x.dropItem(q.item);
                x.emit({ type: 'pick', what: s.what ?? 'fuse', x: q.x, y: q.y, n: got, of: total });
                x.bark('count');
            }
            return stopped && got >= total;
        },
        goals() {
            const list = left().map((q) => ({ x: q.x, y: q.y, r: 30, kind: 'pick' }));
            if (!stopped) return [{ x: car.x, y: car.y, r: 40, kind: 'smash', car }, ...list];
            const first = x.nearest(list);
            return goFirst(list.map((g) => (g === first ? { ...g, kind: 'go' } : g)));
        },
        aim: () => (stopped ? { to: x.nearest(left()), r: 34 } : { ram: car }),
        part: () => (1 - body.left / max) * (total ? 0.6 : 1) + (total ? (got / total) * 0.4 : 0),
        sub: () => (stopped ? null : x.metres(car)),
        progress: () => (stopped && total ? { n: got, of: total, label: s.what ?? 'fuse' } : { n: max - body.left, of: max, label: 'hits' }),
        meter: () => (stopped ? null : { id: 'target', value: body.left / max, label: t.name ?? 'Truck' }),
    };
}

export function tail(x, s) {
    const t = s.target;
    const line = x.route(t.route);
    const car = x.target(t, { type: 'convoy', route: line.lane });
    const speed = t.speed ?? 130;
    const near = s.near;
    const far = s.far * (1 + x.ease * 0.12);
    let wary = 0;
    let lost = 0;
    let d = 0;
    return {
        update(dt) {
            const gap = dist(x.player, car);
            x.drive(car, speed);
            if (x.hits.some((h) => h.other === car)) return { fail: 'close' };
            wary = gap < near ? wary + dt / 2.4 : Math.max(0, wary - dt / 3);
            lost = gap > far ? lost + dt / 6 : Math.max(0, lost - dt / 2);
            if (gap < near * 1.15) x.bark('near');
            if (gap > far * 0.9) x.bark('lost');
            if (wary >= 1) return { fail: 'close' };
            if (lost >= 1) return { fail: 'far' };
            d = line.project(car, d - 80, d + 300).d;
            return d > line.length - 70 || !!x.arrived(car, line);
        },
        goals: () => [{ x: car.x, y: car.y, r: near, kind: 'avoid', car }],
        to: () => (dist(x.player, car) > near * 1.4 ? car : null),
        aim: () => ({ shadow: car, near, far }),
        part: () => d / line.length,
        sub: () => {
            const gap = dist(x.player, car);
            return gap < near * 1.25 ? 'Too close' : gap > far * 0.85 ? 'Too far' : 'Good distance';
        },
        // 0 = bumper to bumper, 1 = out of sight; good says whether you are fine where you are
        meter: () => {
            const gap = dist(x.player, car);
            return { id: 'tail', value: clamp(gap / (far * 1.1), 0, 1), from: near / (far * 1.1), to: 1 / 1.1, label: 'Distance', bad: gap < near || gap > far, wary: Math.max(wary, lost) };
        },
    };
}

export function sneak(x, s) {
    const at = x.place(s.at);
    const r = s.r ?? 50;
    const start = Math.max(1, dist(x.player, at));
    const guards = s.guards.map((g) => {
        const loop = g.loop ?? true;
        const foot = ['guard', 'cop', 'worker'].includes(g.kind);
        const pts = foot ? g.path.map((q) => x.place(q)) : x.route(g.path, { loop }).pts;
        // Caught a few times already: they look less far
        const dim = 1 - x.ease * 0.15;
        const cone = { half: (g.cone?.half ?? (foot ? 0.5 : 0.42)) * dim, range: (g.cone?.range ?? (foot ? 130 : 210)) * dim };
        return x.spawn({ kind: g.kind ?? 'patrol', at: g.path[0], ai: { type: 'guard', path: pts, loop, cone, speed: g.speed, pause: g.pause } });
    });
    let raised = false;
    // The guards are the only eyes here. A passing patrol that bumps into somebody waiting in the dark is just bad luck
    const patrols = x.sim.opts.patrols;
    x.sim.opts.patrols = 0;
    for (const c of [...x.sim.cars]) if (c.own === 'patrol' && dist(c, x.player) > 420) x.sim.remove(c);
    return {
        close: () => { x.sim.opts.patrols = patrols; },
        update() {
            if (!raised && x.events.some((e) => e.type === 'spotted')) {
                if (s.alarm !== 'chase') return { fail: 'seen' };
                raised = true;
                x.bark('seen');
                x.police(s.heat || 2);
            }
            return dist(x.player, at) < r;
        },
        goals: () => [{ x: at.x, y: at.y, r, kind: 'go' }],
        aim: () => ({ to: at, hide: !raised, guards, r }),
        part: () => 1 - dist(x.player, at) / start,
        sub: () => x.metres(at),
    };
}

export function smash(x, s) {
    const r = s.r ?? 32;
    const min = s.min ?? 60;
    const things = s.targets.map((p) => {
        const at = x.place(p);
        const what = p.what ?? s.what;
        return { x: at.x, y: at.y, what, frees: p.frees, gap: p.gap, done: false, item: x.box({ kind: what, x: at.x, y: at.y, min }) };
    });
    let n = 0;
    const left = () => things.filter((t) => !t.done);
    const next = () => (s.ordered ? left()[0] : x.nearest(left()));
    return {
        update() {
            const p = x.player;
            for (const t of left()) {
                if (!t.item.gone) {
                    // Leaning on it does nothing: say so once per visit
                    if (dist(p, t) < r && p.speed < min * 0.7) {
                        t.slow = (t.slow ?? 0) + 1;
                        if (t.slow === 40) x.emit({ type: 'toast', text: 'Take a run at it' });
                    } else if (dist(p, t) > r * 2) t.slow = 0;
                    continue;
                }
                t.done = true;
                n += 1;
                x.dropItem(t.item);
                x.wreckage(t.what, t);
                x.emit({ type: 'smash', what: t.what, x: t.x, y: t.y, n, of: things.length });
                if (t.frees) x.join(t.frees, t.gap);
                x.bark('count');
            }
            return n >= things.length;
        },
        goals: () => left().map((t) => ({ x: t.x, y: t.y, r, kind: 'smash', what: t.what })).sort((a, b) => dist(a, x.player) - dist(b, x.player)),
        to: () => next(),
        aim: () => ({ to: next(), r: r * 0.7, fast: min + 30 }),
        part: () => n / things.length,
        sub: () => x.metres(next()),
        progress: () => ({ n, of: things.length, label: s.label ?? 'smashed' }),
    };
}

export function outrun(x, s) {
    const line = x.route(s.route);
    const lead = s.lead ?? 340;
    let d = Math.max(0, line.project(x.player, 0, 500).d);
    let w = d - lead;
    let t = 0;
    const speed = s.speed * (1 - x.ease * 0.06);
    let seen = lead;        // the gap as it is drawn, without jumps
    let facing = null;      // the way the front rolls
    const at = () => {
        const p = line.point(Math.max(0, w));
        // Before the route begins the wave comes straight at its first stretch
        return w < 0 ? { x: p.x + Math.cos(p.a) * w, y: p.y + Math.sin(p.a) * w, a: p.a } : p;
    };
    return {
        update(dt) {
            t += dt;
            d = Math.max(d - 40, line.project(x.player, d - 200, d + 500).d);
            const gap = d - w;
            // It breathes: far behind, where nobody sees it, it may run; close by it eases off. Standing still costs about two seconds
            const k = gap > 560 ? 2.2 : gap > 430 ? 1.6 : gap > 330 ? 1.22 : gap > 250 ? 1.07 : gap < 70 ? 0.42 : gap < 130 ? 0.6 : gap < 200 ? 0.86 : 1;
            w += speed * k * Math.min(1, t / 1.5) * dt;
            if (gap < 210) x.bark('near');
            // The front stands behind you, on the side it is coming from, as far as your lead is long. Drawn across the road
            // where it really is, it would reach round corners and swallow people who are well ahead
            const from = at();
            const you = x.player;
            if (dist(from, you) > 40) {
                const a = Math.atan2(you.y - from.y, you.x - from.x);
                const turn = facing === null ? 0 : Math.atan2(Math.sin(a - facing), Math.cos(a - facing));
                facing = facing === null ? a : facing + clamp(turn, -1.6 * dt, 1.6 * dt);
            }
            facing ??= from.a;
            seen += (gap - seen) * Math.min(1, dt * 5);
            const back = Math.max(0, seen) + 80;        // its ragged edge reaches that far out
            x.setDark({ x: you.x - Math.cos(facing) * back, y: you.y - Math.sin(facing) * back, a: facing, edge: 90, what: s.what, gap: seen });
            if (gap < 14) return { fail: s.what };
            return d >= line.length - 50;
        },
        goals: () => [{ ...line.point(line.length), r: 60, kind: 'go' }],
        to: () => ({ path: line.slice(d, line.length) }),
        aim: () => ({ line, d, hurry: true }),
        part: () => d / line.length,
        sub: () => null,
        meter: () => ({ id: 'wave', value: clamp((d - w) / 600, 0, 1), label: 'Lead', bad: d - w < 200 }),
        close: () => x.setDark(null),
    };
}

export function escort(x, s) {
    const t = s.target;
    const line = x.route(t.route);
    const car = x.target({ team: 'friend', ...t }, { type: 'convoy', route: line.lane });
    const max = (t.hp ?? 100) * (1 + x.ease * 0.25);
    x.toughness(car, max);
    const speed = t.speed ?? 140;
    const wait = s.far ?? 560;
    const foes = Array.isArray(s.foes) ? s.foes : s.foes ? [s.foes] : [];
    const alive = [];
    let sent = 0;
    let t0 = 0;
    let d = 0;
    let waiting = false;
    let held = 0;
    const quota = foes.reduce((n, f) => n + (f.n ?? 1), 0);
    const pickFoe = (i) => foes.find((f) => (i -= f.n ?? 1) < 0) ?? foes[0];
    return {
        update(dt) {
            t0 += dt;
            const gap = dist(x.player, car);
            // They wait for you when you fall behind; nobody likes an escort that drives off alone
            if (gap > wait && !waiting) {
                waiting = true;
                x.bark('lost');
            } else if (gap < wait * 0.75) waiting = false;
            x.drive(car, waiting ? 0 : speed);
            // Boxed in by traffic or by his own friends: after a moment he pushes his way out
            if (held < 0) {
                held += dt;
                if (held >= 0) x.shove(car, false);
            } else {
                held = !waiting && car.speed < 12 ? held + dt : 0;
                if (held > 2) {
                    held = -1.4;
                    x.shove(car, true);
                }
            }
            d = Math.max(d, line.project(car, d - 60, d + 300).d);
            if (sent < quota && t0 > (s.every ?? 9) * (sent + 0.35) && alive.filter((c) => !c.dead).length < 3) {
                const f = pickFoe(sent);
                sent += 1;
                alive.push(x.spawnNear({ team: 'voss', kind: 'vossedan', ...f, ai: { type: 'follow', target: car, gap: 0 } }, car));
                x.bark('seen');
            }
            for (const h of x.hits) {
                const foe = alive.find((c) => c === h.other && !c.dead);
                if (foe && h.power > 0.18) x.batter(foe, h.boost ? 2 : 1, 2);
            }
            const hp = x.healthOf(car);
            if (hp < max * 0.35) x.bark('low');
            if (hp <= 0 || car.dead) return { fail: 'dead' };
            return d > line.length - 70 || !!x.arrived(car, line);
        },
        goals() {
            const bad = alive.filter((c) => !c.dead).map((c) => ({ x: c.x, y: c.y, r: 30, kind: 'smash', car: c }));
            return [{ x: car.x, y: car.y, r: 36, kind: 'go', car }, ...bad];
        },
        to: () => (dist(x.player, car) > 220 ? car : null),
        aim: () => ({ guard: car, foes: alive.filter((c) => !c.dead) }),
        part: () => d / line.length,
        sub: () => (waiting ? 'They are waiting for you' : null),
        meter: () => ({ id: 'friend', value: clamp(x.healthOf(car) / max, 0, 1), label: t.name ?? 'Them', bad: x.healthOf(car) < max * 0.35 }),
    };
}

export function race(x, s) {
    const laps = s.laps ?? 1;
    const course = x.route(s.route, { loop: laps > 1, laps });
    const marks = course.marks.slice(1); // the first one is where you are standing
    const r = s.r ?? 100;
    const rivals = (s.rivals ?? []).map((o, i) => ({ name: 'Rival', skill: 0.6, ...o, i, d: 0, car: null }));
    const total = rivals.length + 1;
    let phase = 'grid';
    let t = 0;
    let shown = 4;
    let next = 0;
    let d = 0;
    let pos = 1;
    let over = 0;
    const count = s.count ?? 3;
    x.grid(course, rivals);
    return {
        clockHeld: () => phase === 'grid',
        update(dt) {
            t += dt;
            if (phase === 'grid') {
                const n = Math.max(0, count - Math.floor(t / 0.85));
                if (n < shown) {
                    shown = n;
                    x.emit({ type: 'count', n });
                }
                x.pin(n > 0);
                if (n > 0) return false;
                phase = 'go';
                rivals.forEach((o) => x.release(o.car, { type: 'race', route: course.pts, skill: o.skill }));
            }
            const target = marks[next];
            d = Math.max(d, Math.min(target.d + 20, course.project(x.player, d - 80, target.d + 40).d));
            if (dist(x.player, target) < r) {
                d = Math.max(d, target.d);
                next += 1;
                if (s.refill) x.addTime(s.refill);
                if (next < marks.length) x.emit({ type: 'gate', x: target.x, y: target.y, n: next, of: marks.length });
            }
            let ahead = 0;
            for (const o of rivals) {
                o.d = Math.max(o.d, course.project(o.car, o.d - 40, o.d + 260).d);
                if (o.d > d) ahead += 1;
                // A nudge, not a rope: they push when you lead and breathe when you are far back
                x.pace(o.car, clamp(o.skill + clamp((d - o.d) / 1400, -0.22, 0.12), 0.1, 1), 1 - x.ease * 0.05);
                if (o.d >= course.length - 40 && !o.home) {
                    o.home = true;
                    over += 1;
                }
            }
            if (ahead + 1 !== pos) {
                const better = ahead + 1 < pos;
                pos = ahead + 1;
                x.emit({ type: 'place', n: pos, of: total, better });
                x.bark(better ? 'near' : 'lost');
            }
            if (over >= (s.place ?? 1)) return { fail: 'beaten' };
            return next >= marks.length;
        },
        goals: () => marks.slice(next, next + 2).map((m, i) => ({ x: m.x, y: m.y, r: i ? 60 : r * 0.7, kind: i ? 'pick' : 'go' })),
        to: () => ({ path: course.slice(d, Math.min(course.length, d + 1500)) }),
        aim: () => (phase === 'grid' ? { still: true } : { line: course, d, hurry: true, marks, next }),
        part: () => d / course.length,
        sub: () => (laps > 1 ? `Lap ${Math.min(laps, 1 + Math.floor(d / (course.length / laps)))} of ${laps}` : null),
        progress: () => (total > 1 ? { n: pos, of: total, label: 'place' } : { n: next, of: marks.length, label: 'gates' }),
        close: () => x.pin(false),
    };
}

export function tow(x, s) {
    const from = x.place(s.from);
    const to = x.place(s.to);
    const r = s.r ?? 64;
    const car = x.spawn({ kind: s.what, at: s.from, ai: { type: 'park' }, team: 'friend' });
    let hooked = false;
    const start = Math.max(1, dist(from, to));
    return {
        update() {
            const p = x.player;
            if (!hooked) {
                if (dist(p, car) < 52 && p.speed < 130) {
                    hooked = true;
                    x.hook(car);
                    x.emit({ type: 'hook', x: car.x, y: car.y, on: true });
                }
                return false;
            }
            if (!x.hooked(car)) {
                hooked = false;
                x.emit({ type: 'hook', x: car.x, y: car.y, on: false });
                x.bark('lost');
                return false;
            }
            if (dist(car, to) < r || (dist(p, to) < r * 0.8 && dist(car, to) < r * 1.7)) {
                x.unhook(car);
                x.emit({ type: 'hook', x: car.x, y: car.y, on: false });
                x.stop(car);
                return true;
            }
            return false;
        },
        goals: () => (hooked ? [{ x: to.x, y: to.y, r, kind: 'go' }] : [{ x: car.x, y: car.y, r: 44, kind: 'go', car }]),
        aim: () => (hooked ? { to, r: 24, careful: true } : { to: car, r: 40, stop: true, touch: car }),
        part: () => (hooked ? 1 - dist(car, to) / start : 0),
        sub: () => (hooked ? x.metres(to) : 'Drive up close to hook on'),
        close: () => x.unhook(car),
    };
}

export function pulsehit(x, s) {
    const cars = s.targets.map((g) => x.spawn(g));
    const need = Math.min(s.n ?? cars.length, cars.length);
    const out = new Set();
    let fired = null;
    const left = () => cars.filter((c) => !out.has(c));
    return {
        update() {
            for (const e of x.events) {
                if (e.type === 'pulse') fired = { x: e.x ?? x.player.x, y: e.y ?? x.player.y };
                if (e.type === 'disabled' && cars.includes(e.car)) hit(e.car);
            }
            for (const c of left()) if (c.disabled > 0 || c.dead) hit(c);
            fired = null;
            return out.size >= need;

            function hit(c) {
                if (out.has(c)) return;
                out.add(c);
                x.stop(c);
                x.emit({ type: 'zap', x: c.x, y: c.y, n: out.size, of: need, car: c });
                x.bark('count');
            }
        },
        goals: () => left().map((c) => ({ x: c.x, y: c.y, r: 34, kind: 'smash', car: c })).sort((a, b) => dist(a, x.player) - dist(b, x.player)),
        to: () => x.nearest(left()),
        aim: () => ({ zap: x.nearest(left()), others: left() }),
        part: () => out.size / need,
        sub: () => x.metres(x.nearest(left())),
        progress: () => ({ n: out.size, of: need, label: 'knocked out' }),
    };
}

export function herd(x, s) {
    const to = x.place(s.to);
    const homeward = (t) => {
        // Which way is home from here? Round the houses, not through them. Looked up now and then, not every tick
        if (!t.way || t.wayT <= 0) {
            t.wayT = 0.8;
            t.way = x.way(t, to);
        }
        const q = t.way.find((p) => dist(p, t) > 34) ?? to;
        return Math.atan2(q.y - t.y, q.x - t.x);
    };
    const r = s.r ?? 84;
    const things = (s.from ? Array.from({ length: s.n }, (_, i) => {
        const p = x.place(Array.isArray(s.from) && typeof s.from[0] !== 'number' ? s.from[i % s.from.length] : s.from); // [2, 7, 'plaza'] is one place, everything else is a list
        return x.clear({ x: p.x + Math.cos(i * 2.4) * 20, y: p.y + Math.sin(i * 2.4) * 20 });
    }) : x.scatter(s.n)).map((p) => ({ x: p.x, y: p.y, vx: 0, vy: 0, in: false, item: x.item({ kind: s.what, x: p.x, y: p.y }) }));
    const left = () => things.filter((t) => !t.in);
    return {
        update(dt) {
            const p = x.player;
            for (const t of things) {
                const d = dist(t, p);
                const goal = dist(t, to);
                if (!t.in && d < 78) {
                    // Away from the bumper but leaning towards home: a push that is nearly right is right
                    t.wayT -= dt;
                    const push = (1 - d / 78) * (300 + p.speed * 2.6);
                    const home = homeward(t);
                    t.vx += ((t.x - p.x) / (d || 1) * 0.6 + Math.cos(home) * 0.75) * push * dt;
                    t.vy += ((t.y - p.y) / (d || 1) * 0.6 + Math.sin(home) * 0.75) * push * dt;
                }
                if (goal < r && !t.in) {
                    t.in = true;
                    x.emit({ type: 'pick', what: s.what, x: t.x, y: t.y, n: things.length - left().length, of: things.length });
                    x.bark('count');
                }
                if (t.in && goal > r * 0.4) {
                    t.vx += ((to.x - t.x) / goal) * 120 * dt;
                    t.vy += ((to.y - t.y) / goal) * 120 * dt;
                }
                const drag = Math.exp(-dt * (t.in ? 3 : 1.7));
                t.vx *= drag;
                t.vy *= drag;
                const nx = t.x + t.vx * dt;
                const ny = t.y + t.vy * dt;
                if (x.free(nx, t.y)) t.x = nx; else t.vx *= -0.5;
                if (x.free(t.x, ny)) t.y = ny; else t.vy *= -0.5;
                x.moveItem(t.item, t);
            }
            return left().length === 0;
        },
        goals: () => [{ x: to.x, y: to.y, r, kind: 'go' }, ...left().map((t) => ({ x: t.x, y: t.y, r: 20, kind: 'pick' }))],
        to: () => {
            const t = x.nearest(left());
            return t && dist(t, x.player) > 160 ? t : null;
        },
        aim: () => ({ push: x.nearest(left()), into: to }),
        part: () => 1 - left().length / things.length,
        progress: () => ({ n: things.length - left().length, of: things.length, label: s.label ?? s.what }),
    };
}

export function boss(x, s) {
    const car = x.spawnNear({ kind: s.kind, paint1: s.paint1, team: x.teamOf(s.kind), at: s.at, ai: { type: 'park' } }, x.player);
    car.immortal = true;
    const max = s.hp;
    const body = bruise(x, car, max, 0.4);
    const line = s.route ? x.route(s.route, { loop: true }) : null;
    const share = max / s.phases.length;
    let i = -1;
    let t = 0;
    let wedged = 0;
    const enter = (n) => {
        i = n;
        t = 0;
        const ph = s.phases[i];
        x.emit({ type: 'phase', n: i + 1, of: s.phases.length, who: s.who });
        if (ph.say) x.say(ph.say);
        if (ph.heat != null) x.police(ph.heat);
        for (const c of ph.spawn ?? []) x.spawnNear(c, x.player);
        if (ph.do === 'flee' && (ph.route || line)) {
            const l = ph.route ? x.route(ph.route, { loop: true }) : line;
            x.release(car, { type: 'flee', route: l.lane, loop: true });
        } else x.hunt(car);
    };
    return {
        update(dt) {
            if (i < 0) enter(0);
            t += dt;
            const ph = s.phases[i];
            // Nose to nose in a corner nobody can win: he backs off along his route and comes again
            if (ph.do !== 'flee' && line && !(car.disabled > 0)) {
                if (wedged >= 0) {
                    wedged = car.speed < 15 && dist(car, x.player) < 110 ? wedged + dt : 0;
                    if (wedged > 1.5) {
                        wedged = -2.5;
                        x.release(car, { type: 'flee', route: line.lane, loop: true });
                    }
                } else if ((wedged += dt) >= 0) x.hunt(car);
            }
            // Running away he stays just catchable, also for somebody who never found the boost key
            if (ph.do === 'flee' || ph.speed) x.drive(car, (ph.speed ?? 215) - x.ease * 12);
            // His front is all bull bar: hits count from behind, from the side, or while the pulse has him stopped
            const took = body.take(dt, (h) => {
                if (car.disabled > 0) return 2;
                const nose = Math.cos(Math.atan2(h.y - car.y, h.x - car.x) - car.a);
                return nose > 0.75 && ph.do !== 'flee' && !h.boost ? 0 : 1;
            });
            if (took) x.bark('hit');
            if (body.left <= max * 0.35) x.bark('low');
            if (body.left <= 0 || car.dead) {
                x.stop(car);
                x.emit({ type: 'wreck', x: car.x, y: car.y, car, boss: s.who });
                return true;
            }
            if (i < s.phases.length - 1 && (body.left <= max - share * (i + 1) || (ph.time && t > ph.time))) enter(i + 1);
            return false;
        },
        goals: () => [{ x: car.x, y: car.y, r: 40, kind: 'smash', car }],
        to: () => (dist(x.player, car) > 300 ? car : null),
        aim: () => ({ ram: car, boss: true }),
        part: () => 1 - body.left / max,
        meter: () => ({ id: 'boss', value: body.left / max, label: s.name ?? s.who, big: true }),
    };
}

// Everybody else's hands on the wheel. Every brain ends in the same thing the
// player has: a direction and a boost key.
import { clamp, wrap, hyp, lerp } from './util.js';
import { TUNE } from './drive.js';

export function createAI(sim) {
    const { nav, rng } = sim;

    // --- Following a line -------------------------------------------------------
    // points: places far apart. The line between them runs along the streets.
    function makeTrack(points, { loop = false, gates = false, direct = false } = {}) {
        const pts = [];
        const add = (p) => { const l = pts[pts.length - 1]; if (!l || hyp(l.x - p.x, l.y - p.y) > 6) pts.push({ x: p.x, y: p.y }); };
        const list = loop ? [...points, points[0]] : points;
        for (let i = 0; i < list.length; i++) {
            if (i === 0) { add(list[0]); continue; }
            const a = list[i - 1], b = list[i], d = hyp(a.x - b.x, a.y - b.y);
            if (!direct && !(d < 420 && nav.drivable(a.x, a.y, b.x, b.y, 12))) {
                const way = nav.route(a.x, a.y, b.x, b.y, { gates }) || nav.route(a.x, a.y, b.x, b.y, { gates: false });
                if (way) way.forEach(add);
            }
            add(b);
        }
        return finishTrack(clean(pts), loop);
    }
    // Drop points that make the line double back on itself for a few pixels
    function clean(pts) {
        for (let pass = 0; pass < 2; pass++) for (let i = pts.length - 2; i > 0; i--) {
            const a = pts[i - 1], b = pts[i], c = pts[i + 1];
            const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - b.x, vy = c.y - b.y;
            const lu = hyp(ux, uy), lv = hyp(vx, vy), dot = (ux * vx + uy * vy) / (lu * lv || 1);
            if (dot > 0.995 || (dot < -0.4 && Math.min(lu, lv) < 90) || Math.min(lu, lv) < 8) pts.splice(i, 1);
        }
        return pts;
    }
    function finishTrack(pts, loop = false) {
        const cum = new Float32Array(pts.length);
        for (let i = 1; i < pts.length; i++) cum[i] = cum[i - 1] + hyp(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        return { pts, cum, length: cum[pts.length - 1] || 0, loop };
    }
    // Distance along a track. `hint` is the last answer: progress never jumps to another lap
    // and never runs backwards, so a street driven there and back again counts both ways
    function trackPos(track, x, y, hint = -1) {
        const { pts, cum } = track;
        let best = Infinity, at = Math.max(0, hint);
        for (let i = 1; i < pts.length; i++) {
            if (hint >= 0 && (cum[i] < hint || cum[i - 1] > hint + 420)) continue;
            const a = pts[i - 1], l = cum[i] - cum[i - 1] || 1;
            const ux = (pts[i].x - a.x) / l, uy = (pts[i].y - a.y) / l;
            const t = clamp((x - a.x) * ux + (y - a.y) * uy, hint >= 0 ? clamp(hint - cum[i - 1], 0, l) : 0, l);
            const d = hyp(x - a.x - ux * t, y - a.y - uy * t) + (hint >= 0 ? Math.abs(cum[i - 1] + t - hint) * 0.02 : 0);
            if (d < best) { best = d; at = cum[i - 1] + t; }
        }
        trackPos.off = best;
        return at;
    }
    function trackPoint(track, s) {
        const { pts, cum } = track;
        s = clamp(s, 0, track.length);
        let i = 1;
        while (i < pts.length - 1 && cum[i] < s) i++;
        const a = pts[i - 1], b = pts[i] || a, k = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
        return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), a: Math.atan2(b.y - a.y, b.x - a.x) };
    }

    // st: {i: next point, lap}. Returns distance left, or 0 when finished.
    // The turn starts early enough that the arc ends up on the next street.
    function follow(car, ctl, track, st, speed, { corner = 175, lane = 0, stop = false } = {}) {
        const { pts } = track, n = pts.length;
        if (st.i === undefined) { st.i = 1; st.lap = 0; }
        if (st.i >= n) { ctl.mx = ctl.my = 0; ctl.brake = 1; return 0; }
        const v = car.speed;
        let a = pts[st.i - 1], b = pts[st.i];
        let l = hyp(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l;
        let left = (b.x - car.x) * ux + (b.y - car.y) * uy;
        const off = Math.abs((car.x - a.x) * -uy + (car.y - a.y) * ux);
        let next = pts[st.i + 1];
        if (!next && track.loop) next = pts[1];
        let bend = 0;
        if (next) bend = Math.abs(wrap(Math.atan2(next.y - b.y, next.x - b.x) - Math.atan2(uy, ux)));
        const radius = Math.min(v, corner * 1.2) / (TUNE.turnTop * car.spec.turn);
        const lead = next ? clamp(radius * Math.tan(Math.min(bend, 2) / 2) + v * 0.09 * Math.min(1, bend), 14, 120) : stop ? 8 : 26;
        if (left < lead && (off < 90 || left < -10)) {
            st.i++;
            st.fresh = true;
            if (st.i >= n && track.loop) { st.i = 1; st.lap++; }
            if (st.i >= n) return 0;
            a = pts[st.i - 1]; b = pts[st.i];
            l = hyp(b.x - a.x, b.y - a.y) || 1; ux = (b.x - a.x) / l; uy = (b.y - a.y) / l;
            left = (b.x - car.x) * ux + (b.y - car.y) * uy;
            next = pts[st.i + 1] || (track.loop ? pts[1] : null);
            bend = next ? Math.abs(wrap(Math.atan2(next.y - b.y, next.x - b.x) - Math.atan2(uy, ux))) : 0;
        }
        // Slow down for the bend, no earlier than needed
        const slow = lerp(speed, Math.min(speed, corner), clamp(bend / 1.2, 0, 1));
        const need = Math.max(0, v * v - slow * slow) / 1300;
        if (next ? left < need + lead + 6 : stop && left < need + v * v / 1500 + 14) speed = next ? slow : clamp(left * 2.2, 26, speed);
        const t = l - left;
        const ahead = Math.min(Math.max(t, 0) + 42 + v * 0.26, l + (next ? 0 : 20));
        let gx = a.x + ux * ahead - uy * lane, gy = a.y + uy * ahead + ux * lane;
        if (left < -30 && !next) { gx = b.x; gy = b.y; }
        head(car, ctl, Math.atan2(gy - car.y, gx - car.x), speed);
        st.left = left;
        return track.cum[n - 1] - track.cum[st.i] + Math.max(0, left);
    }

    function head(car, ctl, dir, speed) {
        const m = clamp(speed / (car.spec.speed * car.pace), 0.15, 1);
        ctl.mx = Math.cos(dir) * m; ctl.my = Math.sin(dir) * m; ctl.cap = speed;
        ctl.brake = car.speed > speed + 14 ? 1 : 0;
    }

    // Straight at a point, feeling for walls on the way
    const FEEL = [0, 0.3, -0.3, 0.62, -0.62, 1, -1, 1.45, -1.45];
    function seek(car, ctl, x, y, speed) {
        const dir = Math.atan2(y - car.y, x - car.x);
        const dist = hyp(x - car.x, y - car.y);
        const reach = Math.min(26 + car.speed * 0.34, dist + 6);
        let pick = dir, far = -1;
        const flip = car.id & 1 ? -1 : 1;
        for (let i = 0; i < FEEL.length; i++) {
            const a = dir + FEEL[i] * flip;
            const c = Math.cos(a), s = Math.sin(a), r = car.rad * 0.9;
            const room = Math.min(nav.ray(car.x - s * r, car.y + c * r, c, s, reach), nav.ray(car.x + s * r, car.y - c * r, c, s, reach));
            if (room >= reach) { pick = a; far = reach; break; }
            if (room > far + 8) { far = room; pick = a; }
        }
        if (far < reach) speed = Math.min(speed, 60 + far * 1.6);
        head(car, ctl, pick, speed);
        return dist;
    }

    // Drive to a place: straight if the way is clear, else by the streets.
    // Only one route is worked out per tick, so a whole pack thinking is still cheap.
    function goTo(car, ctl, x, y, speed, opts = {}) {
        const ai = car.ai;
        const d = hyp(x - car.x, y - car.y);
        ai.direct = (ai.direct || 0) - sim.dt;
        if (d < (opts.near || 380)) {
            if (ai.direct <= 0) {
                ai.direct = 0.2 + (car.id % 5) * 0.02;
                ai.clear = nav.drivable(car.x, car.y, x, y, car.rad * 0.8);
            }
            if (ai.clear || d < 40) { ai.way = null; return seek(car, ctl, x, y, speed); }
        } else ai.clear = false;
        const moved = ai.way ? hyp(ai.wayX - x, ai.wayY - y) : 1e9;
        if ((!ai.way || moved > 110 || ai.wayT < sim.time - 2.5) && sim.thinking > 0 && !(ai.wayT > sim.time - 0.35)) {
            sim.thinking--;
            const pts = nav.route(car.x, car.y, x, y, { gates: opts.gates !== false, salt: opts.salt || 0 });
            ai.wayT = sim.time;
            if (pts) {
                ai.way = finishTrack(clean(pts)); ai.wayX = x; ai.wayY = y; ai.on = {};
                // Already heading down the first street: do not go back to its start
                if (ai.way.pts.length > 2) {
                    const [p0, p1] = ai.way.pts;
                    if ((p1.x - p0.x) * (car.x - p0.x) + (p1.y - p0.y) * (car.y - p0.y) > 0) p0.x = car.x, p0.y = car.y;
                }
            } else if (!ai.way) return seek(car, ctl, x, y, speed);
        }
        if (!ai.way) { seek(car, ctl, x, y, speed * 0.6); return d; }
        const left = follow(car, ctl, ai.way, ai.on, speed, { corner: opts.corner || 170, lane: opts.lane || 0 });
        if (left <= 0) { ai.way = null; seek(car, ctl, x, y, speed); }
        return Math.max(left, d);
    }

    // --- Brains -------------------------------------------------------------------
    const targetOf = (ai) => (ai.target === 'player' || !ai.target ? sim.player : ai.target);

    const brains = {
        park(car, ctl) { ctl.mx = ctl.my = 0; ctl.brake = 1; },

        traffic: (car, ctl, dt) => sim.traffic.driveTraffic(car, ctl, dt),

        patrol(car, ctl, dt) {
            const ai = car.ai;
            if (sim.police.state === 'alert' && ai.look) {
                const d = goTo(car, ctl, ai.look.x, ai.look.y, 150);
                if (d < 60) { ctl.mx = ctl.my = 0; car.cone.a = car.a + Math.sin(sim.time * 2) * 0.9; return; }
            } else {
                const gap = sim.traffic.gapAhead(car, 20 + car.speed * 0.5), who = sim.traffic.gapAhead.who;
                // Nose to nose with somebody just as patient: after a moment squeeze past
                ai.still = car.speed < 8 ? (ai.still || 0) + dt : 0;
                if (ai.still > 1.6 + (car.id % 4) * 0.4 && who !== sim.player) car.pass = 2.2;
                if (car.pass > 0) car.pass -= dt;
                sim.traffic.cruise(car, ctl, gap < 12 && !(car.pass > 0) ? 0 : ai.speed || 74, dt);
            }
        },

        chase: (car, ctl, dt) => sim.police.chase(car, ctl, dt),

        race(car, ctl, dt) {
            const ai = car.ai, skill = ai.skill ?? 0.7;
            if (!ai.track) { ai.track = makeTrack(ai.route, { loop: !!ai.loop || ai.laps > 1 }); ai.on = {}; ai.pos = 0; ai.lane = rng.range(-12, 12); ai.nerve = 1; ai.you = 0; }
            if (ai.wait) { ctl.mx = ctl.my = 0; ctl.brake = 1; return; }
            if ((sim.tick + car.id) % 8 === 0) {
                const p = sim.player;
                const was = ai.you;
                ai.you = trackPos(ai.track, p.x, p.y, ai.you);
                if (ai.track.loop && was > ai.track.length - 200 && nearStart(ai.track, p)) { ai.you = 0; ai.youLap = (ai.youLap || 0) + 1; }
            }
            // Believable elastic: a little quicker when behind you, a little careless when far ahead
            const mine = ai.on.lap * ai.track.length + ai.pos, yours = (ai.youLap || 0) * ai.track.length + ai.you;
            const lead = (mine || 0) - yours;
            car.pace = (0.9 + 0.1 * skill) * (1 + clamp(-lead / 2600, -0.13, 0.09));
            if (ai.on.fresh) {
                ai.on.fresh = false;
                ai.nerve = rng.chance((1 - skill) * 0.4 + (lead > 350 ? 0.2 : 0)) ? rng.pick([0.62, 1.5]) : rng.range(0.92, 1.1);
            }
            const left = follow(car, ctl, ai.track, ai.on, car.spec.speed * 1.5, { corner: lerp(140, 205, skill) * ai.nerve * (0.5 + 0.5 * car.spec.turn), lane: ai.lane });
            ai.pos = ai.track.length - left; ai.lap = ai.on.lap; ai.left = left;
            ctl.boost = car.boosting ? ai.on.left > 120 : ai.on.left > 330 && lead < 250 && car.boost > 0.5 && skill > 0.4;
            if (!ctl.boost && ctl.cap > car.spec.speed * car.pace) ctl.cap = 0;
            around(car, ctl);
            if (left <= 0 || (ai.laps > 1 && ai.lap >= ai.laps)) { if (!ai.finished) { ai.finished = sim.time; sim.emit({ type: 'finish', car }); } ctl.boost = false; }
            if (ai.finished) { ctl.mx *= 0.3; ctl.my *= 0.3; if (left <= 0) brains.park(car, ctl); }
        },

        flee(car, ctl, dt) {
            const ai = car.ai, t = targetOf(ai), d = hyp(car.x - t.x, car.y - t.y);
            const base = ai.speed || car.spec.speed * 0.9;
            // Never quite out of reach, never quite caught
            const speed = base * clamp(1.08 - (d - 120) / 1300, 0.72, 1.12);
            if (!ai.track) {
                if (ai.route) { ai.track = makeTrack(ai.route, { loop: ai.loop }); ai.on = {}; } else { ai.track = away(car, t); ai.on = {}; ai.roam = true; }
            }
            const left = follow(car, ctl, ai.track, ai.on, speed, { corner: 165 * (0.5 + 0.5 * car.spec.turn), stop: !ai.roam });
            ai.pos = ai.track.length - left; ai.left = left; ai.lap = ai.on.lap;
            if (left <= 0) { if (ai.roam) { ai.track = null; ctl.mx = Math.cos(car.a); ctl.my = Math.sin(car.a); ctl.brake = 0; } else if (!ai.done) { ai.done = true; sim.emit({ type: 'arrive', car }); } }
            around(car, ctl);
        },

        follow(car, ctl) {
            const ai = car.ai, t = targetOf(ai), gap = ai.gap || 70;
            const d = hyp(car.x - t.x, car.y - t.y);
            const speed = clamp(t.speed + (d - gap) * 1.4, 0, ai.speed || car.spec.speed * 1.08);
            car.pace = d > 400 ? 1.15 : 1;
            if (d < gap * 0.8 || speed < 8) { ctl.mx = ctl.my = 0; ctl.brake = 1; return; }
            // Aim for where they were a moment ago so the tail stays on the road behind them
            const back = Math.min(gap * 0.6, 60);
            goTo(car, ctl, t.x - Math.cos(t.a) * back, t.y - Math.sin(t.a) * back, speed);
            around(car, ctl);
        },

        convoy(car, ctl) {
            const ai = car.ai;
            if (!ai.track) { ai.track = makeTrack(ai.route, { loop: ai.loop }); ai.on = {}; }
            const gap = sim.traffic.gapAhead(car, 30 + car.speed * 0.8);
            let speed = ai.speed || 150;
            const who = sim.traffic.gapAhead.who;
            if (gap < 30 + car.speed * 0.8 && who && !who.dead) speed = Math.min(speed, gap < 10 ? 0 : (gap - 6) * 1.6 + (who.speed || 0) * 0.6);
            const left = follow(car, ctl, ai.track, ai.on, Math.max(speed, 5), { corner: 120, stop: true });
            if (speed < 6) { ctl.mx = ctl.my = 0; ctl.brake = 1; }
            ai.pos = ai.track.length - left; ai.left = left; ai.lap = ai.on.lap;
            const queued = who && who.ai && who.ai.type === 'convoy' && who.ai.done && car.speed < 12;
            if ((left <= 0 || queued) && !ai.done) { ai.done = true; sim.emit({ type: 'arrive', car }); }
        },

        script(car, ctl) {
            const ai = car.ai;
            if (ai.done) { ctl.mx = ctl.my = 0; ctl.brake = 1; return; }
            const speed = ai.speed || 160;
            if (Array.isArray(ai.to)) {
                if (!ai.track) { ai.track = makeTrack([{ x: car.x, y: car.y }, ...ai.to]); ai.on = {}; }
                if (follow(car, ctl, ai.track, ai.on, speed, { stop: ai.stop !== false, corner: 150 }) <= 0) finishScript(car);
                return;
            }
            const d = hyp(ai.to.x - car.x, ai.to.y - car.y), r = ai.r || 14;
            const slow = ai.stop === false ? speed : Math.min(speed, Math.max(26, d * 2.1));
            if (d < r + (ai.stop === false ? 20 : 0)) { finishScript(car); return; }
            goTo(car, ctl, ai.to.x, ai.to.y, slow, { gates: false, near: 420 });
        },

        guard(car, ctl, dt) {
            const ai = car.ai;
            const path = ai.path || ai.route;
            const sweep = Math.sin(sim.time * 0.9 + car.id) * (ai.sweep ?? 0.35);
            car.cone.a = wrap(car.a + sweep);
            if (car.suspicion > 0.25 && sim.player) {
                // Heard something: stop and look at it
                ctl.mx = ctl.my = 0; ctl.brake = 1;
                const to = Math.atan2(sim.player.y - car.y, sim.player.x - car.x);
                car.cone.a = wrap(car.a + clamp(wrap(to - car.a), -1.1, 1.1) * Math.min(1, car.suspicion * 1.6));
                if (car.person) car.a = wrap(car.a + clamp(wrap(to - car.a), -1.5 * dt, 1.5 * dt));
                return;
            }
            if (!path || path.length < 2) { ctl.mx = ctl.my = 0; return; }
            if (!ai.track) { ai.track = makeTrack(path, { loop: ai.loop !== false, direct: !!car.person }); ai.on = {}; ai.rest = 0; }
            if (ai.on.fresh) { ai.on.fresh = false; ai.rest = ai.pause ?? 0.8; }
            if (ai.rest > 0) { ai.rest -= dt; if (car.person || car.speed < 3) { ctl.mx = ctl.my = 0; ctl.brake = 1; car.cone.a = wrap(car.a + Math.sin(sim.time * 2.2) * 0.8); if (ai.rest > 0) return; } }
            follow(car, ctl, ai.track, ai.on, ai.speed || (car.person ? 34 : 62), { corner: 55 });
        },
    };
    const finishScript = (car) => { car.ai.done = true; sim.emit({ type: 'arrive', car }); };
    const nearStart = (track, p) => hyp(p.x - track.pts[0].x, p.y - track.pts[0].y) < 130;

    // Swing round anything slow in the way
    function around(car, ctl) {
        const m = hyp(ctl.mx, ctl.my);
        if (m < 0.2 || car.speed < 50) return;
        const reach = 14 + car.speed * 0.42;
        const gap = sim.traffic.gapAhead(car, reach), who = sim.traffic.gapAhead.who;
        if (!who || gap >= reach || who.speed > car.speed * 0.92 && Math.cos(who.a - car.a) > 0.5) return;
        const dx = who.x - car.x, dy = who.y - car.y, dir = Math.atan2(ctl.my, ctl.mx);
        const right = dx * -Math.sin(dir) + dy * Math.cos(dir) > 0;
        let side = right ? -1 : 1;
        const a = dir + side * 0.45;
        if (nav.ray(car.x, car.y, Math.cos(a), Math.sin(a), 70) < 70) side = -side;
        const b = dir + side * clamp(0.75 - gap / reach * 0.5, 0.2, 0.7);
        ctl.mx = Math.cos(b) * m; ctl.my = Math.sin(b) * m;
    }

    // A few streets that lead away from `t`
    function away(car, t) {
        const r = nav.nearest(car.x, car.y);
        let e = r.edge, dir = Math.cos(car.a) * nav.ux[e] + Math.sin(car.a) * nav.uy[e] >= 0 ? 1 : -1;
        const pts = [{ x: car.x, y: car.y }];
        for (let k = 0; k < 5; k++) {
            const node = dir > 0 ? nav.eb[e] : nav.ea[e], N = nav.nodes[node];
            pts.push({ x: N.x, y: N.y });
            let best = -1, score = -1e9;
            for (const n of N.edges) {
                if (n === e || !nav.passable(n, true)) continue;
                const o = nav.nodes[nav.ea[n] === node ? nav.eb[n] : nav.ea[n]];
                const s = hyp(o.x - t.x, o.y - t.y) + rng.range(0, 160);
                if (s > score) { score = s; best = n; }
            }
            if (best < 0) best = e;
            dir = nav.ea[best] === node ? 1 : -1;
            e = best;
        }
        return finishTrack(clean(pts));
    }

    // --- One tick of one driver ------------------------------------------------------
    function think(car, dt) {
        const ctl = car.ctl, ai = car.ai;
        ctl.mx = ctl.my = 0; ctl.boost = false; ctl.brake = 0; ctl.rev = false; ctl.cap = 0;
        if (car.dead || car.disabled > 0) return ctl;
        if (car.dazed > 0) { car.dazed -= dt; return ctl; }
        const brain = brains[ai.type] || brains.park;
        // Nose in a wall: back out with some lock on, then look again
        if (car.backing > 0) {
            car.backing -= dt;
            const a = car.a + car.backSide * 0.7;
            ctl.mx = -Math.cos(a); ctl.my = -Math.sin(a); ctl.rev = true;
            if (car.backing <= 0) { ai.way = null; ai.direct = 0; }
            return ctl;
        }
        brain(car, ctl, dt);
        const m = hyp(ctl.mx, ctl.my);
        if (m > 0.2 && car.speed < 16) {
            car.stuckT += dt; car.stuckFor += dt;
            if (car.stuckT > 0.75) {
                car.stuck = true; car.stuckT = 0; car.backing = 0.55 + rng.next() * 0.5;
                const want = Math.atan2(ctl.my, ctl.mx);
                car.backSide = Math.sign(wrap(want - car.a)) || 1;
                if (rng.chance(0.25)) car.backSide = -car.backSide;
            }
        } else if (car.speed > 40) { car.stuckT = 0; car.stuckFor = 0; car.stuck = false; } else car.stuckT = Math.max(0, car.stuckT - dt);
        return ctl;
    }

    return { think, makeTrack, trackPos, trackPoint, follow, seek, goTo, head, around, brains };
}

// Plays any job with the same two hands a person has: a direction, a boost key, two buttons.
//
//   const bot = createBot(sim, missions, {skill: 0.6, seed: 3});
//   every tick:  bot.update(dt); sim.step(bot); missions.update(dt);
//
// skill 1    sees everything at once, brakes in time, boosts on every straight
// skill 0.6  somebody who has played a game before
// skill 0.3  somebody who has not: late, sloppy, eight directions only, forgets the boost key
//
// It only knows what is on the screen: where the gold light leads, where the cars are, who is looking at it.
import { STEP, WORLD } from '../constants.js';
import { makeRng } from '../rng.js';
import { clamp, dist, lerp, makeLine, wrap, angleTo } from './geom.js';

const COAST = (v) => Math.max(0, 1.05 * (v - 179 * Math.log(1 + v / 179))); // px until the car stands still when you let go

export function createBot(sim, missions, { skill = 1, seed = 1, keys = skill < 0.85 } = {}) {
    const rng = makeRng(seed * 7919 + 13);
    const world = sim.world ?? missions.world;
    const delay = Math.round(lerp(0.26, 0.02, skill) / STEP);
    const corner = lerp(128, 205, skill);
    const sway = (1 - skill) * 0.3;
    const boosts = skill > 0.45;
    const queue = [];
    const mind = { line: null, i: 1, to: null, age: 0, stuck: 0, out: 0, outA: 0, noise: 0, noiseTo: 0, noiseT: 0, late: 0, spot: null, spotT: 0, side: 1, turnT: 0, nap: 0, tap: 0 };

    const input = { mx: 0, my: 0, boost: false, lights: false, pulse: false, update };
    let want;

    function update(dt = STEP) {
        want = { x: 0, y: 0, m: 0, boost: false, lights: false, pulse: false };
        const p = sim.player;
        const aim = missions.aim();
        mind.age += dt;
        mind.tap = Math.max(0, mind.tap - dt);
        // Put somewhere else (a retry, a new car on a start line): the way planned from the old place is no use
        if (mind.was && dist(mind.was, p) > 60) {
            mind.line = null;
            mind.spot = null;
        }
        mind.was = { x: p.x, y: p.y };
        wobble(dt);
        if (aim && !p.dead) think(p, aim, dt);
        unstick(p, dt);
        // Hands are slower than eyes
        queue.push(want);
        const now = queue.length > delay ? queue.shift() : null;
        if (now) apply(now);
        return input;
    }

    function apply(w) {
        let a = Math.atan2(w.y, w.x);
        let m = w.m;
        if (keys) {
            a = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
            m = m > 0.55 ? 1 : 0; // a key is down or it is not
        }
        input.mx = Math.cos(a) * m;
        input.my = Math.sin(a) * m;
        input.boost = w.boost;
        input.lights = w.lights;
        input.pulse = w.pulse;
    }

    function wobble(dt) {
        mind.noiseT -= dt;
        if (mind.noiseT <= 0) {
            mind.noiseT = rng.range(0.4, 1.3);
            mind.noiseTo = rng.range(-sway, sway);
            mind.late = rng.range(0, (1 - skill) * 26); // px too late into the next corner
            if (skill < 0.5 && rng.chance(0.06)) mind.nap = 0.35;
        }
        mind.nap -= dt;
        mind.noise += (mind.noiseTo - mind.noise) * Math.min(1, dt * 3);
    }

    const push = (a, m = 1) => {
        const b = a + mind.noise;
        want.x = Math.cos(b);
        want.y = Math.sin(b);
        want.m = m;
    };
    const solid = (x, y) => x < 0 || y < 0 || x >= WORLD || y >= WORLD || world.solid[(y >> 3) * (WORLD / 8) + (x >> 3)] !== 0;
    // How far is it clear that way, for something as wide as a car
    function room(p, a, max) {
        const c = Math.cos(a);
        const s = Math.sin(a);
        for (let d = 12; d < max; d += 8) {
            for (const w of [-8, 0, 8]) if (solid(p.x + c * d - s * w, p.y + s * d + c * w)) return d;
        }
        return max;
    }
    const plain = (p, q) => dist(p, q) < 700 && missions.canSee(p, q);

    // --- getting about -------------------------------------------------------------------
    function route(p, to, { every = 1.2, moved = 70 } = {}) {
        const far = mind.to ? dist(mind.to, to) : Infinity;
        const off = mind.line ? mind.line.project(p).off : 0;
        if (!mind.line || mind.given || far > 260 || (mind.age > every && (far > moved || off > 90))) {
            const pts = dist(p, to) < 60 ? null : missions.wayTo(p, to);
            setLine(pts ? [{ x: p.x, y: p.y }, ...pts, { x: to.x, y: to.y }] : [{ x: p.x, y: p.y }, { x: to.x, y: to.y }]);
            mind.to = { x: to.x, y: to.y };
            mind.given = false;
        }
        return mind.line;
    }
    function setLine(pts) {
        mind.line = makeLine(clean(pts));
        mind.i = 1;
        mind.age = 0;
    }
    function clean(pts) {
        const out = makeLine(pts).pts.map((q) => ({ ...q }));
        for (let i = out.length - 2; i > 0; i--) {
            const [a, b, c] = [out[i - 1], out[i], out[i + 1]];
            const bend = Math.abs(wrap(angleTo(b, c) - angleTo(a, b)));
            if (bend < 0.06 || dist(a, b) < 10 || (bend > 2 && Math.min(dist(a, b), dist(b, c)) < 60)) out.splice(i, 1);
        }
        return out;
    }

    // Steers along mind.line. Returns how far it still is
    function along(p, { fast = true, speed = Infinity, stop = false, r = 40, careful = false } = {}) {
        const pts = mind.line.pts;
        const v = p.speed;
        if (mind.i >= pts.length) mind.i = pts.length - 1;
        let a;
        let b;
        let left;
        let bend = 0;
        for (let guard = 0; guard < 6; guard++) {
            a = pts[mind.i - 1] ?? pts[0];
            b = pts[mind.i] ?? a;
            const l = dist(a, b) || 1;
            left = ((b.x - p.x) * (b.x - a.x) + (b.y - p.y) * (b.y - a.y)) / l;
            const c = pts[mind.i + 1];
            bend = c ? Math.abs(wrap(angleTo(b, c) - angleTo(a, b))) : 0;
            const lead = c ? clamp(Math.min(v, corner * 1.15) / 3.7 * Math.tan(Math.min(bend, 2) / 2) + v * (0.06 + delay * STEP) * Math.min(1, bend) - mind.late * Math.min(1, bend), 10, 130) : 0;
            if (!c || left > lead) break;
            mind.i += 1;
        }
        const total = left + mind.line.length - mind.line.at[mind.i];
        const last = mind.i >= pts.length - 1;
        // Ease onto the middle of the street rather than straight at the far end of it
        const l = dist(a, b) || 1;
        const ahead = Math.min(l, Math.max(0, l - left) + 46 + v * 0.3);
        const at = { x: a.x + (b.x - a.x) * ahead / l, y: a.y + (b.y - a.y) * ahead / l };
        const q = last && total < 70 ? b : at;
        push(angleTo(p, q));

        const limit = Math.min(speed, careful ? 205 : Infinity);
        const turnV = careful ? corner * 0.85 : corner;
        const brakeRoom = (v * v - turnV * turnV) / 900 + v * delay * STEP;
        if (bend > 0.6 && v > turnV && left < brakeRoom + 24) want.m = 0;
        if (v > limit) want.m = 0;
        if (Number.isFinite(limit) && v <= limit && !keys) want.m = clamp(limit / p.spec.speed, 0, 1);
        if (stop && total < COAST(v) + v * delay * STEP + r * 0.35) want.m = v < 34 && total > r * 0.6 ? 0.6 : 0;
        const straight = last ? total : left;
        if (fast && boosts && !careful && !stop && limit === Infinity && straight > lerp(420, 190, skill) && p.boost > (p.boosting ? 0.02 : 0.35) && bendOff(p, b) < 0.25) want.boost = true;
        if (fast && boosts && stop && !careful && total > 520 && straight > 300 && p.boost > (p.boosting ? 0.02 : 0.35) && bendOff(p, b) < 0.25) want.boost = true;
        around(p);
        return total;
    }
    const bendOff = (p, b) => Math.abs(wrap(angleTo(p, b) - p.a));

    // Something in the way: round it on the side with more room
    function around(p, skip) {
        if (p.speed < 40 || want.m === 0) return;
        const a = Math.atan2(want.y, want.x);
        const reach = 30 + p.speed * lerp(0.35, 0.6, skill);
        let near = null;
        for (const c of sim.cars) {
            if (c === skip || c === p.tow || c.z > 14) continue;
            const f = (c.x - p.x) * Math.cos(a) + (c.y - p.y) * Math.sin(a);
            const s = (c.y - p.y) * Math.cos(a) - (c.x - p.x) * Math.sin(a);
            // Going the same way and not slower: no need to do anything
            const pull = (c.vx * Math.cos(a) + c.vy * Math.sin(a));
            if (f < 8 || f > reach || Math.abs(s) > 24 || pull > p.speed * 0.95) continue;
            if (!near || f < near.f) near = { f, s };
        }
        if (!near || rng.next() > 0.3 + skill) return;
        let side = near.s > 0 ? -1 : 1;
        if (room(p, a + side * 0.6, 70) < 70) side = -side;
        const b = a + side * clamp(0.75 - near.f / reach * 0.45, 0.25, 0.7);
        want.x = Math.cos(b);
        want.y = Math.sin(b);
        want.boost = false;
    }

    // Straight at something, no road needed
    function charge(p, q, { boost = false, m = 1 } = {}) {
        let a = angleTo(p, q);
        const need = Math.min(90, dist(p, q) - 14);
        if (need > 20 && room(p, a, need) < need) {
            for (const k of [0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) if (room(p, a + k, need) >= need) { a += k; break; }
        }
        push(a, m);
        want.boost = boost && boosts && p.boost > 0.12 && Math.abs(wrap(a - p.a)) < 0.35;
    }

    // --- what to do -----------------------------------------------------------------------
    function think(p, aim, dt) {
        if (mind.nap > 0) return;
        if (aim.still) return;
        if (sim.abilities.lights && mind.tap <= 0) {
            const dark = !!(aim.hide || aim.dark);
            if (dark === p.lights) {
                want.lights = true;
                mind.tap = 0.7;
            }
        }
        if (aim.line) return alongGiven(p, aim);
        if (aim.flee) return flee(p, dt);
        if (aim.ram) return ram(p, aim.ram, aim);
        if (aim.guard) return guard(p, aim);
        if (aim.shadow) return shadow(p, aim);
        if (aim.zap) return zap(p, aim);
        if (aim.push) return shove(p, aim);
        if (aim.jump) return jump(p, aim.jump);
        if (aim.slide) return slide(p, dt);
        if (aim.roam) return roam(p);
        if (!aim.to) return undefined;
        if (aim.hide) return sneak(p, aim, dt);
        const d = dist(p, aim.to);
        if (d < 170 && plain(p, aim.to)) {
            // The last stretch by eye
            mind.line = null;
            const slow = aim.stop && d < COAST(p.speed) + p.speed * delay * STEP + (aim.r ?? 40) * 0.4;
            charge(p, aim.to, { m: slow ? (p.speed < 30 && d > (aim.r ?? 40) * 0.6 ? 0.7 : 0) : 1 });
            // Too fast to turn in: let it roll until the nose points the right way
            if (!slow && !aim.fast && bendOff(p, aim.to) > 1 && p.speed > 110) want.m = d < 90 ? 0 : 1;
            return undefined;
        }
        route(p, aim.to);
        along(p, { stop: aim.stop, r: aim.r, careful: aim.careful, speed: aim.max ?? Infinity });
        return undefined;
    }

    function alongGiven(p, aim) {
        if (mind.given !== aim.line) {
            mind.given = aim.line;
            setLine(aim.line.slice(Math.max(0, aim.d - 20), aim.line.length));
        }
        const at = mind.line.project(p);
        if (at.off > 110 || (mind.age > 1 && mind.i === 1 && !missions.canSee(p, mind.line.pts[1]))) {
            const on = aim.line.point(aim.d + 60);
            setLine([{ x: p.x, y: p.y }, ...(missions.wayTo(p, on) ?? []), ...aim.line.slice(aim.d + 60, aim.line.length)]);
        }
        along(p, {});
        // Under the limit there is only one pedal
        if (aim.min && p.speed < aim.min * 1.25) {
            want.m = 1;
            if (boosts && p.boost > 0.1) want.boost = true;
        }
    }

    function ram(p, car, aim) {
        const d = dist(p, car);
        const lead = clamp(d / (p.speed + 160), 0, 0.8) * lerp(0.4, 1, skill);
        const q = { x: car.x + car.vx * lead, y: car.y + car.vy * lead };
        if (d < 340 && plain(p, q)) {
            mind.line = null;
            charge(p, q, { boost: d > 40 && d < 300 });
            // Glued to the bumper with no speed between us: drop back and come again
            if (d < 48 && car.speed < 25 && p.speed < 25) {
                mind.out = 0.5;
                mind.outA = angleTo(car, p);
            }
            return;
        }
        // Boss or truck out of sight: cut him off instead of trailing behind
        const far = d > 500 && car.speed > 60 ? { x: car.x + Math.cos(car.a) * 260, y: car.y + Math.sin(car.a) * 260 } : car;
        route(p, far, { every: 0.6 });
        along(p, { fast: aim.boss ? d > 300 : true });
    }

    function guard(p, aim) {
        const foe = aim.foes.reduce((b, c) => (!b || dist(c, aim.guard) < dist(b, aim.guard) ? c : b), null);
        if (foe && dist(foe, p) < 700) { ram(p, foe, aim); return; }
        const car = aim.guard;
        const d = dist(p, car);
        if (d < 120) {
            const ahead = (p.x - car.x) * Math.cos(car.a) + (p.y - car.y) * Math.sin(car.a);
            // Never park in front of the one you are looking after
            if (ahead > 0) {
                const side = (p.y - car.y) * Math.cos(car.a) - (p.x - car.x) * Math.sin(car.a) > 0 ? 1 : -1;
                if (ahead < 200) push(car.a + side * (car.speed < 20 ? 0.7 : 0.1), p.speed > car.speed + 60 ? 0 : 1);
                return;
            }
            if (p.speed > car.speed + 10) return;
            push(car.a, car.speed < 20 ? 0 : 0.8);
            if (d < 70) want.m = 0;
            return;
        }
        route(p, car, { every: 0.8 });
        along(p, { fast: d > 400, speed: d < 260 ? car.speed + 60 : Infinity });
    }

    function shadow(p, aim) {
        const car = aim.shadow;
        const gap = dist(p, car);
        const mid = lerp(aim.near, aim.far, lerp(0.62, 0.45, skill));
        route(p, car, { every: 0.7 });
        along(p, { fast: gap > aim.far, speed: gap > mid + 50 ? Infinity : gap > mid ? car.speed + 30 : car.speed - 30 });
        if (gap < aim.near * 1.35 + p.speed * delay * STEP) want.m = 0;
    }

    function zap(p, aim) {
        const car = aim.zap;
        const d = dist(p, car);
        if (d < 120 && (sim.pulse?.ready ?? 1) >= 1 && mind.tap <= 0) {
            want.pulse = true;
            mind.tap = 0.5;
        }
        if (d < 300 && plain(p, car)) {
            mind.line = null;
            charge(p, car, { boost: d > 180 });
            if (d < 70) want.m = 0;
            return;
        }
        route(p, car, { every: 0.7 });
        along(p, {});
    }

    function shove(p, aim) {
        const t = aim.push;
        const a = angleTo(t, aim.into);
        const behind = { x: t.x - Math.cos(a) * 58, y: t.y - Math.sin(a) * 58 };
        const inLine = Math.abs(wrap(angleTo(p, t) - a)) < 0.5;
        if (dist(p, t) > 260) {
            route(p, t);
            along(p, { careful: true });
        } else if (inLine && dist(p, t) < 130) charge(p, t, { m: p.speed > 120 ? 0 : 0.8 });
        else {
            // Walk round it, not through it
            const side = Math.sign(wrap(angleTo(t, p) - (a + Math.PI))) || 1;
            const round = dist(p, behind) < 40 ? t : Math.abs(wrap(angleTo(t, p) - (a + Math.PI))) > 1.2
                ? { x: t.x + Math.cos(a + Math.PI / 2 * -side) * -76, y: t.y + Math.sin(a + Math.PI / 2 * -side) * -76 } : behind;
            charge(p, round, { m: p.speed > 100 ? 0 : 0.8 });
        }
    }

    function jump(p, ramp) {
        let back = 170;
        while (back > 80 && solid(ramp.x - Math.cos(ramp.a) * back, ramp.y - Math.sin(ramp.a) * back)) back -= 15; // a short deck
        const start = { x: ramp.x - Math.cos(ramp.a) * back, y: ramp.y - Math.sin(ramp.a) * back };
        const f = (p.x - ramp.x) * Math.cos(ramp.a) + (p.y - ramp.y) * Math.sin(ramp.a);
        const s = (p.y - ramp.y) * Math.cos(ramp.a) - (p.x - ramp.x) * Math.sin(ramp.a);
        if (p.air || p.z > 0) { push(ramp.a); return; }
        if (f < -20 && f > -back * 2.4 && Math.abs(s) < 20 + Math.max(0, -f - 90) * 0.35 && plain(p, ramp)) {
            mind.line = null;
            // Aim a little before the ramp first, so the car is straight when it gets there
            const q = f < -100 ? { x: ramp.x - Math.cos(ramp.a) * 60, y: ramp.y - Math.sin(ramp.a) * 60 } : { x: ramp.x + Math.cos(ramp.a) * 60, y: ramp.y + Math.sin(ramp.a) * 60 };
            charge(p, q, { boost: true });
            return;
        }
        if (dist(p, start) < 40) {
            push(ramp.a, p.speed > 60 && Math.abs(wrap(p.a - ramp.a)) > 0.6 ? 0 : 1);
            return;
        }
        route(p, start);
        along(p, { stop: false, careful: true });
    }

    function slide(p, dt) {
        // Fast enough, then throw the stick across: that is a slide. Swap sides when a wall comes up
        mind.turnT -= dt;
        if (p.speed < 150) {
            const open = [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3].map((k) => p.a + k).reduce((b, a) => (room(p, a, 260) > room(p, b, 260) + 20 ? a : b), p.a);
            push(open);
            return;
        }
        if (mind.turnT <= 0) {
            const l = room(p, p.a - 1.5, 200);
            const r = room(p, p.a + 1.5, 200);
            mind.side = Math.abs(l - r) < 20 ? -mind.side : l > r ? -1 : 1;
            mind.turnT = 0.5;
        }
        push(p.a + mind.side * 1.55);
    }

    function roam(p) {
        if (!mind.spot || dist(p, mind.spot) < 90 || mind.spotT < sim.time) {
            const near = world.graph.nodes.filter((n) => dist(n, p) > 350 && dist(n, p) < 1100 && missions.wayTo(p, n));
            mind.spot = near.length ? rng.pick(near) : null;
            mind.spotT = sim.time + 9;
        }
        if (!mind.spot) return;
        route(p, mind.spot);
        along(p, {});
        if (want.m === 0 && p.speed < corner) want.m = 1;
    }

    // Away from every headlight: pick the crossing that is far from them and quick for us, change your mind when it goes stale
    function flee(p, dt) {
        const cops = sim.cars.filter((c) => (c.team === 'police' || c.ai?.type === 'chase') && !c.dead && c.z < 40);
        const close = cops.reduce((m, c) => Math.min(m, dist(c, p)), Infinity);
        if (!mind.spot || dist(p, mind.spot) < 110 || mind.spotT < sim.time || (close < 150 && mind.spotT - sim.time < 3)) {
            const heading = p.speed > 60 ? Math.atan2(p.vy, p.vx) : p.a;
            let best = null;
            let score = -Infinity;
            for (const n of world.graph.nodes) {
                const d = dist(n, p);
                if (d < 320 || d > 1300 || sim.blocks[n.block] === 0) continue;
                let s = rng.range(0, 260 + (1 - skill) * 500);
                for (const c of cops) s += Math.min(700, dist(c, n)) * 0.9 / cops.length + (Math.abs(wrap(angleTo(p, c) - angleTo(p, n))) < 0.6 && dist(c, p) < 500 ? -420 * skill : 0);
                s -= Math.abs(wrap(angleTo(p, n) - heading)) * 90;
                s += n.edges.length * 25;
                if (s > score) { score = s; best = n; }
            }
            mind.spot = best;
            mind.spotT = sim.time + lerp(5, 7, rng.next());
            mind.line = null;
        }
        if (!mind.spot) return;
        route(p, mind.spot);
        along(p, { fast: close < 420 });
        // Somebody on the bumper: the brake is not your friend
        if (want.m === 0 && close < 90 && p.speed < 170) want.m = 1;
        if (close < 200 && boosts && p.boost > 0.25 && bendOff(p, mind.line?.pts[mind.i] ?? p) < 0.3) want.boost = true;
        void dt;
    }

    // Wait in the dark until nobody is looking at the next stretch, then go
    function sneak(p, aim, dt) {
        const line = route(p, aim.to);
        const here = line.project(p).d;
        const danger = (q, pad) => aim.guards.some((g) => {
            if (g.dead || g.disabled > 0) return false;
            const cone = g.cone ?? { a: g.a, half: 0.4, range: 190 };
            const d = dist(g, q);
            if (d < 40 + pad) return true;
            return d < cone.range + pad && Math.abs(wrap(angleTo(g, q) - cone.a)) < cone.half + 0.18 + pad / 200;
        });
        const pad = lerp(4, 26, skill);
        const inIt = danger(p, pad);
        let blocked = false;
        for (let k = 20; k < 190; k += 24) if (danger(line.point(here + k), pad)) { blocked = true; break; }
        if (!blocked || (inIt && !danger(line.point(here + 60), pad))) {
            along(p, { fast: false, speed: 190 });
            return;
        }
        if (inIt) {
            // Caught in the light: out of it by the shortest way that is free
            let best = p.a;
            let score = -1;
            for (let k = 0; k < 8; k++) {
                const a = k * Math.PI / 4;
                const r = room(p, a, 110);
                const q = { x: p.x + Math.cos(a) * 80, y: p.y + Math.sin(a) * 80 };
                const s = r + (danger(q, pad) ? 0 : 120);
                if (s > score) { score = s; best = a; }
            }
            push(best);
        }
        void dt;
    }

    function unstick(p, dt) {
        if (mind.out > 0) {
            mind.out -= dt;
            want.x = Math.cos(mind.outA);
            want.y = Math.sin(mind.outA);
            want.m = 1;
            want.boost = false;
            return;
        }
        // Trembling against a hedge has a speed too, so look at how far that got us
        if (!mind.mark || dist(mind.mark, p) > 16 || want.m <= 0.3 || sim.held) mind.mark = { x: p.x, y: p.y, t: sim.time };
        const nowhere = sim.time - mind.mark.t > 1.5;
        mind.stuck = nowhere ? 1 : want.m > 0.3 && p.speed < 16 && !sim.held ? mind.stuck + dt : Math.max(0, mind.stuck - dt * 2);
        if (mind.stuck < 0.8) return;
        mind.stuck = 0;
        mind.mark = null;
        mind.line = null;
        mind.given = null;
        mind.spot = null;
        // The same place again: that way out was no good, another car may be standing in it
        const again = mind.tried && dist(mind.tried, p) < 30 && sim.time - mind.tried.t < 6 ? mind.tried.n + 1 : 0;
        mind.tried = { x: p.x, y: p.y, t: sim.time, n: again };
        const wish = Math.atan2(want.y, want.x);
        let best = wish + Math.PI;
        let score = -1;
        for (let k = 0; k < 8; k++) {
            const a = wish + k * Math.PI / 4;
            const s = room(p, a, 120) + Math.cos(a - wish) * 14 + rng.range(0, 25 + again * 60);
            if (s > score && k !== 0) { score = s; best = a; }
        }
        mind.outA = best;
        mind.out = rng.range(0.4, 0.9);
    }

    return input;
}

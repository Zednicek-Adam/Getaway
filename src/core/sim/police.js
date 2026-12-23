// The police. Calm: patrols with headlight cones. Chase: a pack that predicts,
// takes other streets to get in front, and still brakes too late now and then.
import { LIT, SEALED, blockAt } from '../constants.js';
import { clamp, wrap, hyp, lerp } from './util.js';
import { outOfView } from './traffic.js';

const HEAT = [
    { units: 0, lose: 6, kinds: ['patrol'] },
    { units: 2, lose: 7, kinds: ['patrol'] },
    { units: 4, lose: 7.5, kinds: ['patrol', 'patrol', 'pursuit'] },
    { units: 5, lose: 7.5, kinds: ['pursuit', 'patrol', 'pursuit', 'riot'] },
];
const SIGHT = 300;

export function createPolice(sim) {
    const { nav, rng } = sim;
    const P = {
        state: 'calm', heat: 0, seen: false, lose: 0, max: 0, pinned: 0,
        watch: true,        // false: nobody minds you (free driving). Hitting a police car still starts a chase
        heli: null,
        lastX: 0, lastY: 0, lastVX: 0, lastVY: 0,
        unseen: 0, contact: false, since: 0, nextUnit: 0, alertT: 0, hornT: 0, force: true, extra: 0,
    };

    // 0..1: a long chase wears them out, so it always ends sometime
    const tired = () => clamp((P.since - 15) / 40, 0, 1);

    const watches = (c) => !c.dead && c.disabled <= 0 && !c.blind && (c.team === 'police' || c.ai?.type === 'guard' || c.watching);

    // The rule of the game: in a dark block with your lights off they only see
    // you inside the cone. Otherwise anybody with a clear view within 300 px does.
    function canSee(car, t) {
        const dx = t.x - car.x, dy = t.y - car.y, d = hyp(dx, dy);
        if (car.light) return hyp(t.x - car.light.x, t.y - car.light.y) < car.light.r;
        const cone = car.cone;
        const inCone = d < cone.range && (d < 14 || Math.abs(wrap(Math.atan2(dy, dx) - cone.a)) < cone.half);
        car.inCone = false;
        if (!inCone && (sim.hidden() || d > (car.sight || SIGHT))) return false;
        if (!nav.sees(car.x, car.y, t.x, t.y)) return false;
        car.inCone = inCone;
        return true;
    }

    function remember() {
        const p = sim.player;
        P.lastX = p.x; P.lastY = p.y; P.lastVX = p.vx; P.lastVY = p.vy;
    }

    function startChase(heat, by) {
        const fresh = P.state !== 'chase';
        P.state = 'chase'; P.heat = clamp(Math.max(P.heat, heat), 1, 3); P.max = HEAT[P.heat].units;
        remember();
        if (!fresh) return;
        P.lose = 0; P.unseen = 0; P.since = 0; P.contact = false; P.nextUnit = 0.3;
        for (const c of sim.cars) if (c.team === 'police' && c.ai && c.ai.type === 'patrol' && !c.dead && hyp(c.x - sim.player.x, c.y - sim.player.y) < 700) enlist(c);
        sim.emit({ type: 'siren', on: true, by });
    }
    function enlist(c) {
        c.ai = { type: 'chase', was: c.ai }; c.siren = true; c.lights = true; c.own = c.own === 'patrol' ? 'police' : c.own;
        c.nerve = rng.range(0.85, 1.12);
    }

    function calm(lost) {
        const was = P.state;
        P.state = 'calm'; P.heat = 0; P.max = 0; P.seen = false; P.pinned = 0; P.extra = 0; P.lose = lost ? 1 : 0; P.force = true;
        for (const c of sim.cars) {
            c.suspicion = 0;
            if (!c.ai || c.ai.type !== 'chase') continue;
            if (c.ai.keep) continue;
            c.siren = false; c.pace = 1;
            if (c.team === 'police') { c.ai = { type: 'patrol' }; if (c.own === 'police') c.own = 'patrol'; } else c.ai = c.ai.was || { type: 'park' };
        }
        if (P.heli) { P.heli.leaving = true; P.heli = null; }
        if (lost && was === 'chase') sim.emit({ type: 'lost' });
    }

    function spotted(by) {
        sim.emit({ type: 'spotted', by, x: by.x, y: by.y });
        by.suspicion = 1;
        P.spotT = 0.5;
        const guard = by.ai && by.ai.type === 'guard';
        if (guard) {
            P.force = false;                    // Voss's people do not phone the police
            if (by.ai.chase === false) { P.seen = true; P.state = P.state === 'calm' ? 'alert' : P.state; P.alertT = 4; remember(); return; }
            if (!by.person) { by.ai = { type: 'chase', was: by.ai }; by.nerve = 1; } else for (const c of sim.cars) if (!c.person && c.ai?.type === 'guard' && c.ai.chase !== false && hyp(c.x - by.x, c.y - by.y) < 600) c.ai = { type: 'chase', was: c.ai };
        }
        startChase(Math.max(1, P.heat), by);
        P.contact = true;
    }

    // --- Spawning: always somewhere you cannot see --------------------------------
    function spawnUnit(kind) {
        const p = sim.player;
        for (let tries = 0; tries < 10; tries++) {
            // Mostly ahead of you, on a side street
            const base = p.speed > 60 ? Math.atan2(p.vy, p.vx) : rng.range(-Math.PI, Math.PI);
            const a = base + rng.range(-1, 1) * (rng.chance(0.65) ? 1.1 : Math.PI), d = rng.range(440, 640);
            const x = p.x + Math.cos(a) * d + p.vx * 0.5, y = p.y + Math.sin(a) * d + p.vy * 0.5;
            const r = nav.nearest(x, y), e = r.edge, t = r.t;
            if (e < 0 || r.d > 140) continue;
            const sx = nav.ax[e] + nav.ux[e] * t, sy = nav.ay[e] + nav.uy[e] * t;
            if (!outOfView(sim, sx, sy, 10) || hyp(sx - p.x, sy - p.y) > 760 || !nav.free(sx, sy, 14) || sim.traffic.crowdedAt(sx, sy, 60)) continue;
            if (sim.blocks[blockAt(sx, sy)] === SEALED) continue;
            const way = nav.route(sx, sy, p.x, p.y, { max: 900 });
            if (!way || way.length < 2) continue;
            let len = 0;
            for (let i = 1; i < way.length; i++) len += hyp(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y);
            if (len > 1500) continue;
            const q = way[1].x === sx && way[1].y === sy && way[2] ? way[2] : way[1];
            const dir = Math.atan2(q.y - sy, q.x - sx);
            const car = sim.spawn({ kind, x: sx, y: sy, a: dir, ai: { type: 'chase' }, own: 'police' });
            car.siren = true; car.nerve = rng.range(0.85, 1.12);
            car.vx = Math.cos(dir) * 150; car.vy = Math.sin(dir) * 150;
            return car;
        }
        return null;
    }

    function spawnHeli() {
        const p = sim.player;
        const a = Math.atan2(p.vy, p.vx) + Math.PI;
        const h = sim.spawn({ kind: 'heli', x: p.x + Math.cos(a) * 620, y: p.y + Math.sin(a) * 620, a: a + Math.PI, ai: { type: 'heli' }, own: 'police' });
        h.z = 90; h.light = { x: h.x, y: h.y, r: 62 };
        P.heli = h;
        return h;
    }

    // The helicopter hunts with its light: the pool of light trails you a little,
    // so a quick turn slips out of it, and with lights off it has to guess.
    function flyHeli(h, dt) {
        const p = sim.player;
        let gx = p.x + p.vx * 0.35, gy = p.y + p.vy * 0.35;
        if (h.leaving) { gx = h.x + 900; gy = h.y - 700; } else if (P.unseen > 0.4) {
            const t = P.unseen;
            gx = P.lastX + P.lastVX * Math.min(t, 1.5) + Math.cos(t * 1.7) * Math.min(260, 50 * t);
            gy = P.lastY + P.lastVY * Math.min(t, 1.5) + Math.sin(t * 2.3) * Math.min(200, 40 * t);
            if (!sim.hidden()) { gx = lerp(gx, p.x, 0.6); gy = lerp(gy, p.y, 0.6); }
        }
        const L = h.light;
        const ldx = gx - L.x, ldy = gy - L.y, ld = hyp(ldx, ldy) || 1, ls = Math.min(ld * 3.2, 290);
        L.x += ldx / ld * ls * dt; L.y += ldy / ld * ls * dt;
        const hx = L.x - 70, hy = L.y + 40;
        const dx = hx - h.x, dy = hy - h.y;
        h.vx += clamp(dx * 1.6 - h.vx * 1.8, -420, 420) * dt; h.vy += clamp(dy * 1.6 - h.vy * 1.8, -420, 420) * dt;
        h.x += h.vx * dt; h.y += h.vy * dt; h.speed = hyp(h.vx, h.vy);
        const face = h.speed > 40 ? Math.atan2(h.vy, h.vx) : Math.atan2(L.y - h.y, L.x - h.x);
        h.a = wrap(h.a + clamp(wrap(face - h.a), -1.8 * dt, 1.8 * dt));
        h.z = 90 + Math.sin(sim.time * 1.3) * 3;
        if (h.leaving && outOfView(sim, h.x, h.y, 200)) sim.remove(h);
    }

    // --- The pack ------------------------------------------------------------------
    // Where will the player be after `far` px if they keep going down these streets?
    const ahead = { x: 0, y: 0 };
    function lookAhead(far) {
        const p = sim.player;
        const r = nav.nearest(p.x, p.y);
        let e = r.edge;
        const vx = p.speed > 30 ? p.vx : Math.cos(p.a), vy = p.speed > 30 ? p.vy : Math.sin(p.a);
        let dir = vx * nav.ux[e] + vy * nav.uy[e] >= 0 ? 1 : -1;
        far -= dir > 0 ? nav.len[e] - r.t : r.t;
        for (let k = 0; k < 8; k++) {
            const node = dir > 0 ? nav.eb[e] : nav.ea[e];
            ahead.x = nav.nodes[node].x; ahead.y = nav.nodes[node].y;
            if (far <= 0) break;
            let best = -1, score = -2;
            for (const n of nav.nodes[node].edges) {
                if (n === e || !nav.passable(n, true)) continue;
                const nd = nav.ea[n] === node ? 1 : -1;
                const dot = nd * dir * (nav.ux[n] * nav.ux[e] + nav.uy[n] * nav.uy[e]);
                if (dot > score) { score = dot; best = n; }
            }
            if (best < 0) break;
            dir = nav.ea[best] === node ? 1 : -1;
            e = best;
            far -= nav.len[e];
        }
        return ahead;
    }

    const order = [];
    function assignRoles() {
        order.length = 0;
        const p = sim.player;
        for (const c of sim.cars) if (c.ai && c.ai.type === 'chase' && !c.dead) { c.far = hyp(c.x - p.x, c.y - p.y); order.push(c); }
        order.sort((a, b) => a.far - b.far || a.id - b.id);
        order.forEach((c, i) => { c.ai.role = i === 0 ? 'tail' : i % 3 === 1 ? 'cut' : i % 3 === 2 ? 'flank' : 'tail'; c.ai.rank = i; });
    }

    function chase(car, ctl, dt) {
        const ai = car.ai, p = sim.player, heat = Math.max(1, P.heat);
        const rook = car.kind === 'rook';
        const dx = p.x - car.x, dy = p.y - car.y, d = hyp(dx, dy);
        const known = P.seen || !P.contact || P.unseen < 0.7;
        const skill = rook ? 1 : 0.55 + heat * 0.12;
        const top = car.spec.speed;

        // Rook knows when he is beaten
        if (rook && !ai.stay && car.health < car.maxHealth * 0.35 && !ai.leaving) { ai.leaving = true; car.siren = false; sim.emit({ type: 'retreat', car }); sim.emit({ type: 'horn', car, x: car.x, y: car.y }); }
        if (ai.leaving) {
            if (!ai.exit) { const a = Math.atan2(-dy, -dx) + rng.range(-0.5, 0.5); ai.exit = nav.nearest(clamp(car.x + Math.cos(a) * 900, 40, 9170), clamp(car.y + Math.sin(a) * 900, 40, 9170)); ai.exit = { x: nav.ax[ai.exit.edge] + nav.ux[ai.exit.edge] * ai.exit.t, y: nav.ay[ai.exit.edge] + nav.uy[ai.exit.edge] * ai.exit.t }; }
            sim.ai.goTo(car, ctl, ai.exit.x, ai.exit.y, top);
            if (outOfView(sim, car.x, car.y, 80)) sim.remove(car);
            return;
        }

        // A gentle elastic, never a rocket: closes from far, eases off close behind
        car.pace = clamp(1 + (d - 230) / 1200, 0.93, 1.2) + (rook ? 0.02 : 0) + (known ? 0 : -0.08) - (rook ? 0.03 : 0.12) * tired();
        const lane = ((car.id % 5) - 2) * 7;
        const corner = (rook ? 215 : 150 + heat * 14) * (car.nerve || 1);
        const opts = { corner, lane, salt: ai.role === 'tail' ? 0 : car.id, near: 330 };

        if (!known) {
            // Lost sight: go to where you were last, then spread out and look
            const t = P.unseen;
            if (!ai.search || hyp(ai.search.x - car.x, ai.search.y - car.y) < 60 || ai.searchT < sim.time) {
                const spread = 60 + 55 * t;
                const a = rng.range(-Math.PI, Math.PI), k = ai.rank === 0 && t < 2 ? 0 : 1;
                const x = P.lastX + P.lastVX * Math.min(t + 0.4, 1.6) + Math.cos(a) * spread * k, y = P.lastY + P.lastVY * Math.min(t + 0.4, 1.6) + Math.sin(a) * spread * k;
                const r = nav.nearest(clamp(x, 40, 9170), clamp(y, 40, 9170));
                ai.search = { x: nav.ax[r.edge] + nav.ux[r.edge] * r.t, y: nav.ay[r.edge] + nav.uy[r.edge] * r.t };
                ai.searchT = sim.time + 4;
            }
            sim.ai.goTo(car, ctl, ai.search.x, ai.search.y, top * (t < 2 ? 0.95 : 0.62), opts);
            car.cone.a = wrap(car.a + Math.sin(sim.time * 2.4 + car.id) * 0.5);
            sim.ai.around(car, ctl);
            return;
        }
        ai.search = null;

        // Just touched: ease off for a moment, so it is a hit and not glue
        const c = Math.cos(p.a), s = Math.sin(p.a);
        const f = -dx * c - dy * s, o = -dy * c + dx * s;   // me, seen from the player: ahead, to the right
        const slowPlayer = p.speed < 55;
        if (car.lastHit === p && sim.time - car.lastHitT < 0.1) ai.ease = rng.range(0.5, 0.9) / skill;
        if (ai.ease > 0) ai.ease -= dt;

        let speed = top * 1.5, gx, gy;
        const role = d < 170 ? 'tail' : ai.role;
        if (role === 'cut' || role === 'flank') {
            if (!(ai.cutT > sim.time)) {
                ai.cutT = sim.time + 0.7;
                const q = lookAhead(clamp(d * 0.8 + p.speed * (role === 'cut' ? 0.9 : 0.35), 150, 900));
                ai.cx = q.x; ai.cy = q.y;
            }
            gx = ai.cx; gy = ai.cy;
            const mine = hyp(gx - car.x, gy - car.y);
            if (mine < 56 && role === 'cut') {
                // In front of you: turn across the street and wait for you
                const cross = Math.atan2(p.y - car.y, p.x - car.x) + Math.PI / 2;
                if (Math.abs(Math.sin(wrap(cross - car.a))) > 0.35 && car.speed > 8) { ctl.mx = Math.cos(cross) * 0.3; ctl.my = Math.sin(cross) * 0.3; ctl.brake = 0.7; } else { ctl.mx = ctl.my = 0; ctl.brake = 1; }
                return;
            }
        } else {
            const lead = clamp(d / 300, 0, 0.85) * (0.6 + 0.4 * skill);
            gx = p.x + p.vx * lead; gy = p.y + p.vy * lead;
            const toMe = p.speed > 90 && d < 300 && (-dx * p.vx - dy * p.vy) > 0.75 * d * p.speed;
            if (slowPlayer) {
                // Box in: everybody takes a side of the stopped car and parks against it
                const k = ai.rank % 4, reach = p.hl + p.rad + 14, wide = p.rad + car.rad + 5;
                gx = p.x + (k === 0 ? -c * reach - s * 6 : k === 1 ? c * (reach + 12) : k === 2 ? -s * wide : s * wide);
                gy = p.y + (k === 0 ? -s * reach + c * 6 : k === 1 ? s * (reach + 12) : k === 2 ? c * wide : -c * wide);
                const g = hyp(gx - car.x, gy - car.y), gap = d - p.hl - car.hl - p.rad;
                speed = Math.min(top, 24 + Math.min(g, d) * 2);
                if (gap < 9 && car.speed < 60 || g < 12) { ctl.mx = ctl.my = 0; ctl.brake = 1; car.stuckT = 0; return; }
            } else if (toMe && !(heat >= 3 && (car.id & 3) === 0)) {
                // Coming straight at me: pull to one side, brake, and be ready to spin round
                const side = o >= 0 ? 1 : -1, off = d < 150 ? 40 : 30;
                gx = p.x + p.vx * 0.5 - s * side * off; gy = p.y + p.vy * 0.5 + c * side * off;
                speed = 110;
            } else if (d < 95) {
                const side = o >= 0 ? 1 : -1;
                const rx = -s * side, ry = c * side;
                if (heat >= 2 && ai.ease <= 0 && f < 18 && f > -48 && Math.abs(o) < 44) {
                    // Alongside: turn into the back wheel
                    gx = p.x + p.vx * 0.16 - c * p.hl * 1.1; gy = p.y + p.vy * 0.16 - s * p.hl * 1.1;
                } else {
                    // Come up beside, not behind
                    gx = p.x + p.vx * 0.3 + rx * 25 + c * 10; gy = p.y + p.vy * 0.3 + ry * 25 + s * 10;
                }
                if (heat === 1 && f < -10) speed = p.speed + Math.max(0, d - 46) * 1.4 + 6;
                if (ai.ease > 0) speed = p.speed * 0.82;
            }
        }
        sim.ai.goTo(car, ctl, gx, gy, speed, opts);
        if (car.pace * top < speed) ctl.cap = 0;
        // Boost only to catch up on a straight
        ctl.boost = d > 260 && (rook || heat >= 3) && car.boost > 0.4 && Math.abs(wrap(Math.atan2(ctl.my, ctl.mx) - car.a)) < 0.2 && (!ai.way || ai.on.left > 260);
        spread(car, ctl);
        if (car.nerve < 1.08 || rook) if (d > 80) sim.ai.around(car, ctl);
        if (rook && d < 170 && sim.time > P.hornT) { P.hornT = sim.time + rng.range(3.5, 7); sim.emit({ type: 'horn', car, x: car.x, y: car.y, taunt: true }); }
    }

    // Do not all drive in the same groove
    function spread(car, ctl) {
        let px = 0, py = 0;
        for (const o of order) {
            if (o === car || o.dead) continue;
            const dx = car.x - o.x, dy = car.y - o.y, d = hyp(dx, dy);
            if (d > 54 || d < 1) continue;
            px += dx / d * (1 - d / 54); py += dy / d * (1 - d / 54);
        }
        if (!px && !py) return;
        const m = hyp(ctl.mx, ctl.my);
        if (m < 0.1) return;
        const x = ctl.mx / m + px * 0.55, y = ctl.my / m + py * 0.55, l = hyp(x, y) || 1;
        ctl.mx = x / l * m; ctl.my = y / l * m;
    }

    // --- Every tick ----------------------------------------------------------------
    function update(dt) {
        const p = sim.player, cars = sim.cars;
        if (sim.held) return;
        let seen = false, chasers = 0, doubt = 0, looker = null;
        for (let i = 0; i < cars.length; i++) {
            const c = cars[i];
            if (c.ai && c.ai.type === 'chase' && !c.dead) chasers++;
            if (!watches(c)) { c.sees = false; c.suspicion = 0; continue; }
            if (c.ai && c.ai.type !== 'guard') { if (P.state !== 'chase' || P.seen) c.cone.a = c.a; }
            if ((sim.tick + c.id) % 5 === 0) c.sees = !p.dead && canSee(c, p);
            const hunting = c.ai && c.ai.type === 'chase';
            if (c.sees && (hunting || c.light)) seen = true;
            if (P.state === 'chase' && c.sees) seen = true;
            // Noticing takes a moment, less the closer you are and in the headlights
            if (!hunting && c.sees && (P.watch || c.ai?.type === 'guard') && !c.light) {
                const d = hyp(c.x - p.x, c.y - p.y);
                const range = c.inCone ? c.cone.range : SIGHT;
                c.suspicion += dt * (c.inCone ? 2.6 : 0.75) * (1.35 - Math.min(1, d / range)) * (p.speed < 30 && !c.inCone ? 0.6 : 1);
                if (c.suspicion >= 1) { spotted(c); seen = true; }
            } else c.suspicion = Math.max(0, c.suspicion - dt * 0.45);
            if (c.suspicion > doubt) { doubt = c.suspicion; looker = c; }
        }
        P.suspicion = doubt;
        P.seen = seen || (P.spotT > 0 && P.state !== 'chase');
        if (P.spotT > 0) P.spotT -= dt;

        if (P.state !== 'chase') {
            if (doubt > 0.45 && looker) {
                if (P.state === 'calm') { P.state = 'alert'; sim.emit({ type: 'alert', by: looker }); }
                P.alertT = 5; remember();
                if (looker.ai.type === 'patrol') looker.ai.look = { x: p.x, y: p.y };
            } else if (P.state === 'alert' && (P.alertT -= dt) <= 0) {
                P.state = 'calm';
                for (const c of cars) if (c.ai) c.ai.look = null;
            }
            P.lose = 0; P.pinned = Math.max(0, P.pinned - dt);
            return;
        }

        // Chase
        P.since += dt;
        if ((sim.tick & 31) === 0) assignRoles();
        if (P.seen) { P.contact = true; P.unseen = 0; P.lose = 0; remember(); } else {
            P.unseen += dt;
            if (!P.contact && P.since < 12) { remember(); P.lose = 0; } else P.lose = Math.min(1, P.lose + dt * (1 + 1.5 * tired()) / HEAT[P.heat].lose);
            if (P.lose >= 1) { calm(true); return; }
        }
        // Reinforcements arrive one by one. While you hide nobody new turns up beside you.
        const want = Math.max(P.force ? HEAT[P.heat].units : 0, P.extra);
        P.nextUnit -= dt;
        if (chasers < want && P.nextUnit <= 0 && (P.seen || !P.contact)) {
            const list = HEAT[P.heat].kinds;
            P.nextUnit = spawnUnit(list[Math.floor(rng.next() * list.length)]) ? 1.6 : 0.4;
        }
        if (P.heat >= 3 && P.force && !P.heli && P.since > 4 && sim.opts.heli !== false) spawnHeli();
        // Left far behind: gone, somebody nearer takes over
        for (let i = cars.length - 1; i >= 0; i--) {
            const c = cars[i];
            if (c.own !== 'police' || c.light) continue;
            const d = hyp(c.x - p.x, c.y - p.y);
            if ((d > 1000 || c.stuckFor > 4 || (c.dead && c.deadT > 6)) && outOfView(sim, c.x, c.y, 40)) { sim.remove(c); P.nextUnit = Math.max(P.nextUnit, 1); }
        }

        // Pinned: slow, with a police car against you
        let holding = 0;
        if (p.speed < 42 && !p.air) for (const c of cars) if (c.ai && c.ai.type === 'chase' && !c.dead && c.disabled <= 0 && !c.person) {
            const gap = hyp(c.x - p.x, c.y - p.y);
            if (gap < p.hl + p.rad + c.hl + c.rad + 10) holding++;
        }
        P.pinned = holding ? Math.min(1, P.pinned + dt / (holding > 1 ? 1.8 : 2.2)) : Math.max(0, P.pinned - dt * 1.2);
        if (P.pinned >= 1 && !sim.over) sim.finish('busted');
    }

    return Object.assign(P, { update, chase, canSee, startChase, calm, spawnUnit, spawnHeli, flyHeli, enlist, HEAT_UNITS: HEAT });
}

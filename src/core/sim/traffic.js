// Ordinary cars and people: they make a lit block look alive and a dark one empty.
import { LIT, SEALED, blockAt, WORLD } from '../constants.js';
import { G } from '../world/types.js';
import { clamp, wrap, hyp } from './util.js';
import { groundOf } from './drive.js';

const CIVIL = [['sedan', 5], ['hatch', 5], ['wagon', 3], ['van', 3], ['taxi', 3], ['oldtimer', 2], ['jeep', 2], ['minibus', 1], ['bus', 0.5], ['boxtruck', 0.5]];
const PAINTS = ['#c8452f', '#d98e2b', '#e8d9a8', '#5a8f6b', '#3f6fa8', '#7a5a9c', '#8b8f98', '#d8d8d0', '#2f3a4a', '#a8563f', '#6fa8b8', '#b8b050'];
const SEE_X = 420, SEE_Y = 300;   // nothing appears or vanishes inside this box round the player
const FAR = 780;                   // left behind: gone, and somebody new appears ahead

export const outOfView = (sim, x, y, pad = 0) => Math.abs(x - sim.player.x) > SEE_X + pad || Math.abs(y - sim.player.y) > SEE_Y + pad;

export function createTraffic(sim) {
    const { nav, rng } = sim;
    let turn = 0;

    function randomEdge(min, max) {
        const p = sim.player;
        // On the move, life has to appear where you are going
        const a = p.speed > 100 && rng.chance(0.7) ? Math.atan2(p.vy, p.vx) + rng.range(-1.1, 1.1) : rng.range(0, Math.PI * 2), d = rng.range(min, max);
        const x = p.x + Math.cos(a) * d + p.vx * 0.6, y = p.y + Math.sin(a) * d * 0.85 + p.vy * 0.6;
        if (x < 20 || y < 20 || x > WORLD - 20 || y > WORLD - 20) return null;
        const r = nav.nearest(x, y);
        return r.edge < 0 || r.d > 200 ? null : r;
    }

    // A point on the right-hand lane
    function lanePoint(e, dir, t, out, shift = 0) {
        const off = Math.min(nav.half[e] * 0.5, 22) + shift;
        const s = dir > 0 ? t : nav.len[e] - t;
        const ux = nav.ux[e] * dir, uy = nav.uy[e] * dir;
        out.x = nav.ax[e] + nav.ux[e] * s - uy * off;
        out.y = nav.ay[e] + nav.uy[e] * s + ux * off;
        return out;
    }

    const crowdedAt = (x, y, r) => {
        for (const c of sim.cars) if (Math.abs(c.x - x) < r && Math.abs(c.y - y) < r) return true;
        return Math.abs(sim.player.x - x) < r && Math.abs(sim.player.y - y) < r;
    };

    const p0 = { x: 0, y: 0 };
    function spawnCar(kind, ai, min, max) {
        const r = randomEdge(min, max);
        if (!r) return null;
        const e = r.edge, block = sim.world.graph.edges[e].block;
        if (nav.len[e] < 40 || sim.blocks[block] === SEALED) return null;
        const dir = rng.chance(0.5) ? 1 : -1;
        const t = clamp(dir > 0 ? r.t : nav.len[e] - r.t, 20, nav.len[e] - 20);
        lanePoint(e, dir, t, p0);
        if (!outOfView(sim, p0.x, p0.y) || crowdedAt(p0.x, p0.y, 60) || !nav.free(p0.x, p0.y, 13)) return null;
        const a = Math.atan2(nav.uy[e] * dir, nav.ux[e] * dir);
        const car = sim.spawn({ kind, x: p0.x, y: p0.y, a, ai: { ...ai, edge: e, dir, t }, paint1: rng.pick(PAINTS), paint2: rng.pick(PAINTS), own: 'traffic' });
        car.vx = Math.cos(a) * 60; car.vy = Math.sin(a) * 60;
        return car;
    }

    // Pick the next street at a crossing: mostly straight on, never back unless it is a dead end
    function nextEdge(car, e, dir, avoidDark) {
        const node = dir > 0 ? nav.eb[e] : nav.ea[e];
        const list = nav.nodes[node].edges;
        let best = -1, score = -1;
        for (let i = 0; i < list.length; i++) {
            const n = list[i];
            if (n === e || !nav.passable(n, true)) continue;
            const nd = nav.ea[n] === node ? 1 : -1;
            const dot = (nav.ux[n] * nd) * (nav.ux[e] * dir) + (nav.uy[n] * nd) * (nav.uy[e] * dir);
            let w = rng.next() * (dot > 0.7 ? 1.6 : dot < -0.7 ? 0.05 : 1);
            if (avoidDark && sim.blocks[sim.world.graph.edges[n].block] !== LIT) w *= 0.3;
            if (w > score) { score = w; best = n; }
        }
        car.ai.next = best < 0 ? e : best;
        car.ai.nextDir = best < 0 ? -dir : nav.ea[best] === node ? 1 : -1;
        car.ai.node = node;
    }

    const goal = { x: 0, y: 0 };
    // Follow the right-hand lane from street to street. Also drives patrols.
    function cruise(car, ctl, speed, dt) {
        const ai = car.ai;
        if (ai.edge === undefined || ai.edge < 0) {
            const r = nav.nearest(car.x, car.y);
            ai.edge = r.edge; ai.t = r.t;
            ai.dir = Math.cos(car.a) * nav.ux[r.edge] + Math.sin(car.a) * nav.uy[r.edge] >= 0 ? 1 : -1;
            if (ai.dir < 0) ai.t = nav.len[r.edge] - r.t;
            ai.next = undefined;
        }
        if (ai.next === undefined) nextEdge(car, ai.edge, ai.dir, car.team === 'civil');
        let e = ai.edge;
        const along = ((car.x - nav.ax[e]) * nav.ux[e] + (car.y - nav.ay[e]) * nav.uy[e]);
        ai.t = ai.dir > 0 ? along : nav.len[e] - along;
        const look = 26 + car.speed * 0.22 + car.hl * 0.5;
        const left = nav.len[e] - ai.t;
        const turnDot = (nav.ux[ai.next] * ai.nextDir) * (nav.ux[e] * ai.dir) + (nav.uy[ai.next] * ai.nextDir) * (nav.uy[e] * ai.dir);
        const bend = turnDot < 0.8;
        const inset = Math.min(nav.half[ai.next], nav.len[e] * 0.4);
        if (left < (bend ? inset * 0.55 + car.speed * 0.12 : 4)) {
            ai.edge = ai.next; ai.dir = ai.nextDir; ai.t = 0; ai.stopped = 0;
            nextEdge(car, ai.edge, ai.dir, car.team === 'civil');
            e = ai.edge;
        }
        lanePoint(e, ai.dir, Math.min(Math.max(ai.t, 0) + look, nav.len[e] + (bend ? 0 : 30)), goal, ai.swerve || 0);
        let v = speed;
        if (bend && left < 40 + speed * 0.45) v = Math.min(v, turnDot < -0.5 ? 45 : 72);
        steerTo(car, ctl, goal.x, goal.y, v);
        return left;
    }

    function steerTo(car, ctl, x, y, speed) {
        const dx = x - car.x, dy = y - car.y, d = hyp(dx, dy) || 1;
        const m = clamp(speed / car.spec.speed, 0, 1);
        if (speed < 6) { ctl.mx = ctl.my = 0; ctl.brake = 0.8; return; }
        ctl.mx = dx / d * m; ctl.my = dy / d * m; ctl.cap = speed;
        ctl.brake = car.speed > speed + 12 ? 0.5 : 0;
    }

    // Distance to the nearest car in our way
    function gapAhead(car, reach) {
        const c = Math.cos(car.a), s = Math.sin(car.a);
        let best = reach, who = null;
        const test = (o) => {
            if (o === car || o.z > 14 || o.ghost) return;
            const dx = o.x - car.x, dy = o.y - car.y;
            const f = dx * c + dy * s;
            if (f < 0 || f > reach + 60) return;
            const side = Math.abs(dy * c - dx * s);
            const spread = Math.abs(Math.cos(o.a - car.a)) * o.rad + Math.abs(Math.sin(o.a - car.a)) * (o.hl + o.rad);
            if (side > car.rad + spread + 2) return;
            const gap = f - car.hl - car.rad - (Math.abs(Math.cos(o.a - car.a)) * o.hl + o.rad);
            if (gap < best) { best = gap; who = o; }
        };
        for (const o of sim.cars) test(o);
        test(sim.player);
        gapAhead.who = who;
        return best;
    }

    // How far to pull out of the lane to get past ai.round, and when to stop doing it
    function roundIt(car, dt) {
        const ai = car.ai, o = ai.round, e = ai.edge;
        const ux = nav.ux[e] * ai.dir, uy = nav.uy[e] * ai.dir;
        const past = (car.x - o.x) * ux + (car.y - o.y) * uy;
        ai.roundT -= dt;
        if (past > o.hl + o.rad + car.hl || past < -160 || ai.roundT < 0 || o.speed > 40 || o.gone) { ai.round = undefined; return 0; }
        const lane = Math.min(nav.half[e] * 0.5, 22);
        const at = (o.x - nav.ax[e]) * -uy + (o.y - nav.ay[e]) * ux;      // where they stand, to the right of the middle
        const wide = car.rad + 5 + o.rad + Math.abs(Math.sin(o.a - Math.atan2(uy, ux))) * o.hl;
        const left = at - wide, right = at + wide;
        return (right < nav.half[e] + 12 && (right - lane < lane - left || left < -nav.half[e]) ? right : left) - lane;
    }

    function driveTraffic(car, ctl, dt) {
        const ai = car.ai, p = sim.player;
        const lit = sim.blocks[blockAt(car.x, car.y)] === LIT;
        let speed = (ai.speed || (lit ? 118 : 78)) * (ai.mood || (ai.mood = rng.range(0.85, 1.15)));
        // Somebody fast coming: over to the kerb if they are in our street, hold back if we are about to cross theirs
        const v = p.speed, dx = car.x - p.x, dy = car.y - p.y;
        let kerb = 0, hold = false;
        if (v > 120 && !p.air && dx < 340 && dx > -340 && dy < 340 && dy > -340) {
            const fx = p.vx / v, fy = p.vy / v, along = dx * fx + dy * fy, side = dy * fx - dx * fy;
            if (along > -20 && along < 330) {
                if (Math.abs(Math.cos(car.a) * fx + Math.sin(car.a) * fy) > 0.6) {
                    if (side < 42 && side > -42) kerb = 1;
                } else {
                    const at = side + (car.vy * fx - car.vx * fy) * along / v;
                    if (side < 24 && side > -24) speed *= 1.7; else if (at < 40 && at > -40 || at * side < 0) hold = true;
                }
            }
        }
        if (kerb && !(ai.panic > 0) && rng.chance(0.4)) sim.emit({ type: 'horn', car, x: car.x, y: car.y });
        if (kerb) ai.panic = 0.7;
        if (ai.panic > 0) { ai.panic -= dt; speed *= 0.8; }
        if (hold) speed = 0;
        const to = ai.round !== undefined ? roundIt(car, dt) : ai.panic > 0 ? 15 : 0;
        ai.swerve = (ai.swerve || 0) + (to - (ai.swerve || 0)) * Math.min(1, dt * 6);
        const reach = 16 + car.speed * 0.55;
        let gap = gapAhead(car, reach);
        // Somebody has parked in the lane (you, perhaps): after a second go round them
        const who = gapAhead.who;
        if (gap < 34 && who && who.speed < 12 && car.speed < 30 && who.own !== 'traffic' && who.own !== 'patrol' && ai.round === undefined) {
            if ((ai.behind = (ai.behind || 0) + dt) > 0.9) { ai.behind = 0; ai.round = who; ai.roundT = 7; }
        } else if (!who) ai.behind = 0;
        if (ai.round !== undefined && who === ai.round) gap = Math.max(gap, 16);
        // A knot of polite drivers: after a few seconds one of them squeezes through the others
        ai.still = car.speed < 8 && !hold ? (ai.still || 0) + dt : 0;
        if (car.pass > 0) { car.pass -= dt; if (gapAhead.who !== p) gap = reach; } else if (ai.still > 2.4 + (car.id % 5) * 0.5 && gapAhead.who !== p) { car.pass = 2.4; ai.stopped = 9; }
        if (gap < reach) {
            speed = Math.min(speed, gap < 7 ? 0 : (gap - 5) * 2.2);
            if (car.speed < 8) {
                ai.wait = (ai.wait || 0) + dt;
                if (ai.wait > 2.2 && ai.wait - dt <= 2.2) sim.emit({ type: 'horn', car, x: car.x, y: car.y });
                if (ai.wait > 7) ai.wait = 0;
            }
        } else if (car.speed > 20) ai.wait = 0;
        const left = cruise(car, ctl, speed, dt);
        // A short pause at the crossing, first come first served
        if (left < 58 && left > 24 && nav.nodes[ai.node].edges.length > 2) {
            const node = ai.node;
            const holder = sim.crossing[node];
            const taken = holder && holder !== car && !holder.gone && holder.ai && hyp(holder.x - nav.nodes[node].x, holder.y - nav.nodes[node].y) < 85;
            if (taken && (ai.stopped || 0) < 2) {
                ai.stopped = (ai.stopped || 0) + dt;
                ctl.mx = ctl.my = 0; ctl.brake = 0.7;
            } else sim.crossing[node] = car;
        }
    }

    function counts() {
        let civil = 0, patrol = 0;
        for (const c of sim.cars) {
            if (c.own === 'traffic') civil++;
            else if (c.own === 'patrol') patrol++;
        }
        return { civil, patrol };
    }

    // Keep the streets round the player as full as the light allows
    function update(dt) {
        turn++;
        const p = sim.player;
        if (turn % 10 === 0) {
            for (let i = sim.cars.length - 1; i >= 0; i--) {
                const c = sim.cars[i];
                if (c.own !== 'traffic' && c.own !== 'patrol') continue;
                const d = hyp(c.x - p.x, c.y - p.y);
                if (d > FAR || (c.dead && outOfView(sim, c.x, c.y)) || ((c.stuckFor > 3 || c.ai.still > 5) && outOfView(sim, c.x, c.y))) sim.remove(c);
                else if (c.own === 'patrol' && sim.blocks[blockAt(c.x, c.y)] === LIT && sim.police.state === 'calm' && outOfView(sim, c.x, c.y)) sim.remove(c);
            }
        }
        if (turn % 6 !== 0 || sim.opts.traffic === 0) return;
        const n = counts();
        const lit = litAround(p.x, p.y);
        const amount = sim.opts.traffic ?? 1;
        // Sirens clear the streets, and so do races and convoys
        const want = Math.round((9 + 35 * lit) * amount * Math.min(sim.room ?? 1, sim.police.state === 'chase' ? 0.55 : 1)), cops = Math.round(3.2 * (1 - lit) * (sim.opts.patrols ?? 1));
        if (n.civil > want + 4) { const c = sim.cars.find((q) => q.own === 'traffic' && outOfView(sim, q.x, q.y)); if (c) sim.remove(c); }
        for (let k = n.civil; k < want && k < n.civil + 3; k++) spawnCar(rng.weighted(CIVIL), { type: 'traffic' }, 430, 720);
        if (n.patrol < cops && sim.police.state === 'calm') {
            const car = spawnCar('patrol', { type: 'patrol' }, 450, 760);
            if (car) { car.own = 'patrol'; if (sim.blocks[blockAt(car.x, car.y)] === LIT) sim.remove(car); }
        }
    }

    // 0 = everything round here is dark, 1 = all lit
    function litAround(x, y) {
        let sum = 0;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) sum += sim.blocks[blockAt(x + ox * 420, y + oy * 420)] === LIT ? (ox || oy ? 1 : 3) : 0;
        return sum / 11;
    }

    return { update, cruise, driveTraffic, steerTo, gapAhead, lanePoint, spawnCar, nextEdge, litAround, randomEdge, crowdedAt };
}

// --- People ----------------------------------------------------------------------
export function createPeople(sim) {
    const { nav, rng } = sim;
    let turn = 0, ids = 0;

    // Where on the pavement: side -1 / 1 of the street, just outside the kerb
    function pavement(e, side, t, out, lane) {
        const off = (nav.half[e] + 9 + lane) * side;
        out.x = nav.ax[e] + nav.ux[e] * t - nav.uy[e] * off;
        out.y = nav.ay[e] + nav.uy[e] * t + nav.ux[e] * off;
        return out;
    }
    const at = { x: 0, y: 0 };

    function place(ped, min, max) {
        const r = sim.traffic.randomEdge(min, max);
        if (!r) return false;
        const e = r.edge, t = r.t, block = sim.world.graph.edges[e].block;
        if (sim.blocks[block] === SEALED || nav.len[e] < 60) return false;
        const side = rng.chance(0.5) ? 1 : -1, lane = rng.range(0, 8);
        pavement(e, side, t, at, lane);
        const g = groundOf(sim, at.x, at.y);
        if (g === G.WATER || g === G.ROAD || !nav.free(at.x, at.y, 5) || Math.abs(at.x - sim.player.x) < 400 && Math.abs(at.y - sim.player.y) < 280) return false;
        ped.x = at.x; ped.y = at.y; ped.edge = e; ped.side = side; ped.lane = lane; ped.t = t; ped.way = rng.chance(0.5) ? 1 : -1;
        ped.region = sim.world.blocks[block].region; ped.block = block; ped.lit = sim.blocks[block] === LIT; ped.torch = !ped.lit;
        ped.state = 'walk'; ped.time = 0; ped.gone = false; ped.pace = rng.range(20, 32); ped.z = 0; ped.a = 0; ped.pause = 0;
        return true;
    }

    // who: a character id, 'cop', 'guard', 'worker' or an index 0..5 of the region's passers-by
    function add(o) {
        const ped = {
            id: ++ids, who: 0, x: 0, y: 0, z: 0, a: 0, dir: 's', phase: 0, state: 'walk', torch: false, region: 0, own: null,
            edge: -1, side: 1, lane: 0, t: 0, way: 1, pace: 26, time: 0, vx: 0, vy: 0, lit: false, block: 0, pause: 0, gone: false, to: null, look: null, ...o,
        };
        sim.peds.push(ped);
        return ped;
    }

    const setDir = (ped, vx, vy) => {
        if (Math.abs(vx) + Math.abs(vy) < 1) return;
        ped.a = Math.atan2(vy, vx);
        ped.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'e' : 'w') : vy > 0 ? 's' : 'n';
    };

    function dive(ped, car) {
        const v = car.speed || 1;
        const fx = car.vx / v, fy = car.vy / v;
        const side = (ped.x - car.x) * -fy + (ped.y - car.y) * fx >= 0 ? 1 : -1;
        let dx = -fy * side, dy = fx * side;
        if (!nav.free(ped.x + dx * 34, ped.y + dy * 34, 4)) {
            if (nav.free(ped.x - dx * 34, ped.y - dy * 34, 4)) { dx = -dx; dy = -dy; } else { dx = fx; dy = fy; }
        }
        ped.state = 'dive'; ped.time = 0.55; ped.vx = dx * 120; ped.vy = dy * 120; ped.vz = 70;
        setDir(ped, dx, dy);
        sim.emit({ type: 'dive', ped, x: ped.x, y: ped.y });
    }

    function step(ped, dt) {
        const p = sim.player;
        const dx = ped.x - p.x, dy = ped.y - p.y;
        if (ped.state !== 'dive' && ped.safe !== true && Math.abs(dx) < 120 && Math.abs(dy) < 120) dodge(ped, p);
        if (ped.state !== 'dive' && ((turn + ped.id) & 7) === 0) for (const c of sim.cars) if (c.speed > 60 && Math.abs(c.x - ped.x) < 60 && Math.abs(c.y - ped.y) < 60) dodge(ped, c);
        if (ped.state === 'dive') {
            ped.time -= dt; ped.vz -= 260 * dt; ped.z = Math.max(0, ped.z + ped.vz * dt);
            const nx = ped.x + ped.vx * dt, ny = ped.y + ped.vy * dt;
            if (nav.free(nx, ny, 4)) { ped.x = nx; ped.y = ny; }
            if (ped.time < 0) { ped.state = 'idle'; ped.time = rng.range(0.6, 1.4); ped.z = 0; ped.vx = ped.vy = 0; }
            return;
        }
        if (ped.state === 'idle' || ped.state === 'cheer') {
            ped.time -= dt; ped.phase = ped.state === 'cheer' ? (ped.phase + dt * 7) % 4 : 0;
            ped.z = ped.state === 'cheer' ? Math.abs(Math.sin(ped.phase * 1.57)) * 3 : 0;
            if (ped.time < 0 && !ped.stay) { ped.state = 'walk'; ped.z = 0; }
            return;
        }
        let gx, gy, pace = ped.pace;
        if (ped.to) { gx = ped.to.x; gy = ped.to.y; pace = ped.to.speed || 46; } else if (ped.edge >= 0) {
            const e = ped.edge;
            const inset = nav.half[e] + 10;
            pavement(e, ped.side, clamp(ped.t + ped.way * 14, Math.min(inset, nav.len[e] / 2), Math.max(nav.len[e] - inset, nav.len[e] / 2)), at, ped.lane);
            gx = at.x; gy = at.y;
        } else return;
        const ex = gx - ped.x, ey = gy - ped.y, d = hyp(ex, ey);
        if (d < 3) {
            if (ped.to) { ped.arrived = true; ped.to = null; ped.state = 'idle'; ped.time = 1e9; ped.phase = 0; return; }
            corner(ped);
            return;
        }
        const vx = ex / d * pace, vy = ey / d * pace;
        const nx = ped.x + vx * dt, ny = ped.y + vy * dt;
        if (ped.to || nav.free(nx, ny, 3)) { ped.x = nx; ped.y = ny; ped.blocked = 0; } else if ((ped.blocked = (ped.blocked || 0) + dt) > 0.4) { ped.way = -ped.way; ped.blocked = 0; ped.lane = rng.range(0, 8); }
        if (!ped.to) { const e = ped.edge; ped.t = (ped.x - nav.ax[e]) * nav.ux[e] + (ped.y - nav.ay[e]) * nav.uy[e]; }
        setDir(ped, vx, vy);
        ped.phase = (ped.phase + dt * pace * 0.22) % 4;
    }

    // At the end of the street: round the corner or over the crossing
    function corner(ped) {
        const e = ped.edge;
        const node = ped.way > 0 ? nav.eb[e] : nav.ea[e];
        const list = nav.nodes[node].edges;
        const n = list[Math.floor(rng.next() * list.length)];
        if (n === e || nav.len[n] < 50 || !nav.passable(n, true)) { ped.way = -ped.way; ped.side = rng.chance(0.3) ? -ped.side : ped.side; ped.t = clamp(ped.t, 0, nav.len[e]); return; }
        ped.edge = n; ped.way = nav.ea[n] === node ? 1 : -1;
        ped.side = (ped.x - nav.ax[n]) * -nav.uy[n] + (ped.y - nav.ay[n]) * nav.ux[n] >= 0 ? 1 : -1;
        ped.t = ped.way > 0 ? 0 : nav.len[n];
        ped.safe = false;
    }

    function dodge(ped, c) {
        if (c.speed < 40 || c.z > 12) return;
        const v = c.speed, fx = c.vx / v, fy = c.vy / v;
        const rx = ped.x - c.x, ry = ped.y - c.y;
        const f = rx * fx + ry * fy, o = Math.abs(rx * -fy + ry * fx);
        if (f > -20 && f < 26 + v * 0.3 && o < c.rad + 9) dive(ped, c);
    }

    // Nobody is ever run over: whoever is still in the way is moved aside
    function apart(ped) {
        const p = sim.player;
        const push = (c) => {
            const dx = ped.x - c.x, dy = ped.y - c.y;
            const cs = Math.cos(c.a), sn = Math.sin(c.a);
            const f = dx * cs + dy * sn, o = dy * cs - dx * sn;
            const w = c.rad + 5;
            if (Math.abs(f) > c.hl + w || Math.abs(o) > w || c.z > 10) return;
            const k = (w - Math.abs(o)) * (o >= 0 ? 1 : -1);
            const nx = ped.x - sn * k, ny = ped.y + cs * k;
            if (nav.free(nx, ny, 3)) { ped.x = nx; ped.y = ny; }
        };
        if (Math.abs(ped.x - p.x) < 60 && Math.abs(ped.y - p.y) < 60) push(p);
    }

    function update(dt) {
        turn++;
        const p = sim.player;
        let mine = 0;
        for (let i = sim.peds.length - 1; i >= 0; i--) {
            const ped = sim.peds[i];
            if (ped.gone) { sim.peds.splice(i, 1); continue; }
            if (ped.own === null) {
                mine++;
                if (Math.abs(ped.x - p.x) > 700 || Math.abs(ped.y - p.y) > 600) {
                    if (((turn + i) % 10) === 0 && !place(ped, 420, 660)) { ped.gone = true; }
                    continue;
                }
            }
            step(ped, dt);
            apart(ped);
        }
        const lit = sim.traffic.litAround(p.x, p.y);
        const want = Math.round((15 + 65 * lit) * (sim.opts.people ?? 1));
        if (mine < want && turn % 3 === 0) {
            const ped = add({ who: rng.int(0, 5) });
            if (!place(ped, 420, 660)) sim.peds.pop();
        }
    }

    function cheer(block, x, y, r) {
        for (const ped of sim.peds) {
            if (ped.block !== block || ped.state === 'cheer' || ped.cheered) continue;
            if (hyp(ped.x - x, ped.y - y) < r) { ped.state = 'cheer'; ped.time = rng.range(2.5, 6); ped.torch = false; ped.lit = true; ped.cheered = true; ped.dir = 's'; }
        }
    }

    return { update, add, cheer };
}

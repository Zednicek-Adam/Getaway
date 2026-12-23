// How a car moves. The player and every AI go through the same function, so the
// police really do overshoot the corners you make them take.
//
// The model: the heading turns toward where you push; the tyres then drag the
// velocity round to the heading. In a slide the heading is quick and the tyres
// are loose, so the body points into the corner while the car is still going wide.
import { WORLD, WORLD_TILES } from '../constants.js';
import { S, G, SURFACE } from '../world/types.js';
import { clamp, wrap, hyp, toward } from './util.js';

const SOLID_W = WORLD / 8;

// Final tuning, measured with a simulated person at the keyboard: eight directions, 180-220 ms to react, imperfect timing.
// All numbers are for the Wren (250 px/s) unless it says otherwise.
//   key to nose        67 ms. A quarter turn takes 0.30-0.35 s and keeps 96-100 % of the speed
//   radius             72 px into a street, 100 on open ground, 104 on sand, 190 on ice (plough 107, Husky 145)
//   slip in a corner   37-42 degrees, no overshoot: the tail steps out and is caught by itself, no spins
//   the other way      nose round in 0.43 s, moving back after 0.50 s (0.53 s on ice)
//   0 to 90 %          0.92 s. Full stop in 94 px, 0.88 s
//   wall at 15/30/45 degrees    keeps 100/90/75 % of the speed; a clipped house corner or tree keeps all of it (assist.js)
//   smashed props      keep 94-100 %, a lamp post 90-94 %
//   one key press at full speed, anywhere from 130 to 18 px before the middle of a 64 px street: clean
//   routes of 3-5 blocks in all nine regions: 95 % of top speed (a beginner 93 %), 0-0.1 wall hits a minute (beginner 0.4)
// Compared with others: GTA 2 turns on rails and stops dead at walls, Hotline Miami's cars have no weight, art of rally
// asks you to balance the slide. This keeps the slide for the eyes and the straightening for the machine.
// The radius is speed / turnTop: whoever makes the cars faster has to raise turnTop with it, or the streets become too narrow.
export const TUNE = {
    gravity: 520,
    turnTop: 3.7,          // rad/s at full speed: radius = speed / this
    turnLow: 9,            // rad/s at walking pace
    turnFade: 85,          // px/s over which one becomes the other
    turnAccel: 60,         // how fast the steering itself reacts
    slideFrom: 1.2,        // rad between nose and stick that breaks the tail loose
    slideSpeed: 0.5,       // of top speed; slower than this it just turns
    slideTurn: 5.4,
    grip: 14,
    slideGrip: 5.2,
    flickFrom: 2.3,        // "the other way": brake, then spin round
    flickTurn: 12,
    brake: 980,
    coast: 170,
    boostTop: 1.45,
    boostBurn: 1 / 2.3,
    boostFill: 1 / 10,
    kick: 34,              // px/s given back when a slide is caught
    crashFrom: 110,        // px/s into a wall before it hurts
    hurt: 0.09,
};

const GRIP = new Float32Array(32).fill(1), PACE = new Float32Array(32).fill(1);
for (const k of Object.keys(G)) {
    const s = SURFACE[G[k]];
    if (s) { GRIP[G[k]] = s.grip; PACE[G[k]] = s.speed; }
}

export const groundOf = (sim, x, y) => {
    const tx = x >> 4, ty = y >> 4;
    if (tx < 0 || ty < 0 || tx >= WORLD_TILES || ty >= WORLD_TILES) return 0;
    return sim.world.ground[ty * WORLD_TILES + tx];
};

const contact = { nx: 0, ny: 0, depth: 0, corner: false, kind: 0, arm: 0 };

const blocks = (s, z) => s && !(z > 1 && ((s === S.LOW && z > 9) || s === S.WATER));

// Deepest overlap between the car's circles and the 8 px solid grid
function deepest(sim, car) {
    const solid = sim.solid, r = car.rad, z = car.ramp ? Math.max(12, car.z) : car.z;
    const c = Math.cos(car.a), s = Math.sin(car.a);
    contact.depth = 0;
    for (let i = 0; i < car.circles; i++) {
        const arm = car.circles === 1 ? 0 : -car.hl + 2 * car.hl * i / (car.circles - 1);
        const x = car.x + c * arm, y = car.y + s * arm;
        const x0 = Math.floor((x - r) / 8), x1 = Math.floor((x + r) / 8), y0 = Math.floor((y - r) / 8), y1 = Math.floor((y + r) / 8);
        for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
            const out = cx < 0 || cy < 0 || cx >= SOLID_W || cy >= SOLID_W;
            const v = out ? S.WALL : solid[cy * SOLID_W + cx];
            if (!blocks(v, z)) continue;
            const L = cx * 8, T = cy * 8;
            const px = clamp(x, L, L + 8), py = clamp(y, T, T + 8);
            let dx = x - px, dy = y - py;
            const at = (qx, qy) => qx >= 0 && qy >= 0 && qx < SOLID_W && qy < SOLID_W && blocks(solid[qy * SOLID_W + qx], z);
            let depth, corner = false;
            if (dx === 0 && dy === 0) {
                // Centre inside a solid cell: leave by the nearest open side
                let best = Infinity;
                const l = x - L, rr = L + 8 - x, t = y - T, b = T + 8 - y;
                if (!at(cx - 1, cy) && l < best) { best = l; dx = -1; dy = 0; }
                if (!at(cx + 1, cy) && rr < best) { best = rr; dx = 1; dy = 0; }
                if (!at(cx, cy - 1) && t < best) { best = t; dx = 0; dy = -1; }
                if (!at(cx, cy + 1) && b < best) { best = b; dx = 0; dy = 1; }
                if (best === Infinity) continue;
                depth = best + r;
            } else {
                const sx = Math.sign(dx), sy = Math.sign(dy);
                // Cells inside a flat wall must not show their hidden corners, or cars trip on them
                if (dx !== 0 && at(cx + sx, cy)) continue;
                if (dy !== 0 && at(cx, cy + sy)) continue;
                const d = Math.sqrt(dx * dx + dy * dy);
                depth = r - d;
                if (depth <= 0) continue;
                corner = dx !== 0 && dy !== 0;
                dx /= d; dy /= d;
            }
            if (depth > contact.depth) {
                contact.depth = depth; contact.nx = dx; contact.ny = dy; contact.corner = corner; contact.kind = v; contact.arm = arm;
            }
        }
    }
    return contact.depth > 0;
}

// Take the speed into a surface away, keep most of the speed along it
export function bounce(sim, car, nx, ny, corner, soft, kind, arm = 0) {
    const hx = car.x + Math.cos(car.a) * arm - nx * car.rad, hy = car.y + Math.sin(car.a) * arm - ny * car.rad;
    const vn = car.vx * nx + car.vy * ny;
    if (vn >= 0) return 0;
    const v = hyp(car.vx, car.vy), into = -vn, g = into / v;
    let tx = car.vx - nx * vn, ty = car.vy - ny * vn;
    const t = hyp(tx, ty);
    if (corner && g < 0.86 && car.assist) {
        // A clipped corner: shoved round it, hardly slowed
        const keep = v * 0.96 / (t || 1);
        car.vx = tx * keep; car.vy = ty * keep;
        car.wallT = 0.1; car.wallX = nx; car.wallY = ny;
        if (into > 90) hit(sim, car, into * 0.35, hx, hy, null, false);
        return into * 0.3;
    }
    // Glancing: keep about 85 %. Head-on: a soft bounce and most of it is gone
    let along = t;
    if (t > 1 && into > 6) {
        const keep = g < 0.6 ? 1 - 0.16 * (g / 0.6) : 0.84 - (g - 0.6) * 1.2;
        along = Math.max(t * 0.92, v * keep * (g < 0.75 ? 1 : 0.6));
        if (along > v) along = v;
    }
    const out = into > 60 && g > 0.6 ? into * (soft || 0.2) : 0;
    if (t > 0.01) { tx *= along / t; ty *= along / t; }
    car.vx = tx + nx * out; car.vy = ty + ny * out;
    car.wallT = 0.12; car.wallX = nx; car.wallY = ny;
    if (into > 45) hit(sim, car, into, hx, hy, null, true, kind);
    return into;
}

// Something was hit at `power` px/s
export function hit(sim, car, power, x, y, other, hurts = true) {
    if (car.hitT <= 0 || power > car.hitPower * 1.5) {
        sim.emit({ type: 'crash', x, y, power, a: car, b: other });
        car.hitT = 0.18; car.hitPower = power;
    }
    if (hurts && power > TUNE.crashFrom) damage(sim, car, Math.min((power - TUNE.crashFrom) * TUNE.hurt, car === sim.player ? car.maxHealth * 0.2 : 60), other);
}

export function damage(sim, car, amount, by) {
    if (car.dead || car.immortal || sim.over || amount <= 0) return;
    car.sinceHurt = 0;
    if (car.team === 'civil' && !car.fragile) { car.dazed = Math.max(car.dazed, 0.7 + amount * 0.04); return; }
    if (car === sim.player && sim.held) return;
    car.health -= amount;
    if (car.health > 0) return;
    car.health = 0; car.dead = true; car.boosting = false;
    if (car === sim.player) sim.finish('wrecked', by);
    else sim.emit({ type: 'wreck', car, by, x: car.x, y: car.y });
}

function walls(sim, car) {
    let worst = 0;
    for (let i = 0; i < 5; i++) {
        if (!deepest(sim, car)) return worst;
        const { nx, ny, depth, corner, kind, arm } = contact;
        car.x += nx * (depth + 0.02); car.y += ny * (depth + 0.02);
        const into = bounce(sim, car, nx, ny, corner, 0.2, kind, arm);
        if (into > worst) worst = into;
        car.touch = 0.12;
        // Swing the body along the wall instead of grinding its nose in
        if (Math.abs(arm) > 1) {
            const c = Math.cos(car.a), s = Math.sin(car.a);
            const lever = (c * ny - s * nx) * Math.sign(arm);
            if (Math.abs(lever) < 0.985) car.a = wrap(car.a + clamp(lever * depth / Math.max(12, car.hl), -0.12, 0.12));
        }
    }
    if (deepest(sim, car) && contact.depth > 1) {
        // Wedged: no room for this pose, so go back to the last one that fitted
        car.x = car.okX; car.y = car.okY; car.a = car.okA; car.w = 0;
        car.vx *= 0.6; car.vy *= 0.6;
        if (deepest(sim, car) && contact.depth > 1) sim.unstick(car);
    }
    return worst;
}

function propHits(sim, car) {
    if (car.z > 22) return;
    const P = sim.props, c = Math.cos(car.a), s = Math.sin(car.a);
    const reach = car.hl + car.rad + 26;
    const x0 = (car.x - reach) >> 6, x1 = (car.x + reach) >> 6, y0 = (car.y - reach) >> 6, y1 = (car.y + reach) >> 6;
    // Pushing but held in the same place for a moment: caught between a tree and a wall. Then the tree gives way
    const pressed = car.ctl.mx * car.ctl.mx + car.ctl.my * car.ctl.my > 0.1;
    if (!pressed || Math.abs(car.x - car.holdX) + Math.abs(car.y - car.holdY) > 7) { car.holdX = car.x; car.holdY = car.y; car.holdT = sim.time; }
    else if (car.touch > 0 && sim.time - car.holdT > 0.4) { car.slip = sim.time + 0.5; car.holdT = sim.time; }
    let through = null;
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const list = P.cell(cx, cy);
        if (!list) continue;
        for (let k = 0; k < list.length; k++) {
            const p = list[k];
            if (p.broken) continue;
            const info = P.info(p);
            if (!info.act) continue;
            const dx = p.x - car.x, dy = p.y - car.y;
            const along = clamp(dx * c + dy * s, -car.hl, car.hl);
            let ex = dx - c * along, ey = dy - s * along;
            const rr = car.rad + info.r;
            const d2 = ex * ex + ey * ey;
            if (d2 >= rr * rr) continue;
            const v = hyp(car.vx, car.vy);
            if (info.act === 3) {
                // Lamp posts and bollards bend: a knock and a nudge to one side, never a stop
                const vx = v > 5 ? car.vx / v : c, vy = v > 5 ? car.vy / v : s;
                const side = dx * -vy + dy * vx > 0 ? -1 : 1;
                const push = Math.min(2.6, (rr - Math.sqrt(d2)) * 0.5);
                car.x += -vy * side * push; car.y += vx * side * push;
                if (car.postT < sim.time && v > 60) {
                    car.vx *= 0.9; car.vy *= 0.9;
                    sim.emit({ type: 'crash', x: p.x, y: p.y, power: v * 0.35, a: car, b: null, prop: p.id });
                }
                car.postT = sim.time + 0.4;
            } else if (info.act === 1) {
                if (car.z > 10 || (v < 22 && !(car === sim.player && v > 5))) continue;
                P.smash(p, car);
                const lose = 1 - info.weight / (1 + car.spec.mass * 2);
                car.vx *= lose; car.vy *= lose;
            } else if (car.slip > sim.time || car.slipFrom === p) {
                through = p;
            } else {
                const d = Math.sqrt(d2) || 1;
                ex /= -d; ey /= -d;
                car.x += ex * (rr - d); car.y += ey * (rr - d);
                if (info.r <= 5 && car.assist) {
                    // Posts and trunks: glance off to one side, never a dead stop
                    const side = ex * -s + ey * c;
                    if (Math.abs(side) < 0.35 && Math.abs(ex * c + ey * s) > 0.5) {
                        const push = (side >= 0 ? 1 : -1) * Math.min(3, v * 0.012);
                        car.x += -s * push; car.y += c * push;
                    }
                    const vn = car.vx * ex + car.vy * ey;
                    if (vn < 0) {
                        car.vx -= ex * vn * 0.55; car.vy -= ey * vn * 0.55;
                        if (-vn > 60) hit(sim, car, -vn * 0.6, p.x, p.y, null, false);
                    }
                } else bounce(sim, car, ex, ey, false, 0.25, 'prop');
                car.touch = 0.12;
                // Pushing against something round: roll past it on the nearer side
                const mx = car.ctl.mx, my = car.ctl.my;
                if (v < 90 && mx * mx + my * my > 0.1 && ex * mx + ey * my < 0) {
                    let side = dx * -my + dy * mx > 0 ? -1.5 : 1.5;
                    const beside = (k) => sim.nav.free(p.x - my * k * rr * 0.72, p.y + mx * k * rr * 0.72, car.rad);
                    if (!beside(side) && beside(-side)) side = -side;
                    car.x += -my * side; car.y += mx * side;
                }
            }
        }
    }
    car.slipFrom = through;
}

function ramps(sim, car) {
    const list = sim.world.ramps;
    const v2 = car.vx * car.vx + car.vy * car.vy;
    for (let i = 0; i < list.length; i++) {
        const r = list[i];
        const dx = car.x - r.x, dy = car.y - r.y;
        if (dx > 90 || dx < -90 || dy > 90 || dy < -90) continue;
        const c = Math.cos(r.a), s = Math.sin(r.a);
        const t = dx * c + dy * s, o = dy * c - dx * s;
        // From the moment the nose is on it
        if (t > r.l / 2 || t < -r.l / 2 - car.hl - car.rad || Math.abs(o) > r.w / 2 + 2) continue;
        const vf = car.vx * c + car.vy * s;
        if (car.z > 2 + r.dz * Math.max(0, t / r.l + 0.5) || vf < 0.3 * Math.sqrt(v2)) return null;
        if (Math.cos(car.a - r.a) < 0.5) return null;
        car.z = Math.max(car.z, r.dz * clamp(t / r.l + 0.5, 0, 1));
        car.vz = 0;
        // Hold the car straight on the way up so the jump goes where it points
        if (car.assist) { car.x += s * o * 0.06; car.y -= c * o * 0.06; }
        return r;
    }
    return null;
}

function takeOff(sim, car, r) {
    let vf = car.vx * Math.cos(r.a) + car.vy * Math.sin(r.a);
    if (vf < 70 || (car.x - r.x) * Math.cos(r.a) + (car.y - r.y) * Math.sin(r.a) < 0) return;
    // A ramp with a short run-up should still be worth taking
    const least = car.spec.speed * 0.98;
    if (car.assist && vf > 95 && vf < least) { car.vx += Math.cos(r.a) * (least - vf); car.vy += Math.sin(r.a) * (least - vf); vf = least; }
    car.vz = clamp(vf * (r.dz / r.l) * 1.15, 70, 290);
    car.air = true; car.airT = 0; car.jumpX = car.x; car.jumpY = car.y;
    aim(sim, car);
    sim.emit({ type: 'jump', car, x: car.x, y: car.y, power: vf });
}

// Where will it come down? In the water, on a fence or against a house is no reward for a good run-up: look for the
// nearest place on the way where the whole car fits, with room to roll out if there is any, and fly a little shorter or further
function aim(sim, car) {
    const v = hyp(car.vx, car.vy), ux = car.vx / v, uy = car.vy / v, g = TUNE.gravity;
    const time = (car.vz + Math.sqrt(car.vz * car.vz + 2 * g * car.z)) / g, far = v * time;
    let wall = 24;
    while (wall < 640 && sim.nav.solidAt(car.x + ux * wall, car.y + uy * wall) !== S.WALL) wall += 8;
    const P = sim.props;
    const tree = (x, y, r) => {
        for (let cy = (y - 40) >> 6; cy <= (y + 40) >> 6; cy++) for (let cx = (x - 40) >> 6; cx <= (x + 40) >> 6; cx++) {
            for (const p of P.cell(cx, cy) || []) if (!p.broken && P.info(p).act === 2 && hyp(p.x - x, p.y - y) < r + P.info(p).r) return true;
        }
        return false;
    };
    const fits = (d, out, side) => {
        for (let q = -car.hl - 6; q <= car.hl + out; q += 8) {
            const x = car.x + ux * (d + q), y = car.y + uy * (d + q);
            if (!sim.nav.free(x, y, car.rad + side) || tree(x, y, car.rad)) return false;
        }
        return d + car.hl + out < wall;
    };
    for (const [out, side] of [[70, 14], [30, 7], [30, 0], [4, 0]]) for (let k = 0; k <= 0.9; k += 0.05) for (const way of k ? [1 + k, 1 - k] : [1]) {
        const d = far * way;
        if (d < 40 || !fits(d, out, side)) continue;
        // Shorter: a flatter jump. Further: some of it height, some of it speed
        const t = time * (way < 1 ? Math.max(way, 0.45) : Math.sqrt(way)), speed = d / t / v;
        car.vz = g * t / 2 - car.z / t;
        car.vx *= speed; car.vy *= speed;
        return;
    }
}

function fly(sim, car, dt) {
    car.airT += dt;
    car.vz -= TUNE.gravity * dt;
    car.z += car.vz * dt;
    if (car.z > 0) return;
    const power = -car.vz;
    car.z = 0; car.vz = 0; car.air = false;
    if (car.airT > 0.08) sim.emit({ type: 'land', car, x: car.x, y: car.y, power, air: car.airT, length: hyp(car.x - car.jumpX, car.y - car.jumpY) });
    // A bumper's length short of dry land counts as made it
    const v = hyp(car.vx, car.vy) || 1;
    for (let k = 6; k <= 30 && sim.nav.solidAt(car.x, car.y) === S.WATER; k += 6) {
        const x = car.x + car.vx / v * k, y = car.y + car.vy / v * k;
        if (sim.nav.free(x, y, car.rad * 0.6)) { car.x = x; car.y = y; }
    }
    if (sim.nav.solidAt(car.x, car.y) === S.WATER) {
        sim.emit({ type: 'splash', car, x: car.x, y: car.y });
        damage(sim, car, car === sim.player ? 25 : 999, null);
        sim.unstick(car, car.safeX, car.safeY);
        car.vx = car.vy = 0;
    } else if (sim.nav.solidAt(car.x, car.y)) sim.unstick(car);
}

// ctl: {mx, my, boost, brake 0..1, rev (drive backwards), cap (speed limit, 0 = none)}
export function drive(sim, car, ctl, dt) {
    const sp = car.spec;
    const ground = groundOf(sim, car.x, car.y);
    const pace = PACE[ground], grip0 = GRIP[ground];
    car.ground = ground;

    let mx = ctl.mx, my = ctl.my;
    let m = hyp(mx, my);
    if (m > 1) { mx /= m; my /= m; m = 1; }
    const alive = !car.dead && car.disabled <= 0;
    if (!alive || m < 0.12) m = 0;

    let c = Math.cos(car.a), s = Math.sin(car.a);
    let vf = car.vx * c + car.vy * s, vl = -car.vx * s + car.vy * c;
    const v = hyp(car.vx, car.vy);

    // Boost: a shove, then a higher ceiling
    const wasBoosting = car.boosting;
    if (ctl.boost && alive && m > 0 && !car.air) {
        if (!car.boosting && car.boost > (car.boostLock ? 0.18 : 0.03)) {
            car.boosting = true; car.boostLock = false; car.shove = 0.14;
            sim.emit({ type: 'boost', car, x: car.x, y: car.y });
        }
    } else if (!car.air) car.boosting = false;
    if (car.boosting) {
        car.boost -= TUNE.boostBurn * dt;
        if (car.boost <= 0) {
            car.boost = 0; car.boosting = false; car.boostLock = true;
            sim.emit({ type: 'boostEmpty', car });
        }
    } else if (!wasBoosting) car.boost = Math.min(1, car.boost + (TUNE.boostFill + car.drift * 0.34) * dt);

    const top = sp.speed * pace * car.pace * (car.boosting ? TUNE.boostTop : 1);
    let target = top * m;
    if (ctl.cap > 0 && target > ctl.cap) target = ctl.cap;
    const accel = sp.accel * (car.boosting ? 1.7 : 1) * (0.45 + 0.55 * grip0) * car.push;

    if (car.air) {
        // In the air you can only turn the nose a little
        if (m > 0) car.a = wrap(car.a + clamp(wrap(Math.atan2(my, mx) - car.a), -1.6 * dt, 1.6 * dt));
        car.w = 0; car.drift = toward(car.drift, 0, dt * 2); car.braking = false;
    } else {
        const want = m > 0 ? Math.atan2(my, mx) : car.a;
        let e = m > 0 ? wrap(want - car.a) : 0;
        if (ctl.rev) e = wrap(want + Math.PI - car.a);
        const ae = Math.abs(e);
        const turnSpec = sp.turn;
        let wMax = TUNE.turnTop + (TUNE.turnLow - TUNE.turnTop) * Math.exp(-(v * v) / (TUNE.turnFade * TUNE.turnFade));
        let grip = TUNE.grip * sp.grip * grip0, gain = 11;
        let gas = 1, braking = false, pivot = false;

        // The other way: stand on the brakes, then spin round on the spot
        if (car.flick === 0 && ae > TUNE.flickFrom && vf > 60 && !ctl.rev && m > 0) {
            car.flick = sim.roomier(car, e); car.flickT = 0;
        }
        if (car.flick !== 0) {
            car.flickT += dt;
            if (m === 0 || ae < 0.45 || (car.flickT > 0.12 && ae < TUNE.flickFrom - 0.7 && vf > 60) || car.flickT > 1.6) car.flick = 0;
        }
        if (car.flick !== 0) {
            const slow = 118 * Math.sqrt(turnSpec);
            if (vf > slow && ae > 1.4) {
                braking = true; gas = 0;
                vf = toward(vf, 0, TUNE.brake * (0.35 + 0.65 * grip0) * Math.min(1.1, sp.grip) * dt);
                wMax = 2.2;
            } else {
                wMax = TUNE.flickTurn; grip = 3 * grip0 + 1.2;
                // Pull straight for where they asked while the body comes round
                car.vx += mx * accel * 0.9 * dt; car.vy += my * accel * 0.9 * dt;
                vf = car.vx * c + car.vy * s; vl = -car.vx * s + car.vy * c;
                gas = 0;
            }
            e = car.flick * Math.max(ae, 0.3);
            if (ae > 2.4) e = car.flick * ae;
        } else if (v < 80 && ae > 1.1 && m > 0 && !ctl.rev) {
            // Nearly standing: step off the way you were pushed while the nose comes round
            wMax = TUNE.turnLow; gas = 0; grip = 2.5; pivot = true;
            car.vx += mx * accel * 0.62 * dt; car.vy += my * accel * 0.62 * dt;
            vf = car.vx * c + car.vy * s; vl = -car.vx * s + car.vy * c;
            car.sliding = false;
        } else {
            // Break the tail loose for a big turn at speed
            if (!car.sliding && ae > TUNE.slideFrom && v > sp.speed * TUNE.slideSpeed && m > 0.5 && !ctl.rev) { car.sliding = true; car.slideT = 0; }
            if (car.sliding) {
                car.slideT += dt;
                const body = v > 30 ? Math.abs(Math.atan2(vl, vf)) : 0;
                if ((ae < 0.25 && body < 0.3) || v < 55 || m === 0 || car.slideT > 1.6) {
                    car.sliding = false;
                    if (car.slideT > 0.22 && m > 0 && v > 60) vf += TUNE.kick;
                } else {
                    wMax = Math.max(wMax, TUNE.slideTurn);
                    grip = TUNE.slideGrip * (0.6 + 0.4 * sp.grip) * Math.max(0.35, grip0);
                    // Never further sideways than a good photograph
                    if (body > 1.05 && Math.sign(e) === -Math.sign(vl)) e *= 0.2;
                    gas = 0.75;
                }
            } else gas = ctl.rev ? 1 : clamp(Math.cos(e) * 1.25, 0.12, 1);
        }
        wMax *= turnSpec * car.turnScale;
        // Heavy brakes and slow corners when the stick is pushed only part way
        const w = clamp(e * gain, -wMax, wMax);
        car.w = toward(car.w, m > 0 ? w : 0, TUNE.turnAccel * (0.4 + 0.6 * turnSpec) * dt);
        car.a = wrap(car.a + car.w * dt + car.spin * dt);
        car.spin *= Math.exp(-(car.assist ? 6 : 3.2) * dt);

        // Same velocity, seen from the new heading
        const wx = c * vf - s * vl, wy = s * vf + c * vl;
        c = Math.cos(car.a); s = Math.sin(car.a);
        vf = wx * c + wy * s; vl = -wx * s + wy * c;

        // Tyres: sideways speed fades, most of it comes back as forward speed
        const before = vf * vf + vl * vl;
        vl *= Math.exp(-(grip + car.settle) * dt);
        if (vf > 0 && !pivot) {
            const full = Math.sqrt(Math.max(0, before - vl * vl));
            vf += (full - vf) * (car.sliding ? 0.72 : 0.93);
        }

        // Engine and brakes
        if (ctl.rev && m > 0) {
            vf = toward(vf, -Math.min(110, target), accel * 0.9 * dt);
        } else if (braking) {
            // done above
        } else if (m > 0 && gas > 0) {
            if (vf < target) vf = Math.min(target, vf + accel * gas * (1 - 0.72 * Math.min(1, Math.max(0, vf) / Math.max(1, top)) ** 2) * dt);
            else vf = toward(vf, target, (ctl.brake > 0 ? TUNE.brake * ctl.brake * (0.3 + 0.7 * grip0) : target < top * 0.95 ? 330 : 150) * dt);
        } else if (m === 0) {
            const rate = (alive ? TUNE.coast + Math.abs(vf) * 0.95 : 130 + Math.abs(vf) * 0.8) * (0.3 + 0.7 * grip0) * (ctl.brake > 0 ? 1 + 3 * ctl.brake : 1);
            vf = toward(vf, 0, rate * dt);
            if (Math.abs(vf) < 3 && Math.abs(vl) < 3) { vf = 0; vl = 0; }
        }
        if (car.shove > 0) { car.shove -= dt; vf += 620 * dt; }
        car.vx = c * vf - s * vl; car.vy = s * vf + c * vl;

        // Pushing away from whatever holds you always works, whichever way the car points
        if (m > 0 && car.touch > 0 && v < 45) {
            car.vx += mx * 420 * dt; car.vy += my * 420 * dt;
        }
        car.braking = alive && (braking || (m > 0 && vf > target + 25) || (m === 0 && v > 20) || (ctl.brake > 0.3 && v > 20));
        const lateral = clamp(Math.abs(vl) / 95 - 0.12, 0, 1);
        const wantDrift = v > 50 ? (car.sliding || car.flick !== 0 ? Math.max(0.35, lateral) : lateral * 0.8) : 0;
        car.drift = toward(car.drift, wantDrift, dt * (wantDrift > car.drift ? 7 : 4));
        if (car.shows && (car.drift > 0.3 || (braking && v > 80))) {
            const k = Math.max(car.drift, braking ? 0.7 : 0);
            for (let side = -1; side <= 1; side += 2) {
                sim.emit({
                    type: 'skid', car, wheel: side > 0 ? 1 : 0, a: car.a, power: k,
                    x: car.x - c * car.hl - s * side * car.rad * 0.75, y: car.y - s * car.hl + c * side * car.rad * 0.75,
                });
            }
        }
    }

    // Move
    car.x += car.vx * dt; car.y += car.vy * dt;
    const onRamp = car.air ? null : ramps(sim, car);
    if (!onRamp && car.ramp && !car.air) { takeOff(sim, car, car.ramp); if (!car.air && car.z > 0) { car.air = true; car.airT = 0; car.jumpX = car.x; car.jumpY = car.y; } }
    car.ramp = onRamp;
    if (car.air) fly(sim, car, dt);

    if (!car.ghost) {
        walls(sim, car);
        propHits(sim, car);
        if (deepest(sim, car) && contact.depth > 3) { car.x = car.okX; car.y = car.okY; car.a = car.okA; car.vx *= 0.5; car.vy *= 0.5; }
        else if (!car.air) { car.okX = car.x; car.okY = car.y; car.okA = car.a; }
    }
    if (!car.air && (car.safeT -= dt) <= 0) {
        car.safeT = 0.5;
        if (ground === G.ROAD || ground === G.STREET || ground === G.PATH) { car.safeX = car.x; car.safeY = car.y; }
    }
    car.speed = hyp(car.vx, car.vy);
    if (car.wallT > 0) car.wallT -= dt;
    if (car.touch > 0) car.touch -= dt;
    if (car.hitT > 0) car.hitT -= dt;
}

// --- Car against car ---------------------------------------------------------
// Cars are capsules: a line down the middle with a thickness
const near = { x: 0, y: 0, nx: 0, ny: 0, d: 0 };
function capsules(a, b) {
    const ac = Math.cos(a.a), as = Math.sin(a.a), bc = Math.cos(b.a), bs = Math.sin(b.a);
    const rx = b.x - a.x, ry = b.y - a.y;
    const k = ac * bc + as * bs;
    const p = rx * ac + ry * as, q = rx * bc + ry * bs;
    const den = 1 - k * k;
    let t = den > 0.02 ? clamp((p - k * q) / den, -a.hl, a.hl) : clamp(p * 0.5, -a.hl, a.hl);
    let u = clamp(t * k - q, -b.hl, b.hl);
    t = clamp(u * k + p, -a.hl, a.hl);
    u = clamp(t * k - q, -b.hl, b.hl);
    const px = a.x + ac * t, py = a.y + as * t, qx = b.x + bc * u, qy = b.y + bs * u;
    let dx = qx - px, dy = qy - py;
    let d = Math.sqrt(dx * dx + dy * dy);
    if (d < 0.001) { dx = rx || 1; dy = ry; d = hyp(dx, dy); near.d = 0; } else near.d = d;
    near.nx = dx / d; near.ny = dy / d;
    near.x = px + near.nx * a.rad; near.y = py + near.ny * a.rad;
    return near;
}

const heft = (sim, car, other) => {
    if (car.fixed) return 1e6;
    let m = car.spec.mass;
    // The player ploughs through small stuff, but a lorry is still a wall
    if (car === sim.player && other.team === 'civil' && other.spec.mass < 2.4) m *= 2.4;
    if (car.disabled > 0 || car.dead) m *= 0.75;
    return m;
};

const extra = (c) => c.own === 'traffic' || c.own === 'patrol';
export function collide(sim, a, b) {
    if (Math.abs(a.z - b.z) > 13) return false;
    if ((a.pass > 0 || b.pass > 0) && extra(a) && extra(b)) return false;
    const n = capsules(a, b);
    const gap = n.d - a.rad - b.rad;
    if (gap > 0) {
        if (gap < 15) nearMiss(sim, a, b, gap);
        return false;
    }
    const { nx, ny, x, y } = n;
    const ma = heft(sim, a, b), mb = heft(sim, b, a);
    const ia = 1 / ma, ib = 1 / mb, sum = ia + ib;
    const push = Math.min(6, -gap * 0.8);
    a.x -= nx * push * ia / sum; a.y -= ny * push * ia / sum;
    b.x += nx * push * ib / sum; b.y += ny * push * ib / sum;
    a.touch = Math.max(a.touch, 0.05); b.touch = Math.max(b.touch, 0.05);
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vn >= 0) return true;
    const pushA = a.vx * nx + a.vy * ny, pushB = -(b.vx * nx + b.vy * ny); // how fast each one was driving into the other
    const rest = 0.22;
    const j = -(1 + rest) * vn / sum;
    a.vx -= nx * j * ia; a.vy -= ny * j * ia;
    b.vx += nx * j * ib; b.vy += ny * j * ib;
    // Off-centre hits turn the car
    const spinA = ((x - a.x) * -ny - (y - a.y) * -nx) * j * ia / 420, spinB = ((x - b.x) * ny - (y - b.y) * nx) * j * ib / 420;
    a.spin = clamp(a.spin + spinA * (a.assist ? 0.45 : 1), -9, 9);
    b.spin = clamp(b.spin + spinB * (b.assist ? 0.45 : 1), -9, 9);
    const power = -vn;
    if (power > 35) {
        const da = j * ia, db = j * ib;
        if (a.hitT <= 0 || b.hitT <= 0) sim.emit({ type: 'crash', x, y, power, a, b });
        a.hitT = b.hitT = 0.15; a.hitPower = b.hitPower = power;
        strike(sim, a, b, da, power); strike(sim, b, a, db, power);
    }
    a.lastHit = b; b.lastHit = a; a.lastHitT = sim.time; b.lastHitT = sim.time;
    a.lastHitPower = power; b.lastHitPower = power;
    sim.touched(a, b, power, pushA, pushB);
    return true;
}

const TRAIN = new Set(['loco', 'railcar', 'metro']);
// dv: how much this car's own speed changed, which is what hurts
function strike(sim, car, other, dv, power) {
    const from = car === sim.player ? 70 : 45;
    if (dv > from) {
        // Bumping into ordinary traffic is a nuisance; the police are what wears you down
        let dmg = (dv - from) * (car !== sim.player ? 0.24 : other.team === 'civil' ? 0.04 : 0.095);
        if (other === sim.player && sim.player.boosting) dmg *= 1.5;
        // One crash never ends a job on its own
        if (car === sim.player) dmg = Math.min(dmg, car.maxHealth * 0.22);
        // A train hurts once and shoves you off the line, it does not finish you: every wagon and every bounce would count
        if (car === sim.player && TRAIN.has(other.kind)) {
            if (sim.time < (car.railT ?? 0)) return;
            car.railT = sim.time + 2;
            dmg = Math.min(dmg, car.maxHealth * 0.14, car.health - car.maxHealth * 0.2);
        }
        damage(sim, car, dmg, other);
    }
    if (car.ai && power > 60 && car !== sim.player) car.dazed = Math.max(car.dazed, Math.min(1.1, dv * 0.004));
}

function nearMiss(sim, a, b, gap) {
    const p = a === sim.player ? a : b === sim.player ? b : null;
    if (!p) return;
    const o = p === a ? b : a;
    if (p.speed < 150 || o.nearT > sim.time || o.dead) return;
    const rel = hyp(a.vx - b.vx, a.vy - b.vy);
    if (rel < 110) return;
    o.nearT = sim.time + 2.5;
    p.boost = Math.min(1, p.boost + 0.12);
    sim.emit({ type: 'nearmiss', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, car: o, gap });
}

// What the player meant. Turns eight keys into good driving: holds the lane on a
// straight, times the corner so it fits the street you are aiming at, slides past
// corners you clip and along walls you lean on. It bends, it never overrules.
import { S } from '../world/types.js';
import { clamp, wrap, hyp } from './util.js';
import { TUNE } from './drive.js';

export function assist(sim, car, ctl) {
    car.settle = 0; car.turnScale = 1;
    let mx = ctl.mx, my = ctl.my;
    const m = Math.min(1, hyp(mx, my));
    if (m < 0.12 || car.air || car.flick !== 0) return;
    const nav = sim.nav;
    let d = Math.atan2(my, mx);
    const v = car.speed;

    const r = nav.nearest(car.x, car.y);
    const e = r.edge, off = r.off, half = r.edge >= 0 ? nav.half[r.edge] : 0;
    car.edge = e; car.edgeT = r.t;
    const onRoad = e >= 0 && r.d < half + 14;
    if (onRoad) {
        // Along the street, whichever way round we are going
        let axis = Math.atan2(nav.uy[e], nav.ux[e]), o = off;
        if (Math.abs(wrap(axis - d)) > Math.PI / 2) { axis += Math.PI; o = -o; }
        const miss = wrap(axis - d);
        if (Math.abs(miss) < 0.41) {
            d += miss * 0.8;
            const limit = Math.max(2, half - car.rad - 5);
            const over = Math.abs(o) - limit;
            // o > 0 means right of the middle: steer left, gently
            if (over > 0) d -= Math.sign(o) * Math.min(0.3, over * 0.022) * clamp(v / 120, 0, 1);
            if (Math.abs(wrap(car.a - axis)) < 0.35) car.settle = 9;
        }
    }

    if (v > 85) turnFit(sim, car, d, v, ctl);

    // Leaning on a wall: go along it
    let qx = Math.cos(d), qy = Math.sin(d);
    const c = Math.cos(car.a), s = Math.sin(car.a);
    const reach = car.rad + 4 + v * 0.02;
    const fx = car.x + c * car.hl, fy = car.y + s * car.hl;
    const block = (dx, dy) => {
        const px = -dy * car.rad * 0.7, py = dx * car.rad * 0.7;
        return hard(sim, fx + dx * reach + px, fy + dy * reach + py, car.z) && hard(sim, fx + dx * reach - px, fy + dy * reach - py, car.z);
    };
    const ax = Math.abs(qx), ay = Math.abs(qy);
    if (ax > 0.25 && ay > 0.25) {
        const bx = block(Math.sign(qx), 0), by = block(0, Math.sign(qy));
        if (bx && !by) { qy = Math.sign(qy); qx = 0; } else if (by && !bx) { qx = Math.sign(qx); qy = 0; }
    }
    // Something in the way with room beside it (a trunk, a rock, the corner of a house): round it
    const lean = roundIt(sim, car, qx, qy, v);
    if (lean) { const k = Math.cos(lean), q = Math.sin(lean), x = qx * k - qy * q; qy = qx * q + qy * k; qx = x; }
    const l = hyp(qx, qy) || 1;
    ctl.mx = qx / l * m; ctl.my = qy / l * m;
}

// Classic steering with nobody turning the wheel: line up with the street if nearly in line already
export function settle(sim, car, ctl) {
    const nav = sim.nav, r = nav.nearest(car.x, car.y), e = r.edge;
    if (e < 0 || r.d > nav.half[e]) return;
    let axis = Math.atan2(nav.uy[e], nav.ux[e]);
    if (Math.abs(wrap(axis - car.a)) > Math.PI / 2) axis += Math.PI;
    const miss = wrap(axis - car.a), m = hyp(ctl.mx, ctl.my);
    if (Math.abs(miss) > 0.16) return;
    car.settle = 9;
    ctl.mx = Math.cos(car.a + miss * 0.5) * m; ctl.my = Math.sin(car.a + miss * 0.5) * m;
}

const hard = (sim, x, y, z) => {
    const s = sim.nav.solidAt(x, y);
    return s !== 0 && !(z > 9 && (s === S.LOW || s === S.WATER));
};

// How far is the way clear along (dx, dy), shifted k px to the right? Walls, and the hard round things in `stones`
const stones = [];
function clearFor(sim, car, dx, dy, k, far) {
    const rx = -dy, ry = dx, w = car.rad;
    let room = far;
    for (let i = 0; i < stones.length; i += 3) {
        if (Math.abs(stones[i + 1] - k) < w + stones[i + 2] && stones[i] < room) room = stones[i];
    }
    for (let f = car.rad; f < room; f += 8) {
        const x = car.x + dx * f + rx * k, y = car.y + dy * f + ry * k;
        if (hard(sim, x + rx * w, y + ry * w, car.z) || hard(sim, x - rx * w, y - ry * w, car.z)) return f;
    }
    return room;
}

// The angle to lean by, 0 when the way is clear or there is nothing to be done
function roundIt(sim, car, dx, dy, v) {
    // Only where we are really going: mid-corner the player is already busy steering
    if (v > 60 && (car.vx * dx + car.vy * dy) < v * 0.8) return 0;
    const far = car.rad + car.hl + 12 + v * 0.3;
    stones.length = 0;
    const P = sim.props, mx = car.x + dx * far * 0.5, my = car.y + dy * far * 0.5, R = far * 0.5 + 44;
    for (let cy = (my - R) >> 6; cy <= (my + R) >> 6; cy++) for (let cx = (mx - R) >> 6; cx <= (mx + R) >> 6; cx++) {
        const list = P.cell(cx, cy);
        if (list) for (let i = 0; i < list.length; i++) {
            const p = list[i], info = P.info(p);
            if (info.act < 2 || p.broken) continue;
            const ex = p.x - car.x, ey = p.y - car.y, f = ex * dx + ey * dy, o = ey * dx - ex * dy;
            if (f > 0 && f < far + 40 && o < 60 && o > -60) stones.push(f, o, info.r);
        }
    }
    // Ordinary traffic, where it will be when we get there. Everybody else you may ram as you please
    if (v > 90) for (const o of sim.cars) {
        if (o.own !== 'traffic' || o.z > 9) continue;
        const ex = o.x - car.x, ey = o.y - car.y, f = ex * dx + ey * dy;
        if (f < 10 || f > 260) continue;
        const close = v - (o.vx * dx + o.vy * dy);
        if (close < 25) continue;
        const t = Math.max(0, f - o.hl - o.rad) / close;
        if (t > 0.75) continue;
        const side = ey * dx - ex * dy + (o.vy * dx - o.vx * dy) * t;
        if (side > 60 || side < -60) continue;
        const across = Math.abs(Math.cos(o.a) * dy - Math.sin(o.a) * dx);
        stones.push(Math.max(14, v * t), side, o.rad + 1 + across * o.hl);
    }
    const first = clearFor(sim, car, dx, dy, 0, far);
    if (first >= far) { if (car.leanT < sim.time) car.lean = 0; return 0; }
    const past = first + 46, most = v < 90 ? 56 : 32;
    let side = 0, k = 4;
    for (; k <= most && !side; k += 4) {
        const r = clearFor(sim, car, dx, dy, k, past) >= past, l = clearFor(sim, car, dx, dy, -k, past) >= past;
        if (r && l) side = car.lean || (car.vy * dx - car.vx * dy < 0 ? -1 : 1); else if (r) side = 1; else if (l) side = -1;
    }
    if (!side) return 0;
    car.lean = side; car.leanT = sim.time + 0.3;
    return side * clamp(Math.atan2(k + 2, Math.max(first - car.rad, 10)) * 1.15, 0, v < 90 ? 1.1 : 0.75);
}

// Where will this turn come out? If that is just beside a street, turn a little
// later or a little tighter so it comes out on it.
function turnFit(sim, car, d, v, ctl) {
    const nav = sim.nav;
    const go = Math.atan2(car.vy, car.vx);
    const left = Math.abs(wrap(d - go));
    if (left < 0.45 || left > 2.1) return;
    const qx = Math.cos(d), qy = Math.sin(d);
    let px = -qy, py = qx;
    if (px * car.vx + py * car.vy < 0) { px = -px; py = -py; }
    const radius = v / (TUNE.turnTop * car.spec.turn);
    const lag = v * 0.1 * Math.sin(left), arc = 1 - Math.cos(left);
    const wide = radius * arc + lag;
    const lx = car.x + px * wide + qx * (radius * Math.sin(left) + 12), ly = car.y + py * wide + qy * (radius * Math.sin(left) + 12);
    const list = nav.listAt(lx, ly);
    let best = 999;
    for (let k = 0; k < list.length; k++) {
        const e = list[k];
        if (Math.abs(nav.ux[e] * qy - nav.uy[e] * qx) > 0.26) continue;
        const rx = lx - nav.ax[e], ry = ly - nav.ay[e];
        const t = rx * nav.ux[e] + ry * nav.uy[e];
        if (t < -40 || t > nav.len[e] + 20) continue;
        const o = -(rx * px + ry * py) + t * (nav.ux[e] * px + nav.uy[e] * py);
        const room = Math.max(3, nav.half[e] - car.rad - 5);
        const need = o > room ? o - room : o < -room ? o + room : 0;
        if (Math.abs(need) < Math.abs(best)) best = need;
    }
    if (best === 0 || best > 56 || best < -150) return;
    const fit = Math.max(10, wide + best - lag) / arc;
    car.turnScale = clamp(radius / fit, 0.4, 1.75);
    // Pressed too late to make it at this speed: a dab of brakes for them
    if (best < -8 && left > 0.95) {
        const most = Math.max(105, (wide + best) / (arc / (TUNE.turnTop * car.spec.turn * 1.75) + 0.1 * Math.sin(left)));
        if (v > most) { ctl.cap = most; ctl.brake = v > car.spec.speed * 1.05 ? 1.7 : 1; }
    }
}

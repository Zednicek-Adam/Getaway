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
        if (Math.abs(miss) < 0.3) {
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
    } else {
        // Straight at a wall with a gap just beside it: slip into the gap
        const alongX = ax > ay;
        const dx = alongX ? Math.sign(qx) : 0, dy = alongX ? 0 : Math.sign(qy);
        const near = car.rad + car.hl + 10 + v * 0.1;
        if (!lane(sim, car, dx, dy, 0, near)) {
            const w = car.rad + 1;
            const most = v < 90 ? 56 : 26;
            for (let k = 8; k <= most; k += 6) {
                const right = lane(sim, car, dx, dy, k, near + 34), left = lane(sim, car, dx, dy, -k, near + 34);
                if (right === left) { if (right) break; continue; }
                const side = right ? 1 : -1;
                const lean = clamp(0.35 + (k / w) * 0.4, 0, 1.1);
                qx += -dy * side * lean; qy += dx * side * lean;
                break;
            }
        }
    }
    const l = hyp(qx, qy) || 1;
    ctl.mx = qx / l * m; ctl.my = qy / l * m;
}

const hard = (sim, x, y, z) => {
    const s = sim.nav.solidAt(x, y);
    return s !== 0 && !(z > 9 && (s === S.LOW || s === S.WATER));
};

// Room for the car `far` px ahead along (dx, dy), shifted k px to its right?
function lane(sim, car, dx, dy, k, far) {
    const rx = -dy, ry = dx, w = car.rad;
    for (let f = car.rad; f <= far; f += 8) {
        const x = car.x + dx * f + rx * k, y = car.y + dy * f + ry * k;
        if (hard(sim, x + rx * w, y + ry * w, car.z) || hard(sim, x - rx * w, y - ry * w, car.z)) return false;
    }
    return true;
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
    if (best === 0 || best > 56 || best < -105) return;
    const fit = Math.max(10, wide + best - lag) / arc;
    car.turnScale = clamp(radius / fit, 0.4, 1.75);
    // Pressed too late to make it at this speed: a dab of brakes for them
    if (best < -8 && left > 0.95) {
        const most = Math.max(105, (wide + best) / (arc / (TUNE.turnTop * car.spec.turn * 1.75) + 0.1 * Math.sin(left)));
        if (v > most) { ctl.cap = most; ctl.brake = 1; }
    }
}

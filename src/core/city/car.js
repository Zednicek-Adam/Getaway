// Anything that drives on the grid. The point that obeys the grid is the front axle; the back axle
// follows it along the same line, so the body swings round corners by itself.
import { CELL, DX, DY, ANGLE, opposite, centre } from '../constants.js';

const BASE = 26;            // px between the axles
const TURN_RATE = 17;       // rad/s the body can swing at most
export const LATE = 0.34;   // of a cell: this far past a junction a turn still counts

let ids = 1;
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export function createCar({ kind, x, y, dir = 1, speed = 0, ...rest }) {
    const car = {
        id: ids++, kind, cx: x, cy: y, dir, t: 0, px: x - DX[dir], py: y - DY[dir],
        moving: false, speed, want: 0, accel: 7,
        x: centre(x), y: centre(y), a: ANGLE[dir], ox: 0, oy: 0, swing: 0, dead: false, stun: 0,
        ...rest,
    };
    place(car, 0);
    return car;
}

// Where the body is, from where the front axle is
export function place(car, dt) {
    const s = car.t * CELL;
    const fx = centre(car.cx) + DX[car.dir] * s, fy = centre(car.cy) + DY[car.dir] * s;
    let rx, ry;
    if (s >= BASE) { rx = fx - DX[car.dir] * BASE; ry = fy - DY[car.dir] * BASE; } else {
        const k = (BASE - s) / CELL;
        rx = centre(car.cx) + (centre(car.px) - centre(car.cx)) * k;
        ry = centre(car.cy) + (centre(car.py) - centre(car.cy)) * k;
    }
    // A late turn or a shove moves the car sideways in one go; the picture catches up smoothly
    const decay = Math.exp(-dt * 13);
    car.ox *= decay; car.oy *= decay;
    const nx = (fx + rx) / 2 + car.ox, ny = (fy + ry) / 2 + car.oy;
    car.vx = dt ? (nx - car.x) / dt : 0; car.vy = dt ? (ny - car.y) / dt : 0;
    car.x = nx; car.y = ny;
    const want = Math.hypot(fx - rx, fy - ry) > 3 ? Math.atan2(fy - ry, fx - rx) : ANGLE[car.dir];
    const diff = wrap(want - car.a), most = TURN_RATE * dt;
    const turn = dt ? Math.max(-most, Math.min(most, diff)) : diff;
    car.a = wrap(car.a + turn);
    // How hard it is cornering, for smoke and sound
    car.swing += ((dt ? Math.min(1, Math.abs(turn) / dt / 9) : 0) - car.swing) * Math.min(1, dt * 14);
}

export function uturn(car) {
    const ox = car.x, oy = car.y;
    if (car.moving) {
        const tx = car.cx + DX[car.dir], ty = car.cy + DY[car.dir];
        car.px = tx + DX[car.dir]; car.py = ty + DY[car.dir];
        car.cx = tx; car.cy = ty;
        car.t = Math.min(0.999, 1 - car.t + BASE / CELL);
    } else { car.px = car.cx + DX[car.dir]; car.py = car.cy + DY[car.dir]; }
    car.dir = opposite(car.dir);
    keep(car, ox, oy);
}

// Change where the car is on the grid without the picture jumping
export function keep(car, ox, oy) {
    const { a } = car;
    car.ox = car.oy = 0;
    place(car, 0);
    car.ox = ox - car.x; car.oy = oy - car.y;
    car.x = ox; car.y = oy; car.a = a;
}

// Drive for one tick. decide(car) is asked at every junction: a direction, or null to stand still.
// arrive(car) hears about every new cell and may stop the car by returning true.
export function drive(car, dt, decide, arrive) {
    const target = car.stun > 0 ? 0 : car.want;
    car.stun = Math.max(0, car.stun - dt);
    const rate = target < car.speed ? car.accel * 2 : car.accel;
    car.speed += Math.max(-rate * dt, Math.min(rate * dt, target - car.speed));
    let left = car.speed * dt;
    if (!car.moving) {
        const d = decide(car);
        if (d === null) { car.speed = 0; place(car, dt); return; }
        go(car, d);
        left = Math.max(left, 0.012);
    }
    while (left > 0 && car.moving) {
        const step = Math.min(left, 1 - car.t);
        car.t += step;
        left -= step;
        if (car.t < 1 - 1e-9) break;
        car.px = car.cx; car.py = car.cy;
        car.cx += DX[car.dir]; car.cy += DY[car.dir];
        car.t = 0;
        if (arrive?.(car)) { car.moving = false; car.speed = 0; break; }
        const d = decide(car);
        if (d === null) { car.moving = false; car.speed = 0; break; }
        go(car, d);
    }
    place(car, dt);
}

function go(car, d) {
    if (d === opposite(car.dir) && !car.moving) { car.px = car.cx + DX[car.dir]; car.py = car.cy + DY[car.dir]; }
    car.dir = d;
    car.moving = true;
}

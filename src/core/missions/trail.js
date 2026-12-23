// The gold light on the road: a smooth line that starts at your car and runs to where you should be.
// `full` is the whole way (for the minimap), `points` the stretch in front of the car (for the road).
import { clamp, dist, makeLine, smooth } from './geom.js';

const AHEAD = 1300;   // px of light on the road in front of the car
const STEP = 14;      // px between points
const STRAY = 120;    // px off the line before it finds you a new way
const EVERY = 0.35;   // s, never look for a new way more often than this

export function createTrail({ find }) {
    let line = null;
    let goal = null;
    let fixed = false;
    let d = 0;
    let wait = 0;
    const trail = {
        points: [], full: [],
        clear() {
            line = null;
            goal = null;
            trail.points = [];
            trail.full = [];
        },
        // target: null, a point (may move), or {path:[...]} when the stage knows the way itself
        update(dt, car, target) {
            wait -= dt;
            if (!target) {
                if (line) trail.clear();
                return;
            }
            if (target.path) {
                fixed = true;
                line = makeLine(target.path);
                d = line.project(car).d;
            } else {
                const moved = goal && Math.hypot(goal.x - target.x, goal.y - target.y);
                const off = line && !fixed ? line.project(car, d - 80, d + 260) : null;
                const lost = !off || off.off > STRAY;
                if (!line || fixed || moved > 60 || (lost && wait <= 0)) {
                    if (line && !fixed && moved > 60 && wait > 0) {
                        // A moving target: keep the old way for a moment, only its end is a little out of date
                    } else {
                        wait = EVERY;
                        fixed = false;
                        goal = { x: target.x, y: target.y };
                        line = way(car, target);
                        d = 0;
                    }
                }
                const at = line.project(car, d - 80, d + 260);
                d = at.d;
            }
            draw(car, target);
        },
    };

    function way(car, target) {
        // Close and in plain sight: straight there, no detour through the road graph
        const near = dist(car, target);
        let pts = near < 90 ? null : find(car, target);
        if (!pts || pts.length < 2) pts = [{ x: car.x, y: car.y }, { x: target.x, y: target.y }];
        const all = [...pts, { x: target.x, y: target.y }, ...(target.then ?? [])];
        return makeLine(smooth(makeLine(all).pts, 2));
    }

    function draw(car, target) {
        const from = Math.min(line.length, d + 26);
        const pts = line.slice(from, Math.min(line.length, from + AHEAD), STEP);
        // Pull the first stretch over to the car, so the light always comes out from under the bonnet
        const at = line.point(d);
        const dx = car.x - at.x;
        const dy = car.y - at.y;
        for (let i = 0; i < pts.length; i++) {
            const k = clamp(1 - (i * STEP + 26) / 150, 0, 1);
            const e = k * k * (3 - 2 * k);
            pts[i] = { x: pts[i].x + dx * e, y: pts[i].y + dy * e };
        }
        trail.points = [{ x: car.x, y: car.y }, ...pts];
        trail.full = target.path ? target.path : line.slice(d, line.length);
    }

    return trail;
}

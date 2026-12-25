// Drives by pressing the same keys a player has. For tests, and for the car in the title picture.
import { DX, DY, opposite } from '../constants.js';

// skill 0..1: how often it notices a turn in time and dodges police
export function createDriver(sim, { skill = 1, boost = true } = {}) {
    let last = '';
    return () => {
        const p = sim.player, out = { press: [], held: -1, boost: false, item: false };
        if (sim.busted) return out;
        if (sim.stopped && !sim.goal) return out;
        const t = sim.trail;
        if (t.length < 2) return out;
        const ahead = p.moving && p.t > 0, at = t[0];
        const d = [0, 1, 2, 3].find((k) => t[1].x === at.x + DX[k] && t[1].y === at.y + DY[k]);
        const key = `${at.x},${at.y},${d}`;
        if (sim.stopped) { out.press.push(d); return out; }
        if (d !== p.dir && key !== last && (!ahead || p.t > 0.35 || d === opposite(p.dir))) {
            last = key;
            if (Math.random() < 0.35 + skill * 0.65) out.press.push(d);
        }
        out.boost = boost && sim.stars > 0 && sim.nitro > 0.3;
        out.item = sim.stars > 0 && sim.bombs > 0 && sim.cops.some((c) => Math.hypot(c.x - p.x, c.y - p.y) < 90 && (c.x - p.x) * DX[p.dir] + (c.y - p.y) * DY[p.dir] < 0) && sim.time % 1 < 0.02;
        return out;
    };
}

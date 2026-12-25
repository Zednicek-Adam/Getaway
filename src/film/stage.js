// One film being shown: a set, the people in it, a camera, and the calls a script makes to move them.
import { createRaster } from './raster.js';
import { createActor, drawActor, CAST } from './people.js';
import { SETS } from './sets.js';

export class Skipped extends Error {}
const ease = (t) => t * t * (3 - 2 * t);
// Scripts may start something and not wait for it; leaving the scene then must not count as an accident
const later = (f) => { const p = new Promise(f); p.catch(() => {}); return p; };

export function createStage(canvas) {
    const g = createRaster(), ctx = canvas.getContext('2d');
    let set = null, vars = {}, actors = [], time = 0, waits = [], moves = [], shade = 1, shadeTo = 1, shadeSpeed = 1, drift = null, lastDraw = 1e9, cost = 0;
    const st = {
        g, skipped: false, vars: () => vars, bars: 0,
        resize(w, h) { canvas.width = w; canvas.height = h; g.resize(w, h); lastDraw = 1e9; },
        reset() { set = null; vars = {}; actors = []; waits = []; moves = []; shade = shadeTo = 1; drift = null; st.skipped = false; },
        // Everything a script waits for ends at once when somebody has had enough
        skip() { st.skipped = true; const all = waits; waits = []; for (const w of all) w.no(new Skipped()); },
        wait: (s, w = {}) => later((yes, no) => { if (st.skipped) no(new Skipped()); else waits.push(Object.assign(w, { at: time + s, yes, no })); }),
        hold: (p) => later((yes, no) => { if (st.skipped) { no(new Skipped()); return; } const w = { at: Infinity, yes, no }; waits.push(w); p.then((v) => { waits = waits.filter((q) => q !== w); if (st.skipped) no(new Skipped()); else yes(v); }); }),
        get time() { return time; },
        set(name, v = {}) { set = SETS[name]; vars = { ...v }; actors = []; drift = null; moves = []; },
        with(v) { Object.assign(vars, v); },
        // A number of the set that changes over time
        glide: (key, to, s, how = ease) => { const mine = vars, from = vars[key] ?? 0, t0 = time; moves.push({ step: () => { const q = Math.min(1, (time - t0) / s); mine[key] = from + (to - from) * how(q); return q >= 1; } }); return st.wait(s); },
        actor(who, o) { const a = createActor(who, o); actors.push(a); return a; },
        remove(a) { actors = actors.filter((q) => q !== a); },
        walk: (a, x, { speed = 34, slow, back } = {}) => st.hold(new Promise((done) => { if (Math.abs(a.x - x) < 0.5) { done(); return; } a.going = { x, speed: slow ? 21 : speed, slow, back, done }; })),
        // Look here. Without a time it is a cut
        cam(x, y, k = 1, s = 0) {
            const from = { ...g.cam };
            if (!s) { Object.assign(g.cam, { x, y, k }); drift = null; return Promise.resolve(); }
            const t0 = time;
            drift = () => { const q = Math.min(1, (time - t0) / s), e = ease(q); g.cam.x = from.x + (x - from.x) * e; g.cam.y = from.y + (y - from.y) * e; g.cam.k = from.k + (k - from.k) * e; if (q >= 1) drift = null; };
            return st.wait(s);
        },
        fade(to, s = 0.8) { shadeTo = to; shadeSpeed = 1 / s; return st.wait(s); },
        get dark() { return shade; }, set dark(v) { shade = shadeTo = v; },
        update(dt) {
            time += dt;
            for (const a of actors) a.update(dt);
            moves = moves.filter((m) => !m.step());
            drift?.();
            shade = shade < shadeTo ? Math.min(shadeTo, shade + dt * shadeSpeed) : Math.max(shadeTo, shade - dt * shadeSpeed);
            const due = waits.filter((w) => w.at <= time);
            if (due.length) { waits = waits.filter((w) => w.at > time); for (const w of due) w.yes(); }
        },
        draw(dt) {
            lastDraw += dt;
            // Films run slower than games, and slower still where drawing them would take up half the time there is
            if (!set || lastDraw < Math.min(0.09, Math.max(1 / 30, cost * 2)) - 0.002) return;
            lastDraw = 0;
            const began = performance.now();
            const { ambient, lights } = set.light(time, vars), aim = g.cam.x, side = Math.max(0, (set.half ?? 330) - g.w / 2 / g.cam.k);
            g.cam.x = Math.max(-side, Math.min(side, aim));       // a set is only so wide
            g.clear(0xff050404);
            set.back(g, time, vars);
            const rim = (a) => { // the strongest lamp near them draws an edge
                let best = null, top = 0.2;
                for (const l of lights) { const d = Math.hypot(l.x - a.x, l.y + 60 - a.y), k = l.k * Math.max(0, 1 - d / (l.r * 1.3)); if (k > top && !l.cone) { top = k; best = l; } }
                if (!best) return null;
                const c = best.c.map((v) => Math.min(255, Math.round(v * (70 + 110 * top)))), dx = best.x - a.x;
                return [Math.abs(dx) < 14 ? 0 : Math.sign(dx) * 1.05, -1.05, (c[0] | c[1] << 8 | c[2] << 16 | 253 << 24) >>> 0];
            };
            for (const a of [...actors].sort((p, q) => (p.z ?? 0) - (q.z ?? 0))) if (!a.over) { a.rim = a.noRim ? null : rim(a); drawActor(g, a); }
            set.front?.(g, time, vars);
            for (const a of actors) if (a.over) { a.rim = rim(a); drawActor(g, a); }
            g.light(ambient, lights);
            set.air?.(g, time, vars);
            if (shade > 0.003) g.fade(shade);
            g.show(ctx);
            g.cam.x = aim;
            cost += ((performance.now() - began) / 1000 - cost) * 0.1;
        },
        redraw() { lastDraw = 1e9; },
        cast: CAST,
    };
    return st;
}

// A pair of hands for the tests: walks where it is told to and does what the prompt says.
import { createFootSim } from '../src/core/foot/sim.js';

export function visit(room, o = {}) {
    const sim = createFootSim(room, { seed: 1, ...o });
    if (o.calm !== false) sim.calm = true;
    const p = sim.player, seen = [];
    function tick(input = {}) {
        sim.step(input);
        for (const e of sim.events.splice(0)) { seen.push(e.type); if (e.type === 'say' || e.type === 'cut') e.then?.(); }
    }
    const hands = {
        sim, seen, tick,
        wait(seconds) { for (let i = 0; i < seconds * 60; i++) tick(); return hands; },
        until(test, seconds = 120) { for (let i = 0; i < seconds * 60; i++) { if (test(sim)) return hands; tick(); } throw new Error(`waited ${seconds}s for nothing: ${test}`); },
        // to a mark, a tile [x, y] or anything that stands somewhere
        go(to, { fast = false, seconds = 40 } = {}) {
            const at = typeof to === 'string' ? sim.mark(to) : Array.isArray(to) ? { x: (to[0] + 0.5) * 16, y: (to[1] + 0.5) * 16 } : to;
            let route = null;
            for (let i = 0; i < seconds * 60; i++) {
                if (i % 30 === 0) route = sim.nav.path(p.x, p.y, at.x, at.y, false);
                if (!route) throw new Error(`no way to ${JSON.stringify(to.id ?? to)}`);
                while (route.length && Math.hypot(route[0].x - p.x, route[0].y - p.y) < 3) route.shift();
                if (!route.length) return hands;
                const d = Math.hypot(route[0].x - p.x, route[0].y - p.y);
                tick({ mx: (route[0].x - p.x) / d, my: (route[0].y - p.y) / d, fast });
            }
            throw new Error(`never got to ${JSON.stringify(to.id ?? to)}`);
        },
        // E, held for as long as it takes
        use(what, seconds = 60) {
            tick();
            if (sim.prompt?.what !== what) throw new Error(`wanted to ${what}, the prompt says ${sim.prompt?.what} (${sim.prompt?.text})`);
            tick({ act: true, acting: true });
            for (let i = 0; i < seconds * 60 && sim.use; i++) tick({ acting: true });
            for (let i = 0; i < seconds * 60 && sim.pick; i++) { const l = sim.pick.lock, pin = l.pins[l.k], on = l.slip <= 0 && Math.abs(pin.lift - pin.at) < l.size * 0.3; tick({ act: on, my: !on && pin.lift < pin.at ? -1 : 0 }); }
            tick();
            return hands;
        },
        thing: (kind) => sim.things.find((t) => t.kind === kind && !t.done),
        mask() { tick({ gun: true }); return hands; },
    };
    return hands;
}

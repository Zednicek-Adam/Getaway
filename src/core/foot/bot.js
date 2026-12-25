// Walks through a room on its own: to the next goal, does what it has to, and out again. For tests and for looking at rooms.
// It asks the same prompts a player gets, so if it finishes, the room can be finished.
// Locks it picks the way a player does: up until the cut is on the line, then E.
// brave: it also sneaks up on people from behind, backs out of their light, and shoots back once the alarm is on.
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createWalker(sim, { fast = false, knock = true, brave = false } = {}) {
    let route = null, to = null, stuck = 0, last = null, waitE = 0, shy = 0;
    const p = sim.player, { nav } = sim;
    const go = (x, y) => { if (!to || Math.hypot(to.x - x, to.y - y) > 6 || !route) { to = { x, y }; route = nav.path(p.x, p.y, x, y, false) ?? nav.path(p.x, p.y, x, y, true) ?? []; } };
    const awake = (g) => g.state !== 'down' && g.state !== 'dead' && !(g.stun > 0);

    // What somebody who pays attention would do about the people around: a point to walk to, or null
    function mind(out) {
        const l = sim.guards.filter(awake).map((g) => ({ g, d: Math.hypot(g.x - p.x, g.y - p.y) })).filter((q) => q.d < 190 && nav.clear(p.x, p.y, q.g.x, q.g.y)).sort((a, b) => a.d - b.d);
        if (sim.alarm) {
            if (!l.length || !sim.gun || sim.ammo <= 0) return null;
            out.gun = sim.cool <= 0;
            return l[0].d < 60 ? { x: p.x * 2 - l[0].g.x, y: p.y * 2 - l[0].g.y } : null;
        }
        if (shy > 0) shy -= 1 / 60;
        for (const { g, d } of l) {
            if (d > 150) continue;
            const off = turn(Math.atan2(p.y - g.y, p.x - g.x) - g.look), wide = Math.abs(off);
            if (d < 52 || wide > 1.2 && d < 110) return { x: g.x, y: g.y, quick: d < 45 && wide < 1 };
            if (wide < 0.95 && shy <= -6) shy = 4;
            if (wide < 0.95 && shy > 0) { const a = g.look + (off >= 0 ? 1 : -1) * 1.97; return { x: p.x + Math.cos(a) * 40, y: p.y + Math.sin(a) * 40, quick: g.sus > 0.3 }; }
        }
        if (shy <= 0) shy -= 1 / 60;
        return null;
    }
    // A beam in the way: wait for it to go out
    function beam() {
        const n = route?.[0] ?? p;
        return !sim.alarm && sim.beams.some((b) => b.on && (b.wide
            ? p.x > b.x0 && p.x < b.x1 && Math.abs(p.y - b.y0) < 15 && Math.sign(b.y0 - p.y) === Math.sign(n.y - p.y)
            : p.y > b.y0 && p.y < b.y1 && Math.abs(p.x - b.x0) < 15 && Math.sign(b.x0 - p.x) === Math.sign(n.x - p.x)));
    }

    return () => {
        const out = { mx: 0, my: 0, fast, act: false, acting: false, gun: false };
        if (sim.pick) {
            const l = sim.pick.lock, pin = l.pins[l.k];
            if (l.slip <= 0 && Math.abs(pin.lift - pin.at) < l.size * 0.3) out.act = true; else if (pin.lift < pin.at) out.my = -1;
            return out;
        }
        if (sim.use) { out.acting = true; return out; }
        if (p.hidden) { out.act = true; return out; }
        const w = sim.target(), q = sim.prompt;
        if (!w) return out;
        if (!sim.masked && sim.goal()?.sub === 'Q' && Math.hypot(w.x - p.x, w.y - p.y) < 20) { out.gun = true; return out; }
        waitE -= 1 / 60;
        if (q && waitE <= 0) {
            const mine = q.thing && q.thing === w.o || q.door && q.what !== 'no' || q.what === 'leave' && w.on === 'exit' || knock && q.what === 'knock' || q.what === 'heal' || brave && q.what === 'shout' || q.goal || w.on === 'thing' && q.thing?.kind === w.o.kind;
            if (mine) { waitE = 0.3; out.act = out.acting = true; return out; }
        }
        if (brave && sim.masked) {
            const m = mind(out);
            if (m) { const d = Math.hypot(m.x - p.x, m.y - p.y) || 1; out.mx = (m.x - p.x) / d; out.my = (m.y - p.y) / d; out.fast = !!m.quick; route = null; to = null; return out; }
        }
        if (beam()) return out;
        go(w.x, w.y);
        while (route.length && Math.hypot(route[0].x - p.x, route[0].y - p.y) < 4) route.shift();
        const n = route[0] ?? w, d = Math.hypot(n.x - p.x, n.y - p.y);
        if (d > 2) { out.mx = (n.x - p.x) / d; out.my = (n.y - p.y) / d; }
        const at = `${Math.round(p.x / 3)},${Math.round(p.y / 3)}`;
        stuck = at === last ? stuck + 1 : 0; last = at;
        if (stuck > 40) { route = null; to = null; stuck = 0; const a = sim.rng.next() * 6.28; nav.walk(p, Math.cos(a) * 5, Math.sin(a) * 5); }
        return out;
    };
}

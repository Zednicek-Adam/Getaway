// The people inside. A guard walks his round, gets curious, gets sure, and calls it in; from there on they shoot.
import { STEP, TILE } from '../constants.js';
import { dirOf } from './nav.js';

const SPEED = { round: 34, curious: 50, alert: 76, civ: 66 };
export const SIGHT = { range: 116, half: 0.5, alarm: 178 };
export const KINDS = {
    guard: { hp: 1, who: 'watch', radio: 1.7, every: 1.15, speed: 1 },
    heavy: { hp: 3, who: 'heavy', radio: 1.5, every: 0.95, speed: 0.86 },
    cop: { hp: 2, who: 'cop', radio: 1, every: 1.05, speed: 1.08 },
    warden: { hp: 1, who: 'warden', radio: 1.2, every: 9, speed: 1.05 },
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let ids = 1;

export function createGuards(sim, { nav, emit, noise, raise, hurt, wrong, near }) {
    const { map, rng, player: p, room } = sim;
    const mark = (k) => map.marks[k];

    // path: 'a b:2 c' = walk from a to b, stand there for two seconds, on to c, and round again
    const read = (path) => path.split(' ').filter(Boolean).map((s) => { const [k, t] = s.split(':'); if (!mark(k)) throw new Error(`${room.id}: no point '${k}'`); return { ...mark(k), wait: t === undefined ? 0 : Number(t) }; });
    function add({ kind = 'guard', path = '', at, face, x, y, who, ...rest }) {
        const stops = read(path);
        const c = x !== undefined ? { x, y } : at ? mark(at) : stops[0];
        const g = {
            id: ids++, kind, ...KINDS[kind], ...(who ? { who } : {}), x: c.x, y: c.y, a: face ?? Math.PI / 2, look: face ?? Math.PI / 2, dir: 's', phase: 0, rx: 4.5, ry: 3.5,
            stops, stop: 0, state: 'round', sus: 0, wait: stops[0]?.wait ?? 0, route: null, target: null, radio: 0, cool: 0, since: 0, home: { ...c, a: face }, ...rest,
        };
        g.max = g.hp;
        sim.guards.push(g);
        return g;
    }
    function addCiv({ at, who, path, x, y, face = Math.PI / 2, ...rest }) {
        const c = at ? mark(at) : { x, y };
        const stops = (path ?? '').split(' ').filter(Boolean).map((k) => mark(k));
        sim.civs.push({ id: ids++, who, x: c.x, y: c.y, a: face, dir: dirOf(face), phase: 0, rx: 4.5, ry: 3.5, state: 'calm', fear: 1, stops, stop: 0, wait: rng.range(1, 5), ...rest });
    }

    function inCone(o, a, range, half, q) {
        const dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy);
        return d < range && (d < 5 || Math.abs(wrap(Math.atan2(dy, dx) - a)) < half);
    }
    const range = (g) => (sim.alarm || g.state === 'alert' ? SIGHT.alarm : SIGHT.range * (g.eyes ?? 1)) * (sim.lights ? 1 : 0.55) * (sim.disguise && !sim.alarm && g.state !== 'alert' ? 0.36 : 1);
    const half = (g) => (g.state === 'alert' ? 0.95 : SIGHT.half);
    const sees = (g, q = p) => !(q === p && p.hidden) && inCone(g, g.look, range(g), half(g), q) && nav.clear(g.x, g.y, q.x, q.y);

    function send(g, x, y) {
        g.route = nav.path(g.x, g.y, x, y) ?? null;
        return !!g.route;
    }
    // One step along the route. True once there
    function follow(g, speed) {
        const n = g.route?.[0];
        if (!n) { g.phase = 0; return true; }
        const dx = n.x - g.x, dy = n.y - g.y, d = Math.hypot(dx, dy), s = speed * STEP;
        if (d <= s + 0.6) { g.x = n.x; g.y = n.y; g.route.shift(); return !g.route.length; }
        const x = g.x, y = g.y;
        nav.walk(g, dx / d * s, dy / d * s, true);
        const moved = Math.hypot(g.x - x, g.y - y);
        if (moved < s * 0.2) { g.stuck = (g.stuck ?? 0) + STEP; if (g.stuck > 0.6) { g.stuck = 0; g.x = n.x; g.y = n.y; } } else g.stuck = 0;
        g.a = Math.atan2(dy, dx);
        g.phase = 1 + ((g.phase - 1 + moved / 7 + 4) % 4);
        return false;
    }
    function turn(g, a, rate = 5) { g.look = wrap(g.look + Math.max(-rate * STEP, Math.min(rate * STEP, wrap(a - g.look)))); }

    function hear(g, x, y, why) {
        if (g.state === 'curious' && g.why === 'shot') return;
        g.state = 'curious'; g.why = why; g.since = 0; g.linger = why === 'drill' ? 1.2 : 2.6;
        g.target = { x, y };
        g.pause = why === 'step' ? 0.55 : 0.3;
        g.route = null;
        emit('huh', { x: g.x, y: g.y, g });
    }
    function alert(g, quiet = false) {
        if (g.state === 'alert') return;
        g.state = 'alert'; g.sus = 1; g.route = null; g.replan = 0; g.radio = sim.alarm ? 0 : g.radio0 ?? KINDS[g.kind].radio; g.cool = 0.75; g.last = { x: p.x, y: p.y }; g.lost = 0;
        if (!quiet) { sim.stats.seen++; emit('spot', { x: g.x, y: g.y, g }); }
    }
    // What falls out of their pockets
    function leaves(g) {
        const put = (o, dx) => { const q = { x: g.x, y: g.y, rx: 4, ry: 3 }; nav.walk(q, dx, 4, true); sim.things.push({ touch: true, id: `d${g.id}${dx}`, x: q.x, y: q.y, ...o }); };
        if (g.drops) { put({ kind: g.drops, key: g.drops === 'bluecard' ? 'blue' : g.drops === 'keycard' ? 'red' : undefined, item: g.item }, 8); g.drops = null; }
        if (sim.gun && g.kind !== 'warden' && !g.emptied) { g.emptied = true; put({ kind: 'ammo', ammo: g.kind === 'guard' ? 3 : 4 }, -8); }
    }
    function knock(g) {
        if (g.hp > 1 && g.kind !== 'guard') { g.hp -= 1; g.stun = 0.9; g.cool = 1.2; emit('punch', { x: g.x, y: g.y }); const a = Math.atan2(g.y - p.y, g.x - p.x); nav.walk(g, Math.cos(a) * 9, Math.sin(a) * 9, true); return; }
        g.state = 'down'; g.sleep = (sim.perks.sleep ?? 1) * 45; g.phase = 0; g.sus = 0; g.radio = 0; g.route = null; g.found = false; g.fall = 0;
        sim.stats.knocks++;
        emit('knock', { x: g.x, y: g.y, g });
        leaves(g);
        noise(g.x, g.y, 34, 'thud');
    }
    function wound(g, b) {
        g.hp -= 1;
        emit('blood', { x: b.x, y: b.y, a: Math.atan2(b.vy, b.vx) });
        if (g.hp > 0) { alert(g, !!sim.alarm); return; }
        leaves(g);
        g.state = 'dead'; g.fall = 0; g.radio = 0; g.route = null; g.found = false; g.phase = 0;
        if (g.kind !== 'cop') sim.stats.kills++;
        emit('kill', { x: g.x, y: g.y, g });
    }
    // When the lights go out the nearest guard goes to see about it
    function fix(at) {
        const g = sim.guards.filter((q) => q.state === 'round').sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
        if (g) { hear(g, at.x, at.y + TILE, 'dark'); g.linger = 1.5; g.fixes = true; }
    }

    function shootAt(g, d) {
        const a = Math.atan2(p.y - g.y, p.x - g.x) + (rng.next() - 0.5) * (d > 90 ? 0.26 : 0.16);
        g.cool = g.every * (0.85 + rng.next() * 0.4);
        g.flash = 0.12;
        sim.bullets.push({ x: g.x + Math.cos(a) * 9, y: g.y - 4 + Math.sin(a) * 9, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, mine: false, t: 0 });
        emit('shot', { x: g.x, y: g.y, a, mine: false });
    }

    function stepAlert(g) {
        const see = sees(g), d = Math.hypot(p.x - g.x, p.y - g.y);
        if (see) { g.last = { x: p.x, y: p.y }; g.lost = 0; } else g.lost += STEP;
        turn(g, Math.atan2(g.last.y - g.y, g.last.x - g.x), 9);
        if (g.radio > 0) {
            g.radio -= STEP;
            if (g.radio <= 0) raise('guard', g);
        }
        g.cool -= STEP;
        g.flash = Math.max(0, (g.flash ?? 0) - STEP);
        if (g.kind === 'warden') { // no guns in the yard: they run you down
            if (d < 13 && !p.hidden) { hurt(g.x, g.y, 'grab'); return; }
        } else if (see && d < 165) {
            if (g.cool <= 0) shootAt(g, d);
            // Keep a little distance, step aside between shots
            if (d < 82) { g.phase = 0; const side = g.id % 2 ? 1 : -1, a = Math.atan2(p.y - g.y, p.x - g.x) + side * Math.PI / 2; if (d > 40 && g.cool > 0.4) { nav.walk(g, Math.cos(a) * 26 * STEP, Math.sin(a) * 26 * STEP, true); g.phase = 1 + (sim.time * 5 % 4); } return; }
        }
        g.replan -= STEP;
        if (g.replan <= 0 || !g.route) { g.replan = 0.35; if (!sim.alarm || g.lost < 7) send(g, g.last.x, g.last.y); }
        const there = follow(g, SPEED.alert * g.speed);
        if (there && !see) {
            // Lost you: look about, then try somewhere near
            g.look = wrap(g.look + STEP * 2.4);
            if (g.lost > 2.2) {
                g.last = { x: p.x + rng.range(-90, 90), y: p.y + rng.range(-90, 90) };
                if (nav.stops(nav.tileOf(g.last.x, g.last.y), true)) g.last = { x: g.x, y: g.y };
                g.lost = 1;
                if (!sim.alarm) { g.state = 'round'; g.sus = 0.4; g.route = null; }
            }
        }
    }

    function body(g) {
        // Somebody on the floor who should not be
        for (const b of sim.guards) {
            if (b === g || b.found || b.carried || (b.state !== 'down' && b.state !== 'dead')) continue;
            if (!sees(g, b)) continue;
            b.found = true;
            g.state = 'curious'; g.why = 'body'; g.since = 0; g.linger = 1.6; g.pause = 0.6; g.target = { x: b.x, y: b.y }; g.route = null; g.wakes = b;
            emit('body', { x: g.x, y: g.y, g });
            return;
        }
    }

    function stepCalm(g) {
        const see = wrong() && sees(g), d = Math.hypot(p.x - g.x, p.y - g.y);
        if (see) {
            const was = g.sus;
            g.sus += STEP * (d < 34 ? 5 : 0.85 + 2.3 * (1 - d / range(g))) * (sim.disguise ? 0.7 : 1);
            if (was < 0.02) emit('notice', { x: g.x, y: g.y, g });
            if (g.sus >= 1) { alert(g); return; }
            if (g.sus > 0.3) { turn(g, Math.atan2(p.y - g.y, p.x - g.x), 6); g.phase = 0; g.seenAt = { x: p.x, y: p.y }; return; }
        } else {
            if (g.sus > 0.45 && g.seenAt && g.state === 'round') { hear(g, g.seenAt.x, g.seenAt.y, 'glimpse'); g.seenAt = null; }
            g.sus = Math.max(0, g.sus - STEP * 0.38);
        }
        body(g);
        if (g.state === 'curious') {
            g.since += STEP;
            if (g.pause > 0) { g.pause -= STEP; turn(g, Math.atan2(g.target.y - g.y, g.target.x - g.x), 5); g.phase = 0; if (g.pause <= 0) send(g, g.target.x, g.target.y); return; }
            if (g.route?.length) { follow(g, SPEED.curious * g.speed); turn(g, g.a, 7); return; }
            g.phase = 0;
            g.linger -= STEP;
            g.look = wrap(g.look + Math.sin(g.since * 2.1) * STEP * 1.7);
            if (g.linger > 0) return;
            if (g.wakes) {
                const b = g.wakes;
                g.wakes = null;
                if (b.state === 'down' && !b.carried) wake(b);
                alert(g);
                return;
            }
            if (g.fixes) { g.fixes = false; if (!sim.lights) { sim.lights = true; emit('lit', {}); } }
            g.state = 'round'; g.route = null;
            return;
        }
        // The round
        const stop = g.stops[g.stop];
        if (!stop) { // stands at a post
            if (Math.hypot(g.x - g.home.x, g.y - g.home.y) > 5) { if (!g.route) send(g, g.home.x, g.home.y); follow(g, SPEED.round * g.speed); turn(g, g.a); return; }
            g.phase = 0;
            turn(g, (g.home.a ?? Math.PI / 2) + Math.sin(sim.time * 0.6 + g.id) * (g.sweep ?? 0.5), 2);
            return;
        }
        if (g.wait > 0) { g.wait -= STEP; g.phase = 0; turn(g, g.a + Math.sin(sim.time * 1.3 + g.id) * 0.85, 2.2); return; }
        if (!g.route) { if (!send(g, stop.x, stop.y)) { g.stop = (g.stop + 1) % g.stops.length; return; } }
        turn(g, g.a, 5);
        if (follow(g, SPEED.round * g.speed)) { g.route = null; g.wait = stop.wait; g.stop = (g.stop + 1) % g.stops.length; }
    }
    function wake(g) {
        g.state = 'round'; g.sus = 0; g.route = null; g.hp = g.max;
        emit('wake', { x: g.x, y: g.y, g });
        alert(g);
    }

    let next = 0;
    function reinforce() {
        next -= STEP;
        const cops = sim.guards.filter((g) => g.kind === 'cop' && g.state !== 'dead' && g.state !== 'down').length;
        if (next > 0 || cops >= (room.cops ?? 3)) return;
        next = 3.4;
        const door = mark(room.copsAt ?? '') ?? map.exit[0];
        const g = add({ kind: 'cop', x: door.x + rng.range(-10, 10), y: door.y });
        alert(g, true);
        emit('cop', { x: g.x, y: g.y });
    }

    // ---- people who only work here
    function scare(c) { if (c.state === 'calm' && !room.innocent) { c.state = 'down'; c.fear = 1; c.phase = 0; emit('scream', { x: c.x, y: c.y }); } }
    function panic() {
        for (const c of sim.civs) scare(c);
        for (const g of sim.guards) if (g.state !== 'down' && g.state !== 'dead' && near(g, p, 260) && nav.clear(g.x, g.y, p.x, p.y)) alert(g);
        if (room.silent && !sim.alarm && sim.police === null) { sim.police = room.silent; }
    }
    function shout() {
        emit('shout', { x: p.x, y: p.y });
        for (const c of sim.civs) if (near(c, p, 110) && c.state !== 'gone') { c.state = 'down'; c.fear = 1; c.route = null; }
    }
    function stepCiv(c) {
        if (c.state === 'down') {
            if (!c.boss) c.fear -= STEP / (24 + c.id % 5 * 4);
            c.phase = 0;
            if (near(c, p, 60) && nav.clear(c.x, c.y, p.x, p.y)) c.fear = Math.min(1, c.fear + STEP * 0.12);
            if (c.fear <= 0 && !sim.alarm) { const to = mark(room.phone ?? ''); c.state = 'run'; c.route = to ? nav.path(c.x, c.y, to.x, to.y) : null; emit('runs', { x: c.x, y: c.y, c }); }
        } else if (c.state === 'run') {
            if (c.route?.length) { follow(c, SPEED.civ); c.dir = dirOf(c.a); } else { c.state = 'down'; c.fear = 1; raise('phone', c); }
        } else if (c.stops.length) {
            if (c.wait > 0) { c.wait -= STEP; c.phase = 0; if (c.wait <= 0) { c.stop = (c.stop + 1) % c.stops.length; const s = c.stops[c.stop]; c.route = nav.path(c.x, c.y, s.x, s.y); } } else if (follow(c, c.pace ?? 30)) c.wait = rng.range(3, 8);
            c.dir = dirOf(c.a);
        }
    }

    return {
        add, addCiv, path(g, s) { g.stops = read(s); g.stop = 0; g.route = null; g.wait = 0; }, knock, wound, hear, alert, fix, inCone, sees, range, half, scare, panic, shout, reinforce, wake, send, follow, turn,
        step() {
            for (const g of [...sim.guards]) {
                if (g.state === 'dead' || g.state === 'down') {
                    g.fall = Math.min(1, (g.fall ?? 0) + STEP * 5);
                    if (g.state === 'down' && !g.carried) { g.sleep -= STEP; if (g.sleep <= 0) wake(g); }
                    continue;
                }
                if (g.stun > 0) { g.stun -= STEP; g.phase = 0; g.dir = dirOf(g.look); if (g.stun <= 0) alert(g); continue; }
                if (g.mind) { g.mind(g, STEP); g.dir = dirOf(g.look); continue; }
                if (g.state === 'alert') stepAlert(g); else stepCalm(g);
                g.dir = dirOf(g.state === 'alert' || g.sus > 0.3 ? g.look : g.phase ? g.a : g.look);
            }
            for (const c of sim.civs) stepCiv(c);
        },
    };
}

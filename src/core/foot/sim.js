// Inside: you on foot, the people who are paid to stop you, doors, cameras, and what you came for.
// 60 ticks a second, no pictures. Everything the player can do is walk, run, E and Q.
import { STEP, TILE } from '../constants.js';
import { makeRng } from '../rng.js';
import { readRoom } from './map.js';
import { createNav, dirOf } from './nav.js';
import { createGuards } from './guards.js';
import { createLock, stepLock } from './lock.js';

export const FOOT = {
    walk: 60, run: 106, bag: 0.76, body: 0.5,       // px a second, and what carrying does to it
    noise: 58,                                      // how far running is heard
    reach: 21,
    sleep: 45,                                      // seconds a knocked-out guard is out
    hearts: 4, safe: 1.6,
    shot: { mine: 460, theirs: 215, every: 0.27, noise: 420, hush: 74 },
    drill: 20, police: 32, slip: 62,                // how far a pin that falls back is heard
};
export const CAMERA = { range: 122, half: 0.42 };
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;

export function createFootSim(room, { seed = 1, perks = {}, gun = false, ammo = 6, hearts, bag = {}, look, memory = {} } = {}) {
    const map = readRoom(room);
    const nav = createNav(map, map.doors);
    const rng = makeRng(seed);
    const maxHearts = hearts ?? FOOT.hearts + (perks.hearts || 0);

    const sim = {
        room, map, nav, rng, time: 0, events: [], perks,
        player: { x: map.start.x, y: map.start.y, vx: 0, vy: 0, a: room.face ?? -Math.PI / 2, dir: 'n', phase: 0, step: 0, moving: false, running: false, rx: 4.5, ry: 3.5, swing: 0, hidden: null, look: look ?? room.look ?? 'dan_mask' },
        hearts: maxHearts, maxHearts, safe: 0,
        gun, ammo: gun ? ammo + (perks.ammo || 0) : 0, cool: 0,
        guards: [], civs: [], bullets: [], things: map.things.map((t) => ({ ...t })), doors: map.doors, cameras: map.cameras, beams: map.beams,
        carry: [], hands: 1 + (perks.bags || 0), keys: new Set(), has: new Set(), bags: 0, loot: 0, cash: 0,
        alarm: null, police: null, lights: true, lightsAt: 0, camerasOff: false, disguise: false, masked: !room.casing,
        beacons: [], objective: null, sub: null, meter: null, shade: null, glow: 1,     // what a room may say about itself
        use: null, pick: null, prompt: null, done: null, caught: false, stats: { kills: 0, knocks: 0, seen: 0 }, drills: [],
        memory,         // kept from one try to the next, for rooms that want to remember
        ...bag,
    };
    const p = sim.player;
    const emit = (type, data = {}) => sim.events.push({ type, ...data });
    const thing = (id) => sim.things.find((t) => t.id === id);

    // ---------------------------------------------------------------- what others notice
    // Something that can be heard from r px away; walls halve that
    function noise(x, y, r, why) {
        for (const g of sim.guards) {
            if (g.state === 'down' || g.state === 'dead' || g.state === 'alert') continue;
            const d = Math.hypot(g.x - x, g.y - y);
            if (d < r * (nav.clear(x, y, g.x, g.y, nav.wall) ? 1 : 0.55)) crew.hear(g, x, y, why);
        }
        if (why !== 'step') for (const c of sim.civs) if (c.state === 'calm' && near(c, { x, y }, r)) crew.scare(c);
    }
    function raise(why, at) {
        if (sim.alarm) return;
        sim.alarm = { why, t: 0 };
        sim.police ??= (room.police ?? FOOT.police) * (perks.police ?? 1);
        sim.masked = true;
        emit('alarm', { why, x: at?.x, y: at?.y });
        for (const g of sim.guards) if (g.state !== 'down' && g.state !== 'dead' && (!room.earshot || near(g, p, room.earshot))) crew.alert(g, true);
    }
    // Is what you are doing right now something you can be arrested for?
    const wrong = () => room.wrong ? room.wrong(sim) : sim.masked && !sim.disguise || !!sim.alarm || p.busyWrong || sim.carry.length > 0 && !room.innocent || inZone('staff') && !sim.disguise;
    function inZone(name, o = p) {
        for (const z of room.zones?.[name] ?? []) if (o.x >= z[0] * TILE && o.y >= z[1] * TILE && o.x < (z[0] + z[2]) * TILE && o.y < (z[1] + z[3]) * TILE) return true;
        return false;
    }

    function hurt(x, y, why = 'shot') {
        if (sim.safe > 0 || sim.caught || sim.done || sim.calm) return;
        if (why === 'grab' && room.grabbed) { room.grabbed(sim, emit); return; }
        sim.hearts -= 1;
        sim.safe = FOOT.safe;
        sim.use = sim.pick = null;
        emit('hurt', { x: p.x, y: p.y, why });
        if (sim.hearts <= 0) { sim.caught = true; emit('caught', { why }); }
        void x; void y;
    }

    const crew = createGuards(sim, { nav, emit, noise, raise, hurt, wrong, inZone, near });
    for (const g of room.guards ?? []) crew.add(g);
    for (const c of room.civs ?? []) crew.addCiv(c);

    // ---------------------------------------------------------------- your hands
    const carrying = (kind) => sim.carry.find((c) => c.kind === kind);
    function drop() {
        const c = sim.carry.pop();
        if (!c) return;
        if (c.kind === 'body') { c.guard.carried = false; c.guard.x = p.x; c.guard.y = p.y + 2; emit('drop', { body: true }); return; }
        sim.things.push({ ...c, id: `${c.kind}_${sim.time.toFixed(2)}`, use: 'bag', x: p.x, y: p.y, tx: Math.floor(p.x / TILE), ty: Math.floor(p.y / TILE) });
        emit('drop', { x: p.x, y: p.y });
    }
    const TEXT = {
        safe: 'Crack the safe', bag: 'Take the bag', console: 'Switch off the cameras', fuse: 'Cut the lights', hide: 'Hide', heal: 'Patch up', till: 'Empty the till', deposit: 'Empty the box',
        search: 'Search', wear: 'Put it on', dig: 'Dig', take: 'Take', talk: 'Talk', sleep: 'Sleep',
    };
    // The nearest thing E would do something to
    function reach() {
        if (p.hidden) return { what: 'out', text: 'Come out', x: p.hidden.x, y: p.hidden.y, hold: 0 };
        let best = null, score = 1e9;
        const face = (o) => { const a = Math.atan2(o.y - p.y, o.x - p.x), d = Math.abs(Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a))); return d * 4; };
        const offer = (o, r, cand, bias = 0) => {
            const d = Math.hypot(o.x - p.x, o.y - p.y);
            if (d > r) return;
            const s = d + face(o) + bias;
            if (s < score) { score = s; best = { x: o.x, y: o.y, hold: 0, ...cand }; }
        };
        for (const g of sim.guards) {
            if (g.state === 'dead' || g.carried) continue;
            if (g.state === 'down') { if (!sim.carry.length && !room.noDrag) offer(g, 16, { what: 'drag', text: 'Drag', guard: g }, 24); continue; }
            offer(g, FOOT.reach + 3, { what: 'knock', text: 'Knock out', guard: g }, -30);
        }
        if (carrying('body')) for (const t of sim.things) if (t.use === 'hide') offer(t, 24, { what: 'stuff', text: 'Hide the body', thing: t }, -20);
        for (const t of sim.things) {
            if (!t.use || t.done || t.need && !t.need(sim) || room.allow && !room.allow(sim, t)) continue;
            if (t.use === 'hide' && (sim.carry.length || sim.alarm)) continue;
            if (t.use === 'bag' && sim.carry.length >= sim.hands) continue;
            if (t.use === 'heal' && sim.hearts >= sim.maxHearts) continue;
            if (t.use === 'fuse' && !sim.lights) continue;
            offer(t, t.r ?? (t.solid ? 25 : FOOT.reach), { what: t.use, text: t.text ?? TEXT[t.use] ?? 'Use', hold: (t.hold ?? 0) * (t.use === 'deposit' ? perks.crack ?? 1 : 1), pick: t.use === 'safe' && 'safe', from: t.from, thing: t }, t.bias ?? 0);
        }
        for (const d of sim.doors) {
            if (d.kind === 'door' || d.unlocked) continue;
            if (d.kind === 'vault') {
                if (d.open > 0 || d.opening) continue;
                if (d.drill) { if (d.drill.jam) offer(d, 28, { what: 'fix', text: 'Fix the drill', hold: 1, door: d }); continue; }
                if (d.key !== 'vault' && sim.keys.has(d.key)) offer(d, 28, { what: 'vault', text: 'Open the vault', hold: 1, door: d });
                else if (room.drill !== false) offer(d, 28, { what: 'drill', text: 'Set the drill', hold: 1, door: d });
                else offer(d, 28, { what: 'no', text: 'Locked', door: d, hold: 0 });
                continue;
            }
            if (sim.keys.has(d.key)) offer(d, 24, { what: 'unlock', text: 'Unlock', hold: 0.15, door: d });
            else if (!d.noPick && !room.noPick) offer(d, 24, { what: 'unlock', text: 'Pick the lock', pick: 'door', door: d });
            else offer(d, 24, { what: 'no', text: 'Locked', door: d });
        }
        if (sim.masked && sim.civs.some((c) => c.state === 'down' && c.fear < 0.55 && near(c, p, 90))) offer(p, 9, { what: 'shout', text: 'Stay down!', x: p.x, y: p.y - 10 }, 12);
        if (map.exit.some((e) => Math.abs(e.x - p.x) < 10 && Math.abs(e.y - p.y) < 10) && ready()) offer(p, 9, { what: 'leave', text: room.leave ?? 'Drive off', x: p.x, y: p.y - 8 }, -4);
        const extra = room.offers?.(sim, offer);
        void extra;
        if (!best && sim.carry.length) best = { what: 'drop', text: 'Drop it', x: p.x, y: p.y - 6, hold: 0, quiet: true };
        return best;
    }
    const ready = () => !goal() || !!goal().leave;

    // ---------------------------------------------------------------- what comes next
    function goal() { return (room.goals ?? []).find((g) => !g.until(sim)) ?? null; }

    const nearest = (l) => l.reduce((b, o) => { const d = Math.hypot(o.x - p.x, o.y - p.y); return d < b.d ? { o, d } : b; }, { o: null, d: 1e9 }).o;
    // What stands behind a vault door that is still shut
    let shutIn = new Set(), shutAt = -1;
    function within(t) {
        const n = sim.doors.filter((d) => d.kind === 'vault' && d.open > 0.9).length;
        if (n !== shutAt) { shutAt = n; shutIn = new Set(sim.doors.some((d) => d.kind === 'vault') ? sim.things.filter((q) => q.use && !nav.path(map.start.x, map.start.y, q.x, q.y, true)) : []); }
        return shutIn.has(t);
    }
    // Where to go for it: {on: 'exit' | 'thing' | 'door' | 'who' | 'spot', o, x, y}
    function target() {
        const g = goal(), to = (on, o) => (o ? { on, o, x: o.x, y: o.y } : null);
        const loaded = sim.carry.some((c) => c.kind !== 'body');
        if (loaded && (sim.carry.length >= sim.hands || !sim.things.some((t) => t.use === 'bag')) || !g || g.exit) return to('exit', nearest(map.exit));
        if (g.go) { const o = g.go(sim); if (o) return o.on ? o : to(o.a !== undefined && o.phase !== undefined ? 'who' : o.kind && o.id ? 'thing' : 'spot', o); }
        if (g.thing) { const names = [].concat(g.thing), r = to('thing', nearest(sim.things.filter((t) => names.includes(t.kind) && !t.done && !within(t) && (!t.need || t.need(sim))))); if (r) return r; }
        if (g.drops) { const r = to('who', sim.guards.find((q) => q.drops === g.drops)); if (r) return r; }
        if (g.door) { const r = to('door', nearest(sim.doors.filter((d) => d.kind === g.door && d.open < 0.5))); if (r) return r; }
        return g.at ? to('spot', map.marks[g.at]) : null;
    }

    function perform(u) {
        const t = u.thing;
        switch (u.what) {
            case 'knock': crew.knock(u.guard); p.swing = 0.22; break;
            case 'drag': sim.carry.push({ kind: 'body', guard: u.guard }); u.guard.carried = true; emit('take', { body: true }); break;
            case 'stuff': { const b = carrying('body'); sim.carry.splice(sim.carry.indexOf(b), 1); b.guard.gone = true; sim.guards.splice(sim.guards.indexOf(b.guard), 1); emit('stuff', { x: t.x, y: t.y }); break; }
            case 'safe': t.done = true; if (t.item) give(t); else { sim.cash += t.cash ?? 250; emit('cash', { x: t.x, y: t.y, n: t.cash ?? 250 }); if (t.bag) sim.things.push({ kind: 'bag', use: 'bag', value: t.bag, id: `${t.id}_b`, x: t.x, y: t.y + 14, tx: t.tx, ty: t.ty + 1 }); } emit('safe', { x: t.x, y: t.y }); break;
            case 'till': case 'deposit': t.done = true; if (t.item) give(t); else { sim.cash += t.value; emit('cash', { x: t.x, y: t.y, n: t.value }); } break;
            case 'bag': sim.things.splice(sim.things.indexOf(t), 1); sim.carry.push({ kind: t.kind, value: t.value, ch: t.ch }); emit('take', { x: t.x, y: t.y, kind: t.kind }); break;
            case 'console': t.done = true; sim.camerasOff = true; emit('cameras', { x: t.x, y: t.y }); break;
            case 'fuse': sim.lights = false; sim.lightsAt = sim.time + (room.dark ?? 38); emit('dark', { x: t.x, y: t.y }); crew.fix(t); break;
            case 'hide': p.hidden = t; p.x = t.x; p.y = t.y + 13; emit('hide', { x: t.x, y: t.y }); break;
            case 'out': p.hidden = null; emit('hide', { x: p.x, y: p.y }); break;
            case 'heal': t.done = true; sim.things.splice(sim.things.indexOf(t), 1); sim.hearts = Math.min(sim.maxHearts, sim.hearts + 1); emit('heal', {}); break;
            case 'unlock': u.door.unlocked = true; emit('unlock', { x: u.door.x, y: u.door.y }); break;
            case 'vault': u.door.opening = true; emit('vault', { x: u.door.x, y: u.door.y }); break;
            case 'drill': u.door.drill = { t: 0, jam: false, jams: rng.int(0, 1) + (perks.drill ? 0 : 1), next: 0 }; emit('drill', { x: u.door.x, y: u.door.y }); break;
            case 'fix': u.door.drill.jam = false; emit('drill', { x: u.door.x, y: u.door.y }); break;
            case 'shout': crew.shout(); break;
            case 'drop': drop(); break;
            case 'leave': sim.done = { clean: !sim.alarm, cash: sim.cash, loot: sim.loot, bags: sim.bags, kills: sim.stats.kills, unseen: !sim.stats.seen }; emit('leave', {}); break;
            case 'no': emit('no', { x: u.x, y: u.y }); break;
            case 'search': t.done = true; if (t.item) give(t); else if (t.value) { sim.cash += t.value; emit('cash', { x: t.x, y: t.y, n: t.value }); } else emit('nothing', { x: t.x, y: t.y }); break;
            case 'take': t.done = true; give(t); if (!t.stays) sim.things.splice(sim.things.indexOf(t), 1); break;
            case 'wear': t.done = true; sim.disguise = true; p.look = t.look ?? 'dan_guard'; emit('wear', { x: t.x, y: t.y }); if (!t.stays) sim.things.splice(sim.things.indexOf(t), 1); break;
            default: room.perform?.(sim, u, emit);
        }
        if (t?.then) t.then(sim, emit);
    }
    function give(t) {
        if (t.item) sim.has.add(t.item);
        if (t.key) sim.keys.add(t.key);
        if (t.cash) sim.cash += t.cash;
        emit('got', { item: t.item ?? t.kind, name: t.name, x: t.x, y: t.y });
    }

    function hands(input) {
        // A long job goes on for as long as E is held and nothing pulls you away
        if (sim.use) {
            const u = sim.use, o = u.thing ?? u.door ?? u;
            const gone = !input.acting || p.swing > 0 || Math.hypot(o.x - p.x, o.y - p.y) > 34 || (Math.hypot(input.mx, input.my) > 0.3 && sim.time - u.since > 0.12);
            if (gone) { sim.use = null; emit('usestop', {}); } else {
                u.t += STEP;
                p.a = Math.atan2(o.y - p.y, o.x - p.x);
                if (u.t >= u.hold) { sim.use = null; emit('useend', {}); perform(u); }
            }
        }
        if (sim.pick) picking(input);
        p.busyWrong = !!sim.pick || !!sim.use && !['heal', 'talk', 'sleep'].includes(sim.use.what);
        if (sim.pick) { sim.prompt = null; return; }
        const best = sim.use ?? reach();
        sim.prompt = best;
        if (!input.act || sim.use || !best || p.swing > 0) return;
        if (best.pick) startPick(best); else if (best.hold > 0) { sim.use = { ...best, t: (best.from ?? 0) * best.hold, since: sim.time }; emit('use', { what: best.what, x: best.x, y: best.y }); } else perform(best);
    }

    // A lock that has to be picked: the world goes on while you are at it
    function startPick(u) {
        const o = u.door ?? u.thing;
        o.lock ??= createLock(rng, u.pick, { pins: o.pins ?? (u.pick === 'door' ? 3 : 4) + (room.hardLocks ? 1 : 0), ease: (1 - (perks.pick ?? 1)) * 0.7 });
        o.lock.pins[o.lock.k].lift = o.lock.slip = 0;
        sim.pick = { ...u, lock: o.lock, free: false };
        emit('pick', { x: o.x, y: o.y });
    }
    function picking(input) {
        const u = sim.pick, o = u.door ?? u.thing, side = input.my > 0.5 ? 1 : Math.abs(input.mx) > -input.my * 1.3 ? Math.abs(input.mx) : 0;
        // Whatever you were holding when you started does not count until you let go of it
        if (side < 0.4) u.free = true;
        if (p.swing > 0 || u.free && side > 0.6 || Math.hypot(o.x - p.x, o.y - p.y) > 34 || u.door?.unlocked) { sim.pick = null; emit('pickstop', {}); return; }
        p.a = Math.atan2(o.y - p.y, o.x - p.x);
        const what = stepLock(u.lock, Math.max(0, -input.my), !!input.act);
        input.act = false;
        if (!what) return;
        emit(`pin_${what}`, { x: o.x, y: o.y, n: u.lock.k });
        if (what === 'slip') noise(o.x, o.y, FOOT.slip * (perks.soft ?? 1), 'pick');
        if (what === 'open') { sim.pick = null; perform(u); }
    }

    function shoot() {
        if (sim.cool > 0 || p.hidden || sim.pick) return;
        if (!sim.masked) { sim.masked = true; sim.cool = 0.4; emit('mask', {}); crew.panic(); return; }
        if (!sim.gun) return;
        if (sim.ammo <= 0) { emit('empty', {}); sim.cool = 0.25; return; }
        // Aim at whoever is most in front of you and in the open
        let best = null, score = 1e9;
        for (const g of sim.guards) {
            if (g.state === 'down' || g.state === 'dead') continue;
            const d = Math.hypot(g.x - p.x, g.y - p.y), a = Math.atan2(g.y - p.y, g.x - p.x), off = Math.abs(Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a)));
            if (d > 210 || !nav.clear(p.x, p.y, g.x, g.y)) continue;
            const s = d + off * 34 - (g.state === 'alert' ? 40 : 0);
            if (s < score) { score = s; best = a; }
        }
        if (best !== null) p.a = best;
        p.dir = dirOf(p.a);
        sim.ammo--;
        sim.cool = FOOT.shot.every;
        p.shot = 0.14;
        const hush = !!perks.hush;
        sim.bullets.push({ x: p.x + Math.cos(p.a) * 8, y: p.y + Math.sin(p.a) * 8, vx: Math.cos(p.a) * FOOT.shot.mine, vy: Math.sin(p.a) * FOOT.shot.mine, mine: true, t: 0 });
        emit('shot', { x: p.x, y: p.y, a: p.a, mine: true, hush });
        noise(p.x, p.y, hush ? FOOT.shot.hush : FOOT.shot.noise, 'shot');
    }

    function bullets() {
        sim.bullets = sim.bullets.filter((b) => {
            b.t += STEP;
            for (let k = 0; k < 2; k++) {
                b.x += b.vx * STEP / 2; b.y += b.vy * STEP / 2;
                if (nav.wall(nav.tileOf(b.x, b.y))) { emit('spang', { x: b.x, y: b.y }); return false; }
                if (b.mine) {
                    const g = sim.guards.find((q) => q.state !== 'dead' && q.state !== 'down' && Math.abs(q.x - b.x) < 8 && Math.abs(q.y - 4 - b.y) < 11);
                    if (g) { crew.wound(g, b); return false; }
                } else if (!p.hidden && Math.abs(p.x - b.x) < 5.5 && Math.abs(p.y - 4 - b.y) < 8 && sim.safe <= 0) { hurt(b.x, b.y); return false; }
            }
            return b.t < 2;
        });
    }

    function doors() {
        for (const d of sim.doors) {
            const usable = d.kind === 'door' || d.unlocked;
            const body = (o) => Math.abs(o.x - d.x) < 13 && Math.abs(o.y - d.y) < 14;
            let want = d.opening || d.kind === 'vault' && d.open > 0 ? 1 : usable && body(p) && !p.hidden ? 1 : 0;
            if (!want && d.kind !== 'vault') want = sim.guards.some((g) => g.state !== 'down' && g.state !== 'dead' && body(g)) || sim.civs.some(body) ? 1 : 0;
            if (!want && usable) want = sim.guards.some((g) => (g.state === 'down' || g.state === 'dead') && body(g)) ? 1 : 0;
            const was = d.open;
            d.open = Math.max(0, Math.min(1, d.open + (want ? 1 : -1) * STEP * (d.kind === 'vault' ? 0.9 : 7)));
            if (was === 0 && d.open > 0) emit('door', { x: d.x, y: d.y, kind: d.kind });
            const q = d.drill;
            if (q && !d.opening) {
                if (!q.jam) {
                    q.t += STEP / (room.drillTime ?? FOOT.drill) * (perks.drill ?? 1);
                    q.next -= STEP;
                    if (q.next <= 0) { q.next = 1.7; noise(d.x, d.y, 96, 'drill'); emit('grind', { x: d.x, y: d.y }); }
                    if (q.jams > 0 && q.t > (q.jams > 1 ? 0.3 : 0.62)) { q.jams--; q.jam = true; emit('jam', { x: d.x, y: d.y }); }
                    if (q.t >= 1) { d.opening = true; emit('vault', { x: d.x, y: d.y }); }
                }
            }
        }
    }

    function eyes() {
        // Cameras swing slowly and take a second to be sure
        const off = sim.camerasOff || !sim.lights;
        for (const c of sim.cameras) {
            c.a = c.a0 + Math.sin(sim.time * 0.75 + c.x * 0.02) * 0.62;
            c.off = off;
            if (off) { c.sus = 0; continue; }
            const see = !p.hidden && wrong() && !sim.disguise && crew.inCone(c, c.a, CAMERA.range, CAMERA.half, p) && nav.clear(c.x + Math.cos(c.a0) * 10, c.y + Math.sin(c.a0) * 10, p.x, p.y);
            c.sus = Math.max(0, Math.min(1, c.sus + (see ? STEP / 1.0 : -STEP * 0.8)));
            if (see && c.sus > 0.05 && !c.beep) { c.beep = true; emit('camera', { x: c.x, y: c.y }); }
            if (!see && c.sus === 0) c.beep = false;
            if (c.sus >= 1) raise('camera', c);
        }
        for (const b of sim.beams) {
            const pattern = room.lasers ?? { on: 1.7, off: 1.5, shift: 0.8 };
            b.on = sim.lights && !sim.camerasOff && (sim.time + b.k * pattern.shift) % (pattern.on + pattern.off) < pattern.on;
            if (!b.on || p.hidden || sim.alarm) continue;
            const hit = b.wide ? p.x > b.x0 && p.x < b.x1 && Math.abs(p.y - b.y0) < 4.5 : p.y > b.y0 - 2 && p.y < b.y1 && Math.abs(p.x - b.x0) < 5;
            if (hit) { emit('zap', { x: p.x, y: p.y }); raise('laser', p); }
        }
        if (!sim.lights && sim.time > sim.lightsAt) { sim.lights = true; emit('lit', {}); }
    }

    function touch() {
        for (let i = sim.things.length - 1; i >= 0; i--) {
            const t = sim.things[i];
            if (!t.touch || !near(t, p, 13)) continue;
            sim.things.splice(i, 1);
            if (t.key) { sim.keys.add(t.key); emit('got', { item: t.kind, x: t.x, y: t.y }); }
            if (t.item) give(t);
            if (t.ammo) { sim.ammo += t.ammo; emit('got', { item: 'ammo', x: t.x, y: t.y }); }
            if (t.value) { sim.cash += t.value; emit('cash', { x: t.x, y: t.y, n: t.value }); }
        }
        // Throw what you carry into the car
        if (sim.carry.length && map.exit.some((e) => Math.abs(e.x - p.x) < 11 && Math.abs(e.y - p.y) < 11)) {
            for (const c of sim.carry.filter((q) => q.kind !== 'body')) {
                sim.carry.splice(sim.carry.indexOf(c), 1);
                sim.bags++; sim.loot += c.value;
                emit('stash', { x: p.x, y: p.y, n: c.value, kind: c.kind });
            }
        }
    }

    Object.assign(sim, {
        emit, noise, raise, hurt, inZone, wrong, goal, target, thing, drop, give, crew, ready,
        mark: (k) => map.marks[k],
        step(input = {}) {
            const i = { mx: 0, my: 0, fast: false, act: false, acting: false, gun: false, ...input };
            sim.time += STEP;
            if (sim.caught || sim.done) return;
            sim.safe = Math.max(0, sim.safe - STEP);
            sim.cool = Math.max(0, sim.cool - STEP);
            p.swing = Math.max(0, p.swing - STEP);
            p.shot = Math.max(0, (p.shot ?? 0) - STEP);
            hands(i);
            if (i.gun) shoot();

            const l = Math.min(1, Math.hypot(i.mx, i.my));
            const go = !p.hidden && !sim.use && !sim.pick && !sim.frozen && l > 0.15;
            p.running = go && i.fast && !sim.carry.some((c) => c.kind === 'body');
            let v = go ? (p.running ? FOOT.run * (perks.legs ?? 1) : FOOT.walk) * l : 0;
            for (const c of sim.carry) v *= c.kind === 'body' ? FOOT.body : (perks.strong ? 0.9 : FOOT.bag);
            if (go) {
                const a = Math.atan2(i.my, i.mx);
                p.a = p.shot > 0 ? p.a : a;
                p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
                const x = p.x, y = p.y;
                nav.walk(p, p.vx * STEP, p.vy * STEP);
                const moved = Math.hypot(p.x - x, p.y - y);
                p.dir = dirOf(p.a);
                p.phase = moved > 0.05 ? 1 + ((p.phase - 1 + moved / 6.5 + 4) % 4) : 0;
                p.moving = moved > 0.05;
                p.step += moved;
                if (p.step > (p.running ? 22 : 17)) { p.step = 0; emit('step', { x: p.x, y: p.y, run: p.running }); if (p.running) noise(p.x, p.y, FOOT.noise * (perks.soft ?? 1), 'step'); }
            } else { p.vx = p.vy = 0; p.phase = 0; p.moving = false; p.dir = dirOf(p.a); }

            doors();
            eyes();
            crew.step();
            bullets();
            touch();
            if (sim.alarm) sim.alarm.t += STEP;
            if (sim.police !== null) {
                const was = sim.police;
                sim.police = Math.max(0, sim.police - STEP);
                if (was > 0 && sim.police === 0) { if (!sim.alarm) raise('silent'); emit('police', {}); }
                if (sim.police === 0 && !room.noPolice) crew.reinforce();
            }
            room.step?.(sim, STEP, emit);
        },
    });
    room.setup?.(sim, emit);
    return sim;
}

// The simulation: every car, the police, traffic and people, 60 times a second.
//
// README, what goes beyond docs/CONTRACTS.md
// ------------------------------------------
// createSim(world, {seed, open, assist, steering, traffic, people, patrols, heli})
//   open       list of block indices or [bx,by] pairs that start OPEN, `true` for the whole city, or 81 states
//   assist     true (default). sim.opts.assist can be switched at any time
//   steering   'direct' (default) or 'classic': up = gas, down = brake then reverse, left/right steer
//   traffic, people, patrols   multipliers for the ambient life, default 1, 0 = none
// sim.over       null | 'busted' | 'wrecked'. Set with the event, the player is frozen until setPlayer() or sim.revive()
// sim.revive()   full health, nobody pinning you, keeps the car where it is
// sim.hidden()   true when the player's lights are off in a block without power. THE RULE OF THE GAME: hidden, you are only seen
//                inside somebody's headlight cone (210 px, about 24 degrees to each side) or when they touch you (14 px).
//                Lit street or lights on: anybody within 300 px with a clear view sees you. Boost and noise give nothing away
// sim.police     also: pinned 0..1, suspicion 0..1 (somebody is about to notice you), watch (false = patrols ignore
//                you, for driving about between jobs), heli (Car with light:{x,y,r}, the pool of light on the ground), lastX, lastY
// Cars that watch have cone:{a, half, range}, suspicion 0..1 and sees (bool)
// sim.solid      this sim's own copy of world.solid with the gates applied; sim.solidAt(x,y)
// sim.setGate(id, true|false|null)   null hands the gate back to the block states
// sim.setPlayer(kind, {boost, health, lights})  also accept these; leaves out = kept (position) or full (health)
// sim.player.ai  set {type:'script', to, speed} and the sim drives the player (cinema), null hands back
// sim.spawn      also: own (any tag; 'traffic', 'patrol', 'police' are recycled by the sim), watching, blind, fixed (immovable),
//                ghost (no walls), immortal, siren, lights, vx/vy, speed (cruise speed, ends up in ai.speed), route (ends up in ai.route)
//                kind 'guard' | 'cop' | 'worker' is somebody on foot: car.person = true, car.who, dir 'n e s w', phase 0..4 like a ped
// car.tow = other car    drags it on a rope (tractor + trailer: car.towGap = 2)
// car.immortal, car.fixed, car.dazed (s without control), car.pace (multiplies top speed), car.push (multiplies acceleration)
// AI extras: every route follower has ai.pos, ai.left (px along its track), ai.lap, ai.done / ai.finished; race has ai.wait (true = on the grid,
//            set false to go), ai.laps; script has ai.done, ai.r, ai.stop, `to` may be a list; guard has ai.pause, ai.sweep, ai.speed,
//            ai.chase (false = raises the alarm but stays); chase has ai.keep (stays on you when the police calm down), ai.stay (Rook never leaves)
// sim.track(points, {loop}) -> {pts, cum, length}   a route along the streets
// sim.trackPos(track, x, y, last) -> px along it (pass the last answer), sim.trackPoint(track, s) -> {x, y, a}
// sim.addItem    also: smash (breaks when hit at speed; event 'item' has smashed:true), solid (stops cars), by:'any', minSpeed, z
// sim.addPed({x, y, who, state, to:{x,y,speed}, own, stay})   people for jobs: ped.arrived is set when `to` is reached. sim.removePed(ped)
// Ped {id, who, region, x, y, z, a, dir, phase 0..4 (0 = standing), state:'walk'|'idle'|'dive'|'cheer', torch, block}
// More events: 'alert' {by}, 'arrive' {car}, 'finish' {car} (race), 'retreat' {car} (Rook), 'dive' {ped}, 'waveEnd' {block}; 'land' has air (s) and length (px);
//              'skid' {car, wheel 0|1, x, y, a, power}; 'crash' b is null for walls; 'horn' has taunt:true from Rook
import { BLOCK, GRID, LIT, OPEN, SEALED, STEP, WORLD, blockAt } from '../constants.js';
import { makeRng } from '../rng.js';
import { S, BREAKABLE, HARD } from '../world/types.js';
import SPECS from '../../content/vehicles.json' with { type: 'json' };
import PROPS from '../../content/props.json' with { type: 'json' };
import { clamp, wrap, hyp } from './util.js';
import { createNav } from './nav.js';
import { drive, collide, damage, TUNE } from './drive.js';
import { assist, settle } from './assist.js';
import { createAI } from './ai.js';
import { createTraffic, createPeople } from './traffic.js';
import { createPolice } from './police.js';

const SOLID_W = WORLD / 8;
const ON_FOOT = { guard: 1, cop: 1, worker: 1 };
const PERSON = { name: 'Guard', length: 10, width: 10, height: 16, speed: 60, accel: 300, grip: 1.4, turn: 1.4, health: 50, mass: 0.2, role: 'person' };
const RAILS = { loco: 1, railcar: 1, metro: 1, tugboat: 1, ferry: 1 };
const FLIES = { heli: 1, drone: 1 };
const TEAMS = { hero: 'friend', reward: 'friend', civil: 'civil', large: 'civil', police: 'police', voss: 'voss', person: 'voss' };
const PULSE = { radius: 175, recharge: 12, stun: 4.5 };

export { TUNE, SPECS };

export function createSim(world, opts = {}) {
    const events = [];
    const sim = {
        world, time: 0, tick: 0, dt: STEP, events,
        opts: { assist: true, steering: 'direct', traffic: 1, people: 1, patrols: 1, ...opts },
        room: 1,        // what is left of the traffic while a race or an escort needs the road
        rng: makeRng((opts.seed ?? 1) * 7919 + 13),
        solid: world.solid.slice(),
        blocks: new Uint8Array(GRID * GRID),
        cars: [], peds: [], items: [], waves: [],
        abilities: { lights: false, pulse: false }, pulse: { ready: 1, radius: PULSE.radius, t: 0 },
        crossing: {}, thinking: 1, held: false, over: null, player: null, block: -1,
    };
    let ids = 0;
    const emit = sim.emit = (e) => {
        if (events.length > 600) events.splice(0, 300); // nobody is listening
        events.push(e);
    };

    // --- Gates ------------------------------------------------------------------
    const gateState = new Uint8Array(world.gates.length), forced = new Int8Array(world.gates.length).fill(-1);
    const gateIndex = new Map(world.gates.map((g, i) => [g.id, i]));
    sim.gates = gateState;
    sim.gateOpen = (id) => gateState[gateIndex.get(id)] === 1;
    function applyGate(i, quiet) {
        const g = world.gates[i];
        const open = forced[i] >= 0 ? forced[i] : sim.blocks[g.a] !== SEALED && sim.blocks[g.b] !== SEALED ? 1 : 0;
        if (gateState[i] === open && quiet !== 'first') return;
        gateState[i] = open;
        for (const c of g.cells) sim.solid[c] = open ? (world.solid[c] === S.GATE ? S.NONE : world.solid[c]) : S.GATE;
        if (quiet) return;
        emit({ type: 'gate', id: g.id, open: !!open, x: g.x, y: g.y });
        if (!open) for (const car of [sim.player, ...sim.cars]) if (car && !car.ghost && hyp(car.x - g.x, car.y - g.y) < g.width) sim.unstick(car);
    }
    sim.setGate = (id, open) => { const i = gateIndex.get(id); if (i === undefined) return; forced[i] = open === null ? -1 : open ? 1 : 0; applyGate(i); };
    sim.solidAt = (x, y) => nav.solidAt(x, y);

    const start = opts.open;
    if (start === true) sim.blocks.fill(OPEN);
    else if (start && start.length === GRID * GRID && typeof start[0] === 'number') sim.blocks.set(start);
    else for (const b of start || []) sim.blocks[Array.isArray(b) ? b[1] * GRID + b[0] : b] = OPEN;

    const nav = sim.nav = createNav(sim, world);
    world.gates.forEach((g, i) => applyGate(i, 'first'));

    sim.setBlock = (i, state, from) => {
        const was = sim.blocks[i];
        sim.blocks[i] = state;
        world.gates.forEach((g, k) => { if (g.a === i || g.b === i) applyGate(k); });
        if (state === LIT && was !== LIT) {
            const b = world.blocks[i];
            const x = from ? from.x : b.cx, y = from ? from.y : b.cy;
            if (from) sim.waves.push({ block: i, x, y, r: 0 });
            emit({ type: 'power', block: i, x, y });
        }
    };

    // --- Props --------------------------------------------------------------------
    const infoOf = {};
    function propInfo(kind) {
        const p = PROPS[kind] || {};
        let act = 0;
        if (p.kind === 'smash' || (!p.kind && BREAKABLE.some((k) => kind.startsWith(k)))) act = 1;
        else if (p.kind === 'hard' || p.kind === 'lamp' || (!p.kind && HARD.some((k) => kind.startsWith(k)))) act = p.r === 0 ? 0 : p.kind === 'lamp' || (p.r && p.r <= 3) ? 3 : 2;
        const w = p.w || 12;
        return { act, r: act === 1 ? Math.max(p.r || 0, Math.min(w * 0.38, 11)) : p.r || 5, weight: clamp((p.r || 0) * 0.022 + w * 0.0035, 0.03, 0.3), keep: /voss|statue|snowman|winch|slot|firework/.test(kind) };
    }
    const cells = new Map(), broken = [];
    for (const p of world.props) {
        p.broken = false;
        const info = infoOf[p.kind] || (infoOf[p.kind] = propInfo(p.kind));
        if (!info.act) continue;
        const k = (p.y >> 6) * 256 + (p.x >> 6);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(p);
    }
    sim.props = {
        cell: (cx, cy) => cells.get(cy * 256 + cx),
        info: (p) => infoOf[p.kind],
        smash(p, car) {
            p.broken = true;
            broken.push({ p, t: sim.time });
            emit({ type: 'smash', prop: p.id, kind: p.kind, x: p.x, y: p.y, vx: car.vx, vy: car.vy, car });
        },
    };
    // Street furniture is put back once nobody is looking
    function mend() {
        if (!broken.length || sim.tick % 30) return;
        const b = broken[0], p = sim.player;
        if (sim.time - b.t < 25) return;
        broken.shift();
        if (infoOf[b.p.kind].keep) return;
        if (hyp(b.p.x - p.x, b.p.y - p.y) > 650) b.p.broken = false; else broken.push(b);
    }

    // --- Cars ----------------------------------------------------------------------
    function makeCar(o) {
        const person = !!ON_FOOT[o.kind];
        const spec = person ? { ...PERSON, name: o.kind } : SPECS[o.kind];
        if (!spec) throw new Error(`No such vehicle: ${o.kind}`);
        const rad = Math.max(4, spec.width / 2 - 0.5), hl = Math.max(0, spec.length / 2 - rad);
        const ai = o.ai ? (typeof o.ai === 'string' ? { type: o.ai } : { ...o.ai }) : { type: 'park' };
        if (o.route && !ai.route) ai.route = o.route;
        if (o.speed && !ai.speed) ai.speed = o.speed;
        const maxHealth = o.hp || spec.health;
        const team = o.team || TEAMS[spec.role] || 'civil';
        return {
            id: ++ids, kind: o.kind, spec, team,
            x: o.x || 0, y: o.y || 0, z: FLIES[o.kind] ? 26 : 0, vx: o.vx || 0, vy: o.vy || 0, vz: 0, a: o.a || 0, w: 0, spin: 0, speed: 0,
            boost: 1, boosting: false, drift: 0, braking: false, health: maxHealth, maxHealth, dead: false,
            lights: o.lights ?? true, siren: !!o.siren, disabled: 0, ai,
            paint1: o.paint1 ?? null, paint2: o.paint2 ?? null, glow: o.glow ?? null, tow: null, towGap: o.towGap ?? 16, cargo: o.cargo ?? null, stuck: false,
            cone: { a: o.a || 0, half: ai.cone?.half ?? (person ? 0.5 : 0.42), range: ai.cone?.range ?? (person ? 130 : 210) },
            suspicion: 0, sees: false, inCone: false, own: o.own ?? null,
            rad, hl, circles: hl < 1 ? 1 : Math.max(2, Math.ceil(2 * hl / (rad * 1.5)) + 1),
            pace: 1, push: 1, turnScale: 1, settle: 0, lean: 0, leanT: 0, assist: false, air: false, airT: 0, jumpX: 0, jumpY: 0, ramp: null,
            flick: 0, flickT: 0, sliding: false, slideT: 0, shove: 0, boostLock: false, ground: 0, edge: -1, edgeT: 0,
            wallT: 0, wallX: 0, wallY: 0, touch: 0, postT: 0, hitT: 0, hitPower: 0, sinceHurt: 99, dazed: 0, deadT: 0, nearT: 0, pass: 0,
            holdX: 0, holdY: 0, holdT: 0, slip: 0, slipFrom: null, stuckT: 0, stuckFor: 0, backing: 0, backSide: 1, okX: o.x || 0, okY: o.y || 0, okA: o.a || 0, safeX: o.x || 0, safeY: o.y || 0, safeT: 0,
            lastHit: null, lastHitT: -9, lastHitPower: 0, nerve: 1, shows: false,
            ghost: o.ghost ?? !!(RAILS[o.kind] || FLIES[o.kind]), fixed: o.fixed ?? !!RAILS[o.kind], immortal: !!o.immortal, fragile: !!o.hp, watching: !!o.watching, blind: !!o.blind,
            person, who: person ? o.who || o.kind : null, dir: 's', phase: 0, light: null, gone: false,
            ctl: { mx: 0, my: 0, boost: false, brake: 0, rev: false, cap: 0 },
        };
    }

    sim.spawn = (o) => {
        const car = makeCar(o);
        if (car.kind === 'drone') car.light = { x: car.x, y: car.y, r: 34 };
        if (!car.ghost && !car.person && !nav.free(car.x, car.y, car.rad)) sim.unstick(car);
        sim.cars.push(car);
        return car;
    };
    sim.remove = (car) => {
        car.gone = true;
        const i = sim.cars.indexOf(car);
        if (i >= 0) sim.cars.splice(i, 1);
        for (const c of sim.cars) if (c.tow === car) c.tow = null;
        if (sim.player && sim.player.tow === car) sim.player.tow = null;
        if (sim.police.heli === car) sim.police.heli = null;
    };

    // Put a car in the nearest place it fits, on a street if need be
    sim.unstick = (car, x = car.x, y = car.y) => {
        const r = car.rad + 2;
        for (let d = 0; d < 130; d += 8) for (let k = 0; k < (d ? 12 : 1); k++) {
            const a = k / 12 * Math.PI * 2, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
            if (!nav.free(px, py, r)) continue;
            for (let t = 0; t < 4; t++) {
                const h = car.a + t * Math.PI / 4, c = Math.cos(h) * car.hl, s = Math.sin(h) * car.hl;
                if (nav.free(px + c, py + s, r) && nav.free(px - c, py - s, r)) {
                    car.x = car.okX = px; car.y = car.okY = py; car.a = car.okA = wrap(h); car.w = 0; car.spin = 0;
                    return;
                }
            }
        }
        const n = nav.nearest(x, y), e = n.edge;
        const t = clamp(n.t, Math.min(40, nav.len[e] / 2), Math.max(nav.len[e] - 40, nav.len[e] / 2));
        car.x = car.okX = nav.ax[e] + nav.ux[e] * t; car.y = car.okY = nav.ay[e] + nav.uy[e] * t;
        car.a = car.okA = Math.atan2(nav.uy[e], nav.ux[e]); car.vx = car.vy = 0; car.w = car.spin = 0;
    };

    // Which way to spin when asked to turn right round: the side with more room
    sim.roomier = (car, e) => {
        if (Math.abs(e) < 2.75) return Math.sign(e) || 1;
        const c = Math.cos(car.a), s = Math.sin(car.a);
        const right = nav.ray(car.x, car.y, -s, c, 70), left = nav.ray(car.x, car.y, s, -c, 70);
        if (Math.abs(right - left) < 10) return Math.sign(e) || 1;
        return right > left ? 1 : -1;
    };

    sim.setPlayer = (kind, o = {}) => {
        const old = sim.player;
        const base = world.landmarks?.garage || world.blocks[(GRID - 1) * GRID + 1];
        const car = makeCar({
            kind, x: o.x ?? old?.x ?? base.x, y: o.y ?? old?.y ?? base.y, a: o.a ?? old?.a ?? 0,
            paint1: o.paint1 ?? null, paint2: o.paint2 ?? null, team: 'player', ai: null,
        });
        car.ai = null; car.shows = true; car.health = o.health ?? car.maxHealth; car.boost = o.boost ?? (old && o.x === undefined ? old.boost : 1);
        car.lights = o.lights ?? old?.lights ?? true;
        if (o.keepSpeed && old) { car.vx = old.vx; car.vy = old.vy; }
        sim.player = car;
        if (old) { old.gone = true; car.id = old.id; for (const c of sim.cars) if (c.ai && c.ai.target === old) c.ai.target = car; }
        if (!nav.free(car.x, car.y, car.rad)) sim.unstick(car);
        sim.over = null;
        if (sim.police) sim.police.pinned = 0;
        sim.block = blockAt(car.x, car.y);
        return car;
    };
    sim.revive = () => {
        const p = sim.player;
        p.health = p.maxHealth; p.dead = false; p.disabled = 0; sim.over = null; sim.police.pinned = 0;
    };
    sim.finish = (why, by) => {
        if (sim.over) return;
        sim.over = why;
        emit({ type: why, by, x: sim.player.x, y: sim.player.y });
    };
    sim.hold = (on) => { sim.held = !!on; };
    sim.hidden = () => !sim.player.lights && sim.blocks[blockAt(sim.player.x, sim.player.y)] !== LIT;

    // --- Parts ----------------------------------------------------------------------
    sim.ai = createAI(sim);
    sim.police = createPolice(sim);
    sim.traffic = createTraffic(sim);
    sim.people = createPeople(sim);
    sim.setPlayer(opts.car || 'wren', opts.at || {});

    sim.setHeat = (n) => {
        n = clamp(Math.round(n), 0, 3);
        if (n === 0) { sim.police.calm(false); return; }
        sim.police.heat = n;
        sim.police.force = true;
        sim.police.startChase(n);
    };
    sim.callPolice = (n = 1) => {
        const P = sim.police;
        P.startChase(Math.max(1, P.heat));
        P.force = true;
        P.extra = Math.min(8, Math.max(P.extra, sim.cars.filter((c) => c.ai && c.ai.type === 'chase' && !c.dead).length + n));
        P.max = Math.max(P.max, P.extra);
    };
    sim.calmPolice = () => sim.police.calm(false);
    // Called for every touch between two cars
    sim.touched = (a, b, power, pushA, pushB) => {
        const o = a === sim.player ? b : b === sim.player ? a : null;
        if (!o || o.team !== 'police' || o.dead || sim.held || power < 40) return;
        // Whoever drove into whom: a patrol that runs into you while you wait has only itself to blame
        const mine = o === b ? pushA : pushB, theirs = o === b ? pushB : pushA;
        if (sim.police.state !== 'chase' && (mine < 40 || mine < theirs)) return;
        if (sim.police.state !== 'chase') { emit({ type: 'spotted', by: o, x: o.x, y: o.y, hit: true }); sim.police.startChase(1, o); }
        sim.police.contact = true;
    };

    sim.path = (ax, ay, bx, by, o = {}) => {
        const way = nav.route(ax, ay, bx, by, { gates: o.gates !== false });
        return way || [];
    };
    sim.track = (points, o) => sim.ai.makeTrack(points, o);
    sim.trackPos = sim.ai.trackPos;
    sim.trackPoint = sim.ai.trackPoint;

    // --- Items and people for jobs -----------------------------------------------------
    sim.addItem = (o) => { const item = { id: ++ids, z: 0, r: 16, own: null, gone: false, ...o }; sim.items.push(item); return item; };
    sim.removeItem = (item) => { item.gone = true; const i = sim.items.indexOf(item); if (i >= 0) sim.items.splice(i, 1); };
    sim.addPed = (o) => sim.people.add({ own: 'job', state: o.to ? 'walk' : 'idle', time: 1e9, ...o });
    sim.removePed = (ped) => { ped.gone = true; };

    function touchItems(car) {
        for (let i = sim.items.length - 1; i >= 0; i--) {
            const it = sim.items[i];
            const dx = it.x - car.x, dy = it.y - car.y;
            const reach = car.hl + car.rad + it.r;
            if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue;
            const c = Math.cos(car.a), s = Math.sin(car.a);
            const f = clamp(dx * c + dy * s, -car.hl, car.hl);
            const ex = dx - c * f, ey = dy - s * f, d = hyp(ex, ey);
            if (d > car.rad + it.r || Math.abs(car.z - it.z) > 26) continue;
            const slow = car.speed < (it.minSpeed ?? (it.smash ? 45 : 0));
            if (!slow) {
                emit({ type: 'item', item: it, car, smashed: !!it.smash, x: it.x, y: it.y });
                if (it.smash) { emit({ type: 'smash', prop: null, item: it, kind: it.kind, x: it.x, y: it.y, vx: car.vx, vy: car.vy, car }); car.vx *= 0.82; car.vy *= 0.82; }
                if (!it.stay) sim.removeItem(it);
            } else if (it.solid || it.smash) {
                const n = d || 1, push = car.rad + it.r - d;
                car.x -= ex / n * push; car.y -= ey / n * push;
                const vn = (car.vx * ex + car.vy * ey) / n;
                if (vn > 0) { car.vx -= ex / n * vn; car.vy -= ey / n * vn; }
            }
        }
    }

    // --- Pulse ---------------------------------------------------------------------------
    sim.firePulse = (from = sim.player) => {
        emit({ type: 'pulse', x: from.x, y: from.y, r: PULSE.radius, car: from });
        for (const c of sim.cars) {
            if (c === from || c.dead || c.team === 'friend' || c.kind === 'heli' || c.immune) continue;
            if (hyp(c.x - from.x, c.y - from.y) > PULSE.radius) continue;
            c.disabled = PULSE.stun; c.siren = false; c.boosting = false; c.suspicion = 0;
            emit({ type: 'disabled', car: c, x: c.x, y: c.y });
            if (c.kind === 'drone') { c.dead = true; c.health = 0; emit({ type: 'wreck', car: c, x: c.x, y: c.y }); }
        }
    };

    // --- Things that do not drive on tyres ------------------------------------------------
    function walk(car, dt) {
        const m = hyp(car.ctl.mx, car.ctl.my);
        const v = car.disabled > 0 || car.dead ? 0 : m > 0 ? Math.min(car.spec.speed, car.ctl.cap || 999) : 0;
        if (v > 0) {
            const to = Math.atan2(car.ctl.my, car.ctl.mx);
            car.a = wrap(car.a + clamp(wrap(to - car.a), -7 * dt, 7 * dt));
            car.vx = Math.cos(to) * v; car.vy = Math.sin(to) * v;
            const nx = car.x + car.vx * dt, ny = car.y + car.vy * dt;
            if (nav.free(nx, ny, 4)) { car.x = nx; car.y = ny; } else if (nav.free(nx, car.y, 4)) car.x = nx; else if (nav.free(car.x, ny, 4)) car.y = ny;
            car.phase = (car.phase + dt * v * 0.2) % 4;
        } else { car.vx = car.vy = 0; car.phase = 0; }
        car.speed = v;
        const c = Math.cos(car.a), s = Math.sin(car.a);
        car.dir = Math.abs(c) > Math.abs(s) ? (c > 0 ? 'e' : 'w') : s > 0 ? 's' : 'n';
        // On foot you jump aside
        const p = sim.player, dx = car.x - p.x, dy = car.y - p.y;
        if (p.speed > 50 && Math.abs(dx) < 60 && Math.abs(dy) < 60) {
            const f = (dx * p.vx + dy * p.vy) / p.speed, o = (dy * p.vx - dx * p.vy) / p.speed;
            if (f > -20 && f < 50 && Math.abs(o) < p.rad + 9) {
                const side = o >= 0 ? 1 : -1, nx = car.x - p.vy / p.speed * side * 150 * dt, ny = car.y + p.vx / p.speed * side * 150 * dt;
                if (nav.free(nx, ny, 4)) { car.x = nx; car.y = ny; }
            }
        }
    }
    function hover(car, dt) {
        const ctl = car.ctl, sp = car.spec;
        if (car.dead) { car.z = Math.max(0, car.z - 60 * dt); car.vx *= 0.96; car.vy *= 0.96; } else {
            const v = ctl.cap > 0 ? Math.min(sp.speed, ctl.cap) : sp.speed;
            car.vx += clamp(ctl.mx * v - car.vx, -sp.accel * dt, sp.accel * dt); car.vy += clamp(ctl.my * v - car.vy, -sp.accel * dt, sp.accel * dt);
            car.z = 26 + Math.sin(sim.time * 3 + car.id) * 1.5;
        }
        car.x += car.vx * dt; car.y += car.vy * dt; car.speed = hyp(car.vx, car.vy);
        if (car.speed > 12) car.a = wrap(car.a + clamp(wrap(Math.atan2(car.vy, car.vx) - car.a), -5 * dt, 5 * dt));
        if (car.light) { car.light.x = car.x + Math.cos(car.a) * 14; car.light.y = car.y + Math.sin(car.a) * 14; if (car.dead) car.light = null; }
        // A drone low enough to hit is a drone you can hit
        const p = sim.player;
        if (!car.dead && car.kind === 'drone' && p.z > 8 && hyp(p.x - car.x, p.y - car.y) < p.hl + 14) damage(sim, car, 999, p);
    }
    function rail(car, dt) {
        const ai = car.ai;
        if (!ai.track) { ai.track = sim.ai.makeTrack(ai.route, { loop: !!ai.loop, direct: true }); ai.pos = ai.start || 0; }
        const v = car.disabled > 0 || car.dead || ai.stop ? 0 : ai.speed || 120;
        ai.v = (ai.v ?? v) + clamp(v - (ai.v ?? v), -90 * dt, 90 * dt);
        ai.pos += ai.v * dt;
        if (ai.pos >= ai.track.length) { if (ai.loop) { ai.pos -= ai.track.length; ai.lap = (ai.lap || 0) + 1; } else { ai.pos = ai.track.length; if (!ai.done) { ai.done = true; emit({ type: 'arrive', car }); } } }
        ai.left = ai.track.length - ai.pos;
        const q = sim.ai.trackPoint(ai.track, ai.pos);
        car.vx = (q.x - car.x) / dt; car.vy = (q.y - car.y) / dt;
        if (hyp(car.vx, car.vy) > 600) car.vx = car.vy = 0;
        car.x = q.x; car.y = q.y; car.a = wrap(car.a + clamp(wrap(q.a - car.a), -3 * dt, 3 * dt)); car.speed = ai.done ? 0 : ai.v;
    }

    // Rope: the towed car's nose follows our tail
    function pull(car, dt) {
        const o = car.tow;
        if (!o || o.gone) { car.tow = null; return; }
        const hx = car.x - Math.cos(car.a) * (car.hl + car.rad), hy = car.y - Math.sin(car.a) * (car.hl + car.rad);
        const nose = o.hl + o.rad;
        const nx = o.x + Math.cos(o.a) * nose, ny = o.y + Math.sin(o.a) * nose;
        const dx = hx - nx, dy = hy - ny, d = hyp(dx, dy);
        if (d < car.towGap || d < 0.01) return;
        const take = d - car.towGap, ux = dx / d, uy = dy / d;
        const share = car.fixed ? 0 : o.spec.mass / (o.spec.mass + car.spec.mass * 5);
        o.x += ux * take * (1 - share); o.y += uy * take * (1 - share);
        car.x -= ux * take * share; car.y -= uy * take * share;
        // Swing the body in line with the rope
        const to = Math.atan2(hy - o.y, hx - o.x);
        o.a = wrap(o.a + clamp(wrap(to - o.a), -4.5 * dt, 4.5 * dt) * Math.min(1, car.speed / 40));
        const vn = (car.vx - o.vx) * ux + (car.vy - o.vy) * uy;
        if (vn > 0) { o.vx += ux * vn * 0.9; o.vy += uy * vn * 0.9; car.vx -= ux * vn * 0.12 * share; car.vy -= uy * vn * 0.12 * share; }
        const lat = -o.vx * Math.sin(o.a) + o.vy * Math.cos(o.a);
        o.vx += Math.sin(o.a) * lat * 0.2; o.vy -= Math.cos(o.a) * lat * 0.2;
        o.touch = 0;
        if (d > car.towGap + 140) car.tow = null;
    }

    function mendCar(car, dt) {
        if (car.disabled > 0) { car.disabled = Math.max(0, car.disabled - dt); if (car.disabled === 0 && car.ai?.type === 'chase') car.siren = car.team === 'police'; }
        if (car.dead) { car.deadT += dt; return; }
        car.sinceHurt += dt;
        if (car === sim.player && car.sinceHurt > 4 && car.health < car.maxHealth) car.health = Math.min(car.maxHealth, car.health + car.maxHealth * 0.16 * dt);
    }

    // --- The player's hands ------------------------------------------------------------------
    let hadLights = false, hadPulse = false;
    function playerControls(input) {
        const p = sim.player, ctl = p.ctl;
        ctl.brake = 0; ctl.rev = false; ctl.cap = 0; ctl.mx = 0; ctl.my = 0; ctl.boost = false;
        p.turnScale = 1; p.settle = 0;
        const lights = !!input.lights, pulse = !!input.pulse;
        if (!sim.held && !sim.over) {
            if (lights && !hadLights && sim.abilities.lights) { p.lights = !p.lights; emit({ type: 'lights', on: p.lights }); }
            if (pulse && !hadPulse && sim.abilities.pulse && sim.pulse.ready >= 1) { sim.pulse.ready = 0; sim.firePulse(p); }
        }
        hadLights = lights; hadPulse = pulse;
        if (p.ai) { sim.ai.think(p, STEP); return; }
        if (sim.held || sim.over) { ctl.brake = 0.5; return; }
        ctl.mx = input.mx || 0; ctl.my = input.my || 0; ctl.boost = !!input.boost;
        if (sim.opts.steering === 'classic') {
            const gas = -ctl.my, steer = ctl.mx, vf = p.vx * Math.cos(p.a) + p.vy * Math.sin(p.a);
            if (gas < -0.2 && vf > 25) { ctl.brake = 1; ctl.mx = ctl.my = 0; } else if (gas < -0.2) {
                const a = p.a - steer * 0.6;
                ctl.mx = -Math.cos(a) * -gas; ctl.my = -Math.sin(a) * -gas; ctl.rev = true;
            } else {
                const m = gas > 0.1 ? gas : 0, a = p.a + steer * (m > 0 ? 0.95 : 0.6);
                const k = m > 0 ? m : Math.abs(steer) > 0.2 && p.speed > 20 ? 0.35 : 0;
                ctl.mx = Math.cos(a) * k; ctl.my = Math.sin(a) * k;
                // Hands off the wheel on a straight: settle along the street
                if (sim.opts.assist && m > 0 && steer === 0) settle(sim, p, ctl);
            }
            return;
        }
        if (sim.opts.assist) assist(sim, p, ctl);
    }

    const NONE = { mx: 0, my: 0, boost: false, lights: false, pulse: false };
    const active = [];
    sim.step = (input = NONE) => {
        const dt = STEP, p = sim.player;
        sim.tick++; sim.time += dt; sim.thinking = 1;
        p.assist = sim.opts.assist;
        if (sim.pulse.ready < 1) sim.pulse.ready = Math.min(1, sim.pulse.ready + dt / PULSE.recharge);
        playerControls(input);
        drive(sim, p, p.ctl, dt);
        mendCar(p, dt);

        active.length = 0;
        active.push(p);
        const cars = sim.cars;
        for (let i = cars.length - 1; i >= 0; i--) {
            const c = cars[i];
            const far = Math.abs(c.x - p.x) > 1100 || Math.abs(c.y - p.y) > 1100;
            const type = c.ai ? c.ai.type : 'park';
            c.shows = !far && Math.abs(c.x - p.x) < 520 && Math.abs(c.y - p.y) < 400;
            mendCar(c, dt);
            if (type === 'heli') { sim.police.flyHeli(c, dt); continue; }
            // Parked and out of the way: nothing to do
            if (far && (type === 'park' || type === 'guard' || type === 'traffic' || type === 'patrol')) continue;
            if (type === 'rail') rail(c, dt);
            else if (type === 'park' && c.speed < 1 && c.touch <= 0 && !c.air && c.kind !== 'drone') { c.speed = hyp(c.vx, c.vy); } else {
                sim.ai.think(c, dt);
                if (c.gone) continue;
                if (c.person) walk(c, dt);
                else if (c.kind === 'drone') hover(c, dt);
                else drive(sim, c, c.ctl, dt);
            }
            if (!c.person && c.kind !== 'drone') active.push(c);
        }
        for (let i = 0; i < active.length; i++) {
            const a = active[i], ra = a.hl + a.rad + 16;
            for (let j = i + 1; j < active.length; j++) {
                const b = active[j], r = ra + b.hl + b.rad;
                const dx = b.x - a.x, dy = b.y - a.y;
                if (dx > r || dx < -r || dy > r || dy < -r) continue;
                if (a.tow === b || b.tow === a || (a.fixed && b.fixed)) continue;
                collide(sim, a, b);
            }
        }
        for (let i = 0; i < active.length; i++) if (active[i].tow) pull(active[i], dt);
        touchItems(p);
        if (sim.items.length) for (let i = 1; i < active.length; i++) if (active[i].speed > 20) for (const it of sim.items) if (it.by === 'any') { touchItems(active[i]); break; }

        sim.traffic.update(dt);
        sim.police.update(dt);
        sim.people.update(dt);
        for (let i = sim.waves.length - 1; i >= 0; i--) {
            const w = sim.waves[i];
            w.r += (260 + w.r * 0.9) * dt;
            sim.people.cheer(w.block, w.x, w.y, w.r);
            if (w.r > BLOCK * 1.5) { sim.waves.splice(i, 1); emit({ type: 'waveEnd', block: w.block }); }
        }
        mend();
        const block = blockAt(p.x, p.y);
        if (block !== sim.block) { emit({ type: 'enterBlock', block, from: sim.block }); sim.block = block; }
    };
    return sim;
}

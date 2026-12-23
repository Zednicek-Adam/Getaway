// The only file that knows how the simulation likes to be asked. Everything the missions need from it goes through here,
// so a change over there is a one-line change here.
import { SEALED } from '../constants.js';
import { dist } from './geom.js';
import { createWays } from './ways.js';

const HARD_HIT = 250; // px/s straight into a wall counts as 1

export function adapt(sim, world) {
    let pinned = false;
    let held = false;
    const freeze = () => sim.hold(held || pinned);

    const ways = createWays(sim, world);

    return {
        path: ways.path,
        plain: ways.plain,
        hold(on) { held = on; freeze(); },
        pin(on) {
            if (pinned === !!on) return;
            pinned = !!on;
            freeze();
        },
        // Crashes the player was in this tick, power 0..1 (1 = flat out into a wall)
        hits(events) {
            const p = sim.player;
            const out = [];
            for (const e of events) {
                if (e.type !== 'crash') continue;
                const mine = e.a === p || e.b === p;
                if (!mine) continue;
                const other = e.a === p ? e.b : e.a;
                out.push({ power: (e.power ?? 0) / HARD_HIT, other: other && typeof other === 'object' ? other : null, x: e.x, y: e.y, boost: !!p.boosting });
            }
            return out;
        },
        spawn: (o) => sim.spawn(o),
        remove(car) {
            if (!car) return;
            if (sim.cars.includes(car)) sim.remove(car);
        },
        setAi(car, ai) {
            if (!car) return;
            car.ai = { ...ai };
        },
        // The brains read `speed || default`, so standing still has to be "almost nothing"
        setSpeed(car, v) { if (car?.ai) car.ai.speed = Math.max(1, v); },
        // Skill is cornering and nerve; a slow rival also has to be a little slower on the straights
        setSkill(car, v, speed = 1) {
            if (!car?.ai) return;
            car.ai.skill = v;
            car.full ??= car.spec;
            car.spec = { ...car.full, speed: car.full.speed * (0.88 + 0.12 * v) * speed };
        },
        stop(car) {
            if (!car) return;
            car.ai = { type: 'park' };
            car.boosting = false;
            car.siren = false;
        },
        hunt(car) { car.ai = { type: 'chase', keep: true, stay: true }; },
        toughness(car, hp) {
            car.maxHealth = hp;
            car.health = hp;
            car.fragile = true; // ordinary traffic never breaks; this one can
        },
        // setHeat starts the chase and decides how many come. n asks for more than that; 0 means nobody new, only those
        // who are already here (Rook likes to work alone)
        police(heat, n) {
            sim.setHeat(heat);
            if (n === 0) sim.police.force = false;
            else if (n) sim.callPolice(n);
        },
        calm() {
            if (sim.police.state !== 'calm' || sim.police.heat) sim.calmPolice();
        },
        watch(on) { if ('watch' in sim.police) sim.police.watch = on; },
        // The missions decide themselves when something is picked up. A radius this far below zero keeps the simulation from
        // doing it as well; what you smash is the exception and passes its own.
        addItem: (o) => sim.addItem({ own: 'mission', r: -99, ...o }),
        removeItem: (i) => i && sim.removeItem(i),
        addPed: (o) => sim.addPed({ dir: 's', stay: true, safe: true, ...o }),
        removePed: (p) => p && sim.removePed(p),
        walk(ped, to, speed) {
            if (!to) {
                if (ped.to) { ped.to = null; ped.state = 'idle'; ped.time = 1e9; ped.phase = 0; }
                return;
            }
            if (Math.hypot(to.x - ped.x, to.y - ped.y) < 5) return;
            ped.to = { x: to.x, y: to.y, speed };
            ped.state = 'walk';
        },
        put({ kind, x, y, a, paint, ...rest }) {
            const p = sim.player;
            const same = !kind || kind === p.kind;
            sim.setPlayer(kind ?? p.kind, { x, y, a: a ?? p.a, paint1: paint ?? (same ? p.paint1 : null), paint2: same ? p.paint2 : null, ...rest });
        },
        lights(on) { if (on != null) sim.player.lights = on; },
        // Nobody may be parked on the spot where you wake up
        clearRoom(p) {
            for (const c of [...sim.cars]) if (dist(c, p) < 260 && c.team !== 'friend') sim.remove(c);
        },
        // Lets the player into a block that is still sealed, without it counting as open
        openBlock(block, inside) {
            for (const g of world.gates) {
                if (g.a !== block && g.b !== block) continue;
                const other = g.a === block ? g.b : g.a;
                if (sim.blocks[other] !== SEALED || inside.includes(other)) sim.setGate(g.id, true);
            }
        },
        closeBlock(block) {
            for (const g of world.gates) if (g.a === block || g.b === block) sim.setGate(g.id, false);
        },
        hook(car) {
            car.ai = { type: 'park' };
            sim.player.tow = car;
        },
        hooked: (car) => sim.player.tow === car,
        unhook(car) { if (sim.player.tow === car) sim.player.tow = null; },
    };
}

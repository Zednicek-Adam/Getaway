// The classic run, the game this one grew out of: pick up money, get angrier police for it, bring it home before they stop you.
// It runs on the streets of the story (core/city/sim.js) and only brings its own rules. No pictures, no sound.
import { CELLS, CELL, STEP, DX, DY, cellIndex, centre } from '../constants.js';
import { makeRng } from '../rng.js';
import { C } from '../city/plan.js';
import { createCitySim } from '../city/sim.js';

export const CLASSIC = {
    lives: 3, maxLives: 5, invulnerable: 3, mercy: 1.5,
    money: 100, diamond: 1000, courier: 45,             // seconds until the next courier
    drain: 1, refuel: 25, price: 1,                     // fuel per second, per second at the pump, dollars for one
    push: 0.25, tired: 1.2, crawl: 1 / 3,
    nitro: 4, charges: 3,
    fuse: 10, shot: { cells: 8, time: 0.06 },
    heat: [0, 1, 3, 6, 10, 15],                         // how much of it makes how many stars
    chase: 20, floor: 0.25, decay: 5,
    pumps: 3, apart: 12,
    prices: [500, 1500, 4000],
};
// ms for one cell, as the first game had it
const pace = (ms) => 290 / ms;
const RESPONSE = [
    { units: ['patrol', 'patrol'], speed: pace(380) },
    { units: ['patrol', 'patrol'], speed: pace(380) },
    { units: ['patrol', 'patrol'], speed: pace(360) },
    { units: ['patrol', 'patrol', 'patrol'], speed: pace(340) },
    { units: ['patrol', 'patrol', 'patrol', 'riot'], speed: pace(320), blocks: true, every: 10 },
    { units: ['patrol', 'patrol', 'patrol', 'riot', 'riot'], speed: pace(300), blocks: true, every: 10, heli: true },
];
const KINDS = [['money', 66], ['bomb', 12], ['repair', 12], ['nitro', 6], ['rocket', 3], ['life', 1]];
const STOCK = { coin: null, item: { every: 15, apart: 4 } };
export const TRACKS = {
    engine: { icon: 'bolt', name: 'Engine', text: 'Faster on every street', values: [300, 270, 245, 225] },
    fuel: { icon: 'fuel', name: 'Tank', text: 'Room for more petrol', values: [100, 130, 160, 200] },
    armour: { icon: 'shield', name: 'Plates', text: 'Carry more armour', values: [3, 4, 5, 6] },
    bombs: { icon: 'bomb', name: 'Crate', text: 'Carry more dynamite', values: [3, 4, 5, 6] },
    rockets: { icon: 'rocket', name: 'Rack', text: 'Carry more rockets', values: [2, 3, 4, 5] },
};
const gap = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;

export function createClassicSim(city, { seed = 1, homes = ['home', 'garage', 'motel'], car = 'coupe' } = {}) {
    const rng = makeRng(seed ^ 0x5f3a), { plan } = city, { cells, links } = plan;
    const run = {
        lives: CLASSIC.lives, armour: 0, bank: 0, fuel: 100, push: 0, heat: 0, chase: 0, fade: 0, charges: 0, burn: 0, bombs: 0, rockets: 0, courier: 6,
        up: { engine: 0, fuel: 0, armour: 0, bombs: 0, rockets: 0 }, stopAt: null, filling: false, chased: 0, over: null,
        stats: { banked: 0, biggestDeposit: 0, longestChase: 0, timeAtFiveStars: 0, policeDestroyed: 0, diamondsStolen: 0, timeSurvived: 0 },
    };
    const cap = (id) => TRACKS[id].values[run.up[id]];
    const perks = { engine: pace(cap('engine')), hearts: 0 };
    const home = plan.places[rng.pick(homes.filter((id) => plan.places[id]))];

    // Three pumps on plain street, far from each other and from home
    const pumps = [];
    {
        const spots = [];
        for (let i = 0; i < cells.length; i++) if (cells[i] === C.ROAD && [0b0101, 0b1010].includes(links[i])) spots.push(i);
        rng.shuffle(spots);
        for (const apart of [CLASSIC.apart + 6, CLASSIC.apart]) for (const i of spots) {
            const p = { cx: i % CELLS, cy: (i / CELLS) | 0 };
            if (pumps.length >= CLASSIC.pumps) break;
            if (gap(p, { cx: home.x, cy: home.y }) < 8 || pumps.some((o) => gap(p, o) < apart)) continue;
            pumps.push({ ...p, x: centre(p.cx), y: centre(p.cy), across: links[i] === 0b1010 });
        }
    }

    const sim = createCitySim(city, {
        seed, closed: [], start: { x: home.x, y: home.y, dir: 0 }, car, perks,
        mode: {
            response: RESPONSE, kinds: KINDS, stock: STOCK,
            // False leaves it on the road: no room for it
            take(it) {
                if (it.kind === 'money') { sim.cash += CLASSIC.money; anger(1); return true; }
                const full = { bomb: () => run.bombs >= cap('bombs'), repair: () => run.armour >= cap('armour'), nitro: () => run.charges >= CLASSIC.charges, rocket: () => run.rockets >= cap('rockets'), life: () => run.lives >= CLASSIC.maxLives }[it.kind]();
                if (full) return false;
                run[{ bomb: 'bombs', repair: 'armour', nitro: 'charges', rocket: 'rockets', life: 'lives' }[it.kind]]++;
                return true;
            },
            hurt(k, why, x, y) {
                if (run.over || atHome()) return false;
                if (run.armour > 0) { run.armour = Math.max(0, run.armour - k); sim.safe = CLASSIC.mercy; sim.emit('hit', { why, x, y }); return true; }
                // Caught: a life, and everything you had on you
                run.lives--;
                const lost = sim.cash;
                sim.cash = 0; run.heat = 0; run.chase = 0; run.burn = 0; sim.safe = CLASSIC.invulnerable;
                sim.setStars(0);
                sim.emit('caught', { why, lost, x: sim.player.x, y: sim.player.y });
                if (run.lives <= 0) finish('Busted');
                return true;
            },
            laid() {
                for (const b of [...sim.laid]) {
                    const old = sim.time - b.born;
                    if (old < CLASSIC.fuse && !(old > 0.3 && sim.cops.some((c) => !c.dead && near(c, b, 30)))) continue;
                    sim.laid.splice(sim.laid.indexOf(b), 1);
                    blast(b, 78, 2);
                }
            },
        },
    });
    sim.moveTo({ x: home.x, y: home.y, dir: 0 });
    sim.shots = [];

    const atHome = () => sim.parked?.id === home.id;
    const pumpHere = () => pumps.find((q) => near(q, sim.player, 38)) ?? null;
    // Heat makes stars, and anything that makes heat starts the countdown again
    function anger(n) {
        run.heat += n;
        run.chase = CLASSIC.chase; run.fade = 0;
        const stars = CLASSIC.heat.findLastIndex((v) => run.heat >= v);
        if (stars > sim.stars) sim.setStars(stars);
    }
    const star = (n) => anger(Math.max(0, CLASSIC.heat[Math.min(5, sim.stars + n)] - run.heat));
    function calm() { run.heat = 0; run.chase = 0; run.fade = 0; sim.setStars(0); }
    function damage(c, k) {
        if (c.dead) return;
        c.hp -= k;
        if (c.hp > 0) { c.stun = 1; return; }
        sim.wreck(c, 'bomb');
        run.stats.policeDestroyed++;
        sim.spawnAt = Math.max(sim.spawnAt ?? 0, 8);
        star(1);
    }
    function blast(o, r, k) {
        sim.emit('boom', { x: o.x, y: o.y });
        for (const c of [...sim.cops]) if (near(c, o, r)) damage(c, k);
        for (const b of sim.blocks) if (near(b, o, r)) { b.broken = true; sim.emit('smash', { x: b.x, y: b.y }); }
        for (const v of sim.vans) if (!v.dead && near(v, o, r)) sim.robbed?.(v);
    }
    function finish(why) { run.over = why; sim.busted = true; sim.stopped = true; sim.emit('busted', { why }); }

    function shots(dt) {
        for (const s of [...sim.shots]) {
            s.left -= dt / CLASSIC.shot.time;
            const v = CELL / CLASSIC.shot.time * dt;
            s.x += DX[s.d] * v; s.y += DY[s.d] * v;
            const cx = Math.floor(s.x / CELL), cy = Math.floor(s.y / CELL), wall = cx < 0 || cy < 0 || cx >= CELLS || cy >= CELLS || !links[cellIndex(cx, cy)];
            const hit = sim.cops.find((c) => !c.dead && near(c, s, 26)) ?? sim.blocks.find((b) => !b.broken && near(b, s, 30)) ?? sim.vans.find((o) => !o.dead && near(o, s, 26));
            if (!hit && !wall && s.left > 0) continue;
            sim.shots.splice(sim.shots.indexOf(s), 1);
            blast(s, hit ? 40 : 26, 1);
        }
    }
    // The courier with the diamond
    function courier(dt) {
        if (sim.vans.some((v) => !v.dead)) return;
        run.courier -= dt;
        if (run.courier > 0) return;
        run.courier = CLASSIC.courier;
        if (sim.spawnVan({ kind: 'courier', hp: 1, speed: pace(420), flee: false, drops: 0, value: 0, tag: 'diamond' })) sim.emit('courier');
    }
    sim.robbed = (v) => { v.dead = true; v.want = 0; sim.emit('vandown', { x: v.x, y: v.y, van: v }); };
    function brake() {
        const p = sim.player;
        if (sim.stopped) { if (!sim.parked) { sim.stopped = false; run.filling = false; } return; }
        // A pump just ahead: stop on it and not in front of it
        run.stopAt = null;
        for (const q of pumps) { const dx = (q.x - p.x) * DX[p.dir] + (q.y - p.y) * DY[p.dir], side = Math.abs((q.x - p.x) * DY[p.dir]) + Math.abs((q.y - p.y) * DX[p.dir]); if (side < 20 && dx > 8 && dx < CELL * 3.2) run.stopAt = q; }
        if (!run.stopAt) { sim.stopped = true; sim.emit('brake'); }
    }

    const step = sim.step;
    return Object.assign(sim, {
        run, home: { ...home, cx: home.x, cy: home.y, px: centre(home.x), py: centre(home.y) }, pumps, atHome, pumpHere, cap,
        chaseLeft: () => run.chase / CLASSIC.chase,
        // What a level more costs, or null when there is none
        price: (id) => CLASSIC.prices[run.up[id]] ?? null,
        buy(id) {
            const cost = sim.price(id);
            if (cost === null || cost > run.bank || !atHome()) return false;
            run.bank -= cost; run.up[id]++;
            if (id === 'engine') perks.engine = pace(cap('engine'));
            if (id === 'fuel') run.fuel = cap('fuel');
            return true;
        },
        finish,
        // codes: 'bomb' 'rocket' 'nitro' 'brake' 'push', pressed just now
        step({ press = [], held = -1, codes = [] } = {}) {
            const dt = STEP, p = sim.player, was = atHome();
            if (run.over) { step({}); return; }
            for (const c of codes) {
                if (c === 'brake') brake();
                if (c === 'push' && run.fuel <= 0) { run.push = Math.min(1, run.push + CLASSIC.push); if (sim.stopped && !sim.parked && !pumpHere()) sim.stopped = false; sim.emit('push'); }
                if (c === 'nitro') { if (run.charges > 0 && run.burn <= 0 && run.fuel > 0 && !sim.stopped) { run.charges--; run.burn = CLASSIC.nitro; } else if (run.burn <= 0) sim.emit('empty'); }
                if (c === 'bomb' && !sim.stopped) { if (run.bombs > 0) { run.bombs--; sim.laid.push({ x: p.x - Math.cos(p.a) * 22, y: p.y - Math.sin(p.a) * 22, born: sim.time }); sim.emit('lay', { x: p.x, y: p.y }); } else sim.emit('empty'); }
                if (c === 'rocket') { if (run.rockets > 0) { run.rockets--; sim.shots.push({ x: p.x + DX[p.dir] * 26, y: p.y + DY[p.dir] * 26, d: p.dir, left: CLASSIC.shot.cells }); sim.emit('launch', { x: p.x, y: p.y }); } else sim.emit('empty'); }
            }
            if (press.length) { run.stopAt = null; run.filling = false; }

            // ---- petrol
            const rolling = !sim.stopped && p.moving && p.speed > 0.2;
            if (rolling && run.fuel > 0) { run.fuel = Math.max(0, run.fuel - CLASSIC.drain * dt); if (!run.fuel) sim.emit('dry'); }
            run.push = Math.max(0, run.push - CLASSIC.tired * dt);
            const slowed = sim.heli && near(sim.heli, p, CELL * 2) ? 0.8 : 1;
            sim.slow = run.fuel > 0 ? slowed : run.push > 0 ? CLASSIC.crawl : 0;
            const pump = pumpHere();
            if (!sim.stopped && pump && (run.stopAt === pump || (run.fuel <= 0 && run.dryAt !== pump)) && near(pump, p, 16)) { sim.stopped = true; run.stopAt = null; run.dryAt = pump; sim.emit('brake'); }
            if (!pump) run.dryAt = null;
            const room = cap('fuel') - run.fuel, wasFilling = run.filling;
            run.filling = sim.stopped && !!pump && room > 0.01 && sim.cash + run.bank > 0;
            if (run.filling) {
                const n = Math.min(room, CLASSIC.refuel * dt, sim.cash + run.bank), c = Math.min(sim.cash, n * CLASSIC.price);
                run.fuel += n; sim.cash -= c; run.bank = Math.max(0, run.bank - (n * CLASSIC.price - c));
                if (!wasFilling) sim.emit('filling');
            } else if (wasFilling) sim.emit('filled');

            run.burn = Math.max(0, run.burn - dt);
            step({ press, held, boost: run.burn > 0 });
            if (run.over) return;
            shots(dt);
            courier(dt);
            for (const e of sim.events.slice()) if (e.type === 'vandown' && !e.done) { e.done = true; sim.cash += CLASSIC.diamond; run.stats.diamondsStolen++; run.courier = CLASSIC.courier; star(2); sim.emit('diamond', { x: e.x, y: e.y }); }

            // ---- home: only what is in here counts
            if (atHome() && !was) {
                const n = Math.floor(sim.cash);
                if (n > 0) { run.bank += n; run.stats.banked += n; run.stats.biggestDeposit = Math.max(run.stats.biggestDeposit, n); sim.cash = 0; sim.emit('deposit', { n }); }
                calm();
            }
            if (atHome()) sim.safe = Math.max(sim.safe, 0.5);

            // ---- how long they keep at it
            const s = run.stats;
            s.timeSurvived += dt;
            if (sim.stars > 0) {
                run.chased += dt;
                s.longestChase = Math.max(s.longestChase, run.chased);
                if (sim.stars === 5) s.timeAtFiveStars += dt;
                if (run.chase > 0) run.chase = Math.max(run.chase - dt, sim.seen ? CLASSIC.chase * CLASSIC.floor : 0);
                else if ((run.fade += dt) >= CLASSIC.decay) { run.fade = 0; const n = sim.stars - 1; run.heat = CLASSIC.heat[n]; sim.setStars(n); }
            } else run.chased = 0;
        },
    });
}

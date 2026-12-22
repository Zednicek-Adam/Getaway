import { CONFIG } from './config';
import { REGIONS, regionIndex } from './regions';
import { generateMap } from './mapgen';
import { makeRng } from './rng';
import { Mover, PlayerCar, roamPick } from './mover';
import { Train } from './train';
import { Police } from './police';
import { Mission } from './mission';
import { Jobs } from './jobs';
import { carById } from './cars';
import { DIRS, DX, DY } from './dirs';
import { DIRECTIONS } from '../constants';
import { isOpposite, oppositeOf } from '../turnQueue';
import { stockUpgrades, upgradeValue, purchase } from '../garage';
import { newRunStats } from '../bests';
import { botThink } from './bot';

// The whole game with no screen attached: a map, everything that moves on it
// and the rules. step(dt) advances it; what happened comes out as `events`
// for the renderer, the sound and the HUD to react to. Tests and the title
// screen run it with bots at the wheel, and an online guest never runs it at
// all, only mirrors the host's snapshots.
//
// Modes: 'story' (one chapter's mission), 'line' (free run down the railway),
// 'duel' (one robber, one cop) and 'hotbag' (hold the bag, get paid).

const key = (x, y) => `${x},${y}`;

export class World {
    constructor({
        mode = 'line', region = 'city', seed = 1, players = [{}], wallet, perks = [], stop = null,
        lives = CONFIG.PLAYER.LIVES, steps = null, payRate = 1,
        from = null, maxStars = 5,
    } = {}) {
        this.mode = mode;
        this.region = REGIONS[regionIndex(region)];
        this.stop = stop ?? regionIndex(region);
        this.seed = seed;
        this.rng = makeRng(seed ^ 0x5bd1e995);
        this.map = generateMap(this.region, seed);
        this.rules = { ...this.region.rules, noPolice: false };
        this.payRate = payRate;
        this.maxStars = maxStars; // early chapters keep the police on a leash
        this.time = 0;
        this.events = [];
        this.over = null;       // { result: 'busted' | 'cleared' | 'win', ... }
        this.wallet = wallet ?? { bank: 0, upgrades: stockUpgrades() };
        this.perks = new Set(perks);
        this.run = newRunStats();

        this.stars = 0;
        this.heat = 0;
        this.chase = 0;         // seconds left on the hunt
        this.decay = 0;

        this.pickups = new Map(); // "x,y" -> { id, type, x, y }
        this.nextId = 1;
        this.bombs = [];
        this.rockets = [];
        this.barrels = [];      // dropped on the rails by Vane's train
        this.bag = null;        // hot bag, when nobody has it

        const boss = !!steps?.some((s) => s.type === 'boss');
        // Picked up after he was stopped, Vane's train stays stopped
        this.train = new Train(this.map, { boss, beaten: boss && !!from && steps.slice(0, from.step).some((s) => s.type === 'boss') });
        this.players = players.map((setup, index) => this.spawnPlayer({ index, ...setup }, lives));
        this.police = new Police(this);
        this.civilians = [];
        this.courier = null;
        this.courierIn = 3;
        this.van = null;        // the prison transport (story)
        this.devils = [];
        this.lights = [];
        this.storm = 0;
        this.stormIn = CONFIG.STORM.EVERY * 0.5;
        this.ship = this.map.bridges.length > 0 ? { y: -6, wait: 6 } : null;

        this.setupMode();
        this.stock();
        this.mission = steps ? new Mission(this, steps, from) : null;
        this.jobs = mode === 'line' ? new Jobs(this) : null;
    }

    emit(type, data = {}) {
        this.events.push({ type, ...data });
    }

    drain() {
        const out = this.events;
        this.events = [];
        return out;
    }

    // --- setup --------------------------------------------------------------

    spawnPlayer(setup, lives) {
        const spec = carById(setup.car);
        const { x, y } = this.map.base.pad;
        const p = new PlayerCar(x, y, spec, setup);
        p.lives = lives;
        p.nitros = CONFIG.PLAYER.START_NITRO;
        p.bombs = CONFIG.PLAYER.START_BOMBS;
        p.fuel = this.tank(p);
        p.armor = this.startArmor();
        p.faceOpenRoad((d) => this.map.isRoad(x + DX[d], y + DY[d]));
        // Partners line up along the kerb
        if (setup.index > 0 && this.mode !== 'duel' && this.mode !== 'hotbag') {
            const d = setup.index % 2 ? DIRECTIONS.LEFT : DIRECTIONS.RIGHT;
            p.teleport(x + DX[d] * Math.ceil(setup.index / 2), y);
        }
        return p;
    }

    setupMode() {
        if (this.mode === 'duel') {
            this.clock = CONFIG.DUEL.TIME;
            this.rules.civilians = Math.min(5, this.rules.civilians);
            const cop = this.players.find((p) => p.team === 'cop');
            if (cop) {
                const s = this.spotAway(14);
                cop.teleport(s.x, s.y);
                cop.nitros = 1;
                cop.bombs = 2;
                cop.lives = 1;
            }
            const robber = this.players.find((p) => p.team === 'robber');
            robber.lives = CONFIG.DUEL.BUSTS;
        }
        if (this.mode === 'hotbag') {
            this.clock = CONFIG.HOTBAG.TIME;
            this.rules.civilians = 3;
            const taken = [];
            for (const p of this.players) {
                const s = this.spotAway(10, taken);
                taken.push({ px: s.x, py: s.y });
                p.teleport(s.x, s.y);
                p.lives = 99;
                p.faceOpenRoad((d) => this.map.isRoad(s.x + DX[d], s.y + DY[d]));
            }
            this.bag = { x: this.map.base.pad.x, y: this.map.base.pad.y };
        }
    }

    // Coins, power-ups and traffic up to the region's quota
    stock() {
        while (this.countPickups((p) => p.type === 'coin') < this.rules.coins - 3) if (!this.coinRun()) break;
        while (this.countPickups((p) => isPower(p.type)) < CONFIG.PICKUPS.POWER_COUNT) if (!this.powerUp()) break;
        while (this.civilians.length < this.rules.civilians) this.spawnCivilian();
        for (let i = 0; i < (this.rules.dustDevils ?? 0); i++) this.devils.push(this.roamer('devil', CONFIG.DEVIL.SPEED, 9));
        for (let i = 0; i < (this.rules.searchlights ?? 0); i++) this.lights.push(this.roamer('light', CONFIG.SEARCHLIGHT.SPEED, 8));
    }

    roamer(kind, speed, minDist) {
        const s = this.spotAway(minDist);
        const m = new Mover(kind, s.x, s.y, speed);
        m.faceOpenRoad((d) => this.map.isRoad(s.x + DX[d], s.y + DY[d]));
        return m;
    }

    // A road tile at least `dist` from every driver (relaxing if there's none)
    spotAway(dist, from = this.players ?? []) {
        const roads = this.map.roadCells();
        for (let d = dist; ; d -= 2) {
            for (let i = 0; i < 30; i++) {
                const c = this.rng.pick(roads);
                if (this.map.isRail(c.x, c.y) || this.map.isPad(c.x, c.y)) continue;
                if (from.every((p) => Math.abs(p.px - c.x) + Math.abs(p.py - c.y) >= d)) return c;
            }
        }
    }

    countPickups(test) {
        let n = 0;
        for (const p of this.pickups.values()) if (test(p)) n++;
        return n;
    }

    freeForPickup(x, y) {
        return this.map.isRoad(x, y) && !this.map.isPad(x, y) && !this.map.isRail(x, y) && !this.pickups.has(key(x, y)) &&
            !this.police?.roadblockAt(x, y);
    }

    addPickup(type, x, y, extra = {}) {
        const item = { id: this.nextId++, type, x, y, ...extra };
        this.pickups.set(key(x, y), item);
        return item;
    }

    // A string of coins along a street, round a corner if it comes to one
    coinRun() {
        for (let tries = 0; tries < 40; tries++) {
            let { x, y } = this.spotAway(5);
            let dir = this.rng.pick(DIRS.filter((d) => this.map.isRoad(x + DX[d], y + DY[d])));
            const want = this.rng.int(...CONFIG.PICKUPS.COIN_RUN);
            const cells = [];
            while (cells.length < want && this.freeForPickup(x, y) && !cells.some((c) => c.x === x && c.y === y)) {
                cells.push({ x, y });
                if (!this.map.isRoad(x + DX[dir], y + DY[dir])) {
                    const turns = DIRS.filter((d) => d !== dir && !isOpposite(d, dir) && this.map.isRoad(x + DX[d], y + DY[d]));
                    if (turns.length === 0) break;
                    dir = this.rng.pick(turns);
                }
                x += DX[dir];
                y += DY[dir];
            }
            if (cells.length < 3) continue;
            // Now and then the string ends in a money bag
            cells.forEach((c, i) => this.addPickup(i === cells.length - 1 && this.rng.chance(0.3) ? 'bag' : 'coin', c.x, c.y));
            return true;
        }
        return false;
    }

    powerUp(type = null) {
        for (let tries = 0; tries < 60; tries++) {
            const { x, y } = this.spotAway(4);
            if (!this.freeForPickup(x, y)) continue;
            this.addPickup(type ?? this.rng.weighted(CONFIG.PICKUPS.WEIGHTS), x, y);
            return true;
        }
        return false;
    }

    spawnCivilian() {
        const c = this.roamer('civilian', CONFIG.CIVILIAN.SPEED * this.rng.range(0.85, 1.15), 9);
        c.look = this.rng.int(0, 5);
        this.civilians.push(c);
    }

    // --- derived stats --------------------------------------------------------

    tank(p) { return Math.round(p.spec.tank * upgradeValue('tank', this.wallet.upgrades)); }
    armorCap(p) { return p.spec.armor + upgradeValue('armor', this.wallet.upgrades); }
    bombCap() { return upgradeValue('bombs', this.wallet.upgrades); }
    rocketCap() { return upgradeValue('rockets', this.wallet.upgrades); }
    startArmor() { return this.mode === 'duel' ? CONFIG.DUEL.ARMOR : this.perks.has('mags') ? 1 : 0; }

    // Robbers the police can go for: still in, on the road and not at home
    targets() {
        return this.players.filter((p) => p.team === 'robber' && !p.out && p.air <= 0 && !this.map.isBase(p.cx, p.cy) &&
            (this.mode !== 'hotbag' || p.hasBag));
    }

    nearestRobberDist(o) {
        return Math.min(Infinity, ...this.players.filter((p) => p.team === 'robber' && !p.out)
            .map((p) => Math.abs(p.px - o.px) + Math.abs(p.py - o.py)));
    }

    hasRails(p) {
        return p.riding || p.passes > 0 || p.spec.trait === 'rails' || this.perks.has('dutch') || !!this.mission?.freeRails;
    }

    crossingIndex(x, y) {
        return this.map.crossings.findIndex((c) => c.x === x && c.y === y);
    }

    crossingClosed(x, y) {
        const i = this.crossingIndex(x, y);
        return i >= 0 && this.train.closed.has(i);
    }

    bridgeUp(x, y) {
        if (!this.ship) return false;
        const b = this.map.bridges.find((o) => o.y === y && (o.cells[0].x === x || o.cells[1].x === x));
        return !!b && !!b.up;
    }

    // --- money and heat -------------------------------------------------------

    // Pay a driver `amount`, times their combo, and add a link to the chain
    earn(p, amount, { links = 1, text = null } = {}) {
        this.link(p, links);
        const paid = Math.round(amount * p.mult * this.payRate / 5) * 5;
        if (this.mode === 'hotbag') p.score += paid;
        else p.carried += paid;
        this.emit('cash', { p: p.index, amount: paid, x: p.px, y: p.py, text, mult: p.mult });
        return paid;
    }

    link(p, n) {
        const before = p.mult;
        p.combo += n;
        p.comboTime = CONFIG.COMBO.WINDOW;
        this.run.bestCombo = Math.max(this.run.bestCombo, p.combo);
        if (p.mult > before) this.emit('combo', { p: p.index, mult: p.mult, x: p.px, y: p.py });
    }

    crime(heat) {
        if (this.mode === 'hotbag') return;
        this.heat += heat;
        const t = CONFIG.HEAT.THRESHOLDS;
        let stars = 0;
        while (stars < this.maxStars && this.heat >= t[stars + 1]) stars++;
        if (stars > this.stars) this.setStars(stars);
        this.refreshChase();
    }

    addStars(n) {
        const stars = Math.min(this.maxStars, this.stars + n);
        this.heat = Math.max(this.heat, CONFIG.HEAT.THRESHOLDS[stars]);
        if (stars !== this.stars) this.setStars(stars);
        this.refreshChase();
    }

    setStars(stars) {
        this.emit('stars', { from: this.stars, to: stars });
        this.stars = stars;
    }

    refreshChase() {
        if (this.stars === 0) return;
        this.chase = CONFIG.HEAT.CHASE_TIME;
        this.decay = 0;
        const p = this.targets()[0];
        if (p) this.police.lastKnown = { x: p.cx, y: p.cy };
    }

    coolDown(dt) {
        if (this.chase > 0) {
            const quiet = this.targets().some((p) => p.spec.trait === 'quiet') ? 1.35 : 1;
            const rate = (this.storm > 0 ? 2 : 1) * (this.perks.has('echo') ? 1.35 : 1) * quiet;
            this.chase -= dt * rate;
            const floor = CONFIG.HEAT.CHASE_TIME * CONFIG.HEAT.SPOTTED_FLOOR;
            if (this.chase < floor && this.police.spotted()) this.chase = floor;
            this.chase = Math.max(0, this.chase);
            this.decay = 0;
        } else if (this.stars > 0) {
            this.decay += dt;
            if (this.decay >= CONFIG.HEAT.STAR_DECAY) {
                this.decay = 0;
                this.heat = CONFIG.HEAT.THRESHOLDS[this.stars - 1];
                this.setStars(this.stars - 1);
            }
        } else {
            this.heat = Math.max(0, this.heat - dt * 0.05);
        }
    }

    // --- one tick -------------------------------------------------------------

    // inputs[i]: that driver's actions this tick, in order, as
    // { type: 'steer', dir } or { type: 'bomb' | 'rocket' | 'nitro' | 'stop' | 'push' | 'horn' }
    step(dt, inputs = []) {
        if (this.over) return;
        this.time += dt;
        this.countTime(dt);

        this.updateTrain(dt);
        this.updateShip(dt);
        this.updateWeather(dt);

        for (const p of this.players) {
            if (p.out) continue;
            const actions = p.bot ? botThink(this, p, dt) : inputs[p.index] ?? [];
            for (const a of actions) this.act(p, a);
            this.updatePlayer(p, dt);
        }
        this.police.update(dt);
        this.updateTraffic(dt);
        this.updateBombs(dt);
        this.updateRockets(dt);
        this.collisions(dt);
        this.coolDown(dt);
        this.mission?.update(dt);
        this.jobs?.update(dt);
        this.updateMode(dt);
    }

    countTime(dt) {
        const run = this.run;
        const ms = dt * 1000;
        run.survivedMs += ms;
        if (this.stars > 0) {
            run.chaseMs += ms;
            run.longestChaseMs = Math.max(run.longestChaseMs, run.chaseMs);
        } else {
            run.chaseMs = 0;
        }
        if (this.stars >= 5) run.fiveStarMs += ms;
    }

    // --- drivers --------------------------------------------------------------

    act(p, a) {
        if (p.air > 0 && a.type !== 'steer') return;
        switch (a.type) {
            case 'steer': return this.steer(p, a.dir);
            case 'bomb': return this.dropBomb(p);
            case 'rocket': return this.fireRocket(p);
            case 'nitro': return this.lightNitro(p);
            case 'stop': p.halted = !p.halted; return undefined;
            case 'horn': return this.honk(p);
            case 'push':
                if (p.fuel <= 0) {
                    p.push = Math.min(1, p.push + CONFIG.PUSH.PER_PRESS);
                    this.emit('push', { p: p.index, x: p.px, y: p.py, dir: p.dir });
                }
                return undefined;
            default: return undefined;
        }
    }

    steer(p, dir) {
        const slippery = this.map.isIce(p.x, p.y) && p.moving && p.spec.trait !== 'hover';
        const spin = p.steer(dir, this.time * 1000);
        // A turn asked for on the way into a crossing may mean the rails
        const next = { x: p.tx, y: p.ty };
        const after = { x: p.tx + DX[p.dir], y: p.ty + DY[p.dir] };
        if (this.crossingIndex(next.x, next.y) >= 0 || (!isOpposite(dir, p.dir) && this.crossingIndex(after.x, after.y) >= 0)) {
            p.railWish = this.time;
        }
        if (spin === 'uturn' && p.air <= 0 && !slippery) {
            p.reverse(dir);
            p.queue.clear();
        }
    }

    canDrive(p, dir) {
        const map = this.map;
        const x = p.x + DX[dir], y = p.y + DY[dir];
        const onRail = map.isRail(p.x, p.y);
        if (map.isRoad(x, y)) return true;
        if (!map.isRail(x, y) || !onRail) return false;
        // From plain track, just keep going; from a crossing, it takes a pass
        // and a turn that was meant for the rails
        if (this.crossingIndex(p.x, p.y) < 0) return true;
        if (p.riding && dir === p.dir) return true;
        return this.hasRails(p) && this.time - p.railWish < 1.3;
    }

    chooseTurn(p) {
        if (p.waiting || p.halted || p.air > 0) return null;
        if (p.fuel <= 0 && p.push <= 0) return null;
        const map = this.map;
        // The rails steer round the corners themselves
        if (map.isRail(p.x, p.y) && this.crossingIndex(p.x, p.y) < 0) {
            const on = DIRS.filter((d) => map.isRail(p.x + DX[d], p.y + DY[d]) && !isOpposite(d, p.dir));
            return on.includes(p.dir) ? p.dir : on[0] ?? oppositeOf(p.dir);
        }
        if (map.isIce(p.x, p.y) && p.spec.trait !== 'hover' && this.canDrive(p, p.dir)) {
            const wanted = p.queue.peek();
            if (wanted !== undefined && this.canDrive(p, wanted) && wanted !== p.dir) {
                this.emit('slide', { p: p.index, x: p.px, y: p.py });
            }
            return p.dir;
        }
        return p.pick((d) => this.canDrive(p, d));
    }

    speedOf(p) {
        let v = p.speed * (p.team === 'robber' || this.mode === 'hotbag' ? upgradeValue('engine', this.wallet.upgrades) : 1);
        if (p.fuel <= 0) return v * CONFIG.PUSH.SPEED;
        if (p.nitro > 0) v *= CONFIG.NITRO.SPEED;
        if (p.riding) v *= CONFIG.TRAIN.RAIL_SPEED;
        if (p.bump > 0) v *= 0.35;
        if (p.slow > 0) v *= 0.4;
        if (p.hasBag) v *= (p.held ?? 0) < CONFIG.HOTBAG.HEAD_START ? CONFIG.HOTBAG.DASH : CONFIG.HOTBAG.SLOW;
        if (this.mode === 'duel' && p.team === 'robber') v *= CONFIG.DUEL.EDGE;
        if (p.team === 'robber' && this.police?.heliOver(p)) v *= CONFIG.HELI.SLOW;
        return v;
    }

    updatePlayer(p, dt) {
        for (const k of ['invuln', 'nitro', 'bump', 'splash', 'slow']) p[k] = Math.max(0, p[k] - dt);
        p.push = Math.max(0, p.push - CONFIG.PUSH.DECAY * dt);
        if (p.comboTime > 0) {
            p.comboTime -= dt;
            if (p.comboTime <= 0) { p.comboTime = 0; p.combo = 0; }
        }
        if (p.team === 'cop') this.recharge(p, dt);

        if (p.air > 0) {
            this.fly(p, dt);
            return;
        }

        this.blockers(p);
        p.drive(dt, this.speedOf(p), () => {
            const dir = this.chooseTurn(p);
            if (dir !== null) this.entering(p, dir);
            return dir;
        }, () => this.arrive(p));
        this.blockers(p);

        if (p.moving) {
            const was = p.fuel;
            p.fuel = Math.max(0, p.fuel - CONFIG.FUEL.DRAIN * (p.riding ? CONFIG.FUEL.ON_RAILS : 1) * dt * (p.nitro > 0 ? 1.5 : 1));
            if (was > 0 && p.fuel === 0) this.emit('dry', { p: p.index });
        }
        this.atPads(p, dt);
        this.collect(p);
    }

    // Leaving a tile: boarding or leaving the rails happens here
    entering(p, dir) {
        const rail = this.map.isRail(p.x + DX[dir], p.y + DY[dir]);
        const crossing = this.crossingIndex(p.x + DX[dir], p.y + DY[dir]) >= 0;
        const fromCrossing = this.crossingIndex(p.x, p.y) >= 0;
        if (fromCrossing && rail && !crossing && !p.riding) {
            if (p.spec.trait !== 'rails' && !this.perks.has('dutch') && !this.mission?.freeRails) p.passes--;
            p.riding = true;
            this.run.railRides++;
            this.emit('rails', { p: p.index, on: true, x: p.px, y: p.py });
        } else if (p.riding && !rail) {
            p.riding = false;
            this.emit('rails', { p: p.index, on: false, x: p.px, y: p.py });
        }
        if (crossing && this.crossingClosed(p.x + DX[dir], p.y + DY[dir]) && !p.riding) {
            this.emit('barrier', { i: this.crossingIndex(p.x + DX[dir], p.y + DY[dir]), x: p.px, y: p.py });
            p.dashed = { i: this.crossingIndex(p.x + DX[dir], p.y + DY[dir]) };
        }
    }

    arrive(p) {
        const map = this.map;
        // Made it over ahead of the train
        if (p.dashed && map.isRoad(p.x, p.y) && !map.isRail(p.x, p.y)) {
            const c = map.crossings[p.dashed.i];
            const gap = map.rail.ahead(this.train.head, c.s);
            if (this.train.stopped === 0 && gap < 3.5) {
                this.earn(p, CONFIG.MONEY.BEAT_TRAIN, { links: 3, text: 'beatTrain' });
                this.run.trainsBeaten++;
            }
            p.dashed = null;
        }
        // A dry car stops at the first pump it reaches
        return p.fuel <= 0 && !!map.fuelAt(p.x, p.y);
    }

    // Things that bounce a car: roadblocks, a raised bridge, a parked train
    blockers(p) {
        if (!p.moving || p.air > 0) return;
        const rb = this.police?.roadblockAt(p.tx, p.ty);
        if (rb) {
            if (p.nitro > 0 && p.team === 'robber') {
                this.police.clearRoadblock(rb);
                this.emit('smash', { p: p.index, x: rb.x + 0.5, y: rb.y + 0.5, what: 'roadblock' });
                this.earn(p, CONFIG.MONEY.SMASH * 2, { links: 2 });
                this.cameraKick(p, 0.5);
            } else if (p.team === 'robber' || rb.life === undefined) {
                this.bounce(p);
                if (p.team === 'robber') this.ram(p, 1, null);
            }
            return;
        }
        if (this.bridgeUp(p.tx, p.ty) && !this.bridgeUp(p.x, p.y)) {
            if (p.nitro > 0) this.jumpBridge(p);
            else { this.bounce(p); this.emit('denied', { p: p.index, why: 'bridge' }); }
            return;
        }
        if (this.train.stopped > 0 && this.map.isRail(p.tx, p.ty) && !this.map.isRail(p.x, p.y) &&
            this.train.touching(p.tx + 0.5, p.ty + 0.5) >= 0) {
            this.bounce(p);
        }
    }

    bounce(p) {
        p.reverse(oppositeOf(p.dir));
        p.queue.clear();
        this.emit('bounce', { p: p.index, x: p.px, y: p.py });
    }

    cameraKick(p, amount) {
        this.emit('kick', { p: p.index, amount });
    }

    jumpBridge(p) {
        const dir = p.dir;
        let x = p.x, y = p.y;
        for (let i = 0; i < 3; i++) { x += DX[dir]; y += DY[dir]; }
        if (!this.map.isRoad(x, y)) { this.bounce(p); return; }
        this.launch(p, x, y, 0.75, 1.2);
        this.run.jumps++;
        this.earn(p, CONFIG.MONEY.BRIDGE_JUMP, { links: 4, text: 'bridgeJump' });
    }

    // Into the air, landing on (x, y) after `time`
    launch(p, x, y, time, height) {
        p.air = time;
        p.airPath = { x0: p.px, y0: p.py, x1: x + 0.5, y1: y + 0.5, time, height };
        p.queue.clear();
        this.emit('launch', { p: p.index, x: p.px, y: p.py });
    }

    fly(p, dt) {
        p.air = Math.max(0, p.air - dt);
        const { x0, y0, x1, y1, time } = p.airPath;
        const t = 1 - p.air / time;
        p.px = x0 + (x1 - x0) * t;
        p.py = y0 + (y1 - y0) * t;
        if (p.air > 0) return;
        p.teleport(Math.floor(x1), Math.floor(y1));
        p.airPath = null;
        p.riding = false;
        p.invuln = Math.max(p.invuln, 0.6);
        if (!this.canDrive(p, p.dir)) p.faceOpenRoad((d) => this.canDrive(p, d));
        this.emit('land', { p: p.index, x: p.px, y: p.py });
    }

    airHeight(p) {
        if (!(p.air > 0) || !p.airPath) return 0;
        const t = 1 - p.air / p.airPath.time;
        return 4 * p.airPath.height * t * (1 - t);
    }

    lightNitro(p) {
        if (p.nitros <= 0 || p.nitro > 0 || p.fuel <= 0 || p.halted || !p.moving) return;
        p.nitros--;
        p.nitro = CONFIG.NITRO.TIME * (p.spec.trait === 'longNitro' ? 1.5 : 1);
        this.emit('nitro', { p: p.index, x: p.px, y: p.py });
    }

    honk(p) {
        this.emit('horn', { p: p.index, x: p.px, y: p.py });
        p.honks = [...p.honks.filter((t) => this.time - t < 4), this.time];
        // Traffic gets out of the way, eventually
        for (const c of this.civilians) if (c.distTo(p) < 4) c.hurry = 2.5;
        if (p.honks.length >= 5) {
            p.honks = [];
            this.secret(p);
        }
    }

    // Five honks in the right place
    secret(p) {
        const spot = this.map.secret;
        if (spot && Math.hypot(p.px - spot.x - 0.5, p.py - spot.y - 0.5) < 3) this.emit('secret', { p: p.index, id: spot.id, x: spot.x + 0.5, y: spot.y + 0.5 });
    }

    recharge(p, dt) {
        p.regen += dt;
        if (p.regen < 7) return;
        p.regen = 0;
        if (p.nitros < 2) p.nitros++;
        if (p.bombs < 2) p.bombs++;
        p.fuel = this.tank(p);
    }

    // --- pads: safehouse and pumps ---------------------------------------------

    atPads(p, dt) {
        const { cx: x, cy: y } = p;
        if (this.map.isBase(x, y) && p.team === 'robber' && this.mode !== 'hotbag') {
            if (p.carried > 0) this.bankMoney(p);
            if (!p.home) {
                p.home = true;
                this.emit('home', { p: p.index });
            }
        } else {
            p.home = false;
        }

        const pump = this.map.fuelAt(x, y);
        if (!pump) { p.billed = 0; p.noCash = false; return; }
        const room = this.tank(p) - p.fuel;
        if (room <= 0.5) return;
        const parked = !p.moving;
        let want = 0;
        if (parked) want = CONFIG.FUEL.PUMP_RATE * dt;
        else if (p.splash <= 0 && Math.hypot(p.px - x - 0.5, p.py - y - 0.5) < 0.3) {
            want = CONFIG.FUEL.SPLASH;
            p.splash = CONFIG.FUEL.SPLASH_COOLDOWN;
        }
        if (want > 0) this.pumpGas(p, Math.min(room, want), parked);
    }

    // Fuel is paid for as it flows, in whole dollars, carried cash first. A
    // broke driver always gets a few free drops, so nobody is stranded.
    pumpGas(p, amount, parked) {
        const free = this.mode === 'hotbag' || p.team === 'cop';
        const funds = p.carried + this.wallet.bank - p.pumpOwed;
        let gas = free ? amount : Math.min(amount, Math.max(0, funds) / CONFIG.FUEL.PRICE);
        if (!free && gas <= 0) {
            if (p.fuel < 15 && parked) { gas = Math.min(amount, 15 - p.fuel); p.fuel += gas; }
            if (!p.noCash) { p.noCash = true; this.emit('denied', { p: p.index, why: 'cash' }); }
            return;
        }
        const wasDry = p.fuel <= 0;
        p.fuel += gas;
        if (wasDry && p.fuel > 0) p.halted = false;
        if (!free) {
            p.pumpOwed += gas * CONFIG.FUEL.PRICE;
            const due = Math.floor(p.pumpOwed + 1e-9);
            p.pumpOwed -= due;
            const fromCarried = Math.min(p.carried, due);
            p.carried -= fromCarried;
            this.wallet.bank -= Math.min(this.wallet.bank, due - fromCarried);
        }
        this.emit('pump', { p: p.index, x: p.px, y: p.py, splash: !parked, amount: Math.round(gas) });
    }

    bankMoney(p) {
        const amount = p.carried;
        p.carried = 0;
        this.wallet.bank += amount;
        this.run.banked += amount;
        this.run.biggestDeposit = Math.max(this.run.biggestDeposit, amount);
        this.chase = 0;
        if (this.perks.has('mags') && p.armor < this.armorCap(p)) p.armor++;
        if (this.perks.has('fuse') && p.bombs < this.bombCap()) p.bombs++;
        this.emit('bank', { p: p.index, amount, x: p.px, y: p.py });
        this.mission?.on('bank', { amount });
    }

    // Garage: only at the safehouse
    buy(p, track) {
        const pad = this.map.base.pad;
        if (Math.hypot(p.px - pad.x - 0.5, p.py - pad.y - 0.5) > CONFIG.GARAGE.REACH) return false;
        const before = this.tank(p);
        if (!purchase(this.wallet, track)) return false;
        p.fuel += this.tank(p) - before;
        this.emit('buy', { p: p.index, track });
        return true;
    }

    // --- pickups ----------------------------------------------------------------

    collect(p) {
        const { cx, cy } = p;
        const cells = [[cx, cy]];
        if (p.spec.trait === 'magnet') cells.push(...DIRS.map((d) => [cx + DX[d], cy + DY[d]]));
        for (const [x, y] of cells) {
            const item = this.pickups.get(key(x, y));
            if (item && this.take(p, item)) {
                this.pickups.delete(key(x, y));
                this.emit('pickup', { p: p.index, kind: item.type, x: x + 0.5, y: y + 0.5, combo: p.combo });
                if (item.type === 'coin' && this.countPickups((o) => o.type === 'coin') < this.rules.coins - 6) this.coinRun();
                if (isPower(item.type) && this.countPickups((o) => isPower(o.type)) < CONFIG.PICKUPS.POWER_COUNT) this.powerUp();
            }
        }
    }

    // False leaves it on the road (full up, or not for this driver)
    take(p, item) {
        const cop = p.team === 'cop';
        const M = CONFIG.MONEY;
        switch (item.type) {
            case 'coin': case 'bag': case 'gold':
                if (cop) return false;
                this.earn(p, item.type === 'coin' ? M.COIN : item.type === 'bag' ? M.BAG : M.GOLD, { links: item.type === 'coin' ? 1 : 2 });
                this.crime(item.type === 'coin' ? CONFIG.HEAT.COIN : 1);
                if (p.spec.trait === 'crumbs' && item.type === 'coin') p.fuel = Math.min(this.tank(p), p.fuel + 1.5);
                if (item.type === 'gold') { this.run.gold++; this.mission?.on('gold'); }
                return true;
            case 'loose':
                if (cop) return false;
                p.carried += item.value;
                this.emit('cash', { p: p.index, amount: item.value, x: p.px, y: p.py, mult: 1 });
                return true;
            case 'crate':
                if (cop) return false;
                this.crime(1.5);
                this.earn(p, 100, { links: 2 });
                this.mission?.on('crate');
                return true;
            case 'bomb':
                if (cop || p.bombs >= this.bombCap()) return false;
                p.bombs++;
                return true;
            case 'rocket':
                if (cop || p.rockets >= this.rocketCap()) return false;
                p.rockets++;
                return true;
            case 'nitro':
                if (p.nitros >= CONFIG.PICKUPS.MAX_NITRO) return false;
                p.nitros++;
                return true;
            case 'armor':
                if (cop || p.armor >= this.armorCap(p)) return false;
                p.armor++;
                p.dents = Math.max(0, p.dents - 1);
                return true;
            case 'pass':
                if (cop || p.passes >= 2 || p.spec.trait === 'rails' || this.perks.has('dutch')) return false;
                p.passes++;
                return true;
            case 'life':
                if (cop || this.mode === 'hotbag' || p.lives >= CONFIG.PLAYER.MAX_LIVES) return false;
                p.lives++;
                return true;
            default: return true;
        }
    }

    // Scatter `n` pickups on road tiles around a point
    scatter(type, px, py, n, extra) {
        const spots = this.map.roadCells().filter(({ x, y }) => this.freeForPickup(x, y))
            .map((c) => ({ ...c, d: Math.hypot(c.x + 0.5 - px, c.y + 0.5 - py) }))
            .sort((a, b) => a.d - b.d).slice(0, n * 2 + 2);
        this.rng.shuffle(spots);
        for (const c of spots.slice(0, n)) {
            this.addPickup(type, c.x, c.y, extra);
            this.emit('toss', { kind: type, x0: px, y0: py, x: c.x + 0.5, y: c.y + 0.5 });
        }
    }

    // --- weapons ------------------------------------------------------------------

    dropBomb(p) {
        const { cx: x, cy: y } = p;
        if (p.bombs <= 0) { this.emit('denied', { p: p.index, why: 'empty' }); return; }
        if (p.team === 'cop') {
            // The cop's bombs are roadblocks, laid behind
            const b = p.behind();
            if (this.map.isRoad(b.x, b.y) && this.police.addRoadblock(b.x, b.y, p.dir, 14)) p.bombs--;
            return;
        }
        if (this.bombs.some((b) => b.x === x && b.y === y)) return;
        p.bombs--;
        this.bombs.push({ id: this.nextId++, x, y, fuse: CONFIG.BOMB.FUSE, owner: p.index });
        this.emit('bombDrop', { x: x + 0.5, y: y + 0.5 });
    }

    updateBombs(dt) {
        for (const b of [...this.bombs]) {
            b.fuse -= dt;
            const hit = this.police.units.some((u) => u.cx === b.x && u.cy === b.y) ||
                (this.train.v > 0 && this.map.isRail(b.x, b.y) && this.train.touching(b.x + 0.5, b.y + 0.5) >= 0);
            if (b.fuse > 0 && !hit) continue;
            this.bombs.splice(this.bombs.indexOf(b), 1);
            this.blast(b.x + 0.5, b.y + 0.5, this.perks.has('fuse') ? CONFIG.BOMB.PERK_RADIUS : CONFIG.BOMB.RADIUS, this.players[b.owner], 2);
        }
    }

    blast(px, py, radius, owner, power = 1) {
        this.emit('explosion', { x: px, y: py, radius });
        const hit = this.police.units.filter((u) => Math.hypot(u.px - px, u.py - py) <= radius);
        for (const u of hit) this.wreckBy(owner, u, power, 'blast');
        for (const c of [...this.civilians]) {
            if (Math.hypot(c.px - px, c.py - py) <= radius) this.smashCivilian(c, null);
        }
        for (const r of [...this.police.roadblocks]) {
            if (Math.hypot(r.x + 0.5 - px, r.y + 0.5 - py) <= radius) this.police.clearRoadblock(r);
        }
        const wagon = this.train.touching(px, py, 0.9);
        if (wagon >= 0) this.hitTrain(owner, wagon, power);
        if (this.mode === 'hotbag') {
            for (const p of this.players) {
                if (p !== owner && Math.hypot(p.px - px, p.py - py) <= radius) this.dropBag(p);
            }
        }
        this.mission?.on('blast', { x: px, y: py, radius });
    }

    // Damage a unit and credit the driver who did it
    wreckBy(p, u, power, cause, pay = CONFIG.MONEY.TAKEDOWN) {
        if (!this.police.damage(u, power, cause)) return false;
        this.run.policeDestroyed++;
        if (p) {
            if (cause === 'train') this.run.railroaded++;
            this.earn(p, pay, { links: 3, text: cause === 'train' ? 'railroaded' : cause === 'outplayed' ? 'outplayed' : 'takedown' });
            this.crime(1.5);
        }
        return true;
    }

    fireRocket(p) {
        if (p.rockets <= 0) { this.emit('denied', { p: p.index, why: 'empty' }); return; }
        p.rockets--;
        // With the chopper overhead the rocket goes for that
        if (this.police.heliOver(p)) {
            this.emit('rocketUp', { x: p.px, y: p.py });
            this.police.downHeli();
            this.run.policeDestroyed++;
            this.earn(p, CONFIG.MONEY.HELI, { links: 5, text: 'heli' });
            return;
        }
        this.rockets.push({ id: this.nextId++, px: p.px, py: p.py, dir: p.dir, gone: 0, owner: p.index });
        this.emit('rocket', { x: p.px, y: p.py });
    }

    updateRockets(dt) {
        for (const r of [...this.rockets]) {
            const owner = this.players[r.owner];
            let left = CONFIG.ROCKET.SPEED * dt;
            while (left > 0 && this.rockets.includes(r)) {
                const step = Math.min(0.25, left);
                left -= step;
                r.px += DX[r.dir] * step;
                r.py += DY[r.dir] * step;
                r.gone += step;
                const x = Math.floor(r.px), y = Math.floor(r.py);
                const wagon = this.train.touching(r.px, r.py, 0.45);
                const target = this.police.units.some((u) => Math.hypot(u.px - r.px, u.py - r.py) < 0.5) ||
                    this.police.roadblockAt(x, y) || wagon >= 0 ||
                    (this.van && Math.hypot(this.van.px - r.px, this.van.py - r.py) < 0.5) ||
                    (this.mode === 'hotbag' && this.players.some((p) => p !== owner && Math.hypot(p.px - r.px, p.py - r.py) < 0.5));
                const wall = !this.map.isRoad(x, y) && !this.map.isRail(x, y);
                if (target || wall || r.gone > CONFIG.ROCKET.RANGE) {
                    this.rockets.splice(this.rockets.indexOf(r), 1);
                    this.blast(r.px, r.py, 0.9, owner, 1);
                    if (this.van && Math.hypot(this.van.px - r.px, this.van.py - r.py) < 0.9) this.hitVan(owner);
                }
            }
        }
    }

    // --- the train ------------------------------------------------------------------

    updateTrain(dt) {
        const train = this.train;
        const { arrived, left } = train.update(dt);
        if (arrived) this.emit('trainIn', {});
        if (left) this.emit('trainOut', {});
        if (train.boss && !train.dead && train.v > 1) {
            this.barrelIn = (this.barrelIn ?? 6) - dt;
            if (this.barrelIn <= 0 && this.players.some((p) => p.riding && train.rail.ahead(train.rail.nearest(p.px, p.py).s, train.tail) < 14)) {
                this.barrelIn = CONFIG.BOSS.BARREL_EVERY;
                const at = train.rail.at(train.tail - 0.8);
                this.barrels.push({ id: this.nextId++, px: at.x, py: at.y, life: CONFIG.BOSS.BARREL_LIFE });
                this.emit('barrel', { x: at.x, y: at.y });
            }
        }
        for (const b of [...this.barrels]) {
            b.life -= dt;
            if (b.life <= 0) this.barrels.splice(this.barrels.indexOf(b), 1);
        }
    }

    // Knock loot loose, or hurt Vane's train
    hitTrain(p, wagon, power) {
        const train = this.train;
        if (train.dead) return;
        const at = train.bodies()[wagon] ?? train.bodies()[train.wagons.length - 1];
        this.emit('trainHit', { x: at.x, y: at.y, wagon });
        if (train.boss) {
            if ((train.mercy ?? 0) > this.time) return;
            train.mercy = this.time + CONFIG.BOSS.MERCY;
            train.hp = Math.max(0, train.hp - power);
            this.scatter('gold', at.x, at.y, 1);
            if (train.hp === 0) {
                train.dead = true;
                this.barrels = [];
                // Nobody should have to push the car to the last platform
                for (const o of this.players) o.fuel = this.tank(o);
                this.emit('bossDown', { x: at.x, y: at.y });
                this.scatter('gold', at.x, at.y, 10);
                this.mission?.on('boss');
            }
            return;
        }
        const n = Math.min(train.loot, power + 1);
        if (n <= 0) { this.emit('denied', { p: p?.index ?? 0, why: 'trainEmpty' }); return; }
        train.loot -= n;
        this.scatter('gold', at.x, at.y, n);
        if (p) { this.link(p, 2); this.crime(1.5); }
        this.run.trainHits++;
    }

    trainContact(p) {
        const train = this.train;
        // Riding up behind the guard's van is a shunt, not a crash
        if (p.riding || (this.map.isRail(p.cx, p.cy) && this.crossingIndex(p.cx, p.cy) < 0)) {
            const s = train.rail.nearest(p.px, p.py).s;
            const gap = train.rail.ahead(s, train.tail);
            const a = train.rail.at(s).angle;
            const forwards = Math.cos(a) * DX[p.dir] + Math.sin(a) * DY[p.dir] > 0;
            const inTail = train.rail.ahead(train.tail, s) < 0.9;
            if (forwards && (gap < 0.75 || inTail)) {
                if (p.bump <= 0) {
                    p.bump = train.boss ? CONFIG.BOSS.BUMP : CONFIG.TRAIN.BUMP_TIME;
                    this.emit('shunt', { p: p.index, x: p.px, y: p.py });
                    this.hitTrain(p, train.wagons.length - 1, p.nitro > 0 ? 2 : 1);
                }
                // Hold it off the buffers, and let a parked train be a wall
                if (inTail || train.v < 0.5) {
                    p.reverse(oppositeOf(p.dir));
                    p.queue.clear();
                }
                return;
            }
        }
        if (train.touching(p.px, p.py) < 0) return;
        if (train.v < 0.5) return;
        if (p.invuln > 0) return;
        this.emit('trainStrike', { x: p.px, y: p.py });
        this.bust(p, 'train');
    }

    // --- traffic, hazards, weather --------------------------------------------------

    civMove(c, d) {
        const x = c.x + DX[d], y = c.y + DY[d];
        return this.map.isRoad(x, y) && !this.map.isBase(x, y) && !this.crossingClosed(x, y) && !this.bridgeUp(x, y) &&
            !this.police.roadblockAt(x, y);
    }

    updateTraffic(dt) {
        for (const c of this.civilians) {
            c.hurry = Math.max(0, (c.hurry ?? 0) - dt);
            c.drive(dt, c.speed * (c.hurry > 0 ? 2 : 1), () => roamPick(this.rng, c, (d) => this.civMove(c, d)));
        }
        if (this.civilians.length < this.rules.civilians && this.rng.chance(dt * 0.3)) this.spawnCivilian();

        for (const m of [...this.devils, ...this.lights]) {
            m.drive(dt, m.speed, () => roamPick(this.rng, m, (d) => this.map.isRoad(m.x + DX[d], m.y + DY[d])));
        }

        if (this.mode === 'story' || this.mode === 'line') {
            if (!this.courier) {
                this.courierIn -= dt;
                if (this.courierIn <= 0) this.courier = this.roamer('courier', CONFIG.COURIER.SPEED, 12);
            } else {
                const c = this.courier;
                c.drive(dt, c.speed, () => roamPick(this.rng, c, (d) => this.civMove(c, d)));
            }
        }
        if (this.van) this.driveVan(dt);
    }

    // The prison van runs for it once it sees you
    driveVan(dt) {
        const v = this.van;
        v.mercy = Math.max(0, v.mercy - dt);
        const near = this.targets().find((p) => p.distTo(v) < 5);
        v.drive(dt, near ? 2.75 : 1.9, () => {
            const open = DIRS.filter((d) => this.civMove(v, d));
            if (open.length === 0) return null;
            if (!near) return roamPick(this.rng, v, (d) => open.includes(d));
            const score = (d) => Math.hypot(v.x + DX[d] * 2 + 0.5 - near.px, v.y + DY[d] * 2 + 0.5 - near.py);
            const onward = open.filter((d) => !isOpposite(d, v.dir));
            return (onward.length ? onward : open).sort((a, b) => score(b) - score(a))[0];
        });
    }

    hitVan(p) {
        const v = this.van;
        if (!v || v.mercy > 0) return;
        v.hp--;
        v.mercy = 1.1;
        this.emit('clang', { x: v.px, y: v.py });
        this.crime(2);
        if (v.hp > 0) return;
        this.van = null;
        this.emit('wreck', { kind: 'van', x: v.px, y: v.py, dir: v.dir, cause: 'ram' });
        this.earn(p, CONFIG.MONEY.TAKEDOWN * 2, { links: 4 });
        this.mission?.on('van', { p });
    }

    updateShip(dt) {
        const s = this.ship;
        if (!s) return;
        if (s.wait > 0) {
            s.wait -= dt;
            if (s.wait <= 0) { s.y = -6; this.emit('shipIn', {}); }
        } else {
            s.y += CONFIG.SHIP.SPEED * dt;
            if (s.y > this.map.size + 4) { s.wait = CONFIG.SHIP.GAP; s.y = -6; }
        }
        for (const b of this.map.bridges) {
            const near = s.wait <= 0 && b.y - s.y < CONFIG.SHIP.LIFT_DIST + 1.5 && s.y - b.y < CONFIG.SHIP.LIFT_DIST - 0.5;
            if (near === !!b.up) continue;
            const everyone = [...this.players, ...(this.police?.units ?? []), ...this.civilians, ...(this.courier ? [this.courier] : []), ...(this.van ? [this.van] : [])];
            const busy = everyone.some((m) => b.cells.some((c) => (m.x === c.x && m.y === c.y) || (m.tx === c.x && m.ty === c.y)));
            if (near && busy) continue; // wait for the deck to clear
            b.up = near;
            this.emit('bridge', { y: b.y, up: near, x: b.cells[0].x + 1 });
        }
    }

    updateWeather(dt) {
        if (!this.rules.storms) return;
        if (this.storm > 0) {
            this.storm -= dt;
            if (this.storm <= 0) { this.storm = 0; this.stormIn = CONFIG.STORM.EVERY; this.emit('stormOver', {}); }
        } else {
            this.stormIn -= dt;
            if (this.stormIn <= 0) { this.storm = CONFIG.STORM.TIME; this.emit('storm', {}); }
        }
    }

    smashCivilian(c, p) {
        this.civilians.splice(this.civilians.indexOf(c), 1);
        this.emit('smash', { p: p?.index, x: c.px, y: c.py, dir: p?.dir ?? c.dir, what: 'civilian', look: c.look });
        if (!p) return;
        this.run.smashed++;
        this.earn(p, CONFIG.MONEY.SMASH * (p.spec.trait === 'fares' ? 4 : 1), { links: 1 });
        if (p.team === 'robber') this.crime(0.34);
    }

    // --- collisions -----------------------------------------------------------------

    collisions(dt) {
        // The train flattens anything it meets
        for (const u of [...this.police.units]) {
            if (this.train.v > 0.5 && this.train.touching(u.px, u.py, 0.55) >= 0) {
                const p = this.targets().find((o) => o.distTo(u) < 9);
                this.emit('trainStrike', { x: u.px, y: u.py });
                this.wreckBy(p, u, 9, 'train', CONFIG.MONEY.RAILROADED);
            }
        }
        for (const d of this.devils) {
            for (const u of [...this.police.units]) if (u.distTo(d) < 0.7) this.wreckBy(null, u, 9, 'devil');
        }
        const crash = this.police.outplayed();
        if (crash) {
            this.wreckBy(null, crash.a, 9, 'outplayed');
            this.wreckBy(crash.p, crash.b, 9, 'outplayed', CONFIG.MONEY.OUTPLAYED);
            this.run.outplayed++;
        }

        for (const p of this.players) {
            if (p.out || p.air > 0) continue;
            this.trainContact(p);
            if (p.out || p.air > 0 || this.over) continue;
            for (const c of [...this.civilians]) if (p.distTo(c) < 0.55) this.smashCivilian(c, p);
            this.hazards(p, dt);
            if (p.team !== 'robber') continue;
            if (this.courier && p.distTo(this.courier) < 0.6) this.robCourier(p);
            if (this.van && p.distTo(this.van) < 0.65) this.hitVan(p);
            this.contactPolice(p);
        }
    }

    hazards(p, dt) {
        for (const d of this.devils) {
            if (p.distTo(d) < 0.65 && p.spec.trait !== 'hover' && p.invuln <= 0) {
                const near = this.map.roadCells().filter((c) => {
                    const dist = Math.hypot(c.x - p.cx, c.y - p.cy);
                    return dist > 4 && dist < 9 && !this.map.isRail(c.x, c.y) && !this.map.isPad(c.x, c.y);
                });
                const to = this.rng.pick(near);
                this.launch(p, to.x, to.y, CONFIG.DEVIL.AIR, 3.4);
                this.emit('thrown', { p: p.index });
                return;
            }
        }
        for (const b of [...this.barrels]) {
            if (Math.hypot(b.px - p.px, b.py - p.py) > 0.6) continue;
            this.barrels.splice(this.barrels.indexOf(b), 1);
            this.emit('explosion', { x: b.px, y: b.py, radius: 0.6 });
            if (p.nitro > 0) continue;
            // It throws you back down the line; it never costs a life
            p.slow = 0.9;
            p.combo = 0;
            if (p.armor > 0) p.armor--;
            this.emit('ram', { p: p.index, x: p.px, y: p.py });
        }
        if (this.lights.some((l) => p.distTo(l) < CONFIG.SEARCHLIGHT.RADIUS) && p.team === 'robber' && this.mode !== 'hotbag') {
            if ((p.lit = (p.lit ?? 0) + dt) > 0.5) {
                if (!p.caughtInLight) this.emit('searchlight', { p: p.index });
                p.caughtInLight = true;
                this.crime(dt * 1.2);
            }
        } else { p.lit = 0; p.caughtInLight = false; }
    }

    robCourier(p) {
        const c = this.courier;
        this.courier = null;
        this.courierIn = CONFIG.COURIER.RESPAWN;
        this.run.diamondsStolen++;
        this.emit('courier', { p: p.index, x: c.px, y: c.py });
        this.earn(p, CONFIG.MONEY.COURIER, { links: 3 });
        this.addStars(CONFIG.COURIER.STARS);
    }

    contactPolice(p) {
        // A human cop bumps like any other unit
        for (const cop of this.players) {
            if (cop.team !== 'cop' || cop.air > 0 || p.distTo(cop) > 0.6 || p.invuln > 0 || this.map.isBase(p.cx, p.cy)) continue;
            cop.slow = 1;
            cop.score++;
            this.ram(p, 1, cop);
        }
        if (this.stars === 0 && this.mode !== 'hotbag') return;
        if (this.map.isBase(p.cx, p.cy)) return;
        for (const u of [...this.police.units]) {
            const d = p.distTo(u);
            if (d < 0.6) {
                u.grazed = this.time + 2;
                if (p.nitro > 0) {
                    this.wreckBy(p, u, 2, 'ram');
                    this.cameraKick(p, 0.6);
                } else if (p.invuln <= 0 && u.stun <= 0) {
                    u.stun = CONFIG.POLICE.STUN;
                    this.ram(p, 1, u);
                }
            } else if (d < 1.15 && u.siren && u.stun <= 0 && p.moving && this.time > (u.grazed ?? 0)) {
                u.near = true;
            } else if (u.near && d > 1.35 && d < 3) {
                u.near = false;
                u.grazed = this.time + 2.5;
                this.run.nearMisses++;
                this.earn(p, CONFIG.MONEY.NEAR_MISS, { links: 2, text: 'nearMiss' });
                p.nitroMeter += CONFIG.NITRO.METER_NEAR_MISS;
                if (p.nitroMeter >= 1) {
                    p.nitroMeter = 0;
                    if (p.nitros < CONFIG.PICKUPS.MAX_NITRO) { p.nitros++; this.emit('nitroFull', { p: p.index }); }
                }
            }
        }
    }

    // A hit the armor may soak
    ram(p, amount, by) {
        if (p.invuln > 0) return;
        if (this.mode === 'hotbag') { this.dropBag(p); return; }
        if (amount > p.armor) { this.bust(p, by ? 'police' : 'crash'); return; }
        p.armor -= amount;
        p.dents += amount;
        p.invuln = CONFIG.PLAYER.MERCY;
        p.combo = Math.floor(p.combo / 2);
        this.emit('ram', { p: p.index, x: p.px, y: p.py });
    }

    // The end of a life. Half of what you carried spills where you went down.
    bust(p, reason) {
        const lost = p.carried;
        p.carried = 0;
        this.emit('bust', { p: p.index, x: p.px, y: p.py, dir: p.dir, reason, lost });
        const spill = Math.floor(lost / 2 / 50) * 50;
        if (spill >= 100) this.scatter('loose', p.px, p.py, 1, { value: spill });
        if (this.mode === 'hotbag') this.dropBag(p);
        p.lives--;
        p.combo = 0;
        p.comboTime = 0;
        p.nitro = 0;
        p.riding = false;
        p.dents = 0;
        p.armor = this.startArmor();
        this.run.busts++;
        this.run.chaseMs = 0;

        const partners = this.players.filter((o) => o !== p && o.team === 'robber' && !o.out);
        if (p.lives <= 0) {
            p.out = true;
            if (partners.length === 0) {
                this.finish(this.mode === 'duel' ? 'cops' : 'busted', { reason });
                return;
            }
        }
        const pad = this.map.base.pad;
        p.teleport(pad.x, pad.y);
        p.queue.clear();
        p.halted = false;
        p.waiting = true;
        p.fuel = this.tank(p);
        p.invuln = CONFIG.PLAYER.INVULN;
        p.faceOpenRoad((d) => this.canDrive(p, d));
        // The street clears, unless a partner is still out there
        if (partners.length === 0) {
            this.chase = 0;
            this.heat = 0;
            this.stars = 0;
            this.police.standDown();
        }
        this.mission?.on('bust');
    }

    // --- modes ------------------------------------------------------------------------

    updateMode(dt) {
        if (this.mode === 'line') this.lineBoarding();
        if (this.clock === undefined) return;
        this.clock = Math.max(0, this.clock - dt);
        if (this.mode === 'duel') {
            if (this.wallet.bank >= CONFIG.DUEL.GOAL) this.finish('robbers');
            else if (this.clock === 0) this.finish('cops', { reason: 'time' });
        } else if (this.mode === 'hotbag') {
            this.updateBag(dt);
            const best = [...this.players].sort((a, b) => b.score - a.score)[0];
            if (best.score >= CONFIG.HOTBAG.GOAL || this.clock === 0) this.finish('win', { winner: best.index });
        }
    }

    updateBag(dt) {
        const holder = this.players.find((p) => p.hasBag);
        if (!holder) {
            if (!this.bag) this.bag = this.spotAway(8);
            const p = this.players.find((o) => o.air <= 0 && (o.bagLock ?? 0) < this.time && Math.hypot(o.px - this.bag.x - 0.5, o.py - this.bag.y - 0.5) < 0.6);
            if (p) this.giveBag(p);
            return;
        }
        holder.score += CONFIG.HOTBAG.RATE * dt;
        // The longer it's held, the more the police care
        holder.held = (holder.held ?? 0) + dt;
        const stars = Math.min(4, 1 + Math.floor(holder.held / 8));
        if (stars !== this.stars) this.setStars(stars);
        this.chase = CONFIG.HEAT.CHASE_TIME;
        for (const p of this.players) {
            if (p === holder || p.air > 0 || holder.invuln > 0 || (p.bagLock ?? 0) > this.time || p.distTo(holder) > 0.65) continue;
            holder.hasBag = false;
            holder.bagLock = this.time + 1.5;
            holder.slow = 0.8;
            this.giveBag(p);
            return;
        }
    }

    giveBag(p) {
        this.bag = null;
        p.hasBag = true;
        p.held = 0;
        p.invuln = CONFIG.HOTBAG.HEAD_START;
        this.emit('bag', { p: p.index, x: p.px, y: p.py });
    }

    dropBag(p) {
        p.slow = 1.2;
        p.invuln = 1.2;
        this.emit('ram', { p: p.index, x: p.px, y: p.py });
        if (!p.hasBag) return;
        p.hasBag = false;
        p.bagLock = this.time + 1;
        const c = this.map.isRoad(p.cx, p.cy) ? { x: p.cx, y: p.cy } : this.spotAway(4);
        this.bag = { x: c.x, y: c.y };
        this.setStars(0);
        this.chase = 0;
    }

    fare() {
        return CONFIG.LINE.FARE + CONFIG.LINE.FARE_STEP * (this.legs ?? 0);
    }

    // Standing on the platform with the train in
    boarding() {
        if (this.train.stopped <= 0 || this.train.dead) return null;
        const pad = this.map.station.pad;
        return this.players.find((p) => p.team === 'robber' && !p.out && p.cx === pad.x && p.cy === pad.y) ?? null;
    }

    lineBoarding() {
        const p = this.boarding();
        if (!p) { this.fareHint = false; return; }
        const bank = this.wallet.bank + p.carried;
        if (bank < this.fare()) {
            if (!this.fareHint) { this.fareHint = true; this.emit('denied', { p: p.index, why: 'fare' }); }
            return;
        }
        if (p.carried > 0) this.bankMoney(p);
        this.wallet.bank -= this.fare();
        this.finish('cleared', { p: p.index });
    }

    finish(result, extra = {}) {
        if (this.over) return;
        this.over = { result, ...extra };
        this.emit('over', { result, bank: this.wallet.bank, ...extra });
    }
}

function isPower(type) {
    return CONFIG.PICKUPS.WEIGHTS.some(([t]) => t === type);
}


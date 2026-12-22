import { Car } from './Car';
import { COLLECTIBLE_TYPES as TYPE } from './Collectible';
import { InputManager } from '../managers/InputManager';
import { DIRECTIONS, TILE_SIZE } from '../constants';
import { CONFIG } from '../config';
import { oppositeOf } from '../turnQueue';
import { at, carTexture, distance } from '../campaign';
import { RailRush } from '../sideB';
import { CloseCalls, Horn, Streak, cashOut, crossingThreat, passPump } from '../street';
import { CarTrail, floatText, rearVector, smokePuff, sparkBurst } from '../fx';
import { sfx } from '../audio/sound';
import { money, UI_COLORS } from '../ui/ui';
import { controlHint } from '../ui/touchControls';
import { t } from '../i18n';

const PICKUPS = {
    [TYPE.BOMB]: ['pickupBomb', 'powerUp', 'white'],
    [TYPE.REPAIR]: ['repair', 'powerUp', 'green'],
    [TYPE.LIFE]: ['addLife', 'life', 'red'],
    [TYPE.NITRO]: ['pickupNitro', 'powerUp', 'cyan'],
    [TYPE.ROCKET]: ['pickupRocket', 'powerUp', 'orange'],
    [TYPE.RAIL_PASS]: ['pickupRailPass', 'ticket', 'purple'],
};

// The controls, vehicle and street interactions of one driver. The scene
// advances shared objects (police, train, projectiles) exactly once per frame.
export class Driver {
    constructor(scene, state, index) {
        this.scene = scene;
        this.state = state;
        this.index = index;
        this.map = scene.mapManager;
        this.rail = scene.railManager;
        this.color = index === 0 ? 0x54f3ff : 0xffc346;
        this.streak = new Streak();
        this.rush = new RailRush();
        this.detour = null;
        this.horn = new Horn();
        this.closeCalls = new CloseCalls();
        this.pumpBill = this.pumpTick = this.lastStars = this.skidCooldown = this.straight = 0;
        this.nearGate = null;
        this.lastGate = null;
        this.pumpStopArmed = this.dryWarned = this.noCashShown = false;
        this.lastDirection = DIRECTIONS.DOWN;
        this.honked = false;
        this.nextTaunt = 0;
        const { x, y } = this.map.base.pad;
        this.car = new Car(scene, x, y, this.map, {
            textureKey: carTexture(state.car, scene.run.progress),
            avoidsBlocked: false, autoCorner: true,
            brakeAt: (tx, ty) => this.brakeAt(tx, ty),
            passable: (tx, ty, car) => this.passable(tx, ty, car),
            trackFollow: car => this.rail.trackDirection(car),
            railPath: (t, car) => this.rail.railPose(car, t),
            diagonalFrames: [4, 5, 6, 7],
        });
        this.resetCar();
        this.trail = new CarTrail(scene, this.car);
        this.input = new InputManager(scene, index, scene.split, () => scene.openGarage(this), () => scene.pauseRun());
    }

    get atHome() { return this.map.isBasePad(this.landed.x, this.landed.y); }

    resetCar() {
        const { x, y } = this.map.base.pad;
        const c = this.car;
        c.gridX = c.targetX = x;
        c.gridY = c.targetY = y;
        c.isMoving = c.halted = c.stalled = false;
        c.moveTimer = 0;
        c.direction = DIRECTIONS.DOWN;
        c.turnQueue.clear();
        c.reverseTap.reset();
        c.waitingForInput = true;
        c.updatePosition(0);
        this.landed = { x, y };
        this.rush.leave();
        this.detour = null;
        this.lastGate = this.nearGate = this.arrival = this.danger = this.retreat = null;
        this.straight = 0;
        this.state.fuel = this.state.maxFuel;
        this.pumpStopArmed = false;
    }

    passable(x, y, car) {
        if (this.rail.isStoppedTrainAt(x, y)) return false;
        const along = this.rail.areLoopNeighbours(car.gridX, car.gridY, x, y);
        if (this.map.isRail(car.gridX, car.gridY) && !this.map.isRoad(car.gridX, car.gridY)) return along;
        if (this.map.isRoad(x, y)) return true;
        return this.map.isCrossing(car.gridX, car.gridY) && along && this.state.canBoardRails();
    }

    brakeAt(x, y) {
        // A mid-tile U-turn swaps both endpoints for interpolation. Only a
        // completed move should collect its loot or count towards a job.
        this.arrival = { x, y };
        if (this.retreat != null) {
            this.car.direction = this.retreat;
            this.car.updatePosition(0);
            this.retreat = null;
            return true;
        }
        if (this.map.isBasePad(x, y)) return true;
        if (this.detour === 'record' && at(this.scene.sideB.spot, x, y)) return true;
        if (this.detour === 'station' && this.map.isStationPad(x, y)) return true;
        if (this.detour === 'fuel' && at(this.pumpTarget, x, y)) return true;
        const goal = this.scene.job.goal;
        if (at(goal, x, y) && ['tower', 'vault', 'tape', 'recover'].includes(goal.type)) return true;
        if (this.map.getFuelStationAt(x, y) && (this.pumpStopArmed || this.state.isOutOfFuel())) {
            this.pumpStopArmed = false;
            return true;
        }
        return false;
    }

    tell(message) { this.scene.notify(message, this.index); }

    popup(text, color = 'gold') {
        const v = this.car.visual;
        floatText(this.scene, v.x, v.y - 6, text, UI_COLORS[color]);
    }

    prize(value, heat = 0) {
        this.state.carried += value;
        if (heat) {
            this.state.heat += heat;
            this.state.recomputeStars();
            this.chase();
        }
        if (value) this.popup('+' + money(value));
    }

    chase() {
        this.state.refreshChase();
        this.scene.policeManager.onChaseEvent(this);
    }

    handleInput() {
        const { car, state, scene } = this;
        this.honked = false;
        for (const action of this.input.drainInputs()) {
            if (typeof action === 'number') {
                // From the garage even a sideways first tap should pull out
                // onto the main road, keeping that turn for the first junction.
                if (car.waitingForInput || (this.atHome && !car.isMoving)) {
                    car.direction = DIRECTIONS.DOWN;
                    car.turnQueue.clear();
                    car.waitingForInput = car.halted = false;
                    if (action === DIRECTIONS.UP || action === DIRECTIONS.DOWN) continue;
                }
                this.retreat = null;
                car.enqueueTurn(action);
            } else if (action === 'gps') {
                scene.navigation.cycle(this);
            } else if (action === 'bomb') {
                scene.weapons.drop(this);
            } else if (action === 'rocket') {
                scene.weapons.fire(this);
            } else if (action === 'stop') {
                if (car.waitingForInput || (this.atHome && !car.isMoving)) {
                    car.direction = DIRECTIONS.DOWN;
                    car.halted = car.waitingForInput = false;
                } else if (this.danger?.steps === 1 && car.isMoving && !car.halted) {
                    // The lock light is already red. Stop on the approach
                    // instead of rolling to a dead stop on the tracks.
                    this.retreat = car.direction;
                    car.performUturn(oppositeOf(car.direction));
                    car.halted = true;
                    sfx('skid');
                } else {
                    this.retreat = null;
                    car.halted = !car.halted;
                }
            } else if (action === 'pump') {
                this.pumpStopArmed = !this.pumpStopArmed;
                if (this.pumpStopArmed) this.tell(t('toast.pumpArmed'));
            } else if (action === 'nitro' && !car.waitingForInput && state.useNitro()) {
                car.halted = false;
                sfx('nitro');
                this.tell(t('toast.nitro'));
            } else if (action === 'push' && state.push()) {
                car.halted = false;
                const rear = rearVector(car.direction);
                smokePuff(scene, car.visual.x + rear.x * 26, car.visual.y + rear.y * 26, { drift: 10, depth: 0.9 });
                sfx('push');
            } else if (action === 'horn') {
                const sound = this.horn.press(scene.elapsed);
                if (sound) {
                    this.honked = true;
                    scene.honk(this, sound);
                }
            }
        }
    }

    drive(time, delta) {
        const { car, state, scene, map } = this;
        this.streak.tick(delta);
        this.skidCooldown = Math.max(0, this.skidCooldown - delta);
        this.handleInput();
        car.stalled = state.isOutOfFuel() && !state.isPushing();
        const heli = scene.policeManager.isHeliOverhead(this) ? CONFIG.HELICOPTER.SLOW_FACTOR : 1;
        const ice = map.region.slipstream && this.straight >= 3 && !state.isOutOfFuel() ? 0.78 : 1;
        const transit = state.onRails && !state.isOutOfFuel() ? 0.62 : ice;
        car.moveConfig.duration = state.playerMoveDuration(heli * transit);
        car.update(time, delta);
        this.updateRide();
        this.danger = crossingThreat(car, map, this.rail);
        if (this.danger?.imminent && !car.halted) scene.crossingFocus();
        if (car.direction !== this.lastDirection) {
            this.straight = 0;
            if (car.isMoving && this.skidCooldown === 0) {
                this.skidCooldown = 400;
                sfx('skid');
            }
            this.lastDirection = car.direction;
        }
        this.trail.update(delta, { nitro: state.isNitroActive() || ice < 1, armor: state.armor, dents: state.dents });

        const barricade = car.isMoving && scene.policeManager.getRoadblockAt(car.targetX, car.targetY);
        if (barricade && car.moveTimer > 0.4) {
            // An armored ram clears a dead-end blockade. Bouncing the
            // player back used to trap the route planner in a U-turn loop.
            scene.policeManager.destroyRoadblock(barricade);
            scene.shake(this, 150, 0.006);
            sfx('crash');
            if (!state.isInvulnerable()) this.ram(null);
        }
    }

    updateRide() {
        const { car, state, map } = this;
        if (!car.isMoving) return;
        const toTrack = map.isRail(car.targetX, car.targetY);
        if (toTrack && !map.isRoad(car.targetX, car.targetY) && !state.onRails && state.boardRails()) {
            this.rush.board(this.rail.line.indexOf(car.gridX, car.gridY));
            this.tell(t('toast.onRails'));
            sfx('ticket');
        } else if (!toTrack && state.onRails) state.leaveRails();
    }

    // Only react once on tile entry. Pump, platform and horn interactions below
    // are continuous so a player can wait there for a train or the next refill.
    enterTile() {
        const { car, rail, map, state } = this;
        if (!this.arrival) return;
        const { x, y } = this.arrival;
        const previous = this.landed;
        this.landed = this.arrival;
        this.arrival = null;
        if (at(previous, x, y)) return;
        this.straight++;
        if (map.isCrossing(x, y)) {
            if (this.rush.gate(rail.line.indexOf(x, y))) sfx('coin', 1.3);
        } else if (this.rush.aboard && !map.isRail(x, y)) {
            const bonus = this.rush.leave();
            if (bonus) {
                this.prize(bonus, 1);
                state.pickupNitro();
                this.tell(t('drive.railBonus', { cash: money(bonus) }));
                sfx('signal');
            }
        }
        this.scene.takeRecord(this);
        if (this.atHome && state.carried > 0) this.deposit();
        if (this.detour && at(this.scene.navigation.targetFor(this), x, y)) this.detour = null;

        const pump = map.getFuelStationAt(x, y);
        const splash = passPump(state, pump, this.scene.elapsed);
        if (splash > 0) {
            this.popup(t('drive.fuel', { n: splash }), 'green');
            sfx('splash');
        }
        if (map.isCrossing(x, y)) {
            this.nearGate = { index: rail.line.indexOf(x, y), previous };
        } else if (this.nearGate) {
            const { index, previous: from } = this.nearGate;
            this.nearGate = null;
            // Pay on the *far* side, once per crossing per pass of the train.
            const id = index + '/' + rail.run.lap;
            if (!at(from, x, y) && !map.isRail(from.x, from.y) && !map.isRail(x, y) &&
                rail.run.msUntilArrival(index) < 1900 &&
                !rail.occupied.has(index) && this.lastGate !== id) {
                this.lastGate = id;
                this.prize(300, 1);
                state.pickupNitro();
                this.tell(t('drive.beatTrain'));
                sfx('nearMiss');
            }
        }
        const item = map.getCollectibleAt(x, y);
        if (item) this.collect(item);
    }

    collect(item) {
        const { state, map, scene } = this;
        const { type } = item;
        let color = 'gold';
        if (type === TYPE.MONEY) {
            const amount = this.streak.collect(map.region.cash ?? CONFIG.ECONOMY.MONEY_VALUE);
            state.pickupMoney(amount);
            this.chase();
            this.popup('+' + money(amount));
            sfx('coin', Math.pow(2, Math.min(this.streak.count - 1, 8) / 12));
        } else if (type === TYPE.DIAMOND) {
            this.diamond();
            color = 'cyan';
        } else {
            const [apply, sound, ink] = PICKUPS[type];
            if (!state[apply]()) return;
            color = ink;
            sfx(sound);
            this.popup(t('pickup.' + type), color);
            if (type === TYPE.RAIL_PASS) this.tell(t('toast.railPass'));
            if (type === TYPE.NITRO && !this.nitroHint) {
                this.nitroHint = true;
                this.tell(t(controlHint('toast.nitro', this)));
            }
        }
        sparkBurst(scene, item.visual.x, item.visual.y, { count: 6, radius: 34, tint: parseInt(UI_COLORS[color].slice(1), 16) });
        map.removeCollectible(item);
        if (type !== TYPE.DIAMOND) map.spawnRandomCollectibles(1);
    }

    diamond() {
        this.state.pickupDiamond();
        this.chase();
        this.popup('+' + money(CONFIG.ECONOMY.DIAMOND_VALUE), 'cyan');
        this.tell(t('toast.diamond', { amount: money(CONFIG.ECONOMY.DIAMOND_VALUE) }));
        sfx('diamond');
    }

    deposit() {
        const { amount, tip } = cashOut(this.state);
        this.streak.reset();
        this.tell(t('toast.banked', { amount: money(amount) }));
        if (tip) this.popup(t('drive.tip', { amount: money(tip) }));
        sparkBurst(this.scene, this.car.visual.x, this.car.visual.y, { count: 12, tint: 0xffd040 });
        sfx('bank');
        this.scene.tweens.add({ targets: this.map.baseMarker, scale: 1.22, duration: 120, yoyo: true });
    }

    pump(delta) {
        const { car, state } = this;
        const parked = !car.isMoving && this.map.getFuelStationAt(car.gridX, car.gridY);
        const payment = parked && state.refuel(delta);
        if (payment?.broke && !this.noCashShown) {
            this.noCashShown = true;
            this.tell(t('toast.noCash'));
            sfx('denied');
        }
        if (!parked) this.noCashShown = false;
        if (!payment || !payment.pumped) {
            if (this.pumpBill) this.popup('-' + money(this.pumpBill), 'red');
            this.pumpBill = 0;
            return;
        }
        this.pumpBill += payment.paid;
        this.pumpTick -= delta;
        if (this.pumpTick <= 0) {
            this.pumpTick = 125;
            sfx('pump');
        }
    }

    ram(unit) {
        this.streak.reset();
        const result = this.state.onRammed(unit?.ramDamage ?? CONFIG.ROADBLOCK.CRASH_DAMAGE);
        if (result === 'caught') return this.caught();
        unit?.stun(CONFIG.DAMAGE.POLICE_STUN_MS);
        this.scene.shake(this, 140, 0.004);
        sfx('ram');
        this.blink(CONFIG.DAMAGE.MERCY_MS);
    }

    caught() {
        const { scene, car, state } = this;
        const { x, y } = car.visual;
        this.lastStars = 0;
        this.streak.reset();
        const roads = this.map.spawnable;
        const street = scene.job.carrier === this.index && roads.length
            ? roads.reduce((a, b) => distance(a, this.landed) <= distance(b, this.landed) ? a : b)
            : null;
        const lost = scene.job.busted(this.index, street);
        const dropped = scene.sideB.drop(this.index);
        scene.shake(this, 240, 0.009);
        sparkBurst(scene, x, y, { count: 12, tint: 0xff6034 });
        for (let n = -1; n <= 1; n++) smokePuff(scene, x + n * 12, y, { drift: 26, scale: 1.5, depth: 2 });
        if (state.gameOver && !scene.run.versus) {
            scene.finish(state.gameOverReason);
            return;
        }
        if (scene.run.versus) state.lives = CONFIG.PLAYER.LIVES;
        scene.run.resupply(state);
        sfx('busted');
        this.tell(t(lost ? 'drive.lost' : dropped ? 'drive.dropped' : 'drive.bust'));
        this.resetCar();
        if (!scene.split) scene.policeManager.despawnAll();
        this.blink(CONFIG.PLAYER.INVULN_MS);
    }

    blink(duration) {
        const visual = this.car.visual;
        this.scene.tweens.killTweensOf(visual);
        visual.setAlpha(1);
        this.scene.tweens.add({
            targets: visual, alpha: this.scene.reduced ? 0.68 : 0.3,
            duration: 150, yoyo: true, repeat: Math.floor(duration / 300) - 1,
            onComplete: () => visual.setAlpha(1),
        });
    }

    interact(delta) {
        const { scene, car, state, map, rail } = this;
        const police = scene.policeManager;
        if (rail.hits(car)) {
            state.onTrainHit();
            sfx('trainHit');
            return this.caught();
        }
        this.enterTile();
        this.pump(delta);
        scene.visitGoal(this);
        if (scene.gameOver) return;

        if (map.isStationPad(car.gridX, car.gridY) && !car.isMoving && rail.vaultOpen) {
            const payout = state.heistTick(delta);
            if (payout) {
                this.chase();
                this.popup('+' + money(CONFIG.TRAIN.HEIST_PER_SEC * payout));
                sfx('bullion');
            }
        } else state.resetHeist();

        if (scene.diamondCar && scene.carsCollide(car, scene.diamondCar)) {
            this.diamond();
            scene.removeTruck(false);
        }
        if (state.isChasing() && !state.isInvulnerable() && !this.atHome) {
            const unit = police.getCollidingUnit(scene.carsCollide, car);
            if (unit) this.ram(unit);
            else for (const cop of police.units) {
                if (!this.closeCalls.check(cop, car, scene.elapsed)) continue;
                this.prize(100);
                state.addFuel(8);
                sfx('nearMiss');
                this.tell(t('drive.graze'));
            }
        }
        if (scene.gameOver) return;
        if (car.isMoving) state.drainFuel(CONFIG.FUEL.DRAIN_PER_SEC * (delta / 1000) * (map.region.fuel ?? 1) * (state.onRails ? 0 : 1));
        state.tick(delta, { spotted: police.isPlayerSpotted(this) });
        if (state.isOutOfFuel() && !this.dryWarned) {
            this.dryWarned = true;
            sfx('stall');
            this.tell(t(controlHint('toast.dry', this)));
        } else if (!state.isOutOfFuel()) this.dryWarned = false;
        if (state.fuel > state.maxFuel * 0.42) this.warned = false;
        if (!this.warned && !state.isOutOfFuel() && state.fuel < state.maxFuel * 0.26) {
            this.warned = true;
            this.tell(t('drive.sos'));
        }
        if (state.stars > this.lastStars) sfx('wanted');
        else if (!state.stars && this.lastStars > 0) sfx('escaped');
        this.lastStars = state.stars;
    }
}

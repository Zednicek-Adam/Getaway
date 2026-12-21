import Phaser from 'phaser';
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT, DIRECTIONS } from '../constants';
import { MapManager } from '../managers/MapManager';
import { Car } from '../objects/Car';
import { InputManager } from '../managers/InputManager';
import { UIManager } from '../managers/UIManager';
import { Collectible, COLLECTIBLE_TYPES } from '../objects/Collectible';
import { PoliceManager } from '../managers/PoliceManager';
import { RailManager } from '../managers/RailManager';
import { Bomb } from '../objects/Bomb';
import { Rocket } from '../objects/Rocket';
import { DiamondCar } from '../objects/DiamondCar';
import { CONFIG } from '../config';
import { GameState } from '../GameState';
import { newWallet, collectibleWeights } from '../garage';
import { loadSave, writeSave, getBrowserStorage } from '../storage';
import { oppositeOf } from '../turnQueue';
import { summarizeRun, recordBests, recordTopRun, renameTopRun } from '../bests';
import { explosion, sparkBurst, smokePuff, floatText, rearVector, CarTrail } from '../fx';
import { money, UI_COLORS } from '../ui/ui';
import { bindPad } from '../gamepad';
import { TouchControls, controlHint, touchControlsActive } from '../ui/touchControls';
import { onScreenResize, viewScales, HudSpace } from '../screen';
import { t } from '../i18n';
import { playMusic, stopMusic, sfx, setLoopsMuted } from '../audio/sound';
import { PoliceSoundscape } from '../audio/policeSoundscape';

// Pickup feedback: popup text + spark tint + sound per collectible type. Text is a
// function so it reads the language at pickup time, not at import.
const PICKUP_FEEDBACK = {
    [COLLECTIBLE_TYPES.MONEY]: { text: () => `+${money(CONFIG.ECONOMY.MONEY_VALUE)}`, color: UI_COLORS.gold, tint: 0xffd040, sound: 'coin' },
    [COLLECTIBLE_TYPES.BOMB]: { text: () => t('pickup.bomb'), color: UI_COLORS.white, tint: 0xffffff, sound: 'powerUp' },
    [COLLECTIBLE_TYPES.REPAIR]: { text: () => t('pickup.repair'), color: UI_COLORS.green, tint: 0x6fe08a, sound: 'powerUp' },
    [COLLECTIBLE_TYPES.LIFE]: { text: () => t('pickup.life'), color: UI_COLORS.red, tint: 0xff6070, sound: 'life' },
    [COLLECTIBLE_TYPES.NITRO]: { text: () => t('pickup.nitro'), color: UI_COLORS.cyan, tint: 0x5fe0ff, sound: 'powerUp' },
    [COLLECTIBLE_TYPES.ROCKET]: { text: () => t('pickup.rocket'), color: UI_COLORS.orange, tint: 0xff9a3c, sound: 'powerUp' },
    [COLLECTIBLE_TYPES.RAIL_PASS]: { text: () => t('pickup.railPass'), color: UI_COLORS.purple, tint: 0xb98af0, sound: 'powerUp' },
    [COLLECTIBLE_TYPES.DIAMOND]: {
        text: () => `+${money(CONFIG.ECONOMY.DIAMOND_VALUE)}`, color: UI_COLORS.cyan, tint: 0x9ff6ff, sound: 'diamond',
    },
};

export class GameScene extends Phaser.Scene {


    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        // Game State (recreated on every restart). Every run starts at $0 with
        // a stock car: the money and upgrades live in this run's wallet and
        // go when it ends. Only the bests and top runs are saved.
        this.storage = getBrowserStorage();
        this.save = loadSave(this.storage);
        this.wallet = { ...newWallet(), unlocks: this.save.unlocks };
        this.state = new GameState({ banked: this.wallet.banked, upgrades: this.wallet.upgrades });

        // Map System
        this.mapManager = new MapManager(this, MAP_WIDTH, MAP_HEIGHT);
        this.mapManager.generate();

        // Rendering (landmarks are separate objects — the tilemap is static after render)
        this.mapManager.render();
        this.mapManager.renderLandmarks();
        // Rail passes join the pickup table once bought (read live, so a
        // mid-run garage unlock takes effect on the next spawn)
        this.mapManager.collectibleWeights = () => collectibleWeights(this.wallet);

        // The train and the crossings
        this.railManager = new RailManager(this, this.mapManager);

        // Input
        this.inputManager = new InputManager(this);

        // UI
        this.hudSpace = new HudSpace(this);
        this.applyViewScales();
        this.uiManager = new UIManager(this);
        const rail = this.mapManager.rail;
        this.uiManager.initLoopMap(rail.line, rail.crossings, rail.station);

        // Touch PUMP button: brake at the next station the car reaches.
        // Catching a pump with a timed brake tap is hard on a phone.
        this.pumpStopArmed = false;

        // Car Spawn - Start at center (Generation Seed) to guarantee Road
        const spawnPoint = this.mapManager.playerSpawnPoint || { x: Math.floor(MAP_WIDTH / 2), y: Math.floor(MAP_HEIGHT / 2) };

        // avoidsBlocked:false — only the player can drive into a roadblock (and crash).
        // brakeAt: a car pushed in on an empty tank stops at the first pump it
        // reaches, broke or not (a broke player gets the no-cash message there).
        // So does one with the touch PUMP stop armed (see brakeAtPump).
        this.playerCar = new Car(this, spawnPoint.x, spawnPoint.y, this.mapManager, {
            avoidsBlocked: false,
            brakeAt: (x, y) => this.brakeAtPump(x, y),
            passable: (x, y, car) => this.railPassable(x, y, car),
            trackFollow: (car) => this.railManager.trackDirection(car),
            railPath: (t, car) => this.railManager.railPose(car, t),
            diagonalFrames: [4, 5, 6, 7],
        });
        // Force player to face UP (towards the dead end) as requested
        this.playerCar.direction = DIRECTIONS.UP;
        this.playerCar.turnQueue.clear(); // Clear buffered turns so car stays still
        this.playerCar.waitingForInput = true; // Don't auto-move until player presses a key
        this.playerCar.updatePosition(0);
        this.carTrail = new CarTrail(this, this.playerCar);

        // Police fleet — 0 units at 0 stars; the manager reconciles the
        // count/speed/AI to the star table every frame
        this.policeManager = new PoliceManager(this, this.mapManager, this.state, this.playerCar);

        // Laid bombs + the diamond delivery car (recreated fresh on restart;
        // any pending respawn delayedCall is cleared by the scene shutdown)
        this.bombs = [];
        this.rockets = [];
        this.diamondCar = null;
        this.spawnDiamondCar();

        this.mapManager.spawnRandomCollectibles(CONFIG.COLLECTIBLES.INITIAL_COUNT);

        // Camera System
        this.cameras.main.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
        // CRITICAL FIX: Follow the VISUAL game object, not the wrapper class
        this.cameras.main.startFollow( this.playerCar.visual, false, 0.15, 0.15);

        // Pause menu logic
        const pause = () => {
            if (this.gameOver) return;
            this.scene.pause('GameScene');
            this.scene.launch('PauseScene');
        };
        this.input.keyboard.on('keydown-ESC', pause);

        // Garage — only on the base pad, scene-level so pausing disables it
        const openGarage = () => {
            if (this.gameOver) return;
            if (!this.mapManager.isBasePad(this.playerCar.gridX, this.playerCar.gridY)) return;
            this.scene.pause('GameScene');
            this.scene.launch('GarageScene', {
                gameState: this.state, wallet: this.wallet,
                onUnlock: () => {
                    this.save.unlocks = this.wallet.unlocks;
                    writeSave(this.storage, this.save);
                },
            });
        };
        this.input.keyboard.on('keydown-G', openGarage);

        bindPad(this, { start: pause, y: openGarage });

        // On-screen buttons for touch screens: the InputManager's actions,
        // plus pause and the garage, which open scenes straight away
        this.touchControls = new TouchControls(this, { ...this.inputManager.actions, pause, garage: openGarage });

        // A phone rotating changes the canvas size: the camera follows on its
        // own (Phaser resizes it), the zoom and HUD scale are worked out again
        // and the HUD and buttons rebuild for the new edges
        onScreenResize(this, () => {
            this.applyViewScales();
            this.uiManager.relayout();
            this.touchControls.relayout();
            // update() stops after a game over and doesn't run while paused,
            // so fill the new HUD in now
            this.refreshHud();
        });

        // One-shot per-run garage hint (fires the first time on the base pad)
        this.garageHintShown = false;
        // One-shot per-run hint on the first nitro pickup
        this.nitroHintShown = false;

        // Pump session: the bill so far (shown when the pump stops) and
        // whether the no-cash hint has shown
        this.pumpBill = 0;
        this.noCashShown = false;
        // Out-of-fuel hint shows once per empty tank
        this.dryWarned = false;

        // Wanted level last frame, to hear stars come and go
        this.lastStars = this.state.stars;
        // Seconds until the pump's next counter tick
        this.pumpTick = 0;

        this.gameOver = false;
        // Set once this run's bests are written, so a game over followed by
        // the restart doesn't write them twice
        this.bestsRecorded = false;
        // This run's place in the top runs once it's recorded, for naming it
        this.runRank = null;
        // A run quit from the pause menu (restart or main menu) still counts
        // toward the bests, it just has no summary panel and keeps its
        // default name. After a game over, whatever the name box holds when
        // the scene closes is the run's name.
        this.events.once('shutdown', () => {
            this.recordRunBests();
            this.nameRun(this.uiManager.takeRunName());
        });

        // Every run, restarts included, starts the loop from the top
        playMusic('gameplay', { restart: true });

        // Sirens and the rotor fall silent while a menu covers the run, and
        // stop for good when the scene goes (restart, main menu). Scene
        // events outlive a restart, so the handlers come off at shutdown.
        this.policeSounds = new PoliceSoundscape();
        const mute = () => setLoopsMuted(true);
        const unmute = () => setLoopsMuted(false);
        this.events.on('pause', mute);
        this.events.on('resume', unmute);
        this.events.once('shutdown', () => {
            this.events.off('pause', mute);
            this.events.off('resume', unmute);
            this.policeSounds.stopAll();
            setLoopsMuted(false);
        });
    }

    update(time, delta) {
        if (this.gameOver) return;
        if (!this.playerCar) return;

        // (a) Input → player update → police/diamond update
        this.inputManager.update();
        for (const dir of this.inputManager.drainInputs()) {
            this.playerCar.enqueueTurn(dir);
        }
        if (this.inputManager.consumeBombPress()) {
            this.tryDropBomb();
        }
        if (this.inputManager.consumeRocketPress()) {
            this.tryFireRocket();
        }
        if (this.inputManager.consumeStopToggle()) {
            // Brake toggle — stop to refuel at a station, or wait; steering resumes
            this.playerCar.halted = !this.playerCar.halted;
        }
        if (this.inputManager.consumePumpStopToggle()) {
            this.pumpStopArmed = !this.pumpStopArmed;
            if (this.pumpStopArmed) this.uiManager.showToast(t('toast.pumpArmed'));
        }
        // Nitro only fires while the car is driving; a parked or stuck car
        // would just burn the boost standing still (GameState also refuses it
        // on an empty tank)
        const driving = this.playerCar.isMoving && !this.playerCar.halted;
        if (this.inputManager.consumeNitroPress() && driving && this.state.useNitro()) {
            this.uiManager.showToast(t('toast.nitro'));
            sfx('nitro');
        }
        // Pushing only works on an empty tank
        for (let i = this.inputManager.drainPushPresses(); i > 0; i--) {
            if (this.state.push()) {
                this.pushPuff();
                sfx('push');
            }
        }
        // An empty tank only moves while it's being pushed
        this.playerCar.stalled = this.state.isOutOfFuel() && !this.state.isPushing();

        // Per-frame player speed: nitro shortens the per-tile move duration;
        // an empty tank or the helicopter spotlight lengthens it. Car.update
        // clamps t = min(moveTimer/duration, 1), so changing the duration
        // mid-move is safe; a boost expiring mid-move eases the visual
        // backward by at most one frame (accepted).
        const heliFactor = this.policeManager.isHeliOverhead() ? CONFIG.HELICOPTER.SLOW_FACTOR : 1;
        this.playerCar.moveConfig.duration = this.state.playerMoveDuration(heliFactor);

        this.playerCar.update(time, delta);
        this.updateRailRiding();
        this.carTrail.update(delta, {
            nitro: this.state.isNitroActive(),
            armor: this.state.armor,
            dents: this.state.dents,
        });

        // Roadblock crash — checked the frame the player starts moving into a
        // blocked tile. The bounce (performUturn, which also clears the queue)
        // fires the same frame, so the player never actually occupies the tile:
        // the roadblock survives and can't re-trigger until they drive in again.
        // The bounce ALWAYS happens (even while invulnerable) so a mercy window
        // never lets them clip through.
        if (this.playerCar.isMoving &&
            this.policeManager.getRoadblockAt(this.playerCar.targetX, this.playerCar.targetY)) {
            this.playerCar.performUturn(oppositeOf(this.playerCar.direction)); // bounce; clears queue
            this.cameras.main.shake(150, 0.006);
            sfx('crash');
            if (!this.state.isInvulnerable()) {
                const result = this.state.onRammed(CONFIG.ROADBLOCK.CRASH_DAMAGE);
                if (result === 'caught') {
                    this.handleCaught();
                    if (this.gameOver) return;
                } else {
                    this.blinkPlayer(CONFIG.DAMAGE.MERCY_MS);
                }
            }
        }

        this.policeManager.update(time, delta);
        if (this.diamondCar) {
            this.diamondCar.update(time, delta);
        }

        // (a2) The train: barriers, station stops, and anything in its way
        this.onTrainEvents(this.railManager.update(delta));
        this.checkTrainHits();
        if (this.gameOver) return;

        // (b0) Garage hint — first time on the base pad each run (even carrying $0)
        if (!this.garageHintShown &&
            this.mapManager.isBasePad(this.playerCar.gridX, this.playerCar.gridY)) {
            this.garageHintShown = true;
            this.uiManager.showToast(t(controlHint('toast.garage')));
        }

        // (b) Deposit — ordered before the catch check so a catch on the base
        // pad banks the carried money first
        if (this.mapManager.isBasePad(this.playerCar.gridX, this.playerCar.gridY) && this.state.carried > 0) {
            const amount = this.state.deposit();
            this.wallet.banked = this.state.banked; // keep the garage's view in sync
            this.uiManager.showToast(t('toast.banked', { amount: money(amount) }));
            floatText(this, this.playerCar.visual.x, this.playerCar.visual.y, `+${money(amount)}`, UI_COLORS.gold);
            sparkBurst(this, this.playerCar.visual.x, this.playerCar.visual.y, { count: 12, tint: 0xffd040 });
            sfx('bank');
            // deposit() zeroed the countdown — stars decay via tick() and the
            // manager thins the fleet as they drop
            this.pulseBaseMarker();
        }

        // (c) Refuel while stopped on a station pad. Gas is paid for as it
        // flows: carried cash first, then the bank.
        this.updatePump(delta);

        // (c2) Bullion heist — parked on the platform while the vault is open
        this.updateHeist(delta);

        // (d) Diamond delivery car — ramming it steals the diamond
        // (not guarded by invulnerability: that only covers the police catch)
        if (this.diamondCar && this.carsCollide(this.playerCar, this.diamondCar)) {
            this.collectDiamondCar();
        }

        // (e) Catch check (same tile or swap-through). Skipped while invulnerable
        // or while parked on the base pad — the safehouse is a safe zone — and
        // at 0 stars: patrols cruising past don't touch a player nobody wants.
        const atSafehouse = this.mapManager.isBasePad(this.playerCar.gridX, this.playerCar.gridY);
        const wanted = this.state.stars > 0;
        const rammingUnit = this.policeManager.getCollidingUnit(this.carsCollide.bind(this), this.playerCar);
        if (rammingUnit && wanted && !this.state.isInvulnerable() && !atSafehouse) {
            const result = this.state.onRammed(rammingUnit.ramDamage);
            if (result === 'caught') {
                this.handleCaught();
                if (this.gameOver) return;
            } else {
                this.onPlayerRammed(rammingUnit);
            }
        }

        // (f) Laid bombs — fuse ticks; police entering the tile detonate them
        this.updateBombs(delta);
        this.updateRockets(delta);

        // (g) Collectibles
        this.checkCollectibles();

        // (h) Fuel drain + state tick. Running dry doesn't cost a life any
        // more: the car stalls and has to be pushed to a pump.
        if (this.playerCar.isMoving) {
            this.state.drainFuel(CONFIG.FUEL.DRAIN_PER_SEC * (delta / 1000));
        }
        this.state.tick(delta, { spotted: this.policeManager.isPlayerSpotted() });
        if (this.state.isOutOfFuel() && !this.dryWarned) {
            this.dryWarned = true;
            sfx('stall');
            this.uiManager.showToast(t(controlHint('toast.dry')));
        } else if (!this.state.isOutOfFuel()) {
            this.dryWarned = false;
        }

        this.updateWantedSound();
        this.policeSounds.update({
            units: this.policeManager.units,
            helicopter: this.policeManager.helicopter,
            x: this.playerCar.visual.x,
            y: this.playerCar.visual.y,
        });

        // (i) HUD snapshot
        this.refreshHud();
    }

    // A blip for every star gained, a chime when the last one goes. A bust
    // also clears the stars, but handleCaught resets lastStars so that one
    // stays silent.
    updateWantedSound() {
        const stars = this.state.stars;
        if (stars > this.lastStars) sfx('wanted');
        else if (stars === 0 && this.lastStars > 0) sfx('escaped');
        this.lastStars = stars;
    }

    // On a phone the map zooms in and the HUD and buttons grow, by how far FIT
    // shrinks the canvas onto the page (see viewScales)
    applyViewScales() {
        const cssPerPixel = this.scale.displaySize.width / this.scale.width;
        const sideways = this.scale.width > this.scale.height;
        const { mapZoom, uiScale } = viewScales(cssPerPixel, touchControlsActive(), sideways);
        this.cameras.main.setZoom(mapZoom);
        this.hudSpace.setScale(uiScale);
    }

    // Draws the HUD and touch buttons from the current state
    refreshHud() {
        this.uiManager.update({
            banked: this.state.banked,
            carried: this.state.carried,
            lives: this.state.lives,
            fuel: this.state.fuel,
            fuelMax: this.state.maxFuel,
            maxLives: this.state.maxLives,
            bombs: this.state.bombs,
            rockets: this.state.rockets,
            armor: this.state.armor,
            maxArmor: this.state.maxArmor,
            nitros: this.state.nitros,
            nitroActive: this.state.isNitroActive(),
            railPasses: this.state.railPasses,
            onRails: this.state.onRails,
            rail: {
                train: this.railManager.carPositions(),
                player: { x: this.playerCar.visual.x / TILE_SIZE, y: this.playerCar.visual.y / TILE_SIZE },
                bullion: this.railManager.run.bullion,
            },
            queue: this.playerCar.turnQueue.toArray(),
            stars: this.state.stars,
            chaseCountdown: this.state.chaseCountdown,
            chaseCountdownMax: CONFIG.CHASE.COUNTDOWN_MS,
        });
        this.touchControls.update({
            bombs: this.state.bombs,
            rockets: this.state.rockets,
            nitros: this.state.nitros,
            nitroActive: this.state.isNitroActive(),
            halted: this.playerCar.halted,
            pumpStopArmed: this.pumpStopArmed,
            outOfFuel: this.state.isOutOfFuel(),
            lowFuel: this.state.fuel / this.state.maxFuel < 0.2,
            atBase: this.mapManager.isBasePad(this.playerCar.gridX, this.playerCar.gridY),
        });
    }

    // Car.finishMove asks this once per tile it arrives on. An armed PUMP
    // stop is spent by the stop it causes, so arming it while parked at one
    // pump still means the next one.
    brakeAtPump(x, y) {
        if (!this.mapManager.getFuelStationAt(x, y)) return false;
        if (this.state.isOutOfFuel()) return true;
        if (!this.pumpStopArmed) return false;
        this.pumpStopArmed = false;
        return true;
    }

    // Stopped on a station pad: pump and charge
    updatePump(delta) {
        const car = this.playerCar;
        const atPump = !car.isMoving && this.mapManager.getFuelStationAt(car.gridX, car.gridY);
        const pump = atPump ? this.state.refuel(delta) : null;
        // Money ran out with room left in the tank (on arrival or mid-fill);
        // once per stop at the pump
        if (pump && pump.broke && !this.noCashShown) {
            this.noCashShown = true;
            this.uiManager.showToast(t('toast.noCash'));
            sfx('denied');
        }
        if (!atPump) this.noCashShown = false;

        if (!pump || pump.pumped <= 0) {
            this.endPumpSession();
            return;
        }

        // The counter ticks while gas flows
        this.pumpTick -= delta / 1000;
        if (this.pumpTick <= 0) {
            this.pumpTick = 0.12;
            sfx('pump');
        }

        this.pumpBill += pump.paid;
        if (pump.fromBank > 0) {
            this.wallet.banked = this.state.banked; // keep the garage's view in sync
        }
    }

    // The pump stopped (tank full, or the car left): show the bill
    endPumpSession() {
        if (this.pumpBill > 0) {
            const { x, y } = this.playerCar.visual;
            floatText(this, x, y, `-${money(this.pumpBill)}`, UI_COLORS.red);
            this.pumpBill = 0;
        }
    }

    // One push tap: road dust behind a car being shoved along on an empty tank
    pushPuff() {
        const { x, y } = this.playerCar.visual;
        const rear = rearVector(this.playerCar.direction);
        smokePuff(this, x + rear.x * 26, y + rear.y * 26, {
            drift: 10, scale: 1, depth: 0.9, tint: 0xc8b48a,
        });
    }

    // SPACE: lay a bomb on the player's current tile
    tryDropBomb() {
        const x = this.playerCar.gridX;
        const y = this.playerCar.gridY;

        // Occupancy check BEFORE consuming inventory — a second press on the
        // same tile must not waste a bomb
        if (this.bombs.some(b => b.gridX === x && b.gridY === y)) return;
        if (!this.state.useBomb()) return;

        this.bombs.push(new Bomb(this, x, y));
        sfx('bombDrop');
    }

    // Fuse ticks; any police unit on a bomb tile detonates it (every unit on
    // the tile is destroyed, +1 star once). Expiry without a trigger is a
    // harmless flash. The player and the diamond car are never affected.
    updateBombs(delta) {
        for (let i = this.bombs.length - 1; i >= 0; i--) {
            const bomb = this.bombs[i];
            const expired = bomb.update(delta);

            const unitsOnTile = this.policeManager.units.filter(
                u => u.gridX === bomb.gridX && u.gridY === bomb.gridY);

            if (unitsOnTile.length > 0) {
                this.explodeAt(bomb.gridX, bomb.gridY);
                for (const unit of unitsOnTile) {
                    // 1 hp; SWAT survives the first hit
                    if (this.policeManager.damageUnit(unit, 1)) this.state.onPoliceDestroyed();
                }
                this.state.onPoliceBombed(); // Once per detonation (+1 star, chase refresh)
            } else if (!expired) {
                continue;
            } else {
                this.explodeAt(bomb.gridX, bomb.gridY); // Harmless fizzle
            }

            bomb.destroy();
            this.bombs.splice(i, 1);
        }
    }

    // E: fire a rocket from the player's standing tile along current facing.
    // Works while moving, braked, halted or waiting for input (no precondition).
    tryFireRocket() {
        if (!this.state.useRocket()) return;

        this.rockets.push(new Rocket(
            this, this.playerCar.gridX, this.playerCar.gridY, this.playerCar.direction));
        sfx('rocket');
    }

    // Rockets fly a tile at a time; hits resolve ONLY on frames where the
    // projectile stepped onto a new tile (mirrors the Bomb split). Reverse
    // iterate so splices are safe.
    updateRockets(delta) {
        for (let i = this.rockets.length - 1; i >= 0; i--) {
            const r = this.rockets[i];
            const advanced = r.update(delta) === 'advanced';
            if (!advanced) continue;

            // (0) The train soaks it up
            if (this.railManager.isTrainAt(r.gridX, r.gridY)) {
                this.explodeAt(r.gridX, r.gridY);
                r.destroy();
                this.rockets.splice(i, 1);
                continue;
            }

            // (1) Off-road (first off-road step) or out of range → harmless fizzle
            if (!this.mapManager.isRoad(r.gridX, r.gridY) ||
                r.tilesTraveled > CONFIG.ROCKET.RANGE_TILES) {
                sparkBurst(this, r.visualX, r.visualY, { count: 5, radius: TILE_SIZE * 0.6, tint: 0xffb060 });
                smokePuff(this, r.visualX, r.visualY, { scale: 1.4, depth: 2 });
                sfx('fizzle');
                r.destroy();
                this.rockets.splice(i, 1);
                continue;
            }

            // (2) Roadblock — a rocket clears it (frees the blocked tile)
            const rb = this.policeManager.getRoadblockAt(r.gridX, r.gridY);
            if (rb) {
                this.policeManager.destroyRoadblock(rb);
                this.explodeAt(r.gridX, r.gridY);
                r.destroy();
                this.rockets.splice(i, 1);
                continue;
            }

            // (3) Police/SWAT on the tile, or mid-move INTO it (the target-tile
            // clause prevents tunneling past a unit that's entering the tile).
            const unit = this.policeManager.units.find(u =>
                (u.gridX === r.gridX && u.gridY === r.gridY) ||
                (u.isMoving && u.targetX === r.gridX && u.targetY === r.gridY));
            if (unit) {
                // 1 hp; SWAT survives the first hit
                if (this.policeManager.damageUnit(unit, 1)) this.state.onPoliceDestroyed();
                this.explodeAt(r.gridX, r.gridY);
                this.state.onPoliceBombed(); // +1 star, chase refresh (same as bombs)
                r.destroy();
                this.rockets.splice(i, 1);
            }
        }
    }

    // Fireball, debris, scorch mark + a small camera shake
    explodeAt(gridX, gridY) {
        const cx = gridX * TILE_SIZE + TILE_SIZE / 2;
        const cy = gridY * TILE_SIZE + TILE_SIZE / 2;
        explosion(this, cx, cy);
        this.cameras.main.shake(180, 0.006);
        sfx('explosion');
    }

    spawnDiamondCar() {
        const spawn = this.mapManager.getSpawnPointAwayFrom(
            this.playerCar.gridX, this.playerCar.gridY, CONFIG.DIAMOND_CAR.SPAWN_MIN_DIST);

        this.diamondCar = new DiamondCar(this, spawn.x, spawn.y, this.mapManager);
        this.diamondCar.faceAnyOpenDirection();
    }

    collectDiamondCar() {
        this.state.pickupDiamond(); // +$1000 carried, +2 stars, chase refresh
        this.policeManager.onChaseEvent();
        sfx('diamond');
        this.uiManager.showToast(t('toast.diamond', { amount: money(CONFIG.ECONOMY.DIAMOND_VALUE) }));
        sparkBurst(this, this.diamondCar.visual.x, this.diamondCar.visual.y, { count: 12, tint: 0x9ff6ff });
        floatText(this, this.diamondCar.visual.x, this.diamondCar.visual.y,
            `+${money(CONFIG.ECONOMY.DIAMOND_VALUE)}`, UI_COLORS.cyan);

        this.diamondCar.destroy();
        this.diamondCar = null;
        this.scheduleDiamondRespawn();
    }

    scheduleDiamondRespawn() {
        // Safe across restarts: scene shutdown clears pending clock events
        this.time.delayedCall(CONFIG.DIAMOND_CAR.RESPAWN_MS, () => {
            if (!this.gameOver) this.spawnDiamondCar();
        });
    }

    // Where the player's car may drive. Roads as usual (unless a standing
    // train is in the way); plain track only along the loop; and from a
    // crossing onto the track only with a rail pass (or while already riding).
    railPassable(x, y, car) {
        const map = this.mapManager;
        if (this.railManager.isStoppedTrainAt(x, y)) return false;
        const alongLoop = this.railManager.areLoopNeighbours(car.gridX, car.gridY, x, y);
        if (map.isRail(car.gridX, car.gridY) && !map.isRoad(car.gridX, car.gridY)) return alongLoop;
        if (map.isRoad(x, y)) return true;
        return map.isCrossing(car.gridX, car.gridY) && alongLoop && this.state.canBoardRails();
    }

    // The frame a move starts: onto plain track spends the pass, onto a road
    // that isn't a crossing ends the ride
    updateRailRiding() {
        const car = this.playerCar;
        if (!car.isMoving) return;
        const map = this.mapManager;
        const toTrack = map.isRail(car.targetX, car.targetY);
        if (toTrack && !map.isRoad(car.targetX, car.targetY) && !this.state.onRails) {
            this.state.boardRails();
            this.uiManager.showToast(t('toast.onRails'));
        } else if (!toTrack && this.state.onRails) {
            this.state.leaveRails();
        }
    }

    onTrainEvents(events) {
        if (events.includes('bullionLap')) {
            this.uiManager.showToast(t('toast.bullionTrain'));
        }
        if (events.includes('arrived') && this.railManager.vaultOpen) {
            this.uiManager.showToast(t('toast.vaultOpen'));
            const { x, y } = this.railManager.train.carPosition(1);
            sparkBurst(this, x, y, { count: 10, tint: 0xffd040 });
        }
    }

    // A moving train wrecks whatever is on the track in front of it (or a car
    // driving into it). Armor and invulnerability don't help against a train.
    checkTrainHits() {
        const rail = this.railManager;
        if (!rail.run.moving) return;
        const hit = car => rail.isTrainAt(car.gridX, car.gridY) ||
            (car.isMoving && rail.isTrainAt(car.targetX, car.targetY));

        for (const unit of [...this.policeManager.units]) {
            if (!hit(unit)) continue;
            explosion(this, unit.visual.x, unit.visual.y);
            this.policeManager.destroyUnit(unit);
        }

        if (this.diamondCar && hit(this.diamondCar)) {
            this.wreckDiamondCar();
        }

        if (hit(this.playerCar)) {
            explosion(this, this.playerCar.visual.x, this.playerCar.visual.y);
            this.cameras.main.shake(300, 0.012);
            this.uiManager.showToast(t('toast.hitByTrain'));
            this.state.onTrainHit();
            this.handleCaught();
        }
    }

    // The train totals the diamond truck: the diamond is left lying on the road
    wreckDiamondCar() {
        const { gridX: x, gridY: y, visual } = this.diamondCar;
        explosion(this, visual.x, visual.y);
        this.diamondCar.destroy();
        this.diamondCar = null;
        if (this.mapManager.isRoad(x, y) && !this.mapManager.getCollectibleAt(x, y)) {
            this.mapManager.collectibles.push(new Collectible(this, COLLECTIBLE_TYPES.DIAMOND, x, y));
        }
        this.scheduleDiamondRespawn();
    }

    // Each full second parked on the platform beside the open vault pays out
    updateHeist(delta) {
        const car = this.playerCar;
        const onPlatform = this.mapManager.isStationPad(car.gridX, car.gridY) && !car.isMoving;
        if (!onPlatform || !this.railManager.vaultOpen) {
            this.state.resetHeist();
            return;
        }
        const payouts = this.state.heistTick(delta);
        if (payouts === 0) return;
        this.policeManager.onChaseEvent();
        const { x, y } = car.visual;
        floatText(this, x, y, `+${money(CONFIG.TRAIN.HEIST_PER_SEC * payouts)}`, UI_COLORS.gold);
        sparkBurst(this, x, y, { count: 6, radius: TILE_SIZE * 0.7, tint: 0xffd040 });
    }

    // Same tile, or the two cars swapping tiles mid-move (tunneling)
    carsCollide(a, b) {
        if (a.gridX === b.gridX && a.gridY === b.gridY) return true;
        return a.isMoving && b.isMoving &&
            a.targetX === b.gridX && a.targetY === b.gridY &&
            b.targetX === a.gridX && b.targetY === a.gridY;
    }

    // Visual/respawn side of a catch. The state transition (onCaught) already
    // happened via state.onRammed('caught') at the call site — this must NOT
    // touch state, so onCaught fires exactly once per catch (no double life loss).
    handleCaught() {
        this.cameras.main.flash(300, 255, 0, 0);
        // onCaught() already zeroed the stars; no "escaped" chime for a bust
        this.lastStars = 0;
        // Wreck puff where the car was taken down
        const { x, y } = this.playerCar.visual;
        sparkBurst(this, x, y, { count: 8, tint: 0xff6040 });
        for (let i = 0; i < 3; i++) {
            smokePuff(this, x + (i - 1) * 12, y, { drift: 26, scale: 1.5, depth: 2, tint: 0x606068 });
        }

        if (this.state.gameOver) {
            this.handleGameOver(this.state.gameOverReason || 'busted');
            return;
        }
        sfx('busted');

        this.respawnPlayerAtBase();
        // onCaught() reset stars to 0 — clear the chasers; fresh patrols spawn
        // well away from the base on the next update
        this.policeManager.despawnAll();
        this.blinkPlayer(CONFIG.PLAYER.INVULN_MS);
    }

    // Survivable ram: stun the cop, shake, and blink the player through mercy.
    // The player's turn queue is deliberately kept (only catch/respawn clears it).
    onPlayerRammed(unit) {
        unit.stun(CONFIG.DAMAGE.POLICE_STUN_MS);
        this.cameras.main.shake(120, 0.004);
        sfx('ram');
        this.blinkPlayer(CONFIG.DAMAGE.MERCY_MS);
    }

    respawnPlayerAtBase() {
        const pad = this.mapManager.base.pad;
        const car = this.playerCar;

        car.gridX = pad.x;
        car.gridY = pad.y;
        car.targetX = pad.x;
        car.targetY = pad.y;
        car.isMoving = false;
        car.moveTimer = 0;
        car.direction = DIRECTIONS.UP;
        car.turnQueue.clear();
        car.halted = false;
        car.waitingForInput = true;
        car.updatePosition(0);

        this.state.addFuel(this.state.maxFuel); // Full tank on respawn (clamped)
    }

    // Blink the player for durationMs. Kills any running blink first so a
    // ram-blink followed by a catch-blink doesn't stack (restore alpha, then
    // restart with the new duration's cycle count — 300ms per yoyo cycle).
    blinkPlayer(durationMs) {
        const visual = this.playerCar.visual;
        this.tweens.killTweensOf(visual);
        visual.setAlpha(1);

        const cycles = Math.max(1, Math.floor(durationMs / 300));

        this.tweens.add({
            targets: visual,
            alpha: 0.2,
            duration: 150,
            yoyo: true,
            repeat: cycles - 1,
            onComplete: () => visual.setAlpha(1),
        });
    }

    pulseBaseMarker() {
        const marker = this.mapManager.baseMarker;
        if (!marker) return;

        this.tweens.add({
            targets: marker,
            scaleX: 1.3,
            scaleY: 1.3,
            duration: 120,
            yoyo: true,
            ease: 'Sine.easeInOut',
        });
    }

    // Fold this run into the saved bests and top runs and write them. The run
    // goes in under its default name, RUN 7 for the seventh run played.
    // Returns the run's summary, which records fell, its place in the top
    // runs (null if it missed the list) and its name; null if this run was
    // already recorded.
    recordRunBests() {
        if (this.bestsRecorded) return null;
        this.bestsRecorded = true;
        this.save.runsPlayed += 1;
        const name = t('runs.defaultName', { n: this.save.runsPlayed });
        const summary = summarizeRun(this.state.run);
        const { bests, newBests } = recordBests(this.save.bests, summary);
        const { topRuns, rank } = recordTopRun(this.save.topRuns, { ...summary, name });
        this.save.bests = bests;
        this.save.topRuns = topRuns;
        this.runRank = rank;
        writeSave(this.storage, this.save);
        return { summary, bests, newBests, rank, name };
    }

    // Save the name typed for this run, if it made the top runs and has a
    // name box. A box left empty keeps the default name.
    nameRun(name) {
        if (!this.runRank || name == null) return;
        this.save.topRuns = renameTopRun(this.save.topRuns, this.runRank, name);
        writeSave(this.storage, this.save);
    }

    handleGameOver(reason) {
        this.gameOver = true;
        stopMusic(0.3);
        this.policeSounds.stopAll();
        sfx('gameOver');

        // A click or tap, ENTER (in the name box too) or pad A / START. The
        // pad is bound only now, so a button held through the crash has to
        // be pressed again to restart.
        let restarting = false;
        const restart = () => {
            if (restarting) return;
            restarting = true;
            this.scene.restart();
        };
        this.uiManager.showGameOver(reason, this.recordRunBests(), restart);
        this.input.once('pointerdown', restart);
        this.input.keyboard.once('keydown-ENTER', restart);
        bindPad(this, { a: restart, start: restart });
    }

    checkCollectibles() {
        const item = this.mapManager.getCollectibleAt(this.playerCar.gridX, this.playerCar.gridY);
        if (!item) return;

        if (item.type === COLLECTIBLE_TYPES.MONEY) {
            this.state.pickupMoney(); // Refreshes the chase countdown
            this.policeManager.onChaseEvent();
        } else if (item.type === COLLECTIBLE_TYPES.BOMB) {
            // Inventory full — leave the bomb on the road (WP5 wires laying/exploding)
            if (!this.state.pickupBomb()) return;
        } else if (item.type === COLLECTIBLE_TYPES.REPAIR) {
            // Armor full — leave it on the road for later
            if (!this.state.repair()) return;
        } else if (item.type === COLLECTIBLE_TYPES.LIFE) {
            // At max lives — leave the extra life on the road
            if (!this.state.addLife()) return;
            this.uiManager.showToast(t('toast.life'));
        } else if (item.type === COLLECTIBLE_TYPES.NITRO) {
            // Stored for later (R / RB fires it); full — leave it on the road
            if (!this.state.pickupNitro()) return;
            // The first one each run says which button fires it
            if (!this.nitroHintShown) {
                this.nitroHintShown = true;
                this.uiManager.showToast(t(controlHint('toast.nitro')));
            }
        } else if (item.type === COLLECTIBLE_TYPES.ROCKET) {
            // Inventory full — leave the rocket on the road for later
            if (!this.state.pickupRocket()) return;
        } else if (item.type === COLLECTIBLE_TYPES.RAIL_PASS) {
            // Already holding one — leave it for after the ride
            if (!this.state.pickupRailPass()) return;
            this.uiManager.showToast(t('toast.railPass'));
        } else if (item.type === COLLECTIBLE_TYPES.DIAMOND) {
            // Left behind by a diamond truck the train wrecked
            this.state.pickupDiamond();
            this.policeManager.onChaseEvent();
            this.uiManager.showToast(t('toast.diamond', { amount: money(CONFIG.ECONOMY.DIAMOND_VALUE) }));
        }

        const feedback = PICKUP_FEEDBACK[item.type];
        if (feedback) {
            sparkBurst(this, item.visual.x, item.visual.y, { count: 6, radius: TILE_SIZE * 0.7, tint: feedback.tint });
            sfx(feedback.sound);
            floatText(this, item.visual.x, item.visual.y, feedback.text(), feedback.color);
        }

        this.mapManager.removeCollectible(item);
        // A dropped diamond isn't part of the spawn pool, so nothing replaces it
        if (item.type !== COLLECTIBLE_TYPES.DIAMOND) {
            this.mapManager.spawnRandomCollectibles(1);
        }
    }
}

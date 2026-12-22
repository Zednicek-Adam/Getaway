import Phaser from 'phaser';
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from '../constants';
import { CONFIG } from '../config';
import { Job, keyOf, planJob, distance } from '../campaign';
import { SideB, recordSpots } from '../sideB';
import { DAILY_TARGET, radioRandom } from '../daily';
import { Run } from '../run';
import { collectibleWeights } from '../garage';
import { Atmosphere } from '../objects/Atmosphere';
import { Driver } from '../objects/Driver';
import { Collectible } from '../objects/Collectible';
import { DiamondCar } from '../objects/DiamondCar';
import { MapManager } from '../managers/MapManager';
import { PoliceManager } from '../managers/PoliceManager';
import { RailManager } from '../managers/RailManager';
import { UIManager } from '../managers/UIManager';
import { Weapons } from '../managers/Weapons';
import { Navigation } from '../managers/Navigation';
import { money } from '../ui/ui';
import { TouchControls, touchControlsActive } from '../ui/touchControls';
import { onScreenResize, viewScales, HudSpace } from '../screen';
import { explosion, rearVector, sparkBurst } from '../fx';
import { t } from '../i18n';
import { playMusic, stopMusic, sfx, setLoopsMuted } from '../audio/sound';
import { DriveSoundscape } from '../audio/driveSoundscape';
import { PoliceSoundscape } from '../audio/policeSoundscape';

export class GameScene extends Phaser.Scene {
    constructor() { super({ key: 'GameScene' }); }

    init(data) {
        this.run = data?.run ?? new Run(data);
        this.split = this.run.states.length === 2;
        this.reduced = this.run.progress.reducedMotion;
        this.elapsed = 0;
        this.gameOver = this.started = this.overlay = this.passing = false;
        this.secretSpawned = false;
        this.focusRemaining = this.nextFocus = 0;
        this.newPaint = null;
    }

    create() {
        const run = this.run;
        const rand = run.daily ? radioRandom(run.options.seed) : Math.random;
        const map = this.mapManager = new MapManager(this, MAP_WIDTH, MAP_HEIGHT, run.region, rand);
        this.hitTarget = false;
        map.generate();
        map.collectibleWeights = () => collectibleWeights(run.states[0].wallet);
        this.job = new Job(run.story ? planJob(map, run.region) : []);
        this.sideB = new SideB(recordSpots(map, this.job.stops), run.mode);
        this.handoffAt = 0;
        for (const p of [...this.job.stops, ...this.sideB.spots]) map.reserved.add(keyOf(p));
        map.render();
        map.renderLandmarks();
        this.railManager = new RailManager(this, map);
        this.weapons = new Weapons(this);
        this.drivers = run.states.map((state, index) => new Driver(this, state, index));
        this.policeManager = new PoliceManager(this, map, this.drivers);
        this.spawnTruck();
        this.placeLoot();

        this.setupCameras();
        this.atmosphere = new Atmosphere(this);
        this.uiManager = new UIManager(this);
        this.navigation = new Navigation(this);
        this.touchControls = new TouchControls(this);
        onScreenResize(this, () => {
            this.resizeViews();
            this.atmosphere.relayout();
            this.uiManager.relayout();
            this.touchControls.relayout();
            this.refreshHud();
        });

        this.input.keyboard.on('keydown-ESC', event => { if (!event.repeat) this.pauseRun(); });
        const onBlur = () => { if (this.started && this.scene.isActive()) this.pauseRun(); };
        this.game.events.on('blur', onBlur);
        this.events.once('shutdown', () => this.game.events.off('blur', onBlur));
        this.setupAudio();
        this.events.once('shutdown', () => {
            // Moving to the next chapter keeps all stats and both inventories.
            if (!this.passing) run.finish();
        });
        this.refreshHud();
    }

    placeLoot() {
        const map = this.mapManager;
        const { x, y } = map.base.pad;
        // A reliable first shield and a short banking route in either direction.
        for (const sign of [-1, 1]) {
            for (const [step, type] of [[2, 'repair'], [4, 'money'], [6, 'money']]) {
                const px = x + sign * step, py = y + 1;
                if (!map.isRoad(px, py) || map.reserved.has(px + ',' + py)) continue;
                map.collectibles.push(new Collectible(this, type, px, py));
            }
        }
        // One free sample near the tracks. A licence restocks a pass at every
        // new stop and also adds them to the regular pickup pool.
        const tickets = map.spawnable.filter(p => !map.reserved.has(keyOf(p)) &&
            !map.getCollectibleAt(p.x, p.y) && map.rail.crossings.some(i => distance(p, map.rail.line.cells[i]) === 2));
        for (const p of map.shuffleInPlace(tickets).slice(0, 3)) {
            map.collectibles.push(new Collectible(this, 'railPass', p.x, p.y));
        }
        map.spawnRandomCollectibles(CONFIG.COLLECTIBLES.INITIAL_COUNT);
    }

    setupCameras() {
        this.views = this.drivers.map((d, index) => {
            const camera = index === 0 ? this.cameras.main : this.cameras.add();
            camera.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
            camera.startFollow(d.car.visual, true, 0.19, 0.19);
            return camera;
        });
        this.hudCamera = this.cameras.add();
        this.hudSpace = new HudSpace(this);
        this.resizeViews();
        // HUD containers are the only top-level objects the overlay sees.
        // Include dynamically spawned objects (sparks, rockets and patrols).
        const filter = () => {
            const bit = this.hudCamera.id;
            for (const child of this.children.list) {
                if (!child.isHudLayer) child.cameraFilter |= bit;
            }
        };
        this.events.on('prerender', filter);
        this.events.once('shutdown', () => this.events.off('prerender', filter));
    }

    resizeViews() {
        const { width, height } = this.scale;
        const cssPerPixel = this.scale.displaySize.width / width;
        const { mapZoom, uiScale } = viewScales(cssPerPixel, touchControlsActive(), width > height);
        const cols = this.split && width >= height ? 2 : 1;
        const rows = this.split && cols === 1 ? 2 : 1;
        this.views.forEach((v, i) => {
            const w = width / cols, h = height / rows;
            v.setViewport(i % cols * w, Math.floor(i / cols) * h, w, h);
            v.setZoom(this.split ? Math.min(1.25, 0.78 * mapZoom) : mapZoom);
            v.centerOn(this.drivers[i].car.visual.x, this.drivers[i].car.visual.y);
        });
        this.hudCamera.setViewport(0, 0, width, height);
        this.hudSpace.setScale(this.split ? Math.min(1.125, uiScale) : uiScale);
    }

    leadCameras(delta) {
        this.drivers.forEach((d, i) => {
            const v = this.views[i];
            const rear = rearVector(d.car.direction);
            const lead = this.reduced || !d.car.isMoving ? 0 : (this.split ? 56 : 76);
            const k = 1 - Math.exp(-delta / 250);
            v.setFollowOffset(v.followOffset.x + k * (rear.x * lead - v.followOffset.x),
                v.followOffset.y + k * (rear.y * lead - v.followOffset.y));
        });
    }

    shake(driver, ms, intensity) {
        if (!this.reduced) this.views[driver.index].shake(ms, intensity);
    }

    setupAudio() {
        const bar = [0, 6, 12, 36, 18, 27][this.run.index];
        playMusic('gameplay', { restart: true, bar });
        this.time.delayedCall(90, () => sfx('radio_' + this.run.region.id));
        this.policeSounds = new PoliceSoundscape();
        this.driveSounds = new DriveSoundscape();
        this.listeners = this.drivers.map(d => d.car.visual);
        const mute = () => setLoopsMuted(true);
        const resume = () => {
            this.overlay = false;
            setLoopsMuted(false);
        };
        this.events.on('pause', mute);
        this.events.on('resume', resume);
        this.events.once('shutdown', () => {
            this.events.off('pause', mute);
            this.events.off('resume', resume);
            this.policeSounds.stopAll();
            this.driveSounds.stop();
            setLoopsMuted(false);
        });
    }

    crossingFocus() {
        if (this.reduced || this.split || this.run.timed || this.elapsed < this.nextFocus) return;
        this.nextFocus = this.elapsed + 5400;
        this.focusRemaining = 520;
        sfx('brakeCue');
    }

    pauseRun() {
        if (this.gameOver || this.overlay) return;
        this.overlay = true;
        this.scene.pause();
        this.scene.launch('PauseScene');
    }

    openGarage(driver) {
        if (this.gameOver || this.overlay) return;
        if (!driver.atHome || driver.car.isMoving || this.run.timed) {
            driver.tell(t(this.run.timed ? 'drive.noGarage' : 'drive.homeGarage'));
            sfx('denied');
            return;
        }
        this.overlay = true;
        this.scene.pause();
        this.scene.launch('GarageScene', {
            gameState: driver.state, progress: this.run.progress, wallet: driver.state.wallet, states: this.run.states,
            onUnlock: () => this.run.unlock(driver.state.wallet),
        });
    }

    update(time, delta) {
        if (this.gameOver || this.overlay) return;
        delta = Math.min(delta, 100);
        // A brief chance to brake at a closing gate. Never slow another
        // player's view or a timed competition. The par clock stays real.
        const clockDelta = delta;
        if (this.focusRemaining > 0) {
            this.focusRemaining -= delta;
            delta *= 0.48;
        }
        this.elapsed += delta;
        for (const driver of this.drivers) {
            driver.drive(time, delta);
            if (this.gameOver) return;
        }
        if (!this.started && this.drivers.some(d => !d.car.waitingForInput)) this.started = true;
        if (this.started) {
            this.job.update(clockDelta);
            if (this.run.timed) {
                const before = this.run.remaining;
                this.run.timer -= delta;
                const left = this.run.remaining;
                if (left < before && left <= 5 && left > 0) sfx('countdown', left === 1 ? 1.5 : 1);
            }
        } else if (this.run.timed) {
            // Let both players read the screen. A timed run always starts at
            // the same point on the train's timetable, even after a long wait.
            this.navigation.update();
            this.atmosphere.update();
            this.refreshHud();
            return;
        }
        this.policeManager.update(time, delta);
        this.diamondCar?.update(time, delta);
        this.updateTrain(delta);
        this.weapons.update(delta);
        for (const driver of this.drivers) {
            driver.interact(delta);
            if (this.gameOver) return;
        }
        if (this.run.daily && !this.hitTarget && this.run.score >= DAILY_TARGET) {
            this.hitTarget = true;
            sfx('onAir');
            this.notify(t('daily.made'));
        }
        if (this.run.timed && this.run.timer <= 0) return this.finish('time');
        this.leadCameras(delta);
        this.navigation.update(delta);
        this.atmosphere.update();
        this.driveSounds.update(this, this.listeners);
        this.policeSounds.update({
            units: this.policeManager.units, helicopter: this.policeManager.helicopter,
            listeners: this.listeners,
        });
        this.refreshHud();
    }

    refreshHud() {
        this.uiManager.update();
        this.touchControls.update();
    }

    notify(message, index) { this.uiManager.showToast(message, index); }

    updateTrain(delta) {
        const rail = this.railManager;
        const events = rail.update(delta);
        if (events.includes('departed') && this.job.goal?.type === 'vault') rail.run.flagVault();
        if (events.includes('arrived') && rail.vaultOpen) {
            const { x, y } = rail.train.carPosition(1);
            sparkBurst(this, x, y, { count: 10, tint: 0xffd040 });
            if (this.job.goal?.type === 'vault') this.notify(t('toast.vaultOpen'));
        }
        for (const unit of [...this.policeManager.units]) {
            if (!rail.hits(unit)) continue;
            explosion(this, unit.visual.x, unit.visual.y);
            this.policeManager.destroyUnit(unit);
        }
        if (this.diamondCar && rail.hits(this.diamondCar)) this.removeTruck(true);
    }

    visitGoal(driver, rolling = false) {
        const goal = this.job.goal;
        if (!goal) return;
        const car = driver.car;
        const { x, y } = rolling ? goal : driver.landed;
        const hit = this.job.visit(driver.index, x, y,
            { horn: driver.honked, vault: rolling || this.railManager.vaultOpen });
        if (!hit) return;
        driver.prize(hit.payout + hit.bonus, hit.heat);
        if (hit.type === 'vault' || hit.type === 'recover') {
            if (hit.type === 'vault') driver.state.addStars(this.run.final ? 2 : 1);
            driver.state.invulnRemaining = Math.max(driver.state.invulnRemaining, 1600);
            driver.chase();
            driver.state.repair();
            driver.state.pickupNitro();
        }
        if (this.job.goal?.type === 'vault') {
            this.railManager.run.flagVault();
            driver.state.pickupRocket();
        }
        sparkBurst(this, car.visual.x, car.visual.y, { count: 18, radius: 65, tint: this.run.region.color });
        if (this.job.complete) {
            if (driver.state.carried > 0) driver.deposit();
            return this.finish('clear');
        }
        sfx(hit.type === 'tower' ? 'tuned' : 'signal', 1 + this.job.index * 0.09);
        this.notify(hit.bonus ? t('drive.delivery') : t('radio.' + hit.type));
    }

    takeRecord(driver) {
        const { index, landed } = driver;
        const tape = this.sideB;
        if (tape.claim(index, landed, this.elapsed)) {
            driver.prize(0, 2);
            // The navigator who chose the record keeps the return leg. A
            // crewmate on the same detour can go back to covering the job.
            for (const d of this.drivers) {
                if (d !== driver && d.detour === 'record') d.detour = null;
            }
            this.notify(t(this.run.versus ? 'drive.taken' : 'drive.bSide', { n: index + 1, cash: money(tape.amount) }));
            sfx('tuned');
        }
        if (!driver.atHome) return;
        const pay = tape.deliver(index);
        if (!pay) return;
        if (driver.detour === 'record') driver.detour = null;
        driver.prize(pay);
        const car = this.run.collectRecord();
        const notice = car ? t('drive.remix', { car: car.name }) : t('drive.remixBank', { cash: money(pay) });
        this.time.delayedCall(150, () => this.notify(notice));
        this.newPaint = car?.name;
        sfx('secret');
    }

    exchange(driver) {
        if (!this.split) return false;
        const i = driver.index;
        const other = this.drivers[1 - i];
        const a = driver.car.visual, b = other.car.visual;
        const gap = Math.hypot(a.x - b.x, a.y - b.y) / TILE_SIZE;
        // Only a carrier can give up a co-op package. Rivals steal it from
        // the other seat, and a short grace period prevents instant returns.
        if (!driver.atHome && this.sideB.steal(i, gap, this.elapsed)) {
            this.notify(t('drive.stolen', { n: i + 1 }));
            driver.state.repair();
            driver.state.pickupNitro();
            driver.state.invulnRemaining = Math.max(driver.state.invulnRemaining, 1550);
            driver.prize(0, 1);
            sfx('tuned');
            return true;
        }
        if (this.run.team && gap <= 1.65 && this.elapsed >= this.handoffAt && !other.atHome &&
            this.job.handoff(i, other.index)) {
            this.handoffAt = this.elapsed + 1400;
            this.notify(t('drive.passed', { n: other.index + 1 }));
            other.prize(0, 1);
            sfx('tuned');
            return true;
        }
        return false;
    }

    honk(driver, sound) {
        const { car, state } = driver;
        const { x, y } = car.visual;
        sfx(sound, state.car.horn, { pan: this.split ? driver.index ? 0.5 : -0.5 : 0 });
        driver.popup(t('drive.honk'), 'white');
        if (!car.isMoving && this.mapManager.isStationPad(car.gridX, car.gridY) &&
            this.railManager.run.callExpress()) {
            this.notify(t('rail.called'));
            sfx('whistle');
            return;
        }
        if (this.exchange(driver)) {
            driver.honked = false;
            return;
        }
        if (sound === 'encore') this.secret('encore');
        else if (state.onRails || this.mapManager.isCrossing(car.gridX, car.gridY) ||
            this.railManager.train.sprites.some(s => Math.hypot(s.x - x, s.y - y) < 225)) {
            this.time.delayedCall(280, () => {
                if (!this.gameOver) { sfx('whistle'); this.secret('answer'); }
            });
        } else if (driver.atHome && !this.secretSpawned) {
            this.secretSpawned = true;
            this.navigation.garageCat();
            this.secret('cat');
        }
        if (!driver.atHome && this.job.goal?.type !== 'tower' && this.elapsed >= driver.nextTaunt &&
            this.policeManager.units.some(u => this.policeManager.distanceTo(u, driver) <= 5)) {
            driver.nextTaunt = this.elapsed + 7000;
            state.addStars(1);
            driver.chase();
        }
    }

    secret(key) {
        if (!this.run.discover(key)) return;
        this.notify(t('secret.' + key));
        sfx('secret');
    }

    spawnTruck() {
        const { x, y } = this.mapManager.base.pad;
        const p = this.mapManager.getSpawnPointAwayFrom(x, y, CONFIG.DIAMOND_CAR.SPAWN_MIN_DIST);
        this.diamondCar = new DiamondCar(this, p.x, p.y, this.mapManager);
        this.diamondCar.faceAnyOpenDirection();
    }

    removeTruck(wrecked) {
        const { gridX: x, gridY: y, visual } = this.diamondCar;
        if (wrecked) {
            explosion(this, visual.x, visual.y);
            if (!this.mapManager.getCollectibleAt(x, y)) {
                this.mapManager.collectibles.push(new Collectible(this, 'diamond', x, y));
            }
        } else sparkBurst(this, visual.x, visual.y, { count: 14, tint: 0x9ff6ff });
        this.diamondCar.destroy();
        this.diamondCar = null;
        this.time.delayedCall(CONFIG.DIAMOND_CAR.RESPAWN_MS, () => { if (!this.gameOver) this.spawnTruck(); });
    }

    carsCollide(a, b) {
        return Math.hypot(a.visual.x - b.visual.x, a.visual.y - b.visual.y) < TILE_SIZE * 0.59;
    }

    finish(reason) {
        if (this.gameOver) return;
        this.gameOver = true;
        this.policeSounds.stopAll();
        this.driveSounds.stop();
        stopMusic(0.35);
        const clear = reason === 'clear' ? this.run.clear(this.job) : null;
        this.passing = !!clear && !this.run.final;
        const record = this.passing ? null : this.run.finish();
        sfx(clear ? 'onAir' : this.run.timed ? 'finish' : 'gameOver');
        this.refreshHud();
        this.scene.pause();
        this.hudCamera.setVisible(false);
        if (this.run.daily) {
            this.scene.launch('DailyScene', { record, dispatch: this.run.options, reason });
            return;
        }
        this.scene.launch('DebriefScene', { run: this.run, reason, record, clear, paint: this.newPaint });
    }
}

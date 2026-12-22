import { CONFIG } from '../config';
import { PoliceCar } from '../objects/PoliceCar';
import { SwatVan } from '../objects/SwatVan';
import { Roadblock } from '../objects/Roadblock';
import { Helicopter } from '../objects/Helicopter';
import { DIRECTIONS } from '../constants';
import { sfx } from '../audio/sound';

const UNIT_TYPES = ['police', 'swat'];

// Owns the mixed police fleet (regular cars + SWAT vans): reconciles per-type
// unit count and speed to the star table each frame, tracks the player's
// last-known position, and handles despawns and bombed-unit respawns.
export class PoliceManager {
    constructor(scene, mapManager, drivers) {
        this.scene = scene;
        this.mapManager = mapManager;
        this.drivers = drivers;
        this.focus = drivers[0];
        this.units = [];
        this.pendingRespawns = [];
        this.roadblocks = [];
        this.roadblockTimer = 0;
        this.helicopter = null;
    }

    get state() { return this.focus.state; }
    get playerCar() { return this.focus.car; }

    // A close suspect wins over one across town. Extra stars attract patrols
    // from further away, so a crew member can deliberately draw off pursuit.
    targetFor(unit) {
        let target = this.focus;
        let best = -Infinity;
        for (const driver of this.drivers) {
            if (!driver.state.isChasing()) continue;
            const score = driver.state.stars * 4 - this.distanceTo(unit, driver);
            if (score > best) { target = driver; best = score; }
        }
        return target;
    }

    distanceTo(unit, driver) {
        return Math.abs(driver.car.gridX - unit.gridX) + Math.abs(driver.car.gridY - unit.gridY);
    }

    update(time, delta) {
        this.focus = this.drivers.reduce((a, b) => {
            const priority = d => (d.state.isChasing() ? 6 : 0) + d.state.stars;
            return priority(b) > priority(a) ? b : a;
        });
        // Deferred replacements count against the quota. Counting only live
        // units here used to replace a bombed patrol on the very next frame.
        this.pendingRespawns = this.pendingRespawns.filter(entry => {
            entry.remaining -= delta;
            return entry.remaining > 0;
        });
        for (const type of UNIT_TYPES) {
            const pending = this.pendingRespawns.filter(p => p.type === type).length;
            const target = this.targetCount(type);
            while (this.countOf(type) + pending < target) this.spawnUnit(type);
            const surplus = this.countOf(type) - target;
            if (surplus > 0) this.despawnFarthest(surplus, type);
        }
        for (const unit of this.units) {
            unit.driver = this.targetFor(unit);
            unit.target = unit.driver.car;
            if (unit.unitType === 'police') {
                unit.moveConfig.duration = CONFIG.POLICE.BY_STARS[unit.driver.state.stars].duration;
            }
            unit.update(time, delta);
        }
        for (const d of this.drivers) if (this.isPlayerSpotted(d)) this.onChaseEvent(d);

        const cfg = CONFIG.POLICE.BY_STARS[this.state.stars];

        // Roadblocks: drop one every INTERVAL_MS while chasing at 4+, capped
        if (cfg.roadblocks && this.state.isChasing()) {
            this.roadblockTimer += delta;
            if (this.roadblockTimer >= CONFIG.ROADBLOCK.INTERVAL_MS) {
                this.roadblockTimer = 0;
                if (this.roadblocks.length < CONFIG.ROADBLOCK.MAX_ACTIVE) {
                    this.trySpawnRoadblock();
                }
            }
        } else {
            // No-op when already empty; only clears when the flag/chase is off
            this.despawnRoadblocks();
            this.roadblockTimer = 0;
        }

        // Helicopter: exists only at 5★ while chasing; follows the player in px space
        if (cfg.heli && this.state.isChasing() && !this.mapManager.region.canopy) {
            if (!this.helicopter) {
                this.helicopter = new Helicopter(
                    this.scene, this.playerCar.visual.x, this.playerCar.visual.y - 400);
            }
            this.helicopter.update(delta, this.playerCar.visual.x, this.playerCar.visual.y);
        } else if (this.helicopter) {
            this.helicopter.destroy();
            this.helicopter = null;
        }
    }

    targetCount(type) {
        const count = CONFIG.POLICE.BY_STARS[this.state.stars].units[type] || 0;
        return type === 'police' && this.drivers.length > 1 ? count + 1 : count;
    }

    countOf(type) {
        return this.units.filter(u => u.unitType === type).length;
    }

    spawnUnit(type) {
        const viable = this.mapManager.spawnable.filter(p => !this.mapManager.isBlocked(p.x, p.y) &&
            this.drivers.every(d => Math.abs(d.car.gridX - p.x) + Math.abs(d.car.gridY - p.y) >= CONFIG.POLICE.SPAWN_MIN_DIST) &&
            this.units.every(u => Math.abs(u.gridX - p.x) + Math.abs(u.gridY - p.y) > 4));
        const spawn = viable[Math.floor(this.mapManager.rand() * viable.length)] ?? this.mapManager.getSpawnPointAwayFrom(
            this.playerCar.gridX, this.playerCar.gridY, CONFIG.POLICE.SPAWN_MIN_DIST);
        const unit = type === 'swat'
            ? new SwatVan(this.scene, spawn.x, spawn.y, this.mapManager, this.playerCar, this)
            : new PoliceCar(this.scene, spawn.x, spawn.y, this.mapManager, this.playerCar, this);
        unit.faceAnyOpenDirection();
        this.units.push(unit);
        return unit;
    }

    // Remove the n units of the given type farthest from the player; units
    // within the spot radius never vanish in view (deferred — retried next
    // frame naturally)
    despawnFarthest(n, type) {
        const manhattan = u => Math.min(...this.drivers.map(d => this.distanceTo(u, d)));

        const candidates = this.units
            .filter(u => u.unitType === type)
            .sort((a, b) => manhattan(b) - manhattan(a));
        for (const unit of candidates) {
            if (n <= 0) break;
            if (manhattan(unit) <= CONFIG.CHASE.SPOT_RADIUS) continue;
            this.removeUnit(unit);
            n--;
        }
    }

    // Bombed/rocketed unit — remove immediately, queue a typed replacement
    destroyUnit(unit) {
        this.removeUnit(unit);
        this.pendingRespawns.push({
            remaining: CONFIG.POLICE.RESPAWN_AFTER_BOMB_MS,
            type: unit.unitType,
        });
    }

    // Apply damage; destroy at 0 hp (returns true), otherwise stun the survivor
    damageUnit(unit, amount) {
        unit.hp -= amount;
        if (unit.hp <= 0) {
            this.destroyUnit(unit);
            return true; // destroyed
        }
        unit.stun(CONFIG.DAMAGE.POLICE_STUN_MS); // survivor reels
        sfx('clang');
        return false;
    }

    removeUnit(unit) {
        const index = this.units.indexOf(unit);
        if (index > -1) {
            this.units.splice(index, 1);
        }
        unit.destroy();
    }

    despawnAll() {
        for (const unit of this.units) {
            unit.destroy();
        }
        this.units = [];
        this.pendingRespawns = [];
        for (const d of this.drivers) d.lastKnown = null;

        // Tear down roadblocks (also clears the blocked overlay) and the heli
        this.despawnRoadblocks();
        this.roadblockTimer = 0;
        if (this.helicopter) {
            this.helicopter.destroy();
            this.helicopter = null;
        }
    }

    isPlayerSpotted(driver = this.focus) {
        if (!driver.state.isChasing()) return false;
        if (this.isHeliOverhead(driver)) return true;
        const radius = (this.mapManager.region.sight ?? CONFIG.CHASE.SPOT_RADIUS) - (driver.state.car.stealth ?? 0);
        return this.units.some(u => !u.stunRemaining && this.distanceTo(u, driver) <= radius &&
            !this.scene.railManager.blocksView(u, driver.car));
    }

    isHeliOverhead(driver = this.focus) {
        return !!this.helicopter && this.helicopter.isOverPlayer(driver.car.visual.x, driver.car.visual.y);
    }

    trySpawnRoadblock() {
        const player = this.playerCar;

        let dx = 0;
        let dy = 0;
        switch (player.direction) {
            case DIRECTIONS.UP: dy = -1; break;
            case DIRECTIONS.DOWN: dy = 1; break;
            case DIRECTIONS.LEFT: dx = -1; break;
            case DIRECTIONS.RIGHT: dx = 1; break;
        }

        let x = player.gridX;
        let y = player.gridY;
        let steps = 0;
        for (let i = 0; i < CONFIG.ROADBLOCK.MAX_AHEAD; i++) {
            if (!this.mapManager.isRoad(x + dx, y + dy)) break;
            x += dx;
            y += dy;
            steps++;
        }

        // Rejection conditions
        if (steps < CONFIG.ROADBLOCK.MIN_AHEAD) return;                 // too close / road too short
        if (this.mapManager.reserved.has(x + ',' + y) || this.mapManager.isStationPad(x, y)) return;
        if (this.drivers.some(d => Math.abs(d.car.gridX - x) + Math.abs(d.car.gridY - y) < 4)) return;
        if (this.mapManager.isBasePad(x, y)) return;                    // never on the safehouse pad
        if (this.mapManager.getFuelStationAt(x, y)) return;            // never on a fuel pad
        if (this.mapManager.isBlocked(x, y)) return;                    // already blocked
        if (this.mapManager.isCrossing(x, y)) return;                   // never on the tracks
        if (this.mapManager.getCollectibleAt(x, y)) return;            // don't bury a pickup
        if (x === player.gridX && y === player.gridY) return;          // player's current tile
        if (x === player.targetX && y === player.targetY) return;      // player's target tile
        // Never bury a laid bomb — it could never detonate (cops route around
        // blocked tiles, so nothing would ever trigger its collision).
        if (this.scene.weapons.bombs.some(b => b.gridX === x && b.gridY === y)) return;

        this.mapManager.setBlocked(x, y, true);
        this.roadblocks.push(new Roadblock(this.scene, x, y));
        sfx('roadblock');
    }

    getRoadblockAt(x, y) {
        return this.roadblocks.find(rb => rb.gridX === x && rb.gridY === y) || null;
    }

    destroyRoadblock(rb) {
        const index = this.roadblocks.indexOf(rb);
        if (index > -1) {
            this.roadblocks.splice(index, 1);
        }
        this.mapManager.setBlocked(rb.gridX, rb.gridY, false);
        rb.destroy();
    }

    despawnRoadblocks() {
        for (const rb of this.roadblocks) {
            this.mapManager.setBlocked(rb.gridX, rb.gridY, false);
            rb.destroy();
        }
        this.roadblocks = [];
    }

    // A chase (re)started or refreshed — the cops know where it happened
    onChaseEvent(driver = this.focus) {
        driver.lastKnown = { x: driver.car.gridX, y: driver.car.gridY };
    }

    getCollidingUnit(carsCollide, playerCar) {
        return this.units.find(unit => !unit.stunRemaining && carsCollide(playerCar, unit)) || null;
    }
}

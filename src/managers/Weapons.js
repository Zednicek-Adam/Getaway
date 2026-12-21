import { Bomb } from '../objects/Bomb';
import { Rocket } from '../objects/Rocket';
import { CONFIG } from '../config';
import { TILE_SIZE } from '../constants';
import { explosion, smokePuff, sparkBurst } from '../fx';
import { sfx } from '../audio/sound';
import { t } from '../i18n';

// Track ownership so heat, cargo and records go to the right driver even
// when both players fire at once. Rockets and bombs never hurt crew members.
export class Weapons {
    constructor(scene) {
        this.scene = scene;
        this.bombs = [];
        this.rockets = [];
    }

    drop(driver) {
        const { gridX: x, gridY: y } = driver.car;
        if (this.bombs.some(b => b.gridX === x && b.gridY === y) || !driver.state.useBomb()) {
            sfx('denied');
            return;
        }
        const bomb = new Bomb(this.scene, x, y);
        bomb.owner = driver;
        this.bombs.push(bomb);
        sfx('bombDrop');
    }

    fire(driver) {
        if (!driver.state.useRocket()) {
            sfx('denied');
            return;
        }
        const car = driver.car;
        const rocket = new Rocket(this.scene, car.gridX, car.gridY, car.direction);
        rocket.owner = driver;
        this.rockets.push(rocket);
        sfx('rocket');
    }

    detonate(projectile, targets) {
        const { owner, gridX, gridY } = projectile;
        explosion(this.scene, (gridX + 0.5) * TILE_SIZE, (gridY + 0.5) * TILE_SIZE);
        this.scene.shake(owner, 160, 0.005);
        sfx('explosion');
        for (const unit of targets) {
            if (this.scene.policeManager.damageUnit(unit, 1)) owner.state.onPoliceDestroyed();
        }
        if (targets.length) owner.state.onPoliceBombed();
    }

    impact(r) {
        const { gridX: x, gridY: y, owner } = r;
        const { railManager: rail, policeManager: police, mapManager: map } = this.scene;
        if (r.tilesTraveled <= CONFIG.ROCKET.RANGE_TILES && rail.isTrainAt(x, y)) {
            this.detonate(r, []);
            if (rail.run.breach()) {
                // A rolling heist can bypass the wait at the station. A shot
                // only opens one car, even when two rockets arrive together.
                if (this.scene.job.goal?.type === 'vault') this.scene.visitGoal(owner, true);
                else owner.prize(900, 3);
                owner.state.pickupRailPass();
                owner.tell(t('rail.breach'));
                sfx('bullion');
            } else sfx('clang');
            return true;
        }
        if (!map.isRoad(x, y) || r.tilesTraveled > CONFIG.ROCKET.RANGE_TILES) {
            sparkBurst(this.scene, r.visualX, r.visualY, { count: 5, radius: 34, tint: 0xffb060 });
            smokePuff(this.scene, r.visualX, r.visualY, { scale: 1.4, depth: 2 });
            sfx('fizzle');
            return true;
        }
        const block = police.getRoadblockAt(x, y);
        if (block) {
            police.destroyRoadblock(block);
            this.detonate(r, []);
            return true;
        }
        const unit = police.units.find(u => (u.gridX === x && u.gridY === y) ||
            (u.isMoving && u.targetX === x && u.targetY === y));
        if (!unit) return false;
        this.detonate(r, [unit]);
        return true;
    }

    update(delta) {
        this.bombs = this.bombs.filter(bomb => {
            const expired = bomb.update(delta);
            const targets = this.scene.policeManager.units.filter(u => u.gridX === bomb.gridX && u.gridY === bomb.gridY);
            if (targets.length) this.detonate(bomb, targets);
            else if (!expired) return true;
            bomb.destroy();
            return false;
        });
        this.rockets = this.rockets.filter(rocket => {
            if (rocket.update(delta) !== 'advanced' || !this.impact(rocket)) return true;
            rocket.destroy();
            return false;
        });
    }
}

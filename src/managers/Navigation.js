import { findPath } from '../pathfinding';
import { keyOf } from '../campaign';
import { TILE_SIZE } from '../constants';
import { label, toCss } from '../ui/ui';
import { sfx } from '../audio/sound';

import { ART } from '../art';
const cx = x => (x + 0.5) * TILE_SIZE;

// Players share the same world, but each camera gets its own recommended line.
// The line is guidance only. It never writes to the driver's steering queue.
export class Navigation {
    constructor(scene) {
        this.scene = scene;
        this.map = scene.mapManager;
        this.routes = scene.drivers.map((d, i) => {
            const line = scene.add.graphics().setDepth(0.17);
            const next = scene.add.graphics().setDepth(0.18);
            scene.views.forEach((v, j) => { if (i !== j) v.ignore([line, next]); });
            return { line, next, path: [] };
        });
        this.ring = scene.add.graphics().setDepth(0.4);
        this.glow = scene.add.image(0, 0, 'glow').setDepth(0.34).setBlendMode('ADD').setScale(3.2);
        this.goal = scene.add.image(0, 0, 'dispatch', 0).setDepth(2.2);
        this.tags = scene.drivers.map((d, i) => {
            const tag = label(scene, 0, 0, 'P' + (i + 1), { size: 16, color: toCss(d.color) });
            return tag.setOrigin(0.5, 1).setDepth(2.8).setVisible(scene.split);
        });
        this.update();
    }

    garageCat() {
        const { x, y } = this.map.base.building;
        const cat = this.scene.add.image(cx(x), cx(y), 'dispatch', ART.dispatch.cat).setDepth(2.2);
        if (!this.scene.reduced) this.scene.tweens.add({
            targets: cat, y: cat.y - 20, ease: 'Back.easeOut', duration: 380,
        });
        this.scene.time.delayedCall(500, () => sfx('cat'));
    }

    targetFor(d) {
        const { job, drivers, diamondCar } = this.scene;
        if (job.carrier !== null && job.carrier !== d.index) {
            const car = drivers[job.carrier].car;
            return { x: car.gridX, y: car.gridY, type: 'cover' };
        }
        if (job.goal) return job.goal;
        if (d.state.carried > 0) return { ...this.map.base.pad, type: 'home' };
        if (diamondCar) return { x: diamondCar.gridX, y: diamondCar.gridY, type: 'truck' };
        return null;
    }

    update() {
        const { job, elapsed, reduced, drivers } = this.scene;
        const pulse = reduced ? 0 : Math.sin(elapsed / 220);
        const p = job.goal;
        this.ring.clear();
        this.goal.setVisible(!!p);
        this.glow.setVisible(!!p);
        if (p) {
            const x = cx(p.x), y = cx(p.y);
            const color = ['home', 'air'].includes(p.type) ? 0xffca4e : 0x68fff4;
            this.glow.setPosition(x, y).setAlpha(0.55 + pulse * 0.12).setTint(color);
            this.goal.setFrame(ART.dispatch[p.type]).setPosition(x, Math.round(y - 60 + pulse * 4));
            const r = Math.round(25 + pulse * 2);
            for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
                const px = x + dx * r, py = y + dy * r;
                this.ring.fillStyle(color).fillRect(px - (dx > 0 ? 13 : 0), py, 16, 3)
                    .fillRect(px, py - (dy > 0 ? 13 : 0), 3, 16);
            }
            this.ring.fillStyle(color).fillTriangle(x - 7, y - 34, x + 7, y - 34, x, y - 26);
        }
        for (const d of drivers) {
            const tag = this.tags[d.index];
            if (this.scene.split) {
                const stacked = drivers.every(k => Math.hypot(k.car.visual.x - d.car.visual.x, k.car.visual.y - d.car.visual.y) < 52);
                // Everyone spawns at the same pad. While the cars overlap,
                // give each view its own driver instead of hiding one under the other.
                const bit = this.scene.views[1 - d.index].id;
                for (const obj of [tag, d.car.visual]) {
                    if (stacked) obj.cameraFilter |= bit;
                    else obj.cameraFilter &= ~bit;
                }
                tag.setPosition(d.car.visual.x, d.car.visual.y - 26);
            }
            this.updateLine(d, this.routes[d.index], this.targetFor(d));
        }
    }

    updateLine(d, route, target) {
        const { car } = d;
        const map = this.map;
        const key = [car.gridX, car.gridY, target && keyOf(target), this.scene.job.index,
            this.scene.policeManager.roadblocks.length, d.state.onRails].join('/');
        if (route.key === key) return;
        route.key = key;
        route.line.clear();
        route.next.clear();
        route.path = [];
        route.target = target;
        if (!target) return;
        const start = { x: car.gridX, y: car.gridY };
        if (d.state.onRails && !map.isRoad(start.x, start.y)) {
            const i = d.rail.nextCrossingAhead(car);
            if (i == null) return;
            Object.assign(start, d.rail.line.cells[i]);
        }
        const path = avoid => findPath((x, y) => map.isRoad(x, y) && (!avoid || !map.blocked.has(x + ',' + y)),
            start.x, start.y, target.x, target.y, { maxNodes: map.width * map.height });
        route.path = path(true) ?? path(false) ?? [];
        // For free riding the radar points to the courier. Keep the street
        // clear until the player has a bag to take back to the garage.
        if (target.type === 'truck' || target.type === 'cover') return;
        const color = ['air', 'home'].includes(target.type) ? 0xffdc5d : 0x60fff1;
        let prev = start;
        for (const [i, p] of route.path.slice(0, 10).entries()) {
            const dx = p.x - prev.x, dy = p.y - prev.y;
            const x = cx(prev.x) + dx * 32, y = cx(prev.y) + dy * 32;
            const a = i < 3 ? 0.98 : 1 - i * 0.068;
            const g = i === 0 ? route.next : route.line;
            g.fillStyle(0x04152c, a * 0.95).fillRect(x - 8, y - 8, 16, 16);
            g.fillStyle(color, a);
            for (let k = -2; k <= 2; k++) {
                const f = 3 - Math.abs(k) * 3;
                g.fillRect(x + f * dx + k * 3 * dy - 2, y + f * dy + k * 3 * dx - 2, 5, 5);
            }
            prev = p;
        }
    }
}

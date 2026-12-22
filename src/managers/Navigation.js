import { findPath } from '../pathfinding';
import { keyOf, distances } from '../campaign';
import { t } from '../i18n';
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
        this.record = scene.add.image(0, 0, 'dispatch', ART.dispatch.record).setDepth(0.54);
        this.recordGlow = scene.add.image(0, 0, 'glow').setTint(0xfe4ca6).setDepth(0.43)
            .setScale(2.4).setBlendMode('ADD');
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

    mainTarget(d) {
        const { job, sideB, drivers, run } = this.scene;
        const home = type => ({ ...this.map.base.pad, type });
        if (job.carrier !== null && job.carrier !== d.index) {
            return { ...drivers[job.carrier].landed, type: 'cover' };
        }
        if (job.goal) return job.goal;
        if (sideB.carrier === d.index) return home('booking');
        if (d.state.carried >= 1200 || (run.timed && run.remaining <= 12 && d.state.carried > 0)) {
            return home('home');
        }
        if (run.versus && sideB.carrier !== null) return { ...drivers[sideB.carrier].landed, type: 'steal' };
        if (sideB.spot) return { ...sideB.spot, type: 'hot' };
        return home('home');
    }

    targetFor(d) {
        const { sideB } = this.scene;
        if (d.detour === 'record') {
            if (sideB.spot) return sideB.spot;
            if (sideB.carrier === d.index) return { ...this.map.base.pad, type: 'bankRecord' };
        }
        if (d.detour === 'fuel') return d.pumpTarget;
        if (d.detour === 'station') return { ...this.map.rail.station.pad, type: 'station' };
        if (d.detour === 'home') return { ...this.map.base.pad, type: 'home' };
        return this.mainTarget(d);
    }

    cycle(d) {
        const { scene, map } = this;
        const options = [null];
        if (scene.run.story && (scene.sideB.spot || scene.sideB.carrier === d.index)) options.push('record');
        options.push('fuel', 'station', 'home');
        d.detour = options[(options.indexOf(d.detour) + 1) % options.length];
        if (d.detour === 'fuel') {
            const start = map.isRoad(d.landed.x, d.landed.y) ? d.landed :
                map.rail.line.cells[scene.railManager.nextCrossingAhead(d.car)];
            const costs = distances(map, start);
            const pumps = map.fuelStations.map(f => f.pad);
            const pad = pumps.sort((a, b) => costs.get(keyOf(a)) - costs.get(keyOf(b)))[0];
            d.pumpTarget = { ...pad, type: 'fuel' };
        }
        d.tell(t('drive.switch', { name: t('job.' + this.targetFor(d).type) }));
        sfx('menuMove');
    }

    update() {
        const { job, elapsed, reduced, drivers } = this.scene;
        const pulse = reduced ? 0 : Math.sin(elapsed / 220);
        const p = job.goal;
        const { sideB } = this.scene;
        const spot = sideB.spot;
        const owner = sideB.carrier !== null ? drivers[sideB.carrier].car.visual : null;
        this.record.setVisible(!!spot || !!owner);
        this.recordGlow.setVisible(!!spot);
        if (spot) {
            const y = cx(spot.y) + pulse * 4;
            this.record.setPosition(cx(spot.x), y).setScale(1.05);
            this.recordGlow.setPosition(cx(spot.x), y).setAlpha(0.64 + pulse * 0.1);
        } else if (owner) this.record.setPosition(owner.x - 26, owner.y - 20).setScale(0.65);
        this.ring.clear();
        this.goal.setVisible(!!p);
        this.glow.setVisible(!!p);
        if (p) {
            const x = cx(p.x), y = cx(p.y);
            const color = ['home', 'air'].includes(p.type) ? 0xffca4e : 0x68fff4;
            this.glow.setPosition(x, y).setAlpha(0.55 + pulse * 0.12).setTint(color);
            this.goal.setFrame(ART.dispatch[p.type === 'recover' ? 'tape' : p.type]).setPosition(x, Math.round(y - 60 + pulse * 4));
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
        const key = [car.gridX, car.gridY, target && keyOf(target), target?.type, this.scene.job.index,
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
        const color = target.type === 'cover' ? this.scene.drivers[1 - d.index].color :
            ['air', 'home', 'booking', 'bankRecord'].includes(target.type) ? 0xffdc5d :
            ['steal', 'record', 'hot'].includes(target.type) ? 0xff7cae :
                target.type === 'fuel' ? 0x7dff9d : target.type === 'station' ? 0xc79aff : 0x60fff1;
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

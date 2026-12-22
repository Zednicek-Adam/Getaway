import { DAILY_TARGET } from '../daily';
import { TILE_SIZE } from '../constants';
import { ICON } from '../art';
import { formatDuration } from '../bests';
import { label, type, fit, panel, icon, money, UI_COLORS, toCss } from '../ui/ui';
import { controlHint, touchControlsActive } from '../ui/touchControls';
import { t } from '../i18n';

const ANGLE = [0, 180, -90, 90];
const GOLD = 0xffcf58, MINT = 0x60fff1;
const seconds = ms => Math.ceil(ms / 1000) + 'S';

function updateText(obj, text, max) {
    if (obj.text === text) return;
    obj.setText(text);
    if (max) fit(obj, max);
}

// One radar per viewport. The street grid is static. Pips share a dynamic
// layer, redrawn at 10Hz, which is plenty at three to four pixels per tile.
class Radar {
    constructor(scene, layer, x, y, size) {
        this.scene = scene;
        this.size = size;
        this.x = x;
        this.y = y;
        const map = scene.mapManager;
        this.step = size / map.width;
        const g = scene.add.graphics({ x, y });
        this.dots = scene.add.graphics({ x, y });
        this.next = 0;
        layer.add([g, this.dots]);
        const tile = Math.ceil(this.step);
        g.fillStyle(0x080e25).fillRect(0, 0, size, size);
        g.fillStyle(0x344263);
        for (const p of map.roads) {
            g.fillRect(Math.floor(p.x * this.step), Math.floor(p.y * this.step), tile, tile);
        }
        g.fillStyle(0xa388ce);
        for (const p of map.rail.line.cells) {
            g.fillRect(Math.floor(p.x * this.step), Math.floor(p.y * this.step), tile, tile);
        }
        for (const { pad } of map.fuelStations) this.dot(g, pad, 0x6fe89a, 5);
        this.dot(g, map.base.pad, GOLD, 9);
        this.dot(g, map.rail.station.pad, 0xf3a4ff, 8);
    }

    dot(g, p, color, size) {
        const x = Math.round((p.x + 0.5) * this.step - size / 2);
        const y = Math.round((p.y + 0.5) * this.step - size / 2);
        g.fillStyle(0x090d20).fillRect(x - 1, y - 1, size + 2, size + 2);
        g.fillStyle(color).fillRect(x, y, size, size);
    }

    update(driver) {
        const s = this.scene;
        if (s.elapsed < this.next) return;
        this.next = s.elapsed + 100;
        const g = this.dots.clear();
        const path = s.navigation.routes[driver.index];
        if (path.target && path.target.type !== 'truck') {
            g.fillStyle(0x6ff5e7, 0.9);
            for (const p of path.path) g.fillRect(Math.round(p.x * this.step), Math.round(p.y * this.step), 3, 3);
        }
        for (const unit of s.policeManager.units) {
            if (unit.sirenOn) this.dot(g, { x: unit.gridX, y: unit.gridY }, 0xff4362, 5);
        }
        for (const c of s.railManager.crossings) if (c.closed) this.dot(g, c.cell, 0xff5237, 5);
        const train = s.railManager.train.sprites;
        for (let i = train.length - 1; i >= 0; i--) {
            const v = train[i];
            this.dot(g, { x: v.x / TILE_SIZE - 0.5, y: v.y / TILE_SIZE - 0.5 },
                i === 0 ? 0xffffff : s.railManager.run.bullion ? GOLD : 0xb48afd, 4);
        }
        if (s.diamondCar) this.dot(g, { x: s.diamondCar.gridX, y: s.diamondCar.gridY }, 0x49a8ff, 6);
        if (s.sideB.spot) this.dot(g, s.sideB.spot, 0xff5d9f, 9);
        if (path.target && !['cover', 'steal'].includes(path.target.type)) {
            const p = path.target;
            const size = s.reduced ? 12 : 13 + Math.round(2 * Math.sin(s.elapsed / 190));
            g.lineStyle(2, ['home', 'air', 'booking', 'bankRecord'].includes(p.type) ? GOLD : MINT);
            g.strokeRect((p.x + 0.5) * this.step - size / 2, (p.y + 0.5) * this.step - size / 2, size, size);
        }
        for (const d of s.drivers) {
            const p = { x: d.car.visual.x / TILE_SIZE - 0.5, y: d.car.visual.y / TILE_SIZE - 0.5 };
            this.dot(g, p, d === driver ? 0xffffff : d.color, d === driver ? 8 : 6);
            if (d === driver) g.fillStyle(d.color).fillRect((p.x + 0.5) * this.step - 2, (p.y + 0.5) * this.step - 2, 4, 4);
        }
    }
}

class Dashboard {
    constructor(scene, root, d) {
        this.scene = scene;
        this.d = d;
        const view = scene.views[d.index], scale = scene.hudSpace.uiScale;
        this.width = Math.round(view.width / scale);
        this.height = Math.round(view.height / scale);
        const w = this.width, h = this.height;
        const short = this.short = w < 850;
        const layer = this.layer = scene.add.container(view.x / scale, view.y / scale);
        root.add(layer);
        const add = o => { layer.add(o); return o; };
        const mark = (x, y, key, z = 1) => add(icon(scene, x, y, key).setScale(z));
        const title = (x, y, str, color = UI_COLORS.white, size = 16, origin = 0) =>
            add(label(scene, x, y, str, { color, size, stroke: 2, shadow: false }).setOrigin(origin, 0.5));
        const read = (x, y, str, color = UI_COLORS.white, size = 23, origin = 0) =>
            add(type(scene, x, y, str, { color, size }).setOrigin(origin, 0.5));

        // Keep the map centre free for turns. Compact gauges trade labels
        // for the same icon language used on the street and on the gamepad.
        const statsW = short ? 196 : 274;
        add(panel(scene, 14, 14, statsW, 152));
        mark(39, 39, 'coin', 0.92);
        mark(39, 74, 'bag', 0.92);
        if (!short) {
            read(61, 39, t('hud.bank'), UI_COLORS.dim, 19);
            read(61, 74, t('hud.carry'), UI_COLORS.dim, 19);
        }
        this.bank = title(statsW - 1, 39, '$0', UI_COLORS.gold, 16, 1);
        this.carry = title(statsW - 1, 74, '$0', UI_COLORS.white, 16, 1);
        mark(39, 108, 'heart', 0.88);
        this.lives = title(60, 108, '');
        mark(113, 108, 'shield', 0.88);
        this.shields = title(134, 108, '');
        this.ticket = mark(174, 108, 'ticket', 0.95);
        mark(39, 141, 'fuel', 0.8);
        this.gas = add(scene.add.graphics());
        this.gear = [];
        const gearW = statsW / 3;
        for (const [i, key] of ['bomb', 'rocket', 'bolt'].entries()) {
            const x = 14 + i * gearW;
            add(panel(scene, x, 168, gearW - 1, 46));
            mark(x + gearW * 0.32, 191, key, short ? 0.82 : 1);
            this.gear.push(title(x + gearW * 0.58, 191, '0'));
        }
        this.gaugeW = statsW - 66;
        this.combo = read(25, 238, '', UI_COLORS.gold, 25);
        this.combo.setStroke('#080e22', 6);

        const radarSize = short ? 128 : 178;
        const radarW = radarSize + 20;
        const rx = w - radarW - 14;
        add(panel(scene, rx, 14, radarW, radarSize + 129));
        this.stars = Array.from({ length: 5 }, (_, i) =>
            mark(rx + 10 + radarSize * (i + 0.5) / 5, 39, 'starEmpty', short ? 0.76 : 0.93));
        this.chase = add(scene.add.rectangle(rx + 10, 58, radarSize, 4, 0xff4265).setOrigin(0));
        this.radar = new Radar(scene, layer, rx + 10, 69, radarSize);
        this.eta = read(rx + radarW / 2, radarSize + 89, '', UI_COLORS.purple, short ? 17 : 20, 0.5);

        const gps = t(controlHint('drive.pickRoute', d));
        read(rx + radarW / 2, radarSize + 118, gps, UI_COLORS.cyan, short ? 16 : 20, 0.5);
        const hit = scene.add.zone(rx + radarW / 2, 70 + radarSize / 2, radarW, radarSize + 128)
            .setScrollFactor(0).setInteractive({ useHandCursor: true });
        hit.on('pointerdown', () => d.input.actions.gps());
        add(hit);

        const available = rx - statsW - 38;
        this.jobW = Math.min(490, available);
        this.center = Math.round((rx + statsW + 14) / 2);
        const mx = this.center, mw = this.jobW;
        add(panel(scene, mx - mw / 2, 14, mw, short ? 88 : 98, 'teal'));
        this.channel = read(mx, 40, '', toCss(scene.run.region.color), short ? 19 : 21, 0.5);
        this.objective = read(mx, short ? 74 : 79, '', UI_COLORS.white, short ? 25 : 31, 0.5);
        this.progress = add(scene.add.graphics());
        this.info = read(mx, 143, '', UI_COLORS.gold, 25, 0.5).setStroke('#090d21', 6);

        this.queue = add(scene.add.container(w / 2, h - 46));
        this.queue.add(panel(scene, -85, -27, 170, 54));
        this.queue.add(type(scene, -65, 0, t('hud.next'), { size: 19, color: UI_COLORS.dim }).setOrigin(0, 0.5));
        this.arrows = [0, 1].map(i => {
            const obj = icon(scene, 12 + i * 36, 0, 'arrow');
            this.queue.add(obj);
            return obj;
        });
        this.notice = add(scene.add.container(w / 2, h * 0.73));
        const promptWidth = Math.min(w - 56, 630);
        this.notice.add(panel(scene, -promptWidth / 2, -44, promptWidth, 88, 'teal'));
        this.prompt = type(scene, 0, -15, '', { size: 28, color: UI_COLORS.cyan }).setOrigin(0.5);
        this.note = type(scene, 0, 16, '', { size: 21, color: UI_COLORS.dim }).setOrigin(0.5);
        this.notice.add([this.prompt, this.note]);
        this.promptWidth = promptWidth - 32;
        this.toast = add(scene.add.container(w / 2, short ? 198 : 193));
        this.toastText = type(scene, 0, 0, '', { size: 25, color: UI_COLORS.gold }).setOrigin(0.5).setStroke('#080b1b', 8);
        this.toast.add(this.toastText);
        this.toastUntil = 0;
    }

    message(text) {
        const room = this.short ? this.jobW : Math.max(this.jobW, this.width - 560);
        updateText(this.toastText, text, room);
        this.toastUntil = this.scene.elapsed + 1700;
    }

    update() {
        const { scene, d } = this, { state: s, car } = d;
        const { run, job } = scene;
        const rail = scene.railManager.run;
        const queue = car.turnQueue.items;
        const moneyLimit = this.short ? 130 : 135;
        updateText(this.bank, money(s.banked), moneyLimit);
        updateText(this.carry, money(s.carried), moneyLimit);
        updateText(this.lives, run.versus ? '--' : String(s.lives));
        updateText(this.shields, String(s.armor));
        this.ticket.setAlpha(s.onRails || s.railPasses ? 1 : 0.19);
        this.gas.clear().fillStyle(0x263451).fillRect(60, 135, this.gaugeW, 12);
        const fuel = s.fuel / s.maxFuel;
        this.gas.fillStyle(fuel < 0.2 ? 0xff5e6f : fuel < 0.45 ? GOLD : 0x7cedac)
            .fillRect(60, 135, Math.round(this.gaugeW * fuel), 12);
        for (let n = 1; n < 10; n++) this.gas.fillStyle(0x10162e).fillRect(60 + Math.floor(n * this.gaugeW / 10), 135, 2, 12);
        this.gear.forEach((obj, i) => {
            const count = [s.bombs, s.rockets, s.nitros][i];
            updateText(obj, String(count));
            obj.setAlpha(count ? 1 : 0.48);
        });
        this.gear[2].setTint(s.isNitroActive() ? MINT : 0xffffff);
        updateText(this.combo, d.streak.count > 1 ? d.streak.count + ' ' + t('drive.chain') + '  x' + d.streak.factor : '');
        this.stars.forEach((star, i) => star.setFrame(i < s.stars ? ICON.star : ICON.starEmpty));
        this.chase.setScale(s.chaseCountdown / 20000, 1);
        this.radar.update(d);
        const eta = rail.vaultOpen ? t('rail.open') + ' ' + seconds(rail.dwellRemaining) :
            t('rail.vault') + ' ' + seconds(rail.vaultEta);
        updateText(this.eta, eta, this.radar.size);
        if (rail.vaultOpen !== this.wasOpen) {
            this.wasOpen = rail.vaultOpen;
            this.eta.setColor(rail.vaultOpen ? UI_COLORS.gold : UI_COLORS.purple);
        }
        const prefix = scene.split ? 'P' + (d.index + 1) + '  /  ' : run.region.dial + ' FM   ';
        const channel = run.timed ? formatDuration(run.remaining) : t('region.' + run.region.id);
        if (run.timed) this.channel.setColor(run.remaining <= 10 ? UI_COLORS.red : UI_COLORS.gold);
        updateText(this.channel, prefix + channel, this.jobW - 20);
        const target = scene.navigation.targetFor(d).type;
        updateText(this.objective, t('job.' + target), this.jobW - 20);
        this.progress.clear();
        const w = (this.jobW - 22) / Math.max(1, job.stops.length);
        job.stops.forEach((_, i) => this.progress.fillStyle(i < job.index ? MINT : i === job.index ? GOLD : 0x334163)
            .fillRect(this.center - this.jobW / 2 + 12 + i * w, this.short ? 93 : 103, w - 4, 4));
        if (run.daily) {
            const ratio = Math.min(1, run.score / DAILY_TARGET);
            const left = this.center - this.jobW / 2 + 12;
            this.progress.fillStyle(0x334163).fillRect(left, 102, w, 5);
            this.progress.fillStyle(ratio === 1 ? MINT : GOLD).fillRect(left, 102, w * ratio, 5);
        }
        updateText(this.info, job.remaining > 0 ? '+$750  ' + seconds(job.remaining) :
            d.rush.pot ? t('drive.railExit', { cash: money(d.rush.pot) }) :
            s.onRails ? t('toast.onRails') : s.isNitroActive() ? 'NITRO  ' + seconds(s.nitroRemaining) :
            scene.sideB.carrier === d.index && target !== 'bankRecord' ? t('drive.ship') : '', this.jobW);
        this.arrows.forEach((a, i) => a.setAngle(ANGLE[queue[i]] ?? 0).setAlpha(i < queue.length ? 1 : 0.17));
        this.queue.setVisible(!touchControlsActive());
        this.toast.setAlpha(Math.max(0, Math.min(1, (this.toastUntil - scene.elapsed) / 240)));
        this.updatePrompt(target);
    }

    updatePrompt(target) {
        const { d, scene } = this;
        const car = d.car, rail = scene.railManager;
        const near = scene.job.goal && Math.abs(car.gridX - scene.job.goal.x) + Math.abs(car.gridY - scene.job.goal.y) <= 2;
        let message = '', sub = '';
        if (car.waitingForInput || (d.atHome && !car.isMoving)) {
            const go = controlHint('drive.go', d);
            message = scene.split && go === 'drive.goKeys' ? t(d.index ? 'drive.p2' : 'drive.p1') : t(go);
            sub = scene.run.daily ? t('daily.target', { cash: money(DAILY_TARGET) }) :
                scene.run.versus ? t('drive.duel') : !scene.started && !d.state.banked ?
                t('drive.route') : t(controlHint('toast.garage', d));
        } else if (d.danger && !car.halted) {
            message = t('rail.danger');
            sub = t(controlHint('rail.brake', d));
        } else if (target === 'steal' && scene.elapsed >= scene.sideB.protectedUntil &&
            scene.drivers.some(o => o !== d && Math.hypot(o.car.visual.x - car.visual.x,
                o.car.visual.y - car.visual.y) <= TILE_SIZE * 1.65)) {
            message = t('drive.steal');
        } else if (scene.job.goal?.type === 'tower' && near && target !== 'cover') {
            message = t(controlHint('drive.tune', d));
            sub = t('drive.inRange');
        } else if (target === 'vault' && scene.mapManager.isStationPad(car.gridX, car.gridY)) {
            message = t('rail.arrival') + ' ' + seconds(rail.run.vaultEta);
            sub = t(rail.run.express ? 'rail.wait' : 'rail.call');
        } else if (!car.isMoving && d.state.isOutOfFuel()) {
            message = t(controlHint('toast.dry', d));
            sub = t('drive.pumps');
        } else if (!car.isMoving) {
            message = car.halted ? t('drive.stopped') : t('drive.choose');
            sub = t(controlHint('drive.turn', d));
        }
        this.notice.setVisible(!!message);
        if (message) {
            this.prompt.setColor(d.danger ? UI_COLORS.red : UI_COLORS.cyan);
            updateText(this.prompt, message, this.promptWidth);
            this.prompt.setY(sub ? -15 : 0);
            updateText(this.note, sub, this.promptWidth);
        }
    }
}

export class UIManager {
    constructor(scene) {
        this.scene = scene;
        this.layer = scene.hudSpace.layer(100);
        this.relayout();
    }

    relayout() {
        const s = this.scene;
        this.layer.removeAll(true);
        this.boards = s.drivers.map(d => new Dashboard(s, this.layer, d));
        if (s.split) {
            const { width, height } = s.hudSpace;
            const wide = width >= height;
            this.layer.add(s.add.rectangle(width / 2, height / 2, wide ? 6 : width, wide ? height : 6, 0x070b1f));
        }
    }

    update() { for (const board of this.boards) board.update(); }

    showToast(text, index) {
        for (const board of this.boards) if (index == null || board.d.index === index) board.message(text);
    }
}

import { CONFIG } from '../config';
import { DIRECTIONS, MAP_WIDTH, MAP_HEIGHT } from '../constants';
import { ICON } from '../art';
import { label, panel, icon, money, UI_COLORS, dim, createMenu } from '../ui/ui';
import { controlHint, touchControlsActive } from '../ui/touchControls';
import { t } from '../i18n';
import { BEST_STATS, formatDuration } from '../bests';
import { NameField } from '../ui/nameField';

const HUD_DEPTH = 100;

// A run-summary value as the game-over panel prints it
function formatStat(kind, value) {
    if (kind === 'money') return money(value);
    if (kind === 'time') return formatDuration(value);
    return String(value);
}

// Fuel bar colour by fill level
const FUEL_COLOURS = [
    [0.5, 0x6fe08a],
    [0.2, 0xffc933],
    [0, 0xff4d5a],
];

export class UIManager {
    constructor(scene) {
        this.scene = scene;

        // Dirty-check cache of last rendered HUD values
        this.last = {};
        this.nitroTween = null;
        this.starTween = null;
        this.toast = null;
        this.fuelTween = null;
        this.gameOverBox = null;
        this.gameOverDim = null;
        this.nameField = null;

        // HUD pixels, scaled up on a phone (see HudSpace). Containers ignore
        // their children's depth, so each depth gets a layer of its own.
        this.space = scene.hudSpace;
        this.layer = this.space.layer(HUD_DEPTH);
        this.toastLayer = this.space.layer(150);
        this.gameOverLayer = this.space.layer(195);

        this.build();
    }

    // Lays the HUD out against the current canvas size. Everything built here
    // goes through fix(), which is how relayout() finds it again.
    build() {
        const scene = this.scene;
        this.objects = [];
        const { width, height } = this.space;

        // --- Status panel (top-left) -----------------------------------------
        this.fix(panel(scene, 16, 16, 344, 204));

        this.fix(icon(scene, 44, 46, 'coin'));
        this.fix(label(scene, 68, 38, t('hud.bank'), { color: UI_COLORS.dim }));
        this.bankText = this.fix(label(scene, 340, 38, '$0', { color: UI_COLORS.gold }).setOrigin(1, 0));

        this.fix(icon(scene, 44, 82, 'bag'));
        this.fix(label(scene, 68, 74, t('hud.carry'), { color: UI_COLORS.dim }));
        this.carryText = this.fix(label(scene, 340, 74, '$0').setOrigin(1, 0));

        // Life hearts — built to MAX_LIVES so the extra-life pickup has slots
        this.hearts = [];
        for (let i = 0; i < CONFIG.PLAYER.MAX_LIVES; i++) {
            this.hearts.push(this.fix(icon(scene, 44 + i * 34, 122, 'heart')));
        }

        // Armour pips: one per point, lit while held, hollow up to the cap.
        // Pool sized to the highest armor level so upgrades have slots; only
        // the first maxArmor are shown.
        this.shields = [];
        const maxShields = Math.max(...CONFIG.GARAGE.TRACKS.armor.values);
        for (let i = 0; i < maxShields; i++) {
            this.shields.push(this.fix(icon(scene, 44 + i * 30, 158, 'shield')));
        }

        // Fuel gauge: segmented bar
        this.fix(icon(scene, 44, 194, 'fuel'));
        this.gauge = { x: 68, y: 186, w: 192, h: 16 };
        const g = this.gauge;
        this.fix(scene.add.rectangle(g.x - 4, g.y - 4, g.w + 8, g.h + 8, 0x0a0b11).setOrigin(0));
        this.fix(scene.add.rectangle(g.x, g.y, g.w, g.h, 0x2a2e3f).setOrigin(0));
        this.fuelFill = this.fix(scene.add.rectangle(g.x, g.y, g.w, g.h, 0x6fe08a).setOrigin(0));
        this.fuelShine = this.fix(scene.add.rectangle(g.x, g.y, g.w, 4, 0xffffff, 0.35).setOrigin(0));
        for (let sx = g.x + 16; sx < g.x + g.w; sx += 16) {
            this.fix(scene.add.rectangle(sx - 1, g.y, 2, g.h, 0x0a0b11, 0.55).setOrigin(0));
        }
        this.fuelPercentText = this.fix(label(scene, 340, 186, '100%', { color: UI_COLORS.green }).setOrigin(1, 0));

        // --- Arsenal panel (under the status panel) ---------------------------
        this.fix(panel(scene, 16, 228, 344, 56));
        this.fix(icon(scene, 44, 256, 'bomb'));
        this.bombText = this.fix(label(scene, 66, 248, 'x0'));
        this.fix(icon(scene, 128, 256, 'rocket'));
        this.rocketText = this.fix(label(scene, 150, 248, 'x0', { color: UI_COLORS.orange }));
        this.nitroIcon = this.fix(icon(scene, 212, 256, 'bolt'));
        this.nitroText = this.fix(label(scene, 234, 248, 'x0', { color: UI_COLORS.cyan }));
        this.renderNitro(0, false);
        // Rail pass: lit while held, blinking while it's being ridden
        this.ticketIcon = this.fix(icon(scene, 318, 256, 'ticket'));
        this.ticketTween = null;
        this.renderTicket(0, false);

        // --- Wanted level (top-right) -----------------------------------------
        const wantedW = 5 * 40 + 36;
        const wx = width - 16 - wantedW;
        this.fix(panel(scene, wx, 16, wantedW, 96));
        this.fix(label(scene, wx + wantedW / 2, 28, t('hud.wanted'), { color: UI_COLORS.dim }).setOrigin(0.5, 0));
        this.stars = [];
        for (let i = 0; i < 5; i++) {
            this.stars.push(this.fix(icon(scene, wx + 38 + i * 40, 66, 'starEmpty')));
        }
        this.chaseBar = { x: wx + 18, y: 88, w: wantedW - 36, h: 8 };
        const c = this.chaseBar;
        this.chaseBarBg = this.fix(scene.add.rectangle(c.x, c.y, c.w, c.h, 0x2a2e3f).setOrigin(0).setVisible(false));
        this.chaseBarFill = this.fix(scene.add.rectangle(c.x, c.y, c.w, c.h, 0xff4d5a).setOrigin(0).setVisible(false));

        // --- Turn queue (bottom-centre) ----------------------------------------
        const qW = 96 + CONFIG.PLAYER.QUEUE_MAX * 44;
        const qx = (width - qW) / 2;
        const qy = height - 16 - 56;
        this.fix(panel(scene, qx, qy, qW, 56));
        this.fix(label(scene, qx + 18, qy + 20, t('hud.next'), { color: UI_COLORS.dim }));
        this.queueArrows = [];
        for (let i = 0; i < CONFIG.PLAYER.QUEUE_MAX; i++) {
            this.queueArrows.push(this.fix(icon(scene, qx + 118 + i * 44, qy + 28, 'arrow').setAlpha(0.15)));
        }
    }

    // Pin a display object to the screen above the world
    fix(obj) {
        this.objects.push(obj);
        this.layer.add(obj);
        return obj.setScrollFactor(0);
    }

    // The canvas changed size (a phone rotated): rebuild the HUD for the new
    // edges. The next update() redraws every value. A game over panel stays
    // up and is re-centred.
    relayout() {
        [this.nitroTween, this.starTween, this.fuelTween, this.ticketTween].forEach((tw) => tw && tw.stop());
        this.nitroTween = this.starTween = this.fuelTween = null;
        if (this.toast) {
            this.scene.tweens.killTweensOf(this.toast);
            this.toast.destroy();
            this.toast = null;
        }
        this.scene.tweens.killTweensOf(this.objects);
        this.objects.forEach((obj) => obj.destroy());
        this.last = {};
        this.build();
        const { line, crossings, station } = this.scene.mapManager.rail;
        this.initLoopMap(line, crossings, station);

        if (this.gameOverBox) {
            const { width, height } = this.space;
            this.scene.tweens.killTweensOf(this.gameOverBox);
            this.gameOverBox.setPosition(width / 2, height / 2);
            this.gameOverDim.setSize(this.scene.scale.width, this.scene.scale.height);
        }
    }

    changed(key, value) {
        if (this.last[key] === value) return false;
        this.last[key] = value;
        return true;
    }

    // A quick scale "punch" so changing numbers catch the eye
    punch(obj) {
        obj.setScale(1.25);
        this.scene.tweens.add({ targets: obj, scale: 1, duration: 180, ease: 'Back.easeOut' });
    }

    // Pure renderer: called every frame with a HUD snapshot
    // { banked, carried, lives, fuel, fuelMax, bombs, rockets, armor, maxArmor,
    //   nitros, nitroActive, railPasses, onRails, rail, queue, stars,
    //   chaseCountdown, chaseCountdownMax }
    update(hud) {
        // Punch only on gains: the pump drains these a dollar at a time, and
        // a punch per dollar would just shake
        const prevBanked = this.last.banked;
        if (this.changed('banked', hud.banked)) {
            this.bankText.setText(money(hud.banked));
            if (hud.banked > (prevBanked ?? 0)) this.punch(this.bankText);
        }

        const prevCarried = this.last.carried;
        if (this.changed('carried', hud.carried)) {
            this.carryText.setText(money(hud.carried));
            // Brighter while money is at risk
            this.carryText.setColor(hud.carried > 0 ? UI_COLORS.white : UI_COLORS.faint);
            if (hud.carried > (prevCarried ?? 0)) this.punch(this.carryText);
        }

        if (this.changed('lives', `${hud.lives}/${hud.maxLives}`)) {
            this.hearts.forEach((heart, i) => {
                heart.setVisible(i < hud.maxLives);
                heart.setFrame(i < hud.lives ? ICON.heart : ICON.heartEmpty);
            });
        }

        if (this.changed('fuel', `${hud.fuel}/${hud.fuelMax}`)) {
            this.renderFuel(hud.fuel, hud.fuelMax);
        }

        if (this.changed('bombs', hud.bombs)) {
            this.bombText.setText(`x${hud.bombs}`).setColor(hud.bombs > 0 ? UI_COLORS.white : UI_COLORS.faint);
        }

        if (this.changed('rockets', hud.rockets)) {
            this.rocketText.setText(`x${hud.rockets}`).setColor(hud.rockets > 0 ? UI_COLORS.orange : UI_COLORS.faint);
        }

        if (this.changed('armor', `${hud.armor}/${hud.maxArmor}`)) {
            this.renderArmor(hud.armor, hud.maxArmor);
        }

        if (this.changed('nitro', `${hud.nitros}/${hud.nitroActive}`)) {
            this.renderNitro(hud.nitros, hud.nitroActive);
        }

        if (this.changed('ticket', `${hud.railPasses}/${hud.onRails}`)) {
            this.renderTicket(hud.railPasses, hud.onRails);
        }

        if (hud.rail) this.renderLoopMap(hud.rail);

        const queue = hud.queue || [];
        if (this.changed('queue', queue.join(','))) {
            this.renderQueue(queue);
        }

        if (this.changed('stars', hud.stars)) {
            this.renderStars(hud.stars);
        }

        this.renderChaseBar(hud.chaseCountdown, hud.chaseCountdownMax);
    }

    // Shields: lit for each armor point held, hollow for the empty slots
    renderArmor(armor, maxArmor) {
        this.shields.forEach((s, i) => {
            s.setVisible(i < maxArmor);
            s.setFrame(i < armor ? ICON.shield : ICON.shieldEmpty);
        });
    }

    // Stored charges read like the other ammo; the icon is dim with none in
    // stock, and both flash while a boost is burning
    renderNitro(count, active) {
        if (this.nitroTween) {
            this.nitroTween.stop();
            this.nitroTween = null;
        }
        this.nitroText.setText(`x${count}`);
        const targets = [this.nitroIcon, this.nitroText];
        targets.forEach(t => t.setAlpha(active || count > 0 ? 1 : 0.25));
        if (active) {
            this.nitroTween = this.scene.tweens.add({
                targets, alpha: 0.35, duration: 180, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
            });
        }
    }

    renderTicket(passes, onRails) {
        if (this.ticketTween) {
            this.ticketTween.stop();
            this.ticketTween = null;
        }
        this.ticketIcon.setAlpha(passes > 0 || onRails ? 1 : 0.2);
        if (onRails) {
            this.ticketTween = this.scene.tweens.add({
                targets: this.ticketIcon, alpha: 0.3, duration: 220, yoyo: true, repeat: -1,
            });
        }
    }

    // Railway map (top-right, under the wanted panel): the loop, its
    // crossings and station drawn once, the train and the player each frame
    initLoopMap(line, crossings, station) {
        const { width } = this.space;
        const size = 148;
        const x0 = width - 16 - size;
        const y0 = 120;
        this.fix(panel(this.scene, x0, y0, size, size));
        const inner = size - 20;
        const scale = inner / Math.max(MAP_WIDTH, MAP_HEIGHT);
        this.loopMap = { x: x0 + 10, y: y0 + 10, scale };
        const at = (p) => ({ x: this.loopMap.x + p.x * scale, y: this.loopMap.y + p.y * scale });

        const g = this.fix(this.scene.add.graphics());
        const pts = line.mids.map(at);
        for (const [w, colour] of [[5, 0x0a0b11], [3, 0x8a8f99]]) {
            g.lineStyle(w, colour);
            g.beginPath();
            g.moveTo(pts[0].x, pts[0].y);
            pts.forEach(p => g.lineTo(p.x, p.y));
            g.closePath();
            g.strokePath();
        }
        for (const i of crossings) {
            const c = at({ x: line.cells[i].x + 0.5, y: line.cells[i].y + 0.5 });
            g.fillStyle(0xffc933).fillRect(Math.round(c.x) - 2, Math.round(c.y) - 2, 4, 4);
        }
        if (station) {
            const c = at({ x: station.pad.x + 0.5, y: station.pad.y + 0.5 });
            g.fillStyle(0x0a0b11).fillRect(Math.round(c.x) - 4, Math.round(c.y) - 4, 8, 8);
            g.fillStyle(0xb98af0).fillRect(Math.round(c.x) - 3, Math.round(c.y) - 3, 6, 6);
        }
        this.loopDots = this.fix(this.scene.add.graphics());
    }

    // { train: [{x, y}], player: {x, y}, bullion } in tile units
    renderLoopMap(rail) {
        if (!this.loopMap) return;
        const { x, y, scale } = this.loopMap;
        const g = this.loopDots.clear();
        rail.train.forEach((p, k) => {
            const colour = k === 0 ? 0x6fe08a : k === 1 && rail.bullion ? 0xffc933 : 0x2f7a4f;
            g.fillStyle(colour).fillRect(Math.round(x + p.x * scale) - 2, Math.round(y + p.y * scale) - 2, 4, 4);
        });
        const px = Math.round(x + rail.player.x * scale);
        const py = Math.round(y + rail.player.y * scale);
        g.fillStyle(0x0a0b11).fillRect(px - 4, py - 4, 8, 8);
        g.fillStyle(0xff4d5a).fillRect(px - 3, py - 3, 6, 6);
    }

    renderStars(stars) {
        if (this.starTween) {
            this.starTween.stop();
            this.starTween = null;
        }
        this.stars.forEach((s, i) => {
            s.setAlpha(1).setFrame(i < stars ? ICON.star : ICON.starEmpty);
            if (i === stars - 1) this.punch(s);
        });
        if (stars > 0) {
            // Earned stars flash like a light bar
            this.starTween = this.scene.tweens.add({
                targets: this.stars.slice(0, stars), alpha: 0.45, duration: 280, yoyo: true, repeat: -1,
            });
        }
    }

    renderChaseBar(countdown, countdownMax) {
        const active = countdown > 0;
        if (this.changed('chaseActive', active)) {
            this.chaseBarBg.setVisible(active);
            this.chaseBarFill.setVisible(active);
        }
        if (!active) return;

        const fraction = Math.max(0, Math.min(1, countdown / countdownMax));
        // Snap to 2px steps so the bar shrinks on the pixel grid
        const w = Math.round((fraction * this.chaseBar.w) / 2) * 2;
        if (this.changed('chaseWidth', w)) {
            this.chaseBarFill.width = w;
        }
    }

    renderQueue(queue) {
        const angleByDirection = {
            [DIRECTIONS.UP]: 0,
            [DIRECTIONS.RIGHT]: 90,
            [DIRECTIONS.DOWN]: 180,
            [DIRECTIONS.LEFT]: 270,
        };

        this.queueArrows.forEach((arrow, i) => {
            if (i < queue.length) {
                arrow.setAngle(angleByDirection[queue[i]]).setAlpha(1);
            } else {
                arrow.setAngle(0).setAlpha(0.15); // Dim unused slot
            }
        });
    }

    renderFuel(fuel, fuelMax) {
        const fraction = Math.max(0, Math.min(1, fuel / fuelMax));
        const w = Math.round((fraction * this.gauge.w) / 2) * 2;
        this.fuelFill.width = w;
        this.fuelShine.width = w;

        const colour = FUEL_COLOURS.find(([min]) => fraction > min || min === 0)[1];
        this.fuelFill.setFillStyle(colour);
        const css = `#${colour.toString(16).padStart(6, '0')}`;
        this.fuelPercentText.setText(`${Math.floor(fraction * 100)}%`).setColor(css);

        // Low fuel: the gauge blinks
        const low = fraction < 0.2;
        if (low && !this.fuelTween) {
            this.fuelTween = this.scene.tweens.add({
                targets: [this.fuelFill, this.fuelPercentText], alpha: 0.3, duration: 260, yoyo: true, repeat: -1,
            });
        } else if (!low && this.fuelTween) {
            this.fuelTween.stop();
            this.fuelTween = null;
            this.fuelFill.setAlpha(1);
            this.fuelPercentText.setAlpha(1);
        }
    }

    // A new toast replaces the one on screen rather than drawing over it
    showToast(text) {
        if (this.toast) {
            this.scene.tweens.killTweensOf(this.toast);
            this.toast.destroy();
        }
        const { width } = this.space;
        const t = label(this.scene, 0, 0, text, { size: 16, color: UI_COLORS.gold }).setOrigin(0.5);
        const w = Math.ceil((t.width + 48) / 2) * 2;
        // Under the wanted panel. With touch buttons it drops under the pause
        // button, and on a screen too narrow to pass the status panel (a
        // phone held upright), under that.
        let y = 150;
        if (touchControlsActive()) y = (width - w) / 2 < 16 + 344 + 16 ? 326 : 202;
        const bg = panel(this.scene, -w / 2, -26, w, 52, 'gold');
        const toast = this.scene.add.container(width / 2, y, [bg, t])
            .setScrollFactor(0).setScale(0.4).setAlpha(0);
        this.toastLayer.add(toast);
        this.toast = toast;

        this.scene.tweens.add({ targets: toast, scale: 1, alpha: 1, duration: 160, ease: 'Back.easeOut' });
        this.scene.tweens.add({
            targets: toast,
            y: y - 32,
            alpha: 0,
            delay: 900,
            duration: 600,
            ease: 'Sine.easeIn',
            onComplete: () => {
                toast.destroy();
                if (this.toast === toast) this.toast = null;
            },
        });
    }

    // `reason` is a GameState code: 'busted' or 'hitByTrain' (an empty tank
    // stopped costing a life)
    // `record` is what GameScene.recordRunBests returned (null draws no run
    // summary). A run that made the top runs also gets a box to name it;
    // ENTER in that box calls `restart`.
    showGameOver(reason, record, restart) {
        const scene = this.scene;
        const { width, height } = this.space;

        // The dim covers the whole canvas outside the HUD layers
        this.gameOverDim = dim(scene, 0.75).setDepth(190);

        // 736 tall (with the name box) still fits a phone held sideways
        // (960 / 1.125 HUD px)
        const named = !!(record && record.rank);
        const pw = 720;
        const ph = named ? 736 : 680;
        const top = -ph / 2;
        const box = scene.add.container(width / 2, height / 2).setScrollFactor(0);
        this.gameOverLayer.add(box);
        this.gameOverBox = box;
        box.add(panel(scene, -pw / 2, top, pw, ph, 'red'));

        // Hazard stripes along the top edge
        for (let x = -pw / 2 + 20; x < pw / 2 - 30; x += 32) {
            box.add(scene.add.rectangle(x, top + 22, 16, 8, 0xffc933).setOrigin(0));
        }

        box.add(label(scene, 0, top + 82, t('gameOver.title'), { size: 48, color: UI_COLORS.red }).setOrigin(0.5));
        box.add(label(scene, 0, top + 138, t(`gameOver.${reason}`), { size: 24, color: UI_COLORS.gold }).setOrigin(0.5));

        let y = top + 180;
        if (named) {
            this.addNameBox(box, y, record.name, restart);
            y += 56;
        }
        if (record) this.addRunSummary(box, y, record);

        // Drop-in entrance
        box.y = -ph;
        scene.tweens.add({ targets: box, y: height / 2, duration: 520, ease: 'Bounce.easeOut' });

        // Visual cue only: GameScene.handleGameOver already restarts on any
        // click or tap, ENTER or pad A/START, so the button itself must not restart a
        // second time.
        createMenu(scene, {
            x: 0, y: top + ph - 150, width: 320, items: [{ label: t('gameOver.restart'), action: () => {} }],
            container: box,
        });
        box.add(label(scene, 0, top + ph - 76, t(controlHint('gameOver.hint')), { size: 16, color: UI_COLORS.dim }).setOrigin(0.5));
    }

    // NAME and a box holding the run's name, which the player can change
    // before restarting. The box is an HTML input laid over the panel (see
    // NameField); this draws its frame.
    addNameBox(box, y, name, restart) {
        const scene = this.scene;
        const fieldH = 40;
        const fieldW = 256; // 12 characters of 16px, plus the padding
        const padX = 16;
        const fieldX = 328 - fieldW; // right edge lines up with the BEST column

        box.add(label(scene, -328, y + fieldH / 2, t('gameOver.name'), { color: UI_COLORS.dim }).setOrigin(0, 0.5));
        box.add(scene.add.rectangle(fieldX, y, fieldW, fieldH, 0x0a0b11, 0.75)
            .setOrigin(0).setStrokeStyle(2, 0xffc933));

        this.nameField = new NameField(scene, {
            value: name,
            width: fieldW - padX * 2,
            onEnter: restart,
            // Canvas pixels are HUD pixels times the HUD scale (HudSpace)
            place: () => {
                const s = this.space.uiScale;
                return { x: s * (box.x + fieldX + padX), y: s * (box.y + y + fieldH / 2 - 12), scale: s };
            },
        });
    }

    // What the name box holds, with the box removed; null when there's no box
    takeRunName() {
        if (!this.nameField) return null;
        const name = this.nameField.value;
        this.nameField.destroy();
        this.nameField = null;
        return name;
    }

    // The run's numbers next to the records, one row per stat. A record this
    // run beat shows NEW BEST in its record column, flashing.
    addRunSummary(box, y, { summary, bests, newBests, rank }) {
        const scene = this.scene;
        const statX = -328;
        const runX = 120;
        const bestX = 328;
        const rowH = 36;

        // A run that made the BEST RUNS list says where it landed
        if (rank) box.add(label(scene, statX, y, t('gameOver.topRun', { rank }), { color: UI_COLORS.gold }));
        box.add(label(scene, runX, y, t('gameOver.run'), { color: UI_COLORS.dim }).setOrigin(1, 0));
        box.add(label(scene, bestX, y, t('gameOver.best'), { color: UI_COLORS.dim }).setOrigin(1, 0));

        const fresh = [];
        BEST_STATS.forEach(({ key, kind }, i) => {
            const rowY = y + (i + 1) * rowH + 4;
            const isNew = newBests.includes(key);
            box.add(label(scene, statX, rowY, t(`stats.${key}`)));
            box.add(label(scene, runX, rowY, formatStat(kind, summary[key]), {
                color: isNew ? UI_COLORS.gold : UI_COLORS.white,
            }).setOrigin(1, 0));
            const best = isNew
                ? label(scene, bestX, rowY, t('gameOver.newBest'), { color: UI_COLORS.gold })
                : label(scene, bestX, rowY, formatStat(kind, bests[key]), { color: UI_COLORS.dim });
            box.add(best.setOrigin(1, 0));
            if (isNew) fresh.push(best);
        });

        if (fresh.length > 0) {
            scene.tweens.add({ targets: fresh, alpha: 0.3, duration: 260, yoyo: true, repeat: -1 });
        }
    }
}

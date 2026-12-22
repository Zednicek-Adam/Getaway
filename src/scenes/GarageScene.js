import Phaser from 'phaser';
import { CONFIG } from '../config';
import { canPurchase, purchase, canUnlock, unlock, statsForUpgrades } from '../garage';
import { line } from '../ui/radio';
import { carTexture } from '../campaign';
import { label, panel, icon, dim, money, fit, UI_COLORS, toCss } from '../ui/ui';
import { bindPad } from '../gamepad';
import { controlHint } from '../ui/touchControls';
import { sparkBurst } from '../fx';
import { t } from '../i18n';
import { useStage, stageOffset } from '../screen';
import { sfx, duckMusic } from '../audio/sound';

const TRACK_STATS = {
    engine: 'moveDuration', fuelTank: 'maxFuel', armor: 'maxArmor', bombBay: 'maxBombs', rocketRack: 'maxRockets',
};

const TRACK_ICONS = {
    engine: 'gauge',
    fuelTank: 'fuel',
    armor: 'shield',
    bombBay: 'bomb',
    rocketRack: 'rocket',
    railPass: 'ticket',
};

// Overlay scene over the paused GameScene — mirrors PauseScene: owns its
// keyboard listeners, closes by resuming + stopping itself. Renders the
// upgrade shop for this run. Rail pass licences persist (see onUnlock).
export class GarageScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GarageScene' });
    }

    init(data) {
        this.gameState = data.gameState;
        this.wallet = data.wallet;
        this.onUnlock = data.onUnlock;
        this.states = data.states;
        this.progress = data.progress;
        this.selectedIndex = data.selected ?? 0;
    }

    create() {
        const { width, height } = useStage(this, () => ({
            gameState: this.gameState, wallet: this.wallet, onUnlock: this.onUnlock,
            states: this.states, progress: this.progress, selected: this.selectedIndex,
        }));
        dim(this, 0.79);
        const large = this.large = stageOffset(this).y >= 360;
        const pw = large ? 1200 : 1040;
        const ph = large ? 1500 : 800;
        const left = (width - pw) / 2;
        const top = (height - ph) / 2;
        panel(this, left, top, pw, ph);

        const { car } = this.gameState;
        this.add.image(left + (large ? 124 : 90), top + (large ? 141 : 85),
            carTexture(car, this.progress), 2).setScale(large ? 3.2 : 1.95);
        const carX = left + (large ? 240 : 164);
        line(this, carX, top + (large ? 107 : 62), car.name, large ? 49 : 32, toCss(car.color), 253, 0);
        line(this, carX, top + (large ? 165 : 101), t(this.states.length > 1 ? 'garage.team' : 'garage.run'),
            large ? 34 : 22, UI_COLORS.dim, large ? 323 : 239, 0);
        const heading = width / 2 + (large ? 172 : 54);
        line(this, heading, top + (large ? 90 : 56), t('garage.title'), large ? 66 : 52, UI_COLORS.gold, 362);
        icon(this, heading - (large ? 166 : 114), top + (large ? 167 : 111), 'coin').setScale(large ? 1.6 : 1);
        this.bankReadout = line(this, heading - (large ? 132 : 87), top + (large ? 167 : 111),
            '', large ? 42 : 30, UI_COLORS.gold, 260, 0);

        const entries = [
            ...Object.keys(CONFIG.GARAGE.TRACKS).map(key => ({ key, kind: 'track' })),
            ...Object.keys(CONFIG.GARAGE.UNLOCKS).map(key => ({ key, kind: 'unlock' })),
        ];
        const rowW = pw - 80;
        const rowH = large ? 168 : 84;
        const rowsTop = top + (large ? 262 : 160);
        const spacing = large ? 184 : 96;
        const rowLeft = left + 40;

        this.rows = entries.map(({ key, kind }, i) => {
            const y = rowsTop + spacing * i + rowH / 2;
            const idle = panel(this, rowLeft, y - rowH / 2, rowW, rowH);
            const lit = panel(this, rowLeft, y - rowH / 2, rowW, rowH, 'gold').setVisible(false);
            icon(this, rowLeft + (large ? 84 : 52), y, TRACK_ICONS[key]).setScale(large ? 3.3 : 2);
            const name = line(this, rowLeft + (large ? 166 : 100), y - (large ? 32 : 0), t(`garage.${key}`),
                large ? 45 : 32, UI_COLORS.white, large ? 515 : 300, 0);

            // Level pips — one per purchasable level (unlocks have none)
            const pips = [];
            const pipsX = rowLeft + (large ? 705 : 430);
            for (let p = 0; kind === 'track' && p < CONFIG.GARAGE.MAX_LEVEL; p++) {
                const px = pipsX + p * 40;
                this.add.rectangle(px, y - 16, 32, 32, 0x0a0b11).setOrigin(0);
                const fill = this.add.rectangle(px + 4, y - 12, 24, 24, 0xffc933).setOrigin(0);
                const shine = this.add.rectangle(px + 4, y - 12, 24, 6, 0xfff09a).setOrigin(0);
                pips.push({ fill, shine });
            }

            const valueX = large ? 166 : kind === 'track' ? 575 : 430;
            const value = line(this, rowLeft + valueX, y + (large ? 31 : 0), '', large ? 39 : 25,
                UI_COLORS.dim, large ? 520 : 240, 0);
            const price = line(this, rowLeft + rowW - 32, y, '', large ? 49 : 32, UI_COLORS.gold, 215, 1);

            // Interactive hit-area spanning the row for hover-select + click-buy
            const hit = this.add.zone(rowLeft + rowW / 2, y, rowW, rowH).setInteractive({ useHandCursor: true });
            hit.on('pointerover', () => this.move(i));
            hit.on('pointerdown', () => { this.select(i); this.attemptPurchase(); });

            return { key, kind, y, idle, lit, name, pips, value, price, priceX: price.x };
        });

        const hint = t(controlHint('garage.hint'));
        line(this, width / 2, top + ph - (large ? 72 : 40), hint, large ? 37 : 26, UI_COLORS.dim, pw - 36);

        this.select(this.selectedIndex);
        this.refreshRows();

        // Keyboard
        const up = () => this.move((this.selectedIndex - 1 + this.rows.length) % this.rows.length);
        const down = () => this.move((this.selectedIndex + 1) % this.rows.length);
        const buy = () => this.attemptPurchase();
        const nav = { ArrowUp: up, ArrowDown: down, KeyW: up, KeyS: down, Enter: buy, Space: buy };
        this.input.keyboard.on('keydown', e => { if (!e.repeat) nav[e.code]?.(); });
        duckMusic(true);
        const close = () => {
            duckMusic(false);
            this.scene.resume('GameScene');
            this.scene.stop();
        };
        const size = large ? 131 : 88;
        this.createCloseButton(left + pw - 24 - size, top + 24, size, close);

        this.input.keyboard.on('keydown-ESC', close);
        this.input.keyboard.on('keydown-G', close);
        this.input.keyboard.on('keydown-P', close);

        // Gamepad — Y opened the garage, so Y closes it too, like G
        bindPad(this, { up, down, a: buy, b: close, y: close, start: close });
    }

    // An X in the panel's top-right corner, the only way out on a touch screen
    createCloseButton(x, y, size, close) {
        const idle = panel(this, x, y, size, size);
        const lit = panel(this, x, y, size, size, 'red').setVisible(false);
        label(this, x + size / 2, y + size / 2, 'X', { size: 32, color: UI_COLORS.red }).setOrigin(0.5);
        const hit = this.add.zone(x + size / 2, y + size / 2, size, size).setInteractive({ useHandCursor: true });
        hit.on('pointerover', () => { idle.setVisible(false); lit.setVisible(true); });
        hit.on('pointerout', () => { idle.setVisible(true); lit.setVisible(false); });
        hit.on('pointerdown', close);
    }

    // The player moving the cursor: a blip when the row changes
    move(index) {
        if (index === this.selectedIndex) return;
        this.select(index);
        sfx('menuMove');
    }

    select(index) {
        this.selectedIndex = index;
        this.rows.forEach((row, i) => {
            const on = i === index;
            row.idle.setVisible(!on);
            row.lit.setVisible(on);
            row.name.setColor(on ? UI_COLORS.gold : UI_COLORS.white);
        });
    }

    attemptPurchase() {
        const row = this.rows[this.selectedIndex];
        if (row.kind === 'unlock') {
            this.attemptUnlock(row);
            return;
        }
        if (!purchase(this.wallet, row.key)) {
            sfx('denied');
            this.flashPriceDenied(this.selectedIndex);
            return;
        }
        sfx('buy');
        this.states.forEach(state => state.install(this.wallet.upgrades, row.key));
        this.refreshRows();

        // Celebrate the newly lit pip
        const level = this.wallet.upgrades[row.key] || 0;
        const pip = row.pips[level - 1];
        if (pip) {
            sparkBurst(this, pip.fill.x + 12, pip.fill.y + 12, { count: 8, radius: 48, tint: 0xffd040 });
        }
    }

    attemptUnlock(row) {
        if (!unlock(this.wallet, row.key)) {
            sfx('denied');
            this.flashPriceDenied(this.selectedIndex);
            return;
        }
        sfx('buy');
        this.states.forEach(state => state.pickupRailPass());
        this.onUnlock();
        this.refreshRows();
        sparkBurst(this, row.price.x - 48, row.y, { count: 10, radius: 56, tint: 0xb98af0 });
    }

    // Brief red flash + a shake on a denied purchase, then restore the correct color.
    flashPriceDenied(index) {
        const row = this.rows[index];
        row.price.setColor('#FF2222');
        this.tweens.killTweensOf(row.price);
        row.price.x = row.priceX;
        this.tweens.add({ targets: row.price, x: row.priceX + 6, duration: 40, yoyo: true, repeat: 2 });
        this.time.delayedCall(180, () => this.refreshRows());
    }

    // Fully re-derive every row's texts/pips/colors + the bank readout.
    refreshRows() {
        fit(this.bankReadout.setText(t('garage.bank', { amount: money(this.wallet.banked) })), this.large ? 311 : 260);

        this.rows.forEach((row) => {
            if (row.kind === 'unlock') {
                this.refreshUnlockRow(row);
                return;
            }
            const level = this.wallet.upgrades[row.key] || 0;
            const stat = TRACK_STATS[row.key];
            const next = level < CONFIG.GARAGE.MAX_LEVEL &&
                statsForUpgrades({ ...this.wallet.upgrades, [row.key]: level + 1 }, this.gameState.car);

            // Pips — gold for owned levels, dark otherwise
            row.pips.forEach((pip, p) => {
                const owned = p < level;
                pip.fill.setFillStyle(owned ? 0xffc933 : 0x2a2e3f);
                pip.shine.setFillStyle(owned ? 0xfff09a : 0x353a4e);
            });

            // Value text: `current > next`, or just current at max
            const current = this.gameState[stat];
            const maxed = level >= CONFIG.GARAGE.MAX_LEVEL;
            const units = row.key === 'engine' ? ' MS' : '';
            const value = maxed ? String(current) : current + '  >  ' + next[stat];
            fit(row.value.setText(value + units).setColor(maxed ? UI_COLORS.dim : UI_COLORS.white), this.large ? 502 : 198);
            const check = canPurchase(this.wallet, row.key);
            if (check.reason === 'maxed') {
                row.price.setText(t('garage.max')).setColor(UI_COLORS.green);
            } else if (check.ok) {
                row.price.setText(money(check.price)).setColor(UI_COLORS.gold);
            } else {
                row.price.setText(money(check.price)).setColor(UI_COLORS.faint);
            }
        });
    }

    refreshUnlockRow(row) {
        const check = canUnlock(this.wallet, row.key);
        if (check.reason === 'owned') {
            fit(row.value.setText(t('garage.passesSpawn')).setColor(UI_COLORS.dim), this.large ? 588 : 336);
            row.price.setText(t('garage.owned')).setColor(UI_COLORS.green);
            return;
        }
        fit(row.value.setText(t('garage.rideTracks')).setColor(UI_COLORS.white), this.large ? 588 : 336);
        row.price.setText(money(check.price)).setColor(check.ok ? UI_COLORS.gold : UI_COLORS.faint);
    }
}

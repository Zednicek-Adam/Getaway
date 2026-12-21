import Phaser from 'phaser';
import { CONFIG } from '../config';
import { canPurchase, purchase, canUnlock, unlock } from '../garage';
import { label, panel, icon, dim, money, UI_COLORS } from '../ui/ui';
import { bindPad } from '../gamepad';
import { controlHint } from '../ui/touchControls';
import { sparkBurst } from '../fx';
import { t } from '../i18n';
import { useStage } from '../screen';
import { sfx, duckMusic } from '../audio/sound';

// Icon per upgrade track (icons.png)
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
    }

    create() {
        const { width, height } = useStage(this, () => ({ gameState: this.gameState, wallet: this.wallet, onUnlock: this.onUnlock }));

        dim(this, 0.72);

        const pw = 1040;
        const ph = 800;
        const left = (width - pw) / 2;
        const top = (height - ph) / 2;
        panel(this, left, top, pw, ph);

        // Title flanked by wrenches
        label(this, width / 2, top + 58, t('garage.title'), { size: 48, color: UI_COLORS.gold }).setOrigin(0.5);
        icon(this, width / 2 - 200, top + 58, 'wrench').setScale(2);
        icon(this, width / 2 + 200, top + 58, 'wrench').setScale(2).setFlipX(true);

        // Bank readout (refreshed after purchases)
        icon(this, width / 2 - 110, top + 118, 'coin');
        this.bankReadout = label(this, width / 2 - 86, top + 118, '', { color: UI_COLORS.gold }).setOrigin(0, 0.5);

        const entries = [
            ...Object.entries(CONFIG.GARAGE.TRACKS).map(([key, def]) => ({ key, def, kind: 'track' })),
            ...Object.entries(CONFIG.GARAGE.UNLOCKS).map(([key, def]) => ({ key, def, kind: 'unlock' })),
        ];
        const rowW = pw - 80;
        const rowH = 84;
        const rowsTop = top + 160;
        const spacing = 96;
        const rowLeft = left + 40;

        this.rows = entries.map(({ key, def, kind }, i) => {
            const y = rowsTop + spacing * i + rowH / 2;
            const idle = panel(this, rowLeft, y - rowH / 2, rowW, rowH);
            const lit = panel(this, rowLeft, y - rowH / 2, rowW, rowH, 'gold').setVisible(false);
            icon(this, rowLeft + 52, y, TRACK_ICONS[key]).setScale(2);
            const name = label(this, rowLeft + 100, y, t(`garage.${key}`), { size: 24 }).setOrigin(0, 0.5);

            // Level pips — one per purchasable level (unlocks have none)
            const pips = [];
            const pipsX = rowLeft + 430;
            for (let p = 0; kind === 'track' && p < CONFIG.GARAGE.MAX_LEVEL; p++) {
                const px = pipsX + p * 40;
                this.add.rectangle(px, y - 16, 32, 32, 0x0a0b11).setOrigin(0);
                const fill = this.add.rectangle(px + 4, y - 12, 24, 24, 0xffc933).setOrigin(0);
                const shine = this.add.rectangle(px + 4, y - 12, 24, 6, 0xfff09a).setOrigin(0);
                pips.push({ fill, shine });
            }

            const value = label(this, rowLeft + (kind === 'track' ? 580 : 430), y, '', { size: 16 })
                .setOrigin(0, 0.5);
            const price = label(this, rowLeft + rowW - 32, y, '', { size: 24, color: UI_COLORS.gold }).setOrigin(1, 0.5);

            // Interactive hit-area spanning the row for hover-select + click-buy
            const hit = this.add.zone(rowLeft + rowW / 2, y, rowW, rowH).setInteractive({ useHandCursor: true });
            hit.on('pointerover', () => this.move(i));
            hit.on('pointerdown', () => { this.select(i); this.attemptPurchase(); });

            return { key, def, kind, y, idle, lit, name, pips, value, price, priceX: price.x };
        });

        const hint = t(controlHint('garage.hint'));
        label(this, width / 2, top + ph - 40, hint, { color: UI_COLORS.dim }).setOrigin(0.5);

        this.select(0);
        this.refreshRows();

        // Keyboard
        const up = () => this.move((this.selectedIndex - 1 + this.rows.length) % this.rows.length);
        const down = () => this.move((this.selectedIndex + 1) % this.rows.length);
        const buy = () => this.attemptPurchase();
        this.input.keyboard.on('keydown-UP', up);
        this.input.keyboard.on('keydown-DOWN', down);
        this.input.keyboard.on('keydown-ENTER', buy);
        this.input.keyboard.on('keydown-SPACE', buy);

        // The run's music carries on underneath, turned down
        duckMusic(true);
        const close = () => {
            duckMusic(false);
            this.scene.resume('GameScene');
            this.scene.stop();
        };
        this.createCloseButton(left + pw - 24 - 88, top + 24, 88, close);

        this.input.keyboard.on('keydown-ESC', close);
        this.input.keyboard.on('keydown-G', close);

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
        this.gameState.banked = this.wallet.banked;
        this.gameState.applyUpgrades(this.wallet.upgrades);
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
        this.gameState.banked = this.wallet.banked;
        sfx('buy');
        this.gameState.pickupRailPass();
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
        this.bankReadout.setText(t('garage.bank', { amount: money(this.wallet.banked) }));

        this.rows.forEach((row) => {
            if (row.kind === 'unlock') {
                this.refreshUnlockRow(row);
                return;
            }
            const level = this.wallet.upgrades[row.key] || 0;
            const values = row.def.values;

            // Pips — gold for owned levels, dark otherwise
            row.pips.forEach((pip, p) => {
                const owned = p < level;
                pip.fill.setFillStyle(owned ? 0xffc933 : 0x2a2e3f);
                pip.shine.setFillStyle(owned ? 0xfff09a : 0x353a4e);
            });

            // Value text: `current > next`, or just current at max
            const current = values[level];
            const maxed = level >= CONFIG.GARAGE.MAX_LEVEL;
            if (maxed) {
                row.value.setText(`${current}`).setColor(UI_COLORS.dim);
            } else {
                row.value.setText(`${current} > ${values[level + 1]}`).setColor(UI_COLORS.white);
            }

            // Price text + color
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
            row.value.setText(t('garage.passesSpawn')).setColor(UI_COLORS.dim);
            row.price.setText(t('garage.owned')).setColor(UI_COLORS.green);
            return;
        }
        row.value.setText(t('garage.rideTracks')).setColor(UI_COLORS.white);
        row.price.setText(money(check.price)).setColor(check.ok ? UI_COLORS.gold : UI_COLORS.faint);
    }
}

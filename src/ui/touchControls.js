import { panel, icon, type, fit, UI_COLORS } from './ui';
import { ICON } from '../art';
import { hasGamepad } from '../gamepad';
import { t } from '../i18n';

let touchSeen = false;

function primaryInputIsTouch() {
    return typeof window !== 'undefined' && !!window.matchMedia &&
        window.matchMedia('(pointer: coarse)').matches;
}

export function touchControlsActive() {
    return touchSeen || primaryInputIsTouch();
}

const P2_HINTS = new Set(['toast.garage', 'toast.dry', 'toast.nitro', 'drive.tune', 'drive.pickRoute', 'rail.brake']);

// The variant of a control hint that names the buttons in the player's
// hands: `${base}Pad`, `${base}Touch` or `${base}Keys`
export function controlHint(base, driver) {
    if (hasGamepad(driver?.scene.split ? driver.index : null)) return `${base}Pad`;
    if (driver?.index && !touchControlsActive() && P2_HINTS.has(base)) return `${base}Keys2`;
    return touchControlsActive() ? `${base}Touch` : `${base}Keys`;
}

// One dock per viewport. Its middle service button becomes a wrench at
// home or a push button when dry. Swiping elsewhere belongs to that driver.
export class TouchControls {
    constructor(scene) {
        this.scene = scene;
        this.space = scene.hudSpace;
        this.layer = this.space.layer(110);
        this.visible = touchControlsActive();
        this.relayout();
        scene.input.on('pointerdown', pointer => {
            if (this.visible || !pointer.wasTouch) return;
            touchSeen = this.visible = true;
            this.relayout();
        });
    }

    relayout() {
        this.layer.removeAll(true);
        this.docks = [];
        if (!this.visible) return;
        const scale = this.space.uiScale;
        this.scene.drivers.forEach(d => {
            const v = this.scene.views[d.index];
            const w = v.width / scale, h = v.height / scale;
            const size = Math.floor(Math.min(128, (w - 48) / 7.5, h * 0.145));
            const step = size + 8;
            const dock = this.scene.add.container(v.x / scale, v.y / scale + h - size - 12);
            this.layer.add(dock);
            const buttons = ['stop', 'service', 'horn', 'pause', 'bomb', 'rocket', 'nitro'].map((key, i) => {
                const x = i < 3 ? 10 + i * step : i === 3 ? (w - size) / 2 : w - 10 - size - (6 - i) * step;
                const button = this.scene.add.container(x, 0).setScrollFactor(0);
                dock.add(button);
                const idle = panel(this.scene, 0, 0, size, size);
                const lit = panel(this.scene, 0, 0, size, size, 'gold');
                const glyph = icon(this.scene, size / 2, size * 0.34, 'bolt').setScale(size / 66);
                const txt = type(this.scene, size / 2, size / 2, '', { size: 28 }).setOrigin(0.5);
                const hit = this.scene.add.zone(size / 2, size / 2, size, size).setScrollFactor(0).setInteractive();
                button.add([idle, lit, glyph, txt, hit]);
                const b = { key, action: key, button, idle, lit, glyph, txt, size, d };
                hit.on('pointerdown', () => {
                    d.input.actions[b.action]();
                    if (!this.scene.reduced) {
                        this.scene.tweens.killTweensOf(button);
                        button.setY(4);
                        this.scene.tweens.add({ targets: button, y: 0, duration: 110 });
                    }
                });
                return b;
            });
            this.docks.push(buttons);
        });
        this.update();
    }

    update() {
        for (const buttons of this.docks) {
            const d = buttons[0].d, s = d.state;
            const service = d.atHome && !this.scene.run.timed ? 'garage' : s.isOutOfFuel() ? 'push' : 'pump';
            const gear = { rocket: s.rockets, bomb: s.bombs, nitro: s.nitros };
            for (const b of buttons) {
                const action = b.key === 'service' ? service : b.key;
                const lit = (action === 'stop' && d.car.halted) || (action === 'pump' && d.pumpStopArmed) ||
                    (action === 'nitro' && s.isNitroActive()) || action === 'push';
                const key = action + '/' + lit + '/' + gear[action];
                if (b.last === key) continue;
                b.last = key;
                b.action = action;
                const frame = { rocket: 'rocket', bomb: 'bomb', nitro: 'bolt', garage: 'wrench', pump: 'fuel' }[action];
                const str = action === 'pause' ? 'II' : action === 'stop' ? t(lit ? 'touch.go' : 'touch.stop') :
                    gear[action] != null ? 'x' + gear[action] : t('touch.' + action);
                b.glyph.setVisible(!!frame);
                if (frame) b.glyph.setFrame(ICON[frame]);
                b.txt.setText(str).setColor(action === 'stop' ? UI_COLORS.red : action === 'horn' ? UI_COLORS.cyan : UI_COLORS.white)
                    .setY((frame ? 0.76 : 0.5) * b.size);
                fit(b.txt, b.size - 14);
                b.idle.setVisible(!lit);
                b.lit.setVisible(lit);
                b.button.setAlpha(gear[action] === 0 && !lit ? 0.54 : 0.96);
            }
        }
    }
}

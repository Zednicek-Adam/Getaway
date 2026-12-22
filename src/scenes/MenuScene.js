import Phaser from 'phaser';
import { loadSave, writeSave, getBrowserStorage } from '../storage';
import { label, cityBackdrop, dim, fit, panel, UI_COLORS } from '../ui/ui';
import { hitArea, line, list, meter } from '../ui/radio';
import { CARS, REGIONS, SECRETS } from '../campaign';
import { t, setLanguage, nextLanguage } from '../i18n';
import { useStage, stageOffset } from '../screen';
import { playMusic, cycleAudioMode, getAudioMode, sfx } from '../audio/sound';

export class MenuScene extends Phaser.Scene {
    constructor() { super({ key: 'MenuScene' }); }

    create({ options = false, selected = 0 }) {
        useStage(this, () => ({ options, selected: this.menu.selected }));
        playMusic('theme');
        const storage = getBrowserStorage();
        const save = loadSave(storage);
        const progress = save.progress;
        const { cleared, secrets, reducedMotion } = progress;
        const { x, y } = stageOffset(this);
        const portrait = y >= 423;
        const left = portrait ? 200 : 32 - Math.min(140, x * 0.6);
        const cover = cityBackdrop(this);
        if (portrait) cover.setY(255 - y * 0.52);
        if (options) dim(this, 0.72);
        const logoY = portrait ? -20 - y * 0.55 : 50;
        this.add.image(left, logoY, 'logo').setOrigin(0);
        fit(label(this, left + 36, logoY + 205, t('menu.version'), {
            color: UI_COLORS.cyan, size: 26,
        }), 631);

        const open = (key, data) => this.scene.start(key, data);
        const route = mode => open('RouteScene', { mode });
        const back = () => this.scene.restart({ selected: 6 });
        const redraw = () => this.scene.restart({ options: true, selected: this.menu.selected });
        const sound = () => t('menu.sound', { mode: t('sound.' + getAudioMode()) });
        const toggle = () => {
            cycleAudioMode();
            if (options) this.menu.buttons[0].setText(sound());
            fit(audio.setText(sound()), portrait ? 392 : 184);
            sfx('tuned');
        };
        const settings = [
            { title: sound(), action: toggle },
            { title: t('menu.language', { name: t('lang.name') }), action: () => {
                document.documentElement.lang = setLanguage(storage, nextLanguage());
                redraw();
            } },
            { title: t('menu.motion', { mode: t(reducedMotion ? 'menu.reduced' : 'menu.full') }), action: () => {
                progress.reducedMotion = !reducedMotion;
                writeSave(storage, save);
                redraw();
            } },
            { title: t('menu.credits'), action: () => open('CreditsScene') },
            { title: t('menu.back'), action: back },
        ];
        const items = [
            { title: cleared && cleared < REGIONS.length ? t('menu.continue', { n: '0' + (cleared + 1) }) : t('menu.story'),
                action: () => route('story') },
            { title: t('menu.local'), action: () => route('crew') },
            { title: t('menu.arcade'), action: () => route('arcade') },
            { title: t('mode.daily'), action: () => open('DailyScene', {}) },
            { title: t('menu.guide'), action: () => open('InstructionsScene', { returnTo: 'MenuScene' }) },
            { title: t('menu.bestRuns'), action: () => open('BestRunsScene', { selected: 5 }) },
            { title: t('menu.options'), action: () => this.scene.restart({ options: true }) },
        ];

        const w = portrait ? 880 : 434;
        this.menu = list(this, options ? settings : items, {
            x: left + w / 2 + (portrait ? 0 : 14), y: portrait ? 426 : 359,
            w, h: portrait ? 108 : 62, gap: portrait ? 14 : 9, size: portrait ? 51 : 34,
            initial: selected, align: 'left', back: options ? back : undefined,
        });
        const bottom = portrait ? 1249 : 915;
        const panelX = portrait ? 0 : -x;
        this.add.rectangle(panelX, bottom, this.scale.width, portrait ? 108 : 74, 0x080c25, 0.94).setOrigin(0, 0.5);
        const rx = portrait ? 118 : left + 32;
        meter(this, rx, bottom + 12, 0x51f9ed, reducedMotion, 11);
        const station = line(this, rx + 110, bottom, t('menu.radio') + '    /    88.1 FM', portrait ? 41 : 28,
            UI_COLORS.gold, portrait ? 408 : 262, 0);
        let taps = 0;
        const tune = () => {
            if (++taps < 3) {
                sfx('tuned', 0.55 + taps * 0.13);
                station.setText(t('menu.radio') + '    /    ' + (taps === 1 ? '44.0' : '22.0') + ' FM');
                return;
            }
            if (taps !== 3) return;
            fit(station.setText(t('menu.ghost')).setColor(UI_COLORS.purple), portrait ? 462 : 268);
            sfx('secret');
            if (!secrets.includes('ghost')) {
                secrets.push('ghost');
                refreshStats();
                writeSave(storage, save);
            }
            const ghost = this.add.image(1020, portrait ? 110 : 807, 'car-ghost', 0).setScale(2.5);
            if (!reducedMotion) {
                ghost.x = 1400 + x;
                this.tweens.add({ targets: ghost, x: -160 - x, duration: 2550, ease: 'Sine.easeIn',
                    onComplete: () => ghost.destroy() });
            }
        };
        hitArea(this, rx + 180, bottom, portrait ? 647 : 384, 76, tune);
        const soundX = portrait ? 937 : rx + 491;
        const soundW = portrait ? 451 : 204;
        const soundH = portrait ? 94 : 51;
        panel(this, soundX - soundW / 2, bottom - soundH / 2, soundW, soundH);
        const audio = line(this, soundX, bottom, sound(), portrait ? 38 : 23, UI_COLORS.cyan, soundW - 20);
        hitArea(this, soundX, bottom, soundW, soundH, toggle);
        this.input.keyboard.on('keydown-M', e => { if (!e.repeat) toggle(); });
        this.input.keyboard.on('keydown-ZERO', e => { if (!e.repeat) tune(); });
        const statsY = portrait ? bottom + 98 : bottom;
        const stats = line(this, portrait ? 640 : 1255 + x * 0.6, statsY, '', portrait ? 42 : 25,
            UI_COLORS.dim, 626, portrait ? 0.5 : 1);
        const refreshStats = () => {
            const text = t('menu.unlocks', {
                n: cleared, cars: CARS.filter(car => car.clears <= cleared).length, secrets: secrets.length,
            });
            fit(stats.setText(text), portrait ? 1160 : 594);
            if (secrets.length === SECRETS.length) stats.setColor(UI_COLORS.gold);
        };
        refreshStats();
    }
}

import Phaser from 'phaser';
import { getBrowserStorage, loadSave, writeSave } from '../storage';
import { CARS, REGIONS, carTexture, isTeam, isStory, settingsFor } from '../campaign';
import { formatDuration } from '../bests';
import { useStage, stageOffset } from '../screen';
import { UI_COLORS as C, cityBackdrop, dim, panel, toCss, type } from '../ui/ui';
import { bindMenu, choice, hitArea, line } from '../ui/radio';
import { bindPad } from '../gamepad';
import { controlHint } from '../ui/touchControls';
import { t } from '../i18n';
import { sfx, playMusic } from '../audio/sound';

const MODES = { story: 'arcade', arcade: 'story', crew: 'rivals', rivals: 'crew' };
const time = ms => formatDuration(ms / 1000) + '.' + Math.floor(ms / 100) % 10;

export function broadcast(scene, region, text, y, large = false) {
    const h = large ? 338 : 195;
    panel(scene, 64, y, 1152, h);
    const photo = large ? 232 : 158;
    scene.add.image(84, y + (h - photo) / 2, 'mina').setOrigin(0).setDisplaySize(photo, photo);
    const x = 106 + photo;
    line(scene, x, y + (large ? 52 : 36), 'MINA    /    ' + region.dial + ' FM', large ? 38 : 25,
        toCss(region.color), 780, 0);
    const message = type(scene, x, y + (large ? 88 : 62), text,
        { size: large ? 42 : 29, width: 1186 - x });
    message.setScale(Math.min(1, (h - (large ? 104 : 74)) / message.height));
}

export class RouteScene extends Phaser.Scene {
    constructor() { super({ key: 'RouteScene' }); }

    create(data) {
        this.storage = getBrowserStorage();
        this.save = loadSave(this.storage);
        this.progress = this.save.progress;
        const settings = settingsFor(this.progress, data);
        this.mode = settings.mode;
        this.index = settings.region;
        this.cars = data.cars ?? [...this.progress.cars];
        this.team = isTeam(this.mode);
        this.focus = data.focus ?? (this.team ? 0 : 2);
        this.leaving = false;
        useStage(this, () => ({ mode: this.mode, region: this.index, cars: this.cars, focus: this.focus }));
        this.large = stageOffset(this).y >= 492;
        playMusic('theme');
        cityBackdrop(this);
        dim(this, 0.81);
        this.content = this.add.layer();
        this.draw();
        const repaint = () => this.paint(this.focus === 3 ? 1 : 0);
        this.input.keyboard.on('keydown-X', e => { if (!e.repeat) repaint(); });
        bindPad(this, { x: repaint });
        bindMenu(this, {
            up: () => this.shift(-1), down: () => this.shift(1),
            left: () => this.change(this.focus, -1), right: () => this.change(this.focus, 1),
            accept: () => this.start(), back: () => this.back(),
        });
    }

    shift(direction) {
        this.focus = Phaser.Math.Wrap(this.focus + direction, 0, this.team ? 4 : 3);
        sfx('menuMove');
        this.draw();
    }

    change(row, direction) {
        this.focus = row;
        if (row === 0) this.mode = MODES[this.mode];
        else if (row === 1) {
            const n = Math.min(REGIONS.length, this.progress.cleared + 1);
            if (n === 1) return this.lock(1);
            this.index = Phaser.Math.Wrap(this.index + direction, 0, n);
        } else {
            const i = row - 2;
            const count = CARS.filter(car => car.clears <= this.progress.cleared).length;
            const next = Phaser.Math.Wrap(this.cars[i] + direction, 0, count);
            // Swapping instead of skipping keeps both drivers distinguishable.
            if (this.cars[1 - i] === next) this.cars[1 - i] = this.cars[i];
            this.cars[i] = next;
        }
        sfx(row === 1 ? 'tuned' : 'menuMove');
        this.draw();
    }

    lock(i) {
        sfx('denied');
        this.draw(t('route.lock', { name: t('region.' + REGIONS[i - 1].id) }));
    }

    paint(i) {
        const car = this.cars[i];
        const bit = 1 << car;
        if (!(this.progress.records & bit)) {
            sfx('denied');
            this.draw(t('route.paintAt', { name: t('region.' + REGIONS[car].id) }));
            return;
        }
        this.focus = 2 + i;
        this.progress.paint ^= bit;
        writeSave(this.storage, this.save);
        sfx('tuned');
        this.draw(t(this.progress.paint & bit ? 'route.paint' : 'route.default'));
    }

    back() {
        this.scene.start('MenuScene', { selected: this.team ? 1 : this.mode === 'story' ? 0 : 2 });
    }

    start() {
        if (this.leaving) return;
        this.leaving = true;
        this.progress.cars = [...this.cars];
        writeSave(this.storage, this.save);
        sfx('menuSelect');
        this.scene.start('GameScene', { mode: this.mode, region: this.index });
    }

    draw(hint) {
        this.content.removeAll(true);
        const first = this.children.length;
        const { large, index, mode, progress } = this;
        const region = REGIONS[index];
        const story = isStory(mode);
        const y = large ? -428 : 24;
        const h = large ? 106 : 76;
        this.selector(64, y, 525, h, 0);
        line(this, 327, y + h / 2, t('mode.' + mode), large ? 42 : 35, C.white, 372);
        const title = this.team ? t('menu.local') : t('menu.version');
        line(this, 1214, y + h / 2, title, large ? 39 : 30, C.cyan, 602, 1);

        const top = large ? -288 : 110;
        const tall = large ? 330 : 169;
        this.selector(64, top, 1152, tall, 1);
        const number = '0' + (index + 1) + '     /     ';
        line(this, 168, top + (large ? 63 : 44), number + t('region.' + region.id),
            large ? 55 : 44, toCss(region.color), 617, 0);
        const par = t('route.par', { n: region.par });
        const best = progress.times[index];
        const topTime = best ? t('route.best', { time: time(best) }) + '     ' : '';
        line(this, 1112, top + (large ? 63 : 44), story ? topTime + par : region.dial + ' FM',
            large ? 34 : 24, C.dim, 310, 1);

        const trackY = top + (large ? 163 : 96);
        REGIONS.forEach((r, i) => {
            const x = 202 + 175 * i;
            const open = i <= progress.cleared;
            const color = open ? r.color : 0x566082;
            if (i !== REGIONS.length - 1) this.add.rectangle(x + 87, trackY, 152, 5,
                i < progress.cleared ? 0x57ddc5 : 0x353c59);
            if (index === i) this.add.rectangle(x, trackY, large ? 46 : 32, large ? 46 : 32).setStrokeStyle(3, color);
            this.add.rectangle(x, trackY, large ? 28 : 20, large ? 28 : 20, color);
            line(this, x, trackY + (large ? 55 : 36), r.dial, large ? 34 : 22, open ? C.white : C.faint, 146);
            if (progress.stamps[i]) {
                for (let j = 0; j < 3; j++) this.add.rectangle(x - 24 + j * 24, trackY + (large ? 101 : 59),
                    18, large ? 10 : 5, progress.stamps[i] & (1 << j) ? 0xffc442 : 0x393e5b);
            }
            hitArea(this, x, trackY + 12, 134, large ? 150 : 78, () => {
                if (!open) return this.lock(i);
                this.index = i;
                this.focus = 1;
                sfx('tuned');
                this.draw();
            });
        });

        const script = story ? t('intro.' + region.id) : t('route.' + mode);
        broadcast(this, region, script, large ? 69 : 291, large);
        const job = story ? t('mission.' + region.id) : t(mode === 'arcade' ? 'job.cash' : 'drive.duel');
        line(this, 640, large ? 468 : 523, job, large ? 40 : 31, C.goldLight, 1130);
        if (this.team) {
            this.showCar(0, 64, large ? 536 : 562, large ? 1152 : 568);
            this.showCar(1, large ? 64 : 648, large ? 800 : 562, large ? 1152 : 568);
        } else this.showCar(0, 64, large ? 575 : 562, 1152);

        const unlock = CARS.find(c => c.clears > progress.cleared);
        const goal = unlock && t('route.nextCar', { name: t('region.' + REGIONS[unlock.clears - 1].id) });
        const record = t(progress.records & (1 << index) ? 'route.recorded' : 'route.record', { car: CARS[index].name });
        const detail = mode === 'crew' ? t('route.coop') : mode === 'rivals' ? t('drive.duel') :
            (goal ? goal + '      /      ' : '') + record;
        if (hint || detail) line(this, 640, large ? 1115 : 774, hint || detail, large ? 37 : 24,
            hint ? C.orange : C.dim, 1150);

        const bottom = large ? 1244 : 849;
        const bh = large ? 122 : 78;
        choice(this, 277, bottom, 426, bh, t('menu.back'), () => this.back(), { size: large ? 48 : 34 });
        choice(this, 915, bottom, 602, bh, t('route.go'), () => this.start(), { size: large ? 48 : 36 }).select(true);
        line(this, 640, large ? 1370 : 926, t(controlHint('route.controls')), large ? 32 : 22, C.dim, 1150);
        this.content.add(this.children.list.slice(first));
    }

    selector(x, y, w, h, row) {
        const on = this.focus === row;
        panel(this, x, y, w, h, on ? 'gold' : 'steel');
        const edge = this.large ? 62 : 40;
        for (const dir of [-1, 1]) {
            const px = dir < 0 ? x + edge : x + w - edge;
            line(this, px, y + h / 2, dir < 0 ? '<' : '>', this.large ? 65 : 48, on ? C.gold : C.dim, 72);
            hitArea(this, px, y + h / 2, edge * 2, h, () => this.change(row, dir));
        }
    }

    showCar(i, x, y, w) {
        const { large, team } = this;
        const car = CARS[this.cars[i]];
        const h = large ? 244 : 180;
        this.selector(x, y, w, h, 2 + i);
        const tight = w < 600;
        const mid = tight ? x + 135 : x + 240;
        const yy = y + h / 2;
        const size = large ? 4.1 : tight ? 2.45 : 3.4;
        const painted = this.progress.records & (1 << this.cars[i]);
        this.add.image(mid, yy - (painted ? 9 : 0), carTexture(car, this.progress), 2).setScale(size);
        if (painted) line(this, mid, yy + (large ? 92 : 63), t('route.skin'), large ? 25 : 18,
            C.gold, tight ? 145 : 262);
        const tx = tight ? x + 224 : x + 400;
        const space = w - (tx - x) - (large ? 112 : 68);
        const player = team ? t('route.p' + (i + 1)) : t('route.car');
        const specs = t('route.spec', { speed: Math.round(100 / car.speed), fuel: car.tank, armor: car.plates });
        line(this, tx, yy - (large ? 83 : 56), player, large ? 30 : 21, i ? C.gold : C.cyan, space, 0);
        line(this, tx, yy - (large ? 31 : 17), car.name, large ? 50 : 36, toCss(car.color), space, 0);
        line(this, tx, yy + (large ? 27 : 21), t('car.' + car.id), large ? 33 : 25, C.white, space, 0);
        line(this, tx, yy + (large ? 78 : 57), specs, large ? 31 : 22, C.dim, space, 0);
        hitArea(this, mid, yy, tight ? 139 : 266, h, () => this.paint(i));
        hitArea(this, tx + space / 2, yy, space, h, () => this.change(2 + i, 1));
    }
}

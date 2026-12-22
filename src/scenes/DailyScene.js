import Phaser from 'phaser';
import { CARS, REGIONS, carTexture } from '../campaign';
import { MAP_WIDTH, MAP_HEIGHT } from '../constants';
import { DAILY_TARGET, dailyDispatch, dailyStandings, radioRandom } from '../daily';
import { MapManager } from '../managers/MapManager';
import { recordSpots } from '../sideB';
import { getBrowserStorage, loadSave } from '../storage';
import { UI_COLORS as C, cityBackdrop, dim, money, panel, toCss, type } from '../ui/ui';
import { bindMenu, choice, line } from '../ui/radio';
import { useStage, stageOffset } from '../screen';
import { sfx } from '../audio/sound';
import { t } from '../i18n';

// The dispatch card doubles as the result screen. The preview is built
// from the actual seed, including the first record and the rail station.
export class DailyScene extends Phaser.Scene {
    constructor() { super({ key: 'DailyScene' }); }

    create(data) {
        useStage(this, () => data);
        const large = stageOffset(this).y >= 492;
        const { record, dispatch = dailyDispatch(), reason } = data;
        const { day, date, seed, cars } = dispatch;
        const save = loadSave(getBrowserStorage());
        const { best, streak } = record ?? dailyStandings(save.daily, day);
        const car = CARS[cars[0]], region = REGIONS[dispatch.region];
        const win = record?.score >= DAILY_TARGET;
        const color = toCss(region.color);
        cityBackdrop(this);
        dim(this, 0.84);
        const heading = record ? t(win ? 'daily.earned' : 'daily.out') : t('mode.daily');
        const y = large ? -369 : 77;
        line(this, 66, y, heading, large ? 68 : 59, C.gold, 702, 0);
        line(this, 1214, y, date + '   UTC', large ? 44 : 34, C.dim, 416, 1);

        const top = large ? -259 : 151;
        const mx = large ? 640 : 301;
        const sz = large ? 572 : 460;
        panel(this, mx - sz / 2, top, sz, sz);
        const map = record ? this.scene.get('GameScene').mapManager :
            new MapManager(null, MAP_WIDTH, MAP_HEIGHT, region, radioRandom(seed));
        if (!record) map.generate();
        this.drawMap(map, mx, top + sz / 2, sz - 50, region.color);

        const x = large ? 64 : 579;
        const w = 1216 - x;
        const ty = large ? 370 : 157;
        line(this, x, ty + 25, region.dial + ' FM     /     ' + t('region.' + region.id),
            large ? 53 : 39, color, w, 0);
        const ride = this.add.image(x + (large ? 106 : 82), ty + (large ? 155 : 121), carTexture(car, save.progress), 2);
        ride.setScale(large ? 4.1 : 3.2);
        const tx = x + (large ? 253 : 197);
        const title = record ? t(record.high ? 'daily.high' : reason === 'time' ? 'result.banked' :
            'gameOver.' + reason) + '     ' + money(record.score) : car.name;
        line(this, tx, ty + (large ? 121 : 98), title, large ? 47 : 36,
            record ? C.gold : toCss(car.color), 1212 - tx, 0);
        const specs = record ? car.name : t('car.' + car.id);
        line(this, tx, ty + (large ? 182 : 143), specs, large ? 41 : 27, C.white, 1212 - tx, 0);

        const copy = record ? (win ? 'daily.long' : 'daily.short') : 'daily.intro';
        const text = t(copy, { cash: money(DAILY_TARGET - (record?.score ?? 0)) });
        const desc = type(this, x, ty + (large ? 264 : 209), text, {
            size: large ? 42 : 30, width: w, color: C.white,
        });
        desc.setScale(Math.min(1, (large ? 258 : 226) / desc.height));

        const row = large ? 950 : 687;
        for (const [i, key, value] of [[0, 'daily.best', money(best)], [1, 'daily.streak', String(streak)]]) {
            const left = 64 + i * 584;
            const h = large ? 127 : 83;
            panel(this, left, row - h / 2, 568, h, i ? 'teal' : 'gold');
            line(this, left + 27, row, t(key), large ? 36 : 28, C.dim, 280, 0);
            line(this, left + 536, row, value, large ? 48 : 40, i ? C.cyan : C.gold, 226, 1);
        }
        line(this, 640, large ? 1103 : 778, t('daily.rules'), large ? 35 : 25, C.dim, 1152);

        let leaving = false, go = true;
        const leave = start => {
            if (leaving) return;
            leaving = true;
            sfx('menuSelect');
            if (record) this.scene.stop('GameScene');
            if (!start) this.scene.start('MenuScene', { selected: 3 });
            else if (dailyDispatch().day !== day) this.scene.restart({});
            else this.scene.start('GameScene', { mode: 'daily' });
        };
        const bottom = large ? 1261 : 872;
        const opts = { size: large ? 51 : 34 };
        const left = choice(this, 290, bottom, 450, large ? 130 : 90, t('menu.back'), () => leave(false), opts);
        const right = choice(this, 897, bottom, 636, large ? 130 : 90,
            t(record ? 'daily.again' : 'route.go'), () => leave(true), opts);
        right.select(true);
        const toggle = () => {
            go = !go;
            left.select(!go);
            right.select(go);
            sfx('menuMove');
        };
        bindMenu(this, { left: toggle, right: toggle, accept: () => leave(go), back: () => leave(false) });
    }

    drawMap(map, x, y, w, color) {
        const cell = w / MAP_WIDTH;
        const g = this.add.graphics({ x: x - w / 2, y: y - w / 2 });
        const fill = (p, ink, size) => {
            const cx = (p.x + 0.5) * cell, cy = (p.y + 0.5) * cell;
            g.fillStyle(ink).fillRect(cx - size / 2, cy - size / 2, size, size);
        };
        for (const p of map.roads) fill(p, 0x455982, cell + 1);
        for (const p of map.rail.line.cells) fill(p, 0xb18dfc, cell * 0.8);
        for (const i of map.rail.crossings) fill(map.rail.line.cells[i], color, cell);
        const first = recordSpots(map, [])[0];
        if (first) {
            fill(first, 0x170e2f, cell * 4);
            fill(first, 0xff4b99, cell * 2.8);
        }
        fill(map.rail.station.pad, 0xf3bd52, cell * 2.5);
        fill(map.base.pad, 0x170e2f, cell * 4);
        fill(map.base.pad, 0x53ffec, cell * 2.8);
    }
}

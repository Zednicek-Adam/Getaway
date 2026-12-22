import Phaser from 'phaser';
import { REGIONS, carTexture } from '../campaign';
import { formatDuration, BEST_STATS } from '../bests';
import { onScreenResize, stageOffset } from '../screen';
import { UI_COLORS as C, dim, money, panel, toCss, type } from '../ui/ui';
import { bindMenu, choice, line } from '../ui/radio';
import { NameField } from '../ui/nameField';
import { t } from '../i18n';
import { sfx } from '../audio/sound';
import { broadcast } from './RouteScene';

const format = (kind, v) => kind === 'time' ? formatDuration(v) : kind === 'money' ? money(v) : String(v);

export class DebriefScene extends Phaser.Scene {
    constructor() { super({ key: 'DebriefScene' }); }

    create(data) {
        this.field = null;
        this.leaving = false;
        this.dataIn = data;
        this.advance = true;
        this.content = this.add.layer();
        // Keep the focused DOM input alive when a phone keyboard changes
        // the viewport. Only recreate Phaser graphics and pointer targets.
        this.draw();
        onScreenResize(this, () => this.draw());
        const toggle = () => {
            this.advance = !this.advance;
            this.left.select(!this.advance);
            this.right.select(this.advance);
            sfx('menuMove');
        };
        bindMenu(this, {
            left: toggle, right: toggle, accept: () => this.advance ? this.go() : this.back(), back: () => this.back(),
        });
    }

    draw() {
        this.content.removeAll(true);
        const first = this.children.length;
        const { x, y } = stageOffset(this);
        this.cameras.main.setScroll(-x, -y);
        this.large = y >= 492;
        const { dataIn: data, large } = this;
        const { run, record, clear } = data;
        dim(this, 0.87);
        const continuing = clear && !run.final && !record;
        const id = run.region.id;
        const team = run.team;
        const win = clear ? t(run.final ? 'result.end' : 'result.clear') : null;
        const title = win || (run.versus
            ? t(record.winner ? 'result.winner' : 'result.draw', { n: record.winner })
            : t('gameOver.' + data.reason));
        const subtitle = t('region.' + id) + '    /    ' + t('mode.' + run.mode);
        line(this, 640, large ? -363 : 45, subtitle, large ? 42 : 26, toCss(run.region.color), 1110);
        line(this, 640, large ? -269 : 104, title, large ? 78 : 61, win || run.versus ? C.gold : C.red, 1110);
        if (clear) {
            const closing = type(this, 640, large ? -117 : 176, t('outro.' + id),
                { size: large ? 39 : 25, width: 1140, align: 'center' }).setOrigin(0.5);
            closing.setScale(Math.min(1, (large ? 170 : 68) / closing.height));
            this.stamps(clear, run);
        }
        if (continuing) this.next(run);
        else if (run.versus) this.rivals(run, record);
        else if (team) this.crew(run);
        else this.solo(record, data.name, !!clear);
        const go = () => this.go();
        const back = () => this.back();
        const primary = continuing ? t('route.next') : run.versus ? t('result.rematch')
            : clear ? t('result.replay') : t('result.again');
        const secondary = continuing ? t('route.cashOut') : t('pause.mainMenu');
        const bottom = large ? 1278 : 874;
        const h = large ? 146 : 86;
        const opts = { size: large ? 45 : 34 };
        this.left = choice(this, 293, bottom, 454, h, secondary, back, opts);
        this.right = choice(this, 897, bottom, 624, h, primary, go, opts);
        this.left.select(!this.advance);
        this.right.select(this.advance);
        this.content.add(this.children.list.slice(first));
    }

    stamps(clear, run) {
        const { earned, time, reward } = clear;
        const { large } = this;
        const row = large ? 61 : 258;
        const gift = large ? 219 : 337;
        const text = t('result.time') + '    ' + formatDuration(time / 1000) + '.' + Math.floor(time / 100) % 10;
        line(this, 205, row, text, large ? 42 : 32, C.gold, 292);
        for (const [i, key] of ['done', 'clean', 'fast'].entries()) {
            const on = earned & 1 << i;
            panel(this, 365 + i * 282, row - (large ? 56 : 33), 270, large ? 112 : 66, on ? 'teal' : 'steel');
            line(this, 500 + i * 282, row, (on ? '+  ' : '-  ') + t('result.' + key), large ? 37 : 28, on ? C.cyan : C.faint, 249);
        }
        if (reward) {
            this.add.image(large ? 289 : 386, gift, carTexture(reward, run.progress), 2).setScale(large ? 2.45 : 1.48);
            line(this, 670, gift, t('result.reward', { car: reward.name }), large ? 42 : 32, toCss(reward.color), large ? 586 : 454);
        } else {
            const paint = this.dataIn.paint;
            const { lives, maxLives } = run.states[0];
            const caption = run.final ? 'result.encore' : lives >= maxLives ? 'result.limit' : 'result.saved';
            line(this, 640, gift, paint ? t('drive.remix', { car: paint }) : t(caption),
                large ? 39 : 29, paint ? C.cyan : C.dim, 1090);
        }
    }

    next(run) {
        const region = REGIONS[run.index + 1];
        const heading = t('result.next', { name: t('region.' + region.id) });
        const { large } = this;
        line(this, 68, large ? 450 : 440, heading, large ? 49 : 40, toCss(region.color), 641, 0);
        line(this, 1212, large ? 450 : 440, t('result.banked') + '    ' + money(run.score), large ? 42 : 30, C.gold, 476, 1);
        broadcast(this, region, t('intro.' + region.id), large ? 555 : 492, large);
        line(this, 640, large ? 1026 : 751, t('mission.' + region.id), large ? 42 : 32, C.goldLight, 1144);
    }

    rivals(run, record) {
        record.scores.forEach((v, i) => {
            const x = 349 + i * 582;
            const color = i ? C.gold : C.cyan;
            const s = run.states[i];
            panel(this, x - 270, 242, 540, 479, record.winner === i + 1 ? 'gold' : 'steel');
            line(this, x, 325, 'P' + (i + 1) + '    /    ' + s.car.name, 37, color, 480);
            this.add.image(x, 463, carTexture(s.car, run.progress), 2).setScale(4.2);
            line(this, x, 593, t('result.banked'), 27, C.dim, 440);
            line(this, x, 648, money(v), 56, color, 460);
        });
    }

    crew(run) {
        run.states.forEach((s, i) => {
            const x = 360 + 560 * i;
            panel(this, x - 260, 402, 520, 158);
            line(this, x, 450, 'P' + (i + 1) + '    /    ' + s.car.name, 28, i ? C.gold : C.cyan, 450);
            line(this, x, 507, money(s.run.banked), 45, C.white, 470);
        });
        line(this, 640, 635, t('result.banked') + '    ' + money(run.score), 44, C.gold, 1100);
        line(this, 640, 702, t('result.crew') + '    ' + money(run.progress.crewBest), 33, C.cyan, 1100);
    }

    solo(record, name, clear) {
        const { summary, newBests, bests, rank } = record;
        const { large } = this;
        const top = large ? (clear ? 360 : -98) : (clear ? 381 : 200);
        const step = large ? (clear ? 77 : 124) : (clear ? 42 : 61);
        panel(this, 125, top - 4, 1030, step * 8 + 14);
        const header = top + step / 2;
        if (rank) line(this, 161, header, t('gameOver.topRun', { rank }), large ? 38 : 26, C.gold, 396, 0);
        line(this, 746, header, t('gameOver.run'), large ? 38 : 25, C.dim, 172, 1);
        line(this, 1110, header, t('gameOver.best'), large ? 38 : 25, C.dim, 247, 1);
        BEST_STATS.forEach(({ key, kind }, i) => {
            const row = header + step * (i + 1);
            const fresh = newBests.includes(key);
            const size = large ? 40 : clear ? 26 : 31;
            line(this, 161, row, t('stats.' + key), size, C.white, 375, 0);
            line(this, 746, row, format(kind, summary[key]), size, fresh ? C.gold : C.white, 200, 1);
            line(this, 1110, row, fresh ? t('gameOver.newBest') : format(kind, bests[key]),
                size, fresh ? C.gold : C.dim, 259, 1);
        });
        if (!rank) return;
        const fieldY = large ? 1082 : 772;
        line(this, large ? 134 : 286, fieldY, t('gameOver.name'), large ? 47 : 31, C.gold, 263, 0);
        const boxW = large ? 711 : 410;
        this.add.rectangle(779, fieldY, boxW, large ? 112 : 66, 0x0a0b1b).setStrokeStyle(3, 0xfdd364);
        this.nameSlot = { x: 779 - boxW / 2 + 30, y: fieldY, scale: large ? 2.8 : 1.5 };
        this.field ??= new NameField(this, {
            value: name ?? record.name, width: 224, onEnter: () => this.go(),
            place: () => {
                const { x, y } = stageOffset(this);
                const slot = this.nameSlot;
                return { x: x + slot.x, y: y + slot.y - 12 * slot.scale, scale: slot.scale };
            },
        });
    }

    leave() {
        this.leaving = true;
        this.dataIn.run.name(this.field?.value);
        sfx('menuSelect');
        this.scene.stop('GameScene');
    }

    back() {
        if (this.leaving) return;
        const { run, record } = this.dataIn;
        if (!record) {
            // End a multi-region run here and still offer the leaderboard name.
            this.leaving = true;
            this.scene.restart({ ...this.dataIn, record: run.finish(), reason: 'over' });
            return;
        }
        this.leave();
        this.scene.start('MenuScene');
    }

    go() {
        if (this.leaving) return;
        const { run, record, clear } = this.dataIn;
        this.leave();
        if (!record && run.advance()) this.scene.start('GameScene', { run });
        else this.scene.start(clear ? 'RouteScene' : 'GameScene', { mode: run.mode, region: run.index });
    }
}

import Phaser from 'phaser';
import { loadSave, getBrowserStorage } from '../storage';
import { TOP_RUNS, formatDuration } from '../bests';
import { CARS, REGIONS, carTexture } from '../campaign';
import { ART } from '../art';
import { cityBackdrop, dim, money, panel, toCss, UI_COLORS as C } from '../ui/ui';
import { bindMenu, choice, line } from '../ui/radio';
import { sfx } from '../audio/sound';
import { t } from '../i18n';
import { useStage, stageOffset } from '../screen';

const COLUMNS = [
    // key, heading, right edge, available width, format
    ['banked', 'runs.banked', 547, 187, money],
    ['longestChase', 'runs.chase', 716, 148, formatDuration],
    ['policeDestroyed', 'runs.police', 851, 113, String],
    ['diamondsStolen', 'runs.diamonds', 1036, 166, String],
    ['timeSurvived', 'runs.time', 1184, 129, formatDuration],
];

export class BestRunsScene extends Phaser.Scene {
    constructor() { super({ key: 'BestRunsScene' }); }

    create({ selected = 5, log = false }) {
        useStage(this, () => ({ selected, log }));
        this.large = stageOffset(this).y >= 492;
        const { large } = this;
        const { topRuns, progress } = loadSave(getBrowserStorage());
        cityBackdrop(this);
        dim(this, 0.85);

        const show = value => {
            if (value === log) return;
            sfx('tuned');
            this.scene.restart({ selected, log: value });
        };
        const toggle = () => show(!log);
        const back = () => {
            sfx('menuSelect');
            this.scene.start('MenuScene', { selected });
        };
        bindMenu(this, { left: toggle, right: toggle, up: toggle, down: toggle, accept: back, back });
        const y = large ? -352 : 76;
        for (const [i, title] of ['runs.title', 'runs.log'].entries()) {
            choice(this, 350 + i * 580, y, 568, large ? 134 : 80, t(title),
                () => show(!!i), { size: large ? 50 : 36 }).select(!!i === log);
        }
        if (log) this.routeLog(progress);
        else this.table(topRuns);
        this.footer(progress);
        choice(this, 640, large ? 1300 : 886, large ? 880 : 510, large ? 125 : 75,
            t('menu.back'), back, { size: large ? 49 : 34 });
    }

    table(runs) {
        const { large } = this;
        const title = runs.length ? t('runs.ranking') : t('runs.emptyHint');
        line(this, 640, large ? -170 : 169, title, large ? 40 : 30, C.dim, 1140);
        if (large) return this.phoneTable(runs);
        const y = 209;
        const step = 77;
        const head = 62;
        panel(this, 62, y, 1156, head + step * TOP_RUNS + 14);
        line(this, 153, y + head / 2, t('runs.name'), 24, C.cyan, 185, 0);
        for (const [, heading, end, room] of COLUMNS) {
            line(this, end, y + head / 2, t(heading), 24, C.cyan, room, 1);
        }
        for (let i = 0; i < TOP_RUNS; i++) {
            const row = y + head + (i + 0.5) * step;
            const run = runs[i];
            const color = !run ? C.faint : i ? C.white : C.gold;
            this.add.rectangle(640, row - step / 2, 1094, 2, 0x384265);
            const size = 31;
            line(this, 108, row, String(i + 1), size, run ? C.red : C.faint, 39);
            line(this, 153, row, run?.name || '-', size, color, 193, 0);
            for (const [key, , end, room, format] of COLUMNS) {
                line(this, end, row, run ? format(run[key]) : '-', size, color, room, 1);
            }
        }
    }

    phoneTable(runs) {
        // At phone widths long names and six values cannot share one line.
        for (let i = 0; i < TOP_RUNS; i++) {
            const run = runs[i];
            const top = -99 + i * 198;
            panel(this, 61, top, 1158, 185, run && !i ? 'gold' : 'steel');
            const color = !run ? C.faint : i ? C.white : C.gold;
            line(this, 128, top + 44, String(i + 1), 46, run ? C.red : C.faint, 58);
            line(this, 188, top + 44, run?.name || '-', 45, color, 464, 0);
            line(this, 1170, top + 44, run ? money(run.banked) : '-', 48, color, 470, 1);
            for (const [j, [key, heading, , , format]] of COLUMNS.slice(1).entries()) {
                const x = 225 + j * 278;
                line(this, x, top + 102, t(heading), 32, C.dim, 252);
                line(this, x, top + 143, run ? format(run[key]) : '-', 38, run ? C.cyan : C.faint, 252);
            }
        }
    }

    routeLog({ records, times, stamps }) {
        const { large } = this;
        const y = large ? -187 : 170;
        const step = large ? 163 : 82;
        const size = large ? 37 : 23;
        line(this, 99, y, t('runs.station'), size, C.dim, 291, 0);
        line(this, large ? 750 : 480, y, t('runs.time'), size, C.dim, 151);
        const stampsText = ['done', 'clean', 'fast'].map(key => t('result.' + key));
        if (!large) stampsText.forEach((text, i) => line(this, 638 + i * 143, y, text, size, C.dim, 130));
        line(this, large ? 1066 : 1104, y, t('runs.records'), size, C.dim, large ? 250 : 193);
        REGIONS.forEach((region, i) => {
            const row = y + (i + 1) * step;
            const ms = times[i];
            const time = ms ? formatDuration(ms / 1000) + '.' + Math.floor(ms / 100) % 10 : '-';
            panel(this, 62, row - step / 2 + 3, 1156, step - 6);
            const color = toCss(region.color);
            const textY = large ? row - 30 : row;
            line(this, 99, textY, t('region.' + region.id), large ? 45 : 31, color, large ? 510 : 289, 0);
            line(this, large ? 750 : 480, textY, time, large ? 43 : 32, ms ? C.white : C.faint, large ? 222 : 151);
            for (let j = 0; j < 3; j++) {
                const on = stamps[i] & (1 << j);
                if (large) {
                    const status = (on ? '+  ' : '-  ') + stampsText[j];
                    line(this, 225 + j * 290, row + 37, status, 35, on ? C.cyan : C.faint, 261);
                    continue;
                }
                const x = 638 + j * 143;
                this.add.rectangle(x, row, 31, 31, on ? region.color : 0x303955).setAngle(45);
                if (!on) this.add.rectangle(x, row, 22, 22, 0x10162e).setAngle(45);
            }
            const earned = records & (1 << i);
            this.add.image(large ? 965 : 1053, row, 'dispatch', ART.dispatch.record).setScale(large ? 1.6 : 1).setAlpha(earned ? 1 : 0.26);
            const car = carTexture(CARS[i], { paint: records });
            this.add.image(large ? 1102 : 1144, row, car, 2).setScale(large ? 2 : 1.07).setAlpha(earned ? 1 : 0.4);
        });
    }

    footer({ stamps, records, crewBest }) {
        const { large } = this;
        const count = mask => mask.toString(2).split('1').length - 1;
        const total = stamps.reduce((sum, mask) => sum + count(mask), 0);
        const items = [
            ['result.crew', money(crewBest)], ['runs.stamps', total + ' / 18'], ['runs.records', count(records) + ' / 6'],
        ];
        items.forEach(([key, value], i) => {
            const x = 259 + 381 * i;
            line(this, x, large ? 960 : 737, t(key), large ? 38 : 26, C.dim, 348);
            line(this, x, large ? 1040 : 782, value, large ? 56 : 38, C.gold, 355);
        });
    }
}

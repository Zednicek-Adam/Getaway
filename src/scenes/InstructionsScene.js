import Phaser from 'phaser';
import { ART } from '../art';
import { CONTROLS, PAGES } from '../guide';
import { useStage, stageOffset } from '../screen';
import { t } from '../i18n';
import { sfx } from '../audio/sound';
import { UI_COLORS as C, cityBackdrop, dim, panel, type } from '../ui/ui';
import { bindMenu, choice, hitArea, line } from '../ui/radio';

export class InstructionsScene extends Phaser.Scene {
    constructor() { super({ key: 'InstructionsScene' }); }

    create({ returnTo = 'MenuScene', page = 0 }) {
        this.page = page;
        useStage(this, () => ({ page: this.page, returnTo }));
        this.large = stageOffset(this).y >= 476;
        cityBackdrop(this);
        dim(this, 0.84);
        this.content = this.add.layer();
        const back = () => {
            sfx('menuSelect');
            this.scene.start(returnTo, returnTo === 'MenuScene' ? { selected: 3 } : { selected: 2 });
        };
        const prev = () => this.go(-1);
        const next = () => this.go(1);
        const advance = () => this.page === PAGES.length - 1 ? back() : next();
        bindMenu(this, { left: prev, right: next, up: prev, down: next, accept: advance, back });
        const bottom = this.large ? 1280 : 885;
        const h = this.large ? 130 : 79;
        const size = this.large ? 48 : 31;
        choice(this, 211, bottom, 320, h, t('menu.back'), back, { size });
        choice(this, 653, bottom, 370, h, '<  ' + t('guide.prev'), prev, { size });
        choice(this, 1040, bottom, 370, h, t('guide.next'), next, { size }).select(true);
        this.draw();
    }

    go(step) {
        this.page = Phaser.Math.Wrap(this.page + step, 0, PAGES.length);
        sfx('menuMove');
        this.draw();
    }

    draw() {
        this.content.removeAll(true);
        const first = this.children.length;
        const big = this.large;
        const y = big ? -391 : 65;
        const [title, ...rows] = PAGES[this.page];
        line(this, 60, y, t('guide.' + title), big ? 69 : 52, C.gold, 791, 0);
        line(this, 1214, y, t('menu.guide') + '     ' + (this.page + 1) + ' / ' + PAGES.length,
            big ? 38 : 28, C.cyan, 325, 1);
        PAGES.forEach((_, i) => {
            const x = 56 + 196 * i;
            const on = i === this.page;
            this.add.rectangle(x, y + (big ? 75 : 55), 185, big ? 14 : 8, on ? 0x54f6dc : 0x414f6e).setOrigin(0);
            hitArea(this, x + 92, y + (big ? 82 : 59), 184, big ? 80 : 44, () => this.go(i - this.page));
        });

        if (title === 'keys') this.table();
        else rows.forEach((key, i) => {
            const top = big ? -260 + i * 356 : 154 + i * 167;
            const h = big ? 325 : 152;
            panel(this, 54, top, 1172, h);
            this.add.image(158, top + h / 2, 'glow').setTint(i % 2 ? 0x4af5df : 0xff6ba5)
                .setAlpha(0.37).setBlendMode('ADD').setScale(2.4);
            const dispatch = ART.dispatch[key];
            const pickup = ART.pickups[key];
            const sheet = dispatch != null ? 'dispatch' : pickup != null ? 'pickups' : 'icons';
            this.add.image(158, top + h / 2, sheet, dispatch ?? pickup ?? ART.icons[key])
                .setScale(dispatch != null ? 2 : 2.4);
            line(this, 255, top + (big ? 55 : 38), t('tip.' + key), big ? 46 : 32, C.cyan, 904, 0);
            const desc = type(this, 255, top + (big ? 100 : 65), t('body.' + key),
                { size: big ? 38 : 25, width: 930, color: C.white });
            desc.setScale(Math.min(1, (big ? 205 : 78) / desc.height));
        });
        this.content.add(this.children.list.slice(first));
    }

    table() {
        const big = this.large;
        const top = big ? -251 : 164;
        const step = big ? 97 : 46;
        panel(this, 54, top - 8, 1172, 12 * step + 18);
        const headings = ['action', 'P1', 'P2', 'pad'];
        [headings, ...CONTROLS].forEach((row, i) => {
            const y = top + Math.round((i + 0.5) * step);
            if (i % 2 === 1) this.add.rectangle(640, y, 1146, step, 0x1e2844);
            row.forEach((key, j) => {
                const translate = !j || (!i && j === 3) || key === 'SPACE' || key === 'ARROWS';
                const text = translate ? t('guide.' + key) : key;
                const ink = !i ? C.gold : j === 1 ? C.cyan : j === 2 ? C.goldLight : C.white;
                line(this, [98, 617, 835, 1072][j], y, text, big ? 40 : 27, ink, j ? 188 : 379, j ? 0.5 : 0);
            });
        });
        type(this, 640, big ? 1060 : 784, t('guide.touch'), {
            size: big ? 36 : 24, width: 1120, color: C.dim, align: 'center',
        }).setOrigin(0.5);
    }
}

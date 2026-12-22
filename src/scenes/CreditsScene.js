import Phaser from 'phaser';
import { label, panel, dim, UI_COLORS as C, INK, cityBackdrop } from '../ui/ui';
import { line, list, meter } from '../ui/radio';
import { loadSave, getBrowserStorage } from '../storage';
import { t } from '../i18n';
import { useStage, stageOffset } from '../screen';

const REPO_URL = 'https://github.com/Zednicek-Adam/Getaway';
// Shown on screen in the font's capitals; GitHub paths are case-insensitive
const REPO_LABEL = 'GITHUB.COM/ZEDNICEK-ADAM/GETAWAY';

const NAME = 'ADAM ZEDNÍČEK';

// Press Start 2P does have Í and Č, but squeezes them into the same 8px cell
// as the plain capitals, so they read as lower case. accented() draws the
// bare letter and adds the mark as pixels above it instead. Each mark is a
// list of [col, row] font pixels; row 0 is the top of a capital, so negative
// rows sit above it, leaving row -1 as a gap.
const MARKS = {
    '́': [[4, -3], [5, -3], [3, -2], [4, -2]], // acute
    '̌': [[1, -3], [2, -3], [4, -3], [5, -3], [2, -2], [3, -2], [4, -2]], // caron
};

export class CreditsScene extends Phaser.Scene {
    constructor() {
        super({ key: 'CreditsScene' });
    }

    create({ selected = 0 }) {
        useStage(this, () => ({ selected: this.menu.selected }));
        const large = stageOffset(this).y >= 492;
        const { reducedMotion } = loadSave(getBrowserStorage()).progress;
        cityBackdrop(this);
        dim(this, 0.85);
        const title = large ? -363 : 66;
        line(this, 64, title, t('credits.title'), large ? 74 : 53, C.gold, 494, 0);
        line(this, 1216, title, t('menu.version'), large ? 43 : 35, C.cyan, 533, 1);
        meter(this, large ? 537 : 595, title + 12, 0x51f9ed, reducedMotion, 10);

        const top = large ? -226 : 129;
        const hero = large ? 239 : 147;
        panel(this, 65, top, 1150, hero, 'gold');
        this.add.image(large ? 206 : 190, top + hero / 2, 'mina').setDisplaySize(hero - 24, hero - 24);
        line(this, 649, top + hero * 0.27, t('credits.by') + '    /    ' + t('credits.design'),
            large ? 43 : 28, C.dim, large ? 697 : 684);
        this.accented(649, top + hero * 0.68, NAME, { size: large ? 48 : 40, color: C.gold });
        this.add.image(1086, top + hero / 2, 'playerCar', 2).setScale(large ? 3.1 : 2.4);

        const credits = [
            [t('credits.engine'), 'PHASER 3    /    STRUDEL'],
            [t('credits.fonts'), 'PRESS START 2P    /    CHAKRA PETCH'],
            [t('credits.cover'), 'OPENAI IMAGE GENERATION'],
            [t('credits.languages'), 'ENGLISH    /    ESPAÑOL'],
            [t('credits.thanks'), t('credits.thanksWho')],
            [t('credits.source'), REPO_LABEL],
        ];
        credits.forEach(([heading, text], i) => {
            const y = (large ? 125 : 339) + i * (large ? 135 : 52);
            const size = large ? 41 : 28;
            line(this, 104, y, heading, size, C.dim, 340, 0);
            const value = line(this, 1176, y, text, size, C.white, 695, 1);
            if (i === credits.length - 1) this.linkify(value);
            if (i) this.add.rectangle(640, y - (large ? 66 : 26), 1075, 2, 0x343e60);
        });

        line(this, 640, large ? 942 : 686, t('credits.disclaimer'), large ? 35 : 25, C.dim, 1150);
        this.accented(640, large ? 1026 : 739, `© 2026 ${NAME}`, { size: large ? 24 : 16, color: C.dim });
        const back = () => this.scene.start('MenuScene', { options: true, selected: 3 });
        this.menu = list(this, [
            { title: t('menu.back'), action: back },
            { title: t('credits.github'), action: openRepo },
        ], { x: 640, y: large ? 1182 : 812, w: large ? 830 : 510, h: large ? 110 : 59,
            gap: large ? 28 : 13, size: large ? 46 : 31, initial: selected, back });
    }

    accented(x, y, text, opts) {
        const size = opts.size || 16;
        let plain = '';
        const marks = [];
        for (const ch of text) {
            const [base, mark] = ch.normalize('NFD');
            if (MARKS[mark]) marks.push([plain.length, MARKS[mark]]);
            plain += MARKS[mark] ? base : ch;
        }

        const shown = label(this, x, y, plain, { ...opts, size }).setOrigin(0.5);
        if (!marks.length) return shown;

        // Where Phaser draws each glyph: inside the padding, half a stroke in,
        // one em per character (the font is monospaced), baseline at the
        // ascent. A capital is 7 font pixels tall and sits one pixel above the
        // baseline, so its top is a full em above it.
        const px = size / 8;
        const stroke = shown.style.strokeThickness;
        const left = shown.x - shown.displayWidth / 2 + shown.padding.left + stroke / 2;
        const top = shown.y - shown.displayHeight / 2 + shown.padding.top + stroke / 2
            + shown.getTextMetrics().ascent - size;

        // Same three layers as the label: drop shadow, ink outline, fill
        const ink = Phaser.Display.Color.HexStringToColor(INK).color;
        const layers = [
            [ink, stroke / 2, shown.style.shadowOffsetY],
            [ink, stroke / 2, 0],
            [Phaser.Display.Color.HexStringToColor(opts.color).color, 0, 0],
        ];
        const g = this.add.graphics();
        for (const [colour, grow, drop] of layers) {
            g.fillStyle(colour);
            for (const [i, pixels] of marks) {
                for (const [col, row] of pixels) {
                    g.fillRect(left + i * size + col * px - grow, top + row * px - grow + drop,
                        px + grow * 2, px + grow * 2);
                }
            }
        }
        // Under the letters, so a mark's shadow never paints over a capital
        this.children.moveBelow(g, shown);
        return shown;
    }

    // Turns a label into a clickable link to the repo
    linkify(text) {
        text.setColor(C.cyan).setInteractive({ useHandCursor: true });
        text.on('pointerover', () => text.setColor(C.goldLight));
        text.on('pointerout', () => text.setColor(C.cyan));
        text.on('pointerdown', openRepo);
    }
}

function openRepo() {
    window.open(REPO_URL, '_blank', 'noopener');
}

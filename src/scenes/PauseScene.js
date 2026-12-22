import Phaser from 'phaser';
import { UI_COLORS as C, dim, panel } from '../ui/ui';
import { line, list } from '../ui/radio';
import { controlHint } from '../ui/touchControls';
import { useStage, stageOffset } from '../screen';
import { t } from '../i18n';
import { duckMusic, cycleAudioMode, getAudioMode } from '../audio/sound';

export class PauseScene extends Phaser.Scene {
    constructor() { super({ key: 'PauseScene' }); }

    create({ selected = 0 }) {
        const { run } = this.scene.get('GameScene');
        useStage(this, () => ({ selected: this.menu.selected }));
        dim(this, 0.79);
        duckMusic(true);
        const big = stageOffset(this).y >= 320;
        const width = big ? 1050 : 675;
        const height = big ? 1370 : 821;
        const top = 480 - height / 2;
        panel(this, 640 - width / 2, top, width, height);
        line(this, 640, top + (big ? 110 : 71), t('pause.title'), big ? 84 : 60, C.white, width - 58);
        line(this, 640, top + (big ? 204 : 133), t('region.' + run.region.id) + '     /     ' + t('mode.' + run.mode),
            big ? 38 : 27, C.cyan, width - 68);
        const resume = () => {
            duckMusic(false);
            this.scene.resume('GameScene');
            this.scene.stop();
        };
        const exit = restart => {
            this.scene.stop('GameScene');
            if (restart) this.scene.start('GameScene', { mode: run.mode, region: run.index });
            else this.scene.start('MenuScene');
        };
        const guide = () => this.scene.start('InstructionsScene', { returnTo: 'PauseScene' });
        const sound = () => t('menu.sound', { mode: t('sound.' + getAudioMode()) });
        const toggle = () => {
            cycleAudioMode();
            this.menu.buttons[3].setText(sound());
        };
        this.menu = list(this, [
            { title: t('pause.resume'), action: resume },
            { title: t('pause.restart'), action: () => exit(true) },
            { title: t('menu.guide'), action: guide },
            { title: sound(), action: toggle },
            { title: t('pause.mainMenu'), action: () => exit(false) },
        ], {
            x: 640, y: top + (big ? 376 : 232), w: width - 120, h: big ? 142 : 84, gap: big ? 35 : 22,
            size: big ? 54 : 37, initial: selected, back: resume,
        });
        line(this, 640, top + height - (big ? 114 : 62), t(controlHint('pause.hint')),
            big ? 39 : 27, C.dim, width - 60);
    }
}

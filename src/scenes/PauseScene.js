import Phaser from 'phaser';
import { label, panel, dim, UI_COLORS, createMenu } from '../ui/ui';
import { bindPad } from '../gamepad';
import { controlHint } from '../ui/touchControls';
import { useStage } from '../screen';
import { t } from '../i18n';
import { duckMusic, cycleAudioMode, getAudioMode } from '../audio/sound';

export class PauseScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PauseScene' });
    }

    create() {
        const { width, height } = useStage(this);

        // Dim the frozen run underneath, then a centred panel
        dim(this, 0.7);
        // The run's music carries on underneath, turned down
        duckMusic(true);
        const pw = 560;
        const ph = 600;
        const top = (height - ph) / 2;
        panel(this, (width - pw) / 2, top, pw, ph);
        label(this, width / 2, top + 64, t('pause.title'), { size: 48 }).setOrigin(0.5);

        const resumeAction = () => {
            duckMusic(false);
            this.scene.resume('GameScene');
            this.scene.stop();
        };

        const restartAction = () => {
            this.scene.stop('GameScene');
            const { run } = this.scene.get('GameScene');
            this.scene.start('GameScene', { mode: run.mode, region: run.index });
            this.scene.stop();
        };

        // Swaps this overlay for the instructions page and comes back here.
        // GameScene stays paused underneath the whole time, so the run is
        // exactly where it was left.
        const instructionsAction = () => {
            this.scene.start('InstructionsScene', { returnTo: 'PauseScene' });
        };

        // Ends the run, the same as RESTART: its money and upgrades go (every
        // run starts at $0 with a stock car) and it counts toward the bests
        // and top runs (GameScene records them on shutdown).
        const mainMenuAction = () => {
            this.scene.stop('GameScene');
            this.scene.start('MenuScene');
            this.scene.stop();
        };

        // Same toggle as the main menu's, relabelled in place
        const soundLabel = () => t('menu.sound', { mode: t(`sound.${getAudioMode()}`) });
        const soundAction = () => {
            cycleAudioMode();
            menu.buttons[3].text.setText(soundLabel());
        };

        // Run-ending choices light up red instead of gold
        const menu = createMenu(this, {
            x: width / 2,
            y: top + 170,
            width: 420,
            spacing: 76,
            items: [
                { label: t('pause.resume'), action: resumeAction },
                { label: t('pause.restart'), action: restartAction, tone: 'danger' },
                { label: t('menu.instructions'), action: instructionsAction },
                { label: soundLabel(), action: soundAction },
                { label: t('pause.mainMenu'), action: mainMenuAction, tone: 'danger' },
            ],
        });

        label(this, width / 2, top + ph - 36, t(controlHint('pause.hint')), { color: UI_COLORS.dim }).setOrigin(0.5);

        // A held key repeats, and the repeat lands on whichever scene was just
        // switched to — without this, holding ENTER on INSTRUCTIONS would
        // bounce between this menu and the instructions page. Date.now()
        // rather than this.time.now; see the note in MenuScene.
        const armedAt = Date.now();
        const guard = (fn) => () => {
            if (Date.now() - armedAt < 250) return;
            fn();
        };

        this.input.keyboard.on('keydown-ENTER', guard(() => menu.activate()));
        this.input.keyboard.on('keydown-SPACE', guard(() => menu.activate()));

        // Escape to resume
        this.input.keyboard.on('keydown-ESC', guard(resumeAction));

        // Pad presses never repeat, so they skip the guard. START toggles the
        // pause the same way ESC does; B backs out of it too.
        bindPad(this, { a: () => menu.activate(), b: resumeAction, start: resumeAction });
    }
}

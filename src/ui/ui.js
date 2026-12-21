import { ICON } from '../art';
import { bindPad } from '../gamepad';
import { sfx } from '../audio/sound';
import { STAGE_WIDTH, STAGE_HEIGHT } from '../screen';

// Shared pixel lettering, type for radio dialogue, and cut-corner panels.
export const FONT = '"Press Start 2P"';

export const INK = '#080b1b';
export const UI_COLORS = {
    gold: '#ffcf58',
    goldLight: '#fff09a',
    red: '#ff4d5a',
    white: '#f4f6f8',
    dim: '#adb9d6',
    faint: '#7785a5',
    cyan: '#64efe8',
    green: '#6fe08a',
    orange: '#ff9a3c',
    purple: '#b98af0',
};

export const toCss = hex => '#' + hex.toString(16).padStart(6, '0');

export function type(scene, x, y, text, { size = 24, color = UI_COLORS.white, width, align = 'left' } = {}) {
    return scene.add.text(x, y, text, {
        fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', fontSize: size + 'px', color, align,
        wordWrap: width ? { width } : undefined,
        padding: { left: 1, right: 2, top: 2, bottom: 3 },
    });
}

// Shrink only the overlong translation. Do not truncate a job instruction.
export function fit(text, maxWidth) {
    return text.setScale(Math.min(1, maxWidth / Math.max(1, text.width)));
}

export function label(scene, x, y, text, opts = {}) {
    const { size = 16, color = UI_COLORS.white, stroke = size >= 24 ? 6 : 4, shadow = true } = opts;
    const drop = size >= 32 ? 4 : 2;
    return scene.add.text(x, y, text, {
        fontFamily: FONT,
        fontSize: `${size}px`,
        color,
        stroke: INK,
        strokeThickness: stroke,
        padding: { x: 2, y: drop + 2 },
        shadow: shadow ? { offsetX: 0, offsetY: drop, color: INK, fill: true, stroke: true } : undefined,
    });
}

export function panel(scene, x, y, width, height, variant = 'steel') {
    // Graphics render identically on WebGL and Canvas (where NineSlice is
    // unsupported). A four-pixel stepped bevel leaves the inside for content.
    const edge = { steel: 0x43557d, gold: 0xffc64a, red: 0xff5968, teal: 0x4defe0 }[variant];
    const g = scene.add.graphics({ x: Math.round(x), y: Math.round(y) });
    const plate = (n, color, a = 1) => {
        const w = Math.round(width) - n * 2, h = Math.round(height) - n * 2;
        const cut = Math.max(2, 8 - n);
        g.fillStyle(color, a);
        g.fillRect(n + cut, n, w - cut * 2, cut);
        g.fillRect(n, n + cut, w, h - cut * 2);
        g.fillRect(n + cut, n + h - cut, w - cut * 2, cut);
    };
    plate(0, 0x080c20, 0.96);
    plate(2, edge);
    plate(4, variant === 'gold' ? 0x282039 : variant === 'red' ? 0x29172e : 0x10162e);
    g.fillStyle(0xffffff, 0.04).fillRect(8, 4, width - 16, 3);
    return g;
}

export function icon(scene, x, y, name) {
    return scene.add.image(x, y, 'icons', ICON[name]);
}

// Money with thousands separators: 12300 -> "$12,300"
export function money(n) {
    return `$${Math.round(n).toLocaleString('en-US')}`;
}

// A dimmed full-screen backdrop for overlays
export function dim(scene, alpha = 0.72) {
    const { width, height } = scene.scale;
    return scene.add.rectangle(0, 0, width, height, 0x05060c, alpha).setOrigin(0).setScrollFactor(0);
}

// Vertical list of pixel buttons with a gold selection state and bouncing
// chevrons. Handles hover, click and UP/DOWN (+W/S, D-pad, stick); confirm
// and back keys are left to the owning scene so it can apply its own
// key-repeat guards.
export function createMenu(scene, { x, y, items, width = 400, height = 56, spacing = 72, size = 24, container }) {
    const buttons = items.map((item, i) => {
        const by = y + i * spacing;
        const idle = panel(scene, x - width / 2, by - height / 2, width, height, 'steel');
        const lit = panel(scene, x - width / 2, by - height / 2, width, height, item.tone === 'danger' ? 'red' : 'gold')
            .setVisible(false);
        const text = fit(label(scene, x, by, item.label, { size }).setOrigin(0.5), width - 36);
        const hit = scene.add.zone(x, by, width, height).setInteractive({ useHandCursor: true });
        if (container) container.add([idle, lit, text, hit]);
        return { item, idle, lit, text, hit, y: by };
    });

    const chevronL = label(scene, x - width / 2 - 28, y, '>', { size, color: UI_COLORS.gold }).setOrigin(0.5);
    const chevronR = label(scene, x + width / 2 + 28, y, '<', { size, color: UI_COLORS.gold }).setOrigin(0.5);
    if (container) container.add([chevronL, chevronR]);
    scene.tweens.add({ targets: chevronL, x: chevronL.x + 10, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: chevronR, x: chevronR.x - 10, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    let selected = 0;
    const menu = {
        buttons,
        get selected() { return selected; },
        select(i) {
            selected = (i + buttons.length) % buttons.length;
            buttons.forEach((b, j) => {
                const on = j === selected;
                b.idle.setVisible(!on);
                b.lit.setVisible(on);
                const tone = b.item.tone === 'danger' ? UI_COLORS.red : UI_COLORS.gold;
                b.text.setColor(on ? tone : UI_COLORS.white);
            });
            const tone = buttons[selected].item.tone === 'danger' ? UI_COLORS.red : UI_COLORS.gold;
            [chevronL, chevronR].forEach((c) => c.setY(buttons[selected].y).setColor(tone));
        },
        activate() {
            sfx('menuSelect');
            buttons[selected].item.action();
        },
    };

    // The player moving the cursor blips; select() itself stays quiet so a
    // scene can place the cursor on open without a sound
    const move = (i) => {
        const next = (i + buttons.length) % buttons.length;
        if (next === selected) return;
        menu.select(next);
        sfx('menuMove');
    };
    buttons.forEach((b, i) => {
        b.hit.on('pointerover', () => move(i));
        b.hit.on('pointerdown', () => { menu.select(i); menu.activate(); });
    });
    const up = () => move(selected - 1);
    const down = () => move(selected + 1);
    scene.input.keyboard.on('keydown-UP', up);
    scene.input.keyboard.on('keydown-W', up);
    scene.input.keyboard.on('keydown-DOWN', down);
    scene.input.keyboard.on('keydown-S', down);
    bindPad(scene, { up, down });

    menu.select(0);
    return menu;
}

// Parallax night-city backdrop shared by the title and instructions screens.
// Returns the layers so the caller can scroll them.
//
// Drawn on the 1280x960 stage (see useStage) but stretched to the canvas
// edges. On a wide screen the city layers repeat sideways and the sky's
// moonless left half fills the sides (a repeat of the whole sky would put a
// second moon up). On a tall one, starry night sky fills the space above.
export function cityBackdrop(scene) {
    const { width } = scene.scale;
    scene.cameras.main.setBackgroundColor(0x090d24);
    const cover = scene.add.image(STAGE_WIDTH / 2, STAGE_HEIGHT / 2, 'midnight');
    cover.setScale(Math.max(width / cover.width, STAGE_HEIGHT / cover.height));
    return cover;
}

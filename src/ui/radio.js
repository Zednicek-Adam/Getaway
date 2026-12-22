import Phaser from 'phaser';
import { bindPad } from '../gamepad';
import { sfx } from '../audio/sound';
import { fit, type, UI_COLORS } from './ui';

// One focus model for the front panel, tuning screen and results. A held key
// that brought us here must not immediately choose the next action.
export function bindMenu(scene, actions) {
    const { up, down, left, right, accept, back } = actions;
    const keys = {
        ArrowUp: up, KeyW: up, ArrowDown: down, KeyS: down, ArrowLeft: left, KeyA: left,
        ArrowRight: right, KeyD: right, Space: accept, Enter: accept, Escape: back,
    };
    scene.input.keyboard.on('keydown', e => {
        if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) keys[e.code]?.();
    });
    bindPad(scene, { up, down, left, right, a: accept, start: accept, b: back });
}

export function hitArea(scene, x, y, w, h, onTap, onHover) {
    const hit = scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', onTap);
    if (onHover) hit.on('pointermove', p => {
        if (!p.isDown) onHover();
    });
    return hit;
}

export function line(scene, x, y, text, size, color, width, anchor = 0.5) {
    return fit(type(scene, x, y, text, { size, color }).setOrigin(anchor, 0.5), width);
}

// Slanted metal plates with a bright edge, shared between menus.
export function choice(scene, x, y, w, h, title, action, { size = 34, hover, align = 'center' } = {}) {
    const g = scene.add.graphics({ x: x - w / 2, y: y - h / 2 });
    const text = line(scene, align === 'center' ? x : x - w / 2 + 28, y, title, size,
        UI_COLORS.white, w - 60, align === 'center' ? 0.5 : 0);
    const shape = (color, dy, a) => g.fillStyle(color, a)
        .fillPoints([{ x: 10, y: dy }, { x: w, y: dy }, { x: w - 10, y: h + dy }, { x: 0, y: h + dy }], true);
    const button = {
        action, text, hit: hitArea(scene, x, y, w, h, action, hover),
        setText(value) { fit(text.setText(value), w - 60); },
        select(on) {
            g.clear();
            shape(on ? 0xd74555 : 0x273150, 4, 1);
            shape(on ? 0xffd060 : 0x0c122e, 0, on ? 1 : 0.92);
            g.fillStyle(on ? 0xfff6b9 : 0x3e4b75, 0.9).fillRect(10, 0, w - 10, 2);
            if (on) g.fillStyle(0xd74555).fillTriangle(w - 40, h / 2 - 9, w - 27, h / 2, w - 40, h / 2 + 9);
            text.setColor(on ? '#19112b' : UI_COLORS.white);
        },
    };
    button.select(false);
    return button;
}

export function list(scene, items, { x, y, w, h, gap, size, align, initial = 0, back }) {
    let index = initial;
    const select = n => {
        const next = Phaser.Math.Wrap(n, 0, items.length);
        if (next !== index) sfx('menuMove');
        index = next;
        buttons.forEach((b, i) => b.select(index === i));
    };
    const activate = () => {
        sfx('menuSelect');
        items[index].action();
    };
    const buttons = items.map((item, i) => choice(scene, x, y + i * (h + gap), w, h, item.title,
        () => { select(i); activate(); }, { size, align, hover: () => select(i) }));
    const prev = () => select(index - 1), next = () => select(index + 1);
    bindMenu(scene, { up: prev, down: next, accept: activate, back });
    select(initial);
    return { select, activate, buttons, get selected() { return index; } };
}

export function meter(scene, x, y, color, still, count = 14) {
    const g = scene.add.graphics({ x, y });
    const draw = time => {
        g.clear();
        for (let i = 0; i < count; i++) {
            const h = Math.round(3 + 2 * Math.sin(i + time / 115) + Math.cos(i * 3 - time / 217));
            for (let j = 0; j <= h; j++) g.fillStyle(j === 6 ? 0xff536c : color).fillRect(8 * i, -j * 5, 6, 3);
        }
    };
    draw(0);
    if (still) return;
    scene.events.on('update', draw);
    scene.events.once('shutdown', () => scene.events.off('update', draw));
}

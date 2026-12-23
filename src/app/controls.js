// Keyboard, pad and touch, turned into what the car understands.
import { PadReader, readPads, connectedPads, rumble } from '../gamepad.js';

const MOVE = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
};
const BLOCK = new Set([...Object.keys(MOVE), 'Space', 'Tab']);

export function createControls({ ui, onPause, onMap }) {
    const held = new Set();
    const edges = { lights: false, pulse: false };
    const reader = new PadReader();
    let on = false;

    addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (on && BLOCK.has(e.code)) e.preventDefault();
        if (e.repeat) return;
        held.add(e.code);
        if (!on) return;
        if (e.code === 'KeyE') edges.lights = true;
        if (e.code === 'KeyQ' || e.code === 'KeyF') edges.pulse = true;
        if (e.code === 'KeyM' || e.code === 'Tab') onMap();
        if (e.code === 'Escape' || e.code === 'KeyP') onPause();
    });
    addEventListener('keyup', (e) => held.delete(e.code));
    addEventListener('blur', () => { held.clear(); if (on) onPause(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { held.clear(); if (on) onPause(true); } });

    return {
        // Off while a menu or a line of dialogue has the keys
        set active(v) {
            if (on === v) return;
            on = v;
            edges.lights = edges.pulse = false;
            if (v) ui.touch.take?.();
        },
        get active() { return on; },
        held: (code) => held.has(code),
        rumble(strength, ms) { if (ui.device === 'pad') rumble(connectedPads()[0], strength, ms); },
        // Once per drawn frame
        read() {
            const input = { mx: 0, my: 0, boost: false, lights: false, pulse: false };
            const pad = readPads(connectedPads());
            const pressed = reader.poll(pad);
            if (!on) return input;
            for (const code of held) {
                const m = MOVE[code];
                if (m) { input.mx += m[0]; input.my += m[1]; }
            }
            input.boost = held.has('Space') || held.has('ShiftLeft') || held.has('ShiftRight');
            const { x, y } = pad.stick;
            const push = Math.hypot(x, y);
            if (push > 0.2) { const k = Math.min(1, (push - 0.2) / 0.65) / push; input.mx += x * k; input.my += y * k; }
            if (pad.pressed.has('left')) input.mx -= 1;
            if (pad.pressed.has('right')) input.mx += 1;
            if (pad.pressed.has('up')) input.my -= 1;
            if (pad.pressed.has('down')) input.my += 1;
            if (pad.pressed.has('a') || pad.pressed.has('rt')) input.boost = true;
            if (pressed.includes('x')) edges.lights = true;
            if (pressed.includes('b')) edges.pulse = true;
            if (pressed.includes('y')) onMap();
            if (pressed.includes('start')) onPause();
            const t = ui.touch.take?.() ?? ui.touch;
            input.mx += t.mx || 0; input.my += t.my || 0;
            input.boost ||= !!t.boost;
            input.lights = edges.lights || !!t.lights;
            input.pulse = edges.pulse || !!t.pulse;
            edges.lights = edges.pulse = false;
            const l = Math.hypot(input.mx, input.my);
            if (l > 1) { input.mx /= l; input.my /= l; }
            return input;
        },
    };
}

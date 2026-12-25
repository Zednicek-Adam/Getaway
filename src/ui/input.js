// Which device is in hand, what is held down, and moving round the menus with
// keys or a pad. The mouse needs nothing: everything is a real button.
import { PadReader, readPads, connectedPads } from '../gamepad.js';
import { nextFocus } from './logic.js';

const DIR_KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};

export function createInput(onDevice) {
    const reader = new PadReader();
    const input = { device: matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', held: new Set(), pad: { pressed: new Set(), stick: { x: 0, y: 0 } }, onDir: null, onOk: null, onBack: null, onKey: null, onPad: null };
    let lastTouch = -1e9;
    let mouse = 0;
    let repeat = { dir: null, at: 0 };

    const use = (device) => {
        if (input.device === device) return;
        input.device = device;
        onDevice(device);
    };

    const keydown = (e) => {
        if (['ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
        use('keys');
        const fresh = !e.repeat && !input.held.has(e.code);
        input.held.add(e.code);
        if (fresh) input.onKey?.(e);
        // A menu is up: it gets the keys and the game behind it does not
        if (!input.onDir) return;
        // Letters belong to a name while somebody writes one
        const writing = e.target.matches?.('input');
        if (writing && !['ArrowUp', 'ArrowDown', 'Tab', 'Enter', 'NumpadEnter'].includes(e.code)) return;
        const dir = writing && e.code.endsWith('Enter') ? 'next' : DIR_KEYS[e.code];
        let used = true;
        if (dir) input.onDir(dir);
        else if (e.code === 'Tab') input.onDir(e.shiftKey ? 'prev' : 'next');
        else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { if (fresh) input.onOk(); }
        else if (e.code === 'Escape' || e.code === 'Backspace') { if (fresh) input.onBack(e.code); }
        else if (e.code === 'KeyM') { if (fresh) input.onBack(e.code); }
        else used = false;
        if (used) e.preventDefault();
        e.stopPropagation();
    };
    const keyup = (e) => {
        input.held.delete(e.code);
        // Firefox presses a focused button when SPACE comes up; we already did on the way down
        if (input.onDir && (e.code === 'Space' || e.code === 'Enter')) e.preventDefault();
    };
    const blur = () => input.held.clear();
    const pointer = (e) => {
        if (e.pointerType === 'touch') {
            lastTouch = performance.now();
            use('touch');
        } else if (e.type === 'pointerdown') use('keys');
        else if (performance.now() - lastTouch > 800) {
            // A nudged desk is not a decision; a real move is
            mouse += Math.abs(e.movementX) + Math.abs(e.movementY);
            if (mouse > 40) { mouse = 0; use('keys'); }
        }
    };
    addEventListener('keydown', keydown, true);
    addEventListener('keyup', keyup, true);
    addEventListener('blur', blur);
    addEventListener('pointerdown', pointer, true);
    addEventListener('pointermove', pointer, { capture: true, passive: true });

    input.poll = (now) => {
        if (!connectedPads().length) return;
        const snap = readPads(navigator.getGamepads());
        input.pad = snap;
        const events = reader.poll(snap);
        if (events.length) {
            use('pad');
            input.onPad?.(events);
        }
        if (!input.onDir) return;
        const dirs = ['up', 'down', 'left', 'right'];
        for (const e of events) {
            if (dirs.includes(e)) {
                input.onDir(e);
                repeat = { dir: e, at: now + 380 };
            } else if (e === 'a' || (e === 'start' && !input.onBack)) input.onOk();
            else if (e === 'b' || e === 'start' || e === 'y') input.onBack(e);
        }
        const heldDir = reader.stickHeld || dirs.find((d) => snap.pressed.has(d)) || null;
        if (heldDir !== repeat.dir) repeat = { dir: heldDir, at: now + 380 };
        else if (heldDir && now > repeat.at) {
            repeat.at = now + 95;
            input.onDir(heldDir);
        }
    };
    input.destroy = () => {
        removeEventListener('keydown', keydown, true);
        removeEventListener('keyup', keyup, true);
        removeEventListener('blur', blur);
        removeEventListener('pointerdown', pointer, true);
        removeEventListener('pointermove', pointer, true);
    };
    return input;
}

const visible = (el) => el.getClientRects().length > 0 && !el.disabled;

// Move the focus inside `el`. Buttons with .adjust take left and right for themselves.
export function moveFocus(el, dir) {
    const items = [...el.querySelectorAll('[data-nav]')].filter(visible);
    if (!items.length) return null;
    const at = items.indexOf(document.activeElement);
    const cur = items[at];
    if ((dir === 'left' || dir === 'right') && cur?.adjust) {
        cur.adjust(dir === 'right' ? 1 : -1);
        return cur;
    }
    let to;
    if (dir === 'next' || dir === 'prev') to = (at + (dir === 'next' ? 1 : -1) + items.length) % items.length;
    else if (at < 0) to = 0;
    else {
        to = nextFocus(items.map((i) => {
            const r = i.getBoundingClientRect();
            return { x: r.x, y: r.y, w: r.width, h: r.height };
        }), at, dir);
    }
    items[to].focus({ preventScroll: false });
    return to === at ? null : items[to];
}

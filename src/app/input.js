import { DIRECTIONS } from '../constants';
import { PadReader, readPads, connectedPads, rumble } from '../gamepad';

// Keyboard, gamepads and touch, all turned into the same few actions. What a
// key means depends on how many people share it, so it's looked up by layout.

const { UP, DOWN, LEFT, RIGHT } = DIRECTIONS;
const steer = (dir) => ({ type: 'steer', dir });
const act = (type) => ({ type });

const WASD = { KeyW: steer(UP), KeyS: steer(DOWN), KeyA: steer(LEFT), KeyD: steer(RIGHT) };
const ARROWS = { ArrowUp: steer(UP), ArrowDown: steer(DOWN), ArrowLeft: steer(LEFT), ArrowRight: steer(RIGHT) };
const LEFT_HAND = { Space: act('bomb'), KeyE: act('rocket'), KeyR: act('nitro'), KeyF: act('stop'), KeyQ: act('push'), KeyH: act('horn'), KeyG: act('garage') };

export const LAYOUTS = {
    solo: [{ ...WASD, ...ARROWS, ...LEFT_HAND, ShiftLeft: act('nitro'), ShiftRight: act('nitro') }],
    duo: [
        { ...WASD, ...LEFT_HAND, ShiftLeft: act('nitro') },
        {
            // Nothing on Ctrl: held together with the other driver's W it closes the tab
            ...ARROWS, Enter: act('bomb'), Numpad0: act('bomb'), NumpadEnter: act('bomb'), Slash: act('rocket'), Numpad4: act('rocket'), ShiftRight: act('nitro'), NumpadDecimal: act('nitro'),
            Period: act('stop'), Numpad1: act('stop'), Comma: act('push'), Numpad2: act('push'), Minus: act('horn'), Numpad3: act('horn'), Backspace: act('garage'), NumpadAdd: act('garage'),
        },
    ],
};

// What's printed on the keys. Filled in from the real keyboard where the browser
// will say, so an AZERTY player isn't told to press W.
const caps = { KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyE: 'E', KeyR: 'R', KeyF: 'F', KeyQ: 'Q', KeyH: 'H', KeyG: 'G', Slash: '/', Period: '.', Comma: ',', Minus: '-' };
navigator.keyboard?.getLayoutMap?.().then((map) => {
    for (const code of Object.keys(caps)) caps[code] = (map.get(code) ?? caps[code]).toUpperCase();
}).catch(() => {});

// What to press for each thing: a key code from above, or the words as they are
export const KEY_NAMES = {
    keys: [
        { bomb: 'SPACE', rocket: 'KeyE', nitro: 'KeyR', stop: 'KeyF', push: 'KeyQ', horn: 'KeyH', garage: 'KeyG' },
        { bomb: 'ENTER', rocket: 'Slash', nitro: 'R-SHIFT', stop: 'Period', push: 'Comma', horn: 'Minus', garage: 'BKSP' },
    ],
    pad: { bomb: 'B', rocket: 'X', nitro: 'RB', stop: 'A', push: 'LB', horn: 'LT', garage: 'Y' },
};

const PAD = { up: steer(UP), down: steer(DOWN), left: steer(LEFT), right: steer(RIGHT), a: act('stop'), b: act('bomb'), x: act('rocket'), rb: act('nitro'), rt: act('nitro'), lb: act('push'), lt: act('horn'), y: act('garage') };
const MENU_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back' };
const PAD_MENU = { up: 'up', down: 'down', left: 'left', right: 'right', a: 'ok', b: 'back', start: 'ok' };
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];

export class Input {
    // handlers: driving() -> bool, layout() -> 'solo'|'duo', action(player, a),
    // menu(name), pause(), konami(), any()
    constructor(handlers) {
        this.on = handlers;
        this.readers = [];
        this.usingPad = false;
        this.touch = matchMedia?.('(pointer: coarse)').matches ?? false;
        this.recent = [];
        addEventListener('keydown', (e) => this.key(e));
        this.bindSwipe();
    }

    key(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
        this.on.any();
        if (typing) {
            if (e.code === 'Escape') { e.target.blur(); this.on.menu('back'); }
            if (e.code === 'Enter' && e.target instanceof HTMLInputElement) { e.preventDefault(); e.target.blur(); this.on.menu('submit'); }
            return;
        }
        if (!e.repeat) {
            this.recent = [...this.recent, e.code].slice(-KONAMI.length);
            if (this.recent.join() === KONAMI.join()) { this.recent = []; this.on.konami(); return; }
        }
        this.usingPad = false;
        if (this.on.driving()) {
            if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) this.on.pause(); return; }
            LAYOUTS[this.on.layout()].forEach((map, player) => {
                const a = map[e.code];
                if (!a) return;
                e.preventDefault();
                if (!e.repeat) this.on.action(player, a);
            });
            return;
        }
        const m = MENU_KEYS[e.code];
        if (!m) return;
        e.preventDefault();
        if (!e.repeat || ['up', 'down', 'left', 'right'].includes(m)) this.on.menu(m);
    }

    // Once a frame. With two drivers and two pads each gets their own; a lone
    // pad drives player two, since player one has the keyboard.
    poll() {
        const pads = connectedPads();
        const duo = this.on.layout() === 'duo';
        const groups = duo && pads.length > 1 ? [[pads[0]], [pads[1]]] : duo && pads.length === 1 ? [[], pads] : [pads];
        groups.forEach((group, player) => {
            this.readers[player] ??= new PadReader();
            const events = this.readers[player].poll(readPads(group));
            for (const name of events) {
                this.usingPad = true;
                this.on.any();
                if (this.on.driving()) {
                    if (name === 'start') this.on.pause();
                    else if (PAD[name]) this.on.action(player, PAD[name]);
                } else if (PAD_MENU[name]) this.on.menu(PAD_MENU[name]);
            }
        });
    }

    rumble(player, strength, ms) {
        if (!this.usingPad) return;
        const pads = connectedPads();
        rumble(pads.length > 1 ? pads[player] : pads[0], strength, ms);
    }

    // Swipes steer, each as soon as it's clearly a swipe, so one long drag can
    // trace several corners
    bindSwipe() {
        const from = new Map();
        const NEED = 26;
        addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch') this.touch = true;
            this.on.any();
            if (e.pointerType !== 'mouse' && !e.target.closest?.('button, input, textarea')) from.set(e.pointerId, { x: e.clientX, y: e.clientY });
        });
        addEventListener('pointermove', (e) => {
            const s = from.get(e.pointerId);
            if (!s || !this.on.driving()) return;
            const dx = e.clientX - s.x, dy = e.clientY - s.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < NEED) return;
            const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? RIGHT : LEFT) : (dy > 0 ? DOWN : UP);
            from.set(e.pointerId, { x: e.clientX, y: e.clientY, dir });
            if (dir !== s.dir) this.on.action(0, steer(dir));
        });
        for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => from.delete(e.pointerId));
    }

    keyName(player, action) {
        if (this.usingPad) return KEY_NAMES.pad[action];
        if (action === 'drive') return ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((c) => caps[c]).join('');
        const key = KEY_NAMES.keys[player]?.[action] ?? '';
        return caps[key] ?? key;
    }
}

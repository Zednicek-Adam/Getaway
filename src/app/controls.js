// Keyboard, pad and touch, turned into the few things the game understands:
//   dir      0..3 pressed just now, in order (for the car)       held  the direction that is down, or -1
//   mx, my   where to walk, -1..1                                fast  SPACE is down
//   act      E went down just now       acting  E is down        gun   Q went down just now
//   codes    the keys that went down just now, for the classic run, which has its own
import { PadReader, readPads, connectedPads, rumble } from '../gamepad.js';

const DIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
const PAD_DIR = { up: 0, right: 1, down: 2, left: 3 };
const VX = [0, 1, 0, -1], VY = [-1, 0, 1, 0];
const PAD_CODE = { a: 'KeyF', lb: 'KeyQ', b: 'Space', lt: 'Space', x: 'KeyE', rt: 'KeyE', rb: 'KeyR', y: 'KeyG' };
const BLOCK = new Set([...Object.keys(DIR), 'Space', 'Tab']);

export function createControls({ ui, onPause, onMap }) {
    const held = [];            // key codes that are down, latest last
    const reader = new PadReader();
    let on = false, presses = [], codes = [], act = false, gun = false;
    const wild = () => ui.modeNow === 'classic';

    addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (on && BLOCK.has(e.code)) e.preventDefault();
        if (e.repeat) return;
        if (!held.includes(e.code)) held.push(e.code);
        if (!on) return;
        codes.push(e.code);
        if (e.code in DIR) presses.push(DIR[e.code]);
        if (e.code === 'KeyE' || e.code === 'Enter') act = true;
        if (e.code === 'KeyQ' || e.code === 'KeyF') gun = true;
        if (e.code === 'KeyM' || e.code === 'Tab') onMap();
        if (e.code === 'Escape' || e.code === 'KeyP') onPause();
    });
    const drop = (code) => { const i = held.indexOf(code); if (i >= 0) held.splice(i, 1); };
    addEventListener('keyup', (e) => drop(e.code));
    addEventListener('blur', () => { held.length = 0; if (on) onPause(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { held.length = 0; if (on) onPause(true); } });

    let padDir = -1;
    return {
        // Off while a menu or a line of dialogue has the keys
        set active(v) {
            if (on === v) return;
            on = v;
            presses = []; codes = []; act = gun = false;
            if (v) ui.touch.take?.();
        },
        get active() { return on; },
        rumble(strength, ms) { if (ui.device === 'pad') rumble(connectedPads()[0], strength, ms); },
        // Once per drawn frame
        read() {
            const out = { press: presses, held: -1, mx: 0, my: 0, fast: false, act, acting: false, gun, codes };
            presses = []; codes = []; act = gun = false;
            const pad = readPads(connectedPads());
            const events = reader.poll(pad);
            if (!on) { out.press = []; out.codes = []; out.act = out.gun = false; return out; }
            for (const code of held) if (code in DIR) { const d = DIR[code]; out.held = d; out.mx += VX[d]; out.my += VY[d]; }
            out.mx = Math.max(-1, Math.min(1, out.mx)); out.my = Math.max(-1, Math.min(1, out.my));
            out.fast = held.includes('Space') || held.includes('ShiftLeft') || held.includes('ShiftRight');
            out.acting = held.includes('KeyE') || held.includes('Enter');

            for (const e of events) {
                if (e in PAD_DIR) out.press.push(PAD_DIR[e]);
                if (e === 'x') out.act = true;
                if (e === 'b') out.gun = true;
                if (wild() && PAD_CODE[e]) out.codes.push(PAD_CODE[e]);
                if (e === (wild() ? 'select' : 'y')) onMap();
                if (e === 'start') onPause();
            }
            padDir = reader.stickHeld ? PAD_DIR[reader.stickHeld] : ['up', 'right', 'down', 'left'].findIndex((d) => pad.pressed.has(d));
            if (padDir >= 0) out.held = padDir;
            const push = Math.hypot(pad.stick.x, pad.stick.y);
            if (push > 0.25) { out.mx = pad.stick.x / Math.max(1, push); out.my = pad.stick.y / Math.max(1, push); } else if (padDir >= 0) { out.mx = VX[padDir]; out.my = VY[padDir]; }
            out.fast ||= pad.pressed.has('a') || pad.pressed.has('rt');
            out.acting ||= pad.pressed.has('x');

            const t = ui.touch.take?.();
            if (t) {
                out.press.push(...t.press); out.codes.push(...(t.codes ?? []));
                if (t.held >= 0) out.held = t.held;
                if (t.mx || t.my) { out.mx = t.mx; out.my = t.my; }
                out.fast ||= t.fast; out.act ||= t.act; out.acting ||= t.acting; out.gun ||= t.gun;
            }
            const l = Math.hypot(out.mx, out.my);
            if (l > 1) { out.mx /= l; out.my /= l; }
            return out;
        },
    };
}

// Thumbs. In the car you swipe where you want to turn, as often as you like without lifting; on foot the same place is a stick.
// On the right: one big button (nitro, run), what Q does above it, and E when there is something to do.
import { t } from '../i18n.js';
import { h, icon } from './dom.js';
import { stick } from './logic.js';

export const SWIPE = 13;     // interface pixels a thumb has to move to mean a turn
// Up, right, down, left as 0..3; -1 while it is not clear yet
export function swipeDir(dx, dy, far) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return -1;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
}

export function createTouch(root, { unit, onPause, onMap, miniBox }) {
    const out = { mx: 0, my: 0, held: -1, press: [], fast: false, act: false, acting: false, gun: false, now: {} };
    const knob = h('i.t-knob');
    const base = h('div.t-stick', { 'aria-hidden': 'true' }, knob);
    const zone = h('div.t-zone', { 'aria-hidden': 'true' });
    const button = (cls, name, inner) => h(`button.t-btn.${cls}`, { type: 'button', 'aria-label': t(name), tabindex: '-1' }, inner, icon('finger', 'finger'));
    const word = h('b');
    const fast = button('t-fast', 'Faster', [h('span.t-ring'), word]);
    const act = button('t-act', 'Do it', [h('span.t-hold'), icon('hand')]);
    const arm = button('t-arm', 'Weapon', [icon('bomb', 't-bomb'), icon('gun', 't-gun')]);
    const pause = button('t-pause', 'Pause', [icon('pause')]);
    const el = h('div.touch', null, zone, base, act, arm, fast, pause);
    root.append(el);
    const onFoot = () => root.classList.contains('on-foot');

    let thumb = null;
    const drop = () => {
        thumb = null;
        out.mx = out.my = 0;
        out.held = -1;
        base.classList.remove('held');
        base.style.removeProperty('left');
        base.style.removeProperty('top');
        knob.style.removeProperty('transform');
    };
    const put = () => { base.style.left = `${thumb.x - zone.offsetLeft}px`; base.style.top = `${thumb.y}px`; };
    zone.addEventListener('pointerdown', (e) => {
        if (thumb) return;
        e.preventDefault();
        thumb = { id: e.pointerId, x: e.clientX, y: e.clientY };
        zone.setPointerCapture?.(e.pointerId);
        base.classList.add('held');
        put();
    });
    zone.addEventListener('pointermove', (e) => {
        if (thumb?.id !== e.pointerId) return;
        let dx = e.clientX - thumb.x, dy = e.clientY - thumb.y;
        const u = unit(), r = u * 34;
        if (!onFoot()) {
            const d = swipeDir(dx, dy, u * SWIPE);
            if (d >= 0) {
                if (d !== out.held) out.press.push(d);
                out.held = d;
                // From here on a turn the other way is just as short
                thumb.x = e.clientX; thumb.y = e.clientY;
                knob.style.transform = `translate(${[0, 20, 0, -20][d] * u}px, ${[-20, 0, 20, 0][d] * u}px)`;
            }
            return;
        }
        const d = Math.hypot(dx, dy);
        if (d > r) {
            // The base follows a thumb that wanders off, so turning back is always short
            thumb.x += dx * (1 - r / d); thumb.y += dy * (1 - r / d);
            dx *= r / d; dy *= r / d;
            put();
        }
        const s = stick(dx, dy, r);
        out.mx = s.mx; out.my = s.my;
        knob.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px)`;
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, (e) => { if (thumb?.id === e.pointerId) drop(); });

    const press = (btn, down, up) => {
        let id = null;
        btn.addEventListener('pointerdown', (e) => {
            if (id !== null) return;
            e.preventDefault();
            id = e.pointerId;
            btn.setPointerCapture?.(id);
            btn.classList.add('down');
            down();
        });
        const end = (e) => {
            if (e.pointerId !== id) return;
            id = null;
            btn.classList.remove('down');
            up?.();
        };
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(type, end);
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
    };
    const now = (ids, v) => { for (const k of ids) out.now[k] = v; };
    press(fast, () => { out.fast = true; now(['fast', 'run'], true); }, () => { out.fast = false; now(['fast', 'run'], false); });
    press(act, () => { out.act = out.acting = true; now(['act'], true); }, () => { out.acting = false; now(['act'], false); });
    press(arm, () => { out.gun = true; now(['bomb', 'gun'], true); }, () => now(['bomb', 'gun'], false));
    press(pause, () => onPause?.());
    miniBox.addEventListener('pointerdown', (e) => { if (root.classList.contains('has-map')) { e.preventDefault(); out.now.map = true; onMap?.(); } });
    addEventListener('pointerup', () => { out.now.map = false; });

    // Quick taps stay until somebody takes them, so one between two frames still counts
    out.take = () => {
        const s = { press: out.press, held: onFoot() ? -1 : out.held, mx: out.mx, my: out.my, fast: out.fast, act: out.act, acting: out.acting, gun: out.gun };
        out.press = [];
        out.act = out.gun = false;
        return s;
    };
    out.reset = () => { drop(); out.press = []; out.fast = out.act = out.acting = out.gun = false; out.now = {}; };
    out.relabel = () => { word.textContent = t(onFoot() ? 'Run' : 'Nitro'); };
    out.relabel();
    return out;
}

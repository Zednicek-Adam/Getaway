// Thumbs. In the car you swipe where you want to turn, as often as you like without lifting; on foot the same place is a stick.
// On the right: one big button, what you carry above it, and one that appears when there is something to do.
import { t } from '../i18n.js';
import { h, icon, toggle } from './dom.js';
import { stick } from './logic.js';

export const SWIPE = 17;     // css pixels a thumb has to move to mean a turn
const REACH = 46;            // and how far the stick goes
// Up, right, down, left as 0..3; -1 while it is not clear yet
export function swipeDir(dx, dy, far) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return -1;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
}

export function createTouch(root, { onPause, onMap, miniBox }) {
    const out = { mx: 0, my: 0, held: -1, press: [], codes: [], fast: false, act: false, acting: false, gun: false, now: {} };
    const knob = h('i.t-knob'), base = h('div.t-stick', { 'aria-hidden': 'true' }, knob), zone = h('div.t-zone', { 'aria-hidden': 'true' });
    const button = (cls, inner) => h(`button.t-btn.${cls}`, { type: 'button', tabindex: '-1' }, inner);
    const fast = button('t-fast', [h('span.t-ring'), h('span.t-face')]), act = button('t-act', [h('span.t-hold'), h('span.t-face')]), arm = button('t-arm', [h('span.t-face'), h('b')]), more = button('t-more', [h('span.t-face'), h('b')]), pause = button('t-pause', [icon('pause')]);
    pause.setAttribute('aria-label', t('Pause'));
    const el = h('div.touch', null, zone, base, more, act, arm, fast, pause);
    root.append(el);
    const mode = () => root.dataset.mode;
    const face = (b, name, label) => { if (b.__f === name + label) return; b.__f = name + label; b.querySelector('.t-face').replaceChildren(icon(name)); b.setAttribute('aria-label', t(label)); };

    let thumb = null;
    const drop = () => {
        thumb = null;
        out.mx = out.my = 0;
        out.held = -1;
        base.classList.remove('held');
        knob.style.removeProperty('transform');
    };
    const put = () => { base.style.left = `${thumb.x}px`; base.style.top = `${thumb.y}px`; };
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
        if (mode() !== 'foot') {
            const d = swipeDir(dx, dy, SWIPE);
            if (d < 0) return;
            if (d !== out.held) out.press.push(d);
            out.held = d;
            // From here on a turn the other way is just as short
            thumb.x = e.clientX; thumb.y = e.clientY;
            knob.style.transform = `translate(${[0, 26, 0, -26][d]}px, ${[-26, 0, 26, 0][d]}px)`;
            return;
        }
        const d = Math.hypot(dx, dy);
        if (d > REACH) {
            // The base follows a thumb that wanders off, so turning back is always short
            thumb.x += dx * (1 - REACH / d); thumb.y += dy * (1 - REACH / d);
            dx *= REACH / d; dy *= REACH / d;
            put();
        }
        const s = stick(dx, dy, REACH);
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
    const code = (c) => { if (mode() === 'classic') out.codes.push(c); };
    press(fast, () => { out.fast = true; now(['fast', 'run'], true); code('KeyR'); }, () => { out.fast = false; now(['fast', 'run'], false); });
    press(act, () => { out.act = out.acting = true; now(['act'], true); code(act.__code ?? 'KeyF'); }, () => { out.acting = false; now(['act'], false); });
    press(arm, () => { out.gun = true; now(['bomb', 'gun'], true); code('Space'); }, () => now(['bomb', 'gun'], false));
    press(more, () => code('KeyE'));
    press(pause, () => onPause?.());
    miniBox.addEventListener('pointerdown', (e) => { if (root.classList.contains('has-map')) { e.preventDefault(); out.now.map = true; onMap?.(); } });
    addEventListener('pointerup', () => { out.now.map = false; });

    // The buttons say what the keys in the corner would: the same list, on the buttons
    const count = (b, n) => { const e = b.querySelector('b'); e.textContent = n === null || n === undefined ? '' : `${n}`; toggle(b, 'none', n === 0); };
    root.__kit = (list) => {
        const wild = mode() === 'classic', a = wild ? list.find((k) => k.act === 'c_bomb') : list[0], r = wild && list.find((k) => k.act === 'c_rocket');
        toggle(arm, 'gone', !a); toggle(more, 'gone', !r);
        if (a) { face(arm, a.icon, a.name); count(arm, a.n); }
        if (r) { face(more, r.icon, r.name); count(more, r.n); }
    };
    // Quick taps stay until somebody takes them, so one between two frames still counts
    out.take = () => {
        const s = { press: out.press, codes: out.codes, held: mode() === 'foot' ? -1 : out.held, mx: out.mx, my: out.my, fast: out.fast, act: out.act, acting: out.acting, gun: out.gun };
        out.press = []; out.codes = [];
        out.act = out.gun = false;
        return s;
    };
    out.reset = () => { drop(); out.press = []; out.codes = []; out.fast = out.act = out.acting = out.gun = false; out.now = {}; };
    // What the act button would do in the classic run right now: {icon, code, label} or null
    out.offer = (o) => { act.__code = o?.code; toggle(root, 'has-offer', !!o); if (o) face(act, o.icon, o.label); };
    out.relabel = () => { const foot = mode() === 'foot'; face(fast, foot ? 'push' : 'flame', foot ? 'Run' : 'Nitro'); face(act, 'hand', 'Do it'); act.__code = undefined; toggle(root, 'has-offer', false); };
    out.relabel();
    return out;
}

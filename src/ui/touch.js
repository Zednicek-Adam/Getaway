// Thumbs. Left half: a stick that appears where you land. Right: one big button,
// and two small ones once you own what they do. Every finger is followed on its own.
import { t } from '../i18n.js';
import { h, icon } from './dom.js';
import { stick } from './logic.js';

export function createTouch(root, { unit, onPause, onMap, miniBox }) {
    const out = { mx: 0, my: 0, boost: false, lights: false, pulse: false, now: {} };
    const knob = h('i.t-knob');
    const base = h('div.t-stick', { 'aria-hidden': 'true' }, knob, icon('finger'));
    const zone = h('div.t-zone', { 'aria-hidden': 'true' });
    const button = (cls, name, inner) => h(`button.t-btn.${cls}`, { type: 'button', 'aria-label': t(name), tabindex: '-1' }, inner, icon('finger'));
    const boost = button('t-boost', 'Boost', [h('span.t-ring'), h('b', null, t('Boost'))]);
    const lights = button('t-lights', 'Lights', [h('span.lamp', null, icon('lights_on', 'lamp-on'), icon('lights_off', 'lamp-off'))]);
    const pulse = button('t-pulse', 'Pulse', [icon('pulse')]);
    const pause = button('t-pause', 'Pause', [icon('pause')]);
    const el = h('div.touch', null, zone, base, lights, pulse, boost, pause);
    root.append(el);

    let thumb = null;
    const radius = () => unit() * 34;
    const drop = () => {
        thumb = null;
        out.mx = out.my = 0;
        base.classList.remove('held');
        base.style.removeProperty('left');
        base.style.removeProperty('top');
        knob.style.removeProperty('transform');
    };
    zone.addEventListener('pointerdown', (e) => {
        if (thumb) return;
        e.preventDefault();
        thumb = { id: e.pointerId, x: e.clientX, y: e.clientY };
        zone.setPointerCapture?.(e.pointerId);
        base.classList.add('held');
        base.style.left = `${e.clientX}px`;
        base.style.top = `${e.clientY}px`;
    });
    zone.addEventListener('pointermove', (e) => {
        if (thumb?.id !== e.pointerId) return;
        let dx = e.clientX - thumb.x;
        let dy = e.clientY - thumb.y;
        const r = radius();
        const d = Math.hypot(dx, dy);
        if (d > r) {
            // The base follows a thumb that wanders off, so turning back is always short
            thumb.x += dx * (1 - r / d);
            thumb.y += dy * (1 - r / d);
            dx *= r / d;
            dy *= r / d;
            base.style.left = `${thumb.x}px`;
            base.style.top = `${thumb.y}px`;
        }
        const s = stick(dx, dy, r);
        out.mx = s.mx;
        out.my = s.my;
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
    const edge = (name) => [() => { out[name] = true; out.now[name] = true; }, () => { out.now[name] = false; }];
    press(boost, () => { out.boost = out.now.boost = true; }, () => { out.boost = out.now.boost = false; });
    press(lights, ...edge('lights'));
    press(pulse, ...edge('pulse'));
    press(pause, () => onPause?.());
    miniBox.addEventListener('pointerdown', (e) => { if (root.classList.contains('has-map')) { e.preventDefault(); out.now.map = true; onMap?.(); } });
    addEventListener('pointerup', () => { out.now.map = false; });

    // lights and pulse stay true until somebody takes them, so a quick tap between two ticks still counts
    out.take = () => {
        const s = { mx: out.mx, my: out.my, boost: out.boost, lights: out.lights, pulse: out.pulse };
        out.lights = out.pulse = false;
        return s;
    };
    out.reset = () => { drop(); out.boost = out.lights = out.pulse = false; out.now = {}; };
    out.relabel = () => { boost.querySelector('b').textContent = t('Boost'); };
    return out;
}

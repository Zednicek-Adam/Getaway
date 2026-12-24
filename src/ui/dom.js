// Small helpers for building the page.
import { t } from '../i18n.js';
import { LESSONS } from './logic.js';

export const ART = `${import.meta.env?.BASE_URL ?? '/'}art/`;

// h('div.card', {onclick}, child, 'text', [more])
export function h(spec, props, ...kids) {
    const [tag, ...classes] = spec.split('.');
    const el = document.createElement(tag || 'div');
    if (classes.length) el.className = classes.join(' ');
    for (const [k, v] of Object.entries(props || {})) {
        if (v === undefined || v === null || v === false) continue;
        if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
        else if (k === 'class') el.className += ` ${v}`;
        else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(3)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
    return el;
}

// Order of tools/art/ui.py ICONS
const ICONS = ['pin', 'lock', 'lights_on', 'lights_off', 'hurt', 'pause', 'map', 'bolt', 'pulse', 'finger', 'stick', 'pad_a', 'pad_b', 'pad_x', 'pad_y', 'start', 'here', 'dot', 'check', 'eye', 'star', 'star_off', 'heart', 'heart_off', 'bomb', 'gun', 'bag', 'cash', 'wheel', 'hand'];

export const icon = (name, cls = '') => h(`i.icon${cls ? `.${cls}` : ''}`, { 'aria-hidden': 'true', style: { '--n': ICONS.indexOf(name) } });

export const keycap = (label, cls = '') => h(`kbd.key${cls ? `.${cls}` : ''}`, null, h('span', null, label));

const KEY_LABEL = { fast: 'SPACE', run: 'SPACE', act: 'E', bomb: 'Q', gun: 'Q', map: 'M', pause: 'ESC', ok: 'SPACE', back: 'ESC' };
const PAD_ICON = { drive: 'stick', walk: 'stick', fast: 'pad_a', run: 'pad_a', act: 'pad_x', bomb: 'pad_b', gun: 'pad_b', map: 'pad_y', pause: 'start', ok: 'pad_a', back: 'pad_b' };

// W A S D the way they sit on the keyboard. `dirs` are the ones to press;
// without any, all four are lit.
export function wasd(dirs) {
    const on = (d) => (!dirs || !dirs.length || dirs.includes(d) ? 'on' : 'dim');
    return h('span.wasd', { role: 'img', 'aria-label': 'W A S D' }, keycap('W', on('up')), h('br'), keycap('A', on('left')), keycap('S', on('down')), keycap('D', on('right')));
}

// The control for an action, as the device in hand calls it. All three are in
// the page; [data-device] on the root shows one, so switching costs nothing.
export function control(action, { dirs, touch = 'finger' } = {}) {
    return h('span.control', null,
        h('span.for-keys', null, action === 'drive' || action === 'walk' ? wasd(dirs) : keycap(t(KEY_LABEL[action] ?? action))),
        h('span.for-pad', null, icon(PAD_ICON[action] ?? 'pad_a')),
        touch && h('span.for-touch', null, touch === 'arrow' ? h('i.arrow.arrow-l') : icon(touch)));
}

export const lessonText = (id) => t(LESSONS[id]?.text ?? id);

// Set a text only when it changes; the browser redoes layout otherwise
export function setText(el, text) {
    if (el.__t !== text) {
        el.__t = text;
        el.textContent = text;
    }
}
export function toggle(el, cls, on) {
    if (el.classList.contains(cls) !== !!on) el.classList.toggle(cls, !!on);
}
// Restart a CSS animation class
export function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
}

const pictures = new Map();
// Resolves to the image, or null when the file is missing
export function picture(src) {
    if (!pictures.has(src)) {
        pictures.set(src, new Promise((done) => {
            const im = new Image();
            im.onload = () => done(im);
            im.onerror = () => done(null);
            im.src = src;
        }));
    }
    return pictures.get(src);
}

// Small helpers for building the page.
import { t } from '../i18n.js';
import { LESSONS } from './logic.js';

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

// Every sign in the game, drawn on a 24 x 24 grid. They take the colour of the text round them
const RING = 'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 2a9 9 0 1 1 0 18 9 9 0 0 1 0-18z';
const ICONS = {
    pin: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
    lock: 'M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2 0h6V7a3 3 0 0 0-6 0z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 5.2v11.6l6 2V7.2z',
    bolt: 'M13.5 2L5 14h6l-1.5 8L19 10h-6.5z',
    tap: 'M10 2.5a1.7 1.7 0 0 1 3.4 0V10l5.6 1.5V16l-2 6h-7L5.5 14.5 7 13l3 2z',
    stick: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 1l3 4H9zM12 23l-3-4h6zM1 12l4-3v6zM23 12l-4 3V9z',
    pad_a: `${RING}M11 7h2l3.2 10H14l-.7-2.3h-2.7L9.9 17H7.8zM12 9.8l-.9 3.1h1.8z`,
    pad_b: `${RING}M8.5 7H12.6a2.6 2.6 0 0 1 1.7 4.7A2.8 2.8 0 0 1 13 17H8.5zm2 1.8V11h1.9a1.1 1.1 0 0 0 0-2.2zm0 4v2.4h2.2a1.2 1.2 0 0 0 0-2.4z`,
    pad_x: `${RING}M8 7h2.3l1.8 3.3L13.9 7h2.2l-2.9 5 3 5h-2.3L12 13.7 10.1 17H7.9l3-5z`,
    pad_y: `${RING}M8 7h2.3l1.8 3.7L13.9 7h2.2L13 12.9V17h-2v-4.1z`,
    pad_lb: 'M3 6h15l3 4v8H3zm2 2v8h14v-5l-2-3zM7 9h1.7v4.5h2.6V15H7zM12.5 9h2.8a1.6 1.6 0 0 1 .9 2.9 1.7 1.7 0 0 1-.8 3.1h-2.9z',
    pad_rb: 'M21 6H6l-3 4v8h18zm-2 2v8H5v-5l2-3zM7.5 9h2.7a1.9 1.9 0 0 1 .9 3.5L12.2 15h-1.9l-.9-2.2V15H7.5zM13 9h2.8a1.6 1.6 0 0 1 .9 2.9 1.7 1.7 0 0 1-.8 3.1H13z',
    start: 'M4 6h16v2.5H4zM4 11h16v2.5H4zM4 16h16v2.5H4z',
    here: 'M12 2l8 20-8-5-8 5z',
    dot: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    check: 'M9 16.2L4.8 12l-1.9 1.9L9 20 21 8l-1.9-1.9z',
    star: 'M12 2l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.7l-6.4 3.6 1.6-7.1L1.8 9.4 9 8.6z',
    nails: 'M12 2l1.6 8L21 16.5l-9-3.2-9 3.2L10.4 10zM5 19h14v2H5z',
    gun: 'M2 7h19.5v4.2H14l-1 3H9.8L8.5 20H4l2-8.8H2z',
    mask: 'M12 2c-5 0-8 3.6-8 9 0 6 3.4 11 8 11s8-5 8-11c0-5.4-3-9-8-9zM7 10h10v3.4H7z',
    bag: 'M8.5 2h7l-1.7 4C18 8 20 12.5 20 16c0 4-3 6-8 6s-8-2-8-6c0-3.5 2-8 6.2-10z',
    cash: 'M2 6h20v12H2zm2 2v8h16V8zm8 1.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6z',
    wheel: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.5a7.5 7.5 0 0 1 7 5H5a7.5 7.5 0 0 1 7-5zM4.6 12h4.9a2.5 2.5 0 0 0 1.2 2.2V19a7.5 7.5 0 0 1-6.1-7zm8.7 7v-4.8a2.5 2.5 0 0 0 1.2-2.2h4.9a7.5 7.5 0 0 1-6.1 7z',
    hand: 'M12 3l8 8h-5v6H9v-6H4zM4 19h16v2.5H4z',
    spray: 'M8 8h8v14H8zM10 3h4v4h-4zM3 3.5h4V5H3zM3 6.5h4V8H3zM5 .5h3V2H5z',
    person: 'M12 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM4 22c0-5 3.5-8.5 8-8.5s8 3.5 8 8.5z',
    car: 'M5 11l2-6h10l2 6 2 2v6h-3v2h-3v-2H9v2H6v-2H3v-6zm2.5-1h9L15.3 7H8.7zM6 14v2h3v-2zm9 0v2h3v-2z',
    flame: 'M13 2c1 4 6 6.5 6 12a7 7 0 0 1-14 0c0-3 1.5-5 3-6.5.3 2 1 3 2 3.5 0-3.5.5-6.5 3-9z',
    fuel: 'M4 3h10v18H4zm2 2v5h6V5zM15 8l2 1.5V18a2 2 0 0 0 4 0V8l-3.5-3.5-1.2 1.2L18.5 8v10h1V9l.5 9a.5.5 0 0 1-1 0V9L15 6.2z',
    shield: 'M12 2l8 3v6c0 5.5-3.5 9-8 11-4.5-2-8-5.5-8-11V5z',
    bomb: 'M4.5 10h4.3v12H4.5zM9.9 10h4.3v12H9.9zM15.3 10h4.3v12h-4.3zM11 9V6c0-2.4 2-3.8 4.5-3.8V4c-1.6 0-2.6.7-2.6 2v3z',
    rocket: 'M12 1c4 3 5 7 5 11l3 4v4l-5-2H9l-5 2v-4l3-4c0-4 1-8 5-11zm0 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM10 20h4l-2 3z',
    eye: 'M12 5c5 0 9 4 11 7-2 3-6 7-11 7S3 15 1 12c2-3 6-7 11-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
    drill: 'M2 7h11v3h2V9h3l5 1.5L18 12h-3v-1h-2v3H9l-1 7H3.5L5 14H2z',
    push: 'M3 5l8 7-8 7zM12 5l8 7-8 7z',
    stop: 'M8 2h8l6 6v8l-6 6H8l-6-6V8zM7 10.5v3h10v-3z',
    house: 'M12 3l10 9h-3v9h-5v-6h-4v6H5v-9H2z',
    up: 'M12 3l8 9h-5v9H9v-9H4z',
};
const SRC = Object.fromEntries(Object.entries(ICONS).map(([k, d]) => [k, `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill-rule='evenodd' d='${d}'/></svg>`)}")`]));
export const icon = (name, cls = '') => h(`i.icon${cls ? `.${cls}` : ''}`, { 'aria-hidden': 'true', style: { '--i': SRC[name] ?? SRC.dot } });

export const keycap = (label, cls = '') => h(`kbd.key${cls ? `.${cls}` : ''}`, null, h('span', null, label));

const KEY_LABEL = { fast: 'Space', run: 'Space', act: 'E', bomb: 'Q', gun: 'Q', item: 'Q', map: 'M', pause: 'Esc', ok: 'Space', back: 'Esc', c_bomb: 'Space', c_rocket: 'E', c_nitro: 'R', c_stop: 'F', c_push: 'Q', c_garage: 'G' };
const PAD_ICON = { drive: 'stick', walk: 'stick', fast: 'pad_a', run: 'pad_a', act: 'pad_x', bomb: 'pad_b', gun: 'pad_b', item: 'pad_b', map: 'pad_y', pause: 'start', ok: 'pad_a', back: 'pad_b', c_bomb: 'pad_b', c_rocket: 'pad_x', c_nitro: 'pad_rb', c_stop: 'pad_a', c_push: 'pad_lb', c_garage: 'pad_y' };

// W A S D the way they sit on the keyboard. `dirs` are the ones to press;
// without any, all four are lit.
export function wasd(dirs) {
    const on = (d) => (!dirs || !dirs.length || dirs.includes(d) ? 'on' : 'dim');
    return h('span.wasd', { role: 'img', 'aria-label': 'W A S D' }, keycap('W', on('up')), h('br'), keycap('A', on('left')), keycap('S', on('down')), keycap('D', on('right')));
}

// The control for an action, as the device in hand calls it. All three are in
// the page; [data-device] on the root shows one, so switching costs nothing.
export function control(action, { dirs, touch = 'tap' } = {}) {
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

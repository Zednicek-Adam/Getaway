// A lock cut open, so you can see what the pick is doing: a row of pins, each in two halves with a gap between them,
// and one line across that every gap has to stand on. Drawn in art pixels, flat colours, no words.
import { h, icon, keycap, toggle, replay } from './dom.js';
import { t } from '../i18n.js';
import { onLine } from '../core/foot/lock.js';

const INK = ['#0d0f1e', '#171a30', '#232845', '#343b5e', '#4a5379', '#667195', '#8893b3', '#b0b9d0', '#d9dfeb', '#f7f8fb'];
const GOLD = ['#5b3220', '#8d5020', '#c27d27', '#e9a936', '#ffcd5c', '#ffe79c'];
const GREEN = ['#1d5b3c', '#3fae5c', '#8ff08a'], RED = '#e8463c';
const TRAVEL = 24, TOP = 6, LINE = TOP + 21, FLOOR = LINE + 27, STEP = 16, LEFT = 15, WIDE = 11;
export const lockSize = (pins) => ({ w: LEFT + pins * STEP + 7, h: FLOOR + 7 });

export function drawLock(c, lock, time) {
    const n = lock.pins.length, { w, h: hh } = lockSize(n), slip = lock.slip > 0, on = !slip && onLine(lock);
    const box = (color, x, y, a, b) => { c.fillStyle = color; c.fillRect(x, y, a, b); };
    c.clearRect(0, 0, w, hh);
    // the brass
    const x0 = LEFT - 8;
    box(INK[0], x0 + 1, 0, w - x0 - 2, hh); box(INK[0], x0, 1, w - x0, hh - 2);
    box(slip ? RED : GOLD[2], x0 + 1, 1, w - x0 - 2, hh - 2);
    if (!slip) { box(GOLD[4], x0 + 1, 1, w - x0 - 2, 1); box(GOLD[1], x0 + 1, hh - 2, w - x0 - 2, 1); }
    box(INK[0], x0 + 3, TOP - 3, w - x0 - 6, hh - 2 * (TOP - 3));
    box(INK[1], x0 + 4, TOP - 2, w - x0 - 8, hh - 2 * (TOP - 2));
    // the line
    for (let x = x0 + 4; x < w - 4; x++) if ((x & 3) < 3) box(on ? GREEN[2] : INK[8], x, LINE, 1, 1);
    const half = Math.max(1.5, lock.size * TRAVEL / 2);
    lock.pins.forEach((pin, i) => {
        const x = LEFT + i * STEP, mine = i === lock.k, lit = pin.set || mine && on;
        const cut = Math.round(LINE + (pin.at - pin.lift) * TRAVEL), foot = Math.round(FLOOR - pin.lift * TRAVEL);
        const shade = mine || pin.set ? 0 : 1;
        box(INK[0], x - 1, TOP - 2, WIDE + 2, FLOOR - TOP + 4);
        box(INK[2], x, TOP - 2, WIDE, FLOOR - TOP + 4);
        // the spring, squeezed as the pin comes up
        const cap = cut - 11, turns = 4;
        for (let k = 0; k < turns; k++) { const y = Math.round(TOP - 2 + (k + 0.5) * (cap - TOP + 2) / turns); box(INK[5 - shade], x + 2, y, WIDE - 4, 1); }
        // the upper half, the gap, the lower half
        box(INK[0], x, cap - 1, WIDE, foot - cap + 2);
        box(INK[7 - shade * 2], x + 1, cap, WIDE - 2, cut - cap); box(INK[9 - shade * 2], x + 1, cap, 3, cut - cap);
        box(GOLD[3 - shade], x + 1, cut, WIDE - 2, foot - cut); box(GOLD[5 - shade], x + 1, cut, 3, foot - cut);
        const a = Math.round(cut - half), b = Math.round(cut + half);
        box(INK[0], x, a - 1, WIDE, b - a + 2);
        box(lit ? GREEN[2] : mine ? INK[9] : INK[4], x, a, WIDE, b - a);
        if (pin.set) { box(GREEN[1], x + 1, TOP - 2, WIDE - 2, 2); }
    });
    // the pick, under the pin it is working on
    if (lock.k < n) {
        const pin = lock.pins[lock.k], x = LEFT + lock.k * STEP + 2, foot = Math.round(FLOOR - pin.lift * TRAVEL) + 1, shake = slip && Math.floor(time * 30) % 2;
        box(INK[0], x - 1, foot - 1, 8, 4);
        box(INK[0], x + 4, foot, 4, hh - 5 - foot + 2);
        box(INK[0], 0, hh - 6 + shake, x + 7, 4);
        box(INK[8], x, foot, 6, 2); box(INK[8], x + 5, foot, 2, hh - 5 - foot + shake); box(INK[8], 6, hh - 5 + shake, x + 1, 2);
        box(RED, 1, hh - 5 + shake, 8, 2);
    }
}

export function createLockPanel() {
    const canvas = h('canvas.lock-face', { 'aria-hidden': 'true' });
    const ask = (key, pad, touch, text) => h('span', null, h('span.control', null, h('span.for-keys', null, keycap(key)), h('span.for-pad', null, icon(pad)), h('span.for-touch', null, icon(touch))), text);
    const lift = h('b'), set = h('b');
    const el = h('div.lock', { role: 'status' }, canvas, h('div.lock-keys', null, ask('W', 'stick', 'stick', lift), ask('E', 'pad_x', 'hand', set)));
    let now = null, k = 0, words = '';
    return {
        el,
        // {lock, x, y: over the player's head, wide: how far to the side is clear of them, time} or null
        set(q) {
            toggle(el, 'on', !!q);
            if (!q) { now = null; return; }
            const { lock } = q;
            if (now !== lock) { now = lock; k = lock.k; const s = lockSize(lock.pins.length); canvas.width = s.w; canvas.height = s.h; canvas.style.setProperty('--w', s.w); canvas.style.setProperty('--h', s.h); replay(el, 'on'); }
            if (lock.k !== k) { k = lock.k; replay(canvas, 'hit'); }
            const say = t('Raise') + t('Set');
            if (say !== words) { words = say; lift.textContent = t('Raise'); set.textContent = t('Set'); }
            toggle(el, 'ready', onLine(lock) && lock.slip <= 0);
            drawLock(canvas.getContext('2d'), lock, q.time);
            const b = el.getBoundingClientRect(), pad = 8;
            // Over your head; next to you where there is no room for that
            let x = q.x - b.width / 2, y = q.y - b.height;
            if (y < pad) { y = pad; x = q.x - b.width - q.wide; if (x < pad) x = q.x + q.wide; }
            x = Math.max(pad, Math.min(innerWidth - pad - b.width, x));
            el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        },
    };
}

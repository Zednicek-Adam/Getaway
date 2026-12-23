// The thinking parts of the interface, without a page, so they can be tested.

// How big things are drawn.
//   u  one interface pixel in css px (borders, icons, spacing)
//   k  one pixel of the text face, Jersey 15 (27 of them make an em)
//   j  one pixel of the display face, Jersey 10 (18.67 make an em)
// Everything is a whole number of device pixels, so nothing is ever blurred.
// `art` is the scale of the game picture, set by the app as --px.
export function scale({ w, h, dpr = 1, art = 0, large = false }) {
    const snap = (v) => Math.max(1, Math.round(v * dpr)) / dpr;
    const small = Math.min(w, h);
    const phone = small < 500;
    const portrait = h > w;
    let u = phone ? snap(4 / 3) : art || Math.max(2, Math.floor(small / 340));
    if (!phone && w / u < 420) u = Math.max(1, u - 1);
    let k = phone ? snap(2 / 3) : snap(Math.max(1, u / 3));
    let j = phone ? snap(4 / 3) : k * 2;
    if (large) {
        k *= 4 / 3;
        j *= 7 / 6;
    }
    return { u, k, j, phone, portrait };
}

// Pixel size for the map tower (240 x 284 of them) in the room there is. A phone
// on its side has no height to spare, so there the tower loses its roof (26)
export function mapScale({ w, h, dpr = 1, portrait }) {
    const roomW = portrait ? w * 0.96 : w * 0.62;
    const roomH = portrait ? h * 0.6 : h * 0.97;
    const tall = !portrait && h < 500 ? 262 : 288;
    const m = Math.min(roomW / 240, roomH / tall);
    return Math.max(1, Math.floor(m * dpr)) / dpr;
}

export function clock(seconds) {
    const s = Math.max(0, Math.ceil(seconds - 1e-6));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Which of `rects` ({x, y, w, h}) lies nearest in a direction. Things straight
// ahead beat things off to the side. Wraps to the far end when there is nothing.
export function nextFocus(rects, from, dir) {
    const a = rects[from];
    if (!a) return rects.length ? 0 : -1;
    const across = dir === 'left' || dir === 'right';
    const sign = dir === 'right' || dir === 'down' ? 1 : -1;
    const mid = (r) => (across ? [r.x + r.w / 2, r.y + r.h / 2] : [r.y + r.h / 2, r.x + r.w / 2]);
    const half = (r) => (across ? r.h : r.w) / 2;
    const [a0, a1] = mid(a);
    let best = -1;
    let bestScore = Infinity;
    let far = -1;
    let farScore = -Infinity;
    rects.forEach((r, i) => {
        if (i === from) return;
        const [b0, b1] = mid(r);
        const ahead = (b0 - a0) * sign;
        const gap = Math.max(0, Math.abs(b1 - a1) - half(a) - half(r));
        const off = Math.abs(b1 - a1);
        if (ahead > 2) {
            const score = ahead + gap * 3 + off * 0.3;
            if (score < bestScore) { bestScore = score; best = i; }
        } else if (ahead < -2 && gap === 0) {
            const score = -ahead - off * 3;
            if (score > farScore) { farScore = score; far = i; }
        }
    });
    return best >= 0 ? best : far >= 0 ? far : from;
}

// Thumb offset from where it landed -> stick, with a small dead zone
export function stick(dx, dy, radius) {
    const d = Math.hypot(dx, dy);
    const dead = radius * 0.16;
    if (d < dead) return { mx: 0, my: 0 };
    const v = Math.min(1, (d - dead) / (radius - dead)) / d;
    return { mx: dx * v, my: dy * v };
}

// Seconds to wait after a letter while a line types out. People breathe at
// commas and stop at full stops.
export function typeDelay(ch, next) {
    if ('.!?…'.includes(ch) && (next === ' ' || next === undefined)) return next === undefined ? 0 : 0.26;
    if (',;:'.includes(ch)) return 0.12;
    return 1 / 48;
}

// How long an unattended line stays: long enough to read it twice as slowly as most do
export const readingTime = (text) => 1.1 + text.length * 0.045;

export const indexOf = (block) => (Array.isArray(block) ? block[1] * 9 + block[0] : block ?? -1);
export const litCount = (states) => Array.prototype.reduce.call(states, (n, s) => n + (s === 2 ? 1 : 0), 0);
// Never claims 100 while something is dark, or 0 once something is lit
export function litPercent(states) {
    const n = litCount(states);
    if (n === 0 || n === states.length) return n === 0 ? 0 : 100;
    return Math.min(99, Math.max(1, Math.round((n / states.length) * 100)));
}

// Place of a block inside its region (0..8) in reading order: which window picture it gets
export const cellOf = (i) => (Math.floor(i / 9) % 3) * 3 + (i % 9) % 3;

// What each lesson listens for. `codes` are KeyboardEvent.code values.
export const LESSONS = {
    drive: { text: 'Drive', codes: ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], pad: 'stick', hold: 0.35 },
    boost: { text: 'Boost', codes: ['Space', 'ShiftLeft', 'ShiftRight'], pad: 'a', hold: 0.12 },
    lights: { text: 'Lights off', codes: ['KeyE'], pad: 'x', hold: 0 },
    pulse: { text: 'Pulse', codes: ['KeyQ'], pad: 'b', hold: 0 },
    map: { text: 'Map', codes: ['KeyM', 'Tab'], pad: 'y', hold: 0 },
    pause: { text: 'Pause', codes: ['Escape'], pad: 'start', hold: 0 },
};
const DIRS = { up: ['KeyW', 'ArrowUp'], left: ['KeyA', 'ArrowLeft'], down: ['KeyS', 'ArrowDown'], right: ['KeyD', 'ArrowRight'] };

export function lessonCodes(id, dir) {
    if (id === 'drive' && dir) return [].concat(dir).flatMap((d) => DIRS[d]);
    return LESSONS[id]?.codes ?? [];
}

// From raw keys ({keys: ['Space']}) to a lesson, so both ways of asking look the same
export function lessonFor(keys) {
    const list = (keys || []).map((k) => ({ Space: 'Space', SPACE: 'Space', E: 'KeyE', Q: 'KeyQ', M: 'KeyM', W: 'KeyW', A: 'KeyA', S: 'KeyS', D: 'KeyD', Esc: 'Escape' }[k] || k));
    return Object.keys(LESSONS).find((id) => list.length && list.every((c) => LESSONS[id].codes.includes(c))) || null;
}

// Settings and their choices. Volumes run 0..1 in tenths.
export const DEFAULTS = { music: 0.7, sfx: 0.9, shake: 1, steering: 'point', quality: 'auto', language: 'en', textSize: 'normal', reducedFlash: false };
export const CHOICES = {
    shake: [[0, 'Off'], [0.5, 'A little'], [1, 'Full']],
    steering: [['point', 'Point and go'], ['classic', 'Classic']],
    quality: [['auto', 'Auto'], ['low', 'Low'], ['high', 'High']],
    textSize: [['normal', 'Normal'], ['large', 'Large']],
    reducedFlash: [[false, 'Off'], [true, 'On']],
};

// One step left or right. Choices go round, volumes stop at the ends.
export function adjust(key, value, step, choices = CHOICES[key]) {
    if (!choices) return Math.round(Math.max(0, Math.min(1, value + step * 0.1)) * 10) / 10;
    const at = choices.findIndex(([v]) => v === value);
    return choices[(at + step + choices.length) % choices.length][0];
}

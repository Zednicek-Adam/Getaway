// The thinking parts of the interface, without a page, so they can be tested.

// The size of the letters, in css pixels. Everything else in the interface is measured in it
export function fontSize({ w, h, large = false }) {
    const f = Math.max(14, Math.min(26, Math.min(h * 0.021, w * 0.0135)));
    return Math.round((Math.min(w, h) < 500 ? 15 : f) * (large ? 1.22 : 1) * 2) / 2;
}

export const money = (n) => `$${Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ',')}`;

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

// How long a line stays under the picture: long enough to read it at your ease
export const readingTime = (text) => Math.max(1.8, 1.1 + text.split(/\s+/).length * 0.38);

// What each lesson listens for. `codes` are KeyboardEvent.code values.
export const LESSONS = {
    drive: { text: 'Turn', codes: ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], pad: 'stick', hold: 0 },
    walk: { text: 'Walk', codes: ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], pad: 'stick', hold: 0.3 },
    fast: { text: 'Hold for nitro', codes: ['Space', 'ShiftLeft', 'ShiftRight'], pad: 'a', hold: 0.12 },
    run: { text: 'Hold to run', codes: ['Space', 'ShiftLeft', 'ShiftRight'], pad: 'a', hold: 0.12 },
    act: { text: 'Do it', codes: ['KeyE', 'Enter'], pad: 'x', hold: 0 },
    bomb: { text: 'Drop nails behind you', codes: ['KeyQ', 'KeyF'], pad: 'b', hold: 0 },
    gun: { text: 'Shoot', codes: ['KeyQ', 'KeyF'], pad: 'b', hold: 0 },
    map: { text: 'Map', codes: ['KeyM', 'Tab'], pad: 'y', hold: 0 },
    pause: { text: 'Pause', codes: ['Escape'], pad: 'start', hold: 0 },
};
const DIRS = { up: ['KeyW', 'ArrowUp'], left: ['KeyA', 'ArrowLeft'], down: ['KeyS', 'ArrowDown'], right: ['KeyD', 'ArrowRight'] };

export function lessonCodes(id, dir) {
    if ((id === 'drive' || id === 'walk') && dir) return [].concat(dir).flatMap((d) => DIRS[d]);
    return LESSONS[id]?.codes ?? [];
}

// From raw keys ({keys: ['Space']}) to a lesson, so both ways of asking look the same
export function lessonFor(keys) {
    const list = (keys || []).map((k) => ({ Space: 'Space', SPACE: 'Space', E: 'KeyE', Q: 'KeyQ', M: 'KeyM', W: 'KeyW', A: 'KeyA', S: 'KeyS', D: 'KeyD', Esc: 'Escape' }[k] || k));
    return Object.keys(LESSONS).find((id) => list.length && list.every((c) => LESSONS[id].codes.includes(c))) || null;
}

// Settings and their choices. Volumes run 0..1 in tenths.
export const DEFAULTS = { music: 0.7, sfx: 0.9, shake: 1, quality: 'auto', language: 'en', textSize: 'normal', reducedFlash: false };
export const CHOICES = {
    shake: [[0, 'Off'], [0.5, 'A little'], [1, 'Full']],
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

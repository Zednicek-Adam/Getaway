// The camera of the scenes in the real city. It borrows the game's camera, moves like something with weight on a
// crane, and gives it back.
import { clamp, film, lerp } from './kit.js';

// Shape of a move. 'sweep' gets going gently, glides evenly, and comes to rest: long moves look best with it
export const EASE = {
    film,
    sweep(k) { const x = clamp(k), a = 0.28, v = 1 / (1 - a); return x < a ? v * x * x / (2 * a) : x > 1 - a ? 1 - v * (1 - x) ** 2 / (2 * a) : v * (x - a / 2); },
    linear: (k) => clamp(k),
    in: (k) => clamp(k) ** 2,
    out: (k) => 1 - (1 - clamp(k)) ** 2.4,
};

export function createLens({ home, size, shakiness = () => 1 }) {
    let cam = null;         // null = the game has its own camera
    let shot = null;        // {from, aim, zoom, time, t, ease, follow}
    let rumble = 0;
    let rumbleT = 0;
    let rumbleTime = 0.5;
    let quake = 0;

    // A phone held upright sees half as much from side to side, so it stands a little further back
    const fit = (zoom) => zoom * clamp(size().w / 480, 0.72, 1);
    const point = (aim) => (typeof aim === 'function' ? aim() : aim);

    const lens = {
        get on() { return !!cam; },
        get cam() { return cam; },
        get still() { return !shot || shot.t >= shot.time; },
        // aim: {x, y} or a function that gives one. time 0 = a cut
        go(aim, { zoom = null, time = 0, ease = null, from = null, fromZoom = null, follow = false } = {}) {
            const start = from ? { ...point(from), zoom: fit(fromZoom ?? zoom ?? 1) } : { ...(cam ?? home()) };
            const z = zoom === null ? start.zoom : fit(zoom);
            shot = { from: start, aim, at: null, zoom: z, time: Math.max(0, time), t: 0, ease: EASE[ease] ?? (time > 2.4 ? EASE.sweep : EASE.film), follow };
            cam = { x: start.x, y: start.y, zoom: start.zoom, shake: 0 };
            if (time <= 0) lens.update(0);
        },
        put(at) { cam = { x: at.x, y: at.y, zoom: at.zoom, shake: 0 }; shot = null; },
        shake(power, time = 0.6) { rumble = power; rumbleT = rumbleTime = Math.max(0.05, time); },
        update(dt) {
            rumbleT = Math.max(0, rumbleT - dt);
            const k = rumble * rumbleT / rumbleTime;
            quake = k * k * 11 * shakiness();
            if (!cam || !shot) return;
            shot.t += dt;
            const want = point(shot.aim) ?? cam;
            // Something that moves is followed on a soft spring, looking a little ahead of it
            if (!shot.at || !shot.follow) shot.at = { x: want.x, y: want.y };
            else { const s = 1 - Math.exp(-dt * 5); shot.at.x += (want.x - shot.at.x) * s; shot.at.y += (want.y - shot.at.y) * s; }
            const q = shot.time > 0 ? shot.ease(shot.t / shot.time) : 1;
            cam.x = lerp(shot.from.x, shot.at.x, q);
            cam.y = lerp(shot.from.y, shot.at.y, q);
            // zoom is felt as a ratio, so it is blended as one
            cam.zoom = shot.from.zoom * (shot.zoom / shot.from.zoom) ** q;
            if (Math.abs(cam.zoom - 1) < 0.002) cam.zoom = 1;
            cam.shake = quake;
        },
        get quake() { return quake; },
        release() { cam = null; shot = null; },
        calm() { rumbleT = 0; quake = 0; },
    };
    return lens;
}

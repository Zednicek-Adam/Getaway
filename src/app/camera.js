// Follows somebody, looks ahead of them, and can be borrowed for a moment.
import { clamp } from './stage.js';
const ease = (t) => t * t * (3 - 2 * t);

export function createCamera() {
    const cam = { x: 0, y: 0, zoom: 1, shake: 0 };
    let bounds = null, ahead = { x: 0, y: 0 }, shot = null, trauma = 0, punch = 0;

    // A room smaller than the screen sits in the middle of it
    const hold = (v, a, b, size) => (b - a <= size ? (a + b) / 2 : clamp(v, a + size / 2, b - size / 2));
    return {
        get view() { return cam; },
        get busy() { return !!shot; },
        setBounds(b) { bounds = b; },
        snap(o) { ahead = { x: 0, y: 0 }; cam.x = o.x; cam.y = o.y - 6; cam.zoom = 1; shot = null; trauma = 0; },
        kick(k) { trauma = Math.min(1, trauma + k); },
        rumble(k) { trauma = Math.max(trauma, k); },
        punch(k) { punch = Math.max(punch, k); },
        // Look somewhere else for a while, then come back. Resolves when it is on its way home
        look(at, { zoom = 1, time = 1.1, stay = 0.8 } = {}) {
            shot?.done();
            return new Promise((done) => { shot = { from: { ...cam }, to: { x: at.x, y: at.y - 12, zoom }, t: 0, time, stay, done }; });
        },
        cancel() { const s = shot; shot = null; s?.done(); },
        // o: who to follow {x, y, vx, vy}; view: the art pixels that fit the screen
        update(dt, o, view, { shake = 1, lead = 0.42, focus = null, zoom = 1 } = {}) {
            trauma = Math.max(0, trauma - dt * 1.7);
            punch = Math.max(0, punch - dt * 2.5);
            cam.shake = trauma * trauma * 11 * shake;
            if (shot) {
                shot.t += dt;
                const k = ease(clamp(shot.t / shot.time, 0, 1));
                cam.x = shot.from.x + (shot.to.x - shot.from.x) * k;
                cam.y = shot.from.y + (shot.to.y - shot.from.y) * k;
                cam.zoom = shot.from.zoom + (shot.to.zoom - shot.from.zoom) * k;
                if (shot.t > shot.time + shot.stay) { const s = shot; shot = null; s.done(); }
                return;
            }
            const w = view.w / cam.zoom, h = view.h / cam.zoom;
            const lx = clamp(o.vx * lead, -w * 0.2, w * 0.2), ly = clamp(o.vy * lead, -h * 0.2, h * 0.2);
            const k = 1 - Math.exp(-dt * 2.6);
            ahead.x += (lx - ahead.x) * k;
            ahead.y += (ly - ahead.y) * k;
            let tx = o.x + ahead.x, ty = o.y + ahead.y - 6;
            if (focus) { tx += clamp((focus.x - o.x) * 0.2, -60, 60); ty += clamp((focus.y - o.y) * 0.2, -44, 44); }
            if (bounds) { tx = hold(tx, bounds.x0, bounds.x1, w); ty = hold(ty, bounds.y0, bounds.y1, h); }
            const f = 1 - Math.exp(-dt * 9);
            const far = Math.hypot(tx - cam.x, ty - cam.y) > 900;
            cam.x = far ? tx : cam.x + (tx - cam.x) * f;
            cam.y = far ? ty : cam.y + (ty - cam.y) * f;
            const z = zoom * (1 + punch * 0.06);
            cam.zoom += (z - cam.zoom) * Math.min(1, dt * 5);
            if (Math.abs(cam.zoom - zoom) < 0.003) cam.zoom = zoom;
        },
    };
}

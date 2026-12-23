// Follows the car, looking ahead of it, and can be borrowed for a moment by a scene.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);

export function createCamera(bounds) {
    const cam = { x: 0, y: 0, zoom: 1, shake: 0 };
    let ahead = { x: 0, y: 0 };
    let shot = null;   // {from, to, t, time, done, hold}
    let trauma = 0;

    const keepIn = (x, y, w, h) => ({
        x: clamp(x, bounds.x0 + w / 2 - 30, bounds.x1 - w / 2 + 30),
        y: clamp(y, bounds.y0 + h / 2 - 30, bounds.y1 - h / 2 + 30),
    });
    return {
        get view() { return cam; },
        get busy() { return !!shot; },
        snap(car) { ahead = { x: 0, y: 0 }; cam.x = car.x; cam.y = car.y - 6; cam.zoom = 1; shot = null; },
        kick(k) { trauma = Math.min(1, trauma + k); },
        // At least this much, for as long as somebody keeps asking
        rumble(k) { trauma = Math.max(trauma, k); },
        // Look somewhere else for a while, then come back
        look({ at, zoom = 1, time = 1.6 }, done) {
            shot = { from: { ...cam }, to: { x: at?.x ?? cam.x, y: (at?.y ?? cam.y) - 20, zoom }, t: 0, time, done };
        },
        cancel() { shot?.done?.(); shot = null; },
        update(dt, car, view, { shake = 1, focus = null } = {}) {
            trauma = Math.max(0, trauma - dt * 1.7);
            cam.shake = trauma * trauma * 11 * shake;
            if (shot) {
                shot.t += dt;
                const k = ease(clamp(shot.t / shot.time, 0, 1));
                cam.x = shot.from.x + (shot.to.x - shot.from.x) * k;
                cam.y = shot.from.y + (shot.to.y - shot.from.y) * k;
                cam.zoom = shot.from.zoom + (shot.to.zoom - shot.from.zoom) * k;
                if (shot.t > shot.time + 0.7) { const d = shot.done; shot = null; d?.(); }
                return;
            }
            // Speed pulls the view forward; sideways there is more to see, so it needs less
            const lx = clamp(car.vx * 0.42, -view.w * 0.2, view.w * 0.2), ly = clamp(car.vy * 0.36, -view.h * 0.22, view.h * 0.22);
            const k = 1 - Math.exp(-dt * 2.6);
            ahead.x += (lx - ahead.x) * k;
            ahead.y += (ly - ahead.y) * k;
            let tx = car.x + ahead.x, ty = car.y + ahead.y - 6;
            // Something close by worth seeing pulls the view a little
            if (focus) { tx += clamp((focus.x - car.x) * 0.18, -60, 60); ty += clamp((focus.y - car.y) * 0.18, -40, 40); }
            const p = keepIn(tx, ty, view.w, view.h);
            const f = 1 - Math.exp(-dt * 11);
            const far = Math.hypot(p.x - cam.x, p.y - cam.y) > 900;
            cam.x = far ? p.x : cam.x + (p.x - cam.x) * f;
            cam.y = far ? p.y : cam.y + (p.y - cam.y) * f;
            cam.zoom += (1 - cam.zoom) * Math.min(1, dt * 3.5);
            if (Math.abs(cam.zoom - 1) < 0.004) cam.zoom = 1;
        },
    };
}

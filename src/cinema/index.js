// The director: plays the scripts of src/content/story and lends the game its camera while it does.
//
//   const d = createDirector({root, ui, audio, world, base, camera, get sim(), setWeather(kind|null), setSun(0..1|null)})
//   await d.play('intro' | script, params)    unknown id: resolves at once. A second play waits for the first to end
//   d.active     a script is running, or about to (hide the interface, keep hands off the wheel)
//   d.covers     an illustrated scene hides the city completely: no need to draw it
//   d.view       null, or {cam, bars, fade, flash} for the renderer. Stays a moment after the end, while the camera glides home
//   d.update(dt) once a frame    d.skip()    d.has(id)    d.attach({sim, missions})
//   d.backdrop({lit}) / d.backdrop(null)      the city across the water, behind the title page
//
// The steps a script can use are listed in steps.js. Everything runs on the frame clock, nothing on timers, so a scene
// cannot get stuck and can be left at any moment.
import { STORY } from '../content/story/index.js';
import { findPlace } from '../core/missions/places.js';
import { blockAt } from '../core/constants.js';
import { clamp, smooth } from './kit.js';
import { createLens } from './lens.js';
import { createSkip } from './skip.js';
import { createStage, frameSize } from './stage.js';
import { sequence } from './steps.js';

const FAR = 620;        // further than this the camera cuts home through black instead of flying over half the city
const INK = [0.03, 0.035, 0.07];

// Something that slides from one value to another
function slider(value = 0) {
    let from = value;
    let to = value;
    let time = 0;
    let s = 0;
    return {
        get v() { return time > 0 && s < time ? from + (to - from) * smooth(s / time) : to; },
        get to() { return to; },
        go(next, seconds = 0) { from = this.v; to = next; time = seconds; s = 0; },
        set(next) { from = to = next; time = 0; },
        update(dt) { s += dt; },
    };
}

const noStage = { visible: false, opaque: false, show: async () => false, hide() {}, set() {}, push() {}, speak() {}, quiet() {}, update() {}, draw() {}, preload() {}, destroy() {} };

export function createDirector(o) {
    const { root, world } = o;
    const ui = o.ui ?? {};
    const audio = o.audio ?? {};
    const inPage = typeof document !== 'undefined' && !!root?.append;
    const stage = inPage ? createStage(root, { base: o.base ?? '/' }) : noStage;
    const size = () => (inPage ? frameSize(innerWidth, innerHeight, devicePixelRatio || 1) : { w: 640, h: 360 });
    const home = () => o.camera?.view ?? { x: 0, y: 0, zoom: 1, shake: 0 };
    const lens = createLens({ home: () => ({ x: home().x, y: home().y, zoom: home().zoom }), size, shakiness: () => ui.settings?.shake ?? 1 });
    const look = { bars: slider(), fade: slider(), flash: slider(), color: INK };

    let run = null;         // the script that is playing
    let leaving = null;     // {t, time, from | dip}: the way back to the car
    let backdrop = false;
    let queue = [];         // {script, id, params, resolve}: asked for while another one ran, or behind the title page

    // ---- places and actors
    function find(at) {
        const p = locate(at);
        return p && (at?.dx || at?.dy) ? { ...p, x: p.x + (at.dx ?? 0), y: p.y + (at.dy ?? 0) } : p;
    }
    function locate(at) {
        if (at === 'player') return o.sim?.player ?? null;
        const actor = typeof at === 'string' && run?.x.actors.get(at);
        if (actor) return actor;
        if (at?.see) {
            // The middle of a building as it stands on the screen, not the road in front of it
            const b = world?.buildings?.[world.landmarks?.[at.see]?.building];
            return b ? { x: b.x + b.w / 2, y: b.y - (b.d + b.h) / 2 + 8, a: 0 } : null;
        }
        const p = o.sim?.player;
        try { return world ? findPlace(world, at, p ? blockAt(p.x, p.y) : 0) : null; } catch { return null; }
    }
    function aim(at, { dx = 0, dy = 0, ahead = 0 } = {}) {
        const p = find(at);
        if (!p) return null;
        return () => ({ x: p.x + dx + (p.vx ?? 0) * ahead, y: p.y - 8 + dy + (p.vy ?? 0) * ahead });
    }

    // Everything a step may touch. One per run, so a script that was cut short cannot reach into the next
    function world_(params, sim) {
        const x = {
            stage, lens, look, ui, audio, params, find, aim,
            actors: new Map(), dark: [], loose: [], after: [], talking: false, tuned: false, paged: false, sunNow: 0, dressed: { weather: false, sun: false },
            sim: () => sim,
            actor: (name) => (name === 'player' ? sim?.player : x.actors.get(name)),
            dismiss(name) { const car = x.actors.get(name); x.actors.delete(name); if (car && !car.gone) sim?.remove?.(car); },
            slow: () => (ui.settings?.textSize === 'large' ? 1.35 : 1),
            gentle: () => !!ui.settings?.reducedFlash,
            weather(kind) { x.dressed.weather = kind !== null; o.setWeather?.(kind); },
            sun(v) { x.dressed.sun = v !== null; x.sunNow = v ?? 0; o.setSun?.(v); },
            portrait: (on) => root?.classList?.toggle('film-face', !on),
            broke(step, e) { console.warn('Scene step failed', step, e); },
        };
        return x;
    }

    const skip = createSkip({ root: inPage ? root : null, ui, onSkip: () => d.skip() });

    function finish({ skipped = false } = {}) {
        if (!run) return;
        const { x, sim, wasHeld, resolve } = run;
        run = null;
        skip.end();
        root?.classList?.remove('film');
        if (x.talking) ui.hush?.();
        audio.duck?.(0);
        if (x.tuned && !x.keepMusic) audio.music?.track?.(null);
        stage.quiet();
        for (const w of x.dark) w.r = 0;
        for (const name of [...x.actors.keys()]) x.dismiss(name);
        for (const f of x.after) f();
        if (sim?.player?.ai?.type === 'script') sim.player.ai = null;
        if (x.dressed.weather) o.setWeather?.(null);
        if (x.dressed.sun) o.setSun?.(null);
        lens.calm();
        sim?.hold?.(wasHeld);

        // The way home. Behind a picture the camera can simply go; otherwise it glides, or blinks if it is far
        const time = skipped ? 0.35 : 0.6;
        const covered = stage.opaque;
        if (stage.visible) stage.hide({ time });
        if (covered) lens.release();
        if (lens.on) {
            const h = home();
            const near = Math.hypot(lens.cam.x - h.x, lens.cam.y - h.y) < FAR;
            leaving = near ? { t: 0, time: skipped ? 0.5 : 1, from: { ...lens.cam } } : { t: 0, time: 0.56, dip: true };
        }
        if (!leaving?.dip) look.fade.go(0, look.fade.v > 0 ? 0.4 : 0);
        look.flash.set(0);
        look.bars.go(0, 0.5);
        resolve();
    }

    function begin({ script, id, params, resolve }) {
        if (leaving) { if (leaving.from) lens.put(glide); leaving = null; look.fade.set(0); }
        const sim = o.sim ?? null;
        const x = world_(params, sim);
        const wasHeld = !!sim?.held;
        sim?.hold?.(true);
        ui.hint?.(null);
        ui.hush?.();
        stage.preload?.(script);
        look.color = INK;
        run = { id, x, sim, wasHeld, resolve, tick: null };
        run.tick = sequence(script, x);
        skip.begin();
        root?.classList?.add('film');
    }

    function goHome(dt) {
        if (!leaving) return;
        leaving.t += dt;
        const k = leaving.t / leaving.time;
        if (leaving.dip) {
            // dark for a blink; the camera changes place in the middle of it
            if (k < 0.5) look.fade.set(Math.max(look.fade.v, smooth(k * 2)));
            else { lens.release(); look.fade.set(smooth(2 - k * 2)); }
        }
        if (k >= 1) { leaving = null; lens.release(); look.fade.set(0); }
    }

    const glide = { x: 0, y: 0, zoom: 1, shake: 0 };
    const view = { cam: null, bars: 0, fade: null, flash: 0 };
    const fade = { color: INK, amount: 0 };

    const d = {
        get active() { return !!run || (queue.length > 0 && !backdrop); },
        get covers() { return stage.opaque; },
        get script() { return run?.id ?? null; },
        get stage() { return stage; },
        has: (id) => Object.hasOwn(STORY, id),
        get view() {
            if (!run && !leaving && look.bars.v <= 0.001 && look.fade.v <= 0.001) return null;
            view.cam = lens.cam;
            if (leaving?.from) {
                const h = home();
                const q = smooth(leaving.t / leaving.time);
                glide.x = leaving.from.x + (h.x - leaving.from.x) * q;
                glide.y = leaving.from.y + (h.y - leaving.from.y) * q;
                glide.zoom = leaving.from.zoom + (h.zoom - leaving.from.zoom) * q;
                glide.shake = h.shake ?? 0;
                view.cam = glide;
            }
            view.bars = clamp(look.bars.v);
            fade.color = look.color;
            fade.amount = clamp(look.fade.v);
            view.fade = fade.amount > 0 ? fade : null;
            view.flash = clamp(look.flash.v);
            return view;
        },
        play(what, params = {}) {
            const script = typeof what === 'string' ? (d.has(what) ? STORY[what] : null) : what;
            if (!Array.isArray(script) || !script.length) return Promise.resolve();
            return new Promise((resolve) => {
                const next = { script, id: typeof what === 'string' ? what : null, params, resolve };
                // Nobody talks over the title page, or over another scene
                if (run || backdrop) queue.push(next); else begin(next);
            });
        },
        update(dt) {
            for (const s of [look.bars, look.fade, look.flash]) s.update(dt);
            if (!run && !backdrop && queue.length) begin(queue.shift());
            if (run) {
                const now = run;
                // The simulation moves its waves on every tick; the ones being held go back to the start
                for (const w of now.x.dark) w.r = -400;
                if (!now.x.paged) skip.update(dt);
                if (run === now) {
                    now.x.loose = now.x.loose.filter((f) => !f(dt));
                    if (now.tick(dt) && run === now) finish();
                }
            }
            lens.update(dt);
            goHome(dt);
            stage.update(dt);
            stage.draw({ bars: look.bars.v, fade: look.fade.v, color: look.color, flash: ui.settings?.reducedFlash ? 0 : look.flash.v, shake: lens.quake });
        },
        skip() { if (run && !run.x.paged) finish({ skipped: true }); },
        attach() {
            for (const q of queue.splice(0)) q.resolve();
            if (run) finish({ skipped: true });
            leaving = null;
            lens.release();
        },
        // Behind the title page. null lets it melt away; a script that starts right after takes over from its picture
        async backdrop(q) {
            if (run) return;
            if (!q) {
                if (backdrop) stage.hide({ time: 0.6 });
                backdrop = false;
                return;
            }
            backdrop = true;
            const { lit = 0, ...rest } = q;
            await stage.show('skyline', { lit, from: lit, still: true, aside: true, ...rest }, { cut: !stage.visible, melt: 0.8 });
        },
    };
    return d;
}

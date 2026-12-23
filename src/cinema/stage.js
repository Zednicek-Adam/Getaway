// The screen the illustrated scenes are shown on: a small canvas of whole art pixels, blown up without
// blurring onto one as sharp as the display, so that a slow push-in glides instead of stepping.
import { SCENES } from './scenes/index.js';
import { clamp, setBase, smooth, voice } from './kit.js';

// Art pixels on screen: about 640 x 360 on a monitor, about 300 wide and as tall as it likes on a phone
export function frameSize(cssW, cssH, dpr = 1) {
    const W = Math.max(1, Math.round(cssW * dpr));
    const H = Math.max(1, Math.round(cssH * dpr));
    const scale = Math.max(1, Math.round(Math.min(H / 360, W / 300)));
    return { W, H, scale, w: Math.ceil(W / scale), h: Math.ceil(H / scale) };
}

export function createStage(root, { base = '/' } = {}) {
    setBase(base);
    const el = document.createElement('canvas');
    el.className = 'cinema-stage';
    el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'none', imageRendering: 'pixelated', pointerEvents: 'none' });
    root.append(el);
    const out = el.getContext('2d', { alpha: true });
    const small = document.createElement('canvas');
    const ctx = small.getContext('2d', { willReadFrequently: false });
    const old = document.createElement('canvas');       // the last frame of the scene before, to melt out of

    let now = null;         // {name, scene, t}
    let mix = 1;            // 0 = still the old picture
    let mixTime = 0.5;
    let shown = 0;          // opacity of the whole stage over the world
    let target = 0;
    let shownTime = 0.35;
    let ticket = 0;
    let push = null;        // {zoom, x, y, time, from, t}: a camera move ordered by the script

    function size() {
        const r = root.getBoundingClientRect?.() ?? { width: 640, height: 360 };
        const f = frameSize(r.width || innerWidth, r.height || innerHeight, globalThis.devicePixelRatio || 1);
        if (el.width !== f.W || el.height !== f.H) { el.width = f.W; el.height = f.H; }
        if (small.width !== f.w || small.height !== f.h) { small.width = f.w; small.height = f.h; }
        return f;
    }

    const stage = {
        el,
        get name() { return now?.name ?? null; },
        get visible() { return shown > 0.001 || target > 0; },
        get time() { return now?.t ?? 0; },
        async show(name, params = {}, { cut = false, melt = 0.6, over = 0.45 } = {}) {
            const scene = SCENES[name];
            if (!scene) return false;
            const mine = ++ticket;
            const frozen = now;
            // Two uses of one scene share their state, so keep the old picture before entering the new one
            if (frozen && shown > 0.5) { old.width = el.width; old.height = el.height; old.getContext('2d').drawImage(el, 0, 0); now = null; }
            await scene.enter(params);
            if (mine !== ticket) return false;
            if (frozen && frozen.scene !== scene) frozen.scene.exit?.();
            now = { name, scene, t: 0 };
            push = null;
            mix = frozen && shown > 0.5 && !cut ? 0 : 1;
            mixTime = melt;
            target = 1;
            shownTime = over;
            if (cut) shown = 1;
            return true;
        },
        hide({ time = 0.45 } = {}) { ticket++; target = 0; shownTime = Math.max(0.001, time); if (time <= 0) { shown = 0; stage.update(0); } },
        set(params) { now?.scene.set?.(params, now.t); },
        // {zoom, x, y} 0..1 of the picture, over `time` seconds
        push(q) { push = { ...q, t: 0, from: push ? camera() : now?.scene.cam?.(now.t) ?? { zoom: 1, x: 0.5, y: 0.5 } }; },
        speak(who, mood, seconds) { voice.who = who; voice.mood = mood; voice.until = voice.now + seconds; },
        quiet() { voice.until = 0; },
        update(dt) {
            voice.now += dt;
            if (now) now.t += dt;
            if (push) push.t += dt;
            mix = Math.min(1, mix + dt / Math.max(0.001, mixTime));
            const d = dt / shownTime;
            shown = target > shown ? Math.min(target, shown + d) : Math.max(target, shown - d);
            if (shown <= 0 && target === 0) {
                if (now) { now.scene.exit?.(); now = null; }
                el.style.display = 'none';
                return;
            }
            el.style.display = 'block';
            el.style.opacity = String(smooth(shown));
        },
        draw(bars = 0) {
            if (el.style.display === 'none') return;
            const f = size();
            out.imageSmoothingEnabled = false;
            if (now) {
                ctx.imageSmoothingEnabled = false;
                ctx.globalAlpha = 1;
                now.scene.draw(ctx, now.t, f.w, f.h);
                const c = camera();
                const z = Math.max(1, c.zoom);
                const W = f.w * f.scale * z;
                const H = f.h * f.scale * z;
                out.drawImage(small, Math.round((f.W - W) * clamp(c.x)), Math.round((f.H - H) * clamp(c.y)), Math.round(W), Math.round(H));
            }
            if (mix < 1 && old.width === f.W) { out.globalAlpha = 1 - smooth(mix); out.drawImage(old, 0, 0); out.globalAlpha = 1; }
            if (bars > 0) {
                const b = Math.round(barHeight(f.H, f.W) * bars);
                out.fillStyle = '#0d0f1e';
                out.fillRect(0, 0, f.W, b);
                out.fillRect(0, f.H - b, f.W, b);
            }
        },
        destroy() { ticket++; now?.scene.exit?.(); now = null; el.remove(); },
    };
    function camera() {
        const own = now?.scene.cam?.(now.t) ?? { zoom: 1, x: 0.5, y: 0.5 };
        if (!push) return own;
        const k = smooth(push.t / Math.max(0.001, push.time ?? 2));
        const g = (key, d) => { const a = push.from[key] ?? d; return a + ((push[key] ?? own[key] ?? d) - a) * k; };
        return { zoom: g('zoom', 1), x: g('x', 0.5), y: g('y', 0.5) };
    }
    return stage;
}

export const barHeight = (h, w) => Math.round(h * (h > w ? 0.06 : 0.085));

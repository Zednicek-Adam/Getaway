// The screen the illustrated scenes are shown on: a small canvas of whole art pixels, blown up without
// blurring onto one as sharp as the display, so that a slow push-in glides instead of stepping.
import { SCENES } from './scenes/index.js';
import { clamp, css, load, setBase, smooth, voice } from './kit.js';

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
    root.prepend(el);      // under everything the interface shows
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
        // nothing of the city can be seen behind it
        get opaque() { return !!now && shown >= 1 && target >= 1; },
        // The pictures of every scene in a script, so that a cut to one is a cut
        preload(script) {
            const look = (list) => { for (const s of list) { if (Array.isArray(s)) look(s); else if (s?.all) look(s.all); else if (s?.scene && SCENES[s.scene]) { const { names } = SCENES[s.scene]; load(typeof names === 'function' ? names(typeof s.params === 'function' ? {} : s.params ?? {}) : names); } } };
            look(script);
        },
        get time() { return now?.t ?? 0; },
        // Somebody whose face is in the picture needs no portrait beside their words
        shows: (who) => !!now?.scene.faces?.includes(who),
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
        // {zoom, x, y} 0..1 of the picture, over `time` seconds; time 0 = be there
        push(q) { push = { ...q, t: q.time === 0 ? 1 : 0, from: push ? camera() : now?.scene.cam?.(now.t) ?? { zoom: 1, x: 0.5, y: 0.5 } }; },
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
        // The same edges, fade and flash the renderer puts over the city, so that a cut between the two never shows
        draw({ bars = 0, fade = 0, color = null, flash = 0, shake = 0 } = {}) {
            if (el.style.display === 'none') return;
            const f = size();
            const jx = shake ? Math.round(Math.sin(voice.now * 61) * shake * f.scale * 0.5) : 0;
            const jy = shake ? Math.round(Math.sin(voice.now * 47 + 1) * shake * f.scale * 0.5) : 0;
            out.imageSmoothingEnabled = false;
            if (now) {
                ctx.imageSmoothingEnabled = false;
                ctx.globalAlpha = 1;
                now.scene.draw(ctx, now.t, f.w, f.h);
                const c = camera();
                const z = Math.max(1, c.zoom);
                const W = f.w * f.scale * z;
                const H = f.h * f.scale * z;
                if (shake) { out.fillStyle = '#0d0f1e'; out.fillRect(0, 0, f.W, f.H); }
                out.drawImage(small, Math.round((f.W - W) * clamp(c.x)) + jx, Math.round((f.H - H) * clamp(c.y)) + jy, Math.round(W), Math.round(H));
            }
            if (mix < 1 && old.width === f.W) { out.globalAlpha = 1 - smooth(mix); out.drawImage(old, 0, 0); out.globalAlpha = 1; }
            if (bars > 0) {
                const b = barHeight(f.H, f.scale, bars * BARS);
                out.fillStyle = '#030305';
                out.fillRect(0, 0, f.W, b);
                out.fillRect(0, f.H - b, f.W, b);
            }
            if (flash > 0) { out.globalAlpha = clamp(flash); out.fillStyle = '#ffffff'; out.fillRect(0, 0, f.W, f.H); }
            if (fade > 0) { out.globalAlpha = clamp(fade); out.fillStyle = css(color ?? [0.03, 0.035, 0.07]); out.fillRect(0, 0, f.W, f.H); }
            out.globalAlpha = 1;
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

// Same sum as in the renderer's last pass. Painted pictures are composed for a slightly taller frame than the city
const BARS = 0.62;
export const barHeight = (h, scale, bars = 1) => Math.floor(h * 0.115 * bars / scale + 0.5) * scale;

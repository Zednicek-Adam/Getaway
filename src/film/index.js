// The films: somebody acts, somebody speaks, and the words stand under the picture. Scripts are in src/content/story/scenes.js.
//
//   const d = createDirector({root, ui, audio, subs})
//   await d.play(id, params)     resolves when it is over or somebody had enough. Unknown id: at once
//   d.active  d.covers           a film is on, and it hides the city
//   d.backdrop(id | null)        a film that goes round and round behind a page
//   d.weather                    {region, rain, wind} for the ambience, or null
//   d.update(dt)  d.skip()  d.stop()
//
// A tap shows the next line, holding a key or a finger leaves the scene.
import { SCENES } from '../content/story/scenes.js';
import { CHARACTERS } from '../content/characters.js';
import { t } from '../i18n.js';
import { createSkip } from './skip.js';
import { Skipped, createStage } from './stage.js';

const TALL = 230;               // height of the picture in its own pixels
const ROLE = (who) => (CHARACTERS[who] ? who : who.split('_')[0]);
export const reading = (text) => Math.max(1.7, 0.95 + text.split(/\s+/).length * 0.36);

export function frame(w, h, dpr) {
    const s = Math.max(1, Math.round(Math.min(h * dpr * 0.78 / TALL, w * dpr / 330)));
    return { s, w: Math.min(640, Math.ceil(w * dpr / s)), h: TALL };
}

export function createDirector({ root, ui, audio, subs }) {
    const canvas = document.createElement('canvas'), box = document.createElement('div'), note = document.createElement('div');
    box.className = 'film'; note.className = 'film-note';
    box.append(canvas, note);
    root.prepend(box);
    const st = createStage(canvas), skip = createSkip({ root, ui, onSkip: () => d.skip() });
    let run = null, loop = null, line = null, after = null, noteAt = 0, frameNow = 0;

    function resize() {
        const dpr = devicePixelRatio || 1, f = frame(innerWidth, innerHeight, dpr);
        st.resize(f.w, f.h);
        canvas.style.width = `${f.w * f.s / dpr}px`; canvas.style.height = `${f.h * f.s / dpr}px`;
        const spare = Math.max(0, innerHeight - f.h * f.s / dpr);
        box.style.setProperty('--top', `${Math.round(spare * (innerHeight > innerWidth ? 0.3 : 0.36))}px`);
        root.style.setProperty('--film-low', `${Math.round(spare * (innerHeight > innerWidth ? 0.7 : 0.64))}px`);
    }
    addEventListener('resize', resize);
    resize();

    // What a script can do, on top of the stage
    const s = {
        set(name, v) { st.set(name, v); s.weather = { region: 'old', rain: v?.rain ?? 0, wind: 0 }; },
        with: (v) => st.with(v), glide: st.glide, actor: st.actor, remove: st.remove, walk: st.walk, wait: (sec) => st.wait(sec), cam: st.cam, fade: st.fade,
        dark(v) { st.dark = v; },
        together: (...p) => Promise.all(p),
        sfx: (name, o) => audio?.play?.(name, o),
        music(name) { if (audio?.music) audio.music.track(name); },
        air(region, rain = 0, wind = 0) { s.weather = { region, rain, wind }; },
        // Somebody speaks. `who` is an actor, or the name of somebody who is not in the picture
        async say(who, text, o = {}) {
            const id = ROLE(typeof who === 'string' ? who : who.who), long = o.time ?? reading(t(text));
            if (typeof who !== 'string') who.talk = Math.min(long * 0.72, 0.3 + text.length * 0.05);
            subs.show({ name: o.off ? '' : t(CHARACTERS[id]?.name ?? ''), text: t(text), film: true });
            const w = {};
            line = w;
            try { await st.wait(long, w); } finally { if (line === w) line = null; subs.hide(); if (typeof who !== 'string') who.talk = 0; }
            await st.wait(o.after ?? 0.22);
        },
        // When and where, in the corner of the picture
        note(text, time = 3.4) { note.textContent = t(text); note.classList.add('on'); noteAt = time; },
        // White on black
        async card(big, small, time = 3) { st.dark = 1; subs.card(t(big), small ? t(small) : ''); try { await st.wait(time); } finally { subs.card(null); } },
        weather: null,
    };

    const d = {
        get active() { return !!run; }, get covers() { return !!run || !!loop; }, get weather() { return run || loop ? s.weather : null; },
        stage: st, script: s,
        has: (id) => id in SCENES,
        async play(id, params) {
            if (!SCENES[id]) return;
            if (run) await run.over;
            loop = null;
            let over;
            const mine = run = { id, over: new Promise((r) => { over = r; }) };
            st.reset(); note.classList.remove('on');
            box.classList.add('on'); root.classList.add('in-film');
            skip.begin();
            try { await SCENES[id](s, params ?? {}); } catch (e) { if (!(e instanceof Skipped)) console.error(e); }
            if (run === mine) end();
            over();
        },
        skip() { if (run) { subs.hide(); subs.card(null); st.skip(); } },
        // Leave whatever is on, right now
        stop() { if (run) d.skip(); d.backdrop(null); },
        next() { if (line) line.at = 0; },
        async backdrop(id) {
            if (!id) { if (loop) { loop = null; st.skip(); hide(); } return; }
            const mine = loop = { id };
            st.reset(); resize(); box.classList.add('on', 'behind');
            while (loop === mine) { try { await SCENES[id](s, { loop: true }); } catch { break; } }
        },
        update(dt) {
            if (after) { after = null; }
            if (!run && !loop) return;
            skip.update(dt);
            if (noteAt > 0) { noteAt -= dt; if (noteAt <= 0) note.classList.remove('on'); }
            st.update(Math.min(dt, 0.1));
            st.draw(dt);
            frameNow++;
        },
        resize,
    };
    function hide() { box.classList.remove('on', 'behind'); note.classList.remove('on'); }
    function end() { run = null; skip.end(); subs.hide(); subs.card(null); hide(); root.classList.remove('in-film'); audio?.music?.track?.(null); }
    skip.onTap = () => d.next();
    return d;
}

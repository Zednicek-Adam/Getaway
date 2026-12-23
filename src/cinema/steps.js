// WHAT A SCRIPT IS MADE OF
//
// A script is a list of steps, played one after another. `go: true` on any step starts it and moves on at once.
// Times are seconds. A place is what job files use ([bx, by, 'spot'], 'old_cinema', {x, y}), or 'player', or the name of an actor,
// or {see: 'old_cinema'}: the building itself instead of the road in front of it. {see, dx, dy} and {x, y} take an offset.
//
//   {wait: 1}
//   {all: [step, [step, step], ...]}                 side by side; goes on when all are done
//   {bars: 1, time?}                                 the black edges, 0..1 (goes on at once)
//   {cam: {at, zoom?, time?, ease?, from?, fromZoom?, dx?, dy?}}     no time = a cut. ease: 'sweep' 'film' 'linear' 'in' 'out'
//   {follow: 'player' | actor, zoom?, time?, ahead?, dx?, dy?}       stays with it from now on
//   {say: [who, text, mood?], hold?, wait?}          paced like a subtitle; hold = extra seconds; wait: true = the player turns the page
//   {title: {big, small?, color?, time?}}            goes on at once. region: 'docks' fills in the name and the colour
//   {scene: name, params?, time?, melt?, cut?}       an illustrated scene (src/cinema/scenes); {scene: null, time?} back to the city
//   {set: {...}}                                     new params for the scene on screen
//   {look: {zoom?, x?, y?, time}}                    a camera move over the picture, x y 0..1 (goes on at once)
//   {dark: region | [bx, by], from: place}           holds lit blocks dark until ...
//   {power: region | [bx, by], from?: place}         ... the light comes in a wave. Pictures only: never changes the game
//   {spawn: {as, kind, at, a?, dx?, dy?, speed?, ...sim.spawn options}}     {remove: 'name'}
//   {standin: 'player'}                              a double of the player's car, for scenes before the game draws the real one
//   {drive: {car: 'player' | name, to: place | [places], speed?, stop?}, go: true}
//   {glide: {car, path: [places], speed?, wait?}, go: true}     moves an actor exactly along a line, for things that only have to look right
//   {flash: 0..1, time?} {shake: 0..1, time?} {fade: {color?, amount, time?}}
//   {sfx: name, vol?, at?} {music: {track?, sting?, region?, mix?, duck?}}
//   {weather: kind | null} {sun: 0..1 | null, time?}
//   {screen: name, data?}                            a page of the interface, e.g. the credits
//   {call: fn}                                       fn({sim, stage, lens, find, params})
import { REGIONS } from '../content/regions.js';
import { BLOCK, blockIndex, blockXY } from '../core/constants.js';
import { typeDelay } from '../ui/logic.js';
import { t } from '../i18n.js';
import { clamp, lerp } from './kit.js';

const DONE = () => true;
const MOST_WAVES = 4;       // the renderer draws no more at once

// How long a line stays when nobody presses anything: as long as it types, and then 15 letters a second or so
export function lineTime(text, slow = 1) {
    let typing = 0;
    for (let i = 0; i < text.length; i++) typing += typeDelay(text[i], text[i + 1]);
    return typing + (0.75 + text.length * 0.027) * slow;
}

const timer = (time, each) => {
    let s = 0;
    return (dt) => { s += dt; each?.(clamp(time > 0 ? s / time : 1), s); return s >= time; };
};

function regionBlocks(what) {
    if (Array.isArray(what)) return [blockIndex(...what)];
    const r = REGIONS.find((q) => q.id === what);
    return r ? [...r.story, ...r.side].map((b) => blockIndex(...b)) : [];
}

export const STEPS = {
    wait: (s) => timer(s.wait),

    all(s, x) {
        const list = s.all.map((q) => (Array.isArray(q) ? sequence(q, x) : make(q, x)));
        const done = list.map(() => false);
        return (dt) => { list.forEach((f, i) => { if (!done[i]) done[i] = f(dt); }); return done.every(Boolean); };
    },

    bars(s, x) { x.look.bars.go(s.bars, s.time ?? 0.6); return DONE; },

    cam(s, x) {
        const c = s.cam;
        const aim = x.aim(c.at, c);
        if (!aim) return DONE;
        x.lens.go(aim, { ...c, from: c.from ? x.aim(c.from, { dx: c.dx, dy: c.dy }) : null });
        return timer(c.time ?? 0);
    },
    follow(s, x) {
        const aim = x.aim(s.follow, { ahead: 0.3, ...s });
        if (!aim) return DONE;
        x.lens.go(aim, { zoom: s.zoom, time: s.time ?? 1.2, ease: s.ease, follow: true });
        return timer(s.time ?? 1.2);
    },

    say(s, x) {
        const [who, text, mood = 'calm'] = s.say;
        const words = t(text);
        const limit = s.wait ? 20 : lineTime(words, x.slow()) + (s.hold ?? 0);
        let age = 0;
        let over = false;
        return (dt) => {
            if (age === 0) {
                x.portrait(!x.stage.shows?.(who));
                x.stage.speak(who, mood, lineTime(words) - 0.6 - words.length * 0.02);
                x.audio.duck?.(0.6);
                x.talking = true;
                // The scene keeps its own time, so a line that never comes back can't hang it
                const p = x.ui.say?.({ who, text, mood, auto: !s.wait });
                p?.then?.(() => { over = true; });
            }
            age += Math.max(dt, 1e-6);
            if (!over && age < limit) return false;
            if (!over) x.ui.hush?.();
            x.stage.quiet();
            x.talking = false;
            x.audio.duck?.(0);
            return true;
        };
    },

    title(s, x) {
        const { region, ...card } = s.title;
        const r = REGIONS.find((q) => q.id === region);
        x.ui.title?.({ ...(r ? { big: r.name, color: r.key } : {}), ...card });
        return DONE;
    },

    scene(s, x) {
        if (!s.scene) { x.stage.hide({ time: s.time ?? 0.6 }); return timer(s.time ?? 0.6); }
        let ready = false;
        let asked = 0;
        // Nobody speaks before the picture has settled
        const clock = timer(s.time ?? (s.cut ? 0 : (s.melt ?? 0.6) * 0.8));
        return (dt) => {
            if (!asked) {
                const params = typeof s.params === 'function' ? s.params(x.params) : { ...s.params };
                if (x.gentle()) params.storm = false;
                Promise.resolve(x.stage.show(s.scene, params, s)).then(() => { ready = true; }, () => { ready = true; });
            }
            // Pictures that don't arrive in time are left out rather than waited for
            asked += Math.max(dt, 1e-6);
            return (ready || asked > 5) && clock(dt);
        };
    },
    set(s, x) { x.stage.set(s.set); return DONE; },
    look(s, x) { x.stage.push(s.look); return DONE; },

    dark(s, x) { holdDark(x, regionBlocks(s.dark), s.from ?? s.dark); return DONE; },
    power(s, x) {
        const sim = x.sim();
        if (!sim?.waves) return DONE;
        if (!x.dark.length) holdDark(x, regionBlocks(s.power), s.from ?? s.power);
        const at = s.from ? x.find(s.from) : null;
        for (const w of x.dark.splice(0)) { w.r = 0; if (at) { w.x = at.x; w.y = at.y; } }
        return DONE;
    },

    spawn(s, x) {
        const sim = x.sim();
        const { as, at, dx = 0, dy = 0, ...o } = s.spawn;
        const p = x.find(at);
        if (!sim?.spawn || !p) return DONE;
        x.actors.set(as, sim.spawn({ ghost: true, immortal: true, blind: true, own: 'film', ai: 'park', a: p.a ?? 0, ...o, x: p.x + dx, y: p.y + dy }));
        return DONE;
    },
    standin(s, x) {
        const sim = x.sim();
        const p = x.actor(s.standin);
        if (!sim?.spawn || !p) return DONE;
        // Two cars in one place push each other away, unless neither can be moved
        const was = p.fixed;
        p.fixed = true;
        x.after.push(() => { p.fixed = was; });
        x.actors.set('standin', sim.spawn({ kind: p.kind, x: p.x, y: p.y, a: p.a, paint1: p.paint1, paint2: p.paint2, ghost: true, fixed: true, immortal: true, blind: true, own: 'film', ai: 'park' }));
        return DONE;
    },
    remove(s, x) { x.dismiss(s.remove); return DONE; },
    drive(s, x) {
        const { car, to, speed = 160, stop = true, r } = s.drive;
        const who = x.actor(car);
        const list = (Array.isArray(to) && Array.isArray(to[0]) ? to : [to]).map((p) => x.find(p)).filter(Boolean);
        if (!who || !list.length) return DONE;
        const ai = { type: 'script', to: list.length > 1 ? list : list[0], speed, stop, ...(r ? { r } : {}) };
        who.ai = ai;
        let s2 = 0;
        // Stuck behind something? The scene goes on without it
        return (dt) => { s2 += dt; return !!ai.done || who.gone || who.ai !== ai || s2 > 9; };
    },

    glide(s, x) {
        const { car, path, speed = 100, wait = 0 } = s.glide;
        const who = x.actor(car);
        const pts = path.map((p) => x.find(p)).filter(Boolean).map((p) => ({ x: p.x, y: p.y }));
        if (!who || pts.length < 2) return DONE;
        const legs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, len: Math.hypot(p.x - pts[i].x, p.y - pts[i].y), turn: Math.atan2(p.y - pts[i].y, p.x - pts[i].x) }));
        const total = legs.reduce((n, l) => n + l.len, 0);
        let age = 0;
        const put = (dt) => {
            let d = clamp((age - wait) * speed, 0, total);
            const leg = legs.find((l) => (d <= l.len ? true : (d -= l.len, false))) ?? legs.at(-1);
            const k = Math.min(1, d / leg.len);
            who.x = lerp(leg.a.x, leg.b.x, k);
            who.y = lerp(leg.a.y, leg.b.y, k);
            const off = Math.atan2(Math.sin(leg.turn - who.a), Math.cos(leg.turn - who.a));
            who.a += dt > 0 ? off * Math.min(1, dt * 7) : off;
            who.vx = who.vy = who.speed = 0;
            who.cone.a = who.a;
            if (who.person) {
                const c = Math.cos(who.a), q = Math.sin(who.a);
                who.dir = Math.abs(c) > Math.abs(q) ? (c > 0 ? 'e' : 'w') : q > 0 ? 's' : 'n';
                who.phase = 1 + (age * speed / 9) % 4;
            }
        };
        put(0);
        return (dt) => { age += dt; put(dt); return (age - wait) * speed >= total; };
    },

    flash(s, x) { x.look.flash.set(s.flash); x.look.flash.go(0, s.time ?? 0.5); return DONE; },
    shake(s, x) { x.lens.shake(s.shake, s.time ?? 0.7); return DONE; },
    fade(s, x) {
        const { color = [0.03, 0.035, 0.07], amount, time = 0.5 } = s.fade;
        x.look.color = color;
        x.look.fade.go(amount, time);
        return timer(time);
    },

    sfx(s, x) { const p = s.at ? x.find(s.at) : null; x.audio.play?.(s.sfx, { vol: s.vol, rate: s.rate, ...(p ? { x: p.x, y: p.y } : {}) }); return DONE; },
    music(s, x) {
        const m = x.audio.music;
        const { track, sting, region, mix, duck } = s.music;
        if (track !== undefined) { m?.track?.(track); x.tuned = track !== null; }
        if (sting) m?.sting?.(sting);
        if (region) m?.region?.(region);
        if (mix) m?.mix?.(mix);
        if (duck !== undefined) x.audio.duck?.(duck);
        return DONE;
    },

    weather(s, x) { x.weather(s.weather); return DONE; },
    sun(s, x) {
        const from = x.sunNow;
        if (s.sun === null || !s.time) { x.sun(s.sun); return DONE; }
        return timer(s.time, (k) => x.sun(lerp(from, s.sun, k)));
    },

    screen(s, x) {
        let over = !x.ui.screen;
        let asked = false;
        return () => {
            if (!asked && !over) {
                asked = true;
                x.paged = true;
                Promise.resolve(x.ui.screen(s.screen, s.data ?? {})).then(() => { over = true; x.paged = false; }, () => { over = true; x.paged = false; });
            }
            return over;
        };
    },
    call(s, x) { s.call({ sim: x.sim(), stage: x.stage, lens: x.lens, find: x.find, params: x.params }); return DONE; },
};

// A block with a wave in it is dark wherever the wave has not been, so a wave that has not started yet holds it dark
function holdDark(x, blocks, from) {
    const sim = x.sim();
    if (!sim?.waves) return;
    const p = x.find(from) ?? centre(blocks[0]);
    const near = blocks.map((i) => ({ i, d: Math.hypot(centre(i).x - p.x, centre(i).y - p.y) })).sort((a, b) => a.d - b.d).slice(0, MOST_WAVES);
    for (let i = sim.waves.length - 1; i >= 0; i--) sim.waves.splice(i, 1);
    for (const { i } of near) { const w = { block: i, x: p.x, y: p.y, r: -400 }; sim.waves.push(w); x.dark.push(w); }
}
const centre = (i) => { const { bx, by } = blockXY(i ?? 0); return { x: (bx + 0.5) * BLOCK, y: (by + 0.5) * BLOCK }; };

export const KINDS = Object.keys(STEPS);
export const kindOf = (step) => KINDS.find((k) => k in step);

export function make(step, x) {
    const kind = kindOf(step);
    if (!kind) return DONE;
    // Said a line while a page of the interface is open, or broke in some other way: the film must go on
    let f;
    try { f = STEPS[kind](step, x); } catch (e) { x.broke(step, e); return DONE; }
    const safe = (dt) => { try { return f(dt); } catch (e) { x.broke(step, e); return true; } };
    if (!step.go) return safe;
    if (!safe(0)) x.loose.push(safe);
    return DONE;
}

export function sequence(steps, x) {
    let i = 0;
    let now = null;
    return (dt) => {
        while (i < steps.length) {
            now ??= make(steps[i], x);
            if (!now(dt)) return false;
            now = null;
            i++;
            dt = 0;
        }
        return true;
    };
}

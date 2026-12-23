// Everything meets here: one city, one simulation, one job engine, and the picture, sound and pages round them.
import { STEP, LIT, OPEN, blockXY, blockIndex, BLOCK, GRID } from '../core/constants.js';
import { buildWorld } from '../core/world/index.js';
import { createSim } from '../core/sim/index.js';
import { createMissions } from '../core/missions/index.js';
import { JOBS } from '../content/jobs/index.js';
import { REGIONS, regionOfBlock } from '../content/regions.js';
import { PAINTS, PAINT } from '../content/paints.js';
import VEHICLES from '../content/vehicles.json';
import { createRenderer } from '../render/index.js';
import { createUI } from '../ui/index.js';
import { createAudio } from '../audio/index.js';
import { createDirector } from '../cinema/index.js';
import { createControls } from './controls.js';
import { createCamera } from './camera.js';
import { createWeather } from './weather.js';
import { createView } from './view.js';
import { createEffects } from './effects.js';
import { drawMinimap, cityPicture } from './minimap.js';
import { loadGame, saveGame, loadSettings, saveSettings } from './save.js';

const TENSE = new Set(['race', 'outrun', 'boss', 'survive', 'escape', 'minspeed', 'escort']);
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

export async function createGame({ canvas, root, base }) {
    const q = new URLSearchParams(location.search);
    const settings = loadSettings();
    const ui = createUI(root, {
        settings,
        onSetting: (key, value, all) => { saveSettings(all); apply(key, value); },
        sound: (name) => audio.play(`ui_${name}`),
        talk: (who) => audio.talk(who),
        onPause: () => pause(), onMap: () => map(),
    });
    const audio = createAudio({ base: `${base}audio/` });
    const controls = createControls({ ui, onPause: () => pause(), onMap: () => map() });
    ui.loading(0.1);

    const renderer = createRenderer(canvas, { quality: ui.settings.quality === 'auto' ? 'high' : ui.settings.quality, auto: ui.settings.quality === 'auto' });
    function resize() {
        renderer.resize();
        document.documentElement.style.setProperty('--px', `${renderer.view.scale / (devicePixelRatio || 1)}px`);
    }
    addEventListener('resize', resize);
    resize();

    const json = (f) => fetch(`${base}art/${f}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    const [, cars, props] = await Promise.all([renderer.load(`${base}art/`), json('vehicles.json'), json('props.json')]);
    ui.loading(0.55);
    await wait(0);
    const frames = props.frames ?? {};
    const art = { paint: cars.paint ?? {}, count(_, kind) { const b = kind.replace(/_0$/, ''); let n = 0; while (frames[`${b}_${n}`]) n++; return n; } };

    const world = buildWorld(7);
    ui.loading(0.75);
    await wait(0);
    renderer.setWorld(world);
    ui.loading(0.9);
    const picture = cityPicture(world);
    const view = createView(world, art);
    const weather = createWeather();
    const camera = createCamera(world.bounds);

    let sim, missions, effects;
    let mode = 'load';       // 'load' | 'title' | 'play'
    let stopped = 0;         // >0 while a page is open over the game
    let time = 0;
    let acc = 0;
    let titleT = 0;
    let forced = null;       // weather asked for by a job or a scene
    let sun = null;
    let waypoint = null;
    let wayTrail = null;
    let wayT = 0;
    let failing = false;
    let sungFor = -1;

    function newSession(save) {
        sim = createSim(world, { seed: 5, steering: ui.settings.steering === 'classic' ? 'classic' : 'direct' });
        missions = createMissions({ sim, world, jobs: JOBS, save });
        effects = createEffects({ sim, missions, fx: renderer.fx, audio, camera, controls, world });
        director.attach?.({ sim, missions });
        renderer.fx.clear();
        camera.snap(sim.player);
        forced = null; sun = null; waypoint = null;
    }

    const director = createDirector({
        root, ui, audio, world, base, camera,
        get sim() { return sim; },
        setWeather: (kind) => { forced = kind; },
        setSun: (v) => { sun = v; },
    });
    newSession(loadGame());

    // --- settings ------------------------------------------------------------------
    function apply(key, value) {
        if (key === 'music' || key === 'sfx') audio.setVolumes({ music: ui.settings.music, sfx: ui.settings.sfx });
        if (key === 'steering' && sim) sim.opts.steering = value === 'classic' ? 'classic' : 'direct';
        if (key === 'quality') renderer.setQuality(value === 'auto' ? 'high' : value, value === 'auto');
    }
    apply('music');
    const unlock = () => audio.unlock();
    for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, unlock, { passive: true });

    // --- pages ----------------------------------------------------------------------
    async function page(name, data) {
        stopped += 1;
        audio.pause?.(true);
        try { return await ui.screen(name, data); } finally {
            stopped -= 1;
            if (!stopped) audio.pause?.(false);
        }
    }
    const free = () => mode === 'play' && !stopped && !failing && !director.active;

    async function pause(quiet) {
        if (!free() || (quiet && missions.state === 'talk')) return;
        const action = await page('pause', { job: !!missions.active && missions.state === 'play', garage: !missions.active && (missions.garage.cars.length > 1 || missions.garage.paints.length > 0), map: missions.lit > 0 });
        if (action.type === 'map') map();
        else if (action.type === 'garage') garage();
        else if (action.type === 'restart') { const id = missions.active?.id; if (id) { missions.abort(); missions.start(id); } }
        else if (action.type === 'quit') { store(); title(); }
    }

    const jobAt = new Map(JOBS.map((j) => [blockIndex(...j.block), j]));
    const prize = (j) => (j?.reward?.car ? VEHICLES[j.reward.car]?.name : j?.reward?.paint ? PAINT[j.reward.paint]?.name : undefined);
    async function map() {
        if (!free() || !missions.lit) return;
        missions.used?.('map');
        const blocks = world.blocks.map((b, i) => {
            const j = jobAt.get(i);
            return { state: sim.blocks[i], name: b.name, role: b.role, job: j?.title, reward: prize(j) };
        });
        const next = missions.next ? missions.next.block : null;
        const at = blockXY(sim.block);
        const action = await page('map', { blocks, here: [at.bx, at.by], next, waypoint: waypoint ? waypoint.block : null });
        if (action.type === 'waypoint' && !missions.active) {
            const i = action.index ?? blockIndex(...action.block);
            const spot = world.blocks[i].spots.job;
            const story = missions.next && blockIndex(...missions.next.block) === i;
            waypoint = story || waypoint?.i === i ? null : { i, block: action.block, x: spot.x, y: spot.y };
            wayT = 0;
        }
    }

    async function garage() {
        if (!free()) return;
        const g = missions.garage;
        const owned = PAINTS.filter((p) => p.id === 'factory' || g.paints.includes(p.id));
        const from = {};
        for (const j of JOBS) if (j.reward?.car) from[j.reward.car] = j.title;
        const paints = owned.map((p) => ({ ...p, color1: p.color1 ?? art.paint[g.car]?.[0] ?? '#e04a34', color2: p.color2 ?? art.paint[g.car]?.[1] ?? '#f7e4c0' }));
        audio.music.track('garage');
        const action = await page('garage', { owned: g.cars, paints, car: g.car, paint: g.paint ?? 'factory', from });
        audio.music.track(null);
        if (action.type !== 'drive') return;
        g.choose(action.car, action.paint === 'factory' ? null : action.paint);
        store();
    }

    function store() { saveGame(missions.save()); }

    async function title() {
        mode = 'title';
        titleT = 0;
        ui.hud.show(false);
        ui.hint(null);
        controls.active = false;
        audio.music.track('title');
        const save = loadGame();
        director.backdrop?.({ lit: regionsLit() });
        const action = await ui.screen('title', { save: !!save?.done.length });
        audio.unlock();
        if (action.type === 'continue' || (action.type === 'start' && save?.done.length)) {
            newSession(save);
            await director.backdrop?.(null);
            play();
        } else {
            saveGame(null);
            newSession(null);
            await ui.screen('welcome', {});
            await director.backdrop?.(null);
            await director.play('intro');
            play();
        }
    }
    const regionsLit = () => REGIONS.filter((r) => sim.blocks[blockIndex(...r.story.at(-1))] === LIT).length;

    function play() {
        mode = 'play';
        audio.music.track(null);
        camera.snap(sim.player);
        ui.hud.show(true);
    }

    // --- the job engine speaks -------------------------------------------------------
    const heard = {
        async say(e) {
            for (const l of e.lines) {
                audio.duck(0.6);
                await ui.say(l);
            }
            audio.duck(0);
            e.done?.();
        },
        async scene(e) { await director.play(e.id, e.params); e.done?.(); },
        async title(e) {
            if (e.kind === 'region') {
                const r = REGIONS.find((x) => x.id === e.region);
                audio.music.sting('region');
                if (director.has?.(`${e.region}_intro`)) await director.play(`${e.region}_intro`);
                else { ui.title({ big: r.name, color: r.key }); await wait(1.2); }
                e.done?.();
            } else ui.title({ big: e.big, small: e.small, time: 2.4 });
        },
        camera(e) { camera.look(e, e.done); if (!e.done) return; },
        hint(e) { ui.hint(e.id ? { id: e.id, dir: e.id === 'drive' ? hintDir() : undefined } : null); },
        bark(e) { ui.bark({ who: e.who, text: e.text, mood: e.mood, time: e.time }); },
        toast(e) { ui.toast(e.text); },
        weather(e) { forced = e.kind; },
        ability(e) { store(); void e; },
        async fail(e) {
            failing = true;
            audio.music.sting('fail');
            await wait(0.5);
            const what = await ui.fail({ reason: e.reason, tip: e.tries >= 3 ? e.tip : undefined });
            failing = false;
            if (what === 'leave') missions.abort(); else { missions.retry(); camera.snap(sim.player); }
        },
        start() { audio.music.sting('job'); },
        lit(e) {
            // The job may have switched the block on a little before its last line; one fanfare is enough
            if (sungFor !== e.block) audio.music.sting(e.region ? 'region' : 'lit');
            sungFor = e.block;
            waypoint = waypoint?.i === e.block ? null : waypoint;
        },
        async done(e) {
            store();
            const reward = e.reward ?? {};
            if (reward.car) { missions.garage.choose(reward.car, null); store(); }
            const b = world.blocks[e.block];
            const info = { title: e.title, block: blockXY(e.block), name: b.name, lit: e.lit, car: reward.car, paint: reward.paint ? PAINT[reward.paint] : undefined };
            info.block = [info.block.bx, info.block.by];
            if (reward.car) { const c = art.paint[reward.car]; if (c) info.paint = { color1: c[0], color2: c[1] }; }
            if (reward.car || reward.paint) { stopped += 1; await ui.done(info); stopped -= 1; } else ui.done(info);
        },
        save() { store(); },
        cut() { renderer.fx.clear(); },
        towed() { ui.toast('Back on the road'); },
        music(e) { audio.music.track(e.track); },
        retry() { renderer.fx.clear(); },
    };
    function hintDir() {
        const t = missions.trail;
        const p = sim.player;
        const g = t?.[Math.min(3, t.length - 1)] ?? { x: p.x + Math.cos(p.a) * 100, y: p.y + Math.sin(p.a) * 100 };
        const dx = g.x - p.x, dy = g.y - p.y;
        return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    }

    // --- one frame ---------------------------------------------------------------------
    let input = { mx: 0, my: 0 };
    let bot = null;

    function tick() {
        if (bot) { bot.update(STEP); sim.step(bot); } else sim.step(input);
        input.lights = input.pulse = false;
        missions.update(STEP);
        for (const e of sim.events) effects.sim(e);
        sim.events.length = 0;
        for (const e of missions.out.splice(0)) {
            effects.job(e);
            heard[e.type]?.(e);
        }
    }

    function hudState() {
        const p = sim.player;
        const h = missions.hud;
        const region = REGIONS[regionOfBlock(sim.block % GRID, Math.floor(sim.block / GRID))];
        const m = h.meter;
        const roam = missions.state === 'free';
        ui.hud.set({
            objective: roam && waypoint ? world.blocks[waypoint.i].name : h.objective, sub: roam && waypoint ? `${Math.round(Math.hypot(waypoint.x - p.x, waypoint.y - p.y) / 12)} m` : h.sub ?? '',
            timer: h.timer, progress: h.progress ?? (m ? { value: m.value, mark: m.mark, label: m.label, bad: m.bad } : null),
            boost: p.boost, boosting: p.boosting, health: p.health / p.maxHealth,
            lights: sim.abilities.lights ? p.lights : null, pulse: sim.abilities.pulse ? sim.pulse.ready : null,
            map: missions.lit > 0, region: region.id, police: sim.police,
        });
    }

    function sound(dt, fxState) {
        const p = sim.player;
        const region = REGIONS[regionOfBlock(sim.block % GRID, Math.floor(sim.block / GRID))];
        audio.listener.x = camera.view.x; audio.listener.y = camera.view.y;
        const still = director.active || missions.state === 'talk';
        audio.engine.set({ on: mode === 'play' && !stopped && !p.dead, speed: p.speed / p.spec.speed, load: Math.hypot(input.mx, input.my), boost: p.boosting, skid: fxState.skid, surface: fxState.surface, kind: p.kind, quiet: still });
        let siren = 0, sx = 0, sy = 0;
        for (const c of sim.cars) if (c.siren && !c.dead && !c.disabled) { const d = Math.hypot(c.x - p.x, c.y - p.y), k = Math.max(0, 1 - d / 900); if (k > siren) { siren = k; sx = c.x; sy = c.y; } }
        audio.siren(mode === 'play' ? siren : 0, sx, sy);
        audio.ambient(region.id, { rain: weather.out.rain, wind: Math.abs(weather.out.wind[0]), lit: fxState.powered });
        if (mode === 'play') {
            audio.music.region(region.id);
            const chase = sim.police.state === 'chase' || (missions.state === 'play' && TENSE.has(missions.stage?.do));
            audio.music.mix({ bed: 1, lit: fxState.powered ? 1 : 0, chase: chase ? 1 : 0 });
        }
        audio.update?.(dt);
    }

    let last = performance.now();
    function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        step(dt);
    }

    function step(dt) {
        time += dt;
        const paused = stopped > 0;
        controls.active = free() && !ui.blocking;
        const fresh = controls.read();
        input = { ...fresh, lights: fresh.lights || input.lights, pulse: fresh.pulse || input.pulse };
        director.update(dt);
        let fxState = { skid: 0, powered: false };
        if (!paused) {
            acc = Math.min(acc + dt, STEP * 5);
            while (acc >= STEP) { acc -= STEP; tick(); }
            fxState = effects.update(dt);
            renderer.fx.update(dt);
        }
        const region = REGIONS[regionOfBlock(sim.block % GRID, Math.floor(sim.block / GRID))];
        const struck = weather.update(dt, forced ?? region.weather, { sun });
        if (struck) audio.play('thunder');

        const p = sim.player;
        const v = renderer.view;
        if (mode === 'title') {
            titleT += dt;
            const c = world.blocks[blockIndex(1, 8)];
            camera.view.x = c.cx + Math.sin(titleT * 0.05) * 300;
            camera.view.y = c.cy + Math.cos(titleT * 0.037) * 240;
        } else if (!paused) {
            const goal = missions.goals.find((g) => Math.hypot(g.x - p.x, g.y - p.y) < 260);
            camera.update(dt, { x: p.x + p.vx * acc, y: p.y + p.vy * acc, vx: p.vx, vy: p.vy }, v, { shake: ui.settings.shake, focus: goal ?? null });
        }
        const over = director.view;
        const cam = over?.cam ?? camera.view;
        const bars = Math.max(over?.bars ?? 0, 0);
        const out = view.build(sim, missions, { time, dt, cam, weather: weather.out, title: mode === 'title', sun: sun ?? 0, size: v, behind: paused ? 0 : acc });
        if (missions.state === 'free' && waypoint && mode === 'play') {
            wayT -= dt;
            if (wayT <= 0) { wayT = 0.6; const pts = sim.path(p.x, p.y, waypoint.x, waypoint.y); wayTrail = pts ? [{ x: p.x, y: p.y }, ...pts].slice(0, 40) : null; }
            out.trail = wayTrail && wayTrail.length > 1 ? wayTrail : null;
            if (Math.hypot(waypoint.x - p.x, waypoint.y - p.y) < 60) waypoint = null;
        }
        out.bars = bars;
        out.fade = over?.fade ?? null;
        out.flash = ui.settings.reducedFlash ? 0 : over?.flash ?? 0;
        if (ui.settings.reducedFlash) out.weather = { ...out.weather, lightning: 0 };
        if (!director.covers) renderer.draw(out);
        if (mode === 'play') {
            hudState();
            ui.hud.show(!director.active && missions.state !== 'talk');
            ui.minimap((ctx, r) => drawMinimap(ctx, r, { picture, sim, missions, waypoint, time }));
        }
        sound(dt, fxState);
        if (sim.block !== lastBlock) entered();
    }

    // A small sign when you cross into another block
    let lastBlock = -1;
    function entered() {
        lastBlock = sim.block;
        if (mode !== 'play' || missions.active || missions.lit < 2) return;
        if (sim.blocks[sim.block] >= OPEN) ui.toast(world.blocks[sim.block].name);
    }

    const game = {
        ui, audio, renderer, world, view, director, camera, controls,
        get sim() { return sim; }, get missions() { return missions; }, get mode() { return mode; }, get time() { return time; },
        set bot(b) { bot = b; }, get bot() { return bot; },
        title, play, step, newSession, map, garage, pause,
        // For looking at things while building the game: ?at=neon:7,1&lit=1
        async jump(id, { lit = true } = {}) {
            const { litBefore } = await import('../core/missions/rules.js');
            const job = JOBS.find((j) => j.id === id);
            const before = [...litBefore(blockIndex(...job.block))].map((b) => jobAt.get(b)?.id).filter(Boolean);
            newSession({ v: 1, done: lit ? before : [], used: ['drive', 'boost'], cars: ['wren'], paints: [], car: 'wren', paint: null, regions: [], called: [] });
            const ring = world.blocks[blockIndex(...job.block)].spots[typeof job.ring === 'string' ? job.ring : 'job'];
            if (ring && !job.start) sim.setPlayer('wren', { x: ring.x, y: ring.y, a: ring.a });
            play();
            missions.start(id);
        },
    };
    ui.loading(null);
    requestAnimationFrame((t) => { last = t; frame(t); });
    if (q.get('job')) game.jump(q.get('job'));
    else title();
    void BLOCK;
    return game;
}

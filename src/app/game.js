// Everything meets here: the streets, the insides of banks, the story, and the picture, sound and pages round them.
//
//   'title'    a film behind the menu
//   'city'     you drive; the campaign says where to
//   'foot'     you are inside somewhere; the city waits until you come out
//   'classic'  no story: one run, as much money as you can bring home (classic.js)
import { STEP, centre } from '../core/constants.js';
import { createCity } from '../core/city/city.js';
import { createCitySim, RULES } from '../core/city/sim.js';
import { createFootSim } from '../core/foot/sim.js';
import { createCampaign } from '../story/campaign.js';
import { CHAPTERS } from '../content/story/index.js';
import { PLACE_INFO, SIDE } from '../content/places.js';
import { ROOMS } from '../content/rooms/index.js';
import { PLANS } from '../content/rooms/prison.js';
import { REGIONS, REGION } from '../content/regions.js';
import { PAINTS, PAINT } from '../content/paints.js';
import { UPGRADES, perksOf } from '../content/upgrades.js';
import { CARS } from '../content/cars.js';
import { createRenderer } from '../gfx/renderer.js';
import { K, createArt, createCityWorld } from '../gfx/world.js';
import { createRoomWorld } from '../gfx/interior.js';
import { createUI } from '../ui/index.js';
import { money } from '../ui/logic.js';
import { createAudio } from '../audio/index.js';
import { createDirector } from '../film/index.js';
import { t } from '../i18n.js';
import { createCityView, regionAt } from './cityView.js';
import { createFootView, footTarget } from './footView.js';
import { createCityFx } from './cityFx.js';
import { createFootFx } from './footFx.js';
import { createControls } from './controls.js';
import { createCamera } from './camera.js';
import { createWeather } from './weather.js';
import { createClassic } from './classic.js';
import { drawMinimap, cityPicture } from './minimap.js';
import { loadGame, saveGame, loadSettings, saveSettings } from './save.js';

const CLOSED_FOR = 420;                 // seconds until a robbed bank has money again
const SPRAY = 100;                      // for each star
const QUIET = 1.3;                      // what the money is worth when nobody saw you
const LEARNT = ['drive', 'fast', 'walk', 'act', 'run', 'map', 'bomb', 'gun'];
// Art pixels from the top of the screen to the bottom. A phone looks at a smaller piece of the city
const small = () => Math.min(innerWidth, innerHeight) < 500;
// How much of the world is on the screen, in art pixels from top to bottom. A phone held upright must not lose the sides.
const atLeast = (wide) => (wide * innerHeight) / innerWidth;
const cityHeight = () => Math.max(small() ? 360 : 480, atLeast(small() ? 270 : 420)), roomHeight = (room) => Math.max((room.height ?? 340) * (small() ? 0.82 : 1), atLeast(small() ? 190 : 260));
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const px = (p) => ({ x: centre(p.x), y: centre(p.y) });
const fresh = () => ({ bank: 0, cars: ['estate'], car: 'estate', paint: 'factory', up: {}, gun: false, jobs: {}, used: [], open: ['old'], flags: [], played: 0, memory: {} });

export async function createGame({ canvas, root, base }) {
    const q = new URLSearchParams(location.search);
    const ui = createUI(root, {
        settings: loadSettings(),
        onSetting: (key, value, all) => { saveSettings(all); apply(key); },
        sound: (name) => audio.play(`ui_${name}`),
        onPause: () => pause(), onMap: () => map(),
    });
    const audio = createAudio({ base: `${base}audio/` });
    const controls = createControls({ ui, onPause: (quiet) => pause(quiet), onMap: () => map() });
    ui.loading(0.1);
    await Promise.all([wait(0), document.fonts?.ready]);

    const auto = ui.settings.quality === 'auto', renderer = createRenderer(canvas, { quality: auto ? 'high' : ui.settings.quality, auto });
    ui.loading(0.3);
    await wait(0);
    const city0 = createCity(), art = createArt(renderer);
    const world = createCityWorld(city0, art);
    ui.loading(0.9);
    await wait(0);
    const picture = cityPicture(city0);
    const cityView = createCityView(art), footView = createFootView(art);
    const camera = createCamera(), weather = createWeather();

    let mode = 'load', session = 0, stopped = 0, time = 0, acc = 0;
    let me = fresh(), city = null, campaign = null, foot = null, room = null, visit = null, inside = null;     // inside: the picture of the room
    let perks = perksOf(), cityPerks = {};
    let forced = null, sun = null, pace = 1, waypoint = null, goalNow = null;
    let check = null;           // where the story goes on from: {chapter, step, snap}
    let teaching = null, bot = null, tail = null;
    let ending = false;         // somebody has been caught, or is on the way out of a door
    let speaking = 0, bars = 0; // somebody has the word inside a building: black bars, and nobody moves
    let news = [], newsAt = 0;  // short messages wait until there is nobody talking
    const shade = { v: 1, to: 0, speed: 2 };

    const units = () => (mode === 'foot' ? 1 : K);
    const onScreen = (o, z = 0) => renderer.toScreen(o.x * units(), o.y * units(), z);
    const pop = (x, y, text, tone) => { const [a, b] = onScreen({ x, y }, 18); ui.hud.pop(text, a, b, tone); };
    const cityFx = createCityFx({ fx: renderer.fx, audio, camera, controls, pop });
    const footFx = createFootFx({ fx: renderer.fx, audio, camera, controls, pop, say: roomSays });
    const director = createDirector({ root, ui, audio, subs: ui.subs });
    const classic = createClassic({ city: city0, ui, audio, camera, renderer, cityFx, controls, pop, fade, page, picture, quit: () => title(), snapped: () => { showCity(); } });

    function resize() { renderer.height = mode === 'foot' && room ? roomHeight(room) : cityHeight(); renderer.resize(); }
    addEventListener('resize', resize);
    function showCity() {
        renderer.setWorld(world); renderer.fx.k = K; renderer.fx.clear(); resize();
        camera.setBounds(city0.bounds);
    }
    showCity();

    // The screen goes dark and comes back; done when it is there
    function fade(to, seconds = 0.35) { shade.to = to; shade.speed = 1 / seconds; return wait(seconds + 0.03); }

    // ---------------------------------------------------------------- what is yours
    const closed = () => REGIONS.map((r) => r.id).filter((id) => !me.open.includes(id));
    const carNow = () => me.loan ?? me.car;
    const paintOf = () => { const p = PAINT[me.paint]; return p?.color1 && !me.loan ? [p.color1, p.color2] : null; };
    function applyPerks() {
        perks = perksOf(me.up, carNow());
        Object.assign(cityPerks, perks.city);
        city.player.kind = carNow();
        city.paint = paintOf();
        city.maxHearts = 3 + perks.city.hearts;
        city.maxBombs = 2 + perks.city.bombs;
        city.hearts = Math.min(city.hearts, city.maxHearts);
    }
    function refit() { city.hearts = city.maxHearts; city.bombs = Math.max(city.bombs, perks.city.bombs); city.nitro = 1; }
    function countMoney() {
        if (city.cash <= 0) return;
        me.bank += city.cash;
        const p = city.player;
        pop(p.x, p.y, `${money(city.cash)}`, 'gold');
        audio.play('cash');
        city.cash = 0;
        store();
    }
    function store() { saveGame({ me, check: campaign.state === 'free' ? { chapter: campaign.index, step: 0, snap: snap() } : check }); }

    const snap = () => {
        const p = city.player;
        return { x: p.cx, y: p.cy, dir: city.parked ? 0 : p.dir, stars: city.stars, floor: city.floor, cash: city.cash, bombs: city.bombs };
    };
    function restore(s, { half = false } = {}) {
        city.clearRoads();
        city.moveTo({ x: s.x, y: s.y, dir: s.dir });
        Object.assign(city, { busted: false, bars: 0, safe: 2.5, bombs: Math.max(s.bombs, perks.city.bombs), cash: half ? Math.floor(Math.min(city.cash, s.cash) / 20) * 10 : s.cash, noPatrols: false, slow: pace });
        city.items = city.items.filter((i) => !i.own);
        refit();
        if (s.stars) { city.floor = s.floor ?? 0; city.setStars(s.stars); }
        renderer.fx.clear();
        camera.snap(city.player);
    }

    function newSession(save) {
        session++;
        me = { ...fresh(), ...save?.me };
        perks = perksOf(me.up, carNow());
        cityPerks = { ...perks.city };
        const home = { x: city0.places.home.x, y: city0.places.home.y, dir: 0 };
        city = createCitySim(city0, { seed: 1 + Math.floor(Math.random() * 1e6), closed: closed(), start: home, car: carNow(), perks: cityPerks });
        city.moveTo(home);
        applyPerks(); refit();
        cityFx.attach(city);
        const c = save?.check ?? { chapter: 0, step: 0, snap: null };
        campaign = createCampaign({ chapters: CHAPTERS, host, at: c.chapter, step: c.step });
        check = c;
        foot = room = visit = inside = null; ending = false; speaking = 0; waypoint = null; forced = null; sun = null; pace = 1; tail = null; stopped = 0; news = [];
        if (c.snap) restore(c.snap);
        mode = 'city';
        showCity(); camera.snap(city.player);
        ui.foot(false); ui.hud.reset();
    }

    // ---------------------------------------------------------------- what the story can ask for
    const alive = (s) => s === session;
    const tell = (text) => news.push(text);
    const host = {
        get sim() { return city; },
        goal(g) {
            goalNow = g;
            if (!g) { city.setGoal(null); return; }
            waypoint = null;
            if (city.goal?.x !== g.x || city.goal?.y !== g.y) city.setGoal({ x: g.x, y: g.y });
        },
        checkpoint(chapter, step) { check = { chapter, step, snap: snap() }; store(); },
        async film(id, params) {
            const s = session;
            hintOff(); ui.hushBark();
            if (shade.v < 1) await fade(1, 0.35);
            if (!alive(s)) return false;
            await director.play(id, params);
            if (!alive(s)) return false;
            shade.v = 1; fade(0, 0.7);
            return true;
        },
        // The name of the chapter, on black
        async chapter(ch) {
            if (!ch.title) return true;
            const s = session;
            hintOff(); ui.hushBark();
            await fade(1, 0.5);
            if (!alive(s)) return false;
            audio.music.sting('job');
            ui.subs.card(t(ch.title), t('Chapter {n}', { n: campaign.index + 1 }));
            await wait(2.6);
            ui.subs.card(null);
            if (!ch.steps.find((q2) => q2.film || q2.drive || q2.heist).film) fade(0, 0.6);
            return alive(s);
        },
        async heist(s) {
            const mine = session, r = await enter(s.heist, s);
            if (!alive(mine)) return false;
            if (!r) { campaign.abandon(); return false; }
            return true;
        },
        open(list) {
            const more = list.filter((id) => !me.open.includes(id));
            me.open.push(...more); city.setClosed(closed());
            for (const id of more) tell(t('The road to {place} is open', { place: t(REGION[id].name) }));
        },
        close(list) { me.open = me.open.filter((id) => !list.includes(id)); city.setClosed(closed()); },
        car(kind) { me.loan = kind; applyPerks(); refit(); },
        pay(n, to) { me.bank = Math.max(0, me.bank - n); tell(t('{n} for {who}', { n: money(n), who: t(to) })); },
        earn(n) { me.bank += n; const p = city.player; pop(p.x, p.y, `+${money(n)}`, 'gold'); audio.play('cash'); },
        give(g) {
            if (g.car && !me.cars.includes(g.car)) { me.cars.push(g.car); me.car = g.car; me.paint = 'factory'; me.loan = null; }
            if (g.gun) me.gun = true;
            if (g.up) me.up[g.up] = Math.max(1, me.up[g.up] ?? 0);
            applyPerks(); refit();
        },
        place(id) { const p = city0.places[id]; city.clearRoads(); city.moveTo({ x: p.x, y: p.y, dir: 0 }); refit(); renderer.fx.clear(); camera.snap(city.player); },
        weather(k) { forced = k; },
        sun(v) { sun = v; },
        pace(v) { pace = v; city.slow = v; },
        music(name) { audio.music.track(name); },
        bark(who, text) { ui.bark({ who, text }); audio.play('radio', { vol: 0.5 }); },
        toast: (text) => tell(t(text)),
        flag(f) { if (!me.flags.includes(f)) me.flags.push(f); },
        event(kind) { audio.play(kind === 'check' ? 'checkpoint' : 'learnt'); },
        stage(s) { if (s.hint) lesson(s.hint); if (s.say) host.bark(...s.say); },
        async fail(reason, tip) {
            const s = session;
            hintOff();
            audio.music.sting('fail');
            await wait(0.7);
            const what = await ui.fail({ reason, tip });
            if (!alive(s)) return;
            await fade(1, 0.25);
            restore(check.snap, { half: city.busted });
            fade(0, 0.35);
            if (what === 'leave') { city.setStars(0); campaign.abandon(); } else campaign.retry();
        },
        finished() { check = { chapter: campaign.index, step: 0, snap: snap() }; store(); },
    };

    // ---------------------------------------------------------------- going in and coming out
    // Resolves with what you brought, or null if you gave up. o.then: rooms that follow without going out in between
    function enter(id, o = {}) {
        return new Promise((resolve) => {
            (async () => {
                const s = session;
                ending = true;
                hintOff();
                audio.play('door');
                if (shade.v < 1) await fade(1, 0.4);
                if (!alive(s)) return;
                visit = { id, o, resolve, tries: 0, then: o.then ?? [], cash: 0 };
                openRoom();
                fade(0, 0.45);
            })();
        });
    }
    function openRoom() {
        const { id, o } = visit;
        room = ROOMS[id];
        me.memory[id] ??= {};
        foot = createFootSim(room, { seed: 1 + Math.floor(Math.random() * 1e6), perks: { ...perks.foot }, gun: room.gun ?? o.gun ?? me.gun, ammo: 6, look: o.look, memory: room.remembers ? me.memory[id] : {} });
        inside = createRoomWorld(room, foot.map);
        mode = 'foot';
        renderer.setWorld(inside); renderer.fx.k = 1; renderer.fx.clear(); resize();
        camera.setBounds({ x0: -30, y0: -30, x1: foot.map.W + 30, y1: foot.map.H + 24 });
        camera.snap(foot.player);
        footFx.attach(foot);
        ui.foot(true);
        ending = false; speaking = 0;
        if (room.name && !visit.tries) ui.title({ big: room.name, small: room.sub, time: 2.6 });
    }
    async function closeRoom(result) {
        const s = session, v = visit;
        ending = true;
        hintOff();
        await fade(1, 0.4);
        if (!alive(s)) return;
        foot = room = visit = inside = null;
        mode = 'city';
        showCity(); camera.snap(city.player);
        ui.foot(false);
        ending = false;
        fade(0, 0.4);
        if (result) {
            const stars = v.o.stars ?? (result.police ? 3 : result.alarm ? 2 : 0);
            if (stars) city.setStars(stars);
        }
        v.resolve(result);
    }
    // Out of the door with the bags
    async function done() {
        const d = foot.done, v = visit, clean = !foot.alarm, take = d.cash + d.loot, total = Math.round((clean && take ? take * QUIET : take) / 10) * 10;
        const r = { ...d, alarm: !!foot.alarm, police: foot.police === 0, total };
        if (take > 0 && !room.noTally) {
            city.cash += total;
            const rows = [];
            if (d.cash) rows.push(['Cash', money(d.cash)]);
            if (d.bags) rows.push([d.bags === 1 ? '1 bag' : t('{n} bags', { n: d.bags }), money(d.loot)]);
            if (clean) rows.push(['Nobody noticed', `+${money(total - take)}`, 'gold']);
            if (d.kills) rows.push(['Guards shot', String(d.kills), 'red']);
            const s = session;
            setTimeout(() => { if (alive(s) && mode === 'city' && !director.active) ui.tally({ title: clean ? 'Clean away' : 'Got away', rows, total: money(total) }); }, 700);
        }
        const j = me.jobs[v.id] ??= { n: 0, best: 0, clean: false };
        j.n++; j.best = Math.max(j.best, total); j.clean ||= clean; j.at = me.played;
        if (v.then.length) {
            const s = session;
            ending = true;
            await fade(1, 0.4);
            if (!alive(s)) return;
            v.id = v.then.shift(); v.tries = 0;
            openRoom();
            fade(0, 0.45);
            return;
        }
        closeRoom(r);
    }
    async function caught() {
        const s = session;
        ending = true;
        hintOff();
        audio.music.sting('fail');
        await wait(1);
        if (!alive(s)) return;
        visit.tries++;
        const what = await ui.fail({ reason: foot.why ?? room.caught ?? 'They got you.', tip: visit.tries > 1 ? room.tip : undefined, leave: room.noLeave ? false : 'Leave the job' });
        if (!alive(s)) return;
        if (what === 'leave') { closeRoom(null); return; }
        await fade(1, 0.25);
        if (!alive(s)) return;
        openRoom();
        fade(0, 0.35);
    }
    async function talk(lines) {
        const s = session;
        hintOff(); ui.hushBark();
        speaking++;
        audio.duck(0.5);
        for (const [who, text] of lines) { if (!alive(s)) return false; await ui.speak({ who, text }); }
        if (!alive(s)) return false;
        audio.duck(0);
        speaking--;
        return true;
    }
    // Rooms can talk too: {type: 'bark' | 'toast'} goes past, {type: 'say', lines} stops the clock, {type: 'cut'} happens in the dark
    async function roomSays(e) {
        const s = session;
        if (e.type === 'bark') ui.bark({ who: e.who, text: e.text });
        else if (e.type === 'toast') ui.toast(t(e.text));
        else if (e.type === 'cut') {
            stopped++;
            hintOff();
            await fade(1, 0.35);
            if (e.lines && alive(s)) await talk(e.lines);
            if (!alive(s)) return;
            e.then?.();
            camera.snap(foot.player);
            stopped--;
            await wait(0.25);
            fade(0, 0.4);
        } else if (await talk(e.lines)) e.then?.();
    }

    // ---------------------------------------------------------------- settings
    function apply(key) {
        if (key === 'music' || key === 'sfx') audio.setVolumes({ music: ui.settings.music, sfx: ui.settings.sfx });
        if (key === 'quality') renderer.setQuality(ui.settings.quality === 'auto' ? 'high' : ui.settings.quality, ui.settings.quality === 'auto');
    }
    apply('music');
    for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => audio.unlock(), { passive: true });

    // ---------------------------------------------------------------- pages
    async function page(name, data) {
        const s = session;
        stopped++;
        audio.pause(true);
        try { return await ui.screen(name, data); } finally { if (alive(s)) stopped--; audio.pause(false); }
    }
    const free = () => ['city', 'foot', 'classic'].includes(mode) && !stopped && !ending && !speaking && !ui.blocking && !director.active && shade.to === 0 && (mode !== 'city' || campaign.state !== 'busy');

    async function pause() {
        if (!free()) return;
        if (mode === 'classic') { const a = await page('pause', { map: true, restart: true, classic: true }); if (a.type === 'map') map(); else if (a.type === 'restart') classic.restart(); else if (a.type === 'quit') classic.leave(); return; }
        const indoors = mode === 'foot';
        const a = await page('pause', { map: !indoors, plans: indoors && !!room.plans, restart: indoors || campaign.state === 'play', leave: indoors ? !room.noLeave : campaign.state === 'play' && !!campaign.chapter?.start });
        if (a.type === 'map') map();
        else if (a.type === 'quit') { if (!indoors && campaign.state === 'free') store(); title(); } else if (a.type === 'restart') {
            if (indoors) { ending = true; await fade(1, 0.25); openRoom(); fade(0, 0.35); } else { await fade(1, 0.25); restore(check.snap); campaign.retry(); fade(0, 0.35); }
        } else if (a.type === 'leave') { if (indoors) closeRoom(null); else { city.setStars(0); campaign.abandon(); } }
    }

    const job = (id) => me.jobs[SIDE[id]?.rooms.at(-1)];
    const districts = (open) => REGIONS.map((r) => ({ id: r.id, name: r.name, open: open.includes(r.id), x: r.rx / 3, y: r.ry / 3 }));
    async function map() {
        if (!free()) return;
        if (mode === 'classic') { await page('map', { picture, ...classic.map(), districts: districts(REGIONS.map((r) => r.id)) }); return; }
        if (mode === 'foot') { if (room.plans) await page('plans', { plans: PLANS, memory: foot.memory, pack: foot.pack, uniform: foot.disguise, card: foot.keys.has('red') }); return; }
        const p = city.player, W = city0.bounds.x1, next = campaign.next?.start ?? goalNow?.id;
        if (teaching === 'map') learnt('map');
        const places = Object.values(city0.places).filter((q2) => me.open.includes(q2.region) && PLACE_INFO[q2.id]).map((q2) => {
            const info = PLACE_INFO[q2.id], isNext = q2.id === next, best = job(q2.id), rich = SIDE[q2.id] && ready(q2.id);
            if (!isNext && SIDE[q2.id] && !known(q2.id)) return null;
            if (info.hidden && !isNext && !me.flags.includes(q2.id)) return null;
            const kind = isNext ? 'story' : SIDE[q2.id] ? (rich ? 'bank' : 'done') : info.kind;
            const text = isNext ? campaign.next?.hook ?? campaign.hud.objective : SIDE[q2.id] ? (rich ? (best ? t('Your best: {n}', { n: money(best.best) }) : 'Nobody has robbed this one yet.') : 'Still counting what you left. Come back later.') : info.text;
            return { id: q2.id, name: info.name, text, kind, district: REGION[q2.region].name, x: centre(q2.x) / W, y: centre(q2.y) / W };
        }).filter(Boolean);
        const robbed = Object.keys(SIDE).filter((id) => job(id)).length;
        const a = await page('map', {
            picture, here: { x: p.x / W, y: p.y / W, a: p.a }, places, next: places.some((q2) => q2.id === next) ? next : undefined, course: waypoint, districts: districts(me.open), choose: campaign.state === 'free',
            lines: [['At home', money(me.bank)], ['On you', money(city.cash)], ['Side jobs', `${robbed} / ${Object.keys(SIDE).length}`]],
        });
        if (a.type !== 'waypoint' || campaign.state !== 'free') return;
        if (a.id === campaign.next?.start) { waypoint = null; campaign.aim(); } else { waypoint = a.id; goalNow = city0.places[a.id]; city.setGoal({ x: goalNow.x, y: goalNow.y }); }
    }

    const upgrades = () => UPGRADES.filter((u) => u.id !== 'hush' || me.gun).map((u) => ({ id: u.id, on: u.on, icon: u.icon, name: u.name, text: u.text, level: me.up[u.id] ?? 0, max: u.price.length, price: u.price[me.up[u.id] ?? 0] ?? null }));
    async function garage() {
        audio.music.track('garage');
        for (;;) {
            const list = Object.keys(CARS).filter((id) => !CARS[id].hidden).map((id) => {
                const c = CARS[id], p = perksOf(me.up, id).city;
                return { id, name: c.name, line: c.line, note: c.note, price: c.price ?? null, open: !c.region || me.open.includes(c.region), district: c.region && REGION[c.region].name, owned: me.cars.includes(id), engine: (p.engine - 0.88) / 0.36, hearts: (3 + p.hearts) / 8, tank: p.tank / 2.9 };
            });
            const a = await page('garage', { cars: list, paints: PAINTS, car: me.car, paint: me.paint, cash: me.bank });
            if (a.type === 'drive') { me.car = a.car; me.paint = a.paint; applyPerks(); refit(); store(); break; }
            if (a.type === 'buy') { me.bank -= CARS[a.car].price; me.cars.push(a.car); me.car = a.car; me.paint = 'factory'; applyPerks(); refit(); store(); audio.play('reward'); continue; }
            if (a.type !== 'shop') break;
            await page('shop', {
                items: upgrades(), cash: me.bank,
                buy(id) {
                    const u = upgrades().find((x) => x.id === id);
                    if (u.price === null || u.price > me.bank) return null;
                    me.bank -= u.price; me.up[id] = u.level + 1;
                    applyPerks(); refit(); store();
                    return { items: upgrades(), cash: me.bank };
                },
            });
        }
        audio.music.track(null);
    }

    async function title() {
        session++;
        const s = session;
        ui.clear(); director.stop();
        mode = 'title'; stopped = 0; ending = false; speaking = 0;
        hintOff();
        ui.hud.show(false); ui.foot(false);
        audio.duck(0);
        const save = loadGame();
        director.backdrop('title');
        shade.v = 1; fade(0, 0.8);
        audio.music.track('title');
        const a = await ui.screen('title', { save: !!save, runs: classic.runs() });
        if (!alive(s)) return;
        audio.unlock();
        await fade(1, 0.5);
        director.backdrop(null);
        audio.music.track(null);
        if (a.type === 'classic') { session++; mode = 'classic'; showCity(); classic.start(); fade(0, 0.5); return; }
        if (a.type === 'new') saveGame(null);
        const from = a.type === 'new' ? null : save;
        newSession(from);
        if (from) fade(0, 0.5);
        campaign.resume();
    }

    // ---------------------------------------------------------------- learning by doing
    function lesson(id, more = {}) {
        if (me.used.includes(id) || teaching) return;
        teaching = id;
        ui.hint({ id, ...more }).then((ok) => { if (ok) { if (!me.used.includes(id)) me.used.push(id); } if (teaching === id) teaching = null; });
    }
    function learnt(id) { if (!me.used.includes(id)) me.used.push(id); hintOff(); }
    function hintOff() { if (teaching) { teaching = null; ui.hint(null); } }
    function lessons() {
        if (mode === 'city') {
            const p = city.player;
            if (city.stopped && campaign.state !== 'busy') lesson('drive', { text: 'Drive off' });
            else if (city.stars > 0 && city.bombs > 0 && city.cops.some((c) => !c.dead && Math.hypot(c.x - p.x, c.y - p.y) < 220)) lesson('bomb');
            else if (me.played > 16 && city.nitro > 0.7 && p.moving) lesson('fast');
            else if (me.used.includes('fast') && campaign.state === 'free' && campaign.index > 1) lesson('map');
            if (teaching === 'drive' && !city.stopped) hintOff();
            return;
        }
        if (mode !== 'foot' || foot.time < 0.4) return;
        lesson('walk');
        if (foot.prompt && !foot.prompt.quiet) lesson('act');
        else if (foot.time > 9 || foot.alarm) lesson('run');
        if (foot.gun && foot.alarm) lesson('gun');
    }

    // ---------------------------------------------------------------- places you can stop at on your own account
    const over = (id) => CHAPTERS.findIndex((c) => c.id === id) < campaign.index;
    const known = (id) => !SIDE[id].after || over(SIDE[id].after);
    const ready = (id) => { if (!known(id)) return false; const j = job(id); return !j || me.played - (j.at ?? -1e9) > CLOSED_FOR; };
    // What E would do where the car stands
    function offer() {
        const at = city.parked;
        if (!at || campaign.state === 'busy') return null;
        const info = PLACE_INFO[at.id];
        if (info?.kind === 'spray') return city.stars ? { text: t('Respray, {n}', { n: money(city.stars * SPRAY) }), go: respray } : null;
        if (city.stars > 0) return null;
        if (campaign.next?.start === at.id) return { text: 'Go on', go: () => campaign.begin() };
        if (info?.kind === 'garage') return { text: 'Garage', go: garage };
        if (SIDE[at.id] && campaign.state === 'free' && known(at.id)) return ready(at.id) ? { text: SIDE[at.id].text ?? 'Rob it', go: () => side(at.id) } : { text: 'Still closed', go: () => audio.play('ui_no') };
        return null;
    }
    function respray() {
        const cost = city.stars * SPRAY;
        if (city.cash + me.bank < cost) { audio.play('ui_no'); ui.toast(t('Not enough money')); return; }
        const c = Math.min(city.cash, cost);
        city.cash -= c; me.bank -= cost - c;
        city.clearRoads();
        audio.play('spray');
        const p = city.player;
        for (let i = 0; i < 4; i++) renderer.fx.emit('smoke', p.x, p.y, { n: 5, z: 6 });
        const list = PAINTS.filter((x) => x.color1 && x.id !== me.paint);
        if (!me.loan) { me.paint = list[Math.floor(Math.random() * list.length)].id; city.paint = paintOf(); }
        ui.toast(t('Nobody knows you now'));
    }
    async function side(id) {
        const [first, ...then] = SIDE[id].rooms, r = await enter(first, { then });
        if (r) store();
    }
    async function busted() {
        const s = session;
        ending = true;
        audio.music.sting('fail');
        await wait(0.8);
        const lost = Math.ceil(city.cash / 2);
        await ui.fail({ reason: 'Busted.', tip: lost ? t('They kept {n} of what you had on you.', { n: money(lost) }) : undefined, leave: false });
        if (!alive(s)) return;
        await fade(1, 0.3);
        const g = city0.places.garage;
        restore({ x: g.x, y: g.y, dir: 0, stars: 0, cash: city.cash - lost, bombs: 0 });
        ending = false;
        campaign.aim();
        store();
        fade(0, 0.4);
    }

    // ---------------------------------------------------------------- one tick
    let input = { press: [], held: -1, mx: 0, my: 0, codes: [] };
    function tickCity(first) {
        const quiet = campaign.state === 'busy' || ending || stopped > 0 || director.active;
        if (quiet && city.stars > 0 && !city.busted) return;        // nobody arrests you while a film is on
        const i = quiet ? {} : bot ? bot() : { press: first ? input.press : [], held: input.held, boost: input.fast, item: first && input.gun };
        if (!quiet && first && (bot ? bot.act?.() : input.act)) { const o = offer(); if (o) { o.go(); return; } }
        city.step(i);
        for (const e of city.events.splice(0)) {
            cityFx.event(e);
            if (e.type === 'busted') { if (campaign.state === 'play') campaign.fail('Busted.', campaign.target?.spec?.tip); else busted(); continue; }
            if (e.type === 'bay') arrived(e.place);
            campaign.event(e);
        }
        if (!quiet) { vans(); campaign.tick(STEP); if (campaign.state !== 'busy') me.played += STEP; }
    }
    // Between chapters, once the bank has started to move its money about: a van of it, every few minutes
    let vanIn = 40;
    function vans() {
        if (campaign.state !== 'free' || city.stars > 1 || !over('vans')) return;
        if (city.vans.some((v) => !v.dead)) return;
        vanIn -= STEP;
        if (vanIn > 0) return;
        vanIn = 90 + Math.random() * 80;
        if (city.spawnVan({ kind: 'cashvan', hp: 3, speed: 0.6, value: 120, drops: 5, tag: 'free' })) tell(t('A cash van is on the road'));
    }
    function arrived(id) {
        const info = PLACE_INFO[id];
        if (city.stars > 0) return;
        if (info?.safe) { countMoney(); refit(); }
        if (waypoint === id) { waypoint = null; campaign.aim(); }
    }
    function tickFoot(first) {
        const i = bot ? bot() : { mx: input.mx, my: input.my, fast: input.fast, acting: input.acting, act: first && input.act, gun: first && input.gun };
        foot.step(i);
        for (const e of foot.events.splice(0)) footFx.event(e);
        me.played += STEP;
        if (foot.caught) caught(); else if (foot.done) done();
    }

    // ---------------------------------------------------------------- what the interface shows
    const ARM = { mask: ['mask', 'Mask on'], gun: ['gun', 'Shoot'], nails: ['nails', 'Nails'] };
    const kit = (kind, n) => [{ icon: ARM[kind][0], name: ARM[kind][1], act: 'item', n }];
    function hud() {
        if (mode === 'classic') { ui.hud.set(classic.hud()); return; }
        if (mode === 'foot') {
            const g = foot.goal(), p = foot.prompt, s = p && !ending ? onScreen(p, 26) : null, k = foot.pick && onScreen(foot.player, 34);
            ui.hud.set({
                objective: foot.objective ?? g?.text ?? '', sub: foot.sub?.day ? t('Day {n}', { n: foot.sub.day }) : foot.sub ?? '', timer: null, pack: foot.pack ?? null, pockets: foot.pockets ?? 0, progress: foot.meter ?? null,
                pips: [{ icon: 'person', n: foot.hearts, of: foot.maxHearts }], gauge: null, purse: !room.innocent, cash: city.cash + foot.cash + foot.loot, safe: 0, bags: foot.bags,
                kit: room.innocent ? [] : !foot.masked && !foot.disguise ? kit('mask', null) : foot.gun ? kit('gun', foot.ammo) : [],
                heat: foot.police !== null && !room.noPolice ? { police: foot.police } : null,
                prompt: s ? { text: p.text, x: s[0], y: s[1], hold: foot.use ? foot.use.t / foot.use.hold : null } : null,
                lock: foot.pick && !ending ? { lock: foot.pick.lock, x: k[0], y: k[1], wide: onScreen({ x: foot.player.x + 16, y: foot.player.y }, 34)[0] - k[0], time } : null,
            });
            return;
        }
        const h = campaign.hud, roam = campaign.state === 'free', ch = campaign.next, o = free() ? offer() : null, s = o ? onScreen(city.player, 30) : null;
        const way = city.goal && city.trail.length > 1 ? `${city.trail.length * 10} m` : '';
        ui.hud.set({
            objective: roam ? (waypoint ? PLACE_INFO[waypoint].name : ch?.hook ?? 'The city is yours') : h.objective ?? '', sub: (roam || campaign.state === 'play') ? way : '',
            timer: h.timer ?? null, progress: h.progress ?? null,
            pack: null, pips: [{ icon: 'car', n: city.hearts, of: city.maxHearts }], gauge: { icon: 'flame', value: city.nitro, hot: city.boosting, act: 'fast' }, kit: kit('nails', city.bombs), bags: 0,
            purse: true, cash: city.cash, safe: me.bank, heat: city.stars ? { stars: city.stars, cool: city.cooled, seen: city.hidden < 1.2 } : null,
            map: me.used.includes('map') || teaching === 'map',
            prompt: s ? { text: o.text, x: s[0], y: s[1], hold: null } : null, lock: null,
        });
    }
    const goals = () => {
        const out = [], v = campaign.target?.at, roam = campaign.state === 'free';
        if (v) out.push({ x: v.x, y: v.y, kind: 'smash' });
        else if (goalNow && city.goal) out.push({ ...px(goalNow), kind: 'go' });
        if (roam) for (const q2 of city.vans) if (!q2.dead && q2.tag === 'free') out.push({ x: q2.x, y: q2.y, kind: 'smash' });
        if (roam) for (const id in SIDE) { const p = city0.places[id]; if (me.open.includes(p.region) && p !== goalNow && ready(id)) out.push({ ...px(p), kind: 'side' }); }
        return out;
    };
    const SPOT = { spray: '#7fa6c4', garage: '#e8e2d2', bank: '#93b56a' };
    const spots = () => Object.values(city0.places).filter((p) => me.open.includes(p.region) && PLACE_INFO[p.id] && !(PLACE_INFO[p.id].hidden && !me.flags.includes(p.id))).map((p) => ({ ...px(p), color: SPOT[PLACE_INFO[p.id].kind] ?? (SIDE[p.id] && ready(p.id) ? SPOT.bank : null) })).filter((p) => p.color);

    // ---------------------------------------------------------------- sound
    function sound(dt) {
        const film = director.weather;
        if (film) {
            audio.engine.set({ on: false, speed: 0, load: 0, boost: false, skid: 0, surface: 'road', quiet: true });
            audio.siren(0, 0, 0);
            audio.ambient(film.region, { rain: film.rain, wind: film.wind, lit: true });
            audio.update(dt);
            return;
        }
        const sim = mode === 'classic' ? classic.sim : city;
        if (!sim) { audio.update(dt); return; }
        const p = sim.player, r = regionAt(p.x, p.y), driving = mode === 'city' || mode === 'classic', still = !driving || stopped > 0;
        audio.listener.x = camera.view.x; audio.listener.y = camera.view.y;
        audio.engine.set({ on: driving && !stopped && !sim.busted, speed: p.speed / RULES.speed / 1.5, load: p.moving ? 0.7 : 0, boost: sim.boosting, skid: 0, surface: 'road', kind: p.kind, quiet: still || (mode === 'city' && campaign.state === 'busy') });
        let siren = 0, sx = 0, sy = 0;
        if (driving) for (const c of sim.cops) if (c.siren && !c.dead) { const k = Math.max(0, 1 - Math.hypot(c.x - p.x, c.y - p.y) / 900); if (k > siren) { siren = k; sx = c.x; sy = c.y; } }
        audio.siren(stopped ? 0 : siren, sx, sy);
        audio.ambient(mode === 'foot' ? (room.music === 'prison' ? 'prison' : 'inside') : r.id, { rain: mode === 'foot' ? 0 : weather.out.rain, wind: mode === 'foot' ? 0 : Math.abs(weather.out.wind[0]), lit: true });
        if (mode === 'foot') {
            const seen = Math.max(0, ...foot.guards.map((g) => (g.state === 'curious' ? 0.5 : g.sus ?? 0)));
            tail = Math.max(seen, (tail ?? 0) - dt * 0.12);
            audio.music.region(room.music ?? 'heist');
            audio.music.mix({ bed: 1, lit: foot.alarm ? 1 : Math.min(1, tail * 1.4), chase: foot.alarm ? 1 : 0 });
        } else {
            audio.music.region(r.id);
            audio.music.mix({ bed: 1, lit: sim.stars ? 0.7 : 1, chase: sim.stars ? 1 : 0 });
        }
        audio.update(dt);
    }

    // ---------------------------------------------------------------- one frame
    function step(dt) {
        time += dt;
        if (shade.v !== shade.to) { const d = shade.speed * dt; shade.v = shade.v < shade.to ? Math.min(shade.to, shade.v + d) : Math.max(shade.to, shade.v - d); }
        controls.active = free();
        input = controls.read();
        director.update(dt);
        ui.film(director.covers);
        ui.dark(director.active ? 0 : shade.v);
        if (mode !== 'title' && mode !== 'load') play(dt);
        sound(dt);
    }
    function play(dt) {
        const indoors = mode === 'foot', wild = mode === 'classic', sim = wild ? classic.sim : city;
        let first = true;
        acc = Math.min(acc + dt, STEP * 6);
        while (acc >= STEP) {
            acc -= STEP;
            if (wild) { if (!stopped && !ending) classic.tick(first && free() ? input : { ...input, press: [], codes: [] }); } else if (mode === 'city') { if (!stopped || campaign.state === 'busy') tickCity(first); } else if (mode === 'foot' && !stopped && !ending && !speaking && !ui.blocking && shade.to === 0) tickFoot(first);
            first = false;
        }
        if (!stopped) { renderer.fx.update(dt); if (indoors) { if (foot && !ending) footFx.update(dt); } else cityFx.update(dt); }

        const v = renderer.view, k = units(), who = mode === 'foot' && foot ? foot.player : sim.player, now = mode === 'foot';
        const struck = weather.update(dt, now ? 'clear' : sun ? 'clear' : forced ?? regionAt(who.x, who.y).weather, { quick: now });
        if (struck) audio.play('thunder');
        if (!stopped) {
            const f = now ? footTarget(foot) : null;
            camera.update(dt, { x: who.x + (who.vx || 0) * acc, y: who.y + (who.vy || 0) * acc, vx: who.vx || 0, vy: who.vy || 0 }, { w: v.w / k, h: v.h / k }, { shake: ui.settings.shake, lead: now ? 0.5 : 0.36, focus: f && Math.hypot(f.x - who.x, f.y - who.y) < 150 ? f : null });
        }
        if (director.covers) { hudShown(false); return; }
        bars += (Math.min(1, speaking) - bars) * Math.min(1, dt * 7);
        const cam = { ...camera.view };
        let out;
        if (now) out = footView.build(foot, { time, cam, world: inside, target: ending || speaking ? null : footTarget(foot), car: { kind: carNow(), paint1: city.paint?.[0], paint2: city.paint?.[1] } });
        else {
            const o = wild ? classic.view() : { goals: goals(), trail: !(city.stars && campaign.hud.objective === 'Lose the police') };
            out = cityView.build(sim, { time, cam, weather: weather.out, sun: wild ? 0 : sun ?? 0, size: v, behind: stopped ? 0 : acc, ...o });
        }
        out.bars = bars > 0.004 ? bars : 0;
        out.fade = null;
        if (ui.settings.reducedFlash && out.weather) out.weather = { ...out.weather, lightning: 0 };
        renderer.draw(out);

        if (free() && !wild) lessons();
        hud();
        const talking = speaking > 0 || (mode === 'city' && campaign.state === 'busy');
        hudShown(shade.v < 0.9 && !talking);
        if (news.length && free() && time > newsAt) { ui.toast(news.shift()); newsAt = time + 2.7; }
        if (!now) ui.minimap((ctx, w, h) => drawMinimap(ctx, w, h, { picture, sim, ...(wild ? classic.spots() : { goals: goalNow && city.goal ? [px(goalNow)] : [], spots: spots() }), time }));
    }
    function hudShown(on) { ui.hud.show(on); }

    let last = performance.now();
    function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        step(dt);
    }

    const game = {
        ui, audio, renderer, director, camera, controls, host, classic, city0,
        get city() { return city; }, get foot() { return foot; }, get campaign() { return campaign; }, get me() { return me; }, get mode() { return mode; }, get time() { return time; },
        set bot(b) { bot = b; }, get bot() { return bot; },
        title, enter, step, free, store, newSession,
        // Straight to a chapter, with everything the story would have given by then
        jump(id, stepAt = 0) {
            const at = CHAPTERS.findIndex((c) => c.id === id), have = { ...fresh(), used: [...LEARNT], bank: 2000 };
            for (const c of CHAPTERS.slice(0, at)) for (const s of c.steps) {
                if (s.open) have.open = [...new Set([...have.open, ...s.open])];
                if (s.close) have.open = have.open.filter((r) => !s.close.includes(r));
                if (s.give?.gun) have.gun = true;
                if (s.flag) have.flags.push(s.flag);
            }
            session++;
            ui.clear(); director.stop();
            newSession({ me: have });
            shade.v = 1; fade(0, 0.4);
            const ch = CHAPTERS[at];
            if (ch.start) host.place(ch.start);
            campaign.jump(at, stepAt);
        },
    };
    ui.loading(null);
    requestAnimationFrame((n) => { last = n; frame(n); });
    if (q.get('chapter')) game.jump(q.get('chapter'), Number(q.get('step') ?? 0));
    else if (q.get('room')) { newSession({ me: { ...fresh(), used: [...LEARNT], open: REGIONS.map((r) => r.id), gun: q.has('gun') } }); shade.v = 1; enter(q.get('room')); } else if (q.has('classic')) { mode = 'classic'; classic.start(); shade.v = 1; fade(0, 0.4); } else title();
    return game;
}

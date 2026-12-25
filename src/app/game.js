// Everything meets here: the streets, the insides of banks, the story, and the picture, sound and pages round them.
//
//   'title'  a car drives itself behind the menu
//   'city'   you drive; the campaign says where to
//   'foot'   you are inside somewhere; the city waits until you come out
import { STEP, centre } from '../core/constants.js';
import { buildCity } from '../core/city/build.js';
import { createCitySim, RULES } from '../core/city/sim.js';
import { createDriver } from '../core/city/bot.js';
import { createFootSim } from '../core/foot/sim.js';
import { createCampaign } from '../story/campaign.js';
import { CHAPTERS } from '../content/story/index.js';
import { PLACE_INFO, SIDE } from '../content/places.js';
import { ROOMS } from '../content/rooms/index.js';
import { PLANS } from '../content/rooms/prison.js';
import { REGIONS, REGION } from '../content/regions.js';
import { PAINTS, PAINT } from '../content/paints.js';
import { UPGRADES, CAR_NOTES, perksOf } from '../content/upgrades.js';
import { GARAGE } from '../content/cars.js';
import VEHICLES from '../content/vehicles.json';
import { createRenderer } from '../render/index.js';
import { createRoomWorld } from '../render/room.js';
import { createUI } from '../ui/index.js';
import { money } from '../ui/hud.js';
import { createAudio } from '../audio/index.js';
import { createDirector } from '../cinema/index.js';
import { t } from '../i18n.js';
import { createStage } from './stage.js';
import { createCityView, regionAt } from './cityView.js';
import { createFootView, footTarget } from './footView.js';
import { createCityFx } from './cityFx.js';
import { createFootFx } from './footFx.js';
import { createControls } from './controls.js';
import { createCamera } from './camera.js';
import { createWeather } from './weather.js';
import { drawMinimap, cityPicture } from './minimap.js';
import { loadGame, saveGame, loadSettings, saveSettings } from './save.js';

const CITY_H = 360, ROOM_H = 360;       // art pixels from the top of the screen to the bottom
const CLOSED_FOR = 420;                 // seconds until a robbed bank has money again
const SPRAY = 100;                      // for each star
const QUIET = 1.3;                      // what the money is worth when nobody saw you
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const px = (p) => ({ x: centre(p.x), y: centre(p.y) });
const fresh = () => ({ bank: 0, cars: ['wren'], car: 'wren', paint: 'factory', up: {}, gun: false, jobs: {}, used: [], open: ['old'], flags: [], played: 0, memory: {}, dark: {} });

export async function createGame({ canvas, root, base }) {
    const q = new URLSearchParams(location.search);
    const ui = createUI(root, {
        settings: loadSettings(),
        onSetting: (key, value, all) => { saveSettings(all); apply(key); },
        sound: (name) => audio.play(`ui_${name}`),
        talk: (who) => audio.talk(who),
        onPause: () => pause(), onMap: () => map(),
    });
    const audio = createAudio({ base: `${base}audio/` });
    const controls = createControls({ ui, onPause: (quiet) => pause(quiet), onMap: () => map() });
    ui.loading(0.1);

    const renderer = createRenderer(canvas, { quality: ui.settings.quality === 'auto' ? 'high' : ui.settings.quality, auto: ui.settings.quality === 'auto' });
    // The interface keeps the size it has on the streets, also where the picture is closer
    function resize() {
        const h = renderer.height;
        renderer.height = CITY_H; renderer.resize();
        document.documentElement.style.setProperty('--px', `${renderer.view.scale / (devicePixelRatio || 1)}px`);
        renderer.height = h; renderer.resize();
    }
    renderer.height = CITY_H;
    addEventListener('resize', resize);
    resize();

    const cars = await fetch(`${base}art/vehicles.json`).then((r) => r.json()).catch(() => ({}));
    await renderer.load(`${base}art/`);
    ui.loading(0.55);
    await wait(0);
    const world = buildCity(7);
    ui.loading(0.8);
    await wait(0);
    renderer.setWorld(world);
    const picture = cityPicture(world);
    const stage = createStage({ paint: cars.paint ?? {}, vehicles: VEHICLES }), cityView = createCityView(stage), footView = createFootView(stage);
    const camera = createCamera(), weather = createWeather();
    camera.setBounds(world.bounds);

    let mode = 'load', session = 0, stopped = 0, time = 0, acc = 0;
    let me = fresh(), city = null, campaign = null, foot = null, room = null, visit = null;
    let perks = perksOf(), cityPerks = {};
    let forced = null, sun = null, waypoint = null, goalNow = null, calmFor = 0;
    let check = null;           // where the story goes on from: {chapter, step, snap}
    let teaching = null, demo = null, bot = null, tail = null;
    let ending = false;         // somebody has been caught, or is on the way out of a door
    const shade = { v: 1, to: 0, speed: 2 };

    const pop = (x, y, text, tone) => { const [a, b] = renderer.toScreen(x, y, 26); ui.hud.pop(text, a, b, tone); };
    const cityFx = createCityFx({ fx: renderer.fx, audio, camera, controls, pop });
    const footFx = createFootFx({ fx: renderer.fx, audio, camera, controls, pop, say: roomSays });
    const director = createDirector({ root, ui, audio, world, base, camera, get sim() { return city; }, setWeather: (k) => { forced = k; }, setSun: (v) => { sun = v; } });

    // The screen goes dark and comes back; done when it is there
    function fade(to, seconds = 0.35) { shade.to = to; shade.speed = 1 / seconds; return wait(seconds + 0.03); }

    // ---------------------------------------------------------------- what is yours
    const closed = () => REGIONS.map((r) => r.id).filter((id) => !me.open.includes(id));
    const paintOf = () => { const p = PAINT[me.paint]; return p?.color1 && !me.loan ? [p.color1, p.color2] : null; };
    const carNow = () => me.loan ?? me.car;
    function applyPerks() {
        perks = perksOf(me.up, carNow());
        Object.assign(cityPerks, perks.city);
        city.player.kind = carNow();
        city.paint = paintOf();
        city.maxHearts = 3 + perks.city.hearts;
        city.maxBombs = 2 + perks.city.bombs;
        city.hearts = Math.min(city.hearts, city.maxHearts);
    }
    // Light in every district, as much as the story leaves on
    function applyPower() { for (let b = 0; b < 81; b++) { const r = REGIONS.find((q) => q.rx === Math.floor(b % 9 / 3) && q.ry === Math.floor(b / 27)); city.power[b] = me.dark[r.id] ?? 1; } }
    function refit() { city.hearts = city.maxHearts; city.bombs = Math.max(city.bombs, perks.city.bombs); city.nitro = 1; }
    function countMoney() {
        if (city.cash <= 0) return;
        me.bank += city.cash;
        const p = city.player;
        pop(p.x, p.y, `${money(city.cash)}`, 'gold');
        ui.toast('Safe at home');
        audio.play('cash');
        city.cash = 0;
        store();
    }
    function store() { saveGame({ v: 1, me, check: campaign.state === 'free' ? { chapter: campaign.index, step: 0, snap: snap() } : check }); }

    const snap = () => {
        const p = city.player;
        return { x: p.cx, y: p.cy, dir: city.parked ? 0 : p.dir, stars: city.stars, cash: city.cash, bombs: city.bombs };
    };
    function restore(s, { half = false } = {}) {
        city.clearRoads();
        city.moveTo({ x: s.x, y: s.y, dir: s.dir });
        Object.assign(city, { busted: false, bars: 0, safe: 2.5, bombs: Math.max(s.bombs, perks.city.bombs), cash: half ? Math.floor(Math.min(city.cash, s.cash) / 20) * 10 : s.cash, noPatrols: false, slow: 1 });
        city.items = city.items.filter((i) => !i.own);
        refit();
        if (s.stars) city.setStars(s.stars);
        renderer.fx.clear();
        camera.snap(city.player);
    }

    function newSession(save) {
        session++;
        me = { ...fresh(), ...save?.me };
        perks = perksOf(me.up, me.car);
        cityPerks = { ...perks.city };
        const home = world.places.home;
        city = createCitySim(world, { seed: 1 + Math.floor(Math.random() * 1e6), closed: closed(), start: { x: home.x, y: home.y, dir: 0 }, car: carNow(), perks: cityPerks });
        city.moveTo({ x: home.x, y: home.y, dir: 0 });
        applyPerks(); refit(); applyPower();
        cityFx.attach(city);
        const c = save?.check ?? { chapter: 0, step: 0, snap: null };
        campaign = createCampaign({ chapters: CHAPTERS, host, at: c.chapter, step: c.step });
        check = c;
        if (c.snap) restore(c.snap);
        foot = null; room = null; visit = null; ending = false; waypoint = null; forced = null; sun = null; tail = null; stopped = 0;
        renderer.setWorld(world); renderer.height = CITY_H; renderer.fx.clear();
        camera.setBounds(world.bounds); camera.snap(city.player);
        ui.foot(false);
    }

    // ---------------------------------------------------------------- what the story can ask for
    const alive = (s) => s === session;
    const host = {
        get sim() { return city; },
        goal(g) {
            goalNow = g;
            if (!g) { city.setGoal(null); return; }
            waypoint = null;
            if (city.goal?.x !== g.x || city.goal?.y !== g.y) city.setGoal({ x: g.x, y: g.y });
        },
        checkpoint(chapter, step) { check = { chapter, step, snap: snap() }; store(); },
        async say(lines) {
            const s = session;
            hintOff();
            for (const [who, text, mood] of lines) {
                if (!alive(s)) return false;
                audio.duck(0.6);
                await ui.say({ who, text, mood });
            }
            audio.duck(0);
            return alive(s);
        },
        async film(id, params) { const s = session; hintOff(); await director.play(id, params); return alive(s); },
        async title(s) { ui.title({ big: s.title, small: s.small, color: s.color, time: s.time ?? 2.6 }); await wait(s.wait ?? 1); return true; },
        async chapter(ch) {
            const s = session;
            hintOff();
            audio.music.sting('job');
            ui.title({ big: ch.title, small: t('Chapter {n}', { n: campaign.index + 1 }), time: 2.8 });
            await wait(1.5);
            return alive(s);
        },
        async heist(s) {
            const mine = session, r = await enter(s.heist, s);
            if (!alive(mine)) return false;
            if (!r) { campaign.abandon(); return false; }
            return true;
        },
        open(list) { for (const id of list) if (!me.open.includes(id)) me.open.push(id); city.setClosed(closed()); const r = REGION[list.at(-1)]; audio.music.sting('region'); ui.title({ big: r.name, small: 'The road is open', color: r.key }); },
        close(list) { me.open = me.open.filter((id) => !list.includes(id)); city.setClosed(closed()); },
        car(kind) { me.loan = kind; applyPerks(); refit(); },
        pay(n, to) { me.bank = Math.max(0, me.bank - n); ui.toast(t('{n} for {who}', { n: money(n), who: t(to) })); audio.play('cash'); },
        earn(n) { me.bank += n; const p = city.player; pop(p.x, p.y, `+${money(n)}`, 'gold'); audio.play('cash'); },
        give(g) {
            if (g.car && !me.cars.includes(g.car)) { me.cars.push(g.car); me.car = g.car; me.paint = 'factory'; me.loan = null; }
            if (g.gun) me.gun = true;
            if (g.up) me.up[g.up] = Math.max(1, me.up[g.up] ?? 0);
            applyPerks(); refit();
        },
        place(id) { const p = world.places[id]; city.clearRoads(); city.moveTo({ x: p.x, y: p.y, dir: 0 }); refit(); renderer.fx.clear(); camera.snap(city.player); },
        weather(k) { forced = k; },
        bark(who, text, mood) { ui.bark({ who, text, mood }); audio.play('radio'); },
        toast(text) { ui.toast(text); },
        flag(f) { if (!me.flags.includes(f)) me.flags.push(f); },
        power(p) { for (const id in p) { if (p[id] >= 1) delete me.dark[id]; else me.dark[id] = p[id]; } applyPower(); audio.play(Object.values(p)[0] ? 'power_chunk' : 'powerdown'); camera.kick(0.3); },
        async prize(p) { const s = session; await ui.prize(p); return alive(s); },
        async fade(to, s) { await fade(to, s); return true; },
        event(kind) { audio.play(kind === 'check' ? 'checkpoint' : 'learnt'); },
        stage(s) { if (s.hint) lesson(s.hint); if (s.say) ui.bark({ who: s.say[0], text: s.say[1], mood: s.say[2] }); },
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
        finished(ch) {
            audio.music.sting('lit');
            check = { chapter: campaign.index, step: 0, snap: snap() };
            store();
            void ch;
        },
    };

    // ---------------------------------------------------------------- going in and coming out
    // Resolves with what you brought, or null if you gave up
    function enter(id, o = {}) {
        return new Promise((resolve) => {
            (async () => {
                const s = session;
                ending = true;
                hintOff();
                audio.play('door');
                await fade(1, 0.4);
                if (!alive(s)) return;
                visit = { id, o, resolve, tries: 0 };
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
        renderer.setWorld(createRoomWorld(room, foot.map));
        renderer.height = room.height ?? ROOM_H;
        renderer.fx.clear();
        camera.setBounds({ x0: -40, y0: -34, x1: foot.map.W + 40, y1: foot.map.H + 24 });
        camera.snap(foot.player);
        footFx.attach(foot);
        ui.foot(true);
        mode = 'foot';
        ending = false;
        calmFor = 0;
        if (room.name && !visit.tries) ui.title({ big: room.title ?? room.name, small: room.sub, time: 2.4, color: REGION[room.region]?.key });
    }
    async function closeRoom(result) {
        const s = session, v = visit;
        ending = true;
        hintOff();
        await fade(1, 0.4);
        if (!alive(s)) return;
        foot = null; room = null; visit = null;
        renderer.setWorld(world);
        renderer.height = CITY_H;
        renderer.fx.clear();
        camera.setBounds(world.bounds);
        camera.snap(city.player);
        ui.foot(false);
        mode = 'city';
        ending = false;
        fade(0, 0.4);
        if (result) {
            const stars = v.o.stars ?? (result.police ? 3 : result.alarm ? 2 : 0);
            if (stars) city.setStars(stars);
        }
        v.resolve(result);
    }
    // Out of the door with the bags
    function done() {
        const d = foot.done, v = visit, clean = !foot.alarm, take = d.cash + d.loot, total = Math.round((clean && take ? take * QUIET : take) / 10) * 10;
        const r = { ...d, alarm: !!foot.alarm, police: foot.police === 0, total };
        if (take > 0 && !room.noTally) {
            city.cash += total;
            const rows = [];
            if (d.cash) rows.push(['Cash', money(d.cash)]);
            if (d.bags) rows.push([d.bags === 1 ? '1 bag' : t('{n} bags', { n: d.bags }), money(d.loot)]);
            if (clean) rows.push(['Nobody noticed', `+${money(total - take)}`, 'gold']);
            if (d.kills) rows.push(['Guards shot', String(d.kills), 'red']);
            setTimeout(() => { if (mode === 'city') ui.tally({ title: clean ? 'CLEAN AWAY' : 'GOT AWAY', rows, total: money(total) }); }, 700);
        }
        const j = me.jobs[v.id] ??= { n: 0, best: 0, clean: false };
        j.n++; j.best = Math.max(j.best, total); j.clean ||= clean; j.at = me.played;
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
    // Rooms can talk too: {type: 'bark' | 'toast'} goes past, {type: 'say', lines} waits for you, {type: 'cut'} happens in the dark
    async function roomSays(e) {
        if (e.type === 'bark') ui.bark({ who: e.who, text: e.text, mood: e.mood });
        else if (e.type === 'toast') ui.toast(e.text);
        else if (e.type === 'cut') {
            const s = session;
            stopped++;
            hintOff();
            await fade(1, 0.35);
            if (e.lines && alive(s)) await host.say(e.lines);
            if (!alive(s)) return;
            e.then?.();
            camera.snap(foot.player);
            stopped--;
            await wait(0.25);
            fade(0, 0.4);
        } else { stopped++; const s = session; await host.say(e.lines); if (alive(s)) { stopped--; e.then?.(); } }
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
    const free = () => (mode === 'city' || mode === 'foot') && !stopped && !ending && !ui.blocking && !director.active && shade.to === 0 && (mode === 'foot' || campaign.state !== 'busy');

    async function pause() {
        if (!free()) return;
        const inside = mode === 'foot';
        const a = await page('pause', { map: !inside, plans: inside && !!room.plans, restart: inside || campaign.state === 'play', leave: inside ? !room.noLeave : campaign.state === 'play' && !!campaign.chapter?.start });
        if (a.type === 'map') map();
        else if (a.type === 'quit') { if (!inside && campaign.state === 'free') store(); title(); } else if (a.type === 'restart') {
            if (inside) { ending = true; await fade(1, 0.25); openRoom(); fade(0, 0.35); } else { await fade(1, 0.25); restore(check.snap); campaign.retry(); fade(0, 0.35); }
        } else if (a.type === 'leave') { if (inside) closeRoom(null); else { city.setStars(0); campaign.abandon(); } }
    }

    async function map() {
        if (!free()) return;
        if (mode === 'foot') { if (room.plans) await page('plans', { plans: PLANS, memory: foot.memory, pack: foot.pack, uniform: foot.disguise, card: foot.keys.has('red') }); return; }
        const p = city.player, W = world.bounds.x1, next = campaign.next?.start ?? goalNow?.id;
        if (teaching === 'map') learnt('map');
        const places = Object.values(world.places).filter((q2) => me.open.includes(q2.region) && PLACE_INFO[q2.id]).map((q2) => {
            const info = PLACE_INFO[q2.id], isNext = q2.id === next, job = me.jobs[SIDE[q2.id]?.room], rich = SIDE[q2.id] && ready(q2.id);
            if (!isNext && SIDE[q2.id] && !known(q2.id)) return null;
            if (info.hidden && !isNext && !me.flags.includes(q2.id)) return null;
            const kind = isNext ? 'story' : SIDE[q2.id] ? (rich ? 'bank' : 'done') : info.kind;
            const text = isNext ? campaign.next?.hook ?? campaign.hud.objective : SIDE[q2.id] ? (rich ? (job ? t('Your best: {n}', { n: money(job.best) }) : 'Nobody has robbed this one yet.') : 'Still counting what you left. Come back later.') : info.text;
            return { id: q2.id, name: info.name, text, kind, district: REGION[q2.region].name, key: REGION[q2.region].key, x: centre(q2.x) / W, y: (centre(q2.y) - 40) / W };
        }).filter(Boolean);
        const robbed = Object.keys(SIDE).filter((id) => me.jobs[SIDE[id].room]).length;
        const a = await page('map', {
            picture, size: picture.width, here: { x: p.x / W, y: p.y / W }, places, next: places.some((q2) => q2.id === next) ? next : undefined, course: waypoint,
            districts: REGIONS.map((r) => ({ name: r.name, key: r.key, open: me.open.includes(r.id), x: r.rx / 3, y: r.ry / 3 })),
            lines: [['At home', money(me.bank)], ['On you', money(city.cash)], ['Side jobs', `${robbed} / ${Object.keys(SIDE).length}`]],
        });
        if (a.type !== 'waypoint' || campaign.state !== 'free') return;
        if (a.id === campaign.next?.start) { waypoint = null; campaign.aim(); } else { waypoint = a.id; goalNow = world.places[a.id]; city.setGoal({ x: goalNow.x, y: goalNow.y }); }
    }

    const upgrades = () => UPGRADES.filter((u) => u.id !== 'hush' || me.gun).map((u) => ({ id: u.id, on: u.on, icon: u.icon, name: u.name, text: u.text, level: me.up[u.id] ?? 0, max: u.price.length, price: u.price[me.up[u.id] ?? 0] ?? null }));
    async function garage() {
        for (;;) {
            const list = Object.keys(GARAGE).filter((id) => VEHICLES[id]).map((id) => {
                const g = GARAGE[id], p = perksOf(me.up, id).city;
                return { id, name: VEHICLES[id].name, note: CAR_NOTES[id], price: g.price ?? null, open: !g.region || me.open.includes(g.region), owned: me.cars.includes(id), engine: 0.4 + (p.engine - 0.93) * 2, hearts: (3 + p.hearts) / 8, tank: p.tank / 2.6, color1: cars.paint?.[id]?.[0], color2: cars.paint?.[id]?.[1] };
            });
            const paints = PAINTS.map((p) => ({ ...p, color1: p.color1 ?? cars.paint?.[me.car]?.[0] ?? '#e04a34', color2: p.color2 ?? cars.paint?.[me.car]?.[1] ?? '#f7e4c0' }));
            audio.music.track('garage');
            const a = await page('garage', { cars: list, paints, car: me.car, paint: me.paint, cash: me.bank });
            if (a.type === 'drive') { me.car = a.car; me.paint = a.paint; applyPerks(); refit(); store(); break; }
            if (a.type === 'buy') { me.bank -= GARAGE[a.car].price; me.cars.push(a.car); me.car = a.car; me.paint = 'factory'; applyPerks(); refit(); store(); audio.play('reward'); continue; }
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
        ui.clear();
        director.attach();
        mode = 'title';
        stopped = 0;
        hintOff();
        ui.hud.show(false);
        ui.foot(false);
        controls.active = false;
        const save = loadGame();
        startDemo(save);
        shade.v = shade.v || 0; fade(0, 0.8);
        audio.music.track('title');
        const s = session;
        const a = await ui.screen('title', { save: !!save });
        if (!alive(s)) return;
        audio.unlock();
        if (a.type === 'continue' || (a.type === 'start' && save)) { await fade(1, 0.4); newSession(save); play(); campaign.resume(); return; }
        await ui.screen('welcome', {});
        await fade(1, 0.4);
        saveGame(null);
        newSession(null);
        audio.music.track(null);
        play();
        await director.play('intro');
        if (alive(session)) campaign.resume();
    }
    function play() {
        demo = null;
        mode = 'city';
        audio.music.track(null);
        camera.snap(city.player);
        fade(0, 0.5);
    }
    // Behind the menu: somebody who never learns, with the police after them
    function startDemo(save) {
        const spots = ['bank_old', 'garage', 'bakery', 'home'].map((id) => world.places[id]);
        const sim = createCitySim(world, { seed: 11 + Math.floor(Math.random() * 50), closed: [], start: { x: spots[1].x, y: spots[1].y, dir: 0 }, car: save?.me?.car ?? 'wren', calm: true });
        sim.moveTo({ x: spots[1].x, y: spots[1].y, dir: 0 });
        sim.press(1);
        let i = 0;
        const next = () => { i = (i + 1) % spots.length; sim.setGoal(spots[i]); };
        next();
        sim.setStars(3); sim.floor = 2;
        demo = { sim, drive: createDriver(sim), next };
        city = sim; me = { ...fresh(), ...save?.me };
        renderer.setWorld(world); renderer.height = CITY_H; renderer.fx.clear();
        camera.setBounds(world.bounds); camera.snap(sim.player);
        cityFx.attach(sim);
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
            if (city.stopped && campaign.state !== 'busy') lesson('drive', { text: 'Pull out' });
            else if (city.stars > 0 && city.bombs > 0 && city.cops.some((c) => !c.dead && Math.hypot(c.x - p.x, c.y - p.y) < 220)) lesson('bomb');
            else if (me.played > 16 && city.nitro > 0.7 && p.moving) lesson('fast');
            else if (me.used.includes('fast') && campaign.state === 'free' && campaign.index > 1) lesson('map');
            if (teaching === 'drive' && !city.stopped) hintOff();
            return;
        }
        if (foot.time < 0.4) return;
        lesson('walk');
        if (foot.prompt && !foot.prompt.quiet) lesson('act');
        else if (foot.time > 9 || foot.alarm) lesson('run');
        if (foot.gun && foot.alarm) lesson('gun');
    }

    // ---------------------------------------------------------------- places you can stop at on your own account
    const known = (id) => !SIDE[id].after || CHAPTERS.findIndex((c) => c.id === SIDE[id].after) < campaign.index;
    const ready = (id) => { if (!known(id)) return false; const j = me.jobs[SIDE[id]?.room]; return !j || me.played - (j.at ?? -1e9) > CLOSED_FOR; };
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
        if (city.cash + me.bank < cost) { audio.play('ui_no'); ui.toast('Not enough money'); return; }
        const c = Math.min(city.cash, cost);
        city.cash -= c; me.bank -= cost - c;
        city.clearRoads();
        audio.play('spray');
        const p = city.player;
        for (let i = 0; i < 5; i++) renderer.fx.emit('smoke', p.x, p.y, { n: 5, z: 6, color: [Math.random(), Math.random(), Math.random()] });
        const list = PAINTS.filter((x) => x.color1 && x.id !== me.paint);
        if (!me.loan) { me.paint = list[Math.floor(Math.random() * list.length)].id; city.paint = paintOf(); }
        ui.toast('Nobody knows you now');
    }
    async function side(id) {
        const r = await enter(SIDE[id].room, {});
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
        const g = world.places.garage;
        restore({ x: g.x, y: g.y, dir: 0, stars: 0, cash: city.cash - lost, bombs: 0 });
        ending = false;
        campaign.aim();
        store();
        fade(0, 0.4);
    }

    // ---------------------------------------------------------------- one tick
    let input = { press: [], held: -1, mx: 0, my: 0 };
    function tickCity(first) {
        const quiet = campaign.state === 'busy' || ending || stopped > 0 || director.active;
        if (quiet && city.stars > 0 && !city.busted) return;        // nobody arrests you in the middle of a sentence
        const i = quiet ? {} : bot ? bot() : { press: first ? input.press : [], held: input.held, boost: input.fast, item: first && input.gun };
        if (!quiet && first && (bot ? bot.act?.() : input.act)) { const o = offer(); if (o) { o.go(); return; } }
        city.step(i);
        for (const e of city.events.splice(0)) {
            cityFx.event(e);
            if (e.type === 'busted') { if (campaign.state === 'play') campaign.fail('Busted.', campaign.target?.spec?.tip); else busted(); continue; }
            if (e.type === 'bay') arrived(e.place);
            campaign.event(e);
        }
        if (!quiet) { trucks(); campaign.tick(STEP); if (campaign.state !== 'busy') me.played += STEP; }
    }
    // Between chapters, once Voss has started to move his money about: a truck of it, every few minutes
    let truckIn = 40;
    function trucks() {
        if (campaign.state !== 'free' || city.stars > 1 || CHAPTERS.findIndex((c) => c.id === 'truck') >= campaign.index) return;
        if (city.vans.some((v) => !v.dead)) return;
        truckIn -= STEP;
        if (truckIn > 0) return;
        truckIn = 90 + Math.random() * 80;
        if (city.spawnVan({ kind: 'vosstruck', hp: 3, speed: 0.6, value: 120, drops: 5, tag: 'free' })) ui.toast('A money truck is on the road');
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
    function tickDemo() {
        demo.sim.step(demo.drive());
        for (const e of demo.sim.events.splice(0)) { if (['wreck', 'coin', 'boost', 'uturn'].includes(e.type) && e.type !== 'coin') cityFx.event(e); if (e.type === 'bay') { demo.sim.press(Math.random() < 0.5 ? 1 : 3); demo.next(); } }
    }

    // ---------------------------------------------------------------- what the interface shows
    function hud() {
        const at = (o, z) => renderer.toScreen(o.x, o.y, z);
        if (mode === 'foot') {
            const g = foot.goal(), p = foot.prompt, s = p && !ending ? at(p, 26) : null, k = foot.pick && at(foot.player, 34);
            ui.hud.set({
                objective: foot.objective ?? g?.text ?? '', sub: foot.sub?.day ? t('Day {n}', { n: foot.sub.day }) : foot.sub ?? '', timer: null, pack: foot.pack ?? null, pockets: foot.pockets ?? 0, progress: foot.meter ?? null,
                hearts: foot.hearts, maxHearts: foot.maxHearts, cash: city.cash + foot.cash + foot.loot, safe: 0, bags: foot.bags,
                arm: room.innocent ? null : !foot.masked && !foot.disguise ? { kind: 'mask', n: 1 } : foot.gun ? { kind: 'gun', n: foot.ammo } : null,
                heat: foot.police !== null && !room.noPolice ? { police: foot.police } : null,
                prompt: s ? { text: p.text, x: s[0], y: s[1], hold: foot.use ? foot.use.t / foot.use.hold : null } : null,
                lock: foot.pick && !ending ? { lock: foot.pick.lock, x: k[0], y: k[1], wide: at({ x: foot.player.x + 16, y: foot.player.y }, 34)[0] - k[0], time } : null,
            });
            return;
        }
        const h = campaign.hud, roam = campaign.state === 'free', ch = campaign.next, o = free() ? offer() : null, p = city.player, s = o ? at(p, 30) : null;
        const way = city.goal && city.trail.length > 1 ? `${city.trail.length * 10} m` : '';
        ui.hud.set({
            objective: roam ? (waypoint ? PLACE_INFO[waypoint].name : ch?.hook ?? 'The city is yours') : h.objective ?? '', sub: (roam || campaign.state === 'play') ? way : '',
            timer: h.timer ?? null, progress: h.progress ?? null,
            pack: null, hearts: city.hearts, maxHearts: city.maxHearts, nitro: city.nitro, boosting: city.boosting, arm: { kind: 'bomb', n: city.bombs }, bags: 0,
            cash: city.cash, safe: me.bank, heat: city.stars ? { stars: city.stars, cool: city.cooled, seen: city.hidden < 1.2 } : null,
            map: me.used.includes('map') || teaching === 'map', region: regionAt(p.x, p.y).id,
            prompt: s ? { text: o.text, x: s[0], y: s[1], hold: null } : null, lock: null,
        });
    }
    const goals = () => {
        const out = [];
        const v = campaign.target?.at;
        if (v) out.push({ x: v.x, y: v.y + 4, r: 24, kind: 'smash', t: v.hp / v.maxHp });
        else if (goalNow && city.goal) out.push({ ...px(goalNow), r: 24, kind: campaign.state === 'free' && !waypoint ? 'go' : 'go' });
        if (campaign.state === 'free') for (const q2 of city.vans) if (!q2.dead && q2.tag === 'free') out.push({ x: q2.x, y: q2.y + 4, r: 24, kind: 'smash', t: q2.hp / q2.maxHp });
        if (campaign.state === 'free') for (const id in SIDE) { const p = world.places[id]; if (me.open.includes(p.region) && p !== goalNow && ready(id)) out.push({ ...px(p), r: 18, kind: 'side' }); }
        return out;
    };

    // ---------------------------------------------------------------- sound
    function sound(dt) {
        const p = city.player, r = regionAt(p.x, p.y), still = mode === 'foot' || stopped > 0 || director.active;
        audio.listener.x = camera.view.x; audio.listener.y = camera.view.y;
        audio.engine.set({ on: (mode === 'city' || mode === 'title') && !stopped && !city.busted, speed: mode === 'title' ? 0 : p.speed / RULES.speed / 1.5, load: p.moving ? 0.7 : 0, boost: city.boosting, skid: 0, surface: 'road', kind: p.kind, quiet: still || campaign?.state === 'busy' });
        let siren = 0, sx = 0, sy = 0;
        if (mode === 'city') for (const c of city.cops) if (c.siren && !c.dead) { const k = Math.max(0, 1 - Math.hypot(c.x - p.x, c.y - p.y) / 900); if (k > siren) { siren = k; sx = c.x; sy = c.y; } }
        audio.siren(stopped || director.active ? 0 : siren, sx, sy);
        audio.ambient(mode === 'foot' ? (room.music === 'prison' ? 'prison' : 'inside') : r.id, { rain: mode === 'foot' ? 0 : weather.out.rain, wind: mode === 'foot' ? 0 : Math.abs(weather.out.wind[0]), lit: true });
        if (mode === 'foot') {
            const seen = Math.max(0, ...foot.guards.map((g) => (g.state === 'curious' ? 0.5 : g.sus ?? 0)));
            tail = Math.max(seen, (tail ?? 0) - dt * 0.12);
            audio.music.region(room.music ?? 'heist');
            audio.music.mix({ bed: 1, lit: foot.alarm ? 1 : Math.min(1, tail * 1.4), chase: foot.alarm ? 1 : 0 });
        } else if (mode === 'city') {
            audio.music.region(r.id);
            audio.music.mix({ bed: 1, lit: city.stars ? 0.7 : 1, chase: city.stars ? 1 : 0 });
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
        const live = !stopped && !ending || mode === 'title';
        let first = true;
        acc = Math.min(acc + dt, STEP * 6);
        while (acc >= STEP) {
            acc -= STEP;
            if (mode === 'title') tickDemo();
            else if (mode === 'city') { if (!stopped || campaign.state === 'busy') tickCity(first); } else if (mode === 'foot' && live && !ui.blocking && shade.to === 0) tickFoot(first);
            first = false;
        }
        if (!stopped) { renderer.fx.update(dt); if (mode === 'foot') { if (foot && !ending) footFx.update(dt); } else cityFx.update(dt); }

        const v = renderer.view, inside = mode === 'foot' && foot, who = inside ? foot.player : city.player;
        const struck = weather.update(dt, inside ? 'clear' : forced ?? regionAt(who.x, who.y).weather, { sun: inside ? 0 : sun, quick: inside });
        if (struck) audio.play('thunder');
        if (!stopped) {
            const f = inside ? footTarget(foot) : null;
            camera.update(dt, { x: who.x + (who.vx || 0) * acc, y: who.y + (who.vy || 0) * acc, vx: who.vx || 0, vy: who.vy || 0 }, v, { shake: ui.settings.shake, lead: inside ? 0.5 : 0.42, focus: f && Math.hypot(f.x - who.x, f.y - who.y) < 150 ? f : null });
        }
        const over = director.view, cam = { ...(over?.cam ?? camera.view) };
        if (mode === 'title') cam.x -= v.w * 0.16;
        let out;
        if (inside) out = footView.build(foot, { time, cam, weather: room.weather ? weather.out : null, size: v, target: ending ? null : footTarget(foot), car: { kind: carNow(), paint1: city.paint?.[0], paint2: city.paint?.[1] } });
        else out = cityView.build(city, { time, dt, cam, weather: weather.out, sun: sun ?? 0, size: v, behind: stopped ? 0 : acc, title: false, goals: mode === 'title' ? [] : goals(), trail: mode === 'city' && !director.active && !(city.stars && campaign.hud.objective === 'Lose the police'), extras: director.extras });
        if (mode === 'title') { out.focus = null; out.turns = []; out.trail = null; }
        out.bars = over?.bars ?? 0;
        out.fade = over?.fade ?? (shade.v > 0.004 ? { color: [0.03, 0.035, 0.07], amount: shade.v } : null);
        out.flash = ui.settings.reducedFlash ? 0 : over?.flash ?? 0;
        if (ui.settings.reducedFlash && out.weather) out.weather = { ...out.weather, lightning: 0 };
        if (!director.covers) renderer.draw(out);
        if (mode === 'city' || mode === 'foot') {
            if (free()) lessons();
            hud();
            ui.hud.show(!director.active && shade.v < 0.9 && !(mode === 'city' && campaign.state === 'busy'));
            if (mode === 'city') ui.minimap((ctx, r) => drawMinimap(ctx, r, { picture, sim: city, goals: goalNow && city.goal ? [px(goalNow)] : [], spots: spots(), time }));
        }
        sound(dt);
    }
    const spots = () => Object.values(world.places).filter((p) => me.open.includes(p.region) && (PLACE_INFO[p.id]?.kind === 'spray' || PLACE_INFO[p.id]?.kind === 'garage' || SIDE[p.id] && ready(p.id))).map((p) => ({ ...px(p), color: PLACE_INFO[p.id].kind === 'spray' ? '#8fe0ff' : PLACE_INFO[p.id].kind === 'garage' ? '#f7f8fb' : '#7fe08a' }));

    let last = performance.now();
    function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        step(dt);
    }

    const game = {
        ui, audio, renderer, world, director, camera, controls, host,
        get city() { return city; }, get foot() { return foot; }, get campaign() { return campaign; }, get me() { return me; }, get mode() { return mode; }, get time() { return time; },
        set bot(b) { bot = b; }, get bot() { return bot; },
        title, enter, step, free, store, newSession, play,
        // Straight to a chapter, with everything the story would have given by then
        jump(id, stepAt = 0) {
            const at = CHAPTERS.findIndex((c) => c.id === id), have = fresh();
            for (const c of CHAPTERS.slice(0, at)) for (const s of c.steps) {
                if (s.open) have.open = [...new Set([...have.open, ...s.open])];
                if (s.close) have.open = have.open.filter((r) => !s.close.includes(r));
                if (s.give?.gun) have.gun = true;
                if (s.give?.car) { have.cars.push(s.give.car); have.car = s.give.car; }
                if (s.flag) have.flags.push(s.flag);
            }
            have.used = ['drive', 'fast', 'walk', 'act', 'run', 'map', 'bomb', 'gun'];
            have.bank = 2000;
            session++;
            ui.clear(); director.attach();
            newSession({ me: have });
            demo = null; mode = 'city'; shade.v = 1; fade(0, 0.4);
            const ch = CHAPTERS[at];
            if (ch.start) host.place(ch.start);
            campaign.jump(at, stepAt);
        },
    };
    ui.loading(null);
    requestAnimationFrame((n) => { last = n; frame(n); });
    if (q.get('chapter')) game.jump(q.get('chapter'), Number(q.get('step') ?? 0));
    else if (q.get('room')) { newSession({ me: { ...fresh(), used: ['drive', 'fast', 'walk', 'act', 'run', 'map', 'bomb', 'gun'], open: REGIONS.map((r) => r.id), gun: q.has('gun') } }); play(); enter(q.get('room')); } else title();
    return game;
}

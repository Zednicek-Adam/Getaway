// The classic run on the screen: starts it, shows it, and adds it all up at the end. The rules are in core/classic/sim.js.
import { CELLS, CELL, centre } from '../core/constants.js';
import { createClassicSim, CLASSIC, TRACKS } from '../core/classic/sim.js';
import { PLACE_INFO } from '../content/places.js';
import { REGION } from '../content/regions.js';
import { money } from '../ui/logic.js';
import { t } from '../i18n.js';
import { loadRuns, saveRuns } from './save.js';

const HOMES = ['home', 'garage', 'pier', 'lodge', 'motel', 'villa', 'station', 'bakery'];
const CARS = ['coupe', 'hatch', 'wren', 'estate', 'muscle'];
const CODES = { Space: 'bomb', KeyE: 'rocket', KeyR: 'nitro', KeyF: 'brake', KeyQ: 'push' };
const LOOKS = { money: 'cash', bomb: 'dynamite', repair: 'armor', laid: 'dynamite' };
const KEYS = ['banked', 'biggestDeposit', 'longestChase', 'timeAtFiveStars', 'policeDestroyed', 'diamondsStolen', 'timeSurvived'];
const W = CELLS * CELL;

export function createClassic({ city, ui, audio, camera, renderer, cityFx, controls, pop, fade, page, quit, snapped }) {
    let sim = null, over = false, session = 0, fillAt = 0, told = {};
    const say = (id, text) => { if (!told[id]) { told[id] = true; ui.toast(t(text)); } };
    const stored = () => ({ best: {}, top: [], count: 0, ...loadRuns() });
    const cells = (a, b) => Math.abs(a.x - b.x) / CELL + Math.abs(a.y - b.y) / CELL;
    const homeAt = () => ({ x: sim.home.px, y: sim.home.py });

    function start() {
        session++;
        const seed = 1 + Math.floor(Math.random() * 1e6);
        sim = createClassicSim(city, { seed, homes: HOMES, car: CARS[seed % CARS.length] });
        over = false; told = {};
        cityFx.attach(sim);
        snapped();
        camera.snap(sim.player);
        ui.hud.reset();
        ui.mode('classic');
        ui.title({ big: 'Classic', small: REGION[sim.home.region].name, time: 3 });
        ui.hint({ id: 'drive', text: 'Drive off' });
    }
    async function end() {
        if (over) return;
        over = true;
        const mine = session, { run } = sim, s = run.stats, data = stored(), name = t('RUN {n}', { n: data.count + 1 });
        audio.music.sting('fail');
        await new Promise((r) => setTimeout(r, 1300));
        if (mine !== session) return;
        const broke = KEYS.filter((k) => s[k] > (data.best[k] ?? 0)), best = { ...data.best };
        for (const k of broke) best[k] = s[k];
        for (const k of KEYS) best[k] ??= 0;
        const entry = { name, banked: Math.round(s.banked) };
        let place = s.banked > 0 ? data.top.findIndex((r) => entry.banked > r.banked) : -1;
        if (place < 0 && s.banked > 0 && data.top.length < 5) place = data.top.length;
        const top = [...data.top];
        if (place >= 0) top.splice(place, 0, entry);
        top.length = Math.min(5, top.length);
        const keep = () => saveRuns({ best, top, count: data.count + 1 });
        keep();
        const a = await page('results', { why: run.over, run: s, best, broke, top, place, name, save(n) { entry.name = n; keep(); } });
        if (mine !== session) return;
        await fade(1, 0.35);
        if (mine !== session) return;
        if (a.type === 'again') { start(); fade(0, 0.4); } else quit();
    }

    async function garage() {
        if (!sim.atHome()) { audio.play('ui_no'); return; }
        const items = () => Object.entries(TRACKS).map(([id, q]) => ({ id, on: 'car', icon: q.icon, name: q.name, text: q.text, level: sim.run.up[id], max: CLASSIC.prices.length, price: sim.price(id) }));
        await page('shop', { items: items(), cash: sim.run.bank, note: 'Only for this run.', buy: (id) => (sim.buy(id) ? { items: items(), cash: sim.run.bank } : null) });
    }

    const heard = {
        deposit(e) { pop(sim.player.x, sim.player.y, `+${money(e.n)}`, 'gold'); audio.play('reward'); audio.play('cash'); ui.toast(t('{n} is safe', { n: money(e.n) })); },
        caught(e) { audio.play('busted'); camera.kick(0.9); renderer.fx.emit('spark', e.x, e.y, { power: 1.5, n: 16, z: 8 }); if (e.lost) pop(e.x, e.y, `-${money(e.lost)}`, 'red'); if (sim.run.lives > 0) ui.toast(t('They took everything you had on you')); },
        diamond(e) { pop(e.x, e.y, `+${money(CLASSIC.diamond)}`, 'ice'); audio.play('reward'); },
        courier() { ui.toast(t('A diamond courier is on the road')); audio.play('radio', { vol: 0.5 }); },
        launch(e) { audio.play('whoosh'); renderer.fx.emit('smoke', e.x, e.y, { n: 6, z: 6 }); camera.kick(0.2); },
        brake() { audio.play('skid', { vol: 0.35 }); },
        push() { audio.play('thud', { vol: 0.35 }); },
        dry() { audio.play('powerdown'); ui.toast(t('The tank is empty. Push it to a pump')); },
        filling() { audio.play('switch'); }, filled() { audio.play('boost_full', { vol: 0.6 }); },
        item(e) { if (e.item.kind === 'money') { audio.play('cash', { vol: 0.8 }); pop(sim.player.x, sim.player.y, `+${money(CLASSIC.money)}`, 'gold'); say('home', 'It only counts once it is home'); } else audio.play('item'); },
        busted() { end(); },
    };

    return {
        get sim() { return sim; },
        runs: stored,
        start,
        async restart() { session++; await fade(1, 0.25); start(); fade(0, 0.35); },
        // Giving up counts the run as it stands
        leave() { sim.finish('The run is over'); },
        tick(input) {
            const codes = [];
            if (!over) for (const c of input.codes ?? []) { if (CODES[c]) codes.push(CODES[c]); if (c === 'KeyG') garage(); }
            sim.step(over ? {} : { press: input.press, held: input.held, codes });
            for (const e of sim.events.splice(0)) { (heard[e.type] ?? cityFx.event)(e); }
            for (const s of sim.shots) renderer.fx.emit('smoke', s.x, s.y, { n: 1, z: 7 });
            if (sim.run.filling && sim.time > fillAt) { fillAt = sim.time + 0.14; audio.play('count', { vol: 0.4 }); }
            ui.touch.offer(touchOffer());
        },
        hud() {
            const { run } = sim, p = sim.player, dry = run.fuel <= 0, low = run.fuel < 18, pump = [...sim.pumps].sort((a, b) => cells(a, p) - cells(b, p))[0], far = (o) => `${Math.round(cells(o, p)) * 10} m`;
            let objective = 'Pick up money', sub = '';
            if (sim.atHome()) { objective = run.bank >= CLASSIC.prices[0] ? 'Garage' : 'Pick up money'; } else if (sim.pumpHere() && sim.stopped) objective = run.filling ? 'Filling up' : sim.cash + run.bank <= 0 ? 'No money, no petrol' : 'Full'; else if (dry) { objective = 'Push it to a pump'; sub = far(pump); } else if (low) { objective = 'Find a pump'; sub = far(pump); } else if (sim.cash >= 300) { objective = 'Bring it home'; sub = far(homeAt()); }
            return {
                objective, sub, timer: null, progress: null, pack: null, bags: 0, map: true,
                pips: [{ icon: 'person', n: run.lives, of: Math.max(CLASSIC.lives, run.lives) }, { icon: 'shield', n: run.armour, of: sim.cap('armour'), tone: 'blue' }],
                gauge: { icon: 'fuel', value: run.fuel / sim.cap('fuel'), low },
                kit: [{ icon: 'flame', name: 'Nitro', act: 'c_nitro', n: run.charges }, { icon: 'bomb', name: 'Dynamite', act: 'c_bomb', n: run.bombs }, { icon: 'rocket', name: 'Rocket', act: 'c_rocket', n: run.rockets }],
                purse: true, cash: Math.floor(sim.cash), safe: Math.floor(run.bank),
                heat: sim.stars ? { stars: sim.stars, cool: 1 - sim.chaseLeft(), seen: sim.seen } : null,
                prompt: over ? null : offer(), lock: null,
            };
        },
        view: () => ({
            trail: false, looks: LOOKS, shots: sim.shots,
            goals: [{ ...homeAt(), kind: 'go' }, ...sim.pumps.map((q) => ({ x: q.x, y: q.y, across: q.across, kind: 'pump' })), ...sim.vans.filter((v) => !v.dead).map((v) => ({ x: v.x, y: v.y, kind: 'smash' }))],
        }),
        spots: () => ({ goals: [{ ...homeAt(), color: '#f1ecde' }], spots: sim.pumps.map((q) => ({ x: q.x, y: q.y, color: '#6fb0d8', far: sim.run.fuel < 30 })) }),
        map() {
            const p = sim.player, of = (o) => REGION[city.plan.regionOf?.(o) ?? sim.home.region]?.name ?? '';
            return {
                here: { x: p.x / W, y: p.y / W, a: p.a }, next: 'safe', choose: false,
                places: [{ id: 'safe', name: 'Home', text: PLACE_INFO[sim.home.id].name, kind: 'home', district: of(sim.home), x: sim.home.px / W, y: sim.home.py / W }, ...sim.pumps.map((q, i) => ({ id: `pump${i}`, name: 'Petrol', text: '$1 a litre.', kind: 'fuel', district: '', x: q.x / W, y: q.y / W }))],
                lines: [['At home', money(sim.run.bank)], ['On you', money(sim.cash)]],
            };
        },
    };

    // What F, Q or G would do right here, over the car
    function offer() {
        const at = (act, text) => { const [x, y] = renderer.toScreen(sim.player.x * 0.625, sim.player.y * 0.625, 30); return { act, text, x, y, hold: null }; };
        if (sim.atHome()) return at('c_garage', 'Garage');
        if (sim.run.fuel <= 0 && !sim.pumpHere()) return at('c_push', 'Push');
        if (sim.pumpHere() && sim.stopped) return at('c_stop', 'Go');
        if (sim.pumps.some((q) => cells(q, sim.player) < 2.6) && !sim.stopped) return at('c_stop', 'Fill up');
        return null;
    }
    function touchOffer() {
        if (sim.atHome()) return { icon: 'house', code: 'KeyG', label: 'Garage' };
        if (sim.run.fuel <= 0 && !sim.pumpHere()) return { icon: 'push', code: 'KeyQ', label: 'Push' };
        const pump = sim.pumps.some((q) => cells(q, sim.player) < 3);
        return { icon: sim.stopped ? 'push' : pump ? 'fuel' : 'stop', code: 'KeyF', label: sim.stopped ? 'Go' : pump ? 'Fill up' : 'Stop' };
    }
}

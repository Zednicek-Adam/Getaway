import { View } from '../render/view';
import { World } from '../core/world';
import { REGIONS } from '../core/regions';
import { CHAPTERS } from '../core/story';
import { CARS } from '../core/cars';
import { CONFIG } from '../core/config';
import { randomSeed } from '../core/rng';
import { stockUpgrades } from '../garage';
import { formatDuration, recordBests, recordTopRun, renameTopRun, summarizeRun } from '../bests';
import { dailyRegion, dayKey, shareText } from '../daily';
import { newStamps } from '../stamps';
import { regionOpen } from '../progress';
import { getBrowserStorage, loadSave, SAVE_KEY, writeSave } from '../storage';
import { initLanguage, t } from '../i18n';
import { Engine } from '../audio/engine';
import { Soundscape } from '../audio/soundscape';
import { Input } from './input';
import { Session } from './session';
import { Director } from './director';
import { Coach } from './coach';
import { UI } from '../ui/ui';
import { Hud } from '../ui/hud';
import { money } from '../ui/dom';
import { onClack } from '../ui/flap';
import * as screens from '../ui/screens';

// The whole program: one canvas, one UI layer, one sound engine, and either a
// session being driven or a bot doing laps behind the menus.

const STEP = 1 / 60;
const PIXELS = { fine: 0.7, normal: 1, chunky: 1.7 };

export class App {
    constructor(root, canvas) {
        this.root = root;
        this.canvas = canvas;
        this.storage = getBrowserStorage();
        initLanguage(this.storage, navigator.language);
        this.save = loadSave(this.storage);
        // First visit from someone who asks for less motion: start calm
        if (!this.storage.getItem(SAVE_KEY) && matchMedia('(prefers-reduced-motion: reduce)').matches) Object.assign(this.save.settings, { shake: false, flash: false });
        this.sound = new Engine(this.storage, { base: import.meta.env.BASE_URL });
        this.scape = new Soundscape(this.sound);
        this.view = new View(canvas);
        this.view.onSkid = (p) => { if (this.session?.locals.includes(p.index)) this.sound.play('skid', { gain: p.nitro > 0 ? 0.9 : 0.5, rate: 0.9 + Math.random() * 0.25 }); };
        this.view.onFright = (o) => {
            const s = this.session;
            if (!s || this.hold || this.ui.open) return;
            const d = Math.min(...s.locals.map((n) => Math.hypot(s.world.players[n].px - o.x, s.world.players[n].py - o.z)));
            if (d < 4) this.sound.play({ leap: 'leap', fly: 'fly', flap: 'cluck', slide: 'slide' }[o.how], { gain: (o.how === 'leap' ? 0.35 : 0.55) * (1 - d / 5), rate: 0.85 + Math.random() * 0.4, guard: o.how === 'leap' ? 0.4 : 0.09 });
        };
        this.ui = new UI(root.querySelector('#screens'), this.sound);
        this.hudRoot = root.querySelector('#huds');
        this.huds = [];
        this.session = null;
        this.demo = null;
        this.net = null;
        this.queues = [[], []];
        this.acc = 0;
        this.director = new Director(this);
        this.coach = new Coach(this);
        this.input = new Input({
            driving: () => this.driving,
            layout: () => (this.session?.locals.length === 2 ? 'duo' : 'solo'),
            action: (slot, a) => this.action(slot, a),
            menu: (name) => this.ui.menu(name),
            pause: () => this.pause(),
            konami: () => this.konami(),
            any: () => this.sound.unlock(),
        });
        onClack((n) => this.sound.play('flap', { gain: Math.min(0.8, 0.25 + n * 0.02), rate: 0.9 + Math.random() * 0.25, guard: 0.03 }));
        this.applySettings();
        addEventListener('resize', () => this.resize());
        const away = () => { if (this.driving && !this.net) this.pause(); };
        addEventListener('blur', away);
        // A phone that switches apps only says so here
        document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
        this.resize();
        this.title();
        this.lastFrame = performance.now();
        requestAnimationFrame((now) => this.frame(now));
    }

    persist() { writeSave(this.storage, this.save); }

    applySettings() {
        const s = this.save.settings;
        this.view.pixel = PIXELS[s.pixels];
        this.view.shake = s.shake ? 1 : 0;
        this.view.flashes = s.flash;
        document.documentElement.lang = this.lang = t('lang.name') === 'ENGLISH' ? 'en' : 'es';
    }

    resize() {
        const dpr = Math.min(2, devicePixelRatio || 1);
        this.view.resize(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr));
        this.placeHuds();
    }

    placeHuds() {
        const rects = this.view.rects(this.huds.length);
        this.huds.forEach((hud, i) => hud.place(rects[i], innerWidth, innerHeight));
    }

    clockText() {
        const d = new Date();
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    // Somebody is steering: a session is on and nothing is in the way
    get driving() { return !!this.session && !this.hold && !this.ui.open; }

    // --- the title and the bot behind it ----------------------------------------

    title() {
        this.endSession();
        this.hold = false;
        if (!this.demo) this.startDemo();
        document.body.dataset.scene = 'title';
        this.sound.music('theme');
        this.sound.mood({});
        screens.title(this);
    }

    startDemo() {
        const reached = REGIONS.filter((r, i) => i === 0 || this.save.done.includes(REGIONS[i - 1].id));
        const pool = reached.length > 1 ? reached : REGIONS.slice(0, 1);
        const region = this.demoRegion = pool[Math.floor(Math.random() * pool.length)].id;
        const w = new World({ mode: 'line', region, seed: randomSeed(), players: [{ bot: true, car: this.save.car, paint: this.save.paint }], lives: 99 });
        for (let i = 0; i < 400; i++) { w.step(1 / 30); w.drain(); }
        w.addStars(3);
        this.demo = w;
        this.demoLeft = 45;
        this.view.setWorld(w);
        this.view.setCameras([0], { zoom: 0.92, shift: 0.26 });
    }

    endSession() {
        this.session = null;
        this.scape.stop();
        this.huds.forEach((hud) => hud.el.remove());
        this.huds = [];
        this.director.reset();
    }

    // --- starting something -----------------------------------------------------------

    driver(who = 0, more = {}) {
        const { save } = this;
        const its = this.net && who ? this.net.peer : { car: who ? save.car2 : save.car, paint: who ? save.paint2 : save.paint };
        // Two of the same colour is a guessing game, so the second one gets a respray
        const paint = who && its.paint === save.paint ? (save.paint === 'sky' ? 'orange' : 'sky') : its.paint;
        return { ...its, paint, name: `P${who + 1}`, ...more };
    }

    // Which drivers are on this screen: both, unless one is far away
    get seats() { return this.net ? [0] : [0, 1]; }

    crewOf(coop) { return coop ? [this.driver(0), this.driver(1)] : [this.driver(0)]; }

    newStory({ coop }) {
        this.save.story = { chapter: 0, bank: 0, upgrades: stockUpgrades() };
        this.persist();
        this.startStory(0, { coop });
    }

    startStory(chapter, { coop = false } = {}) {
        this.begin({ mode: 'story', chapter, players: this.crewOf(coop), locals: coop ? this.seats : [0] }, this.save.story ?? { bank: 0, upgrades: stockUpgrades() });
    }

    // The same run for everybody, so the same car too
    startDaily() {
        const day = dayKey();
        this.begin({ mode: 'line', daily: day, region: dailyRegion(day), players: [this.driver(0, { car: 'brick' })], locals: [0] });
    }

    startLine(region, coop = false) {
        this.begin({ mode: 'line', region, players: this.crewOf(coop), locals: coop ? this.seats : [0] });
    }

    startDuo(mode, region) {
        if (mode === 'line') { this.startLine(region, true); return; }
        this.begin(this.versus(mode, region));
    }

    // Who's in the car park for a versus round. The loser of the last duel
    // picks up the badge, so it swaps every time.
    versus(mode, region) {
        const locals = this.seats;
        if (mode === 'duel') {
            this.badge = this.badge === 1 ? 0 : 1;
            return { mode, region, players: [0, 1].map((i) => this.driver(i, { team: i === this.badge ? 'cop' : 'robber' })), locals };
        }
        const bots = [['bento', 'mint'], ['madam', 'violet']].map(([car, paint], i) => ({ car, paint, name: ['MAGS', 'FUSE'][i], bot: true }));
        return { mode, region, players: [this.driver(0), this.driver(1), ...bots], locals };
    }

    begin(setup, checkpoint = null) {
        this.endSession();
        this.demo = null;
        this.setup = setup;
        this.checkpoint = checkpoint;
        this.session = new Session(setup, checkpoint);
        this.enterWorld();
        const s = this.session;
        if (this.net) this.net.sendStart(s);
        if (s.mode === 'story' && !this.net && !setup.heard) {
            this.hold = true;
            this.talk('intro', () => { this.hold = false; this.ui.close(); this.sound.music('gameplay'); });
        } else {
            this.ui.close();
            this.hold = false;
            this.sound.music('gameplay');
        }
    }

    // The host started something: build the same world and just watch it
    beginGuest({ setup, stop, legs }) {
        this.endSession();
        this.demo = null;
        this.setup = setup;
        this.checkpoint = null;
        const s = this.session = new Session(setup);
        Object.assign(s, { stop, legs });
        s.build(setup.seed);
        this.hold = false;
        this.ending = null;
        this.ui.close();
        this.enterWorld();
        this.sound.music('gameplay');
    }

    // A fresh world on screen: view, cameras, HUDs
    enterWorld() {
        const s = this.session;
        this.huds.forEach((hud) => hud.el.remove());
        this.view.setWorld(s.world);
        this.view.setCameras(s.locals);
        this.huds = s.locals.map((player, slot) => new Hud(this, slot, player));
        this.hudRoot.replaceChildren(...this.huds.map((hud) => hud.el));
        this.placeHuds();
        this.queues = [[], []];
        document.body.dataset.scene = 'drive';
        document.body.dataset.region = s.region.id;
        document.body.dataset.split = s.locals.length;
        this.director.reset();
        const name = t(`region.${s.region.id}`);
        this.huds.forEach((hud) => hud.toast(name, '.where'));
    }

    talk(part, done) {
        const c = this.session.chapter;
        const lines = c[part].map((who, i) => ({ who, text: t(`ch.${c.id}.${part}.${i}`) }));
        const place = part === 'intro' ? { over: t('route.stop', { n: this.setup.chapter + 1 }), name: t(`region.${c.region}`), under: t(`region.${c.region}.tip`) } : null;
        this.sound.music('theme');
        screens.dialogue(this, lines, done, { place });
    }

    // From the top, or for a chapter from the job that went wrong. Either way
    // the briefing has been heard.
    restart(from = null, checkpoint = this.checkpoint) {
        const { setup } = this;
        this.begin({ ...setup, seed: undefined, from, heard: true }, checkpoint);
    }

    // --- while driving ------------------------------------------------------------------------

    action(slot, a) {
        const s = this.session;
        if (!s) return;
        const p = s.world.players[s.locals[slot]];
        if (!p) return;
        if (a.type === 'garage') { if (s.canShop(p)) this.openShop(p); return; }
        if (this.net?.guest) this.net.sendAction(a);
        else this.queues[slot].push(a);
    }

    openShop(p) {
        this.sound.play('select');
        this.sound.mood({ muffled: true });
        screens.shop(this, p.index);
    }

    buy(player, track) {
        if (this.net?.guest) { this.net.sendBuy(track); return true; }
        const ok = this.session.world.buy(this.session.world.players[player], track);
        if (ok) this.sound.play('buy');
        return ok;
    }

    pause() {
        if (!this.driving) return;
        this.sound.play('back');
        this.sound.mood({ muffled: true });
        screens.pause(this);
    }

    resume() {
        this.ui.close();
        this.sound.play('select');
        this.sound.mood({});
        this.acc = 0;
    }

    quit() {
        const s = this.session;
        if (s && s.mode === 'line' && !this.net) this.fileRun(s);
        this.net?.close();
        this.net = null;
        this.ui.close();
        this.title();
    }

    // --- endings -----------------------------------------------------------------------------------

    // Bests and the top five only take free runs, so they stay comparable
    fileRun(s) {
        const { save } = this;
        save.runsPlayed++;
        const summary = { ...summarizeRun(s.run), name: t('end.runName', { n: save.runsPlayed }) };
        const { bests, newBests } = recordBests(save.bests, summary);
        const { topRuns, rank } = recordTopRun(save.topRuns, summary);
        save.bests = bests;
        save.topRuns = topRuns;
        const day = s.setup.daily;
        if (day && s.run.banked > (save.daily?.day === day ? save.daily.banked : 0)) save.daily = { day, banked: s.run.banked };
        this.persist();
        return { newBests, rank, name: summary.name };
    }

    markDone(id) {
        if (this.save.done.includes(id)) return null;
        this.save.done.push(id);
        this.persist();
        return CARS.find((c) => c.unlock === id)?.id ?? null;
    }

    finished(over) {
        const s = this.session;
        this.hold = true;
        this.sound.music(null);
        this.sound.fade(0.6);
        const good = over.result === 'cleared' || over.result === 'win' || over.result === 'robbers';
        this.sound.play(good ? 'cleared' : 'failed');
        this.huds.forEach((hud) => hud.el.classList.add('fade'));
        this.checkStamps();
        const token = this.ending = {};
        setTimeout(() => {
            if (this.ending !== token || this.session !== s) return;
            this.scape.stop();
            document.body.dataset.scene = 'over';
            if (this.net?.guest) this.endGuest(s, over);
            else if (s.mode === 'story') this.endStory(s, over);
            else if (s.mode === 'line') this.endLine(s, over);
            else this.endVersus(s, over);
        }, good ? 1700 : 1500);
    }

    // The guest sees the result and waits for the host to move on
    endGuest(s, over) {
        const good = over.result !== 'busted';
        const head = over.result === 'win' ? t('end.winner', { name: s.world.players[over.winner].name }) : t(`end.${over.result}`);
        screens.ticket(this, {
            title: head, sub: t('net.hostPicks'), stamp: t('step.done'), good,
            rows: s.mode === 'hotbag' ? [...s.world.players].sort((a, b) => b.score - a.score).map((p) => [p.name, money(p.score)]) : [[t('hud.bank'), money(s.world.wallet.bank)]],
            actions: [[t('end.board'), () => this.quit(), '.ghost']],
        });
    }

    endStory(s, over) {
        const c = s.chapter;
        const i = this.setup.chapter;
        const board = [t('end.board'), () => this.quit(), '.ghost'];
        if (over.result !== 'cleared') {
            screens.ticket(this, {
                title: t('end.busted'), sub: t(`region.${c.region}`), stamp: t('end.stamp'), rows: screens.runRows(s.run),
                actions: [[t('end.retry'), () => this.restart(s.world.mission.resume, s.wallet), '.go'], board],
            });
            return;
        }
        const next = { chapter: i + 1, bank: s.wallet.bank, upgrades: { ...s.wallet.upgrades } };
        this.save.story = next;
        const car = this.markDone(c.region);
        this.persist();
        const last = i + 1 >= CHAPTERS.length;
        const finish = () => screens.ticket(this, {
            title: last ? t('end.win') : t('end.cleared'), sub: t(`region.${c.region}`), stamp: last ? t('note.done') : t('step.done'), good: true,
            extra: screens.line(this, { at: i + 1, crew: true }), rows: screens.runRows(s.run),
            actions: [last ? [t('menu.credits'), () => { this.quit(); screens.credits(this); }, '.go'] : [t('end.nextStop'), () => this.startStoryNext(i + 1), '.go'], board],
        });
        const showCar = () => (car ? screens.announce(this, { car, title: t('unlock.new'), text: `${t(`car.${car}`)}. ${t(`car.${car}.text`)}` }, finish) : finish());
        const showCrew = () => (c.crew ? screens.announce(this, { who: c.crew, title: t('perk.joined', { name: t(`name.${c.crew}`) }), text: t(`perk.${c.crew}`) }, showCar) : showCar());
        this.talk('outro', showCrew);
    }

    startStoryNext(chapter) {
        this.begin({ ...this.setup, chapter, seed: undefined, from: null, heard: false }, this.save.story);
    }

    endLine(s, over) {
        if (over.result === 'cleared') {
            // Today's train can stop anywhere, but it doesn't open a stop you haven't reached
            const car = s.region.id === 'terminus' || !regionOpen(this.save, s.region.id) ? null : this.markDone(s.region.id);
            const at = (s.stop % REGIONS.length) + 1;
            const go = () => {
                s.nextStop();
                this.hold = false;
                this.ui.close();
                this.enterWorld();
                this.net?.sendStart(s);
                this.sound.music('gameplay');
            };
            const show = () => screens.ticket(this, {
                title: t('end.cleared'), sub: `${t(`region.${s.region.id}`)} > ${t(`region.${REGIONS[(s.stop + 1) % REGIONS.length].id}`)}`, stamp: t('step.done'), good: true,
                extra: screens.line(this, { at: at % REGIONS.length }),
                rows: [[t('hud.bank'), money(s.wallet.bank)], [t('end.stops'), String(s.legs + 1)], [t('route.rate'), `X${1 + CONFIG.LINE.PAY_STEP * (s.stop + 1)}`], [t('route.nextFare'), money(CONFIG.LINE.FARE + CONFIG.LINE.FARE_STEP * (s.legs + 1))]],
                actions: [[t('end.nextStop'), go, '.go'], [t('end.board'), () => this.quit(), '.ghost']],
            });
            if (car) screens.announce(this, { car, title: t('unlock.new'), text: `${t(`car.${car}`)}. ${t(`car.${car}.text`)}` }, show); else show();
            return;
        }
        const { newBests, rank, name } = this.fileRun(s);
        const day = s.setup.daily;
        const text = shareText({
            name: `${t('title.the')} ${t('title.name')}: ${t('title.sub')}`, day, banked: money(s.run.banked), stops: s.legs, time: formatDuration(s.run.survivedMs / 1000),
            url: location.origin + location.pathname, words: { daily: t('daily.title'), line: t('route.title'), stops: t('end.stops') },
        });
        screens.ticket(this, {
            title: t('end.busted'), sub: `${t(`region.${s.region.id}`)}. ${t('end.stops')}: ${s.legs}`, stamp: t('end.stamp'), rows: screens.runRows(s.run, newBests),
            name: rank && !this.net ? { rank, value: name, save: (v) => { this.save.topRuns = renameTopRun(this.save.topRuns, rank, v); this.persist(); } } : null,
            share: text,
            actions: [[t('end.again'), () => this.again(), '.go'], [t('end.board'), () => { this.net?.close(); this.net = null; this.title(); }, '.ghost']],
        });
    }

    endVersus(s, over) {
        const w = s.world;
        const head = over.result === 'win' ? t('end.winner', { name: w.players[over.winner].name }) : t(`end.${over.result}`);
        const rows = s.mode === 'hotbag'
            ? [...w.players].sort((a, b) => b.score - a.score).map((p) => [p.name, money(p.score)])
            : [[t('hud.robber'), money(w.wallet.bank)], [t('hud.cop'), t('hud.caught', { n: CONFIG.DUEL.BUSTS - Math.max(0, w.players.find((p) => p.team === 'robber').lives), total: CONFIG.DUEL.BUSTS })]];
        screens.ticket(this, {
            title: head, sub: over.reason === 'time' ? t('end.time') : t(`duo.${s.mode}`), stamp: t('step.done'), good: true, rows,
            actions: [[t('end.again'), () => this.again(), '.go'], [t('end.board'), () => this.quit(), '.ghost']],
        });
    }

    again() {
        if (this.net) { this.net.again(); return; }
        const { mode, region } = this.setup;
        if (mode === 'duel' || mode === 'hotbag') this.begin(this.versus(mode, region)); else this.restart();
    }

    checkStamps() {
        const s = this.session;
        if (!s || this.net?.guest || (s.mode !== 'story' && s.mode !== 'line')) return;
        for (const id of newStamps(s, this.save)) {
            this.save.stamps.push(id);
            this.persist();
            this.sound.play('punch', { guard: 0 });
            this.huds.forEach((hud) => hud.toast(`${t('stamps.new')}: ${t(`stamp.${id}`)}`, '.gold.long', `stamp-${id}`));
        }
    }

    // --- secrets ------------------------------------------------------------------------------------

    konami() {
        this.view.palette = this.view.palette ? 0 : 1;
        this.sound.play('secret');
        if (!this.save.secrets.includes('konami')) { this.save.secrets.push('konami'); this.persist(); }
        this.huds.forEach((hud) => hud.toast(t('toast.konami'), '.gold'));
        if (this.view.palette && this.ui.open) this.root.classList.add('phosphor'); else this.root.classList.toggle('phosphor', !!this.view.palette);
    }

    foundSecret(id, p) {
        const w = this.session.world;
        const prize = { city: 'loaf', desert: 'visitor' }[id];
        const fresh = !this.save.secrets.includes(prize ?? id);
        const amount = fresh ? 1000 : 100;
        if (!this.net?.guest) {
            if (id === 'docks' || id === 'terminus') { p.carried += amount; }
            if (id === 'snow') { w.chase = 0; w.stars = 0; w.heat = 0; }
        }
        if (fresh) { this.save.secrets.push(prize ?? id); this.persist(); }
        this.sound.play('secret');
        const hud = this.huds.find((o) => o.player === p.index) ?? this.huds[0];
        hud?.toast(t(`secret.${id}`, { amount: money(amount) }), '.gold.long');
    }

    // --- online ---------------------------------------------------------------------------------------

    async online() {
        const { startOnline } = await import('../net/online');
        startOnline(this);
    }

    // --- the loop ---------------------------------------------------------------------------------------

    // Slow machine? Give up a little picture for a lot of speed, once per step
    watchSpeed(dt) {
        this.pace = (this.pace ?? 1 / 60) * 0.97 + dt * 0.03;
        this.slowFor = this.pace > 1 / 42 ? (this.slowFor ?? 0) + dt : 0;
        if (this.slowFor > 2.5) { this.slowFor = 0; this.pace = 1 / 60; this.view.ease(); }
    }

    frame(now) {
        requestAnimationFrame((n) => this.frame(n));
        const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
        this.lastFrame = now;
        this.input.poll();
        if (!document.hidden) this.watchSpeed(dt);
        this.advance(dt);
    }

    advance(dt) {
        const s = this.session;
        if (s) {
            const running = this.net ? !this.hold : this.driving;
            if (running) {
                if (this.net?.guest) this.net.guestTick(dt);
                else {
                    this.acc = Math.min(0.1, this.acc + dt);
                    while (this.acc >= STEP && !s.world.over) {
                        this.acc -= STEP;
                        const inputs = [];
                        s.locals.forEach((index, slot) => { inputs[index] = this.queues[slot]; });
                        if (this.net) inputs[1] = this.net.takeInputs();
                        s.world.step(STEP, inputs);
                        this.queues = [[], []];
                    }
                }
                const events = s.world.drain();
                this.net?.hostTick?.(dt, events);
                for (const p of s.world.players) if (!this.net?.guest) p.h = s.world.airHeight(p);
                for (const e of events) this.happen(e);
                this.stampIn = (this.stampIn ?? 1) - dt;
                if (this.stampIn <= 0) { this.stampIn = 1; this.checkStamps(); }
                this.scape.update(s.world, s.locals.map((i) => s.world.players[i]), dt);
            } else if (this.scape.loops.size && !this.net) this.scape.stop();
            this.view.setMarkers(this.hold ? [] : s.locals.flatMap((i) => s.markers(i)).slice(0, 8));
            this.view.render(running || this.hold ? dt : 0);
            for (const hud of this.huds) hud.update(dt);
            this.director.update(dt);
            if (running) this.coach.update(dt);
        } else if (this.demo) {
            this.demo.step(Math.min(dt, 0.05));
            for (const e of this.demo.drain()) this.view.onEvent(e);
            for (const p of this.demo.players) p.h = this.demo.airHeight(p);
            this.demoLeft -= dt;
            if (this.demoLeft <= 0 || this.demo.over) this.startDemo();
            this.view.setMarkers([]);
            this.view.render(dt);
        }
    }

    // One thing the world reported: picture, sound, words
    happen(e) {
        this.view.onEvent(e);
        this.director.on(e);
        if (e.type === 'over') this.finished(e);
    }
}

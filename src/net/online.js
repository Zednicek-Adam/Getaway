import { Link, linkSupported } from './link';
import { takeSnapshot, applySnapshot } from './snapshot';
import { CARS, PAINTS } from '../core/cars';
import { TRACKS } from '../garage';
import { REGIONS } from '../core/regions';
import { t } from '../i18n';
import * as screens from '../ui/screens';

// Playing with somebody somewhere else. The host runs the only real world and
// streams it; the guest sends steering and draws what comes back.

const SNAP_EVERY = 1 / 20;
const ACTIONS = ['steer', 'bomb', 'rocket', 'nitro', 'stop', 'push', 'horn'];

export function startOnline(app) {
    const back = () => { app.net?.close(); app.net = null; app.title(); };
    const blocked = () => screens.notice(app, t('net.title'), t('net.none'), [[t('common.back'), back]]);
    if (!linkSupported()) { blocked(); return; }
    screens.onlineMenu(app, {
        back,
        host: async () => {
            const net = app.net = new Net(app, false);
            const show = (code) => screens.onlineCodes(app, { sendLabel: t('net.step1'), code, pasteLabel: code && t('net.step2'), onPaste: (text) => net.link.accept(text).catch(() => false), back });
            show(null);
            const code = await net.link.invite().catch(() => null);
            if (!code) { if (app.net === net) blocked(); return; }
            if (app.net === net) show(code);
        },
        join: () => {
            const net = app.net = new Net(app, true);
            screens.onlineCodes(app, {
                pasteLabel: t('net.join1'), back,
                onPaste: async (text) => {
                    let reply = null;
                    try { reply = await net.link.answer(text); } catch (e) { if (e.message === 'blocked' && app.net === net) { blocked(); return true; } }
                    if (!reply) return false;
                    if (app.net === net) screens.onlineCodes(app, { sendLabel: t('net.join2'), code: reply, note: t('net.wait'), back });
                    return true;
                },
            });
        },
    });
}

export class Net {
    constructor(app, guest) {
        this.app = app;
        this.guest = guest;
        this.inputs = [];
        this.since = 0;
        this.seq = 0;
        this.last = -1;
        this.silent = 0;    // seconds since the host was last heard from
        this.world = 0;     // which world a snapshot belongs to
        this.peer = { car: 'cabbie', paint: 'sky' };
        this.link = new Link({ open: () => this.opened(), message: (m) => this.message(m), close: () => this.dropped() });
    }

    opened() {
        const { car, paint } = this.app.save;
        this.link.send({ k: 'hello', car, paint });
        this.app.sound.play('stepDone');
        if (this.guest) this.wait(); else this.choose();
    }

    wait() {
        screens.notice(this.app, t('net.connected'), t('net.hostPicks'), [[t('common.back'), () => this.app.quit()]]);
    }

    // The host's menu between games
    choose() {
        const { app } = this;
        app.endSession();
        if (!app.demo) app.startDemo();
        const el = screens.versusCards(app, (mode) => {
            if (mode === 'story') app.startStory(Math.min(app.save.story?.chapter ?? 0, 4), { coop: true });
            else screens.route(app, (region) => app.startDuo(mode, region), () => this.choose());
        });
        app.ui.show(wrap(el, () => app.quit()), { back: () => app.quit() });
    }

    // --- host ------------------------------------------------------------------------

    sendStart(s) {
        if (this.guest) return;
        this.world++;
        this.inputs = [];
        this.link.send({ k: 'start', n: this.world, setup: { ...s.setup, seed: s.seed, region: s.region.id, locals: [1] }, stop: s.stop, legs: s.legs });
    }

    takeInputs() {
        const out = this.inputs;
        this.inputs = [];
        return out;
    }

    hostTick(dt, events) {
        if (this.guest) return;
        if (events.length) this.link.send({ k: 'ev', n: this.world, ev: events.map((e) => ({ ...e, x: r(e.x), y: r(e.y) })) });
        this.since += dt;
        if (this.since < SNAP_EVERY) return;
        this.since = 0;
        this.link.stream({ k: 'snap', n: this.world, q: this.seq++, s: takeSnapshot(this.app.session.world) });
    }

    again() {
        if (this.guest) return;
        const { app } = this;
        const { mode, region } = app.setup;
        if (mode === 'duel' || mode === 'hotbag') app.begin(app.versus(mode, region)); else app.restart();
    }

    // --- guest -----------------------------------------------------------------------

    sendAction(a) { this.link.send({ k: 'act', a }); }
    sendBuy(track) { this.link.send({ k: 'buy', track }); }

    // Between snapshots, keep things rolling the way they were going
    guestTick(dt) {
        const w = this.app.session.world;
        w.train.head = w.train.rail.wrap(w.train.head + w.train.v * dt);
        // Nothing for a while: the host's tab is probably in the background,
        // where browsers stop the clock
        this.silent += dt;
        if (this.silent < 1.5) return;
        this.silent = -2;
        this.app.huds.forEach((hud) => hud.toast(t('net.quiet'), '.bad', 'quiet'));
    }

    // --- both -------------------------------------------------------------------------

    message(m) {
        const { app } = this;
        const w = app.session?.world;
        if (m.k === 'bye') this.link.lost();
        else if (m.k === 'hello') {
            this.peer = { car: CARS.some((c) => c.id === m.car) ? m.car : 'cabbie', paint: PAINTS.some((p) => p.id === m.paint) ? m.paint : 'sky' };
        } else if (!this.guest) {
            // Whatever a guest sends is only ever one of these two things
            if (m.k === 'act' && ACTIONS.includes(m.a?.type) && this.inputs.length < 12) this.inputs.push({ type: m.a.type, dir: Number(m.a.dir) & 3 });
            if (m.k === 'buy' && TRACKS.includes(m.track) && w) w.buy(w.players[1], m.track);
        } else if (m.k === 'start') {
            if (!REGIONS.some((o) => o.id === m.setup.region)) return;
            this.world = m.n;
            this.last = -1;
            this.silent = 0;
            app.beginGuest(m);
        } else if (m.k === 'snap') {
            if (!w || m.n !== this.world || m.q <= this.last || w.over) return;
            this.last = m.q;
            this.silent = 0;
            applySnapshot(w, m.s);
        } else if (m.k === 'ev') {
            if (!w || m.n !== this.world) return;
            for (const e of m.ev) {
                // The last snapshot is older than the final sums
                if (e.type === 'over') { const { type, bank, ...over } = e; w.over = over; w.wallet.bank = bank; }
                app.happen(e);
            }
        } else if (m.k === 'wait') this.wait();
    }

    dropped() {
        const { app } = this;
        if (app.net !== this) return;
        app.net = null;
        const wasOn = !!app.session;
        app.endSession();
        app.hold = false;
        if (!app.demo) app.startDemo();
        document.body.dataset.scene = 'title';
        screens.notice(app, t('net.title'), wasOn ? t('net.lost') : t('net.fail'), [[t('common.back'), () => app.title()]]);
    }

    close() { this.link.close(); }
}

const r = (n) => (n === undefined ? undefined : Math.round(n * 100) / 100);

function wrap(cards, leave) {
    const el = document.createElement('div');
    el.className = 'screen sheet';
    const p = document.createElement('p');
    p.className = 'lead';
    p.textContent = t('net.pick');
    const b = document.createElement('button');
    b.className = 'btn ghost';
    b.textContent = t('common.back');
    b.addEventListener('click', leave);
    el.append(p, cards, b);
    return el;
}

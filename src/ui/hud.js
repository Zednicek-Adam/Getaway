import { h, icon, money, setText } from './dom';
import { flapRow } from './flap';
import { face } from './portraits';
import { t } from '../i18n';
import { CONFIG } from '../core/config';

// One driver's heads-up display, laid over their part of the screen. Built
// once per run, then update() each frame writes only what changed.

const MAP_SCALE = 2;
const ARMS = ['bomb', 'rocket', 'nitro'];

export class Hud {
    // opts: { app, slot (which viewport), player (index in the world), touch }
    constructor(app, slot, player) {
        this.app = app;
        this.slot = slot;
        this.player = player;
        const w = app.session.world;
        const p = w.players[player];
        const touch = app.input.touch && app.session.locals.length === 1;
        const press = (type) => ({ onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); app.action(slot, { type }); } });

        this.cash = h('div.cash');
        this.bank = h('div.bank');
        this.combo = h('div.combo', this.comboText = h('b'), h('i.bar', this.comboBar = h('i')));
        this.ticket = h('div.ticket', this.ticketText = h('span'), this.ticketCount = h('b'));
        this.job = h('div.ticket.job', { hidden: true }, this.jobText = h('span'), this.jobCount = h('b'));
        this.stars = h('div.stars', Array.from({ length: 5 }, () => h('i.star')));
        this.chase = h('div.chase', h('i.bar', this.chaseBar = h('i')), this.chaseText = h('span'));
        this.train = flapRow('', 13, { cls: '.small', still: true });
        this.map = h('canvas.minimap', { width: w.map.size * MAP_SCALE, height: w.map.size * MAP_SCALE });
        this.lives = h('div.pips');
        this.armor = h('div.pips');
        this.fuel = h('div.fuel', icon('fuel'), h('i.bar', this.fuelBar = h('i')));
        this.slots = Object.fromEntries(ARMS.map((a) => {
            const el = h(`button.slot.slot-${a}`, { tabIndex: -1, ...press(a) }, icon(a === 'nitro' ? 'bolt' : a), h('b'), h('small'));
            return [a, el];
        }));
        this.pass = h('div.passes');
        this.drive = h('div.touch', { hidden: !touch },
            this.shopBtn = h('button.slot.round', { hidden: true, ...press('garage') }, icon('wrench')),
            this.pushBtn = h('button.slot.round.wide', { hidden: true, ...press('push') }, t('help.push')),
            h('button.slot.round.horn', press('horn'), '!'),
            this.stopBtn = h('button.slot.round', press('stop'), h('i.brake')));
        this.pauseBtn = h('button.slot.round.pausebtn', { hidden: !touch, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); app.pause(); } }, h('i.pauseico'));
        this.arrow = h('div.arrow', h('i'), this.arrowText = h('b'));
        this.toastBox = h('div.toasts');
        this.pops = h('div.pops');
        this.bubble = h('div.bubble', { hidden: true });
        this.start = h('div.start', t('hud.start'));

        this.el = h(`div.hud${touch ? '.touching' : ''}`,
            h('div.tl', this.cash, this.bank, this.combo, this.ticket, this.job),
            h('div.tc', this.stars, this.chase),
            h('div.tr', h('div.maprow', this.pauseBtn, h('div.mapframe', this.map)), this.train),
            h('div.bl', this.drive, h('div.row', this.lives, this.armor), this.fuel),
            h('div.br', this.pass, h('div.row', ARMS.map((a) => this.slots[a]))),
            this.toastBox, this.start, this.bubble, this.arrow, this.pops);
        // On a phone the bottom of the screen is thumbs, so calls join the messages
        if (touch) this.toastBox.append(this.bubble);
        this.el.dataset.team = p.team;
        this.drawBase(w);
        this.shown = { cash: 0, bank: 0 };
        this.toasts = new Map();
        this.tick = 0;
    }

    place(rect, width, height) {
        const w = rect.w * width, hh = rect.h * height;
        const u = Math.max(0.55, Math.min(1.7, Math.min(w / 860, hh / 560)));
        Object.assign(this.el.style, { left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` });
        this.el.style.setProperty('--u', `${u}px`);
        this.rect = { x: rect.x * width, y: rect.y * height, w, h: hh, u };
    }

    // The static part of the minimap: streets, rails, water
    drawBase(w) {
        const { map } = w;
        const c = document.createElement('canvas');
        c.width = c.height = map.size * MAP_SCALE;
        const g = c.getContext('2d');
        const look = w.region.look;
        for (let y = 0; y < map.size; y++) {
            for (let x = 0; x < map.size; x++) {
                const v = map.get(x, y);
                g.fillStyle = map.isRail(x, y) ? '#b08a5a' : map.isRoad(x, y) ? '#77759a' : v === 5 ? '#2c6f88' : '#1d1b2b';
                if (map.isIce(x, y)) g.fillStyle = '#9fdcf4';
                g.fillRect(x * MAP_SCALE, y * MAP_SCALE, MAP_SCALE, MAP_SCALE);
            }
        }
        const dot = (o, color, s = 4) => { g.fillStyle = color; g.fillRect(o.x * MAP_SCALE - 1, o.y * MAP_SCALE - 1, s, s); };
        for (const f of map.fuel) dot(f, '#5fe08a');
        dot(map.station.pad, '#7fd4ff');
        dot(map.base.pad, '#ffc83d', 5);
        this.base = c;
        this.look = look;
    }

    drawMap(w, p) {
        const g = this.map.getContext('2d');
        const dot = (x, y, color, s = 3) => { g.fillStyle = color; g.fillRect(Math.round(x * MAP_SCALE - s / 2), Math.round(y * MAP_SCALE - s / 2), s, s); };
        g.drawImage(this.base, 0, 0);
        const blink = Math.floor(w.time * 4) % 2 === 0;
        for (const b of w.train.bodies()) dot(b.x, b.y, w.train.boss ? '#ff5a3c' : '#fff0c0', 3);
        for (const o of w.pickups.values()) if (o.type === 'gold' || o.type === 'loose' || o.type === 'crate') dot(o.x + 0.5, o.y + 0.5, '#ffe58a', 2);
        for (const u of w.police.units) dot(u.px, u.py, u.siren ? (blink ? '#ff3b4b' : '#4b9bff') : '#7c86b8', 3);
        if (w.courier) dot(w.courier.px, w.courier.py, blink ? '#ffffff' : '#b06cff', 3);
        for (const m of this.app.session.markers(this.player)) dot(m.x, m.y, blink ? '#ffc83d' : '#ffffff', 4);
        for (const o of w.players) if (!o.out && o !== p) dot(o.px, o.py, o.team === 'cop' ? '#4b9bff' : '#ff7ab0', 4);
        dot(p.px, p.py, '#ffffff', 5);
        dot(p.px, p.py, '#e2373f', 3);
    }

    update(dt) {
        const s = this.app.session;
        const w = s.world;
        const p = w.players[this.player];
        this.tick++;

        // Money rolls up to its new value
        const purse = w.mode === 'hotbag' ? p.score : p.team === 'cop' ? 0 : p.carried;
        for (const [k, to] of [['cash', purse], ['bank', w.wallet.bank]]) {
            const d = to - this.shown[k];
            this.shown[k] = Math.abs(d) < 3 ? to : this.shown[k] + d * (1 - Math.exp(-dt * 12));
        }
        if (p.team === 'cop') {
            setText(this.cash, t('hud.caught', { n: CONFIG.DUEL.BUSTS - w.players.find((o) => o.team === 'robber').lives, total: CONFIG.DUEL.BUSTS }));
            this.cash.classList.add('smaller');
        } else setText(this.cash, money(this.shown.cash));
        setText(this.bank, w.mode === 'hotbag' ? t('hud.goal', { amount: money(CONFIG.HOTBAG.GOAL) }) : `${t('hud.bank')} ${money(this.shown.bank)}${w.mode === 'duel' ? ` / ${money(CONFIG.DUEL.GOAL)}` : ''}`);

        const hot = p.comboTime > 0 && p.combo > 1;
        this.combo.classList.toggle('on', hot);
        if (hot) {
            if (setText(this.comboText, `X${p.mult}`)) this.combo.dataset.level = String(Math.floor(p.mult));
            this.comboBar.style.width = `${(p.comboTime / CONFIG.COMBO.WINDOW) * 100}%`;
        }

        const chasing = w.stars > 0;
        [...this.stars.children].forEach((el, i) => el.classList.toggle('on', i < w.stars));
        this.stars.classList.toggle('hot', w.chase > 0 && chasing);
        this.chase.hidden = !chasing;
        if (chasing) {
            this.chaseBar.style.width = `${Math.min(1, w.chase / CONFIG.HEAT.CHASE_TIME) * 100}%`;
            setText(this.chaseText, w.chase > CONFIG.HEAT.CHASE_TIME * 0.26 ? t('hud.wanted') : t('hud.hidden'));
        }

        this.pips(this.lives, p.lives > 9 ? 0 : p.lives, 0, 'heart');
        this.pips(this.armor, p.armor, w.armorCap(p) - p.armor, 'shield');
        const fuel = p.fuel / w.tank(p);
        this.fuelBar.style.width = `${fuel * 100}%`;
        this.fuel.classList.toggle('low', fuel < 0.22);

        for (const [a, n] of [['bomb', p.bombs], ['rocket', p.rockets], ['nitro', p.nitros]]) {
            const el = this.slots[a];
            setText(el.children[1], String(n));
            setText(el.children[2], this.app.input.touch ? '' : this.app.input.keyName(this.slot, a));
            el.classList.toggle('none', n === 0);
        }
        this.slots.nitro.classList.toggle('lit', p.nitro > 0);
        this.slots.nitro.style.setProperty('--fill', `${p.nitroMeter * 100}%`);
        this.slots.rocket.hidden = p.team === 'cop';
        const free = p.team === 'robber' && w.hasRails(p) && p.passes === 0;
        setText(this.pass, p.passes > 0 || free ? `${t('pop.pass')}${p.passes > 1 ? ' X2' : ''}` : '');

        this.start.hidden = !p.waiting || p.out;
        if (p.out) { this.start.hidden = false; setText(this.start, t('hud.out')); } else setText(this.start, t('hud.start'));
        this.pushBtn.hidden = p.fuel > 0;
        this.stopBtn.classList.toggle('lit', p.halted);
        this.shopBtn.hidden = !(s.canShop(p));

        if (this.tick % 4 === 0) this.drawMap(w, p);
        if (this.tick % 10 === 0) {
            this.updateTicket(s, w);
            this.updateTrain(w);
        }
        this.updateArrow(w, p);
        if (this.bubbleTime > 0) {
            this.bubbleTime -= dt;
            if (this.bubbleTime <= 0) this.bubble.hidden = true;
            else this.speak(dt);
        }
    }

    updateTrain(w) {
        const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
        let text;
        if (w.clock !== undefined) text = clock(w.clock);
        else if (w.train.boss) text = w.train.dead ? '' : `VANE ${'*'.repeat(w.train.hp)}`;
        else if (w.train.stopped > 0) text = t('hud.trainIn', { time: Math.ceil(w.train.stopped) });
        else text = t('hud.train', { time: clock(w.train.eta()) });
        this.train.set(text, { still: true });
        this.train.classList.toggle('alert', w.train.stopped > 0 || (w.clock ?? 99) < 20);
    }

    // The odd job, under the main ticket
    updateJob(w) {
        const j = w.jobs?.now;
        this.job.hidden = !j;
        if (!j) { this.jobText.textContent = ''; return; }
        if (setText(this.jobText, t(`job.${j.id}`, { n: j.n }))) {
            this.job.classList.remove('punch');
            void this.job.offsetWidth;
            this.job.classList.add('punch');
        }
        setText(this.jobCount, j.n > 1 && j.done > 0 ? `${j.done}/${j.n}` : `+${money(j.pay)}`);
    }

    updateTicket(s, w) {
        this.updateJob(w);
        const o = s.objective(this.player);
        this.ticket.hidden = !o;
        if (!o) return;
        if (setText(this.ticketText, o.text)) {
            this.ticket.classList.remove('punch');
            void this.ticket.offsetWidth;
            this.ticket.classList.add('punch');
        }
        setText(this.ticketCount, o.count ?? '');
        this.ticketCount.hidden = !o.count;
    }

    pips(el, full, empty, kind) {
        const id = `${full},${Math.max(0, empty)}`;
        if (el.dataset.v === id) return;
        el.dataset.v = id;
        el.replaceChildren(...Array.from({ length: full }, () => icon(kind)), ...Array.from({ length: Math.max(0, empty) }, () => icon(`${kind}Empty`)));
    }

    // Points at the nearest objective, circling the car until it's in view
    updateArrow(w, p) {
        const marks = this.app.session.markers(this.player);
        const best = marks.map((m) => ({ ...m, d: Math.hypot(m.x - p.px, m.y - p.py) })).sort((a, b) => a.d - b.d)[0];
        const view = this.app.view;
        const at = best && view.project(this.slot, best.x, best.y);
        const car = best && view.project(this.slot, p.px, p.py);
        const inset = at && at.on && Math.hypot((at.x - car.x) * this.rect.w, (at.y - car.y) * this.rect.h) < Math.min(this.rect.w, this.rect.h) * 0.42;
        this.arrow.hidden = !best || inset || p.out;
        if (this.arrow.hidden) return;
        const a = Math.atan2(best.y - p.py, best.x - p.px);
        const R = 92 * this.rect.u;
        const cx = (car.x - car.rect.x) / car.rect.w * this.rect.w, cy = (car.y - car.rect.y) / car.rect.h * this.rect.h;
        this.arrow.style.transform = `translate(${cx + Math.cos(a) * R}px, ${cy + Math.sin(a) * R * 0.86}px)`;
        this.arrow.firstChild.style.transform = `rotate(${a}rad)`;
        setText(this.arrowText, String(Math.round(best.d)));
    }

    // A word or a number that jumps off the car
    pop(text, x, y, cls = '') {
        const at = this.app.view.project(this.slot, x, y, 0.8);
        if (!at) return;
        const el = h(`b.pop${cls}`, { style: { left: `${(at.x - at.rect.x) / at.rect.w * 100}%`, top: `${(at.y - at.rect.y) / at.rect.h * 100}%` } }, text);
        // Stack instead of overprinting
        const n = this.pops.childElementCount;
        el.style.setProperty('--shift', `${-(n % 4) * 20 * this.rect.u}px`);
        el.addEventListener('animationend', () => el.remove());
        this.pops.append(el);
        while (this.pops.childElementCount > 9) this.pops.firstChild.remove();
    }

    toast(text, cls = '', key = text) {
        this.toasts.get(key)?.remove();
        const el = h(`div.toast${cls}`, text);
        el.addEventListener('animationend', () => { el.remove(); if (this.toasts.get(key) === el) this.toasts.delete(key); });
        this.toasts.set(key, el);
        this.toastBox.append(el);
        const all = this.toastBox.querySelectorAll('.toast');
        if (all.length > 3) all[0].remove();
    }

    speak(dt) {
        const s = this.speech;
        if (s.n >= s.text.length) return;
        s.time += dt;
        const n = Math.min(s.text.length, Math.floor(s.time * 38));
        if (n === s.n) return;
        // Two screens show the call, one voice says it
        if (this.slot === 0 && Math.floor(n / 2) > Math.floor(s.n / 2) && /[A-Z0-9ÑÜ]/.test(s.text[n - 1])) this.app.sound.blip(s.who, true);
        s.n = n;
        s.said.textContent = s.text.slice(0, n);
        s.rest.textContent = s.text.slice(n);
        s.pen.clearRect(0, 0, 32, 32);
        s.pen.drawImage(face(s.who, n < s.text.length && n % 6 < 3), 0, 0);
    }

    // Somebody on the radio. The whole line is there from the start, unseen, so
    // the box doesn't grow as they talk.
    say(who, text) {
        const c = h('canvas.face', { width: 32, height: 32 });
        const said = h('span'), rest = h('span.unsaid', text);
        this.speech = { who, text, said, rest, pen: c.getContext('2d'), n: 0, time: 0 };
        this.speech.pen.drawImage(face(who, true), 0, 0);
        this.bubble.replaceChildren(c, h('div', h('b', t(`name.${who}`)), h('p', said, rest)));
        this.bubble.hidden = false;
        this.bubble.dataset.who = who;
        this.bubbleTime = 2.4 + text.length * 0.045;
    }
}

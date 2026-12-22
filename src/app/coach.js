import { t } from '../i18n';

// Says each rule once, the first time it matters, and never again on that
// save. One at a time, with a breather between, in this order of importance.
const near = (w, p, r) => w.police.units.some((u) => Math.hypot(u.px - p.px, u.py - p.py) < r);
const TIPS = [
    { id: 'fuel', key: null, when: (w, p) => p.fuel > 0 && p.fuel < w.tank(p) * 0.3 },
    { id: 'bomb', key: 'bomb', when: (w, p) => w.chase > 0 && p.bombs > 0 && near(w, p, 4) },
    { id: 'chase', key: null, when: (w) => w.stars >= 1 },
    { id: 'carry', key: null, when: (w, p) => p.carried >= 250 },
    { id: 'nitro', key: 'nitro', when: (w, p) => w.stars >= 2 && p.nitros > 0 },
    { id: 'combo', key: null, when: (w, p) => p.combo >= 6 },
    { id: 'train', key: null, when: (w, p) => w.map.crossings.some((c) => w.crossingClosed(c.x, c.y) && Math.hypot(c.x + 0.5 - p.px, c.y + 0.5 - p.py) < 6) },
];

export const TIP_IDS = TIPS.map((o) => o.id);

export class Coach {
    constructor(app) {
        this.app = app;
        this.wait = 4;
    }

    update(dt) {
        const { app } = this;
        const s = app.session;
        if (!s || s.mode === 'hotbag' || s.mode === 'duel' || app.save.tips.length === TIPS.length) return;
        this.wait -= dt;
        if (this.wait > 0) return;
        this.wait = 0.5;
        const hud = app.huds[0];
        const p = s.world.players[hud?.player];
        if (!p || p.out || p.waiting) return;
        const tip = TIPS.find((o) => !app.save.tips.includes(o.id) && o.when(s.world, p));
        if (!tip) return;
        app.save.tips.push(tip.id);
        app.persist();
        const { touch } = app.input;
        const text = tip.key ? t(`tip.${tip.id}${touch ? '.touch' : ''}`, { key: app.input.keyName(0, tip.key) }) : t(`tip.${tip.id}`);
        hud.toast(text, '.tipline', 'tip');
        app.sound.play('objective', { gain: 0.6 });
        this.wait = 9;
    }
}

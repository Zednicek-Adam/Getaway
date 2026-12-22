import { CONFIG } from '../core/config';
import { spatialMix } from '../audio/soundscape';
import { money } from '../ui/dom';
import { t } from '../i18n';

// Turns world events into sound, words on the HUD, and the odd remark from
// the crew over the radio. The view handles the picture on its own.

const SOUND = {
    clang: 'clang', heliDown: 'explosion', roadblock: 'roadblock', rocketUp: 'rocket', push: 'push', slide: 'ice', barrier: 'barrier', bounce: 'bump', launch: 'launch', land: 'land',
    thrown: 'thrown', nitro: 'nitro', nitroFull: 'nitroFull', horn: 'horn', bank: 'bank', buy: 'buy', bombDrop: 'bombDrop', explosion: 'explosion', rocket: 'rocket', barrel: 'barrel',
    trainHit: 'gold', shunt: 'shunt', trainStrike: 'wreck', shipIn: 'ship', bridge: 'bridge', storm: 'storm', searchlight: 'light', courier: 'secret', ram: 'ram', bust: 'bust', dry: 'dry', bag: 'bag2',
    stepDone: 'stepDone', jobDone: 'stepDone', mastDown: 'explosion', bossDown: 'explosion', wreck: 'wreck', smash: 'smash', heli: 'heli',
};
const PICKUP = { coin: 'coin', bag: 'bag', gold: 'gold', loose: 'loose', crate: 'crate', life: 'life', armor: 'armor' };
// Heard wherever you are; everything else fades with distance
const EVERYWHERE = new Set(['stepDone', 'storm', 'heli', 'heliDown', 'bossDown', 'shipIn', 'courier', 'buy', 'bank', 'dry', 'nitroFull', 'thrown', 'searchlight', 'mastDown']);
const POPS = { bomb: 'pop.bomb', rocket: 'pop.rocket', nitro: 'pop.nitro', armor: 'pop.armor', life: 'pop.life', pass: 'pop.pass' };
// How many ways each remark can be put (bark.mags.ram, bark.mags.ram.2, ...)
export const TAKES = { 'dutch.train': 3, 'dutch.struck': 3, 'mags.dry': 3, 'mags.ram': 3, 'mags.bust': 3, 'fuse.boom': 3, 'fuse.heli': 2, 'fuse.combo': 2, 'echo.lost': 3, 'echo.five': 2, 'vane.five': 2, 'vane.hit': 3 };
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class Director {
    constructor(app) {
        this.app = app;
        this.takes = new Map(); // remark -> times used, kept from game to game
        this.reset();
    }

    reset() {
        this.quiet = 5;      // seconds before anyone may speak again
        this.said = new Map();
        this.seenPass = false;
        this.shopHint = 0;
    }

    update(dt) { this.quiet = Math.max(0, this.quiet - dt); }

    hudOf(index) { return this.app.huds.find((h) => h.player === index); }

    // A line over the radio, if that person is around to say it. Each line
    // rests a good while before it can be used again.
    bark(who, line, { always = false } = {}) {
        const s = this.app.session;
        if (s?.mode !== 'story') return;
        const aboard = who === 'dutch' || who === 'vane' || s.world.perks.has(who);
        const id = `${who}.${line}`;
        if (!aboard || (!always && this.quiet > 0) || (this.said.get(id) ?? -99) > s.world.time - 60) return;
        this.said.set(id, s.world.time);
        this.quiet = 11;
        this.app.sound.play('radio');
        const take = (this.takes.get(id) ?? 0) % (TAKES[id] ?? 1);
        this.takes.set(id, take + 1);
        this.app.huds.forEach((h) => h.say(who, t(take ? `bark.${id}.${take + 1}` : `bark.${id}`)));
    }

    on(e) {
        const { app } = this;
        const s = app.session;
        const w = s.world;
        const hud = e.p === undefined ? null : this.hudOf(e.p);
        const local = e.p === undefined || !!hud;
        this.sound(e, w, local);
        const all = (text, cls, key) => app.huds.forEach((h) => h.toast(text, cls, key));

        switch (e.type) {
            case 'cash':
                if (!hud) break;
                if (e.text) hud.pop(t(`pop.${e.text}`), e.x, e.y, '.word');
                hud.pop(`+${money(e.amount)}`, e.x, e.y, e.amount >= 200 ? '.big' : '');
                if (e.text === 'nearMiss') app.sound.play('close', { gain: 0.8 });
                if (e.text === 'heli') this.bark('fuse', 'heli');
                break;
            case 'combo':
                if (hud) { app.sound.play('combo', { rate: 1 + (e.mult - 1) * 0.12 }); if (e.mult >= 3) this.bark('fuse', 'combo'); }
                break;
            case 'pickup':
                if (hud && POPS[e.kind]) hud.pop(t(POPS[e.kind]), e.x, e.y, '.item');
                if (hud && e.kind === 'pass' && !this.seenPass) { this.seenPass = true; hud.toast(t('toast.pass')); }
                break;
            case 'stars':
                if (e.to > e.from) {
                    app.sound.play('star', { rate: 0.9 + e.to * 0.06 });
                    if (e.to === 5) { if (Math.random() < 0.5) this.bark('vane', 'five'); this.bark('echo', 'five'); }
                } else if (e.to === 0) { app.sound.play('starsGone'); this.bark('echo', 'lost'); }
                break;
            case 'bank': hud?.toast(t('toast.banked', { amount: money(e.amount) }), '.gold'); break;
            case 'home':
                // Once in a while, and only with money to spend
                if (hud && w.wallet.bank >= CONFIG.GARAGE.PRICES[0] && w.time > (this.shopHint ?? 0)) {
                    this.shopHint = w.time + 40;
                    hud.toast(app.input.touch ? t('toast.garageTouch') : t('toast.garage', { key: app.input.keyName(hud.slot, 'garage') }), '', 'garage');
                }
                break;
            case 'bust':
                if (!hud) break;
                hud.toast(e.reason === 'train' ? t('toast.train') : e.lost > 0 ? t('toast.bustedLost', { amount: money(e.lost) }) : t('toast.busted'), '.bad');
                app.input.rumble(hud.slot, 1, 400);
                if (e.reason === 'train') this.bark('dutch', 'struck'); else this.bark('mags', 'bust');
                if (w.players[e.p].out && !w.over) all(t('toast.partner', { name: w.players[e.p].name }), '.bad');
                break;
            case 'ram': if (hud) { app.input.rumble(hud.slot, 0.6, 180); this.bark('mags', 'ram'); } break;
            case 'explosion': if (Math.random() < 0.3) this.bark('fuse', 'boom'); break;
            case 'denied': this.denied(e, hud, w); break;
            case 'dry': if (hud) { hud.toast(app.input.touch ? t('toast.dryTouch') : t('toast.dry', { key: app.input.keyName(hud.slot, 'push') }), '.bad'); this.bark('mags', 'dry'); } break;
            case 'pump': if (hud && e.splash) hud.pop(t('pop.fuel'), e.x, e.y, '.item'); break;
            case 'heli': all(t('toast.heli'), '.bad'); break;
            case 'roadblock': all(t('toast.roadblock'), '', 'roadblock'); break;
            case 'courier': hud?.toast(t('toast.courier', { amount: money(CONFIG.MONEY.COURIER) }), '.gold'); break;
            case 'storm': all(t('toast.storm')); break;
            case 'stormOver': all(t('toast.stormOver')); break;
            case 'searchlight': hud?.toast(t('toast.light'), '.bad', 'light'); break;
            case 'trainIn': {
                const wants = s.mode === 'line' ? w.wallet.bank >= w.fare() : w.mission?.step?.type === 'board';
                if (wants) { all(t('toast.trainIn'), '.gold'); app.sound.play('chime'); this.bark('dutch', 'trainIn', { always: true }); }
                break;
            }
            case 'trainOut': {
                const wants = s.mode === 'line' ? w.wallet.bank >= w.fare() : w.mission?.step?.type === 'board';
                if (wants) all(t('toast.trainGone'));
                break;
            }
            case 'trainHit': if (w.train.boss) this.bark('vane', 'hit'); break;
            case 'step': if (e.step === 'boss') this.bark('dutch', 'boss', { always: true }); break;
            case 'job':
                app.sound.play('radio');
                app.huds.forEach((h) => h.say(e.who, t(`job.${e.id}.say`)));
                this.quiet = 11;
                break;
            case 'jobDone': all(t('toast.job', { amount: money(e.pay), name: t(`name.${e.who}`) }), '.gold'); break;
            case 'progress': app.sound.play('objective'); break;
            case 'bag': hud?.pop(t('pop.bag'), e.x, e.y, '.word'); break;
            case 'secret': if (local) app.foundSecret(e.id, w.players[e.p]); break;
            case 'barrier': this.bark('dutch', 'train'); break;
            default:
        }
    }

    denied(e, hud, w) {
        if (!hud) return;
        const p = w.players[e.p];
        this.app.sound.play('denied');
        if (e.why === 'empty') hud.pop(t('pop.empty'), p.px, p.py, '.item');
        if (e.why === 'cash') hud.toast(t('toast.noCash'), '.bad');
        if (e.why === 'bridge') hud.toast(t('toast.bridge'), '', 'bridge');
        if (e.why === 'trainEmpty') hud.toast(t('pop.trainEmpty'), '', 'empty');
        if (e.why === 'fare') hud.toast(t('toast.noFare', { amount: money(w.fare()) }), '.bad');
    }

    sound(e, w, local) {
        const { sound, session } = this.app;
        const ears = session.locals.map((i) => w.players[i]);
        const at = e.x === undefined || EVERYWHERE.has(e.type) ? { level: 1, pan: 0 }
            : ears.map((p) => spatialMix(e.x - p.px, e.y - p.py, 16)).sort((a, b) => b.level - a.level)[0];
        const mix = { gain: Math.min(1, at.level * 1.25), pan: at.pan };
        if (e.type === 'pickup') {
            if (!local) return;
            const step = PENTATONIC[Math.min(PENTATONIC.length - 1, Math.floor((e.combo ?? 0) / 2))];
            sound.play(PICKUP[e.kind] ?? 'power', { ...mix, rate: e.kind === 'coin' ? 2 ** (step / 12) * 0.84 : 1, guard: 0.02 });
            return;
        }
        if (e.type === 'pump') { sound.play(e.splash ? 'fuel' : 'pump', { gain: 0.7, guard: e.splash ? 0.03 : 0.16 }); return; }
        if (e.type === 'trainIn') { sound.play('brakes', { gain: this.trainLevel(w, ears) }); return; }
        if (e.type === 'trainOut') { sound.play('whistle', { gain: Math.max(0.12, this.trainLevel(w, ears)) }); return; }
        if (e.type === 'mastDown') sound.play('wreck');
        if (e.type === 'horn') {
            const car = w.players[e.p].spec.id;
            sound.play('horn', { ...mix, rate: { cabbie: 1.12, vandal: 0.84, bento: 1.5, dresina: 0.7, madam: 0.62, loaf: 1.26, visitor: 2.2 }[car] ?? 1 });
            return;
        }
        const name = SOUND[e.type];
        if (name) sound.play(name, mix);
    }

    trainLevel(w, ears) {
        const b = w.train.bodies()[0];
        return Math.max(...ears.map((p) => spatialMix(b.x - p.px, b.y - p.py, 20).level));
    }
}

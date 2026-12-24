// What happens on the streets, turned into sound, sparks and a shaking camera.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];     // coins climb this scale

export function createCityFx({ fx, audio, camera, controls, pop }) {
    let sim = null, boostT = 0, smokeT = 0;
    const p = () => sim.player;
    const near = (e) => Math.abs(e.x - p().x) < 520 && Math.abs(e.y - p().y) < 360;
    const blast = (e, big) => {
        for (let i = 0; i < (big ? 5 : 3); i++) fx.emit('flame', e.x, e.y, { n: 5, z: 6 });
        fx.emit('debris', e.x, e.y, { power: 1.3 }); fx.emit('spark', e.x, e.y, { power: 1.5, n: 16, z: 8 }); fx.emit('smoke', e.x, e.y, { n: 9 });
        fx.emit('ring', e.x, e.y, { r: big ? 90 : 60, life: 0.4 });
    };
    const on = {
        coin(e) { audio.play('coin', { rate: 2 ** (LADDER[Math.min(e.n, LADDER.length - 1)] / 12), vol: 0.8 }); fx.emit('mote', e.x, e.y, { n: 3, z: 6 }); },
        run(e) { audio.play('coin_run'); pop(e.x, e.y, `+$${e.value}`, 'gold'); },
        item(e) {
            const { kind } = e.item;
            audio.play({ bars: 'bars', heart: 'heal', bomb: 'item', nitro: 'boost_full', cash: 'cash' }[kind] ?? 'item');
            fx.emit(kind === 'heart' ? 'heart' : 'mote', p().x, p().y, { n: 8, z: 8 });
            if (kind === 'cash') pop(p().x, p().y, `+$${e.item.value ?? 200}`, 'gold');
            if (kind === 'bars') { camera.punch(1); pop(p().x, p().y, 'RAM THEM!', 'ice'); }
        },
        stars(e) { audio.play('spotted'); if (e.n > 1) camera.kick(0.12); },
        cooler() { audio.play('lost', { vol: 0.5 }); },
        lost() { audio.play('lost'); },
        spotted() { audio.play('spotted', { vol: 0.6 }); },
        hit(e) { audio.play(e.why === 'train' ? 'wreck' : 'crash_l'); fx.emit('spark', p().x, p().y, { power: 1.4, z: 8 }); fx.emit('debris', p().x, p().y, { power: 1 }); fx.emit('glass', p().x, p().y, { z: 10 }); camera.kick(0.75); controls.rumble(1, 260); },
        bump(e) { audio.play('crash_m', e); fx.emit('spark', e.x, e.y, { z: 6 }); camera.kick(0.3); controls.rumble(0.5, 120); },
        busted() { audio.play('busted'); },
        wreck(e) { if (!near(e)) return; blast(e, e.by === 'bomb'); audio.play('wreck', e); camera.kick(0.45); controls.rumble(0.7, 160); },
        bounty(e) { pop(e.x, e.y, `+$${e.value}`, 'gold'); camera.punch(0.8); },
        block(e) { audio.play('alert', { ...e, vol: 0.7 }); },
        smash(e) { fx.emit('debris', e.x, e.y, { n: 14, power: 1.3, a: p().a, spread: 0.9 }); audio.play('smash_metal', e); camera.kick(0.35); controls.rumble(0.6, 140); },
        boom(e) { blast(e, true); audio.play('wreck', e); camera.kick(0.6); controls.rumble(0.9, 220); },
        lay() { audio.play('lay'); },
        empty() { audio.play('ui_no', { vol: 0.6 }); },
        boost() { audio.play('boost'); camera.kick(0.1); controls.rumble(0.35, 120); },
        clean(e) { audio.play('clean'); fx.emit('spark', e.x, e.y, { n: 5, z: 3, color: [0.6, 0.9, 1] }); pop(e.x, e.y, 'NICE!', 'ice'); },
        uturn(e) { audio.play('skid', { vol: 0.7 }); fx.emit('smoke', e.x, e.y, { n: 6 }); },
        bay() { audio.play('door'); },
        leave() { audio.play('door', { vol: 0.5 }); },
        tunnel() { audio.play('jump'); },
        train() { audio.play('train', { vol: 0.8 }); },
        barsoff() { audio.play('powerdown'); },
        ramvan(e) { audio.play('crash_l', e); fx.emit('spark', e.x, e.y, { power: 1.5, n: 14, z: 8 }); fx.emit('paper', e.x, e.y, { n: 6, z: 10, color: [0.5, 0.85, 0.5] }); camera.kick(0.5); controls.rumble(0.8, 180); },
        vandown(e) { blast(e, true); fx.emit('paper', e.x, e.y, { n: 26, z: 14, color: [0.5, 0.85, 0.5] }); audio.play('wreck', e); audio.play('cash'); camera.kick(0.7); camera.punch(1); },
    };
    let rail = 0;
    return {
        attach(s) { sim = s; },
        event(e) { on[e.type]?.(e); },
        update(dt) {
            const c = p();
            if (sim.boosting) {
                boostT -= dt;
                if (boostT <= 0) { boostT = 0.03; fx.emit('flame', c.x - Math.cos(c.a) * 17, c.y - Math.sin(c.a) * 17, { a: c.a + Math.PI, spread: 0.2, speed: 60, n: 1, z: 4, color: [0.45, 0.8, 1] }); }
            }
            smokeT -= dt;
            if (smokeT <= 0) {
                smokeT = 0.12;
                if (sim.hearts <= 1 && !sim.stopped) fx.emit('smoke', c.x + Math.cos(c.a) * 10, c.y + Math.sin(c.a) * 10, { n: 1, z: 9 });
                for (const o of [...sim.cops, ...sim.vans]) if ((o.dead || o.stun > 0) && near(o)) fx.emit(o.dead && Math.random() < 0.5 ? 'flame' : 'smoke', o.x, o.y, { n: 1, z: 9 });
            }
            const t = sim.train;
            if (t) {
                const close = clamp(1 - Math.abs(c.y - t.y) / 380, 0, 1) * clamp(1 - Math.max(0, Math.abs(t.head - t.dir * t.length / 2 - c.x) - t.length / 2) / 420, 0, 1);
                camera.rumble(close * 0.35);
                rail -= dt;
                if (close > 0.05 && rail <= 0) { rail = 0.42; audio.play('clack', { vol: 0.35 + close * 0.65 }); }
            }
        },
    };
}

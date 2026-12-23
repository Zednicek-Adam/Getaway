// What happens in the city, turned into sound, sparks and a shaking camera.
import { LIT } from '../core/constants.js';
import { groundAt } from '../core/world/query.js';
import { G } from '../core/world/types.js';
import { REGIONS, regionOfBlock } from '../content/regions.js';

const GLASS = /phonebox|newsstand|skidlight|slot|vossbox|bin/, METAL = /barrel|hydrant|mailbox|sign|cart|winch|coil|cone/, SOFT = /bush|snowpile|glowflower|cactus|flower/;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createEffects({ sim, missions, fx, audio, camera, controls, world }) {
    const wave = { block: -1, tink: 0 };
    let skid = 0;
    let boostT = 0;
    let roarT = 0;
    let smokeT = 0;

    // What is under the wheels, as far as the ears and the dust care
    const ground = (x, y) => {
        const g = groundAt(world, x, y);
        if (g === G.ICE) return 'ice';
        if (g === G.SAND) return 'sand';
        const r = REGIONS[regionOfBlock(Math.floor(x / 1024), Math.floor(y / 1024))]?.id;
        if (g === G.LOT || g === G.GRASS || g === G.PATH) return r === 'frost' ? 'snow' : r === 'desert' ? 'sand' : 'dirt';
        return 'road';
    };

    const near = (e) => Math.abs(e.x - sim.player.x) < 460 && Math.abs(e.y - sim.player.y) < 320;

    const on = {
        crash(e) {
            const mine = e.a === sim.player || e.b === sim.player;
            const k = clamp((e.power ?? 0) / 260, 0, 1);
            if (!mine && !near(e)) return;
            if (k < 0.08) return;
            fx.emit('spark', e.x, e.y, { power: 0.3 + k, z: 6 });
            if (k > 0.35) fx.emit('debris', e.x, e.y, { power: k * 0.7, z: 5 });
            if (k > 0.6) fx.emit('glass', e.x, e.y, { power: k, z: 8 });
            audio.play(k > 0.6 ? 'crash_l' : k > 0.28 ? 'crash_m' : 'crash_s', { x: e.x, y: e.y, vol: 0.4 + k * 0.6 });
            if (mine) { camera.kick(0.12 + k * 0.6); controls.rumble(0.3 + k * 0.7, 90 + k * 200); }
        },
        smash(e) {
            const kind = e.kind ?? '';
            const soft = SOFT.test(kind);
            const a = Math.atan2(e.vy ?? 0, e.vx ?? 0);
            fx.emit(soft ? 'leaf' : /snow/.test(kind) ? 'snow' : 'debris', e.x, e.y, { a, spread: 0.9, z: 6 });
            if (GLASS.test(kind)) fx.emit('glass', e.x, e.y, { a, spread: 1, z: 10 });
            if (/voss|slot|skidlight/.test(kind)) fx.emit('spark', e.x, e.y, { z: 12 });
            if (/firework/.test(kind)) for (let i = 0; i < 4; i++) fx.emit('spark', e.x, e.y, { z: 20 + i * 14, power: 2 });
            if (kind === 'hydrant') fx.emit('splash', e.x, e.y, { n: 24 });
            audio.play(soft ? 'smash_soft' : GLASS.test(kind) ? 'smash_glass' : METAL.test(kind) ? 'smash_metal' : 'smash_wood', { x: e.x, y: e.y });
            if (e.car === sim.player) camera.kick(0.08);
        },
        skid(e) {
            if (!near(e)) return;
            fx.skid(e.x, e.y, e.a, clamp(e.power ?? 0.6, 0.2, 1), `${e.car.id}:${e.wheel}`);
            if (e.car === sim.player) skid = 0.12;
            const surface = ground(e.x, e.y);
            if (Math.random() < 0.35) fx.emit(surface === 'sand' || surface === 'dirt' ? 'dust' : surface === 'snow' || surface === 'ice' ? 'snow' : 'smoke', e.x, e.y, { n: 1 });
        },
        boost() { audio.play('boost'); camera.kick(0.1); controls.rumble(0.35, 140); },
        boostEmpty() { audio.play('boost_empty'); },
        jump(e) { audio.play('jump', e); },
        land(e) { audio.play('land', { ...e, vol: 0.5 + clamp((e.power ?? 0) / 300, 0, 0.5) }); fx.emit('dust', sim.player.x, sim.player.y, { n: 8 }); camera.kick(0.25); controls.rumble(0.6, 120); },
        nearmiss(e) { audio.play('nearmiss', e); },
        splash(e) { fx.emit('splash', e.x, e.y, { n: 26 }); audio.play('splash', e); },
        pulse(e) { fx.emit('ring', e.x, e.y, { r: sim.pulse.radius, life: 0.8 }); audio.play('pulse'); camera.kick(0.35); controls.rumble(0.8, 200); },
        disabled(e) { if (e.car) { fx.emit('spark', e.car.x, e.car.y, { z: 12 }); audio.play('powerdown', { x: e.car.x, y: e.car.y }); } },
        wreck(e) { const c = e.car ?? e; for (let i = 0; i < 3; i++) fx.emit('flame', c.x, c.y, { n: 5, z: 8 }); fx.emit('debris', c.x, c.y, { power: 1.2 }); fx.emit('smoke', c.x, c.y, { n: 8 }); audio.play('wreck', c); camera.kick(0.4); },
        spotted() { audio.play('spotted'); },
        lost() { audio.play('lost'); },
        busted() { audio.play('busted'); },
        wrecked() { audio.play('wreck'); camera.kick(0.8); fx.emit('flame', sim.player.x, sim.player.y, { n: 12 }); },
        horn(e) { audio.play(e.taunt ? 'horn_rook' : 'horn', e.car ? { x: e.car.x, y: e.car.y } : e); },
        item() { audio.play('item'); },
        gate(e) { if (e.open && near(e)) audio.play('gate', e); },
        lights(e) { audio.play(e.on ? 'lights_on' : 'lights_off'); },
        power(e) { audio.play('power', { x: e.x, y: e.y }); camera.kick(0.3); wave.block = e.block; },
        dive(e) { if (e.ped && Math.random() < 0.5) audio.play('hey', e.ped); },
        alert() { audio.play('alert'); },
    };

    // One-off things from the job engine
    const job = {
        light(e) { audio.play('tink', e); fx.emit('mote', e.x, e.y, { n: 10, z: 30 }); },
        pick(e) { audio.play('item'); fx.emit('mote', e.x ?? sim.player.x, e.y ?? sim.player.y, { n: 8, z: 8 }); },
        throw(e) { audio.play('throw'); fx.emit('paper', e.x, e.y, { a: Math.atan2((e.to?.y ?? e.y) - e.y, (e.to?.x ?? e.x) - e.x), speed: 160, n: 3, spread: 0.1 }); },
        smash(e) { audio.play('smash_glass', e); fx.emit('spark', e.x, e.y, { power: 1.6, z: 12 }); fx.emit('debris', e.x, e.y, { power: 1 }); camera.kick(0.3); },
        hurt(e) { audio.play('hurt', e); fx.emit('spark', e.x, e.y, { power: 1.4, z: 10 }); camera.kick(0.2); },
        shed(e) { fx.emit('debris', e.x, e.y, { power: 1.4, z: 10 }); audio.play('smash_metal', e); },
        spill(e) { fx.emit('mote', e.x, e.y, { n: 12 }); audio.play('smash_wood', e); },
        crack(e) { audio.play('crack'); fx.emit('glass', e.x, e.y, { z: 10 }); camera.kick(0.15); },
        wreck(e) { on.wreck(e); },
        stunt(e) { audio.play('stunt'); fx.emit('mote', e.x, e.y, { n: 16 }); },
        out(e) { audio.play('steam', e); fx.emit('smoke', e.x, e.y, { n: 14, z: 8 }); },
        count(e) { audio.play(e.n > 0 ? 'count' : 'go'); },
        gate() { audio.play('check'); },
        hook(e) { audio.play(e.on ? 'hook' : 'unhook', e); },
        zap(e) { fx.emit('spark', e.x, e.y, { power: 1.5, z: 14 }); audio.play('tink', e); },
        phase() { audio.play('alert'); camera.kick(0.3); },
        board(e) { audio.play('door'); fx.emit('heart', e.x, e.y, { z: 18 }); },
        alight(e) { audio.play('door'); fx.emit('heart', e.x, e.y, { z: 18 }); },
        load() { audio.play('load'); },
        unload() { audio.play('load'); },
        stage() { audio.play('checkpoint'); },
        ability() { audio.play('learnt'); },
        reward() { audio.play('reward'); },
        lit() { audio.play('done'); },
        retry() { audio.play('radio'); },
        bark() { audio.play('radio'); },
    };

    return {
        sim(e) { on[e.type]?.(e); },
        job(e) { job[e.type]?.(e); },
        update(dt) {
            const p = sim.player;
            skid = Math.max(0, skid - dt);
            // Lamps tinkle on as the wave reaches them
            const w = sim.waves[0];
            if (w) {
                wave.tink -= dt;
                if (wave.tink <= 0) {
                    wave.tink = 0.07 + Math.random() * 0.07;
                    const b = world.blocks[w.block];
                    const id = b.lamps[Math.floor(Math.random() * b.lamps.length)];
                    const l = world.lamps[id];
                    if (l && Math.abs(Math.hypot(l.x - w.x, l.y - w.y) - w.r) < 90) { audio.play('tink', l); fx.emit('mote', l.x, l.y, { n: 4, z: l.z }); }
                }
            }
            // Whatever is chasing you down the street: you hear it, then you feel it
            const front = missions.dark;
            roarT -= dt;
            if (front) {
                const close = clamp(1 - (front.gap - 60) / 420, 0, 1);
                camera.rumble(close * close * 0.42);
                if (roarT <= 0 && close > 0) { roarT = 0.75; audio.play('roar', { vol: 0.25 + 0.75 * close }); }
            }
            if (p.boosting) {
                boostT -= dt;
                if (boostT <= 0) {
                    boostT = 0.03;
                    const nose = p.spec.length / 2;
                    fx.emit('flame', p.x - Math.cos(p.a) * nose, p.y - Math.sin(p.a) * nose, { a: p.a + Math.PI, spread: 0.2, speed: 60, n: 1, z: 4 });
                }
            }
            smokeT -= dt;
            if (smokeT <= 0) {
                smokeT = 0.12;
                for (const c of [p, ...sim.cars]) {
                    if (c.person || !near(c)) continue;
                    if (c.dead || c.health < c.maxHealth * 0.35) fx.emit(c.dead && Math.random() < 0.4 ? 'flame' : 'smoke', c.x + Math.cos(c.a) * 8, c.y + Math.sin(c.a) * 8, { n: 1, z: 10 });
                }
            }
            return { skid: skid > 0 ? 1 : 0, surface: ground(p.x, p.y), powered: sim.blocks[sim.block] === LIT };
        },
    };
}

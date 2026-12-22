// Everything that sounds for as long as it's there: your engine, sirens, the
// chopper, the train, a crossing bell and each region's weather. update() is
// called every frame with where you are; loops are made when they come into
// earshot and freed when they leave it.

const HEAR = { siren: 13, rotor: 15, train: 15, bell: 9 };

// Level falls with the square of distance; pan stops short of hard left/right
// so nothing goes silent in one ear.
export function spatialMix(dx, dy, range) {
    const near = Math.max(0, 1 - Math.hypot(dx, dy) / range);
    return { level: near * near, pan: Math.max(-1, Math.min(1, dx / 8)) * 0.75 };
}

export class Soundscape {
    constructor(engine) {
        this.engine = engine;
        this.loops = new Map();
        this.bellIn = 0;
        this.birdIn = 4;
        this.clackAt = 0;
    }

    stop() {
        for (const l of this.loops.values()) l.stop();
        this.loops.clear();
    }

    // Sounds with a source graph: { set(level, pan, more), stop() }
    loop(key, make) {
        let l = this.loops.get(key);
        if (!l) this.loops.set(key, l = make());
        l.seen = this.frame;
        return l;
    }

    channel(build) {
        const { ctx, loops } = this.engine;
        const g = ctx.createGain();
        const p = ctx.createStereoPanner();
        g.gain.value = 0;
        g.connect(p).connect(loops);
        const sources = [];
        const add = (node) => { sources.push(node); node.start(); return node; };
        const osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return add(o); };
        const hiss = (rate = 1) => { const n = ctx.createBufferSource(); n.buffer = this.engine.noise; n.loop = true; n.playbackRate.value = rate; return add(n); };
        const filter = (type, f, q = 1) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
        const gain = (v) => { const x = ctx.createGain(); x.gain.value = v; return x; };
        const wobble = (rate, depth, param, type = 'sine') => { osc(type, rate).connect(gain(depth)).connect(param); };
        const more = build({ g, osc, hiss, filter, gain, wobble, ctx }) ?? (() => {});
        return {
            set: (level, pan = 0, state) => {
                const t = ctx.currentTime;
                g.gain.setTargetAtTime(level, t, 0.06);
                p.pan.setTargetAtTime(pan, t, 0.06);
                more(state, t);
            },
            stop: () => {
                const t = ctx.currentTime;
                g.gain.setTargetAtTime(0, t, 0.07);
                for (const s of sources) s.stop(t + 0.5);
                setTimeout(() => p.disconnect(), 700);
            },
        };
    }

    // A small four-cylinder: two detuned saws and a sub, opened up by speed
    makeEngine() {
        return this.channel(({ g, osc, hiss, filter, gain }) => {
            const lp = filter('lowpass', 320, 2.5);
            const a = osc('sawtooth', 50), b = osc('square', 50.6), sub = osc('triangle', 25);
            a.connect(gain(0.5)).connect(lp);
            b.connect(gain(0.22)).connect(lp);
            sub.connect(gain(0.8)).connect(lp);
            lp.connect(g);
            const roar = gain(0);
            hiss(0.7).connect(filter('bandpass', 900, 0.7)).connect(roar).connect(g);
            return ({ rpm, boost }, t) => {
                a.frequency.setTargetAtTime(42 + rpm * 62, t, 0.09);
                b.frequency.setTargetAtTime(42.6 + rpm * 62.4, t, 0.09);
                sub.frequency.setTargetAtTime(21 + rpm * 31, t, 0.09);
                lp.frequency.setTargetAtTime(240 + rpm * 620 + boost * 900, t, 0.08);
                roar.gain.setTargetAtTime(boost * 1.4, t, 0.08);
            };
        });
    }

    // Patrol cars wail, the SWAT van barks a hard two-tone
    makeSiren(kind, spread) {
        return this.channel(({ g, osc, filter, gain, wobble }) => {
            const swat = kind === 'swat';
            const lp = filter('lowpass', swat ? 1500 : 2100);
            const o = osc(swat ? 'sawtooth' : 'square', (swat ? 560 : 900) * spread);
            wobble(swat ? 2.1 : 0.42 * spread, swat ? 110 : 280, o.frequency, swat ? 'square' : 'triangle');
            o.connect(gain(0.5)).connect(lp).connect(g);
        });
    }

    makeRotor() {
        return this.channel(({ g, hiss, osc, filter, gain, wobble }) => {
            const chop = gain(0.5);
            wobble(11, 0.5, chop.gain, 'sawtooth');
            hiss(0.6).connect(filter('lowpass', 480)).connect(chop);
            osc('sine', 54).connect(gain(0.7)).connect(chop);
            chop.connect(g);
        });
    }

    // Rumble plus a chuff whose rate follows the wheels
    makeTrain() {
        return this.channel(({ g, hiss, osc, filter, gain, ctx }) => {
            hiss(0.35).connect(filter('lowpass', 210)).connect(gain(1.7)).connect(g);
            const chuff = gain(0.45);
            const lfo = osc('sawtooth', 5);
            lfo.connect(gain(-0.45)).connect(chuff.gain);
            hiss(1).connect(filter('bandpass', 760, 0.8)).connect(chuff).connect(g);
            return ({ v }, t) => lfo.frequency.setTargetAtTime(0.6 + v * 1.7, t, 0.2);
        });
    }

    // Each stop's air
    makeAir(id) {
        return this.channel(({ g, hiss, osc, filter, gain, wobble }) => {
            if (id === 'city') { // rain on tarmac, traffic somewhere
                hiss(1).connect(filter('highpass', 2600)).connect(gain(0.16)).connect(g);
                hiss(0.8).connect(filter('bandpass', 900, 0.6)).connect(gain(0.12)).connect(g);
                osc('sine', 58).connect(gain(0.1)).connect(g);
            } else if (id === 'docks') { // swell
                const swell = gain(0.22);
                wobble(0.13, 0.17, swell.gain);
                hiss(0.6).connect(filter('lowpass', 620)).connect(swell).connect(g);
            } else if (id === 'desert') {
                const f = filter('bandpass', 380, 3);
                wobble(0.11, 170, f.frequency);
                hiss(0.7).connect(f).connect(gain(0.7)).connect(g);
            } else if (id === 'snow') {
                const f = filter('bandpass', 900, 8);
                wobble(0.07, 330, f.frequency);
                hiss(1).connect(f).connect(gain(0.75)).connect(g);
                hiss(0.5).connect(filter('lowpass', 260)).connect(gain(0.2)).connect(g);
            } else { // the terminus hums
                osc('sawtooth', 55).connect(filter('lowpass', 170)).connect(gain(0.35)).connect(g);
                osc('sawtooth', 82.6).connect(filter('lowpass', 170)).connect(gain(0.2)).connect(g);
                hiss(0.5).connect(filter('lowpass', 420)).connect(gain(0.12)).connect(g);
            }
        });
    }

    // ears: the drivers on this screen (the nearest one hears each thing)
    update(world, ears, dt) {
        const { engine } = this;
        if (!engine.live) { if (this.loops.size) this.stop(); return; }
        this.frame = (this.frame ?? 0) + 1;
        const mix = (x, y, range) => ears.map((p) => spatialMix(x - p.px, y - p.py, range)).sort((a, b) => b.level - a.level)[0] ?? { level: 0, pan: 0 };

        for (const p of ears) {
            if (p.out) continue;
            const rolling = p.moving && p.fuel > 0;
            const target = rolling ? 0.62 + (p.spec.speed - 3.2) * 0.5 + (p.nitro > 0 ? 0.75 : 0) + (p.riding ? 0.4 : 0) + (p.air > 0 ? 0.6 : 0) : 0.12;
            // Revs dip at every corner, like a gear change
            if (p.dir !== p.lastDir) { p.lastDir = p.dir; p.rev = (p.rev ?? 0) * 0.72; }
            p.rev = (p.rev ?? 0) + (target - (p.rev ?? 0)) * (1 - Math.exp(-dt * 5));
            const side = ears.length > 1 ? (p === ears[0] ? -0.45 : 0.45) : 0;
            this.loop(`engine${p.index}`, () => this.makeEngine()).set(p.fuel > 0 ? 0.085 : 0, side, { rpm: p.rev, boost: p.nitro > 0 ? 0.35 : 0 });
        }

        for (const u of world.police.units) {
            if (!u.siren) continue;
            const m = mix(u.px, u.py, HEAR.siren);
            if (m.level > 0.004) this.loop(`siren${u.id}`, () => this.makeSiren(u.kind, 0.94 + (u.id % 5) * 0.03)).set(m.level * (u.stun > 0 ? 0.03 : 0.1), m.pan);
        }
        const { heli } = world.police;
        if (heli) {
            const m = mix(heli.x, heli.y, HEAR.rotor);
            this.loop('rotor', () => this.makeRotor()).set(m.level * 0.34, m.pan);
        }

        const { train } = world;
        const bodies = train.bodies();
        const best = bodies.map((b) => mix(b.x, b.y, HEAR.train)).sort((a, b) => b.level - a.level)[0];
        if (best.level > 0.003) this.loop('train', () => this.makeTrain()).set(best.level * Math.min(1, 0.12 + train.v / 4) * 0.42, best.pan, { v: train.v });

        this.bellIn -= dt;
        if (this.bellIn <= 0) {
            this.bellIn = 0.34;
            const m = [...train.closed].map((i) => world.map.crossings[i]).map((c) => mix(c.x + 0.5, c.y + 0.5, HEAR.bell)).sort((a, b) => b.level - a.level)[0];
            this.odd = !this.odd;
            if (m && m.level > 0.02) engine.play('ding', { gain: m.level * 0.8, pan: m.pan, rate: this.odd ? 1 : 0.84 });
        }

        const storm = world.storm > 0 ? 1.6 : 0;
        this.loop('air', () => this.makeAir(world.region.id)).set(0.3 + storm * 0.3);
        if (world.region.id === 'docks') this.gulls(dt);

        // Fuses count down out loud, faster at the end
        for (const b of world.bombs) {
            const every = b.fuse < 1.2 ? 0.13 : 0.5;
            const n = Math.floor(b.fuse / every);
            if (n !== b.ticked) { b.ticked = n; const m = mix(b.x, b.y, 9); engine.play('tick', { gain: m.level, pan: m.pan, rate: b.fuse < 1.2 ? 1.4 : 1 }); }
        }

        for (const [k, l] of this.loops) if (l.seen !== this.frame) { l.stop(); this.loops.delete(k); }
        engine.mood({ heat: world.chase > 0 ? world.stars : 0 });
    }

    gulls(dt) {
        this.birdIn -= dt;
        if (this.birdIn > 0) return;
        this.birdIn = 5 + Math.random() * 9;
        const e = this.engine;
        const n = 2 + Math.floor(Math.random() * 3);
        e.voices(Array.from({ length: n }, (_, i) => ({ wave: 'sawtooth', at: i * 0.24, dur: 0.2, vol: 0.022, freq: 1150 + Math.random() * 120, to: 760, attack: 0.04, echo: 0.8, filter: { type: 'bandpass', freq: 1700, q: 3 } })),
            e.ctx.currentTime, { pan: Math.random() * 1.6 - 0.8 });
    }
}


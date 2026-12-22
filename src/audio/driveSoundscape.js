import { loopOutput, effectsOn, sfx } from './sound';
import { closestMix } from './loopRecipes';
import { TILE_SIZE } from '../constants';

const railEar = { range: TILE_SIZE * 13, panWidth: TILE_SIZE * 7 };
const gateEar = { range: TILE_SIZE * 8, panWidth: TILE_SIZE * 6 };

// Long-lived voices are made once per scene and smoothed between changes.
// The engine has a soft sub, a brighter harmonic and filtered tyre noise.
// Keep the two-player mix intelligible by panning each motor towards its seat.
class Motor {
    constructor(output, pan, wave) {
        const { ctx, bus, noise } = output;
        const level = this.level = ctx.createGain();
        level.gain.value = 0;
        this.pan = ctx.createStereoPanner?.();
        if (this.pan) {
            this.pan.pan.value = pan;
            level.connect(this.pan);
            this.pan.connect(bus);
        } else level.connect(bus);
        const low = this.low = ctx.createOscillator();
        low.type = wave;
        const high = this.high = ctx.createOscillator();
        high.type = 'triangle';
        const harmonics = ctx.createGain();
        harmonics.gain.value = 0.38;
        high.connect(harmonics);
        harmonics.connect(level);
        low.connect(level);
        const air = ctx.createBufferSource();
        air.buffer = noise;
        air.loop = true;
        const filter = this.filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 0.58;
        const tyres = ctx.createGain();
        tyres.gain.value = 0.26;
        air.connect(filter);
        filter.connect(tyres);
        tyres.connect(level);
        this.sources = [low, high, air];
        for (const source of this.sources) source.start();
    }

    set(pitch, level, cutoff, pan) {
        const t = this.level.context.currentTime;
        this.low.frequency.setTargetAtTime(pitch, t, 0.095);
        this.high.frequency.setTargetAtTime(pitch * 2.013, t, 0.072);
        this.filter.frequency.setTargetAtTime(cutoff, t, 0.082);
        this.level.gain.setTargetAtTime(level, t, 0.057);
        if (pan !== undefined) this.pan?.pan.setTargetAtTime(pan, t, 0.06);
    }

    stop() {
        const t = this.level.context.currentTime;
        this.level.gain.setTargetAtTime(0, t, 0.02);
        for (const source of this.sources) source.stop(t + 0.16);
        this.low.onended = () => (this.pan ?? this.level).disconnect();
    }
}

export class DriveSoundscape {
    constructor() {
        this.nextWhistle = 0;
        this.nextBell = 0;
        this.nextClack = 0;
        this.nextSleepers = [0, 0];
    }

    update(scene, listeners) {
        if (!effectsOn()) return this.stop();
        if (!this.rail) {
            const output = loopOutput();
            if (!output) return;
            this.rail = new Motor(output, 0, 'triangle');
            this.motors = scene.drivers.map((d, i) => new Motor(output,
                scene.split ? i ? 0.46 : -0.46 : 0, d.state.car.id === 'bolt' ? 'sine' : 'triangle'));
        }
        const { elapsed, railManager: rail } = scene;
        scene.drivers.forEach(({ car, state, straight }, i) => {
            const rev = car.isMoving ? Math.min(1.7, 280 / car.moveConfig.duration) : 0;
            const gear = Math.min(5, straight + car.moveTimer);
            const pitch = (47 + rev * (23 + gear * 4.3) + 1.7 * Math.sin(elapsed / 66)) * state.car.horn;
            const idle = car.waitingForInput ? 0 : 0.011;
            const volume = state.isOutOfFuel() ? 0 : (idle + 0.037 * rev) / this.motors.length ** 0.45;
            this.motors[i].set(pitch, state.onRails ? volume * 0.66 : volume,
                210 + rev * (scene.run.region.weather === 'rain' ? 1500 : 790));
            if (state.onRails && car.isMoving && elapsed >= this.nextSleepers[i]) {
                this.nextSleepers[i] = elapsed + Math.max(168, car.moveConfig.duration * 1.55);
                sfx('sleepers', state.car.horn, { pan: scene.split ? (i ? 0.5 : -0.5) : 0 });
            }
        });

        const mix = closestMix(rail.train.sprites[0], listeners, railEar);
        const moving = rail.run.moving;
        this.rail.set(moving ? 60 : 46, mix.level * (moving ? 0.158 : 0.054), moving ? 880 : 380, mix.pan);
        if (moving && mix.level > 0.13 && elapsed >= this.nextWhistle) {
            this.nextWhistle = elapsed + 10200;
            sfx('whistle', 1, { pan: mix.pan, level: 0.7 });
        }
        if (moving && mix.level > 0.05 && elapsed >= this.nextClack) {
            this.nextClack = elapsed + rail.run.tileMs * 1.6;
            sfx('clack', 1, mix);
        }
        if (elapsed < this.nextBell) return;
        for (const i of rail.crossingIndices) {
            if (!rail.isCrossingIndexClosed(i)) continue;
            const c = rail.line.cells[i];
            const position = { x: (c.x + 0.5) * TILE_SIZE, y: (c.y + 0.5) * TILE_SIZE };
            const bell = closestMix(position, listeners, gateEar);
            if (bell.level < 0.059) continue;
            this.nextBell = elapsed + 1120;
            sfx('crossing', 1, bell);
            break;
        }
    }

    stop() {
        if (!this.rail) return;
        this.motors.forEach(m => m.stop());
        this.rail.stop();
        this.rail = null;
    }
}

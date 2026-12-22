import { SFX, VOICES } from './sfx';
import { loadAudioMode, saveAudioMode, nextAudioMode, musicAllowed, sfxAllowed } from './audioSettings';

// Web Audio, start to finish: effects synthesised from sfx.js, the looping
// sounds soundscape.js mixes, and the two music tracks. Everything meets in a
// gentle compressor so a pile-up of explosions doesn't clip.

const TRACKS = { theme: { file: 'theme', volume: 0.42 }, gameplay: { file: 'gameplay', volume: 0.36 } };
const REPEAT_GUARD = 0.035; // the same effect twice inside this window plays once

export class Engine {
    constructor(storage, { base = '' } = {}) {
        this.storage = storage;
        this.base = base;
        this.mode = loadAudioMode(storage);
        this.ctx = null;
        this.last = {};
        this.buffers = {};
        this.wanted = null;
        this.playing = null;
        const wake = () => this.unlock();
        for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true });
        document.addEventListener('visibilitychange', () => {
            if (!this.ctx) return;
            if (document.hidden) this.ctx.suspend(); else this.ctx.resume();
        });
    }

    // Browsers only let sound start from a click or a key
    unlock() {
        if (!this.ctx) {
            const Ctx = window.AudioContext ?? window.webkitAudioContext;
            if (!Ctx) return;
            this.build(new Ctx({ latencyHint: 'interactive' }));
        }
        if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume();
        if (this.wanted && !this.playing) this.music(this.wanted);
    }

    build(ctx) {
        this.ctx = ctx;
        this.out = ctx.createDynamicsCompressor();
        Object.assign(this.out.threshold, { value: -14 });
        this.out.ratio.value = 5;
        this.out.attack.value = 0.004;
        this.out.release.value = 0.16;
        const trim = ctx.createGain();
        trim.gain.value = 0.78; // headroom: the compressor lets fast hits through
        // The last word on loudness: nothing gets past this, however much blows up at once
        const lid = ctx.createDynamicsCompressor();
        for (const [k, v] of Object.entries({ threshold: -6, knee: 0, ratio: 20, attack: 0.001, release: 0.08 })) lid[k].value = v;
        this.out.connect(trim).connect(lid).connect(ctx.destination);
        this.master = lid;
        const bus = (v, to = this.out) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
        this.fx = bus(1.7);
        this.loops = bus(0.85);
        this.tone = ctx.createBiquadFilter(); // muffles the music under menus
        this.tone.type = 'lowpass';
        this.tone.frequency.value = Math.min(18000, ctx.sampleRate / 2);
        this.tone.connect(this.out);
        this.musicBus = bus(1, this.tone);
        // A small concrete street: noise dying away over a second and a half
        const len = Math.floor(ctx.sampleRate * 1.6);
        const ir = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let c = 0; c < 2; c++) {
            const d = ir.getChannelData(c);
            for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
        }
        this.room = ctx.createConvolver();
        this.room.buffer = ir;
        this.room.connect(bus(0.32));
        this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const n = this.noise.getChannelData(0);
        for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    }

    get live() { return !!this.ctx && this.ctx.state === 'running' && sfxAllowed(this.mode); }

    // opts: { gain, pan, rate }: louder/softer, left/right, higher/lower
    play(name, { gain = 1, pan = 0, rate = 1, guard = REPEAT_GUARD } = {}) {
        const voices = SFX[name];
        if (!this.live || !voices || gain < 0.02) return;
        const now = this.ctx.currentTime;
        if (now - (this.last[name] ?? -1) < guard) return;
        this.last[name] = now;
        this.voices(voices, now + 0.004, { gain, pan, rate });
    }

    voices(voices, base, { gain = 1, pan = 0, rate = 1 } = {}) {
        const { ctx } = this;
        const out = ctx.createGain();
        out.gain.value = gain;
        const side = ctx.createStereoPanner();
        side.pan.value = pan;
        out.connect(side).connect(this.fx);
        let end = 0;
        for (const v of voices) {
            this.voice(v, base, out, rate);
            end = Math.max(end, v.at + v.dur);
        }
        setTimeout(() => side.disconnect(), (end + 2.2) * 1000);
    }

    voice(v, base, bus, rate) {
        const { ctx } = this;
        const t0 = base + v.at, t1 = t0 + v.dur;
        let src;
        if (v.wave === 'noise') {
            src = ctx.createBufferSource();
            src.buffer = this.noise;
            src.loop = true;
            src.playbackRate.value = rate;
            src.start(t0, Math.random());
        } else {
            src = ctx.createOscillator();
            src.type = v.wave;
            src.frequency.setValueAtTime(v.freq * rate, t0);
            if (v.to) src.frequency.exponentialRampToValueAtTime(v.to * rate, t1);
            if (v.fm) {
                const mod = ctx.createOscillator();
                const depth = ctx.createGain();
                mod.frequency.value = v.freq * rate * v.fm.ratio;
                depth.gain.setValueAtTime(v.freq * rate * v.fm.depth, t0);
                depth.gain.exponentialRampToValueAtTime(v.freq * rate * 0.02, t1);
                mod.connect(depth).connect(src.frequency);
                mod.start(t0);
                mod.stop(t1 + 0.02);
            }
            src.start(t0);
        }
        src.stop(t1 + 0.02);
        let node = src;
        if (v.filter) {
            const f = ctx.createBiquadFilter();
            f.type = v.filter.type;
            f.frequency.setValueAtTime(v.filter.freq, t0);
            if (v.filter.to) f.frequency.exponentialRampToValueAtTime(v.filter.to, t1);
            if (v.filter.q) f.Q.value = v.filter.q;
            node = node.connect(f);
        }
        const g = ctx.createGain();
        const attack = Math.min(v.attack ?? 0.003, v.dur * 0.6);
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(v.vol, t0 + attack);
        if (v.flat) {
            g.gain.setValueAtTime(v.vol, Math.max(t0 + attack, t1 - 0.03));
            g.gain.linearRampToValueAtTime(0, t1);
        } else g.gain.exponentialRampToValueAtTime(0.0001, t1);
        node.connect(g).connect(bus);
        if (v.echo) {
            const send = ctx.createGain();
            send.gain.value = v.echo;
            g.connect(send).connect(this.room);
        }
    }

    // One letter of dialogue, thin and boxy when it comes over the radio
    blip(who, radio = false) {
        const v = VOICES[who];
        if (!this.live || !v) return;
        const f = v.freq * (0.92 + Math.random() * 0.2);
        const filter = radio ? { type: 'bandpass', freq: Math.max(620, v.freq * 3), q: 1 } : { type: 'lowpass', freq: 1900 };
        this.voices([{ wave: radio ? 'square' : v.wave, at: 0, dur: 0.05, vol: radio ? 0.07 * Math.sqrt(Math.max(1, 420 / v.freq)) : 0.1, freq: f, to: f * 1.08, filter }], this.ctx.currentTime);
    }

    // --- music -----------------------------------------------------------------

    async load(name) {
        if (this.buffers[name]) return this.buffers[name];
        const ogg = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"');
        const res = await fetch(`${this.base}audio/${TRACKS[name].file}.${ogg ? 'ogg' : 'm4a'}`);
        this.buffers[name] = await this.ctx.decodeAudioData(await res.arrayBuffer());
        return this.buffers[name];
    }

    async music(name) {
        this.wanted = name;
        if (!this.ctx || !musicAllowed(this.mode) || this.playing?.name === name) return;
        this.fade(0.5);
        const mine = this.playing = { name };
        try {
            const buffer = await this.load(name);
            if (this.playing !== mine) return;
            const src = mine.src = this.ctx.createBufferSource();
            const g = mine.gain = this.ctx.createGain();
            src.buffer = buffer;
            src.loop = true;
            src.connect(g).connect(this.musicBus);
            g.gain.setValueAtTime(0, this.ctx.currentTime);
            g.gain.linearRampToValueAtTime(TRACKS[name].volume, this.ctx.currentTime + 0.4);
            src.start();
        } catch {
            if (this.playing === mine) this.playing = null; // no track, no music: the game goes on
        }
    }

    fade(seconds) {
        const p = this.playing;
        this.playing = null;
        if (!p?.src) return;
        const now = this.ctx.currentTime;
        p.gain.gain.cancelScheduledValues(now);
        p.gain.gain.setValueAtTime(p.gain.gain.value, now);
        p.gain.gain.linearRampToValueAtTime(0, now + seconds);
        p.src.stop(now + seconds + 0.05);
    }

    // Behind a wall while a menu is up; a touch faster with the heat on
    mood({ muffled = false, heat = 0 }) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.tone.frequency.setTargetAtTime(muffled ? 420 : 18000, now, 0.12);
        this.loops.gain.setTargetAtTime(muffled ? 0 : 0.85, now, 0.08);
        this.playing?.src?.playbackRate.setTargetAtTime(this.playing.name === 'gameplay' ? 1 + heat * 0.012 : 1, now, 0.6);
    }

    cycleMode() {
        this.mode = nextAudioMode(this.mode);
        saveAudioMode(this.storage, this.mode);
        if (!musicAllowed(this.mode)) this.fade(0.2);
        else if (this.wanted) this.music(this.wanted);
        return this.mode;
    }
}

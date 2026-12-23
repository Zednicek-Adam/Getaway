// The audio workbench: a button for everything. window.demo is for scripts.
import { createAudio } from '../src/audio/index.js';
import { ENGINES, familyOf } from '../src/audio/engine.js';
import { CHARACTERS } from '../src/content/characters.js';
import { REGIONS } from '../src/content/regions.js';
import VEHICLES from '../src/content/vehicles.json';

const audio = createAudio({ base: `${import.meta.env.BASE_URL}audio/` });
const app = document.getElementById('app');
const s = { region: null, mix: { bed: 1, lit: 0, chase: 0 }, track: null, siren: 0, weather: { rain: 0, wind: 0.1, lit: false }, engine: { on: false, speed: 0, load: 0, boost: false, skid: 0, kind: 'wren', quiet: false }, orbit: 0 };

const section = (name) => { const h = document.createElement('h2'); h.textContent = name; const d = document.createElement('div'); app.append(h, d); return d; };
const button = (to, text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => { audio.unlock(); fn(b); }; to.append(b); return b; };
const toggle = (to, text, fn) => button(to, text, (b) => fn(b.classList.toggle('on')));
const slider = (to, text, fn, v = 0) => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'range'; i.max = 1; i.step = 0.01; i.value = v; i.oninput = () => fn(+i.value); l.append(`${text} `, i); to.append(l); };

const mus = section('Music');
for (const r of REGIONS) button(mus, r.name, () => { s.region = r.id; s.track = null; });
mus.append(document.createElement('br'));
for (const k of ['bed', 'lit', 'chase']) slider(mus, k, (v) => { s.mix = { ...s.mix, [k]: v }; }, s.mix[k]);
mus.append(document.createElement('br'));
for (const t of ['title', 'boss', 'finale', 'dawn', 'garage', null]) button(mus, t ?? 'no track', () => { s.track = t; });
for (const t of ['job', 'lit', 'region', 'fail']) button(mus, `sting ${t}`, () => audio.music.sting(t));

const mom = section('Moments');
button(mom, 'A block comes on', () => demo.power());
button(mom, 'A chase', () => demo.chase());

const fx = section('Effects');
for (const n of audio.names) button(fx, n, () => audio.play(n));
slider(fx, 'where (left to right)', (v) => { s.orbit = (v - 0.5) * 1400; }, 0.5);

const talk = section('Voices');
for (const who in CHARACTERS) button(talk, who, () => demo.say(who));

const eng = section('Engine');
toggle(eng, 'running', (v) => { s.engine.on = v; });
for (const k of ['speed', 'load', 'skid']) slider(eng, k, (v) => { s.engine[k] = v; });
toggle(eng, 'boost', (v) => { s.engine.boost = v; });
eng.append(document.createElement('br'));
for (const k in VEHICLES) button(eng, `${k} (${familyOf(k)})`, () => { s.engine.kind = k; });

const amb = section('City');
for (const r of REGIONS) button(amb, r.id, () => { s.weatherRegion = r.id; });
for (const k of ['rain', 'wind']) slider(amb, k, (v) => { s.weather = { ...s.weather, [k]: v }; });
toggle(amb, 'lit', (v) => { s.weather = { ...s.weather, lit: v }; });
slider(amb, 'siren', (v) => { s.siren = v; });

const mix = section('Mix');
slider(mix, 'music', (v) => { s.music = v; audio.setVolumes({ music: v }); }, 0.7);
slider(mix, 'effects', (v) => audio.setVolumes({ sfx: v }), 0.9);
toggle(mix, 'dialogue duck', (v) => audio.duck(v ? 0.6 : 0));
toggle(mix, 'paused', (v) => audio.pause(v));
const out = document.createElement('pre');
app.append(out);

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
let rec = null, chunks = [], play = null;
window.demo = {
    audio, s, ENGINES,
    set(o) { for (const k in o) s[k] = o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? { ...s[k], ...o[k] } : o[k]; },
    drive(fn) { play = fn; }, // fn(t, dt) is called every frame
    power() { audio.play('power', { x: 0, y: 0 }); audio.play('done'); audio.music.sting('lit'); },
    async say(who, text = 'Well, look at that. The lights still work, if you ask them nicely.') { audio.duck(0.6); for (const c of text) { if (/\w/.test(c)) audio.talk(who); await wait(/[.,]/.test(c) ? 180 : 60); } audio.duck(0); },
    async chase(sec = 12) {
        s.region ??= 'old'; s.mix = { bed: 1, lit: 1, chase: 1 };
        const t0 = performance.now(), hits = ['smash_wood', 'crash_s', 'smash_metal', 'crash_m', 'nearmiss', 'boost', 'smash_glass', 'crash_l', 'land', 'horn'];
        let next = 0.6, i = 0;
        play = (_, dt) => {
            const t = (performance.now() - t0) / 1000;
            if (t > sec) { play = null; s.siren = 0; s.engine = { ...s.engine, on: false }; return; }
            s.engine = { ...s.engine, on: true, speed: Math.min(1, 0.6 + 0.4 * Math.sin(t * 0.9)), load: Math.sin(t * 0.9) > -0.5 ? 1 : 0, skid: t % 3 < 0.5 ? 1 : 0, boost: t % 5 < 1 };
            s.siren = 0.5 + 0.4 * Math.sin(t * 0.7); s.sx = Math.sin(t) * 300; s.sy = 60;
            if (t > next) { audio.play(hits[i++ % hits.length], { x: Math.random() * 200 - 100, y: 0 }); next = t + 0.35 + Math.random() * 0.5; }
            void dt;
        };
    },
    record() {
        const { ctx, master } = audio, d = ctx.createMediaStreamDestination();
        master.connect(d);
        rec = new MediaRecorder(d.stream, { audioBitsPerSecond: 256000 }); chunks = [];
        rec.ondataavailable = (e) => chunks.push(e.data);
        rec.start(500);
    },
    async stop() {
        const done = new Promise((r) => { rec.onstop = r; });
        rec.stop(); await done;
        const u = new Uint8Array(await new Blob(chunks).arrayBuffer());
        let t = '';
        for (let k = 0; k < u.length; k += 8192) t += String.fromCharCode(...u.subarray(k, k + 8192));
        return btoa(t);
    },
};

let last = performance.now(), n = 0;
(function frame(now = performance.now()) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    play?.(now / 1000, dt);
    audio.listener.x = -s.orbit;
    audio.engine.set(s.engine);
    audio.siren(s.siren, s.sx ?? 120, s.sy ?? 0);
    audio.ambient(s.weatherRegion ?? s.region ?? 'old', s.weather);
    if (s.region) audio.music.region(s.region);
    audio.music.mix(s.mix);
    audio.music.track(s.track);
    audio.update(dt);
    if (n++ % 20 === 0) out.textContent = JSON.stringify(audio.state(), null, 1);
})();

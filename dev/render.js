// A bench for the renderer: every region, dark or lit, with every kind of weather.
//   ?region=old&state=dark|lit|wave&weather=rain&sun=0.6&zoom=1&quality=low&still=1&ui=0&dark=dark
// window.demo drives it from a script: demo.set({...}), demo.draw(time), demo.r, demo.view
import { createRenderer, vehicleFrame } from '../src/render/index.js';
import { REGIONS } from '../src/content/regions.js';
import BUILDINGS from '../src/content/buildingList.js';
import PROPS from '../src/content/props.json';
import { WORLD_TILES as N, BLOCK, TILE, blockIndex } from '../src/core/constants.js';
import { makeRng } from '../src/core/rng.js';

const q = new URLSearchParams(location.search);
const builders = import.meta.glob('../src/core/world/{build,index,world}.js');

const WEATHER = {
    clear: {}, drizzle: { rain: 0.35, wet: 0.75, fog: 0.12 }, rain: { rain: 0.8, wet: 1, fog: 0.15 }, storm: { rain: 1, wet: 1, fog: 0.2, wind: [-0.7, 0] },
    fog: { fog: 0.75, wet: 0.45 }, snow: { snow: 0.8, fog: 0.12, aurora: 0.6, wind: [0.4, 0] }, embers: { embers: 1, fog: 0.22 }, dust: { dust: 0.6, wind: [0.5, 0] }, fireflies: { fireflies: 0.8, fog: 0.2 },
};

// A stand-in city until the world builder exists
function fakeWorld() {
    const rng = makeRng(7);
    const world = { ground: new Uint8Array(N * N), mark: new Uint8Array(N * N), solid: new Uint8Array(N * N * 4), height: new Uint8Array(N * N), blocks: [], buildings: [], props: [], lamps: [], gates: [], ramps: [], landmarks: {} };
    const bands = (t) => (t < 12 ? 'a' : t < 18 ? 'R' : t < 42 ? 'b' : t < 46 ? 'S' : 'c');
    for (let by = 0; by < 9; by++) for (let bx = 0; bx < 9; bx++) {
        const i = blockIndex(bx, by), region = REGIONS.findIndex((r) => r.rx === (bx / 3 | 0) && r.ry === (by / 3 | 0)), id = REGIONS[region].id;
        const ox = bx * 64, oy = by * 64;
        world.blocks.push({ i, bx, by, region, x: ox * 16, y: oy * 16, cx: ox * 16 + 512, cy: oy * 16 + 512, lamps: [] });
        const lot = { frost: 4, garden: 8, beach: 13, desert: 13 }[id] ?? 5;
        for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
            const c = bands(x), r = bands(y), o = (oy + y) * N + ox + x;
            const side = [11, 18, 41, 46].includes(x) || [11, 18, 41, 46].includes(y);
            world.ground[o] = c === 'R' || r === 'R' ? 1 : c === 'S' || r === 'S' ? 2 : side ? 3 : lot;
            if (id === 'docks' && x > 50 && y > 50) world.ground[o] = 7;
        }
        const kinds = Object.entries(BUILDINGS).filter(([, b]) => b.region === id && b.h < 130);
        const spans = [[0, 11], [19, 41], [47, 64]];
        for (const [y0, y1] of spans) for (const [x0, x1] of spans) {
            if (id === 'docks' && x0 > 40 && y0 > 40) continue;
            let y = y1 - 1;
            while (y - 3 >= y0) {
                let x = x0, deep = 3;
                while (x < x1) {
                    const [bid, b] = rng.pick(kinds);
                    if (x + b.w > x1 || y - b.d < y0) { x += 1; if (rng.chance(0.4)) x += 2; if (x + 3 > x1) break; continue; }
                    world.buildings.push({ id: bid, v: 0, x: (ox + x) * 16, y: (oy + y) * 16, w: b.w, d: b.d, h: b.h, block: i });
                    for (let j = 1; j <= b.d; j++) for (let k = 0; k < b.w; k++) world.height[(oy + y - j) * N + ox + x + k] = Math.min(255, b.h);
                    deep = Math.max(deep, b.d);
                    x += b.w + (rng.chance(0.4) ? 1 : 0);
                }
                y -= deep + 3;
            }
        }
        const prop = (kind, x, y) => PROPS[kind] && world.props.push({ id: world.props.length, kind, x: ox * 16 + x, y: oy * 16 + y, block: i, v: 0, broken: false }) - 1;
        const lampKind = `lamp_${id}`, lp = PROPS[lampKind]?.light || [0, 40, 125, 1];
        const lamp = (x, y) => {
            const p = prop(lampKind, x, y);
            world.lamps.push({ id: world.lamps.length, x: ox * 16 + x + lp[0], y: oy * 16 + y, z: lp[1], color: REGIONS[region].key, radius: lp[2], intensity: lp[3], block: i, mains: true, prop: p });
        };
        for (let k = 0; k < 6; k++) { lamp(18 * 16 + 6, 60 + k * 170); lamp(60 + k * 170, 18 * 16 + 8); lamp(46 * 16 + 6, 120 + k * 170); lamp(120 + k * 170, 46 * 16 + 8); }
        const loose = Object.entries(PROPS).filter(([, p]) => (p.regions.includes(id) || p.regions.includes('*')) && ['hard', 'smash', 'soft'].includes(p.kind) && p.w < 45).map(([k]) => k);
        for (let k = 0; k < 40; k++) prop(rng.pick(loose), rng.pick([184, 296, 664, 742]) + rng.int(-6, 6), rng.int(20, 1000));
        world.gates.push({ id: world.gates.length, a: i, b: i, x: ox * 16 + 240, y: oy * 16 + 1010, vertical: false, width: 96, cells: [] });
    }
    return world;
}

const canvas = document.getElementById('c');
const r = createRenderer(canvas, { quality: q.get('quality') || 'high', auto: q.get('auto') === '1', float: q.get('float') !== '0' });
addEventListener('resize', () => r.resize());

const state = {
    region: Math.max(0, REGIONS.findIndex((x) => x.id === q.get('region'))), light: q.get('state') || 'dark', weather: q.get('weather') || null,
    sun: Number(q.get('sun') || 0), zoom: Number(q.get('zoom') || 1), dark: q.get('dark'), drive: q.get('drive') !== '0', headlights: q.get('lamps') !== '0', trail: q.get('trail') !== '0', bars: 0, traffic: q.get('traffic') !== '0',
    x: 0, y: 0, a: 0, speed: 0, home: { x: 0, y: 0 }, time: 0, wave: null, lightning: 0, focus: true, kind: q.get('car') || 'wren', cam: null,
};
const mouse = { x: innerWidth / 2 + 200, y: innerHeight / 2, down: false };
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('mousedown', () => { mouse.down = true; });
addEventListener('mouseup', () => { mouse.down = false; });

let world = null;
const view = { sprites: [], lights: [], goals: [], power: new Float32Array(81), waves: [], gates: null };

function place(region) {
    state.region = region;
    const R = REGIONS[region];
    const [bx, by] = R.story[0];
    const b = world.blocks[blockIndex(bx, by)];
    const s = b.spots?.road3 ?? b.spots?.job ?? { x: b.x + 15.5 * 16, y: b.y + 44 * 16, a: 0 };
    state.x = s.x; state.y = s.y; state.a = s.a ?? 0; state.block = b.i; state.speed = 0; state.home = { x: s.x, y: s.y };
    r.fx.clear();
}
const others = [];
function populate() {
    others.length = 0;
    const b = world.blocks[state.block];
    const at = Object.entries(b.spots || {}).filter(([k]) => /^road|^n|^s/.test(k)).map(([, s]) => s);
    const kinds = ['taxi', 'sedan', 'hatch', 'van', 'patrol', 'bus', 'wagon'];
    const paints = [[0.85, 0.24, 0.2], [0.2, 0.5, 0.8], [0.9, 0.75, 0.3], [0.3, 0.6, 0.45], [0.8, 0.8, 0.85], [0.35, 0.3, 0.55]];
    const spots = at.length ? at : [[14.4, 38], [16.6, 47], [30, 16.6], [24, 14.4], [43.2, 30], [44.6, 24]].map(([x, y], i) => ({ x: b.x + x * 16, y: b.y + y * 16, a: [Math.PI / 2, -Math.PI / 2, 0, Math.PI, Math.PI / 2, -Math.PI / 2][i] }));
    spots.forEach((s, i) => { if (Math.hypot(s.x - state.x, s.y - state.y) > 50) others.push({ kind: kinds[i % kinds.length], x: s.x, y: s.y, a: s.a ?? 0, p1: paints[i % paints.length], home: s }); });
}

function drawView(time) {
    const R = REGIONS[state.region];
    const v = view;
    v.time = time;
    v.region = { ambient: R.ambient, key: R.key };
    const w = { wind: [0.15, 0], ...WEATHER[state.weather ?? R.weather] };
    if (state.sun > 0) { w.sun = state.sun; w.fog = (w.fog || 0) * (1 - state.sun * 0.7); w.rain = (w.rain || 0) * (1 - state.sun); }
    w.lightning = state.lightning;
    v.weather = w;
    v.power.fill(state.light === 'lit' ? 1 - Math.max(0, state.sun * 1.4 - 0.4) : 0);
    v.waves = [];
    if (state.wave) v.waves.push(state.wave);
    v.focus = state.focus ? { x: state.x, y: state.y } : null;
    v.cam = state.cam ? { shake: 0, zoom: state.zoom, ...state.cam } : { x: state.x + Math.cos(state.a) * state.speed * 0.2, y: state.y + Math.sin(state.a) * state.speed * 0.2 - 6, zoom: state.zoom, shake: 0 };
    v.bars = state.bars;
    v.sprites.length = v.lights.length = 0;
    const car = (c, on, player) => {
        const f = vehicleFrame(c.kind === 'patrol' ? `patrol_b${Math.floor(time * 5) % 2}` : c.kind, c.a), dx = Math.cos(c.a), dy = Math.sin(c.a);
        v.sprites.push({ atlas: 'vehicles', frame: f.frame, flip: f.flip, x: c.x, y: c.y, z: c.z || 0, p1: c.p1, p2: c.p2 || [0.92, 0.9, 0.82], glow: on ? 1.2 : 0.06, shadow: { w: 36, h: 22 } });
        if (!on) return;
        v.lights.push({ x: c.x + dx * 16, y: c.y + dy * 16, z: 8, color: player ? [1, 0.93, 0.76] : [1, 0.88, 0.66], radius: player ? 290 : 190, intensity: player ? 1.7 : 1, a: c.a, cone: 0.36, soft: 0.7, pair: 11, shadow: true });
        v.lights.push({ x: c.x - dx * 18, y: c.y - dy * 18, z: 6, color: [1, 0.12, 0.08], radius: 46, intensity: 0.75 });
    };
    car({ kind: state.kind, x: state.x, y: state.y, a: state.a, p1: [0.86, 0.27, 0.2] }, state.headlights, true);
    if (state.traffic) others.forEach((o) => car(o, state.light === 'lit' || o.kind === 'patrol'));
    if (state.traffic) others.filter((o) => o.kind === 'patrol').forEach((o) => {
        const blue = Math.floor(time * 5) % 2;
        v.lights.push({ x: o.x, y: o.y, z: 18, color: blue ? [0.15, 0.35, 1] : [1, 0.1, 0.12], radius: 130, intensity: 1.3 });
    });
    // Passers-by come out where the light is
    const rid = R.id;
    if (state.traffic) for (let i = 0; i < (state.light === 'lit' ? 14 : 3); i++) {
        const h = (i * 0.618) % 1, h2 = (i * 0.414) % 1, way = i % 2 ? 1 : -1;
        const px = state.home.x + (h - 0.5) * 560 + way * ((time * 14 + i * 40) % 120), py = state.home.y + (h2 < 0.5 ? -62 - h2 * 60 : 50 + h2 * 70);
        v.sprites.push({ atlas: 'people', frame: `${rid}_${i % 6}_e${1 + Math.floor(time * 7 + i) % 4}`, flip: way < 0, x: px, y: py, shadow: { w: 11, h: 6 } });
    }
    v.goals = state.goals ?? (state.trail ? [{ x: state.x + 210, y: state.y - 30, r: 24, kind: 'go' }] : []);
    v.trail = state.trailPoints ?? (state.trail ? [{ x: state.x, y: state.y }, { x: state.x + 120, y: state.y }, { x: state.x + 210, y: state.y - 30 }] : null);
    v.dark = state.dark ? { x: state.x - 150 + (state.darkX || 0), y: state.y, a: state.darkA ?? 0, edge: 40, kind: state.dark } : null;
    r.draw(v);
}

function step(dt) {
    state.time += dt;
    const [sx, sy] = r.toScreen(state.x, state.y, 0);
    const want = Math.atan2(mouse.y - sy, mouse.x - sx);
    if (state.drive) {
        let d = ((want - state.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        state.a += Math.max(-3.2 * dt, Math.min(3.2 * dt, d));
        state.speed += ((mouse.down ? 230 : 0) - state.speed) * Math.min(1, dt * 2.4);
        state.x += Math.cos(state.a) * state.speed * dt; state.y += Math.sin(state.a) * state.speed * dt;
        if (Math.abs(d) > 0.6 && state.speed > 120) for (const s of [-6, 6]) {
            const wx = state.x - Math.cos(state.a) * 11 - Math.sin(state.a) * s, wy = state.y - Math.sin(state.a) * 11 + Math.cos(state.a) * s;
            r.fx.skid(wx, wy, state.a, 1, s);
            r.fx.emit('smoke', wx, wy, { n: 1 });
        }
    }
    if (state.wave) { state.wave.r += dt * 300; if (state.wave.r > 1500) { state.wave = null; state.light = 'lit'; } }
    state.lightning = Math.max(0, state.lightning - dt * 3.4);
    r.fx.update(dt);
}
const startWave = () => { state.light = 'dark'; state.wave = { block: state.block, x: state.x, y: state.y, r: 0 }; };

const keys = {
    r: () => { place((state.region + 1) % 9); populate(); }, l: () => { state.light = state.light === 'lit' ? 'dark' : 'lit'; state.wave = null; }, p: startWave,
    w: () => { const k = Object.keys(WEATHER); state.weather = k[(k.indexOf(state.weather) + 1) % k.length]; }, s: () => { state.sun = (state.sun + 0.25) % 1.25; },
    h: () => { state.headlights = !state.headlights; }, z: () => { state.zoom = { 1: 1.5, 1.5: 2, 2: 0.5, 0.5: 1 }[state.zoom] ?? 1; }, t: () => { state.trail = !state.trail; },
    d: () => { const k = [null, 'dark', 'snow', 'water', 'fire']; state.dark = k[(k.indexOf(state.dark) + 1) % k.length]; }, b: () => { state.bars = state.bars ? 0 : 1; },
    f: () => { state.lightning = 1; }, x: () => r.fx.emit('ring', state.x, state.y), q: () => r.setQuality({ high: 'mid', mid: 'low', low: 'high' }[r.quality]),
    e: () => { for (const k of ['spark', 'flame', 'debris', 'glass', 'splash', 'heart', 'leaf']) r.fx.emit(k, state.x + 40 + Math.random() * 60, state.y + Math.random() * 40 - 20); },
};
addEventListener('keydown', (e) => keys[e.key.toLowerCase()]?.());

window.demo = {
    r, state, view, keys, REGIONS, set: (o) => { Object.assign(state, o); if (o.region !== undefined) { place(typeof o.region === 'string' ? REGIONS.findIndex((x) => x.id === o.region) : o.region); populate(); } },
    place, populate, wave: startWave, paused: q.get('still') === '1', others,
    draw: (time = state.time) => drawView(time), step,
    // Average GPU and CPU time over n frames drawn back to back
    async bench(n = 120) { for (let i = 0; i < n; i++) { step(1 / 60); drawView(state.time); await new Promise(requestAnimationFrame); } return { ...r.stats, view: { ...r.view } }; },
    // Real cost of a frame with the GPU kept busy: ms per frame over n frames
    flood(n = 300) {
        const px = new Uint8Array(4), gl = r.gl, sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let i = 0; i < 60; i++) drawView(state.time);
        sync();
        const t = performance.now();
        for (let i = 0; i < n; i++) drawView(state.time);
        sync();
        return (performance.now() - t) / n;
    },
    get world() { return world; },
};

const panel = document.getElementById('panel');
if (q.get('ui') === '0') panel.className = 'off';

(async () => {
    await r.load(`${import.meta.env.BASE_URL}art/`);
    for (const k in builders) {
        try { const m = await builders[k](); if (m.buildWorld) { world = m.buildWorld(7); break; } } catch (e) { console.warn('buildWorld is not ready', e.message); }
    }
    world ??= fakeWorld();
    r.setWorld(world);
    place(state.region);
    populate();
    if (state.light === 'wave') startWave();
    let last = performance.now();
    window.demo.ready = true;
    requestAnimationFrame(function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (window.demo.paused) return;
        step(dt);
        drawView(state.time);
        const s = r.stats;
        panel.innerHTML = `<b>${REGIONS[state.region].name}</b> ${state.light} · ${state.weather ?? REGIONS[state.region].weather} · ${r.view.w} x ${r.view.h} at ${r.view.scale}x · ${s.quality}<br>
            gpu ${s.gpu.toFixed(2)} ms · cpu ${s.cpu.toFixed(2)} ms · frame ${s.ms.toFixed(1)} ms · ${s.sprites} sprites, ${s.lights} lights, ${s.draws} draws<br>
            mouse steers, hold to drive · R region · L lights · P power wave · W weather · S sun · D dark wave · H headlights · Z zoom · T trail · E effects · X pulse · F flash · B bars · Q quality`;
    });
})().catch((e) => { console.error(e); panel.textContent = e.message; });

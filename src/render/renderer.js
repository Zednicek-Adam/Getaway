import { compile, use, texture, framebuffer, instances } from './gl.js';
import { loadAtlases } from './atlas.js';
import { createFx } from './fx.js';
import { buildScene, vehicleBox, heightBytes, regionKey } from './scene.js';
import { placeholderGround } from './placeholders.js';
import { roomGround, buildRoomScene } from './room.js';
import * as SH from './shaders.js';

// Written by the ground artist; until it exists the tiles are plain
const groundTiles = Object.values(import.meta.glob('./groundTiles.js', { eager: true }))[0];

// What each quality level pays for
const LEVELS = {
    high: { shadowSteps: 44, lampShadows: 1, sunSteps: 18, reflect: 58, reflectStep: 1, lights: 200, particles: 900, weather: 1, bloom: true },
    mid: { shadowSteps: 26, lampShadows: 0, sunSteps: 7, reflect: 24, reflectStep: 2, lights: 110, particles: 500, weather: 0.7, bloom: true },
    low: { shadowSteps: 14, lampShadows: 0, sunSteps: 0, reflect: 0, reflectStep: 1, lights: 64, particles: 260, weather: 0.45, bloom: true },
};
const GOAL_COLORS = { go: [1, 0.72, 0.2], pick: [1, 0.8, 0.36], lamp: [1, 0.66, 0.22], side: [0.5, 0.75, 1], smash: [1, 0.3, 0.24], avoid: [1, 0.12, 0.1] };
const DARK_KINDS = { dark: 1, snow: 2, water: 3, fire: 4 };
const OCC = 4;              // world px per texel of the shadow height map
const OCC_PAD = 176;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

const MOON = unit([-0.5, -0.32, 0.8]);

export function createRenderer(canvas, { quality = 'high', auto = true, float = true } = {}) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', desynchronized: false });
    if (!gl) throw new Error('This game needs WebGL 2');
    let level = LEVELS[quality] ? quality : 'high';
    const half = float && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    const timerExt = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    // A lost context can't be patched up safely mid-game: start the page again
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => location.reload());

    // ---- programs
    const src = {
        occTiles: [SH.QUAD_VS, SH.OCC_TILES_FS], occBox: [SH.OCC_BOX_VS, SH.OCC_BOX_FS], ground: [SH.QUAD_VS, SH.GROUND_FS],
        decal: [SH.DECAL_VS, SH.DECAL_FS], trail: [SH.TRAIL_VS, SH.TRAIL_FS], goal: [SH.GOAL_VS, SH.GOAL_FS],
        sprite: [SH.SPRITE_VS, SH.SPRITE_FS], light: [SH.LIGHT_VS, SH.LIGHT_FS], scene: [SH.QUAD_VS, SH.SCENE_FS],
        down: [SH.QUAD_VS, SH.DOWN_FS], up: [SH.QUAD_VS, SH.UP_FS], final: [SH.QUAD_VS, SH.FINAL_FS], upscale: [SH.QUAD_VS, SH.UPSCALE_FS],
        fx: [SH.FX_VS, SH.FX_FS], weather: [SH.WEATHER_VS, SH.WEATHER_FS],
    };
    const P = {};
    for (const k in src) P[k] = compile(gl, k, ...src[k]);
    for (const k in P) P[k].finish();

    // ---- fixed textures
    const noise = makeNoise(gl);
    const one = texture(gl, { w: 1, h: 1, internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, data: new Uint8Array([0, 0, 0, 255]) });

    // ---- instance lists
    const sprites = instances(gl, [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4]]);
    const lights = instances(gl, [[0, 4], [1, 4], [2, 4], [3, 4], [4, 2]]);
    const occ = instances(gl, [[0, 4], [1, 2]]);
    const decals = instances(gl, [[0, 4], [1, 4]]);
    const goals = instances(gl, [[0, 4], [1, 4]]);
    const parts = instances(gl, [[0, 4], [1, 4], [2, 4]]);
    const empty = gl.createVertexArray();
    const trailVao = gl.createVertexArray(), trailBuf = gl.createBuffer();
    gl.bindVertexArray(trailVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, trailBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    gl.bindVertexArray(null);
    let trailData = new Float32Array(4 * 512);

    // ---- state
    const fx = createFx();
    const view = { w: 640, h: 360, scale: 3 };
    const stats = { ms: 0, gpu: 0, cpu: 0, sprites: 0, lights: 0, draws: 0, particles: 0, quality: level };
    let atlas = null, world = null, scene = null, worldTex = null;
    let targets = null, occTarget = null;
    let dpr = 1, baseScale = 3, want = 500;
    let tl = { x: 0, y: 0 }, artScale = 3;
    const cuts = new Map();
    let lastTime = null, lastFrame = 0, slow = 0, frames = 0;
    const queries = [];
    let timing = null;

    function resize() {
        const box = canvas.getBoundingClientRect();
        dpr = window.devicePixelRatio || 1;
        const w = Math.max(1, Math.round((box.width || window.innerWidth) * dpr)), h = Math.max(1, Math.round((box.height || window.innerHeight) * dpr));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        // About `want` art pixels fit the height. Half steps are allowed: the last pass keeps
        // the edges of the pixels sharp at any scale.
        const goal = Math.max(1, Math.min(h / want, w / (want * 0.62)));
        const best = Math.max(1, Math.round(goal * 2) / 2);
        baseScale = best;
        view.scale = best; view.w = Math.ceil(w / best); view.h = Math.ceil(h / best);
    }

    // Targets only ever grow, in steps, so a zoom doesn't allocate every frame
    function needTargets(iw, ih) {
        if (targets && iw <= targets.w && ih <= targets.h) return;
        const w = Math.ceil(Math.max(iw, targets?.w ?? 0) / 64) * 64, h = Math.ceil(Math.max(ih, targets?.h ?? 0) / 64) * 64;
        if (targets) { targets.all.forEach((t) => gl.deleteTexture(t)); targets.fbs.forEach((f) => gl.deleteFramebuffer(f)); gl.deleteRenderbuffer(targets.depth); }
        const all = [], fbs = [];
        const tex = (tw, th, hdr, filter = gl.NEAREST) => {
            const t = texture(gl, { w: tw, h: th, internal: hdr && half ? gl.RGBA16F : gl.RGBA8, format: gl.RGBA, type: hdr && half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, filter });
            all.push(t);
            return t;
        };
        const fb = (list, depth) => { const f = framebuffer(gl, list, depth); fbs.push(f); return f; };
        const depth = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        const g0 = tex(w, h), g1 = tex(w, h), g2 = tex(w, h), l0 = tex(w, h, true), l1 = tex(w, h, true);
        const sceneTex = tex(w, h, true, gl.LINEAR), out = tex(w, h, false, gl.LINEAR);
        const mip = (k) => { const t = tex(w >> k, h >> k, true, gl.LINEAR); return { t, f: fb([t]), k, w: w >> k, h: h >> k }; };
        targets = {
            w, h, all, fbs, depth, g0, g1, g2, l0, l1, scene: sceneTex, out,
            gbuf: fb([g0, g1, g2], depth), gColor: fb([g0]), gGlow: fb([g2]), light: fb([l0, l1]), sceneF: fb([sceneTex], depth), outF: fb([out]),
            b1: mip(1), b2: mip(2), b3: mip(3), w1: mip(2), w2: mip(3), w3: mip(4),
        };
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function needOcc(w, h) {
        if (occTarget && w <= occTarget.w && h <= occTarget.h) return;
        if (occTarget) { gl.deleteTexture(occTarget.t); gl.deleteFramebuffer(occTarget.f); }
        const t = texture(gl, { w, h, internal: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE, filter: gl.LINEAR });
        occTarget = { t, f: framebuffer(gl, [t]), w, h };
    }

    async function load(base = './art/') {
        atlas = await loadAtlases(gl, base.endsWith('/') ? base : `${base}/`);
        if (world) setWorld(world);
    }

    // The city stays ready while you are inside; rooms are made again each time
    let city = null;
    const free = (tex) => { for (const k in tex) if (k !== 'page') gl.deleteTexture(tex[k]); };
    function setWorld(next) {
        const had = worldTex && scene ? { world, scene, worldTex } : null;
        world = next;
        if (!atlas) return;
        if (had && had.world !== next) { if (had.world.kind === 'room') free(had.worldTex); else { if (city && city.world !== had.world) free(city.worldTex); city = had; } }
        cuts.clear();
        if (city?.world === next) { ({ scene, worldTex } = city); return; }
        const inside = world.kind === 'room';
        let tiles, page, idx;
        if (inside) {
            scene = buildRoomScene(world, atlas);
            ({ tiles, page, idx } = roomGround(world, atlas));
        } else {
            scene = buildScene(world, atlas);
            const plain = atlas.ground.placeholder;
            ({ frames: tiles, page } = atlas.ground);
            try { idx = plain || !groundTiles ? placeholderGround(world, tiles) : groundTiles.buildGroundIndices(world, tiles); } catch (e) {
                console.warn('ground: could not pick tiles', e);
                idx = { base: new Uint16Array(world.tiles ** 2), over: new Uint16Array(world.tiles ** 2) };
            }
        }
        const both = new Uint16Array(world.tiles ** 2 * 2);
        for (let i = 0; i < idx.base.length; i++) { both[i * 2] = idx.base[i]; both[i * 2 + 1] = idx.over[i]; }
        const list = Object.values(tiles), rows = Math.ceil(list.length / 256);
        const at = new Uint16Array(256 * rows * 2);
        list.forEach((f, i) => { at[i * 2] = f[0]; at[i * 2 + 1] = f[1]; });
        const n = world.tiles;
        worldTex = {
            page,
            idx: texture(gl, { w: n, h: n, internal: gl.RG16UI, format: gl.RG_INTEGER, type: gl.UNSIGNED_SHORT, data: both }),
            tiles: texture(gl, { w: 256, h: rows, internal: gl.RG16UI, format: gl.RG_INTEGER, type: gl.UNSIGNED_SHORT, data: at }),
            kind: texture(gl, { w: n, h: n, internal: gl.R8UI, format: gl.RED_INTEGER, type: gl.UNSIGNED_BYTE, data: world.ground }),
            heights: texture(gl, { w: n, h: n, internal: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE, data: heightBytes(world) }),
        };
    }

    // ---- gathering

    const batches = new Map();  // page -> records waiting to be written
    const batch = (page) => { let b = batches.get(page); if (!b) batches.set(page, b = []); return b; };
    const WHITE = [0.85, 0.85, 0.88], RED = [0.8, 0.22, 0.2], CLEAR = [0, 0, 0, 0];

    function writeSprite(r) {
        const o = sprites.push(), d = sprites.data, f = r.hit.r;
        d[o] = r.x; d[o + 1] = r.y; d[o + 2] = r.z || 0; d[o + 3] = r.sort;
        d[o + 4] = f[0]; d[o + 5] = f[1]; d[o + 6] = f[2]; d[o + 7] = f[3];
        d[o + 8] = f[4]; d[o + 9] = f[5]; d[o + 10] = r.flip ? 1 : 0; d[o + 11] = r.block ?? -1;
        const p1 = r.p1 || RED, p2 = r.p2 || WHITE, t = r.tint || CLEAR;
        d[o + 12] = p1[0]; d[o + 13] = p1[1]; d[o + 14] = p1[2]; d[o + 15] = r.glow ?? 1;
        d[o + 16] = p2[0]; d[o + 17] = p2[1]; d[o + 18] = p2[2]; d[o + 19] = r.mains ?? -1;
        d[o + 20] = t[0]; d[o + 21] = t[1]; d[o + 22] = t[2]; d[o + 23] = t[3];
        d[o + 24] = r.seed || 0; d[o + 25] = r.sway || 0; d[o + 26] = r.cut || 0; d[o + 27] = r.order || 0;
    }

    function addLight(x, y, z, color, radius, k, { dir = null, tan = 0, soft = 0.4, gap = 0, shadow = true, halo = 0 } = {}, B) {
        if (k <= 0.01 || lights.n >= LEVELS[level].lights) return;
        let x0 = x - radius, x1 = x + radius, y0 = y - radius * 0.96 - Math.min(110, z * 0.6 + radius * 0.5), y1 = y + radius * 0.96;
        if (tan > 0) {
            // The box round the cone, plus room above for the walls it lights
            const [fx1, fy1] = dir, half2 = Math.atan(tan * (1 + soft * 0.6));
            x0 = x1 = x; y0 = y1 = y;
            const a = Math.atan2(fy1, fx1);
            for (let i = -3; i <= 3; i++) {
                const px = x + Math.cos(a + half2 * i / 3) * radius * 1.02, py = y + Math.sin(a + half2 * i / 3) * radius * 1.02;
                x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
            }
            x0 -= gap + 8; x1 += gap + 8; y1 += gap + 8; y0 -= gap + Math.min(110, radius * 0.45);
        }
        x0 = Math.floor(Math.max(x0, B.x0)); x1 = Math.ceil(Math.min(x1, B.x1)); y0 = Math.floor(Math.max(y0, B.y0)); y1 = Math.ceil(Math.min(y1, B.y1));
        if (x1 <= x0 || y1 <= y0) return;
        const o = lights.push(), d = lights.data;
        d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = radius;
        // Colours come as you would see them; light adds up in linear space
        // and lamps are a shade richer than their bulbs
        const e = tan > 0 ? 2 : 2.5;
        d[o + 4] = color[0] ** e * k; d[o + 5] = color[1] ** e * k; d[o + 6] = color[2] ** e * k; d[o + 7] = shadow ? 1 : 0;
        d[o + 8] = dir ? dir[0] : 0; d[o + 9] = dir ? dir[1] : 0; d[o + 10] = tan; d[o + 11] = soft;
        d[o + 12] = x0; d[o + 13] = y0; d[o + 14] = x1; d[o + 15] = y1;
        d[o + 16] = gap; d[o + 17] = halo || Math.max(9, radius * 0.2);
    }

    // How bright a thing on the grid burns right now: off, stuttering as the wave passes, on
    function strike(v, block, x, y, seed) {
        let p = v.power ? v.power[block] ?? 0 : 0;
        if (p < 1 && v.waves) for (const w of v.waves) {
            if (w.block !== block) continue;
            const past = w.r - Math.hypot(x - w.x, y - w.y);
            if (past < 0) continue;
            const on = past < 90 ? (hash(Math.floor(past / 6), Math.floor(seed * 97)) > 0.55 - past * 0.005 ? 1 : 0.05) : 1;
            p = Math.max(p, on * (1 + 1.5 * Math.exp(-past / 60)));
        }
        return p;
    }

    function trailMesh(points) {
        if (!points || points.length < 2) return null;
        // Round the corners, then lay a ribbon along
        let pts = points;
        for (let k = 0; k < 2 && pts.length < 400; k++) {
            const out = [pts[0]];
            for (let i = 0; i < pts.length - 1; i++) {
                const a = pts[i], b = pts[i + 1];
                const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, c = Math.min(0.25, 22 / l);
                out.push({ x: a.x + (b.x - a.x) * c, y: a.y + (b.y - a.y) * c }, { x: b.x + (a.x - b.x) * c, y: b.y + (a.y - b.y) * c });
            }
            out.push(pts[pts.length - 1]);
            pts = out;
        }
        if (trailData.length < pts.length * 8) trailData = new Float32Array(pts.length * 12);
        let s = 0, n = 0;
        const W = 9;
        for (let i = 0; i < pts.length; i++) {
            const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(pts.length - 1, i + 1)];
            if (i) s += Math.hypot(b.x - a.x, b.y - a.y);
            let tx = c.x - a.x, ty = c.y - a.y;
            const l = Math.hypot(tx, ty) || 1;
            tx /= l; ty /= l;
            for (const side of [-1, 1]) {
                trailData[n++] = b.x - ty * W * side; trailData[n++] = b.y + tx * W * side; trailData[n++] = s; trailData[n++] = side;
            }
            b.s = s;
        }
        return { pts, n: pts.length * 2, length: s, width: W };
    }

    // ---- the frame

    function draw(v) {
        const t0 = performance.now();
        if (!scene || gl.isContextLost()) return;
        const L = LEVELS[level];
        fx.limit = L.particles;
        const time = v.time ?? t0 / 1000;
        const dt = lastTime === null ? 1 / 60 : clamp(time - lastTime, 0, 0.1);
        lastTime = time;
        stats.draws = 0;

        // Camera. Inside, everything sits on whole art pixels; the last pass slides the
        // picture by the fraction. The focus car is steady on screen because its own
        // rounding is added to the camera.
        const zoom = clamp(v.cam.zoom || 1, 0.4, 3);
        artScale = baseScale * zoom;
        const cw = canvas.width, ch = canvas.height;
        const shake = v.cam.shake || 0;
        let cx = v.cam.x + (shake ? (hash(Math.floor(time * 40), 1) - 0.5) * 2 * shake : 0), cy = v.cam.y + (shake ? (hash(Math.floor(time * 40), 2) - 0.5) * 2 * shake : 0);
        if (v.focus) { cx += Math.floor(v.focus.x + 0.5) - v.focus.x; cy += Math.floor(v.focus.y + 0.5) - v.focus.y; }
        tl.x = Math.round((cx - cw / artScale / 2) * artScale) / artScale;
        tl.y = Math.round((cy - ch / artScale / 2) * artScale) / artScale;
        const org = [Math.floor(tl.x) - 1, Math.floor(tl.y) - 1];
        const iw = Math.ceil(cw / artScale) + 3, ih = Math.ceil(ch / artScale) + 3;
        needTargets(iw, ih);
        const T = targets;
        const res = [iw, ih];
        const B = { x0: org[0], y0: org[1], x1: org[0] + iw, y1: org[1] + ih };

        const occOrg = [Math.floor((B.x0 - OCC_PAD) / OCC) * OCC, Math.floor((B.y0 - OCC_PAD) / OCC) * OCC];
        const ow = Math.ceil((iw + OCC_PAD * 2) / OCC / 32) * 32, oh = Math.ceil((ih + OCC_PAD * 2 + 80) / OCC / 32) * 32;
        needOcc(ow, oh);
        const occSize = [occTarget.w * OCC, occTarget.h * OCC];

        const W = v.weather || {};
        const amount = (k) => clamp(W[k] || 0, 0, 1);
        const wind = W.wind || [0, 0];
        const sun = amount('sun');
        const base = [...(v.region?.ambient || [0.1, 0.1, 0.18])], key = v.region?.key || [1, 0.8, 0.5];
        const power = v.power || new Float32Array(81);

        // Night is moonlight from the north-west; dawn is a low golden sun from the south-east
        const moonK = 1 - smooth(0, 0.3, sun), sunK = smooth(0.12, 1, sun);
        // However bright a region's mood is, a blackout has to read as one
        const inside = world.kind === 'room';
        const calm = inside ? 1 : Math.min(1, 0.115 / (base[0] * 0.3 + base[1] * 0.5 + base[2] * 0.2)) ** 0.75;
        for (let i = 0; i < 3; i++) base[i] *= calm;
        const amb = mix3([base[0] * 1.12 + 0.012, base[1] * 1.12 + 0.012, base[2] * 1.12 + 0.02], [0.25, 0.22, 0.4], smooth(0, 1, sun));
        const sunDir = sun > 0.2 ? unit([0.8, 0.42, 0.16 + 0.32 * sun]) : MOON;
        // Under a roof there is no moon, only a little light to shape things by
        const moonCol = inside ? base.map((c) => c * 0.55) : [base[0] * 0.95 + 0.03, base[1] * 1.05 + 0.045, base[2] * 1.1 + 0.07];
        const sunCol = sun > 0.2 ? [3.7 * sunK, (1.35 + 0.7 * sun) * sunK, (0.3 + 0.5 * sun) * sunK] : moonCol.map((c) => c * moonK);

        const waves = new Float32Array(16).fill(-1);
        (v.waves || []).slice(-4).forEach((w, i) => waves.set([w.x, w.y, w.r, w.block], i * 4));
        const rings = new Float32Array(16);
        fx.rings.forEach((r, i) => { const k = r.t / r.life; rings.set([r.x, r.y, r.max * (1 - (1 - k) * (1 - k)), 1 - k], i * 4); });

        const common = { uTiles0: world.tiles, uBlock: world.blockSize, uOrg: org, uRes: res, uTime: time % 1000, uPower: power, uWave: waves, uKey: key.map((c) => c * c), uAmb: amb, uNoise: noise, uOccOrg: occOrg, uOccSize: occSize, uOcc: occTarget.t };

        // -- gather
        for (const b of batches.values()) b.length = 0;
        sprites.clear(); lights.clear(); occ.clear(); decals.clear(); goals.clear(); parts.clear();
        const focus = v.focus;
        const fsx = focus ? focus.x : 0, fsy = focus ? focus.y - 6 : 0;
        const blob = (x, y, w, h, k, a = 0) => {
            const o = decals.push(), d = decals.data;
            d[o] = x; d[o + 1] = y; d[o + 2] = w / 2; d[o + 3] = h / 2; d[o + 4] = a; d[o + 5] = k; d[o + 6] = 0; d[o + 7] = 0;
        };
        const box = (x, y, l, w, a, h) => { const o = occ.push(), d = occ.data; d[o] = x; d[o + 1] = y; d[o + 2] = l; d[o + 3] = w; d[o + 4] = a; d[o + 5] = h; };

        fx.writeSkids(decals, B.x0, B.y0, B.x1, B.y1);
        const own = [];
        const lit = (s) => strike(v, s.block, s.x, s.y, 0) > 0.5;
        // Tall things to the south lean into view, so look further down than up
        scene.things.each(B.x0 - 130, B.y0 - 40, B.x1 + 130, B.y1 + 280, (s) => {
            let hit = s.hit;
            if (s.ref?.broken) {
                hit = atlas.find('props', `${s.kind}_broken`);
                if (!hit) return;
            } else if (s.kind === 'breaker' && lit(s)) hit = atlas.find('props', 'breaker_on') || hit;
            else if (s.frames > 1) hit = atlas.find('props', `${s.kind}_${Math.floor(time * 7 + s.seed * 9) % s.frames}`);
            if (!hit) return;
            if (s.box && !s.ref?.broken) box(s.x, s.y - 1, s.box.r, s.box.r, 0, s.box.h);
            const [, , w, h, ax, ay] = hit.r;
            const left = s.x - ax, top = s.y - ay;
            if (left > B.x1 || left + w < B.x0 || top > B.y1 || top + h < B.y0) { return; }
            if (s.shadow && !s.ref?.broken) blob(s.x + 1, s.y, s.shadow, s.shadow * 0.55, 0.42);
            // Cut away what hides the focus: only things in front of it and over it
            let cut = cuts.get(s.cutKey) || 0;
            const hides = focus && !inside && s.y > focus.y + 2 && h > 26 && fsx > left - 6 && fsx < left + w + 6 && fsy > top - 4 && fsy < top + h - 4;
            if (hides || cut) {
                cut = clamp(cut + (hides ? dt * 7 : -dt * 5), 0, 1);
                if (cut > 0) cuts.set(s.cutKey, cut); else cuts.delete(s.cutKey);
            }
            if (s.own && !s.ref?.broken) own.push(s);
            batch(hit.page).push({ hit, x: s.x, y: s.y, z: 0, sort: s.sort, block: s.block, seed: s.seed, sway: s.sway ? s.sway * (0.5 + Math.min(1.5, Math.hypot(wind[0], wind[1]))) : 0, cut, order: s.seed * 0.4 });
        });

        for (const g of scene.gates) {
            if (g.x < B.x0 - 90 || g.x > B.x1 + 90 || g.y < B.y0 - 90 || g.y > B.y1 + 120) continue;
            if (v.gates && v.gates[g.i]) continue;
            g.posts.forEach((p, k) => {
                if (!g.hit) return;
                const blink = g.voss ? 1 : (Math.floor(time * 2.6 + k * 0.5 + g.seed * 2) % 2 ? 1.25 : 0.12);
                batch(g.hit.page).push({ hit: g.hit, x: p.x, y: p.y, sort: p.y, block: -1, glow: blink, mains: 0 });
                blob(p.x, g.vertical ? p.y - 14 : p.y, g.vertical ? 10 : 36, g.vertical ? 34 : 9, 0.4);
                if (k % 2 === 0 || g.posts.length < 3) addLight(p.x, p.y + 3, 18, g.voss ? [0.7, 0.92, 1] : [1, 0.55, 0.12], 62, (g.voss ? 0.6 : 0.75) * blink, { shadow: false }, B);
            });
        }

        let outlined = null;

        for (const s of v.sprites || []) {
            const hit = atlas.find(s.atlas, s.frame);
            if (!hit) continue;
            const z = s.z || 0;
            const vb = s.atlas.startsWith('vehicles') ? vehicleBox(s.frame, !!s.flip) : null;
            if (vb && z < 12) box(s.x, s.y, vb.l, vb.w, vb.a, vb.h + z);
            else if (s.box) box(s.x, s.y + (s.box.y ?? 0), s.box.l, s.box.w, 0, s.box.h);
            else if (s.atlas === 'people') box(s.x, s.y, 3, 3, 0, 14);
            const [, , w, h, ax, ay] = hit.r;
            if (s.x - ax - 2 > B.x1 || s.x + w < B.x0 || s.y - z - ay > B.y1 || s.y - z - ay + h < B.y0 - z) continue;
            if (s.shadow) {
                const up = 1 / (1 + z / 40);
                if (vb) blob(s.x, s.y + 1, (vb.l * 2 + 12) * (0.7 + 0.3 * up), (vb.w * 2 + 10) * (0.7 + 0.3 * up), 0.6 * up, vb.a);
                else blob(s.x, s.y, s.shadow.w * (0.7 + 0.3 * up), s.shadow.h * (0.7 + 0.3 * up), 0.5 * up);
            }
            const rec = { hit, x: s.x, y: s.y, z, sort: s.y + (s.sort || 0), flip: s.flip, p1: s.p1, p2: s.p2, tint: s.tint, glow: s.glow ?? 1, mains: s.mains ?? 1, seed: 0.5, order: 0.5, block: s.block };
            batch(hit.page).push(rec);
            if (focus && (vb || s.mine) && Math.abs(s.x - focus.x) < 5 && Math.abs(s.y - focus.y) < 5) outlined = rec;
        }

        // -- lights
        // The app's own first: headlights must never be the ones dropped
        for (const l of v.lights || []) {
            if (l.cone) addLight(l.x, l.y, l.z ?? 8, l.color, l.radius, l.intensity ?? 1, { dir: [Math.cos(l.a || 0), Math.sin(l.a || 0)], tan: Math.tan(Math.min(1.35, l.cone)), soft: l.soft ?? 0.45, gap: (l.pair || 0) / 2, shadow: l.shadow !== false }, B);
            else addLight(l.x, l.y, l.z ?? 8, l.color, l.radius, l.intensity ?? 1, { shadow: l.shadow === true, halo: l.halo }, B);
        }
        // Street lamps next; the soft light of shop windows only if there is room
        const spills = [];
        scene.lamps.each(B.x0 - 190, B.y0 - 190, B.x1 + 190, B.y1 + 260, (l) => {
            if (l.prop?.broken) return;
            const k = l.mains ? strike({ power, waves: v.waves }, l.block, l.x, l.y, l.seed) : 1;
            if (k <= 0.01) return;
            if (l.soft) spills.push([l, k]);
            else addLight(l.x, l.y, l.z, l.color, l.radius, l.intensity * k * 1.05, { shadow: true }, B);
        });
        for (const s of own) addLight(s.x, s.y + 6, 14, s.own, 58, 0.8 + 0.12 * Math.sin(time * 5 + s.seed * 40), { shadow: false }, B);
        for (const l of fx.lights) addLight(l.x, l.y, l.z, l.color, l.radius, l.intensity * (1 - l.t / l.life), { shadow: false }, B);
        fx.rings.forEach((r) => addLight(r.x, r.y, 14, [0.4, 0.8, 1], r.max * 1.2, 1.5 * (1 - r.t / r.life), { shadow: false }, B));
        for (const g of v.goals || []) {
            const c = GOAL_COLORS[g.kind] || GOAL_COLORS.go;
            addLight(g.x, g.y, 12, c, g.r * 2.4 + 30, 0.7 + 0.15 * Math.sin(time * 3.2), { shadow: false, halo: 8 }, B);
        }
        for (const t of v.turns || []) addLight(t.x, t.y, 10, [0.45, 0.8, 1], 62, 0.8, { shadow: false, halo: 6 }, B);
        const trail = trailMesh(v.trail);
        if (trail) {
            let next = 30;
            for (let i = 1; i < trail.pts.length && next < 900; i++) {
                const a = trail.pts[i - 1], b = trail.pts[i];
                while (b.s >= next && next < 900) {
                    const k = (next - a.s) / Math.max(1, b.s - a.s);
                    const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
                    if (x > B.x0 - 50 && x < B.x1 + 50 && y > B.y0 - 50 && y < B.y1 + 90) addLight(x, y, 9, GOAL_COLORS.go, 48, 0.24 * (0.75 + 0.35 * Math.sin((next - time * 130) * 0.024)), { shadow: false, halo: 1 }, B);
                    next += 44;
                }
            }
        }
        for (const [l, k] of spills) addLight(l.x, l.y, l.z, l.color, l.radius, l.intensity * k * 0.9, { shadow: false, halo: 1 }, B);

        // Weather that is made of light: fireflies wander, each a tiny lamp
        const flies = amount('fireflies');
        if (flies > 0) {
            const C = 74;
            for (let gy = Math.floor(B.y0 / C); gy <= B.y1 / C; gy++) for (let gx = Math.floor(B.x0 / C); gx <= B.x1 / C; gx++) {
                const h = hash(gx, gy), h2 = hash(gy + 9, gx - 4);
                if (h > flies * 0.75) continue;
                const x = (gx + h2) * C + Math.sin(time * (0.4 + h) + h2 * 30) * 22 + Math.sin(time * 1.7 + h * 40) * 5;
                const y = (gy + hash(gx + 3, gy + 7)) * C + Math.cos(time * (0.3 + h2) + h * 30) * 16;
                const z = 10 + Math.sin(time * 0.9 + h * 20) * 6;
                const k = smooth(-0.35, 0.7, Math.sin(time * (0.9 + h2) + h * 60));
                if (k < 0.03) continue;
                const o = parts.push(), d = parts.data;
                d.set([x, y, z, 2.2, 0.82, 1, 0.42, k, 6, 1, 0, 0], o);
                addLight(x, y, z, [0.62, 1, 0.3], 34, 0.42 * k, { shadow: false, halo: 9 }, B);
            }
        }
        fx.writeParticles(parts, B.x0, B.y0, B.x1, B.y1);

        for (const g of v.goals || []) {
            if (g.x < B.x0 - g.r - 10 || g.x > B.x1 + g.r + 10 || g.y < B.y0 - g.r - 10 || g.y > B.y1 + g.r + 180) continue;
            const c = GOAL_COLORS[g.kind] || GOAL_COLORS.go;
            goals.data.set([Math.floor(g.x) + 0.5, Math.floor(g.y) + 0.5, g.r, g.t > 0 && g.t < 1 ? g.t : 0, c[0], c[1], c[2], g.kind === 'smash' ? 1 : 0], goals.push());
        }
        for (const t of v.turns || []) {
            if (t.x < B.x0 - 30 || t.x > B.x1 + 30 || t.y < B.y0 - 30 || t.y > B.y1 + 30) continue;
            goals.data.set([Math.floor(t.x) + 0.5, Math.floor(t.y) + 0.5, 16, 0, 0.55, 0.9, 1, 2 + t.d], goals.push());
        }

        // Sprites of one atlas page sit together in the buffer
        const runs = [];
        for (const [page, list] of batches) {
            if (!list.length) continue;
            runs.push([page, sprites.n, list.length]);
            for (const r of list) writeSprite(r);
        }
        let outlineRun = null;
        if (outlined) { outlineRun = [outlined.hit.page, sprites.n, 1]; writeSprite({ ...outlined, cut: 0 }); }
        for (const l of [sprites, lights, occ, decals, goals, parts]) l.upload();
        stats.sprites = sprites.n; stats.lights = lights.n; stats.particles = parts.n;

        // -- draw
        beginTimer();
        const quad = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); stats.draws++; };
        const inst = (l, ...a) => { l.draw(...a); stats.draws++; };
        gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);

        gl.bindFramebuffer(gl.FRAMEBUFFER, occTarget.f);
        gl.viewport(0, 0, occTarget.w, occTarget.h);
        use(gl, P.occTiles, { ...common, uHeights: worldTex.heights });
        quad();
        if (occ.n) {
            gl.enable(gl.BLEND); gl.blendEquation(gl.MAX);
            use(gl, P.occBox, common);
            inst(occ);
            gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, T.gbuf);
        gl.viewport(0, 0, iw, ih);
        gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
        const pg = worldTex.page;
        use(gl, P.ground, { ...common, uIdx: worldTex.idx, uKind: worldTex.kind, uTiles: worldTex.tiles, uGC: pg.c, uGN: pg.n, uGE: pg.e, uWet: Math.max(amount('wet'), amount('rain') * 0.5), uRain: amount('rain'), uSnow: amount('snow') });
        quad();
        if (decals.n) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, T.gColor);
            gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
            // Gloss lives in alpha: leave it alone
            gl.colorMask(true, true, true, false);
            use(gl, P.decal, common);
            inst(decals);
            gl.colorMask(true, true, true, true);
            gl.disable(gl.BLEND);
        }
        if (trail || goals.n) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, T.gGlow);
            gl.enable(gl.BLEND); gl.blendEquation(gl.MAX);
            if (trail) {
                gl.bindVertexArray(trailVao);
                gl.bindBuffer(gl.ARRAY_BUFFER, trailBuf);
                gl.bufferData(gl.ARRAY_BUFFER, trailData.subarray(0, trail.n * 4), gl.STREAM_DRAW);
                use(gl, P.trail, { ...common, uColor: [1, 0.74, 0.24], uLength: trail.length, uWidth: trail.width });
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, trail.n);
                stats.draws++;
            }
            if (goals.n) { use(gl, P.goal, { ...common, uColumn: 0 }); inst(goals); }
            gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, T.gbuf);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
        const cutR = 58;
        for (const [page, first, n] of runs) {
            use(gl, P.sprite, { ...common, uC: page.c, uN: page.n, uE: page.e, uCut: [fsx - org[0], fsy - org[1], cutR], uOutline: 0 });
            inst(sprites, first, n);
        }
        if (outlineRun) {
            // Where the car is still behind something, its edge shows through
            gl.depthFunc(gl.GREATER); gl.depthMask(false);
            const [page, first, n] = outlineRun;
            use(gl, P.sprite, { ...common, uC: page.c, uN: page.n, uE: page.e, uCut: [0, 0, 1], uOutline: 1 });
            inst(sprites, first, n);
            gl.depthFunc(gl.LESS); gl.depthMask(true);
        }
        gl.disable(gl.DEPTH_TEST);

        gl.bindFramebuffer(gl.FRAMEBUFFER, T.light);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        if (lights.n) {
            gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
            use(gl, P.light, { ...common, uG0: T.g0, uG1: T.g1, uSteps: L.shadowSteps, uLampShadows: inside && level !== 'low' ? 1 : L.lampShadows });
            inst(lights);
            gl.disable(gl.BLEND);
        }

        const dark = v.dark ? [v.dark.x, v.dark.y, Math.cos(v.dark.a || 0), Math.sin(v.dark.a || 0)] : [0, 0, 1, 0];
        const darkMore = v.dark ? [v.dark.edge ?? 40, DARK_KINDS[v.dark.kind] ?? 1] : [1, 0];
        const fog = amount('fog'), dust = amount('dust'), flash = amount('lightning');
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.sceneF);
        use(gl, P.scene, {
            ...common, uG0: T.g0, uG1: T.g1, uG2: T.g2, uL0: T.l0, uL1: T.l1, uSunDir: sunDir, uSunCol: sunCol, uSunSteps: inside ? 0 : L.sunSteps,
            uAurora: amount('aurora'), uFlash: flash * 0.9, uAir: 0.13 + fog * 0.42 + amount('rain') * 0.16 + dust * 0.2 + amount('snow') * 0.1, uBands: 6, uDark: dark, uDarkMore: darkMore,
        });
        quad();

        gl.enable(gl.BLEND);
        if (goals.n && !v.flat) {
            gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE);
            use(gl, P.goal, { ...common, uColumn: 1 });
            inst(goals);
        }
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        if (parts.n) {
            gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
            use(gl, P.fx, { ...common, uL0: T.l0, uL1: T.l1 });
            inst(parts);
        }
        gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
        const area = iw * ih / (640 * 360) * L.weather;
        const fall = (kind, n) => {
            if (n < 1) return;
            use(gl, P.weather, { ...common, uL0: T.l0, uL1: T.l1, uG1: T.g1, uFlash: flash, uKindW: [kind, n, wind[0], wind[1]] });
            gl.bindVertexArray(empty);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(n));
            stats.draws++;
        };
        fall(0, amount('rain') * 620 * area); fall(1, amount('rain') * 280 * area);
        fall(2, amount('snow') * 420 * area); fall(3, amount('embers') * 90 * area); fall(4, dust * 150 * area);
        gl.disable(gl.BLEND);

        // -- glow and bounce
        const down = (src2, sw, sh, tw, th, dst, scale, knee) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
            gl.viewport(0, 0, Math.ceil(iw / 2 ** dst.k), Math.ceil(ih / 2 ** dst.k));
            use(gl, P.down, { uSrc: src2, uPx: [1 / tw, 1 / th], uMax: [sw - 1, sh - 1], uScale: [scale, scale], uKnee: knee });
            quad();
        };
        const up = (src2, dst, gain, add) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
            gl.viewport(0, 0, Math.ceil(iw / 2 ** dst.k), Math.ceil(ih / 2 ** dst.k));
            if (add) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
            use(gl, P.up, { uSrc: src2.t, uPx: [1 / src2.w, 1 / src2.h], uMax: [iw / 2 ** src2.k - 0.5, ih / 2 ** src2.k - 0.5], uGain: gain });
            quad();
            gl.disable(gl.BLEND);
        };
        const at = (m) => [m.t, iw / 2 ** m.k, ih / 2 ** m.k, m.w, m.h];
        down(T.scene, iw, ih, T.w, T.h, T.b1, 2, 0.55 + sunK * 1.3);
        down(...at(T.b1), T.b2, 2, 0); down(...at(T.b2), T.b3, 2, 0);
        up(T.b3, T.b2, 0.9, true); up(T.b2, T.b1, 0.75, true);
        down(T.scene, iw, ih, T.w, T.h, T.w1, 4, 0);
        down(...at(T.w1), T.w2, 2, 0); down(...at(T.w2), T.w3, 2, 0);
        up(T.w3, T.w2, 1, false);

        gl.bindFramebuffer(gl.FRAMEBUFFER, T.outF);
        gl.viewport(0, 0, iw, ih);
        const grade = v.region?.grade || {};
        use(gl, P.final, {
            ...common, uScene: T.scene, uG0: T.g0, uG1: T.g1, uBloom: T.b1.t, uWide: T.w2.t, uTexPx: [1 / T.w, 1 / T.h], uReflect: L.reflect, uReflectStep: L.reflectStep, uFog: fog, uDust: dust,
            uFogCol: [amb[0] * 0.62 + dust * 0.075 + sunK * 0.2, amb[1] * 0.66 + dust * 0.045 + sunK * 0.11, amb[2] * 0.72 + dust * 0.02 + sunK * 0.06],
            uSunUp: sunK, uSunCol: [1, 0.6, 0.3], uLift: grade.lift || [0, 0, 0], uGain: grade.gain || [1, 1, 1], uSat: grade.sat ?? 1.04, uFlash: flash, uRing: rings, uDark: dark, uDarkMore: darkMore,
        });
        quad();

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, cw, ch);
        const fade = v.fade || { color: [0, 0, 0], amount: 0 };
        use(gl, P.upscale, { uImage: T.out, uTexPx: [1 / T.w, 1 / T.h], uOffset: [tl.x - org[0], tl.y - org[1]], uScale: artScale, uCanvas: [cw, ch], uBars: v.bars || 0, uFade: [...(fade.color || [0, 0, 0]), clamp(fade.amount || 0, 0, 1)], uWhite: clamp(v.flash || 0, 0, 1) });
        quad();
        endTimer();
        gl.bindVertexArray(null);
        measure(t0);
    }

    // ---- how fast it runs, and what to do when it doesn't

    function beginTimer() {
        if (!timerExt || timing || queries.length > 3) return;
        timing = gl.createQuery();
        gl.beginQuery(timerExt.TIME_ELAPSED_EXT, timing);
    }
    function endTimer() {
        if (timing) { gl.endQuery(timerExt.TIME_ELAPSED_EXT); queries.push(timing); timing = null; }
        while (queries.length && gl.getQueryParameter(queries[0], gl.QUERY_RESULT_AVAILABLE)) {
            const q = queries.shift();
            if (!gl.getParameter(timerExt.GPU_DISJOINT_EXT)) {
                const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
                stats.gpu += (ms - stats.gpu) * (stats.gpu ? 0.08 : 1);
            }
            gl.deleteQuery(q);
        }
    }
    function measure(t0) {
        const now = performance.now();
        stats.cpu += (now - t0 - stats.cpu) * 0.08;
        const gap = t0 - lastFrame;
        lastFrame = t0;
        if (gap < 250) stats.ms += (gap - stats.ms) * 0.06;
        stats.quality = level;
        // Two bad seconds in a row and it steps down. Where the GPU can be timed, only
        // when the picture is what costs
        if (!auto || document.hidden || ++frames < 120) return;
        slow = gap > 21 && gap < 250 && (!timerExt || stats.gpu > 9) ? slow + 1 : Math.max(0, slow - 2);
        if (slow > 90 && level !== 'low') { level = level === 'high' ? 'mid' : 'low'; slow = 0; frames = 0; }
    }

    const r = {
        gl, view, fx, stats, load, setWorld, resize, draw,
        get atlas() { return atlas; },
        get quality() { return level; },
        setQuality(q) { if (LEVELS[q]) { level = q; slow = frames = 0; } },
        regionKey,
        // How much of the world fits the height of the screen, in art pixels
        set height(v) { if (v !== want) { want = v; resize(); } },
        get height() { return want; },
        toScreen(x, y, z = 0) { return [(x - tl.x) * artScale / dpr, (y - z - tl.y) * artScale / dpr]; },
        toWorld(cssX, cssY) { return { x: cssX * dpr / artScale + tl.x, y: cssY * dpr / artScale + tl.y }; },
    };
    resize();
    return r;
}

// Four channels of soft, tiling value noise, 256 px across, with 32, 16, 8 and 4 px grain
function makeNoise(gl) {
    const N = 256, data = new Uint8Array(N * N * 4);
    let s = 1234567;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    [[32, 3], [16, 3], [8, 2], [4, 1]].forEach(([grain, octaves], ch) => {
        const sum = new Float32Array(N * N);
        let amp = 1;
        for (let o = 0; o < octaves; o++) {
            const g = Math.max(1, grain >> o), m = N / g;
            const lat = Float32Array.from({ length: m * m }, rnd);
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
                const fx0 = x / g, fy0 = y / g, ix = fx0 | 0, iy = fy0 | 0;
                let tx = fx0 - ix, ty = fy0 - iy;
                tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
                const a = lat[iy % m * m + ix % m], b = lat[iy % m * m + (ix + 1) % m], c = lat[(iy + 1) % m * m + ix % m], d = lat[(iy + 1) % m * m + (ix + 1) % m];
                sum[y * N + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
            }
            amp *= 0.5;
        }
        // Stretch to the full range so thresholds mean the same thing in every channel
        const sorted = Float32Array.from(sum).sort();
        for (let i = 0; i < N * N; i++) {
            let lo = 0, hi = sorted.length - 1;
            while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < sum[i]) lo = m + 1; else hi = m; }
            const flat = lo / sorted.length, raw = (sum[i] - sorted[0]) / (sorted[sorted.length - 1] - sorted[0]);
            data[i * 4 + ch] = Math.round(255 * (flat * 0.5 + raw * 0.5));
        }
    });
    return texture(gl, { w: N, h: N, internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, data, filter: gl.LINEAR, wrap: gl.REPEAT });
}

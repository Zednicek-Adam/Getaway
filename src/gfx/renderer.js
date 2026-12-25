// Draws a world (the city, or one room) from above, at night.
//
//   const r = createRenderer(canvas, {quality})
//   r.setWorld(world)      world: {size: [w, h], ground, roofs, solids, height: {w, h, d}, still: sprites, lamps, tints | room, ...}
//   r.draw(view)           view: {time, cam: {x, y, zoom, shake}, sprites, lights, sights, weather, sun, bars, fade, flash}
//   r.sheet                the atlas; r.frame(name, make) draws a picture the first time somebody asks for it
//   r.fx                   particles
import { compile, use, texture, framebuffer, instances } from './gl.js';
import { createAtlas } from './px.js';
import { createFx } from './fx.js';
import * as SH from './shaders.js';

const QUALITY = { high: { steps: 26, lights: 60, dots: 1 }, mid: { steps: 16, lights: 36, dots: 0.7 }, low: { steps: 0, lights: 22, dots: 0.4 } };
const HIGH = 430;           // how high the camera hangs, in art pixels: lower = houses lean more
const LEAN = 0.2;           // the eye sits this far below the middle of the picture, so you see fronts rather than only roofs
const PAD = 2;

export function createRenderer(canvas, { quality = 'high', auto = true } = {}) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL 2 is missing');
    const float = !!gl.getExtension('EXT_color_buffer_float');
    const P = {};
    for (const [k, v] of Object.entries({ ground: SH.GROUND, solid: SH.SOLID, sprites: SH.SPRITES, lights: SH.LIGHTS, merge: SH.MERGE, sights: SH.SIGHTS, dots: SH.DOTS, screen: SH.SCREEN })) P[k] = compile(gl, k, v.vs, v.fs);
    for (const k in P) P[k].finish();
    const empty = gl.createVertexArray();
    const quad = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

    // ---------------------------------------------------------------- the atlas grows as things are first seen
    const ATLAS = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const atlas = createAtlas(ATLAS);
    const sheet = texture(gl, { w: ATLAS, h: ATLAS, internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE });
    function frame(name, make) {
        const have = atlas.get(name);
        if (have) return have;
        const { pic, ...more } = make();
        const f = atlas.add(name, pic, more);
        gl.bindTexture(gl.TEXTURE_2D, sheet);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, f.x, f.y, f.w, f.h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(pic.d.buffer));
        return f;
    }

    // ---------------------------------------------------------------- the targets
    const view = { w: 640, h: 360, scale: 2 };
    let T = null, height = 480, level = QUALITY[quality] ?? QUALITY.high, name = quality;
    function resize() {
        const dpr = Math.min(3, devicePixelRatio || 1), W = Math.max(1, Math.round(canvas.clientWidth * dpr)), H = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
        // Whole pixels only. Upright phones go by their width
        view.scale = Math.max(1, Math.round(Math.min(H / height, W / (height * 0.8))));
        view.w = Math.ceil(W / view.scale); view.h = Math.ceil(H / view.scale);
        const w = view.w + PAD * 2, h = view.h + PAD * 2;
        if (T && T.w === w && T.h === h) return;
        if (T) for (const k of T.all) gl.deleteTexture(k);
        const rgba = () => texture(gl, { w, h, internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE });
        const color = rgba(), info = rgba(), out = rgba(), light = float ? texture(gl, { w, h, internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT }) : rgba();
        const depth = texture(gl, { w, h, internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT });
        T = { w, h, color, info, out, light, depth, all: [color, info, out, light, depth], gbuf: framebuffer(gl, [color, info], depth), lbuf: framebuffer(gl, [light]), obuf: framebuffer(gl, [out], depth) };
    }

    // ---------------------------------------------------------------- the world
    let W = null;
    const worlds = new WeakMap();
    function setWorld(world) {
        let w = worlds.get(world);
        if (!w) { w = upload(world); worlds.set(world, w); }
        W = w;
    }
    const pack = (hex) => { const n = typeof hex === 'string' ? parseInt(hex.slice(1), 16) : hex; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    function upload(world) {
        const [w, h] = world.size, sheetTex = (s) => texture(gl, { w: s.w, h: s.h, internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, data: s.bytes() });
        const out = { world, size: world.size, ground: sheetTex(world.ground), roofs: sheetTex(world.roofs), height: texture(gl, { w: world.height.w, h: world.height.h, internal: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE, data: world.height.d }) };
        // Boxes: a lid and four sides. Every side goes clockwise seen from outside
        const v = [];
        for (const b of world.solids) {
            const c = pack(b.c), x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h, z0 = b.z0 ?? 0, z1 = b.z;
            const sign = b.neon ? pack(b.neon) : b.shop ?? [0, 0, 0], kind = b.neon ? 1 : b.shop ? 2 : 0;
            const corner = (x, y, z, u, face) => v.push(x, y, z, u, b.wall ?? 0, b.seed ?? 1, z1, b.lit ?? 0, ...c, face, ...sign, kind);
            const side = (ax, ay, bx, by, len, face) => { corner(ax, ay, z0, 0, face); corner(bx, by, z0, len, face); corner(ax, ay, z1, 0, face); corner(ax, ay, z1, 0, face); corner(bx, by, z0, len, face); corner(bx, by, z1, len, face); };
            if (!b.lidOnly) { side(x0, y0, x1, y0, b.w, 1); side(x1, y0, x1, y1, b.h, 2); side(x0, y1, x1, y1, b.w, 3); side(x0, y0, x0, y1, b.h, 4); }
            for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x0, y1], [x1, y0], [x1, y1]]) corner(x, y, z1, 0, 0);
        }
        out.vao = gl.createVertexArray(); out.count = v.length / 16;
        gl.bindVertexArray(out.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); }
        gl.bindVertexArray(null);
        // Things that never move, in squares, so that a frame only looks at what is near
        out.still = grid(world.still ?? [], w, h);
        out.baked = bake(world, out);
        return out;
    }
    function grid(list, w, h) {
        const G = 160, nx = Math.ceil(w / G) + 1, cells = new Map();
        const key = (x, y) => Math.floor(y / G) * nx + Math.floor(x / G);
        for (const o of list) { const k = key(Math.max(0, o.x), Math.max(0, o.y)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o); }
        void h;
        return (x0, y0, x1, y1, fn) => { for (let j = Math.max(0, Math.floor(y0 / G)); j <= y1 / G; j++) for (let i = Math.max(0, Math.floor(x0 / G)); i <= Math.min(nx - 1, x1 / G); i++) { const c = cells.get(j * nx + i); if (c) for (const o of c) fn(o); } };
    }
    // Street lamps and shop windows never change, so their light is added up once
    function bake(world, up) {
        const w = Math.ceil(world.size[0] / 2), h = Math.ceil(world.size[1] / 2);
        const t = texture(gl, { w, h, internal: float ? gl.RGBA16F : gl.RGBA8, format: gl.RGBA, type: float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, filter: gl.LINEAR });
        const f = framebuffer(gl, [t]);
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        lights.clear();
        for (const l of world.lamps ?? []) light(l);
        lights.upload();
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
        use(gl, P.lights, { uOrg: [0, 0], uRes: world.size, uEye: [0, 0], uHigh: 1e6, uTime: 0, uInfo: up.height, uHeight: up.height, uSize: world.size, uBake: 2 });
        gl.uniform1i(P.lights.loc.uSteps, 26);
        lights.draw();
        gl.disable(gl.BLEND);
        gl.deleteFramebuffer(f);
        return t;
    }

    // ---------------------------------------------------------------- lists that are filled every frame
    const sprites = instances(gl, [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4]]);
    const lights = instances(gl, [[0, 4], [1, 4], [2, 4]]);
    const sights = instances(gl, [[0, 4], [1, 4], [2, 4]]);
    const dots = instances(gl, [[0, 4], [1, 4]]);
    const fx = createFx();
    const NONE = [0, 0, 0, 0];
    function sprite(o) {
        const f = o.f ?? atlas.get(o.frame);
        if (!f) return;
        const i = sprites.push(), d = sprites.data, p = o.p1 ?? NONE, q = o.p2 ?? NONE, t = o.tint ?? NONE;
        d[i] = o.x; d[i + 1] = o.y; d[i + 2] = o.z ?? 0; d[i + 3] = o.sort ?? 0.5;
        d[i + 4] = f.x; d[i + 5] = f.y; d[i + 6] = f.w; d[i + 7] = f.h;
        d[i + 8] = f.ox; d[i + 9] = f.oy; d[i + 10] = o.glow ?? 1; d[i + 11] = o.kind ?? 0;
        d[i + 12] = p[0]; d[i + 13] = p[1]; d[i + 14] = p[2]; d[i + 15] = o.alpha ?? 1;
        d[i + 16] = q[0]; d[i + 17] = q[1]; d[i + 18] = q[2]; d[i + 19] = 1;
        d[i + 20] = t[0]; d[i + 21] = t[1]; d[i + 22] = t[2]; d[i + 23] = t[3];
    }
    const SCALE = float ? 1 : 2;
    function light(l, to = lights) {
        const i = to.push(), d = to.data;
        d[i] = l.x; d[i + 1] = l.y; d[i + 2] = l.z ?? 10; d[i + 3] = l.r;
        d[i + 4] = l.c[0]; d[i + 5] = l.c[1]; d[i + 6] = l.c[2]; d[i + 7] = (l.k ?? 1) / (to === sights ? 1 : SCALE);
        d[i + 8] = l.a ?? 0; d[i + 9] = l.cone ?? 0; d[i + 10] = l.shadow === false ? 0 : 1; d[i + 11] = l.soft ?? 0.55;
    }

    // ---------------------------------------------------------------- one frame
    const org = [0, 0], eye = [0, 0], sub = [0, 0], seen = { x: 0, y: 0, zoom: 1, lean: LEAN, high: HIGH };
    let slow = 0, lastAt = 0;
    function draw(v) {
        if (!W || gl.isContextLost()) return;
        const { cam } = v, zoom = cam.zoom ?? 1;
        if (W.world.changed) { // a door has opened or shut
            W.world.changed = false;
            gl.bindTexture(gl.TEXTURE_2D, W.height); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W.world.height.w, W.world.height.h, gl.RED, gl.UNSIGNED_BYTE, W.world.height.d);
        }
        Object.assign(seen, { x: cam.x, y: cam.y, zoom, lean: v.lean ?? LEAN, high: v.high ?? HIGH });
        // Closer means fewer pixels, each one bigger: only used for films, where it may glide
        const w = T.w, h = T.h;
        const sx = cam.shake ? Math.sin(v.time * 61) * cam.shake * 0.5 : 0, sy = cam.shake ? Math.sin(v.time * 53 + 1) * cam.shake * 0.5 : 0;
        const left = cam.x + sx - view.w / 2 - PAD, top = cam.y + sy - view.h / 2 - PAD;
        org[0] = Math.floor(left); org[1] = Math.floor(top); sub[0] = left - org[0]; sub[1] = top - org[1];
        eye[0] = cam.x; eye[1] = cam.y + view.h * (v.lean ?? LEAN);
        const base = { uOrg: org, uRes: [w, h], uEye: eye, uHigh: v.high ?? HIGH, uTime: v.time };
        const night = v.room ? 1 : 1 - Math.min(1, (v.sun ?? 0) * 1.3);

        gl.viewport(0, 0, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.gbuf);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
        gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
        use(gl, P.ground, { ...base, uGround: W.ground });
        quad();
        use(gl, P.solid, { ...base, uRoofs: W.roofs, uNight: night });
        gl.bindVertexArray(W.vao); gl.drawArrays(gl.TRIANGLES, 0, W.count);

        sprites.clear();
        W.still(org[0] - 40, org[1] - 40, org[0] + w + 40, org[1] + h + 90, sprite);
        for (const s of v.sprites) sprite(s);
        sprites.upload();
        use(gl, P.sprites, { ...base, uSheet: sheet });
        sprites.draw();

        gl.bindFramebuffer(gl.FRAMEBUFFER, T.lbuf);
        gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        lights.clear();
        let n = 0;
        for (const l of v.lights) if (n < level.lights && l.x + l.r > org[0] && l.x - l.r < org[0] + w && l.y + l.r > org[1] && l.y - l.r < org[1] + h) { light(l); n++; }
        lights.upload();
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        use(gl, P.lights, { ...base, uInfo: T.info, uHeight: W.height, uSize: W.size, uBake: 0 });
        gl.uniform1i(P.lights.loc.uSteps, level.steps);
        lights.draw();
        gl.disable(gl.BLEND);

        gl.bindFramebuffer(gl.FRAMEBUFFER, T.obuf);
        const q = v.weather ?? {};
        use(gl, P.merge, { ...base, uInfo: T.info, uHeight: W.height, uSize: W.size, uColor: T.color, uLight: T.light, uBaked: W.baked, uScale: SCALE, uAmbient: v.room ? 1 : 0, uRoom: v.room ?? [1, 1, 1], uSun: v.sun ?? 0, uWeather: [q.rain ?? 0, q.snow ?? 0, q.fog ?? 0, q.lightning ?? 0], uWind: q.wind ?? [0, 0], uFocus: [0, 0, v.vignette ?? 0.7], uRoofLight: v.room ? 0 : 0.12, uLamps: v.lamps ?? 1 });
        gl.uniform3fv(P.merge.loc.uNightTint, v.tints ?? W.world.tints ?? TINTS);
        quad();

        if (v.sights?.length) {
            sights.clear();
            for (const l of v.sights) light(l, sights);
            sights.upload();
            gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            use(gl, P.sights, { ...base, uInfo: T.info, uHeight: W.height, uSize: W.size });
            sights.draw();
            gl.disable(gl.BLEND);
        }
        dots.clear();
        fx.each((p, r, g, b, a, size) => { const i = dots.push(), d = dots.data; d[i] = p.x; d[i + 1] = p.y; d[i + 2] = p.z; d[i + 3] = size; d[i + 4] = r; d[i + 5] = g; d[i + 6] = b; d[i + 7] = a; });
        if (dots.n) {
            dots.upload();
            gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
            use(gl, P.dots, base);
            dots.draw();
            gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        const cw = canvas.width / view.scale / zoom, ch = canvas.height / view.scale / zoom;
        use(gl, P.screen, { uPicture: T.out, uCrop: [PAD + sub[0] + (view.w - cw) / 2, PAD + sub[1] + (view.h - ch) / 2, cw, ch], uFade: v.fade ? [...v.fade.color, v.fade.amount] : [0, 0, 0, 0], uBars: (v.bars ?? 0) * 0.115, uFlash: v.flash ?? 0 });
        quad();

        // Too slow for this machine: pay for less
        const now = performance.now(), took = now - lastAt;
        lastAt = now;
        if (auto && took < 250) { slow = slow * 0.985 + took * 0.015; if (slow > 27 && name !== 'low') { setQuality(name === 'high' ? 'mid' : 'low', true); slow = 12; } }
    }
    function setQuality(q, keep) { name = q; level = QUALITY[q] ?? QUALITY.high; auto = keep ?? false; fx.share = level.dots; }
    setQuality(quality, auto);
    resize();
    return {
        gl, view, fx, atlas, frame, setWorld, draw, setQuality,
        get quality() { return name; },
        get height() { return height; }, set height(v) { height = v; },
        resize,
        // Where a point of the world is on the page, in CSS pixels
        toScreen(x, y, z = 0) {
            const ey = seen.y + view.h * seen.lean, w = (seen.high - z) / seen.high, k = view.scale / Math.min(3, devicePixelRatio || 1) * seen.zoom;
            return [(x - seen.x) / w * k + canvas.clientWidth / 2, (ey + (y - ey) / w - seen.y) * k + canvas.clientHeight / 2];
        },
    };
}
// The night over each district: north to south, west to east
export const TINTS = new Float32Array([
    0.36, 0.43, 0.56, 0.40, 0.35, 0.41, 0.40, 0.33, 0.48,
    0.29, 0.40, 0.48, 0.33, 0.37, 0.49, 0.35, 0.37, 0.50,
    0.35, 0.37, 0.50, 0.30, 0.40, 0.44, 0.43, 0.37, 0.42,
]);

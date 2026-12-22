import * as THREE from 'three';

// Everything solid in the game is made of a few coloured primitives merged
// into one mesh. Each vertex carries its colour plus `aux`:
//   x  glow: how far the colour ignores the light (1 = neon)
//   y  windows: 0 none, otherwise the facade pattern the shader draws
//   z  a seed, so two towers don't light the same windows
const tmp = new THREE.Color();

export class Builder {
    constructor() {
        this.pos = [];
        this.norm = [];
        this.col = [];
        this.aux = [];
        this.idx = [];
        this.tf = null; // { x, y, z, rot, scale } applied to everything added
    }

    at(x, y, z, rot = 0, scale = 1) {
        this.tf = { x, y, z, c: Math.cos(rot), s: Math.sin(rot), k: scale };
        return this;
    }

    home() { this.tf = null; return this; }

    vert(x, y, z, nx, ny, nz, r, g, b, glow, win, seed) {
        const t = this.tf;
        if (t) {
            [x, z] = [x * t.c - z * t.s, x * t.s + z * t.c];
            [nx, nz] = [nx * t.c - nz * t.s, nx * t.s + nz * t.c];
            x = x * t.k + t.x;
            y = y * t.k + t.y;
            z = z * t.k + t.z;
        }
        this.pos.push(x, y, z);
        this.norm.push(nx, ny, nz);
        this.col.push(r, g, b);
        this.aux.push(glow, win, seed);
    }

    quad(a, b, c, d, color, o = {}) {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        // A triangle comes in with its last corner doubled onto the first
        const e = d[0] === a[0] && d[1] === a[1] && d[2] === a[2] ? c : d;
        const vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        tmp.set(color);
        const i = this.pos.length / 3;
        for (const p of [a, b, c, d]) this.vert(p[0], p[1], p[2], nx, ny, nz, tmp.r, tmp.g, tmp.b, o.glow ?? 0, o.win ?? 0, o.seed ?? 0);
        this.idx.push(i, i + 1, i + 2);
        if (e === d) this.idx.push(i, i + 2, i + 3);
    }

    // Box standing on y, centred on (x, z). `taper` shrinks the top (0..1),
    // `top` recolours it, `shift` slides the top along x.
    box(x, y, z, w, h, d, color, o = {}) {
        const { taper = 0, taperZ = taper, top = color, shift = 0, rot = 0 } = o;
        const hw = w / 2, hd = d / 2, tw = hw * (1 - taper), td = hd * (1 - taperZ);
        const c = Math.cos(rot), s = Math.sin(rot);
        const p = (px, py, pz) => [x + px * c - pz * s, y + py, z + px * s + pz * c];
        const b = [p(-hw, 0, -hd), p(hw, 0, -hd), p(hw, 0, hd), p(-hw, 0, hd)];
        const t = [p(shift - tw, h, -td), p(shift + tw, h, -td), p(shift + tw, h, td), p(shift - tw, h, td)];
        this.quad(b[3], b[2], t[2], t[3], color, o); // south
        this.quad(b[1], b[0], t[0], t[1], color, o); // north
        this.quad(b[2], b[1], t[1], t[2], color, o); // east
        this.quad(b[0], b[3], t[3], t[0], color, o); // west
        this.quad(t[3], t[2], t[1], t[0], top, { ...o, win: 0 });
        return this;
    }

    // Ridge roof along x (or z)
    gable(x, y, z, w, h, d, color, o = {}) {
        const hw = w / 2, hd = d / 2;
        if (o.alongZ) {
            const r0 = [x, y + h, z - hd], r1 = [x, y + h, z + hd];
            this.quad([x - hw, y, z - hd], [x - hw, y, z + hd], r1, r0, color, o);
            this.quad([x + hw, y, z + hd], [x + hw, y, z - hd], r0, r1, color, o);
            this.quad([x - hw, y, z + hd], [x + hw, y, z + hd], r1, r1, o.end ?? color, o);
            this.quad([x + hw, y, z - hd], [x - hw, y, z - hd], r0, r0, o.end ?? color, o);
        } else {
            const r0 = [x - hw, y + h, z], r1 = [x + hw, y + h, z];
            this.quad([x - hw, y, z + hd], [x + hw, y, z + hd], r1, r0, color, o);
            this.quad([x + hw, y, z - hd], [x - hw, y, z - hd], r0, r1, color, o);
            this.quad([x + hw, y, z + hd], [x + hw, y, z - hd], r1, r1, o.end ?? color, o);
            this.quad([x - hw, y, z - hd], [x - hw, y, z + hd], r0, r0, o.end ?? color, o);
        }
        return this;
    }

    // Upright prism or cone with n sides
    cyl(x, y, z, r0, r1, h, color, { n = 7, top = color, ...o } = {}) {
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
            const A = [x + Math.cos(a) * r0, y, z + Math.sin(a) * r0], B = [x + Math.cos(b) * r0, y, z + Math.sin(b) * r0];
            const C = [x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1], D = [x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1];
            this.quad(B, A, D, C, color, o);
            if (r1 > 0.001) this.quad([x, y + h, z], C, D, [x, y + h, z], top, o);
        }
        return this;
    }

    // Straight to a point, one triangle a side. Trees are made of these, and
    // there are thousands of trees.
    cone(x, y, z, r, h, color, { n = 6, ...o } = {}) {
        const tip = [x, y + h, z];
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
            const A = [x + Math.cos(a) * r, y, z + Math.sin(a) * r], B = [x + Math.cos(b) * r, y, z + Math.sin(b) * r];
            this.quad(B, A, tip, B, color, o);
        }
        return this;
    }

    // Lying cylinder along x (wheels, tanks)
    drum(x, y, z, r, len, color, { n = 8, cap = color, alongZ = false, ...o } = {}) {
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
            const pt = (ang, side) => (alongZ
                ? [x + Math.cos(ang) * r, y + Math.sin(ang) * r, z + (side * len) / 2]
                : [x + (side * len) / 2, y + Math.sin(ang) * r, z + Math.cos(ang) * r]);
            const mid = (side) => (alongZ ? [x, y, z + (side * len) / 2] : [x + (side * len) / 2, y, z]);
            if (alongZ) this.quad(pt(b, 1), pt(a, 1), pt(a, -1), pt(b, -1), color, o);
            else this.quad(pt(a, 1), pt(b, 1), pt(b, -1), pt(a, -1), color, o);
            if (alongZ) {
                this.quad(mid(1), pt(a, 1), pt(b, 1), mid(1), cap, o);
                this.quad(mid(-1), pt(b, -1), pt(a, -1), mid(-1), cap, o);
            } else {
                this.quad(mid(1), pt(b, 1), pt(a, 1), mid(1), cap, o);
                this.quad(mid(-1), pt(a, -1), pt(b, -1), mid(-1), cap, o);
            }
        }
        return this;
    }

    get empty() { return this.idx.length === 0; }

    geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
        g.setAttribute('aux', new THREE.Float32BufferAttribute(this.aux, 3));
        g.setIndex(this.idx);
        g.computeBoundingSphere();
        return g;
    }
}

// Shared by every material below: which way is night, where the cut-out
// circles are, and the clock
export const shared = {
    uNight: { value: 0 },
    uTime: { value: 0 },
    uCut: { value: [new THREE.Vector4(-9, -9, 0, 0), new THREE.Vector4(-9, -9, 0, 0)] }, // ndc x, y, depth, radius
    uAspect: { value: 1 },
};

// Lambert plus the aux channel: glow, shader-drawn windows, and a dithered
// hole wherever a building would stand between the camera and a driver.
export function solidMaterial({ cutout = false, windows = false, flat = false, lift = 0 } = {}) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: flat });
    m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, shared);
        s.vertexShader = s.vertexShader
            .replace('#include <common>', `#include <common>
                attribute vec3 aux; varying vec3 vAux; varying vec3 vWorld; varying vec3 vN; varying vec4 vClip;`)
            .replace('#include <project_vertex>', `#include <project_vertex>
                vAux = aux;
                vec4 wp4 = vec4(transformed, 1.0);
                #ifdef USE_INSTANCING
                    wp4 = instanceMatrix * wp4;
                #endif
                vWorld = (modelMatrix * wp4).xyz; vN = normal; vClip = gl_Position;`);
        s.fragmentShader = s.fragmentShader
            .replace('#include <common>', `#include <common>
                varying vec3 vAux; varying vec3 vWorld; varying vec3 vN; varying vec4 vClip;
                uniform float uNight; uniform float uTime; uniform vec4 uCut[2]; uniform float uAspect;
                float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
            .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
                ${cutout ? `
                if (vWorld.y > 0.3) {
                    vec3 ndc = vClip.xyz / vClip.w;
                    for (int i = 0; i < 2; i++) {
                        float d = length((ndc.xy - uCut[i].xy) * vec2(uAspect, 1.0));
                        if (vClip.w < uCut[i].z - 0.5 && d < uCut[i].w) {
                            float k = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0);
                            if (k < 0.5 || d < uCut[i].w * 0.72) discard;
                        }
                    }
                }` : ''}`)
            .replace('#include <color_fragment>', `#include <color_fragment>
                float glow = vAux.x;
                vec3 lit = vec3(0.0);
                ${windows ? `
                if (vAux.y > 0.5 && abs(vN.y) < 0.4) {
                    float style = vAux.y;
                    float along = abs(vN.x) > abs(vN.z) ? vWorld.z : vWorld.x;
                    vec2 size = style < 1.5 ? vec2(0.17, 0.2) : style < 2.5 ? vec2(0.5, 0.16) : style < 3.5 ? vec2(0.12, 0.34) : vec2(0.3, 0.3);
                    vec2 q = vec2(along, vWorld.y - 0.16) / size;
                    vec2 cell = floor(q), f = fract(q);
                    float r = h21(cell + vAux.z * 17.0 + (abs(vN.x) > abs(vN.z) ? 7.0 : 0.0));
                    bool pane = f.x > 0.24 && f.x < 0.8 && f.y > 0.24 && f.y < 0.8 && vWorld.y > 0.18;
                    if (style > 1.5 && style < 2.5) pane = f.y > 0.35 && f.y < 0.85 && f.x > 0.06 && f.x < 0.94 && vWorld.y > 0.18;
                    if (pane) {
                        // Whole floors are lit or dark together, so towers read as shapes
                        float floorLit = step(0.45, h21(vec2(cell.y * 3.1, vAux.z * 5.0)));
                        float on = step(1.0 - mix(0.05, 0.2 + 0.42 * floorLit, uNight), r);
                        // The odd window flickers off or on
                        on *= 1.0 - step(0.985, r) * step(0.5, fract(uTime * 0.7 + r * 90.0));
                        vec3 warm = mix(vec3(1.0, 0.72, 0.34), vec3(0.55, 0.85, 1.0), step(0.72, fract(r * 7.3)));
                        vec3 glass = mix(vec3(0.32, 0.45, 0.55), vec3(0.07, 0.08, 0.16), uNight) * (0.8 + 0.4 * f.y);
                        diffuseColor.rgb = mix(glass, warm * 0.25, on);
                        lit = warm * on * (0.55 + 0.12 * uNight);
                    }
                }` : ''}`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                totalEmissiveRadiance += lit + diffuseColor.rgb * (glow * 1.15 + ${(lift ?? 0).toFixed(2)});`)
            .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>`);
    };
    m.customProgramCacheKey = () => `solid-${cutout}-${windows}-${flat}-${lift}`;
    return m;
}

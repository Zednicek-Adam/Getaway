import * as THREE from 'three';
import { TILE } from '../core/mapgen';
import { DIRS, DX, DY } from '../core/dirs';
import { makeRng } from '../core/rng';
import { shared } from './builder';

// The ground is one painted canvas the size of the map: asphalt, kerbs, lane
// paint, track. A second canvas holds only light (street lamps, neon spill,
// painted pads) and is added on top, so night streets glow without a real
// light for every lamp.
const PX = 24;           // canvas pixels per tile
const PAD = 14;          // tiles of country painted round the edge
export const KERB = 0.07; // how far lots stand above the road

export function buildGround(map, look, lamps) {
    const N = map.size;
    const full = (N + PAD * 2) * PX;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = full;
    const c = canvas.getContext('2d');
    const light = document.createElement('canvas');
    light.width = light.height = full;
    const l = light.getContext('2d');
    l.fillStyle = '#000';
    l.fillRect(0, 0, full, full);
    const rng = makeRng(map.seed ^ 0xabcdef);
    c.save();
    l.save();
    c.translate(PAD * PX, PAD * PX);
    l.translate(PAD * PX, PAD * PX);

    paintLand(c, map, look, rng);
    for (const { x, y } of map.roadCells()) paintRoad(c, map, look, x, y, rng);
    paintRail(c, map);
    for (const { x, y } of map.roadCells()) if (map.get(x, y) === TILE.CROSSING) paintCrossing(c, map, x, y);
    paintIce(c, map, rng);
    paintPads(c, l, map);

    l.globalCompositeOperation = 'lighter';
    for (const s of lamps) spill(l, s.x * PX, s.y * PX, s.r * PX, s.color, s.power ?? 0.5);
    c.restore();
    l.restore();

    const tex = (cv) => {
        const t = new THREE.CanvasTexture(cv);
        t.magFilter = THREE.NearestFilter;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
    };
    const mat = new THREE.MeshLambertMaterial({ map: tex(canvas), emissiveMap: tex(light), emissive: 0xffffff, emissiveIntensity: 0.25 + 0.75 * look.night });
    // Kerb and pier walls: the same light, plain colour
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(groundGeometry(map), mat);
    mesh.receiveShadow = true;
    group.add(mesh);
    if (look.water) group.add(waterMesh(map, look));
    group.userData.dispose = () => { mat.map.dispose(); mat.emissiveMap.dispose(); mat.dispose(); };
    return group;
}

function height(map, x, y) {
    const t = map.get(x, y);
    if (t === TILE.WATER) return -0.42;
    if (t === TILE.LAND || t === TILE.BUILDING || t === -1) return KERB;
    return 0;
}

// Flat tile tops at their own height, with a wall wherever two heights meet
function groundGeometry(map) {
    const N = map.size;
    const pos = [], norm = [], uv = [], idx = [];
    const full = N + PAD * 2;
    const U = (x) => (x + PAD) / full, V = (z) => 1 - (z + PAD) / full;
    const quad = (pts, n, uvs) => {
        const i = pos.length / 3;
        pts.forEach((p, k) => { pos.push(...p); norm.push(...n); uv.push(...uvs[k]); });
        idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    const flat = (x0, z0, x1, z1, y) => quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0],
        [[U(x0), V(z1)], [U(x1), V(z1)], [U(x1), V(z0)], [U(x0), V(z0)]]);
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            const h = height(map, x, y);
            // A drawbridge's deck is a moving part (see view.js)
            if (map.get(x, y) !== TILE.WATER && !map.bridges.some((b) => b.cells.some((c) => c.x === x && c.y === y))) flat(x, y, x + 1, y + 1, h);
            // South, east and west walls down to lower neighbours
            for (const [dx, dy, a, b, n] of [
                [0, 1, [x, y + 1], [x + 1, y + 1], [0, 0, 1]],
                [1, 0, [x + 1, y + 1], [x + 1, y], [1, 0, 0]],
                [-1, 0, [x, y], [x, y + 1], [-1, 0, 0]],
                [0, -1, [x + 1, y], [x, y], [0, 0, -1]],
            ]) {
                const h2 = height(map, x + dx, y + dy);
                if (h2 >= h - 0.001) continue;
                const e = 0.04; // sample just inside this tile so the wall takes its kerb colour
                const ux = U(x + 0.5 + dx * (0.5 - e)), vz = V(y + 0.5 + dy * (0.5 - e));
                quad([[a[0], h2, a[1]], [b[0], h2, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], n, [[ux, vz], [ux, vz], [ux, vz], [ux, vz]]);
            }
        }
    }
    // The country beyond the map
    const seaEdge = map.region.gen.sea;
    flat(-PAD, -PAD, N + PAD, 0, KERB);
    flat(-PAD, 0, 0, N - (seaEdge ? 5 : 0), KERB);
    flat(N, 0, N + PAD, N - (seaEdge ? 5 : 0), KERB);
    if (!seaEdge) flat(-PAD, N, N + PAD, N + PAD, KERB);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
}

function speckle(c, x, y, w, h, colors, n, rng, s = 1) {
    for (let i = 0; i < n; i++) {
        c.fillStyle = rng.pick(colors);
        c.fillRect(Math.floor(x + rng.next() * w), Math.floor(y + rng.next() * h), s, s);
    }
}

function paintLand(c, map, look, rng) {
    const N = map.size;
    c.fillStyle = look.land;
    c.fillRect(-PAD * PX, -PAD * PX, (N + PAD * 2) * PX, (N + PAD * 2) * PX);
    const id = map.region.id;
    const grass = { city: ['#3f6b4d', '#477654'], docks: ['#6f8a62', '#7b966b'], terminus: ['#5b5a3c', '#666343'] }[id];
    for (let y = -PAD; y < N + PAD; y++) {
        for (let x = -PAD; x < N + PAD; x++) {
            const out = !map.inBounds(x, y);
            const px = x * PX, py = y * PX;
            if (grass && (out || !nearRoad(map, x, y))) {
                c.fillStyle = grass[(x + y) & 1];
                c.fillRect(px, py, PX, PX);
                speckle(c, px, py, PX, PX, [shade(grass[0], 0.86), shade(grass[1], 1.14)], 9, rng, 2);
            } else {
                if ((x + y) & 1) { c.fillStyle = look.landAlt; c.fillRect(px, py, PX, PX); }
                speckle(c, px, py, PX, PX, [shade(look.land, 0.94), shade(look.landAlt, 1.05)], id === 'city' ? 4 : 9, rng, 2);
            }
        }
    }
    // Pavement: a strip along every road, with a lighter kerb line
    const w = id === 'desert' ? 3 : 5;
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            const t = map.get(x, y);
            if (t !== TILE.LAND && t !== TILE.BUILDING) continue;
            const px = x * PX, py = y * PX;
            const r = (dx, dy) => map.isRoad(x + dx, y + dy);
            c.fillStyle = look.walk;
            if (r(0, -1)) c.fillRect(px, py, PX, w);
            if (r(0, 1)) c.fillRect(px, py + PX - w, PX, w);
            if (r(-1, 0)) c.fillRect(px, py, w, PX);
            if (r(1, 0)) c.fillRect(px + PX - w, py, w, PX);
            for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
                if (r(dx, dy) && !r(dx, 0) && !r(0, dy)) c.fillRect(px + (dx > 0 ? PX - w : 0), py + (dy > 0 ? PX - w : 0), w, w);
            }
            c.fillStyle = look.walkEdge;
            if (r(0, -1)) c.fillRect(px, py, PX, 1);
            if (r(0, 1)) c.fillRect(px, py + PX - 1, PX, 1);
            if (r(-1, 0)) c.fillRect(px, py, 1, PX);
            if (r(1, 0)) c.fillRect(px + PX - 1, py, 1, PX);
        }
    }
}

function nearRoad(map, x, y) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (map.isRoad(x + dx, y + dy)) return true;
    return false;
}

function shade(hex, k) {
    const v = parseInt(hex.slice(1), 16);
    const f = (s) => Math.max(0, Math.min(255, Math.round(((v >> s) & 255) * k)));
    return `rgb(${f(16)},${f(8)},${f(0)})`;
}

function paintRoad(c, map, look, x, y, rng) {
    const px = x * PX, py = y * PX;
    const bridge = map.get(x, y) === TILE.BRIDGE;
    c.fillStyle = bridge ? (map.region.id === 'docks' ? '#7a6450' : look.road) : (x + y) & 1 ? look.road : look.roadAlt;
    c.fillRect(px, py, PX, PX);
    if (bridge) {
        c.fillStyle = '#6a5543';
        const across = map.isRoad(x - 1, y) || map.isRoad(x + 1, y);
        for (let i = 0; i < PX; i += 4) across ? c.fillRect(px + i, py, 1, PX) : c.fillRect(px, py + i, PX, 1);
    } else {
        speckle(c, px, py, PX, PX, [shade(look.road, 0.88), shade(look.road, 1.13)], 12, rng);
    }
    const open = DIRS.filter((d) => map.isRoad(x + DX[d], y + DY[d]));
    if (map.get(x, y) === TILE.CROSSING) return;
    c.fillStyle = look.line;
    const mid = PX / 2;
    if (open.length > 2) {
        // Zebra stripes on the arms of a junction, drawn on the tiles leading in
        return;
    }
    const next = (d) => map.roadNeighbours(x + DX[d], y + DY[d]).length > 2;
    for (const d of open) {
        const dx = DX[d], dy = DY[d];
        if (next(d) && map.region.id !== 'desert') {
            c.fillStyle = map.region.id === 'snow' ? '#dfe8f5' : '#b9b7c4';
            for (let i = 2; i < PX - 2; i += 5) {
                if (dx) c.fillRect(px + (dx > 0 ? PX - 6 : 1), py + i, 5, 3);
                else c.fillRect(px + i, py + (dy > 0 ? PX - 6 : 1), 3, 5);
            }
            c.fillStyle = look.line;
        } else if (dx) {
            c.fillRect(px + (dx > 0 ? mid + 4 : 2), py + mid - 1, mid - 6, 2);
        } else {
            c.fillRect(px + mid - 1, py + (dy > 0 ? mid + 4 : 2), 2, mid - 6);
        }
    }
}

function railPath(c, r, off) {
    const R = 1.5 + off;
    const l = (r.x0 + 0.5 - off) * PX, rr = (r.x1 + 0.5 + off) * PX, t = (r.y0 + 0.5 - off) * PX, b = (r.y1 + 0.5 + off) * PX;
    c.beginPath();
    c.roundRect(l, t, rr - l, b - t, R * PX);
}

function paintRail(c, map) {
    const r = map.rail;
    const id = map.region.id;
    c.lineWidth = PX * 0.86;
    c.strokeStyle = { desert: '#8a5f48', snow: '#8c98ac', docks: '#5c5a58' }[id] ?? '#34303c';
    railPath(c, r, 0);
    c.stroke();
    // Sleepers, then the two rails
    const n = Math.round(r.length * 4);
    for (let i = 0; i < n; i++) {
        const p = r.at((i / n) * r.length);
        c.save();
        c.translate(p.x * PX, p.y * PX);
        c.rotate(p.angle);
        c.fillStyle = id === 'terminus' ? '#6a4a34' : '#5a4232';
        c.fillRect(-1.5, -PX * 0.34, 3, PX * 0.68);
        c.restore();
    }
    for (const off of [-0.2, 0.2]) {
        c.lineWidth = 2;
        c.strokeStyle = id === 'terminus' ? '#f0c860' : '#c9ccd8';
        railPath(c, r, off);
        c.stroke();
    }
}

function paintCrossing(c, map, x, y) {
    const px = x * PX, py = y * PX;
    const vertical = map.isRail(x, y - 1) && map.isRail(x, y + 1); // rails run north-south
    c.fillStyle = '#6b6470';
    c.fillRect(px, py, PX, PX);
    c.fillStyle = '#57505e';
    for (let i = 0; i < PX; i += 4) vertical ? c.fillRect(px, py + i, PX, 1) : c.fillRect(px + i, py, 1, PX);
    c.fillStyle = '#d6d9e4';
    for (const off of [0.3, 0.7]) {
        if (vertical) c.fillRect(px + PX * off - 1, py, 2, PX);
        else c.fillRect(px, py + PX * off - 1, PX, 2);
    }
    c.fillStyle = '#f4f0e0';
    if (vertical) { c.fillRect(px, py, 2, PX); c.fillRect(px + PX - 2, py, 2, PX); }
    else { c.fillRect(px, py, PX, 2); c.fillRect(px, py + PX - 2, PX, 2); }
}

function paintIce(c, map, rng) {
    for (const k of map.ice) {
        const [x, y] = k.split(',').map(Number);
        const px = x * PX, py = y * PX;
        c.fillStyle = '#9fd8f0';
        c.beginPath();
        c.roundRect(px - 3, py - 3, PX + 6, PX + 6, 7);
        c.fill();
        c.fillStyle = '#c9effc';
        c.beginPath();
        c.roundRect(px + 1, py + 1, PX - 2, PX - 2, 5);
        c.fill();
        c.fillStyle = '#ffffff';
        for (let i = 0; i < 4; i++) c.fillRect(px + 3 + Math.floor(rng.next() * 14), py + 3 + i * 5, 5, 1);
    }
}

function paintPads(c, l, map) {
    const pad = ({ x, y }, color, letter) => {
        for (const g of [c, l]) {
            g.strokeStyle = color;
            g.lineWidth = 2;
            g.globalAlpha = g === l ? 0.8 : 1;
            g.strokeRect(x * PX + 3, y * PX + 3, PX - 6, PX - 6);
            g.fillStyle = color;
            g.font = `bold ${PX * 0.55}px monospace`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(letter, x * PX + PX / 2, y * PX + PX / 2 + 1);
            g.globalAlpha = 1;
        }
        spill(l, (x + 0.5) * PX, (y + 0.5) * PX, PX * 1.6, color, 0.35);
    };
    pad(map.base.pad, '#ffd24a', '$');
    for (const f of map.fuel) pad(f.pad, '#5fe08a', 'F');
    pad(map.station.pad, '#5fd8ff', 'T');
}

function spill(l, x, y, r, color, power) {
    const g = l.createRadialGradient(x, y, 0, x, y, r);
    const v = parseInt(color.slice(1), 16);
    const rgb = `${(v >> 16) & 255},${(v >> 8) & 255},${v & 255}`;
    g.addColorStop(0, `rgba(${rgb},${power})`);
    g.addColorStop(0.45, `rgba(${rgb},${power * 0.38})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    l.fillStyle = g;
    l.fillRect(x - r, y - r, r * 2, r * 2);
}

function waterMesh(map, look) {
    const N = map.size;
    const mat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: shared.uTime, deep: { value: new THREE.Color(look.water) },
            foam: { value: new THREE.Color(0xeafcff) }, sky: { value: new THREE.Color(look.sky) },
            fogColor: { value: new THREE.Color(look.fog) }, fogNear: { value: look.fogNear }, fogFar: { value: look.fogFar },
        },
        vertexShader: 'varying vec3 w; varying float d; void main(){ vec4 p = modelMatrix * vec4(position,1.0); w = p.xyz; vec4 v = viewMatrix * p; d = -v.z; gl_Position = projectionMatrix * v; }',
        fragmentShader: `varying vec3 w; varying float d; uniform float uTime; uniform vec3 deep, foam, sky, fogColor; uniform float fogNear, fogFar;
            float h(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23))) * 43758.5); }
            float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
            void main(){
                vec2 p = floor(w.xz * 14.0) / 14.0;
                float a = n(p * 1.6 + vec2(uTime * .35, uTime * .22));
                float b = n(p * 3.4 - vec2(uTime * .4, -uTime * .3));
                float k = a * .65 + b * .35;
                vec3 c = mix(deep * .62, deep * 1.05, smoothstep(.3, .6, k));
                c = mix(c, sky, smoothstep(.64, .68, k) * .16);
                c = mix(c, foam, step(.79, k) * .55);
                c = mix(c, fogColor, smoothstep(fogNear, fogFar, d) * .9);
                gl_FragColor = vec4(c, 1.0);
                #include <colorspace_fragment>
            }`,
    });
    const g = new THREE.PlaneGeometry(N + PAD * 2, N + PAD * 2);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.set(N / 2, -0.3, N / 2);
    return m;
}

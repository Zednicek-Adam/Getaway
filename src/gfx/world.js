// Puts the city together for the renderer: paints it, stands the trees and lamps in it, and works out what throws a shadow.
import { buildModel, U, SIZE, LOOK } from './model.js';
import { paintGround } from './paintGround.js';
import { paintRoofs } from './paintRoofs.js';
import { drawVehicle, angleIndex, VEHICLES } from './vehicles.js';
import { PROPS, TREE_R, drawTree, draw } from './sprites.js';
import { rgb, R, O } from './px.js';
import { CELL } from '../core/constants.js';

export const K = U / CELL;          // art pixels for one unit of the simulation
const hexRgb = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

export function heights(solids, w, h, step = 2) {
    const W = Math.ceil(w / step), H = Math.ceil(h / step), d = new Uint8Array(W * H);
    for (const b of solids) {
        const x0 = Math.max(0, Math.round(b.x / step)), y0 = Math.max(0, Math.round(b.y / step)), x1 = Math.min(W, Math.max(x0 + 1, Math.round((b.x + b.w) / step))), y1 = Math.min(H, Math.max(y0 + 1, Math.round((b.y + b.h) / step))), z = Math.min(255, b.z);
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (d[y * W + x] < z) d[y * W + x] = z;
    }
    return { w: W, h: H, d };
}

// Pictures a sprite can ask for by name. Each is drawn the first time it is needed
export function createArt(renderer) {
    const { frame } = renderer;
    const art = {
        renderer, frame,
        vehicle: (kind, a) => { const k = VEHICLES[kind] ? kind : 'sedan', i = angleIndex(a); return frame(`v_${k}_${i}`, () => ({ pic: drawVehicle(k, i) })); },
        prop(kind, a = 0, v = 0) { const [shapes, size] = PROPS[kind], i = ((Math.round(a / Math.PI * 8) % 16) + 16) % 16; void v; return frame(`p_${kind}_${i}`, () => ({ pic: draw(shapes, { size, a: i / 8 * Math.PI }) })); },
        tree: (kind, r, v, top) => frame(`t_${kind}_${r}_${v}_${top ? 1 : 0}`, () => ({ pic: drawTree(kind, r, v, top) })),
        shapes: (name, shapes, size, a = 0) => { const i = ((Math.round(a / Math.PI * 16) % 32) + 32) % 32; return frame(`${name}_${i}`, () => ({ pic: draw(typeof shapes === 'function' ? shapes() : shapes, { size, a: i / 16 * Math.PI }) })); },
    };
    return art;
}

export function createCityWorld(city, art, { seed = 7 } = {}) {
    const model = buildModel(city, { seed }), ground = paintGround(city, model), roofs = paintRoofs(model), still = [];
    for (const t of model.trees) {
        const r = TREE_R.reduce((a, b) => (Math.abs(b - t.r) < Math.abs(a - t.r) ? b : a)), v = t.seed % 5, z = r * 0.7 + 2;
        still.push({ x: t.x, y: t.y, z, sort: 0, f: art.tree(t.kind, r, v, false) }, { x: t.x, y: t.y, z: z + r * 0.75, sort: 0, f: art.tree(t.kind, r, v, true) });
    }
    for (const p of model.props) still.push({ x: p.x, y: p.y, z: 1, sort: PROPS[p.kind][2] ?? 4, f: art.prop(p.kind, p.a, p.v) });
    for (const p of model.parked) { const v = VEHICLES[p.kind]; still.push({ x: p.x, y: p.y, z: 3, sort: 4, glow: 0.12, f: art.vehicle(p.kind, p.a), p1: hexRgb(p.p1 ?? v.paint?.[0] ?? '#777777'), p2: hexRgb(p.p2 ?? '#999999') }); }
    const dot = art.shapes('lamp_pole', [R(-0.5, -0.5, 1, 1, rgb('#16181c'))], 3), arm = (a) => art.shapes('lamp_arm', [R(-4, -0.5, 7, 1, rgb('#2a2d33')), R(1.6, -1.2, 3, 2.4, rgb('#fff0cf') & 0xffffff | 253 << 24)], 11, a), bulb = art.shapes('lamp_bulb', [O(0, 0, 1.3, 1.3, rgb('#fff4dd') & 0xffffff | 253 << 24)], 5);
    const lamps = [];
    for (const l of model.lamps) {
        const reach = l.bare ? 0 : 5, x = l.x + Math.cos(l.a) * reach, y = l.y + Math.sin(l.a) * reach;
        lamps.push({ x, y, z: 15, r: l.r, c: l.c, k: 0.95 });
        if (l.hidden) continue;
        if (l.bare) { still.push({ x: l.x, y: l.y, z: 9, sort: 0.5, f: bulb }); continue; }
        for (const z of [2, 5, 8, 11, 13]) still.push({ x: l.x, y: l.y, z, sort: 0, f: dot });
        still.push({ x: (l.x + x) / 2, y: (l.y + y) / 2, z: 15, sort: 0.5, f: arm(l.a) });
        if (l.twin) still.push({ x: l.x - (x - l.x) / 2, y: l.y, z: 15, sort: 0.5, f: arm(l.a + Math.PI) });
    }
    for (const g of model.glows) lamps.push({ x: g.x, y: g.y, z: 7, r: g.r, c: g.c, k: g.k * 0.8, shadow: false });
    return { kind: 'city', city, model, size: [SIZE, SIZE], ground, roofs, solids: model.buildings, height: heights(model.buildings, SIZE, SIZE), still, lamps, bounds: { x0: 0, y0: 0, x1: SIZE, y1: SIZE } };
}
void LOOK;

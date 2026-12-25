// The city in small, the way a road map draws it: one pixel per tile, drawn once, then only moved about.
import { CELLS, CELL_TILES, CELL, DISTRICT, WORLD_TILES as N, cellIndex, centre } from '../core/constants.js';
import { C } from '../core/city/plan.js';
import { REGIONS } from '../content/regions.js';

const SCALE = 1 / 11;     // minimap pixels per unit of the simulation
const GREEN = new Set(['park', 'forest', 'formal', 'maze', 'lakeside', 'cottages', 'villas', 'median']), SAND = new Set(['sands', 'desert', 'airfield', 'oilfield']);
const INK = [15, 17, 19], LAND = [27, 29, 31], BUILT = [34, 36, 38], PARK = [31, 38, 30], DUST = [42, 38, 31], WATER = [21, 32, 41], RAIL = [66, 60, 54];
const STREET = { [C.ROAD]: [92, 93, 88], [C.AVENUE]: [134, 132, 122], [C.ALLEY]: [58, 60, 59], [C.BAY]: [92, 93, 88], [C.CROSSING]: [134, 132, 122], [C.TUNNEL]: [58, 60, 59] };

export function cityPicture({ plan }) {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const ctx = c.getContext('2d'), img = ctx.createImageData(N, N), d = img.data, zone = new Map();
    for (const l of plan.lots) for (const i of l.cells) zone.set(i, l.zone ?? 'place');
    const kind = (x, y) => (x < 0 || y < 0 || x >= CELLS || y >= CELLS ? C.LOT : plan.cells[cellIndex(x, y)]);
    const road = (x, y) => { const k = kind(x, y); return k !== C.LOT && k !== C.RAIL; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const cx = (x / CELL_TILES) | 0, cy = (y / CELL_TILES) | 0, k = cellIndex(cx, cy), q = kind(cx, cy), mx = x % CELL_TILES, my = y % CELL_TILES, z = zone.get(k);
        let col = plan.wet[k] ? WATER : z === undefined ? INK : GREEN.has(z) ? PARK : SAND.has(z) ? DUST : (mx + my) % 4 ? BUILT : LAND;
        if (q === C.RAIL && my > 0 && my < 3) col = (x + my) % 2 ? RAIL : INK;
        // A road is drawn narrower than it is, so the streets read as lines
        const edge = (mx === 0 && !road(cx - 1, cy)) || (mx === 3 && !road(cx + 1, cy)) || (my === 0 && !road(cx, cy - 1)) || (my === 3 && !road(cx, cy + 1));
        if (STREET[q] && (!edge || q === C.AVENUE)) col = STREET[q];
        d.set([...col, 255], (y * N + x) * 4);
    }
    ctx.putImageData(img, 0, 0);
    return c;
}

// goals: [{x, y, color}] in units of the simulation, shown on the rim when they are far. The origin is the middle
export function drawMinimap(ctx, w, h, { picture, sim, goals = [], spots = [], time }) {
    const p = sim.player, X = w / 2 - 4, Y = h / 2 - 4;
    ctx.imageSmoothingEnabled = false;
    const k = SCALE * CELL / CELL_TILES;
    ctx.drawImage(picture, -p.x * SCALE, -p.y * SCALE, N * k, N * k);
    ctx.fillStyle = 'rgba(11,12,14,.72)';
    for (const r of REGIONS) if (sim.closed.has(r.id)) ctx.fillRect(((r.rx * (DISTRICT - 1) + 2) * CELL - p.x) * SCALE, ((r.ry * (DISTRICT - 1) + 2) * CELL - p.y) * SCALE, (DISTRICT - 2) * CELL * SCALE, (DISTRICT - 2) * CELL * SCALE);
    const dot = (o, color, big = 3, far = false) => {
        let x = (o.x - p.x) * SCALE, y = (o.y - p.y) * SCALE;
        const out = Math.max(Math.abs(x) / X, Math.abs(y) / Y);
        if (out > 1) { if (!far) return; x /= out; y /= out; }
        ctx.fillStyle = '#0b0c0e'; ctx.fillRect(Math.round(x - big / 2) - 1, Math.round(y - big / 2) - 1, big + 2, big + 2);
        ctx.fillStyle = color; ctx.fillRect(Math.round(x - big / 2), Math.round(y - big / 2), big, big);
    };
    if (sim.trail.length > 1) {
        ctx.strokeStyle = '#e8b04c'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, 0);
        for (const c of sim.trail) ctx.lineTo((centre(c.x) - p.x) * SCALE, (centre(c.y) - p.y) * SCALE);
        ctx.stroke();
    }
    for (const s of spots) dot(s, s.color, s.big ?? 3, s.far);
    for (const g of goals) dot(g, g.color ?? '#e8b04c', 4, true);
    for (const v of sim.vans) if (!v.dead) dot(v, v.kind === 'courier' ? '#8fdcf0' : '#e8b04c', 3, true);
    for (const c of sim.cops) if (!c.dead) dot(c, Math.floor(time * 5) % 2 && c.siren ? '#6f9ae0' : '#d8432e', 3);
    ctx.save(); ctx.rotate(p.a);
    ctx.fillStyle = '#0b0c0e'; ctx.beginPath(); ctx.moveTo(6.4, 0); ctx.lineTo(-4.6, 5); ctx.lineTo(-4.6, -5); ctx.fill();
    ctx.fillStyle = '#f1ecde'; ctx.beginPath(); ctx.moveTo(4.6, 0); ctx.lineTo(-3.4, 3.4); ctx.lineTo(-3.4, -3.4); ctx.fill();
    ctx.restore();
}

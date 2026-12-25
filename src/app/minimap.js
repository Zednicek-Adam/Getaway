// The city in small: one pixel per tile, drawn once, then only moved about.
import { CELLS, CELL_TILES, CELL, DISTRICT, WORLD_TILES as N, cellIndex, centre } from '../core/constants.js';
import { C, RAIL_ROW } from '../core/city/plan.js';
import { G } from '../core/world/types.js';
import { REGIONS } from '../content/regions.js';

const SCALE = 1 / 13;     // minimap pixels per world pixel
const COLORS = { [C.ROAD]: [112, 124, 160], [C.AVENUE]: [150, 162, 196], [C.ALLEY]: [66, 74, 110], [C.BAY]: [112, 124, 160], [C.CROSSING]: [150, 162, 196], [C.TUNNEL]: [66, 74, 110], [C.RAIL]: [92, 70, 58] };

// What you would steer by: water, green, sand, squares, ice. Everything else is the colour of its district
const LAND = { [G.WATER]: [24, 62, 108], [G.GRASS]: [30, 62, 44], [G.SAND]: [84, 66, 50], [G.PLAZA]: [62, 60, 84], [G.ICE]: [92, 128, 160], [G.SLAG]: [190, 84, 40], [G.WOOD]: [84, 60, 48], [G.PARKING]: [44, 48, 72], [G.ROAD]: [70, 76, 104] };

export function cityPicture(world) {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const ctx = c.getContext('2d'), img = ctx.createImageData(N, N), d = img.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = y * N + x, cx = (x / CELL_TILES) | 0, cy = (y / CELL_TILES) | 0, k = world.plan.cells[cellIndex(cx, cy)];
        const r = REGIONS.find((q) => q.rx === Math.min(2, (cx / DISTRICT) | 0) && q.ry === Math.min(2, (cy / DISTRICT) | 0));
        const g = world.ground[i];
        let col = COLORS[k];
        // A road is drawn a little narrower than it is, so the streets read as lines
        if (col) {
            const at = (dx, dy) => { const q = world.plan.cells[cellIndex(Math.max(0, Math.min(CELLS - 1, cx + dx)), Math.max(0, Math.min(CELLS - 1, cy + dy)))]; return q !== C.LOT && q !== C.RAIL; };
            const mx = x % CELL_TILES, my = y % CELL_TILES, edge = (mx === 0 && !at(-1, 0)) || (mx === 3 && !at(1, 0)) || (my === 0 && !at(0, -1)) || (my === 3 && !at(0, 1));
            if (edge && k !== C.CROSSING) col = null;
        }
        if (!col) col = cy === RAIL_ROW ? [40, 34, 44] : world.height[i] > 12 ? r.key.map((v) => Math.round(32 + v * 54)) : LAND[g] ?? r.key.map((v) => Math.round(22 + v * 28));
        d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
}

// goals: [{x, y, color}] in world pixels, shown on the rim when they are far
export function drawMinimap(ctx, r, { picture, sim, goals = [], spots = [], time }) {
    const p = sim.player;
    ctx.imageSmoothingEnabled = false;
    const k = SCALE * 16;
    ctx.drawImage(picture, -p.x * SCALE, -p.y * SCALE, N * k, N * k);
    const side = DISTRICT * CELL * SCALE;
    for (const q of REGIONS) if (sim.closed.has(q.id)) {
        ctx.fillStyle = 'rgba(6,8,18,.78)';
        ctx.fillRect(Math.round((q.rx * DISTRICT + 2) * CELL * SCALE - p.x * SCALE), Math.round((q.ry * DISTRICT + 2) * CELL * SCALE - p.y * SCALE), Math.ceil(side - CELL * SCALE * 3), Math.ceil(side - CELL * SCALE * 3));
    }
    const dot = (o, color, big = 3) => {
        let x = (o.x - p.x) * SCALE, y = (o.y - p.y) * SCALE;
        const d = Math.hypot(x, y), edge = r - 4;
        if (d > edge) { x *= edge / d; y *= edge / d; }
        ctx.fillStyle = '#0d0f1e';
        ctx.fillRect(Math.round(x - big / 2) - 1, Math.round(y - big / 2) - 1, big + 2, big + 2);
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x - big / 2), Math.round(y - big / 2), big, big);
    };
    const inside = (o) => Math.hypot(o.x - p.x, o.y - p.y) * SCALE < r - 2;
    if (sim.trail.length > 1) {
        ctx.strokeStyle = 'rgba(255,205,92,.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (const c of sim.trail) ctx.lineTo((centre(c.x) - p.x) * SCALE, (centre(c.y) - p.y) * SCALE);
        ctx.stroke();
    }
    for (const it of sim.items) if (it.kind !== 'cash' && inside(it)) dot(it, { bars: '#8fe0ff', heart: '#ff7a8c', bomb: '#ff9a4d', nitro: '#7fc4ff' }[it.kind] ?? '#ffcd5c', 2);
    for (const s of spots) if (inside(s)) dot(s, s.color, 3);
    for (const g of goals) dot(g, g.color ?? '#ffcd5c', 4);
    for (const v of sim.vans) if (!v.dead) dot(v, '#ffcd5c', 3);
    for (const c of sim.cops) if (!c.dead && inside(c)) dot(c, Math.floor(time * 5) % 2 && c.siren ? '#6f9ff0' : '#e65a4d', 2);
    ctx.save();
    ctx.rotate(p.a);
    ctx.fillStyle = '#0d0f1e';
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, 4.5); ctx.lineTo(-4, -4.5); ctx.fill();
    ctx.fillStyle = '#fff7da';
    ctx.beginPath(); ctx.moveTo(4.4, 0); ctx.lineTo(-3, 3); ctx.lineTo(-3, -3); ctx.fill();
    ctx.restore();
}

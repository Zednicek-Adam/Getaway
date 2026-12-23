// The city in small: one pixel per tile, drawn once, then only moved about.
import { WORLD_TILES as N, GRID, SEALED, LIT } from '../core/constants.js';
import { G } from '../core/world/types.js';
import { REGIONS, regionOfBlock } from '../content/regions.js';

const SCALE = 1 / 12;     // minimap pixels per world pixel

export function cityPicture(world) {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(N, N);
    const d = img.data;
    for (let i = 0; i < N * N; i++) {
        const g = world.ground[i], h = world.height[i];
        let col = [35, 40, 69];
        if (g === G.ROAD || g === G.STREET || g === G.BRIDGE) col = [118, 130, 166];
        else if (g === G.WATER) col = [19, 32, 66];
        else if (g === G.SLAG) col = [130, 52, 30];
        else if (g === G.PATH || g === G.ICE || g === G.WOOD || g === G.PARKING || g === G.PLAZA) col = [74, 83, 121];
        if (h > 20) col = [23, 26, 48];
        d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
}

export function drawMinimap(ctx, r, { picture, sim, missions, waypoint, time }) {
    const p = sim.player;
    ctx.imageSmoothingEnabled = false;
    const k = SCALE * 16; // minimap px per tile
    ctx.drawImage(picture, -p.x * SCALE, -p.y * SCALE, N * k, N * k);
    // Blocks: closed ones go dark, lit ones glow in their region's colour
    const size = 1024 * SCALE;
    for (let i = 0; i < GRID * GRID; i++) {
        const bx = i % GRID, by = Math.floor(i / GRID);
        const x = (bx * 1024 - p.x) * SCALE, y = (by * 1024 - p.y) * SCALE;
        if (x > r || y > r || x + size < -r || y + size < -r) continue;
        const s = sim.blocks[i];
        if (s === LIT) {
            const key = REGIONS[regionOfBlock(bx, by)].key;
            ctx.fillStyle = `rgba(${key.map((v) => Math.round(v * 255)).join(',')},.28)`;
        } else ctx.fillStyle = s === SEALED ? 'rgba(6,8,18,.72)' : 'rgba(6,8,18,.12)';
        ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(size), Math.ceil(size));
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
    const trail = missions.trail;
    if (trail?.length > 1 && !waypoint) {
        ctx.strokeStyle = 'rgba(255,205,92,.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        trail.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo']((q.x - p.x) * SCALE, (q.y - p.y) * SCALE));
        ctx.stroke();
    }
    for (const g of missions.goals) {
        if (g.kind === 'side') { if (inside(g)) dot(g, '#7ba1d1', 3); } else dot(g, g.kind === 'smash' ? '#e65a4d' : '#ffcd5c', 4);
    }
    if (waypoint) dot(waypoint, '#f7f8fb', 4);
    for (const c of sim.cars) if ((c.team === 'police' || c.cone && c.ai?.type === 'guard') && !c.dead && inside(c)) dot(c, Math.floor(time * 5) % 2 && c.siren ? '#547ab4' : '#e65a4d', 2);
    // You
    ctx.save();
    ctx.rotate(p.a);
    ctx.fillStyle = '#0d0f1e';
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, 4.5); ctx.lineTo(-4, -4.5); ctx.fill();
    ctx.fillStyle = '#fff7da';
    ctx.beginPath(); ctx.moveTo(4.4, 0); ctx.lineTo(-3, 3); ctx.lineTo(-3, -3); ctx.fill();
    ctx.restore();
}

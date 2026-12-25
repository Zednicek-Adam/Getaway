import { TILE, GRID, blockAt } from '../core/constants.js';
import { REGIONS, regionOfBlock } from '../content/regions.js';
import PROPS from '../content/props.json';
import BUILDINGS from '../content/buildingList.js';
import VEHICLES from '../content/vehicles.json';
import { headingOf, vehicleFrame } from './atlas.js';

// The parts of the world that never move, sorted into squares so a frame only looks at
// what is near the camera
const CELL = 256;

// Things with their own power that the world doesn't list as lamps
const OWN_LIGHT = { vossbox: [0.72, 0.93, 1], statue_voss: [0.72, 0.93, 1], breaker: [1, 0.35, 0.15] };

function grid(size) {
    const CELLS = Math.ceil(size / CELL) + 1;
    const cellOf = (v) => Math.max(0, Math.min(CELLS - 1, Math.floor(v / CELL)));
    const cells = Array.from({ length: CELLS * CELLS }, () => []);
    return {
        add(x, y, item) { cells[cellOf(y) * CELLS + cellOf(x)].push(item); },
        each(x0, y0, x1, y1, fn) {
            const cx1 = cellOf(x1), cy1 = cellOf(y1);
            for (let cy = cellOf(y0); cy <= cy1; cy++) for (let cx = cellOf(x0); cx <= cx1; cx++) for (const it of cells[cy * CELLS + cx]) fn(it);
        },
    };
}

export const regionKey = (block) => REGIONS[regionOfBlock(block % GRID, Math.floor(block / GRID))]?.key ?? [1, 0.8, 0.5];

export function buildScene(world, atlas) {
    const size = world.tiles * TILE;
    const things = grid(size), lamps = grid(size);
    const seedOf = (i) => (i * 0.61803398875) % 1;

    world.buildings.forEach((b, i) => {
        const hit = (b.v && atlas.find('buildings', `${b.id}~${b.v}`)) || atlas.find('buildings', b.id);
        const spec = BUILDINGS[b.id];
        const w = (b.w ?? spec?.w ?? 4) * (b.w > 40 ? 1 : 16);
        things.add(b.x + w / 2, b.y - 32, { type: 'building', i, hit, x: b.x, y: b.y, sort: b.y, block: b.block, seed: seedOf(i + 1), sway: 0, h: b.h ?? spec?.h ?? 40, cutKey: `b${i}` });
        const spill = atlas.spill[b.v ? `${b.id}~${b.v}` : b.id] ?? atlas.spill[b.id];
        if (spill && hit) lamps.add(b.x + w / 2, b.y, { x: b.x + w / 2, y: b.y + 9, z: 17, color: spill.color, radius: Math.min(120, w * 0.62 + 34), intensity: 0.75 * spill.power, block: b.block, mains: true, seed: seedOf(i + 1), soft: true });
    });
    world.props.forEach((p, i) => {
        const spec = PROPS[p.kind];
        const frames = atlas.count('props', p.kind);
        const hit = (p.v && atlas.find('props', `${p.kind}~${p.v}`)) || atlas.find('props', p.kind);
        const h = spec?.h ?? 16;
        const tree = /tree|pine|palm|joshua|bush/.test(p.kind);
        // A shape for the shadow map: trunks and posts throw thin shadows, crates fat ones
        const box = !spec || ['ramp', 'overhead', 'wall', 'gate', 'item'].includes(spec.kind) ? null
            : spec.kind === 'lamp' ? null : { r: tree ? 4 : Math.max(2.5, Math.min(spec.r || spec.w * 0.36, 26)), h: Math.round(h * (tree ? 0.8 : 0.85)) };
        things.add(p.x, p.y, {
            type: 'prop', i, ref: p, hit, frames, kind: p.kind, x: p.x, y: p.y, block: p.block, seed: seedOf(i + 7), box, h,
            // You drive over ramps, so they lie under the car
            sort: spec?.kind === 'ramp' ? p.y - 60 : p.y,
            sway: /palm/.test(p.kind) ? 1.4 : tree ? 0.8 : p.kind === 'laundry' ? 0.6 : 0,
            shadow: !spec || spec.kind === 'overhead' || spec.kind === 'ramp' || spec.kind === 'wall' ? 0 : Math.min(26, spec.w * (tree ? 0.42 : 0.5)),
            cutKey: `p${i}`,
            own: OWN_LIGHT[p.kind],
        });
    });
    // Cars nobody is in, wagons on a siding, boats at the quay
    (world.parked || []).forEach((p, i) => {
        const { frame, flip } = vehicleFrame(p.kind, p.a), hit = atlas.find('vehicles', frame), v = VEHICLES[p.kind];
        const block = blockAt(p.x, p.y);
        things.add(p.x, p.y, { type: 'parked', i, hit, flip, p1: p.p1, p2: p.p2, x: p.x, y: p.y, sort: p.y + 2, block, seed: seedOf(i + 5), sway: 0, body: vehicleBox(frame, flip), h: v?.height ?? 14, cutKey: `v${i}`, off: true });
    });
    world.lamps.forEach((l, i) => lamps.add(l.x, l.y, { ...l, color: l.color ?? regionKey(l.block), radius: l.radius ?? 120, intensity: l.intensity ?? 1, mains: l.mains !== false, seed: seedOf(i + 3), prop: l.prop !== undefined ? world.props[l.prop] : null }));

    const gates = (world.gates || []).map((g, i) => {
        const voss = g.region === 'downtown';
        const kind = `${voss ? 'voss_' : ''}barrier${g.vertical ? '_side' : ''}`;
        const step = g.vertical ? 30 : 34, n = Math.max(1, Math.round(g.width / step)), gap = g.width / n;
        const posts = [];
        for (let k = 0; k < n; k++) {
            const off = (k + 0.5) * gap - g.width / 2;
            posts.push(g.vertical ? { x: g.x, y: g.y + off + gap / 2 } : { x: g.x + off, y: g.y + 4 });
        }
        return { i, id: g.id, x: g.x, y: g.y, width: g.width, vertical: g.vertical, voss, hit: atlas.find('props', kind), posts, seed: seedOf(i) };
    });

    return { things, lamps, gates, world };
}

const boxes = new Map();
// Length, width, height and heading of a vehicle sprite, read from its frame name
export function vehicleBox(frame, flip) {
    const key = flip ? `${frame}<` : frame;
    let b = boxes.get(key);
    if (b === undefined) {
        const h = headingOf(frame, flip);
        // Siren frames are named patrol_b0_12
        const v = h && (VEHICLES[h.kind] ?? VEHICLES[h.kind.replace(/_b\d$/, '')]);
        b = v ? { l: v.length / 2 - 1, w: v.width / 2 - 1, h: v.height, a: h.a } : null;
        boxes.set(key, b);
    }
    return b;
}

// Heights per tile as a texture source
export const heightBytes = (world) => (world.height?.length === world.tiles ** 2 ? world.height : new Uint8Array(world.tiles ** 2));

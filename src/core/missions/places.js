// Turns the places written in job files into points on the map.
//
//   'plaza'              a spot in the job's own block
//   [2, 7, 'plaza']      a spot in another block
//   'garage'             a landmark (its road point)
//   'breaker'            the road beside the block's breaker box; [bx, by, 'breaker'] works too
//   {x, y}               a point
import { GRID, blockIndex, blockXY } from '../constants.js';

function breakerOf(world, i) {
    const block = world.blocks[i];
    if (block.spots?.breaker) return block.spots.breaker;
    const prop = world.props.find((p) => p.block === i && (p.kind === 'breaker' || p.kind === 'breaker_on'));
    if (!prop) return null;
    // The ring goes on the road next to the box, not on the box: the job spot is promised to be near it and drivable
    const job = block.spots.job;
    const d = Math.hypot(prop.x - job.x, prop.y - job.y);
    if (d < 130) return { x: job.x, y: job.y, a: job.a ?? 0, box: prop };
    let best = null;
    for (const s of Object.values(block.spots)) {
        const e = Math.hypot(prop.x - s.x, prop.y - s.y);
        if (!best || e < best.e) best = { e, s };
    }
    return { x: best.s.x, y: best.s.y, a: best.s.a ?? 0, box: prop };
}

const norm = (p, block) => ({ x: p.x, y: p.y, a: p.a ?? 0, block: block ?? blockOfPoint(p), box: p.box });
const blockOfPoint = (p) => blockIndex(
    Math.max(0, Math.min(GRID - 1, Math.floor(p.x / 1024))),
    Math.max(0, Math.min(GRID - 1, Math.floor(p.y / 1024))),
);

export function findPlace(world, at, block) {
    if (at == null) return null;
    if (Array.isArray(at)) {
        if (at.length !== 3) return null;
        const [bx, by, name] = at;
        if (!(bx >= 0 && by >= 0 && bx < GRID && by < GRID)) return null;
        return findPlace(world, name, blockIndex(bx, by));
    }
    if (typeof at === 'object') return Number.isFinite(at.x) && Number.isFinite(at.y) ? norm(at) : null;
    const home = world.blocks[block];
    if (at === 'breaker') {
        const b = home && breakerOf(world, block);
        return b && norm(b, block);
    }
    if (home?.spots?.[at]) return norm(home.spots[at], block);
    const mark = world.landmarks?.[at];
    if (mark) return norm(mark, mark.block);
    return null;
}

export function place(world, at, block) {
    const p = findPlace(world, at, block);
    if (!p) {
        const { bx, by } = blockXY(block ?? 0);
        throw new Error(`No such place: ${JSON.stringify(at)} (from block ${bx},${by})`);
    }
    return p;
}

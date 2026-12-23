// Which blocks are open, given which ones are lit. One pure rule, used by the game, the save file and the validator.
import { GRID, SEALED, OPEN, LIT, blockIndex, blockXY } from '../constants.js';
import { REGIONS } from '../../content/regions.js';

export const STORY = REGIONS.flatMap((r, region) => r.story.map(([bx, by], k) => ({
    block: blockIndex(bx, by), region, first: k === 0, last: k === r.story.length - 1,
})));
export const regionOf = (block) => {
    const { bx, by } = blockXY(block);
    return REGIONS.findIndex((r) => r.rx === Math.floor(bx / 3) && r.ry === Math.floor(by / 3));
};
export function neighbours(block) {
    const { bx, by } = blockXY(block);
    return [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .filter(([dx, dy]) => bx + dx >= 0 && by + dy >= 0 && bx + dx < GRID && by + dy < GRID)
        .map(([dx, dy]) => blockIndex(bx + dx, by + dy));
}
export const isStory = (block) => STORY.some((s) => s.block === block);

// lit: Set of block indices
export function blockStates(lit) {
    const out = new Uint8Array(GRID * GRID).fill(SEALED);
    for (const i of lit) out[i] = LIT;
    // Story: exactly one step ahead of what is done
    const next = STORY.find((s) => !lit.has(s.block));
    if (next) out[next.block] = OPEN;
    // Side blocks: open as soon as the light has reached the block next door
    for (let i = 0; i < out.length; i++) {
        if (out[i] !== SEALED || isStory(i)) continue;
        if (neighbours(i).some((n) => lit.has(n) && regionOf(n) === regionOf(i))) out[i] = OPEN;
    }
    return out;
}

// The earliest moment a job can be played: what is lit by then
export function litBefore(block) {
    const k = STORY.findIndex((s) => s.block === block);
    if (k >= 0) return new Set(STORY.slice(0, k).map((s) => s.block));
    const lit = new Set();
    for (const s of STORY) {
        if (blockStates(lit)[block] !== SEALED) return lit;
        lit.add(s.block);
    }
    // Only reachable past another side block
    for (const [bx, by] of REGIONS[regionOf(block)].side) {
        if (blockStates(lit)[block] !== SEALED) return lit;
        lit.add(blockIndex(bx, by));
    }
    return lit;
}

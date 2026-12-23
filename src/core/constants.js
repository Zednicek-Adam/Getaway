// Sizes everything agrees on. One unit is one art pixel. x runs east, y runs
// south along the ground, z runs up. On screen a point lands at (x, y - z).
export const TILE = 16;
export const BLOCK_TILES = 64;
export const BLOCK = TILE * BLOCK_TILES;      // 1024
export const GRID = 9;                        // the city is 9 x 9 blocks
export const WORLD_TILES = GRID * BLOCK_TILES; // 576
export const WORLD = GRID * BLOCK;            // 9216

export const STEP = 1 / 60;                   // the simulation's fixed tick

// Block states
export const SEALED = 0; // barriers up, can't get in
export const OPEN = 1;   // can get in, still dark
export const LIT = 2;    // job done, lights on

export const blockIndex = (bx, by) => by * GRID + bx;
export const blockAt = (x, y) => blockIndex(
    Math.max(0, Math.min(GRID - 1, Math.floor(x / BLOCK))),
    Math.max(0, Math.min(GRID - 1, Math.floor(y / BLOCK))),
);
export const blockXY = (i) => ({ bx: i % GRID, by: Math.floor(i / GRID) });

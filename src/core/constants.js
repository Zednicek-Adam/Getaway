// Sizes everything agrees on. One unit is one art pixel. x runs east, y runs
// south along the ground, z runs up. On screen a point lands at (x, y - z).
export const TILE = 16;
export const CELL_TILES = 4;
export const CELL = TILE * CELL_TILES;        // 64: one square of the street grid, what a car drives in one step

export const DISTRICT = 21;                   // a district is 21 x 21 cells
export const CELLS = DISTRICT * 3;            // the city is 3 x 3 districts: 63 x 63 cells
export const GRID = 9;                        // the power grid: 9 x 9 blocks of lights
export const BLOCK_TILES = 28;                // 7 cells
export const BLOCK = TILE * BLOCK_TILES;      // 448
export const WORLD_TILES = CELLS * CELL_TILES; // 252
export const WORLD = WORLD_TILES * TILE;      // 4032

export const STEP = 1 / 60;                   // the simulation's fixed tick

// Directions, clockwise from north
export const N = 0, E = 1, S = 2, W = 3;
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];
export const ANGLE = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
export const opposite = (d) => (d + 2) % 4;

export const cellIndex = (x, y) => y * CELLS + x;
export const centre = (c) => (c + 0.5) * CELL;
export const blockAt = (x, y) => Math.max(0, Math.min(8, Math.floor(y / BLOCK))) * GRID + Math.max(0, Math.min(8, Math.floor(x / BLOCK)));

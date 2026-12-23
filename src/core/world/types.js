// What a tile of ground can be. The art, the physics and the map all read this.
export const G = {
    VOID: 0,
    ROAD: 1,        // main road, asphalt
    STREET: 2,      // narrow street: cobbles in the old town, gravel in the desert...
    SIDEWALK: 3,
    LOT: 4,         // whatever the region is made of: snow, sand, concrete, grass
    PLAZA: 5,       // smart paving
    PARKING: 6,
    WATER: 7,       // solid
    GRASS: 8,
    PATH: 9,        // dirt or gravel you can drive
    ICE: 10,        // slippery
    RAIL: 11,       // tracks on ballast, drivable
    WOOD: 12,       // jetties and boardwalks
    SAND: 13,
    SLAG: 14,       // molten metal, solid, glows
    BRIDGE: 15,     // road over water
};

// Paint on the road, one code per tile (world.mark). "Runs h" = along an east-west road, "v" = along a north-south one.
// A road's middle usually falls between two tiles: paint both, e.g. DASH_S on the tile above and DASH_N on the one below.
export const M = {
    NONE: 0,
    DASH_H: 1, DASH_V: 2,                                   // dashed lane line through the middle of the tile
    DASH_N: 3, DASH_E: 4, DASH_S: 5, DASH_W: 6,             // half of a dashed line lying on that side of the tile
    LINE_N: 7, LINE_E: 8, LINE_S: 9, LINE_W: 10,            // half of a solid centre line lying on that side
    EDGE_N: 11, EDGE_E: 12, EDGE_S: 13, EDGE_W: 14,         // solid line a few px in from the kerb on that side
    ZEBRA_H: 15, ZEBRA_V: 16,                               // crossing over a road that runs h / v (bars lie along the traffic)
    STOP_N: 17, STOP_E: 18, STOP_S: 19, STOP_W: 20,         // thick stop bar on that side of the tile
    ARROW_N: 21, ARROW_E: 22, ARROW_S: 23, ARROW_W: 24,     // lane arrow
    BAY_N: 25, BAY_E: 26, BAY_S: 27, BAY_W: 28,             // parking bay line on that side
    BAY_NE: 29, BAY_SE: 30, BAY_SW: 31, BAY_NW: 32,         // corner of a bay
    HATCH: 33,                                              // yellow hatching: keep clear
};

// What stops a car
export const S = {
    NONE: 0,
    WALL: 1,        // a building
    LOW: 2,         // fence, hedge, low wall: stops you, doesn't block light
    WATER: 3,
    GATE: 4,        // a police barrier across a road; opens with the block
};

// Grip and top speed by ground type
export const SURFACE = {
    [G.ROAD]: { grip: 1, speed: 1 },
    [G.STREET]: { grip: 0.95, speed: 0.97 },
    [G.ICE]: { grip: 0.22, speed: 1 },
    [G.SAND]: { grip: 0.6, speed: 0.78 },
    [G.GRASS]: { grip: 0.7, speed: 0.85 },
    [G.PATH]: { grip: 0.75, speed: 0.92 },
    [G.LOT]: { grip: 0.85, speed: 0.92 },
};

// Props that fly when you hit them, and props that stop you
export const BREAKABLE = ['cone', 'bin', 'crate', 'sign', 'bench', 'barrel', 'cart', 'hydrant', 'phonebooth', 'parasol', 'snowman', 'mailbox', 'picket', 'flowerpot', 'lantern', 'cactus_small', 'table'];
export const HARD = ['tree', 'pine', 'palm', 'cactus', 'rock', 'statue', 'fountain', 'bollard', 'pumpjack', 'pylon', 'anchor', 'column'];

// Places every block promises to have, all reachable by road:
//   job      where its mission starts (ring on open ground beside a road)
//   plaza    the widest open space
//   lotA..C  car parks or yards
//   alley    a tight spot off the road
//   nw ne sw se   road points near each corner
//   road0..road9  points spread along its roads, each on a lane
// and landmarks by their own name where they exist (garage, substation, ...).
export const SPOTS = ['job', 'plaza', 'lotA', 'lotB', 'lotC', 'alley', 'nw', 'ne', 'sw', 'se', ...Array.from({ length: 10 }, (_, i) => `road${i}`)];

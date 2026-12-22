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

// Every gameplay tunable. Distances are in tiles, speeds in tiles per second,
// times in seconds unless a name says otherwise.
export const CONFIG = {
    PLAYER: {
        LIVES: 3,
        STORY_LIVES: 4,       // a chapter is longer than most free runs
        MAX_LIVES: 5,
        INVULN: 3,            // after a bust
        MERCY: 1.4,           // after a ram the armor soaked
        QUEUE_MAX: 2,         // buffered turns
        DOUBLE_TAP_MS: 400,   // two back presses this close U-turn past queued turns
        START_NITRO: 1,
        START_BOMBS: 1,
    },

    FUEL: {
        DRAIN: 1,             // per second while moving
        ON_RAILS: 0.5,        // of that, rolling along the railway
        SPLASH: 45,           // units you grab by driving straight through a pump
        SPLASH_COOLDOWN: 8,
        PUMP_RATE: 40,        // per second while parked on the pad
        PRICE: 1,             // $ per unit; carried cash first, then the bank
    },

    // On an empty tank the car only creeps while the player taps push
    PUSH: { PER_PRESS: 0.25, DECAY: 1.2, SPEED: 0.34 },

    MONEY: {
        COIN: 50,
        BAG: 250,
        GOLD: 500,
        COURIER: 1000,
        NEAR_MISS: 50,
        SMASH: 25,
        TAKEDOWN: 150,
        OUTPLAYED: 300,
        RAILROADED: 250,
        BRIDGE_JUMP: 250,
        BEAT_TRAIN: 200,
        HELI: 500,
    },

    // Chained takings pay more. Every link restarts the clock.
    COMBO: { WINDOW: 3.6, PER_LEVEL: 6, STEP: 0.5, MAX: 4 },

    PICKUPS: {
        // odds of each power-up when one spawns
        WEIGHTS: [['bomb', 26], ['armor', 28], ['nitro', 24], ['rocket', 12], ['pass', 8], ['life', 2]],
        POWER_COUNT: 13,
        COIN_RUN: [4, 7],     // coins come in strings along a street
        MAX_NITRO: 3,
        MAGNET: 1.6,
    },

    NITRO: { SPEED: 1.55, TIME: 3.2, METER_NEAR_MISS: 0.25 },

    HEAT: {
        THRESHOLDS: [0, 1, 3, 6, 10, 15], // heat needed for 0..5 stars
        COIN: 0.34,
        CHASE_TIME: 17,       // the hunt lasts this long after the last crime
        SPOTTED_FLOOR: 0.25,  // and can't drop under this share while they see you
        STAR_DECAY: 3.5,      // then one star goes per this many seconds
        SPOT_RADIUS: 6,
    },

    POLICE: {
        SPAWN_DIST: 13,
        AWARE_RADIUS: 10,     // 'near' units chase inside this
        LOOKAHEAD: 3,         // 'intercept' units aim this far ahead of you
        UTURN_PENALTY: 6,
        RESPAWN: 8,
        STUN: 1.1,
        BY_STARS: [
            { police: 2, speed: 2.5, ai: 'roam' },
            { police: 2, speed: 2.6, ai: 'near' },
            { police: 3, speed: 2.75, ai: 'near' },
            { police: 4, speed: 2.95, ai: 'direct' },
            { police: 4, swat: 1, speed: 3.1, ai: 'intercept', roadblocks: true },
            { police: 5, swat: 2, speed: 3.25, ai: 'intercept', roadblocks: true, heli: true },
        ],
        SPEED_PER_STOP: 0.03, // later regions' police are this much quicker each
        SWAT: { SPEED: 2.45, HP: 2 },
        CROSSING_NERVE: 0.12, // odds a chaser tries to beat a lowered barrier
    },

    ROADBLOCK: { EVERY: 9, MAX: 2, MIN_AHEAD: 5, MAX_AHEAD: 9 },
    HELI: { SPEED: 2.9, RADIUS: 1.9, SLOW: 0.82, REBUILD: 18 },

    BOMB: { FUSE: 4, RADIUS: 1.1, PERK_RADIUS: 2.2 },
    ROCKET: { RANGE: 9, SPEED: 15 },

    TRAIN: {
        SPEED: 4.6,
        STOP_TIME: 9,
        WARN: 2.4,            // barriers drop this long before the engine arrives
        CAR_LEN: 1.42,
        LOOT_PER_LAP: 6,      // gold bars it can shed before the guard's van runs dry
        RAIL_SPEED: 1.8,      // your speed on the rails, relative to the road
        BUMP_TIME: 0.75,
    },
    BOSS: { HP: 10, SPEED: 4.3, SPEED_UP: 0.09, BARREL_EVERY: 6, BARREL_LIFE: 5, MERCY: 1.5, BUMP: 1.5 },

    COURIER: { SPEED: 2.3, RESPAWN: 40, STARS: 2 },
    CIVILIAN: { SPEED: 1.8 },
    DEVIL: { SPEED: 1.5, AIR: 1.1 },
    STORM: { EVERY: 42, TIME: 13, SPOT: 2 },
    SHIP: { SPEED: 1.7, GAP: 16, LIFT_DIST: 4 },
    SEARCHLIGHT: { SPEED: 1.3, RADIUS: 1.5 },

    GARAGE: {
        REACH: 2.2,           // how near the pad counts as being there
        PRICES: [500, 1500, 4000],
        TRACKS: {
            engine: [1, 1.09, 1.18, 1.27],   // speed multiplier
            tank: [1, 1.3, 1.6, 2],          // tank multiplier
            armor: [0, 1, 2, 3],             // added to the car's armor cap
            bombs: [3, 4, 5, 6],
            rockets: [2, 3, 4, 5],
        },
    },

    // Free run: each stop down the line pays better and costs more to reach
    LINE: { FARE: 1500, FARE_STEP: 1000, PAY_STEP: 0.25 },
    // Seconds: before the first call, between calls, and before an untouched job is withdrawn
    JOBS: { FIRST: 15, REST: 10, PATIENCE: 110 },

    // The robber is a shade quicker and starts each life with a plate on
    DUEL: { TIME: 150, GOAL: 2000, BUSTS: 4, EDGE: 1.1, ARMOR: 1 },
    // Whoever takes the bag gets a head start before it can be taken back
    HOTBAG: { TIME: 180, GOAL: 4000, RATE: 50, SLOW: 0.95, HEAD_START: 2.4, DASH: 1.25 },
};

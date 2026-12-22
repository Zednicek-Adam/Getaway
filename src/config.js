// Central game configuration — all tunables live here.
// Keys not yet consumed by the game are reserved for upcoming work packages.
export const CONFIG = {
    PLAYER: {
        MOVE_DURATION: 300,   // ms per tile
        LIVES: 3,
        INVULN_MS: 3000,      // invulnerability after being caught
        MAX_BOMBS: 3,
        QUEUE_MAX: 2,         // max buffered turns
        DOUBLE_TAP_MS: 400,   // two back presses this close U-turn past queued turns
        MAX_LIVES: 5,         // reserved for WP2 (extra-life pickup cap)
    },

    DAMAGE: {
        MAX_ARMOR: 3,         // armor cap with no garage upgrade; one point soaks one ram
        START_ARMOR: 0,       // a run (and each life) starts bare; armor pickups build it up
        MERCY_MS: 1500,       // player invuln window after a survivable ram
        POLICE_STUN_MS: 1000, // ramming unit freezes this long
    },

    FUEL: {
        MAX: 100,
        DRAIN_PER_SEC: 1.7,     // % per second while moving
        PICKUP_AMOUNT: 35,    // fuel collectible refill
        REFUEL_PER_SEC: 25,   // station refuel rate
        PRICE: 1,             // $ per fuel unit; carried cash pays first, then the bank. No cash, no gas.
    },

    // With an empty tank the car only moves while the player taps push, at a
    // crawl. Push does nothing while there's gas in the tank.
    PUSH: {
        PER_PRESS: 0.25,      // push meter gained per tap (meter is 0..1)
        DECAY_PER_SEC: 1.2,   // meter lost per second; ~5 taps/s holds it full
        DRY_SPEED_FACTOR: 3,  // pushing crawls at 3x the move duration
    },

    ECONOMY: {
        MONEY_VALUE: 100,
        DIAMOND_VALUE: 1000,
    },

    COLLECTIBLES: {
        INITIAL_COUNT: 78,
        WEIGHTS: { money: 0.66, bomb: 0.12, repair: 0.12, nitro: 0.06, rocket: 0.03, life: 0.01 },
    },

    NITRO: {
        SPEED_FACTOR: 0.65,   // move-duration multiplier while active (300ms → 195ms/tile ≈ 1.54× speed)
        DURATION_MS: 4000,
        MAX_CARRY: 3,         // stored charges; the player fires one on demand
    },

    MAP: {
        FUEL_STATIONS: 3,
        STATION_MIN_SPACING: 12, // Manhattan distance
    },

    CHASE: {
        COUNTDOWN_MS: 20000,     // chase countdown once stars are active
        SPOT_RADIUS: 6,          // tiles within which police "spot" the player
        SPOTTED_FLOOR: 0.25,     // countdown can't drop below this fraction while spotted
        STAR_DECAY_MS: 5000,     // one star lost per this interval after chase ends
        STAR_THRESHOLDS: [0, 1, 3, 6, 10, 15], // heat required for stars 0..5
    },

    POLICE: {
        SPAWN_MIN_DIST: 15,      // Manhattan distance from player
        AWARE_RADIUS: 10,        // 'near' AI chases the live player inside this range
        INTERCEPT_LOOKAHEAD: 3,  // 'intercept' AI aims this many tiles ahead of the player
        UTURN_PENALTY: 6,        // chase AI reverses only if driving round is this many tiles longer
        RESPAWN_AFTER_BOMB_MS: 8000, // delay before a bombed unit is replaced
        BY_STARS: {
            // Patrols cruise the city even when nobody's after you; they only
            // start hunting (and ramming) once you have a star
            0: { units: { police: 2 }, duration: 380, ai: 'roam' },
            1: { units: { police: 2 }, duration: 380, ai: 'near' },
            2: { units: { police: 2 }, duration: 360, ai: 'near' },
            3: { units: { police: 3 }, duration: 340, ai: 'direct' },
            4: { units: { police: 3, swat: 1 }, duration: 320, ai: 'intercept', roadblocks: true },
            5: { units: { police: 3, swat: 2 }, duration: 300, ai: 'intercept', roadblocks: true, heli: true },
        },
    },

    SWAT: {
        MOVE_DURATION: 400,
        HP: 2,
        RAM_DAMAGE: 1,
    },

    DIAMOND_CAR: {
        MOVE_DURATION: 420,
        SPAWN_MIN_DIST: 15,
        RESPAWN_MS: 45000,
        STARS_ON_PICKUP: 2,
    },

    BOMB: {
        FUSE_MS: 10000,
    },

    ROCKET: {
        MAX_CARRY: 2,
        RANGE_TILES: 8,
        MS_PER_TILE: 60,
    },

    ROADBLOCK: {
        INTERVAL_MS: 10000,  // spawn cadence while chasing at 4+ stars
        MAX_ACTIVE: 2,
        MIN_AHEAD: 5,        // min tiles ahead of the player along their facing
        MAX_AHEAD: 9,        // max tiles ahead (walk stops early at road end)
        CRASH_DAMAGE: 1,
    },

    HELICOPTER: {
        SPEED_PX_S: 190,       // fixed pixel-space chase speed
        SPOT_RADIUS_TILES: 2,  // spotlight / spot radius
        SLOW_FACTOR: 1.25,     // player move-duration multiplier while overhead
    },

    TRAIN: {
        LOOP_INSET: 9,            // tiles from the map edge to the loop
        CHAMFER: 5,               // diagonal steps cut off each corner (the loop reads as an octagon)
        CORNER_MARGIN: 2,         // straight tiles kept clear of crossings next to a corner
        CROSSINGS_PER_SIDE: [2, 3],
        CROSSING_MIN_SPACING: 6,  // tiles between crossings on the same side
        MIN_CROSSINGS: 5,         // fewer surviving generation means a re-roll
        MS_PER_TILE: 150,
        WAGONS: [4, 5],           // behind the locomotive and the bullion car
        WARNING_MS: 3000,         // lights + barriers before the locomotive reaches a crossing
        STATION_DWELL_MS: 3000,
        BULLION_EVERY: 3,         // every Nth lap stops with the vault open
        BULLION_DWELL_MS: 8000,
        HEIST_PER_SEC: 250,       // carried $ per second parked on the platform pad
        HEIST_HEAT_PER_SEC: 1,
    },

    RAIL_PASS: {
        SPAWN_WEIGHT: 0.04,       // added to COLLECTIBLES.WEIGHTS once unlocked
        MAX_CARRY: 1,
    },

    GARAGE: {
        // One-time purchases, separate from the leveled tracks below
        UNLOCKS: {
            railPass: { price: 1800 },
        },
        MAX_LEVEL: 3,
        PRICES: [500, 1500, 4000],   // cost of level 1 / 2 / 3, uniform across tracks
        // Display names live in i18n.js under garage.<track key>
        TRACKS: {
            engine:     { values: [300, 270, 245, 225] }, // ms/tile, index = level
            fuelTank:   { values: [100, 130, 160, 200] },
            armor:      { values: [3, 4, 5, 6] }, // armor cap
            bombBay:    { values: [3, 4, 5, 6] },
            rocketRack: { values: [2, 3, 4, 5] },
        },
    },
};

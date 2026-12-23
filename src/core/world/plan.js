// The city, drawn by hand: one entry per block, in tiles from the block's top left.
//
// roads   'kind points; kind points; ...'
//         kind   M main road (6 wide), S street (4), A alley (4, no pavement), P dirt track,
//                W boardwalk, I a way across open ground, ice or sand: nothing is painted
//                'o' after it closes the loop, '/8' rounds its corners with that radius
//         points 'x,y' or a port: N1 N2 N3 (x = 12, 32, 52 on the north edge), S1.. E1.. W1..
// areas   [what, x, y, w, h] painted before the roads, kept free of buildings. A road over water is a bridge.
//         round ones (lake, pond, bowl) take the middle and two radii
// put     [building, x, y]: its south-west corner, or the nearest place where it fits
// plots   [x, y, use]: what the plot around that tile is for (see PLOTS in build.js); others are chosen by region
// props   [kind, x, y]       ramps [x, y, direction, width in tiles, lift]      job [x, y]
// bare    [x, y, radius]: nothing is planted here, and a maze has a gap
// fill    0..1 how much of the free ground is built on
//
// Main roads: a ring (columns and rows 1 and 7) and two avenues (column 4, row 4)
// that meet at Voss Tower. Everything else is there to be learned.

export const LINES = [12, 32, 52];

export const PLAN = {
    // ---------------------------------------------------------------- FROSTHILL
    '0,0': {
        name: 'Observatory Rise', fill: 0.3, job: [32, 34],
        roads: 'So/8 18,14 46,14 46,40 18,40; S E2 46,32; S S2 32,40; P/7 18,27 11,27 11,52 32,52',
        areas: [['plaza', 26, 30, 12, 6]],
        put: [['frost_observatory', 28, 29]],
        plots: [[40, 52, 'forest'], [22, 46, 'forest'], [54, 20, 'forest'], [54, 50, 'chalets']],
    },
    '1,0': {
        name: 'Soup Kettle Row', fill: 0.9, job: [32, 24],
        roads: 'S W2 E2; S S1 12,32; S S3 52,32; S 12,32 12,13 52,13 52,32; A 32,32 32,52; S 12,52 52,52',
        areas: [['plaza', 26, 20, 12, 7]],
        put: [['frost_shop_b', 27, 20], ['frost_shop_a', 32, 20], ['frost_church', 40, 27]],
    },
    '2,0': {
        name: 'Snowman Green', fill: 0.6, job: [32, 32],
        roads: 'S/10 W2 14,32 14,14 50,14 50,52 E3; S S2 32,52; S/8 14,32 14,52 50,52; I 14,32 50,32',
        plots: [[32, 24, 'snowmen'], [32, 42, 'snowmen']],
        ramps: [[24, 38, 'n', 4, 1.2]],
    },
    '0,1': {
        name: 'Tow Rope Hill', fill: 0.4, job: [24, 32],
        roads: 'S/8 N2 32,20 12,20 S1; S E3 52,52 S3; S/8 12,40 34,40 34,52 52,52; P/8 32,20 52,20 52,52',
        plots: [[44, 36, 'forest'], [22, 30, 'field'], [22, 52, 'chalets']],
        put: [['frost_chalet_d', 40, 34]],
    },
    '1,1': {
        name: 'Avalanche Pass', fill: 0.35, job: [44, 46],
        roads: 'M/14 E2 32,32 S2; S W3 32,52; S/8 N1 12,20 52,20 N3; S 52,20 52,32; S 12,20 12,52',
        plots: [[22, 36, 'slope'], [50, 50, 'chalets'], [32, 8, 'forest'], [22, 58, 'forest']],
        put: [['frost_station', 38, 28]],
    },
    '2,1': {
        name: 'Power Hill', fill: 0.7, job: [30, 53],
        roads: 'M W2 E2; S N2 32,32; S S3 52,32; S 32,13 12,13 12,32; S/6 12,32 12,57 52,57',
        areas: [['plaza', 18, 39, 28, 15]],
        put: [['frost_substation', 27, 46], ['frost_police', 38, 26]],
    },
    '0,2': {
        name: 'Lodge Cove', fill: 0.55, job: [32, 37],
        roads: 'S N1 12,52 52,52 N3; S 12,12 E1; S S2 32,52',
        areas: [['parking', 22, 31, 24, 7]],
        put: [['frost_lodge', 28, 29], ['frost_vossdepot', 38, 47]],
        plots: [[58, 30, 'forest'], [32, 5, 'forest']],
    },
    '1,2': {
        name: 'Black Ice Lake', fill: 0.4, job: [40, 46],
        roads: 'M N2 32,12; I 32,12 32,52; M 32,52 S2; S 12,12 52,12 52,52 12,52 12,12; S W1 12,12; S E3 52,52',
        areas: [['lake', 32, 32, 17, 16]],
        plots: [[5, 32, 'forest'], [32, 5, 'chalets'], [58, 30, 'chalets']],
        put: [['frost_icehouse', 20, 5]],
        props: [['ice_bear', 22, 17], ['ice_bear', 48, 22], ['sled', 28, 38], ['snowman', 37, 38]], // the bears watch from the shore
    },
    '2,2': {
        name: 'Ice Cup Circuit', fill: 0.45, job: [44, 52],
        roads: 'So/12 12,12 52,12 52,44 12,44; S N3 52,12; S E2 52,32; S W3 12,52 S1; S 12,44 12,52; P/9 12,52 44,56 58,48 58,32',
        areas: [['lake', 32, 28, 15, 11]],
        plots: [[32, 5, 'forest'], [46, 52, 'field'], [58, 50, 'forest']],
    },

    // ---------------------------------------------------------------- THE FOUNDRY
    '3,0': {
        name: 'Hot Metal Works', fill: 0.8, job: [26, 24],
        roads: 'S W3 E3; S S1 12,12 E1; S 40,12 40,52',
        areas: [['slag', 18, 30, 17, 3], ['slag', 18, 33, 3, 12], ['yard', 17, 17, 18, 12]],
        put: [['foundry_furnace', 23, 47], ['foundry_mill_a', 48, 26]],
        props: [['ladle', 20, 27.5], ['ladle', 27, 27.5]],
        ramps: [[32, 27.5, 's', 4, 1]],
    },
    '4,0': {
        name: 'Spark Yard', fill: 0.75, job: [42, 26],
        roads: 'S W1 32,12; M S2 32,12; S W3 32,52; S E2 32,32; S 32,12 52,12 52,52 32,52; S 12,12 12,52',
        areas: [['yard', 37, 17, 11, 11]],
        put: [['foundry_office', 38, 23], ['foundry_shed_a', 43, 22], ['foundry_mill_b', 18, 27]],
    },
    '5,0': {
        name: 'Whistle Terrace', fill: 0.95, job: [32, 42],
        roads: 'S W2 E2; S S3 52,32; S 12,32 12,13 52,13 52,32; S 12,32 12,52 52,52; A 32,13 32,32',
        areas: [['yard', 24, 37, 16, 11]],
        put: [['foundry_canteen', 26, 42], ['foundry_flats', 18, 28], ['foundry_flats', 40, 28], ['foundry_flats', 41, 48]],
    },
    '3,1': {
        name: 'Picket Line', fill: 0.8, job: [22, 25],
        roads: 'M W2 E2; S N1 12,32; S/10 12,18 52,18 52,32; S/10 52,32 52,52 32,52; S 32,32 S2; A 12,32 12,52 32,52',
        areas: [['yard', 17, 22, 31, 6]],
        put: [['foundry_mill_a', 36, 48], ['foundry_office', 45, 47], ['foundry_vossdepot', 18, 48]],
    },
    '4,1': {
        name: 'Night Train Loop', fill: 0.6, job: [40, 40],
        roads: 'M W2 E2; M N2 S2; So/8 12,12 52,12 52,52 12,52',
        rail: { id: 'foundry_loop', loop: true, r: 6, pts: [[19, 19], [45, 19], [45, 45], [19, 45]] },
        areas: [['yard', 36, 36, 8, 8]],
        put: [['foundry_tanks', 22, 28], ['foundry_shed_b', 38, 28], ['foundry_shed_b', 23, 41]],
    },
    '5,1': {
        name: 'Furnace Yard', fill: 0.65, job: [42, 45],
        roads: 'M W2 E2; S N3 52,52 12,52; S S1 12,12 52,12',
        areas: [['yard', 17, 38, 31, 10], ['slag', 17, 17, 14, 3]],
        put: [['foundry_substation', 22, 44], ['foundry_stacks', 34, 24], ['foundry_mill_b', 41, 26], ['foundry_police', 56, 28]],
    },
    '3,2': {
        name: 'Slag Canal', fill: 0.7, job: [44, 22],
        roads: 'S W2 52,32 S3; S N2 32,32; S 32,12 E1; S/12 12,32 12,54 52,54; A 14,12 14,32; A 14,12 32,12',
        areas: [['slag', 18, 41, 29, 3], ['yard', 37, 17, 11, 11]],
        put: [['foundry_stacks', 18, 27], ['foundry_tanks', 23, 27]],
        ramps: [[26, 38.5, 's', 4, 1], [39, 46.5, 'n', 4, 1]],
    },
    '4,2': {
        name: 'Scrap Heap', fill: 0.7, job: [22, 24],
        roads: 'M N2 S2; S W1 32,12; S E3 32,52; S 12,12 12,52 32,52; S 32,12 52,12 52,52; A 32,32 52,32',
        areas: [['yard', 17, 17, 10, 30]],
        put: [['foundry_crusher', 20, 40], ['foundry_hammer', 39, 26], ['foundry_shed_a', 40, 46]],
        props: [['tyres', 19, 28], ['tyres', 24, 30], ['tyres', 18, 32], ['tyres', 25, 20], ['coil', 21, 19]],
    },
    '5,2': {
        name: 'Coal Row', fill: 0.75, job: [32, 18],
        roads: 'S W3 52,52 52,12; S S2 32,52; S N1 12,52; S E1 12,12',
        areas: [['yard', 17, 17, 31, 22], ['tracks', 16, 25, 32, 2], ['tracks', 16, 30, 32, 2], ['tracks', 16, 35, 32, 2]],
        put: [['foundry_tanks', 20, 47], ['foundry_mill_a', 36, 47], ['foundry_shed_a', 28, 47]],
        props: [['signal', 18, 28.5], ['signal', 46, 33.5]],
    },

    // ---------------------------------------------------------------- NEON STRIP
    '6,0': {
        name: 'Double Down Drive', fill: 0.9, job: [32, 42],
        roads: 'S W2 E2; S/14 S1 12,10 52,10 S3; S 52,52 E3; A 32,10 32,32',
        areas: [['parking', 17, 37, 31, 11]],
        put: [['neon_casino_b', 28, 27], ['neon_arcade', 18, 27], ['neon_club', 40, 27]],
    },
    '7,0': {
        name: 'High Roller Heights', fill: 0.9, job: [32, 38],
        roads: 'S W2 16,32; So/4 16,32 32,13 48,32 32,52; S 48,32 E2; S 32,52 S2; S W3 32,52',
        areas: [['plaza', 26, 31, 12, 9]],
        put: [['neon_casino_b', 28, 31], ['neon_theatre', 6, 27], ['neon_hotel_a', 48, 47], ['neon_hotel_b', 52, 24]],
        props: [['dice', 27.5, 33], ['dice', 36.5, 33]],
    },
    '8,0': {
        name: 'Sign Alley', fill: 0.85, job: [28, 40],
        roads: 'S W2 44,32; S/8 12,32 12,13 44,13 44,52 12,52; S 12,32 S1; A 28,13 28,32',
        areas: [['plaza', 17, 37, 23, 11]],
        put: [['neon_karaoke', 18, 28], ['neon_noodles', 32, 28]],
        props: [['neon_sign_a', 19, 39], ['neon_sign_b', 23.5, 39], ['neon_sign_a', 33, 39], ['neon_sign_b', 37.5, 39]],
    },
    '6,1': {
        name: 'Green Light Mile', fill: 0.9, job: [32, 42],
        roads: 'M W2 E2; S N1 12,32; S N3 52,32; S/14 12,32 12,52 52,52 52,32; S S2 32,52; A 12,12 52,12',
        areas: [['parking', 17, 37, 31, 11]],
        put: [['neon_flamingo', 41, 27], ['neon_diner', 18, 27], ['neon_parking', 24, 27]],
    },
    '7,1': {
        name: 'Jackpot Circle', fill: 0.85, job: [42, 42],
        roads: 'M/14 W2 32,32 S2; S 12,32 12,12 E1; S N2 32,12; S E3 32,52; S 52,12 52,52',
        areas: [['plaza', 36, 34, 12, 14]],
        put: [['neon_casino_a', 37, 34], ['neon_hotel_a', 18, 26], ['neon_police', 16, 50]],
        props: [['fountain', 42, 38.5], ['dice', 37.5, 40], ['dice', 46.5, 40]],
    },
    '8,1': {
        name: 'Pinball Court', fill: 0.8, job: [28, 24],
        roads: 'S W1 44,12; S N1 12,52; S/8 28,12 44,12 44,52 12,52; S W3 12,52; S S2 32,52; S 12,32 44,32',
        areas: [['plaza', 17, 17, 23, 11], ['plaza', 17, 37, 23, 11]],
        put: [['neon_arcade', 51, 26]],
        props: [['slot', 20, 40], ['slot', 24, 42], ['slot', 28, 40], ['slot', 32, 42], ['slot', 36, 40], ['slot', 22, 45], ['slot', 34, 45], ['dice', 28, 45]],
    },
    '6,2': {
        name: 'Drift Car Park', fill: 0.6, job: [40, 48],
        roads: 'S N2 32,32; S W1 32,12; S 12,12 S1; S 12,32 E2; I/6 20,39 20,57 56,57 56,39 20,39; I 32,32 32,39',
        areas: [['parking', 17, 37, 42, 23]],
        put: [['neon_parking', 40, 26], ['neon_diner', 20, 26]],
        props: [['cone', 30, 46], ['cone', 32, 46], ['cone', 46, 50], ['cone', 48, 50], ['tyres', 38, 53], ['tyres', 27, 50]],
        ramps: [[28, 50, 'e', 4, 1]],
    },
    '7,2': {
        name: 'Champions Row', fill: 0.9, job: [42, 45],
        roads: 'M N2 S2; S W2 E2; So/6 12,12 52,12 52,52 12,52',
        areas: [['plaza', 37, 37, 11, 11]],
        put: [['neon_substation', 38, 43], ['neon_casino_b', 18, 26], ['neon_vossdepot', 40, 26]],
    },
    '8,2': {
        name: 'Taxi Pier', fill: 0.8, job: [28, 24],
        roads: 'S/12 N2 32,12 46,12 46,51 12,51; S W2 12,32 S1; S 12,32 46,32',
        areas: [['parking', 17, 17, 23, 10]],
        put: [['neon_theatre', 22, 48], ['neon_hotel_b', 34, 47]],
    },

    // ---------------------------------------------------------------- THE DOCKS
    '0,3': {
        name: "Smuggler's Steps", fill: 0.7, job: [22, 42],
        roads: 'S N2 32,12 12,12 S1; S E2 12,32; S 32,12 52,12 52,32; S 12,52 40,52 40,32',
        areas: [['water', 46, 38, 17, 25], ['yard', 17, 37, 18, 11]],
        put: [['docks_warehouse_b', 18, 28], ['docks_bar', 38, 28]],
    },
    '1,3': {
        name: 'Drawbridge Yard', fill: 0.7, job: [42, 49],
        roads: 'M N2 S2; S W2 52,32 52,54 32,54; S E1 12,12 12,54 32,54',
        areas: [['water', 0, 19, 64, 5], ['plaza', 37, 37, 11, 13]],
        put: [['docks_substation', 38, 43], ['docks_silo', 22, 47]],
        props: [['anchor', 25, 26.5], ['crane', 38, 28]],
        ramps: [[44, 17, 's', 4, 1], [53, 26.5, 'n', 4, 1]],
    },
    '2,3': {
        name: 'Lighthouse Point', fill: 0.6, job: [30, 38],
        roads: 'S W1 12,12; S N1 12,52 E3; S S2 32,30; S 12,36 32,36',
        areas: [['water', 18, 5, 41, 20], ['wood', 26, 19, 14, 8], ['plaza', 24, 26, 18, 14]],
        put: [['docks_lighthouse', 33, 26], ['docks_bar', 40, 45]],
        props: [['rowboat', 22, 10], ['buoy', 48, 9], ['buoy', 53, 18]],
    },
    '0,4': {
        name: 'Container Maze', fill: 0.9, job: [22, 38],
        roads: 'S N1 S1; M E2 12,32; S 12,12 52,12 52,52 12,52',
        plots: [[22, 22, 'containers'], [40, 22, 'containers'], [30, 46, 'containers'], [58, 22, 'containers'], [58, 46, 'containers'], [32, 5, 'containers'], [32, 60, 'containers']],
        props: [['crane', 7.5, 24], ['crane', 7.5, 44]],
    },
    '1,4': {
        name: 'Tugboat Quay', fill: 0.75, job: [22, 27],
        roads: 'M W2 E2; M N2 S2; S 32,12 52,12 52,52 12,52 12,32',
        areas: [['water', 2, 2, 25, 18], ['wood', 8, 20, 18, 3], ['wood', 14, 10, 4, 10]],
        put: [['docks_warehouse_a', 38, 26], ['docks_office', 20, 46]],
        props: [['anchor', 9, 27], ['crane', 7, 25.5], ['winch', 24, 21.5], ['rowboat', 21, 13], ['buoy', 6, 8]],
    },
    '2,4': {
        name: 'Forklift Square', fill: 0.8, job: [22, 44],
        roads: 'M W2 E2; S N2 32,32; S/10 32,12 12,12 12,32; S/10 12,32 12,52 52,52; S S3 52,32; A 32,12 52,12 52,32',
        areas: [['yard', 17, 38, 31, 10]],
        put: [['docks_warehouse_c', 18, 26], ['docks_warehouse_a', 38, 26], ['docks_vossdepot', 42, 46]],
        ramps: [[24, 45, 'e', 4, 1]],
    },
    '0,5': {
        name: 'Battery Wharf', fill: 0.85, job: [22, 44],
        roads: 'S N1 12,52 E3; S 12,12 E1; S S2 32,12; S 32,32 52,32 52,12; S 52,32 52,52',
        areas: [['yard', 17, 36, 11, 12]],
        put: [['docks_vossdepot', 18, 24], ['docks_warehouse_a', 38, 26], ['docks_museum', 38, 47]],
        props: [['vosscrate', 24, 28], ['vosscrate', 25.2, 28], ['vosscrate', 24.6, 29], ['crane', 7.5, 20], ['crane', 7.5, 40]],
    },
    '1,5': {
        name: 'Low Tide Row', fill: 0.75, job: [44, 22],
        roads: 'M N2 S2; S W1 52,12 52,52; S W3 52,52; S E2 32,32; S 12,12 12,52',
        areas: [['water', 17, 38, 10, 9], ['wood', 17, 36, 10, 2], ['yard', 37, 17, 11, 10]],
        put: [['docks_bar', 38, 22], ['docks_police', 18, 26]],
        props: [['rowboat', 21, 42], ['rowboat', 24, 45], ['nets', 18, 37], ['nets', 24, 37.3]],
    },
    '2,5': {
        name: 'Fish Market', fill: 0.85, job: [32, 42],
        roads: 'S W2 52,32; S N3 52,52 12,52; S E1 12,12 S1; A 32,12 32,32',
        areas: [['plaza', 17, 37, 31, 11]],
        put: [['docks_fish', 20, 42], ['docks_fish', 38, 42], ['docks_fish', 20, 27], ['docks_bar', 26, 41]],
        props: [['nets', 22, 45], ['crate', 27, 44], ['crate', 28, 44.5], ['nets', 42, 45]],
    },

    // ---------------------------------------------------------------- DOWNTOWN
    '3,3': {
        name: 'Glass Ceiling', fill: 0.95, job: [32, 42],
        roads: 'S W3 52,52; S N3 S3; S E1 12,12 S1; S E2 12,32',
        areas: [['parking', 17, 37, 31, 11]],
        put: [['dt_parking', 18, 27], ['dt_parking', 36, 27], ['dt_tower_c', 56, 28]],
        ramps: [[22, 42.5, 'e', 4, 1], [41, 42.5, 'w', 4, 1]],
    },
    '4,3': {
        name: 'Shotgun Mile', fill: 0.95, job: [40, 42],
        roads: 'M N2 S2; S W1 E1; S/10 W2 14,32 14,52 32,52; S/10 14,32 14,12; S 32,52 E3; A 44,12 44,52',
        areas: [['plaza', 37, 37, 11, 11]],
        put: [['dt_tower_a', 40, 26], ['dt_tower_b', 20, 26], ['dt_office_c', 17, 47]],
    },
    '5,3': {
        name: 'Courier Cross', fill: 0.95, job: [42, 24],
        roads: 'S W1 52,12 S3; S N2 32,52; S W3 52,52; S E2 12,32; S 12,12 S1',
        areas: [['plaza', 37, 18, 11, 9]],
        put: [['dt_shop_b', 18, 27], ['dt_shop_a', 23, 27], ['dt_tower_d', 40, 47]],
    },
    '3,4': {
        name: 'Guard Parade', fill: 0.85, job: [32, 45],
        roads: 'M W2 E2; S N1 S1; S N3 S3; S 12,12 52,12; S 12,52 52,52',
        areas: [['plaza', 18, 38, 28, 10]],
        put: [['downtown_police', 24, 26], ['dt_office_c', 36, 26]],
        props: [['statue', 32, 40.5]],
    },
    '4,4': {
        name: 'Voss Plaza', fill: 0.9, job: [32, 41],
        roads: 'M W2 12,32; M E2 52,32; M N2 32,12; M S2 32,52; Mo/16 12,12 52,12 52,52 12,52',
        areas: [['plaza', 17, 17, 30, 30]],
        put: [['voss_tower', 26, 36]],
        props: [['statue_voss', 32, 44.5], ['lamp_plaza', 21, 24], ['lamp_plaza', 43, 24], ['lamp_plaza', 21, 40], ['lamp_plaza', 43, 40], ['lamp_plaza', 27, 45], ['lamp_plaza', 37, 45]],
        ramps: [[22, 20, 'e', 4, 1.2]],
    },
    '5,4': {
        name: 'Metro Circle', fill: 0.8, job: [24, 40],
        roads: 'M W2 E2; S N1 S1; S N3 52,52 12,52; S 12,12 52,12',
        rail: { id: 'metro', loop: true, r: 6, pts: [[19, 19], [45, 19], [45, 45], [19, 45]] },
        areas: [['plaza', 21, 37, 22, 6], ['plaza', 21, 21, 22, 6]],
        put: [['dt_metro', 29, 26], ['dt_metro', 29, 41]],
        props: [['metro_sign', 27, 27], ['metro_sign', 37, 42]],
    },
    '3,5': {
        name: 'Friends Corner', fill: 0.9, job: [40, 45],
        roads: 'S W1 E1; S N1 12,12; S N3 52,52; S/5 12,12 12,40 32,52 S2; S 32,52 E3; A 32,12 32,52',
        areas: [['plaza', 37, 36, 11, 12]],
        put: [['dt_museum', 38, 28], ['dt_shop_a', 18, 47], ['dt_office_a', 18, 27]],
    },
    '4,5': {
        name: 'Rush Hour Avenue', fill: 0.95, job: [41, 23],
        roads: 'M N2 S2; S/12 W1 14,12 14,52 W3; S/12 E1 50,12 50,52 E3; S 14,32 50,32; A 32,14 50,14; A 14,50 32,50',
        areas: [['plaza', 37, 19, 9, 9]],
        put: [['dt_tower_c', 19, 46], ['dt_tower_b', 40, 47], ['downtown_vossdepot', 20, 27]],
    },
    '5,5': {
        name: 'Bank Holiday Square', fill: 0.9, job: [32, 42],
        roads: 'S W1 52,12 52,52; S W3 E3; S N1 12,52; S S2 32,52',
        areas: [['plaza', 17, 32, 31, 16]],
        put: [['dt_bank', 28, 32], ['dt_office_b', 18, 27], ['dt_office_b', 41, 27]],
        props: [['fountain', 22, 42], ['fountain', 42, 42]],
        ramps: [[23, 46, 'e', 4, 1]],
    },

    // ---------------------------------------------------------------- SUNSET BEACH
    '6,3': {
        name: 'Big Air Boulevard', fill: 0.7, job: [24, 42],
        roads: 'S W2 E2; S N1 12,32; S/12 12,12 52,12 52,32; S S2 32,32; W/12 12,32 12,54 52,54 52,32',
        areas: [['sand', 14, 36, 36, 17]],
        put: [['beach_deco_a', 20, 27], ['beach_deco_b', 38, 27]],
        ramps: [[46, 32, 'e', 4, 1.6]],
        plots: [[32, 24, 'built']],
    },
    '7,3': {
        name: 'Off-Meter Plaza', fill: 0.85, job: [22, 44],
        roads: 'M N2 S2; S W2 32,32; S E1 32,12; S 12,32 12,52 E3; S 52,12 52,52; S 12,32 12,12 32,12',
        areas: [['plaza', 17, 38, 11, 10]],
        put: [['beach_icecream', 18, 26], ['beach_deco_c', 24, 27], ['beach_aquarium', 38, 28]],
    },
    '8,3': {
        name: 'Broken Pier', fill: 0.6, job: [30, 27],
        roads: 'S N1 S1; S W1 12,12; S W3 12,52; W/5 12,8 24,8 24,56 12,56; I/5 24,22 53,22 53,42 24,42',
        areas: [['sand', 27, 7, 14, 57], ['ocean', 41, 0, 23, 64], ['wood', 34, 20, 9, 5], ['wood', 46, 20, 12, 5], ['wood', 50, 25, 8, 15], ['wood', 46, 40, 12, 5], ['wood', 34, 40, 9, 5]],
        put: [['beach_tower', 30, 33], ['beach_hut_b', 29, 14], ['beach_hut_a', 33, 14], ['beach_hut_b', 29, 52]],
        ramps: [[41.5, 22.5, 'e', 4, 1], [47.5, 42.5, 'w', 4, 1]],
        props: [['buoy', 47, 12], ['buoy', 60, 52], ['rowboat', 48, 56]],
    },
    '6,4': {
        name: 'Stray Dog Gardens', fill: 0.7, job: [22, 23],
        roads: 'M W2 E2; S N2 32,32; S/14 32,10 10,10 10,32; S/14 10,32 10,54 52,54; S S3 52,32; W/8 32,12 52,12 52,32',
        areas: [['grass', 17, 17, 11, 10], ['grass', 17, 38, 31, 10]],
        put: [['beach_house', 38, 27], ['beach_police', 56, 27]],
    },
    '7,4': {
        name: 'Tide Gate Cross', fill: 0.8, job: [42, 24],
        roads: 'M W2 E2; M N2 S2; So/8 12,12 52,12 52,52 12,52',
        areas: [['plaza', 37, 17, 11, 10], ['water', 17, 40, 9, 8]],
        put: [['beach_bar', 18, 27], ['beach_surf', 38, 47], ['beach_vossdepot', 42, 47]],
        props: [['valve', 24.5, 38.5], ['valve', 46, 19], ['valve', 38, 39]],
    },
    '8,4': {
        name: 'Ocean Drive', fill: 0.8, job: [22, 35],
        roads: 'S N1 S1; M W2 12,32; W/6 12,8 31,8 31,56 12,56; W 12,32 31,32',
        areas: [['sand', 34, 5, 12, 58], ['ocean', 46, 0, 18, 64], ['plaza', 16, 27, 13, 10]],
        put: [['beach_grand', 17, 26], ['beach_icecream', 17, 47], ['beach_bar', 23, 47]],
        props: [['sandcastle', 38, 22], ['sandcastle', 40, 47], ['parasol', 37, 38]],
        ramps: [[37, 12, 's', 4, 1.3], [42, 54, 'n', 4, 1.3]],
    },
    '6,5': {
        name: 'Wave Rider Sands', fill: 0.5, job: [44, 24],
        roads: 'S N3 52,52; S E1 12,12 12,52; S W3 52,52; S S2 32,52; Io/8 19,19 45,19 45,45 19,45; I 32,45 32,52',
        areas: [['sand', 16, 16, 32, 32], ['pond', 32, 32, 8, 8]],
        put: [['beach_surf', 20, 7], ['beach_house', 40, 7]],
        ramps: [[21, 38, 'n', 4, 1.2]],
    },
    '7,5': {
        name: 'Cable Ship Quay', fill: 0.65, job: [22, 46],
        roads: 'M N2 S2; S/8 W1 14,12 14,52 52,52 52,32; S 14,12 32,12; S E2 32,32',
        areas: [['water', 38, 2, 24, 25], ['wood', 42, 5, 17, 13], ['plaza', 17, 32, 11, 16], ['wood', 38, 24, 20, 3]],
        put: [['beach_substation', 17, 40], ['beach_deco_b', 38, 47]],
        ramps: [[47, 25.4, 'n', 4, 1], [55, 15.5, 's', 4, 1.1]],
        props: [['winch', 44, 9], ['winch', 51, 8], ['winch', 43.5, 14]],
    },
    '8,5': {
        name: 'Firework Bay', fill: 0.65, job: [22, 42],
        roads: 'S N1 12,52 32,52 S2; S W2 12,32; W/5 12,8 26,8 26,52; W 12,32 26,32',
        areas: [['sand', 29, 5, 14, 52], ['ocean', 43, 0, 21, 64], ['wood', 40, 28, 14, 6], ['plaza', 16, 38, 8, 10]],
        put: [['beach_bar', 17, 27], ['beach_tower', 32, 24]],
        props: [['firework', 46, 29.5], ['firework', 49, 29.5], ['firework', 52, 29.5], ['firework', 47, 33], ['firework', 51, 33]],
    },

    // ---------------------------------------------------------------- OLD TOWN
    '0,6': {
        name: 'Picture House Square', fill: 0.95, job: [32, 29],
        roads: 'S/8 N2 32,12 12,12 S1; S/8 E1 52,12 S3; S 32,12 52,12; S 12,38 52,38; A 22,38 22,50 42,50 42,38',
        areas: [['plaza', 17, 24, 30, 10]],
        put: [['old_cinema', 28, 24], ['old_shop_b', 20, 24], ['old_shop_a', 40, 24]],
        props: [['lamp_plaza', 24, 27], ['lamp_plaza', 40, 27]],
    },
    '1,6': {
        name: 'Fuse Street', fill: 0.95, job: [23, 41],
        roads: 'M N2 S2; S W1 32,12; S/8 14,12 14,48 32,48; S/9 32,30 46,30 46,12; S E1 46,12; S/9 46,30 46,52; S E3 32,52',
        areas: [['plaza', 18, 32, 10, 13]],
        put: [['old_substation', 18, 36], ['old_police', 38, 26], ['old_vossdepot', 18, 24]],
    },
    '2,6': {
        name: 'Lamplighter Lanes', fill: 0.95, job: [38, 43],
        roads: 'S N1 12,52; S W1 30,12; S 30,12 46,32 E2; S W3 32,52 S2; S/10 46,32 46,52 32,52; A 12,32 28,32 28,52',
        areas: [['plaza', 34, 37, 9, 11]],
        put: [['old_flats_b', 18, 27], ['old_shop_c', 38, 27]],
    },
    '0,7': {
        name: 'Chapel Hill', fill: 0.85, job: [40, 37],
        roads: 'So/9 20,18 48,18 48,46 20,46; S E2 48,32; S S2 32,46; S/8 N1 12,32 20,32; S/5 N3 52,9 34,9 34,18; S 12,32 12,55 32,55',
        areas: [['grass', 25, 23, 18, 11], ['plaza', 25, 34, 18, 7]],
        put: [['old_chapel', 32, 34]],
        props: [['tree_old', 27, 30], ['tree_old', 41, 29], ['bench', 30, 36], ['bench', 39, 36]],
    },
    '1,7': {
        name: 'Baker’s Bend', fill: 0.95, job: [44, 44],
        roads: 'M/14 N2 32,32 E2; S W2 12,32 S1; S/8 12,32 12,14 32,14; S 12,52 52,52 S3; S/12 32,14 54,14 54,32; A 42,32 42,52',
        areas: [['plaza', 38, 38, 10, 10]],
        put: [['old_shop_a', 39, 47], ['old_shop_b', 20, 28], ['old_flats_a', 18, 48]],
    },
    '2,7': {
        name: 'Parcel Yard', fill: 0.9, job: [32, 34],
        roads: 'M/8 W2 20,32 20,46 46,46 46,32 E2; S N2 32,12; S 12,32 12,12 54,12 54,32; S S3 52,32',
        areas: [['yard', 25, 30, 16, 11]],
        put: [['old_market', 26, 27], ['old_house_d', 36, 26]],
    },
    '0,8': {
        name: 'Paper Round', fill: 1, job: [22, 42],
        roads: 'S/9 E1 14,12 14,50 50,50 50,12; S N2 32,50; A 14,30 32,30; S 32,34 50,34',
        areas: [['plaza', 17, 37, 11, 10]],
    },
    '1,8': {
        name: 'Lantern Square', fill: 0.95, job: [34, 34],
        roads: 'S W1 E1; S N1 12,52 E3; S N3 52,52; A 32,40 32,52; A 20,12 20,26',
        areas: [['plaza', 22, 29, 21, 12]],
        put: [['old_garage', 27, 29], ['old_shop_c', 38, 28], ['old_house_b', 22, 28], ['old_shop_b', 24, 47], ['old_house_d', 36, 47]],
        props: [['lamp_plaza', 23, 40], ['lamp_plaza', 42, 40], ['tyres', 26, 30.2], ['tyres', 36, 30.4], ['bench', 40, 38]],
    },
    '2,8': {
        name: 'Clockwork Corner', fill: 0.9, job: [28, 39],
        roads: 'S W1 E1; S N3 52,52; S W3 52,52; S 12,12 12,52; A 12,32 24,32; A 40,32 52,32',
        areas: [['plaza', 21, 22, 22, 21]],
        put: [['old_belltower', 30, 32]],
        props: [['fountain', 36, 39]],
    },

    // ---------------------------------------------------------------- THE GARDENS
    '3,6': {
        name: 'Palm House Park', fill: 0.35, job: [42, 26],
        roads: 'S W2 E2; S N2 32,32; S S1 12,32; S/7 12,32 12,12 52,12 52,52 12,52',
        areas: [['plaza', 38, 23, 10, 4]],
        put: [['garden_glass_b', 39, 23], ['garden_teahouse', 20, 26]],
        plots: [[22, 44, 'garden'], [40, 44, 'garden']],
    },
    '4,6': {
        name: 'Verdict Green', fill: 0.4, job: [42, 46],
        roads: 'M N2 S2; S W2 E2; So/10 12,12 52,12 52,52 12,52',
        areas: [['plaza', 37, 37, 11, 11]],
        put: [['garden_substation', 38, 43], ['garden_museum', 18, 27], ['garden_police', 40, 27]],
        plots: [[22, 44, 'garden']],
    },
    '5,6': {
        name: 'Midnight Lawns', fill: 0.3, job: [32, 24],
        roads: 'S N2 32,12; S E1 12,12 12,32 W2; S 52,12 S3; P/8 12,32 12,54 52,54',
        areas: [['grass', 17, 17, 31, 33]],
        put: [['garden_shed', 20, 21], ['garden_pavilion', 30, 38]],
        props: [['topiary_car', 24, 40], ['topiary_car', 41, 40], ['topiary_ball', 24, 25], ['topiary_ball', 41, 25]],
    },
    '3,7': {
        name: 'Hide and Seek Maze', fill: 0.4, job: [22, 24],
        roads: 'M W2 E2; S N1 12,32; S S2 32,32; S 12,12 52,12 52,32; S 12,32 12,52 52,52 52,32',
        plots: [[22, 22, 'maze'], [22, 44, 'maze'], [42, 44, 'maze'], [58, 22, 'garden']],
    },
    '4,7': {
        name: 'Villa Circus', fill: 0.45, job: [32, 38],
        roads: 'M W2 18,32; M E2 46,32; M N2 32,18; M S2 32,46; Mo/14 18,18 46,18 46,46 18,46',
        areas: [['grass', 24, 24, 16, 16]],
        put: [['garden_villa_a', 3, 27], ['garden_villa_b', 55, 27]],
        plots: [[8, 54, 'maze'], [54, 54, 'maze'], [8, 8, 'garden'], [54, 8, 'garden']],
        props: [['topiary_car', 32, 30]],
        bare: [[61, 37.5, 2.1], [61, 34, 2.6]], // a way out of the blind end of the south-east maze, onto the avenue
    },
    '5,7': {
        name: 'Quiet Hedges', fill: 0.4, job: [22, 45],
        roads: 'M W2 E2; S N3 52,12; S 52,12 12,12 12,52 52,52 52,12; S S2 32,52',
        plots: [[30, 22, 'maze'], [30, 44, 'garden'], [58, 44, 'garden']],
        put: [['garden_gatehouse', 40, 27], ['garden_cottage', 56, 22], ['garden_vossdepot', 38, 47]],
        bare: [[45.6, 41.7, 3]], // the way out between the hedges: a tree here wedges cars
    },
    '3,8': {
        name: 'Beekeeper Fields', fill: 0.35, job: [42, 24],
        roads: 'S N2 32,32; S W1 12,12; S E2 12,32; S 12,12 12,32; P/7 12,32 12,52 52,52 52,32; P/7 32,12 52,12 52,32',
        plots: [[30, 42, 'flowers'], [42, 22, 'flowers'], [22, 22, 'garden']],
        put: [['garden_cottage', 20, 26]],
    },
    '4,8': {
        name: 'Voss Mansion', fill: 0.3, job: [32, 45],
        roads: 'M N2 32,11; So/10 12,11 52,11 52,52 12,52; S W2 12,32; S E2 52,32',
        areas: [['plaza', 24, 34, 16, 14]],
        put: [['garden_mansion', 26, 34]],
        plots: [[18, 30, 'garden'], [46, 30, 'garden']],
        props: [['fountain', 32, 41], ['topiary_ball', 25, 36], ['topiary_ball', 39, 36], ['topiary_ball', 25, 46], ['topiary_ball', 39, 46], ['statue_voss', 36.5, 46.5]],
    },
    '5,8': {
        name: 'Night Bloom House', fill: 0.5, job: [22, 24],
        roads: 'S N2 32,32; S W2 32,32; S 32,12 E1; P/7 32,32 52,32 52,52 12,52 12,32; S 52,12 52,32; S 12,32 12,12 32,12',
        put: [['garden_glass_a', 38, 27], ['garden_glass_a', 18, 27], ['garden_orangery', 20, 44]],
        plots: [[42, 44, 'flowers']],
    },

    // ---------------------------------------------------------------- DUSTBOWL
    '6,6': {
        name: 'Tumbleweed Turn', fill: 0.35, job: [22, 28],
        roads: 'S W1 32,12; S 12,12 S1; S/12 N2 32,32 E2; S/12 12,52 52,52 52,32; P 12,32 32,32',
        put: [['desert_diner', 20, 7], ['desert_watertower', 40, 26]],
        plots: [[30, 42, 'desert'], [46, 20, 'desert'], [58, 48, 'desert']],
        ramps: [[22, 43, 'e', 4, 1.5]],
    },
    '7,6': {
        name: 'One Horse Town', fill: 0.7, job: [42, 46],
        roads: 'M N2 S2; S W2 32,32; S 32,12 52,12 52,52; S E3 32,52; P/6 12,32 12,52 32,52; S 32,32 52,32',
        areas: [['parking', 37, 41, 11, 7]],
        put: [['desert_gas', 39, 41], ['desert_saloon', 38, 27], ['desert_diner', 44, 27], ['desert_motel_b', 18, 27], ['desert_police', 56, 27]],
    },
    '8,6': {
        name: 'Needle Eye Loop', fill: 0.3, job: [28, 42],
        roads: 'So/13 12,12 48,12 48,52 12,52; S N2 32,12; S W3 12,52; S 12,52 S1; P 12,32 48,32',
        plots: [[30, 22, 'desert'], [30, 42, 'desert']],
        put: [['desert_trailer_a', 20, 26], ['desert_hangar', 32, 27]],
    },
    '6,7': {
        name: 'Big Rig Junction', fill: 0.5, job: [32, 45],
        roads: 'M W2 E2; S N1 12,52 52,52; S S3 52,32; S 12,12 52,12 52,32',
        areas: [['parking', 18, 37, 28, 11]],
        put: [['desert_substation', 27, 42], ['desert_motel_a', 18, 26], ['desert_vossdepot', 40, 26]],
    },
    '7,7': {
        name: 'Convoy Highway', fill: 0.35, job: [42, 42],
        roads: 'M/16 N2 32,32 W2; S E1 32,12; S/8 S2 32,50 10,50 10,32; S/8 32,50 52,50 52,12; P 32,50 32,38 52,38',
        put: [['desert_dino', 40, 27], ['desert_barn', 18, 46]],
        plots: [[18, 18, 'desert'], [58, 40, 'desert']],
    },
    '8,7': {
        name: 'Buried Dunes', fill: 0.15, job: [28, 30],
        roads: 'S N1 S1; S W1 12,12; P/12 12,16 48,16 48,52 12,52; I/8 12,34 48,34',
        plots: [[30, 24, 'dunes'], [30, 42, 'dunes'], [5, 36, 'desert']],
        put: [['desert_trailer_b', 20, 25]],
        ramps: [[23, 41, 'e', 4, 1.3], [40, 24, 'w', 4, 1.3]],
    },
    '6,8': {
        name: 'Mirage Drive-in', fill: 0.35, job: [22, 48],
        roads: 'S N3 52,32; S W1 12,12 12,32 E2; P/6 12,32 12,54 48,54 48,32',
        areas: [['parking', 18, 41, 25, 9]],
        put: [['desert_drivein', 25, 39], ['desert_motel_b', 28, 26]],
        plots: [[40, 14, 'desert']],
    },
    '7,8': {
        name: 'Oil Field Nine', fill: 0.35, job: [42, 24],
        roads: 'S W2 E2; S N2 32,32; P/7 12,32 12,12 52,12 52,32; P/7 12,32 12,52 52,52 52,32',
        put: [['desert_refinery', 20, 26]],
        plots: [[42, 22, 'pumps'], [30, 42, 'pumps'], [58, 14, 'desert']],
    },
    '8,8': {
        name: 'Rust Bowl', fill: 0.2, job: [33, 34],
        roads: 'S N1 12,52; S W2 22,32; P/8 12,12 48,12 48,52 12,52',
        areas: [['bowl', 32, 32, 12, 13]],
        put: [['desert_barn', 1, 26]],
        props: [['tyres', 22, 24], ['tyres', 24, 21.5], ['tyres', 27, 19.6], ['tyres', 38, 19.6], ['tyres', 41, 21.6], ['tyres', 43, 24.5], ['tyres', 43.5, 40], ['tyres', 41, 43], ['tyres', 38, 44.6], ['tyres', 27, 44.6], ['tyres', 24, 43], ['tyres', 22, 40]],
        ramps: [[26, 39, 'e', 4, 1.2]],
    },
};

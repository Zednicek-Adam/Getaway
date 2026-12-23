// What each region builds, fences and leaves lying about. Weights are relative.
// front   buildings for the north side of a street, whose faces you see
// back    low ones for the south side, whose backs you see
// yard    props for open ground, kerb: props along the pavement
// avenue  the tree that lines its main roads
// plots   what an ordinary plot becomes when plan.js does not say
export const STYLE = {
    old: {
        lamp: 'lamp_old', fence: 'wall', pavement: true,
        front: [['old_house_a', 5], ['old_house_b', 5], ['old_house_c', 3], ['old_house_d', 5], ['old_flats_a', 3], ['old_flats_b', 3], ['old_shop_a', 3], ['old_shop_b', 3], ['old_shop_c', 2]],
        back: [['old_house_a', 3], ['old_house_c', 5], ['old_shop_a', 2], ['old_shop_c', 2], ['old_shop_b', 2], ['old_house_d', 1]],
        yard: [['laundry', 5], ['crate', 3], ['bin', 2], ['tyres', 1], ['tree_old_b', 3], ['bush', 3], ['bench', 2], ['planter', 1]],
        kerb: [['bin', 4], ['hydrant', 2], ['mailbox', 3], ['phonebox', 2], ['bench', 3], ['planter', 3], ['tree_old_b', 3], ['cafe_table', 3], ['newsstand', 1]],
        tree: [['tree_old', 3], ['tree_old_b', 2], ['tree_bare', 1]],
        plots: [['built', 80], ['park', 9], ['parking', 4], ['yard', 7]],
    },
    docks: {
        lamp: 'lamp_docks', fence: 'chain', pavement: true,
        front: [['docks_warehouse_b', 4], ['docks_warehouse_a', 3], ['docks_warehouse_c', 2], ['docks_office', 3], ['docks_bar', 3], ['docks_fish', 3], ['docks_container_b', 3], ['docks_container_c', 2], ['docks_silo', 1]],
        back: [['docks_container_a', 5], ['docks_container_b', 4], ['docks_fish', 2], ['docks_office', 2], ['docks_container_c', 2]],
        yard: [['crate', 5], ['barrel', 4], ['pallets', 4], ['nets', 3], ['tyres', 2], ['vosscrate', 1], ['anchor', 1]],
        kerb: [['bollard', 3], ['barrel', 3], ['crate', 3], ['bin', 2], ['nets', 2], ['tree_bare', 1], ['hydrant', 1]],
        tree: [['tree_bare', 1]],
        plots: [['built', 55], ['containers', 20], ['yard', 25]],
    },
    frost: {
        lamp: 'lamp_frost', avenue: 'pine_b', fence: 'picket', pavement: true,
        front: [['frost_chalet_a', 5], ['frost_chalet_b', 5], ['frost_chalet_c', 4], ['frost_chalet_d', 3], ['frost_shop_a', 2], ['frost_shop_b', 1], ['frost_hotel', 1]],
        back: [['frost_chalet_c', 5], ['frost_chalet_a', 3], ['frost_icehouse', 1], ['frost_shop_a', 1]],
        yard: [['pine_b', 4], ['snowpile', 6], ['logs', 3], ['sled', 2], ['snowman', 2], ['pine_a', 4]],
        kerb: [['snowpile', 5], ['pine_b', 3], ['logs', 2], ['bench', 1], ['roadsign', 1], ['mailbox', 1], ['sled', 1]],
        tree: [['pine_a', 3], ['pine_b', 2]],
        plots: [['built', 45], ['forest', 30], ['field', 12], ['chalets', 25]],
    },
    foundry: {
        lamp: 'lamp_foundry', fence: 'chain', pavement: true,
        front: [['foundry_mill_a', 3], ['foundry_mill_b', 3], ['foundry_office', 2], ['foundry_shed_a', 4], ['foundry_shed_b', 3], ['foundry_canteen', 2], ['foundry_flats', 3], ['foundry_tanks', 3], ['foundry_stacks', 1]],
        back: [['foundry_shed_b', 5], ['foundry_shed_a', 4], ['foundry_canteen', 2], ['foundry_tanks', 2]],
        yard: [['pipes', 3], ['coil', 4], ['barrel', 4], ['crate', 3], ['pallets', 3], ['ladle', 1], ['tyres', 2]],
        kerb: [['barrel', 4], ['bollard', 2], ['coil', 2], ['crate', 2], ['bin', 2], ['tree_bare', 1], ['hydrant', 2]],
        tree: [['tree_bare', 1]],
        plots: [['built', 75], ['yard', 25]],
    },
    neon: {
        lamp: 'lamp_neon', avenue: 'palm_a', fence: 'fence', pavement: true,
        front: [['neon_club', 4], ['neon_arcade', 3], ['neon_noodles', 4], ['neon_diner', 3], ['neon_karaoke', 4], ['neon_flats', 4], ['neon_hotel_a', 2], ['neon_hotel_b', 2], ['neon_casino_b', 1], ['neon_theatre', 1]],
        back: [['neon_noodles', 4], ['neon_diner', 4], ['neon_arcade', 2], ['neon_club', 2]],
        yard: [['bin', 3], ['slot', 2], ['palm_b', 3], ['crate', 0], ['cone', 3], ['billboard_b', 1]],
        kerb: [['palm_a', 4], ['palm_b', 3], ['bin', 3], ['hydrant', 2], ['neon_sign_a', 2], ['neon_sign_b', 2], ['slot', 1], ['phonebox', 1], ['newsstand', 1]],
        tree: [['palm_a', 3], ['palm_b', 2]],
        plots: [['built', 82], ['parking', 13], ['square', 5]],
    },
    beach: {
        lamp: 'lamp_beach', avenue: 'palm_a', fence: 'picket', pavement: true,
        front: [['beach_deco_a', 5], ['beach_deco_b', 4], ['beach_deco_c', 5], ['beach_house', 4], ['beach_surf', 2], ['beach_icecream', 1], ['beach_bar', 2]],
        back: [['beach_surf', 3], ['beach_icecream', 2], ['beach_bar', 3], ['beach_house', 3], ['beach_deco_c', 2], ['beach_hut_b', 2]],
        yard: [['palm_a', 3], ['palm_b', 4], ['deckchair', 4], ['parasol', 4], ['surfboards', 2], ['bush', 2]],
        kerb: [['palm_a', 5], ['palm_b', 3], ['bench', 2], ['bin', 2], ['planter', 3], ['surfboards', 1], ['hydrant', 1], ['mailbox', 1]],
        tree: [['palm_a', 3], ['palm_b', 2]],
        plots: [['built', 65], ['park', 15], ['parking', 8], ['yard', 12]],
    },
    desert: {
        lamp: 'lamp_desert', fence: 'rock', pavement: false,
        front: [['desert_motel_b', 3], ['desert_diner', 3], ['desert_trailer_a', 3], ['desert_trailer_b', 3], ['desert_barn', 3], ['desert_saloon', 1], ['desert_gas', 1], ['desert_watertower', 1]],
        back: [['desert_trailer_a', 5], ['desert_trailer_b', 5], ['desert_diner', 2]],
        yard: [['cactus_b', 5], ['skull', 2], ['tyres', 3], ['barrel', 3], ['joshua', 3], ['cactus_a', 4], ['logs', 1]],
        kerb: [['cactus_b', 4], ['roadsign', 2], ['barrel', 1], ['tyres', 1], ['cactus_a', 2], ['skull', 1]],
        tree: [['cactus_a', 3], ['joshua', 3], ['rock_b', 2], ['rock_a', 2], ['cactus_b', 3]],
        plots: [['built', 45], ['desert', 55]],
    },
    garden: {
        lamp: 'lamp_garden', avenue: 'topiary_ball', fence: 'hedge', pavement: true,
        front: [['garden_villa_a', 3], ['garden_villa_b', 3], ['garden_glass_a', 4], ['garden_cottage', 3], ['garden_pavilion', 2], ['garden_teahouse', 3], ['garden_orangery', 2], ['garden_gatehouse', 1]],
        back: [['garden_glass_a', 4], ['garden_shed', 4], ['garden_cottage', 3], ['garden_teahouse', 2], ['garden_gatehouse', 2]],
        yard: [['glowflower_a', 5], ['glowflower_b', 3], ['bush', 4], ['topiary_ball', 2], ['tree_old_b', 3]],
        kerb: [['bench', 3], ['topiary_ball', 3], ['glowflower_a', 4], ['bush', 4], ['planter', 2], ['bin', 1]],
        tree: [['tree_old_b', 4], ['glowflower_b', 2], ['bush', 2]],
        plots: [['built', 40], ['garden', 40], ['flowers', 12], ['maze', 8]],
    },
    downtown: {
        lamp: 'lamp_downtown', avenue: 'tree_old_b', fence: 'fence', pavement: true,
        front: [['dt_tower_a', 2], ['dt_tower_b', 3], ['dt_tower_c', 2], ['dt_tower_d', 2], ['dt_office_a', 4], ['dt_office_b', 4], ['dt_office_c', 3], ['dt_shop_a', 4], ['dt_shop_b', 4]],
        back: [['dt_shop_a', 5], ['dt_shop_b', 5]],
        yard: [['bench', 2], ['planter', 4], ['tree_old_b', 4], ['bin', 1], ['newsstand', 1]],
        kerb: [['tree_old_b', 5], ['planter', 4], ['bench', 3], ['bin', 3], ['hydrant', 2], ['newsstand', 2], ['phonebox', 1], ['mailbox', 1]],
        tree: [['tree_old', 2], ['tree_old_b', 3]],
        plots: [['built', 80], ['square', 12], ['park', 8]],
    },
};

// Where two regions meet: [the block north or west of the line, the other] -> what stands there.
export const BORDERS = {
    'frost|docks': 'cliff', 'docks|old': 'canal', 'frost|foundry': 'railway', 'foundry|neon': 'canal',
    'neon|beach': 'seawall', 'beach|desert': 'redrock', 'garden|desert': 'greatHedge', 'old|garden': 'citywall',
    'docks|downtown': 'canal', 'foundry|downtown': 'railway', 'downtown|beach': 'canal', 'downtown|garden': 'moat',
};

// Small scenes, placed where there is room: [prop, x, y] in pixels around a point
export const STORIES = {
    old: [
        [['string_lights', 0, 0], ['cafe_table', -20, 10], ['cafe_table', 4, 14], ['cafe_table', 24, 8]],
        [['laundry', 0, 0], ['bench', 8, 12]],
        [['crate', -10, 0], ['crate', 4, 3], ['crate', -4, -9], ['bin', 18, 4]],
        [['cafe_table', 0, 0], ['parasol', 2, 2]],
        [['tyres', 0, 0], ['cone', -18, 6], ['cone', 18, 6], ['skidlight', 0, -14]],
    ],
    docks: [
        [['nets', 0, 0], ['barrel', 20, 4], ['crate', -20, 3], ['crate', -26, -7]],
        [['vosscrate', -9, 0], ['vosscrate', 9, 0], ['vosscrate', 0, -10], ['skidlight', 26, 2]],
        [['barrel', -12, 0], ['barrel', 0, 3], ['barrel', -6, -9], ['tyres', 18, 2]],
        [['string_lights', 0, 0], ['crate', -14, 10], ['crate', 14, 10], ['barrel', 0, 12]],
    ],
    frost: [
        [['snowman', -16, 0], ['snowman', 0, -4], ['snowman', 14, 1], ['sled', 40, 6]],
        [['campfire', 0, 0], ['logs', -26, 2], ['logs', 26, 2], ['bench', 0, -18]],
        [['sled', 0, 0], ['snowpile', 26, 2], ['snowman', -20, 0]],
    ],
    foundry: [
        [['coil', -14, 0], ['coil', 6, 2], ['coil', -4, -11], ['skidlight', 26, 0]],
        [['pallets', 0, 0], ['crate', 22, 2], ['barrel', -18, 3], ['barrel', -26, -4]],
        [['cone', -20, 0], ['cone', 0, 6], ['cone', 20, 0], ['skidlight', 0, -10]],
    ],
    neon: [
        [['string_lights', 0, 0], ['cafe_table', -18, 10], ['cafe_table', 16, 12]],
        [['slot', -10, 0], ['slot', 6, 0], ['bin', 22, 2]],
        [['cone', -16, 0], ['cone', 16, 0], ['bin', 0, 4]],
    ],
    beach: [
        [['parasol', 0, 0], ['deckchair', -16, 6], ['deckchair', 18, 6]],
        [['campfire', 0, 0], ['deckchair', -28, 2], ['deckchair', 28, 2], ['surfboards', 2, -26]],
        [['string_lights', 0, 0], ['cafe_table', -18, 10], ['cafe_table', 16, 12]],
        [['sandcastle', 0, 0], ['bin', 26, 4]],
    ],
    desert: [
        [['campfire', 0, 0], ['logs', -26, 4], ['tyres', 24, 4], ['skull', 4, 22]],
        [['tyres', -14, 0], ['tyres', 6, 2], ['barrel', 24, 0], ['roadsign', -30, -4]],
        [['barrel', -8, 0], ['barrel', 6, 2], ['skull', 26, 4]],
    ],
    garden: [
        [['cafe_table', 0, 0], ['string_lights', 0, -4], ['glowflower_a', 30, 6]],
        [['glowflower_a', -16, 0], ['glowflower_a', 0, 6], ['glowflower_a', 16, 0], ['bench', 0, -14]],
        [['topiary_ball', -20, 0], ['bench', 0, 0], ['topiary_ball', 20, 0]],
    ],
    downtown: [
        [['bench', 0, 0], ['planter', -24, 2], ['planter', 24, 2]],
        [['cone', -20, 0], ['cone', 0, 4], ['cone', 20, 0], ['skidlight', 0, -14]],
        [['newsstand', 0, 0], ['bench', 32, 4]],
    ],
};

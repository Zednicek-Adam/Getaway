// How the streets of each region are furnished. What stands in the blocks between them is in city/zones.js, and
// city/build.js decides where each of these goes.
// avenue  the tree that lines its main roads, if any
// rest    what stands under the lamp in the middle of a block. Block after block takes the next set
// kerb    what stands at the start of a block
// cars    people park along the side streets
export const STYLE = {
    old: { lamp: 'lamp_old', avenue: 'tree_old_b', pavement: true, rest: [['bench', 'bin'], ['mailbox', 'bench'], ['bench', 'bin'], ['phonebox']], kerb: 'hydrant', cars: true },
    docks: { lamp: 'lamp_docks', pavement: true, rest: [['barrel', 'crate'], ['nets'], ['bin']], kerb: 'bollard' },
    frost: { lamp: 'lamp_frost', avenue: 'pine_b', pavement: true, rest: [['bench', 'snowpile'], ['logs'], ['bench', 'bin']], kerb: 'snowpile', cars: true },
    foundry: { lamp: 'lamp_foundry', pavement: true, rest: [['bin', 'barrel'], ['bench']], kerb: 'hydrant', cars: true },
    neon: { lamp: 'lamp_neon', avenue: 'palm_a', pavement: true, rest: [['newsstand', 'bin'], ['phonebox'], ['bench', 'bin'], ['slot']], kerb: 'hydrant', cars: true },
    beach: { lamp: 'lamp_beach', avenue: 'palm_a', pavement: true, rest: [['bench', 'planter'], ['bench', 'bin'], ['mailbox']], kerb: 'planter', cars: true },
    desert: { lamp: 'lamp_desert', avenue: 'cactus_a', pavement: false, rest: [['barrel'], ['roadsign']], kerb: 'cactus_b' },
    garden: { lamp: 'lamp_garden', avenue: 'topiary_ball', pavement: true, rest: [['bench', 'planter'], ['bench', 'bin']], kerb: 'topiary_ball' },
    downtown: { lamp: 'lamp_downtown', avenue: 'tree_old_b', pavement: true, rest: [['bench', 'planter'], ['newsstand', 'bin'], ['bench', 'bin'], ['metro_sign']], kerb: 'hydrant', cars: true },
};

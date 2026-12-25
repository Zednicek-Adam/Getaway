// How the streets of each region are furnished. What stands in the blocks between them is in city/zones.js.
// avenue  the tree that lines its main roads, if any
// kerb    the odd thing on the pavement of a side street, with how common it is
export const STYLE = {
    old: { lamp: 'lamp_old', avenue: 'tree_old_b', pavement: true, kerb: [['bin', 4], ['hydrant', 2], ['mailbox', 3], ['phonebox', 1], ['bench', 3], ['planter', 3]] },
    docks: { lamp: 'lamp_docks', pavement: true, kerb: [['bollard', 3], ['barrel', 3], ['crate', 3], ['bin', 2], ['nets', 2], ['hydrant', 1]] },
    frost: { lamp: 'lamp_frost', avenue: 'pine_b', pavement: true, kerb: [['snowpile', 5], ['logs', 2], ['bench', 2], ['roadsign', 1], ['mailbox', 1]] },
    foundry: { lamp: 'lamp_foundry', pavement: true, kerb: [['barrel', 4], ['bollard', 2], ['coil', 1], ['crate', 2], ['bin', 2], ['hydrant', 2]] },
    neon: { lamp: 'lamp_neon', avenue: 'palm_a', pavement: true, kerb: [['bin', 3], ['hydrant', 2], ['neon_sign_a', 2], ['neon_sign_b', 2], ['slot', 1], ['phonebox', 1], ['newsstand', 1]] },
    beach: { lamp: 'lamp_beach', avenue: 'palm_a', pavement: true, kerb: [['bench', 2], ['bin', 2], ['planter', 4], ['hydrant', 1], ['mailbox', 1]] },
    desert: { lamp: 'lamp_desert', avenue: 'cactus_a', pavement: false, kerb: [['cactus_b', 5], ['roadsign', 2], ['barrel', 1], ['tyres', 1], ['skull', 1]] },
    garden: { lamp: 'lamp_garden', avenue: 'topiary_ball', pavement: true, kerb: [['bench', 3], ['topiary_ball', 3], ['planter', 4], ['bin', 1]] },
    downtown: { lamp: 'lamp_downtown', avenue: 'tree_old_b', pavement: true, kerb: [['planter', 4], ['bench', 3], ['bin', 3], ['hydrant', 2], ['newsstand', 1], ['mailbox', 1]] },
};

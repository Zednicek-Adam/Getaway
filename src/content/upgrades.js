// What the money is for. Bought in the garage. `price` has one entry for every level.
import { CARS } from './cars.js';

export const UPGRADES = [
    { id: 'engine', on: 'car', icon: 'bolt', name: 'Engine', text: 'A little faster', price: [600, 1500, 3200] },
    { id: 'armour', on: 'car', icon: 'shield', name: 'Bodywork', text: 'The car takes one more hit', price: [800, 2400] },
    { id: 'tank', on: 'car', icon: 'flame', name: 'Nitro tank', text: 'Nitro lasts longer', price: [500, 1300, 2800] },
    { id: 'bombs', on: 'car', icon: 'nails', name: 'Nail box', text: 'Start with one more box of nails', price: [400, 1200] },
    { id: 'vest', on: 'foot', icon: 'shield', name: 'Vest', text: 'You take one more hit', price: [900, 2600] },
    { id: 'picks', on: 'foot', icon: 'lock', name: 'Lock picks', text: 'Locks are easier to pick', price: [500, 1400] },
    { id: 'shoes', on: 'foot', icon: 'eye', name: 'Soft shoes', text: 'Running makes less noise', price: [600, 1600] },
    { id: 'straps', on: 'foot', icon: 'bag', name: 'Shoulder straps', text: 'Carry two bags at once', price: [1800] },
    { id: 'hush', on: 'foot', icon: 'gun', name: 'Silencer', text: 'Shots nobody hears', price: [2000] },
    { id: 'drill', on: 'foot', icon: 'drill', name: 'Drill bits', text: 'Vaults open faster', price: [1500, 3000] },
];

export function perksOf(have = {}, car = 'estate') {
    const l = (id) => have[id] ?? 0, c = CARS[car] ?? {};
    return {
        city: { engine: (1 + l('engine') * 0.035) * (c.engine ?? 1), hearts: l('armour') + (c.dents ?? 0), tank: (1 + l('tank') * 0.35) * (c.tank ?? 1), bombs: 1 + l('bombs') + (c.nails ?? 0) },
        foot: { hearts: l('vest'), pick: 1 - l('picks') * 0.35, crack: 1 - l('picks') * 0.2, soft: 1 - l('shoes') * 0.32, bags: l('straps'), hush: l('hush') > 0, drill: 1 + l('drill') * 0.4 },
    };
}

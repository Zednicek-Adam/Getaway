// What the money is for. Bought in the garage. `price` has one entry for every level.
export const UPGRADES = [
    { id: 'engine', on: 'car', icon: 'bolt', name: 'Engine', text: 'A little faster', price: [600, 1500, 3200] },
    { id: 'armour', on: 'car', icon: 'heart', name: 'Armour', text: 'One more heart in the car', price: [800, 2400] },
    { id: 'tank', on: 'car', icon: 'wheel', name: 'Nitro tank', text: 'Nitro lasts longer', price: [500, 1300, 2800] },
    { id: 'bombs', on: 'car', icon: 'bomb', name: 'Bomb rack', text: 'Start with one more bomb', price: [400, 1200] },
    { id: 'vest', on: 'foot', icon: 'heart', name: 'Vest', text: 'One more heart inside', price: [900, 2600] },
    { id: 'picks', on: 'foot', icon: 'lock', name: 'Lock picks', text: 'Locks are easier to pick', price: [500, 1400] },
    { id: 'shoes', on: 'foot', icon: 'eye', name: 'Soft shoes', text: 'Running makes less noise', price: [600, 1600] },
    { id: 'straps', on: 'foot', icon: 'bag', name: 'Shoulder straps', text: 'Carry two bags at once', price: [1800] },
    { id: 'hush', on: 'foot', icon: 'gun', name: 'Silencer', text: 'Shots nobody hears', price: [2000] },
    { id: 'drill', on: 'foot', icon: 'hand', name: "Ida's drill bits", text: 'Vaults open faster', price: [1500, 3000] },
];

const CARS = {
    barge: { hearts: 1, engine: 0.97 }, husky: { hearts: 1 }, anvil: { hearts: 2, engine: 0.95 }, flamingo: { engine: 1.07 }, sundae: { tank: 1.2 }, coyote: { bombs: 1 }, orchid: { tank: 1.3 }, blackout: { engine: 1.08, hearts: 1 },
    racer: { engine: 1.1 }, hotrod: { engine: 1.05, tank: 1.2 }, bus: { engine: 0.93, hearts: 2 }, monster: { hearts: 2, engine: 0.96 }, delta: { engine: 1.05, bombs: 1 }, interceptor: { engine: 1.05, hearts: 1 },
};
export const CAR_NOTES = {
    barge: 'One more heart', husky: 'One more heart', anvil: 'Two more hearts, but slow', flamingo: 'Fast', sundae: 'Bigger nitro tank', coyote: 'One more bomb', orchid: 'Big nitro tank', blackout: 'Fast, one more heart',
    racer: 'The fastest there is', hotrod: 'Quick, bigger nitro tank', monster: 'Two more hearts, but slow', delta: 'Quick, one more bomb', interceptor: 'Quick, one more heart',
};

export function perksOf(have = {}, car = 'wren') {
    const l = (id) => have[id] ?? 0, c = CARS[car] ?? {};
    return {
        city: { engine: (1 + l('engine') * 0.035) * (c.engine ?? 1), hearts: l('armour') + (c.hearts ?? 0), tank: (1 + l('tank') * 0.35) * (c.tank ?? 1), bombs: 1 + l('bombs') + (c.bombs ?? 0) },
        foot: { hearts: l('vest'), pick: 1 - l('picks') * 0.35, crack: 1 - l('picks') * 0.2, soft: 1 - l('shoes') * 0.32, bags: l('straps'), hush: l('hush') > 0, drill: 1 + l('drill') * 0.4 },
    };
}

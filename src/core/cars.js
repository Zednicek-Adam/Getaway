// The cars. Stats are per car; `trait` is the one thing only it can do.
// `unlock` names what puts it in the garage for good (see progress.js).
export const CARS = [
    { id: 'brick', speed: 3.35, tank: 100, armor: 3, trait: null, unlock: null },
    { id: 'cabbie', speed: 3.3, tank: 120, armor: 2, trait: 'fares', unlock: null },
    { id: 'vandal', speed: 3.65, tank: 75, armor: 2, trait: 'longNitro', unlock: 'city' },
    { id: 'bento', speed: 3.2, tank: 110, armor: 4, trait: 'magnet', unlock: 'docks' },
    { id: 'dresina', speed: 3.3, tank: 100, armor: 3, trait: 'rails', unlock: 'desert' },
    { id: 'madam', speed: 3.4, tank: 95, armor: 3, trait: 'quiet', unlock: 'snow' },
    { id: 'loaf', speed: 3.25, tank: 100, armor: 3, trait: 'crumbs', unlock: 'secret:loaf' },
    { id: 'visitor', speed: 3.5, tank: 140, armor: 1, trait: 'hover', unlock: 'secret:visitor' },
];

export const carById = (id) => CARS.find((c) => c.id === id) ?? CARS[0];

export const PAINTS = [
    { id: 'red', hex: 0xe2373f },
    { id: 'orange', hex: 0xf08a2c },
    { id: 'yellow', hex: 0xf4c531 },
    { id: 'mint', hex: 0x4fc99a },
    { id: 'sky', hex: 0x3f9fe8 },
    { id: 'violet', hex: 0x8a5ce0 },
    { id: 'bone', hex: 0xece4d2 },
    { id: 'ink', hex: 0x2b2d3f },
    { id: 'claret', hex: 0x8a1f45, unlock: 'stamps:5' },
    { id: 'glacier', hex: 0xb5ecff, unlock: 'stamps:10' },
    { id: 'gold', hex: 0xffc21f, unlock: 'terminus' },
    { id: 'phosphor', hex: 0x38ff8c, unlock: 'secret:konami' },
];

export const paintById = (id) => PAINTS.find((p) => p.id === id) ?? PAINTS[0];

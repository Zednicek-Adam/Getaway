// The nine districts, 21 x 21 cells each.
//
//   FROSTHILL   THE FOUNDRY   NEON STRIP
//   THE DOCKS   DOWNTOWN      SUNSET BEACH
//   OLD TOWN    THE GARDENS   DUSTBOWL
//
// rx, ry   place in the 3 x 3 grid
// key      the colour it has on the map [r, g, b] 0..1
export const REGIONS = [
    { id: 'old', name: 'Old Town', rx: 0, ry: 2, key: [0.78, 0.60, 0.38], weather: 'flurry' },
    { id: 'docks', name: 'The Docks', rx: 0, ry: 1, key: [0.42, 0.62, 0.62], weather: 'clear' },
    { id: 'frost', name: 'Frosthill', rx: 0, ry: 0, key: [0.62, 0.74, 0.84], weather: 'snow' },
    { id: 'foundry', name: 'The Foundry', rx: 1, ry: 0, key: [0.74, 0.44, 0.32], weather: 'clear' },
    { id: 'neon', name: 'Neon Strip', rx: 2, ry: 0, key: [0.70, 0.42, 0.58], weather: 'drizzle' },
    { id: 'beach', name: 'Sunset Beach', rx: 2, ry: 1, key: [0.80, 0.58, 0.46], weather: 'clear' },
    { id: 'desert', name: 'Dustbowl', rx: 2, ry: 2, key: [0.76, 0.66, 0.44], weather: 'clear' },
    { id: 'garden', name: 'The Gardens', rx: 1, ry: 2, key: [0.52, 0.66, 0.42], weather: 'flurry' },
    { id: 'downtown', name: 'Downtown', rx: 1, ry: 1, key: [0.68, 0.72, 0.76], weather: 'drizzle' },
];

export const REGION = Object.fromEntries(REGIONS.map((r, i) => [r.id, { ...r, i }]));
export const regionOfBlock = (bx, by) => REGIONS.findIndex((r) => r.rx === Math.floor(bx / 3) && r.ry === Math.floor(by / 3));

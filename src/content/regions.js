// The nine districts, 21 x 21 cells each.
//
//   FROSTHILL   THE FOUNDRY   NEON STRIP
//   THE DOCKS   DOWNTOWN      SUNSET BEACH
//   OLD TOWN    THE GARDENS   DUSTBOWL
//
// rx, ry   place in the 3 x 3 grid
// key      signature light colour [r, g, b] 0..1; the look, the UI accent and the music hang off it
export const REGIONS = [
    { id: 'old', name: 'OLD TOWN', rx: 0, ry: 2, key: [1.0, 0.70, 0.30], ambient: [0.105, 0.105, 0.20], weather: 'drizzle' },
    { id: 'docks', name: 'THE DOCKS', rx: 0, ry: 1, key: [0.25, 0.95, 0.80], ambient: [0.075, 0.12, 0.17], weather: 'fog' },
    { id: 'frost', name: 'FROSTHILL', rx: 0, ry: 0, key: [0.45, 0.80, 1.0], ambient: [0.13, 0.17, 0.30], weather: 'snow' },
    { id: 'foundry', name: 'THE FOUNDRY', rx: 1, ry: 0, key: [1.0, 0.36, 0.16], ambient: [0.13, 0.085, 0.12], weather: 'embers' },
    { id: 'neon', name: 'NEON STRIP', rx: 2, ry: 0, key: [1.0, 0.25, 0.75], ambient: [0.10, 0.07, 0.19], weather: 'rain' },
    { id: 'beach', name: 'SUNSET BEACH', rx: 2, ry: 1, key: [1.0, 0.52, 0.42], ambient: [0.21, 0.11, 0.22], weather: 'clear' },
    { id: 'desert', name: 'DUSTBOWL', rx: 2, ry: 2, key: [1.0, 0.80, 0.35], ambient: [0.17, 0.12, 0.15], weather: 'dust' },
    { id: 'garden', name: 'THE GARDENS', rx: 1, ry: 2, key: [0.55, 1.0, 0.40], ambient: [0.075, 0.13, 0.14], weather: 'fireflies' },
    { id: 'downtown', name: 'DOWNTOWN', rx: 1, ry: 1, key: [0.80, 0.90, 1.0], ambient: [0.085, 0.10, 0.19], weather: 'storm' },
];

export const REGION = Object.fromEntries(REGIONS.map((r, i) => [r.id, { ...r, i }]));
export const regionOfBlock = (bx, by) => REGIONS.findIndex((r) => r.rx === Math.floor(bx / 3) && r.ry === Math.floor(by / 3));

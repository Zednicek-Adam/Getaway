// Pieces that more than one script is cut from. Steps are listed in src/cinema/steps.js.
import { REGIONS } from '../regions.js';

const SUBSTATION = Object.fromEntries(REGIONS.map((r) => [r.id, r.id === 'downtown' ? 'voss_tower' : `${r.id}_substation`]));

// From above: the substation comes on, and its light runs out through the streets
export const above = (region, { from = 0.95, to = 0.55, dx = 0, dy = 0, time = 4.6 } = {}) => {
    const at = { see: SUBSTATION[region] };
    return [
        { bars: 1, time: 0.3 },
        { fade: { amount: 1, time: 0.3 } },
        { dark: region, from: at },
        { cam: { from: at, at, dx, dy, fromZoom: from, zoom: to, time: time + 1.4, ease: 'film' }, go: true },
        { fade: { amount: 0, time: 0.5 } },
        { wait: 0.35 },
        { sfx: 'power' },
        { shake: 0.55, time: 0.8 },
        { flash: 0.3, time: 0.4 },
        { power: region, from: at },
        { wait: time - 1.15 },
    ];
};

// Across the water: one more part of the city shines
export const across = (n, { time = 3.4, ...params } = {}) => [
    { scene: 'skyline', params: { lit: n, from: n - 1, at: 0.7, ...params }, melt: 0.8 },
    { wait: 0.7 },
    { sfx: 'tink' },
    { wait: time - 0.7 },
];

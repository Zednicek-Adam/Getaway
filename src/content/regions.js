// The nine regions, 3 x 3 blocks each, in the order the story visits them:
// clockwise round the edge of the city from the south-west, then the middle.
//
//   FROSTHILL   THE FOUNDRY   NEON STRIP
//   THE DOCKS   DOWNTOWN      SUNSET BEACH
//   OLD TOWN    THE GARDENS   DUSTBOWL
//
// rx, ry   place in the 3 x 3 grid of regions
// story    the blocks whose jobs carry the story, in order; the last one holds
//          the region's substation (its finale). Each touches the one before.
// side     blocks with a job you can skip
// key      signature light colour [r, g, b] 0..1; the look, the UI accent and
//          the music all hang off it
// teaches  the one new thing this region adds to what you can do
export const REGIONS = [
    {
        id: 'old', name: 'OLD TOWN', rx: 0, ry: 2, contact: 'moss', key: [1.0, 0.70, 0.30], teaches: 'drive, boost, lose the police',
        story: [[1, 8], [1, 7], [2, 7], [2, 6], [1, 6]], side: [[0, 8], [0, 7], [0, 6], [2, 8]],
        kinds: ['townhouse', 'brickflats', 'cafe', 'shop', 'chapel', 'cinema'], ambient: [0.105, 0.105, 0.20], weather: 'drizzle',
    },
    {
        id: 'docks', name: 'THE DOCKS', rx: 0, ry: 1, contact: 'pearl', key: [0.25, 0.95, 0.80], teaches: 'lights off to hide',
        story: [[1, 5], [0, 5], [0, 4], [1, 4], [1, 3]], side: [[2, 5], [2, 4], [2, 3], [0, 3]],
        kinds: ['container', 'containerstack', 'warehouse', 'boathouse', 'fishmarket', 'customs'], ambient: [0.075, 0.12, 0.17], weather: 'fog',
    },
    {
        id: 'frost', name: 'FROSTHILL', rx: 0, ry: 0, contact: 'otto', key: [0.45, 0.80, 1.0], teaches: 'sliding on ice, towing',
        story: [[1, 2], [0, 2], [0, 1], [1, 1], [2, 1]], side: [[2, 2], [0, 0], [1, 0], [2, 0]],
        kinds: ['chalet', 'lodge', 'cabin', 'skishop', 'observatory', 'icehouse'], ambient: [0.13, 0.17, 0.30], weather: 'snow',
    },
    {
        id: 'foundry', name: 'THE FOUNDRY', rx: 1, ry: 0, contact: 'ida', key: [1.0, 0.36, 0.16], teaches: 'the pulse',
        story: [[3, 1], [3, 0], [4, 0], [4, 1], [5, 1]], side: [[3, 2], [4, 2], [5, 2], [5, 0]],
        kinds: ['mill', 'furnace', 'stacks', 'brickworks', 'office', 'silo'], ambient: [0.13, 0.085, 0.12], weather: 'embers',
    },
    {
        id: 'neon', name: 'NEON STRIP', rx: 2, ry: 0, contact: 'vivi', key: [1.0, 0.25, 0.75], teaches: 'racing',
        story: [[6, 1], [6, 0], [7, 0], [7, 1], [7, 2]], side: [[8, 0], [8, 1], [8, 2], [6, 2]],
        kinds: ['casino', 'hotel', 'club', 'arcade', 'motel', 'diner'], ambient: [0.10, 0.07, 0.19], weather: 'rain',
    },
    {
        id: 'beach', name: 'SUNSET BEACH', rx: 2, ry: 1, contact: 'sol', key: [1.0, 0.52, 0.42], teaches: 'jumps',
        story: [[7, 3], [8, 3], [8, 4], [7, 4], [7, 5]], side: [[6, 3], [6, 4], [6, 5], [8, 5]],
        kinds: ['deco', 'beachhouse', 'surfshop', 'icecream', 'aquarium', 'hotel'], ambient: [0.21, 0.11, 0.22], weather: 'clear',
    },
    {
        id: 'desert', name: 'DUSTBOWL', rx: 2, ry: 2, contact: 'hank', key: [1.0, 0.80, 0.35], teaches: 'convoys and heavy trucks',
        story: [[7, 6], [8, 6], [8, 7], [7, 7], [6, 7]], side: [[6, 6], [8, 8], [7, 8], [6, 8]],
        kinds: ['motel', 'gasstation', 'trailer', 'hangar', 'saloon', 'refinery'], ambient: [0.17, 0.12, 0.15], weather: 'dust',
    },
    {
        id: 'garden', name: 'THE GARDENS', rx: 1, ry: 2, contact: 'fern', key: [0.55, 1.0, 0.40], teaches: 'sneaking past guards',
        story: [[5, 7], [5, 8], [4, 8], [4, 7], [4, 6]], side: [[3, 8], [3, 7], [3, 6], [5, 6]],
        kinds: ['greenhouse', 'villa', 'mansion', 'museum', 'pavilion', 'gatehouse'], ambient: [0.075, 0.13, 0.14], weather: 'fireflies',
    },
    {
        id: 'downtown', name: 'DOWNTOWN', rx: 1, ry: 1, contact: 'june', key: [0.80, 0.90, 1.0], teaches: 'everything at once',
        story: [[4, 5], [3, 5], [3, 4], [3, 3], [4, 3], [4, 4]], side: [[5, 3], [5, 4], [5, 5]],
        kinds: ['skyscraper', 'glasstower', 'bank', 'plazahq', 'parkinghouse', 'metro'], ambient: [0.085, 0.10, 0.19], weather: 'storm',
    },
];

export const regionOfBlock = (bx, by) => REGIONS.findIndex((r) => r.rx === Math.floor(bx / 3) && r.ry === Math.floor(by / 3));

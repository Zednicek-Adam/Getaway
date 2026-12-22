// The five stops on the Vane Line. `gen` shapes the street plan (mapgen.js),
// `rules` changes how the place plays (world.js), `look` is read by the
// renderer. Names and flavour text live in i18n.js under region.<id>.

export const REGIONS = [
    {
        id: 'city',
        gen: { gap: [4, 6], drop: 0.2, bump: 0.08 },
        rules: { civilians: 9, coins: 44 },
        look: {
            sky: 0x141230, fog: 0x1b1840, fogNear: 26, fogFar: 60, night: 1,
            sun: 0x9fb0ff, sunPower: 0.95, sunDir: [-0.55, 1, 0.45], ambSky: 0x6a6cc0, ambGround: 0x3a2a50, amb: 1.05,
            land: '#3b3a4e', landAlt: '#454459', road: '#2b2b3a', roadAlt: '#30303f', line: '#e8c860', walk: '#6b6a80', walkEdge: '#8886a0',
            lamp: '#ffb765', weather: 'rain', tint: [1.0, 0.98, 1.1],
        },
    },
    {
        id: 'docks',
        gen: { gap: [5, 7], drop: 0.18, bump: 0.05, canal: true, sea: true },
        rules: { civilians: 6, coins: 40, drawbridges: true },
        look: {
            sky: 0xe8a07a, fog: 0xe6a98c, fogNear: 24, fogFar: 56, night: 0.35,
            sun: 0xffc08a, sunPower: 2.3, sunDir: [-0.9, 0.75, 0.35], ambSky: 0xd8a8c8, ambGround: 0x4a5a78, amb: 1.25,
            land: '#6f7d7c', landAlt: '#788786', road: '#4a5058', roadAlt: '#50565e', line: '#f2e6c0', walk: '#98a39c', walkEdge: '#b9c2b6',
            lamp: '#ffd08a', water: 0x2f7f92, weather: 'mist', tint: [1.05, 0.99, 0.97],
        },
    },
    {
        id: 'desert',
        gen: { gap: [6, 8], drop: 0.14, bump: 0.55 },
        rules: { civilians: 4, coins: 40, dustDevils: 2, storms: true },
        look: {
            sky: 0xf6c98a, fog: 0xf2c086, fogNear: 30, fogFar: 70, night: 0,
            sun: 0xfff0c8, sunPower: 3.0, sunDir: [0.75, 1, 0.3], ambSky: 0xffd8a8, ambGround: 0xb06a48, amb: 1.1,
            land: '#d99a5b', landAlt: '#e2a868', road: '#7d6258', roadAlt: '#846a5f', line: '#f6e3b0', walk: '#c4854c', walkEdge: '#b87842',
            lamp: '#ffe0a0', weather: 'dust', tint: [1.05, 1.0, 0.94],
        },
    },
    {
        id: 'snow',
        gen: { gap: [5, 8], drop: 0.16, bump: 0.35 },
        rules: { civilians: 4, coins: 40, ice: 0.42 },
        look: {
            sky: 0x9fc0e0, fog: 0xb4cde6, fogNear: 22, fogFar: 54, night: 0.25,
            sun: 0xffe2c4, sunPower: 2.0, sunDir: [-0.7, 0.8, -0.35], ambSky: 0xb8d4ff, ambGround: 0x6878a8, amb: 1.35,
            land: '#dfe9f5', landAlt: '#eef4fb', road: '#6a7488', roadAlt: '#717b90', line: '#f4f8ff', walk: '#c3d2e6', walkEdge: '#aebfd8',
            lamp: '#ffc880', weather: 'snow', tint: [0.98, 1.0, 1.06],
        },
    },
    {
        id: 'terminus',
        gen: { gap: [4, 6], drop: 0.12, bump: 0.0 },
        rules: { civilians: 5, coins: 46, searchlights: 3, starBonus: 1 },
        look: {
            sky: 0x4a1a38, fog: 0x64243c, fogNear: 26, fogFar: 60, night: 0.8,
            sun: 0xff9a66, sunPower: 1.7, sunDir: [0.85, 0.7, 0.4], ambSky: 0xb06a9a, ambGround: 0x5a2a34, amb: 1.15,
            land: '#5c4650', landAlt: '#66505a', road: '#352c3a', roadAlt: '#3b3240', line: '#ffcf5a', walk: '#a8895c', walkEdge: '#d8b46a',
            lamp: '#ffd23c', weather: 'embers', tint: [1.08, 0.98, 0.98],
        },
    },
];

export const regionById = (id) => REGIONS.find((r) => r.id === id) ?? REGIONS[0];
export const regionIndex = (id) => Math.max(0, REGIONS.findIndex((r) => r.id === id));

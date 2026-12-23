// Paint jobs you can win. A job's reward {paint: id} names one of these.
export const PAINTS = [
    { id: 'factory', name: 'As it came' },                      // the car's own colours
    { id: 'mint', name: 'Mint', color1: '#7fd8b4', color2: '#fbf3df' },
    { id: 'midnight', name: 'Midnight', color1: '#2b3566', color2: '#c9d6f2' },
    { id: 'custard', name: 'Custard', color1: '#f2cf6b', color2: '#8a4b2a' },
    { id: 'cherry', name: 'Cherry', color1: '#b3203a', color2: '#fbe9dc' },
    { id: 'seafoam', name: 'Seafoam', color1: '#58c7c0', color2: '#f4f0e2' },
    { id: 'buoy', name: 'Buoy', color1: '#f0632e', color2: '#fbfbfb' },
    { id: 'glacier', name: 'Glacier', color1: '#9fd4f2', color2: '#ffffff' },
    { id: 'pine', name: 'Pine', color1: '#2f6b4a', color2: '#efe4c4' },
    { id: 'molten', name: 'Molten', color1: '#e8481f', color2: '#ffc93f' },
    { id: 'soot', name: 'Soot', color1: '#45464f', color2: '#e65a2f' },
    { id: 'jackpot', name: 'Jackpot', color1: '#f04fa6', color2: '#54e6f2' },
    { id: 'velvet', name: 'Velvet', color1: '#6a3fb0', color2: '#ffcf5c' },
    { id: 'sherbet', name: 'Sherbet', color1: '#ff9c7d', color2: '#fff0c8' },
    { id: 'lagoon', name: 'Lagoon', color1: '#2ea7c9', color2: '#ffe08a' },
    { id: 'rust', name: 'Honest rust', color1: '#a5562f', color2: '#6f8f8c' },
    { id: 'mirage', name: 'Mirage', color1: '#e3b566', color2: '#c04a3a' },
    { id: 'orchidea', name: 'Orchid', color1: '#c78bea', color2: '#eaffd9' },
    { id: 'moss', name: 'Moss', color1: '#7ea648', color2: '#f7efcf' },
    { id: 'chrome', name: 'Chrome', color1: '#c9d3e0', color2: '#5f6f8a' },
    { id: 'gold', name: 'The good stuff', color1: '#f0b93a', color2: '#fff4cc' },
];
export const PAINT = Object.fromEntries(PAINTS.map((p) => [p.id, p]));

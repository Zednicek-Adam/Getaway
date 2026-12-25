// Act two: twelve years.
export const ACT2 = [
    {
        id: 'prison', title: 'Twelve years', steps: [
            { film: 'sentence' },
            { flag: 'prison' }, { flag: 'hideout' },
            { place: 'prison' },
            { heist: 'prison', stars: 0, look: 'dan_prison' },
            { open: ['desert', 'beach', 'garden'] },
            { car: 'bus' },
            { lose: 4, text: 'Lose them. In a bus', tip: 'It is slow, but it can take a beating. Mind the nitro.', say: ['dispatch', 'All cars. He has taken the visitors\' bus. Yes. The bus.'] },
            { drive: 'hideout', text: "Hide the bus in Moss's lock-up", clean: true, say: ['moss', 'The key is where I always leave it. So is your car. I ran the engine on Sundays.'] },
            { car: null },
            { give: { up: 'drill' } },
            { toast: 'Your old drill bits. Vaults open faster' },
        ],
    },
    {
        id: 'motel', title: 'Room nine', start: 'home', hook: 'Go home', steps: [
            { film: 'empty' },
            { drive: 'motel', text: 'Find them at the motel', say: ['moss', 'They live at the motel, out in the Dustbowl. Room nine. There is a man in a car outside, so go round the back.'] },
            { film: 'motel' },
            { flag: 'villa' },
            { drive: 'garage', text: 'Ask Moss about Frank', talk: [[3, 'dan', 'Two and a half tickets.']] },
            { bark: ['moss', 'Frank? He has a house by the sea now. White, with a pool. He told everybody it was an inheritance.'] },
        ],
    },
    {
        id: 'frank', title: 'Your share', start: 'villa', hook: 'Frank has a house by the sea', steps: [
            { heist: 'villa', stars: 1 },
            { ram: 1, van: { kind: 'sport', hp: 5, speed: 0.92, flee: true, value: 0, drops: 6 }, label: 'Frank', text: 'Stop Frank', timer: 120, late: 'He got away.', tip: 'He turns away from you. Come at him from in front, or leave nails in his way.', say: ['frank', 'Dan! Dan, we can talk about this!'] },
            { film: 'frank' },
            { stars: 0 },
            { open: ['downtown'] },
            { flag: 'mansion' },
        ],
    },
];

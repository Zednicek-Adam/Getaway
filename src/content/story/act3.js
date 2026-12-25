// Act three: the 23:40.
export const ACT3 = [
    {
        id: 'mail', title: 'The night mail', start: 'garage', hook: 'It is Friday. Moss is waiting with the engine on', steps: [
            { bark: ['moss', 'The mail goes at ten, theirs goes at 23:40. That leaves you no time to be clever.'] },
            { drive: 'station', text: 'Catch the night mail at Central Station', timer: 45, late: 'The mail train left without you.', tip: 'Follow the dashes, and keep the nitro for the long streets.' },
            { heist: 'train' },
            { place: 'bank_desert' },
            { music: 'finale' },
            { stars: 5, floor: 4 },
            { drive: 'station', text: 'The 23:40 to the north', timer: 60, late: 'The train has gone.', tip: 'They will not stop. Do not fight them. Turn, and keep turning.', say: ['moss', 'I brought your car round. Go. Just go.'], talk: [[10, 'hale', 'Dan. This is Hale. I know where you are going.'], [20, 'hale', 'I have a daughter too. Drive carefully.']] },
            { stars: 0 },
            { music: null },
            { film: 'platform' },
        ],
    },
    {
        id: 'after', title: null, steps: [
            { quiet: true },
            { film: 'release' },
            { sun: 1 },
            { car: 'estate' },
            { place: 'prison' },
            { pace: 0.72 },
            { music: 'dawn' },
            { drive: 'home', text: 'Drive home', talk: [
                [2.5, 'ellie', 'You can go faster than this, you know.'], [7, 'dan', 'I know.'],
                [11, 'ellie', 'We got the flat back. Two jobs and six years. Mum has a paper that says paid.'], [19, 'dan', 'Paid.'],
                [22.5, 'ellie', 'She put it on the fridge.'], [28, 'ellie', 'Joe comes on Sundays. He brings his girls. He says you cut the nicest line he ever saw.'],
                [37, 'ellie', 'What are you going to do now?'], [41, 'dan', 'Doors. Somebody always needs a door.'],
            ] },
            { film: 'home' },
            { music: null }, { sun: null }, { pace: 1 }, { car: null }, { quiet: false },
        ],
    },
];

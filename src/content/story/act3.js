// Act three: the whole city's rent.
export const ACT3 = [
    {
        id: 'garden', title: 'THE COLLECTOR', start: 'mansion', hook: 'Voss is at the opera tonight', steps: [
            { say: [
                ['otto', 'He built a private vault next to his bed. Men like that sleep badly.'],
                ['ray', 'I need one piece of paper.'],
            ] },
            { heist: 'mansion', stars: 3 },
            { lose: 4, text: 'Lose the police' },
            { drive: 'bakery', text: "Meet June at Nino's", clean: true },
            { say: [
                ['june', 'Ray. This says "copy".', 'worried'],
                ['ray', 'Where is the real one?'],
                ['rook', 'At the top of his tower. With all the others.'],
                ['june', 'Captain!', 'worried'],
                ['rook', 'My house is in there too. I looked it up. Eleven years I have been paying him.', 'angry'],
                ['rook', 'I never saw you tonight. Do not make it easy to see you tomorrow.'],
            ] },
        ],
    },
    {
        id: 'dark', title: 'LIGHTS OUT', start: 'hideout', hook: 'Everybody is in the shed', steps: [
            { say: [
                ['ida', 'The tower has forty cameras, twelve guards on every floor, and a lift that calls the police.'],
                ['ida', 'All of it runs on electricity.', 'happy'],
                ['vivi', 'Three substations. They back each other up, so you have to be quick.'],
                ['ray', 'How quick?'],
                ['vivi', 'Bus driver on his last round quick.', 'happy'],
            ] },
            { flag: 'power_foundry' }, { flag: 'power_neon' }, { flag: 'power_beach' },
            { drive: 'power_foundry', text: 'Cut the power: Foundry', timer: 20, late: 'They noticed.' },
            { power: { foundry: 0, frost: 0 } },
            { bark: ['ida', 'One! They are looking for the switch.', 'happy'] },
            { stars: 2, floor: 1 },
            { drive: 'power_neon', text: 'Cut the power: Neon Strip', timer: 30, late: 'The foundry is back on.', tip: 'The police will not stop. Drop bombs in narrow streets.' },
            { power: { neon: 0 } },
            { bark: ['vivi', 'The Strip is dark. I have never seen the stars from here.', 'happy'] },
            { stars: 3, floor: 2 },
            { drive: 'power_beach', text: 'Cut the power: Sunset Beach', timer: 30, late: 'The Strip is back on.', tip: 'The police will not stop. Drop bombs in narrow streets.' },
            { power: { beach: 0, desert: 0, garden: 0, docks: 0, old: 0, downtown: 0 } },
            { film: 'dark' },
            { stars: 0 },
        ],
    },
    {
        id: 'tower', title: 'VOSS TOWER', start: 'tower', hook: 'Only the tower still has light', steps: [
            { say: [
                ['otto', 'His own generator. Of course.'],
                ['ray', 'Then I take the stairs.'],
                ['june', 'Ray. Whatever happens up there, the soup is on.', 'worried'],
            ] },
            { heist: 'tower_1', stars: 0 },
            { heist: 'tower_2', stars: 0 },
            { heist: 'tower_3', stars: 0 },
            { survive: 45, stars: 5, text: 'Stay alive until Rook can help', tip: 'Do not stop. Corners and bombs.', say: ['voss', 'Every car! Every car I own! After him!', 'angry'] },
            { bark: ['rook', 'All cars, this is Rook. He went north. I saw him. North.', 'happy'] },
            { stars: 0 },
            { drive: 'home', text: 'Take the deeds home', clean: true },
        ],
    },
    {
        id: 'last', title: 'LAST STOP', steps: [
            { power: { old: 1, docks: 1, frost: 1, foundry: 1, neon: 1, beach: 1, desert: 1, garden: 1, downtown: 1 } },
            { film: 'ending' },
            { give: { car: 'blackout' } },
            { give: { car: 'bus' } },
            { prize: { small: 'It is yours', name: 'The number nine', text: 'The city is open, and there are banks you have not seen from inside.', car: 'bus' } },
        ],
    },
];

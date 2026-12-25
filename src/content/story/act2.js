// Act two: inside, and out again.
export const ACT2 = [
    {
        id: 'prison', title: 'NUMBER NINE AGAIN', steps: [
            { film: 'gates' },
            { flag: 'prison' },
            { flag: 'hideout' },
            { place: 'prison' },
            { heist: 'prison', stars: 0, look: 'ray_prison' },
            { open: ['desert', 'beach'] },
            { car: 'bus' },
            { film: 'bus' },
            { bark: ['otto', 'There is a shed in the foundry district. Ida owes me a door.'] },
            { lose: 4, text: 'Lose them. In a bus', tip: 'It is slow, but it has more hearts. Mind the nitro.', say: ['dispatch', 'All cars. It is... it is the number nine.', 'worried'] },
            { drive: 'hideout', text: 'Hide the bus in the shed', clean: true },
            { say: [
                ['ida', 'Otto. You said you would bring wine.'],
                ['otto', 'I brought a bus driver.', 'happy'],
                ['ida', 'Can he hold a torch?'],
                ['ray', 'I can hold a bus.'],
            ] },
            { car: null },
            { give: { up: 'drill' } },
            { toast: "Ida's drill bits are yours" },
        ],
    },
    {
        id: 'debt', title: 'OLD FRIENDS', start: 'hideout', hook: 'Otto and Ida are waiting in the shed', steps: [
            { say: [
                ['june', 'Ray? They put a fence round the street. Nino is baking through it.', 'worried'],
                ['ray', 'How long?'],
                ['june', 'Two weeks.'],
                ['otto', 'Everything Voss owes and owns is in one book. It travels on the night mail, so nobody can find it.'],
                ['otto', 'We are going to find it.', 'happy'],
            ] },
            { open: ['downtown'] },
            { drive: 'station', text: 'Catch the night mail at Central Station', timer: 20, late: 'The train left without you.', tip: 'Follow the gold line, and keep the nitro for the long streets.' },
            { heist: 'train', stars: 2 },
            { lose: 3, text: 'Lose the police' },
            { drive: 'hideout', text: 'Bring the ledger to Otto', clean: true },
            { say: [
                ['otto', 'Here. "To V., for one bus driver, fifty thousand."'],
                ['ray', 'Vince.', 'angry'],
                ['otto', 'And here is the address. He is not even hiding.'],
            ] },
            { flag: 'villa' },
        ],
    },
    {
        id: 'vince', title: 'NOTHING PERSONAL', start: 'villa', hook: 'Vince has a new house by the sea', steps: [
            { say: [
                ['vivi', 'Pool, piano, four guards. All that for selling you.', 'angry'],
                ['ray', 'I only want to talk to him.'],
            ] },
            { heist: 'villa', stars: 1 },
            { ram: 1, van: { kind: 'flamingo', hp: 5, speed: 0.92, flee: true, value: 0, drops: 6 }, label: 'VINCE', text: 'Stop Vince', timer: 110, late: 'He got away.', tip: 'He turns away from you. Come from in front, or leave a bomb in his way.', say: ['sol', 'Ray! We can split it! Seventy thirty!', 'worried'] },
            { say: [
                ['sol', 'All right! All right. The deeds to your street. He keeps them at home, behind the fireplace.', 'worried'],
                ['ray', 'Out of the car, Vince.'],
                ['sol', 'You are going to leave me here?', 'worried'],
                ['ray', 'The number nine stops here. Twice an hour.', 'happy'],
            ] },
            { earn: 2500 },
            { flag: 'mansion' },
            { open: ['garden'] },
        ],
    },
];

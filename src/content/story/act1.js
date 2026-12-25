// Act one: overtime.
export const ACT1 = [
    {
        id: 'night', title: 'Night shift', steps: [
            { quiet: true },
            { film: 'gate' },
            { drive: 'home', text: 'Drive home', talk: [[2.5, 'dan', 'Eight weeks of driving about until six, so that nobody asks.'], [9, 'dan', 'Same as always. That is all I have to say. Same as always.']] },
            { film: 'supper' },
            { drive: 'garage', text: "Drive to Moss's garage", say: ['dan', 'Moss is still up. Moss is always up.'] },
            { film: 'hinge' },
            { collect: 8, what: 'coin', text: 'Scrape together enough for the shop', hint: 'fast', say: ['dan', 'People drop money and never notice. I used to be one of them.'] },
            { drive: 'bakery', text: 'Get something to eat for Ellie' },
            { film: 'shop' },
            { drive: 'bank_old', text: 'Stop in front of the savings bank', say: ['dan', 'I only want to look at the hinge.'] },
            { heist: 'bank_old', stars: 1 },
            { quiet: false },
            { lose: 1, text: 'Lose the police', say: ['dispatch', 'Mill Street, the savings bank. The alarm says the door is open. It is not broken. It is open.'], tip: 'Turn corners until they cannot see you.' },
            { drive: 'home', text: 'Go home', clean: true, say: ['dan', 'Milk first. Oranges. She likes the ones that are hard to peel.'] },
            { film: 'overtime' },
            { pay: 300, to: 'the rent' },
        ],
    },
    {
        id: 'school', title: 'Half past seven', start: 'home', hook: 'Ellie needs a lift to school', steps: [
            { open: ['docks', 'frost'] },
            { film: 'schoolrun' },
            { drive: 'lodge', text: 'Get Ellie to school before the bell', timer: 45, late: 'The bell has gone.', tip: 'Follow the dashes, and keep the nitro for the long streets.', talk: [[4, 'ellie', 'Mrs Lowe says late is a choice.'], [12, 'dan', 'Mrs Lowe has a newer car.'], [20, 'ellie', 'You can go through that one. It was nearly green.']] },
            { bark: ['ellie', 'Will you be there on Thursday? I will be nine.'] },
            { drive: 'pier', text: 'Meet the man who asked about you', hint: 'map', say: ['moss', 'A man called Frank was here. Good coat. He is at the Anchor, down by the harbour.'] },
            { film: 'anchor' },
        ],
    },
    {
        id: 'harbour', title: 'Cold work', start: 'pier', hook: 'Frank is waiting at the Anchor', steps: [
            { drive: 'bank_docks', text: 'Stop at the harbour branch', say: ['frank', 'One camera, one desk with screens in the back. Turn the screens off and nobody was ever there.'] },
            { heist: 'bank_docks', stars: 2 },
            { lose: 3, text: 'Lose the police', hint: 'bomb', say: ['dispatch', 'Harbour branch. We need an ambulance. One of the guards is down, it is his heart.'] },
            { film: 'joe' },
            { drive: 'home', text: 'Go home', clean: true, talk: [[3, 'dan', 'Two girls. He has two girls.']] },
            { pay: 900, to: 'three months of rent' },
        ],
    },
    {
        id: 'closing', title: 'Closing time', start: 'pier', hook: 'Frank wants to see you. Today of all days', steps: [
            { film: 'gun' },
            { give: { gun: true } },
            { drive: 'bank_frost', text: 'Stop at the bank in Frosthill', say: ['dan', 'In at five, out at ten past. Home at six.'] },
            { heist: 'bank_frost', stars: 3 },
            { film: 'purse' },
            { lose: 4, text: 'Lose the police', say: ['hale', 'All cars, this is Hale. He has a gun, and he does not want to use it. Remember both of those.'], tip: 'Nails, tunnels and corners. Or pay for a new colour at a respray shop.' },
            { drive: 'home', text: 'Go home. You are late', clean: true, talk: [[3, 'dan', 'Six o\'clock. I said six o\'clock.']] },
            { film: 'birthday' },
            { open: ['foundry'] },
        ],
    },
    {
        id: 'vans', title: 'How much is enough', start: 'garage', hook: 'Moss has heard something', steps: [
            { film: 'vans' },
            { weather: 'rain' },
            { ram: 3, at: 1, van: { kind: 'cashvan', hp: 3, speed: 0.62, value: 200, drops: 5 }, label: 'Van', text: 'Ram the cash vans', hint: 'fast', tip: 'Nitro first, then the van. Nails work too.' },
            { bark: ['hale', 'It is the same man. He goes for the door every time, even when it is moving.'] },
            { lose: 3, text: 'Lose the police' },
            { weather: null },
            { drive: 'home', text: 'Go home', clean: true, talk: [[3, 'dan', 'The kitchen light is on. It is four in the morning.']] },
            { film: 'lunchbox' },
            { open: ['neon'] },
        ],
    },
    {
        id: 'sunday', title: 'One more', start: 'casino', hook: 'Frank says this is the last one', steps: [
            { film: 'sunday' },
            { heist: 'casino', stars: 5 },
            { lose: 5, text: 'Get away', say: ['frank', 'Dan? Dan, listen. It was going to be somebody.'], tip: 'Do not stop. Nails in narrow streets, and tunnels.' },
            { drive: 'home', text: 'Go home', clean: true, talk: [[3, 'dan', 'They know my name. They have known it all night.'], [9, 'dan', 'I promised her I would be at the table.']] },
            { film: 'arrest' },
        ],
    },
];

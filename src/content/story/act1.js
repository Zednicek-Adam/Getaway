// Act one: broke.
export const ACT1 = [
    {
        id: 'rent', title: 'THE RENT', steps: [
            { quiet: true },
            { drive: 'garage', text: "Drive to Moss's garage", say: ['june', 'Go and see Moss. He owes you a favour.'] },
            { say: [
                ['moss', 'Rent, is it? I can\'t lend you money. I can lend you the car.', 'happy'],
                ['moss', 'It runs. Don\'t ask on what.'],
            ] },
            { collect: 8, what: 'coin', text: 'Pick up the loose change', hint: 'fast', say: ['moss', 'Half this town has holes in its pockets. It could be lying in any street.'] },
            { bark: ['ray', 'Forty more years of this and we can pay the rent.', 'worried'] },
            { drive: 'bank_old', text: 'Stop at the bank', say: ['moss', 'There is a quicker way. One guard, one camera, one safe. Stop in front.'] },
            { say: [
                ['ray', 'I drive buses, Moss.', 'worried'],
                ['moss', 'Then you know how to wait until somebody turns his back.'],
            ] },
            { heist: 'bank_old', stars: 1 },
            { quiet: false },
            { lose: 1, text: 'Lose the police', say: ['moss', 'Somebody called it in! Turn corners until they can\'t see you.', 'worried'] },
            { drive: 'home', text: 'Take it home to June', clean: true },
            { say: [
                ['june', 'Where did you get this?', 'worried'],
                ['ray', 'From the bank.'],
                ['june', 'They gave you a loan?', 'happy'],
            ] },
            { pay: 300, to: 'the rent' },
        ],
    },
    {
        id: 'street', title: "EVERYBODY'S RENT", start: 'home', hook: 'June has another letter', steps: [
            { say: [
                ['june', 'It is not only us. The whole street got one.', 'worried'],
                ['june', 'Five thousand by the end of the month, or he sends the bulldozers.'],
                ['ray', 'Who has five thousand?'],
                ['june', 'Voss does.', 'angry'],
            ] },
            { drive: 'bakery', text: 'Ask Nino at the bakery' },
            { say: [
                ['nino', 'Money? I have bread. I can pay in bread.', 'worried'],
                ['nino', 'If you get it to people while it is warm, that is something.'],
            ] },
            { tour: ['garage', 'bank_old', 'home', 'garage', 'bakery'], text: 'Deliver the bread while it is warm', timer: 46, late: 'The bread went cold.', tip: 'Hold SPACE on the long streets.', say: ['nino', 'Go, go! It is losing its crunch!'] },
            { earn: 120 },
            { say: [
                ['nino', 'A lady called for you. She sounded like a boat.'],
                ['pearl', 'Ray, is it? You opened something of Voss\'s. He has a bigger one down here by the water.', 'happy'],
            ] },
            { open: ['docks'] },
            { drive: 'pier', text: "Find Pearl's bar at the harbour", hint: 'map' },
            { say: [
                ['pearl', 'You walk like a bus driver.'],
                ['ray', 'Eleven years.'],
                ['pearl', 'Good. Nobody looks at bus drivers. Come back when you are ready to work.', 'happy'],
            ] },
        ],
    },
    {
        id: 'docks', title: 'THE NIGHT SHIFT', start: 'pier', hook: 'Pearl has work for you', steps: [
            { say: [
                ['pearl', 'The harbour branch. Two men, one camera, and a vault the size of a cow.'],
                ['pearl', 'A drill opens it. Drills are loud, and they jam. Stay near it.'],
                ['ray', 'And the camera?'],
                ['pearl', 'There is a desk with screens in the back. Be nice to it.', 'happy'],
            ] },
            { drive: 'bank_docks', text: 'Stop at the harbour bank' },
            { heist: 'bank_docks', stars: 2 },
            { lose: 3, text: 'Lose the police', hint: 'bomb', say: ['dispatch', 'All cars. A small red car, driven like a bus.'] },
            { drive: 'garage', text: 'Bring the money to Moss', clean: true },
            { say: [
                ['moss', 'Ray. That is more money than I have seen with my glasses on.', 'happy'],
                ['moss', 'Spend some here. Better engine, better picks. You will need both.'],
            ] },
            { bark: ['rook', 'Doyle. I drove to school on your bus. Do not make me catch you.'] },
            { open: ['frost'] },
        ],
    },
    {
        id: 'noon', title: 'HIGH NOON', start: 'lodge', hook: 'Somebody is asking for you in Frosthill', steps: [
            { say: [
                ['sol', 'You are the bus driver! Vince. Big fan.', 'happy'],
                ['sol', 'You work at night. Why? At noon the vault is already open, and they serve coffee.'],
                ['ray', 'At noon there are people.', 'worried'],
                ['sol', 'People lie down if you ask properly. Here. It is mostly for waving.'],
            ] },
            { give: { gun: true } },
            { drive: 'bank_frost', text: 'Stop at the bank in Frosthill' },
            { heist: 'bank_frost', stars: 3, look: 'ray' },
            { lose: 4, text: 'Lose the police', say: ['sol', 'Ha! They sent everybody! I am honoured!', 'happy'], tip: 'Bombs, tunnels, and corners. Or pay for a new colour at a respray shop.' },
            { drive: 'lodge', text: 'Back to Vince', clean: true },
            { say: [
                ['sol', 'Beautiful. Nobody hurt, everybody poorer.', 'happy'],
                ['sol', 'One day we do a big one, you and me. The kind you only do once.'],
            ] },
            { open: ['foundry'] },
        ],
    },
    {
        id: 'truck', title: 'CASH ON WHEELS', start: 'garage', hook: 'Moss heard something on the radio', steps: [
            { say: [
                ['moss', 'You scared him, Ray. Voss is moving the money out of the banks. By truck.', 'happy'],
                ['ray', 'What stops a truck?'],
                ['moss', 'You do. Hit it from behind with the nitro on. Three or four times.'],
            ] },
            { weather: 'rain' },
            { ram: 3, at: 1, van: { kind: 'vosstruck', hp: 3, speed: 0.62, value: 200, drops: 5 }, label: 'TRUCK', text: 'Ram the money trucks', hint: 'fast', tip: 'Nitro first, then the truck. Bombs work too.' },
            { bark: ['voss', 'Who is driving that thing? Find out, and buy the road he is on.', 'angry'] },
            { lose: 3, text: 'Lose the police' },
            { weather: null },
            { drive: 'home', text: 'Bring it home', clean: true },
            { say: [
                ['june', 'Four thousand eight hundred. Ray, we are nearly there.', 'happy'],
                ['june', 'And then you stop.'],
                ['ray', 'And then I stop.'],
            ] },
            { open: ['neon'] },
        ],
    },
    {
        id: 'casino', title: 'THE BIG ONE', start: 'casino', hook: 'Vince has a plan. A big one', steps: [
            { say: [
                ['sol', 'The Golden Voss. Every coin he takes from your street ends up in this basement.', 'happy'],
                ['sol', 'One night. Then your June never opens a letter again.'],
                ['vivi', 'He needs a driver who can get out of here. Show me.'],
            ] },
            { tour: ['bank_neon', 'power_neon', 'casino'], text: "Beat Vivi's time round the Strip", timer: 22, late: 'Vivi is already back.', tip: 'Coins fill the nitro. Grab the ones on your way.', say: ['vivi', 'My grandmother does it in a minute. She has one eye.', 'happy'] },
            { say: [
                ['vivi', 'Not bad. Take a jacket from behind the bar, nobody looks at waiters.'],
                ['vivi', 'Something about this smells, bus driver. Keep your back to a wall.', 'worried'],
            ] },
            { heist: 'casino', stars: 0, look: 'ray' },
            { film: 'arrest' },
        ],
    },
];

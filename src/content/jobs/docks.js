// The Docks. Pearl teaches you to drive with your lights off. Voss makes the dark and sells the light; she sells candles.
// Nobody is after you here: patrols look the other way and a chase from before is over
const quiet = { watch: false, heat: 0 };

export default [
    {
        id: 'docks1', block: [1, 5], title: 'Low tide', who: 'pearl', lead: 'Meet Pearl at the quay',
        call: [['moss', 'Docks next. Ask for Pearl. She steals things, but politely.']],
        intro: [
            ['pearl', 'First lesson. In the dark, with your lights off, a patrol sees only what its headlights touch.'],
            ['pearl', 'Try it here. Nobody is looking yet.', 'happy'],
        ],
        stages: [
            { ...quiet, do: 'goto', text: 'Turn your lights off', at: 'road0', r: 70, dark: true, hint: 'lights' },
            {
                ...quiet, do: 'pickup', text: 'Fetch the candles from the chapel', at: [0, 7, 'road8'], what: 'crate',
                say: [['pearl', 'See? You are a rumour. Now, the chapel in Old Town has candles for me.', 'happy'], ['pearl', 'Voss calls a candle "unlicensed light". Two years in jail, each.']],
            },
            { ...quiet, do: 'goto', text: 'Bring them back to the docks', at: [1, 6, 'road5'], bark: [['half', 'pearl', 'Four hundred candles. That is eight hundred years, if they count.']] },
            {
                do: 'sneak', text: 'Slip past the patrol', at: 'road4', hint: 'lights', alarm: 'chase', heat: 1,
                guards: [{ kind: 'patrol', path: ['road0', { x: 1536, y: 5880 }], speed: 50 }],
                say: [['pearl', 'One patrol by the bridge. Lights off, and let him drive away from you.']],
                bark: [['seen', 'pearl', 'He saw you. Keep moving, he will lose you in the dark.', 'worried']],
            },
            {
                do: 'sneak', text: 'Stay out of the beams', at: 'nw', alarm: 'chase', heat: 1,
                guards: [
                    { kind: 'patrol', path: ['road8', 'road6'], speed: 55 },
                    { kind: 'patrol', path: ['road0', 'road3'], speed: 55 },
                    { kind: 'patrol', path: ['ne', 'road9'], speed: 60 },
                ],
                say: [['pearl', 'Three between you and my boat. Slow is fine. Slow is lovely.']],
                bark: [['seen', 'pearl', 'So much for the rumour. Bring it anyway.', 'worried']],
            },
            { ...quiet, do: 'drop', text: 'Unload at the boat', at: 'road7', what: 'crate', say: [['pearl', 'My crew are asking your friends for directions. Unload.', 'happy']] },
            { ...quiet, do: 'goto', text: 'Drive to the breaker', at: 'breaker' },
        ],
        outro: [['pearl', 'I buy four hundred candles and you switch the lights on. Fine. Birthdays, then.', 'happy']],
    },
    {
        id: 'docks2', block: [0, 5], title: 'Batteries not included', who: 'pearl', gates: [[0, 4]], lead: 'Drive to Battery Wharf',
        call: [['pearl', 'Voss trucks leave the ship full and come back empty. Curious.']],
        intro: [
            ['pearl', 'He switches off the city, then sells it batteries. The ship brings a new load every night.', 'angry'],
            ['pearl', 'That truck knows where they are kept. Follow it, and do not be interesting.'],
        ],
        stages: [
            {
                do: 'tail', text: 'Follow the truck, stay back', near: 120, far: 520,
                target: { kind: 'vosstruck', at: 'road8', route: ['road8', 'road3', [0, 4, 'road1'], [0, 4, 'road6'], [0, 4, 'road3'], [0, 4, 'road4'], [0, 4, 'road8'], [0, 4, 'road9'], [0, 4, 'road1'], 'nw', 'road6', 'road1', 'road7', 'road9'], speed: 140, name: 'Truck' },
                bark: [['near', 'pearl', 'Back off. You are in his mirror.', 'worried'], ['half', 'pearl', 'Round and round the containers. He has something to hide.'], ['lost', 'pearl', 'Closer. I did not say vanish.', 'worried'], ['start', 'pearl', 'Easy. Two car lengths, then two more.']],
            },
            {
                ...quiet, do: 'collect', text: 'Grab the batteries before they notice', what: 'battery', label: 'batteries', time: 45, fail: 'The guards came back',
                items: ['road2', 'road7', 'road0', 'road6', 'road8', 'road5'],
                say: [['pearl', 'The Maritime Museum. He hid them under the whale.', 'happy'], ['voice', 'Voss Light, now in a box. May cause owing us money.', 'happy']],
                bark: [['half', 'pearl', 'My grandmother gave them that whale.']],
            },
            { do: 'escape', text: 'Lose the police', heat: 1, say: [['dispatch', 'All units, somebody is robbing the whale.']], bark: [['half', 'pearl', 'Lights off, round a corner. They will drive right past.']] },
            { ...quiet, do: 'goto', text: 'Wire the batteries to the breaker', at: 'breaker' },
        ],
        outro: [['pearl', 'His batteries, our lamps. I could get used to honest work.', 'happy']],
    },
    {
        id: 'docks3', block: [0, 4], title: 'Crate expectations', who: 'pearl', lead: 'Drive into the container maze',
        call: [['pearl', 'The rest of his batteries are in the maze, waiting for a ship.']],
        intro: [
            ['pearl', 'Nine crates in there, and a ship that sails tonight to sell them down the coast.'],
            ['pearl', 'I would steal them, but my boat is full of candles. Break them.', 'happy'],
        ],
        stages: [
            {
                do: 'smash', text: 'Smash the battery crates', what: 'vosscrate', label: 'crates', time: 75, fail: 'The ship sailed with them',
                targets: ['road9', 'road8', 'alley', 'ne', 'road7', 'road0', 'road3', 'lotA', 'road6'],
                say: [['pearl', 'White crates, blue light. Drive through them like they owe you money.']],
                bark: [['count', 'pearl', 'I heard that from the boat.', 'happy'], ['half', 'voice', 'Dropped your Voss battery? Buy two more.', 'happy'], ['late', 'pearl', 'She is blowing her horn. Hurry.', 'worried']],
            },
            {
                do: 'smash', text: 'Break the winches', what: 'winch', label: 'winches', heat: 1,
                targets: ['road5', 'road1', [0, 5, 'road8']],
                say: [['pearl', 'More on deck. No winches, no unloading. West road, by the water.'], ['dispatch', 'Would the person hitting everything please stop.']],
                bark: [['count', 'pearl', 'That one took my finger in \'09. Thank you.', 'happy']],
            },
            { do: 'escape', text: 'Lose the police', heat: 1 },
            { ...quiet, do: 'goto', text: 'Drive back to the breaker', at: 'breaker' },
        ],
        outro: [['pearl', 'The captain is leaving empty. He waved. I do not think it was a wave.', 'happy']],
    },
    {
        id: 'docks4', block: [1, 4], title: 'Man overboard', who: 'pearl', lead: 'Drive to Tugboat Quay',
        call: [['pearl', 'Rook has raided my boat. My crew are hiding all over the harbour.', 'worried']],
        intro: [
            ['pearl', 'Three of mine are out there. Each can step into the street for a moment, not longer.', 'worried'],
            ['pearl', 'Dot, Little Frank and the cook. Bring me all three. Yes, also the cook.'],
        ],
        stages: [
            { ...quiet, do: 'pickup', text: 'Pick up Dot on Low Tide Row', at: [1, 5, 'road8'], who: 'docks_1', time: 28, fail: 'They caught Dot', say: [['pearl', 'Dot first. She is behind the nets, and she bites.']] },
            {
                ...quiet, do: 'pickup', text: 'Pick up Little Frank by the museum', at: [0, 5, 'road9'], who: 'docks_3', time: 28, fail: 'They caught Little Frank',
                say: [['pearl', 'Little Frank next. You cannot miss him, he is enormous.']], bark: [['half', 'pearl', 'Dot says you drive like her mother. That is praise.', 'happy']],
            },
            {
                ...quiet, do: 'pickup', text: 'Pick up the cook in the maze', at: [0, 4, 'road8'], who: 'docks_4', time: 34, fail: 'They caught the cook',
                say: [['pearl', 'And the cook. He went back for his soup pot, of course he did.', 'worried']],
            },
            {
                do: 'escape', text: 'Lose the police', heat: 2, cops: 0, spawn: [{ kind: 'patrol', at: [0, 4, 'road3'], ai: 'patrol' }, { kind: 'patrol', at: [0, 4, 'road5'], ai: 'patrol' }],
                say: [['dispatch', 'Red car, four people, one soup pot. All units.'], ['pearl', 'Do not come here with that behind you.']],
                bark: [['half', 'pearl', 'Frank gets carsick. I should have said.', 'worried']],
            },
            { ...quiet, do: 'drop', text: 'Bring them to the tug', at: 'job', who: 'docks_1', bark: [['near', 'pearl', 'There you are. Count them for me.', 'happy']] },
            { ...quiet, do: 'drop', text: 'Bring them to the tug', at: 'job', who: 'docks_3' },
            { ...quiet, do: 'drop', text: 'Bring them to the tug', at: 'job', who: 'docks_4' },
        ],
        outro: [['pearl', 'Three crew, one pot, no spoons. We will manage. Thank you.', 'happy']],
    },
    {
        id: 'docks5', block: [1, 3], title: 'Lock two', who: 'pearl', lead: 'Drive to Drawbridge Yard',
        call: [['pearl', 'Substation tonight. Rook is shutting the harbour to stop exactly that.']],
        intro: [
            ['pearl', 'The substation wants a fuse the size of a dog. It is on my tug.'],
            ['pearl', 'Rook is closing the harbour gates one after another. Go the long way round, and go fast.'],
        ],
        stages: [
            { ...quiet, do: 'pickup', text: 'Fetch the big fuse from the tug', at: [1, 4, 'job'], what: 'fuse' },
            {
                ...quiet, do: 'race', text: 'Beat the closing gates', time: 20, refill: 3, fail: 'The gate closed first',
                route: [[1, 4, 'road4'], [0, 4, 'road0'], [0, 4, 'road9'], [0, 4, 'road2'], [0, 3, 'road1'], [0, 3, 'road4'], [0, 3, 'road9'], [0, 3, 'road7'], [0, 3, 'road2'], 'road5', 'road6'],
                say: [['rook', 'Close everything. He has to come through somewhere.']],
                bark: [['half', 'pearl', 'Half of them behind you. Do not lift.', 'happy'], ['late', 'pearl', 'That gate is moving. So should you.', 'worried']],
            },
            {
                ...quiet, do: 'smash', text: 'Smash the boxes on the north bank', what: 'vossbox', label: 'boxes', targets: ['road4', 'ne'],
                say: [['pearl', 'Two Voss boxes on this side of the canal. While you are here.']],
            },
            { do: 'spawn', cars: [{ kind: 'riot', x: 1536, y: 3420, a: 0 }, { kind: 'riot', x: 1216, y: 3420, a: 0 }] },
            {
                ...quiet, do: 'stunt', text: 'Jump the canal at the ramp', ramps: [{ x: 1728, y: 3344 }],
                say: [['rook', 'Both bridges are mine. Take your time.'], ['pearl', 'He forgot the ramp. Everybody forgets the ramp.', 'happy']],
            },
            {
                do: 'sneak', text: 'Cross the last yard', at: 'road3', hint: 'lights', alarm: 'chase', heat: 1,
                guards: [{ kind: 'patrol', path: ['road0', 'road7'], speed: 55 }, { kind: 'patrol', path: ['road5', 'road0'], speed: 50 }, { kind: 'guard', path: ['plaza', 'job'] }],
                say: [['rook', 'What was that splash. Was that a splash?', 'worried']],
            },
            { ...quiet, do: 'goto', text: 'Fit the fuse in the substation', at: 'breaker', say: [['pearl', 'They are all looking at the canal. Go now.']] },
        ],
        outro: [['pearl', 'Forty years I have worked in the dark. I had no idea the place was this ugly.', 'happy']],
        outroScene: 'docks_done', reward: { car: 'barge' },
    },
    {
        id: 'docks_fish', block: [2, 5], title: 'Fish market', who: 'pearl',
        intro: [
            ['pearl', 'No power, no freezers. I have half a sea in there, and it is starting to have opinions.'],
            ['pearl', 'Three customers, three boxes on ice. Fast, but do not tip it. Ice is glass with ambitions.'],
        ],
        stages: [
            {
                ...quiet, do: 'deliver', text: 'Bring the herring to the market', at: [2, 7, 'road0'], what: 'fish', fragile: 9, time: 36, fail: { time: 'The ice melted', broke: 'Fish all over the road' },
                bark: [['half', 'pearl', 'Can you smell it? If you can, drive faster.']],
            },
            {
                ...quiet, do: 'deliver', text: 'Bring Nino the eel', at: [1, 7, 'road6'], what: 'fish', fragile: 6, time: 24, fail: { time: 'The ice melted', broke: 'The eel got out' },
                say: [['nino', 'I ordered a pie dish. She says it is an eel. Is it alive?', 'worried']],
            },
            {
                ...quiet, do: 'race', text: 'Race Rook to the police canteen', route: [[1, 7, 'road6'], [2, 7, 'road7'], [2, 6, 'road1'], [2, 6, 'road4'], [1, 6, 'road8']], fail: 'Rook ate without you',
                rivals: [{ kind: 'rook', skill: 0.2, name: 'Rook' }],
                say: [['pearl', 'Last one is the police canteen. Same price as everybody. Smile.', 'happy'], ['rook', 'I will fetch it myself. Whoever is first gets the chips.', 'happy']],
                bark: [['lost', 'rook', 'I have a siren and an appetite. Give up.', 'happy'], ['near', 'pearl', 'Overtaken by a mackerel. He will not sleep tonight.', 'happy']],
            },
            {
                ...quiet, do: 'goto', text: 'Drive home before he thinks about it', at: 'breaker', time: 34, fail: 'He thought about it',
                say: [['rook', 'Is that the fish? Put it on the counter. Nice car.']], bark: [['half', 'rook', 'Wait.', 'worried']],
            },
        ],
        outro: [['pearl', 'He paid. He left a tip. I may have it framed.', 'happy']],
        reward: { paint: 'seafoam' },
    },
    {
        id: 'docks_ballet', block: [2, 4], title: 'Forklift ballet', who: 'pearl', car: 'forklift',
        intro: [
            ['pearl', 'My crates are all over the square and my forklift driver is in love, so he is no use.'],
            ['pearl', 'Push them together. Gently. That one is a piano.'],
        ],
        stages: [
            {
                ...quiet, do: 'herd', text: 'Push the crates into the ring', n: 6, what: 'crate', from: ['road7', 'lotB', 'road9', 'road5', 'road8', 'road0'], to: 'plaza',
                bark: [['count', 'pearl', 'That was the piano. I heard a C.', 'happy'], ['count', 'pearl', 'Lovely. Like a waiter.']],
            },
            {
                ...quiet, do: 'drift', text: 'Slide the forklift for the crew', amount: 7,
                say: [['pearl', 'The crew has stopped working to watch. Give them something.', 'happy']],
                bark: [['half', 'pearl', 'Frank is crying. He says it is the wind.']],
            },
            {
                ...quiet, do: 'deliver', text: 'Now the glass, and no more dancing', at: 'road3', what: 'glass', fragile: 4, stop: true, fail: 'That was the glass',
                say: [['pearl', 'Encore later. This box is glass and goes to the north gate.']],
            },
            { ...quiet, do: 'goto', text: 'Drive to the breaker', at: 'breaker', say: [['pearl', 'And switch the lights on. They want to see your face.']] },
        ],
        outro: [['pearl', 'Standing ovation. Mostly because you used all the chairs.', 'happy']],
        reward: { paint: 'buoy' },
    },
    {
        id: 'docks_light', block: [2, 3], title: 'Lighthouse', who: 'pearl', weather: 'fog',
        intro: [
            ['pearl', 'The ferry is out there in the fog with sixty people and no lighthouse.', 'worried'],
            ['pearl', 'Its lens is at Smuggler\'s Steps. Long story. Bring it here, and then we need fire.'],
        ],
        stages: [
            { ...quiet, do: 'pickup', text: 'Fetch the lens', at: [0, 3, 'road0'], what: 'lens' },
            {
                ...quiet, do: 'deliver', text: 'Bring the lens to the lighthouse', at: 'plaza', what: 'lens', fragile: 10, stop: true, fail: 'The lens is in pieces',
                bark: [['half', 'pearl', 'I borrowed it in \'98. I was going to give it back.'], ['hit', 'pearl', 'A hundred and forty years old, and then you came along.', 'angry']],
            },
            { ...quiet, do: 'goto', text: 'Fetch a spark from the substation', at: [1, 3, 'road2'] },
            {
                ...quiet, do: 'relight', text: 'Light a path to the lighthouse', spark: 9, lamps: ['road1', 'road5', 'road8', 'road4', 'road9', 'road6', 'road3', 'road7', 'job'],
                say: [['pearl', 'She is turning blind. Lamp by lamp, all the way up the point.', 'worried']],
                bark: [['count', 'pearl', 'Do not look for the next one. Trust the gold.'], ['half', 'pearl', 'I can hear her horn. She can see your lamps.', 'happy']],
            },
        ],
        outro: [['pearl', 'Sixty people waving. I waved back. Do not tell the crew.', 'happy']],
        reward: { car: 'bathtub' },
    },
    {
        id: 'docks_run', block: [0, 3], title: 'Smuggler\'s run', who: 'pearl',
        intro: [
            ['pearl', 'A box came ashore tonight. Cheese. The customs men are very interested in the cheese.'],
            ['pearl', 'They will search the whole harbour for it. Drive it around until they get bored.'],
        ],
        stages: [
            { ...quiet, do: 'pickup', text: 'Load the cheese by the cove', at: 'road8', what: 'box' },
            {
                do: 'survive', text: 'Do not get caught', time: 45, heat: 2,
                say: [['dispatch', 'All units, stop every vehicle that smells of cheese.'], ['pearl', 'Lights off in the dark streets. They have to see you to want you.']],
                bark: [['half', 'pearl', 'I may have lied about the cheese.', 'worried'], ['hit', 'pearl', 'Mind the cheese.']],
            },
            {
                ...quiet, do: 'drop', text: 'Take the radios to the maze', at: [0, 4, 'road9'], what: 'box',
                say: [['dispatch', 'All units, forget the cheese. I repeat, forget the cheese.'], ['pearl', 'It is radios. So people can find each other in the dark.']],
                bark: [['near', 'pearl', 'The families in the maze have not heard a voice since it went dark.']],
            },
            { ...quiet, do: 'goto', text: 'Drive back and light the steps', at: 'breaker' },
        ],
        outro: [['pearl', 'One of them is playing dance music already. Worth more than cheese, that.', 'happy']],
        reward: { paint: 'midnight' },
    },
];
